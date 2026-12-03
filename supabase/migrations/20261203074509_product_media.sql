-- The service-role Nitro API is the sole writer of canonical WebP objects.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-media', 'product-media', false, 2097152, array['image/webp']);

create function public.admin_save_product_gallery(
  product uuid, expected timestamptz, gallery jsonb, cover uuid
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  item record;
  current_product public.products%rowtype;
  image_count integer;
begin
  if jsonb_typeof(gallery) is distinct from 'array' then
    raise exception 'invalid_gallery' using errcode = 'P0001';
  end if;
  image_count := jsonb_array_length(gallery);
  if image_count > 8
    or (image_count = 0) <> (cover is null)
    or (select count(distinct value->>'id') from jsonb_array_elements(gallery)) <> image_count
    or (select count(distinct value->>'path') from jsonb_array_elements(gallery)) <> image_count
    or (cover is not null and not exists (
      select 1 from jsonb_array_elements(gallery) where value->>'id' = cover::text
    )) then
    raise exception 'invalid_gallery' using errcode = 'P0001';
  end if;

  select * into current_product from public.products where id = product for update;
  if not found or current_product.publication = 'archived' then
    raise exception 'gallery_unavailable' using errcode = 'P0001';
  end if;

  if current_product.updated_at is distinct from expected then
    -- A retry after a lost response succeeds only when the exact request is already saved.
    if (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'path', i.asset_path) order by i.sort_order), '[]'::jsonb)
      from public.product_images i where i.product_id = product) is distinct from gallery
      or (select id from public.product_images where product_id = product and is_primary) is distinct from cover then
      raise exception 'gallery_conflict' using errcode = 'P0001';
    end if;
  else
    for item in select (value->>'id')::uuid as id, value->>'path' as path
      from jsonb_array_elements(gallery)
    loop
      if not exists (select 1 from public.product_images i
          where i.product_id = product and i.id = item.id and i.asset_path = item.path)
        and (
          item.path !~ ('^' || product::text || '/' || item.id::text || '-[0-9a-f]{64}\.webp$')
          or exists (select 1 from public.product_images i where i.id = item.id)
          or not exists (select 1 from storage.objects o where o.bucket_id = 'product-media' and o.name = item.path)
        ) then
        raise exception 'invalid_media' using errcode = 'P0001';
      end if;
    end loop;

    set constraints public.product_images_product_id_sort_order_key deferred;
    delete from public.product_images i where i.product_id = product and not exists (
      select 1 from jsonb_array_elements(gallery) where value->>'id' = i.id::text
    );
    update public.product_images set is_primary = false where product_id = product and is_primary;

    for item in select (value->>'id')::uuid as id, value->>'path' as path, (ordinality - 1)::integer as position
      from jsonb_array_elements(gallery) with ordinality
    loop
      insert into public.product_images (id, product_id, asset_path, alt_text, sort_order, is_primary)
      values (item.id, product, item.path, current_product.name, item.position, item.id = cover)
      on conflict (id) do update set sort_order = excluded.sort_order, is_primary = excluded.is_primary
      where product_images.product_id = product and product_images.asset_path = excluded.asset_path;
      if not found then
        raise exception 'invalid_media' using errcode = 'P0001';
      end if;
    end loop;

    update public.products set updated_at = now() where id = product returning * into current_product;
  end if;

  return jsonb_build_object('version', current_product.updated_at, 'images', (
    select coalesce(jsonb_agg(to_jsonb(i) order by i.sort_order), '[]'::jsonb)
    from public.product_images i where i.product_id = product
  ));
end;
$$;

revoke all on function public.admin_save_product_gallery(uuid, timestamptz, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.admin_save_product_gallery(uuid, timestamptz, jsonb, uuid) to service_role;

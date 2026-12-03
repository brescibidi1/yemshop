-- The existing tables remain canonical; this snapshot is shared by reads and retry checks.
create function shop_private.product_configuration(target uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'availability', p.availability, 'stock_quantity', p.stock_quantity,
    'options', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'values',
      coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'label', v.label) order by v.sort_order, v.id)
        from public.product_option_values v where v.product_id = p.id and v.option_id = o.id), '[]'::jsonb))
      order by o.sort_order, o.id) from public.product_options o where o.product_id = p.id), '[]'::jsonb),
    'variants', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'reference', v.reference,
      'option_value_ids', v.option_value_ids, 'regular_price_xof', v.regular_price_xof,
      'promotional_price_xof', v.promotional_price_xof, 'availability', v.availability,
      'stock_quantity', v.stock_quantity, 'is_active', v.is_active) order by v.id)
      from public.product_variants v where v.product_id = p.id), '[]'::jsonb),
    'specifications', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'label', s.label, 'value', s.value) order by s.sort_order, s.id)
      from public.product_specifications s where s.product_id = p.id), '[]'::jsonb),
    'highlights', coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'body', h.body) order by h.sort_order, h.id)
      from public.product_highlights h where h.product_id = p.id), '[]'::jsonb)
  ) from public.products p where p.id = target
$$;

-- Shared gate used by Studio and all inventory publication mutations.
create function shop_private.check_product_publication()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare visible boolean;
begin
  if new.publication = 'published' and old.publication is distinct from new.publication then
    select is_visible into visible from public.categories where id = new.category_id for share;
    if visible is distinct from true then
      raise exception 'inventory_category_hidden' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.product_options o where o.product_id = new.id
      and not exists (select 1 from public.product_option_values v where v.product_id = new.id and v.option_id = o.id))
      or (exists (select 1 from public.product_options where product_id = new.id)
        and not exists (select 1 from public.product_variants where product_id = new.id)) then
      raise exception 'inventory_configuration_incomplete' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
create trigger products_check_publication before update of publication on public.products
  for each row execute function shop_private.check_product_publication();

create function public.admin_save_product_configuration(
  target uuid, expected timestamptz, configuration jsonb, confirmed_removals uuid[]
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  current_product public.products%rowtype;
  row_data record;
  val_data record;
  combination uuid[];
begin
  select * into current_product from public.products where id = target for update;
  if not found or current_product.publication = 'archived' then
    raise exception 'configuration_unavailable' using errcode = 'P0001';
  end if;
  if current_product.updated_at is distinct from expected then
    if shop_private.product_configuration(target) is distinct from configuration then
      raise exception 'configuration_conflict' using errcode = 'P0001';
    end if;
    return jsonb_build_object('version', current_product.updated_at, 'configuration', configuration);
  end if;
  if jsonb_array_length(configuration->'options') > 4 or jsonb_array_length(configuration->'variants') > 100
    or (jsonb_array_length(configuration->'options') = 0 and jsonb_array_length(configuration->'variants') <> 0)
    or (current_product.publication = 'published' and jsonb_array_length(configuration->'options') > 0
      and jsonb_array_length(configuration->'variants') = 0) then
    raise exception 'invalid_configuration' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.product_variants v where v.product_id = target
    and not exists (select 1 from jsonb_array_elements(configuration->'variants') j where j->>'id' = v.id::text)
    and not coalesce(v.id = any(confirmed_removals), false)) then
    raise exception 'configuration_confirm_removal' using errcode = 'P0001';
  end if;
  delete from public.product_variants v where v.product_id = target
    and not exists (select 1 from jsonb_array_elements(configuration->'variants') j where j->>'id' = v.id::text);
  delete from public.product_option_values v where v.product_id = target
    and not exists (select 1 from jsonb_array_elements(configuration->'options') o
      cross join lateral jsonb_array_elements(o->'values') j where j->>'id' = v.id::text and o->>'id' = v.option_id::text);
  delete from public.product_options o where o.product_id = target
    and not exists (select 1 from jsonb_array_elements(configuration->'options') j where j->>'id' = o.id::text);

  for row_data in select value as item, (ordinality - 1)::int as position
    from jsonb_array_elements(configuration->'options') with ordinality
  loop
    if exists (select 1 from public.product_options o where o.id = (row_data.item->>'id')::uuid and o.product_id = target) then
      update public.product_options set name = row_data.item->>'name', sort_order = row_data.position
      where id = (row_data.item->>'id')::uuid and product_id = target;
    else
      insert into public.product_options (id, product_id, code, name, sort_order)
      values ((row_data.item->>'id')::uuid, target, 'opt-' || (row_data.item->>'id'), row_data.item->>'name', row_data.position);
    end if;

    for val_data in select value as item, (ordinality - 1)::int as position
      from jsonb_array_elements(row_data.item->'values') with ordinality
    loop
      insert into public.product_option_values(id, product_id, option_id, label, sort_order)
      values ((val_data.item->>'id')::uuid, target, (row_data.item->>'id')::uuid, val_data.item->>'label', val_data.position)
      on conflict (id) do update set label = excluded.label, sort_order = excluded.sort_order
      where product_option_values.product_id = target and product_option_values.option_id = excluded.option_id;
      if not found then raise exception 'invalid_configuration' using errcode = 'P0001'; end if;
    end loop;
  end loop;

  for row_data in select * from jsonb_to_recordset(configuration->'variants') as v(
    id uuid, reference text, option_value_ids uuid[], regular_price_xof integer, promotional_price_xof integer,
    availability public.catalog_availability, stock_quantity integer, is_active boolean)
  loop
    select array_agg(x order by x) into combination from unnest(row_data.option_value_ids) x;
    if exists (select 1 from public.product_variants v where v.id = row_data.id
      and (v.product_id <> target or v.option_value_ids is distinct from combination)) then
      raise exception 'invalid_configuration' using errcode = 'P0001';
    end if;
    insert into public.product_variants (id, product_id, reference, option_value_ids, regular_price_xof,
      promotional_price_xof, availability, stock_quantity, is_active)
    values (row_data.id, target, row_data.reference, combination, row_data.regular_price_xof,
      row_data.promotional_price_xof, row_data.availability, row_data.stock_quantity, row_data.is_active)
    on conflict (id) do update set reference = excluded.reference, regular_price_xof = excluded.regular_price_xof,
      promotional_price_xof = excluded.promotional_price_xof, availability = excluded.availability,
      stock_quantity = excluded.stock_quantity, is_active = excluded.is_active
    where product_variants.product_id = target and product_variants.option_value_ids = excluded.option_value_ids;
    if not found then raise exception 'invalid_configuration' using errcode = 'P0001'; end if;
  end loop;

  set constraints public.product_specifications_product_id_sort_order_key, public.product_highlights_product_id_sort_order_key deferred;
  delete from public.product_specifications s where s.product_id = target
    and not exists (select 1 from jsonb_array_elements(configuration->'specifications') j where j->>'id' = s.id::text);
  for row_data in select value as item, (ordinality - 1)::int as position
    from jsonb_array_elements(configuration->'specifications') with ordinality
  loop
    insert into public.product_specifications (id, product_id, label, value, sort_order)
    values ((row_data.item->>'id')::uuid, target, row_data.item->>'label', row_data.item->>'value', row_data.position)
    on conflict (id) do update set label = excluded.label, value = excluded.value, sort_order = excluded.sort_order
    where product_specifications.product_id = target;
    if not found then raise exception 'invalid_configuration' using errcode = 'P0001'; end if;
  end loop;

  delete from public.product_highlights h where h.product_id = target
    and not exists (select 1 from jsonb_array_elements(configuration->'highlights') j where j->>'id' = h.id::text);
  for row_data in select value as item, (ordinality - 1)::int as position
    from jsonb_array_elements(configuration->'highlights') with ordinality
  loop
    insert into public.product_highlights (id, product_id, body, sort_order)
    values ((row_data.item->>'id')::uuid, target, row_data.item->>'body', row_data.position)
    on conflict (id) do update set body = excluded.body, sort_order = excluded.sort_order
    where product_highlights.product_id = target;
    if not found then raise exception 'invalid_configuration' using errcode = 'P0001'; end if;
  end loop;

  update public.products set availability = (configuration->>'availability')::public.catalog_availability,
    stock_quantity = (configuration->>'stock_quantity')::integer where id = target returning * into current_product;
  return jsonb_build_object('version', current_product.updated_at, 'configuration', shop_private.product_configuration(target));
end;
$$;

create function public.admin_enable_product_category(target uuid, expected timestamptz)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare category uuid;
begin
  select category_id into category from public.products
  where id = target and updated_at = expected and publication = 'draft' for update;
  if not found then raise exception 'configuration_conflict' using errcode = 'P0001'; end if;
  update public.categories set is_visible = true where id = category;
  return category;
end;
$$;

revoke all on function shop_private.product_configuration(uuid), shop_private.check_product_publication(),
  public.admin_save_product_configuration(uuid,timestamptz,jsonb,uuid[]),
  public.admin_enable_product_category(uuid,timestamptz) from public, anon, authenticated;
grant execute on function shop_private.product_configuration(uuid), shop_private.check_product_publication(),
  public.admin_save_product_configuration(uuid,timestamptz,jsonb,uuid[]),
  public.admin_enable_product_category(uuid,timestamptz) to service_role;

create function public.admin_publish_studio_product(target uuid, expected timestamptz)
returns integer language plpgsql security invoker set search_path = '' as $$
declare item public.products%rowtype;
begin
  select * into item from public.products where id = target for update;
  if not found then raise exception 'configuration_conflict' using errcode = 'P0001'; end if;
  if item.publication = 'published' then return 1; end if;
  if item.updated_at is distinct from expected then
    raise exception 'configuration_conflict' using errcode = 'P0001';
  end if;
  return public.admin_change_publication(array[target], 'publish');
end;
$$;
revoke all on function public.admin_publish_studio_product(uuid,timestamptz) from public, anon, authenticated;
grant execute on function public.admin_publish_studio_product(uuid,timestamptz) to service_role;

create or replace function public.admin_inventory(
  needle text, category uuid, tab text, availability_filter text,
  promotion_only boolean, minimum integer, maximum integer, ordering text, requested_page integer
) returns jsonb
language sql stable set search_path = ''
as $$
  with catalog as materialized (
    select p.id,p.name,p.reference,p.category_id,c.name as category,p.publication,p.created_at,p.updated_at,
      p.regular_price_xof as regular,p.effective_price_xof as price,
      (p.publication = 'published' and c.is_visible) as online,
      (p.publication <> 'archived' and (p.promotional_price_xof is not null or exists (
        select 1 from public.product_variants v where v.product_id=p.id and v.is_active and v.promotional_price_xof is not null
      ))) as promotion,
      case when p.availability='unavailable' then 'unavailable'
        when inventory_variants.total > 0 then
          case when inventory_variants.tracked then 'available'
            when inventory_variants.untracked then 'untracked'
            when inventory_variants.pending then 'confirmation' else 'unavailable' end
        when p.stock_quantity=0 then 'unavailable'
        when p.availability='confirmation' then 'confirmation'
        when p.stock_quantity is null then 'untracked' else 'available' end as availability
    from public.products p join public.categories c on c.id=p.category_id
    cross join lateral (
      select count(*) as total,
        bool_or(v.is_active and v.stock_quantity > 0 and coalesce(v.availability,p.availability) = 'available') as tracked,
        bool_or(v.is_active and v.stock_quantity is null and coalesce(v.availability,p.availability) = 'available') as untracked,
        bool_or(v.is_active and v.stock_quantity is distinct from 0 and coalesce(v.availability,p.availability) = 'confirmation') as pending
      from public.product_variants v where v.product_id = p.id
    ) inventory_variants
  ), counts as (
    select count(*) as total,count(*) filter(where online) as online,count(*) filter(where not online) as hidden,
      count(*) filter(where publication='draft') as draft,count(*) filter(where publication='archived') as archived,
      count(*) filter(where promotion) as promotion from catalog
  ), filtered as materialized (
    select * from catalog c where
     (needle='' or strpos(lower(c.name),lower(needle))>0 or strpos(lower(c.reference),lower(needle))>0)
     and ($2 is null or c.category_id=$2)
     and case tab when 'online' then c.online when 'hidden' then not c.online
       when 'draft' then c.publication='draft' when 'archived' then c.publication='archived' else true end
     and (availability_filter='' or c.availability=availability_filter)
     and (not promotion_only or c.promotion)
     and (minimum is null or c.price>=minimum) and (maximum is null or c.price<=maximum)
  ), result_count as (
    select count(*) as matches, greatest(1,least(requested_page,ceil(count(*)/12.0)::integer)) as page from filtered
  ), page_rows as (
    select c.*, row_number() over(order by
      case when ordering='updated' then c.updated_at end desc,
      case when ordering='name' then lower(c.name) end,
      case when ordering='price-asc' then c.price end,
      case when ordering='price-desc' then c.price end desc,
      case when ordering='newest' then c.created_at end desc,c.id) as position
    from filtered c order by position limit 12 offset (select (page-1)*12 from result_count)
  )
  select jsonb_build_object('counts',(select to_jsonb(counts) from counts),'matches',r.matches,'page',r.page,
    'categories',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) order by sort_order,name,id),'[]'::jsonb) from public.categories),
    'products',(select coalesce(jsonb_agg(jsonb_build_object(
      'id',p.id,'name',p.name,'reference',p.reference,'category',p.category,'publication',p.publication,
      'online',p.online,'regular',p.regular,'price',p.price,'promotion',p.promotion,'availability',p.availability,
      'image',(select image.asset_path from public.product_images image where image.product_id=p.id order by image.is_primary desc,image.sort_order limit 1),
      'variants',(select count(*) from public.product_variants v where v.product_id=p.id and v.is_active)
    ) order by p.position),'[]'::jsonb) from page_rows p))
  from result_count r;
$$;


-- Preview products still use their original category keys until the product catalog is connected.
alter table public.categories add column preview_key text unique
  check (preview_key in ('sneakers','heels','shirts','caps','bags','wallets'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('category-media', 'category-media', false, 2097152, array['image/webp']);

create function public.admin_categories() returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('product_count', (
    select count(*) from public.products p where p.category_id = c.id
  )) order by c.sort_order, c.name, c.id), '[]'::jsonb)
  from public.categories c;
$$;

create function public.admin_create_category(
  category_id uuid, category_name text, category_slug text, category_description text,
  category_image text, category_visible boolean
) returns public.categories language plpgsql set search_path = '' as $$
declare
  result public.categories;
begin
  lock table public.categories in share row exclusive mode;
  insert into public.categories (id, name, slug, description, illustration_path, is_visible, sort_order)
  values (category_id, category_name, category_slug, category_description, category_image, category_visible,
    (select coalesce(max(sort_order) + 1, 0) from public.categories))
  returning * into result;
  return result;
end;
$$;

create function public.admin_order_categories(category_ids uuid[]) returns boolean
language plpgsql set search_path = '' as $$
begin
  lock table public.categories in share row exclusive mode;
  if category_ids is null or cardinality(category_ids) <> (select count(*) from public.categories)
    or cardinality(category_ids) <> (select count(distinct id) from unnest(category_ids) as ids(id))
    or exists (select 1 from unnest(category_ids) as ids(id) where not exists (
      select 1 from public.categories c where c.id = ids.id
    )) then
    return false;
  end if;
  update public.categories c set sort_order = requested.position - 1
  from unnest(category_ids) with ordinality as requested(id, position)
  where c.id = requested.id and c.sort_order <> requested.position - 1;
  return true;
end;
$$;

revoke all on function public.admin_categories() from public, anon, authenticated;
revoke all on function public.admin_create_category(uuid,text,text,text,text,boolean) from public, anon, authenticated;
revoke all on function public.admin_order_categories(uuid[]) from public, anon, authenticated;
grant execute on function public.admin_categories() to service_role;
grant execute on function public.admin_create_category(uuid,text,text,text,text,boolean) to service_role;
grant execute on function public.admin_order_categories(uuid[]) to service_role;

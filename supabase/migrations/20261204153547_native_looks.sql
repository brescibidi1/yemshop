create table if not exists public.looks (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 100),
  description text not null default '' check (char_length(description) <= 300),
  display_order integer not null default 0 check (display_order between 0 and 9999),
  is_visible boolean not null default false,
  revision uuid not null default gen_random_uuid()
);

create table if not exists public.look_products (
  look_id uuid not null references public.looks(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  position integer not null check (position between 1 and 12),
  primary key (look_id, product_id),
  unique (look_id, position)
);

create index if not exists look_products_by_product on public.look_products (product_id);
create index if not exists looks_by_public_order on public.looks (display_order, id) where is_visible;

alter table public.looks enable row level security;
alter table public.look_products enable row level security;
revoke all on public.looks, public.look_products from public, anon, authenticated;
grant select, insert, update, delete on public.looks, public.look_products to service_role;

create or replace function public.admin_write_look(
  target uuid, expected uuid, look_name text, look_description text,
  look_order integer, show_look boolean, product_ids uuid[], remove_look boolean
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  current_look public.looks;
begin
  if target is null or remove_look is null then raise exception 'look_invalid'; end if;
  select * into current_look from public.looks where id = target for update;
  if expected is not null then
    if current_look.id is null or current_look.revision <> expected then raise exception 'look_conflict'; end if;
  elsif current_look.id is not null then
    if not remove_look and current_look.name = look_name and current_look.description = look_description
      and current_look.display_order = look_order and current_look.is_visible = show_look
      and coalesce((select array_agg(product_id order by position) from public.look_products where look_id = target), '{}'::uuid[]) = product_ids
    then return target;
    end if;
    raise exception 'look_conflict';
  end if;

  if remove_look then
    if expected is null then raise exception 'look_invalid'; end if;
    delete from public.looks where id = target;
    return target;
  end if;

  if look_name is null or look_name <> btrim(look_name) or char_length(look_name) not between 1 and 100
    or look_description is null or char_length(look_description) > 300 or look_order is null or look_order not between 0 and 9999
    or show_look is null or product_ids is null or cardinality(product_ids) > 12
    or (select count(distinct value) from unnest(product_ids) as value) <> cardinality(product_ids)
  then raise exception 'look_invalid'; end if;

  -- Lock the products and their categories while validating the publication state.
  perform p.id from public.products p join public.categories c on c.id = p.category_id
    where p.id = any(product_ids) order by p.id for share of p, c;
  if (select count(*) from public.products where id = any(product_ids)) <> cardinality(product_ids)
    then raise exception 'look_invalid_product'; end if;
  if show_look and (cardinality(product_ids) < 2 or exists (
    select 1 from public.products p join public.categories c on c.id = p.category_id where p.id = any(product_ids)
      and (p.publication <> 'published' or not c.is_visible or p.availability = 'unavailable'
        or case when exists (select 1 from public.product_options o where o.product_id = p.id)
          or exists (select 1 from public.product_variants v where v.product_id = p.id)
        then not exists (
          select 1 from public.product_variants v where v.product_id = p.id and v.is_active
            and coalesce(v.stock_quantity, 1) > 0 and coalesce(v.availability, p.availability) <> 'unavailable'
            and exists (select 1 from public.product_options o where o.product_id = p.id)
            and not exists (
              select 1 from public.product_options o where o.product_id = p.id and not exists (
                select 1 from public.product_option_values val where val.product_id = p.id
                  and val.option_id = o.id and val.id = any(v.option_value_ids)
              )
            )
        ) else coalesce(p.stock_quantity, 1) = 0 end)
  )) then raise exception 'look_not_publishable'; end if;

  if current_look.id is null then
    insert into public.looks(id, name, description, display_order, is_visible)
      values (target, look_name, look_description, look_order, show_look);
  else
    update public.looks set name = look_name, description = look_description,
      display_order = look_order, is_visible = show_look, revision = gen_random_uuid() where id = target;
    delete from public.look_products where look_id = target;
  end if;

  insert into public.look_products(look_id, product_id, position)
    select target, product_id, position from unnest(product_ids) with ordinality as item(product_id, position);
  return target;
end;
$$;

revoke all on function public.admin_write_look(uuid, uuid, text, text, integer, boolean, uuid[], boolean)
  from public, anon, authenticated;
grant execute on function public.admin_write_look(uuid, uuid, text, text, integer, boolean, uuid[], boolean)
  to service_role;

begin;

-- Serialize the initial backfill with product writes. Counters and reservations
-- intentionally survive product and category deletion.
lock table public.products in share row exclusive mode;

create table if not exists shop_private.product_reference_counters (
  category_id uuid primary key,
  prefix text not null unique,
  last_number bigint not null default 0 check (last_number >= 0)
);

create table if not exists shop_private.product_reference_history (
  reference text primary key,
  product_id uuid not null
);

revoke all on shop_private.product_reference_counters, shop_private.product_reference_history
  from public, anon, authenticated, service_role;
grant select, insert, update on shop_private.product_reference_counters to service_role;
grant select, insert on shop_private.product_reference_history to service_role;

insert into shop_private.product_reference_history (reference, product_id)
select reference, id
from public.products
where nullif(btrim(reference), '') is not null and lower(btrim(reference)) <> id::text
on conflict (reference) do nothing;

create or replace function shop_private.assign_product_reference()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  category_slug text;
  family text;
  base_prefix text;
  category_prefix text;
  suffix bigint;
  serial bigint;
begin
  if tg_op = 'UPDATE' and new.reference is not distinct from old.reference
    and nullif(btrim(new.reference), '') is not null then
    return new;
  end if;

  -- Older Studio clients sent their own product ID when the field was blank.
  if nullif(btrim(new.reference), '') is null
    or (tg_op = 'INSERT' and lower(btrim(new.reference)) = new.id::text) then
    select prefix into category_prefix
      from shop_private.product_reference_counters where category_id = new.category_id;
    if not found then
      select c.slug, c.preview_key into category_slug, family from public.categories c where c.id = new.category_id;
      if not found then
        raise exception using errcode = '23503', message = 'Unknown product category';
      end if;
      base_prefix := case
        when family = 'sneakers' or category_slug = 'baskets' then 'BAS'
        when family = 'heels' or category_slug = 'escarpins' then 'ESC'
        when family = 'shirts' or category_slug = 't-shirts' then 'TSH'
        when family = 'caps' or category_slug = 'casquettes' then 'CAS'
        when family = 'bags' or category_slug = 'sacoches' then 'SAC'
        when family = 'wallets' or category_slug = 'portefeuilles' then 'PTF'
      end;
      suffix := 1;
      if base_prefix is null then
        base_prefix := upper(left(replace(category_slug, '-', ''), 3));
        if base_prefix in ('BAS', 'ESC', 'TSH', 'CAS', 'SAC', 'PTF') then suffix := 2; end if;
      end if;

      loop
        insert into shop_private.product_reference_counters (category_id, prefix)
        values (new.category_id, base_prefix || case when suffix = 1 then '' else suffix::text end)
        on conflict do nothing returning prefix into category_prefix;
        if found then exit; end if;

        -- The conflict can be this category initialized concurrently, or
        -- another category whose slug shares the same prefix.
        select prefix into category_prefix
          from shop_private.product_reference_counters where category_id = new.category_id;
        if found then exit; end if;
        suffix := suffix + 1;
      end loop;
    end if;

    loop
      update shop_private.product_reference_counters
      set last_number = last_number + 1
      where category_id = new.category_id
      returning last_number into serial;

      new.reference := 'SL-' || category_prefix || '-' || lpad(serial::text, greatest(4, length(serial::text)), '0');
      insert into shop_private.product_reference_history (reference, product_id)
      values (new.reference, new.id)
      on conflict (reference) do nothing;
      if found then return new; end if;
    end loop;
  end if;

  new.reference := btrim(new.reference);
  if length(new.reference) > 100 or new.reference ~ '[[:cntrl:]]'
    or new.reference ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception using errcode = '23514', message = 'Invalid product reference';
  end if;

  insert into shop_private.product_reference_history (reference, product_id)
  values (new.reference, new.id)
  on conflict (reference) do nothing;
  if not found then
    -- Permit an idempotent insert of an existing product with the same custom
    -- reference. A deleted product has no row to satisfy this check.
    if tg_op = 'INSERT' and exists (
      select 1 from public.products where id = new.id and reference = new.reference
    ) then
      return new;
    end if;
    raise exception using errcode = '23505', message = 'Product reference already reserved';
  end if;
  return new;
end;
$function$;

revoke all on function shop_private.assign_product_reference() from public, anon, authenticated;
grant execute on function shop_private.assign_product_reference() to service_role;

create or replace trigger products_assign_reference
before insert or update of reference on public.products
for each row execute function shop_private.assign_product_reference();

-- Only backfill blank values and the known former default (the row's own UUID).
update public.products set reference = null
where nullif(btrim(reference), '') is null or lower(btrim(reference)) = id::text;

commit;


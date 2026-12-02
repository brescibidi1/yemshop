-- Run inside a transaction after loading seed.sql. The caller rolls back.
do $$
declare
  basket uuid := (select id from public.products where reference = 'DEV-01');
  cap uuid := (select id from public.products where reference = 'DEV-03');
  category uuid := (select category_id from public.products where id = basket);
  combination uuid[] := (select option_value_ids from public.product_variants where reference = 'DEV-01-40-N');
  variants integer;
  attempt text;
  attempts text[];
begin
  if (select effective_price_xof from public.products where id = basket) <> 22000 then
    raise exception 'Incorrect effective price';
  end if;
  if (select count(*) from public.product_variant_values where product_id = basket) <> 4 then
    raise exception 'Variant links missing';
  end if;
  if not exists (select 1 from public.product_variants where product_id = cap and stock_quantity is null and cardinality(option_value_ids) = 0) then
    raise exception 'Missing untracked base variant';
  end if;

  update public.products set publication = 'published', availability = 'unavailable' where id = basket;
  if not exists (select 1 from public.products where id = basket and publication = 'published' and availability = 'unavailable' and published_at is not null) then
    raise exception 'Publication is not independent from availability';
  end if;

  attempts := array[
    'insert into public.categories (slug,name) values (''baskets'',''Duplicate'')',
    format('insert into public.products (category_id,slug,name,reference,regular_price_xof) values (%L,''dev-basket'',''Duplicate'',''DEV-DUP'',10)', category),
    format('update public.products set promotional_price_xof = regular_price_xof where id = %L', basket),
    format('update public.products set stock_quantity = -1 where id = %L', basket),
    format('insert into public.product_variants (product_id, option_value_ids) values (%L,%L)', basket, array[combination[2],combination[1]]),
    format('insert into public.product_variants (product_id, option_value_ids) values (%L,%L)', basket, array[combination[1],combination[1]]),
    format('insert into public.product_variants (product_id, option_value_ids) values (%L,%L)', cap, combination),
    format('insert into public.product_variants (product_id) values (%L)', basket),
    format('insert into public.product_options (product_id,code,name) values (%L,''matiere'',''Matière'')', basket),
    format('update public.product_variants set image_id = (select id from public.product_images where product_id = %L limit 1) where product_id = %L', basket, cap),
    format('insert into public.product_images (product_id,asset_path,alt_text,sort_order,is_primary) values (%L,''another.webp'',''Another'',5,true)', basket),
    format('delete from public.product_option_values where id = %L', combination[1]),
    format('delete from public.categories where id = %L', category)
  ];

  foreach attempt in array attempts loop
    begin
      execute attempt;
      raise exception 'Invalid operation unexpectedly accepted: %', attempt;
    exception when unique_violation or check_violation or foreign_key_violation then
      null;
    end;
  end loop;

  update public.product_variants set image_id = (select id from public.product_images where product_id = basket and is_primary)
    where reference = 'DEV-01-40-N';
  delete from public.product_images where product_id = basket and is_primary;
  if (select image_id from public.product_variants where reference = 'DEV-01-40-N') is not null then
    raise exception 'Deleting an image did not clear its variant association';
  end if;

  foreach attempt in array array['anon', 'authenticated'] loop
    if has_table_privilege(attempt, 'public.products', 'SELECT')
      or has_table_privilege(attempt, 'public.store_settings', 'SELECT')
      or has_schema_privilege(attempt, 'shop_private', 'USAGE') then
      raise exception 'Unexpected access for %', attempt;
    end if;
  end loop;
  select count(*) into variants from public.product_variants where product_id = basket;
  if variants <> 2 or has_table_privilege('service_role', 'public.product_variant_values', 'INSERT') then
    raise exception 'Variant integrity boundary failed';
  end if;
end;
$$;

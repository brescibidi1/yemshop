create schema shop_private;
revoke all on schema shop_private from public, anon, authenticated;
grant usage on schema shop_private to service_role;

create type public.product_publication as enum ('draft', 'published', 'archived');
create type public.catalog_availability as enum ('confirmation', 'available', 'unavailable');
create type public.image_presentation as enum ('photo', 'cutout', 'detail');

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> ''),
  description text,
  illustration_path text check (btrim(illustration_path) <> ''),
  hero_title text,
  hero_description text,
  sort_order integer not null default 0 check (sort_order >= 0),
  is_visible boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> ''),
  reference text not null unique check (reference = btrim(reference) and reference <> ''),
  short_description text,
  description text[],
  care_instructions text[],
  regular_price_xof integer not null check (regular_price_xof >= 0),
  promotional_price_xof integer check (promotional_price_xof >= 0 and promotional_price_xof < regular_price_xof),
  effective_price_xof integer generated always as (coalesce(promotional_price_xof, regular_price_xof)) stored,
  publication public.product_publication not null default 'draft',
  published_at timestamptz,
  availability public.catalog_availability not null default 'confirmation',
  stock_quantity integer check (stock_quantity >= 0),
  is_featured boolean not null default false,
  is_new boolean not null default false,
  limited_availability boolean not null default false,
  merchandising_order integer not null default 0 check (merchandising_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  asset_path text not null check (btrim(asset_path) <> ''),
  alt_text text not null check (btrim(alt_text) <> ''),
  sort_order integer not null default 0 check (sort_order >= 0),
  is_primary boolean not null default false,
  presentation public.image_presentation not null default 'photo',
  unique (product_id, id),
  unique (product_id, asset_path),
  unique (product_id, sort_order) deferrable initially immediate
);
create unique index product_images_one_primary on public.product_images(product_id) where is_primary;

create table public.product_options (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  code text not null check (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> ''),
  sort_order integer not null default 0 check (sort_order >= 0),
  unique (product_id, code),
  unique (product_id, id)
);

create table public.product_option_values (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null,
  option_id uuid not null,
  label text not null check (btrim(label) <> ''),
  sort_order integer not null default 0 check (sort_order >= 0),
  foreign key (product_id, option_id) references public.product_options(product_id, id) on delete cascade,
  unique (product_id, option_id, label),
  unique (product_id, option_id, id)
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  reference text unique check (reference = btrim(reference) and reference <> ''),
  option_value_ids uuid[] not null default array[]::uuid[],
  regular_price_xof integer check (regular_price_xof >= 0),
  promotional_price_xof integer check (
    promotional_price_xof is null or
    (regular_price_xof is not null and promotional_price_xof >= 0 and promotional_price_xof < regular_price_xof)
  ),
  availability public.catalog_availability,
  stock_quantity integer check (stock_quantity >= 0),
  image_id uuid,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (product_id, image_id) references public.product_images(product_id, id) on delete set null (image_id),
  unique (product_id, id),
  unique (product_id, option_value_ids)
);

-- Maintained from the canonical combination by the variant trigger.
create table public.product_variant_values (
  product_id uuid not null,
  variant_id uuid not null,
  option_id uuid not null,
  option_value_id uuid not null,
  primary key (product_id, variant_id, option_id),
  foreign key (product_id, variant_id) references public.product_variants(product_id, id) on delete cascade,
  foreign key (product_id, option_id, option_value_id) references public.product_option_values(product_id, option_id, id) on delete restrict
);

create table public.product_specifications (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  label text not null check (btrim(label) <> ''),
  value text not null check (btrim(value) <> ''),
  sort_order integer not null default 0 check (sort_order >= 0),
  unique (product_id, sort_order) deferrable initially immediate
);

create table public.product_highlights (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  body text not null check (btrim(body) <> ''),
  sort_order integer not null default 0 check (sort_order >= 0),
  unique (product_id, sort_order) deferrable initially immediate
);

create table public.store_settings (
  singleton boolean primary key default true check (singleton),
  store_name text not null default 'YEM/SHOP' check (btrim(store_name) <> ''),
  country_code text not null default 'BJ' check (country_code ~ '^[A-Z]{2}$'),
  whatsapp_number text check (whatsapp_number ~ '^\+22901[0-9]{8}$'),
  instagram_username text,
  snapchat_username text,
  contact_email text,
  delivery_enabled boolean not null default true,
  pickup_enabled boolean not null default false,
  delivery_information text,
  pickup_information text,
  ordering_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not ordering_enabled or (whatsapp_number is not null and (delivery_enabled or pickup_enabled)))
);

create table shop_private.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index categories_visible_sort on public.categories(sort_order, id) where is_visible;
create index products_category on public.products(category_id);
create index products_published_recent on public.products(published_at desc, id) where publication = 'published';
create index products_published_category_price on public.products(category_id, effective_price_xof, id) where publication = 'published';
create index products_published_price on public.products(effective_price_xof, id) where publication = 'published';
create index products_published_availability on public.products(availability, id) where publication = 'published';
create index products_featured_order on public.products(merchandising_order, id) where publication = 'published' and is_featured;
create index variants_product_image on public.product_variants(product_id, image_id) where image_id is not null;
create index variant_values_value on public.product_variant_values(product_id, option_id, option_value_id);

create function shop_private.stamp_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create function shop_private.stamp_publication()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.publication = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;


-- Option-set changes and variant writes serialize on the product row.
create function shop_private.guard_option_set()
returns trigger language plpgsql set search_path = '' as $$
declare target_product uuid;
begin
  if tg_op = 'UPDATE' then
    if old.product_id is distinct from new.product_id or old.id is distinct from new.id then
      raise exception 'Option identity cannot change' using errcode = '23514';
    end if;
    return new;
  end if;

  target_product := case when tg_op = 'DELETE' then old.product_id else new.product_id end;
  update public.products set updated_at = now() where id = target_product;
  if exists (select from public.product_variants where product_id = target_product) then
    raise exception 'Remove existing variants before changing the product option set' using errcode = '23514';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create function shop_private.validate_variant()
returns trigger language plpgsql set search_path = '' as $$
declare
  expected_count integer;
  matched_count integer;
  selected_options integer;
begin
  if tg_op = 'UPDATE' and (new.id is distinct from old.id or new.product_id is distinct from old.product_id) then
    raise exception 'Variant identity cannot change' using errcode = '23514';
  end if;

  update public.products set updated_at = now() where id = new.product_id;
  if new.option_value_ids is null then
    raise exception 'Variant combination must be provided' using errcode = '23514';
  end if;

  select count(*) into expected_count from public.product_options where product_id = new.product_id;
  select count(*), count(distinct option_id) into matched_count, selected_options
  from public.product_option_values
  where product_id = new.product_id and id = any(new.option_value_ids);

  if cardinality(new.option_value_ids) <> expected_count
    or matched_count <> expected_count or selected_options <> expected_count then
    raise exception 'A variant must have exactly one value from each option of its product' using errcode = '23514';
  end if;

  new.option_value_ids := array(select value from unnest(new.option_value_ids) as option_values(value) order by value);
  return new;
end;
$$;

create function shop_private.sync_variant_values()
returns trigger language plpgsql security definer set search_path = '' as $$
declare linked_count integer;
begin
  if tg_op = 'UPDATE' and new.option_value_ids = old.option_value_ids then return new; end if;

  delete from public.product_variant_values where product_id = new.product_id and variant_id = new.id;
  insert into public.product_variant_values(product_id, variant_id, option_id, option_value_id)
    select value.product_id, new.id, value.option_id, value.id
    from public.product_option_values as value
    where value.product_id = new.product_id and value.id = any(new.option_value_ids);

  get diagnostics linked_count = row_count;
  if linked_count <> cardinality(new.option_value_ids) then
    raise exception 'Selected option values no longer exist' using errcode = '23503';
  end if;
  return new;
end;
$$;

create trigger categories_stamp before update on public.categories
  for each row execute function shop_private.stamp_update();
create trigger products_stamp before update on public.products
  for each row execute function shop_private.stamp_update();
create trigger products_publish before insert or update on public.products
  for each row execute function shop_private.stamp_publication();
create trigger options_guard before insert or update or delete on public.product_options
  for each row execute function shop_private.guard_option_set();
create trigger variants_validate before insert or update of id, product_id, option_value_ids on public.product_variants
  for each row execute function shop_private.validate_variant();
create trigger variants_stamp before update on public.product_variants
  for each row execute function shop_private.stamp_update();
create trigger variants_sync after insert or update of option_value_ids on public.product_variants
  for each row execute function shop_private.sync_variant_values();
create trigger settings_stamp before update on public.store_settings
  for each row execute function shop_private.stamp_update();
create trigger admin_users_stamp before update on shop_private.admin_users
  for each row execute function shop_private.stamp_update();

do $$
declare target_table regclass;
begin
  foreach target_table in array array[
    'public.categories', 'public.products', 'public.product_images', 'public.product_options',
    'public.product_option_values', 'public.product_variants', 'public.product_variant_values',
    'public.product_specifications', 'public.product_highlights', 'public.store_settings',
    'shop_private.admin_users'
  ]::regclass[] loop
    execute format('alter table %s enable row level security', target_table);
    execute format('revoke all on table %s from public, anon, authenticated, service_role', target_table);
    execute format('grant select on table %s to service_role', target_table);
    if target_table <> 'public.product_variant_values'::regclass then
      execute format('grant insert, update, delete on table %s to service_role', target_table);
    end if;
  end loop;
end;
$$;

revoke all on all functions in schema shop_private from public, anon, authenticated, service_role;

insert into public.store_settings default values;

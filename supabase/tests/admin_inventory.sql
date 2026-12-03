-- Run against a disposable database after the inventory migration.
begin;
do $$
declare
  visible_id uuid := gen_random_uuid();
  hidden_id uuid := gen_random_uuid();
  first_id uuid := gen_random_uuid();
  hidden_product uuid := gen_random_uuid();
  result jsonb;
  rejected boolean := false;
begin
  if has_function_privilege('anon','public.admin_inventory(text,uuid,text,text,boolean,integer,integer,text,integer)','execute')
    or has_function_privilege('authenticated','public.admin_change_publication(uuid[],text)','execute') then
    raise exception 'inventory authorization leaked';
  end if;

  insert into public.categories(id,slug,name,is_visible) values
    (visible_id,'test-inventory-visible','Visible',true), (hidden_id,'test-inventory-hidden','Masquée',false);
  insert into public.products(id,category_id,slug,name,reference,regular_price_xof,promotional_price_xof) values
    (first_id,visible_id,'test-inventory-one','Sneaker 50%','TEST-INVENTORY-01',1000,800),
    (hidden_product,hidden_id,'test-inventory-two','Casquette','TEST-INVENTORY-02',2000,null);

  result := public.admin_inventory('%',visible_id,'draft','confirmation',true,0,1000,'price-asc',99);
  if result->>'matches'<>'1' or result->>'page'<>'1' or result#>>'{products,0,id}'<>first_id::text then
    raise exception 'literal search, filtering or page clamp failed';
  end if;

  begin
    perform public.admin_change_publication(array[first_id,hidden_product],'publish');
  exception when raise_exception then
    if sqlerrm<>'inventory_category_hidden' then raise; end if;
    rejected := true;
  end;
  if not rejected or (select publication from public.products where id=first_id)<>'draft' then
    raise exception 'publishing did not fail atomically';
  end if;
  if public.admin_change_publication(array[first_id],'publish')<>1 then raise exception 'publish failed'; end if;
  result := public.admin_inventory('TEST-INVENTORY-01',null,'online','',false,null,null,'updated',1);
  if result->>'matches'<>'1' then raise exception 'published product not searchable'; end if;
  perform public.admin_change_publication(array[first_id],'hide');
  if (select publication from public.products where id=first_id)<>'draft' then raise exception 'hide failed'; end if;
  if public.admin_change_publication(array[first_id,hidden_product],'archive')<>2 then raise exception 'archive failed'; end if;
  if public.admin_change_publication(array[first_id,hidden_product],'restore')<>2 then raise exception 'restore failed'; end if;
  if exists(select 1 from public.products where id=any(array[first_id,hidden_product]) and publication<>'draft') then
    raise exception 'restore unexpectedly published a product';
  end if;
end;
$$;
rollback;

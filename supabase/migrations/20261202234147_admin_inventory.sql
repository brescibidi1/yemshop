create function public.admin_inventory(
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
      case when p.stock_quantity=0 or p.availability='unavailable' then 'unavailable'
        when p.availability='confirmation' then 'confirmation'
        when p.stock_quantity is null then 'untracked' else 'available' end as availability
    from public.products p join public.categories c on c.id=p.category_id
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

create function public.admin_change_publication(ids uuid[], action text)
returns integer language plpgsql set search_path = ''
as $$
declare selected_count integer; changed integer; source public.product_publication; target public.product_publication;
begin
  if coalesce(cardinality(ids),0) not between 1 and 12 or
    (select count(distinct id) from unnest(ids) as id) <> cardinality(ids) then
    raise exception 'invalid_inventory_batch' using errcode='P0001';
  end if;
  case action
    when 'publish' then source := 'draft'; target := 'published';
    when 'hide' then source := 'published'; target := 'draft';
    when 'archive' then target := 'archived';
    when 'restore' then source := 'archived'; target := 'draft';
    else raise exception 'invalid_inventory_action' using errcode='P0001';
  end case;

  perform p.id from public.products p where p.id=any(ids) order by p.id for update;
  get diagnostics selected_count = row_count;
  if selected_count <> cardinality(ids) or exists (
    select 1 from public.products p where p.id=any(ids)
    and (case when action='archive' then p.publication='archived' else p.publication<>source end)
  ) then raise exception 'inventory_state_conflict' using errcode='P0001'; end if;

  if action='publish' then
    perform c.id from public.categories c where c.id in (select p.category_id from public.products p where p.id=any(ids))
      order by c.id for share;
    if exists (select 1 from public.products p join public.categories c on c.id=p.category_id
      where p.id=any(ids) and not c.is_visible) then
      raise exception 'inventory_category_hidden' using errcode='P0001';
    end if;
  end if;
  update public.products set publication=target where id=any(ids);
  get diagnostics changed = row_count;
  return changed;
end;
$$;

revoke all on function public.admin_inventory(text,uuid,text,text,boolean,integer,integer,text,integer),
  public.admin_change_publication(uuid[],text) from public, anon, authenticated;
grant execute on function public.admin_inventory(text,uuid,text,text,boolean,integer,integer,text,integer),
  public.admin_change_publication(uuid[],text) to service_role;

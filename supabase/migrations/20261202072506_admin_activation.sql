alter table shop_private.admin_users add column activated_at timestamptz;
update shop_private.admin_users set activated_at = now() where is_active;

create function public.admin_access(account_id uuid)
returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when not is_active then 'denied'
    when activated_at is null then 'pending'
    else 'active'
  end
  from shop_private.admin_users where user_id = account_id;
$$;

create function public.activate_admin(account_id uuid)
returns boolean
language sql security definer set search_path = ''
as $$
  with activated as (
    update shop_private.admin_users set activated_at = now()
    where user_id = account_id and is_active and activated_at is null
    returning user_id
  )
  select exists (select 1 from activated);
$$;

revoke all on function public.admin_access(uuid), public.activate_admin(uuid) from public, anon, authenticated, service_role;
grant execute on function public.admin_access(uuid), public.activate_admin(uuid) to service_role;

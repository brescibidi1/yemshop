alter table shop_private.admin_users
  add column sessions_valid_after timestamptz not null default '-infinity',
  add column activation_link_digest text,
  add column activation_link_expires_at timestamptz;

create table shop_private.admin_sessions (
  session_id uuid primary key references auth.sessions(id) on delete cascade,
  user_id uuid not null references shop_private.admin_users(user_id) on delete cascade
);

create table shop_private.admin_recovery_limits (
  bucket text primary key,
  expires_at timestamptz not null,
  requests integer not null
);

alter table shop_private.admin_sessions enable row level security;
alter table shop_private.admin_recovery_limits enable row level security;
revoke all on shop_private.admin_sessions, shop_private.admin_recovery_limits from public, anon, authenticated, service_role;

create function public.admin_session_active(account_id uuid, auth_session_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from shop_private.admin_sessions a
    join shop_private.admin_users u on u.user_id = a.user_id
    join auth.sessions s on s.id = a.session_id and s.user_id = u.user_id
    where a.session_id = auth_session_id and a.user_id = account_id
      and u.is_active and u.activated_at is not null
      and s.created_at >= u.sessions_valid_after
      and (s.not_after is null or s.not_after > now())
  );
$$;

create function public.admit_admin_session(account_id uuid, auth_session_id uuid, finish_activation boolean)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare account shop_private.admin_users;
begin
  select * into account from shop_private.admin_users where user_id = account_id for update;
  if not found or not account.is_active or (account.activated_at is null) <> finish_activation then
    return false;
  end if;

  insert into shop_private.admin_sessions (session_id, user_id)
  select id, user_id from auth.sessions where id = auth_session_id and user_id = account_id
    and created_at >= account.sessions_valid_after and (not_after is null or not_after > now())
  on conflict (session_id) do nothing;
  if not found and not exists (select 1 from shop_private.admin_sessions
    where session_id = auth_session_id and user_id = account_id) then
    return false;
  end if;

  if finish_activation then
    if not public.activate_admin(account_id) then
      raise exception 'Admin activation did not complete';
    end if;
    update shop_private.admin_users set activation_link_digest = null, activation_link_expires_at = null
    where user_id = account_id;
  end if;
  return public.admin_session_active(account_id, auth_session_id);
end;
$$;

create function public.invalidate_admin_sessions(account_id uuid)
returns void
language sql security definer set search_path = ''
as $$
  update shop_private.admin_users set sessions_valid_after = clock_timestamp() where user_id = account_id;
  delete from shop_private.admin_sessions where user_id = account_id;
$$;

create function public.admin_activation_link_owner(link_digest text)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select user_id from shop_private.admin_users where is_active and activated_at is null
    and activation_link_digest = link_digest and activation_link_expires_at > now();
$$;

create function public.admin_provisioning_status(email_address text)
returns table (account_id uuid, state text, operator_created boolean, password_set boolean)
language sql stable security definer set search_path = ''
as $$
  select u.id, case when a.user_id is null then 'unassigned' else public.admin_access(u.id) end,
    coalesce(u.raw_app_meta_data->>'sneaklab_provisioning' = 'operator', false),
    coalesce(u.encrypted_password <> '', false)
  from auth.users u left join shop_private.admin_users a on a.user_id = u.id
  where lower(u.email) = email_address;
$$;

create function public.record_admin_activation_link(account_id uuid, email_address text, link_digest text, allow_existing boolean)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from auth.users where id = account_id and lower(email) = email_address for update;
  if not found then return false; end if;

  insert into shop_private.admin_users (user_id)
  select id from auth.users where id = account_id and raw_app_meta_data->>'sneaklab_provisioning' = 'operator'
  on conflict (user_id) do nothing;
  if not found and not allow_existing then return false; end if;

  update shop_private.admin_users set activation_link_digest = link_digest,
    activation_link_expires_at = now() + interval '1 hour'
  where user_id = account_id and is_active and activated_at is null;
  return found;
end;
$$;

create function public.allow_admin_recovery(email_address text, email_digest text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  -- Serialize the shared budget and cleanup across server instances.
  perform pg_catalog.pg_advisory_xact_lock(521078412);
  delete from shop_private.admin_recovery_limits where expires_at <= now();
  if exists (select 1 from shop_private.admin_recovery_limits where bucket = email_digest) then
    return false;
  end if;

  insert into shop_private.admin_recovery_limits as limits (bucket, expires_at, requests)
  values ('global', now() + interval '1 hour', 1)
  on conflict (bucket) do update set requests = limits.requests + 1 where limits.requests < 30;
  if not found then return false; end if;
  insert into shop_private.admin_recovery_limits values (email_digest, now() + interval '1 minute', 1);

  return exists (select 1 from auth.users u join shop_private.admin_users a on a.user_id = u.id
    where lower(u.email) = email_address and a.is_active and a.activated_at is not null);
end;
$$;

do $$
declare signature regprocedure;
begin
  foreach signature in array array[
    'public.admin_session_active(uuid,uuid)', 'public.admit_admin_session(uuid,uuid,boolean)',
    'public.invalidate_admin_sessions(uuid)', 'public.admin_activation_link_owner(text)',
    'public.admin_provisioning_status(text)', 'public.record_admin_activation_link(uuid,text,text,boolean)',
    'public.allow_admin_recovery(text,text)'
  ]::regprocedure[] loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', signature);
    execute format('grant execute on function %s to service_role', signature);
  end loop;
end;
$$;

-- Run after the migrations on a disposable local stack.
begin;

do $$
declare
  account uuid := gen_random_uuid();
  outsider uuid := gen_random_uuid();
  invite_session uuid := gen_random_uuid();
  recovery_session uuid := gen_random_uuid();
  test_email text := 'admin-test-' || account || '@example.test';
begin
  if has_function_privilege('anon', 'public.admit_admin_session(uuid,uuid,boolean)', 'execute')
    or has_function_privilege('authenticated', 'public.record_admin_activation_link(uuid,text,text,boolean)', 'execute') then
    raise exception 'Non-operator role has access to a privileged function';
  end if;

  insert into auth.users (id, email, raw_app_meta_data)
  values (account, test_email, '{"sneaklab_provisioning":"operator"}'),
    (outsider, 'outsider-' || outsider || '@example.test', '{}');

  if public.record_admin_activation_link(outsider, 'outsider-' || outsider || '@example.test', 'test-digest', true) then
    raise exception 'An existing unrelated identity was promoted';
  end if;
  if not public.record_admin_activation_link(account, test_email, 'test-digest', false) then
    raise exception 'Initial provisioning failed';
  end if;
  if public.record_admin_activation_link(account, test_email, 'duplicate', false) then
    raise exception 'Implicit duplicate provisioning was allowed';
  end if;
  if public.admin_activation_link_owner('test-digest') is distinct from account then
    raise exception 'Invitation was not bound to the expected identity';
  end if;
  update shop_private.admin_users set activation_link_expires_at = now() - interval '1 second' where user_id = account;
  if public.admin_activation_link_owner('test-digest') is not null then
    raise exception 'An expired activation link is still accepted';
  end if;
  if not public.record_admin_activation_link(account, test_email, 'retry', true) then
    raise exception 'Explicit pending-account recovery failed';
  end if;
  if public.admin_activation_link_owner('retry') is distinct from account then
    raise exception 'Replacement invitation does not match the expected identity';
  end if;

  insert into auth.sessions (id, user_id, created_at)
  values (invite_session, account, now()), (recovery_session, account, now());

  -- Represent a completed Auth write followed by a failure before the admission RPC.
  update auth.users set raw_user_meta_data = '{"display_name":"Pending admin test"}' where id = account;
  if public.admin_access(account) <> 'pending' or public.admit_admin_session(account, invite_session, false)
    or public.admin_session_active(account, invite_session) then
    raise exception 'Auth update alone granted administration';
  end if;
  if not public.admit_admin_session(account, invite_session, true) then
    raise exception 'Verified activation failed';
  end if;
  if not public.admin_session_active(account, invite_session) then
    raise exception 'Verified activation did not admit the expected session';
  end if;
  if public.admin_activation_link_owner('retry') is not null
    or public.admin_session_active(account, recovery_session) then
    raise exception 'A consumed link or an unadmitted session remained eligible';
  end if;

  if not public.allow_admin_recovery(test_email, 'test-email-digest') then
    raise exception 'Initial recovery request was refused';
  end if;
  if public.allow_admin_recovery(test_email, 'test-email-digest') then
    raise exception 'Recovery cooldown did not block the second request';
  end if;

  update shop_private.admin_users set is_active = false where user_id = account;
  if public.admin_session_active(account, invite_session)
    or public.admit_admin_session(account, recovery_session, false) then
    raise exception 'A disabled administrator retained access';
  end if;
  update shop_private.admin_users set is_active = true where user_id = account;
  perform public.invalidate_admin_sessions(account);
  if public.admin_session_active(account, invite_session) then
    raise exception 'Application session survived invalidation';
  end if;
end;
$$;

rollback;

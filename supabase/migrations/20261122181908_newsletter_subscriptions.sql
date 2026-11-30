create table public.newsletter_subscriptions (
  email text primary key check (char_length(email) <= 254 and email = lower(email)),
  requested_at timestamptz not null default now()
);

alter table public.newsletter_subscriptions enable row level security;
revoke all on public.newsletter_subscriptions from public, anon, authenticated, service_role;
grant insert, select (email) on public.newsletter_subscriptions to service_role;

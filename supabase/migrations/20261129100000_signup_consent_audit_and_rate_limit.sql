alter table private.account_policy_acceptances
  add column if not exists document_hash text,
  add column if not exists acceptance_ip text,
  add column if not exists user_agent text;

create table if not exists private.signup_rate_limit_events (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists signup_rate_limit_events_ip_created_idx
  on private.signup_rate_limit_events (ip_hash, created_at desc);

alter table private.signup_rate_limit_events enable row level security;
revoke all on private.signup_rate_limit_events from public, anon, authenticated;
grant select, insert, delete on private.signup_rate_limit_events to service_role;
grant usage, select on sequence private.signup_rate_limit_events_id_seq to service_role;
drop policy if exists service_role_backend_access on private.signup_rate_limit_events;
create policy service_role_backend_access on private.signup_rate_limit_events
  for all to service_role using (true) with check (true);

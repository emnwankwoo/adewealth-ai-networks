-- Table for audit form submissions from adewealth-ai-networks.
-- Run once in the Supabase SQL editor (or apply as a migration).

create table if not exists public.audit_requests (
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),
  name          text not null check (char_length(name) between 1 and 120),
  email         text not null check (char_length(email) <= 200),
  business_type text not null,
  bottleneck    text not null,
  team_size     text not null,
  status        text not null default 'new' check (status in ('new','contacted','booked','closed')),
  country       text,
  user_agent    text
);

-- Lock the table down: only the Worker (using the secret key) can write.
-- No public read or write policies are created on purpose.
alter table public.audit_requests enable row level security;

-- Explicit grants: the public site roles get nothing; the Worker's secret key
-- (service_role) can insert new requests and read/update them for follow-up.
revoke all on table public.audit_requests from anon, authenticated;
grant select, insert, update on table public.audit_requests to service_role;

create index if not exists audit_requests_created_at_idx on public.audit_requests (created_at desc);

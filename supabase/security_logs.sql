-- Supabase schema for Anti-Bot System
-- Creates/updates: security_logs table with fingerprint column.

-- 1) Create table if it doesn't exist
create table if not exists public.security_logs (
  id bigserial primary key,
  user_id uuid null,
  ip text not null,
  fingerprint text null,
  action text not null,
  blocked boolean not null default false,
  reason text null,
  created_at timestamptz not null default now()
);

-- 2) Helpful indexes
create index if not exists security_logs_ip_action_time_idx
  on public.security_logs (ip, action, created_at);

create index if not exists security_logs_fingerprint_action_time_idx
  on public.security_logs (fingerprint, action, created_at);


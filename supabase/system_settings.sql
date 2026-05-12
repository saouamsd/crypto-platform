-- System-wide settings (key/value)
-- Used by Maintenance Mode: key='maintenance', value='true' | 'false'

create table if not exists public.system_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

create or replace function public.set_system_setting(p_key text, p_value text)
returns void
language plpgsql
security definer
as $$
begin
  insert into public.system_settings(key, value, updated_at)
  values (p_key, p_value, now())
  on conflict (key)
  do update set value = excluded.value, updated_at = now();
end;
$$;


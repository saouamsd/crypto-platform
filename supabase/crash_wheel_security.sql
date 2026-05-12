-- Production-grade security schema for Crash + Wheel

-- Crash game sessions
create table if not exists public.crash_games (
  id bigserial primary key,
  user_id uuid not null,
  session_token text not null unique,
  status text not null default 'started',
  bet numeric not null,
  cashout_multiplier_requested numeric null,
  crash_point numeric not null,
  // cashout multiplier actually used by server
  cashout_multiplier numeric null,
  profit numeric not null default 0,
  result text not null default 'pending',
  started_at timestamptz not null default now(),
  cashed_out_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists crash_games_user_started_idx on public.crash_games (user_id, started_at desc);
create index if not exists crash_games_session_token_idx on public.crash_games (session_token);

-- Wheel game spins
create table if not exists public.wheel_games (
  id bigserial primary key,
  user_id uuid not null,
  reward numeric not null,
  status text not null default 'completed',
  result text not null default 'win',
  session_token text not null unique,
  started_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists wheel_games_user_started_idx on public.wheel_games (user_id, started_at desc);
create index if not exists wheel_games_session_token_idx on public.wheel_games (session_token);

-- Analytics / aggregates per user
create table if not exists public.user_game_stats (
  user_id uuid primary key,
  crash_played_count bigint not null default 0,
  crash_wins_count bigint not null default 0,
  crash_losses_count bigint not null default 0,
  crash_profit numeric not null default 0,
  crash_loss numeric not null default 0,

  wheel_spins_count bigint not null default 0,
  wheel_wins_count bigint not null default 0,
  wheel_losses_count bigint not null default 0,
  wheel_profit numeric not null default 0,
  wheel_loss numeric not null default 0,

  updated_at timestamptz not null default now()
);

-- Helpful unique constraints for idempotency
-- Update timestamps
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists crash_games_set_updated_at on public.crash_games;
create trigger crash_games_set_updated_at
before update on public.crash_games
for each row execute procedure public.set_updated_at();

drop trigger if exists user_game_stats_set_updated_at on public.user_game_stats;
create trigger user_game_stats_set_updated_at
before update on public.user_game_stats
for each row execute procedure public.set_updated_at();

-- RLS is app-dependent. Assuming you already have RLS rules for balances.
-- For these tables, enforce server-side writes using service role only.


create table if not exists public.favorites (
  id bigint generated always as identity primary key,
  user_key uuid not null,
  meal_id text not null,
  meal_name text not null check (char_length(meal_name) between 1 and 100),
  thumbnail_url text not null default '',
  category text not null default '',
  area text not null default '',
  created_at timestamptz not null default now(),
  unique (user_key, meal_id)
);
create table if not exists public.meal_cache (
  meal_id text primary key,
  data jsonb not null,
  fetched_at timestamptz not null default now()
);
alter table public.favorites enable row level security;
alter table public.meal_cache enable row level security;
revoke all on public.favorites, public.meal_cache from anon, authenticated;
grant select, insert, update, delete on public.favorites, public.meal_cache to service_role;
grant usage, select on sequence public.favorites_id_seq to service_role;

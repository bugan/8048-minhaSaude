create table public.measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('glucose','weight')),
  value numeric not null,
  "timestamp" timestamptz not null,
  context text check (context in ('jejum','pre-refeicao','pos-refeicao','antes-dormir','madrugada')),
  note text,
  created_at timestamptz not null default now()
);
create index measurements_user_ts_idx on public.measurements (user_id, "timestamp" desc);

create table public.user_prefs (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  settings jsonb not null default '{}',
  goals jsonb not null default '{}',
  theme text not null default 'system' check (theme in ('system','light','dark'))
);

alter table public.measurements enable row level security;
alter table public.user_prefs enable row level security;

create policy "own measurements" on public.measurements for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own prefs" on public.user_prefs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Run once in Supabase SQL Editor to enable official economic and rate data.
create table if not exists public.market_economic_data (
  metric_id   text primary key,
  category    text not null check (category in ('indicator', 'rate')),
  name        text not null,
  value       numeric not null,
  previous    numeric not null,
  unit        text not null,
  frequency   text not null,
  period      text not null,
  series      jsonb not null default '[]'::jsonb,
  source_name text not null,
  source_url  text not null,
  updated_at  timestamptz not null default now()
);

alter table public.market_economic_data enable row level security;
drop policy if exists "Public read market_economic_data" on public.market_economic_data;
create policy "Public read market_economic_data"
  on public.market_economic_data
  for select to anon, authenticated
  using (true);

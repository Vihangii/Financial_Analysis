-- ============================================================
-- Athena: tables for real news + stock market data
-- Run this once in Supabase -> SQL Editor
-- ============================================================

-- 1. Financial news
create table if not exists news (
  id            bigserial primary key,
  title         text not null,
  url           text unique not null,        -- unique = no duplicate articles
  summary       text,
  source        text,
  region        text not null default 'global',
  published_at  timestamptz,
  scraped_at    timestamptz default now()
);

create index if not exists news_region_published_at_idx
  on news (region, published_at desc);

-- 2. Latest price for each stock / index / currency (one row per ticker)
create table if not exists market_quotes (
  ticker      text primary key,               -- e.g. ^STI, D05.SI, SGD=X
  name        text not null,                  -- e.g. Straits Times Index, DBS
  category    text,                           -- index | stock | reit | fx
  price       numeric,
  change      numeric,                        -- price change vs previous day
  change_pct  numeric,                        -- % change vs previous day
  currency    text default 'SGD',
  as_of       date,                           -- trading day of the price
  updated_at  timestamptz default now()
);

-- 3. Daily closing prices (for charts on the Markets page)
create table if not exists market_history (
  ticker  text not null,
  date    date not null,
  close   numeric,
  primary key (ticker, date)                  -- one price per ticker per day
);

-- 4. Latest official Singapore indicators and interest-rate benchmarks
create table if not exists market_economic_data (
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

-- ------------------------------------------------------------
-- Security: dashboard can READ, only the scraper (service key) can WRITE
-- ------------------------------------------------------------
alter table news           enable row level security;
alter table market_quotes  enable row level security;
alter table market_history enable row level security;
alter table market_economic_data enable row level security;

create policy "Public read news"           on news           for select using (true);
create policy "Public read market_quotes"  on market_quotes  for select using (true);
create policy "Public read market_history" on market_history for select using (true);
create policy "Public read market_economic_data" on market_economic_data for select using (true);

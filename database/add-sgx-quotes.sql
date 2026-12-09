-- One current delayed quote per SGX ticker. This table intentionally stores no history.
create table if not exists public.quotes (
  symbol text primary key,
  price numeric not null,
  prev_close numeric not null,
  change numeric not null,
  quote_ts timestamptz not null,
  fetched_at timestamptz not null default now(),
  status text not null default 'delayed'
);

alter table public.quotes enable row level security;

revoke all on table public.quotes from public, anon, authenticated;
grant select on table public.quotes to anon;

drop policy if exists "Public read delayed quotes" on public.quotes;
create policy "Public read delayed quotes"
  on public.quotes
  for select
  to anon
  using (true);

create or replace function public.upsert_quote_if_newer(
  p_symbol text,
  p_price numeric,
  p_prev_close numeric,
  p_change numeric,
  p_quote_ts timestamptz,
  p_fetched_at timestamptz,
  p_status text
)
returns setof public.quotes
language sql
security definer
set search_path = ''
as $function$
  insert into public.quotes as current_quote (
    symbol, price, prev_close, change, quote_ts, fetched_at, status
  )
  values (
    p_symbol, p_price, p_prev_close, p_change, p_quote_ts, p_fetched_at, p_status
  )
  on conflict (symbol) do update
  set price = excluded.price,
      prev_close = excluded.prev_close,
      change = excluded.change,
      quote_ts = excluded.quote_ts,
      fetched_at = excluded.fetched_at,
      status = excluded.status
  where excluded.quote_ts > current_quote.quote_ts
  returning current_quote.*;
$function$;

revoke all on function public.upsert_quote_if_newer(text, numeric, numeric, numeric, timestamptz, timestamptz, text)
  from public, anon, authenticated;
grant execute on function public.upsert_quote_if_newer(text, numeric, numeric, numeric, timestamptz, timestamptz, text)
  to service_role;

do $publication$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'quotes'
  ) then
    alter publication supabase_realtime add table public.quotes;
  end if;
end
$publication$;

-- After invoking refresh-quotes, inspect the current rows and measured source lag.
select
  symbol,
  price,
  prev_close,
  change,
  quote_ts,
  fetched_at,
  status,
  round(extract(epoch from (now() - quote_ts)) / 60.0, 1) as quote_lag_minutes
from public.quotes
order by symbol;

-- Expected: anon_can_select = true; all anon write privileges = false.
select
  has_table_privilege('anon', 'public.quotes', 'select') as anon_can_select,
  has_table_privilege('anon', 'public.quotes', 'insert') as anon_can_insert,
  has_table_privilege('anon', 'public.quotes', 'update') as anon_can_update,
  has_table_privilege('anon', 'public.quotes', 'delete') as anon_can_delete;

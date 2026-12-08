-- Run once in Supabase SQL Editor to enable the Singapore / Global news filter.
alter table public.news
  add column if not exists region text not null default 'global';

create index if not exists news_region_published_at_idx
  on public.news (region, published_at desc);

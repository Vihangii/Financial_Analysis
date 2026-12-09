# Athena — Financial Adviser Workstation

An AI-assisted planning dashboard for financial advisers in Singapore. It's a static front-end with no build step: plain HTML, CSS and JavaScript.

## Run it

Open `index.html` in a browser. A local server works better, because it keeps fonts and storage consistent:

```bash
npx serve .            # or: python -m http.server 8080
```

**Demo login:** `james@athena.com` / `Data#123`

## Pages

| Page | What it does |
|---|---|
| **Login** | Singapore skyline hero, glass sign-in card, password peek, error handling and a market ticker tape |
| **Talk to my Products** | AI assistant that answers from the product shelf and client book: compare funds, find products for a named client, check the market outlook and spot idle cash |
| **Dashboard** | KPIs, AUM trend, AUM by product type, key opportunities, upcoming activities and a sales gauge |
| **CRM** | 128 clients with tabs, search, sorting, paging, a client detail panel (goals, portfolio, plans, interactions), Add Client and CSV export |
| **Market Products** | 27-product shelf with category tabs, filters, NAV charts, side-by-side compare (up to 3) and Recommend to Client |
| **Market & News** | STI, S-REIT, USD/SGD and SORA, STI chart (1D–YTD), top movers, insights, news, economic calendar, indicators, rates and research |
| **Client Planning** | Eight-step gated advice journey (Lead, KYC/CDD, Client checks, Fact-find/CKA, Recommend, Sign, Call-back, Submit). Each gate stays locked until all its checks are evidenced, and every step is written to an audit trail |
| **Sales & Goals** | Monthly sales against target, annual goal gauge and projection, goals, sales mix and pipeline funnel |
| **Reports & Insights** | AI insights, AUM by risk profile, AUM bands, and a report library with preview and CSV download |
| **Settings** | Profile, light, dark or system theme, notification and security toggles, demo-data reset and sign out |

Other features: global search (press `/`), a notifications menu, dark mode, and a responsive layout down to phone width.

## Structure

```
index.html            login page
app.html              app shell (sidebar, top bar, router)
css/login.css         login styles
css/app.css           app design tokens (light/dark) and components
js/auth.js            session, theme and localStorage helpers
js/icons.js           inline SVG icon set
js/data.js            seeded demo data (clients, products, market, sales, cases)
js/charts.js          SVG charts: line, sparkline, donut, bars, gauge, with tooltips
js/app.js             routing, formatting, modals, toasts, search
js/pages/*.js         page modules
assets/               login photo and favicon
```

## Notes

- **Demo only:** credentials are checked in the browser, which is not secure. Put a real identity provider in front of this before any production use.
- The SGX Delayed Quotes panel reads one current row per ticker from `public.quotes` and listens for Supabase Realtime changes, with a 60-second polling fallback. Its source is Yahoo Finance's unofficial chart endpoint; values are delayed (often about 8–13 minutes, but the delay varies) and are not real-time. `database/add-sgx-quotes.sql` creates the table, anon read-only RLS, Realtime publication membership, and newer-timestamp-only upsert function. See `supabase/functions/refresh-quotes/index.ts` and `database/schedule-refresh-quotes.sql` for the Edge Function and Vault-backed cron setup.
- The legacy `market_quotes` table continues to provide daily index and FX snapshots. The daily scraper no longer writes `market_history`; the Market Overview STI chart includes a 1Y range, and the `refresh-quotes` Edge Function upserts up to one year of Yahoo Finance daily closes at 17:00 SGT. After deploying the function, send `x-refresh-sti-history: true` with the existing `x-cron-secret` header to populate the history immediately. Singapore economic indicators and interest-rate benchmarks follow each source's monthly or quarterly release cadence. Client, portfolio, AUM, sales, goals, activity, product, and economic-calendar figures remain illustrative demo data from `js/data.js`.
- The Dashboard and News & Analysis page offer topic filters (including markets, economy, property, technology, weather and travel), alongside the existing region and publisher filters. Topics are inferred from article titles and summaries; categories can be empty when the connected feeds have no matching stories. News refreshes every five minutes while the app is open. Run `database/add-news-region.sql` once in Supabase SQL Editor before deploying the region filter.
- Run `database/add-economic-data.sql` once in Supabase SQL Editor, then run the daily GitHub Actions workflow to populate the official indicator and rate table. Until it has data, the macro tabs clearly show illustrative demo values. Sources include SingStat Table Builder and MOM data on data.gov.sg; the official PMI replacement is industrial production growth, and the rates tab uses the verified SORA, Treasury-bill and SGS yield series.
- The GitHub Actions workflow `.github/workflows/daily-update.yml` runs the data scraper daily at 7:07 AM Singapore time.
- Changes you make (added clients, case progress, bookmarks, preferences) are saved in `localStorage`. **Settings → Demo data → Reset** clears them.

/* Athena — LiveData: reads the REAL news and market data that scraper/collect_data.py
 * saves to Supabase. Plain JavaScript (no build step, no library): it calls Supabase's
 * REST API directly with fetch().
 *
 * ─── SETUP ────────────────────────────────────────────────────────────────────────────
 * Replace the two placeholders below with your values from
 * Supabase → Project Settings → API:
 *   SUPABASE_URL         → the Project URL, e.g. https://abcd1234.supabase.co
 *   SUPABASE_PUBLIC_KEY  → the "anon" / "publishable" key (safe to use in a browser)
 *
 * NEVER put the service_role / secret key in this file (or any .js file). It would be
 * visible to everyone who opens the site and would let them write to your database.
 * The secret key belongs only in GitHub Secrets, for the Python collector.
 * ──────────────────────────────────────────────────────────────────────────────────── */
(function () {
  const SUPABASE_URL = 'SUPABASE_URL';
  const SUPABASE_PUBLIC_KEY = 'SUPABASE_PUBLIC_KEY';

  const TIMEOUT_MS = 8000;

  /* Refuse to run with a secret key, so a mistake can't silently expose it to users. */
  function looksSecret(key) {
    if (/^sb_secret_/i.test(key)) return true;
    const parts = key.split('.');
    if (parts.length === 3) {
      try {
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (payload && payload.role === 'service_role') return true;
      } catch (e) { /* not a JWT — fine */ }
    }
    return false;
  }

  function isConfigured() {
    return /^https:\/\/[^/]+$/.test(SUPABASE_URL.replace(/\/+$/, '')) &&
      SUPABASE_PUBLIC_KEY && SUPABASE_PUBLIC_KEY !== 'SUPABASE_PUBLIC_KEY';
  }

  async function query(table, params) {
    if (!isConfigured()) throw new Error('LiveData: SUPABASE_URL / SUPABASE_PUBLIC_KEY not set in js/live-data.js');
    if (looksSecret(SUPABASE_PUBLIC_KEY)) {
      throw new Error('LiveData: refusing to use a service_role/secret key in the browser. Use the anon/publishable key.');
    }
    const url = `${SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/${table}?${new URLSearchParams(params)}`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { headers: { apikey: SUPABASE_PUBLIC_KEY, Accept: 'application/json' }, signal: ctrl.signal });
      if (!res.ok) throw new Error(`LiveData: ${table} request failed (${res.status})`);
      const rows = await res.json();
      if (!Array.isArray(rows)) throw new Error(`LiveData: unexpected response for ${table}`);
      return rows;
    } finally {
      clearTimeout(timer);
    }
  }

  // Each request is made at most once per page load; later calls reuse the result.
  const cache = new Map();
  function cached(key, fn) {
    if (!cache.has(key)) cache.set(key, fn().catch((e) => { cache.delete(key); throw e; }));
    return cache.get(key);
  }

  const num = (v) => (v == null || v === '' ? null : Number(v));

  /** Latest Singapore financial news, newest first.
   *  → [{ title, url, summary, source, published_at }] */
  function getNews(limit = 20) {
    return cached(`news:${limit}`, () => query('news', {
      select: 'title,url,summary,source,published_at',
      order: 'published_at.desc.nullslast',
      limit: String(limit),
    }));
  }

  /** Latest price for every tracked index / stock / REIT / currency.
   *  → [{ ticker, name, category, price, change, change_pct, currency, as_of }] */
  function getQuotes() {
    return cached('quotes', async () => (await query('market_quotes', {
      select: 'ticker,name,category,price,change,change_pct,currency,as_of',
      order: 'name.asc',
    })).map((q) => ({ ...q, price: num(q.price), change: num(q.change), change_pct: num(q.change_pct) })));
  }

  /** Daily closing prices for one or more tickers, oldest first.
   *  → { [ticker]: [{ date, close }] } */
  function getHistory(tickers) {
    const list = [].concat(tickers);
    return cached(`history:${list.join(',')}`, async () => {
      const rows = await query('market_history', {
        select: 'ticker,date,close',
        ticker: `in.(${list.map((t) => `"${t}"`).join(',')})`,
        order: 'date.asc',
        limit: '5000',
      });
      const out = {};
      list.forEach((t) => { out[t] = []; });
      rows.forEach((r) => { if (out[r.ticker] && r.close != null) out[r.ticker].push({ date: r.date, close: Number(r.close) }); });
      return out;
    });
  }

  window.LiveData = { isConfigured, getNews, getQuotes, getHistory };
})();

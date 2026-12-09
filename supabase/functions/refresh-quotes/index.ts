import { createClient } from 'npm:@supabase/supabase-js@2';

const TICKERS = [
  'D05.SI',
  'O39.SI',
  'U11.SI',
  'Z74.SI',
  'S68.SI',
  'C6L.SI',
  'C38U.SI',
  'A17U.SI',
] as const;

type YahooChartResponse = {
  chart?: {
    error?: { description?: string } | null;
    result?: Array<{
      meta?: { chartPreviousClose?: number | null };
      timestamp?: number[] | null;
      indicators?: {
        quote?: Array<{ close?: Array<number | null> | null }>;
      };
    }> | null;
  };
};

function requiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing Edge Function environment secret: ${name}`);
  return value;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function fetchYahooQuote(symbol: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1m&range=1d`;
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
    },
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok) {
    throw new Error(`Yahoo Finance returned HTTP ${response.status}`);
  }

  const body = await response.json() as YahooChartResponse;
  if (body.chart?.error) {
    throw new Error(body.chart.error.description || 'Yahoo Finance returned a chart error');
  }

  const result = body.chart?.result?.[0];
  const timestamps = result?.timestamp || [];
  const closes = result?.indicators?.quote?.[0]?.close || [];
  const previousClose = result?.meta?.chartPreviousClose;

  if (typeof previousClose !== 'number' || !Number.isFinite(previousClose) || previousClose <= 0) {
    throw new Error('Yahoo Finance did not provide a valid chartPreviousClose');
  }

  for (let index = Math.min(timestamps.length, closes.length) - 1; index >= 0; index -= 1) {
    const close = closes[index];
    const timestamp = timestamps[index];
    if (typeof close === 'number' && Number.isFinite(close) &&
        typeof timestamp === 'number' && Number.isFinite(timestamp)) {
      return {
        price: close,
        previousClose,
        quoteTimestamp: new Date(timestamp * 1000).toISOString(),
      };
    }
  }

  throw new Error('Yahoo Finance returned no non-null minute close');
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const cronSecret = requiredEnv('QUOTES_CRON_SECRET');
    if (request.headers.get('x-cron-secret') !== cronSecret) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = createClient(
      requiredEnv('SUPABASE_URL'),
      requiredEnv('SUPABASE_SERVICE_ROLE_KEY'),
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    let updated = 0;
    let unchanged = 0;
    const failures: Array<{ symbol: string; error: string }> = [];

    for (const symbol of TICKERS) {
      try {
        const quote = await fetchYahooQuote(symbol);
        const fetchedAt = new Date().toISOString();
        const { data, error } = await supabase.rpc('upsert_quote_if_newer', {
          p_symbol: symbol,
          p_price: quote.price,
          p_prev_close: quote.previousClose,
          p_change: quote.price - quote.previousClose,
          p_quote_ts: quote.quoteTimestamp,
          p_fetched_at: fetchedAt,
          p_status: 'delayed',
        });

        if (error) throw error;
        if (Array.isArray(data) && data.length > 0) updated += 1;
        else unchanged += 1;
      } catch (error) {
        const message = errorMessage(error);
        console.error(`[refresh-quotes] ${symbol} failed: ${message}`);
        failures.push({ symbol, error: message });
      }
    }

    const result = {
      status: failures.length ? 'partial' : 'ok',
      attempted: TICKERS.length,
      updated,
      unchanged,
      failed: failures.length,
      failures,
    };

    return Response.json(result, { status: failures.length ? 207 : 200 });
  } catch (error) {
    const message = errorMessage(error);
    console.error(`[refresh-quotes] Request failed: ${message}`);
    return Response.json({ error: message }, { status: 500 });
  }
});

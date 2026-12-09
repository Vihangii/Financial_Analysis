const SUPABASE_URL = 'https://phwuhvmfddsywilebyzb.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_5856m2j5W7kUi2BBxPXzjw_IGRURpvy';

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function fetchAllRows(buildQuery, pageSize = 1000) {
  const rows = [];
  for (let start = 0; ; start += pageSize) {
    const { data, error } = await buildQuery().range(start, start + pageSize - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

async function fetchRows(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

function fetchEconomicRows() {
  return fetchRows(supabaseClient.from('market_economic_data')
    .select('metric_id,category,name,value,previous,unit,frequency,period,series,source_name,source_url,updated_at'));
}

function fetchQuoteRows() {
  return fetchRows(supabaseClient.from('quotes')
    .select('symbol,price,prev_close,change,quote_ts,fetched_at,status')
    .order('symbol', { ascending: true }));
}

function ensureConfigured() {
  if (SUPABASE_URL === 'https://YOUR_PROJECT_ID.supabase.co' || SUPABASE_PUBLISHABLE_KEY === 'sb_publishable_YOUR_KEY') {
    throw new Error('Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in js/supabase-data.js.');
  }
}

function fetchNewsRows() {
  return fetchRows(supabaseClient.from('news')
    .select('id,title,url,summary,source,region,published_at,scraped_at')
    .order('published_at', { ascending: false })
    .limit(40));
}

window.fetchLatestNews = async function fetchLatestNews() {
  try {
    ensureConfigured();
    return await fetchNewsRows();
  } catch (error) {
    console.error('[Supabase] Failed to refresh news:', error);
    return null;
  }
};

window.fetchLatestQuotes = async function fetchLatestQuotes() {
  try {
    ensureConfigured();
    return await fetchQuoteRows();
  } catch (error) {
    console.error('[Supabase] Failed to fetch delayed SGX quotes:', error);
    return null;
  }
};

window.subscribeToQuotes = function subscribeToQuotes(callback) {
  try {
    ensureConfigured();
    const channel = supabaseClient
      .channel('sgx-delayed-quotes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'quotes',
      }, callback)
      .subscribe((status, error) => {
        if (status === 'SUBSCRIBED') {
          console.info('[Supabase] Delayed quote Realtime subscription connected.');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.error('[Supabase] Delayed quote Realtime subscription failed:', error || status);
        }
      });

    return function unsubscribeFromQuotes() {
      supabaseClient.removeChannel(channel).catch((error) => {
        console.error('[Supabase] Failed to remove delayed quote subscription:', error);
      });
    };
  } catch (error) {
    console.error('[Supabase] Could not subscribe to delayed SGX quotes:', error);
    return function noopUnsubscribe() {};
  }
};

window.fetchLiveData = async function fetchLiveData() {
  try {
    ensureConfigured();

    const economicRequest = fetchEconomicRows().catch((error) => {
      console.error('[Supabase] Failed to fetch official economic data:', error);
      return null;
    });
    const liveQuotesRequest = fetchQuoteRows().catch((error) => {
      console.error('[Supabase] Failed to fetch delayed SGX quotes:', error);
      return null;
    });
    const [news, quotes, history, economic, liveQuotes] = await Promise.all([
      fetchNewsRows(),
      fetchAllRows(() => supabaseClient.from('market_quotes')
        .select('ticker,name,category,price,change,change_pct,as_of,updated_at')),
      fetchAllRows(() => supabaseClient.from('market_history')
        .select('ticker,date,close')
        .order('date', { ascending: true })),
      economicRequest,
      liveQuotesRequest,
    ]);

    return { news, quotes, history, economic, liveQuotes };
  } catch (error) {
    console.error('[Supabase] Failed to fetch live dashboard data:', error);
    return null;
  }
};

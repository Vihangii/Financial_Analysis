/* Pages: Market Products + Market & News */
(function () {
  const { $, $$, esc, F, delta, riskBadge, state, Pages, go, CLS_ICON, persist } = App;
  const D = DATA;
  const RISK_FIT = { Conservative: ['Low'], Balanced: ['Low', 'Moderate'], Moderate: ['Low', 'Moderate'], Growth: ['Moderate', 'High'], Aggressive: ['Moderate', 'High'] };
  const CATS = [
    ['all', 'All Products', 'pie', null],
    ['Unit Trust', 'Unit Trusts', 'layers'],
    ['Equity', 'Equities', 'trendUp'],
    ['Fixed Deposit', 'Fixed Deposits', 'bank'],
    ['Insurance', 'Insurance', 'shield'],
    ['Bond', 'Bonds', 'file'],
    ['Retirement', 'Retirement', 'umbrella'],
  ];
  const CLS_BADGE = { 'Unit Trust': 'blue', Equity: 'amber', 'Fixed Deposit': 'violet', Insurance: 'green', Bond: '', Retirement: 'blue' };
  const retTxt = (p) => p.rateLabel || (p.ret != null ? p.ret.toFixed(1) + '%' : '—');
  const minTxt = (p) => p.minLabel || F.sgdFull(p.min);
  const monthLbl = (d) => d.toLocaleDateString('en-SG', { month: 'short', year: 'numeric' });

  /* ======================================================
   * Market Products
   * ====================================================== */
  Pages.products = {
    title: 'Market Products',
    sub: 'Explore, compare and select the right financial products for your clients.',
    render(view, params) {
      const sel0 = params.product && App.productById(params.product);
      const st = { cat: sel0 ? sel0.cls : 'all', provider: '', risk: '', horizon: '', sort: 'ret', page: 1, sel: sel0 ? sel0.id : null, compare: false, picks: new Set(state.shortlist) };
      const PAGE = 8;
      view.innerHTML = `<div class="tabs" id="catTabs"></div>
        <div class="grid g-main-side">
          <section class="card">
            <div class="card-head"><h3>Product Explorer</h3>
              <div class="seg-ctl light" id="modeCtl"><button data-m="list" class="on">${'<span style="display:inline-flex;gap:6px;align-items:center">' + icon('list', 15) + 'List view</span>'}</button><button data-m="compare"><span style="display:inline-flex;gap:6px;align-items:center">${icon('compare', 15)}Compare</span></button></div></div>
            <div class="filters" style="margin-bottom:12px">
              <select class="select" id="fProv" aria-label="Provider"><option value="">Provider: All</option>${[...new Set(D.products.map((p) => p.provider))].sort().map((p) => `<option>${esc(p)}</option>`).join('')}</select>
              <select class="select" id="fRisk" aria-label="Risk level"><option value="">Risk level: All</option><option>Low</option><option>Moderate</option><option>High</option></select>
              <select class="select" id="fHor" aria-label="Investment horizon"><option value="">Horizon: All</option><option value="Short">Short</option><option value="Medium">Medium</option><option value="Long">Long</option></select>
              <select class="select" id="fSort" aria-label="Sort"><option value="ret">Sort: 3Y return</option><option value="name">Sort: Name</option><option value="min">Sort: Min. investment</option></select>
            </div>
            <div id="cmpBar"></div>
            <div class="table-wrap"><table class="tbl" id="prodTable"></table></div>
            <div class="pager" id="prodPager"></div>
          </section>
          <section class="card" id="prodPanel"></section>
        </div>`;

      const list = () => D.products.filter((p) => (st.cat === 'all' || p.cls === st.cat) && (!st.provider || p.provider === st.provider) && (!st.risk || p.risk === st.risk) && (!st.horizon || p.horizon.startsWith(st.horizon)))
        .sort((a, b) => st.sort === 'name' ? a.name.localeCompare(b.name) : st.sort === 'min' ? a.min - b.min : (b.ret ?? -99) - (a.ret ?? -99));

      const drawCats = () => {
        $('#catTabs', view).innerHTML = CATS.map(([k, l, ic]) => {
          const n = k === 'all' ? D.products.length : D.products.filter((p) => p.cls === k).length;
          return `<button class="tab-card ${st.cat === k ? 'on' : ''}" data-cat="${k}">${icon(ic, 20)}<span>${l}<small>(${n})</small></span></button>`;
        }).join('');
      };
      const drawTable = () => {
        const rows = list();
        const pages = Math.max(1, Math.ceil(rows.length / PAGE));
        if (st.sel && !st.jumped) { const i = rows.findIndex((p) => p.id === st.sel); if (i >= 0) st.page = Math.floor(i / PAGE) + 1; st.jumped = true; }
        st.page = Math.min(st.page, pages);
        const slice = rows.slice((st.page - 1) * PAGE, st.page * PAGE);
        if (!st.sel || !rows.some((p) => p.id === st.sel)) st.sel = slice[0] ? slice[0].id : null;
        $('#cmpBar', view).innerHTML = st.compare ? `<div class="gate-bar ready" style="margin:0 0 12px"><span class="g-txt">${icon('compare', 17)}Select up to 3 products · ${st.picks.size} selected</span><button class="btn primary sm" id="doCompare" ${st.picks.size < 2 ? 'disabled' : ''}>Compare ${st.picks.size || ''}</button></div>` : '';
        $('#prodTable', view).innerHTML = `<thead><tr>${st.compare ? '<th style="width:36px"></th>' : ''}<th>Product Name</th><th class="hide-lg">Asset Class</th><th>Risk</th><th class="r">3Y Return (p.a.)</th><th class="r">Min. Investment</th><th style="width:40px"></th></tr></thead>
          <tbody>${slice.map((p) => `<tr class="clickable ${p.id === st.sel ? 'selected' : ''}" data-id="${p.id}">
            ${st.compare ? `<td><input type="checkbox" class="chk" data-pick="${p.id}" ${st.picks.has(p.id) ? 'checked' : ''} aria-label="Compare ${esc(p.name)}"></td>` : ''}
            <td class="prod-name"><div class="cell-main"><span class="cell-ico">${icon(CLS_ICON[p.cls], 18)}</span><span style="min-width:0"><b style="white-space:normal">${esc(p.name)}</b><small>${esc(p.provider)}</small></span></div></td>
            <td class="hide-lg"><span class="badge ${CLS_BADGE[p.cls]}">${esc(p.cls)}</span></td><td>${riskBadge(p.risk)}</td>
            <td class="r num" style="font-weight:700;color:${p.ret != null ? 'var(--up)' : 'var(--muted)'}">${esc(retTxt(p))}</td>
            <td class="r num">${esc(minTxt(p))}</td>
            <td><button class="row-menu" data-menu="${p.id}" aria-label="Actions">${icon('more', 18)}</button></td></tr>`).join('') || `<tr><td colspan="7"><div class="empty">${icon('filter', 36)}No products match these filters.</div></td></tr>`}</tbody>`;
        const pg = []; for (let i = 1; i <= pages; i++) pg.push(`<button class="${i === st.page ? 'on' : ''}" data-page="${i}">${i}</button>`);
        $('#prodPager', view).innerHTML = `<span>Showing ${rows.length ? (st.page - 1) * PAGE + 1 : 0}–${Math.min(st.page * PAGE, rows.length)} of ${rows.length} products</span><div class="pages"><button data-page="${st.page - 1}" ${st.page === 1 ? 'disabled' : ''} aria-label="Previous">${icon('chevLeft', 16)}</button>${pg.join('')}<button data-page="${st.page + 1}" ${st.page === pages ? 'disabled' : ''} aria-label="Next">${icon('chevRight', 16)}</button></div>`;
        drawPanel();
      };
      const drawPanel = () => {
        const p = App.productById(st.sel);
        const box = $('#prodPanel', view);
        if (!p) { box.innerHTML = `<div class="empty">${icon('layers', 40)}Select a product.</div>`; return; }
        const bm = state.bookmarks.has(p.id);
        const hasNav = p.ret != null && !['Fixed Deposit', 'Bond'].includes(p.cls) && p.id !== 'RT03';
        box.innerHTML = `<div class="detail-head"><span class="cell-ico" style="width:52px;height:52px;border-radius:14px">${icon(CLS_ICON[p.cls], 24)}</span>
            <div style="flex:1;min-width:0"><h3>${esc(p.name)}</h3><small>${esc(p.provider)}</small></div>
            <button class="bm ${bm ? 'on' : ''}" data-bm="${p.id}" aria-label="Save product" aria-pressed="${bm}">${icon('bookmark', 20)}</button></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 4px"><span class="badge ${CLS_BADGE[p.cls]}">${esc(p.cls)}</span>${riskBadge(p.risk).replace(`>${p.risk}<`, `>${p.risk} risk<`)}${p.tags.map((t) => `<span class="badge">${esc(t)}</span>`).join('')}</div>
          ${hasNav ? `<div class="card-head" style="margin:16px 0 4px"><h3 style="font-size:15px">NAV Performance (indexed, 3 years)</h3><span class="delta up" style="font-size:15px">+${p.ret.toFixed(1)}% p.a.</span></div><div id="navChart"></div>`
            : `<div class="insight-box" style="margin-top:16px">${icon('bulb', 20)}<span>${p.cls === 'Insurance' ? 'Protection product — value is in cover, not NAV. Compare premiums and benefits in the product summary.' : `Pays a ${esc(retTxt(p))}. Capital is ${p.cls === 'Fixed Deposit' ? 'protected (SDIC-insured up to S$100K)' : 'returned at maturity'}; there is no daily NAV.`}</span></div>`}
          <div class="stat-boxes">
            <div class="stat-box">${icon('layers', 18)}<span><small>Fund size</small><b>${p.aum ? F.sgd(p.aum) : '—'}</b></span></div>
            <div class="stat-box">${icon('users', 18)}<span><small>Investors</small><b>${p.investors ? F.num(p.investors) : '—'}</b></span></div>
            <div class="stat-box">${icon('wallet', 18)}<span><small>Min. investment</small><b>${esc(minTxt(p))}</b></span></div></div>
          <div class="section-title" style="margin-top:4px">Key details</div>
          <p style="margin:0 0 10px;color:var(--text-2)">${esc(p.desc)}</p>
          <dl class="kv"><dt>Investment horizon</dt><dd>${esc(p.horizon)}</dd><dt>Fees</dt><dd>${esc(p.fee)}</dd><dt>Suitable profiles</dt><dd>${Object.keys(RISK_FIT).filter((r) => RISK_FIT[r].includes(p.risk)).join(', ')}</dd></dl>
          <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap"><button class="btn lg" style="flex:1" data-addcmp="${p.id}">${icon('compare', 17)}Compare</button><button class="btn primary lg" style="flex:1.4" data-rec="${p.id}">${icon('send', 17)}Recommend to Client</button></div>`;
        if (hasNav) Charts.line($('#navChart', box), {
          labels: D.NAV_LABELS, series: [{ name: p.name, values: p.nav, color: 'var(--series-1)' }], height: 190, xTicks: 4, endLabel: false, padLeft: 40,
          fmtY: (v) => v.toFixed(0), fmtTipVal: (v) => v.toFixed(1), fmtX: monthLbl, fmtTip: monthLbl,
        });
      };

      const openCompare = () => {
        const ps = [...st.picks].map(App.productById).filter(Boolean);
        const navs = ps.filter((p) => p.ret != null && !['Fixed Deposit', 'Bond'].includes(p.cls) && p.id !== 'RT03');
        const row = (label, fn) => `<tr><th style="background:none;padding-left:0">${label}</th>${ps.map((p) => `<td>${fn(p)}</td>`).join('')}</tr>`;
        App.modal({
          title: `Compare ${ps.length} products`, wide: true,
          body: `<div class="table-wrap" style="margin:0;padding:0"><table class="tbl"><thead><tr><th style="background:none"></th>${ps.map((p, i) => `<th><span style="display:inline-flex;gap:8px;align-items:center"><i style="width:14px;height:3px;border-radius:2px;background:var(--series-${i + 1})"></i>${esc(p.name)}</span></th>`).join('')}</tr></thead><tbody>
            ${row('Provider', (p) => esc(p.provider))}${row('Asset class', (p) => esc(p.cls))}${row('Risk', (p) => riskBadge(p.risk))}
            ${row('3Y return / rate', (p) => `<b class="num">${esc(retTxt(p))}</b>`)}${row('Fees', (p) => esc(p.fee))}${row('Min. investment', (p) => esc(minTxt(p)))}${row('Horizon', (p) => esc(p.horizon))}</tbody></table></div>
            ${navs.length >= 2 ? `<div class="card-head" style="margin:20px 0 6px"><h3 style="font-size:15px">Growth of S$100 (indexed)</h3><div class="legend">${navs.map((p) => `<span><i class="line" style="background:var(--series-${ps.indexOf(p) + 1})"></i>${esc(p.name)}</span>`).join('')}</div></div><div id="cmpChart"></div>` : ''}`,
          foot: `<button class="btn" data-close>Close</button>`,
          onMount(m) {
            if (navs.length >= 2) Charts.line($('#cmpChart', m), {
              labels: D.NAV_LABELS, series: navs.map((p) => ({ name: p.name, values: p.nav, color: `var(--series-${ps.indexOf(p) + 1})` })), height: 240, area: false, endLabel: false, xTicks: 4, padLeft: 40,
              fmtY: (v) => v.toFixed(0), fmtTipVal: (v) => 'S$' + v.toFixed(1), fmtX: monthLbl, fmtTip: monthLbl,
            });
          },
        });
      };

      const recommend = (p) => {
        const sorted = [...state.clients].sort((a, b) => a.name.localeCompare(b.name));
        App.modal({
          title: 'Recommend to client',
          body: `<p style="margin:0 0 14px;color:var(--text-2)">Recommending <b style="color:var(--text)">${esc(p.name)}</b> (${esc(p.risk)} risk). This opens a gated advice journey — the recommendation is issued at step 05 after KYC, client checks and fact-find.</p>
            <label class="form-row">Client<select class="select" id="rcClient">${sorted.map((c) => `<option value="${c.id}">${esc(c.name)} · ${esc(c.risk)}</option>`).join('')}</select></label>
            <div id="rcFit" style="margin-top:12px"></div>`,
          foot: `<button class="btn" data-close>Cancel</button><button class="btn primary" id="rcGo">${icon('send', 16)}Open advice journey</button>`,
          onMount(m, close) {
            const fit = () => {
              const c = App.clientById($('#rcClient', m).value);
              const ok = RISK_FIT[c.risk].includes(p.risk);
              $('#rcFit', m).innerHTML = ok ? `<div class="gate-bar ready" style="margin:0"><span class="g-txt">${icon('checkCircle', 18)}Matches ${esc(c.name)}’s ${esc(c.risk.toLowerCase())} risk profile</span></div>`
                : `<div class="gate-bar" style="margin:0"><span class="g-txt">${icon('alert', 18)}Risk mismatch: ${esc(c.risk)} profile vs ${esc(p.risk)}-risk product — a documented basis of advice will be required.</span></div>`;
            };
            $('#rcClient', m).addEventListener('change', fit); fit();
            $('#rcGo', m).addEventListener('click', () => {
              const maxN = Math.max(...state.cases.map((k) => +k.id.split('-')[1]));
              const k = { id: 'CS-' + (maxN + 1), client: $('#rcClient', m).value, plan: `${p.cls} recommendation`, product: p.name, value: 0, step: 0, done: D.STEPS[0].checks.map(() => false), opened: F.date(D.TODAY) };
              state.cases.unshift(k); persist(); close();
              App.toast(`${k.id} opened for ${App.clientById(k.client).name}`, 'clipboard');
              go('planning', { case: k.id });
            });
          },
        });
      };

      view.addEventListener('click', (e) => {
        const t = e.target;
        const cat = t.closest('[data-cat]'); if (cat) { st.cat = cat.dataset.cat; st.page = 1; st.sel = null; drawCats(); return drawTable(); }
        const md = t.closest('#modeCtl button'); if (md) { st.compare = md.dataset.m === 'compare'; $$('#modeCtl button', view).forEach((b) => b.classList.toggle('on', b === md)); return drawTable(); }
        const pk = t.closest('[data-pick]');
        if (pk) {
          const id = pk.dataset.pick;
          if (pk.checked) { if (st.picks.size >= 3) { pk.checked = false; return App.toast('You can compare up to 3 products', 'alert'); } st.picks.add(id); } else st.picks.delete(id);
          state.shortlist = [...st.picks]; persist();
          return drawTable();
        }
        if (t.closest('#doCompare')) return openCompare();
        const pg = t.closest('[data-page]'); if (pg && !pg.disabled) { st.page = +pg.dataset.page; st.sel = null; return drawTable(); }
        const mn = t.closest('[data-menu]');
        if (mn) {
          e.stopPropagation();
          const p = App.productById(mn.dataset.menu);
          return App.menu(mn, [
            { label: 'View details', icon: 'file', fn: () => { st.sel = p.id; drawTable(); } },
            { label: 'Add to comparison', icon: 'compare', fn: () => addCmp(p.id) },
            { label: 'Ask Athena AI about this', icon: 'sparkles', fn: () => go('talk', { ask: `Tell me about ${p.name}` }) },
            { label: 'Recommend to client', icon: 'send', fn: () => recommend(p) },
          ]);
        }
        const row = t.closest('tr[data-id]'); if (row) { st.sel = row.dataset.id; $$('tr[data-id]', view).forEach((r) => r.classList.toggle('selected', r === row)); return drawPanel(); }
        const b = t.closest('[data-bm]');
        if (b) { const id = b.dataset.bm; state.bookmarks.has(id) ? state.bookmarks.delete(id) : state.bookmarks.add(id); persist(); App.toast(state.bookmarks.has(id) ? 'Product saved' : 'Removed from saved', 'bookmark'); return drawPanel(); }
        const ac = t.closest('[data-addcmp]'); if (ac) return addCmp(ac.dataset.addcmp);
        const rc = t.closest('[data-rec]'); if (rc) return recommend(App.productById(rc.dataset.rec));
      });
      function addCmp(id) {
        if (!st.picks.has(id)) {
          if (st.picks.size >= 3) return App.toast('Comparison is full (3) — untick one first', 'alert');
          st.picks.add(id); state.shortlist = [...st.picks]; persist();
        }
        st.compare = true; $$('#modeCtl button', view).forEach((b) => b.classList.toggle('on', b.dataset.m === 'compare'));
        drawTable(); App.toast(`Added to comparison (${st.picks.size}/3)`, 'compare');
      }
      [['#fProv', 'provider'], ['#fRisk', 'risk'], ['#fHor', 'horizon'], ['#fSort', 'sort']].forEach(([s, k]) => $(s, view).addEventListener('change', (e) => { st[k] = e.target.value; st.page = 1; st.sel = null; drawTable(); }));
      drawCats(); drawTable();
    },
  };

  /* ======================================================
   * Market & News
   * ====================================================== */
  const MTABS = [['overview', 'Market Overview', 'signal'], ['news', 'News & Analysis', 'file'], ['indicators', 'Economic Indicators', 'report'], ['rates', 'Interest Rates', 'percent'], ['research', 'Research & Reports', 'layers']];

  /* ---------- Supabase data → same shapes as the demo data ----------
   * Live text is escaped before display; missing live rows fall back to js/data.js. */
  const SHORT_NAME = { '^STI': 'STI', 'D05.SI': 'DBS', 'O39.SI': 'OCBC', 'U11.SI': 'UOB', 'Z74.SI': 'Singtel', 'S68.SI': 'SGX', 'C6L.SI': 'SIA', 'C38U.SI': 'CICT', 'A17U.SI': 'CLAR', 'SGD=X': 'USD / SGD', 'EURSGD=X': 'EUR / SGD', 'MYRSGD=X': 'MYR / SGD' };
  const CARD_TICKERS = ['^STI', 'D05.SI', 'C38U.SI', 'SGD=X', 'EURSGD=X'];
  const LOGO_COLORS = ['#1f3f8f', '#d63b2f', '#0f5a46', '#7a3cc2', '#c8961e', '#26609e', '#b4541a'];
  const NEWS_STYLES = [
    [/\b(mas|bank|dbs|ocbc|uob|rate|interest|monetary|loan)\b/i, 'bank', ['#1e3a8a', '#3b82f6']],
    [/\b(reit|reits|property|home|housing|hdb|condo)\b/i, 'building', ['#7c2d12', '#f97316']],
    [/\b(gdp|economy|economic|growth|inflation|cpi|jobs?)\b/i, 'trendUp', ['#065f46', '#10b981']],
    [/\b(airline|sia|travel|tourism|visitor|airport)\b/i, 'plane', ['#0c4a6e', '#38bdf8']],
    [/\b(trade|export|shipping|port|tariff)\b/i, 'ship', ['#134e4a', '#2dd4bf']],
    [/\b(bond|ssb|t-bill|yield|cpf|srs)\b/i, 'shield', ['#312e81', '#818cf8']],
  ];
  const NEWS_TOPICS = [
    { id: 'all', label: 'All news' },
    { id: 'markets', label: 'Markets' },
    { id: 'economy', label: 'Economy' },
    { id: 'business', label: 'Business' },
    { id: 'banking', label: 'Banking' },
    { id: 'property', label: 'Property' },
    { id: 'technology', label: 'Technology' },
    { id: 'weather', label: 'Weather' },
    { id: 'travel', label: 'Travel' },
    { id: 'other', label: 'Other' },
  ];
  const NEWS_TOPIC_IDS = new Set(NEWS_TOPICS.map((topic) => topic.id));
  const NEWS_TOPIC_RULES = [
    ['weather', /\b(weather|rain(?:fall)?|thunderstorms?|storms?|flash floods?|flood warnings?|floodwaters?|flood(?:ing)? (?:in|across|after|from|following)|monsoon|temperature|heatwave|haze|drought|forecast|typhoons?|cyclones?)\b/i],
    ['banking', /\b(banks?|banking|dbs|ocbc|uob|lending|loans?|credit|deposits?)\b/i],
    ['property', /\b(property|real estate|housing|hdb|condos?|rent(?:al)?|home prices?|landlords?)\b/i],
    ['technology', /\b(technology|tech|artificial intelligence|ai|digital|cyber|software|semiconductors?|chips?|data centers?)\b/i],
    ['travel', /\b(travel|tourism|tourists?|airlines?|airports?|aviation|hotels?|cruises?|flights?|transport|rail)\b/i],
    ['economy', /\b(economy|economic|gdp|inflation|cpi|growth|unemployment|employment|jobs?|mas|monetary|exports?|trade deficit|consumer prices?|cost of living|interest rates?)\b/i],
    ['markets', /\b(sgx|stocks?|shares?|equities|markets?|trading|investors?|investment|funds?|reits?|bonds?|yields?|ipos?|dividends?|earnings)\b/i],
    ['business', /\b(business|companies|company|corporate|mergers?|acquisitions?|ceos?|revenue|profits?|sales|retail|supply chain)\b/i],
  ];
  function newsTopic(article) {
    const text = `${article && article.title || ''} ${article && article.summary || ''}`;
    const match = NEWS_TOPIC_RULES.find(([, pattern]) => pattern.test(text));
    return match ? match[0] : 'other';
  }
  App.newsTopics = NEWS_TOPICS;
  App.newsTopicFor = newsTopic;
  const safeUrl = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; } catch (e) { return null; } };
  const parseDay = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const hashId = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return 'live-' + (h >>> 0).toString(36); };
  const quoteTimestampFormat = new Intl.DateTimeFormat('en-SG', {
    timeZone: 'Asia/Singapore', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const quoteTimeFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Singapore', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });

  function normalizeQuoteRows(rows) {
    if (!Array.isArray(rows)) return [];
    return rows.map((row) => {
      if (!row || !row.symbol || row.price == null || row.prev_close == null || row.change == null || !row.quote_ts) return null;
      const price = Number(row.price);
      const previousClose = Number(row.prev_close);
      const change = Number(row.change);
      const quoteTime = Date.parse(row.quote_ts);
      if (!Number.isFinite(price) || !Number.isFinite(previousClose) || previousClose <= 0 ||
          !Number.isFinite(change) || !Number.isFinite(quoteTime)) return null;
      return {
        ...row,
        price,
        prev_close: previousClose,
        change,
        change_pct: change / previousClose * 100,
      };
    }).filter(Boolean).sort((a, b) => a.symbol.localeCompare(b.symbol));
  }

  function quoteMarketStatus(rows, now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Singapore', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now);
    const part = (type) => parts.find((item) => item.type === type).value;
    const minuteOfDay = Number(part('hour')) * 60 + Number(part('minute'));
    const weekday = !['Sat', 'Sun'].includes(part('weekday'));
    const marketOpen = weekday && (
      (minuteOfDay >= 9 * 60 && minuteOfDay < 12 * 60) ||
      (minuteOfDay >= 13 * 60 && minuteOfDay < 17 * 60)
    );
    const newest = rows.reduce((latest, row) => {
      const time = Date.parse(row.quote_ts);
      return time > latest ? time : latest;
    }, 0);
    const stale = marketOpen && newest > 0 && now.getTime() - newest > 30 * 60 * 1000;
    const lastClose = newest ? quoteTimeFormat.format(new Date(newest)) : null;
    return {
      marketOpen,
      stale,
      label: marketOpen ? 'Market open' : lastClose ? `Market closed · last close ${lastClose} SGT` : 'Market closed · no quote yet',
    };
  }

  function renderQuoteFeed(statusElement, gridElement, rows, error = false) {
    const quotes = normalizeQuoteRows(rows);
    const status = quoteMarketStatus(quotes);
    statusElement.innerHTML = `<span class="badge ${status.marketOpen ? 'green' : 'outline'}">${esc(status.label)}</span>
      <span class="badge amber">Delayed</span>${status.stale ? '<span class="badge red">Stale</span>' : ''}
      ${error ? '<span class="badge amber">Refresh failed</span>' : ''}`;

    if (!quotes.length) {
      gridElement.innerHTML = `<div class="empty" style="grid-column:1/-1">${icon(error ? 'alert' : 'activity', 30)}${error
        ? 'Delayed SGX quotes could not be loaded. Check Supabase and the browser console.'
        : 'No delayed SGX quotes yet. The list will populate after the first successful refresh.'}</div>`;
      return;
    }

    gridElement.innerHTML = quotes.map((quote) => {
      const name = SHORT_NAME[quote.symbol] || quote.symbol;
      const priceDecimals = quote.price < 1 ? 3 : 2;
      const changeText = `${quote.change >= 0 ? '+' : ''}${F.num(quote.change, 2)}`;
      const quoteTime = quoteTimestampFormat.format(new Date(quote.quote_ts));
      return `<div class="card ticker-card">
        <div class="t-name">${esc(name)} <span class="badge amber">Delayed</span></div>
        <div class="t-val">S$${F.num(quote.price, priceDecimals)}</div>
        <div class="k-sub" style="font-size:12.5px">${delta(quote.change_pct)} <span class="num" style="color:var(--muted)">(${changeText})</span></div>
        <small style="display:block;margin-top:8px;color:var(--muted)">Quote ${esc(quoteTime)} SGT</small>
      </div>`;
    }).join('');
  }

  App.quoteMarketStatus = quoteMarketStatus;
  App.renderLiveQuoteFeed = renderQuoteFeed;
  App.startLiveQuoteFeed = function startLiveQuoteFeed(view, initialRows, onUpdate, initialError = false) {
    let rows = normalizeQuoteRows(initialRows);
    let hasError = initialError;
    let stopped = false;
    let refreshing = false;
    let timer = null;
    let unsubscribe = null;

    const stop = () => {
      if (stopped) return;
      stopped = true;
      if (timer !== null) window.clearInterval(timer);
      if (unsubscribe) unsubscribe();
    };
    const publish = () => {
      if (!view.isConnected) {
        stop();
        return;
      }
      onUpdate(rows, hasError);
    };
    const refresh = async () => {
      if (stopped || refreshing) return;
      if (!view.isConnected) {
        stop();
        return;
      }
      if (typeof window.fetchLatestQuotes !== 'function') {
        hasError = true;
        publish();
        return;
      }
      refreshing = true;
      try {
        const latest = await window.fetchLatestQuotes();
        if (latest === null) hasError = true;
        else {
          rows = normalizeQuoteRows(latest);
          hasError = false;
        }
      } catch (error) {
        hasError = true;
        console.error('[Supabase] Delayed quote refresh failed:', error);
      } finally {
        refreshing = false;
      }
      publish();
    };

    if (typeof window.subscribeToQuotes === 'function') {
      unsubscribe = window.subscribeToQuotes((payload) => {
        if (!view.isConnected) {
          stop();
          return;
        }
        if (payload.eventType === 'DELETE' && payload.old && payload.old.symbol) {
          rows = rows.filter((row) => row.symbol !== payload.old.symbol);
        } else {
          const incoming = normalizeQuoteRows([payload.new])[0];
          if (!incoming) {
            console.warn('[Supabase] Ignored an invalid delayed quote Realtime payload.');
            return;
          }
          rows = rows.filter((row) => row.symbol !== incoming.symbol).concat(incoming)
            .sort((a, b) => a.symbol.localeCompare(b.symbol));
        }
        hasError = false;
        publish();
      });
    }

    publish();
    timer = window.setInterval(refresh, 60_000);
    void refresh();
    return stop;
  };

  function toNews(a) {
    if (!a || !a.title) return null;
    const style = NEWS_STYLES.find(([re]) => re.test(a.title)) || [null, 'news', ['#1e293b', '#475569']];
    const when = a.published_at ? new Date(a.published_at) : null;
    return {
      id: hashId(a.url || a.title), live: true, title: a.title, url: safeUrl(a.url), summary: a.summary || '',
      cat: a.source || 'News', region: a.region === 'singapore' ? 'singapore' : 'global', icon: style[1], tone: style[2],
      date: when && !isNaN(when) ? when.toLocaleDateString('en-SG', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Singapore' }) : '',
    };
  }

  function buildMarket(quotes, history, liveQuoteRows = [], liveQuoteError = false) {
    const by = Object.fromEntries(quotes.map((q) => [q.ticker, q]));
    const picks = [...CARD_TICKERS.filter((t) => by[t]), ...quotes.map((q) => q.ticker).filter((t) => !CARD_TICKERS.includes(t))].slice(0, 5);
    const cards = picks.map((t) => {
      const q = by[t];
      const h = (history[t] || []).map((r) => r.close);
      return { key: t === '^STI' ? 'STI' : t, name: SHORT_NAME[t] || q.name, value: q.price, pct: q.change_pct || 0, abs: q.change || 0, dec: q.category === 'fx' ? 4 : 2, unit: '', spark: h.length >= 5 ? h.slice(-30) : null };
    });
    const sh = history['^STI'] || [];
    const equities = quotes.filter((q) => (q.category === 'stock' || q.category === 'reit') && q.change_pct != null);
    const mover = (q, i) => {
      const code = q.ticker.replace(/\.SI$/, '');
      const demo = D.market.gainers.concat(D.market.losers).find((m) => m.code === code);
      return { code, name: q.name, px: q.price, pct: q.change_pct, color: demo ? demo.color : LOGO_COLORS[i % LOGO_COLORS.length] };
    };
    const gainers = equities.filter((q) => q.change_pct > 0).sort((a, b) => b.change_pct - a.change_pct).slice(0, 5).map(mover);
    const losers = equities.filter((q) => q.change_pct < 0).sort((a, b) => a.change_pct - b.change_pct).slice(0, 5).map(mover);
    const asOfDay = quotes
      .filter((q) => q.ticker === '^STI' || /\.SI$/.test(q.ticker))
      .map((q) => q.as_of)
      .filter(Boolean)
      .sort()
      .pop();
    const asOf = asOfDay ? parseDay(asOfDay).toLocaleDateString('en-SG', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : '';

    // Insights are generated only from the numbers above, so they always match the data shown
    const sti = by['^STI'], usd = by['SGD=X'];
    const adv = equities.filter((q) => q.change_pct > 0).length;
    const sorted = [...equities].sort((a, b) => b.change_pct - a.change_pct);
    const best = sorted[0], worst = sorted[sorted.length - 1];
    const sign = (v) => `${v > 0 ? '+' : ''}${v.toFixed(2)}%`;
    const headline = (sti ? `STI ${sti.change_pct >= 0 ? 'rose' : 'fell'} ${Math.abs(sti.change_pct).toFixed(2)}% to ${F.num(sti.price, 2)}${asOf ? ` (${asOf})` : ''}. ` : '') +
      (equities.length ? `${adv} of ${equities.length} tracked SGX stocks and REITs closed higher.` : '');
    const points = [];
    if (best && best.change_pct > 0) points.push({ kind: 'up', text: `Top gainer: <b>${esc(best.name)}</b> ${esc(sign(best.change_pct))}` });
    if (worst && worst.change_pct < 0) points.push({ kind: 'flat', text: `Biggest decliner: <b>${esc(worst.name)}</b> ${esc(sign(worst.change_pct))}` });
    if (usd) points.push({ kind: 'flat', text: `SGD ${usd.change_pct <= 0 ? 'firmed' : 'eased'} against the USD (USD/SGD ${esc(F.num(usd.price, 4))}, ${esc(sign(usd.change_pct))}).` });
    points.push({ kind: 'idea', text: '<b>Tip:</b> use today’s biggest movers as talking points in upcoming client reviews.' });

    return {
      cards, gainers, losers, insights: { headline, points }, asOf,
      sti: { live: true, dates: sh.map((r) => parseDay(r.date)), values: sh.map((r) => r.close) },
      liveQuotes: normalizeQuoteRows(liveQuoteRows),
      liveQuoteError,
    };
  }

  const ECONOMIC_METRICS = ['gdp_yoy', 'headline_cpi_yoy', 'mas_core_inflation', 'unemployment_rate', 'industrial_production_yoy', 'nodx_yoy'];
  const RATE_METRICS = ['sora_overnight', 'sora_3m', 't_bill_1y', 'sgs_2y', 'sgs_5y', 'sgs_10y', 'sgs_15y', 'sgs_20y'];
  const macroValue = (value, unit) => `${Number(value).toFixed(2)}${unit === '%' ? '%' : unit ? ` ${unit}` : ''}`;

  function buildEconomicData(rows) {
    if (!Array.isArray(rows) || !rows.length) return null;
    const byId = Object.fromEntries(rows.map((row) => [row.metric_id, row]));
    if (ECONOMIC_METRICS.concat(RATE_METRICS).some((id) => !byId[id])) {
      console.warn('[Market & News] Official economic data is incomplete; showing demo macro data.');
      return null;
    }
    const mapRecord = (row) => {
      const value = Number(row.value);
      const previous = Number(row.previous);
      const series = Array.isArray(row.series)
        ? row.series.map((point) => Number(point.value)).filter(Number.isFinite)
        : [];
      if (!Number.isFinite(value) || !Number.isFinite(previous) || !series.length) return null;
      return {
        name: row.name,
        value: macroValue(value, row.unit),
        prev: macroValue(previous, row.unit),
        series,
        period: row.period,
        frequency: row.frequency,
        sourceName: row.source_name,
        sourceUrl: safeUrl(row.source_url),
      };
    };
    const indicators = ECONOMIC_METRICS.map((id) => mapRecord(byId[id]));
    const rates = RATE_METRICS.map((id) => {
      const row = byId[id];
      const mapped = mapRecord(row);
      if (!mapped) return null;
      return { ...mapped, chg: Number(row.value) - Number(row.previous) };
    });
    if (indicators.includes(null) || rates.includes(null)) {
      console.warn('[Market & News] Official economic data contains invalid values; showing demo macro data.');
      return null;
    }
    return {
      indicators,
      rates,
      liveEconomic: true,
      economicSources: rows,
    };
  }

  const pageLiveData = typeof window.fetchLiveData === 'function'
    ? window.fetchLiveData()
    : Promise.resolve(null);
  const pageLiveNews = pageLiveData.then((result) => {
    const news = (result && result.news || []).map(toNews).filter(Boolean);
    if (!news.length) return null;
    App.newsData = news;
    D.market.news = news;
    return news;
  });
  App.liveNewsPromise = pageLiveNews;
  const NEWS_REFRESH_INTERVAL_MS = 5 * 60 * 1000;
  let refreshingNews = false;
  setInterval(async () => {
    if (refreshingNews || typeof window.fetchLatestNews !== 'function') return;
    refreshingNews = true;
    try {
      const rows = await window.fetchLatestNews();
      if (!rows || !rows.length) return;
      const news = rows.map(toNews).filter(Boolean);
      if (!news.length) return;
      App.newsData = news;
      D.market.news = news;
      if (window.updateLiveNewsView) window.updateLiveNewsView(news);
      if (App.refreshNewsSearch) App.refreshNewsSearch();
    } catch (error) {
      console.error('[Supabase] Could not update displayed news:', error);
    } finally {
      refreshingNews = false;
    }
  }, NEWS_REFRESH_INTERVAL_MS);
  let livePromise = null;
  function loadLive() {
    if (!livePromise) {
      livePromise = (async () => {
        if (typeof window.fetchLiveData !== 'function') throw new Error('js/supabase-data.js is not loaded');
        const result = await pageLiveData;
        if (!result) return null;
        const news = await pageLiveNews;
        const quotes = (result.quotes || []).map((q) => ({
          ...q,
          price: q.price == null ? null : Number(q.price),
          change: q.change == null ? null : Number(q.change),
          change_pct: q.change_pct == null ? null : Number(q.change_pct),
        })).filter((q) => q.price != null && !isNaN(q.price));
        const liveQuotes = result.liveQuotes === null ? null : normalizeQuoteRows(result.liveQuotes || []);
        if (!(news && news.length) && !quotes.length && !(liveQuotes && liveQuotes.length)) throw new Error('no live rows yet');
        const history = {};
        (result.history || []).forEach((row) => {
          if (!history[row.ticker]) history[row.ticker] = [];
          if (row.close != null) history[row.ticker].push({ date: row.date, close: Number(row.close) });
        });
        const economic = buildEconomicData(result.economic);
        if (!(news && news.length) && !quotes.length && !(liveQuotes && liveQuotes.length) && !economic) throw new Error('no live rows yet');
        return {
          news: news && news.length ? news : null,
          market: quotes.length || (liveQuotes && liveQuotes.length)
            ? buildMarket(quotes, history, liveQuotes || [], result.liveQuotes === null)
            : null,
          economic,
        };
      })().catch((e) => {
        console.warn('[Market & News] live data unavailable, showing demo data:', e.message);
        livePromise = null; // try again next time the page opens
        return null;
      });
    }
    return livePromise;
  }
  App.loadLiveMarket = loadLive;

  /** News row in the same markup/classes as App.newsItem; live rows link to the source article. */
  function newsRow(n, withSummary) {
    const summary = withSummary && n.summary ? `<p style="margin:6px 0 0;color:var(--text-2);font-size:13px">${esc(n.summary)}</p>` : '';
    if (!n.live) {
      const html = App.newsItem(n);
      return summary ? html.replace('</div><button class="bm', `${summary}</div><button class="bm`) : html;
    }
    const on = state.bookmarks.has(n.id);
    const title = n.url
      ? `<a class="news-title" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.title)}</a>`
      : `<span class="news-title">${esc(n.title)}</span>`;
    return `<div class="list-item"><span class="news-thumb" style="background:linear-gradient(135deg,${n.tone[0]},${n.tone[1]})">${icon(n.icon, 24)}</span>
      <div class="grow">${title}<div class="meta">${n.date ? `<span>${esc(n.date)}</span>·` : ''}<span class="cat">${esc(n.cat)}</span></div>${summary}</div>
      <button class="bm ${on ? 'on' : ''}" data-bm="${n.id}" aria-pressed="${on}" aria-label="Bookmark">${icon('bookmark', 18)}</button></div>`;
  }
  Pages.market = {
    title: 'Market & News',
    sub: 'Stay updated with Singapore market movements, economic indicators and financial news.',
    render(view, params) {
      const st = {
        tab: MTABS.some((t) => t[0] === params.tab) ? params.tab : 'overview',
        topic: NEWS_TOPIC_IDS.has(params.topic) ? params.topic : 'all',
        region: 'all',
        publisher: 'all',
      };
      view.innerHTML = `<div class="tabs" id="mTabs"></div><div id="mBody"><section class="card"><div class="empty">${icon('refresh', 36)}Loading market data…</div></section></div>`;
      let M = { ...D.market, liveQuotes: [], liveQuoteError: false }; // live quotes have a no-demo empty state
      let source = null;
      let stopQuoteFeed = null;
      const drawTabs = () => {
        $('#mTabs', view).innerHTML = MTABS.map(([k, l, ic]) => `<button class="tab-card ${st.tab === k ? 'on' : ''}" data-mtab="${k}">${icon(ic, 19)}${l}</button>`).join('') +
          (source ? `<span class="badge ${source.cls}" style="align-self:center;margin-left:auto">${icon(source.icon, 12)}${esc(source.label)}</span>` : '');
      };
      const body = () => $('#mBody', view);
      const paintQuoteFeed = (rows, error) => {
        M.liveQuotes = rows;
        M.liveQuoteError = error;
        const status = $('#marketQuoteStatus', view);
        const grid = $('#marketQuoteGrid', view);
        if (status && grid) renderQuoteFeed(status, grid, rows, error);
      };

      const overview = () => {
        body().innerHTML = `<section class="card"><div class="card-head"><div><h3>SGX Share Quotes</h3><p>Yahoo Finance · delayed data; delay varies and is often about 8–13 minutes.</p></div>
              <div id="marketQuoteStatus" class="quote-feed-status" style="display:flex;gap:6px;flex-wrap:wrap"></div></div>
            <div id="marketQuoteGrid" class="grid g-5"><div class="empty" style="grid-column:1/-1">${icon('refresh', 30)}Loading delayed quotes…</div></div></section>
          <div class="grid g-5 mt">${M.cards.map((c, i) => `<div class="card ticker-card">
            <div class="t-name">${esc(c.name)} <span class="delta ${c.pct >= 0 ? 'up' : 'down'}">${icon(c.pct >= 0 ? 'triUp' : 'triDown', 11)}</span></div>
            <div class="t-val">${F.num(c.value, c.dec)}${c.unit}</div>
            <div class="k-sub" style="font-size:12.5px">${delta(c.pct)}${c.key === 'STI' || c.key === 'REIT' ? ` <span class="num" style="color:var(--muted)">(${c.abs >= 0 ? '+' : ''}${c.abs.toFixed(2)})</span>` : ''}</div>
            <div class="t-spark" id="tk${i}"></div></div>`).join('')}</div>
          <div class="grid g-3-uneven mt">
            <section class="card"><div class="card-head"><h3>STI Performance</h3><div class="seg-ctl" id="stiRange">${(M.sti.live ? ['1W', '1M', '3M'] : ['1D', '1W', '1M', '3M', '6M', '1Y', 'YTD']).map((r) => `<button class="${r === '3M' ? 'on' : ''}" data-r="${r}">${r}</button>`).join('')}</div></div>
              <div id="stiChart"></div><p style="margin:8px 0 0;font-size:12px;color:var(--muted)">${M.sti.live ? `Daily closing prices${M.asOf ? ` · as of ${esc(M.asOf)}` : ''} · Yahoo Finance` : `As of ${esc(M.asOf)} · illustrative`}</p></section>
            <section class="card"><div class="card-head"><h3>${M.sti.live ? 'Top Movers (SGX)' : 'Top Movers (STI)'}</h3><div class="seg-ctl light" id="movTog"><button class="on" data-mv="g">Gainers</button><button data-mv="l">Losers</button></div></div><div id="movers"></div></section>
            <section class="card"><div class="card-head"><h3 style="display:flex;gap:8px;align-items:center"><span style="color:var(--violet)">${icon('sparkles', 20)}</span>Market Insights</h3></div>
              <div class="insight-box">${icon('signal', 22)}<span>${esc(M.insights.headline)}</span></div>
              ${M.insights.points.map((p) => `<div class="insight-pt"><span class="${p.kind}">${icon(p.kind === 'idea' ? 'bulb' : p.kind === 'up' ? 'checkCircle' : 'check', 18)}</span><span>${p.text}</span></div>`).join('')}</section>
          </div>
          <div class="grid g-2 mt">
            <section class="card"><div class="card-head"><h3>Latest News (Singapore)</h3><button class="link-btn" data-mtab="news">View all ${icon('arrowRight', 15)}</button></div><div class="list">${M.news.slice(0, 4).map((n) => newsRow(n, false)).join('')}</div></section>
            <section class="card"><div class="card-head"><h3>Singapore Economic Calendar</h3><span class="badge outline">${icon('calendar', 12)}Next 60 days</span></div>
              <div class="table-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Event</th><th class="r">Previous</th><th class="r">Forecast</th></tr></thead><tbody>
              ${M.calendar.map((c) => `<tr><td class="num" style="white-space:nowrap">${esc(c.date)}</td><td><span style="display:inline-flex;gap:10px;align-items:center"><span class="flag-sg" aria-label="Singapore"></span>${esc(c.event)}</span></td><td class="r num">${esc(c.prev)}</td><td class="r num"><b>${esc(c.fcst)}</b></td></tr>`).join('')}</tbody></table></div></section>
          </div>`;
        paintQuoteFeed(M.liveQuotes || [], M.liveQuoteError);
        M.cards.forEach((c, i) => { if (c.spark) Charts.spark($('#tk' + i, view), c.spark, { color: c.pct >= 0 ? 'var(--up)' : 'var(--down)' }); });
        const drawMovers = (g) => {
          const list = g ? M.gainers : M.losers;
          $('#movers', view).innerHTML = list.map((m) => `<div class="mover"><span class="logo" style="background:${m.color}">${esc(m.code)}</span><span><b>${esc(m.code)}</b><small>${esc(m.name)}</small></span>
            <span class="right">${delta(m.pct)}<small>S$${m.px.toFixed(m.px < 1 ? 3 : 2)}</small></span></div>`).join('') ||
            `<div class="empty">${icon(g ? 'trendUp' : 'trendDown', 32)}No ${g ? 'gainers' : 'decliners'} in the latest session.</div>`;
        };
        drawMovers(true);
        $('#movTog', view).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('#movTog button', view).forEach((x) => x.classList.toggle('on', x === b)); drawMovers(b.dataset.mv === 'g'); });
        const drawSti = (r) => {
          let labels, values, fmtX, fmtTip;
          if (M.sti.live) {
            if (M.sti.values.length < 2) { $('#stiChart', view).innerHTML = `<div class="empty">${icon('activity', 36)}STI price history isn’t available yet — it fills in after the daily update runs.</div>`; return; }
            const n = { '1W': 5, '1M': 22, '3M': 66 }[r] || M.sti.values.length;
            labels = M.sti.dates.slice(-n); values = M.sti.values.slice(-n);
            fmtX = (d) => F.dateShort(d); fmtTip = (d) => F.date(d);
          } else if (r === '1D') {
            labels = M.sti.intraday.dates; values = M.sti.intraday.values;
            fmtX = (d) => F.time(d); fmtTip = (d) => F.time(d);
          } else {
            const n = { '1W': 5, '1M': 22, '3M': 64, '6M': 128, '1Y': 252 }[r] || M.sti.dates.filter((d) => d.getFullYear() === 2026).length;
            labels = M.sti.dates.slice(-n); values = M.sti.values.slice(-n);
            fmtX = (d) => n > 64 ? monthLbl(d) : F.dateShort(d); fmtTip = (d) => F.date(d);
          }
          Charts.line($('#stiChart', view), { labels, series: [{ name: 'STI', values, color: 'var(--series-1)' }], height: 270, fmtY: (v) => F.num(v, 0), fmtEnd: (v) => F.num(v, 2), fmtTipVal: (v) => F.num(v, 2), fmtX, fmtTip, xTicks: 4 });
        };
        drawSti('3M');
        $('#stiRange', view).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('#stiRange button', view).forEach((x) => x.classList.toggle('on', x === b)); drawSti(b.dataset.r); });
      };

      const news = () => {
        body().innerHTML = `<section class="card"><div class="card-head"><h3>News & Analysis</h3>
          <div class="filters" style="justify-content:flex-end">
            <label for="nRegion" class="sr-only">Filter news by region</label>
            <select class="select" id="nRegion" aria-label="Filter news by region">
              <option value="all">All regions</option>
              <option value="singapore">Singapore</option>
              <option value="global">Global</option>
            </select>
          </div></div><div class="list" id="nList"></div></section>`;
        const card = body().firstElementChild;
        const topicBar = document.createElement('div');
        topicBar.className = 'filters';
        topicBar.id = 'nTopics';
        topicBar.setAttribute('aria-label', 'Filter news by topic');
        topicBar.style.marginBottom = '12px';
        card.insertBefore(topicBar, $('#nList', card));
        const publisherBar = document.createElement('div');
        publisherBar.className = 'filters';
        publisherBar.id = 'nCats';
        publisherBar.setAttribute('aria-label', 'Filter news by publisher');
        publisherBar.style.marginBottom = '12px';
        card.insertBefore(publisherBar, $('#nList', card));
        $('#nRegion', view).value = st.region;
        const draw = () => {
          $('#nTopics', view).innerHTML = NEWS_TOPICS.map(({ id, label }) => {
            const count = id === 'all' ? M.news.length : M.news.filter((item) => newsTopic(item) === id).length;
            const selected = id === st.topic;
            return `<button class="chip ${selected ? 'on' : ''}" data-news-topic="${id}" aria-pressed="${selected}" style="height:32px;${selected ? 'border-color:var(--brand);color:var(--brand-ink);background:var(--brand-soft)' : ''}">${esc(label)} <small>(${count})</small></button>`;
          }).join('');
          const cats = ['all', ...new Set(M.news.map((n) => n.cat))];
          $('#nCats', view).innerHTML = cats.map((c) => {
            const selected = c === st.publisher;
            const label = c === 'all' ? 'All publishers' : c;
            return `<button class="chip ${selected ? 'on' : ''}" data-news-publisher="${esc(c)}" aria-pressed="${selected}" style="height:32px;${selected ? 'border-color:var(--brand);color:var(--brand-ink);background:var(--brand-soft)' : ''}">${esc(label)}</button>`;
          }).join('');
          const filtered = M.news.filter((n) =>
            (st.region === 'all' || n.region === st.region) &&
            (st.topic === 'all' || newsTopic(n) === st.topic) &&
            (st.publisher === 'all' || n.cat === st.publisher));
          $('#nList', view).innerHTML = filtered.length
            ? filtered.map((n) => newsRow(n, true)).join('')
            : `<div class="empty">${icon('file', 32)}No ${st.topic === 'all' ? '' : `${esc(NEWS_TOPICS.find((item) => item.id === st.topic).label.toLowerCase())} `}news matches these filters.</div>`;
        };
        draw();
        $('#nRegion', view).addEventListener('change', (e) => { st.region = e.target.value; draw(); });
      };

      const indicators = () => {
        body().innerHTML = `<div class="grid g-3">${M.indicators.map((x, i) => {
          const up = parseFloat(x.value) >= parseFloat(x.prev);
          return `<section class="card"><div class="k-label" style="color:var(--text-2);font-weight:600">${esc(x.name)}</div>
            <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:6px"><div><div class="k-value" style="font-size:30px;font-weight:800">${esc(x.value)}</div>
            <div class="k-sub" style="color:var(--muted);font-size:12.5px">${M.liveEconomic ? `Previous ${esc(x.prev)} · ${esc(x.period)} · ${esc(x.frequency)}` : `Previous ${esc(x.prev)} · ${x.unit === 'Q' ? 'quarterly' : 'monthly'}`}</div></div>
            <span class="delta ${up ? 'up' : 'down'}">${icon(up ? 'triUp' : 'triDown', 11)}${up ? 'Higher' : 'Lower'}</span></div>
            ${M.liveEconomic && x.sourceUrl ? `<div class="k-sub" style="font-size:11px;margin-top:5px"><a href="${esc(x.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(x.sourceName)}</a></div>` : ''}
            <div style="height:56px;margin-top:12px" id="ind${i}"></div></section>`;
        }).join('')}</div><p style="color:var(--muted);font-size:12px;margin-top:12px">${M.liveEconomic
          ? 'Official indicators · last six available readings · values update at source release cadence, not in real time.'
          : 'Illustrative demo data. Run database/add-economic-data.sql in Supabase, then run the daily GitHub Actions workflow to load official figures.'}</p>`;
        M.indicators.forEach((x, i) => Charts.spark($('#ind' + i, view), x.series, { color: 'var(--series-1)', height: 56 }));
      };

      const rates = () => {
        const max = Math.max(...M.rates.map((r) => parseFloat(r.value)));
        const asOf = M.liveEconomic && M.rates.length ? M.rates[0].period : 'Demo values';
        body().innerHTML = `<div class="grid g-main-side"><section class="card"><div class="card-head"><h3>Singapore rates & yields</h3><span class="badge outline">${M.liveEconomic ? `As of ${esc(asOf)}` : esc(asOf)}</span></div>
          <div class="table-wrap"><table class="tbl"><thead><tr><th>Benchmark</th><th class="r">Rate</th><th class="r">Change (pp)</th></tr></thead><tbody>
          ${M.rates.map((r) => { const c = parseFloat(r.chg); return `<tr><td><b style="font-weight:600">${esc(r.name)}</b></td><td class="r num"><b>${esc(r.value)}</b></td><td class="r">${c === 0 ? '<span class="delta flat">0.00</span>' : delta(c, 2, '')}</td></tr>`; }).join('')}</tbody></table></div></section>
          <section class="card"><div class="card-head"><h3>Yield ladder</h3><p>Rate, % p.a.</p></div>
          ${M.rates.map((r) => `<div class="hbar"><span>${esc(r.name.replace(' (overnight)', '').replace('Compounded ', ''))}</span><span class="track"><i style="width:${(parseFloat(r.value) / max) * 100}%"></i></span><span class="v">${esc(r.value)}</span></div>`).join('')}
          <div class="insight-box" style="margin-top:14px">${icon('bulb', 20)}<span>${M.liveEconomic
            ? 'Monthly official observations from SingStat. Changes compare the latest reading with the prior month.'
            : 'Illustrative demo rates. Apply the economic-data migration and run the daily workflow to load official benchmarks.'}</span></div></section></div>
          ${M.liveEconomic ? `<p style="color:var(--muted);font-size:12px;margin-top:12px">Source: <a href="${esc(safeUrl(M.economicSources.find((row) => row.category === 'rate').source_url))}" target="_blank" rel="noopener noreferrer">SingStat Table Builder</a> · monthly observations, not real-time rates.</p>` : ''}`;
      };

      const research = () => {
        body().innerHTML = `<section class="card"><div class="card-head"><h3>Research & Reports</h3><p>Internal research for advisers · not for client distribution</p></div><div class="list">${M.research.map((r, i) => `<div class="list-item">
          <span class="cell-ico" style="width:46px;height:46px">${icon('file', 20)}</span><div class="grow"><b>${esc(r.title)}</b><div class="meta"><span>${esc(r.house)}</span>·<span>${esc(r.date)}</span>·<span>${r.pages} pages</span>·<span class="cat">${esc(r.tag)}</span></div></div>
          <button class="btn sm" data-read="${i}">Read summary</button></div>`).join('')}</div></section>`;
      };

      const draw = () => { drawTabs(); ({ overview, news, indicators, rates, research })[st.tab](); };
      window.updateLiveNewsView = (news) => {
        if (!view.isConnected) return;
        M.news = news;
        if (source) {
          const liveMarket = Boolean(M.sti && M.sti.live);
          source = {
            label: liveMarket
              ? (M.asOf ? `Daily data · SGX close ${M.asOf}` : M.liveQuotes.length ? 'Delayed SGX quotes' : 'Daily market data')
              : 'Live news · demo prices',
            cls: 'green',
            icon: 'activity',
          };
          draw();
        }
      };
      view.addEventListener('click', (e) => {
        const topic = e.target.closest('[data-news-topic]');
        if (topic) {
          st.topic = topic.dataset.newsTopic;
          st.tab = 'news';
          history.replaceState(null, '', `#/market?tab=news&topic=${st.topic}`);
          return news();
        }
        const publisher = e.target.closest('[data-news-publisher]');
        if (publisher) { st.publisher = publisher.dataset.newsPublisher; return news(); }
        const t = e.target.closest('[data-mtab]'); if (t) { st.tab = t.dataset.mtab; history.replaceState(null, '', `#/market?tab=${st.tab}`); return source ? draw() : drawTabs(); }
        const r = e.target.closest('[data-read]');
        if (r) {
          const x = M.research[+r.dataset.read];
          App.modal({ title: x.tag, body: `<h3 style="font-size:19px;margin-bottom:6px">${esc(x.title)}</h3><div class="meta" style="margin-bottom:14px"><span>${esc(x.house)}</span>·<span>${esc(x.date)}</span></div>
            <p style="color:var(--text-2);line-height:1.65">Key takeaways: valuations remain reasonable relative to the region; income-oriented allocations benefit from a stable rate path; position sizing should reflect each client’s documented risk profile and horizon.</p>
            <p style="color:var(--muted);font-size:12px">Illustrative summary for demo purposes.</p>`, foot: '<button class="btn" data-close>Close</button>' });
        }
      });
      App.bindBookmarks(view);
      drawTabs();

      // Show live data where it loaded; fall back to the demo data for anything that didn't
      loadLive().then((live) => {
        if (!view.isConnected) return; // user already moved to another page
        if (live) M = { ...D.market, ...(live.market || {}), ...(live.economic || {}), news: live.news || D.market.news };
        const hasDelayedQuotes = Boolean(live && live.market && live.market.liveQuotes && live.market.liveQuotes.length);
        const hasDailyMarket = Boolean(live && live.market && live.market.asOf);
        const label = live && live.news
          ? `Live news${hasDelayedQuotes ? ' · delayed SGX quotes' : ''}${hasDailyMarket ? ' · daily market data' : ''}`
          : hasDelayedQuotes ? 'Delayed SGX quotes · demo news'
            : live && live.market ? 'Daily market data · demo news' : 'Demo data';
        source = { label: M.asOf && live && live.market ? `${label} · ${M.asOf}` : label, cls: live ? 'green' : 'amber', icon: live ? 'activity' : 'alert' };
        draw();
        if (stopQuoteFeed) stopQuoteFeed();
        stopQuoteFeed = App.startLiveQuoteFeed(
          view,
          M.liveQuotes || [],
          paintQuoteFeed,
          M.liveQuoteError || !live,
        );
      });
    },
  };
})();

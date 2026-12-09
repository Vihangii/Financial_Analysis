/* Pages: Talk to my Products (AI assistant) + Dashboard */
(function () {
  const { $, $$, esc, F, delta, riskBadge, avatar, state, Pages, go, CLS_ICON } = App;
  const D = DATA;
  function refreshNewsWhenLoaded(view, selector, limit, sourceSelector) {
    const render = (news) => {
      const list = $(selector, view);
      if (news && list && view.isConnected) {
        list.innerHTML = news.slice(0, limit).map(newsItem).join('');
        const source = sourceSelector && $(sourceSelector, view);
        if (source) source.textContent = 'Supabase news';
      }
      const topics = $('#dashboardNewsTopics', view);
      if (topics && view.isConnected && App.newsTopics && App.newsTopicFor) {
        const articles = news || [];
        topics.innerHTML = App.newsTopics.map(({ id, label }) => {
          const count = id === 'all' ? articles.length : articles.filter((article) => App.newsTopicFor(article) === id).length;
          return `<button class="chip" data-dashboard-news-topic="${id}" aria-label="${esc(label)} news (${count})">${esc(label)} <small>(${count})</small></button>`;
        }).join('');
      }
    };
    window.updateLiveNewsView = render;
    if (App.liveNewsPromise) App.liveNewsPromise.then(render);
    render(App.newsData || D.market.news);
  }

  /* ---------- shared derived numbers ---------- */
  function totals() {
    const clients = state.clients;
    const aum = clients.reduce((a, c) => a + c.aum, 0);
    const byType = {};
    clients.forEach((c) => Object.entries(c.holdings).forEach(([k, v]) => { byType[k] = (byType[k] || 0) + v; }));
    const active = clients.filter((c) => c.status === 'Active').length;
    const newThisMonth = clients.filter((c) => c.since === 'Nov 2026').length;
    const idle = clients.filter((c) => c.cash >= 250000);
    const due30 = clients.filter((c) => { const d = F.daysFromToday(c.nextAction.date); return d >= 0 && d <= 30; });
    const renewals = due30.filter((c) => /renewal/i.test(c.nextAction.label));
    const reviews = due30.filter((c) => /review/i.test(c.nextAction.label));
    return { aum, byType, active, newThisMonth, idle, due30, renewals, reviews, count: clients.length };
  }
  App.totals = totals;

  const ytdSales = () => D.sales.values.reduce((a, b) => a + b, 0);
  const aumHistory = (end) => D.walk(5150, 12, end, 0.012, 0.022);

  /* ======================================================
   * Talk to my Products
   * ====================================================== */
  const PRODUCT_UPDATES = [
    ['BD01', 'December SSB tranche open — 2.35% average 10-year return, applications close 30 Nov.'],
    ['FD01', 'Harbourfront Bank raised its 12-month FD board rate to 2.85% p.a. for fresh funds.'],
    ['IN03', 'Lion Peak Invest-Link 360 published a revised charge illustration following the MAS ILP consultation.'],
    ['UT06', 'Lion Peak Global Technology Fund re-opened to new subscriptions after a capacity review.'],
  ];
  const RISK_FIT = { Conservative: ['Low'], Balanced: ['Low', 'Moderate'], Moderate: ['Low', 'Moderate'], Growth: ['Moderate', 'High'], Aggressive: ['Moderate', 'High'] };
  const pill = (p) => `<button class="prod-pill" data-prod="${p.id}">${icon(CLS_ICON[p.cls], 13)}${esc(p.name)}</button>`;
  const retTxt = (p) => p.rateLabel || (p.ret != null ? p.ret.toFixed(1) + '% p.a.' : '—');
  const prodTable = (list) => `<table class="mini-tbl"><thead><tr><th>Product</th><th>Risk</th><th>3Y / rate</th><th>Min.</th></tr></thead><tbody>${list.map((p) =>
    `<tr><td>${pill(p)}</td><td>${esc(p.risk)}</td><td class="num">${esc(retTxt(p))}</td><td class="num">${esc(p.minLabel || F.sgdFull(p.min))}</td></tr>`).join('')}</tbody></table>`;
  const DISCLAIM = `<div class="disclaimer">${icon('shieldCheck', 13)}Drafted from Athena’s product shelf — review before advising a client.</div>`;

  function answer(qRaw) {
    const q = qRaw.toLowerCase();
    const P = D.products;
    const client = state.clients.find((c) => q.includes(c.name.toLowerCase())) ||
      state.clients.find((c) => c.name.split(' ').length > 1 && q.includes(c.name.split(' ').slice(-2).join(' ').toLowerCase()));

    if (client) {
      const fits = P.filter((p) => RISK_FIT[client.risk].includes(p.risk) && p.ret != null && p.min <= client.cash)
        .sort((a, b) => b.ret - a.ret).slice(0, 3);
      const goal = client.goals[0];
      return `<p><b>${esc(client.name)}</b> (${client.id}) · ${riskBadge(client.risk)} · AUM ${F.sgd(client.aum)} · idle cash ${F.sgd(client.cash)}.</p>
        <p>Primary goal: <b>${esc(goal.name)}</b> at ${goal.pct}% funded. Products on the shelf that match a <b>${esc(client.risk.toLowerCase())}</b> profile and fit the available cash:</p>
        ${fits.length ? prodTable(fits) : '<p>No shelf products fit the current cash balance.</p>'}
        <p>Next step on record: <b>${esc(client.nextAction.label)}</b> on ${F.date(client.nextAction.date)}. ${fits.some((p) => p.tags.includes('CKA required')) ? 'A CKA is required for ILPs.' : ''}</p>${DISCLAIM}`;
    }
    const prod = P.find((p) => q.includes(p.name.toLowerCase()));
    if (prod && !/compare/.test(q)) {
      const fitFor = Object.keys(RISK_FIT).filter((r) => RISK_FIT[r].includes(prod.risk));
      return `<p>${pill(prod)} from <b>${esc(prod.provider)}</b></p><p>${esc(prod.desc)}</p>
        <table class="mini-tbl"><tbody><tr><th>Risk</th><td>${esc(prod.risk)}</td></tr><tr><th>3Y return / rate</th><td class="num">${esc(retTxt(prod))}</td></tr>
        <tr><th>Fees</th><td>${esc(prod.fee)}</td></tr><tr><th>Minimum</th><td class="num">${esc(prod.minLabel || F.sgdFull(prod.min))}</td></tr><tr><th>Horizon</th><td>${esc(prod.horizon)}</td></tr></tbody></table>
        <p>Fits <b>${fitFor.join(', ').toLowerCase()}</b> profiles. ${state.clients.filter((c) => fitFor.includes(c.risk) && c.cash >= prod.min).length} of your clients match on risk profile and available cash.${prod.tags.includes('CKA required') ? ' A Customer Knowledge Assessment is required.' : ''}</p>${DISCLAIM}`;
    }
    if (/compare/.test(q)) {
      let list = P.filter((p) => q.includes(p.name.toLowerCase().split(' ')[0].toLowerCase()) && p.cls === 'Unit Trust');
      if (list.length < 2) list = P.filter((p) => p.cls === 'Unit Trust').sort((a, b) => b.ret - a.ret).slice(0, 3);
      return `<p>Here’s a side-by-side of ${list.length} unit trusts:</p>
        <table class="mini-tbl"><thead><tr><th>Fund</th><th>Risk</th><th>3Y p.a.</th><th>Fee</th><th>Fund size</th></tr></thead><tbody>${list.map((p) =>
          `<tr><td>${pill(p)}</td><td>${esc(p.risk)}</td><td class="num">${p.ret.toFixed(1)}%</td><td>${esc(p.fee)}</td><td class="num">${F.sgd(p.aum)}</td></tr>`).join('')}</tbody></table>
        <p>Higher 3-year returns came with higher volatility — the technology and Asia growth funds suit long horizons only. Past performance is not indicative of future results.</p>${DISCLAIM}`;
    }
    if (/outlook|market|sti|index|rates?\b/.test(q)) {
      const sti = D.market.cards[0];
      return `<p><b>STI ${F.num(sti.value, 2)}</b> ${delta(sti.pct)} on the day. ${esc(D.market.insights.headline)}</p>
        <p>• 3M SORA at 1.62%, edging lower — fixed deposit rates likely to soften into 2027.<br>• S-REITs firming on a stable-yield outlook.<br>• USD/SGD at 1.2968; SGD firm within the policy band.</p>
        <p>Positioning ideas: lock in ${pill(D.products.find((p) => p.id === 'FD03'))} for conservative clients, and review REIT exposure via ${pill(D.products.find((p) => p.id === 'UT05'))}.</p>${DISCLAIM}`;
    }
    if (/update|latest|new product|launch/.test(q)) {
      return `<p>Latest product updates this week:</p>${PRODUCT_UPDATES.map(([id, t]) => `<p>${pill(App.productById(id))}<br>${esc(t)}</p>`).join('')}${DISCLAIM}`;
    }
    if (/idle|cash/.test(q)) {
      const idle = state.clients.filter((c) => c.cash >= 250000).sort((a, b) => b.cash - a.cash);
      return `<p><b>${idle.length} clients</b> hold more than S$250K in idle cash (${F.sgd(idle.reduce((a, c) => a + c.cash, 0))} in total). Largest balances:</p>
        <table class="mini-tbl"><thead><tr><th>Client</th><th>Profile</th><th>Idle cash</th></tr></thead><tbody>${idle.slice(0, 5).map((c) => `<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.risk)}</td><td class="num">${F.sgd(c.cash)}</td></tr>`).join('')}</tbody></table>
        <p>Short-term parking: ${pill(App.productById('UT07'))} ${pill(App.productById('FD01'))} ${pill(App.productById('BD01'))}</p>${DISCLAIM}`;
    }
    const themed = [
      [/retire|srs|cpf|annuit/, (p) => p.cls === 'Retirement' || p.tags.some((t) => /SRS|CPF/.test(t)), 'Retirement-ready options (SRS / CPF eligible where noted):'],
      [/insur|protect|cover|term|health/, (p) => p.cls === 'Insurance', 'Protection products on the shelf:'],
      [/low risk|conservative|income|safe|stable/, (p) => p.risk === 'Low', 'Lower-risk products suitable for capital stability:'],
      [/growth|high return|aggressive|equity/, (p) => p.risk === 'High', 'Higher-growth products (long horizon, higher volatility):'],
      [/bond|fixed income|ssb/, (p) => p.cls === 'Bond' || p.id === 'UT03', 'Fixed income options:'],
      [/deposit|fd\b/, (p) => p.cls === 'Fixed Deposit', 'Fixed deposits on the shelf (SDIC-insured up to S$100K per depositor per bank):'],
    ];
    for (const [re, f, lead] of themed) if (re.test(q)) return `<p>${lead}</p>${prodTable(P.filter(f).slice(0, 5))}${DISCLAIM}`;

    if (/find a product|for a client|recommend/.test(q)) {
      const picks = state.clients.slice(0, 3);
      return `<p>Sure — which client is this for? Pick one or type a name:</p><p>${picks.map((c) => `<button class="prod-pill" data-ask="Find a product for ${esc(c.name)}">${icon('user', 13)}${esc(c.name)}</button>`).join('')}</p>`;
    }
    const words = q.split(/\W+/).filter((w) => w.length > 3);
    const hits = P.filter((p) => words.some((w) => (p.name + ' ' + p.provider + ' ' + p.tags.join(' ')).toLowerCase().includes(w)));
    if (hits.length) return `<p>I found ${hits.length} matching product${hits.length > 1 ? 's' : ''}:</p>${prodTable(hits.slice(0, 5))}${DISCLAIM}`;
    return `<p>I can help with products, clients and markets. Try:</p><p>
      <button class="prod-pill" data-ask="Compare investment funds">${icon('signal', 13)}Compare investment funds</button>
      <button class="prod-pill" data-ask="Which clients have idle cash?">${icon('wallet', 13)}Clients with idle cash</button>
      <button class="prod-pill" data-ask="Find a product for Tan Mei Ling">${icon('user', 13)}A product for Tan Mei Ling</button>
      <button class="prod-pill" data-ask="Show retirement products">${icon('umbrella', 13)}Retirement products</button></p>`;
  }

  Pages.talk = {
    title: 'Talk to my Products',
    sub: 'Get product insights, compare options, and find the best fit for your clients.',
    render(view, params = {}) {
      const t = totals();
      const focus = D.products.filter((p) => p.ret != null && p.ret >= 10).length;
      const pending = t.due30.length;
      const recs = ['UT01', 'UT02', 'UT07'].map(App.productById);
      const recWhy = { UT01: 'Suitable for long-term wealth creation (5y+)', UT02: 'Diversified option for steady growth and income', UT07: `Parks idle cash for ${t.idle.length} clients with daily liquidity` };
      view.innerHTML = `
        <section class="hero-ai">
          <h2>${icon('sparkles', 28)}How can I help with your products today?</h2>
          <p class="greet">${App.greeting()}, ${esc(App.user.name || 'James')}. ${t.idle.length} clients have idle cash above S$250K and ${t.reviews.length} reviews are due in the next 30 days.</p>
          <div class="chips">
            <button class="chip" data-ask="Compare investment funds">${icon('signal', 16)}Compare investment funds</button>
            <button class="chip" data-ask="Find a product for a client">${icon('users', 16)}Find a product for a client</button>
            <button class="chip" data-ask="What is the current market outlook?">${icon('trendUp', 16)}Current market outlook</button>
            <button class="chip" data-ask="Latest product updates">${icon('file', 16)}Latest product updates</button>
            <button class="chip" data-ask="Which clients have idle cash?">${icon('wallet', 16)}Idle cash opportunities</button>
          </div>
          <div class="chat-log" id="chatLog" aria-live="polite"></div>
          <form class="composer" id="composer">
            <input id="ask" placeholder="Ask about our products, market trends, or client recommendations…" aria-label="Ask Athena" autocomplete="off">
            <button type="button" class="attach" title="Attach a fact-find (demo)" aria-label="Attach file">${icon('clip', 19)}</button>
            <button class="send" aria-label="Send">${icon('send', 18)}</button>
          </form>
        </section>

        <div class="grid g-4 mt">
          ${kpi('users', 'My Clients', t.count, `<span class="delta up">+${t.newThisMonth}</span> this month`)}
          ${kpi('layers', 'Active Portfolios', t.active, `${F.sgd(t.aum)} AUM`, 'blue')}
          ${kpi('trendUp', 'Products in Focus', focus, 'Top performing (10%+ 3Y)', 'green')}
          ${kpi('calendar', 'Pending Actions', pending, 'Client follow-ups & reviews (30 days)', 'violet')}
        </div>

        <div class="grid g-main-side mt">
          <section class="card">
            <div class="card-head"><div><h3>Product Recommendations</h3><p>AI-suggested products based on your clients and market conditions.</p></div>
              <button class="link-btn" data-go="products">View all products ${icon('arrowRight', 15)}</button></div>
            ${recs.map((p) => `<div class="rec" data-prod="${p.id}" tabindex="0" role="button">
              <span class="cell-ico">${icon(CLS_ICON[p.cls], 20)}</span>
              <span><b style="font-size:15px">${esc(p.name)}</b> <span class="badge blue">${esc(p.tags[0])}</span> ${riskBadge(p.risk)}<small style="display:block;color:var(--muted);margin-top:3px">${esc(recWhy[p.id])}</small></span>
              <span class="r-ret"><b>${p.ret.toFixed(1)}%</b><small>3Y annualised</small></span>${icon('chevRight', 18)}</div>`).join('')}
          </section>
          <section class="card">
            <div class="card-head"><h3>Market & News</h3><button class="link-btn" data-go="market">View all ${icon('arrowRight', 15)}</button></div>
            <div class="list" id="talkNewsList">${D.market.news.slice(0, 3).map(newsItem).join('')}</div>
          </section>
        </div>`;
      refreshNewsWhenLoaded(view, '#talkNewsList', 3);

      const log = $('#chatLog', view);
      const send = (text) => {
        if (!text.trim()) return;
        const me = document.createElement('div');
        me.className = 'msg me';
        me.innerHTML = '<div class="bubble"></div>';
        me.querySelector('.bubble').textContent = text;
        log.appendChild(me);
        const ai = document.createElement('div');
        ai.className = 'msg ai';
        ai.innerHTML = `<span class="ai-ico">${icon('sparkles', 16)}</span><div class="bubble"><span class="typing"><i></i><i></i><i></i></span></div>`;
        log.appendChild(ai);
        log.scrollTop = log.scrollHeight;
        setTimeout(() => { ai.querySelector('.bubble').innerHTML = answer(text); log.scrollTop = log.scrollHeight; }, 650 + Math.random() * 500);
      };
      $('#composer', view).addEventListener('submit', (e) => { e.preventDefault(); const i = $('#ask', view); send(i.value); i.value = ''; });
      $('.attach', view).addEventListener('click', () => App.toast('Document upload is disabled in this demo.', 'clip'));
      view.addEventListener('click', (e) => {
        const ask = e.target.closest('[data-ask]'); if (ask) return send(ask.dataset.ask);
        const pr = e.target.closest('[data-prod]'); if (pr) return go('products', { product: pr.dataset.prod });
        const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
      });
      view.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.rec')) go('products', { product: e.target.dataset.prod }); });
      bindBookmarks(view);
      if (params.ask) { send(params.ask); history.replaceState(null, '', '#/talk'); }
    },
  };

  function kpi(ic, label, value, sub, tone = '', sparkId) {
    const toneCls = { green: 'green', violet: 'violet', amber: 'amber' }[tone] || '';
    return `<div class="card kpi"><span class="k-ico ${toneCls}">${icon(ic, 22)}</span><div class="k-body"><div class="k-label">${label}</div><div class="k-value">${value}</div><div class="k-sub">${sub}</div></div>${sparkId ? `<div class="k-spark" id="${sparkId}"></div>` : ''}</div>`;
  }
  App.kpi = kpi;

  function newsItem(n) {
    const on = state.bookmarks.has(n.id);
    const title = n.live && n.url
      ? `<a class="news-title" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.title)}</a>`
      : `<button class="news-title" data-news="${esc(n.id)}">${esc(n.title)}</button>`;
    const meta = [n.date, n.cat, n.read == null ? '' : `${n.read} min read`].filter(Boolean).map(esc).join(' · ');
    return `<div class="list-item"><span class="news-thumb" style="background:linear-gradient(135deg,${n.tone[0]},${n.tone[1]})">${icon(n.icon, 24)}</span>
      <div class="grow">${title}<div class="meta">${meta}</div></div>
      <button class="bm ${on ? 'on' : ''}" data-bm="${n.id}" aria-pressed="${on}" aria-label="Bookmark">${icon('bookmark', 18)}</button></div>`;
  }
  function bindBookmarks(view) {
    view.addEventListener('click', (e) => {
      const b = e.target.closest('[data-bm]');
      if (b) {
        const id = b.dataset.bm;
        state.bookmarks.has(id) ? state.bookmarks.delete(id) : state.bookmarks.add(id);
        App.persist();
        b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on'));
        App.toast(state.bookmarks.has(id) ? 'Saved to your reading list' : 'Removed from reading list', 'bookmark');
        return;
      }
      const n = e.target.closest('[data-news]');
      if (n) openNews(n.dataset.news);
    });
  }
  function openNews(id) {
    const n = D.market.news.find((x) => x.id === id);
    if (!n) return;
    App.modal({
      title: n.cat,
      body: `<div class="news-thumb" style="width:100%;height:120px;margin-bottom:16px;background:linear-gradient(135deg,${n.tone[0]},${n.tone[1]})">${icon(n.icon, 44)}</div>
        <h3 style="font-size:20px;margin-bottom:6px">${esc(n.title)}</h3><div class="meta" style="margin-bottom:14px">${esc(n.date)}${n.read == null ? '' : ` · ${n.read} min read`}</div>
        <p style="color:var(--text-2);line-height:1.65">${esc(n.summary)}</p>
        ${n.live ? '' : '<p style="color:var(--muted);font-size:12px">Illustrative summary for demo purposes.</p>'}`,
      foot: `<button class="btn" data-close>Close</button><button class="btn primary" data-close onclick="App.go('talk')">${icon('sparkles', 16)}Discuss with Athena AI</button>`,
    });
  }
  App.newsItem = newsItem; App.bindBookmarks = bindBookmarks;

  /* ======================================================
   * Dashboard
   * ====================================================== */
  Pages.dashboard = {
    title: 'Dashboard',
    sub: 'Your clients, portfolios, sales and key opportunities at a glance.',
    render(view) {
      const t = totals();
      const hist12 = aumHistory(t.aum);
      const mom = (hist12[11] / hist12[10] - 1) * 100;
      const ytd = ytdSales();
      const goalPct = ytd / D.sales.annualTarget;
      const s = D.sales, n = s.values.length;
      const month = s.values[n - 1], target = s.monthlyTarget[n - 1];
      const vsLast = (month / s.values[n - 2] - 1) * 100, vsLY = (month / s.lastYearSameMonth - 1) * 100;
      const months12 = []; for (let i = 11; i >= 0; i--) months12.push(new Date(2026, 10 - i, 1));

      const upcoming = [...state.clients].filter((c) => F.daysFromToday(c.nextAction.date) >= 0)
        .sort((a, b) => a.nextAction.date - b.nextAction.date).slice(0, 4);

      const types = ['Unit Trusts', 'Equities', 'Fixed Deposits', 'Insurance', 'Bonds & Others'];
      const donutItems = types.map((k, i) => ({ label: k, value: t.byType[k], color: `var(--series-${i + 1})` }));

      view.innerHTML = `
        <div class="grid g-main-side">
          <section class="card">
            <div class="card-head"><div><h3>SGX Delayed Quotes</h3><p>Yahoo Finance · delayed data; delay varies and is often about 8–13 minutes.</p></div>
              <button class="link-btn" data-go="market">Market details ${icon('arrowRight', 15)}</button></div>
            <div id="dashboardMarketSource" class="quote-feed-status" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px"></div>
            <div id="dashboardMarketGrid" class="grid g-5"><div class="empty" style="grid-column:1/-1">${icon('refresh', 30)}Loading delayed quotes…</div></div>
          </section>
          <section class="card">
            <div class="card-head"><div><h3>Latest Financial News</h3><p>Choose a topic to browse related stories</p></div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span id="dashboardNewsSource" class="badge outline">Demo stories</span>
                <button class="link-btn" data-dashboard-all-news>View all ${icon('arrowRight', 15)}</button></div></div>
            <div class="filters" id="dashboardNewsTopics" aria-label="Browse news by topic" style="margin-bottom:12px"></div>
            <div class="list" id="dashboardNewsList">${D.market.news.slice(0, 3).map(newsItem).join('')}</div>
          </section>
        </div>
        <div class="grid g-4">
          ${kpi('users', 'Total Clients', t.count, `<span class="delta up">${icon('arrowUp', 13)}+${t.newThisMonth}</span> this month`, '', 'spk1')}
          ${kpi('layers', 'Assets Under Advisory', F.sgd(t.aum), `${delta(mom, 1)} MoM`, '', 'spk2')}
          ${kpi('target', 'Monthly Sales', F.sgd(month), `${delta(vsLast, 0)} vs last month`, 'violet', 'spk3')}
          <div class="card kpi"><span class="k-ico amber">${icon('trophy', 22)}</span><div class="k-body"><div class="k-label">Goal Progress (2026)</div>
            <div class="k-value">${Math.round(goalPct * 100)}%</div><div class="progress gold" style="margin:8px 0 6px"><i style="width:${goalPct * 100}%"></i></div>
            <div class="k-sub">${F.sgd(ytd)} of ${F.sgd(s.annualTarget, 0)} target</div></div></div>
        </div>

        <div class="grid g-main-side mt">
          <section class="card">
            <div class="card-head"><div><h3>Portfolio AUM Trend</h3><p>Total assets under advisory, month-end</p></div>
              <div class="seg-ctl light" id="aumRange"><button data-r="6" class="on">6M</button><button data-r="12">12M</button></div></div>
            <div id="aumChart"></div>
          </section>
          <section class="card">
            <div class="card-head"><h3>AUM by Product Type</h3></div>
            <div style="display:flex;gap:24px;align-items:center;flex-wrap:wrap;justify-content:center">
              <div id="aumDonut"></div>
              <div class="donut-legend">${donutItems.map((d) => `<div class="dl-row"><i style="background:${d.color}"></i><span>${d.label}</span><span class="pct">${Math.round((d.value / t.aum) * 100)}%</span><span class="amt">${F.sgd(d.value)}</span></div>`).join('')}</div>
            </div>
          </section>
        </div>

        <div class="grid g-3 mt">
          <section class="card">
            <div class="card-head"><h3>Key Opportunities</h3><button class="link-btn" data-go="crm">View all ${icon('arrowRight', 15)}</button></div>
            <div class="list">
              ${opp('trendUp', `${t.idle.length} clients`, 'with idle cash (> S$250K) for investment', 'crm', { tab: 'idle' })}
              ${opp('refresh', `${t.reviews.length} portfolios`, 'due for review in the next 30 days', 'crm', { tab: 'reviews' })}
              ${opp('shield', `${t.renewals.length} clients`, 'with policy renewals (≤ 30 days)', 'crm', { tab: 'renewal' })}
            </div>
          </section>
          <section class="card">
            <div class="card-head"><h3>Upcoming Activities</h3><button class="link-btn" data-go="planning">View planning ${icon('arrowRight', 15)}</button></div>
            <div class="list">${upcoming.map((c, i) => `<div class="list-item" data-client="${c.id}" style="cursor:pointer">
              <span class="date-chip ${i % 2 ? 'amber' : ''}"><small>${F.mon(c.nextAction.date)}</small><b>${c.nextAction.date.getDate()}</b></span>
              <div class="grow"><b>${esc(c.nextAction.label)} – ${esc(c.name)}</b><small>${F.time(c.nextAction.date)} – ${F.time(new Date(+c.nextAction.date + 36e5))}</small></div></div>`).join('')}</div>
          </section>
          <section class="card">
            <div class="card-head"><h3>Sales Performance</h3><span class="badge outline">This month</span></div>
            <div id="salesGauge"></div>
            <p style="text-align:center;margin:4px 0 14px;color:var(--up);font-weight:700">${Math.round((month / target) * 100)}% of target</p>
            <div style="display:flex;gap:12px;justify-content:space-around;text-align:center">
              <div><div style="font-weight:800;font-size:18px">${delta(vsLast, 0)}</div><small style="color:var(--muted)">vs last month</small></div>
              <div><div style="font-weight:800;font-size:18px">${delta(vsLY, 0)}</div><small style="color:var(--muted)">vs same month last year</small></div>
            </div>
          </section>
        </div>`;

      refreshNewsWhenLoaded(view, '#dashboardNewsList', 3, '#dashboardNewsSource');
      if (typeof App.loadLiveMarket === 'function') {
        App.loadLiveMarket().then((live) => {
          if (!view.isConnected) return;
          const market = live && live.market;
          if (typeof App.startLiveQuoteFeed !== 'function' || typeof App.renderLiveQuoteFeed !== 'function') {
            $('#dashboardMarketSource', view).textContent = 'Delayed quote display is unavailable';
            $('#dashboardMarketGrid', view).innerHTML = `<div class="empty" style="grid-column:1/-1">${icon('alert', 30)}The quote display helper did not load.</div>`;
            return;
          }
          App.startLiveQuoteFeed(
            view,
            market && market.liveQuotes || [],
            (rows, error) => App.renderLiveQuoteFeed(
              $('#dashboardMarketSource', view),
              $('#dashboardMarketGrid', view),
              rows,
              error,
            ),
            !live || !market || market.liveQuoteError,
          );
        });
      } else {
        $('#dashboardMarketSource', view).textContent = 'Live market data unavailable';
        $('#dashboardMarketGrid', view).innerHTML = `<div class="empty" style="grid-column:1/-1">${icon('alert', 30)}Market data helper is not loaded.</div>`;
      }

      Charts.spark($('#spk1', view), [98, 103, 107, 110, 114, 118, 121, 125, t.count], { color: 'var(--series-1)' });
      Charts.spark($('#spk2', view), hist12.slice(-8), { color: 'var(--series-1)' });
      Charts.spark($('#spk3', view), s.values.slice(-8), { color: 'var(--series-1)' });
      Charts.donut($('#aumDonut', view), donutItems, { size: 190, center: { top: 'S$', value: F.sgd(t.aum).replace('S$', ''), label: 'Total AUM' }, fmt: F.sgd, aria: 'AUM by product type' });
      Charts.gauge($('#salesGauge', view), month / target, { value: F.sgd(month), sub: `of ${F.sgd(target, 1)}`, color: 'var(--series-1)' });

      const drawAum = (r) => {
        const vals = hist12.slice(-r), labs = months12.slice(-r);
        Charts.line($('#aumChart', view), {
          labels: labs, series: [{ name: 'Total AUM', values: vals, color: 'var(--series-1)' }], height: 250, markers: true, xTicks: r,
          fmtY: (v) => F.sgd(v, 0), fmtEnd: (v) => F.sgd(v), fmtTipVal: (v) => F.sgd(v),
          fmtX: (d) => d.toLocaleDateString('en-SG', { month: 'short' }), fmtTip: (d) => d.toLocaleDateString('en-SG', { month: 'long', year: 'numeric' }), padLeft: 64,
        });
      };
      drawAum(6);
      $('#aumRange', view).addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        $$('#aumRange button', view).forEach((x) => x.classList.toggle('on', x === b));
        drawAum(+b.dataset.r);
      });
      view.addEventListener('click', (e) => {
        const topic = e.target.closest('[data-dashboard-news-topic]');
        if (topic) return go('market', { tab: 'news', topic: topic.dataset.dashboardNewsTopic });
        if (e.target.closest('[data-dashboard-all-news]')) return go('market', { tab: 'news' });
        const o = e.target.closest('[data-opp]'); if (o) return go(o.dataset.opp, JSON.parse(o.dataset.params));
        const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
        const c = e.target.closest('[data-client]'); if (c) return go('crm', { client: c.dataset.client });
      });
    },
  };
  function opp(ic, big, small, page, params) {
    return `<div class="list-item"><span class="cell-ico">${icon(ic, 18)}</span><div class="grow"><b style="font-size:15px">${big}</b><small>${small}</small></div>
      <button class="btn soft sm" data-opp="${page}" data-params='${JSON.stringify(params)}'>Take action</button></div>`;
  }
})();

/* Pages: Sales & Goals, Reports & Insights, Settings */
(function () {
  const { $, $$, esc, F, delta, state, Pages, go } = App;
  const D = DATA;

  /* ======================================================
   * Sales & Goals
   * ====================================================== */
  Pages.sales = {
    title: 'Sales & Goals',
    sub: 'Track production against target, your pipeline and 2026 goals.',
    render(view) {
      const s = D.sales, n = s.values.length;
      const month = s.values[n - 1], target = s.monthlyTarget[n - 1];
      const ytd = s.values.reduce((a, b) => a + b, 0);
      const runRate = (s.values[n - 1] + s.values[n - 2] + s.values[n - 3]) / 3;
      const projected = ytd + runRate; // December at the 3-month run rate
      const conv = s.funnel[s.funnel.length - 1].count / s.funnel[0].count;
      const mixTotal = s.mix.reduce((a, b) => a + b.value, 0);
      const fmtGoal = (g, v) => g.fmt === 'S$' ? F.sgd(v) : g.fmt === 'h' ? `${v} h` : String(v);

      view.innerHTML = `
        <div class="grid g-4">
          ${App.kpi('target', 'Sales this month', F.sgd(month), `${Math.round((month / target) * 100)}% of ${F.sgd(target, 1)} target`)}
          ${App.kpi('trophy', 'Year to date', F.sgd(ytd), `${Math.round((ytd / s.annualTarget) * 100)}% of ${F.sgd(s.annualTarget, 0)} goal`, 'amber')}
          ${App.kpi('userCheck', 'New clients (YTD)', `${s.goals[0].current} / ${s.goals[0].target}`, `${s.goals[0].target - s.goals[0].current} to go in December`, 'green')}
          ${App.kpi('activity', 'Lead → submitted', `${Math.round(conv * 100)}%`, `${s.funnel[s.funnel.length - 1].count} of ${s.funnel[0].count} leads this year`, 'violet')}
        </div>

        <div class="grid g-main-side mt">
          <section class="card">
            <div class="card-head"><div><h3>Monthly sales vs target</h3><p>New investment and premium inflows, 2026</p></div>
              <div class="legend"><span><i style="background:var(--series-1)"></i>Sales</span><span><i class="tick"></i>Target</span></div></div>
            <div id="salesBars"></div>
          </section>
          <section class="card">
            <div class="card-head"><h3>2026 annual goal</h3><span class="badge outline">${F.sgd(s.annualTarget, 0)}</span></div>
            <div id="ytdGauge"></div>
            <dl class="kv" style="margin-top:16px">
              <dt>Achieved so far</dt><dd>${F.sgd(ytd)}</dd>
              <dt>3-month run rate</dt><dd>${F.sgd(runRate)} / month</dd>
              <dt>Projected year-end</dt><dd>${F.sgd(projected)} (${Math.round((projected / s.annualTarget) * 100)}%)</dd>
              <dt>Needed in December</dt><dd>${F.sgd(s.annualTarget - ytd)}</dd>
            </dl>
            <div class="insight-box" style="margin:16px 0 0">${icon('bulb', 20)}<span>Closing the gap needs ~${F.sgd(s.annualTarget - ytd - runRate)} above run rate — the ${App.totals().idle.length} idle-cash clients are the fastest route.</span></div>
          </section>
        </div>

        <div class="grid g-3 mt">
          <section class="card"><div class="card-head"><h3>2026 goals</h3></div>
            ${s.goals.map((g) => { const p = Math.min(1, g.current / g.target); return `<div class="goal" style="grid-template-columns:34px 1fr 52px"><span class="g-ico">${icon(g.icon, 17)}</span><div><b>${esc(g.name)} <span style="color:var(--muted);font-weight:500">· ${fmtGoal(g, g.current)} of ${fmtGoal(g, g.target)}</span></b><div class="progress ${p >= 0.9 ? 'green' : ''}"><i style="width:${p * 100}%"></i></div></div><span class="pct">${Math.round(p * 100)}%</span></div>`; }).join('')}
          </section>
          <section class="card"><div class="card-head"><div><h3>Sales mix (YTD)</h3><p>By product type</p></div></div>
            ${s.mix.map((m) => `<div class="hbar"><span>${esc(m.label)}</span><span class="track"><i style="width:${(m.value / s.mix[0].value) * 100}%"></i></span><span class="v">${F.sgd(m.value)}</span></div>`).join('')}
            <p style="color:var(--muted);font-size:12px;margin:10px 0 0">Unit trusts are ${Math.round((s.mix[0].value / mixTotal) * 100)}% of production.</p>
          </section>
          <section class="card"><div class="card-head"><div><h3>Pipeline</h3><p>Advice journeys by stage, 2026</p></div><button class="link-btn" data-go="planning">Open planning ${icon('arrowRight', 15)}</button></div>
            ${s.funnel.map((f, i) => `<div class="funnel-row"><span>${esc(f.stage)}</span><span><span class="fbar" style="width:${(f.count / s.funnel[0].count) * 82}%;background:var(--series-1)"></span><span class="fcount">${f.count}</span></span><span class="conv">${i ? Math.round((f.count / s.funnel[i - 1].count) * 100) + '% conv.' : '—'}</span></div>`).join('')}
          </section>
        </div>`;

      Charts.bars($('#salesBars', view), {
        labels: s.months, values: s.values, targets: s.monthlyTarget, color: 'var(--series-1)', height: 280, seriesName: 'Sales', padLeft: 58,
        fmtY: (v) => F.sgd(v, 1), fmtTip: (v) => F.sgd(v), tipLabel: (i) => `${s.months[i]} 2026`,
      });
      Charts.gauge($('#ytdGauge', view), ytd / s.annualTarget, { value: `${Math.round((ytd / s.annualTarget) * 100)}%`, sub: `${F.sgd(ytd)} achieved`, color: 'var(--series-1)' });
      view.addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go); });
    },
  };

  /* ======================================================
   * Reports & Insights
   * ====================================================== */
  Pages.reports = {
    title: 'Reports & Insights',
    sub: 'Generate reports and surface what needs your attention across the book.',
    render(view) {
      const cs = state.clients;
      const t = App.totals();
      const concentrated = cs.filter((c) => c.aum > 0 && Math.max(...Object.values(c.holdings)) / c.aum > 0.5);
      const overdue = cs.filter((c) => F.daysFromToday(c.nextAction.date) < 0);
      const noProtection = cs.filter((c) => c.status === 'Active' && c.holdings.Insurance / c.aum < 0.06);
      const idleTotal = t.idle.reduce((a, c) => a + c.cash, 0);
      const byRisk = D.RISKS.map((r) => ({ label: r, value: cs.filter((c) => c.risk === r).reduce((a, c) => a + c.aum, 0), n: cs.filter((c) => c.risk === r).length }));
      const bands = [['< S$250K', 0, 25e4], ['S$250K–500K', 25e4, 5e5], ['S$500K–1M', 5e5, 1e6], ['S$1M–2M', 1e6, 2e6], ['S$2M+', 2e6, Infinity]].map(([l, lo, hi]) => ({ label: l, n: cs.filter((c) => c.aum >= lo && c.aum < hi).length }));
      const maxBand = Math.max(...bands.map((b) => b.n));

      const insights = [
        { sev: 'serious', label: 'Action', icon: 'alert', title: `${overdue.length} client actions are overdue`, text: 'Follow up before month-end to keep review cadence on track.', go: ['crm', { tab: 'all' }] },
        { sev: 'warning', label: 'Watch', icon: 'pie', title: `${concentrated.length} clients have > 50% in one asset class`, text: 'Concentration risk — consider a rebalancing conversation at the next review.', go: ['crm', { tab: 'high' }] },
        { sev: 'info', label: 'Opportunity', icon: 'wallet', title: `${F.sgd(idleTotal)} idle cash across ${t.idle.length} clients`, text: 'Money market, FD and SSB options are on the shelf for short-term parking.', go: ['crm', { tab: 'idle' }] },
        { sev: 'info', label: 'Opportunity', icon: 'shield', title: `${noProtection.length} active client${noProtection.length === 1 ? '' : 's'} with little protection cover`, text: 'Under 6% of assets in insurance — a protection gap review may help.', go: ['products', { product: 'IN02' }] },
        { sev: 'good', label: 'On track', icon: 'checkCircle', title: `${state.cases.filter((k) => k.step >= 4).length} advice journeys past fact-find`, text: 'Gated workflow evidence is complete for every passed step.', go: ['planning'] },
      ];
      const SEV = { serious: 'red', warning: 'amber', info: 'blue', good: 'green' };

      const REPORTS = [
        { key: 'book', icon: 'users', title: 'Client book summary', desc: 'Every client with AUM, risk profile, status and next action.', rows: () => [['Client ID', 'Name', 'Status', 'Risk profile', 'AUM (SGD)', 'Idle cash (SGD)', 'Client since', 'Next action', 'Due'], ...cs.map((c) => [c.id, c.name, c.status, c.risk, Math.round(c.aum), c.cash, c.since, c.nextAction.label, F.date(c.nextAction.date)])] },
        { key: 'aum', icon: 'pie', title: 'AUM by product type', desc: 'Assets under advisory split across the five product groups.', rows: () => [['Product type', 'AUM (SGD)', 'Share'], ...Object.entries(t.byType).map(([k, v]) => [k, Math.round(v), ((v / t.aum) * 100).toFixed(1) + '%'])] },
        { key: 'sales', icon: 'target', title: 'Sales vs target (2026)', desc: 'Monthly production, targets and attainment.', rows: () => [['Month', 'Sales (SGD)', 'Target (SGD)', 'Attainment'], ...D.sales.months.map((m, i) => [m + ' 2026', D.sales.values[i], D.sales.monthlyTarget[i], Math.round((D.sales.values[i] / D.sales.monthlyTarget[i]) * 100) + '%'])] },
        { key: 'reviews', icon: 'calendar', title: 'Reviews due (30 days)', desc: 'Upcoming client reviews and renewals for scheduling.', rows: () => [['Due', 'Client', 'Action', 'AUM (SGD)'], ...t.due30.sort((a, b) => a.nextAction.date - b.nextAction.date).map((c) => [F.date(c.nextAction.date), c.name, c.nextAction.label, Math.round(c.aum)])] },
        { key: 'audit', icon: 'shieldCheck', title: 'Compliance case register', desc: 'Advice journeys with current gate and outstanding checks.', rows: () => [['Case', 'Client', 'Plan', 'Product', 'Current step', 'Outstanding checks'], ...state.cases.map((k) => [k.id, (App.clientById(k.client) || {}).name || k.client, k.plan, k.product, k.step >= 8 ? 'Completed' : D.STEPS[k.step].n + ' ' + D.STEPS[k.step].name, k.done.filter((x) => !x).length])] },
        { key: 'risk', icon: 'shield', title: 'AUM by risk profile', desc: 'Client count and assets for each risk profile.', rows: () => [['Risk profile', 'Clients', 'AUM (SGD)'], ...byRisk.map((r) => [r.label, r.n, Math.round(r.value)])] },
      ];

      view.innerHTML = `
        <div class="grid g-main-side">
          <section class="card"><div class="card-head"><h3 style="display:flex;gap:8px;align-items:center"><span style="color:var(--violet)">${icon('sparkles', 20)}</span>AI insights</h3><span class="badge outline">Updated ${F.dateShort(D.TODAY)}</span></div>
            <div class="list">${insights.map((x, i) => `<div class="list-item"><span class="cell-ico" style="background:var(--${x.sev === 'serious' ? 'down' : x.sev === 'warning' ? 'warn' : x.sev === 'good' ? 'up' : 'brand'}-soft);color:var(--${x.sev === 'serious' ? 'down' : x.sev === 'warning' ? 'warn' : x.sev === 'good' ? 'up' : 'brand-ink'})">${icon(x.icon, 18)}</span>
              <div class="grow"><b>${esc(x.title)}</b><small>${esc(x.text)}</small></div><span class="badge ${SEV[x.sev]}">${esc(x.label)}</span><button class="btn sm" data-ins="${i}">Review</button></div>`).join('')}</div>
          </section>
          <section class="card"><div class="card-head"><div><h3>AUM by risk profile</h3><p>Total client assets per profile</p></div></div><div id="riskBars"></div></section>
        </div>
        <div class="grid g-side-main mt">
          <section class="card"><div class="card-head"><div><h3>Clients by AUM band</h3><p>Number of clients</p></div></div>
            ${bands.map((b) => `<div class="hbar"><span>${b.label}</span><span class="track"><i style="width:${(b.n / maxBand) * 100}%"></i></span><span class="v">${b.n}</span></div>`).join('')}</section>
          <section class="card"><div class="card-head"><h3>Report library</h3><p>CSV exports open in Excel or Google Sheets</p></div>
            <div class="grid g-3">${REPORTS.map((r, i) => `<div class="card report-card" style="box-shadow:none;background:var(--surface-2)"><div class="r-top"><span class="cell-ico">${icon(r.icon, 18)}</span><b>${esc(r.title)}</b></div><p>${esc(r.desc)}</p>
              <div class="r-actions"><button class="btn sm" data-prev="${i}">Preview</button><button class="btn primary sm" data-dl="${i}">${icon('download', 14)}CSV</button></div></div>`).join('')}</div></section>
        </div>`;

      Charts.bars($('#riskBars', view), { labels: byRisk.map((r) => r.label), values: byRisk.map((r) => r.value), color: 'var(--series-1)', height: 250, seriesName: 'AUM', padLeft: 58, fmtY: (v) => F.sgd(v, 0), fmtTip: (v) => F.sgd(v), tipLabel: (i) => `${byRisk[i].label} · ${byRisk[i].n} clients` });

      view.addEventListener('click', (e) => {
        const dl = e.target.closest('[data-dl]'); if (dl) { const r = REPORTS[+dl.dataset.dl]; return App.download(`athena-${r.key}-report.csv`, r.rows()); }
        const pv = e.target.closest('[data-prev]');
        if (pv) {
          const r = REPORTS[+pv.dataset.prev]; const rows = r.rows();
          return App.modal({
            title: r.title, wide: true,
            body: `<div class="table-wrap" style="margin:0;padding:0"><table class="tbl"><thead><tr>${rows[0].map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1, 11).map((row) => `<tr>${row.map((v) => `<td class="num">${esc(typeof v === 'number' && v > 9999 ? F.sgdFull(v) : v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
              <p style="color:var(--muted);font-size:12px;margin:12px 0 0">Showing ${Math.min(10, rows.length - 1)} of ${rows.length - 1} rows.</p>`,
            foot: `<button class="btn" data-close>Close</button><button class="btn primary" id="pvDl">${icon('download', 15)}Download CSV</button>`,
            onMount(m) { $('#pvDl', m).addEventListener('click', () => App.download(`athena-${r.key}-report.csv`, rows)); },
          });
        }
        const ins = e.target.closest('[data-ins]'); if (ins) { const g = insights[+ins.dataset.ins].go; go(g[0], g[1]); }
      });
    },
  };

  /* ======================================================
   * Settings
   * ====================================================== */
  Pages.settings = {
    title: 'Settings',
    sub: 'Profile, appearance, notifications and security.',
    render(view) {
      const u = App.user;
      const prefs = Store.get('prefs', { reviews: true, callbacks: true, market: true, digest: false, twofa: true });
      const theme = Auth.getTheme();
      view.innerHTML = `
        <div class="grid g-2">
          <section class="card">
            <div class="detail-head"><span class="avatar lg" style="background:linear-gradient(135deg,#3d6dff,#8a5cff);color:#fff">${esc(u.initials || 'JT')}</span>
              <div><h3>${esc(u.fullName || 'James Tan')}</h3><small>${esc(u.role || 'Financial Adviser')} · Athena Singapore</small></div></div>
            <div class="section-title">Profile</div>
            <dl class="kv"><dt>Email</dt><dd>${esc(u.email || '')}</dd><dt>Representative no.</dt><dd>${esc(u.repNo || '—')}</dd><dt>Licensed activities</dt><dd>Life insurance · CIS · ILPs</dd><dt>CPD hours (2026)</dt><dd>26 of 30</dd></dl>
            <div class="section-title">Appearance</div>
            <div class="theme-opts">${[['light', 'Light', '#f3f5fa'], ['dark', 'Dark', '#0a1020'], ['system', 'System', 'linear-gradient(90deg,#f3f5fa 50%,#0a1020 50%)']].map(([k, l, bg]) => `<button class="theme-opt ${theme === k ? 'on' : ''}" data-theme-opt="${k}"><span class="prev"><i></i><em style="background:${bg}"></em></span>${l}</button>`).join('')}</div>
          </section>
          <section class="card">
            <div class="card-head"><h3>Notifications</h3></div>
            ${[['reviews', 'Review reminders', 'Remind me 3 days before client reviews'], ['callbacks', 'Call-back alerts', 'Alert when an independent call-back is overdue'], ['market', 'Market moves', 'STI moves of more than 1.5% in a session'], ['digest', 'Weekly digest email', 'Monday summary of book, pipeline and goals']]
              .map(([k, t, d]) => `<div class="setting-row"><span><b>${t}</b><small>${d}</small></span><label class="toggle"><input type="checkbox" data-pref="${k}" ${prefs[k] ? 'checked' : ''}><span></span></label></div>`).join('')}
            <div class="card-head" style="margin-top:18px"><h3>Security</h3></div>
            <div class="setting-row"><span><b>Two-factor sign-in with Singpass</b><small>Required for signing client documents</small></span><label class="toggle"><input type="checkbox" data-pref="twofa" ${prefs.twofa ? 'checked' : ''}><span></span></label></div>
            <div class="setting-row"><span><b>Password</b><small>Managed by your firm administrator</small></span><button class="btn sm" id="pwBtn">Change</button></div>
            <div class="setting-row"><span><b>Demo data</b><small>Clears added clients, case progress and saved items</small></span><button class="btn sm" id="resetBtn">${icon('refresh', 14)}Reset</button></div>
            <div style="margin-top:16px"><button class="btn block" id="signOut" style="color:var(--down)">${icon('logout', 16)}Sign out</button></div>
          </section>
        </div>`;

      view.addEventListener('click', (e) => {
        const th = e.target.closest('[data-theme-opt]');
        if (th) { Auth.setTheme(th.dataset.themeOpt); App.paintTheme(); $$('[data-theme-opt]', view).forEach((b) => b.classList.toggle('on', b === th)); }
      });
      view.addEventListener('change', (e) => {
        const p = e.target.closest('[data-pref]'); if (!p) return;
        prefs[p.dataset.pref] = p.checked; Store.set('prefs', prefs);
        App.toast(`${p.closest('.setting-row').querySelector('b').textContent} ${p.checked ? 'on' : 'off'}`, 'bell');
      });
      $('#pwBtn', view).addEventListener('click', () => App.toast('Password changes are handled by your firm administrator.', 'key'));
      $('#signOut', view).addEventListener('click', Auth.logout);
      $('#resetBtn', view).addEventListener('click', () => App.modal({
        title: 'Reset demo data?',
        body: '<p style="margin:0;color:var(--text-2)">This removes clients you added, advice-journey progress, interactions, bookmarks and preferences stored in this browser. Your sign-in and theme are kept.</p>',
        foot: '<button class="btn" data-close>Cancel</button><button class="btn primary" id="doReset">Reset data</button>',
        onMount(m) { $('#doReset', m).addEventListener('click', () => { Store.clearAppData(); location.reload(); }); },
      }));
    },
  };
})();

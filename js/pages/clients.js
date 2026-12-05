/* Pages: CRM + Client Planning (gated advice journey) */
(function () {
  const { $, $$, esc, F, riskBadge, avatar, state, Pages, go, clientById, persist } = App;
  const D = DATA;
  const PAGE_SIZE = 8;

  /* Floating row menu */
  function menu(btn, items) {
    document.querySelectorAll('.pop.floating').forEach((p) => p.remove());
    const pop = document.createElement('div');
    pop.className = 'pop open floating';
    pop.style.cssText = 'position:fixed;min-width:220px;right:auto';
    pop.innerHTML = items.map((it, i) => `<button class="pop-item" data-i="${i}">${icon(it.icon, 17)}<span>${esc(it.label)}</span></button>`).join('');
    document.body.appendChild(pop);
    const r = btn.getBoundingClientRect();
    const top = Math.min(r.bottom + 6, innerHeight - pop.offsetHeight - 8);
    pop.style.top = top + 'px';
    pop.style.left = Math.max(8, r.right - pop.offsetWidth) + 'px';
    const off = (e) => { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('click', off, true); } };
    setTimeout(() => document.addEventListener('click', off, true));
    pop.addEventListener('click', (e) => { const b = e.target.closest('.pop-item'); if (!b) return; pop.remove(); document.removeEventListener('click', off, true); items[+b.dataset.i].fn(); });
  }
  App.menu = menu;

  /* ======================================================
   * CRM
   * ====================================================== */
  const TABS = [
    ['all', 'All Clients', () => true],
    ['prospects', 'Prospects', (c) => c.status === 'Prospect'],
    ['reviews', 'Reviews Due', (c) => { const d = F.daysFromToday(c.nextAction.date); return d >= 0 && d <= 30; }],
    ['high', 'High Value', (c) => c.aum >= 2e6],
    ['atrisk', 'At Risk', (c) => c.atRisk],
  ];
  const HIDDEN = {
    idle: ['Idle cash > S$250K', (c) => c.cash >= 250000],
    renewal: ['Policy renewals ≤ 30 days', (c) => /renewal/i.test(c.nextAction.label) && F.daysFromToday(c.nextAction.date) >= 0 && F.daysFromToday(c.nextAction.date) <= 30],
  };
  const interactions = Store.get('interactions', {});

  Pages.crm = {
    title: 'CRM',
    sub: 'Manage your clients, relationships, and opportunities.',
    render(view, params) {
      const st = { tab: params.tab || 'all', page: 1, sort: 'aum', dir: -1, q: '', sel: params.client || null, dtab: 'overview' };
      if (!TABS.some((t) => t[0] === st.tab) && !HIDDEN[st.tab]) st.tab = 'all';

      const kpis = () => {
        const cs = state.clients;
        const active = cs.filter((c) => c.status === 'Active').length;
        const pros = cs.filter((c) => c.status === 'Prospect').length;
        const due = cs.filter(TABS[2][2]).length;
        return `${App.kpi('users', 'Total Clients', cs.length, `<span class="delta up">${icon('arrowUp', 13)}+${cs.filter((c) => c.since === 'Nov 2026').length}</span> this month`)}
          ${App.kpi('checkCircle', 'Active Clients', active, `${Math.round((active / cs.length) * 100)}% of total`, 'green')}
          ${App.kpi('target', 'Prospects', pros, 'In onboarding pipeline', 'violet')}
          ${App.kpi('calendar', 'Reviews Due', due, 'Next 30 days', 'amber')}`;
      };

      view.innerHTML = `
        <div style="display:flex;gap:18px;align-items:stretch;flex-wrap:wrap">
          <div class="grid g-4" id="crmKpis" style="flex:1;min-width:280px">${kpis()}</div>
          <button class="btn primary lg" id="addClient" style="align-self:center">${icon('plus', 18)}Add Client</button>
        </div>
        <div class="grid g-main-side mt">
          <section class="card">
            <div class="underline-tabs" id="crmTabs" role="tablist"></div>
            <div class="filters" style="margin:14px 0 10px">
              <div class="search" style="width:min(320px,100%)"><span class="field-ico">${icon('search', 16)}</span><input id="crmQ" type="search" placeholder="Filter by name or ID…" style="height:40px"></div>
              <span id="hiddenChip"></span>
              <span style="flex:1"></span>
              <button class="btn sm" id="crmExport">${icon('download', 15)}Export CSV</button>
            </div>
            <div class="table-wrap"><table class="tbl" id="crmTable"></table></div>
            <div class="pager" id="crmPager"></div>
          </section>
          <section class="card" id="clientPanel"></section>
        </div>`;

      const filtered = () => {
        const tabFn = HIDDEN[st.tab] ? HIDDEN[st.tab][1] : TABS.find((t) => t[0] === st.tab)[2];
        const q = st.q.toLowerCase();
        return state.clients.filter((c) => tabFn(c) && (!q || c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)))
          .sort((a, b) => {
            if (st.sort === 'aum') return (a.aum - b.aum) * st.dir;
            if (st.sort === 'name') return a.name.localeCompare(b.name) * st.dir;
            return (a.nextAction.date - b.nextAction.date) * st.dir;
          });
      };

      const drawTabs = () => {
        $('#crmTabs', view).innerHTML = TABS.map(([k, label, fn]) => `<button role="tab" class="${st.tab === k ? 'on' : ''}" data-tab="${k}">${label} (${state.clients.filter(fn).length})</button>`).join('');
        $('#hiddenChip', view).innerHTML = HIDDEN[st.tab] ? `<span class="badge blue">${icon('filter', 13)}${HIDDEN[st.tab][0]} <button class="row-menu" data-clear style="padding:0 0 0 4px;color:inherit" aria-label="Clear filter">${icon('x', 13)}</button></span>` : '';
      };

      const drawTable = () => {
        const rows = filtered();
        const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
        if (st.sel && params.client && !st.jumped) {
          const idx = rows.findIndex((c) => c.id === st.sel);
          if (idx >= 0) st.page = Math.floor(idx / PAGE_SIZE) + 1;
          st.jumped = true;
        }
        st.page = Math.min(st.page, pages);
        const slice = rows.slice((st.page - 1) * PAGE_SIZE, st.page * PAGE_SIZE);
        if (!st.sel && slice[0]) st.sel = slice[0].id;
        const arrow = (k) => st.sort === k ? icon(st.dir < 0 ? 'chevDown' : 'chevDown', 13, st.dir > 0 ? 'flip' : '') : '';
        $('#crmTable', view).innerHTML = `<thead><tr>
            <th class="hide-lg" style="width:36px"><span class="sr-only">Select</span></th>
            <th class="sortable" data-sort="name">Client Name ${arrow('name')}</th>
            <th class="sortable r" data-sort="aum">AUM ${arrow('aum')}</th>
            <th>Risk Profile</th>
            <th class="sortable" data-sort="date">Next Action ${arrow('date')}</th>
            <th style="width:40px"></th></tr></thead>
          <tbody>${slice.map((c) => {
            const d = F.daysFromToday(c.nextAction.date);
            const overdue = d < 0;
            return `<tr class="clickable ${c.id === st.sel ? 'selected' : ''}" data-id="${c.id}">
              <td class="hide-lg"><input type="checkbox" class="chk" aria-label="Select ${esc(c.name)}"></td>
              <td><div class="cell-main">${avatar(c, 'sm')}<span><b>${esc(c.name)} ${c.status === 'Prospect' ? '<span class="badge violet" style="height:20px;font-size:11px">Prospect</span>' : ''}${c.atRisk ? ' <span class="badge red" style="height:20px;font-size:11px">' + icon('alert', 11) + 'At risk</span>' : ''}</b><small>${c.id}</small></span></div></td>
              <td class="r num"><b>${F.sgd(c.aum)}</b></td>
              <td>${riskBadge(c.risk)}</td>
              <td class="wrap next-action"><div class="cell-main"><span style="color:${overdue ? 'var(--down)' : 'var(--brand-ink)'}">${icon(overdue ? 'alert' : 'calendar', 18)}</span><span><b style="font-weight:600">${esc(c.nextAction.label)}</b><small style="${overdue ? 'color:var(--down)' : ''}">${F.date(c.nextAction.date)}${overdue ? ' · overdue' : ''}</small></span></div></td>
              <td><button class="row-menu" data-menu="${c.id}" aria-label="Actions for ${esc(c.name)}">${icon('more', 18)}</button></td></tr>`;
          }).join('') || `<tr><td colspan="6"><div class="empty">${icon('users', 36)}No clients match this view.</div></td></tr>`}</tbody>`;
        $$('.flip', view).forEach((s) => { s.style.transform = 'rotate(180deg)'; });

        const pg = [];
        const add = (p) => pg.push(`<button class="${p === st.page ? 'on' : ''}" data-page="${p}">${p}</button>`);
        if (pages <= 7) for (let p = 1; p <= pages; p++) add(p);
        else {
          add(1); if (st.page > 3) pg.push('<span style="align-self:center">…</span>');
          for (let p = Math.max(2, st.page - 1); p <= Math.min(pages - 1, st.page + 1); p++) add(p);
          if (st.page < pages - 2) pg.push('<span style="align-self:center">…</span>'); add(pages);
        }
        $('#crmPager', view).innerHTML = `<span>Showing ${rows.length ? (st.page - 1) * PAGE_SIZE + 1 : 0}–${Math.min(st.page * PAGE_SIZE, rows.length)} of ${rows.length}</span>
          <div class="pages"><button data-page="${st.page - 1}" ${st.page === 1 ? 'disabled' : ''} aria-label="Previous">${icon('chevLeft', 16)}</button>${pg.join('')}<button data-page="${st.page + 1}" ${st.page === pages ? 'disabled' : ''} aria-label="Next">${icon('chevRight', 16)}</button></div>`;
        drawPanel();
      };

      const drawPanel = () => {
        const c = clientById(st.sel);
        const panel = $('#clientPanel', view);
        if (!c) { panel.innerHTML = `<div class="empty">${icon('user', 40)}Select a client to see details.</div>`; return; }
        const cases = state.cases.filter((k) => k.client === c.id);
        const log = interactions[c.id] || seedInteractions(c);
        let body = '';
        if (st.dtab === 'overview') {
          body = `<div class="stat-boxes">
              <div class="stat-box">${icon('layers', 20)}<span><small>AUM</small><b>${F.sgd(c.aum)}</b></span></div>
              <div class="stat-box">${icon('shield', 20)}<span><small>Risk profile</small><b>${esc(c.risk)}</b></span></div>
              <div class="stat-box">${icon('calendar', 20)}<span><small>Client since</small><b>${esc(c.since)}</b></span></div></div>
            <div class="card-head" style="margin:6px 0 0"><h3 style="font-size:15px">Financial Goals</h3><button class="link-btn" data-addgoal>${icon('plus', 14)}Add goal</button></div>
            ${c.goals.map((g) => `<div class="goal"><span class="g-ico">${icon(g.icon, 17)}</span><div><b>${esc(g.name)}</b><div class="progress"><i style="width:${g.pct}%"></i></div></div><span class="pct">${g.pct}%</span></div>`).join('')}
            <div class="section-title">Upcoming action</div>
            <div class="list-item" style="border:1px solid var(--border);border-radius:12px;padding:12px"><span class="cell-ico">${icon('calendar', 18)}</span><div class="grow"><b>${esc(c.nextAction.label)}</b><small>${F.date(c.nextAction.date)}, ${F.time(c.nextAction.date)}</small></div></div>
            <div class="section-title">Contact</div>
            <dl class="kv"><dt>Email</dt><dd>${esc(c.email)}</dd><dt>Mobile</dt><dd>${esc(c.phone)}</dd><dt>Occupation</dt><dd>${esc(c.occupation)}</dd><dt>Age</dt><dd>${c.age}</dd><dt>Idle cash</dt><dd>${F.sgd(c.cash)}</dd></dl>`;
        } else if (st.dtab === 'portfolio') {
          const items = Object.entries(c.holdings).map(([k, v], i) => ({ label: k, value: v, color: `var(--series-${i + 1})` }));
          body = `<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:center;margin-top:14px"><div id="clientDonut"></div>
            <div class="donut-legend">${items.map((d) => `<div class="dl-row"><i style="background:${d.color}"></i><span>${d.label}</span><span class="pct">${Math.round((d.value / c.aum) * 100)}%</span><span class="amt">${F.sgd(d.value)}</span></div>`).join('')}</div></div>
            <div class="section-title">Uninvested cash</div><p style="margin:0;color:var(--text-2)">${F.sgd(c.cash)} held in cash. ${c.cash >= 250000 ? '<b style="color:var(--text)">Candidate for an idle-cash conversation.</b>' : ''}</p>`;
          setTimeout(() => { const el = $('#clientDonut', view); if (el) Charts.donut(el, items, { size: 150, center: { value: F.sgd(c.aum), label: 'AUM' }, fmt: F.sgd }); });
        } else if (st.dtab === 'plans') {
          body = `<div style="margin-top:14px">${cases.length ? cases.map((k) => `<button class="case-row" data-case="${k.id}"><span class="cell-ico">${icon('clipboard', 18)}</span><span><b>${esc(k.plan)}</b><small>${k.id} · ${k.step >= 8 ? 'Completed' : 'Step ' + D.STEPS[k.step].n + ' · ' + D.STEPS[k.step].name}</small></span>${icon('chevRight', 18)}</button>`).join('')
            : `<div class="empty">${icon('clipboard', 36)}No open advice journeys.</div>`}
            <button class="btn primary block" data-newcase style="margin-top:12px">${icon('plus', 16)}Start advice journey</button></div>`;
        } else {
          body = `<div style="margin-top:14px"><div class="audit">${log.map((l) => `<div class="audit-item"><b>${esc(l.type)}</b> — ${esc(l.text)}<small>${esc(l.when)}</small></div>`).join('')}</div>
            <form id="logForm" style="display:flex;gap:8px;margin-top:6px"><input class="input" id="logText" placeholder="Log a call, meeting or note…" style="flex:1"><button class="btn primary">Log</button></form></div>`;
        }
        panel.innerHTML = `<div class="detail-head">${avatar(c, 'lg')}<div style="flex:1;min-width:0"><h3>${esc(c.name)} <span class="badge ${c.status === 'Active' ? 'green' : 'violet'}">${c.status}</span>${c.atRisk ? ' <span class="badge red">At risk</span>' : ''}</h3><small>${c.id}</small></div>
            <button class="row-menu" data-menu="${c.id}" aria-label="Client actions">${icon('more', 20)}</button></div>
          <div class="underline-tabs" style="margin-top:16px">${[['overview', 'Overview'], ['portfolio', 'Portfolio'], ['plans', `Plans (${cases.length})`], ['interactions', 'Interactions']].map(([k, l]) => `<button class="${st.dtab === k ? 'on' : ''}" data-dtab="${k}">${l}</button>`).join('')}</div>${body}`;
        const lf = $('#logForm', panel);
        if (lf) lf.addEventListener('submit', (e) => {
          e.preventDefault();
          const v = $('#logText', panel).value.trim(); if (!v) return;
          interactions[c.id] = [{ type: 'Note', text: v, when: 'Just now · ' + (App.user.fullName || 'James Tan') }, ...log];
          Store.set('interactions', interactions);
          drawPanel(); App.toast('Interaction logged');
        });
      };

      const rowActions = (id) => {
        const c = clientById(id);
        return [
          { label: 'View details', icon: 'user', fn: () => { st.sel = id; st.dtab = 'overview'; drawTable(); } },
          { label: 'Start advice journey', icon: 'clipboard', fn: () => go('planning', { newFor: id }) },
          { label: 'Find products with Athena AI', icon: 'sparkles', fn: () => go('talk', { ask: `Find a product for ${c.name}` }) },
          { label: 'Schedule review in 7 days', icon: 'calendar', fn: () => {
            const d = D.addDays(D.TODAY, 7); d.setHours(10);
            c.nextAction = { label: 'Portfolio review', date: d };
            if (c.custom) persist();
            drawTabs(); drawTable(); App.renderNav(); App.toast(`Review scheduled for ${c.name} on ${F.date(d)}`, 'calendar');
          } },
        ];
      };

      view.addEventListener('click', (e) => {
        const t = e.target;
        const m = t.closest('[data-menu]'); if (m) { e.stopPropagation(); return menu(m, rowActions(m.dataset.menu)); }
        if (t.closest('.chk')) return;
        const tab = t.closest('[data-tab]'); if (tab) { st.tab = tab.dataset.tab; st.page = 1; st.sel = null; drawTabs(); return drawTable(); }
        if (t.closest('[data-clear]')) { st.tab = 'all'; st.page = 1; drawTabs(); return drawTable(); }
        const s = t.closest('[data-sort]'); if (s) { const k = s.dataset.sort; st.dir = st.sort === k ? -st.dir : (k === 'aum' ? -1 : 1); st.sort = k; return drawTable(); }
        const p = t.closest('[data-page]'); if (p && !p.disabled) { st.page = +p.dataset.page; st.sel = null; return drawTable(); }
        const row = t.closest('tr[data-id]'); if (row) { st.sel = row.dataset.id; $$('tr[data-id]', view).forEach((r) => r.classList.toggle('selected', r === row)); return drawPanel(); }
        const dt = t.closest('[data-dtab]'); if (dt) { st.dtab = dt.dataset.dtab; return drawPanel(); }
        const ck = t.closest('[data-case]'); if (ck) return go('planning', { case: ck.dataset.case });
        if (t.closest('[data-newcase]')) return go('planning', { newFor: st.sel });
        if (t.closest('[data-addgoal]')) return addGoal(clientById(st.sel), drawPanel);
      });
      $('#crmQ', view).addEventListener('input', (e) => { st.q = e.target.value; st.page = 1; st.sel = null; drawTable(); });
      $('#addClient', view).addEventListener('click', () => addClient((c) => { st.tab = 'prospects'; st.sel = c.id; st.page = 1; $('#crmKpis', view).innerHTML = kpis(); drawTabs(); drawTable(); }));
      $('#crmExport', view).addEventListener('click', () => {
        const rows = filtered();
        App.download(`athena-clients-${st.tab}.csv`, [['Client ID', 'Name', 'Status', 'AUM (SGD)', 'Risk profile', 'Next action', 'Due date', 'Idle cash (SGD)'],
          ...rows.map((c) => [c.id, c.name, c.status, Math.round(c.aum), c.risk, c.nextAction.label, F.date(c.nextAction.date), c.cash])]);
      });
      drawTabs(); drawTable();
    },
  };

  function seedInteractions(c) {
    const r = D.rng(c.id.charCodeAt(3) * 97 + c.aum % 1000);
    const types = [['Call', 'Discussed market volatility and reassured on long-term plan.'], ['Meeting', 'Annual review — goals reconfirmed, risk profile unchanged.'], ['Email', 'Sent quarterly portfolio statement and fund factsheets.'], ['WhatsApp', 'Client asked about SSB December tranche.']];
    return [0, 1, 2].map((i) => { const t = types[Math.floor(r() * types.length)]; return { type: t[0], text: t[1], when: F.date(D.addDays(D.TODAY, -(i * 19 + Math.floor(r() * 9) + 2))) + ' · James Tan' }; });
  }

  function addGoal(c, done) {
    App.modal({
      title: `Add goal · ${c.name}`,
      body: `<div class="form-grid"><label class="full">Goal<select class="select" id="gType">${D.GOAL_TYPES.map((g, i) => `<option value="${i}">${g[0]}</option>`).join('')}</select></label>
        <label class="full">Currently funded (%)<input class="input" id="gPct" type="number" min="0" max="100" value="10"></label></div>`,
      foot: `<button class="btn" data-close>Cancel</button><button class="btn primary" id="gSave">Add goal</button>`,
      onMount(m, close) {
        $('#gSave', m).addEventListener('click', () => {
          const g = D.GOAL_TYPES[+$('#gType', m).value];
          const pct = Math.max(0, Math.min(100, +$('#gPct', m).value || 0));
          c.goals.push({ name: g[0], icon: g[1], pct });
          if (c.custom) persist();
          close(); done(); App.toast('Goal added');
        });
      },
    });
  }

  function addClient(done) {
    App.modal({
      title: 'Add client',
      body: `<form id="acForm" class="form-grid" novalidate>
        <label class="full">Full name *<input class="input" name="name" required placeholder="e.g. Tan Mei Ling"></label>
        <label>Email<input class="input" name="email" type="email" placeholder="name@mail.sg"></label>
        <label>Mobile<input class="input" name="phone" placeholder="+65 9123 4567"></label>
        <label>Age<input class="input" name="age" type="number" min="18" max="100" value="35"></label>
        <label>Occupation<input class="input" name="job" placeholder="e.g. Engineer"></label>
        <label>Risk profile<select class="select" name="risk">${D.RISKS.map((r) => `<option ${r === 'Balanced' ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
        <label>Investable assets (S$)<input class="input" name="aum" type="number" min="0" step="1000" value="250000"></label>
        <label class="full">Primary goal<select class="select" name="goal">${D.GOAL_TYPES.map((g, i) => `<option value="${i}">${g[0]}</option>`).join('')}</select></label>
        <p class="full" id="acErr" style="color:var(--down);margin:0;font-weight:600" hidden></p></form>`,
      foot: `<button class="btn" data-close>Cancel</button><button class="btn primary" id="acSave">${icon('plus', 16)}Add client</button>`,
      onMount(m, close) {
        const save = () => {
          const f = new FormData($('#acForm', m));
          const name = String(f.get('name') || '').trim().replace(/\s+/g, ' ');
          if (name.length < 2) { const er = $('#acErr', m); er.textContent = 'Please enter the client’s full name.'; er.hidden = false; return; }
          const maxId = Math.max(...state.clients.map((c) => +c.id.slice(1)));
          const aum = Math.max(0, +f.get('aum') || 0);
          const g = D.GOAL_TYPES[+f.get('goal')];
          const due = D.addDays(D.TODAY, 3); due.setHours(11);
          const c = {
            id: 'C' + (maxId + 1), name, initials: D.initials(name), aum, risk: f.get('risk'), status: 'Prospect', atRisk: false, custom: true,
            nextAction: { label: 'Fact-find meeting', date: due }, since: 'Nov 2026', age: +f.get('age') || 35, occupation: String(f.get('job') || '—'),
            goals: [{ name: g[0], icon: g[1], pct: 0 }], cash: aum,
            holdings: { 'Unit Trusts': 0, Equities: 0, 'Fixed Deposits': 0, Insurance: 0, 'Bonds & Others': 0 },
            email: String(f.get('email') || '—'), phone: String(f.get('phone') || '—'),
          };
          state.clients.unshift(c); persist(); App.renderNav();
          close(); done(c); App.toast(`${name} added as a prospect`);
        };
        $('#acSave', m).addEventListener('click', save);
        $('#acForm', m).addEventListener('submit', (e) => { e.preventDefault(); save(); });
      },
    });
  }

  /* ======================================================
   * Client Planning — eight checked steps with hard gates
   * ====================================================== */
  const now = () => { const d = new Date(); return `${F.date(D.TODAY)}, ${d.toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit' })}`; };
  function auditFor(k) {
    if (!state.audit[k.id]) {
      const c = clientById(k.client);
      const items = [{ t: `Case opened for ${c ? c.name : k.client}`, when: k.opened }];
      for (let i = 0; i < Math.min(k.step, 8); i++) items.push({ t: `Gate ${D.STEPS[i].n} · ${D.STEPS[i].name} passed`, when: k.opened });
      state.audit[k.id] = items.reverse();
    }
    return state.audit[k.id];
  }

  Pages.planning = {
    title: 'Client Planning',
    sub: 'Eight checked steps, from first contact to annual review — every gate is evidenced.',
    render(view, params) {
      const st = { sel: params.case || (state.cases[0] && state.cases[0].id), viewStep: null };
      view.innerHTML = `<div class="grid g-4" id="planKpis"></div>
        <div class="grid g-side-main mt">
          <section class="card"><div class="card-head"><div><h3>Advice journeys</h3><p>Open cases across your book</p></div><button class="btn primary sm" id="newCase">${icon('plus', 15)}New case</button></div><div id="caseList"></div></section>
          <div style="display:grid;gap:18px;min-width:0"><section class="card" id="caseDetail"></section><section class="card"><div class="card-head"><h3>Audit trail</h3><span class="badge outline">${icon('lock', 12)}Tamper-evident</span></div><div id="auditLog"></div></section></div>
        </div>`;

      const drawKpis = () => {
        const open = state.cases.filter((k) => k.step < 8);
        const waiting = open.filter((k) => k.done.some((x) => !x)).length;
        $('#planKpis', view).innerHTML = App.kpi('clipboard', 'Open cases', open.length, `${state.cases.length - open.length} completed`) +
          App.kpi('lock', 'Gates awaiting evidence', waiting, 'Checks outstanding at current step', 'amber') +
          App.kpi('phone', 'Call-backs pending', open.filter((k) => k.step === 6).length, 'Independent caller required', 'violet') +
          App.kpi('shieldCheck', 'In free-look / post-sale', open.filter((k) => k.step === 7).length, '14-day free-look tracked', 'green');
      };

      const drawList = () => {
        $('#caseList', view).innerHTML = state.cases.map((k) => {
          const c = clientById(k.client) || { name: k.client, initials: '?' };
          return `<button class="case-row ${k.id === st.sel ? 'on' : ''}" data-case="${k.id}">${avatar(c, 'sm')}
            <span style="min-width:0"><b>${esc(c.name)}</b><small>${esc(k.plan)}</small>
            <span class="mini-steps">${D.STEPS.map((_, i) => `<i class="${i < k.step ? 'd' : i === k.step ? 'c' : ''}"></i>`).join('')}</span></span>
            <span style="text-align:right"><small>${k.id}</small>${k.step >= 8 ? '<span class="badge green">Done</span>' : `<span class="badge blue">Step ${D.STEPS[k.step].n}</span>`}</span></button>`;
        }).join('');
      };

      const drawDetail = () => {
        const k = state.cases.find((x) => x.id === st.sel);
        const box = $('#caseDetail', view);
        if (!k) { box.innerHTML = `<div class="empty">${icon('clipboard', 40)}Select or open a case.</div>`; $('#auditLog', view).innerHTML = ''; return; }
        const c = clientById(k.client) || { name: k.client, initials: '?', risk: '—' };
        const complete = k.step >= 8;
        const vs = st.viewStep ?? Math.min(k.step, 7);
        const S = D.STEPS[vs];
        const mode = complete || vs < k.step ? 'done' : vs === k.step ? 'current' : 'locked';
        const checks = S.checks.map((label, i) => {
          const on = mode === 'done' || (mode === 'current' && k.done[i]);
          return `<label class="check-item ${on ? 'on' : ''} ${mode !== 'current' ? 'ro' : ''}"><input type="checkbox" data-chk="${i}" ${on ? 'checked' : ''} ${mode !== 'current' ? 'disabled' : ''}><span class="cb">${on ? icon('check', 14) : ''}</span><span>${esc(label)}</span></label>`;
        }).join('');
        const left = mode === 'current' ? k.done.filter((x) => !x).length : 0;
        const gate = mode === 'current'
          ? `<div class="gate-bar ${left ? '' : 'ready'}"><span class="g-txt">${icon(left ? 'lock' : 'shieldCheck', 18)}${left ? `Gate locked — ${left} check${left > 1 ? 's' : ''} outstanding` : `All evidence captured for step ${S.n}`}</span>
             <button class="btn ${left ? '' : 'primary'}" id="passGate" ${left ? 'disabled' : ''}>${vs === 7 ? 'Complete post-sale check' : 'Pass gate & continue'} ${icon('arrowRight', 15)}</button></div>`
          : mode === 'done' ? `<div class="gate-bar ready"><span class="g-txt">${icon('checkCircle', 18)}Gate ${S.n} passed — evidence sealed in the case record</span></div>`
          : `<div class="gate-bar"><span class="g-txt">${icon('lock', 18)}Unlocks after step ${D.STEPS[k.step].n} (${esc(D.STEPS[k.step].name)}) is passed</span></div>`;
        box.innerHTML = `<div class="detail-head">${avatar(c, 'lg')}<div style="flex:1;min-width:0"><h3>${esc(c.name)} <span class="badge ${complete ? 'green' : 'blue'}">${complete ? 'In servicing' : 'In progress'}</span></h3>
            <small>${k.id} · ${esc(k.plan)} · opened ${esc(k.opened)}</small></div>
            <div style="text-align:right"><small style="color:var(--muted)">Product</small><div style="font-weight:700">${esc(k.product)}</div>${k.value ? `<small style="color:var(--muted)">${F.sgdFull(k.value)}</small>` : ''}</div></div>
          <div class="stepper" style="margin-top:18px">${D.STEPS.map((s, i) => {
            const cls = complete || i < k.step ? 'done' : i === k.step ? 'current' : 'locked';
            return `<button class="step ${cls} ${i === vs ? 'viewing' : ''}" data-step="${i}"><span class="s-n">${s.n}${cls === 'done' ? icon('checkCircle', 14) : cls === 'locked' ? icon('lock', 12) : icon(s.icon, 14)}</span><b>${esc(s.name)}</b></button>`;
          }).join('')}</div>
          <div class="card-head" style="margin-bottom:10px"><div><h3>${S.n} · ${esc(S.name)}</h3><p>${mode === 'current' ? 'Tick each item once the evidence is captured.' : mode === 'done' ? 'Read-only — completed step.' : 'Preview of required checks.'}</p></div>
            <span class="badge ${S.gate ? 'green' : 'amber'}">${S.gate ? 'Gate: ' + S.gate : 'Gate'}</span></div>
          ${checks}${gate}
          ${complete ? `<div class="gate-bar ready" style="margin-top:12px"><span class="g-txt">${icon('trophy', 18)}Journey complete — next annual review is scheduled automatically.</span></div>` : ''}`;
        $('#auditLog', view).innerHTML = `<div class="audit">${auditFor(k).slice(0, 8).map((a) => `<div class="audit-item">${esc(a.t)}<small>${esc(a.when)} · ${esc(App.user.fullName || 'James Tan')}</small></div>`).join('')}</div>`;

        $$('[data-chk]', box).forEach((cb) => cb.addEventListener('change', () => {
          k.done[+cb.dataset.chk] = cb.checked;
          auditFor(k).unshift({ t: `${cb.checked ? 'Evidenced' : 'Un-ticked'}: ${S.checks[+cb.dataset.chk]}`, when: now() });
          persist(); drawDetail(); drawList(); drawKpis();
        }));
        const pass = $('#passGate', box);
        if (pass) pass.addEventListener('click', () => {
          auditFor(k).unshift({ t: `Gate ${S.n} · ${S.name} passed`, when: now() });
          k.step += 1;
          k.done = k.step < 8 ? D.STEPS[k.step].checks.map(() => false) : [];
          st.viewStep = null;
          persist(); drawDetail(); drawList(); drawKpis();
          App.toast(k.step >= 8 ? `${k.id} complete — client in servicing` : `Gate ${S.n} passed · now at ${D.STEPS[k.step].name}`, 'shieldCheck');
        });
      };

      view.addEventListener('click', (e) => {
        const cr = e.target.closest('[data-case]'); if (cr) { st.sel = cr.dataset.case; st.viewStep = null; drawList(); return drawDetail(); }
        const sp = e.target.closest('[data-step]'); if (sp) { st.viewStep = +sp.dataset.step; return drawDetail(); }
      });
      $('#newCase', view).addEventListener('click', () => newCase());

      function newCase(clientId) {
        const sorted = [...state.clients].sort((a, b) => a.name.localeCompare(b.name));
        App.modal({
          title: 'Open a new advice journey',
          body: `<div class="form-grid">
            <label class="full">Client<select class="select" id="ncClient">${sorted.map((c) => `<option value="${c.id}" ${c.id === clientId ? 'selected' : ''}>${esc(c.name)} · ${c.id}</option>`).join('')}</select></label>
            <label class="full">Plan<select class="select" id="ncPlan">${['Retirement income plan', 'Protection review', 'Idle cash deployment', "Children's education plan", 'SRS / CPF top-up', 'Portfolio rebalancing'].map((p) => `<option>${p}</option>`).join('')}</select></label>
            <label class="full">Product (optional)<select class="select" id="ncProd"><option value="">— decide at step 05 —</option>${D.products.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
            <p class="full" style="margin:0;color:var(--muted);font-weight:500">The case starts at <b>01 · Lead and contact</b>. A Do Not Call check is valid for 21 days.</p></div>`,
          foot: `<button class="btn" data-close>Cancel</button><button class="btn primary" id="ncGo">${icon('plus', 16)}Open case</button>`,
          onMount(m, close) {
            $('#ncGo', m).addEventListener('click', () => {
              const maxN = Math.max(...state.cases.map((k) => +k.id.split('-')[1]));
              const pid = $('#ncProd', m).value;
              const k = { id: 'CS-' + (maxN + 1), client: $('#ncClient', m).value, plan: $('#ncPlan', m).value, product: pid ? App.productById(pid).name : '—', value: 0, step: 0, done: D.STEPS[0].checks.map(() => false), opened: F.date(D.TODAY) };
              state.cases.unshift(k); auditFor(k); persist();
              st.sel = k.id; st.viewStep = null; close(); drawKpis(); drawList(); drawDetail();
              App.toast(`${k.id} opened`, 'clipboard');
            });
          },
        });
      }

      drawKpis(); drawList(); drawDetail();
      if (params.newFor) newCase(params.newFor);
    },
  };
})();

/* Athena — app shell: router, formatting helpers, modals, toasts, search, notifications. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = Charts.esc;
  const user = Auth.session() || {};

  /* ---------------- Formatting ---------------- */
  const F = {
    sgd(v, d) {
      if (v == null || isNaN(v)) return '—';
      const a = Math.abs(v), s = v < 0 ? '-' : '';
      if (a >= 1e9) return `${s}S$${(a / 1e9).toFixed(d ?? 2)}B`;
      if (a >= 1e6) return `${s}S$${(a / 1e6).toFixed(d ?? (a >= 1e8 ? 0 : a >= 1e7 ? 1 : 2))}M`;
      if (a >= 1e4) return `${s}S$${(a / 1e3).toFixed(d ?? 0)}K`;
      return `${s}S$${a.toLocaleString('en-SG', { maximumFractionDigits: 0 })}`;
    },
    sgdFull: (v) => 'S$' + Math.round(v).toLocaleString('en-SG'),
    num: (v, d = 0) => Number(v).toLocaleString('en-SG', { minimumFractionDigits: d, maximumFractionDigits: d }),
    pct: (v, d = 2) => `${v >= 0 ? '+' : ''}${v.toFixed(d)}%`,
    date: (d) => d.toLocaleDateString('en-SG', { day: '2-digit', month: 'short', year: 'numeric' }),
    dateShort: (d) => d.toLocaleDateString('en-SG', { day: '2-digit', month: 'short' }),
    time: (d) => d.toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' }).toUpperCase(),
    mon: (d) => d.toLocaleDateString('en-SG', { month: 'short' }).toUpperCase(),
    daysFromToday: (d) => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - DATA.TODAY) / 864e5),
  };
  function delta(pct, d = 2, suffix = '%') {
    const cls = pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat';
    const ic = pct > 0 ? icon('triUp', 10) : pct < 0 ? icon('triDown', 10) : '';
    return `<span class="delta ${cls}">${ic}${pct > 0 ? '+' : ''}${pct.toFixed(d)}${suffix}</span>`;
  }
  const RISK_BADGE = { Conservative: 'violet', Balanced: 'blue', Moderate: 'amber', Growth: 'green', Aggressive: 'red', Low: 'green', High: 'red' };
  const riskBadge = (r) => `<span class="badge ${RISK_BADGE[r] || ''}">${esc(r)}</span>`;
  const AVATAR_TONES = [['#fde8d7', '#b4541a'], ['#fbe1e6', '#b42d4d'], ['#e2ecff', '#2a50d6'], ['#e0f4ea', '#137a43'], ['#efe7ff', '#6340c8'], ['#fff2d6', '#9a6400']];
  function avatar(c, cls = '') {
    const t = AVATAR_TONES[(c.name.charCodeAt(0) + c.name.length) % AVATAR_TONES.length];
    return `<span class="avatar ${cls}" style="background:${t[0]};color:${t[1]}">${esc(c.initials)}</span>`;
  }

  /* ---------------- State ---------------- */
  const added = Store.get('clients.added', []);
  added.forEach((c) => { c.nextAction.date = new Date(c.nextAction.date); });
  const state = {
    clients: [...added, ...DATA.clients],
    cases: Store.get('cases', null) || JSON.parse(JSON.stringify(DATA.cases)),
    audit: Store.get('audit', {}),
    bookmarks: new Set(Store.get('bookmarks', [])),
    shortlist: Store.get('shortlist', []),
  };
  const clientById = (id) => state.clients.find((c) => c.id === id);
  const productById = (id) => DATA.products.find((p) => p.id === id);

  /* ---------------- UI primitives ---------------- */
  function toast(msg, ic = 'checkCircle') {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `${icon(ic, 18)}<span></span>`;
    t.querySelector('span').textContent = msg;
    $('#toast-root').appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3000);
  }
  function modal({ title, body, foot = '', wide = false, onMount }) {
    const root = $('#modal-root');
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><h3>${esc(title)}</h3><button class="row-menu" data-close aria-label="Close">${icon('x', 20)}</button></div>
      <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div>`;
    const prev = document.activeElement;
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); prev && prev.focus && prev.focus(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    root.appendChild(wrap);
    const first = wrap.querySelector('input, select, textarea, button:not([data-close])');
    if (first) first.focus();
    if (onMount) onMount(wrap.querySelector('.modal'), close);
    return { el: wrap.querySelector('.modal'), close };
  }
  function download(filename, rows) {
    const csv = rows.map((r) => r.map((v) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(',')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`Downloaded ${filename}`, 'download');
  }
  function persist() {
    Store.set('clients.added', state.clients.filter((c) => c.custom));
    Store.set('cases', state.cases);
    Store.set('audit', state.audit);
    Store.set('bookmarks', [...state.bookmarks]);
    Store.set('shortlist', state.shortlist);
  }

  /* ---------------- Routing ---------------- */
  const NAV = [
    { key: 'talk', label: 'Talk to my Products', icon: 'chat' },
    { key: 'dashboard', label: 'Dashboard', icon: 'grid' },
    { key: 'crm', label: 'CRM', icon: 'users', badge: () => state.clients.filter((c) => { const d = F.daysFromToday(c.nextAction.date); return d >= -7 && d <= 7; }).length },
    { key: 'products', label: 'Market Products', icon: 'layers' },
    { key: 'market', label: 'Market & News', icon: 'signal', dot: true },
    { key: 'planning', label: 'Client Planning', icon: 'calendar' },
    { key: 'sales', label: 'Sales & Goals', icon: 'target' },
    { key: 'reports', label: 'Reports & Insights', icon: 'report' },
    { sep: true },
    { key: 'settings', label: 'Settings', icon: 'settings' },
  ];
  const Pages = {};
  let current = null;

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, qs] = raw.split('?');
    const params = Object.fromEntries(new URLSearchParams(qs || ''));
    return { key: path || 'dashboard', params };
  }
  function go(key, params) {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    location.hash = `#/${key}${qs}`;
  }
  function renderNav() {
    $('#nav').innerHTML = NAV.map((n) => {
      if (n.sep) return '<div class="nav-sep"></div>';
      const b = n.badge ? n.badge() : 0;
      return `<a href="#/${n.key}" data-key="${n.key}" class="${current === n.key ? 'active' : ''}" ${current === n.key ? 'aria-current="page"' : ''}>${icon(n.icon, 20)}<span>${n.label}</span>${b ? `<span class="badge-count">${b}</span>` : ''}${n.dot ? '<span class="dot"></span>' : ''}</a>`;
    }).join('');
  }
  function route() {
    const { key, params } = parseHash();
    const page = Pages[key] || Pages.dashboard;
    current = Pages[key] ? key : 'dashboard';
    window.updateLiveNewsView = null;
    renderNav();
    $('#pageTitle').textContent = page.title;
    $('#pageSub').textContent = page.sub;
    document.title = `${page.title} · Athena`;
    // Fresh element per render so page-level listeners never accumulate across routes
    const old = $('#view');
    const view = old.cloneNode(false);
    old.replaceWith(view);
    Charts.tip.hide();
    view.classList.add('enter');
    page.render(view, params);
    $('#app').classList.remove('nav-open');
    window.scrollTo({ top: 0 });
  }

  /* ---------------- Topbar ---------------- */
  function closePops(except) { $$('.pop.open').forEach((p) => { if (p !== except) p.classList.remove('open'); }); }
  function setupTopbar() {
    $('#brandMark').innerHTML = LOGO(38);
    $('#menuBtn').innerHTML = icon('menu', 20);
    $('#searchIco').innerHTML = icon('search', 18);
    $('#bellBtn').insertAdjacentHTML('afterbegin', icon('bell', 20));
    ['#sideAvatar', '#topAvatar'].forEach((s) => { $(s).textContent = user.initials || 'JT'; });
    $('#topAvatar').style.cssText = 'background:linear-gradient(135deg,#3d6dff,#8a5cff);color:#fff';
    $('#sideName').textContent = user.fullName || 'James Tan';
    $('#sideRole').textContent = user.role || 'Financial Adviser';
    $('#sideLogout').innerHTML = icon('logout', 18);
    $('#sideLogout').addEventListener('click', Auth.logout);

    const ytd = DATA.sales.values.reduce((a, b) => a + b, 0);
    const pct = ytd / DATA.sales.annualTarget;
    $('#sideCard').innerHTML = `<b>2026 sales goal</b>${F.sgd(ytd)} of ${F.sgd(DATA.sales.annualTarget, 0)} · ${Math.round(pct * 100)}%<div class="bar"><i style="width:${pct * 100}%"></i></div>`;

    $('#menuBtn').addEventListener('click', () => $('#app').classList.toggle('nav-open'));
    $('#scrim').addEventListener('click', () => $('#app').classList.remove('nav-open'));

    const paintTheme = () => { $('#themeBtn').innerHTML = icon(Auth.isDark() ? 'sun' : 'moon', 20); };
    paintTheme();
    $('#themeBtn').addEventListener('click', () => {
      Auth.setTheme(Auth.isDark() ? 'light' : 'dark'); paintTheme();
      if (current === 'settings') route();
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', paintTheme);
    App.paintTheme = paintTheme;

    // Notifications
    const bellPop = $('#bellPop');
    bellPop.innerHTML = `<div class="pop-head">Notifications <span class="badge blue">${DATA.notifications.length} new</span></div>` +
      DATA.notifications.map((n) => `<button class="pop-item"><span class="pi-ico ${n.tone}">${icon(n.icon, 16)}</span><span><b>${esc(n.title)}</b><small>${esc(n.text)}</small><small>${esc(n.time)}</small></span></button>`).join('');
    $('#bellBtn').addEventListener('click', (e) => {
      e.stopPropagation(); closePops(bellPop); bellPop.classList.toggle('open');
      $('#bellBtn .ping')?.remove();
    });
    bellPop.addEventListener('click', (e) => {
      const i = $$('.pop-item', bellPop).indexOf(e.target.closest('.pop-item'));
      if (i < 0) return;
      bellPop.classList.remove('open');
      go(['planning', 'crm', 'planning', 'market'][i] || 'dashboard');
    });

    // User menu
    const userPop = $('#userPop');
    userPop.innerHTML = `<div class="pop-head" style="flex-direction:column;align-items:flex-start;gap:2px">${esc(user.fullName || 'James Tan')}<small style="color:var(--muted);font-weight:500">${esc(user.email || '')}</small></div>
      <button class="pop-item" data-go="settings">${icon('user', 18)}<span>Profile & settings</span></button>
      <button class="pop-item" data-go="reports">${icon('report', 18)}<span>My reports</span></button>
      <button class="pop-item" data-logout>${icon('logout', 18)}<span>Sign out</span></button>`;
    $('#avatarBtn').addEventListener('click', (e) => { e.stopPropagation(); closePops(userPop); userPop.classList.toggle('open'); });
    userPop.addEventListener('click', (e) => {
      const b = e.target.closest('.pop-item'); if (!b) return;
      userPop.classList.remove('open');
      if (b.dataset.logout != null) Auth.logout(); else go(b.dataset.go);
    });

    document.addEventListener('click', (e) => { if (!e.target.closest('.pop') && !e.target.closest('.search')) closePops(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); $('#searchInput').focus(); }
      if (e.key === 'Escape') closePops();
    });
    setupSearch();
  }

  function setupSearch() {
    const input = $('#searchInput'), pop = $('#searchPop');
    let items = [], kb = -1;
    const run = () => {
      const q = input.value.trim().toLowerCase();
      if (!q) { pop.classList.remove('open'); return; }
      const cl = state.clients.filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)).slice(0, 5)
        .map((c) => ({ html: `${avatar(c, 'sm')}<span><b>${esc(c.name)}</b><small>${c.id} · ${F.sgd(c.aum)} · ${c.risk}</small></span>`, go: () => go('crm', { client: c.id }) }));
      const pr = DATA.products.filter((p) => (p.name + ' ' + p.provider + ' ' + p.cls).toLowerCase().includes(q)).slice(0, 5)
        .map((p) => ({ html: `<span class="pi-ico">${icon(CLS_ICON[p.cls], 16)}</span><span><b>${esc(p.name)}</b><small>${esc(p.provider)} · ${esc(p.cls)}</small></span>`, go: () => go('products', { product: p.id }) }));
      const nw = (App.newsData || DATA.market.news).filter((n) => n.title.toLowerCase().includes(q)).slice(0, 3)
        .map((n) => ({ html: `<span class="pi-ico">${icon('news', 16)}</span><span><b>${esc(n.title)}</b><small>${esc(n.date)} · ${esc(n.cat)}</small></span>`, go: () => go('market', { tab: 'news' }) }));
      items = [...cl, ...pr, ...nw]; kb = -1;
      let html = '';
      if (cl.length) html += '<div class="pop-label">Clients</div>' + cl.map((x, i) => `<button class="pop-item" data-i="${i}">${x.html}</button>`).join('');
      if (pr.length) html += '<div class="pop-label">Products</div>' + pr.map((x, i) => `<button class="pop-item" data-i="${cl.length + i}">${x.html}</button>`).join('');
      if (nw.length) html += '<div class="pop-label">News</div>' + nw.map((x, i) => `<button class="pop-item" data-i="${cl.length + pr.length + i}">${x.html}</button>`).join('');
      pop.innerHTML = html || `<div class="pop-empty">No matches for “${esc(input.value)}”</div>`;
      pop.classList.add('open');
    };
    const pick = (i) => { if (items[i]) { items[i].go(); input.value = ''; pop.classList.remove('open'); input.blur(); } };
    App.refreshNewsSearch = () => { if (input.value.trim()) run(); };
    input.addEventListener('input', run);
    input.addEventListener('focus', run);
    input.addEventListener('keydown', (e) => {
      const btns = $$('.pop-item', pop);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        kb = (kb + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length;
        btns.forEach((b, i) => b.classList.toggle('kb', i === kb));
        btns[kb]?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') { pick(kb >= 0 ? kb : 0); }
      else if (e.key === 'Escape') { pop.classList.remove('open'); input.blur(); }
    });
    pop.addEventListener('click', (e) => { const b = e.target.closest('.pop-item'); if (b) pick(+b.dataset.i); });
  }

  const CLS_ICON = { 'Unit Trust': 'layers', Equity: 'trendUp', 'Fixed Deposit': 'bank', Insurance: 'shield', Bond: 'file', Retirement: 'umbrella' };

  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }

  window.App = {
    $, $$, esc, F, delta, riskBadge, avatar, state, clientById, productById, toast, modal, download, persist,
    Pages, go, route, renderNav, CLS_ICON, user, greeting,
    start() {
      setupTopbar();
      window.addEventListener('hashchange', route);
      route();
    },
  };
})();

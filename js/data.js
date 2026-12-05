/* Athena — demo data. Everything here is ILLUSTRATIVE, generated from fixed seeds so
 * every page agrees with every other page. Swap this module for real API calls later. */
(function () {
  const TODAY = new Date(2026, 10, 28); // 28 Nov 2026 — the demo's fixed "today"

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** Random walk of n points that ENDS exactly at `end`. */
  function walk(seed, n, end, vol, drift = 0) {
    const r = rng(seed);
    const out = new Array(n);
    out[n - 1] = end;
    for (let i = n - 1; i > 0; i--) out[i - 1] = out[i] / (1 + drift + vol * (r() - 0.5) * 2);
    return out;
  }
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  function businessDaysBack(end, n) {
    const out = []; let d = new Date(end);
    while (out.length < n) { const wd = d.getDay(); if (wd !== 0 && wd !== 6) out.unshift(new Date(d)); d = addDays(d, -1); }
    return out;
  }

  /* ---------------- Clients ---------------- */
  const RISKS = ['Conservative', 'Balanced', 'Moderate', 'Growth', 'Aggressive'];
  const ACTIONS = ['Portfolio review', 'Discuss new investment', 'Policy renewal', 'Annual review', 'Investment top-up', 'CKA refresh', 'Call-back pending', 'Rebalancing proposal'];
  const OCCUPATIONS = ['Business owner', 'Engineer', 'Doctor', 'Lawyer', 'Civil servant', 'Banker', 'Architect', 'Teacher', 'Consultant', 'Pilot', 'Retiree', 'Product manager', 'Accountant', 'Pharmacist'];
  const GOAL_TYPES = [['Retirement income', 'umbrella'], ["Children's education", 'grad'], ['Home purchase', 'home'], ['Legacy planning', 'heart'], ['Emergency fund', 'shield'], ['Wealth growth', 'trendUp']];

  const seedClients = [
    { name: 'Tan Mei Ling', aum: 4.85e6, risk: 'Moderate', action: 'Portfolio review', due: [2026, 11, 2, 10], since: 'May 2019', age: 58, job: 'Business owner', goals: [[0, 72], [1, 45]], cash: 620000 },
    { name: 'Daniel Ho', aum: 3.20e6, risk: 'Growth', action: 'Discuss new investment', due: [2026, 11, 4, 14], since: 'Feb 2021', age: 44, job: 'Product manager', goals: [[5, 58], [2, 30]], cash: 410000 },
    { name: 'Priya Nair', aum: 2.87e6, risk: 'Balanced', action: 'Policy renewal', due: [2026, 11, 9, 11], since: 'Aug 2018', age: 41, job: 'Doctor', goals: [[1, 64], [0, 38]], cash: 120000 },
    { name: 'Rajesh Kumar', aum: 2.41e6, risk: 'Aggressive', action: 'Rebalancing proposal', due: [2026, 11, 15, 16], since: 'Jan 2020', age: 37, job: 'Banker', goals: [[5, 81]], cash: 560000 },
    { name: 'Chua Hui Min', aum: 1.88e6, risk: 'Moderate', action: 'Call-back pending', due: [2026, 10, 30, 9], since: 'Mar 2017', age: 63, job: 'Retiree', goals: [[0, 88], [3, 40]], cash: 90000, atRisk: true },
    { name: 'Farid Rahman', aum: 1.52e6, risk: 'Conservative', action: 'Annual review', due: [2026, 11, 12, 10], since: 'Oct 2016', age: 55, job: 'Civil servant', goals: [[0, 66], [4, 100]], cash: 280000 },
    { name: 'Siti Aminah', aum: 1.25e6, risk: 'Balanced', action: 'Investment top-up', due: [2026, 11, 3, 15], since: 'Jun 2022', age: 34, job: 'Architect', goals: [[2, 52], [1, 18]], cash: 340000 },
    { name: 'Lim Wei Jie', aum: 0.95e6, risk: 'Growth', action: 'Fact-find meeting', due: [2026, 11, 1, 11], since: 'Nov 2026', age: 31, job: 'Engineer', goals: [[5, 10]], cash: 300000, prospect: true },
  ];

  const CN_SUR = ['Tan', 'Lim', 'Lee', 'Ng', 'Wong', 'Goh', 'Chua', 'Koh', 'Teo', 'Ong', 'Yeo', 'Low', 'Sim', 'Chan', 'Ho', 'Toh'];
  const CN_GIV = ['Wei Ling', 'Jun Hao', 'Xin Yi', 'Kai Wen', 'Hui Shan', 'Zhi Hao', 'Mei Xuan', 'Jia Hui', 'Boon Keng', 'Siew Lan', 'Eng Huat', 'Pei Shan', 'Yong Sheng', 'Li Ting'];
  const MALAY = ['Ahmad Faizal', 'Nurul Huda', 'Hafiz Ismail', 'Aisyah Rahim', 'Zulkifli Osman', 'Farah Nadia', 'Iskandar Yusof', 'Liyana Hamid', 'Rizwan Salleh', 'Amira Kassim'];
  const INDIAN = ['Anand Pillai', 'Kavitha Menon', 'Suresh Raman', 'Deepa Krishnan', 'Arjun Subramaniam', 'Meera Iyer', 'Vikram Rao', 'Lakshmi Nathan', 'Ravi Chandran', 'Shalini Kumar'];
  const WEST = ['Daniel Lee', 'Sarah Ong', 'Marcus Tay', 'Rachel Lim', 'Ethan Goh', 'Chloe Wong', 'Ryan Chua', 'Grace Teo', 'Nathan Koh', 'Olivia Sim'];

  function initials(name) { const p = name.split(' ').filter(Boolean); return ((p[0] || '')[0] + ((p[p.length - 1] || '')[0] || '')).toUpperCase(); }

  function buildClients() {
    const r = rng(20261128);
    const used = new Set(seedClients.map(c => c.name));
    const list = [];
    const mk = (base, i) => {
      const split = splitHoldings(r, base.risk);
      const id = 'C' + (10231 + i);
      const holdings = {};
      Object.keys(split).forEach(k => holdings[k] = Math.round(base.aum * split[k]));
      return {
        id, name: base.name, initials: initials(base.name), aum: base.aum, risk: base.risk,
        status: base.prospect ? 'Prospect' : 'Active', atRisk: !!base.atRisk,
        nextAction: { label: base.action, date: new Date(...base.due.slice(0, 3), base.due[3] || 10) },
        since: base.since, age: base.age, occupation: base.job,
        goals: base.goals.map(([g, pct]) => ({ name: GOAL_TYPES[g][0], icon: GOAL_TYPES[g][1], pct })),
        cash: base.cash, holdings,
        email: base.name.toLowerCase().replace(/[^a-z ]/g, '').split(' ').join('.') + '@mail.sg',
        phone: '+65 9' + String(Math.floor(r() * 9000000) + 1000000).replace(/(\d{3})(\d{4})/, '$1 $2'),
      };
    };
    seedClients.forEach((c, i) => list.push(mk(c, i)));

    let i = list.length;
    while (list.length < 128) {
      const pool = r();
      let name;
      if (pool < 0.55) name = CN_SUR[Math.floor(r() * CN_SUR.length)] + ' ' + CN_GIV[Math.floor(r() * CN_GIV.length)];
      else if (pool < 0.72) name = MALAY[Math.floor(r() * MALAY.length)];
      else if (pool < 0.88) name = INDIAN[Math.floor(r() * INDIAN.length)];
      else name = WEST[Math.floor(r() * WEST.length)];
      if (used.has(name)) continue;
      used.add(name);
      const aum = Math.round(Math.exp(Math.log(180000) + r() * Math.log(2200000 / 180000)) / 1000) * 1000;
      const risk = RISKS[Math.floor(r() * RISKS.length)];
      const dueDays = Math.floor(r() * 75) - 6;
      const due = addDays(TODAY, dueDays);
      const sinceYear = 2014 + Math.floor(r() * 12);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const g1 = Math.floor(r() * GOAL_TYPES.length);
      const g2 = (g1 + 1 + Math.floor(r() * 4)) % GOAL_TYPES.length;
      const goals = [[g1, Math.floor(15 + r() * 80)]];
      if (r() > 0.4) goals.push([g2, Math.floor(10 + r() * 80)]);
      list.push(mk({
        name, aum, risk, action: ACTIONS[Math.floor(r() * ACTIONS.length)],
        due: [due.getFullYear(), due.getMonth(), due.getDate(), 9 + Math.floor(r() * 8)],
        since: months[Math.floor(r() * 12)] + ' ' + sinceYear, age: 26 + Math.floor(r() * 46),
        job: OCCUPATIONS[Math.floor(r() * OCCUPATIONS.length)], goals,
        cash: Math.round(aum * (0.02 + r() * 0.3) / 1000) * 1000,
      }, i++));
    }
    // 16 prospects, 5 at-risk in total (one of each is hand-written above)
    const tail = list.slice(8);
    tail.filter((_, k) => k % 8 === 3).slice(0, 15).forEach(c => { c.status = 'Prospect'; c.since = 'Nov 2026'; });
    tail.filter(c => c.status === 'Active' && c.aum > 900000).slice(0, 4).forEach(c => { c.atRisk = true; });
    return list;
  }

  function splitHoldings(r, risk) {
    const tilt = { Conservative: [0.20, 0.05, 0.35, 0.25, 0.15], Balanced: [0.38, 0.14, 0.18, 0.18, 0.12], Moderate: [0.42, 0.22, 0.14, 0.12, 0.10], Growth: [0.46, 0.32, 0.06, 0.10, 0.06], Aggressive: [0.44, 0.42, 0.03, 0.08, 0.03] }[risk];
    const w = tilt.map(t => t * (0.75 + r() * 0.5));
    const s = w.reduce((a, b) => a + b, 0);
    const keys = ['Unit Trusts', 'Equities', 'Fixed Deposits', 'Insurance', 'Bonds & Others'];
    const out = {}; keys.forEach((k, i) => out[k] = w[i] / s);
    return out;
  }

  /* ---------------- Products ---------------- */
  const P = (o) => o;
  const products = [
    P({ id: 'UT01', name: 'Merlion Asia Growth Fund', provider: 'Merlion Asset Management', cls: 'Unit Trust', risk: 'High', ret: 12.8, min: 1000, aum: 2.48e9, investors: 18420, horizon: 'Long (5y+)', fee: '1.50% p.a.', tags: ['Growth', 'CPFIS-OA'], desc: 'Concentrated Asia ex-Japan equity strategy focused on quality growth names across North Asia and India.' }),
    P({ id: 'UT02', name: 'Straits Balanced Income Fund', provider: 'Straits Capital Partners', cls: 'Unit Trust', risk: 'Moderate', ret: 8.4, min: 1000, aum: 1.36e9, investors: 22610, horizon: 'Medium (3–5y)', fee: '1.25% p.a.', tags: ['Income', 'Monthly payout'], desc: '60/40 multi-asset portfolio targeting 5% annual distribution with global diversification.' }),
    P({ id: 'UT03', name: 'Kallang Global Bond Fund', provider: 'Kallang Investments', cls: 'Unit Trust', risk: 'Low', ret: 4.6, min: 500, aum: 0.94e9, investors: 15300, horizon: 'Short (1–3y)', fee: '0.85% p.a.', tags: ['Fixed income', 'SGD-hedged'], desc: 'Investment-grade global bonds, SGD-hedged to reduce currency risk.' }),
    P({ id: 'UT04', name: 'Marina Sustainable Equity Fund', provider: 'Marina Asset Management', cls: 'Unit Trust', risk: 'High', ret: 10.9, min: 1000, aum: 0.71e9, investors: 9870, horizon: 'Long (5y+)', fee: '1.45% p.a.', tags: ['ESG', 'Global'], desc: 'Global equities screened for climate transition leaders and strong governance.' }),
    P({ id: 'UT05', name: 'Orchard Dividend Income Fund', provider: 'Orchard Fund Partners', cls: 'Unit Trust', risk: 'Moderate', ret: 7.2, min: 1000, aum: 0.58e9, investors: 11240, horizon: 'Medium (3–5y)', fee: '1.30% p.a.', tags: ['Income', 'Asia'], desc: 'High-dividend Asian equities and REITs with quarterly distributions.' }),
    P({ id: 'UT06', name: 'Lion Peak Global Technology Fund', provider: 'Lion Peak Investments', cls: 'Unit Trust', risk: 'High', ret: 15.3, min: 1000, aum: 1.12e9, investors: 14520, horizon: 'Long (5y+)', fee: '1.60% p.a.', tags: ['Thematic', 'Tech'], desc: 'Global technology leaders in AI infrastructure, semiconductors and software.' }),
    P({ id: 'UT07', name: 'Harbourfront SGD Money Market Fund', provider: 'Harbourfront Investments', cls: 'Unit Trust', risk: 'Low', ret: 3.4, min: 100, aum: 2.05e9, investors: 41200, horizon: 'Short (<1y)', fee: '0.30% p.a.', tags: ['Liquidity', 'Cash mgmt'], desc: 'Short-dated SGD deposits and bills for parking idle cash with daily liquidity.' }),
    P({ id: 'UT08', name: 'Bukit ASEAN Opportunities Fund', provider: 'Bukit Wealth Management', cls: 'Unit Trust', risk: 'High', ret: 9.1, min: 1000, aum: 0.39e9, investors: 6120, horizon: 'Long (5y+)', fee: '1.55% p.a.', tags: ['ASEAN', 'Growth'], desc: 'Small and mid-cap opportunities across Singapore, Indonesia, Vietnam and Malaysia.' }),
    P({ id: 'EQ01', name: 'DBS Group Holdings (D05)', provider: 'SGX Mainboard', cls: 'Equity', risk: 'Moderate', ret: 18.2, min: 5284, aum: null, investors: null, horizon: 'Long (5y+)', fee: 'Brokerage', tags: ['Banks', 'STI'], desc: 'Singapore’s largest bank by assets; quarterly dividends.' }),
    P({ id: 'EQ02', name: 'OCBC Bank (O39)', provider: 'SGX Mainboard', cls: 'Equity', risk: 'Moderate', ret: 15.6, min: 1862, aum: null, investors: null, horizon: 'Long (5y+)', fee: 'Brokerage', tags: ['Banks', 'STI'], desc: 'Diversified financial group with banking, insurance and wealth arms.' }),
    P({ id: 'EQ03', name: 'UOB (U11)', provider: 'SGX Mainboard', cls: 'Equity', risk: 'Moderate', ret: 12.4, min: 4127, aum: null, investors: null, horizon: 'Long (5y+)', fee: 'Brokerage', tags: ['Banks', 'STI'], desc: 'Regional bank with a strong ASEAN consumer franchise.' }),
    P({ id: 'EQ04', name: 'Singtel (Z74)', provider: 'SGX Mainboard', cls: 'Equity', risk: 'Moderate', ret: 9.8, min: 438, aum: null, investors: null, horizon: 'Long (5y+)', fee: 'Brokerage', tags: ['Telco', 'STI'], desc: 'Telecommunications group with regional associates and data-centre assets.' }),
    P({ id: 'EQ05', name: 'CapitaLand Integrated Comm. Trust (C38U)', provider: 'SGX Mainboard', cls: 'Equity', risk: 'Moderate', ret: 5.1, min: 212, aum: null, investors: null, horizon: 'Medium (3–5y)', fee: 'Brokerage', tags: ['REIT', 'Income'], desc: 'Singapore retail and office REIT with semi-annual distributions.' }),
    P({ id: 'EQ06', name: 'Singapore Airlines (C6L)', provider: 'SGX Mainboard', cls: 'Equity', risk: 'High', ret: 7.4, min: 712, aum: null, investors: null, horizon: 'Medium (3–5y)', fee: 'Brokerage', tags: ['Travel', 'STI'], desc: 'National carrier; earnings sensitive to fuel prices and travel demand.' }),
    P({ id: 'FD01', name: 'Harbourfront 12-Month Fixed Deposit', provider: 'Harbourfront Bank', cls: 'Fixed Deposit', risk: 'Low', ret: 2.85, rateLabel: '2.85% p.a.', min: 20000, aum: null, investors: null, horizon: 'Short (1y)', fee: 'None', tags: ['SDIC insured*', 'Fixed rate'], desc: 'Fixed rate for 12 months. *Deposits insured up to S$100k per depositor per bank by SDIC.' }),
    P({ id: 'FD02', name: 'Marina 6-Month Fixed Deposit', provider: 'Marina Bank', cls: 'Fixed Deposit', risk: 'Low', ret: 2.60, rateLabel: '2.60% p.a.', min: 10000, aum: null, investors: null, horizon: 'Short (6m)', fee: 'None', tags: ['SDIC insured*'], desc: 'Six-month placement with auto-renewal option.' }),
    P({ id: 'FD03', name: 'Straits 24-Month Fixed Deposit', provider: 'Straits Bank', cls: 'Fixed Deposit', risk: 'Low', ret: 2.95, rateLabel: '2.95% p.a.', min: 50000, aum: null, investors: null, horizon: 'Medium (2y)', fee: 'None', tags: ['SDIC insured*', 'Fixed rate'], desc: 'Locks in today’s rate for two years ahead of expected rate cuts.' }),
    P({ id: 'IN01', name: 'Orchid Secure Plus (Whole Life)', provider: 'Orchid Life Assurance', cls: 'Insurance', risk: 'Low', ret: null, min: 250, minLabel: 'S$250 / month', aum: null, investors: 32800, horizon: 'Lifetime', fee: 'Premium-based', tags: ['Protection', 'Participating'], desc: 'Whole-life cover with critical illness rider and non-guaranteed bonuses.' }),
    P({ id: 'IN02', name: 'Orchid Shield Term 65', provider: 'Orchid Life Assurance', cls: 'Insurance', risk: 'Low', ret: null, min: 45, minLabel: 'S$45 / month', aum: null, investors: 41500, horizon: 'To age 65', fee: 'Premium-based', tags: ['Protection', 'Term'], desc: 'Affordable term life and TPD cover to age 65.' }),
    P({ id: 'IN03', name: 'Lion Peak Invest-Link 360 (ILP)', provider: 'Lion Peak Assurance', cls: 'Insurance', risk: 'High', ret: 9.6, min: 300, minLabel: 'S$300 / month', aum: 0.42e9, investors: 8650, horizon: 'Long (10y+)', fee: '1.8% p.a. + charges', tags: ['ILP', 'CKA required'], desc: 'Investment-linked plan with protection. Customer Knowledge Assessment required.' }),
    P({ id: 'IN04', name: 'Straits HealthShield Integrated Plan', provider: 'Straits Insurance', cls: 'Insurance', risk: 'Low', ret: null, min: 38, minLabel: 'S$38 / month', aum: null, investors: 56200, horizon: 'Annual renewal', fee: 'Premium-based', tags: ['Health', 'MediSave'], desc: 'Integrated Shield Plan covering private hospital wards, payable partly via MediSave.' }),
    P({ id: 'BD01', name: 'Singapore Savings Bonds (Dec 2026)', provider: 'Government of Singapore', cls: 'Bond', risk: 'Low', ret: 2.35, rateLabel: '2.35% 10y avg', min: 500, aum: null, investors: null, horizon: 'Up to 10y', fee: 'S$2 txn', tags: ['Government', 'Redeem anytime'], desc: 'Step-up coupons, fully backed by the Singapore Government; redeem any month.' }),
    P({ id: 'BD02', name: 'SGS 10-Year Bond', provider: 'MAS', cls: 'Bond', risk: 'Low', ret: 2.41, rateLabel: '2.41% yield', min: 1000, aum: null, investors: null, horizon: 'Long (10y)', fee: 'Bank fee', tags: ['Government', 'SRS-eligible'], desc: 'Singapore Government Securities, AAA-rated.' }),
    P({ id: 'BD03', name: 'Merlion Corporate Bond 4.10% 2029', provider: 'Merlion Holdings', cls: 'Bond', risk: 'Moderate', ret: 4.10, rateLabel: '4.10% coupon', min: 250000, aum: null, investors: null, horizon: 'Medium (3y)', fee: 'Spread', tags: ['Accredited only', 'Corporate'], desc: 'Senior unsecured SGD bond. Available to Accredited Investors only.' }),
    P({ id: 'RT01', name: 'Orchid Retirement Income Plan', provider: 'Orchid Life Assurance', cls: 'Retirement', risk: 'Low', ret: 3.8, min: 10000, aum: 0.88e9, investors: 12900, horizon: 'From age 60', fee: 'Premium-based', tags: ['Annuity', 'SRS-eligible'], desc: 'Guaranteed monthly income for life from the chosen payout age.' }),
    P({ id: 'RT02', name: 'Kallang SRS Global Portfolio', provider: 'Kallang Investments', cls: 'Retirement', risk: 'Moderate', ret: 7.9, min: 1000, aum: 0.33e9, investors: 5480, horizon: 'Long (5y+)', fee: '0.95% p.a.', tags: ['SRS', 'Tax relief'], desc: 'Diversified global portfolio built for Supplementary Retirement Scheme funds.' }),
    P({ id: 'RT03', name: 'CPF Retirement Sum Top-Up', provider: 'CPF Board', cls: 'Retirement', risk: 'Low', ret: 4.0, rateLabel: 'Up to 4.0% p.a.', min: 1, minLabel: 'Any amount', aum: null, investors: null, horizon: 'Lifetime', fee: 'None', tags: ['CPF', 'Tax relief'], desc: 'Cash top-ups to the Special/Retirement Account; eligible for tax relief up to annual limits.' }),
  ];
  products.forEach((p, i) => {
    const months = 35; // Jan 2024 → Nov 2026
    const growth = p.ret != null ? Math.pow(1 + p.ret / 100, months / 12) : 1.05;
    const vol = p.risk === 'High' ? 0.045 : p.risk === 'Moderate' ? 0.025 : 0.006;
    p.nav = walk(900 + i * 17, months + 1, 100 * growth, vol, (growth - 1) / months * 0.85);
    // rebase so the series starts at 100
    const k = 100 / p.nav[0]; p.nav = p.nav.map(v => v * k);
  });
  const NAV_LABELS = (() => { const out = []; for (let m = 0; m <= 35; m++) out.push(new Date(2024, m, 1)); return out; })();

  /* ---------------- Market ---------------- */
  const stiDays = businessDaysBack(new Date(2026, 10, 27), 260);
  const stiSeries = walk(4242, 260, 4486.32, 0.011, 0.00055);
  const intraday = (() => {
    const pts = walk(77, 79, 4486.32, 0.0012, 0.00008);
    const t = []; for (let i = 0; i < 79; i++) t.push(new Date(2026, 10, 27, 9, i * 6));
    return { values: pts, dates: t };
  })();

  function card(key, name, value, pct, dec, seed, unit = '') {
    const prev = value / (1 + pct / 100);
    return { key, name, value, pct, abs: value - prev, dec, unit, spark: walk(seed, 30, value, pct >= 0 ? 0.008 : 0.006, pct >= 0 ? 0.0012 : -0.0009) };
  }
  const market = {
    asOf: 'Fri 27 Nov 2026, 5:10 PM SGT',
    cards: [
      card('STI', 'STI', 4486.32, 0.63, 2, 11),
      card('REIT', 'iEdge S-REIT', 1187.40, 0.74, 2, 12),
      card('SPX', 'S&P 500', 6887.00, 0.32, 2, 13),
      card('USDSGD', 'USD / SGD', 1.2968, -0.21, 4, 14),
      card('SORA', '3M SORA', 1.62, -1.22, 2, 15, '%'),
    ],
    sti: { dates: stiDays, values: stiSeries, intraday },
    gainers: [
      { code: 'D05', name: 'DBS Group Holdings', px: 52.84, pct: 2.91, color: '#e2363c' },
      { code: 'O39', name: 'OCBC Bank', px: 18.62, pct: 2.48, color: '#d63b2f' },
      { code: 'U11', name: 'United Overseas Bank', px: 41.27, pct: 1.97, color: '#1f3f8f' },
      { code: 'C6L', name: 'Singapore Airlines', px: 7.12, pct: 1.62, color: '#c8961e' },
      { code: 'Z74', name: 'Singtel', px: 4.38, pct: 1.39, color: '#d02a2a' },
    ],
    losers: [
      { code: 'G13', name: 'Genting Singapore', px: 0.745, pct: -1.84, color: '#7a3cc2' },
      { code: 'F34', name: 'Wilmar International', px: 3.18, pct: -1.12, color: '#2f7d32' },
      { code: 'C09', name: 'City Developments', px: 5.62, pct: -0.96, color: '#1b6fa8' },
      { code: 'C07', name: 'Jardine Cycle & Carriage', px: 27.45, pct: -0.71, color: '#0f5a46' },
      { code: '5E2', name: 'Seatrium', px: 2.03, pct: -0.58, color: '#26609e' },
    ],
    insights: {
      headline: 'STI extended gains for a fourth week, led by the three local banks, with REITs firming on expectations of steady rates into 2027.',
      points: [
        { kind: 'up', text: 'Singapore banks up ~2.3% this week on resilient net interest margins.' },
        { kind: 'up', text: 'S-REITs continue to trade higher on a stable-yield outlook.' },
        { kind: 'flat', text: 'SGD firm against USD within the MAS policy band.' },
        { kind: 'idea', text: '<b>Opportunity:</b> review idle cash for clients ahead of the January MAS policy statement.' },
      ],
    },
    news: [
      { id: 'n1', title: 'MAS keeps monetary policy settings unchanged in latest review', date: '26 Nov 2026', cat: 'Monetary Policy', read: 4, icon: 'bank', tone: ['#1e3a8a', '#3b82f6'], summary: 'The Monetary Authority of Singapore maintained the slope, width and centre of the S$NEER policy band, citing moderating core inflation and steady growth momentum.' },
      { id: 'n2', title: 'Singapore GDP grows 3.2% YoY in Q3 2026', date: '25 Nov 2026', cat: 'Economy', read: 3, icon: 'trendUp', tone: ['#065f46', '#10b981'], summary: 'Growth was supported by manufacturing and finance & insurance, with MTI narrowing its full-year forecast range.' },
      { id: 'n3', title: 'S-REITs gain on stable rates and resilient occupancy', date: '24 Nov 2026', cat: 'Markets', read: 2, icon: 'building', tone: ['#7c2d12', '#f97316'], summary: 'Retail and industrial REITs led gains as distribution per unit guidance held up through the quarter.' },
      { id: 'n4', title: 'New SSB tranche offers 2.35% average 10-year return', date: '23 Nov 2026', cat: 'Fixed Income', read: 2, icon: 'shield', tone: ['#312e81', '#818cf8'], summary: 'The December Singapore Savings Bonds issue is open for applications until the end of the month.' },
      { id: 'n5', title: 'Visitor arrivals up 11% YoY in October', date: '22 Nov 2026', cat: 'Tourism', read: 2, icon: 'plane', tone: ['#0c4a6e', '#38bdf8'], summary: 'Higher arrivals from China and India lifted hospitality and aviation names on the SGX.' },
      { id: 'n6', title: 'Non-oil domestic exports rebound on electronics demand', date: '17 Nov 2026', cat: 'Trade', read: 3, icon: 'ship', tone: ['#134e4a', '#2dd4bf'], summary: 'NODX rose for a second month as semiconductor shipments to the region recovered.' },
      { id: 'n7', title: 'MAS consults on enhanced disclosure for investment-linked policies', date: '14 Nov 2026', cat: 'Regulation', read: 5, icon: 'file', tone: ['#4c1d95', '#a78bfa'], summary: 'Proposed changes would standardise charge illustrations and strengthen suitability checks for ILP sales.' },
    ],
    calendar: [
      { date: '30 Nov', event: 'Bank Loans & Advances (YoY)', prev: '3.1%', fcst: '3.4%' },
      { date: '01 Dec', event: 'Purchasing Managers’ Index', prev: '50.4', fcst: '50.6' },
      { date: '04 Dec', event: 'Retail Sales (YoY)', prev: '2.8%', fcst: '3.0%' },
      { date: '17 Dec', event: 'Non-oil Domestic Exports (YoY)', prev: '4.6%', fcst: '3.9%' },
      { date: '23 Dec', event: 'CPI (YoY)', prev: '1.6%', fcst: '1.5%' },
      { date: '28 Dec', event: 'Industrial Production (YoY)', prev: '1.6%', fcst: '2.1%' },
      { date: '02 Jan', event: 'GDP (QoQ, Advance Estimate)', prev: '0.9%', fcst: '1.1%' },
      { date: '29 Jan', event: 'MAS Monetary Policy Statement', prev: '—', fcst: '—' },
    ],
    indicators: [
      { name: 'Real GDP growth (YoY)', value: '3.2%', prev: '2.9%', series: [2.1, 2.4, 2.7, 2.6, 2.9, 3.2], unit: 'Q' },
      { name: 'Headline CPI (YoY)', value: '1.6%', prev: '1.8%', series: [2.4, 2.2, 2.0, 1.9, 1.8, 1.6], unit: 'M' },
      { name: 'MAS core inflation', value: '1.3%', prev: '1.4%', series: [1.9, 1.8, 1.6, 1.5, 1.4, 1.3], unit: 'M' },
      { name: 'Unemployment rate', value: '1.9%', prev: '2.0%', series: [2.1, 2.0, 2.0, 2.1, 2.0, 1.9], unit: 'Q' },
      { name: 'Manufacturing PMI', value: '50.4', prev: '50.1', series: [49.6, 49.8, 50.0, 50.2, 50.1, 50.4], unit: 'M' },
      { name: 'NODX (YoY)', value: '4.6%', prev: '2.2%', series: [-1.2, 0.8, -0.5, 1.4, 2.2, 4.6], unit: 'M' },
    ],
    rates: [
      { name: 'SORA (overnight)', value: '1.48%', chg: '-0.03' },
      { name: '1M Compounded SORA', value: '1.55%', chg: '-0.02' },
      { name: '3M Compounded SORA', value: '1.62%', chg: '-0.02' },
      { name: '6M SGS T-bill (cut-off)', value: '1.71%', chg: '+0.04' },
      { name: '2Y SGS bond yield', value: '1.89%', chg: '-0.05' },
      { name: '10Y SGS bond yield', value: '2.41%', chg: '-0.03' },
      { name: 'Singapore Savings Bonds (10y avg)', value: '2.35%', chg: '+0.06' },
      { name: 'CPF Special/RA account', value: '4.00%', chg: '0.00' },
    ],
    research: [
      { title: '2027 Outlook: Singapore equities after the rate peak', house: 'Athena Research', date: '25 Nov 2026', pages: 18, tag: 'Strategy' },
      { title: 'S-REITs: where yield still beats SGS', house: 'Athena Research', date: '20 Nov 2026', pages: 12, tag: 'Sector' },
      { title: 'Retirement adequacy: CPF LIFE vs private annuities', house: 'Athena Planning Desk', date: '12 Nov 2026', pages: 9, tag: 'Planning' },
      { title: 'ILP suitability checklist after MAS consultation', house: 'Athena Compliance', date: '15 Nov 2026', pages: 6, tag: 'Compliance' },
      { title: 'Asia tech: AI capex cycle and portfolio sizing', house: 'Athena Research', date: '08 Nov 2026', pages: 14, tag: 'Thematic' },
    ],
  };

  /* ---------------- Sales & goals ---------------- */
  const sales = {
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'],
    values: [1.42e6, 1.58e6, 1.31e6, 1.77e6, 1.69e6, 1.94e6, 1.88e6, 2.12e6, 2.05e6, 2.31e6, 2.46e6],
    monthlyTarget: [1.8e6, 1.8e6, 1.8e6, 2.2e6, 2.2e6, 2.2e6, 2.5e6, 2.5e6, 2.5e6, 3.0e6, 3.0e6],
    annualTarget: 2.6e7,
    lastYearSameMonth: 1.86e6,
    mix: [
      { label: 'Unit Trusts', value: 9.1e6 },
      { label: 'Insurance', value: 5.4e6 },
      { label: 'Retirement', value: 2.9e6 },
      { label: 'Bonds', value: 1.7e6 },
      { label: 'Fixed Deposits', value: 1.4e6 },
    ],
    funnel: [
      { stage: 'Leads', count: 64 },
      { stage: 'Fact-find done', count: 38 },
      { stage: 'Recommendation', count: 22 },
      { stage: 'Signed', count: 14 },
      { stage: 'Submitted', count: 11 },
    ],
    goals: [
      { name: 'New clients onboarded', current: 24, target: 30, fmt: 'n', icon: 'userCheck' },
      { name: 'Net new AUM', current: 2.84e7, target: 3.5e7, fmt: 'S$', icon: 'layers' },
      { name: 'Protection policies issued', current: 41, target: 48, fmt: 'n', icon: 'shield' },
      { name: 'Annual reviews completed', current: 96, target: 112, fmt: 'n', icon: 'clipboard' },
      { name: 'CPD hours (MAS)', current: 26, target: 30, fmt: 'h', icon: 'grad' },
    ],
  };

  /* ---------------- Advice journeys (Client Planning) ---------------- */
  const STEPS = [
    { n: '01', name: 'Lead and contact', icon: 'phone', checks: ['Source of lead recorded', 'Do Not Call (DNC) check — valid 21 days', 'Consent ledger entry created'] },
    { n: '02', name: 'KYC and CDD', icon: 'idCard', checks: ['Myinfo or document path completed', 'Name screening against sanctions lists', 'PEP status confirmed', 'Beneficial owners identified'] },
    { n: '03', name: 'Client checks', icon: 'userCheck', checks: ['Selected Client test completed', 'Trusted Individual recorded (if required)'] },
    { n: '04', name: 'Fact-find and CKA', icon: 'clipboard', checks: ['Goals and priorities captured', 'Income, assets and liabilities captured', 'Existing policies reviewed', 'Risk profile questionnaire', 'CKA completed for ILPs / SIPs'] },
    { n: '05', name: 'Recommend', icon: 'bulb', checks: ['Basis of advice documented', 'Product comparison attached', 'Fees and conflicts disclosed', 'Switching review (if replacing a policy)'] },
    { n: '06', name: 'Sign', icon: 'pen', checks: ['Signed with Singpass', 'Tamper-evident record sealed'] },
    { n: '07', name: 'Call-back', icon: 'phone', checks: ['Independent caller assigned', 'Call recorded where required', 'Client confirmed understanding'] },
    { n: '08', name: 'Submit and serve', icon: 'send', checks: ['Insurer / fund house lodgement', 'Funding confirmed (cash, CPF or SRS)', '14-day free-look window tracked', 'Post-sale quality check'], gate: 'post-sale check' },
  ];
  const cases = [
    { id: 'CS-2041', client: 'C10231', plan: 'Retirement income plan', product: 'Orchid Retirement Income Plan', value: 450000, step: 4, done: [true, true, false, false], opened: '12 Nov 2026' },
    { id: 'CS-2042', client: 'C10236', plan: 'Whole-life protection', product: 'Orchid Secure Plus (Whole Life)', value: 36000, step: 1, done: [true, false, false, false], opened: '24 Nov 2026' },
    { id: 'CS-2043', client: 'C10233', plan: "Children's education ILP", product: 'Lion Peak Invest-Link 360 (ILP)', value: 120000, step: 3, done: [true, true, true, false, false], opened: '18 Nov 2026' },
    { id: 'CS-2044', client: 'C10232', plan: 'SRS top-up into global portfolio', product: 'Kallang SRS Global Portfolio', value: 15300, step: 6, done: [false, false, false], opened: '05 Nov 2026' },
    { id: 'CS-2045', client: 'C10238', plan: 'New client onboarding', product: '—', value: 0, step: 0, done: [true, false, false], opened: '26 Nov 2026' },
    { id: 'CS-2046', client: 'C10237', plan: 'Idle cash into income fund', product: 'Straits Balanced Income Fund', value: 200000, step: 7, done: [true, true, true, false], opened: '28 Oct 2026' },
  ];

  const notifications = [
    { icon: 'phone', title: 'Call-back pending', text: 'Chua Hui Min — independent call-back overdue by 2 days.', time: '2h ago', tone: 'warn' },
    { icon: 'calendar', title: 'Review due', text: 'Tan Mei Ling — portfolio review on 2 Dec, 10:00 AM.', time: '5h ago', tone: 'info' },
    { icon: 'shieldCheck', title: 'Gate passed', text: 'CS-2046 passed the call-back gate.', time: 'Yesterday', tone: 'good' },
    { icon: 'news', title: 'MAS policy statement', text: 'Monetary policy unchanged — see Market & News.', time: '2 days ago', tone: 'info' },
  ];

  window.DATA = { TODAY, rng, walk, addDays, clients: buildClients(), products, NAV_LABELS, market, sales, STEPS, cases, notifications, initials, RISKS, GOAL_TYPES };
})();

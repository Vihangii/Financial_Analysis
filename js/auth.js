/* Athena — session + theme helpers shared by the login page and the app.
 * NOTE: this is a front-end demo. Credentials are checked in the browser,
 * which is NOT secure. Replace with a real identity provider before production. */
(function () {
  const SESSION_KEY = 'athena.session';
  const THEME_KEY = 'athena.theme';

  const DEMO_USER = {
    email: 'james@athena.com',
    password: 'Data#123',
    name: 'James',
    fullName: 'James Tan',
    role: 'Senior Financial Adviser',
    initials: 'JT',
    repNo: 'TAN-J-204817',
  };

  const store = {
    get(area, key) { try { return window[area].getItem(key); } catch (e) { return null; } },
    set(area, key, val) { try { window[area].setItem(key, val); } catch (e) { /* storage unavailable */ } },
    del(area, key) { try { window[area].removeItem(key); } catch (e) { /* ignore */ } },
  };

  function login(email, password, remember) {
    const ok = String(email).trim().toLowerCase() === DEMO_USER.email && password === DEMO_USER.password;
    if (!ok) return false;
    const { password: _pw, ...profile } = DEMO_USER;
    const payload = JSON.stringify({ ...profile, at: Date.now() });
    store.set(remember ? 'localStorage' : 'sessionStorage', SESSION_KEY, payload);
    return true;
  }

  function session() {
    const raw = store.get('sessionStorage', SESSION_KEY) || store.get('localStorage', SESSION_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  function logout() {
    store.del('sessionStorage', SESSION_KEY);
    store.del('localStorage', SESSION_KEY);
    location.href = 'index.html';
  }

  function guard() { if (!session()) location.replace('index.html'); }

  function getTheme() { return store.get('localStorage', THEME_KEY) || 'light'; }
  function setTheme(t) { store.set('localStorage', THEME_KEY, t); applyTheme(); }
  function applyTheme() {
    const t = getTheme();
    const root = document.documentElement;
    if (t === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', t);
  }
  function isDark() {
    const t = getTheme();
    if (t === 'system') return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
    return t === 'dark';
  }

  window.Store = {
    get(key, fallback) {
      const raw = store.get('localStorage', 'athena.' + key);
      if (raw == null) return fallback;
      try { return JSON.parse(raw); } catch (e) { return fallback; }
    },
    set(key, val) { store.set('localStorage', 'athena.' + key, JSON.stringify(val)); },
    clearAppData() {
      try {
        Object.keys(localStorage).filter(k => k.startsWith('athena.') && k !== SESSION_KEY && k !== THEME_KEY)
          .forEach(k => localStorage.removeItem(k));
      } catch (e) { /* ignore */ }
    },
  };

  window.Auth = { login, session, logout, guard, getTheme, setTheme, applyTheme, isDark };
  applyTheme();
})();

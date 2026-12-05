(function () {
  const $ = (s) => document.querySelector(s);

  // Hydrate icon placeholders
  document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = icon(el.dataset.icon, el.classList.contains('f-ico') ? 20 : 18); });
  $('#brandMark').innerHTML = LOGO(44);

  // Ticker tape (illustrative values)
  const quotes = [
    ['STI', '4,486.32', 0.63], ['iEdge S-REIT', '1,187.40', 0.74], ['USD/SGD', '1.2968', -0.21],
    ['3M SORA', '1.62%', -0.02], ['DBS', '52.84', 2.91], ['OCBC', '18.62', 2.48], ['UOB', '41.27', 1.97],
    ['SIA', '7.12', 1.62], ['Singtel', '4.38', 1.39], ['Genting SG', '0.745', -1.84], ['S&P 500', '6,887.00', 0.32],
    ['Gold (USD)', '3,412.50', 0.44], ['10Y SGS', '2.41%', -0.03],
  ];
  const html = quotes.map(([n, px, c]) => {
    const up = c >= 0;
    return `<span class="tick"><b>${n}</b><span class="px">${px}</span><span class="chg ${up ? 'up' : 'down'}">${icon(up ? 'triUp' : 'triDown', 10)}${up ? '+' : ''}${c.toFixed(2)}%</span></span>`;
  }).join('') + '<span class="tick-note">Illustrative market data</span>';
  $('#tickerTrack').innerHTML = html + html; // duplicated for a seamless loop

  // Password peek
  const pw = $('#password');
  const peek = $('#peek');
  const setPeek = () => {
    const showing = pw.type === 'text';
    peek.innerHTML = icon(showing ? 'eyeOff' : 'eye', 18);
    peek.setAttribute('aria-label', showing ? 'Hide password' : 'Show password');
  };
  setPeek();
  peek.addEventListener('click', () => { pw.type = pw.type === 'password' ? 'text' : 'password'; setPeek(); pw.focus(); });

  // Toast
  let tTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(tTimer);
    tTimer = setTimeout(() => t.classList.remove('show'), 3200);
  }
  $('#forgot').addEventListener('click', () => toast('Password resets are handled by your firm administrator.'));
  $('#singpass').addEventListener('click', () => toast('Singpass sign-in is not enabled in this demo environment.'));

  // Submit
  const form = $('#loginForm');
  const err = $('#error');
  const btn = $('#submit');
  const card = document.querySelector('.card');

  function showError(msg, fields) {
    err.textContent = msg;
    err.hidden = false;
    fields.forEach((f) => f.closest('.input-wrap').classList.add('invalid'));
    card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
  }
  ['#email', '#password'].forEach((s) => $(s).addEventListener('input', (e) => {
    e.target.closest('.input-wrap').classList.remove('invalid');
    err.hidden = true;
  }));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = $('#email');
    const missing = [email, pw].filter((f) => !f.value.trim());
    if (missing.length) return showError('Please enter your email address and password.', missing);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) return showError('That email address doesn’t look right.', [email]);

    btn.classList.add('loading');
    btn.disabled = true;
    setTimeout(() => {
      if (Auth.login(email.value, pw.value, $('#remember').checked)) {
        btn.classList.remove('loading');
        btn.classList.add('success');
        btn.querySelector('.btn-label').textContent = 'Welcome, James';
        setTimeout(() => location.replace('app.html'), 550);
      } else {
        btn.classList.remove('loading');
        btn.disabled = false;
        showError('Incorrect email or password. Please try again.', [email, pw]);
        pw.select();
      }
    }, 700);
  });
})();

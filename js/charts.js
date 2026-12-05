/* Athena — tiny SVG chart kit. Colors are CSS custom properties, so charts follow
 * the light/dark theme without re-rendering. Every chart with a plot has a hover layer. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  let uid = 0;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Shared tooltip ---------- */
  const tip = {
    el: null,
    ensure() { if (!this.el) this.el = document.getElementById('chartTip'); return this.el; },
    show(clientX, clientY, html) {
      const t = this.ensure(); if (!t) return;
      t.innerHTML = html; t.classList.add('show');
      const r = t.getBoundingClientRect();
      let x = clientX + 14, y = clientY - r.height - 12;
      if (x + r.width > innerWidth - 8) x = clientX - r.width - 14;
      if (y < 8) y = clientY + 16;
      t.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    },
    hide() { const t = this.ensure(); if (t) t.classList.remove('show'); },
  };

  /* ---------- Resize handling ---------- */
  const renderers = new WeakMap();
  const ro = new ResizeObserver((entries) => {
    entries.forEach((e) => {
      const fn = renderers.get(e.target);
      const w = Math.round(e.contentRect.width);
      if (fn && w > 0 && w !== fn.lastW) { fn.lastW = w; fn(); }
    });
  });
  function mount(el, render) {
    const fn = () => render(el.clientWidth);
    fn.lastW = el.clientWidth;
    renderers.set(el, fn);
    ro.observe(el);
    fn();
  }

  function svg(w, h, cls = '') {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('width', w); s.setAttribute('height', h);
    s.setAttribute('viewBox', `0 0 ${w} ${h}`);
    if (cls) s.setAttribute('class', cls);
    return s;
  }
  function niceTicks(min, max, count = 5) {
    const span = max - min || Math.abs(max) || 1;
    const step0 = span / Math.max(1, count - 1);
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const norm = step0 / mag;
    const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const out = []; for (let v = lo; v <= hi + step / 2; v += step) out.push(+v.toFixed(10));
    return out;
  }

  /* ---------- Line / area chart with crosshair ---------- */
  function line(el, o) {
    const id = 'lg' + (++uid);
    el.classList.add('chart');
    mount(el, (W) => {
      const H = o.height || 260;
      const pad = { t: 18, r: o.endLabel === false ? 12 : 16, b: 28, l: o.padLeft || 52 };
      const all = o.series.flatMap((s) => s.values);
      let min = Math.min(...all), max = Math.max(...all);
      if (o.zero) min = Math.min(0, min);
      const head = (max - min) * 0.08 || 1;
      const ticks = niceTicks(o.zero ? min : min - head, max + head, o.yTicks || 5);
      const y0 = ticks[0], y1 = ticks[ticks.length - 1];
      const n = o.labels.length;
      const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
      const X = (i) => pad.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
      const Y = (v) => pad.t + ih - ((v - y0) / (y1 - y0)) * ih;

      const s = svg(W, H);
      let h = `<defs>${o.series.map((se, k) => `<linearGradient id="${id}-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${se.color};stop-opacity:.28"/><stop offset="1" style="stop-color:${se.color};stop-opacity:0"/></linearGradient>`).join('')}</defs>`;
      ticks.forEach((t) => {
        h += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(t)}" y2="${Y(t)}" class="gl"/>`;
        h += `<text x="${pad.l - 10}" y="${Y(t) + 4}" text-anchor="end" class="axis">${esc(o.fmtY ? o.fmtY(t) : t)}</text>`;
      });
      const xt = Math.min(o.xTicks || 5, n);
      for (let k = 0; k < xt; k++) {
        const i = xt === 1 ? 0 : Math.round((k / (xt - 1)) * (n - 1));
        const anchor = k === 0 ? 'start' : k === xt - 1 ? 'end' : 'middle';
        h += `<text x="${X(i)}" y="${H - 6}" text-anchor="${anchor}" class="axis">${esc(o.fmtX ? o.fmtX(o.labels[i], i) : o.labels[i])}</text>`;
      }
      o.series.forEach((se, k) => {
        const pts = se.values.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`);
        if (o.area !== false && k === 0) h += `<path d="M${pts[0]} L${pts.join(' L')} L${X(n - 1)},${Y(y0)} L${X(0)},${Y(y0)} Z" style="fill:url(#${id}-${k})"/>`;
        h += `<polyline points="${pts.join(' ')}" class="series-line" style="stroke:${se.color}${se.dash ? ';stroke-dasharray:5 5' : ''}"/>`;
        if (o.markers) se.values.forEach((v, i) => { h += `<circle cx="${X(i)}" cy="${Y(v)}" r="4.5" class="marker" style="stroke:${se.color}"/>`; });
      });
      if (o.endLabel !== false) {
        const se = o.series[0], v = se.values[n - 1];
        const txt = o.fmtEnd ? o.fmtEnd(v) : (o.fmtY ? o.fmtY(v) : v);
        const tw = String(txt).length * 7.4 + 16;
        const lx = Math.min(X(n - 1) - tw / 2, W - tw - 2), ly = Math.max(Y(v) - 34, 2);
        h += `<circle cx="${X(n - 1)}" cy="${Y(v)}" r="5" class="end-dot" style="fill:${se.color}"/>`;
        h += `<g class="end-pill"><rect x="${lx}" y="${ly}" width="${tw}" height="24" rx="6"/><text x="${lx + tw / 2}" y="${ly + 16}" text-anchor="middle">${esc(txt)}</text></g>`;
      }
      h += `<g class="hover" style="display:none"><line class="crosshair" y1="${pad.t}" y2="${pad.t + ih}"/>${o.series.map((se) => `<circle r="5" class="hover-dot" style="fill:${se.color}"/>`).join('')}</g>`;
      h += `<rect class="hit" x="${pad.l}" y="${pad.t}" width="${iw}" height="${ih}" fill="transparent"/>`;
      s.innerHTML = h;
      el.replaceChildren(s);

      const hover = s.querySelector('.hover'), cross = hover.querySelector('line'), dots = hover.querySelectorAll('circle');
      const hit = s.querySelector('.hit');
      const move = (ev) => {
        const rect = s.getBoundingClientRect();
        const px = ev.clientX - rect.left;
        const i = Math.max(0, Math.min(n - 1, Math.round(((px - pad.l) / iw) * (n - 1))));
        hover.style.display = '';
        cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i));
        o.series.forEach((se, k) => { dots[k].setAttribute('cx', X(i)); dots[k].setAttribute('cy', Y(se.values[i])); });
        const rows = o.series.map((se) => `<div class="tip-row"><i style="background:${se.color}"></i><b>${esc(o.fmtTipVal ? o.fmtTipVal(se.values[i]) : (o.fmtY ? o.fmtY(se.values[i]) : se.values[i]))}</b><span>${esc(se.name)}</span></div>`).join('');
        tip.show(ev.clientX, ev.clientY, `<div class="tip-title">${esc(o.fmtTip ? o.fmtTip(o.labels[i]) : o.labels[i])}</div>${rows}`);
      };
      hit.addEventListener('pointermove', move);
      hit.addEventListener('pointerleave', () => { hover.style.display = 'none'; tip.hide(); });
    });
  }

  /* ---------- Sparkline (static, decorative-plus-trend) ---------- */
  function spark(el, values, o = {}) {
    const W = 120, H = o.height || 40;
    const min = Math.min(...values), max = Math.max(...values);
    const X = (i) => (i / (values.length - 1)) * W;
    const Y = (v) => 3 + (H - 6) * (1 - (v - min) / (max - min || 1));
    const pts = values.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
    const id = 'sp' + (++uid);
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="spark" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${o.color};stop-opacity:.25"/><stop offset="1" style="stop-color:${o.color};stop-opacity:0"/></linearGradient></defs>
      ${o.area === false ? '' : `<polygon points="0,${H} ${pts} ${W},${H}" style="fill:url(#${id})"/>`}
      <polyline points="${pts}" style="stroke:${o.color}" vector-effect="non-scaling-stroke"/></svg>`;
  }

  /* ---------- Donut ---------- */
  function donut(el, items, o = {}) {
    const S = o.size || 200, R = S / 2, r = R * (o.hole || 0.64);
    const total = items.reduce((a, b) => a + b.value, 0);
    const arc = (a0, a1) => {
      const p = (a, rad) => [R + rad * Math.sin(a), R - rad * Math.cos(a)];
      const large = a1 - a0 > Math.PI ? 1 : 0;
      const [x0, y0] = p(a0, R - 2), [x1, y1] = p(a1, R - 2), [x2, y2] = p(a1, r), [x3, y3] = p(a0, r);
      return `M${x0},${y0} A${R - 2},${R - 2} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 ${large} 0 ${x3},${y3} Z`;
    };
    let a = 0;
    const paths = items.map((it, i) => {
      const a1 = a + (it.value / total) * Math.PI * 2;
      const d = arc(a, a1); a = a1;
      return `<path d="${d}" class="seg" data-i="${i}" tabindex="0" style="fill:${it.color}"/>`;
    }).join('');
    el.classList.add('donut');
    el.innerHTML = `<svg viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" role="img" aria-label="${esc(o.aria || 'Donut chart')}">${paths}</svg>
      ${o.center ? `<div class="donut-center"><small>${esc(o.center.top || '')}</small><strong>${esc(o.center.value)}</strong><span>${esc(o.center.label || '')}</span></div>` : ''}`;
    el.querySelectorAll('.seg').forEach((p) => {
      const it = items[+p.dataset.i];
      const show = (ev) => {
        const rect = p.getBoundingClientRect();
        const cx = ev.clientX || rect.left + rect.width / 2, cy = ev.clientY || rect.top;
        tip.show(cx, cy, `<div class="tip-title">${esc(it.label)}</div><div class="tip-row"><i style="background:${it.color}"></i><b>${esc(o.fmt ? o.fmt(it.value) : it.value)}</b><span>${((it.value / total) * 100).toFixed(1)}%</span></div>`);
      };
      p.addEventListener('pointermove', show); p.addEventListener('focus', show);
      p.addEventListener('pointerleave', () => tip.hide()); p.addEventListener('blur', () => tip.hide());
    });
  }

  /* ---------- Vertical bars (optional target ticks) ---------- */
  function bars(el, o) {
    el.classList.add('chart');
    mount(el, (W) => {
      const H = o.height || 260;
      const pad = { t: 16, r: 8, b: 28, l: o.padLeft || 52 };
      const max = Math.max(...o.values, ...(o.targets || []));
      const ticks = niceTicks(0, max * 1.05, o.yTicks || 5);
      const top = ticks[ticks.length - 1];
      const n = o.values.length, iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
      const band = iw / n, bw = Math.max(6, Math.min(36, band * 0.56));
      const Y = (v) => pad.t + ih - (v / top) * ih;
      let h = '';
      ticks.forEach((t) => {
        h += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(t)}" y2="${Y(t)}" class="${t === 0 ? 'baseline' : 'gl'}"/>`;
        h += `<text x="${pad.l - 10}" y="${Y(t) + 4}" text-anchor="end" class="axis">${esc(o.fmtY ? o.fmtY(t) : t)}</text>`;
      });
      o.values.forEach((v, i) => {
        const cx = pad.l + band * i + band / 2, x = cx - bw / 2, y = Y(v), bh = Math.max(0, Y(0) - y), rr = Math.min(4, bh);
        const d = `M${x},${Y(0)} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + bw - rr} Q${x + bw},${y} ${x + bw},${y + rr} V${Y(0)} Z`;
        const color = (o.colorAt && o.colorAt(i)) || o.color;
        h += `<g class="bar" data-i="${i}" tabindex="0"><rect x="${pad.l + band * i}" y="${pad.t}" width="${band}" height="${ih}" fill="transparent"/><path d="${d}" style="fill:${color}"/>`;
        if (o.targets) { const ty = Y(o.targets[i]); h += `<line x1="${x - 4}" x2="${x + bw + 4}" y1="${ty}" y2="${ty}" class="target-tick"/>`; }
        h += `</g>`;
        h += `<text x="${cx}" y="${H - 6}" text-anchor="middle" class="axis">${esc(o.labels[i])}</text>`;
      });
      const s = svg(W, H); s.innerHTML = h; el.replaceChildren(s);
      s.querySelectorAll('.bar').forEach((g) => {
        const i = +g.dataset.i;
        const show = (ev) => {
          const r = g.getBoundingClientRect();
          let body = `<div class="tip-row"><i style="background:${(o.colorAt && o.colorAt(i)) || o.color}"></i><b>${esc(o.fmtTip ? o.fmtTip(o.values[i]) : o.values[i])}</b><span>${esc(o.seriesName || '')}</span></div>`;
          if (o.targets) body += `<div class="tip-row"><i class="tick"></i><b>${esc(o.fmtTip ? o.fmtTip(o.targets[i]) : o.targets[i])}</b><span>Target</span></div>`;
          tip.show(ev.clientX || r.left + r.width / 2, ev.clientY || r.top, `<div class="tip-title">${esc(o.tipLabel ? o.tipLabel(i) : o.labels[i])}</div>${body}`);
        };
        g.addEventListener('pointermove', show); g.addEventListener('focus', show);
        g.addEventListener('pointerleave', () => tip.hide()); g.addEventListener('blur', () => tip.hide());
      });
    });
  }

  /* ---------- Semi-circular gauge ---------- */
  function gauge(el, pct, o = {}) {
    const W = 220, H = 124, R = 96, cx = 110, cy = 112, sw = 14;
    const p = Math.max(0, Math.min(1, pct));
    const pt = (t) => [cx - R * Math.cos(Math.PI * t), cy - R * Math.sin(Math.PI * t)];
    const [ex, ey] = pt(p);
    el.classList.add('gauge');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || Math.round(p * 100) + '%')}">
      <path d="M${cx - R},${cy} A${R},${R} 0 0 1 ${cx + R},${cy}" class="gauge-track" stroke-width="${sw}"/>
      <path d="M${cx - R},${cy} A${R},${R} 0 0 1 ${ex.toFixed(2)},${ey.toFixed(2)}" class="gauge-val" stroke-width="${sw}" style="stroke:${o.color || 'var(--series-1)'}"/>
    </svg><div class="gauge-text"><strong>${esc(o.value || '')}</strong><span>${esc(o.sub || '')}</span></div>`;
  }

  window.Charts = { line, spark, donut, bars, gauge, tip, esc };
})();

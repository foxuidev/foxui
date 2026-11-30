// Grafik (WDS «Grafiklar», 13.10): faqat ma'lumot API'si — ichidagi <table class="fx-chart__data"> manba; chizish, oʻqlar,
// tooltip, klaviatura, «Jadval» koʻrinishi va holatlar shu yerda. Mahsulot SVG yozmaydi va HEX tanlamaydi — rol kalitini beradi.
// Ulanish: <figure class="fx-chart" data-fx-chart data-type="bar|hbar|line|spark|donut|share|gauge|heatmap" [data-roles="ink,brand"]
//   [data-stacked] [data-area="false"] [data-unit="mln soʻm"] [data-height="220"]> <figcaption>…</figcaption> <table class="fx-chart__data">…
// Kengaytma (4-toʻlqin): data-type="area" (koʻp seriyali; data-stacked — ustma-ust, data-stacked="percent" — 100 %), data-type="funnel"
//   (voronka: bosqichlar va oʻtish foizi, eng katta yoʻqotish yozuv bilan), data-ref="100:Reja; 60:Minimum" (punktir maqsad/chegara chiziqlari,
//   yorligʻi oʻng chetda), <td data-note="Aksiya boshlandi"> (bitta izoh + ingichka chiziq), data-legend="interactive" (legenda bandi — tugma,
//   aria-pressed, seriyani yashiradi), data-hidden="Seriya,…" (tashqaridan: fx-legend, fx-stat tanlovi) → «fx-chart-toggle» hodisasi.
// 5-toʻlqin: radar (4.121), scatter — <td>X</td><td>Y</td>[<td>hajm</td>] (4.118), combo — ikki panel, umumiy X, data-unit2 (4.120),
//   treemap — ≤ data-max (8) katak + «Boshqa» (4.122), waterfall — <tr data-total> jami (4.123), sankey — <th>manba</th><td>maqsad</td><td>qiymat</td>
//   (4.123), bullet — fakt, reja, zonalar (4.124); data-brush[="12"] — line/area/bar ostida mini-grafik va oraliq tanlagich (4.127) → «fx-chart-brush».
// Jadval: thead — 1-ustun toifa nomi, qolganlari seriya nomlari; tbody — <th>toifa</th><td>qiymat</td>…; nuqtaga urgʻu: <td data-role="accent">.
const NS = 'http://www.w3.org/2000/svg';
const ROLE = { 1: 'ink', 2: 'brand', 3: 'accent', r: 'risk', x: 'context', ink: 'ink', brand: 'brand', accent: 'accent', risk: 'risk', context: 'context' };
const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) if (v != null) e.setAttribute(k, v); p?.append(e); return e; };
// X yorliği öz katagiga siğmasa — «…» bilan qisqaradi (töliq nom <title>da); qöşni yorliq ustiga çiqmaydi (Fable ko'rigi 22.11)
const sigdir = (t, max) => { try { if (!t.isConnected || t.getComputedTextLength() <= max) return t; const full = t.textContent; let k = full.length; while (k > 1 && t.getComputedTextLength() > max) t.textContent = full.slice(0, --k).trimEnd() + '…'; el('title', {}, t).textContent = full; } catch {} return t; };
const num = s => { const t = String(s ?? '').replace(/[\s  ]/g, '').replace('−', '-').replace(',', '.'); const v = parseFloat(t); return Number.isFinite(v) ? v : null; };
const fmt = v => { if (v == null) return '—'; const a = Math.abs(v), s = v < 0 ? '−' : ''; const r = a >= 100 ? Math.round(a) : Math.round(a * 10) / 10; return s + String(r).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
const nice = (max) => { if (max <= 0) return 1; const e = 10 ** Math.floor(Math.log10(max / 4)); const f = max / 4 / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };

function read(root) {
  const t = root.querySelector('.fx-chart__data');
  if (!t) return { cats: [], series: [] };
  const head = [...(t.tHead?.rows[0]?.cells ?? [])].slice(1).map(c => c.textContent.trim());
  const rows = [...(t.tBodies[0]?.rows ?? [])];
  const cats = rows.map(r => r.cells[0].textContent.trim());
  const roles = (root.dataset.roles || '').split(',').map(s => ROLE[s.trim()]).filter(Boolean);
  const def = head.length === 1 ? ['brand'] : ['ink', 'brand', 'accent', 'context'];
  const series = head.map((name, j) => ({
    name, role: roles[j] || def[j % def.length],
    values: rows.map(r => { const c = r.cells[j + 1]; return c ? num(c.dataset.value ?? c.textContent) : null; }),
    roles: rows.map(r => ROLE[r.cells[j + 1]?.dataset.role] || null),
  }));
  return { cats, series, extra: rows.map(r => [...r.cells].slice(1).map(c => c.dataset)) };
}

export function chart(root) {
  // qayta ulaşga qarşi (Olim/Oqil 09.11: ClientRouter'da bir nechta astro:page-load tinglovçisi toğridan-toğri chart(el) çaqirsa — ikki plot, ikki «Jadval»).
  // fx-init bilan bir xil belgi: data-fx-ready="… chart"
  const tayyor = (root.dataset.fxReady || '').split(' ');
  if (tayyor.includes('chart')) return;
  root.dataset.fxReady = [...tayyor.filter(Boolean), 'chart'].join(' ');
  const type = root.dataset.type || 'bar';
  const table = root.querySelector('.fx-chart__data');
  const head = root.querySelector('figcaption') || root;
  // «Jadval» koʻrinishi (WDS r181): grafik ↔ jadval; jadval doim ekran oʻquvchida bor
  const plot = Object.assign(document.createElement('div'), { className: 'fx-chart__plot' });
  const tip = Object.assign(document.createElement('div'), { className: 'fx-chart__tip', hidden: true });
  tip.setAttribute('role', 'status');
  plot.append(tip);
  table?.before(plot);
  table?.classList.add('fx-sr-only');
  if (table && !root.hasAttribute('data-no-table')) {
    const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-chart__toggle', textContent: 'Jadval' });
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on)); btn.textContent = on ? 'Grafik' : 'Jadval';
      table.classList.toggle('fx-sr-only', !on); plot.hidden = on; legend.hidden = on; if (brush) brush.hidden = on;
    });
    (head === root ? root : head).append(btn);
  }
  const legend = Object.assign(document.createElement('ul'), { className: 'fx-chart__legend' });
  plot.after(legend);
  // zoom / brush (4.127): mini-grafik + ikki tutqichli oraliq (role=slider) — asosiy grafik faqat tanlangan oraliqni chizadi
  const brush = root.hasAttribute('data-brush') && ['line', 'area', 'bar'].includes(type) ? document.createElement('div') : null;
  let view = null;

  let data = read(root), active = -1, first = true;
  const unit = root.dataset.unit || '';
  const H = Number(root.dataset.height) || (type === 'spark' ? 40 : 220);
  const hiddenSet = () => new Set((root.dataset.hidden || '').split(',').map(x => x.trim()).filter(Boolean));
  const refs = () => (root.dataset.ref || '').split(';').map(x => { const [v, ...l] = x.split(':'); return { v: num(v), label: l.join(':').trim() }; }).filter(r => r.v != null);
  let legFocus = -1;

  const showTip = (i, x, y, rows) => {
    if (i < 0) { tip.hidden = true; return; }
    tip.replaceChildren(...rows.map(([v, name, role]) => { const r = document.createElement('div'); r.className = 'fx-chart__tip-row'; r.dataset.role = role; r.innerHTML = '<b></b><span></span>'; r.firstChild.textContent = typeof v === 'string' ? v : fmt(v) + (unit ? ` ${unit}` : ''); r.lastChild.textContent = name; return r; }));
    tip.hidden = false;
    const pw = plot.clientWidth, tw = tip.offsetWidth;
    tip.style.left = `${Math.min(Math.max(x - tw / 2, 0), pw - tw)}px`;
    tip.style.top = `${Math.max(y - tip.offsetHeight - 8, 0)}px`;
  };
  const setActive = (svg, i, pos) => {
    active = i;
    svg.toggleAttribute('data-active', i >= 0);
    for (const m of svg.querySelectorAll('[data-i]')) m.toggleAttribute('data-on', Number(m.dataset.i) === i);
    if (i < 0) return showTip(-1);
    const { x, y, rows } = pos(i);
    showTip(i, x, y, rows);
  };
  const interact = (svg, n, pos, pick) => {
    svg.setAttribute('tabindex', '0');
    svg.addEventListener('pointermove', e => { const r = svg.getBoundingClientRect(); const i = pick(e.clientX - r.left, e.clientY - r.top); if (i !== active) setActive(svg, i, pos); });
    svg.addEventListener('pointerleave', () => setActive(svg, -1, pos));
    svg.addEventListener('blur', () => setActive(svg, -1, pos));
    svg.addEventListener('keydown', e => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k) { e.preventDefault(); setActive(svg, (active < 0 ? (k > 0 ? 0 : n - 1) : (active + k + n) % n), pos); }
      else if (e.key === 'Home') { e.preventDefault(); setActive(svg, 0, pos); }
      else if (e.key === 'End') { e.preventDefault(); setActive(svg, n - 1, pos); }
      else if (e.key === 'Escape') setActive(svg, -1, pos);
    });
  };

  function render() {
    const W = Math.max(plot.clientWidth, 120);
    for (const c of [...plot.children]) if (c !== tip) c.remove();
    legend.replaceChildren();
    if (brush) paintBrush(W);
    const dat = view ? { cats: data.cats.slice(view[0], view[1] + 1), series: data.series.map(s => ({ ...s, values: s.values.slice(view[0], view[1] + 1), roles: s.roles.slice(view[0], view[1] + 1) })), extra: data.extra?.slice(view[0], view[1] + 1) } : data;
    const { cats } = dat;
    const hid = hiddenSet(), all = dat.series;
    const NOLEG = ['scatter', 'treemap', 'waterfall', 'sankey', 'bullet'];
    let series = NOLEG.includes(type) ? all : all.filter(s => !hid.has(s.name));
    if (!series.length) series = all.slice(0, 1);
    const n = cats.length;
    if (!n || !series.length) {
      const e = Object.assign(document.createElement('p'), { className: 'fx-chart__empty', textContent: root.dataset.empty || 'Ma\'lumot yöq' });
      plot.append(e); return;
    }
    // legenda: 2+ seriyada (WDS r181)
    // interaktiv legenda (4.126): band — tugma (aria-pressed); oʻchirilgan seriya xira va chizilgan, oxirgi koʻrinadigan seriya oʻchmaydi
    const live = root.dataset.legend === 'interactive' && !['donut', 'share', 'gauge', 'heatmap', 'funnel', ...NOLEG].includes(type);
    const legSeries = live ? all : series;
    const legItems = type === 'donut' || type === 'share' ? cats.map((c, i) => [c, series[0].roles[i] || ['ink', 'brand', 'accent', 'context'][i % 4], series[0].values[i]]) : legSeries.length > 1 && type !== 'funnel' && !NOLEG.includes(type) ? legSeries.map(s => [s.name, type === 'radar' && s.role === 'accent' && !root.dataset.roles ? 'context' : s.role]) : [];
    if (live) legend.setAttribute('aria-label', 'Seriyalarni koʻrsatish'); else legend.removeAttribute('aria-label');
    legItems.forEach(([name, role, v], k) => {
      const li = document.createElement('li'); li.dataset.role = role;
      if (live) {
        const b = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-chart__legend-btn', textContent: name });
        b.setAttribute('aria-pressed', String(!hid.has(name))); li.toggleAttribute('data-off', hid.has(name));
        b.addEventListener('click', () => {
          const h = hiddenSet(), on = h.has(name);
          if (!on && all.filter(s => !h.has(s.name)).length <= 1) return;
          if (on) h.delete(name); else h.add(name);
          legFocus = k; root.dataset.hidden = [...h].join(',');
          root.dispatchEvent(new CustomEvent('fx-chart-toggle', { bubbles: true, detail: { name, hidden: !on } }));
        });
        li.append(b);
      } else li.textContent = name;
      if (v != null && (type === 'donut' || type === 'share')) { const b = document.createElement('b'); b.textContent = fmt(v); li.append(b); }
      legend.append(li);
    });
    if (legFocus >= 0) { legend.querySelectorAll('button')[legFocus]?.focus(); legFocus = -1; }

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': `${root.querySelector('figcaption')?.textContent.trim() || 'Grafik'}: ${series.map(s => `${s.name} — ${s.values.map(fmt).join(', ')}`).join('; ')}` });
    if (first) svg.classList.add('fx-chart--enter');
    plot.prepend(svg);
    const summary = i => series.map(s => [s.values[i], `${s.name} · ${cats[i]}`, s.roles[i] || s.role]);

    if (type === 'donut') {
      // ≤ 4 boʻlak (WDS); markazda jami
      const vals = series[0].values.map(v => Math.max(v ?? 0, 0)), total = vals.reduce((a, b) => a + b, 0) || 1;
      const R = Math.min(W, H) / 2 - 4, r = R * 0.62, cx = W / 2, cy = H / 2;
      let a0 = -Math.PI / 2;
      const gap = vals.length > 1 ? 0.02 : 0;
      vals.forEach((v, i) => {
        const a1 = a0 + (v / total) * Math.PI * 2;
        const s = a0 + gap, e = Math.max(a1 - gap, s + 0.001), big = e - s > Math.PI ? 1 : 0;
        const P = (rad, ang) => `${cx + rad * Math.cos(ang)} ${cy + rad * Math.sin(ang)}`;
        el('path', { d: `M${P(R, s)}A${R} ${R} 0 ${big} 1 ${P(R, e)}L${P(r, e)}A${r} ${r} 0 ${big} 0 ${P(r, s)}Z`, class: 'fx-chart__mark', 'data-role': series[0].roles[i] || ['ink', 'brand', 'accent', 'context'][i % 4], 'data-i': i }, svg);
        a0 = a1;
      });
      el('text', { x: cx, y: cy, class: 'fx-chart__total', 'dominant-baseline': 'central', 'text-anchor': 'middle' }, svg).textContent = root.dataset.center ?? fmt(total);
      const angles = []; let acc = -Math.PI / 2; vals.forEach(v => { angles.push([acc, acc + (v / total) * Math.PI * 2]); acc += (v / total) * Math.PI * 2; });
      interact(svg, n, i => { const m = (angles[i][0] + angles[i][1]) / 2; return { x: cx + R * Math.cos(m), y: cy + R * Math.sin(m), rows: [[vals[i], `${cats[i]} · ${Math.round(vals[i] / total * 100)}%`, series[0].roles[i] || ['ink', 'brand', 'accent', 'context'][i % 4]]] }; },
        (x, y) => { const d = Math.hypot(x - cx, y - cy); if (d < r || d > R) return -1; let a = Math.atan2(y - cy, x - cx); if (a < -Math.PI / 2) a += Math.PI * 2; return angles.findIndex(([s, e]) => a >= s && a < e); });
      return;
    }
    if (type === 'share') {
      // tartibli ulushlar — bitta 8 px boʻlakli chiziq (WDS r180)
      const vals = series[0].values.map(v => Math.max(v ?? 0, 0)), total = vals.reduce((a, b) => a + b, 0) || 1;
      svg.setAttribute('height', 8); svg.setAttribute('viewBox', `0 0 ${W} 8`);
      let x = 0; const gap = 2, rects = [];
      vals.forEach((v, i) => { const w = Math.max(v / total * (W - gap * (n - 1)), 0); rects.push([x, w]); el('rect', { x, y: 0, width: w, height: 8, rx: 2, class: 'fx-chart__mark', 'data-role': series[0].roles[i] || ['ink', 'brand', 'accent', 'context'][i % 4], 'data-i': i }, svg); x += w + gap; });
      interact(svg, n, i => ({ x: rects[i][0] + rects[i][1] / 2, y: 0, rows: [[vals[i], `${cats[i]} · ${Math.round(vals[i] / total * 100)}%`, series[0].roles[i] || 'ink']] }), px => rects.findIndex(([x0, w]) => px >= x0 && px <= x0 + w + gap));
      return;
    }
    if (type === 'gauge') {
      // chiziqli oʻlchagich (WDS 11.10): qiymat / maksimum (2-ustun yoki data-max), maqsad — data-target
      svg.remove(); legend.replaceChildren();
      const max = num(root.dataset.max) ?? 100, target = num(root.dataset.target);
      const box = document.createElement('div'); box.className = 'fx-chart__gauges';
      cats.forEach((c, i) => {
        const v = series[0].values[i] ?? 0, m = series[1]?.values[i] ?? max, p = Math.max(0, Math.min(100, v / m * 100));
        const g = document.createElement('div'); g.className = 'fx-chart__gauge';
        g.innerHTML = '<span class="fx-chart__gauge-name"></span><span class="fx-chart__gauge-value"></span><span class="fx-chart__gauge-bar"><i></i></span>';
        g.children[0].textContent = c; g.children[1].textContent = fmt(v) + (unit ? ` ${unit}` : '');
        g.children[2].firstChild.style.inlineSize = `${p}%`; g.children[2].firstChild.dataset.role = series[0].roles[i] || series[0].role;
        if (target != null) { const t = document.createElement('b'); t.style.insetInlineStart = `${Math.min(100, target / m * 100)}%`; t.title = `Maqsad: ${fmt(target)}`; g.children[2].append(t); }
        box.append(g);
      });
      plot.prepend(box); return;
    }
    if (type === 'heatmap') {
      // ketma-ket shkala: bitta tus, eng kichigi — kulrang (WDS r91)
      svg.remove(); legend.replaceChildren();
      const all = series.flatMap(s => s.values).filter(v => v != null), lo = Math.min(...all), hi = Math.max(...all);
      const grid = document.createElement('div'); grid.className = 'fx-chart__heat'; grid.style.setProperty('--_cols', series.length);
      grid.append(document.createElement('span'), ...series.map(s => Object.assign(document.createElement('span'), { className: 'fx-chart__heat-h fx-chart__heat-col', textContent: s.name })));
      cats.forEach((c, i) => { grid.append(Object.assign(document.createElement('span'), { className: 'fx-chart__heat-h', textContent: c })); for (const s of series) { const v = s.values[i]; const cell = document.createElement('span'); cell.className = 'fx-chart__heat-cell'; const st = v == null || hi === lo ? 0 : Math.round((v - lo) / (hi - lo) * 4); cell.dataset.step = st; cell.title = `${c} · ${s.name}: ${fmt(v)}`; cell.textContent = fmt(v); grid.append(cell); } });
      plot.prepend(grid); return;
    }

    if (type === 'funnel') {
      // voronka (4.117): kamayib boruvchi markazlashgan ustunlar, oraliqda oʻtish foizi; eng katta yoʻqotish — bitta, soʻz bilan (rang yolgʻiz emas)
      const vals = series[0].values.map(v => Math.max(v ?? 0, 0)), max = Math.max(...vals) || 1, rowH = 32, gapH = 24;
      const Hf = n * rowH + (n - 1) * gapH;
      svg.setAttribute('height', Hf); svg.setAttribute('viewBox', `0 0 ${W} ${Hf}`);
      const labW = Math.min(Math.max(...cats.map(c => c.length)) * 7 + 16, W * 0.3), valW = Math.min(Math.max(...vals.map(v => (fmt(v) + unit).length)) * 7 + 64, W * 0.3);
      const x0 = labW, pw = Math.max(W - labW - valW, 40), cx = x0 + pw / 2;
      const conv = vals.slice(1).map((v, i) => vals[i] ? v / vals[i] : 0), worst = conv.length ? conv.indexOf(Math.min(...conv)) : -1;
      vals.forEach((v, i) => {
        const y = i * (rowH + gapH), w = Math.max(v / max * pw, 4);
        el('rect', { x: cx - w / 2, y, width: w, height: rowH, rx: 4, class: 'fx-chart__mark fx-chart__bar', 'data-role': series[0].roles[i] || series[0].role, 'data-i': i, style: `transform-origin: ${cx}px 0` }, svg);
        el('text', { x: labW - 12, y: y + rowH / 2, 'text-anchor': 'end', 'dominant-baseline': 'central', class: 'fx-chart__cat' }, svg).textContent = cats[i];
        const t = el('text', { x: x0 + pw + 12, y: y + rowH / 2, 'dominant-baseline': 'central', class: 'fx-chart__fval' }, svg);
        t.textContent = fmt(v) + (unit ? ` ${unit}` : '');
        if (i) el('tspan', { class: 'fx-chart__fpct', dx: 6 }, t).textContent = `${fmt(v / (vals[0] || 1) * 100)} %`;
        if (i < n - 1) {
          const c = el('text', { x: cx, y: y + rowH + gapH / 2, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'fx-chart__conv', 'data-max': i === worst && n > 2 ? '' : null }, svg);
          c.textContent = `↓ ${fmt(conv[i] * 100)} %` + (i === worst && n > 2 ? ' · eng katta yöqotiş' : '');
        }
      });
      interact(svg, n, i => ({ x: cx, y: i * (rowH + gapH), rows: [[vals[i], `${cats[i]} · ${fmt(vals[i] / (vals[0] || 1) * 100)} %`, series[0].roles[i] || series[0].role]] }),
        (x, y) => { const i = Math.floor(y / (rowH + gapH)); return i >= 0 && i < n ? i : -1; });
      first = false; return;
    }

    // ---------- 5-toʻlqin: radar, nuqtali/pufakli, kombinatsiya, treemap, sharshara, sankey, bullet ----------
    const sizeTo = h => { svg.setAttribute('height', h); svg.setAttribute('viewBox', `0 0 ${W} ${h}`); };
    const tickW = (lo, hi, suf = '') => { const st = nice(hi - lo || Math.abs(hi) || 1); let m = 1; for (let t = Math.floor(lo / st) * st; t <= Math.ceil(hi / st) * st + st / 2; t += st) m = Math.max(m, (fmt(t) + suf).length); return m * 7 + 12; };
    // gorizontal toʻr + chap yorliqlar; [past, tepa] chegaralari yaxlitlanadi; y(v) qaytaradi
    const axisY = (lo, hi, top, bottom, left, right, suf = '') => {
      const st = nice(hi - lo || Math.abs(hi) || 1), t1 = Math.ceil(hi / st) * st, b1 = Math.floor(lo / st) * st, g = el('g', { class: 'fx-chart__grid' }, svg);
      const sy = v => bottom - ((v - b1) / ((t1 - b1) || 1)) * (bottom - top);
      for (let t = b1; t <= t1 + st / 2; t += st) { el('line', { x1: left, x2: right, y1: sy(t), y2: sy(t), 'data-zero': Math.abs(t) < st / 1e6 ? '' : null }, g); el('text', { x: left - 8, y: sy(t), 'text-anchor': 'end', 'dominant-baseline': 'central' }, g).textContent = fmt(t) + suf; }
      return sy;
    };
    const xLabels = (left, slotW, y) => { const every = Math.ceil(n / 7); cats.forEach((c, i) => { if (i % every) return; const t = el('text', { x: left + slotW * i + slotW / 2, y, 'text-anchor': 'middle', class: 'fx-chart__cat' }, svg); t.textContent = c; sigdir(t, slotW * every - 4); }); };
    const withUnit = (v, u = unit) => fmt(v) + (u ? ` ${u}` : '');
    const title = root.querySelector('figcaption')?.textContent.trim() || 'Grafik';

    if (type === 'radar') {
      // radar (4.121): koʻp mezonli profil (≥ 3 oʻq); ≤ 3 seriya; aksent chiziqqa berilmaydi — standartda kontekst
      const Hr = Number(root.dataset.height) || 300; sizeTo(Hr);
      const cx = W / 2, cy = Hr / 2, R = Math.max(Math.min(W / 2 - Math.max(...cats.map(c => c.length)) * 7 - 20, Hr / 2 - 22), 40);
      const vmax = num(root.dataset.max) ?? (() => { const m = Math.max(...series.flatMap(s => s.values).filter(v => v != null), 1), st = nice(m); return Math.ceil(m / st) * st; })();
      const ang = i => -Math.PI / 2 + (i / n) * Math.PI * 2;
      const pt = (i, v) => { const r = R * Math.min(Math.max(v ?? 0, 0) / vmax, 1.05); return [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))]; };
      const g = el('g', { class: 'fx-chart__grid' }, svg);
      for (let k = 1; k <= 4; k++) el('polygon', { points: cats.map((_, i) => pt(i, vmax * k / 4).join(',')).join(' ') }, g);
      for (const k of [2, 4]) el('text', { x: cx + 4, y: cy - R * k / 4 + 2, 'dominant-baseline': 'hanging' }, g).textContent = fmt(vmax * k / 4);
      cats.forEach((c, i) => {
        const [x, y] = pt(i, vmax), ca = Math.cos(ang(i));
        el('line', { x1: cx, y1: cy, x2: x, y2: y, class: 'fx-chart__spoke' }, g);
        el('text', { x: cx + (R + 10) * ca, y: cy + (R + 10) * Math.sin(ang(i)), 'text-anchor': Math.abs(ca) < 0.2 ? 'middle' : ca > 0 ? 'start' : 'end', 'dominant-baseline': 'central', class: 'fx-chart__cat' }, svg).textContent = c;
      });
      const rr = s => s.role === 'accent' && !root.dataset.roles ? 'context' : s.role;
      series.forEach(s => {
        const d = 'M' + cats.map((_, i) => pt(i, s.values[i]).join(' ')).join('L') + 'Z';
        el('path', { d, class: 'fx-chart__band', 'data-role': rr(s) }, svg);
        el('path', { d, class: 'fx-chart__line', 'data-role': rr(s), 'data-dash': rr(s) === 'context' && series.length > 1 ? '' : null, pathLength: 1 }, svg);
        s.values.forEach((v, i) => { const [x, y] = pt(i, v); el('circle', { cx: x, cy: y, r: 4, class: 'fx-chart__dot', 'data-role': s.roles[i] || rr(s), 'data-i': i }, svg); });
      });
      interact(svg, n, i => { const [x, y] = pt(i, Math.max(...series.map(s => s.values[i] ?? 0))); return { x, y, rows: series.map(s => [s.values[i], `${s.name} · ${cats[i]}`, rr(s)]) }; },
        (x, y) => { if (Math.hypot(x - cx, y - cy) > R + 28) return -1; let a = Math.atan2(y - cy, x - cx) + Math.PI / 2; if (a < 0) a += Math.PI * 2; return Math.round(a / (Math.PI * 2) * n) % n; });
      first = false; return;
    }

    if (type === 'scatter') {
      // nuqtali / pufakli (4.118): <th>nom</th><td>X</td><td>Y</td>[<td>hajm</td>] — sarlavhalar oʻq nomlari; urgʻu — <td data-role="accent">
      const [sx, sy, sz] = all;
      const pts = cats.map((c, i) => ({ c, x: sx?.values[i], y: sy?.values[i], z: sz?.values[i], role: all.map(s => s.roles[i]).find(Boolean) || 'ink' })).filter(p => p.x != null && p.y != null);
      if (!pts.length) { svg.remove(); plot.append(Object.assign(document.createElement('p'), { className: 'fx-chart__empty', textContent: root.dataset.empty || 'Ma\'lumot yöq' })); return; }
      const Hs = Number(root.dataset.height) || 280; sizeTo(Hs);
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y), zmax = Math.max(...pts.map(p => p.z ?? 0), 1);
      const ext = (lo, hi) => { const st = nice(hi - lo || Math.abs(hi) || 1); return [Math.floor(lo / st) * st, Math.ceil(hi / st) * st, st]; };
      const [x0, x1, xst] = ext(Math.min(...xs), Math.max(...xs)), [y0, y1] = ext(Math.min(...ys), Math.max(...ys));
      const pad = { l: tickW(y0, y1), r: sz ? 26 : 18, t: 22, b: 42 };
      const Y = axisY(y0, y1, pad.t, Hs - pad.b, pad.l, W - pad.r);
      const X = v => pad.l + (v - x0) / ((x1 - x0) || 1) * (W - pad.l - pad.r);
      for (let t = x0; t <= x1 + xst / 2; t += xst) el('text', { x: X(t), y: Hs - pad.b + 16, 'text-anchor': 'middle', class: 'fx-chart__cat' }, svg).textContent = fmt(t);
      el('text', { x: W - pad.r, y: Hs - 4, 'text-anchor': 'end', class: 'fx-chart__axis-title' }, svg).textContent = `${sx.name} →`;
      el('text', { x: 0, y: 10, class: 'fx-chart__axis-title' }, svg).textContent = `↑ ${sy.name}`;
      const rad = p => sz ? 4 + 18 * Math.sqrt(Math.max(p.z ?? 0, 0) / zmax) : 5;
      const order = [...pts].sort((a, b) => a.x - b.x);
      [...order.keys()].sort((a, b) => rad(order[b]) - rad(order[a])).forEach(k => {
        const p = order[k];
        el('circle', { cx: X(p.x), cy: Y(p.y), r: rad(p), class: 'fx-chart__mark fx-chart__pt', 'data-role': p.role, 'data-i': k }, svg);
        if (p.role !== 'ink') el('text', { x: X(p.x) + rad(p) + 6, y: Y(p.y), 'dominant-baseline': 'central', class: 'fx-chart__pt-label' }, svg).textContent = p.c;
      });
      const desc = p => `${sx.name}: ${fmt(p.x)} · ${sy.name}: ${fmt(p.y)}${sz ? ` · ${sz.name}: ${fmt(p.z)}` : ''}`;
      svg.setAttribute('aria-label', `${title}: ${order.map(p => `${p.c} — ${desc(p)}`).join('; ')}`);
      interact(svg, order.length, k => ({ x: X(order[k].x), y: Y(order[k].y) - rad(order[k]), rows: [[order[k].c, desc(order[k]), order[k].role]] }),
        (x, y) => { let best = -1, bd = 28; order.forEach((p, k) => { const d = Math.hypot(X(p.x) - x, Y(p.y) - y) - rad(p); if (d < bd) { bd = d; best = k; } }); return best; });
      first = false; return;
    }

    if (type === 'combo') {
      // kombinatsiya (4.120): WDS — ikki Y oʻqi bitta panelda yoʻq; umumiy X, yuqorida chiziq (2-seriya, data-unit2), pastda ustun (1-seriya, data-unit)
      const bS = hid.has(all[0].name) && all[1] ? null : all[0], lS = all[1] && !hid.has(all[1].name) ? all[1] : null;
      const unit2 = root.dataset.unit2 || '', suf2 = unit2 === '%' ? '%' : '';
      const Hc = Number(root.dataset.height) || 300; sizeTo(Hc);
      const top = 4, bottom = Hc - 24, gapP = 30, head = 16;
      const both = bS && lS, hTop = both ? (bottom - top - gapP) * 0.42 : bottom - top;
      const ok = s => s.values.filter(v => v != null);
      const bHi = bS ? Math.max(...ok(bS), 0) : 0, lLo = lS ? Math.min(...ok(lS)) : 0, lHi = lS ? Math.max(...ok(lS)) : 0;
      const left = Math.max(bS ? tickW(0, bHi) : 0, lS ? tickW(lLo, lHi, suf2) : 0), pw = W - left - 8, slotW = pw / n, cxs = i => left + slotW * i + slotW / 2;
      let ly = null, by = null;
      if (lS) {
        const y0p = top + head, y1p = top + hTop;
        el('text', { x: 0, y: top + 8, class: 'fx-chart__axis-title' }, svg).textContent = `${lS.name}${unit2 && !suf2 ? `, ${unit2}` : suf2 ? ', %' : ''}`;
        ly = axisY(lLo, lHi, y0p, y1p, left, W - 8, suf2);
        const pts = lS.values.map((v, i) => v == null ? null : [cxs(i), ly(v)]);
        let d = '', pen = false; for (const p of pts) { if (!p) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${p[0]} ${p[1]}`; pen = true; }
        el('path', { d, class: 'fx-chart__line', 'data-role': lS.role, pathLength: 1 }, svg);
        const last = pts.findLastIndex(Boolean);
        pts.forEach((p, i) => { if (p) el('circle', { cx: p[0], cy: p[1], r: 4, class: 'fx-chart__dot', 'data-role': lS.roles[i] || lS.role, 'data-i': i, 'data-last': i === last ? '' : null }, svg); });
      }
      if (bS) {
        const y0p = (lS ? top + hTop + gapP : top) + head;
        el('text', { x: 0, y: y0p - head + 8, class: 'fx-chart__axis-title' }, svg).textContent = `${bS.name}${unit ? `, ${unit}` : ''}`;
        by = axisY(0, bHi, y0p, bottom, left, W - 8);
        const bw = Math.max(Math.min(slotW * 0.62, 24), 4), base = by(0);
        bS.values.forEach((v, i) => {
          if (v == null) return;
          const x = cxs(i) - bw / 2, y0 = Math.min(by(v), base), y1 = Math.max(by(v), base), r = Math.min(4, bw / 2, y1 - y0);
          el('path', { d: `M${x} ${y1}V${y0 + r}Q${x} ${y0} ${x + r} ${y0}H${x + bw - r}Q${x + bw} ${y0} ${x + bw} ${y0 + r}V${y1}Z`, class: 'fx-chart__mark fx-chart__bar', 'data-role': bS.roles[i] || bS.role, 'data-i': i, style: `transform-origin: 0 ${base}px` }, svg);
        });
      }
      xLabels(left, slotW, Hc - 6);
      interact(svg, n, i => ({ x: cxs(i), y: lS && lS.values[i] != null ? ly(lS.values[i]) : by && bS.values[i] != null ? by(bS.values[i]) : top,
        rows: [bS && [withUnit(bS.values[i]), `${bS.name} · ${cats[i]}`, bS.roles[i] || bS.role], lS && [withUnit(lS.values[i], unit2), `${lS.name} · ${cats[i]}`, lS.role]].filter(Boolean) }),
        x => { const i = Math.floor((x - left) / slotW); return i >= 0 && i < n ? i : -1; });
      first = false; return;
    }

    if (type === 'treemap') {
      // treemap (4.122): ierarxik ulush — maydon = qiymat (squarified); ≤ 8 katak, qolgani «Boshqa» (kontekst)
      const Ht = Number(root.dataset.height) || 280; sizeTo(Ht);
      const lim = Math.max(Number(root.dataset.max) || 8, 2);
      let items = cats.map((c, i) => ({ c, v: Math.max(series[0].values[i] ?? 0, 0), role: series[0].roles[i] })).filter(d => d.v > 0).sort((a, b) => b.v - a.v);
      if (items.length > lim) { const rest = items.slice(lim - 1); items = [...items.slice(0, lim - 1), { c: root.dataset.other || 'Boşqa', v: rest.reduce((a, d) => a + d.v, 0), role: 'context', other: rest.length }]; }
      const total = items.reduce((a, d) => a + d.v, 0) || 1, scale = W * Ht / total, rects = [];
      const worst = (row, side) => { const s = row.reduce((a, d) => a + d.a, 0), mx = Math.max(...row.map(d => d.a)), mn = Math.min(...row.map(d => d.a)); return Math.max(side * side * mx / (s * s), (s * s) / (side * side * mn)); };
      const lay = (row, b) => { const s = row.reduce((a, d) => a + d.a, 0); if (b.w >= b.h) { const cw = s / b.h; let y = b.y; for (const d of row) { const h = d.a / cw; rects.push({ ...d, x: b.x, y, w: cw, h }); y += h; } return { x: b.x + cw, y: b.y, w: b.w - cw, h: b.h }; } const rh = s / b.w; let x = b.x; for (const d of row) { const w = d.a / rh; rects.push({ ...d, x, y: b.y, w, h: rh }); x += w; } return { x: b.x, y: b.y + rh, w: b.w, h: b.h - rh }; };
      let box = { x: 0, y: 0, w: W, h: Ht }, row = [];
      const queue = items.map(d => ({ ...d, a: d.v * scale }));
      while (queue.length) { const side = Math.min(box.w, box.h); if (!row.length || worst([...row, queue[0]], side) <= worst(row, side)) row.push(queue.shift()); else { box = lay(row, box); row = []; } }
      if (row.length) lay(row, box);
      const gp = 2, q = Math.max(1, rects.length / 4);
      rects.forEach((r, k) => {
        const role = r.role || (r.other ? 'context' : 'ink'), step = r.role || r.other ? 0 : Math.min(3, Math.floor(k / q));
        el('rect', { x: r.x + gp / 2, y: r.y + gp / 2, width: Math.max(r.w - gp, 0), height: Math.max(r.h - gp, 0), rx: 4, class: 'fx-chart__mark fx-chart__tile', 'data-role': role, 'data-step': step, 'data-i': k }, svg);
        if (r.w > 64 && r.h > 30) {
          const dark = ['ink', 'brand', 'risk'].includes(role) && step <= 1 ? 'dark' : null, maxc = Math.floor((r.w - 16) / 7);
          el('text', { x: r.x + 10, y: r.y + 20, class: 'fx-chart__tile-label', 'data-on': dark }, svg).textContent = r.c.length > maxc ? r.c.slice(0, Math.max(maxc - 1, 1)) + '…' : r.c;
          if (r.h > 50) el('text', { x: r.x + 10, y: r.y + 38, class: 'fx-chart__tile-label fx-chart__tile-sub', 'data-on': dark }, svg).textContent = `${fmt(r.v / total * 100)} %`;
        }
      });
      svg.setAttribute('aria-label', `${title}: ${rects.map(r => `${r.c} — ${withUnit(r.v)} (${fmt(r.v / total * 100)} %)`).join('; ')}`);
      interact(svg, rects.length, k => ({ x: rects[k].x + rects[k].w / 2, y: rects[k].y + 6, rows: [[rects[k].v, `${rects[k].c} · ${fmt(rects[k].v / total * 100)} %${rects[k].other ? ` · ${rects[k].other} ta` : ''}`, rects[k].role || (rects[k].other ? 'context' : 'ink')]] }),
        (x, y) => rects.findIndex(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h));
      first = false; return;
    }

    if (type === 'waterfall') {
      // sharshara (4.123): 1-qator — boshlangʻich, keyingilari oʻzgarish (+/−), <tr data-total> — oraliq yoki yakuniy jami (qiymati boʻsh boʻlsa hisoblanadi).
      // Jami — siyoh, oʻsish — brend, kamayish — kontekst; ma'no belgida (+ / −) va yorliqda, rang yolgʻiz emas.
      const trs = [...(table?.tBodies[0]?.rows ?? [])];
      let run = 0;
      const bars = cats.map((c, i) => {
        const v = series[0].values[i];
        if (i === 0 || trs[i]?.hasAttribute('data-total')) { const val = v ?? run; run = val; return { c, a: 0, b: val, v: val, total: true }; }
        const a = run; run += v ?? 0; return { c, a, b: run, v: v ?? 0 };
      });
      const lo = Math.min(0, ...bars.flatMap(b => [b.a, b.b])), hi = Math.max(...bars.flatMap(b => [b.a, b.b]));
      const pad = { l: tickW(lo, hi), r: 8, t: 22, b: 24 }, slotW = (W - pad.l - pad.r) / n;
      const Y = axisY(lo, hi, pad.t, H - pad.b, pad.l, W - pad.r), bw = Math.max(Math.min(slotW * 0.62, 28), 4);
      const roleOf = (b, i) => series[0].roles[i] || (b.total ? 'ink' : b.v >= 0 ? 'brand' : 'context');
      bars.forEach((b, i) => {
        const x = pad.l + slotW * i + (slotW - bw) / 2, y0 = Math.min(Y(b.a), Y(b.b)), y1 = Math.max(Y(b.a), Y(b.b));
        el('rect', { x, y: y0, width: bw, height: Math.max(y1 - y0, 1), rx: 2, class: 'fx-chart__mark fx-chart__bar', 'data-role': roleOf(b, i), 'data-i': i, style: `transform-origin: 0 ${Y(b.total ? 0 : b.a)}px` }, svg);
        if (i < n - 1) el('line', { x1: x + bw, x2: x + slotW, y1: Y(b.b), y2: Y(b.b), class: 'fx-chart__conn' }, svg);
        el('text', { x: x + bw / 2, y: y0 - 6, 'text-anchor': 'middle', class: b.total ? 'fx-chart__fval' : 'fx-chart__wval' }, svg).textContent = b.total ? fmt(b.v) : (b.v >= 0 ? '+' : '−') + fmt(Math.abs(b.v));
      });
      xLabels(pad.l, slotW, H - 6);
      interact(svg, n, i => ({ x: pad.l + slotW * i + slotW / 2, y: Math.min(Y(bars[i].a), Y(bars[i].b)), rows: [[bars[i].total ? withUnit(bars[i].v) : (bars[i].v >= 0 ? '+' : '−') + withUnit(Math.abs(bars[i].v)), `${cats[i]} · ${bars[i].total ? 'jami' : bars[i].v >= 0 ? 'ösiş' : 'kamayish'}`, roleOf(bars[i], i)]] }),
        x => { const i = Math.floor((x - pad.l) / slotW); return i >= 0 && i < n ? i : -1; });
      first = false; return;
    }

    if (type === 'sankey') {
      // sankey (4.123): <th>manba</th><td>maqsad</td><td>qiymat</td> — tugunlar ustunlarda (eng uzun yoʻl boʻyicha), oqim eni = qiymat
      const flows = [...(table?.tBodies[0]?.rows ?? [])].map(r => ({ s: r.cells[0]?.textContent.trim(), t: r.cells[1]?.textContent.trim(), v: Math.max(num(r.cells[2]?.dataset.value ?? r.cells[2]?.textContent) ?? 0, 0), role: ROLE[r.cells[2]?.dataset.role || r.cells[1]?.dataset.role] || null })).filter(f => f.s && f.t && f.v > 0 && f.s !== f.t);
      const names = [...new Set(flows.flatMap(f => [f.s, f.t]))];
      const N = Object.fromEntries(names.map(nm => [nm, { nm, in: 0, out: 0, depth: 0, ins: [], outs: [] }]));
      for (const f of flows) { N[f.s].out += f.v; N[f.t].in += f.v; N[f.s].outs.push(f); N[f.t].ins.push(f); }
      for (let k = 0; k < names.length; k++) for (const f of flows) N[f.t].depth = Math.min(Math.max(N[f.t].depth, N[f.s].depth + 1), names.length);
      const D = Math.max(...names.map(nm => N[nm].depth), 1);
      for (const nm of names) if (!N[nm].outs.length) N[nm].depth = D;
      const Hs = Number(root.dataset.height) || 300; sizeTo(Hs);
      const nw = 12, gapN = 14, val = d => Math.max(d.in, d.out);
      const cols = Array.from({ length: D + 1 }, (_, d) => names.filter(nm => N[nm].depth === d).map(nm => N[nm]));
      const k = Math.min(...cols.filter(c => c.length).map(c => (Hs - 8 - gapN * (c.length - 1)) / (c.reduce((a, d) => a + val(d), 0) || 1)));
      cols.forEach((c, d) => { let y = (Hs - (c.reduce((a, nd) => a + val(nd) * k, 0) + gapN * (c.length - 1))) / 2; for (const nd of c) { nd.x = d * (W - nw) / D; nd.y = y; nd.h = val(nd) * k; nd.oy = nd.iy = y; y += nd.h + gapN; } });
      for (const nm of names) { N[nm].outs.sort((a, b) => N[a.t].y - N[b.t].y); N[nm].ins.sort((a, b) => N[a.s].y - N[b.s].y); }
      for (const nm of names) { for (const f of N[nm].outs) { f.y0 = N[nm].oy; N[nm].oy += f.v * k; } for (const f of N[nm].ins) { f.y1 = N[nm].iy; N[nm].iy += f.v * k; } }
      flows.forEach((f, j) => {
        const x0 = N[f.s].x + nw, x1 = N[f.t].x, h = f.v * k, mx = (x0 + x1) / 2;
        el('path', { d: `M${x0} ${f.y0}C${mx} ${f.y0} ${mx} ${f.y1} ${x1} ${f.y1}L${x1} ${f.y1 + h}C${mx} ${f.y1 + h} ${mx} ${f.y0 + h} ${x0} ${f.y0 + h}Z`, class: 'fx-chart__link', 'data-role': f.role || 'context', 'data-i': j }, svg);
      });
      for (const nm of names) {
        const nd = N[nm], end = nd.depth === D;
        el('rect', { x: nd.x, y: nd.y, width: nw, height: Math.max(nd.h, 1), rx: 2, class: 'fx-chart__node', 'data-role': 'ink' }, svg);
        const t = el('text', { x: end ? nd.x - 6 : nd.x + nw + 6, y: nd.y + nd.h / 2, 'text-anchor': end ? 'end' : 'start', 'dominant-baseline': 'central', class: 'fx-chart__node-label' }, svg);
        t.textContent = nm; el('tspan', { class: 'fx-chart__fpct', dx: 6 }, t).textContent = fmt(val(nd));
      }
      svg.setAttribute('aria-label', `${title}: ${flows.map(f => `${f.s} → ${f.t}: ${withUnit(f.v)}`).join('; ')}`);
      interact(svg, flows.length, j => { const f = flows[j]; return { x: (N[f.s].x + nw + N[f.t].x) / 2, y: (f.y0 + f.y1) / 2, rows: [[withUnit(f.v), `${f.s} → ${f.t} · ${fmt(f.v / (N[f.s].out || 1) * 100)} %`, f.role || 'context']] }; },
        (x, y) => { let best = -1, bh = Infinity; flows.forEach((f, j) => { const x0 = N[f.s].x + nw, x1 = N[f.t].x; if (x < x0 || x > x1) return; const s = (x - x0) / ((x1 - x0) || 1), yy = f.y0 + (f.y1 - f.y0) * (3 * s * s - 2 * s * s * s), h = f.v * k; if (y >= yy - 2 && y <= yy + h + 2 && h < bh) { bh = h; best = j; } }); return best; });
      first = false; return;
    }

    if (type === 'bullet') {
      // bullet (4.124): har qator — bitta koʻrsatkich: 1-ustun fakt, 2-ustun reja (maqsad tayoqchasi), 3+ ustunlar — zonalar yuqori chegarasi
      // (oʻsish tartibida, oxirgisi — shkala oxiri). Zonalar kulrang tonlarda, fakt — ingichka siyoh ustun; har qatorning oʻz shkalasi.
      const [sf, st, ...zs] = all, rowH = 30, gapB = 26, Hb = n * rowH + (n - 1) * gapB + 4; sizeTo(Hb);
      const labW = Math.min(Math.max(...cats.map(c => c.length)) * 7 + 14, W * 0.3);
      const valTxt = i => `${withUnit(sf.values[i])}${st?.values[i] != null ? ` / ${fmt(st.values[i])}` : ''}`;
      const valW = Math.max(...cats.map((_, i) => valTxt(i).length)) * 7 + 16, x0 = labW, pw = Math.max(W - labW - valW, 40);
      cats.forEach((c, i) => {
        const y = 2 + i * (rowH + gapB), f = sf.values[i] ?? 0, t = st?.values[i];
        const zones = zs.map(s => s.values[i]).filter(v => v != null && v > 0).sort((a, b) => a - b);
        const max = zones.length ? zones.at(-1) : (() => { const m = Math.max(f, t ?? 0) * 1.1 || 1, s = nice(m); return Math.ceil(m / s) * s; })();
        const X = v => x0 + Math.min(Math.max(v, 0) / max, 1) * pw;
        let prev = 0; (zones.length ? zones : [max]).forEach((z, k) => { el('rect', { x: X(prev), y, width: Math.max(X(z) - X(prev), 0), height: rowH, class: 'fx-chart__zone', 'data-step': zones.length ? Math.min(k + (3 - zones.length), 2) : 2 }, svg); prev = z; });
        el('rect', { x: x0, y: y + rowH / 3, width: Math.max(X(f) - x0, 1), height: rowH / 3, rx: 1, class: 'fx-chart__mark fx-chart__bar', 'data-role': sf.roles[i] || 'ink', 'data-i': i, style: `transform-origin: ${x0}px 0` }, svg);
        if (t != null) el('line', { x1: X(t), x2: X(t), y1: y + rowH * 0.15, y2: y + rowH * 0.85, class: 'fx-chart__target' }, svg);
        el('text', { x: labW - 12, y: y + rowH / 2, 'text-anchor': 'end', 'dominant-baseline': 'central', class: 'fx-chart__cat' }, svg).textContent = c;
        const tv = el('text', { x: x0 + pw + 12, y: y + rowH / 2, 'dominant-baseline': 'central', class: 'fx-chart__fval' }, svg);
        tv.textContent = withUnit(f); if (t != null) el('tspan', { class: 'fx-chart__fpct', dx: 4 }, tv).textContent = `/ ${fmt(t)}`;
      });
      interact(svg, n, i => ({ x: x0 + pw / 2, y: 2 + i * (rowH + gapB), rows: [[sf.values[i], `${cats[i]} · ${sf.name}`, sf.roles[i] || 'ink'], ...(st?.values[i] != null ? [[st.values[i], `${st.name} · ${fmt((sf.values[i] ?? 0) / (st.values[i] || 1) * 100)} % bajarildi`, 'context']] : [])] }),
        (x, y) => { const i = Math.floor((y - 2 + gapB / 2) / (rowH + gapB)); return i >= 0 && i < n ? i : -1; });
      first = false; return;
    }

    // ---------- oʻqli grafiklar: bar, hbar, line, area, spark ----------
    const area = type === 'area';
    const stacked = root.hasAttribute('data-stacked') && (type === 'bar' || area);
    const percent = stacked && root.dataset.stacked === 'percent';
    const spark = type === 'spark', horiz = type === 'hbar';
    const raw = series;
    if (percent) series = series.map(s => ({ ...s, raw: s.values, values: s.values.map((v, i) => { const t = raw.reduce((a, r) => a + Math.max(r.values[i] ?? 0, 0), 0); return v == null ? null : (t ? Math.max(v, 0) / t * 100 : 0); }) }));
    const pu = percent ? '%' : unit;
    const vals = series.flatMap(s => s.values).filter(v => v != null);
    const sums = cats.map((_, i) => series.reduce((a, s) => a + Math.max(s.values[i] ?? 0, 0), 0));
    const rf = spark ? [] : refs();
    let hi = stacked ? Math.max(...sums) : Math.max(...vals), lo = Math.min(0, ...vals);
    for (const r of rf) { hi = Math.max(hi, r.v); lo = Math.min(lo, r.v); }
    if (percent) hi = 100;
    if (spark) { lo = Math.min(...vals); }
    const step = nice(hi - lo), top = spark ? hi : Math.ceil(hi / step) * step, bot = spark ? lo : Math.floor(lo / step) * step;
    const ticks = []; if (!spark) for (let t = bot; t <= top + step / 2; t += step) ticks.push(t);
    const labW = spark ? 0 : horiz ? Math.min(Math.max(...cats.map(c => c.length)) * 7 + 12, W * 0.35) : Math.max(...ticks.map(t => fmt(t).length)) * 7 + 10;
    const refW = rf.length && !horiz ? Math.max(...rf.map(r => (r.label || fmt(r.v)).length)) * 6.5 + 12 : 0;
    const pad = spark ? { l: 2, r: 4, t: 4, b: 4 } : { l: labW, r: 8 + refW, t: horiz && rf.length ? 24 : 10, b: horiz ? 20 : 24 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const vy = v => pad.t + ph - ((v - bot) / ((top - bot) || 1)) * ph;
    const vx = v => pad.l + ((v - bot) / ((top - bot) || 1)) * pw;
    const gGrid = el('g', { class: 'fx-chart__grid' }, svg);
    for (const t of ticks) {
      if (horiz) { el('line', { x1: vx(t), x2: vx(t), y1: pad.t, y2: pad.t + ph }, gGrid); el('text', { x: vx(t), y: H - 4, 'text-anchor': 'middle' }, gGrid).textContent = fmt(t); }
      else { el('line', { x1: pad.l, x2: W - pad.r, y1: vy(t), y2: vy(t), 'data-zero': t === 0 ? '' : null }, gGrid); el('text', { x: pad.l - 8, y: vy(t), 'text-anchor': 'end', 'dominant-baseline': 'central' }, gGrid).textContent = fmt(t) + (percent ? '%' : ''); }
    }
    const summaryAx = i => series.map(s => percent ? [s.raw[i], `${s.name} · ${cats[i]} · ${fmt(s.values[i])} %`, s.roles[i] || s.role] : [s.values[i], `${s.name} · ${cats[i]}`, s.roles[i] || s.role]);
    const slot = (horiz ? ph : pw) / n;
    const every = horiz ? 1 : Math.ceil(n / 7); // x yorliqlari ≤ 7 (WDS r181)
    if (!spark) cats.forEach((c, i) => { if (i % every) return; const p = slot * i + slot / 2; el('text', horiz ? { x: pad.l - 8, y: pad.t + p, 'text-anchor': 'end', 'dominant-baseline': 'central', class: 'fx-chart__cat' } : { x: pad.l + p, y: H - 6, 'text-anchor': 'middle', class: 'fx-chart__cat' }, svg).textContent = c; if (!horiz) sigdir(svg.lastChild, slot * every - 4); });

    let tops = null;
    if (type === 'bar' || horiz) {
      // ustun: slotning ~62 %, eni 8–24 px, yoy faqat ma'lumot uchida (WDS r181)
      const group = Math.min(slot * 0.62, stacked ? 24 : 24 * series.length);
      const bw = Math.max(Math.min(stacked ? group : group / series.length, 24), 4);
      const base = horiz ? vx(Math.max(bot, 0)) : vy(Math.max(bot, 0));
      cats.forEach((_, i) => {
        let accPos = 0, accNeg = 0;
        series.forEach((s, j) => {
          const v = s.values[i]; if (v == null) return;
          const start = stacked ? (v >= 0 ? accPos : accNeg) : 0, end = start + v;
          if (stacked) { if (v >= 0) accPos = end; else accNeg = end; }
          const off = slot * i + (slot - (stacked ? bw : bw * series.length)) / 2 + (stacked ? 0 : j * bw);
          const a = horiz ? vx(start) : vy(start), b = horiz ? vx(end) : vy(end);
          const len = Math.abs(b - a), r = Math.min(4, bw / 2, len);
          const isTop = !stacked || j === series.length - 1 || series.slice(j + 1).every(t => (t.values[i] ?? 0) === 0);
          let d;
          if (horiz) { const y = pad.t + off, x0 = Math.min(a, b), x1 = Math.max(a, b); d = isTop && v >= 0 ? `M${x0} ${y}H${x1 - r}Q${x1} ${y} ${x1} ${y + r}V${y + bw - r}Q${x1} ${y + bw} ${x1 - r} ${y + bw}H${x0}Z` : `M${x0} ${y}H${x1}V${y + bw}H${x0}Z`; }
          else { const x = pad.l + off, y0 = Math.min(a, b), y1 = Math.max(a, b); d = isTop && v >= 0 ? `M${x} ${y1}V${y0 + r}Q${x} ${y0} ${x + r} ${y0}H${x + bw - r}Q${x + bw} ${y0} ${x + bw} ${y0 + r}V${y1}Z` : `M${x} ${y0}H${x + bw}V${y1}H${x}Z`; }
          el('path', { d, class: 'fx-chart__mark fx-chart__bar', 'data-role': s.roles[i] || s.role, 'data-i': i, style: `transform-origin: ${horiz ? `${base}px 0` : `0 ${base}px`}` }, svg);
        });
      });
      interact(svg, n, i => ({ x: horiz ? vx(stacked ? sums[i] : Math.max(...series.map(s => s.values[i] ?? 0))) : pad.l + slot * i + slot / 2, y: horiz ? pad.t + slot * i : vy(stacked ? sums[i] : Math.max(...series.map(s => s.values[i] ?? 0))), rows: summaryAx(i) }),
        (x, y) => { const p = horiz ? y - pad.t : x - pad.l; const i = Math.floor(p / slot); return i >= 0 && i < n ? i : -1; });
    } else {
      // chiziq: 2 px; yakka seriyada maydon (tepadan pastga soʻnuvchi), oxirgi nuqta 8 px + fon halqasi
      const px = i => pad.l + (n === 1 ? pw / 2 : (pw / (n - 1)) * i);
      const single = !area && series.length === 1 && root.dataset.area !== 'false';
      // maydon (4.119): har seriya — yumshoq toʻldirish; ustma-ust boʻlsa pastki chegara oldingi seriyaning ustki chizigʻi (birinchisi — pastda)
      const acc = cats.map(() => 0);
      tops = series.map(s => s.values.map((v, i) => { if (v == null) return null; if (!stacked) return v; acc[i] += Math.max(v, 0); return acc[i]; }));
      if (area) series.forEach((s, j) => {
        const up = tops[j].map((v, i) => [px(i), vy(v ?? (stacked ? (j ? tops[j - 1][i] ?? 0 : 0) : 0))]);
        const down = cats.map((_, i) => [px(i), stacked && j ? vy(tops[j - 1][i] ?? 0) : vy(Math.max(bot, 0))]).reverse();
        el('path', { d: 'M' + [...up, ...down].map(p => p.join(' ')).join('L') + 'Z', class: 'fx-chart__band', 'data-role': s.role, 'data-stacked': stacked ? '' : null }, svg);
      });
      series.forEach((s, j) => {
        const pts = tops[j].map((v, i) => v == null ? null : [px(i), vy(v)]);
        let d = '', pen = false;
        for (const p of pts) { if (!p) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${p[0]} ${p[1]}`; pen = true; }
        if (single) {
          const id = `fx-g${Math.random().toString(36).slice(2, 8)}`;
          const g = el('linearGradient', { id, x1: 0, x2: 0, y1: 0, y2: 1 }, el('defs', {}, svg));
          el('stop', { offset: '0', class: 'fx-chart__stop', 'data-role': s.role, 'stop-opacity': spark ? 0.22 : 0.3 }, g);
          el('stop', { offset: '1', class: 'fx-chart__stop', 'data-role': s.role, 'stop-opacity': 0 }, g);
          const ok = pts.filter(Boolean);
          if (ok.length > 1) el('path', { d: `${d}L${ok.at(-1)[0]} ${pad.t + ph}L${ok[0][0]} ${pad.t + ph}Z`, fill: `url(#${id})`, class: 'fx-chart__area' }, svg);
        }
        el('path', { d, class: 'fx-chart__line', 'data-role': s.role, 'data-dash': j > 0 && s.role === 'context' ? '' : null, pathLength: 1 }, svg);
        const last = pts.findLastIndex(Boolean);
        pts.forEach((p, i) => { if (p) el('circle', { cx: p[0], cy: p[1], r: 4, class: 'fx-chart__dot', 'data-role': s.roles[i] || s.role, 'data-i': i, 'data-last': i === last ? '' : null }, svg); });
      });
      if (!spark) interact(svg, n, i => ({ x: px(i), y: Math.min(...tops.map(t => t[i] == null ? H : vy(t[i]))), rows: summaryAx(i) }),
        x => { const i = n === 1 ? 0 : Math.round((x - pad.l) / (pw / (n - 1))); return i >= 0 && i < n ? i : -1; });
    }
    // maqsad / chegara chiziqlari (4.125): faqat shular punktir; yorliq oʻng chetda (plot ustida emas)
    for (const r of rf) {
      const g = el('g', { class: 'fx-chart__ref' }, svg);
      if (horiz) { el('line', { x1: vx(r.v), x2: vx(r.v), y1: pad.t - 4, y2: pad.t + ph }, g); el('text', { x: vx(r.v), y: pad.t - 10, 'text-anchor': 'middle', class: 'fx-chart__ref-label' }, g).textContent = r.label || fmt(r.v); }
      else { el('line', { x1: pad.l, x2: W - pad.r + 4, y1: vy(r.v), y2: vy(r.v) }, g); el('text', { x: W - pad.r + 8, y: vy(r.v), 'dominant-baseline': 'central', class: 'fx-chart__ref-label' }, g).textContent = r.label || fmt(r.v); }
      el('title', {}, g).textContent = `${r.label || 'Çegara'}: ${fmt(r.v)}${unit ? ` ${unit}` : ''}`;
    }
    // izoh (4.125): birinchi data-note — bitta callout, nuqtaga ingichka chiziq
    if (!spark && !horiz) {
      let ni = -1, nj = -1, na = -1;
      (dat.extra || []).some((row, i) => row.some((d, j) => { if (d.note && !hid.has(all[j]?.name)) { ni = i; na = j; nj = series.findIndex(x => x.name === all[j].name); return true; } return false; }));
      if (ni >= 0 && nj >= 0) {
        const lineLike = type !== 'bar';
        const x = lineLike ? pad.l + (n === 1 ? pw / 2 : (pw / (n - 1)) * ni) : pad.l + slot * ni + slot / 2;
        const v = lineLike ? tops?.[nj]?.[ni] : (stacked ? sums[ni] : series[nj].values[ni]);
        if (v != null) {
          const yv = vy(v), ty = Math.max(pad.t + 4, yv - 36), anchor = x > pad.l + pw * 0.65 ? 'end' : x < pad.l + pw * 0.2 ? 'start' : 'middle';
          const g = el('g', { class: 'fx-chart__notes' }, svg);
          el('line', { x1: x, x2: x, y1: ty + 6, y2: yv - 6, class: 'fx-chart__lead' }, g);
          el('text', { x: anchor === 'end' ? x + 4 : anchor === 'start' ? x - 4 : x, y: ty, 'text-anchor': anchor, class: 'fx-chart__note' }, g).textContent = dat.extra[ni][na].note;
        }
      }
    }
    first = false;
  }

  function paintBrush(W) {
    const nAll = data.cats.length, s = data.series.find(x => !hiddenSet().has(x.name)) || data.series[0];
    if (view && (view[1] > nAll - 1 || view[0] >= view[1])) view = null;
    const [a, b] = view || [0, Math.max(nAll - 1, 0)], pc = i => nAll > 1 ? i / (nAll - 1) * 100 : 0;
    brush.style.setProperty('--_a', `${pc(a)}%`); brush.style.setProperty('--_b', `${pc(b)}%`);
    brush.querySelectorAll('.fx-chart__brush-handle').forEach((h, k) => { const v = k ? b : a; h.setAttribute('aria-valuemin', '0'); h.setAttribute('aria-valuemax', String(nAll - 1)); h.setAttribute('aria-valuenow', String(v)); h.setAttribute('aria-valuetext', data.cats[v] ?? ''); });
    const mini = brush.firstElementChild, Hm = 40; mini.replaceChildren(); mini.setAttribute('viewBox', `0 0 ${W} ${Hm}`);
    const vals = s?.values ?? [], ok = vals.filter(v => v != null); if (ok.length < 2) return;
    const lo = Math.min(0, ...ok), hi = Math.max(...ok), X = i => pc(i) / 100 * W, Y = v => Hm - 3 - ((v - lo) / ((hi - lo) || 1)) * (Hm - 8);
    const d = vals.map((v, i) => v == null ? '' : `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join('');
    el('path', { d: `${d}L${W} ${Hm}L0 ${Hm}Z`, class: 'fx-chart__brush-area' }, mini);
    el('path', { d, class: 'fx-chart__brush-line' }, mini);
  }
  if (brush) {
    brush.className = 'fx-chart__brush';
    brush.innerHTML = '<svg class="fx-chart__brush-mini" aria-hidden="true" preserveAspectRatio="none"></svg><span class="fx-chart__brush-win"></span><span class="fx-chart__brush-handle" data-edge="0" role="slider" tabindex="0" aria-label="Oraliq boşi"></span><span class="fx-chart__brush-handle" data-edge="1" role="slider" tabindex="0" aria-label="Oraliq oxiri"></span>';
    plot.after(brush);
    const nAll = () => data.cats.length;
    const k0 = Number(root.dataset.brush); if (k0 > 1 && k0 < nAll()) view = [nAll() - k0, nAll() - 1];
    const setView = (a, b) => {
      const n = nAll(); a = Math.max(0, Math.min(a, n - 2)); b = Math.max(a + 1, Math.min(b, n - 1));
      const nv = a === 0 && b === n - 1 ? null : [a, b];
      if (String(nv) === String(view)) return;
      view = nv; cancelAnimationFrame(raf); render();
      root.dispatchEvent(new CustomEvent('fx-chart-brush', { bubbles: true, detail: { from: data.cats[a], to: data.cats[b], start: a, end: b } }));
    };
    const cur = () => view || [0, nAll() - 1];
    const idx = x => { const r = brush.getBoundingClientRect(); return Math.round(Math.max(0, Math.min(1, (x - r.left) / (r.width || 1))) * (nAll() - 1)); };
    let drag = null;
    brush.addEventListener('pointerdown', e => {
      const h = e.target.closest('.fx-chart__brush-handle'), [a, b] = cur(), i = idx(e.clientX);
      drag = h ? { edge: +h.dataset.edge } : e.target.closest('.fx-chart__brush-win') ? { move: i - a, w: b - a } : null;
      if (!drag) { const w = b - a; setView(i - Math.floor(w / 2), i - Math.floor(w / 2) + w); drag = { move: Math.floor(w / 2), w }; }
      brush.setPointerCapture(e.pointerId); e.preventDefault();
    });
    brush.addEventListener('pointermove', e => {
      if (!drag) return; const i = idx(e.clientX), [a, b] = cur();
      if (drag.edge === 0) setView(Math.min(i, b - 1), b); else if (drag.edge === 1) setView(a, Math.max(i, a + 1)); else setView(i - drag.move, i - drag.move + drag.w);
    });
    const stop = () => { drag = null; };
    brush.addEventListener('pointerup', stop); brush.addEventListener('pointercancel', stop);
    brush.addEventListener('keydown', e => {
      const h = e.target.closest('.fx-chart__brush-handle'); if (!h) return;
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key], [a, b] = cur(), edge = +h.dataset.edge;
      let v = edge ? b : a;
      if (step) v += step; else if (e.key === 'Home') v = edge ? a + 1 : 0; else if (e.key === 'End') v = edge ? nAll() - 1 : b - 1; else return;
      e.preventDefault(); edge ? setView(a, Math.max(v, a + 1)) : setView(Math.min(v, b - 1), b);
    });
  }

  let raf = 0;
  const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); };
  new ResizeObserver(schedule).observe(plot);
  // jadval oʻzgarsa (ma'lumot yangilandi) — qayta chiziladi
  if (table) new MutationObserver(() => { data = read(root); schedule(); }).observe(table, { subtree: true, childList: true, characterData: true, attributes: true });
  // seriya yashirish/qaytarish — darhol (rAF fon varaqda kechikadi, fokus tugmada qolishi kerak)
  new MutationObserver(() => { cancelAnimationFrame(raf); render(); }).observe(root, { attributes: true, attributeFilter: ['data-hidden', 'data-ref', 'data-stacked'] });
  render();
}

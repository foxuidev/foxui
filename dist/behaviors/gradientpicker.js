// Gradient tanlagich (4.107): <div class="fx-gradientpicker" data-fx-gradientpicker data-name="fon" data-type="linear|radial" data-angle="135"
//   data-stops="#e8590c 0, #7048e8 100"> … .fx-gradientpicker__preview, __track, __color, __pos, [data-gtype] tugmalari, __angle (ichida knob), __css </div>
// Nuqtalar: yoʻlakni bosish — yangi nuqta (shu joydagi rang bilan), tutqichni sudrash; klaviatura (nuqta = role="slider"): ← → 1 %, Shift — 10 %,
// Home/End — 0/100, Delete/Backspace — oʻchirish (kamida 2 ta qoladi). Tanlangan nuqta rangi — input type="color", oʻrni — son maydoni.
// Burchak — ichidagi .fx-knob[data-type=angle] (input/change). Natija: CSS matni (.fx-gradientpicker__css, yashirin input) va «fx-gradient-change» {css, type, angle, stops}.
export function gradientpicker(root) {
  if (root.fxGradient) return;
  const $ = s => root.querySelector(s), prev = $('.fx-gradientpicker__preview'), track = $('.fx-gradientpicker__track');
  if (!track) return;
  const color = $('.fx-gradientpicker__color'), pos = $('.fx-gradientpicker__pos'), out = $('.fx-gradientpicker__css'), angleBox = $('.fx-gradientpicker__angle'), kn = $('.fx-gradientpicker__angle .fx-knob');
  let hid = root.querySelector('input[type="hidden"]');
  if (root.dataset.name && !hid) { hid = document.createElement('input'); hid.type = 'hidden'; hid.name = root.dataset.name; root.append(hid); }
  let type = root.dataset.type === 'radial' ? 'radial' : 'linear', angle = +(root.dataset.angle ?? 90) % 360;
  let stops = (root.dataset.stops || '#1c7ed6 0, #7048e8 100').split(',').map(s => s.trim().split(/\s+/)).map(([c, p]) => ({ c: c.toLowerCase(), p: Math.min(100, Math.max(0, +p || 0)) }));
  if (stops.length < 2) stops.push({ c: '#ffffff', p: 100 });
  let cur = 0;
  const hx = n => n.toString(16).padStart(2, '0');
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const sorted = () => [...stops].sort((a, b) => a.p - b.p);
  const colorAt = p => { const s = sorted(); if (p <= s[0].p) return s[0].c; for (let i = 1; i < s.length; i++) if (p <= s[i].p) { const a = s[i - 1], b = s[i], t = (p - a.p) / (b.p - a.p || 1), A = rgb(a.c), B = rgb(b.c); return '#' + A.map((x, k) => hx(Math.round(x + (B[k] - x) * t))).join(''); } return s.at(-1).c; };
  const list = () => sorted().map(s => `${s.c} ${s.p}%`).join(', ');
  const css = () => type === 'radial' ? `radial-gradient(circle, ${list()})` : `linear-gradient(${angle}deg, ${list()})`;
  function render(fire = true) {
    root.style.setProperty('--_g', css()); track.style.setProperty('--_line', `linear-gradient(90deg, ${list()})`);
    const btns = [...track.querySelectorAll('.fx-gradientpicker__stop')];
    while (btns.length < stops.length) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-gradientpicker__stop'; b.setAttribute('role', 'slider'); b.setAttribute('aria-valuemin', '0'); b.setAttribute('aria-valuemax', '100'); track.append(b); btns.push(b); }
    while (btns.length > stops.length) btns.pop().remove();
    const order = sorted();
    stops.forEach((s, i) => {
      const b = btns[i]; b.dataset.i = i; b.style.setProperty('--_pos', s.p); b.style.setProperty('--_c', s.c);
      b.setAttribute('aria-valuenow', s.p); b.setAttribute('aria-valuetext', `${s.c.toUpperCase()}, ${s.p} %`);
      b.setAttribute('aria-label', `Toʻxtash nuqtasi ${order.indexOf(s) + 1} / ${stops.length}`);
      b.setAttribute('aria-selected', String(i === cur)); b.tabIndex = i === cur ? 0 : -1;
    });
    if (color) color.value = stops[cur].c; if (pos && document.activeElement !== pos) pos.value = stops[cur].p;
    for (const t of root.querySelectorAll('[data-gtype]')) t.setAttribute('aria-pressed', String(t.dataset.gtype === type));
    if (angleBox) angleBox.hidden = type === 'radial';
    if (out) out.value = css(); if (hid) hid.value = css();
    if (fire) root.dispatchEvent(new CustomEvent('fx-gradient-change', { bubbles: true, detail: { css: css(), type, angle, stops: sorted().map(s => ({ ...s })) } }));
  }
  const pick = (i, focus) => { cur = i; render(false); if (focus) track.querySelector(`[data-i="${i}"]`)?.focus(); };
  const pctOf = e => { const r = track.getBoundingClientRect(); return Math.round(Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100))); };
  let drag = null;
  track.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const b = e.target.closest('.fx-gradientpicker__stop');
    if (b) { e.preventDefault(); drag = +b.dataset.i; pick(drag, true); try { track.setPointerCapture(e.pointerId); } catch {} return; }
    const p = pctOf(e); stops.push({ c: colorAt(p), p }); pick(stops.length - 1, true); render();
  });
  track.addEventListener('pointermove', e => { if (drag != null) { stops[drag].p = pctOf(e); render(); } });
  const end = () => { drag = null; };
  track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
  track.addEventListener('keydown', e => {
    const b = e.target.closest('.fx-gradientpicker__stop'); if (!b) return;
    const i = +b.dataset.i, s = stops[i], st = e.shiftKey ? 10 : 1;
    const d = { ArrowRight: st, ArrowUp: st, ArrowLeft: -st, ArrowDown: -st }[e.key];
    if (d) { e.preventDefault(); s.p = Math.min(100, Math.max(0, s.p + d)); render(); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); s.p = e.key === 'Home' ? 0 : 100; render(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && stops.length > 2) { e.preventDefault(); stops.splice(i, 1); pick(Math.max(0, i - 1), true); render(); }
    else if (e.key === 'Tab') return;
  });
  track.addEventListener('focusin', e => { const b = e.target.closest('.fx-gradientpicker__stop'); if (b && +b.dataset.i !== cur) pick(+b.dataset.i); });
  color?.addEventListener('input', () => { stops[cur].c = color.value.toLowerCase(); render(); });
  pos?.addEventListener('input', () => { if (pos.value === '') return; stops[cur].p = Math.min(100, Math.max(0, Math.round(+pos.value))); render(); });
  root.addEventListener('click', e => { const t = e.target.closest('[data-gtype]'); if (t && root.contains(t)) { type = t.dataset.gtype; render(); } });
  if (kn) {
    kn.dataset.type = 'angle'; kn.dataset.value = angle;
    const onKnob = e => { if (e.target !== kn) return; angle = +e.detail?.value || 0; render(); };
    kn.addEventListener('input', onKnob); kn.addEventListener('change', onKnob);
  }
  root.fxGradient = { get: css, set: (t, a, s) => { if (t) type = t; if (a != null) { angle = +a; kn?.fxSetKnob?.(a); } if (s) stops = s.map(x => ({ c: x.c.toLowerCase(), p: x.p })); cur = 0; render(); } };
  render(false);
}

// Burchak / knob (4.89): <div class="fx-knob" data-fx-knob data-min="0" data-max="100" data-step="1" data-value="40" data-unit="%" data-name="ovoz" aria-label="Ovoz balandligi"></div>
// data-type="angle" — 0…359°, aylanib oʻtadi (359 → 0). Ichki qismlar (.fx-knob__track, __dial, __value) boʻlmasa xulq chizadi.
// Klaviatura (APG slider): → ↑ +qadam, ← ↓ −qadam, PgUp/PgDn ×10 (burchakda 15°), Home/End — min/max. Sichqoncha/barmoq: markaz atrofida sudrash.
// Hodisalar: «input» (sudrash davomida), «change» (qoʻyib yuborilganda / klaviatura) — detail {value}; yashirin input (data-name). element.fxSetKnob(n).
export function knob(root) {
  if (root.fxSetKnob) return;
  const angle = root.dataset.type === 'angle';
  const min = angle ? 0 : +(root.dataset.min ?? 0), max = angle ? 360 : +(root.dataset.max ?? 100), step = +root.dataset.step || 1;
  const unit = root.dataset.unit ?? (angle ? '°' : '');
  if (!root.querySelector('.fx-knob__dial')) root.innerHTML = '<span class="fx-knob__track" aria-hidden="true"></span><span class="fx-knob__dial" aria-hidden="true"></span><span class="fx-knob__value" aria-hidden="true"></span>';
  const out = root.querySelector('.fx-knob__value');
  let hid = root.querySelector('input[type="hidden"]');
  if (root.dataset.name && !hid) { hid = document.createElement('input'); hid.type = 'hidden'; hid.name = root.dataset.name; root.append(hid); }
  root.setAttribute('role', 'slider'); if (!root.hasAttribute('tabindex')) root.tabIndex = 0;
  root.setAttribute('aria-valuemin', min); root.setAttribute('aria-valuemax', angle ? 359 : max);
  const dec = (String(step).split('.')[1] || '').length;
  const norm = v => {
    v = Math.round(v / step) * step;
    v = angle ? ((v % 360) + 360) % 360 : Math.min(max, Math.max(min, v));
    return +v.toFixed(dec);
  };
  const word = v => `${String(v).replace('.', ',')}${unit === '%' || unit === '°' ? unit : unit ? ' ' + unit : ''}`;
  let value = norm(+(root.dataset.value ?? min));
  const paint = () => {
    const p = angle ? value / 360 : (value - min) / (max - min || 1);
    root.style.setProperty('--_p', p.toFixed(4)); root.style.setProperty('--_a', `${angle ? value : -135 + p * 270}deg`);
    root.setAttribute('aria-valuenow', value); root.setAttribute('aria-valuetext', word(value)); root.dataset.value = value;
    if (out) out.textContent = word(value); if (hid) hid.value = value;
  };
  const set = (v, type) => { const n = norm(v); if (n === value && type !== 'change') return; value = n; paint(); if (type) root.dispatchEvent(new CustomEvent(type, { bubbles: true, detail: { value } })); };
  const fromPoint = e => {
    const r = root.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    let deg = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360; // 0° — tepada, soat yoʻnalishi boʻyicha
    if (angle) return deg;
    let rel = (deg + 135) % 360; // yoy boshi (−135°) → 0
    if (rel > 270) rel = rel > 315 ? 0 : 270; // pastdagi boʻsh joy — yaqin chetga
    return min + (rel / 270) * (max - min);
  };
  let drag = false;
  root.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); drag = true; root.dataset.dragging = ''; try { root.setPointerCapture(e.pointerId); } catch {} root.focus(); set(fromPoint(e), 'input'); });
  root.addEventListener('pointermove', e => { if (drag) set(fromPoint(e), 'input'); });
  const up = () => { if (!drag) return; drag = false; delete root.dataset.dragging; root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { value } })); };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  root.addEventListener('keydown', e => {
    const big = angle ? 15 : step * 10;
    const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: big, PageDown: -big }[e.key];
    if (d) { e.preventDefault(); set(value + d, 'change'); }
    else if (e.key === 'Home') { e.preventDefault(); set(min, 'change'); }
    else if (e.key === 'End') { e.preventDefault(); set(angle ? 360 - step : max, 'change'); }
  });
  root.fxSetKnob = n => set(+n);
  paint();
}

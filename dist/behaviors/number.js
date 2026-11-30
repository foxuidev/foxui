// Son maydoni: [data-step="-1|1"] tugmalari stepDown/stepUp chaqiradi, chegarada tugma o'chadi, input hodisasi yuboriladi.
// Ulanish: <span class="fx-number" data-fx-number> <button data-step="-1"> <input type="number"> <button data-step="1">.
// Formatlash (4.96): <span class="fx-number" data-fx-number data-format="number|percent|compact" [data-decimals="2"]>
//   <input class="fx-number__input" type="text" name="summa" value="1200000" data-min="0" data-max="…" data-step="50000"> —
//   yozilayotganda minglik ajratgich (1 200 000), kasr vergul bilan (Intl.NumberFormat, uz); compact — fokusdan chiqqanda «1,2 mln».
//   Formaga xom son yashirin inputda ketadi. Klaviatura (APG spinbutton): ↑ ↓ qadam, PgUp/PgDn ×10, Home/End — min/max.
//   Hodisa: «fx-number-change» (detail {value}). element.fxSetNumber(n).
// Sudrab qiymat va gʻildirak (4.97): data-scrub — .fx-number__scrub (yorliq/belgi) ni chapga-oʻngga sudrash qiymatni oʻzgartiradi
//   (data-scrub="4" — necha pikselda bir qadam; Shift ×10, Alt ×0,1); data-wheel — maydon fokusda boʻlsa sichqoncha gʻildiragi qadam bosadi
//   (fokussiz — sahifa odatdagidek aylanadi). Ikkalasi oddiy va formatli maydonda ishlaydi.
export function number(root) {
  if (root.dataset.format) return fxNumberFormatted(root);
  const input = root.querySelector('input[type="number"]');
  if (!input) return;
  const sync = () => {
    for (const b of root.querySelectorAll('[data-step]')) {
      const up = +b.dataset.step > 0, v = +input.value;
      b.disabled = up ? input.max !== '' && v >= +input.max : input.min !== '' && v <= +input.min;
    }
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-step]');
    if (!b) return;
    +b.dataset.step > 0 ? input.stepUp() : input.stepDown();
    input.dispatchEvent(new Event('input', { bubbles: true }));
    sync();
  });
  input.addEventListener('input', sync);
  sync();
  const lim = v => Math.min(input.max === '' ? Infinity : +input.max, Math.max(input.min === '' ? -Infinity : +input.min, v));
  fxNumberScrub(root, input, () => +input.value || 0, v => { const st = +input.step || 1, d = (String(st).split('.')[1] || '').length; input.value = +lim(v).toFixed(Math.max(d, 1)); input.dispatchEvent(new Event('input', { bubbles: true })); }, +input.step || 1);
}
function fxNumberScrub(root, input, get, set, step) {
  const handle = root.querySelector('.fx-number__scrub');
  if (root.hasAttribute('data-scrub') && handle) {
    const px = +root.dataset.scrub || 4;
    handle.setAttribute('aria-hidden', 'true');
    let x0 = 0, v0 = 0, on = false;
    handle.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); on = true; x0 = e.clientX; v0 = get(); root.dataset.scrubbing = ''; try { handle.setPointerCapture(e.pointerId); } catch {} });
    handle.addEventListener('pointermove', e => {
      if (!on) return; const k = e.shiftKey ? 10 : e.altKey ? 0.1 : 1;
      const n = Math.round((e.clientX - x0) / px); set(+(v0 + n * step * k).toFixed(6));
    });
    const end = () => { if (!on) return; on = false; delete root.dataset.scrubbing; input.dispatchEvent(new Event('change', { bubbles: true })); };
    handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
  }
  if (root.hasAttribute('data-wheel')) input.addEventListener('wheel', e => {
    if (document.activeElement !== input || !e.deltaY) return;
    e.preventDefault(); const k = e.shiftKey ? 10 : 1; set(+(get() + (e.deltaY < 0 ? 1 : -1) * step * k).toFixed(6));
  }, { passive: false });
}
function fxNumberFormatted(root) {
  const input = root.querySelector('.fx-number__input'); if (!input || root.fxSetNumber) return;
  const fmt = root.dataset.format, dec = +(root.dataset.decimals || (fmt === 'percent' ? 1 : 0));
  const num = s => (s === undefined || s === '' || s === null || isNaN(+s) ? null : +s);
  const min = num(input.dataset.min), max = num(input.dataset.max), step = num(input.dataset.step) || 1;
  // Intl.NumberFormat (en-US qismlari) + oʻzbek belgilari: guruh — NBSP, kasr — vergul. uz-UZ ma'lumoti har brauzer yigʻmasida
  // (masalan, headless Chromium) boʻlmaydi — natija hamma joyda bir xil chiqsin deb belgilar qoʻlda almashtiriladi.
  const nf = o => { const f = new Intl.NumberFormat('en-US', o); return { format: v => f.formatToParts(v).map(p => p.type === 'group' ? '\u00a0' : p.type === 'decimal' ? ',' : p.value).join('') }; };
  const grp = nf({ maximumFractionDigits: 0 }), full = nf({ minimumFractionDigits: 0, maximumFractionDigits: dec }), one = nf({ maximumFractionDigits: 1 });
  const compact = { format: v => { const a = Math.abs(v), u = [[1e12, 'trln'], [1e9, 'mlrd'], [1e6, 'mln'], [1e3, 'ming']].find(([k]) => a >= k); return u ? `${one.format(v / u[0])} ${u[1]}` : full.format(v); } };
  let hid = root.querySelector('input[type="hidden"]');
  if (!hid) { hid = document.createElement('input'); hid.type = 'hidden'; root.append(hid); }
  if (input.name) { hid.name = input.name; input.removeAttribute('name'); }
  input.type = 'text'; input.inputMode = dec ? 'decimal' : 'numeric'; input.autocomplete = 'off';
  input.setAttribute('role', 'spinbutton');
  if (min !== null) input.setAttribute('aria-valuemin', min); if (max !== null) input.setAttribute('aria-valuemax', max);
  // Matndan son: boʻshliqlar (oddiy, NBSP, tor) olib tashlanadi, vergul ham nuqta ham kasr ajratgich
  const parse = s => { let t = String(s).replace(/[\s  ]/g, '').replace(',', '.').replace(/[^\d.-]/g, ''); if (!(min !== null && min < 0)) t = t.replace(/-/g, ''); return t === '' || t === '-' || t === '.' ? null : +t; };
  const clamp = v => (v === null ? null : Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v)));
  const round = v => (v === null ? null : +v.toFixed(dec));
  let value = round(parse(input.value));
  const commit = v => {
    value = v; hid.value = v === null ? '' : String(v);
    if (v === null) { input.removeAttribute('aria-valuenow'); input.removeAttribute('aria-valuetext'); }
    else { input.setAttribute('aria-valuenow', v); input.setAttribute('aria-valuetext', (fmt === 'compact' ? full.format(v) : full.format(v)) + (fmt === 'percent' ? ' foiz' : '')); }
    for (const b of root.querySelectorAll('[data-step]')) b.disabled = +b.dataset.step > 0 ? max !== null && v !== null && v >= max : min !== null && v !== null && v <= min;
    root.dispatchEvent(new CustomEvent('fx-number-change', { bubbles: true, detail: { value: v } }));
  };
  const show = (v, focused) => (v === null ? '' : fmt === 'compact' && !focused && Math.abs(v) >= 10000 ? compact.format(v) : full.format(v));
  // Yozish paytida: butun qism guruhlanadi, kasr qismi yozilgandek qoladi (oxirgi vergul ham); kursor raqamlar soni boʻyicha tiklanadi
  input.addEventListener('input', () => {
    const raw = input.value, caret = input.selectionStart ?? raw.length;
    const countBefore = raw.slice(0, caret).replace(/[^\d]/g, '').length;
    let t = raw.replace(/[\s  ]/g, '').replace(/\./g, ',');
    const neg = min !== null && min < 0 && t.startsWith('-');
    t = t.replace(/[^\d,]/g, '');
    let [i, f] = t.split(','); const hasSep = dec > 0 && t.includes(',');
    i = (i || '').replace(/^0+(?=\d)/, ''); f = (f || '').slice(0, dec);
    const out = (neg ? '-' : '') + (i ? grp.format(+i) : (hasSep ? '0' : '')) + (hasSep ? ',' + f : '');
    input.value = out;
    let p = 0, n = 0; while (p < out.length && n < countBefore) { if (/\d/.test(out[p])) n++; p++; }
    if (document.activeElement === input) input.setSelectionRange(p, p);
    commit(parse(out));
  });
  input.addEventListener('focus', () => { if (fmt === 'compact') input.value = show(value, true); });
  input.addEventListener('blur', () => { const v = round(clamp(value)); input.value = show(v, false); commit(v); });
  const bump = k => { const base = value ?? (min !== null && min > 0 ? min : 0); const v = round(clamp(base + k * step)); input.value = show(v, document.activeElement === input); commit(v); };
  input.addEventListener('keydown', e => {
    const m = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (m) { e.preventDefault(); bump(m); }
    else if (e.key === 'Home' && min !== null) { e.preventDefault(); input.value = show(min, true); commit(min); }
    else if (e.key === 'End' && max !== null) { e.preventDefault(); input.value = show(max, true); commit(max); }
  });
  root.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) bump(+b.dataset.step > 0 ? 1 : -1); });
  root.fxSetNumber = n => { const v = round(clamp(num(n))); input.value = show(v, document.activeElement === input); commit(v); };
  input.value = show(value, false); commit(value);
  root.fxGetNumber = () => value;
  fxNumberScrub(root, input, () => value ?? 0, n => root.fxSetNumber(n), step);
}

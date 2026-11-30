// Kalendar (WAI-ARIA APG «Date Picker Dialog» toʻri): oy toʻri, kun tanlash yoki oraliq, oy/yil koʻrinishi. Hafta Dushanbadan.
// Ulanish: <div class="fx-calendar" data-fx-calendar data-value="2026-10-17"> — hamma narsani xulq chizadi. Atributlar:
// data-mode="single|range|month|multiple", data-value (ISO; multiple — vergul bilan bir nechta) yoki data-start/data-end, data-min/data-max (ISO), data-disabled="ISO,ISO",
// data-off-days="6,7" (haftaning oʻchirilgan kunlari, 1=Du), data-months="1|2", data-footer="today clear".
// Klaviatura: ←→ kun, ↑↓ hafta, Home/End haftaning boshi/oxiri, PgUp/PgDn oy, Shift+PgUp/PgDn yil, Enter/Boʻshliq tanlaydi, Esc — yuqori koʻrinishdan qaytadi.
// Hodisa: «change» (bubbles) — detail {value}, {start, end} yoki {values} (multiple: kun bosilsa qoʻshiladi/olib tashlanadi); element.fxSet(a, b) qiymat qoʻyadi; fxGo(iso) oyga oʻtadi.
// Hafta raqamlari (4.98): data-weeknums — chapda ISO hafta raqami (th scope=row). Yil va oʻn yillik (4.100): data-mode="year" — faqat yil (qiymat «2026»),
// data-level="decade|year|month" — boshlangʻich koʻrinish (tugʻilgan sana: oʻn yilliklar → yil → oy → kun); yillar sarlavhasi bosilsa — oʻn yilliklar (120 yil).
// Shu fayldagi fxd* yordamchilar datepicker/daterange/dateinput bilan umumiy (foxui.js bitta modul).
const FXD_MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktyabr', 'Noyabr', 'Dekabr'];
const FXD_DAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
const FXD_DAYS_LONG = ['dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba', 'yakshanba'];
const fxdPad = n => String(n).padStart(2, '0');
const fxdIso = d => `${d.getFullYear()}-${fxdPad(d.getMonth() + 1)}-${fxdPad(d.getDate())}`;
function fxdParse(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
}
const fxdShow = d => `${fxdPad(d.getDate())}.${fxdPad(d.getMonth() + 1)}.${d.getFullYear()}`;
const fxdDow = d => (d.getDay() + 6) % 7;
const fxdAddDays = (d, n) => { const r = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return r; };
function fxdAddMonths(d, n) { const r = new Date(d.getFullYear(), d.getMonth() + n, 1); r.setDate(Math.min(d.getDate(), new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate())); return r; }
const fxdToday = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
const fxdWeek = d => { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - fxdDow(d)), w1 = new Date(t.getFullYear(), 0, 4); return 1 + Math.round(((t - w1) / 864e5 - 3 + fxdDow(w1)) / 7); };
const fxdNameLong = d => `${d.getDate()}-${FXD_MONTHS[d.getMonth()].toLowerCase()} ${d.getFullYear()}, ${FXD_DAYS_LONG[fxdDow(d)]}`;
const FXD_CHEV = d => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function calendar(root) {
  if (root.fxSet) return;
  const mode = root.dataset.mode || 'single', nMonths = mode === 'range' ? Math.min(2, +root.dataset.months || 1) : 1;
  const base = mode === 'month' ? 'months' : mode === 'year' ? 'years' : 'days', weeknums = root.hasAttribute('data-weeknums');
  const dis = new Set((root.dataset.disabled || '').split(',').map(s => s.trim()).filter(Boolean));
  const off = new Set((root.dataset.offDays || '').split(',').map(s => +s.trim()).filter(Boolean));
  const min = () => fxdParse(root.dataset.min), max = () => fxdParse(root.dataset.max);
  const footer = (root.dataset.footer || '').split(/\s+/).filter(Boolean);
  const uid = 'fxc' + Math.random().toString(36).slice(2, 7);
  const parseV = s => fxdParse(mode === 'month' && /^\d{4}-\d{2}$/.test(s || '') ? s + '-01' : mode === 'year' && /^\d{4}$/.test(s || '') ? s + '-01-01' : s);
  const multi = new Set(mode === 'multiple' ? (root.dataset.value || '').split(',').map(s => s.trim()).filter(s => fxdParse(s)) : []);
  let sel = mode === 'multiple' ? null : parseV(root.dataset.value || root.dataset.start), end = fxdParse(root.dataset.end), hover = null;
  let focus = sel || fxdParse([...multi].sort()[0]) || fxdToday(), level = { decade: 'decades', year: 'years', month: 'months' }[root.dataset.level] || base, wantFocus = false;
  if (mode === 'year' && level !== 'decades') level = 'years';
  let view = new Date(focus.getFullYear(), focus.getMonth(), 1);
  const isOff = d => { const k = fxdIso(d), a = min(), b = max(); return dis.has(k) || off.has(fxdDow(d) + 1) || (a && d < a) || (b && d > b); };
  const same = (a, b) => a && b && a.getTime() === b.getTime();

  function dayCell(d, inMonth, m) {
    const k = fxdIso(d), td = document.createElement('td'); td.className = 'fx-calendar__cell'; td.setAttribute('role', 'gridcell');
    if (!inMonth && nMonths > 1) return td;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-calendar__day'; b.dataset.date = k; b.textContent = d.getDate();
    b.setAttribute('aria-label', fxdNameLong(d));
    b.tabIndex = same(d, focus) ? 0 : -1;
    if (!inMonth) b.dataset.outside = '';
    if (same(d, fxdToday())) { b.dataset.today = ''; b.setAttribute('aria-current', 'date'); }
    if (isOff(d)) { b.setAttribute('aria-disabled', 'true'); b.dataset.disabled = ''; }
    const a0 = sel, b0 = mode === 'range' ? (end || (sel && hover && hover > sel ? hover : null)) : null;
    let picked = false;
    if (mode === 'range') {
      if (same(d, a0)) { td.dataset.rangeStart = ''; picked = true; }
      if (b0 && same(d, b0)) { td.dataset.rangeEnd = ''; picked = true; }
      if (a0 && b0 && d > a0 && d < b0) td.dataset.inRange = '';
      if (a0 && b0 && !same(a0, b0)) { if (same(d, a0)) td.dataset.band = 'start'; if (same(d, b0)) td.dataset.band = 'end'; }
      if (!end && b0) td.dataset.preview = '';
    } else picked = mode === 'multiple' ? multi.has(k) : same(d, sel);
    if (picked) b.dataset.selected = '';
    td.setAttribute('aria-selected', String(picked));
    td.append(b); return td;
  }

  function monthGrid(first) {
    const y = first.getFullYear(), mo = first.getMonth();
    const tb = document.createElement('table'); tb.className = 'fx-calendar__grid'; tb.setAttribute('role', 'grid');
    tb.setAttribute('aria-label', `${FXD_MONTHS[mo]} ${y}`); if (mode === 'multiple') tb.setAttribute('aria-multiselectable', 'true');
    const hr = (weeknums ? '<th scope="col" class="fx-calendar__dow fx-calendar__wk" abbr="hafta raqami">Hf</th>' : '') + FXD_DAYS.map((n, i) => `<th scope="col" class="fx-calendar__dow" abbr="${FXD_DAYS_LONG[i]}">${n}</th>`).join('');
    tb.innerHTML = `<thead><tr>${hr}</tr></thead><tbody></tbody>`;
    const bodyEl = tb.tBodies[0]; let d = fxdAddDays(first, -fxdDow(first));
    for (let r = 0; r < 6; r++) {
      const tr = document.createElement('tr');
      if (weeknums) { const w = fxdWeek(d), th = document.createElement('th'); th.scope = 'row'; th.className = 'fx-calendar__wk'; th.textContent = w; th.setAttribute('aria-label', `${w}-hafta`); tr.append(th); }
      for (let c = 0; c < 7; c++) { tr.append(dayCell(d, d.getMonth() === mo, mo)); d = fxdAddDays(d, 1); }
      bodyEl.append(tr);
    }
    return tb;
  }

  function grid3(items, cur, kind) { // oy yoki yil toʻri: 4 qator x 3 ustun
    const tb = document.createElement('table'); tb.className = 'fx-calendar__grid'; tb.dataset.kind = kind; tb.setAttribute('role', 'grid');
    tb.setAttribute('aria-label', kind === 'months' ? `Oy tanlaş, ${view.getFullYear()}` : kind === 'decades' ? 'Ön yillik tanlaş' : 'Yil tanlaş');
    const body = document.createElement('tbody'); tb.append(body);
    for (let r = 0; r < 4; r++) {
      const tr = document.createElement('tr');
      for (let c = 0; c < 3; c++) {
        const it = items[r * 3 + c], td = document.createElement('td'); td.className = 'fx-calendar__cell'; td.setAttribute('role', 'gridcell');
        const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-calendar__day'; b.dataset.pick = it.v; b.textContent = it.t; b.tabIndex = it.v === cur ? 0 : -1;
        if (it.now) { b.dataset.today = ''; b.setAttribute('aria-current', 'date'); }
        const picked = it.sel; if (picked) b.dataset.selected = ''; td.setAttribute('aria-selected', String(!!picked));
        td.append(b); tr.append(td);
      }
      body.append(tr);
    }
    return tb;
  }

  function render() {
    const y = view.getFullYear(), now = fxdToday();
    let title, nav = ['Oldingi', 'Keyingi'];
    const wrap = document.createElement('div'); wrap.className = 'fx-calendar__months';
    if (level === 'days') {
      for (let i = 0; i < nMonths; i++) { const f = new Date(view.getFullYear(), view.getMonth() + i, 1); const g = document.createElement('div'); g.className = 'fx-calendar__month'; g.append(monthGrid(f)); wrap.append(g); }
      const last = new Date(y, view.getMonth() + nMonths - 1, 1);
      title = nMonths > 1 ? (last.getFullYear() === y ? `${FXD_MONTHS[view.getMonth()]} – ${FXD_MONTHS[last.getMonth()]} ${y}` : `${FXD_MONTHS[view.getMonth()]} ${y} – ${FXD_MONTHS[last.getMonth()]} ${last.getFullYear()}`) : `${FXD_MONTHS[view.getMonth()]} ${y}`;
      nav = ['Oldingi oy', 'Keyingi oy'];
    } else if (level === 'months') {
      const items = FXD_MONTHS.map((t, i) => ({ t, v: i, now: now.getFullYear() === y && now.getMonth() === i, sel: mode === 'month' ? (sel && sel.getFullYear() === y && sel.getMonth() === i) : (focus.getFullYear() === y && focus.getMonth() === i && false) }));
      const g = document.createElement('div'); g.className = 'fx-calendar__month'; g.append(grid3(items, focus.getMonth(), 'months')); wrap.append(g);
      title = String(y); nav = ['Oldingi yil', 'Keyingi yil'];
    } else if (level === 'years') {
      const y0 = Math.floor(y / 12) * 12;
      const items = Array.from({ length: 12 }, (_, i) => ({ t: String(y0 + i), v: y0 + i, now: now.getFullYear() === y0 + i, sel: sel && sel.getFullYear() === y0 + i && (mode === 'month' || mode === 'year') }));
      const g = document.createElement('div'); g.className = 'fx-calendar__month'; g.append(grid3(items, focus.getFullYear(), 'years')); wrap.append(g);
      title = `${y0} – ${y0 + 11}`; nav = ['Oldingi yillar', 'Keyingi yillar'];
    } else { // oʻn yilliklar: 12 ta, 120 yil
      const c0 = Math.floor(y / 120) * 120, fd = Math.floor(focus.getFullYear() / 10) * 10;
      const items = Array.from({ length: 12 }, (_, i) => ({ t: `${c0 + i * 10}–${c0 + i * 10 + 9}`, v: c0 + i * 10, now: Math.floor(now.getFullYear() / 10) * 10 === c0 + i * 10, sel: sel && Math.floor(sel.getFullYear() / 10) * 10 === c0 + i * 10 }));
      const g = document.createElement('div'); g.className = 'fx-calendar__month'; g.append(grid3(items, fd, 'decades')); wrap.append(g);
      title = `${c0} – ${c0 + 119}`; nav = ['Oldingi 120 yil', 'Keyingi 120 yil'];
    }
    const head = document.createElement('div'); head.className = 'fx-calendar__head';
    head.innerHTML = `<button type="button" class="fx-calendar__nav" data-nav="-1" aria-label="${nav[0]}">${FXD_CHEV('M12 5l-5 5 5 5')}</button>` +
      `<button type="button" class="fx-calendar__title" id="${uid}-t" aria-live="polite"${level === 'decades' ? ' disabled' : ''}>${title}</button>` +
      `<button type="button" class="fx-calendar__nav" data-nav="1" aria-label="${nav[1]}">${FXD_CHEV('M8 5l5 5-5 5')}</button>`;
    const kids = [head, wrap];
    if (footer.length && level === base) {
      const f = document.createElement('div'); f.className = 'fx-calendar__foot';
      f.innerHTML = (mode === 'multiple' ? `<span class="fx-calendar__count" aria-live="polite">${multi.size ? `${multi.size} kun tanlandi` : 'Kun tanlanmagan'}</span>` : '') + (footer.includes('clear') ? '<button type="button" class="fx-btn" data-variant="ghost" data-size="sm" data-act="clear">Tozalaş</button>' : '') + (footer.includes('today') ? `<button type="button" class="fx-btn" data-variant="ghost" data-size="sm" data-act="today">${mode === 'month' ? 'Şu oy' : mode === 'year' ? 'Şu yil' : 'Bugun'}</button>` : '');
      kids.push(f);
    }
    root.replaceChildren(...kids);
    if (wantFocus) { wantFocus = false; (root.querySelector('.fx-calendar__day[tabindex="0"]') || root.querySelector('.fx-calendar__day'))?.focus(); }
  }

  const emit = () => root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: mode === 'multiple' ? { values: [...multi].sort() } : mode === 'range' ? { start: sel ? fxdIso(sel) : '', end: end ? fxdIso(end) : '' } : { value: sel ? fxdIso(sel).slice(0, mode === 'month' ? 7 : mode === 'year' ? 4 : 10) : '' } }));
  function pickDay(d) {
    if (isOff(d)) return;
    focus = d; if (d.getMonth() !== view.getMonth() && nMonths === 1) view = new Date(d.getFullYear(), d.getMonth(), 1);
    if (mode === 'range') {
      if (!sel || end) { sel = d; end = null; hover = null; } else { if (d < sel) { end = sel; sel = d; } else end = d; hover = null; }
      wantFocus = true; render(); if (end || !sel) emit(); else root.dispatchEvent(new CustomEvent('fx-range-start', { bubbles: true, detail: { start: fxdIso(sel) } }));
    } else if (mode === 'multiple') { const k = fxdIso(d); multi.has(k) ? multi.delete(k) : multi.add(k); wantFocus = true; render(); emit(); }
    else { sel = d; wantFocus = true; render(); emit(); }
  }
  function pickMonthYear(v) {
    if (level === 'decades') { const yy = Math.min(+v + 9, Math.max(+v, focus.getFullYear())); view = new Date(yy, view.getMonth(), 1); focus = new Date(yy, focus.getMonth(), 1); level = 'years'; wantFocus = true; return render(); }
    if (level === 'years' && mode === 'year') { focus = new Date(+v, 0, 1); view = new Date(+v, 0, 1); sel = focus; wantFocus = true; render(); return emit(); }
    if (level === 'years') { view = new Date(+v, view.getMonth(), 1); focus = new Date(+v, focus.getMonth(), 1); level = 'months'; wantFocus = true; return render(); }
    focus = new Date(view.getFullYear(), +v, 1); view = new Date(view.getFullYear(), +v, 1);
    if (mode === 'month') { sel = focus; wantFocus = true; render(); emit(); } else { level = 'days'; wantFocus = true; render(); }
  }
  function move(next) { // fokusni boshqa sanaga oʻtkazadi; kerak boʻlsa koʻrinishni siljitadi
    focus = next;
    if (level === 'days') {
      const lo = view, hi = new Date(view.getFullYear(), view.getMonth() + nMonths, 0);
      if (focus < lo || focus > hi) view = new Date(focus.getFullYear(), focus.getMonth() - (focus > hi ? nMonths - 1 : 0), 1);
    } else view = new Date(focus.getFullYear(), focus.getMonth(), 1);
    if (mode === 'range' && sel && !end) hover = focus;
    wantFocus = true; render();
  }
  function shift(dir) { // ‹ › tugmalari
    if (level === 'days') { view = new Date(view.getFullYear(), view.getMonth() + dir, 1); focus = fxdAddMonths(focus, dir); if (nMonths > 1) focus = new Date(view.getFullYear(), view.getMonth(), Math.min(focus.getDate(), 28)); }
    else if (level === 'months') { view = new Date(view.getFullYear() + dir, view.getMonth(), 1); focus = fxdAddMonths(focus, dir * 12); }
    else if (level === 'years') { view = new Date(view.getFullYear() + dir * 12, view.getMonth(), 1); focus = new Date(focus.getFullYear() + dir * 12, focus.getMonth(), 1); }
    else { view = new Date(view.getFullYear() + dir * 120, view.getMonth(), 1); focus = new Date(focus.getFullYear() + dir * 120, focus.getMonth(), 1); }
    render();
  }

  root.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t || !root.contains(t)) return;
    if (t.dataset.nav) return shift(+t.dataset.nav);
    if (t.classList.contains('fx-calendar__title')) { level = level === 'days' ? 'months' : level === 'months' ? 'years' : 'decades'; wantFocus = false; return render(); }
    if (t.dataset.date) return pickDay(fxdParse(t.dataset.date));
    if (t.dataset.pick != null) return pickMonthYear(t.dataset.pick);
    if (t.dataset.act === 'clear') { sel = null; end = null; multi.clear(); render(); emit(); }
    if (t.dataset.act === 'today') { const n = fxdToday(); view = new Date(n.getFullYear(), n.getMonth(), 1); if (mode === 'month' || mode === 'year') { focus = n; view = new Date(n.getFullYear(), n.getMonth(), 1); sel = new Date(n.getFullYear(), mode === 'year' ? 0 : n.getMonth(), 1); render(); emit(); } else { level = 'days'; pickDay(n); } }
  });
  root.addEventListener('mouseover', e => {
    if (mode !== 'range' || !sel || end) return;
    const b = e.target.closest('.fx-calendar__day[data-date]'); if (!b) return;
    const d = fxdParse(b.dataset.date); if (same(d, hover)) return; hover = d;
    for (const td of root.querySelectorAll('.fx-calendar__cell')) { const bb = td.firstElementChild; if (!bb?.dataset.date) continue; const x = fxdParse(bb.dataset.date); td.toggleAttribute('data-in-range', x > sel && x < hover); td.toggleAttribute('data-range-end', hover > sel && same(x, hover)); td.toggleAttribute('data-preview', hover > sel); }
  });
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && level !== base) { e.stopPropagation(); level = base; wantFocus = true; return render(); }
    const b = e.target.closest?.('.fx-calendar__day'); if (!b) return;
    const k = e.key, cur = level === 'days' ? fxdParse(b.dataset.date) : level === 'months' ? new Date(view.getFullYear(), +b.dataset.pick, 1) : new Date(+b.dataset.pick, level === 'decades' ? focus.getMonth() : 0, 1);
    let n = null;
    if (level === 'days') {
      if (k === 'ArrowLeft') n = fxdAddDays(cur, -1); else if (k === 'ArrowRight') n = fxdAddDays(cur, 1);
      else if (k === 'ArrowUp') n = fxdAddDays(cur, -7); else if (k === 'ArrowDown') n = fxdAddDays(cur, 7);
      else if (k === 'Home') n = fxdAddDays(cur, -fxdDow(cur)); else if (k === 'End') n = fxdAddDays(cur, 6 - fxdDow(cur));
      else if (k === 'PageUp') n = fxdAddMonths(cur, e.shiftKey ? -12 : -1); else if (k === 'PageDown') n = fxdAddMonths(cur, e.shiftKey ? 12 : 1);
    } else {
      const unit = level === 'months' ? (x, c) => new Date(x.getFullYear(), x.getMonth() + c, 1) : level === 'decades' ? (x, c) => new Date(Math.floor(x.getFullYear() / 10) * 10 + c * 10, 0, 1) : (x, c) => new Date(x.getFullYear() + c, 0, 1);
      const idx = level === 'months' ? cur.getMonth() : level === 'decades' ? (Math.floor(cur.getFullYear() / 10) * 10 - Math.floor(cur.getFullYear() / 120) * 120) / 10 : cur.getFullYear() - Math.floor(cur.getFullYear() / 12) * 12;
      if (k === 'ArrowLeft') n = unit(cur, -1); else if (k === 'ArrowRight') n = unit(cur, 1); else if (k === 'ArrowUp') n = unit(cur, -3); else if (k === 'ArrowDown') n = unit(cur, 3);
      else if (k === 'PageUp') n = unit(cur, -12); else if (k === 'PageDown') n = unit(cur, 12);
      else if (k === 'Home') n = unit(cur, -(idx % 3));
      else if (k === 'End') n = unit(cur, 2 - (idx % 3));
    }
    if (n) { e.preventDefault(); move(n); }
  });

  root.fxSet = (a, b) => {
    if (mode === 'multiple') { multi.clear(); for (const s of (Array.isArray(a) ? a : String(a || '').split(','))) if (fxdParse(String(s).trim())) multi.add(String(s).trim()); a = [...multi].sort()[0] || null; }
    sel = typeof a === 'string' ? parseV(a) : a || null; end = mode === 'range' ? (typeof b === 'string' ? fxdParse(b) : b || null) : null; hover = null;
    if (sel) { focus = sel; view = new Date(sel.getFullYear(), sel.getMonth(), 1); } else { focus = fxdToday(); view = new Date(focus.getFullYear(), focus.getMonth(), 1); }
    level = base; render();
  };
  root.fxFocus = () => { wantFocus = true; render(); };
  root.fxGet = () => ({ start: sel ? fxdIso(sel) : '', end: end ? fxdIso(end) : '', values: [...multi].sort() });
  root.setAttribute('role', 'group'); if (!root.hasAttribute('aria-label')) root.setAttribute('aria-label', mode === 'range' ? 'Sana oraliği kalendari' : mode === 'multiple' ? 'Bir neçta kun tanlaş kalendari' : mode === 'month' ? 'Oy tanlaş kalendari' : mode === 'year' ? 'Yil tanlaş' : 'Kalendar');
  render();
}

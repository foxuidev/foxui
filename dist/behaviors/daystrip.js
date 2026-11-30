// Kunlar tasmasi (4.104): <div class="fx-daystrip" data-fx-daystrip data-value="2026-10-20" [data-name] [data-min] [data-max] [data-marks="ISO,ISO"]
//   [data-disabled="ISO,…"] [data-off-days="7"] [data-align="week|today"] aria-label="Bron sanasi"></div> — hamma narsani xulq chizadi.
// APG radio group: bitta Tab bekati, ← → kun (hafta chetidan oʻtsa — keyingi/oldingi hafta), Home/End — hafta boshi/oxiri, PgUp/PgDn — hafta,
// Boʻshliq/Enter — tanlaydi (strelka tanlovni ham suradi). ‹ › tugmalari — hafta. Hodisa «change» {value}; yashirin input (data-name).
// element.fxSetDay(iso). Kalendardagi fxd* yordamchilardan foydalanadi (foxui.js bitta modul).
export function daystrip(root) {
  if (root.fxSetDay) return;
  const parse = s => fxdParse(s), min = parse(root.dataset.min), max = parse(root.dataset.max);
  const set = s => new Set((s || '').split(',').map(x => x.trim()).filter(Boolean));
  const marks = set(root.dataset.marks), dis = set(root.dataset.disabled), off = new Set([...set(root.dataset.offDays)].map(Number));
  const rolling = root.dataset.align === 'today';
  const isOff = d => dis.has(fxdIso(d)) || off.has(fxdDow(d) + 1) || (min && d < min) || (max && d > max);
  let sel = parse(root.dataset.value), focus = sel || fxdToday(), wantFocus = false;
  const anchorOf = d => rolling ? fxdAddDays(fxdToday(), Math.floor(Math.round((d - fxdToday()) / 864e5) / 7) * 7) : fxdAddDays(d, -fxdDow(d));
  let start = anchorOf(focus);
  let hid = root.querySelector('input[type="hidden"]');
  if (root.dataset.name && !hid) { hid = document.createElement('input'); hid.type = 'hidden'; hid.name = root.dataset.name; }
  const uid = 'fxds' + Math.random().toString(36).slice(2, 7);
  const chev = d => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function render() {
    const days = Array.from({ length: 7 }, (_, i) => fxdAddDays(start, i)), end = days[6], today = fxdToday();
    const t = start.getMonth() === end.getMonth() ? `${FXD_MONTHS[start.getMonth()]} ${start.getFullYear()}` : `${FXD_MONTHS[start.getMonth()]} – ${FXD_MONTHS[end.getMonth()]} ${end.getFullYear()}`;
    if (!days.some(d => d.getTime() === focus.getTime())) focus = days.find(d => !isOff(d)) || days[0];
    const head = `<div class="fx-daystrip__head"><p class="fx-daystrip__title" id="${uid}-t" aria-live="polite">${t}</p>` +
      `<button type="button" class="fx-daystrip__nav" data-week="-1" aria-label="Oldingi hafta"${min && fxdAddDays(start, -1) < min ? ' disabled' : ''}>${chev('M12 5l-5 5 5 5')}</button>` +
      `<button type="button" class="fx-daystrip__nav" data-week="1" aria-label="Keyingi hafta"${max && fxdAddDays(end, 1) > max ? ' disabled' : ''}>${chev('M8 5l5 5-5 5')}</button></div>`;
    const list = days.map(d => {
      const k = fxdIso(d), on = sel && d.getTime() === sel.getTime(), isT = d.getTime() === today.getTime(), o = isOff(d), m = marks.has(k);
      const lbl = `${fxdNameLong(d)}${isT ? ', bugun' : ''}${m ? ', bron bor' : ''}${o ? ', yopiq' : ''}`;
      return `<button type="button" class="fx-daystrip__day" role="radio" data-date="${k}" aria-checked="${!!on}" aria-label="${lbl}" tabindex="${d.getTime() === focus.getTime() ? 0 : -1}"${isT ? ' data-today' : ''}${m ? ' data-mark' : ''}${o ? ' aria-disabled="true"' : ''}>` +
        `<span class="fx-daystrip__dow" aria-hidden="true">${FXD_DAYS[fxdDow(d)]}</span><span class="fx-daystrip__num" aria-hidden="true">${d.getDate()}</span><span class="fx-daystrip__sub" aria-hidden="true">${isT ? 'Bugun' : o ? 'yopiq' : ''}</span></button>`;
    }).join('');
    root.innerHTML = head + `<div class="fx-daystrip__days" role="radiogroup" aria-labelledby="${uid}-t">${list}</div>`;
    if (hid) root.append(hid);
    if (wantFocus) { wantFocus = false; root.querySelector('.fx-daystrip__day[tabindex="0"]')?.focus(); }
  }
  const choose = d => {
    if (isOff(d)) return;
    const ch = !sel || sel.getTime() !== d.getTime(); sel = d; focus = d; if (hid) hid.value = fxdIso(d);
    wantFocus = true; render();
    if (ch) root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { value: fxdIso(d) } }));
  };
  const go = (d, pick) => {
    if ((min && d < min) || (max && d > max)) return;
    focus = d; if (d < start || d > fxdAddDays(start, 6)) start = anchorOf(d);
    if (pick && !isOff(d)) return choose(d);
    wantFocus = true; render();
  };
  root.addEventListener('click', e => {
    const w = e.target.closest('[data-week]'); if (w) { start = fxdAddDays(start, 7 * +w.dataset.week); focus = fxdAddDays(focus, 7 * +w.dataset.week); return render(); }
    const b = e.target.closest('.fx-daystrip__day'); if (b && root.contains(b)) choose(fxdParse(b.dataset.date));
  });
  root.addEventListener('keydown', e => {
    const b = e.target.closest?.('.fx-daystrip__day'); if (!b) return;
    const cur = fxdParse(b.dataset.date), k = e.key;
    const n = k === 'ArrowRight' ? fxdAddDays(cur, 1) : k === 'ArrowLeft' ? fxdAddDays(cur, -1) : k === 'PageDown' ? fxdAddDays(cur, 7) : k === 'PageUp' ? fxdAddDays(cur, -7)
      : k === 'Home' ? start : k === 'End' ? fxdAddDays(start, 6) : null;
    if (n) { e.preventDefault(); go(n, k.startsWith('Arrow')); }
    else if (k === ' ' || k === 'Enter') { e.preventDefault(); choose(cur); }
  });
  root.fxSetDay = iso => { const d = parse(iso); if (!d) return; sel = d; focus = d; start = anchorOf(d); if (hid) hid.value = iso; render(); };
  if (!root.hasAttribute('role')) root.setAttribute('role', 'group');
  if (hid && sel) hid.value = fxdIso(sel);
  render();
}

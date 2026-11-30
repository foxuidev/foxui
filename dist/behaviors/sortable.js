// Tartiblanadigan roʻyxat. Ulanish: <ul class="fx-sortable" data-fx-sortable> ichida <li class="fx-sortable__item"> > button.fx-sortable__handle (ushlagich) + .fx-sortable__label.
// Klaviatura (ushlagichda): Space/Enter — olish/qoʻyish, ↑ ↓ — bir oʻrin, Home/End — chetga, Esc — bekor (asl tartib), fokus ketsa — qoʻyiladi.
// Sichqoncha/barmoq: ushlagichni sudrash. Har oʻzgarish aria-live (.fx-sortable__live) bilan e'lon qilinadi. Hodisa: fx-sortable-change {order:[matn…]}.
export function sortable(root) {
  const items = () => [...root.querySelectorAll(':scope > .fx-sortable__item')];
  const name = li => li.querySelector('.fx-sortable__label')?.textContent.trim() || li.textContent.trim();
  let live = root.querySelector('.fx-sortable__live');
  if (!live) { live = document.createElement('div'); live.className = 'fx-sortable__live'; root.append(live); }
  live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
  const say = m => { live.textContent = m; };
  const pos = li => `${name(li)}, ${items().indexOf(li) + 1}-örin, ${items().length} tadan`;
  const handleOf = li => li.querySelector('.fx-sortable__handle');
  items().forEach(li => { const h = handleOf(li); if (h) { h.type = 'button'; h.setAttribute('aria-pressed', 'false'); if (!h.hasAttribute('aria-label')) h.setAttribute('aria-label', `Tartibni oʻzgartirish: ${name(li)}`); } });
  const emit = () => root.dispatchEvent(new CustomEvent('fx-sortable-change', { bubbles: true, detail: { order: items().map(name) } }));
  const place = (li, idx) => { const l = items(); idx = Math.max(0, Math.min(l.length - 1, idx)); const ref = l.filter(x => x !== li)[idx]; if (ref) root.insertBefore(li, ref); else root.insertBefore(li, live); };
  let grabbed = null, snapshot = null;
  const drop = (cancel) => {
    if (!grabbed) return; const li = grabbed, h = handleOf(li); grabbed = null;
    li.removeAttribute('data-grabbed'); h.setAttribute('aria-pressed', 'false');
    if (cancel && snapshot) { snapshot.forEach(x => root.insertBefore(x, live)); h.focus(); say(`Bekor qilindi. ${pos(li)}`); }
    else { say(`Qöyildi: ${pos(li)}`); if (snapshot.some((x, k) => x !== items()[k])) emit(); }
    snapshot = null;
  };
  root.addEventListener('keydown', e => {
    const h = e.target.closest('.fx-sortable__handle'); if (!h || !root.contains(h)) return; const li = h.closest('.fx-sortable__item');
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (grabbed) drop(false); else { grabbed = li; snapshot = items(); li.setAttribute('data-grabbed', ''); h.setAttribute('aria-pressed', 'true'); say(`Olindi: ${pos(li)}. Yuqori va pastki strelka bilan siljiting, Space bilan qöying, Esc bilan bekor qiling.`); } return; }
    if (!grabbed) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); drop(true); return; }
    const idx = items().indexOf(li), to = { ArrowUp: idx - 1, ArrowDown: idx + 1, Home: 0, End: items().length - 1 }[e.key];
    if (to === undefined) return; e.preventDefault();
    if (to >= 0 && to < items().length && to !== idx) { place(li, to); h.focus(); say(pos(li)); }
  });
  // fokus roʻyxatdan ketsa — qoʻyiladi (tugmani DOM'da siljitganda fokus qisqa muddat ketadi, shuning uchun keyinroq tekshiriladi)
  root.addEventListener('focusout', () => { if (grabbed) setTimeout(() => { if (grabbed && !root.contains(document.activeElement)) drop(false); }, 60); });
  root.addEventListener('pointerdown', e => {
    const h = e.target.closest('.fx-sortable__handle'); if (!h || !root.contains(h) || e.button > 0) return;
    const li = h.closest('.fx-sortable__item'), before = items(); li.setAttribute('data-grabbed', ''); say(`Olindi: ${pos(li)}`);
    const move = ev => {
      const t = items().find(x => x !== li && ev.clientY >= x.getBoundingClientRect().top && ev.clientY <= x.getBoundingClientRect().bottom); if (!t) return;
      const a = items().indexOf(li), b = items().indexOf(t); root.insertBefore(li, b < a ? t : t.nextSibling);
    };
    const up = () => {
      document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      li.removeAttribute('data-grabbed'); say(`Qöyildi: ${pos(li)}`); if (before.some((x, k) => x !== items()[k])) emit();
    };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); // swap-ok: sudraş vaqtida, up'da olinadi
    e.preventDefault();
  });
}

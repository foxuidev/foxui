// Ichkaridan koʻrish paneli xulqi: [data-peek-open="id"] element (qator/havola) bosilsa panelda .fx-peek__item[data-id] ochiladi,
// ochiq qator aria-current="true" oladi. Panelda [data-peek="prev|next|close"] tugmalari; J/K — keyingi/oldingi, Esc — yopish
// (input ichida emas). Yopilganda fokus ochgan elementga qaytadi; ochilganda — panel sarlavhasiga. Panel yopiqda inert.
// Hodisa: fx-peek-change {id}. Ulanish: <div class="fx-peek" data-fx-peek> … <aside class="fx-peek__panel" aria-label="…">.
export function peek(root) {
  const panel = root.querySelector('.fx-peek__panel'); if (!panel) return;
  const triggers = () => [...root.querySelectorAll('[data-peek-open]')].filter(t => !panel.contains(t) && !t.closest('[hidden]'));
  const items = () => [...panel.querySelectorAll('.fx-peek__item')];
  let cur = null, opener = null;
  panel.inert = true;
  const show = (t, focus) => {
    const id = t.dataset.peekOpen, item = items().find(i => i.dataset.id === id); if (!item) return;
    cur = t;
    for (const x of triggers()) x.toggleAttribute('aria-current', x === t) || x.removeAttribute('aria-current'), x === t && x.setAttribute('aria-current', 'true');
    for (const i of items()) i.hidden = i !== item;
    const all = triggers(), n = all.indexOf(t);
    const c = panel.querySelector('.fx-peek__count'); if (c) c.textContent = `${n + 1} / ${all.length}`;
    const prev = panel.querySelector('[data-peek="prev"]'), next = panel.querySelector('[data-peek="next"]');
    if (prev) prev.disabled = n <= 0; if (next) next.disabled = n >= all.length - 1;
    panel.inert = false; panel.setAttribute('data-open', '');
    if (focus) (item.querySelector('.fx-peek__title') || panel).focus({ preventScroll: true });
    root.dispatchEvent(new CustomEvent('fx-peek-change', { bubbles: true, detail: { id } }));
  };
  const close = () => {
    if (!cur) return;
    for (const x of triggers()) x.removeAttribute('aria-current');
    panel.removeAttribute('data-open'); panel.inert = true;
    (opener || cur).focus?.({ preventScroll: true }); cur = null;
  };
  const go = d => { const all = triggers(), t = all[all.indexOf(cur) + d]; if (t) { opener = t; show(t, false); t.scrollIntoView?.({ block: 'nearest' }); panel.querySelector(`[data-peek="${d > 0 ? 'next' : 'prev'}"]`)?.focus(); } };
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-peek-open]');
    if (t && root.contains(t) && !panel.contains(t)) { if (t.tagName === 'A') e.preventDefault(); opener = t; show(t, true); return; }
    const b = e.target.closest('[data-peek]');
    if (b && panel.contains(b)) { const a = b.dataset.peek; if (a === 'close') close(); else go(a === 'next' ? 1 : -1); }
  });
  root.addEventListener('keydown', e => {
    if (!cur || e.target.closest('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'j' || e.key === 'J') { e.preventDefault(); go(1); }
    else if (e.key === 'k' || e.key === 'K') { e.preventDefault(); go(-1); }
  });
  for (const t of triggers()) if (!t.matches('a, button')) { t.tabIndex = t.tabIndex < 0 ? 0 : t.tabIndex; if (!t.getAttribute('role')) t.setAttribute('role', 'button'); t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.click(); } }); }
}

// Pastga qadalgan yozish oynalari (4.201, Gmail/SLDS «Docked composer»): <div class="fx-minichat" data-fx-minichat data-max="2">
// ichida <section class="fx-minichat__window" data-state="open|minimized|expanded">: sarlavha tugmasi .fx-minichat__toggle (aria-expanded,
// aria-controls → .fx-minichat__body), [data-minichat="expand"] (kattalashtirish, aria-pressed), [data-minichat="close"].
// Yigʻish/ochish sarlavha bosilganda; Esc oyna ichida — yigʻadi va fokus sarlavhaga; ochiq oynalar data-max dan oshsa eng eskisi yigʻiladi.
// Yopilsa oyna olib tashlanadi, fokus qoʻshni oynaga (yoki ildiz oldidagi elementga) oʻtadi. Hodisalar: fx-minichat-close {id},
// fx-minichat-toggle {id, state}. Dasturiy: root.fxMinichat.add(sectionEl) — yangi oyna (oʻngdan), ochiq holda, fokus ichiga.
export function minichat(root) {
  if (root.fxMinichat) return;
  const max = () => Math.max(1, +(root.dataset.max || 3));
  const wins = () => [...root.querySelectorAll(':scope > .fx-minichat__window')];
  let seq = 0; const order = new WeakMap(); const touch = w => order.set(w, ++seq);
  const idOf = w => w.id || w.dataset.id || '';
  const set = (w, state, focusIn) => {
    w.dataset.state = state;
    const t = w.querySelector('.fx-minichat__toggle'), body = w.querySelector('.fx-minichat__body'), ex = w.querySelector('[data-minichat="expand"]');
    const open = state !== 'minimized';
    t?.setAttribute('aria-expanded', String(open));
    if (body) body.hidden = !open;
    ex?.setAttribute('aria-pressed', String(state === 'expanded'));
    if (ex) ex.hidden = !open;
    if (open) { touch(w); limit(w); if (focusIn) (body?.querySelector('textarea, input, [contenteditable], button') || t)?.focus(); }
    root.dispatchEvent(new CustomEvent('fx-minichat-toggle', { bubbles: true, detail: { id: idOf(w), state } }));
  };
  const limit = keep => {
    const open = wins().filter(w => w.dataset.state !== 'minimized');
    open.sort((a, b) => (order.get(a) || 0) - (order.get(b) || 0));
    while (open.length > max()) { const old = open.shift(); if (old === keep) continue; set(old, 'minimized'); }
  };
  const wire = w => {
    const t = w.querySelector('.fx-minichat__toggle'), body = w.querySelector('.fx-minichat__body');
    if (t && body) { if (!body.id) body.id = `fx-minichat-${Math.random().toString(36).slice(2, 8)}`; t.setAttribute('aria-controls', body.id); }
    if (!w.dataset.state) w.dataset.state = 'open';
    touch(w);
    set(w, w.dataset.state);
  };
  root.addEventListener('click', e => {
    const w = e.target.closest('.fx-minichat__window'); if (!w || !root.contains(w)) return;
    if (e.target.closest('.fx-minichat__toggle')) { set(w, w.dataset.state === 'minimized' ? 'open' : 'minimized', w.dataset.state === 'minimized'); return; }
    const a = e.target.closest('[data-minichat]')?.dataset.minichat;
    if (a === 'expand') set(w, w.dataset.state === 'expanded' ? 'open' : 'expanded');
    else if (a === 'close') {
      const list = wins(), i = list.indexOf(w), next = list[i + 1] || list[i - 1];
      const ev = new CustomEvent('fx-minichat-close', { bubbles: true, cancelable: true, detail: { id: idOf(w) } });
      if (!root.dispatchEvent(ev)) return;
      w.remove();
      (next?.querySelector('.fx-minichat__toggle') || root.previousElementSibling?.querySelector?.('button, a') || document.body).focus?.();
    }
  });
  root.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const w = e.target.closest('.fx-minichat__window'); if (!w || w.dataset.state === 'minimized') return;
    e.preventDefault(); set(w, 'minimized'); w.querySelector('.fx-minichat__toggle')?.focus();
  });
  root.addEventListener('focusin', e => { const w = e.target.closest('.fx-minichat__window'); if (w && w.dataset.state !== 'minimized') touch(w); });
  for (const w of wins()) wire(w);
  limit();
  root.fxMinichat = { add(w) { root.append(w); wire(w); set(w, 'open', true); return w; } };
}

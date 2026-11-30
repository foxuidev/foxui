// Toggle guruhi: data-mode="single" (standart) — bittasi bosiq, qayta bosilsa yechiladi (data-required bo'lsa yechilmaydi);
// data-mode="multi" — bir nechtasi. Strelkalar fokusni siljitadi (roving). Ulanish: <div class="fx-togglegroup" role="group" data-fx-togglegroup>.
export function togglegroup(root) {
  const items = () => [...root.querySelectorAll('button.fx-togglegroup__item')]; if (!items().length) return;
  const multi = root.dataset.mode === 'multi';
  const rove = f => { for (const b of items()) b.tabIndex = b === f ? 0 : -1; };
  rove(items().find(b => b.getAttribute('aria-pressed') === 'true') || items()[0]);
  const emit = () => root.dispatchEvent(new CustomEvent('fx-togglegroup-change', { bubbles: true, detail: { values: items().filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.value || b.textContent.trim()) } }));
  root.addEventListener('click', e => {
    const b = e.target.closest('button.fx-togglegroup__item'); if (!b || b.disabled) return;
    const on = b.getAttribute('aria-pressed') === 'true';
    if (multi) b.setAttribute('aria-pressed', String(!on));
    else { if (on && root.hasAttribute('data-required')) return; for (const x of items()) x.setAttribute('aria-pressed', String(x === b && !on)); }
    rove(b); emit();
  });
  root.addEventListener('keydown', e => {
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], l = items().filter(b => !b.disabled), i = l.indexOf(document.activeElement);
    if (k && i >= 0) { e.preventDefault(); const n = l[(i + k + l.length) % l.length]; rove(n); n.focus(); }
  });
}

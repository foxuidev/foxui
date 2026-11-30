// Reaksiyalar paneli: tugma bosilsa aria-pressed almashadi, son ±1. Ulanish: <div class="fx-reactbar" role="group" data-fx-reactbar>
// ichida <button class="fx-reactbar__item" aria-pressed data-label="Yoqdi"><span class="fx-reactbar__emoji"> + <span class="fx-reactbar__count">.
// Hodisa: fx-reactbar-change {value, pressed, count}. aria-label: «Yoqdi, 5 kishi, siz ham bosgansiz».
export function reactbar(root) {
  const label = b => { const c = +b.querySelector('.fx-reactbar__count')?.textContent || 0, on = b.getAttribute('aria-pressed') === 'true'; b.setAttribute('aria-label', `${b.dataset.label || b.textContent.trim()}, ${c} kishi${on ? ', siz ham bosgansiz' : ''}`); };
  root.querySelectorAll('.fx-reactbar__item').forEach(label);
  root.addEventListener('click', e => {
    const b = e.target.closest('.fx-reactbar__item'); if (!b || !root.contains(b) || b.disabled) return;
    const on = b.getAttribute('aria-pressed') !== 'true', cEl = b.querySelector('.fx-reactbar__count'), c = Math.max(0, (+cEl?.textContent || 0) + (on ? 1 : -1));
    b.setAttribute('aria-pressed', String(on)); if (cEl) cEl.textContent = c; label(b);
    root.dispatchEvent(new CustomEvent('fx-reactbar-change', { bubbles: true, detail: { value: b.dataset.value || b.dataset.label, pressed: on, count: c } }));
  });
}

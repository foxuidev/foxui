// Kontekst menyu xulqi: maydonda oʻng tugma (contextmenu), sensorda uzoq bosish (~500 ms) yoki klaviaturada Shift+F10 / ContextMenu tugmasi
// data-fx-context="menyu-id" ko'rsatgan .fx-menu[data-context][popover]ni kursor oʻrnida ochadi (ekran chetiga sigʻmasa suriladi).
// Menyu klaviaturasi — data-fx-menu xulqi (↑ ↓, Esc). Maydon tabindex="0" olishi kerak. Menyu yopilganda fokus maydonga qaytadi.
// Hodisa: fx-context-open {target} — qaysi element ustida ochilgani (ilova menyuni shunga moslaydi). Ulanish: <div class="fx-context" data-fx-context="m">.
export function context(root) {
  const menu = document.getElementById(root.dataset.fxContext); if (!menu) return;
  menu.setAttribute('data-context', '');
  const openAt = (x, y, target) => {
    root.dispatchEvent(new CustomEvent('fx-context-open', { bubbles: true, detail: { target } }));
    if (menu.matches(':popover-open')) menu.hidePopover();
    menu.showPopover();
    const w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.insetInlineStart = Math.max(4, Math.min(x, innerWidth - w - 4)) + 'px';
    menu.style.insetBlockStart = Math.max(4, Math.min(y, innerHeight - h - 4)) + 'px';
    root.setAttribute('data-context-open', '');
  };
  menu.addEventListener('toggle', e => { if (e.newState === 'closed') { root.removeAttribute('data-context-open'); if (root.contains(document.activeElement) || document.activeElement === document.body || menu.contains(document.activeElement)) root.focus({ preventScroll: true }); } });
  root.addEventListener('contextmenu', e => { if (e.shiftKey && e.ctrlKey) return; e.preventDefault(); if (e.clientX === 0 && e.clientY === 0 && e.button !== 2) return; openAt(e.clientX, e.clientY, e.target); });
  root.addEventListener('keydown', e => {
    if (!((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu')) return;
    e.preventDefault();
    const t = e.target.closest?.('[data-context-target]') || e.target, r = t.getBoundingClientRect();
    openAt(r.left + Math.min(r.width / 2, 24), r.bottom - Math.min(r.height / 2, 8), t);
  });
  let timer, sx, sy;
  const clear = () => clearTimeout(timer);
  root.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; sx = e.clientX; sy = e.clientY; clear(); timer = setTimeout(() => openAt(sx, sy, e.target), 500); });
  root.addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8) clear(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) root.addEventListener(ev, clear);
}

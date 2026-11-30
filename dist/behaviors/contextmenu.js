// Kontekst menyu (4.147): <div class="fx-contextmenu" data-fx-contextmenu data-menu="<fx-menu id>"> ichida nishonlar .fx-contextmenu__target
// (tabindex="0", ixtiyoriy). Ochiladi: oʻng tugma (kursor joyida), uzoq bosish ~550 ms (barmoq), Shift+F10 yoki ContextMenu tugmasi (fokusdagi
// nishon ostida). Menyu — popover fx-menu (data-fx-menu): fokus birinchi bandga, ↑ ↓, Esc, tashqariga bosish — menu xulqida. Yopilganda fokus
// nishonga qaytadi. Hodisa «fx-contextmenu-open» {target, menu}; ilova menu.fxContextTarget'dan qaysi qator ekanini oladi.
export function contextmenu(root) {
  const menu = document.getElementById(root.dataset.menu || '');
  if (!menu) return;
  menu.classList.add('fx-contextmenu__menu');
  let invoker = null, timer = 0, start = null;
  const open = (x, y, target) => {
    for (const t of root.querySelectorAll('[data-context-open]')) t.removeAttribute('data-context-open');
    invoker = target || root;
    target?.setAttribute('data-context-open', '');
    menu.fxContextTarget = target || null;
    menu.style.setProperty('--_x', `${x}px`); menu.style.setProperty('--_y', `${y}px`);
    if (menu.matches(':popover-open')) menu.hidePopover();
    menu.showPopover();
    // ekrandan chiqmasin
    const r = menu.getBoundingClientRect(), m = 8;
    if (r.right > innerWidth - m) menu.style.setProperty('--_x', `${Math.max(m, x - r.width)}px`);
    if (r.bottom > innerHeight - m) menu.style.setProperty('--_y', `${Math.max(m, y - r.height)}px`);
    root.dispatchEvent(new CustomEvent('fx-contextmenu-open', { bubbles: true, detail: { target: target || null, menu } }));
  };
  const targetOf = el => el?.closest?.('.fx-contextmenu__target');
  root.addEventListener('contextmenu', e => {
    e.preventDefault();
    const t = targetOf(e.target);
    if (e.clientX || e.clientY) open(e.clientX, e.clientY, t);
    else { const r = (t || root).getBoundingClientRect(); open(r.left + 8, r.bottom, t); }
  });
  root.addEventListener('keydown', e => {
    if (!((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu')) return;
    e.preventDefault();
    const t = targetOf(document.activeElement), r = (t || root).getBoundingClientRect();
    open(r.left + 8, r.bottom, t);
  });
  root.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    start = [e.clientX, e.clientY];
    const t = targetOf(e.target);
    timer = setTimeout(() => { timer = 0; open(start[0], start[1], t); navigator.vibrate?.(10); }, 550);
  });
  const cancel = () => { clearTimeout(timer); timer = 0; };
  root.addEventListener('pointermove', e => { if (timer && start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10) cancel(); });
  root.addEventListener('pointerup', cancel); root.addEventListener('pointercancel', cancel);
  menu.addEventListener('toggle', e => {
    if (e.newState !== 'closed') return;
    for (const t of root.querySelectorAll('[data-context-open]')) t.removeAttribute('data-context-open');
    if (invoker && (document.activeElement === document.body || menu.contains(document.activeElement) || !document.activeElement)) (invoker.matches('[tabindex], a, button') ? invoker : root).focus?.();
    invoker = null;
  });
}

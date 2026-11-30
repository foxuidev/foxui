// Maxsus kursor (4.59): <div class="fx-cursor" data-fx-cursor> … <span class="fx-cursor__pointer" aria-hidden="true">…</span></div>.
// Hudud ichida sichqoncha yursa, .fx-cursor__pointer kursor nuqtasiga (hududga nisbatan) koʻchadi va data-active qoʻyiladi;
// hududdan chiqsa — soʻnadi. Har harakatda sinxron (ikki CSS oʻzgaruvchi), rAF kerak emas. Belgi boʻlmasa — oʻzi
// yaratiladi (data-label matni bilan). Faqat sichqoncha; harakat kamaytirilsa belgi koʻrsatilmaydi (tizim kursori qoladi).
export function cursor(root) {
  let ptr = root.querySelector(':scope > .fx-cursor__pointer');
  if (!ptr) {
    ptr = document.createElement('span');
    ptr.className = 'fx-cursor__pointer'; ptr.dataset.variant = 'bubble';
    ptr.innerHTML = '<span class="fx-cursor__label"></span>';
    ptr.firstChild.textContent = root.dataset.label || 'Köriş';
    root.append(ptr);
  }
  ptr.setAttribute('aria-hidden', 'true');
  const off = () => matchMedia('(pointer: coarse)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches || !!root.closest('[data-fx-motion="none"]');
  const move = e => {
    if (e.pointerType !== 'mouse' || off()) return;
    const r = root.getBoundingClientRect();
    root.style.setProperty('--fx-cursor-x', `${Math.round(e.clientX - r.left)}px`);
    root.style.setProperty('--fx-cursor-y', `${Math.round(e.clientY - r.top)}px`);
    root.dataset.active = '';
  };
  root.addEventListener('pointerenter', move);
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerleave', () => { delete root.dataset.active; delete root.dataset.pressed; });
  root.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') root.dataset.pressed = ''; });
  root.addEventListener('pointerup', () => delete root.dataset.pressed);
}

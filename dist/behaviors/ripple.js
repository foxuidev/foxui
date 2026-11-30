// Ripple (4.27): bosilgan nuqtadan toʻlqin. <button class="fx-btn" data-fx-ripple> — faqat expressive harakat rejimida
// (eng yaqin [data-fx-motion] = "expressive"), data-fx-ripple="always" boʻlsa calm/none'dan tashqari hamma rejimda.
// Sichqoncha/barmoq — bosilgan nuqtadan; Enter/Space — markazdan. Qoʻyib yuborilgach toʻlqin soʻnadi va oʻchiriladi.
// prefers-reduced-motion yoki data-fx-motion="none"/"calm" — hech narsa qilmaydi.
export function ripple(root) {
  const allowed = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || root.matches(':disabled, [aria-disabled="true"]')) return false;
    const mode = root.closest('[data-fx-motion]')?.dataset.fxMotion || 'standard';
    if (mode === 'none' || mode === 'calm') return false;
    return mode === 'expressive' || root.dataset.fxRipple === 'always';
  };
  const spawn = (x, y) => {
    const r = root.getBoundingClientRect();
    const px = x ?? r.width / 2, py = y ?? r.height / 2;
    const d = 2 * Math.hypot(Math.max(px, r.width - px), Math.max(py, r.height - py));
    const w = document.createElement('span');
    w.className = 'fx-ripple__wave';
    w.setAttribute('aria-hidden', 'true');
    w.style.setProperty('--_x', `${Math.round(px)}px`);
    w.style.setProperty('--_y', `${Math.round(py)}px`);
    w.style.setProperty('--_d', `${Math.round(d)}px`);
    root.append(w);
    return w;
  };
  const release = w => {
    if (!w || w.dataset.out != null) return;
    w.dataset.out = '';
    // soʻnish tugagach oʻchiriladi; animationend kelmasa ham (yashirin tab) — zaxira taymer
    const done = () => w.remove();
    w.addEventListener('animationend', e => { if (e.animationName === 'fx-ripple-fade') done(); });
    setTimeout(done, 900);
  };
  let live = null;
  root.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !allowed()) return;
    const r = root.getBoundingClientRect();
    release(live);
    live = spawn(e.clientX - r.left, e.clientY - r.top);
  });
  for (const t of ['pointerup', 'pointerleave', 'pointercancel']) root.addEventListener(t, () => { release(live); live = null; });
  root.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && allowed()) release(spawn());
  });
}

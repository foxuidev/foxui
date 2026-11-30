// Effektlar xulqi (4.52 spotlight, 4.56 beam, 4.54 glare — faqat CSS, 4.55 direction): konteynerga data-fx-effects qoʻyiladi, ichidagi [data-fx] yuzalar boshqariladi.
// 1) Kursor koordinatasi: sichqoncha konteyner ichida yursa, har [data-fx~="spotlight"] yuzaga oʻziga nisbatan --fx-mx/--fx-my
//    yoziladi (rAF bilan, kadrda bir marta) va data-lit qoʻyiladi — kursor yaqinidagi qoʻshni kartalar chegarasi ham yonadi.
//    Barmoq/qalamda ishlamaydi (hover yoʻq). 2) Cheksiz effektlar (beam) faqat koʻrinishda: ekrandan chiqsa data-paused.
// Ulanish: <div data-fx-effects> <article class="fx-card" data-fx="spotlight beam">…</article> … </div>
export function effects(root) {
  const surfaces = sel => [...(root.matches(sel) ? [root] : []), ...root.querySelectorAll(sel)];
  let raf = 0, px = 0, py = 0;
  const paint = () => {
    raf = 0;
    for (const el of surfaces('[data-fx~="spotlight"]')) {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--fx-mx', `${Math.round(px - r.left)}px`);
      el.style.setProperty('--fx-my', `${Math.round(py - r.top)}px`);
    }
  };
  const lit = on => { for (const el of surfaces('[data-fx~="spotlight"]')) el.toggleAttribute('data-lit', on); };
  root.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY;
    if (!raf) raf = requestAnimationFrame(paint);
  }, { passive: true });
  root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { px = e.clientX; py = e.clientY; paint(); lit(true); } });
  root.addEventListener('pointerleave', () => lit(false));
  // 4.55 yoʻnalishni sezuvchi hover: kirgan/chiqqan tomon (eng yaqin chet, oʻlchamga nisbatan) → data-from, koʻrinish → data-in.
  // Kirishda qoplama oʻtishsiz oʻsha tomonga qoʻyiladi (data-snap + reflow), keyin sirpanib chiqadi. Faqat sichqoncha.
  for (const el of surfaces('[data-fx~="direction"]')) {
    const side = e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'bottom' : 'top'); };
    el.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; el.dataset.snap = ''; el.dataset.from = side(e); void el.offsetWidth; delete el.dataset.snap; el.dataset.in = ''; });
    el.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; el.dataset.from = side(e); delete el.dataset.in; });
  }
  // cheksiz animatsiya — faqat koʻrinish maydonida
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(list => { for (const e of list) e.target.toggleAttribute('data-paused', !e.isIntersecting); });
  for (const el of surfaces('[data-fx]')) io.observe(el);
}

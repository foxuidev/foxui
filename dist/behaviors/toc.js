// Mundarija xulqi (scroll-spy): havolalar ko'rsatgan sarlavhalar IntersectionObserver bilan kuzatiladi; ekran tepasiga eng yaqin
// ko'rinayotgan bo'lim aria-current="location" oladi. Bo'limlar orasida (hech biri ko'rinmasa) oxirgi o'tilgani qoladi.
// Havola bosilsa — tekis siljish (reduced-motion bo'lsa darhol) va fokus sarlavhaga. Ulanish: <nav class="fx-toc" data-fx-toc> <a class="fx-toc__link" href="#id">.
export function toc(root) {
  const links = [...root.querySelectorAll('a[href^="#"]')];
  const items = links.map(a => ({ a, h: document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))) })).filter(x => x.h);
  if (!items.length || typeof IntersectionObserver === 'undefined') return;
  const seen = new Set();
  const mark = a => { for (const x of items) { if (x.a === a) x.a.setAttribute('aria-current', 'location'); else x.a.removeAttribute('aria-current'); } };
  const io = new IntersectionObserver(entries => {
    for (const e of entries) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
    const top = items.find(x => seen.has(x.h));
    if (top) mark(top.a);
    else {
      // hech biri ko'rinmaydi: tepada qolgan oxirgi sarlavha
      const above = items.filter(x => x.h.getBoundingClientRect().top < 0).pop();
      if (above) mark(above.a);
    }
  }, { rootMargin: '0px 0px -65% 0px' });
  for (const x of items) io.observe(x.h);
  root.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), x = a && items.find(i => i.a === a);
    if (!x) return;
    e.preventDefault();
    x.h.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', a.getAttribute('href'));
    mark(a);
  });
}

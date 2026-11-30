// Yuqoriga qaytish (4-toʻlqin 4.151). Ulanish: <a class="fx-backtotop" href="#top" data-fx-backtotop> (href — sahifa boshidagi nishon,
// fokus shu yerga oʻtadi; topilmasa <main> yoki birinchi h1). data-offset="600" — necha px aylantirilgach chiqadi (standart: bir ekran
// balandligi), data-target="#ichki-maydon" — oyna emas, ichki aylanuvchi maydon kuzatiladi. data-progress — halqa (--_p 0…100).
// Yashirin holat: data-state="hidden" + inert (Tab bilan kelinmaydi). Harakat kamaytirilgan boʻlsa aylantirish darhol.
// @lib-boshi ulan
var fxUlanLib = fxUlanLib || (() => {
// Sahifa almaşuviga xavfsiz ulaniş (Qarorlar 05.11 #14 — «Uzum texnologiyasi»: Astro ClientRouter, sahifa qayta yuklanmaydi).
// Muammo: ClientRouter <body>ni almaştiradi, document va window esa öşa qoladi. Xulq öz elementi uçun document/window'ga
// qöygan tinglovçi, setInterval va MutationObserver eski (uzilgan) element bilan işlayveradi — xotira oqadi, eski dialog
// yangi sahifadagi tugmaga javob beradi, animatsiya köz körmas kanvasda CPU yeydi.
// Yeçim: ega element (root) uzilsa (isConnected === false), tinglovçi / taymer / kuzatuvçi birinçi imkoniyatda özini öçiradi.
// transition:persist bilan köçirilgan element ulangan qoladi — uning tinglovçilari işlayveradi.
// Ulaniş: xulq faylida «// @lib ulan», keyin fxUlanLib.tingla(root, document, 'click', fn) va h.k.

/** root ulangan ekan — target'dagi hodisani tinglaydi; root uzilgaç birinçi hodisada özini oladi. Qaytaradi: oliş funksiyasi. */
function tingla(root, target, type, fn, opts) {
  const w = e => { if (!root.isConnected) { target.removeEventListener(type, w, opts); return; } fn(e); };
  target.addEventListener(type, w, opts);
  return () => target.removeEventListener(type, w, opts);
}

/** setInterval — root uzilgaç keyingi qadamda töxtaydi. Qaytaradi: interval id (clearInterval bilan ham töxtatsa böladi). */
function takror(root, fn, ms) {
  const id = setInterval(() => { if (!root.isConnected) { clearInterval(id); return; } fn(); }, ms);
  return id;
}

/** MutationObserver — root uzilgaç uzib qöyiladi. */
function kuzat(root, target, cb, opts) {
  const mo = new MutationObserver((l, o) => { if (!root.isConnected) { o.disconnect(); return; } cb(l, o); });
  mo.observe(target, opts);
  return mo;
}

/** requestAnimationFrame — root uzilgan bölsa kadr çizilmaydi (sikl özi töxtaydi). */
function kadr(root, fn) {
  return requestAnimationFrame(t => { if (root.isConnected) fn(t); });
}

return { tingla, takror, kuzat, kadr };
})();
// @lib-oxiri ulan
export function backtotop(root) {
  const sel = root.dataset.target, box = sel ? document.querySelector(sel) : null;
  const top = () => (box ? box.scrollTop : scrollY), max = () => (box ? box.scrollHeight - box.clientHeight : document.documentElement.scrollHeight - innerHeight);
  const limit = () => (root.dataset.offset ? +root.dataset.offset : (box ? box.clientHeight : innerHeight));
  const sync = () => {
    const y = top(), show = y > limit();
    const st = show ? 'visible' : 'hidden'; if (root.dataset.state !== st) { root.dataset.state = st; root.inert = !show; }
    if (root.hasAttribute('data-progress')) root.style.setProperty('--_p', String(Math.round(Math.min(100, Math.max(0, (y / Math.max(1, max())) * 100)))));
  };
  fxUlanLib.tingla(root, box || window, 'scroll', sync, { passive: true });
  fxUlanLib.tingla(root, window, 'resize', sync, { passive: true });
  root.addEventListener('click', e => {
    e.preventDefault();
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    (box || window).scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
    const id = (root.getAttribute('href') || '').startsWith('#') ? root.getAttribute('href').slice(1) : '';
    const t = (id && document.getElementById(id)) || (box ? box : document.querySelector('main') || document.querySelector('h1'));
    if (t) { if (!t.matches('a[href], button, input, select, textarea, [tabindex]')) t.tabIndex = -1; t.focus({ preventScroll: true }); }
    root.dispatchEvent(new CustomEvent('fx-backtotop', { bubbles: true }));
  });
  sync();
}

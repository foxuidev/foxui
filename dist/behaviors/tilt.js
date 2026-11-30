// 3D egilish (4.53): <article class="fx-card" data-fx-tilt> — kursor kartaning qaysi qismida boʻlsa, oʻsha tomon pastga egiladi.
// data-max — eng katta burchak (gradus, standart 10). Hisob kirishda bir marta olingan oʻlcham bilan, har harakatda sinxron
// (rAF'siz — eng yengil: ikki CSS oʻzgaruvchi). Faqat sichqoncha (pointerType=mouse; asosiy koʻrsatkich coarse boʻlsa oʻchiq); harakat kamaytirilsa,
// data-fx-motion="calm"/"none" boʻlsa — egilmaydi. Chiqishda 0 ga qaytadi (CSS prujina).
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
export function tilt(root) {
  const max = +root.dataset.max || 10;
  const off = () => matchMedia('(pointer: coarse)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches || /^(none|calm)$/.test(root.closest('[data-fx-motion]')?.dataset.fxMotion || '');
  let box = null;
  const reset = () => {
    box = null; delete root.dataset.tilting;
    for (const p of ['--fx-tilt-x', '--fx-tilt-y', '--fx-tilt-gx', '--fx-tilt-gy']) root.style.removeProperty(p);
  };
  root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !off()) { box = root.getBoundingClientRect(); root.dataset.tilting = ''; } });
  root.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || off()) return;
    if (!box) { box = root.getBoundingClientRect(); root.dataset.tilting = ''; }
    const px = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)), py = Math.min(1, Math.max(0, (e.clientY - box.top) / box.height));
    root.style.setProperty('--fx-tilt-x', `${((0.5 - py) * 2 * max).toFixed(2)}deg`);
    root.style.setProperty('--fx-tilt-y', `${((px - 0.5) * 2 * max).toFixed(2)}deg`);
    root.style.setProperty('--fx-tilt-gx', `${Math.round(px * 100)}%`);
    root.style.setProperty('--fx-tilt-gy', `${Math.round(py * 100)}%`);
  });
  root.addEventListener('pointerleave', reset);
  fxUlanLib.tingla(root, window, 'scroll', () => { box = null; }, { passive: true });
}

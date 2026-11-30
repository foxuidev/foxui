// Aylanuvchi maydon: kontent davom etayotgan chetga data-fade-start / data-fade-end qoʻyadi (CSS shu bilan soʻnish chizadi).
// Ulanish: <div class="fx-scrollarea" data-fx-scrollarea [data-axis="x"] [data-drag]> (balandlik/kenglikni chegaralang). Aylantirsa boʻladigan boʻlsa tabindex=0 qoʻshiladi.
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
export function scrollarea(root) {
  const x = root.dataset.axis === 'x';
  const sync = () => {
    const pos = x ? root.scrollLeft : root.scrollTop, size = x ? root.clientWidth : root.clientHeight, total = x ? root.scrollWidth : root.scrollHeight, can = total - size > 1;
    // 4 px chegara: scroll-snap va ichki chekinish (padding) birinchi elementni 1–2 px surib qoʻyadi — chap chet bekorga soʻnmasin (Manbaa topdi, 21.10)
    root.toggleAttribute('data-fade-start', can && pos > 4); root.toggleAttribute('data-fade-end', can && pos + size < total - 4);
    if (can && !root.hasAttribute('tabindex')) root.tabIndex = 0;
  };
  // data-drag (20.10, Manbaa'dan — «hamma joyga rels qoʻyavermasdan»): sichqoncha bilan ushlab surish; chiziq yashirin, chetda soʻnish qoladi.
  // 5 px dan keyin surish boshlanadi, surilgandan keyingi bosish (havola, karta) bekor boʻladi; barmoq va klaviatura — oʻzgarmagan.
  if (root.hasAttribute('data-drag')) {
    let x0 = 0, y0 = 0, s0 = 0, down = false, moved = false;
    root.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = true; moved = false; x0 = e.clientX; y0 = e.clientY; s0 = x ? root.scrollLeft : root.scrollTop; });
    root.addEventListener('pointermove', e => {
      if (!down) return; const d = x ? e.clientX - x0 : e.clientY - y0;
      if (!moved && Math.abs(d) > 5) { moved = true; root.setAttribute('data-dragging', ''); root.setPointerCapture(e.pointerId); }
      if (moved) { if (x) root.scrollLeft = s0 - d; else root.scrollTop = s0 - d; }
    });
    const end = () => { if (!down) return; down = false; setTimeout(() => root.removeAttribute('data-dragging'), 0); };
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
    root.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    root.addEventListener('dragstart', e => e.preventDefault());
  }
  root.addEventListener('scroll', sync, { passive: true });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(sync).observe(root);
  fxUlanLib.tingla(root, window, 'resize', sync); sync();
}

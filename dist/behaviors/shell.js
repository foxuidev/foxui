// Karkas xulqi: [data-fx-shell-toggle] tugmasi yoki Ctrl/⌘+B — kengda menyu yigʻiladi/yoyiladi (tanlov localStorage'da,
// <html data-fx-nav-collapsed> — boʻyashdan oldin tiklash uchun), torda (< 840 px) yon menyu varaq boʻlib ochiladi (popover).
// Oʻng panel: .fx-shell__aside + [data-fx-shell-aside-toggle].
// Ulanish: <div class="fx-shell" data-fx-shell> … <aside class="fx-shell__side" popover="auto" id="…"> <nav class="fx-nav">.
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
export function shell(root) {
  const side = root.querySelector('.fx-shell__side'), nav = side?.querySelector('.fx-nav'), KEY = 'fx-nav-collapsed';
  const narrow = () => matchMedia('(max-width: 839.98px)').matches;
  const store = { get: () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }, set: v => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch {} } };
  const apply = on => {
    // rels variantida panel butunlay yashiriladi (S3), nav o'zi yig'ilmaydi
    if (root.dataset.variant !== 'rail') nav?.toggleAttribute('data-collapsed', on);
    root.toggleAttribute('data-collapsed', on);
    document.documentElement.toggleAttribute('data-fx-nav-collapsed', on);
    for (const b of root.querySelectorAll('[data-fx-shell-toggle]')) b.setAttribute('aria-expanded', String(!on));
    for (const a of nav?.querySelectorAll('.fx-nav__item') || []) { const l = a.querySelector('.fx-nav__label')?.textContent.trim(); if (l) { if (on) { a.setAttribute('aria-label', l); a.title = l; } else { a.removeAttribute('aria-label'); a.removeAttribute('title'); } } }
  };
  const toggle = () => { if (narrow()) side?.togglePopover?.(); else { const on = !root.hasAttribute('data-collapsed'); apply(on); store.set(on); } };
  root.addEventListener('click', e => { if (e.target.closest('[data-fx-shell-toggle]')) toggle(); });
  fxUlanLib.tingla(root, window, 'keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b' && !e.target.closest('input, textarea, [contenteditable]')) { e.preventDefault(); toggle(); } });
  // Oʻng panel (2.139): [data-fx-shell-aside-toggle] — .fx-shell__aside[hidden] almashadi, Esc torda yopadi
  const aside = root.querySelector('.fx-shell__aside');
  const asideSync = () => { for (const b of root.querySelectorAll('[data-fx-shell-aside-toggle]')) b.setAttribute('aria-expanded', String(!aside.hidden)); };
  if (aside) {
    root.addEventListener('click', e => { if (e.target.closest('[data-fx-shell-aside-toggle]')) { aside.hidden = !aside.hidden; asideSync(); } });
    aside.addEventListener('keydown', e => { if (e.key === 'Escape' && narrow() && !aside.hidden) { aside.hidden = true; asideSync(); } });
    asideSync();
  }
  apply(!narrow() && store.get());
}

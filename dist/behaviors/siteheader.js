// Sayt sarlavhasi xulqi (APG «Disclosure» navigatsiya): mega panel tugma bosilganda yoki sichqoncha ustiga kelganda ochiladi
// (hover faqat sichqonchali qurilmada, kichik kechikish bilan), bir vaqtda bitta panel. Esc yopadi va fokusni tugmaga qaytaradi,
// tashqariga bosish/fokus ketishi yopadi, ↓ panelga kiradi, ← → yuqori daraja bandlari orasida.
// Ulanish: <header class="fx-site-header" data-fx-siteheader> … <button class="fx-site-header__trigger" aria-expanded aria-controls="id"> + <div class="fx-site-header__mega" id hidden>.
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
export function siteheader(root) {
  const triggers = () => [...root.querySelectorAll('.fx-site-header__trigger')];
  const panel = t => document.getElementById(t.getAttribute('aria-controls'));
  const hoverOk = matchMedia('(hover: hover) and (pointer: fine)');
  let timer;
  const set = (t, open) => { t.setAttribute('aria-expanded', String(open)); const p = panel(t); if (p) p.hidden = !open; };
  const closeAll = except => { for (const t of triggers()) if (t !== except) set(t, false); };
  const open = t => { clearTimeout(timer); closeAll(t); set(t, true); };
  const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
  for (const t of triggers()) {
    t.addEventListener('click', () => (t.getAttribute('aria-expanded') === 'true' ? set(t, false) : open(t)));
    const item = t.closest('.fx-site-header__item') || t.parentElement;
    item.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && hoverOk.matches) later(() => open(t), 80); });
    item.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && hoverOk.matches) later(() => set(t, false), 160); });
    set(t, false);
  }
  root.addEventListener('keydown', e => {
    const open_ = triggers().find(t => t.getAttribute('aria-expanded') === 'true');
    if (e.key === 'Escape' && open_) { e.preventDefault(); const inPanel = panel(open_)?.contains(document.activeElement); set(open_, false); if (inPanel || document.activeElement === open_) open_.focus(); return; }
    const cur = document.activeElement;
    if (e.key === 'ArrowDown' && cur?.classList.contains('fx-site-header__trigger')) {
      e.preventDefault(); open(cur); panel(cur)?.querySelector('a, button')?.focus(); return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const tops = [...root.querySelectorAll('.fx-site-header__list > li > :is(a, button)')], i = tops.indexOf(cur);
      if (i < 0) return;
      e.preventDefault();
      const rtl = getComputedStyle(root).direction === 'rtl', d = (e.key === 'ArrowRight') !== rtl ? 1 : -1;
      tops[(i + d + tops.length) % tops.length].focus();
    }
  });
  root.addEventListener('focusout', e => { if (!e.relatedTarget || root.contains(e.relatedTarget)) return; closeAll(); });
  fxUlanLib.tingla(root, document, 'pointerdown', e => { if (!root.contains(e.target)) closeAll(); });
  // Scroll xulqi (4.156): data-scroll="hide|shrink|float" — data-scrolled (tepadan ketdi) va data-hidden (hide: pastga scroll).
  // Fokus ichida yoki mega panel ochiq boʻlsa yashirinmaydi; kichik titrash (6px) e'tiborsiz. scroll hodisasi brauzerda kadrga bir marta keladi.
  if (!root.dataset.scroll) return;
  let lastY = scrollY;
  const onScroll = () => {
    const y = Math.max(0, scrollY), dy = y - lastY;
    root.toggleAttribute('data-scrolled', y > 8);
    if (root.dataset.scroll === 'hide' && Math.abs(dy) > 6) {
      const busy = root.contains(document.activeElement) || triggers().some(t => t.getAttribute('aria-expanded') === 'true');
      root.toggleAttribute('data-hidden', dy > 0 && y > root.offsetHeight && !busy);
    }
    if (Math.abs(dy) > 6) lastY = y;
  };
  fxUlanLib.tingla(root, window, 'scroll', onScroll, { passive: true });
  root.addEventListener('focusin', () => root.removeAttribute('data-hidden'));
  onScroll();
}

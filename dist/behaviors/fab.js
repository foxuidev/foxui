// FAB va speed dial (4.150): <div class="fx-fab" data-fx-fab> <ul class="fx-fab__actions" role="menu" id hidden> li > button.fx-fab__action[role=menuitem] …
// <button class="fx-fab__btn" aria-haspopup="menu" aria-controls aria-expanded="false"> (APG «Menu Button»). Bosish / Enter / Boʻsh joy / ↑ — ochadi va
// birinchi (eng pastdagi) amalga fokus; ↑ ↓ Home End — amallar, Esc yoki tashqariga bosish — yopadi (fokus asosiy tugmaga), amal tanlansa yopiladi.
// Amallarsiz FAB — oddiy tugma (xulq hech narsa qilmaydi). Hodisa «fx-fab-select» {action: data-action yoki matn}.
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
export function fab(root) {
  const btn = root.querySelector('.fx-fab__btn'), list = root.querySelector('.fx-fab__actions');
  if (!btn || !list) return;
  const items = () => [...list.querySelectorAll('.fx-fab__action')];
  items().forEach((it, i) => { it.tabIndex = -1; it.style.setProperty('--i', i); if (!it.hasAttribute('role')) it.setAttribute('role', 'menuitem'); });
  list.setAttribute('role', 'menu'); btn.setAttribute('aria-haspopup', 'menu'); if (list.id) btn.setAttribute('aria-controls', list.id);
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  const open = (k = 0) => { list.hidden = false; btn.setAttribute('aria-expanded', 'true'); const it = items(); it[(k + it.length) % it.length]?.focus(); };
  const close = (refocus = true) => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (refocus) btn.focus(); };
  list.hidden = true; btn.setAttribute('aria-expanded', 'false');
  btn.addEventListener('click', () => (isOpen() ? close() : open()));
  btn.addEventListener('keydown', e => { if (e.key === 'ArrowUp') { e.preventDefault(); open(0); } else if (e.key === 'ArrowDown') { e.preventDefault(); open(-1); } });
  list.addEventListener('keydown', e => {
    const it = items(), i = it.indexOf(document.activeElement);
    // amallar pastdan yuqoriga yoyiladi: ↑ — keyingi (yuqoridagi), ↓ — oldingi
    const to = { ArrowUp: i + 1, ArrowDown: i - 1, Home: 0, End: it.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); it[(to + it.length) % it.length].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') close(false);
  });
  list.addEventListener('click', e => {
    const it = e.target.closest('.fx-fab__action'); if (!it) return;
    root.dispatchEvent(new CustomEvent('fx-fab-select', { bubbles: true, detail: { action: it.dataset.action || it.textContent.trim() } }));
    close();
  });
  fxUlanLib.tingla(root, document, 'pointerdown', e => { if (isOpen() && !root.contains(e.target)) close(false); });
}

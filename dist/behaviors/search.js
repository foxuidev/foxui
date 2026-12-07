// Qidiruv (4.111): mobil toʻliq ekran rejimi. Ulanish: <form class="fx-search" role="search" data-mode="fullscreen" data-fx-search>
//   <button class="fx-search__back" type="button" aria-label="Qidiruvni yopish"> … <input class="fx-search__input" aria-controls="panel-id"> </form>
//   <div class="fx-search__panel" id="panel-id" hidden> … oxirgi qidiruvlar / natijalar … </div>
// Maydon fokus olsa ildizga data-open qoʻyiladi va panel ochiladi (tor ekranda CSS uni butun ekranga yoyadi). Esc: matn boʻlsa tozalaydi,
// boʻsh boʻlsa yopadi; «←» yopadi, fokus maydonda qolmaydi; panel va maydondan tashqariga fokus/bosish ham yopadi.
// Hodisa: «fx-search-open» / «fx-search-close». Doira tanlagichi (.fx-search__scopes) — native radio, xulq kerak emas.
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
export function search(root) {
  const input = root.querySelector('.fx-search__input'); if (!input) return;
  const panel = document.getElementById(input.getAttribute('aria-controls') || '') || (root.nextElementSibling?.matches('.fx-search__panel') ? root.nextElementSibling : null);
  const back = root.querySelector('.fx-search__back');
  // WU #1402: maydon — oddiy searchbox (type=search). Panel na listbox (↑↓, activedescendant yöq), na dialog (fokus maydonda qoladi) —
  // şuning uçun combobox/dialog rollari ham, searchbox'da ruxsatsiz aria-expanded ham qöyilmaydi; panel bilan bog'— aria-controls (global atribut).
  if (panel) { if (!panel.id) panel.id = 'fxs' + Math.random().toString(36).slice(2, 7); input.setAttribute('aria-controls', panel.id); }
  const isOpen = () => root.hasAttribute('data-open');
  const open = () => { if (isOpen()) return; root.setAttribute('data-open', ''); if (panel) panel.hidden = false; root.dispatchEvent(new CustomEvent('fx-search-open', { bubbles: true })); };
  const close = () => { if (!isOpen()) return; root.removeAttribute('data-open'); if (panel) panel.hidden = true; root.dispatchEvent(new CustomEvent('fx-search-close', { bubbles: true })); };
  input.addEventListener('focus', open);
  input.addEventListener('keydown', e => { if (e.key === 'Escape') { if (input.value) { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); } else { close(); input.blur(); } e.preventDefault(); } });
  back?.addEventListener('click', () => { input.value = ''; close(); input.blur(); });
  // Tashqariga chiqish: fokus maydon ham, panel ham emas joyga oʻtsa
  const inside = el => el && (root.contains(el) || panel?.contains(el));
  root.addEventListener('focusout', e => { if (!inside(e.relatedTarget)) setTimeout(() => { if (!inside(document.activeElement)) close(); }, 0); });
  panel?.addEventListener('focusout', e => { if (!inside(e.relatedTarget)) setTimeout(() => { if (!inside(document.activeElement)) close(); }, 0); });
  panel?.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); input.focus(); } });
  fxUlanLib.tingla(root, document, 'pointerdown', e => { if (isOpen() && !inside(e.target)) close(); });
  if (panel && document.activeElement !== input) panel.hidden = true;
}

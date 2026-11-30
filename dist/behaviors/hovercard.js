// Hover karta (4.149): nishon <a|button data-fx-hovercard="<karta id>"> + <div class="fx-hovercard" id popover="manual">.
// Sichqoncha ustida ~500 ms, klaviatura fokusida ~300 ms dan keyin ochiladi (data-delay bilan oʻzgartiriladi), nishon va karta ustidan
// chiqilgach ~250 ms da yopiladi; Esc yopadi (fokus nishonda qoladi). Karta nishon ostida (sigʻmasa tepasida), ekran chetidan chiqmaydi.
// Nishonga aria-describedby (karta matni ekran oʻquvchida e'lon qilinadi) va aria-expanded qoʻyiladi. Hodisa «fx-hovercard-open».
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
export function hovercard(trigger) {
  const card = document.getElementById(trigger.dataset.fxHovercard || '');
  if (!card || !card.showPopover) return;
  let openT = 0, closeT = 0;
  const delay = Number(trigger.dataset.delay) || 500;
  if (!card.hasAttribute('popover')) card.setAttribute('popover', 'manual');
  trigger.setAttribute('aria-describedby', [trigger.getAttribute('aria-describedby'), card.id].filter(Boolean).join(' '));
  trigger.setAttribute('aria-expanded', 'false');
  const place = () => {
    const r = trigger.getBoundingClientRect(), c = card.getBoundingClientRect(), m = 8, gap = 8;
    let x = Math.min(Math.max(m, r.left), innerWidth - c.width - m), y = r.bottom + gap, side = 'bottom';
    if (y + c.height > innerHeight - m && r.top - gap - c.height > m) { y = r.top - gap - c.height; side = 'top'; }
    card.style.setProperty('--_x', `${x}px`); card.style.setProperty('--_y', `${y}px`); card.dataset.side = side;
  };
  const open = () => { clearTimeout(closeT); if (card.matches(':popover-open')) return; card.showPopover(); place(); trigger.setAttribute('aria-expanded', 'true'); trigger.dispatchEvent(new CustomEvent('fx-hovercard-open', { bubbles: true, detail: { card } })); };
  const close = () => { clearTimeout(openT); if (card.matches(':popover-open')) card.hidePopover(); trigger.setAttribute('aria-expanded', 'false'); };
  const later = (fn, ms) => () => { clearTimeout(openT); clearTimeout(closeT); if (fn === open) openT = setTimeout(open, ms); else closeT = setTimeout(close, ms); };
  trigger.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') later(open, delay)(); });
  trigger.addEventListener('pointerleave', later(close, 250));
  card.addEventListener('pointerenter', () => clearTimeout(closeT));
  card.addEventListener('pointerleave', later(close, 250));
  trigger.addEventListener('focus', () => { if (trigger.matches(':focus-visible')) later(open, Math.min(delay, 300))(); });
  trigger.addEventListener('blur', e => { if (!card.contains(e.relatedTarget)) later(close, 150)(); });
  card.addEventListener('focusout', e => { if (!card.contains(e.relatedTarget) && e.relatedTarget !== trigger) later(close, 150)(); });
  const esc = e => { if (e.key === 'Escape' && card.matches(':popover-open')) { e.preventDefault(); close(); trigger.focus(); } };
  trigger.addEventListener('keydown', esc); card.addEventListener('keydown', esc);
  fxUlanLib.tingla(trigger, window, 'scroll', () => { if (card.matches(':popover-open')) place(); }, { passive: true, capture: true });
}

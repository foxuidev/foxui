// Kartalar dastasi (4.80): <div class="fx-cardstack" data-fx-cardstack [data-autoplay="6000"] role="region" aria-roledescription="kartalar dastasi" aria-label="…">
//   <ul class="fx-cardstack__list"> <li class="fx-cardstack__card">…</li> … </ul>
//   <div class="fx-cardstack__nav"> <button data-stack="prev"> <span class="fx-cardstack__count" aria-live="polite"></span> <button data-stack="next"> </div>
// Oldingi karta — data-depth="0", orqadagilar 1–2, qolganlari 3 (yashirin); orqadagilar inert. ← → (fokus ichida), tugmalar, avtomatik
// almashish (faqat koʻrinishda; hover/fokusda va reduced-motion'da toʻxtaydi). Hodisa «fx-cardstack-change» { index }.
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
export function cardstack(root) {
  const cards = [...root.querySelectorAll('.fx-cardstack__card')], n = cards.length; if (!n) return;
  const count = root.querySelector('.fx-cardstack__count');
  const delay = Number(root.dataset.autoplay) || 0;
  let i = 0, timer = 0, seen = true, hold = false;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!root.closest('[data-fx-motion="none"]');
  const paint = () => {
    cards.forEach((c, k) => { const d = (k - i + n) % n; c.dataset.depth = Math.min(d, 3); c.inert = d !== 0; c.setAttribute('aria-hidden', String(d !== 0)); });
    if (count) count.textContent = `${i + 1} / ${n}`;
  };
  const go = (k, user) => {
    const prev = cards[i]; const next = (k + n) % n; if (next === i) return;
    if (k > i || (i === n - 1 && next === 0)) { prev.setAttribute('data-leaving', ''); setTimeout(() => prev.removeAttribute('data-leaving'), 260); }
    i = next; paint();
    root.dispatchEvent(new CustomEvent('fx-cardstack-change', { bubbles: true, detail: { index: i } }));
    if (user) arm();
  };
  const arm = () => { clearInterval(timer); timer = 0; if (delay && seen && !hold && !still() && !document.hidden) timer = fxUlanLib.takror(root, () => go(i + 1), Math.max(delay, 2500)); };
  root.querySelector('[data-stack="next"]')?.addEventListener('click', () => go(i + 1, true));
  root.querySelector('[data-stack="prev"]')?.addEventListener('click', () => go(i - 1, true));
  root.addEventListener('keydown', e => {
    if (e.target.closest('input, textarea, select')) return;
    const rtl = getComputedStyle(root).direction === 'rtl';
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(i + ((e.key === 'ArrowRight') !== rtl ? 1 : -1), true); }
  });
  for (const [ev, v] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) root.addEventListener(ev, () => { hold = v; arm(); });
  fxUlanLib.tingla(root, document, 'visibilitychange', arm);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; arm(); }).observe(root);
  paint(); arm();
  root.fxGo = k => go(k, true);
}

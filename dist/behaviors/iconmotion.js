// Ikon harakati — CSS yetmaydigan uç holat uçun (WU #1386). Ulaniş: <svg class="fx-icon" data-motion="bell" data-fx-iconmotion>.
// Hover va focus-visible — CSS'da (icon.css). Xulq qöşadi: 1) tap — sensorli ekranda (hover yöq) ota boşqaruvni bosganda;
// 2) holat almaşişi — ota boşqaruvda data-state / aria-pressed / aria-checked / aria-selected / aria-current / aria-expanded
//    yangi qiymat olganda (bekor qilinişi — "false", olib taşlaş — harakatsiz); 3) bildirişnoma — ota içidagi matn (masalan .fx-count) özgarsa.
// data-motion-on="tap state text" — qaysilari (standart: hammasi). Bir vaqtda bitta: yangi harakat boşlansa oldingisi töxtaydi.
// draw uçun eng uzun çiziq uzunligi ölçanadi (--fx-icon-draw-len), path'da pathLength="1" bölsa — 1. Harakat kamaytirilsa — CSS statik qiladi.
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
let fxIconMotionJoriy = null;
export function iconmotion(root) {
  const ota = root.closest('a[href], button, [role="button"], [role="tab"], [role="menuitem"], [role="link"], summary, label') || root.parentElement;
  const on = (root.dataset.motionOn || 'tap state text').split(/\s+/);
  const oyna = () => { if (root.hasAttribute('data-motion-play')) root.removeAttribute('data-motion-play'); };
  const play = () => {
    if (fxIconMotionJoriy && fxIconMotionJoriy !== root) fxIconMotionJoriy.removeAttribute('data-motion-play');
    root.removeAttribute('data-motion-play'); void root.getBoundingClientRect(); root.setAttribute('data-motion-play', '');
    fxIconMotionJoriy = root;
  };
  root.addEventListener('animationend', oyna); root.addEventListener('animationcancel', oyna);
  if (root.dataset.motion === 'draw' && !root.style.getPropertyValue('--fx-icon-draw-len')) {
    const id = (root.querySelector('use')?.getAttribute('href') || '').replace(/^#/, '');
    const manba = (id && document.getElementById(id)) || root;
    const yollar = [...manba.querySelectorAll('path, line, polyline, polygon, circle, ellipse, rect')];
    if (yollar.length && yollar.every(p => p.getAttribute('pathLength') === '1')) root.style.setProperty('--fx-icon-draw-len', '1');
    else { const L = Math.max(0, ...yollar.map(p => { try { return p.getTotalLength(); } catch { return 0; } })); if (L) root.style.setProperty('--fx-icon-draw-len', String(Math.ceil(L) + 1)); }
  }
  if (!ota) return;
  if (on.includes('tap')) ota.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !ota.matches(':disabled, [aria-disabled="true"]')) play(); });
  const ATTR = ['data-state', 'aria-pressed', 'aria-checked', 'aria-selected', 'aria-current', 'aria-expanded'];
  if (on.includes('state') || on.includes('text')) fxUlanLib.kuzat(root, ota, list => {
    for (const m of list) {
      if (m.type === 'attributes' && on.includes('state') && m.target === ota) { const v = ota.getAttribute(m.attributeName); if (v !== null && v !== 'false' && v !== m.oldValue) return play(); }
      if (!on.includes('text') || root.contains(m.target)) continue;
      if (m.type === 'characterData') return play();
      // childList: ota içidagi element yoki otaga bevosita yozilgan matn tuguni almaşdi (ikonning özi emas)
      if (m.type === 'childList' && [...m.addedNodes, ...m.removedNodes].some(x => x !== root && !(x.contains && x.contains(root)) && (x.nodeType === 3 || m.target !== ota))) return play();
    }
  }, { ...(on.includes('state') ? { attributes: true, attributeFilter: ATTR, attributeOldValue: true } : {}),   // attributeFilter attributes:false bilan — TypeError
    ...(on.includes('text') ? { subtree: true, childList: true, characterData: true } : {}) });
}

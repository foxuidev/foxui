// Vositalar paneli (WAI-ARIA APG «Toolbar»): butun panel — bitta Tab nuqtasi (roving tabindex), ← → (tik panelda ↑ ↓) harakatlantiradi,
// Home/End — birinchi/oxirgi. Faqat faol (disabled/hidden emas) elementlar. Ulanish: <div class="fx-toolbar" role="toolbar" aria-label data-fx-toolbar>.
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
export function toolbar(root) {
  const items = () => [...root.querySelectorAll('button, a[href], input, select, [tabindex]')].filter(el => !el.disabled && !el.hidden && !el.closest('[hidden]') && el.getAttribute('aria-disabled') !== 'true');
  const vertical = root.getAttribute('aria-orientation') === 'vertical';
  const setCurrent = el => { for (const x of items()) x.tabIndex = x === el ? 0 : -1; };
  setCurrent(items()[0]);
  root.addEventListener('focusin', e => { if (items().includes(e.target)) setCurrent(e.target); });
  root.addEventListener('keydown', e => {
    const list = items(), i = list.indexOf(document.activeElement);
    if (i < 0) return;
    const [prev, next] = vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
    let to = -1;
    if (e.key === next) to = (i + 1) % list.length;
    else if (e.key === prev) to = (i - 1 + list.length) % list.length;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = list.length - 1;
    if (to < 0) return;
    e.preventDefault(); setCurrent(list[to]); list[to].focus();
  });
  // tanlov paneli (4.158): data-variant="bubble" data-for="<maydon id>" — maydonda matn tanlansa tanlov ustida chiqadi; Alt+F10 — panelga fokus,
  // Esc — panel yashirinadi va fokus maydonga qaytadi
  const field = root.dataset.variant === 'bubble' && document.getElementById(root.dataset.for || '');
  if (field) {
    root.hidden = true;
    const range = () => { const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null; const r = s.getRangeAt(0); return field.contains(r.commonAncestorContainer) ? r : null; };
    const place = r => {
      const b = r.getBoundingClientRect(); root.hidden = false;
      const w = root.offsetWidth, h = root.offsetHeight, m = 8;
      root.style.setProperty('--_x', `${Math.min(Math.max(m, b.left + b.width / 2 - w / 2), innerWidth - w - m)}px`);
      root.style.setProperty('--_y', `${b.top - h - m > m ? b.top - h - m : b.bottom + m}px`);
    };
    fxUlanLib.tingla(root, document, 'selectionchange', () => { if (root.contains(document.activeElement)) return; const r = range(); if (r) place(r); else root.hidden = true; });
    field.addEventListener('keydown', e => { if (e.altKey && e.key === 'F10' && !root.hidden) { e.preventDefault(); const f = items()[0]; setCurrent(f); f?.focus(); } });
    root.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); root.hidden = true; field.focus(); } });
    root.addEventListener('mousedown', e => e.preventDefault()); // tanlov yoʻqolmasin
  }
}

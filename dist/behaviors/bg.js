// Fon effektlari xulqi (4.63–4.69): <div class="fx-bg" data-fx="aurora|retro-grid|meteors|rays|flicker|ripple" data-fx-bg aria-hidden="true">.
// 1) Cheksiz CSS harakati faqat koʻrinishda: ekranga kirsa data-inview, chiqsa olinadi (tab yashirin boʻlsa brauzer oʻzi toʻxtatadi).
// 2) meteors — data-count (standart 8) ta .fx-bg__meteor yaratadi, joyi va kechikishi tasodifiy (qoʻlda yozilgan boʻlsa tegmaydi).
// 3) flicker — canvas'da kataklar: tasodifiy yonib-oʻchadi; data-interactive boʻlsa kursor yonidagilar ham yonadi (fon bosilmaydi —
//    kursor ota blokdan oʻqiladi). DPR hisobga olinadi, rang CSS'dan (--_ink), koʻrinmasa chizmaydi, harakat kamaytirilsa — bitta statik kadr.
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
export function bg(root) {
  const fx = root.dataset.fx || '';
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!root.closest('[data-fx-motion="none"], [data-fx-motion="calm"]');
  let seen = false, onSeen = () => {};
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; root.toggleAttribute('data-inview', seen); onSeen(); }).observe(root);
  else { seen = true; root.setAttribute('data-inview', ''); }

  if (fx === 'meteors' && !root.querySelector('.fx-bg__meteor')) {
    const n = Math.min(Number(root.dataset.count) || 8, 30);
    for (let i = 0; i < n; i++) {
      const m = document.createElement('i'); m.className = 'fx-bg__meteor';
      m.style.setProperty('--_x', `${Math.round(8 + Math.random() * 100)}%`);
      m.style.setProperty('--_y', `${Math.round(-15 + Math.random() * 40)}%`);
      m.style.setProperty('--_delay', `${(Math.random() * 5).toFixed(2)}s`);
      root.append(m);
    }
  }
  if (fx !== 'flicker') return;

  const cv = document.createElement('canvas'); cv.className = 'fx-bg__canvas'; root.append(cv);
  const ctx = cv.getContext('2d'); if (!ctx) return;
  cv.style.color = 'var(--_ink, currentColor)';
  const ink = () => getComputedStyle(cv).color;
  let col = ink(), dpr = 1, w = 0, h = 0, cols = 0, rows = 0, cells = new Float32Array(0), hot = new Float32Array(0), raf = 0, last = 0, mx = -1e4, my = -1e4;
  const cell = () => { const s = getComputedStyle(root).getPropertyValue('--_cell').trim(); const probe = document.createElement('i'); probe.style.cssText = `position:absolute;inline-size:${s || '24px'}`; root.append(probe); const v = probe.getBoundingClientRect().width || 24; probe.remove(); return Math.max(8, v * 0.6); };
  let size = 14, gap = 4;
  const resize = () => {
    const r = root.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    w = r.width; h = r.height; cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
    size = cell(); gap = Math.max(2, Math.round(size / 4));
    cols = Math.ceil(w / (size + gap)); rows = Math.ceil(h / (size + gap));
    cells = new Float32Array(cols * rows).map(() => Math.random() * 0.3); hot = new Float32Array(cols * rows);
  };
  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.fillStyle = col;
    const R = (size + gap) * 3;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x, cx = x * (size + gap), cy = y * (size + gap);
      const d = Math.hypot(cx + size / 2 - mx, cy + size / 2 - my), near = d < R ? (1 - d / R) * 0.55 : 0;
      hot[i] = Math.max(near, hot[i] * 0.92);
      ctx.globalAlpha = Math.min(0.06 + cells[i] * 0.32 + hot[i], 0.8);
      ctx.fillRect(cx, cy, size, size);
    }
    ctx.globalAlpha = 1;
  };
  const tick = now => {
    raf = 0;
    if (now - last > 90) { last = now; for (let k = 0; k < cells.length * 0.04; k++) { const i = (Math.random() * cells.length) | 0; cells[i] = Math.random() < 0.25 ? Math.random() : cells[i] * 0.4; } }
    draw();
    if (seen && !document.hidden && !still()) raf = requestAnimationFrame(tick);
  };
  const go = () => { if (!raf && seen && !still()) raf = requestAnimationFrame(tick); };
  onSeen = go;
  resize(); draw();
  new ResizeObserver(() => { resize(); draw(); }).observe(root);
  fxUlanLib.tingla(root, document, 'visibilitychange', go);
  fxUlanLib.kuzat(root, document.documentElement, () => { col = ink(); if (!raf) draw(); }, { attributes: true, attributeFilter: ['data-fx-scheme', 'data-fx-theme', 'class', 'style'] });
  const host = root.parentElement;
  if (root.hasAttribute('data-interactive') && host) {
    host.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = root.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; if (still()) draw(); else go(); }, { passive: true });
    host.addEventListener('pointerleave', () => { mx = my = -1e4; if (still()) draw(); });
  }
}

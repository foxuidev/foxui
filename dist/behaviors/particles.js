// Zarrachalar (4.66): <div class="fx-particles" data-fx-particles [data-count="70"] [data-links] [data-tone="brand"] aria-hidden="true">
// ota blok ichida (position: relative). Nuqtalar sekin suzadi, kursor yaqinida itariladi (fon bosilmaydi — kursor ota blokdan oʻqiladi),
// data-links — yaqin nuqtalar ingichka chiziq bilan bogʻlanadi. Koʻrinmasa yoki tab yashirin — chizmaydi; DPR (≤ 2) hisobga olinadi;
// rang — CSS (--_c, mavzu va rejim almashsa qayta oʻqiladi); prefers-reduced-motion yoki data-fx-motion="calm|none" — bitta statik kadr.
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
export function particles(root) {
  const cv = document.createElement('canvas'); cv.className = 'fx-particles__canvas'; root.append(cv);
  const ctx = cv.getContext('2d'); if (!ctx) return;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!root.closest('[data-fx-motion="none"], [data-fx-motion="calm"]');
  const links = root.hasAttribute('data-links');
  let col = getComputedStyle(root).color, w = 0, h = 0, dpr = 1, pts = [], raf = 0, last = 0, seen = false, mx = -1e4, my = -1e4;
  const seed = () => {
    const n = Math.min(Number(root.dataset.count) || Math.round(w * h / 9000), 220);
    pts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 12, vy: (Math.random() - 0.5) * 12, r: 0.8 + Math.random() * 1.6, a: 0.35 + Math.random() * 0.65, ox: 0, oy: 0 }));
  };
  const size = () => {
    const r = root.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    const nw = r.width, nh = r.height, re = Math.abs(nw - w) > 40 || Math.abs(nh - h) > 40 || !pts.length;
    w = nw; h = nh; cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
    if (re) seed();
  };
  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.fillStyle = ctx.strokeStyle = col;
    if (links) {
      const L = 90; ctx.lineWidth = 0.6;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const p = pts[i], q = pts[j], d = Math.hypot(p.x + p.ox - q.x - q.ox, p.y + p.oy - q.y - q.oy);
        if (d < L) { ctx.globalAlpha = (1 - d / L) * 0.35; ctx.beginPath(); ctx.moveTo(p.x + p.ox, p.y + p.oy); ctx.lineTo(q.x + q.ox, q.y + q.oy); ctx.stroke(); }
      }
    }
    for (const p of pts) { ctx.globalAlpha = p.a; ctx.beginPath(); ctx.arc(p.x + p.ox, p.y + p.oy, p.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  };
  const step = dt => {
    const R = 110;
    for (const p of pts) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
      const dx = p.x + p.ox - mx, dy = p.y + p.oy - my, d = Math.hypot(dx, dy);
      if (d < R && d > 0.1) { const f = (1 - d / R) * 40; p.ox += (dx / d) * f * dt * 4; p.oy += (dy / d) * f * dt * 4; }
      p.ox *= 0.94; p.oy *= 0.94;
    }
  };
  const loop = now => { raf = 0; const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; step(dt); draw(); if (seen && !document.hidden && !still()) raf = requestAnimationFrame(loop); };
  const go = () => { if (!raf && seen && !still()) { last = 0; raf = requestAnimationFrame(loop); } };
  size(); draw();
  new ResizeObserver(() => { size(); draw(); }).observe(root);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(root); else { seen = true; go(); }
  fxUlanLib.tingla(root, document, 'visibilitychange', go);
  const recolor = () => { col = getComputedStyle(root).color; if (!raf) draw(); };
  fxUlanLib.kuzat(root, document.documentElement, recolor, { attributes: true, attributeFilter: ['data-fx-scheme', 'data-fx-theme', 'class', 'style'] });
  new MutationObserver(recolor).observe(root, { attributes: true, attributeFilter: ['data-tone', 'data-on', 'style'] });
  const host = root.parentElement;
  host?.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = root.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }, { passive: true });
  host?.addEventListener('pointerleave', () => { mx = my = -1e4; });
}

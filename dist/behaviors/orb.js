// Shar ichidagi ovoz toʻlqinlari (Ustoz 18.10: «ichida liniyalar bilan qimirlab turadigan toʻlqin»): canvas 2D, Siri kabi lentalar.
// <span class="fx-orb" data-fx-orb [data-state="idle|thinking|talking|handoff"]>…</span>
// Ranglar — sharning oʻz CSS'idan (--_w1…3, brenddan yasalgan); holat — data-state (amplituda va tezlik silliq oʻzgaradi).
// Koʻrinmasa (ekrandan tashqari, tab yashirin) — chizmaydi; harakat kamaytirilsa — bitta tinch kadr. JS boʻlmasa — CSS gradient shar qoladi.
const FX_ORB_STATE = { idle: [0.22, 0.5], thinking: [0.38, 1.6], talking: [0.85, 1.1], handoff: [1, 0.8] }; // [amplituda, tezlik]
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
export function orb(root) {
  const cv = document.createElement('canvas'); cv.className = 'fx-orb__lines'; cv.setAttribute('aria-hidden', 'true');
  root.append(cv); root.dataset.lines = '';
  const ctx = cv.getContext('2d'); if (!ctx) return;
  // CSS rangini (oklch(from …) ham) hisoblangan qiymatga aylantirish
  const probe = document.createElement('i'); probe.hidden = true; root.append(probe);
  const colors = () => ['--_w1', '--_w2', '--_w3'].map(v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; });
  let col = colors(), w = 0, h = 0, amp = 0.2, speed = 0.5, t = Math.random() * 100, raf = 0, seen = true, last = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const size = () => { const r = root.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); w = cv.width = Math.max(1, Math.round(r.width * d)); h = cv.height = Math.max(1, Math.round(r.height * d)); };
  // Siri (iOS 9) formulasi: sinus × chetga soʻnish; har lenta — oʻz chastotasi, fazasi va «nafasi»
  const curves = [0, 1, 2].map(i => ({ f: 1.6 + i * 0.7, p: i * 2.1, a: 0.9 - i * 0.18, s: 0.9 + i * 0.35 }));
  const draw = dt => {
    if (!col[0] || col[0] === 'rgba(0, 0, 0, 0)') col = colors(); // DOM'ga qoʻshilmasdan oldin rang hisoblanmaydi
    const [ta, ts] = FX_ORB_STATE[root.dataset.state] || FX_ORB_STATE.idle;
    amp += (ta - amp) * Math.min(1, dt * 4); speed += (ts - speed) * Math.min(1, dt * 3); t += dt * speed;
    ctx.clearRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter';
    const mid = h / 2, n = 48;
    curves.forEach((c, i) => {
      const talk = root.dataset.state === 'talking' ? 0.65 + 0.35 * Math.abs(Math.sin(t * 7 + i)) : 1;
      const A = mid * 0.62 * amp * c.a * talk * (0.75 + 0.25 * Math.sin(t * c.s + c.p));
      ctx.beginPath();
      for (let k = 0; k <= n; k++) { const x = -2 + (4 * k) / n, att = (4 / (4 + x ** 4)) ** 4; ctx.lineTo(((x + 2) / 4) * w, mid + A * att * Math.sin(c.f * x * 2.2 - t * 3 * c.s + c.p)); }
      for (let k = n; k >= 0; k--) { const x = -2 + (4 * k) / n, att = (4 / (4 + x ** 4)) ** 4; ctx.lineTo(((x + 2) / 4) * w, mid - A * att * Math.sin(c.f * x * 2.2 - t * 3 * c.s + c.p) * 0.35); }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'transparent'); g.addColorStop(0.5, col[i] || col[0]); g.addColorStop(1, 'transparent');
      ctx.fillStyle = g; ctx.globalAlpha = 0.75; ctx.fill();
      ctx.globalAlpha = 1; ctx.lineWidth = Math.max(1, w / 90); ctx.strokeStyle = g; ctx.stroke();
    });
    ctx.globalCompositeOperation = 'source-over';
  };
  const loop = now => { const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; draw(dt); raf = seen && !document.hidden && !still.matches ? requestAnimationFrame(loop) : 0; };
  const go = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
  size(); draw(0);
  new ResizeObserver(() => { size(); draw(0); }).observe(root);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }).observe(root);
  fxUlanLib.tingla(root, document, 'visibilitychange', () => { if (!document.hidden) go(); });
  // mavzu yoki rang almashsa — ranglarni qayta oʻqish
  fxUlanLib.kuzat(root, document.documentElement, () => { col = colors(); if (!raf) draw(0); }, { attributes: true, attributeFilter: ['data-fx-scheme', 'data-fx-theme', 'style'] });
  new MutationObserver(() => { col = colors(); go(); }).observe(root, { attributes: true, attributeFilter: ['data-state', 'data-color', 'style'] });
  if (!still.matches) go();
}

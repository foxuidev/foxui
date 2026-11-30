// Karusel (APG carousel): oldingi/keyingi, nuqtalar (tablist), avto-oʻynatish + pauza, scroll-snap bilan surish.
// Ulanish: <div class="fx-carousel" data-fx-carousel [data-autoplay="4000"] [data-loop]> ichida .fx-carousel__viewport > .fx-carousel__slide*,
// .fx-carousel__btn[data-dir=prev|next], .fx-carousel__dots (bosh boʻlsa xulq nuqtalarni quradi), .fx-carousel__play.
// Avto-oʻynatish: sichqoncha/fokus ustida pauza; "prefers-reduced-motion" da hech qachon boshlanmaydi.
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
export function carousel(root) {
  const vp = root.querySelector('.fx-carousel__viewport'), slides = [...root.querySelectorAll('.fx-carousel__slide')], n = slides.length;
  if (!vp || n < 2) return;
  const prev = root.querySelector('[data-dir="prev"]'), next = root.querySelector('[data-dir="next"]'), dotsBox = root.querySelector('.fx-carousel__thumbs, .fx-carousel__dots'), play = root.querySelector('.fx-carousel__play');
  const loop = root.hasAttribute('data-loop'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, delay = +root.dataset.autoplay || 0;
  if (!root.hasAttribute('role')) { root.setAttribute('role', 'region'); root.setAttribute('aria-roledescription', 'karusel'); }
  if (!vp.hasAttribute('tabindex')) vp.tabIndex = 0;
  slides.forEach((s, i) => { s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'slayd'); if (!s.hasAttribute('aria-label')) s.setAttribute('aria-label', `${i + 1} / ${n}`); });
  let cur = 0, timer = 0, playing = !!delay && !reduce, hold = false;
  let dots = [];
  if (dotsBox) {
    dotsBox.setAttribute('role', 'tablist'); dotsBox.setAttribute('aria-label', 'Slaydni tanlash');
    if (!dotsBox.children.length) for (let i = 0; i < n; i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-carousel__dot'; b.setAttribute('aria-label', `${i + 1}-slayd`); dotsBox.append(b); }
    dots = [...dotsBox.children]; dots.forEach((b, i) => { b.setAttribute('role', 'tab'); if (!b.hasAttribute('aria-label') && !b.textContent.trim()) b.setAttribute('aria-label', b.querySelector('img')?.alt || `${i + 1}-slayd`); });
    // kichik rasmlar (4.159): .fx-carousel__thumbs > button.fx-carousel__thumb — nuqtalar oʻrnida, joriysi koʻrinishga suriladi
  }
  const paint = () => {
    dots.forEach((b, i) => { b.setAttribute('aria-selected', String(i === cur)); b.tabIndex = i === cur ? 0 : -1; });
    if (dotsBox?.classList.contains('fx-carousel__thumbs')) { const t = dots[cur]; if (t) dotsBox.scrollTo({ left: t.offsetLeft - (dotsBox.clientWidth - t.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' }); }
    if (prev) prev.disabled = !loop && cur === 0; if (next) next.disabled = !loop && cur === n - 1;
    slides.forEach((s, i) => s.toggleAttribute('data-active', i === cur));
    vp.setAttribute('aria-live', playing && !hold ? 'off' : 'polite');
    if (play) { play.setAttribute('aria-pressed', String(!playing)); play.textContent = playing ? 'Pauza' : 'Öynatiş'; }
  };
  const go = i => { cur = loop ? (i + n) % n : Math.max(0, Math.min(n - 1, i)); vp.scrollTo({ left: slides[cur].offsetLeft, top: 0 }); paint(); root.dispatchEvent(new CustomEvent('fx-carousel-change', { bubbles: true, detail: { index: cur } })); };
  let raf = 0;
  vp.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
    let best = 0, d = Infinity; slides.forEach((s, i) => { const x = Math.abs(s.offsetLeft - vp.scrollLeft); if (x < d) { d = x; best = i; } });
    if (Math.abs(vp.scrollLeft) >= vp.scrollWidth - vp.clientWidth - 2) best = n - 1; // oxiriga yetdi (multi: bir nechta slayd birga koʻrinadi)
    if (best !== cur) { cur = best; paint(); }
  }); }, { passive: true });
  prev?.addEventListener('click', () => go(cur - 1)); next?.addEventListener('click', () => go(cur + 1));
  dots.forEach((b, i) => b.addEventListener('click', () => go(i)));
  dotsBox?.addEventListener('keydown', e => {
    const k = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 0, End: n - 1 }[e.key]; if (k === undefined) return;
    e.preventDefault(); go(k); dots[cur].focus();
  });
  vp.addEventListener('keydown', e => { if (e.target !== vp) return; const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); go(cur + k); } });
  const stop = () => { clearInterval(timer); timer = 0; };
  const start = () => { stop(); if (playing && !hold) timer = fxUlanLib.takror(root, () => go(cur + 1 >= n ? 0 : cur + 1), delay); };
  if (delay && !reduce) {
    const pause = v => () => { hold = v; paint(); start(); };
    root.addEventListener('mouseenter', pause(true)); root.addEventListener('mouseleave', pause(false));
    root.addEventListener('focusin', pause(true)); root.addEventListener('focusout', pause(false));
    play?.addEventListener('click', () => { playing = !playing; paint(); start(); });
  } else if (play) { play.hidden = true; }
  paint(); start();
}

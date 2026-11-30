// Aylanuvçi iqtibos (Manbaa «Şior kartasi» naqşi otaga, Tojir 31.10 — ikkinçi loyiha so'radi):
// <figure class="fx-quote" data-variant="aside" data-fx-quote="tamoyil" [data-interval="12"] [data-order="seq"]>
//   <p class="fx-quote__nom">Tamoyilimiz</p> <blockquote>…</blockquote> <figcaption>…</figcaption>
//   <template data-quote-variants><div data-quote-item><blockquote>…</blockquote><figcaption>…</figcaption></div> …</template>
//   [<button data-quote-next>Keyingisi</button>] </figure>
// Server bittasini çizadi (CLS yöq), xulq darhol navbatdagisini qöyadi: aralaştirilgan navbat localStorage'da (fx-quote:<kalit>) —
// har oçilişda keyingisi, hammasi körilgaç qaytadan. data-interval (soniya, kamida 4) — joyida almaşadi, progress çizig'i bilan;
// fokusda, ekrandan çiqqanda, tab yaşirin bölsa va prefers-reduced-motion'da töxtaydi; [data-quote-pause] — pauza (WCAG 2.2.2).
// Matn faqat sahifadagi <template>dan klonlanadi — tarmoqdan yoki satrdan HTML olinmaydi. Hodisa: fx-quote-change (detail { index }).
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
export function quote(root) {
  const tpl = root.querySelector('template[data-quote-variants]');
  const items = tpl ? [...tpl.content.querySelectorAll('[data-quote-item]')] : [];
  if (items.length < 2) return;
  const key = `fx-quote:${root.dataset.fxQuote || 'q'}`, n = items.length;
  const navbat = () => {
    let q = [];
    try { q = JSON.parse(localStorage.getItem(key) || '[]'); } catch { q = []; }
    if (!Array.isArray(q) || !q.length || q.some(i => !Number.isInteger(i) || i < 0 || i >= n)) {
      q = items.map((_, i) => i);
      if (root.dataset.order !== 'seq') for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
    }
    const i = q.shift();
    try { localStorage.setItem(key, JSON.stringify(q)); } catch { /* saqlab bölmadi — mayli */ }
    return i;
  };
  let joriy = -1;
  const qoy = i => {
    const src = items[i]; if (!src) return;
    const bq = src.querySelector('blockquote'), fc = src.querySelector('figcaption');
    const eskiBq = root.querySelector(':scope > blockquote'), eskiFc = root.querySelector(':scope > figcaption:not(.fx-quote__nom)');
    if (bq && eskiBq) eskiBq.replaceWith(bq.cloneNode(true));
    if (fc && eskiFc) eskiFc.replaceWith(fc.cloneNode(true));
    else if (fc && !eskiFc) root.querySelector(':scope > blockquote')?.after(fc.cloneNode(true));
    else if (!fc && eskiFc) eskiFc.remove();
    joriy = i;
    root.dispatchEvent(new CustomEvent('fx-quote-change', { bubbles: true, detail: { index: i } }));
  };
  qoy(navbat());
  const tinch = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // avto almaşiş (Ustoz 31.10: RedFox «Oldin va keyin» kabi): interval kamida 4 s (4,5 s ham bo'ladi), progress çizig'i (--_quote-dur),
  // pauza tugmasi [data-quote-pause] (WCAG 2.2.2), ekrandan çiqsa yoki tab yaşirin bölsa — töxtaydi; siçqonça ustida töxtamaydi, fokusda — töxtaydi
  const sek = Math.max(4, Number(root.dataset.interval) || 0), avto = !!root.dataset.interval && !tinch;
  const pauzaBtn = root.querySelector('[data-quote-pause]');
  let soat = null, toxta = false, pauza = false, fokus = false, korinadi = true;
  root.style.setProperty('--_quote-dur', `${sek * 1000}ms`);
  const chiziq = () => { root.removeAttribute('data-yuryapti'); void root.offsetWidth; if (avto && !toxta && !pauza) root.setAttribute('data-yuryapti', ''); };
  const keyingi = () => new Promise(res => {
    if (tinch) { qoy(navbat()); return res(); }
    root.dataset.state = 'out';
    setTimeout(() => { qoy(navbat()); delete root.dataset.state; res(); }, 200);
  });
  const ishga = () => {
    clearTimeout(soat); soat = null;
    const yur = avto && !toxta && !pauza && !fokus && korinadi && !document.hidden;
    root.toggleAttribute('data-toxtagan', !yur && avto);
    if (yur) soat = setTimeout(() => { keyingi(); chiziq(); ishga(); }, sek * 1000);
  };
  root.addEventListener('focusin', () => { fokus = true; ishga(); });
  root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) { fokus = false; chiziq(); ishga(); } });
  fxUlanLib.tingla(root, document, 'visibilitychange', () => { if (!document.hidden) chiziq(); ishga(); });
  if (typeof IntersectionObserver === 'function') new IntersectionObserver(([e]) => { korinadi = e.isIntersecting; if (korinadi) chiziq(); ishga(); }, { threshold: 0.3 }).observe(root);
  if (pauzaBtn) {
    pauzaBtn.hidden = !avto;
    pauzaBtn.addEventListener('click', () => {
      pauza = !pauza; pauzaBtn.setAttribute('aria-pressed', String(pauza));
      pauzaBtn.setAttribute('aria-label', pauza ? 'Avtomatik almaşişni davom ettiriş' : "Avtomatik almaşişni töxtatiş");
      chiziq(); ishga();
    });
  }
  // eski usul: «Keyingisi» — bosilsa avto almaşiş butunlay töxtaydi
  root.querySelector('[data-quote-next]')?.addEventListener('click', () => { toxta = true; chiziq(); ishga(); keyingi(); });
  chiziq(); ishga();
  root.fxQuote = { get index() { return joriy; } };
}

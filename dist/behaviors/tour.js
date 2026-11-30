// Tanishuv turi (product tour): qadamlar manbasi `.fx-tour__steps > li[data-target="#id yoki selektor"]` (h3 + p). Ildiz `.fx-tour[hidden]` + data-fx-tour.
// Boshlash: <button data-fx-tour-start="ildiz-id"> yoki root.fxTour.start(). Keyingi/Oldingi/Oʻtkazib yuborish; Esc yopadi, ← → qadam almashtiradi.
// Hodisa: `fx-tour-step` (detail.index), `fx-tour-end` (detail.completed). Nishon yoʻq boʻlsa qadam markazda ochiladi.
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
export function tour(root) {
  const steps = [...root.querySelectorAll('.fx-tour__steps > li')];
  if (!steps.length) return;
  const spot = Object.assign(document.createElement('div'), { className: 'fx-tour__spot' }); spot.setAttribute('aria-hidden', 'true');
  const card = document.createElement('div'); card.className = 'fx-tour__card'; card.tabIndex = -1; card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'false');
  card.innerHTML = '<span class="fx-tour__count" aria-live="polite"></span><h3 class="fx-tour__title"></h3><p class="fx-tour__text"></p><div class="fx-tour__dots" aria-hidden="true"></div>' +
    '<div class="fx-tour__actions"><button type="button" class="fx-btn fx-tour__skip" data-variant="ghost" data-size="sm" data-act="skip">Ötkazib yuboriş</button>' +
    '<button type="button" class="fx-btn" data-variant="outline" data-size="sm" data-act="prev">Oldingi</button><button type="button" class="fx-btn" data-variant="primary" data-size="sm" data-act="next">Keyingi</button></div>';
  root.append(spot, card);
  const $ = s => card.querySelector(s), dots = $('.fx-tour__dots');
  steps.forEach(() => dots.append(Object.assign(document.createElement('span'), { className: 'fx-tour__dot' })));
  let i = 0, opener = null;
  const pad = 6;
  const place = () => {
    const st = steps[i], t = st.dataset.target ? document.querySelector(st.dataset.target) : null;
    const vw = innerWidth, vh = innerHeight;
    root.toggleAttribute('data-centered', !t);
    let r = t ? t.getBoundingClientRect() : { left: vw / 2, top: vh / 2, width: 0, height: 0, bottom: vh / 2, right: vw / 2 };
    if (t) { root.style.setProperty('--fx-tour-x', `${r.left - pad}px`); root.style.setProperty('--fx-tour-y', `${r.top - pad}px`); root.style.setProperty('--fx-tour-w', `${r.width + pad * 2}px`); root.style.setProperty('--fx-tour-h', `${r.height + pad * 2}px`); }
    else { root.style.setProperty('--fx-tour-x', `${vw / 2}px`); root.style.setProperty('--fx-tour-y', `${vh / 2}px`); root.style.setProperty('--fx-tour-w', '0px'); root.style.setProperty('--fx-tour-h', '0px'); }
    const cw = card.offsetWidth, ch = card.offsetHeight, gap = 14;
    let cx, cy;
    if (!t) { cx = (vw - cw) / 2; cy = (vh - ch) / 2; }
    else {
      cy = r.bottom + pad + gap; if (cy + ch > vh - 8) cy = r.top - pad - gap - ch; if (cy < 8) cy = Math.min(Math.max(8, vh - ch - 8), r.bottom + gap);
      cx = Math.min(Math.max(8, r.left), vw - cw - 8);
    }
    root.style.setProperty('--fx-tour-cx', `${cx}px`); root.style.setProperty('--fx-tour-cy', `${cy}px`);
  };
  const show = n => {
    i = Math.max(0, Math.min(steps.length - 1, n)); const st = steps[i];
    $('.fx-tour__count').textContent = `${i + 1} / ${steps.length}`;
    $('.fx-tour__title').textContent = st.querySelector('h3')?.textContent || ''; $('.fx-tour__text').textContent = st.querySelector('p')?.textContent || '';
    card.setAttribute('aria-label', $('.fx-tour__title').textContent);
    [...dots.children].forEach((d, k) => k === i ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current'));
    $('[data-act="prev"]').hidden = i === 0; $('[data-act="next"]').textContent = i === steps.length - 1 ? 'Tugatiş' : 'Keyingi'; $('[data-act="skip"]').hidden = i === steps.length - 1;
    const t = st.dataset.target ? document.querySelector(st.dataset.target) : null;
    t?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    place(); $('[data-act="next"]').focus({ preventScroll: true });
    root.dispatchEvent(new CustomEvent('fx-tour-step', { bubbles: true, detail: { index: i } }));
  };
  const end = completed => { root.hidden = true; removeEventListener('resize', place); removeEventListener('scroll', place, true); root.dispatchEvent(new CustomEvent('fx-tour-end', { bubbles: true, detail: { completed } })); opener?.focus?.(); opener = null; };
  const start = (from, at = 0) => { opener = from || document.activeElement; root.hidden = false; root.setAttribute('data-snap', ''); addEventListener('resize', place); addEventListener('scroll', place, true); show(at); requestAnimationFrame(() => requestAnimationFrame(() => root.removeAttribute('data-snap'))); }; // swap-ok: tur davomida, end'da olinadi
  card.addEventListener('click', e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a === 'next') (i === steps.length - 1 ? end(true) : show(i + 1)); else if (a === 'prev') show(i - 1); else if (a === 'skip') end(false); });
  root.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); end(false); } else if (e.key === 'ArrowRight' && e.target === card) show(i + 1); else if (e.key === 'ArrowLeft' && e.target === card) show(i - 1); });
  // Boshlash tugmasi yoki puls nuqta (beacon, 4.161): data-tour-step="2" — shu qadamdan; nuqta bosilgach «koʻrildi» (data-seen) boʻladi
  fxUlanLib.tingla(root, document, 'click', e => { const b = e.target.closest('[data-fx-tour-start]'); if (!b || b.dataset.fxTourStart !== root.id) return; if (b.classList.contains('fx-tour__beacon')) b.setAttribute('data-seen', ''); start(b, Math.max(0, (+b.dataset.tourStep || 1) - 1)); });
  root.fxTour = { start: (at = 0) => start(null, at), end: () => end(false) };
  root.hidden = true;
}

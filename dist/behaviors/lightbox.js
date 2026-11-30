// Lightbox: <dialog class="fx-lightbox" id="…" data-fx-lightbox>; ichki tuzilmani xulq quradi.
// Ochuvchilar: istalgan element/havola data-fx-lightbox-target="<dialog id>" (+ href katta rasmga, data-caption). Bir id — bir guruh.
// Klaviatura: ← → rasmlar, Esc yopadi (native dialog). Surish (swipe): stage boʻylab gorizontal. Rasm atrofidagi böş joy bosilsa — yopiladi
// (≤ 10 px surilgan bosiş; Ustoz 11.11, redfox.uz). Yaqinlaştiriş — faqat data-zoomable bilan (⊕, rasmni bosiş, +/− yoki Z; Ustoz 11.11:
// «1 tasi özi yaxşigina kattalaşdi» — standart öçiq). Ikonlar — Phosphor (icons/), matn belgisi emas.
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
export function lightbox(root) {
  const id = root.id; if (!id || root.querySelector('.fx-lightbox__img')) return;
  // Phosphor 2.1.1 (MIT): arrow-left, arrow-right, x, magnifying-glass-plus — dialog içida bir martadan
  const IK = { prev: 'M224,128a8,8,0,0,1-8,8H59.31l58.35,58.34a8,8,0,0,1-11.32,11.32l-72-72a8,8,0,0,1,0-11.32l72-72a8,8,0,0,1,11.32,11.32L59.31,120H216A8,8,0,0,1,224,128Z', next: 'M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z', x: 'M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z', zoom: 'M152,112a8,8,0,0,1-8,8H120v24a8,8,0,0,1-16,0V120H80a8,8,0,0,1,0-16h24V80a8,8,0,0,1,16,0v24h24A8,8,0,0,1,152,112Zm77.66,117.66a8,8,0,0,1-11.32,0l-50.06-50.07a88.11,88.11,0,1,1,11.31-11.31l50.07,50.06A8,8,0,0,1,229.66,229.66ZM112,184a72,72,0,1,0-72-72A72.08,72.08,0,0,0,112,184Z' };
  const ik = k => `<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="${IK[k]}"/></svg>`, zoomable = root.hasAttribute('data-zoomable');
  const btn = (cls, label, txt, extra = '') => `<button type="button" class="fx-lightbox__btn ${cls}" aria-label="${label}" ${extra}>${txt}</button>`;
  // Tartib (06.11): boşqaruvlar DOM'da rasmdan KEYIN — CSS anchor positioning ularni rasm çegarasiga bog'laydi (Chrome: langar oldin kelişi şart).
  // __bar — tepadagi böş joy (telefonda ✕ va sanagiç şu qatorda körinadi). Fokus oçilganda — «Yopiş» (autofocus).
  root.innerHTML = `<div class="fx-lightbox__bar" aria-hidden="true"></div>` +
    `<div class="fx-lightbox__stage"><img class="fx-lightbox__img" alt="">${btn('fx-lightbox__nav', 'Oldingi rasm', ik('prev'), 'data-dir="prev"')}${btn('fx-lightbox__nav', 'Keyingi rasm', ik('next'), 'data-dir="next"')}</div>` +
    `<span class="fx-lightbox__count" aria-live="polite"></span><span class="fx-lightbox__actions">${zoomable ? btn('fx-lightbox__zoom', 'Yaqinlaştiriş', ik('zoom'), 'aria-pressed="false"') : ''}${btn('fx-lightbox__close', 'Yopiş', ik('x'), 'autofocus')}</span>` +
    `<p class="fx-lightbox__caption"></p>`;
  if (!root.hasAttribute('aria-label') && !root.hasAttribute('aria-labelledby')) root.setAttribute('aria-label', 'Rasm koʻrgich');
  const $ = s => root.querySelector(s), img = $('.fx-lightbox__img'), stage = $('.fx-lightbox__stage'), zoomBtn = $('.fx-lightbox__zoom');
  let items = [], i = 0, opener = null;
  const zoom = (on, e) => {
    if (!zoomable) return;
    root.toggleAttribute('data-zoom', on); zoomBtn.setAttribute('aria-pressed', String(on)); zoomBtn.setAttribute('aria-label', on ? 'Kiçraytiriş' : 'Yaqinlaştiriş');
    if (on) origin(e); else img.style.transformOrigin = '';
  };
  const origin = e => { if (!e) return; const r = img.getBoundingClientRect(); img.style.transformOrigin = `${Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100))}% ${Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100))}%`; };
  const show = n => {
    i = (n + items.length) % items.length; const el = items[i], t = el.querySelector('img');
    img.src = el.dataset.full || el.getAttribute('href') || t?.currentSrc || t?.src || ''; img.alt = t?.alt || el.getAttribute('aria-label') || '';
    $('.fx-lightbox__caption').textContent = el.dataset.caption || t?.alt || '';
    $('.fx-lightbox__count').textContent = `${i + 1} / ${items.length}`; root.toggleAttribute('data-single', items.length < 2); zoom(false);
  };
  fxUlanLib.tingla(root, document, 'click', e => {
    const a = e.target.closest(`[data-fx-lightbox-target="${id}"]`); if (!a) return;
    e.preventDefault(); opener = a; items = [...document.querySelectorAll(`[data-fx-lightbox-target="${id}"]`)]; show(items.indexOf(a)); root.showModal();
  });
  root.addEventListener('close', () => { zoom(false); opener?.focus?.(); });
  $('.fx-lightbox__close').addEventListener('click', () => root.close());
  zoomBtn?.addEventListener('click', () => zoom(!root.hasAttribute('data-zoom')));
  root.querySelectorAll('.fx-lightbox__nav').forEach(b => b.addEventListener('click', () => show(i + (b.dataset.dir === 'next' ? 1 : -1))));
  img.addEventListener('click', e => zoom(!root.hasAttribute('data-zoom'), e));
  stage.addEventListener('pointermove', e => { if (root.hasAttribute('data-zoom') && e.pointerType === 'mouse') origin(e); });
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(i + 1); else if (e.key === 'ArrowLeft') show(i - 1);
    else if (e.key === '+' || e.key === '=') zoom(true); else if (e.key === '-') zoom(false); else if (e.key.toLowerCase() === 'z' && !e.metaKey && !e.ctrlKey) zoom(!root.hasAttribute('data-zoom'));
  });
  let x0 = null, p0 = null;
  stage.addEventListener('pointerdown', e => { x0 = e.clientX; });
  // böş joy (rasm, tugma, imzo emas) bosilsa — yopiladi; boşlanişi ham, oxiri ham böş joyda, ≤ 10 px surilgan (swipe yoki belgilaş emas)
  const bosh = t => !t.closest('.fx-lightbox__img, .fx-lightbox__btn, .fx-lightbox__caption, .fx-lightbox__count');
  root.addEventListener('pointerdown', e => { p0 = e.button === 0 && bosh(e.target) ? [e.clientX, e.clientY] : null; });
  root.addEventListener('click', e => { const p = p0; p0 = null;
    if (p && bosh(e.target) && Math.hypot(e.clientX - p[0], e.clientY - p[1]) <= 10 && !('swiped' in root.dataset)) root.close(); });
  stage.addEventListener('pointerup', e => {
    if (x0 === null) return; const dx = e.clientX - x0; x0 = null;
    if (!root.hasAttribute('data-zoom') && Math.abs(dx) > 50) { show(i + (dx < 0 ? 1 : -1)); root.dataset.swiped = ''; setTimeout(() => delete root.dataset.swiped, 0); }
  });
  img.addEventListener('click', e => { if ('swiped' in root.dataset) e.stopImmediatePropagation(); }, true);
}

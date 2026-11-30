// Sessiya tugashi ogohlantirishi (4.197, GOV.UK «Timeout warning»): <dialog class="fx-dialog fx-sessionwarn" data-fx-sessionwarn
// data-timeout="900" data-warn="120" role="alertdialog" closedby="none"> — sessiya muddati (soniya) va qolganda ogohlantirish chegarasi.
// Ogohlantirishgacha foydalanuvchi faolligi (klaviatura, bosish, scroll) taymerni qayta boshlaydi (data-activity="off" — faqat server
// vaqti). Oynada teskari sanoq (.fx-sessionwarn__time, koʻrinadigan — har soniya; ekran oʻquvchiga — faqat har daqiqada va 20 s qolganda),
// [data-sessionwarn="extend"] «Davom etish» (Esc ham shu) → hodisa «fx-sessionwarn-extend», taymer qayta; [data-sessionwarn="signout"]
// → «fx-sessionwarn-signout» (data-signout-url boʻlsa — oʻsha manzilga). 0 da → «fx-sessionwarn-expired», .fx-sessionwarn__expired koʻrinadi.
// Dasturiy: el.fxSession.reset(), el.fxSession.warn(soniya) — darhol ogohlantirish; [data-sessionwarn-open="id"] tugmasi — namuna uchun.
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
export function sessionwarn(root) {
  if (root.fxSession) return;
  const total = +(root.dataset.timeout || 900), warnAt = Math.min(+(root.dataset.warn || 120), total);
  const $ = s => root.querySelector(s), timeEl = $('.fx-sessionwarn__time'), bar = $('.fx-sessionwarn__bar'), expired = $('.fx-sessionwarn__expired'), main = $('.fx-sessionwarn__main');
  let sr = $('.fx-sessionwarn__sr');
  if (!sr) { sr = document.createElement('span'); sr.className = 'fx-sr-only fx-sessionwarn__sr'; sr.setAttribute('aria-live', 'assertive'); root.append(sr); }
  let deadline = 0, idle = 0, tick = 0, warning = false, opener = null;
  const words = s => { const m = Math.floor(s / 60), r = s % 60; return [m && `${m} daqiqa`, (r || !m) && `${r} soniya`].filter(Boolean).join(' '); };
  const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const stop = () => { clearTimeout(idle); clearInterval(tick); };
  const paint = left => {
    if (timeEl) timeEl.textContent = clock(left);
    if (bar) bar.style.setProperty('--fx-sessionwarn-left', `${Math.max(0, left / warnAt) * 100}%`);
    root.dataset.state = left <= 0 ? 'expired' : left <= 30 ? 'urgent' : 'warning';
    if (left > 0 && (left % 60 === 0 || left === 20)) sr.textContent = `Sessiya ${words(left)}dan keyin tugaydi`;
  };
  const expire = () => {
    stop(); paint(0);
    if (main) main.hidden = true; if (expired) { expired.hidden = false; expired.tabIndex = -1; expired.focus(); }
    sr.textContent = 'Sessiya tugadi. Xavfsizlik uçun tizimdan çiqdingiz.';
    root.dispatchEvent(new CustomEvent('fx-sessionwarn-expired', { bubbles: true }));
  };
  const warn = (left = warnAt) => {
    if (!root.isConnected) { stop(); return; } // sahifa almaşgan — uzilgan dialog oçilmaydi (showModal xato beradi)
    stop(); warning = true; deadline = Date.now() + left * 1000;
    if (main) main.hidden = false; if (expired) expired.hidden = true;
    if (!root.open) { opener = document.activeElement; root.showModal?.(); }
    sr.textContent = ''; paint(left);
    tick = fxUlanLib.takror(root, () => { const l = Math.max(0, Math.round((deadline - Date.now()) / 1000)); if (l <= 0) expire(); else paint(l); }, 1000);
  };
  const close = () => { warning = false; if (root.open) root.close(); delete root.dataset.state; if (opener && opener.isConnected) opener.focus(); opener = null; };
  const reset = () => { stop(); warning = false; idle = setTimeout(() => warn(warnAt), (total - warnAt) * 1000); };
  const extend = () => { close(); reset(); sr.textContent = ''; root.dispatchEvent(new CustomEvent('fx-sessionwarn-extend', { bubbles: true })); };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-sessionwarn]'); if (!b) return;
    if (b.dataset.sessionwarn === 'extend') extend();
    else if (b.dataset.sessionwarn === 'signout') {
      stop(); const ev = new CustomEvent('fx-sessionwarn-signout', { bubbles: true, cancelable: true });
      if (root.dispatchEvent(ev) && root.dataset.signoutUrl) location.assign(root.dataset.signoutUrl); else close();
    }
  });
  root.addEventListener('cancel', e => { e.preventDefault(); if (root.dataset.state !== 'expired') extend(); });
  if (root.dataset.activity !== 'off') {
    let last = 0;
    const act = () => { const n = Date.now(); if (warning || n - last < 1000) return; last = n; reset(); };
    for (const t of ['keydown', 'pointerdown', 'scroll']) fxUlanLib.tingla(root, document, t, act, { passive: true, capture: true });
  }
  if (root.id) fxUlanLib.tingla(root, document, 'click', e => { if (e.target.closest(`[data-sessionwarn-open="${root.id}"]`)) warn(warnAt); });
  root.fxSession = { reset, warn, extend };
  reset();
}

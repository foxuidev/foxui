// Ulanish / oflayn banneri (4.163): <div class="fx-offline" data-fx-offline hidden> … <p class="fx-offline__text">.
// Internet uzilsa — koʻrinadi (data-state="offline"), qaytsa — «qayta ulandi» (data-state="online") va data-hide-after (ms, standart 3000)
// dan keyin yashirinadi. Matnlar: data-offline-text, data-online-text. [data-offline="retry"] — holatni qayta tekshiradi.
// Hodisa: "fx-connection" (detail.online). Matn koʻringandan keyin yoziladi — role="status" uni bir marta aytadi.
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
export function offline(root) {
  const text = root.querySelector('.fx-offline__text');
  const words = {
    offline: root.dataset.offlineText || 'Internet yöq — özgarişlar qurilmada saqlanib turibdi',
    online: root.dataset.onlineText || 'Internet qayta ulandi',
  };
  if (!root.hasAttribute('role')) root.setAttribute('role', 'status');
  let timer;
  const show = state => {
    clearTimeout(timer);
    root.dataset.state = state; root.hidden = false;
    if (text) { text.textContent = ''; setTimeout(() => { text.textContent = words[state]; }, 30); }
    if (state === 'online') timer = setTimeout(() => { root.hidden = true; }, +root.dataset.hideAfter || 3000);
    root.dispatchEvent(new CustomEvent('fx-connection', { bubbles: true, detail: { online: state === 'online' } }));
  };
  if (navigator.onLine === false) show('offline');
  else if (root.dataset.position !== 'inline') root.hidden = true;
  fxUlanLib.tingla(root, window, 'offline', () => show('offline'));
  fxUlanLib.tingla(root, window, 'online', () => show('online'));
  root.querySelector('[data-offline="retry"]')?.addEventListener('click', () => show(navigator.onLine ? 'online' : 'offline'));
}

// Tez chiqish (4-toʻlqin 4.165, GOV.UK «Exit this page»). Ulanish: <div class="fx-quickexit" data-fx-quickexit> ichida
// <a class="fx-quickexit__btn" href="https://neytral-sayt">. Manzil — data-url yoki tugma href. Faollashtirish: tugmani bosish yoki Shift'ni
// 5 soniya ichida ketma-ket 3 marta bosish (orada boshqa tugma bosilsa — hisob yangidan; katta harf yozish chiqarib yubormaydi).
// Chiqishda: bekor qilinadigan «fx-quickexit» hodisasi (detail.url) → sahifa darhol parda bilan yopiladi → location.replace(url)
// («Orqaga» tugmasi bu sahifaga qaytarmaydi). Shift hisobi ekran oʻquvchiga role=status orqali aytiladi.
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
export function quickexit(root) {
  const btn = root.querySelector('.fx-quickexit__btn');
  const url = () => root.dataset.url || btn?.getAttribute('href') || 'https://www.google.com';
  let dots = root.querySelector('.fx-quickexit__dots'), status = root.querySelector('.fx-quickexit__status');
  if (!dots) { dots = document.createElement('span'); dots.className = 'fx-quickexit__dots'; dots.setAttribute('aria-hidden', 'true'); dots.innerHTML = '<i></i><i></i><i></i>'; (root.querySelector('.fx-quickexit__hint') || root).append(dots); }
  if (!status) { status = document.createElement('span'); status.className = 'fx-quickexit__status'; status.setAttribute('role', 'status'); root.append(status); }
  let n = 0, timer = 0;
  const paint = () => { [...dots.children].forEach((d, i) => d.toggleAttribute('data-on', i < n)); };
  const reset = () => { n = 0; clearTimeout(timer); paint(); };
  const exit = () => {
    const ev = new CustomEvent('fx-quickexit', { bubbles: true, cancelable: true, detail: { url: url() } });
    if (!root.dispatchEvent(ev)) { reset(); return; }
    const o = document.createElement('div'); o.className = 'fx-quickexit__overlay'; o.textContent = 'Sahifadan çiqilmoqda…';
    document.body.append(o); document.title = 'Yuklanmoqda';
    location.replace(url());
  };
  btn?.addEventListener('click', e => { e.preventDefault(); exit(); });
  fxUlanLib.tingla(root, document, 'keydown', e => {
    if (!root.isConnected) return;
    if (e.key !== 'Shift') { if (n) reset(); return; }
    if (e.repeat) return;
    n++; paint(); clearTimeout(timer);
    if (n >= 3) { status.textContent = 'Sahifadan çiqilmoqda'; n = 0; exit(); return; }
    status.textContent = `Shift ${n} marta bosildi — çiqiş uçun yana ${3 - n} marta`;
    timer = setTimeout(() => { reset(); status.textContent = 'Tez çiqiş bekor qilindi'; }, 5000);
  });
  root.fxQuickexit = { exit };
}

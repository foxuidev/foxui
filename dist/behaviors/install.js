// «Ilovani örnating» kartasi (Olim — Manbaa, FoxOS; Ustoz 30.10: «Android va iOS uçun yuklab oliş qayerda?»).
// Ulaniş: <section class="fx-install" data-fx-install="manbaa" hidden> … [data-install-prompt] … [data-install-ios] … [data-install-close].
// Android/Chrome/Edge: brauzer «beforeinstallprompt» bersa — karta va bitta «Örnatiş» tugmasi (brauzer oynasini oçadi).
// iOS (Safari va boşqa iOS brauzerlar): örnatiş tugmasi yöq — «Ulaşiş → Bosh ekranga qöşiş» qadamlari körinadi.
// Örnatilgan (standalone) ilovada, prompt bermaydigan brauzerda va yopilgandan keyin (data-again kun, standart 30) — karta yaşirin.
// data-platform="android|ios" — namuna va sinov uçun platformani majburlaş. Hodisalar: fx-install-shown, fx-install-done, fx-install-close.
let fxInstallPrompt = null;
if (typeof window !== 'undefined') {
  // hodisa foxui.js yuklanişidan oldin kelişi mumkin — modul darajasida uşlab qolamiz
  // brauzerning öz taklifi faqat kartasi bor sahifada töxtatiladi (Oqil 30.10) — kartasiz sahifada foydalanuvçi örnatiş yölini yöqotmasin
  addEventListener('beforeinstallprompt', e => { fxInstallPrompt = e; if (document.querySelector('[data-fx-install]')) e.preventDefault(); dispatchEvent(new CustomEvent('fx-install-ready')); }); // swap-ok: modul darajasida, bir marta
}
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
export function install(root) {
  const key = `fx-install:${root.dataset.fxInstall || location.host}`, kun = Number(root.dataset.again) || 30;
  const yopilgan = () => { try { const t = Number(localStorage.getItem(key)); return t > 0 && Date.now() - t < kun * 864e5; } catch { return false; } };
  const eslab = () => { try { localStorage.setItem(key, String(Date.now())); } catch { /* saqlab bölmadi — mayli */ } };
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = root.dataset.platform ? root.dataset.platform === 'ios'
    : /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const tugma = root.querySelector('[data-install-prompt]'), qadam = root.querySelector('[data-install-ios]');
  const korsat = tur => {
    if (standalone() || yopilgan()) return;
    if (tugma) tugma.hidden = tur !== 'prompt';
    if (qadam) qadam.hidden = tur !== 'ios';
    root.hidden = false; root.dataset.tur = tur;
    root.dispatchEvent(new CustomEvent('fx-install-shown', { bubbles: true, detail: { tur } }));
  };
  const yashir = () => { root.hidden = true; };
  if (ios) korsat('ios');
  else if (fxInstallPrompt || root.dataset.platform === 'android') korsat('prompt');
  fxUlanLib.tingla(root, window, 'fx-install-ready', () => { if (!ios) korsat('prompt'); });
  fxUlanLib.tingla(root, window, 'appinstalled', () => { eslab(); yashir(); root.dispatchEvent(new CustomEvent('fx-install-done', { bubbles: true })); });
  tugma?.addEventListener('click', async () => {
    const p = fxInstallPrompt; if (!p) return;
    fxInstallPrompt = null; tugma.disabled = true;
    try { await p.prompt(); const r = await p.userChoice; if (r?.outcome === 'accepted') { eslab(); yashir(); root.dispatchEvent(new CustomEvent('fx-install-done', { bubbles: true })); } }
    catch { /* brauzer rad etdi */ }
    tugma.disabled = false;
  });
  root.querySelector('[data-install-close]')?.addEventListener('click', () => {
    eslab(); yashir(); root.dispatchEvent(new CustomEvent('fx-install-close', { bubbles: true }));
  });
}

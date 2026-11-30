// Telegram Mini App rejimi (Tojir 02.11, Task #799 — Tekinmart e'loni Telegram ičida). Ulaniş: <html data-fx-tma> (+ loyiha özi
// telegram-web-app.js ni ulaydi — FoxUI taşqi skript yuklamaydi). Telegram'dan taşqarida (WebApp yöq yoki initData böş) — heç narsa qilmaydi:
// şu sahifa saytda oddiy forma bölib qoladi.
// Telegram ičida:
//   • <html data-fx-tma-on>, data-fx-scheme = Telegram colorScheme (light | dark), themeChanged'da yangilanadi;
//   • ranglar: themeParams → FoxUI semantik tokenlari. data-fx-tma — neytral sirtlar va matn (bg, secondary_bg, section_bg, text, hint):
//     brend (libos) rangi qoladi; data-fx-tma="toliq" — tugma va havola ham Telegram rangida (button, button_text, link, destructive_text);
//   • safe-area: Telegram'ning --tg-safe-area-inset-* va --tg-content-safe-area-inset-* öziga qöyiladi (components/tma.css);
//   • <form data-fx-tma-main="E'lonni joylaş"> — Telegram'ning pastki tugmasi (MainButton) şu matn bilan; bosilsa form.requestSubmit();
//     forma yaroqsiz bölsa tugma nofaol; formaning öz submit tugmasi yaşirinadi. Yuborilganda — tugmada jarayon;
//   • data-fx-tma-back="/yöl" (istalgan element, birinçisi) — BackButton: yölga yoki (qiymat böş) history.back();
//   • haptic: hodisalar fx-tma-ok / fx-tma-xato (document'ga yoki istalgan elementdan, bubbles) — tebraniş va tugmadagi jarayon töxtaydi;
//     yoki window.fxTma.haptic('success' | 'error' | 'warning'). Forma brauzer tekşiruvidan ötmasa — xato tebranişi.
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
export function tma(root) {
  const W = window.Telegram?.WebApp;
  if (!W || (!W.initData && (!W.platform || W.platform === 'unknown'))) return;
  const html = document.documentElement;
  html.setAttribute('data-fx-tma-on', '');
  try { W.ready(); W.expand?.(); } catch {}
  const toliq = (root.getAttribute('data-fx-tma') || html.getAttribute('data-fx-tma')) === 'toliq';
  const NEYTRAL = { bg_color: ['--fx-bg-page'], secondary_bg_color: ['--fx-bg-subtle', '--fx-bg-muted'], section_bg_color: ['--fx-bg-surface', '--fx-bg-field'],
    text_color: ['--fx-text-primary'], hint_color: ['--fx-text-tertiary'], subtitle_text_color: ['--fx-text-secondary'] };
  const BREND = { button_color: ['--fx-bg-brand-solid'], button_text_color: ['--fx-text-on-brand'], link_color: ['--fx-text-brand'], destructive_text_color: ['--fx-fg-error'] };
  const HEX = /^#[0-9a-f]{6}$/i;
  const mavzu = () => {
    html.setAttribute('data-fx-scheme', W.colorScheme === 'dark' ? 'dark' : 'light');
    const tp = W.themeParams || {};
    for (const [k, vars] of Object.entries({ ...NEYTRAL, ...(toliq ? BREND : {}) })) for (const v of vars) { if (HEX.test(tp[k] || '')) html.style.setProperty(v, tp[k]); else html.style.removeProperty(v); }
    try { if (HEX.test(tp.bg_color || '')) { W.setHeaderColor?.('bg_color'); W.setBackgroundColor?.('bg_color'); } } catch {}
  };
  mavzu(); W.onEvent?.('themeChanged', mavzu);
  // bitta harakatda bir marta (reportValidity har yaroqsiz maydonda «invalid» beradi)
  let oxirgi = 0;
  const haptic = t => { const n = Date.now(); if (t === 'error' && n - oxirgi < 400) return; oxirgi = n; try { W.HapticFeedback?.notificationOccurred(t); } catch {} };
  // pastki tugma — sahifadagi birinçi form[data-fx-tma-main]
  const form = document.querySelector('form[data-fx-tma-main]'), MB = W.MainButton;
  let qaytaOlch = () => {};
  if (form && MB) {
    MB.setText(form.getAttribute('data-fx-tma-main') || 'Yuboriş');
    // Holat — faqat özgarganda va kadrda bir marta (Tojir 14.11, Tekinmart Android: har harfda enable/disable → postEvent → Telegram
    // qayta çizadi, klaviatura qotib harf va probel yöqolardi). Bir xil holatda Telegram'ga heç narsa yuborilmaydi.
    let yaroqli = null, kadr = 0;
    const qoy = () => { kadr = 0; try { const v = form.checkValidity(); if (v === yaroqli) return; yaroqli = v; if (v) MB.enable(); else MB.disable(); } catch {} };
    const holat = () => { if (!kadr) kadr = requestAnimationFrame(qoy); };
    // javobdan keyin forma tozalangan (reset — input bermaydi) yoki maydon özgargan bölişi mumkin: holat qaytadan ölçanadi
    qaytaOlch = () => { yaroqli = null; holat(); };
    qoy(); MB.show();
    const bos = () => { if (!form.checkValidity()) { form.reportValidity(); haptic('error'); return; } form.requestSubmit(); };
    MB.onClick(bos);
    form.addEventListener('input', holat); form.addEventListener('change', holat);
    form.addEventListener('submit', e => { if (!e.defaultPrevented || form.hasAttribute('data-fx-tma-kutish')) MB.showProgress?.(false); }, true);
    form.addEventListener('invalid', () => haptic('error'), true);
  }
  const tugadi = t => () => { haptic(t); try { MB?.hideProgress?.(); } catch {} qaytaOlch(); };
  fxUlanLib.tingla(root, document, 'fx-tma-ok', tugadi('success')); fxUlanLib.tingla(root, document, 'fx-tma-xato', tugadi('error'));
  // orqaga
  const back = document.querySelector('[data-fx-tma-back]'), BB = W.BackButton;
  if (back && BB) { const yol = back.getAttribute('data-fx-tma-back'); BB.show(); BB.onClick(() => { if (yol && /^\/(?!\/)/.test(yol) && !yol.includes('\\')) location.assign(yol); else history.back(); }); }
  window.fxTma = { haptic, W };
}

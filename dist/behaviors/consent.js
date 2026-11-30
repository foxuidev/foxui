// Cookie roziligi (4.180): <section class="fx-consent" data-fx-consent="sayt" aria-labelledby="…"> … tugmalar data-consent="accept|reject|settings|save|hide".
// Toifalar: .fx-consent__prefs ichidagi <input type="checkbox" name="statistika"> (zarur toifa — disabled checked).
// Tanlov localStorage'da "fx-consent:<kalit>" ({ cats, at }) — keyingi tashrifda banner chiqmaydi. data-demo — saqlamaydi (hujjat namunasi).
// Tanlovdan keyin .fx-consent__done koʻrinadi va fokus unga oʻtadi (GOV.UK). Hodisa "fx-consent" (detail: { cats, at }).
// Qayta ochish: <button data-consent-open="sayt">Cookie sozlamalari</button> (istalgan joyda).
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
export function consent(root) {
  const id = root.dataset.fxConsent || 'sayt', key = `fx-consent:${id}`, demo = root.hasAttribute('data-demo');
  const $ = s => root.querySelector(s);
  const main = $('.fx-consent__main'), prefs = $('.fx-consent__prefs'), done = $('.fx-consent__done'), doneText = $('.fx-consent__done-text');
  const settingsBtn = $('[data-consent="settings"]'), saveBtn = $('[data-consent="save"]');
  const boxes = () => [...root.querySelectorAll('.fx-consent__prefs input[type="checkbox"][name]')];
  const read = () => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const openPrefs = on => { if (!prefs) return; prefs.hidden = !on; if (saveBtn) saveBtn.hidden = !on; settingsBtn?.setAttribute('aria-expanded', String(on)); };
  const reset = () => { const s = read(); if (s) for (const b of boxes()) if (!b.disabled) b.checked = !!s.cats[b.name]; if (main) main.hidden = false; if (done) done.hidden = true; openPrefs(false); };
  const finish = (cats, msg) => {
    const v = { cats, at: new Date().toISOString() };
    if (!demo) try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* xususiy rejim — faqat shu sahifa */ }
    root.dispatchEvent(new CustomEvent('fx-consent', { bubbles: true, detail: v }));
    if (!done) { root.hidden = true; return; }
    if (main) main.hidden = true; openPrefs(false);
    if (doneText) doneText.textContent = msg;
    done.hidden = false; done.tabIndex = -1; done.focus();
  };
  const all = on => Object.fromEntries(boxes().map(b => [b.name, b.disabled ? b.checked : on]));
  if (settingsBtn && prefs) settingsBtn.setAttribute('aria-controls', prefs.id || (prefs.id = `${key.replace(/[^a-z0-9-]/gi, '-')}-prefs`));
  openPrefs(false);
  if (done) done.hidden = true;
  if (read() && !demo) root.hidden = true;
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-consent]'); if (!b) return;
    const act = b.dataset.consent;
    if (act === 'accept') finish(all(true), root.dataset.acceptText || 'Siz barça cookie fayllarni qabul qildingiz.');
    else if (act === 'reject') finish(all(false), root.dataset.rejectText || 'Siz qöşimça cookie fayllarni rad etdingiz.');
    else if (act === 'save') finish(Object.fromEntries(boxes().map(x => [x.name, x.checked])), root.dataset.saveText || 'Cookie sozlamalaringiz saqlandi.');
    else if (act === 'settings') openPrefs(prefs?.hidden ?? false);
    else if (act === 'hide') root.hidden = true;
  });
  fxUlanLib.tingla(root, document, 'click', e => {
    if (!e.target.closest(`[data-consent-open="${id}"]`)) return;
    reset(); root.hidden = false; openPrefs(true); (prefs?.querySelector('input:not([disabled])') || settingsBtn)?.focus();
  });
}

// Boy matn tahrirlagichi: `.fx-richtext__bar` tugmalari `data-cmd` (bold · italic · underline · strikeThrough · insertUnorderedList · insertOrderedList · formatBlock + data-value · link),
// maydon `.fx-richtext__body[contenteditable]`. Holat aria-pressed; fokus maydonda qoladi. Panelga ←→ yurish uchun bar'ga data-fx-toolbar qoʻshing.
// Oddiy execCommand (barcha brauzerlarda mavjud, kichik); joylashtirish — faqat oddiy matn. Hodisa `fx-richtext-change` (detail.html, detail.text); `input[type=hidden]` boʻlsa HTML shunga yoziladi.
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
export function richtext(root) {
  const body = root.querySelector('.fx-richtext__body'), bar = root.querySelector('.fx-richtext__bar'); if (!body || !bar) return;
  const hid = root.querySelector('input[type="hidden"]'), count = root.querySelector('[data-count]');
  body.contentEditable = 'true'; body.setAttribute('role', 'textbox'); body.setAttribute('aria-multiline', 'true');
  if (!body.hasAttribute('aria-label') && !body.hasAttribute('aria-labelledby')) body.setAttribute('aria-label', 'Matn');
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch { /* eski brauzer */ }
  const STATE = ['bold', 'italic', 'underline', 'strikeThrough', 'insertUnorderedList', 'insertOrderedList'];
  const inBody = () => { const s = getSelection(); return s && s.rangeCount && body.contains(s.anchorNode); };
  const anchor = () => { const n = getSelection()?.anchorNode; return (n?.nodeType === 1 ? n : n?.parentElement)?.closest('a'); };
  const block = () => { const n = getSelection()?.anchorNode; return (n?.nodeType === 1 ? n : n?.parentElement)?.closest('h2,p,li,div'); };
  const sync = () => {
    if (inBody()) for (const b of bar.querySelectorAll('[data-cmd]')) {
      const c = b.dataset.cmd; let on = false;
      try { on = c === 'link' ? !!anchor() : c === 'formatBlock' ? block()?.tagName.toLowerCase() === b.dataset.value : STATE.includes(c) && document.queryCommandState(c); } catch { /* */ }
      b.setAttribute('aria-pressed', String(on));
    }
  };
  const changed = () => {
    if (hid) hid.value = body.innerHTML; if (count) count.textContent = String(body.innerText.trim().length);
    root.dispatchEvent(new CustomEvent('fx-richtext-change', { bubbles: true, detail: { html: body.innerHTML, text: body.innerText } }));
  };
  for (const b of bar.querySelectorAll('[data-cmd]')) { if (!b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', 'false'); b.type = 'button'; }
  bar.addEventListener('mousedown', e => { if (e.target.closest('[data-cmd]')) e.preventDefault(); });
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-cmd]'); if (!b) return;
    const c = b.dataset.cmd; if (!inBody()) body.focus();
    if (c === 'link') {
      const a = anchor();
      if (a) document.execCommand('unlink');
      else { const url = (root.dataset.url ?? prompt('Havola manzili (https://…)', 'https://') ?? '').trim(); if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(url)) document.execCommand('createLink', false, url); }
    } else if (c === 'formatBlock') document.execCommand('formatBlock', false, block()?.tagName.toLowerCase() === b.dataset.value ? 'p' : b.dataset.value);
    else document.execCommand(c, false, null);
    body.focus(); sync(); changed();
  });
  body.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData?.getData('text/plain') || ''); });
  body.addEventListener('input', () => { sync(); changed(); });
  fxUlanLib.tingla(root, document, 'selectionchange', sync);
  body.addEventListener('keyup', sync); body.addEventListener('mouseup', sync);
  root.fxRich = { html: () => body.innerHTML, set: h => { body.innerHTML = h; changed(); } };
  changed();
}

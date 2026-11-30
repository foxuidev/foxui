// Saqlanmagan oʻzgarishlar qoʻriqchisi (4.113): <form data-fx-savebar> … <div class="fx-savebar" role="region" aria-label="Saqlanmagan oʻzgarishlar">
//   <span class="fx-savebar__text">Saqlanmagan oʻzgarishlar <span class="fx-savebar__count" data-savebar-count></span></span>
//   <div class="fx-savebar__actions"><button type="reset">Bekor qilish</button><button type="submit">Saqlash</button></div> </div> </form>
// Boshlangʻich qiymatlar eslab qolinadi; oʻzgargan maydon .fx-field (yoki .fx-settings__row) ga data-changed, formaga data-dirty, panelga data-open.
// Qiymat qaytsa — belgi oʻzi yoʻqoladi. «Bekor qilish» (type=reset) hammasini qaytaradi. Ctrl/⌘+S — saqlash. Sahifadan ketishda (beforeunload) ogohlantirish.
// Saqlash AJAX bilan boʻlsa: submit'da e.preventDefault(), muvaffaqiyatdan keyin form.fxSaved() — yangi qiymatlar «boshlangʻich» boʻladi.
// Fayl tanlash (input type=file) ham oʻzgarish (Fox RX 21.10: faqat rasm yuklanganda Saqlash chiqmas edi).
// Hodisa: «fx-dirty-change» (detail {dirty, count}).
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
export function savebar(root) {
  const form = root.matches('form') ? root : root.querySelector('form'); if (!form || form.fxSaved) return;
  const bar = root.querySelector('.fx-savebar'), count = root.querySelector('[data-savebar-count]'), txt = bar?.querySelector('.fx-savebar__text');
  const txt0 = txt?.firstChild?.nodeType === 3 ? txt.firstChild.textContent : null;
  const ctrls = () => [...form.elements].filter(el => el.name || el.id).filter(el => !['submit', 'reset', 'button'].includes(el.type) && !bar?.contains(el));
  const read = el => el.type === 'file' ? [...el.files].map(f => f.name).join('\u0001') : el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.tagName === 'SELECT' && el.multiple ? [...el.selectedOptions].map(o => o.value).join('\u0001') : el.value;
  let base = new Map(); let dirty = false;
  const snap = () => { base = new Map(ctrls().map(el => [el, read(el)])); };
  const holder = el => el.closest('.fx-field, .fx-settings__row, .fx-check, .fx-choice') || el;
  const check = () => {
    const changed = ctrls().filter(el => base.has(el) ? base.get(el) !== read(el) : !!read(el));
    // Radio guruhi bitta oʻzgarish deb sanaladi
    const groups = new Set(changed.map(el => el.type === 'radio' ? 'r:' + el.name : el));
    for (const el of ctrls()) holder(el).toggleAttribute('data-changed', false);
    for (const el of changed) holder(el).toggleAttribute('data-changed', true);
    const was = dirty; dirty = groups.size > 0;
    form.toggleAttribute('data-dirty', dirty);
    if (bar) { bar.toggleAttribute('data-open', dirty || bar.dataset.state === 'saved'); if (dirty) delete bar.dataset.state; }
    if (count) count.textContent = dirty ? `· ${groups.size} ta` : '';
    if (txt0 != null && dirty) txt.firstChild.textContent = txt0;
    if (was !== dirty || dirty) form.dispatchEvent(new CustomEvent('fx-dirty-change', { bubbles: true, detail: { dirty, count: groups.size } }));
  };
  form.addEventListener('input', check); form.addEventListener('change', check);
  form.addEventListener('reset', () => setTimeout(check, 0));
  form.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (dirty) form.requestSubmit(); } });
  fxUlanLib.tingla(root, window, 'beforeunload', e => { if (dirty && form.isConnected) { e.preventDefault(); e.returnValue = ''; } });
  form.fxSaved = () => {
    snap(); dirty = false;
    if (bar && txt0 != null) { bar.dataset.state = 'saved'; txt.firstChild.textContent = 'Saqlandi '; setTimeout(() => { if (bar.dataset.state === 'saved') { delete bar.dataset.state; bar.removeAttribute('data-open'); } }, 1600); }
    check();
  };
  snap(); check();
}

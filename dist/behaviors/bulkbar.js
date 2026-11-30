// Ommaviy panel xulqi: data-fx-bulkbar="#roʻyxat" — roʻyxatdagi belgilangan checkbox'larni sanaydi, panelni koʻrsatadi/yashiradi;
// [data-sum] boʻlsa belgilangan qatorlarning data-amount yigʻindisini yozadi; [data-clear] — tanlovni bekor qiladi; Esc ham.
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
export function bulkbar(root) {
  const list = document.querySelector(root.dataset.fxBulkbar);
  if (!list) return;
  const boxes = () => [...list.querySelectorAll('input[type="checkbox"]:not([data-select-all])')];
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const sync = () => {
    const on = boxes().filter(b => b.checked);
    root.hidden = on.length === 0;
    const c = root.querySelector('[data-count]'); if (c) c.textContent = on.length;
    const s = root.querySelector('[data-sum]');
    if (s) s.textContent = fmt(on.reduce((a, b) => a + (Number(b.closest('[data-amount]')?.dataset.amount) || 0), 0));
  };
  // Sanaş document darajasida (bubbling oxirida): «Hammasini tanlaş» kabi boşqa xulq (fx-table) qatorlarni öz change
  // tinglovçisida dasturiy belgilaydi — röyxatning özida tinglasak, undan oldin işlab eski sonni körsatardik.
  fxUlanLib.tingla(root, document, 'change', e => { if (list.contains(e.target)) sync(); });
  root.querySelector('[data-clear]')?.addEventListener('click', () => { for (const b of boxes()) b.checked = false; sync(); boxes()[0]?.focus(); });
  fxUlanLib.tingla(root, window, 'keydown', e => { if (e.key === 'Escape' && !root.hidden && list.contains(document.activeElement)) { for (const b of boxes()) b.checked = false; sync(); } });
  sync();
}

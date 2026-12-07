// Karkas xulqi: [data-fx-shell-toggle] tugmasi yoki Ctrl/⌘+B — kengda menyu yigʻiladi/yoyiladi (tanlov localStorage'da,
// <html data-fx-nav-collapsed> — boʻyashdan oldin tiklash uchun), torda (< 840 px) yon menyu varaq boʻlib ochiladi (popover).
// Oʻng panel: .fx-shell__aside + [data-fx-shell-aside-toggle].
// Sudrab kenglik (0.219.0, opt-in data-resize — rels variantida yoʻq): menyu oʻng chetidagi tutqich (.fx-shell__resize, boʻlmasa xulq qoʻyadi)
// tortilsa eni barmoqqa 1:1 ergashadi; snap chegarasidan (160) tor qoʻyib yuborilsa — ikonka qatori (data-collapsed), aks holda min…max.
// Yorliqlar: data-resize (Cascade) — chegaradan pastda tepadan pastga ketma-ket soʻnadi; data-resize="scrub" — shaffofligi enga bogʻliq.
// Yigʻish tugmasi va Ctrl/⌘+B ham shu harakatni oʻynaydi. Tutqich — WAI-ARIA «Window Splitter»: ← → qadam (Shift — katta), Home — yigʻ,
// End — eng keng, Enter — yigʻ/och, ikki marta bosish — standart en. En va yigʻilish faqat aniq data-store="kalit" bilan saqlanadi (yoʻq yoki "none" — saqlanmaydi; Esc — sudrashni bekor);
// [data-fx-shell-reset] — standart enga qaytaradi. Harakat kamaytirilsa — darhol holat.
// Ulanish: <div class="fx-shell" data-fx-shell> … <aside class="fx-shell__side" popover="auto" id="…"> <nav class="fx-nav">.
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
export function shell(root) {
  const side = root.querySelector('.fx-shell__side'), nav = side?.querySelector('.fx-nav');
  const narrow = () => matchMedia('(max-width: 839.98px)').matches;
  // data-resize: holat faqat aniq data-store kalitida (en — kalit, yigʻilish — kalit-yigilgan); atributsiz yoki "none" — hech narsa saqlanmaydi
  const resizable = root.hasAttribute('data-resize') && root.dataset.variant !== 'rail' && !!side && !!nav;
  const rkey = resizable && root.dataset.store && root.dataset.store !== 'none' ? root.dataset.store : '';
  const KEY = resizable ? rkey && rkey + '-yigilgan' : 'fx-nav-collapsed';
  const store = { get: () => { try { return !!KEY && localStorage.getItem(KEY) === '1'; } catch { return false; } }, set: v => { try { KEY && localStorage.setItem(KEY, v ? '1' : '0'); } catch {} } };
  const apply = on => {
    if (!root.isConnected) return; // uzilgan qobiq (sahifa almashgan) jonli hujjatga yozmaydi
    // rels variantida panel butunlay yashiriladi (S3), nav o'zi yig'ilmaydi
    if (root.dataset.variant !== 'rail') nav?.toggleAttribute('data-collapsed', on);
    root.toggleAttribute('data-collapsed', on);
    document.documentElement.toggleAttribute('data-fx-nav-collapsed', on);
    for (const b of root.querySelectorAll('[data-fx-shell-toggle]')) b.setAttribute('aria-expanded', String(!on));
    for (const a of nav?.querySelectorAll('.fx-nav__item') || []) { const l = a.querySelector('.fx-nav__label')?.textContent.trim(); if (l) { if (on) { a.setAttribute('aria-label', l); a.title = l; } else { a.removeAttribute('aria-label'); a.removeAttribute('title'); } } }
  };
  const rz = resizable ? resizer(root, side, nav, apply, store, narrow, rkey) : null;
  const toggle = () => { if (narrow()) side?.togglePopover?.(); else if (rz) rz.toggle(); else { const on = !root.hasAttribute('data-collapsed'); apply(on); store.set(on); } };
  root.addEventListener('click', e => { if (e.target.closest('[data-fx-shell-toggle]')) toggle(); });
  fxUlanLib.tingla(root, window, 'keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b' && !e.target.closest('input, textarea, [contenteditable]')) { e.preventDefault(); toggle(); } });
  // Oʻng panel (2.139): [data-fx-shell-aside-toggle] — .fx-shell__aside[hidden] almashadi, Esc torda yopadi
  const aside = root.querySelector('.fx-shell__aside');
  const asideSync = () => { for (const b of root.querySelectorAll('[data-fx-shell-aside-toggle]')) b.setAttribute('aria-expanded', String(!aside.hidden)); };
  if (aside) {
    root.addEventListener('click', e => { if (e.target.closest('[data-fx-shell-aside-toggle]')) { aside.hidden = !aside.hidden; asideSync(); } });
    aside.addEventListener('keydown', e => { if (e.key === 'Escape' && narrow() && !aside.hidden) { aside.hidden = true; asideSync(); } });
    asideSync();
  }
  apply(!narrow() && store.get());
  rz?.init();
}

function resizer(root, side, nav, apply, store, narrow, key) {
  const px = n => parseFloat(getComputedStyle(root).getPropertyValue(n)) || 0;
  const COLL = px('--fx-nav-width-collapsed') || 60, DEF = px('--fx-nav-width') || 256;
  let h = root.querySelector(':scope > .fx-shell__resize');
  if (!h) { h = document.createElement('div'); h.className = 'fx-shell__resize'; side.after(h); }
  const MIN = +h.dataset.min || 200, MAX = +h.dataset.max || 400, SNAP = +h.dataset.snap || 160, STEP = 16;
  side.id ||= 'fxsh-' + Math.random().toString(36).slice(2, 7);
  h.setAttribute('role', 'separator'); h.tabIndex = 0; h.setAttribute('aria-orientation', 'vertical'); h.setAttribute('aria-controls', side.id);
  if (!h.hasAttribute('aria-label')) h.setAttribute('aria-label', 'Yon menyu eni');
  h.setAttribute('aria-valuemin', String(COLL)); h.setAttribute('aria-valuemax', String(MAX));
  const scrub = root.dataset.resize === 'scrub';
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, rtl = () => getComputedStyle(root).direction === 'rtl';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let w = DEF; try { const s = key && +localStorage.getItem(key); if (s >= MIN && s <= MAX) w = s; } catch {}
  // Cascade qadami: tepadan pastga, koʻpi bilan 8 qadam (duration.stagger — «≤ 8 element»)
  [...side.querySelectorAll('.fx-nav__label, .fx-nav__title')].forEach((el, i) => el.style.setProperty('--_i', String(Math.min(i, 8))));
  // mo'ljal holati — bitta joyda: o'tish tugamagan bo'lsa ham keyingi amal shundan qaror qiladi
  let want = root.hasAttribute('data-collapsed');
  const setW = v => root.style.setProperty('--_shell-w', v + 'px');
  const squeeze = on => root.toggleAttribute('data-squeeze', on);
  const instant = fn => { root.setAttribute('data-resizing', ''); fn(); void nav.offsetWidth; root.removeAttribute('data-resizing'); };
  const sync = () => { h.setAttribute('aria-valuenow', String(want ? COLL : w)); h.setAttribute('aria-valuetext', want ? 'Yiğilgan' : w + ' px'); };
  const save = () => { try { key && localStorage.setItem(key, String(w)); } catch {} store.set(want); };
  // yigʻilish harakati tugagach (transitionend; kelmasa — 800 ms zaxira). cancel — tashlab ketish, flush — darhol yakunlash
  let pending = null;
  const cancel = () => pending?.(false), flush = () => pending?.(true);
  const after = fn => {
    cancel();
    const t = setTimeout(() => stop(true), 800);
    function te(e) { if ((e.target === nav || e.target === side || e.target === root) && /width|inline-size|grid-template-columns/.test(e.propertyName)) stop(true); }
    function stop(run) { clearTimeout(t); root.removeEventListener('transitionend', te); pending = null; if (run && root.isConnected) fn(); }
    root.addEventListener('transitionend', te); pending = stop;
  };
  const close = () => {
    cancel(); want = true; squeeze(true); sync(); save();
    const fin = () => instant(() => { apply(true); setW(w); });
    if (calm() || nav.getBoundingClientRect().width <= COLL + 1) return fin();
    setW(COLL); after(fin);
  };
  const open = (to = w) => {
    cancel(); want = false; w = clamp(to, MIN, MAX);
    if (root.hasAttribute('data-collapsed')) instant(() => { setW(COLL); apply(false); squeeze(true); });
    setW(w); squeeze(false); sync(); save();
  };
  const resize = v => open(v);
  const reset = () => { open(DEF); try { key && localStorage.removeItem(key); } catch {} };
  // sudrash — faqat boshlagan pointer; saqlash faqat pointerup'da, bekor/capture yoʻqolsa — oldingi holat
  let d = null;
  h.addEventListener('pointerdown', e => {
    if (e.button || narrow() || d) return;
    e.preventDefault(); flush(); try { h.setPointerCapture(e.pointerId); } catch {} h.focus({ preventScroll: true });
    const c = want, w0 = c ? COLL : nav.getBoundingClientRect().width;
    root.setAttribute('data-resizing', '');
    if (c) { setW(COLL); apply(false); squeeze(true); }
    d = { x: e.clientX, w0, cur: w0, c, moved: false, id: e.pointerId };
  });
  h.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    const v = clamp(d.w0 + (rtl() ? -1 : 1) * (e.clientX - d.x), COLL, MAX);
    if (!d.moved && Math.abs(e.clientX - d.x) < 3) return;
    d.moved = true; d.cur = v; setW(v);
    if (scrub) root.style.setProperty('--_p', String(clamp((v - COLL) / (MIN - COLL), 0, 1))); else squeeze(v < SNAP);
  });
  const end = (e, ok) => {
    if (!d || (e && e.pointerId !== d.id)) return;
    const { cur: v, moved, c, id } = d; d = null;
    try { if (h.hasPointerCapture(id)) h.releasePointerCapture(id); } catch {}
    root.style.removeProperty('--_p');
    if (!ok || !moved) { instant(() => { if (c) apply(true); setW(w); squeeze(c); }); root.removeAttribute('data-resizing'); return; }
    root.removeAttribute('data-resizing');
    if (v < SNAP) close(); else open(v);
  };
  h.addEventListener('pointerup', e => end(e, true));
  h.addEventListener('pointercancel', e => end(e, false));
  h.addEventListener('lostpointercapture', e => end(e, false));
  h.addEventListener('dblclick', () => reset());
  h.addEventListener('keydown', e => {
    if (d) { if (e.key === 'Escape') { e.preventDefault(); end(null, false); } return; }
    const s = e.shiftKey ? STEP * 4 : STEP, dec = rtl() ? 'ArrowRight' : 'ArrowLeft', inc = rtl() ? 'ArrowLeft' : 'ArrowRight';
    if (e.key === inc) resize(want ? w : w + s);
    else if (e.key === dec) { if (want) return e.preventDefault(); if (w <= MIN) close(); else resize(w - s); }
    else if (e.key === 'Home') { if (!want) close(); }
    else if (e.key === 'End') resize(MAX);
    else if (e.key === 'Enter') want ? open() : close();
    else return;
    e.preventDefault();
  });
  root.addEventListener('click', e => { if (e.target.closest('[data-fx-shell-reset]')) reset(); });
  return { toggle: () => { if (!d) want ? open() : close(); }, // sudrash paytida yigʻish tugmasi / Ctrl+B eʼtiborsiz — holat ikkiga boʻlinmaydi
    init: () => { want = root.hasAttribute('data-collapsed'); instant(() => { setW(w); squeeze(want); }); sync(); } };
}

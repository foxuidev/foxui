// Mavzu almashtirgich xulqi: Yorug' / Qorong'i / Tizim. <html data-fx-scheme="light|dark"> o'rnatiladi, «Tizim»da atribut olib tashlanadi
// (qurilma sozlamasi ishlaydi). Tanlov localStorage'da "data-fx-scheme" kaliti ostida (sayt almashtirgichi bilan bir xil), boshqa
// almashtirgichlar bilan sinxron. Bitta tugma (data-cycle, masalan rels pastida — admin qobiği): bosilsa yoruğ ↔ qoronği, aria-pressed = qoronği.
// almashtirgichlar bilan sinxron. data-reveal="circle" — yangi mavzu tugmadan aylana boʻlib ochiladi. Ulanish: <div class="fx-segment fx-theme-switcher" data-fx-themeswitch> <button data-value="light|dark|system" aria-pressed>.
// Switch (Ustoz 25.10, RS namunasi; Nozim, Olim): <button role="switch" aria-checked data-cycle data-variant="switch"> — kun/tun, aria-checked = qoronği.
// Bola loyiha uçun (Olim): data-attr — html atributi (standart data-fx-scheme; masalan data-theme), data-store — localStorage kaliti
// (standart = atribut nomi; "none" — öqimaydi ham, yozmaydi ham: saqlaş loyihada, cookie yoki API). Boşlanğiç holat SSR'dagi html atributidan;
// har almaşuvda root'dan «fx-themeswitch» hodisasi çiqadi (bubbles, detail.scheme) — loyiha şunga saqlaydi.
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
export function themeswitch(root) {
  // data-attr faqat data-* (Oqil 25.10): on* nomi html'da JS bölib bajarilmasin; class — html klasslarini öçirib yuboradi
  const ATTR_OK = /^data-[a-z0-9-]+$/, attr = root.dataset.attr;
  if (attr && !ATTR_OK.test(attr)) console.warn(`foxui themeswitch: data-attr="${attr}" qabul qilinmaydi (faqat data-*), data-fx-scheme işlatiladi`);
  const KEY = attr && ATTR_OK.test(attr) ? attr : 'data-fx-scheme', STORE = root.dataset.store || KEY, html = document.documentElement;
  const get = () => { if (STORE === 'none') return null; try { return localStorage.getItem(STORE); } catch { return null; } };
  const current = () => html.getAttribute(KEY) || 'system';
  const dark = () => current() === 'dark' || (current() === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  const sync = () => { if (root.hasAttribute('data-cycle')) return root.setAttribute(root.getAttribute('role') === 'switch' ? 'aria-checked' : 'aria-pressed', String(dark()));
    for (const b of root.querySelectorAll('[data-value]')) b.setAttribute('aria-pressed', String(b.dataset.value === current())); };
  // qiymatlar: light | dark | system + şu almaştirgiç tugmalarida e'lon qilingan loyiha qiymati (masalan Talk «hybrid», Ustoz 19.11) —
  // e'lon qilinmagan qiymat (eski localStorage, boşqa sahifa) atributga yozilmaydi
  const VAL = new Set(['light', 'dark', 'system', ...[...root.querySelectorAll('[data-value]')].map(b => b.dataset.value).filter(x => /^[a-z][a-z0-9-]{0,23}$/.test(x || ''))]);
  const apply = v => {
    if (v !== 'system' && VAL.has(v)) html.setAttribute(KEY, v); else html.removeAttribute(KEY);
    if (STORE !== 'none') try { localStorage.setItem(STORE, v); } catch {}
    root.dispatchEvent(new CustomEvent('fx-themeswitch', { bubbles: true, detail: { scheme: v } }));
    document.dispatchEvent(new CustomEvent('fx-scheme', { detail: v }));
  };
  const saved = get();
  if (VAL.has(saved)) { if (saved === 'system') html.removeAttribute(KEY); else html.setAttribute(KEY, saved); }
  // Aylana ochilish (4.30, data-reveal="circle"): yangi mavzu bosilgan tugmadan aylana boʻlib yoyiladi (View Transitions + clip-path)
  const reveal = (v, b) => {
    const cs = getComputedStyle(html), knob = parseFloat(cs.getPropertyValue('--fx-knob-motion')) || 0;
    const ms = parseFloat(cs.getPropertyValue('--fx-duration-slower')) * knob;
    if (root.dataset.reveal !== 'circle' || !document.startViewTransition || !ms || matchMedia('(prefers-reduced-motion: reduce)').matches || v === current()) return apply(v);
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    html.setAttribute('data-fx-vt-reveal', '');
    const t = document.startViewTransition(() => apply(v));
    t.ready.then(() => html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] },
      { duration: ms, easing: cs.getPropertyValue('--fx-ease-emphasized').trim() || 'ease-out', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    t.finished.finally(() => html.removeAttribute('data-fx-vt-reveal'));
  };
  const jonli = () => root.removeAttribute('data-fx-still');
  root.addEventListener('click', e => {
    jonli();
    if (root.hasAttribute('data-cycle')) return reveal(dark() ? 'light' : 'dark', root);
    const b = e.target.closest('[data-value]'); if (b && root.contains(b)) reveal(b.dataset.value, b);
  });
  fxUlanLib.tingla(root, document, 'fx-scheme', () => { jonli(); sync(); });
  // birinçi holat animatsiyasiz (19.11): statik saytda SSR qoronğini bilmaydi — tutqiç sahifa oçilişida joyiga sakraydi,
  // surilmaydi; animatsiya birinçi bosiş yoki boşqa almaştirgiçdan kelgan almaşuvda qaytadi
  root.setAttribute('data-fx-still', ''); sync();
}

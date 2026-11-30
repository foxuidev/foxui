// Buyruqlar oynasi: Ctrl/⌘+K (yoki [data-fx-command-open]) ochadi; yozilgan matn bo'yicha variantlar filtrlanadi
// (o'zbekcha, katta-kichik harfsiz); ↑ ↓ faol variant (aria-activedescendant), Enter — bosadi; Esc — dialog o'zi; tashqariga bosish — yopadi.
// Ulanish: <dialog class="fx-command" data-fx-command> <input class="fx-command__input"> <ul class="fx-listbox" role="listbox">.
// Ichma-ich sahifalar (2.133): variantda data-page="id" — bosilsa shu sahifaga kiradi (data-parent="id" variantlar ko'rinadi),
// yo'l .fx-command__crumbs'da; Backspace (bo'sh maydonda) yoki Esc — bir qadam orqaga. Ildizda qidiruv hamma sahifadan qidiradi.
// Oxirgilar (2.134): <li class="fx-listbox__group" data-fx-recent> — ostiga oxirgi tanlangan 3 variant nusxasi qo'yiladi
// (localStorage, faqat bo'sh qidiruvda ildiz sahifada). Bo'lim sahifaga kirish (data-page) oxirgilarga yozilmaydi.
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şrift» = «shrift» = «шрифт» = «Shrift» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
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
export function command(root) {
  const input = root.querySelector('.fx-command__input'), list = root.querySelector('[role="listbox"]'), empty = root.querySelector('.fx-listbox__empty');
  if (!input || !list) return;
  const crumbs = root.querySelector('.fx-command__crumbs'), recentHead = list.querySelector('[data-fx-recent]');
  const KEY = 'fx-command-recent:' + (root.id || 'default'), MAX = 3;
  const norm = s => fxSlugLib.asciiLotin(s);
  const opts = () => list.querySelectorAll('[role="option"]');
  const visible = () => [...list.querySelectorAll('[role="option"]:not([hidden])')];
  const stack = [];
  let active = -1;
  const setActive = i => {
    const v = visible(); active = v.length ? (i + v.length) % v.length : -1;
    for (const o of opts()) o.removeAttribute('data-active');
    const cur = v[active];
    if (cur) { cur.setAttribute('data-active', ''); input.setAttribute('aria-activedescendant', cur.id); cur.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
  };
  const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} } };
  const renderRecent = () => {
    for (const c of list.querySelectorAll('[data-recent-clone]')) c.remove();
    if (!recentHead) return;
    let after = recentHead;
    for (const id of store.get()) {
      const src = list.querySelector(`[role="option"][id="${CSS.escape(id)}"]:not([data-recent-clone])`); if (!src) continue;
      const c = src.cloneNode(true); c.id = id + '-recent'; c.setAttribute('data-recent-clone', ''); c.removeAttribute('data-active'); c.removeAttribute('data-parent');
      after.after(c); after = c;
    }
  };
  const remember = o => {
    const id = (o.dataset.recentClone !== undefined ? o.id.replace(/-recent$/, '') : o.id);
    if (!id || o.dataset.page !== undefined) return;
    store.set([id, ...store.get().filter(x => x !== id)].slice(0, MAX));
  };
  const page = () => stack.at(-1) || '';
  const drawCrumbs = () => {
    if (!crumbs) return;
    crumbs.hidden = stack.length === 0;
    crumbs.replaceChildren(...stack.map(id => { const s = document.createElement('span'); s.className = 'fx-command__crumb'; s.textContent = list.querySelector(`[data-page="${CSS.escape(id)}"]`)?.dataset.pageLabel || list.querySelector(`[data-page="${CSS.escape(id)}"]`)?.textContent.trim() || id; return s; }));
    input.placeholder = stack.length ? (input.dataset.placeholderPage || input.dataset.placeholderRoot || input.placeholder) : (input.dataset.placeholderRoot ||= input.placeholder);
  };
  const filter = () => {
    const q = norm(input.value.trim()), p = page();
    for (const o of opts()) {
      const recent = o.dataset.recentClone !== undefined, parent = o.dataset.parent || '';
      const inPage = q !== '' && p === '' ? !recent : (recent ? p === '' && q === '' : parent === p);
      o.hidden = !inPage || (q !== '' && !norm(o.textContent + ' ' + (o.dataset.keywords || '')).includes(q));
    }
    // saralash (19.10): har guruh ichida nomi soʻzdan boshlangani birinchi, keyin nomida bor, keyin faqat kalit soʻzda; boʻsh qidiruvda — asl tartib
    const rank = o => { if (!q) return 0; const t = norm(o.textContent.trim()); return t.startsWith(q) ? 0 : (' ' + t).includes(' ' + q) ? 1 : t.includes(q) ? 2 : 3; };
    for (const o of opts()) o.dataset.fxI ??= String([...list.children].indexOf(o));
    let seg = [];
    const flush = () => { if (seg.length > 1) { const anchor = seg[0].previousElementSibling; const sorted = [...seg].sort((a, b) => rank(a) - rank(b) || a.dataset.fxI - b.dataset.fxI); let at = anchor; for (const o of sorted) { if (at) at.after(o); else list.prepend(o); at = o; } } seg = []; };
    for (const el of [...list.children]) { if (el.matches('[role="option"]:not([data-recent-clone])')) seg.push(el); else flush(); }
    flush();
    for (const g of list.querySelectorAll('.fx-listbox__group')) { let n = g.nextElementSibling, any = false; while (n && !n.classList.contains('fx-listbox__group')) { if (n.matches('[role="option"]:not([hidden])')) any = true; n = n.nextElementSibling; } g.hidden = !any; }
    if (empty) empty.hidden = visible().length > 0;
    setActive(0);
  };
  const enter = id => { stack.push(id); input.value = ''; drawCrumbs(); filter(); input.focus(); };
  const back = () => { if (!stack.length) return false; stack.pop(); input.value = ''; drawCrumbs(); filter(); return true; };
  const open = () => { if (!root.open) { stack.length = 0; renderRecent(); root.showModal(); input.value = ''; drawCrumbs(); filter(); input.focus(); } };
  input.addEventListener('input', filter);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); visible()[active]?.click(); }
    else if (e.key === 'Backspace' && input.value === '' && stack.length) { e.preventDefault(); back(); }
    else if (e.key === 'Escape' && stack.length) { e.preventDefault(); e.stopPropagation(); back(); }
  });
  root.addEventListener('cancel', e => { if (stack.length) { e.preventDefault(); back(); } });
  list.addEventListener('click', e => {
    const o = e.target.closest('[role="option"]'); if (!o) return;
    if (o.dataset.page !== undefined) { enter(o.dataset.page); return; }
    remember(o);
    if (o.tagName !== 'A') o.querySelector('a')?.click(); root.close();
  });
  list.addEventListener('mousemove', e => { const o = e.target.closest('[role="option"]'); if (o) setActive(visible().indexOf(o)); });
  fxUlanLib.tingla(root, window, 'keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); root.open ? root.close() : open(); } });
  if (root.dataset.hotkey === '/') fxUlanLib.tingla(root, window, 'keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || root.open || e.defaultPrevented) return;
    const t = e.target; if (t instanceof Element && t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    e.preventDefault(); open();
  });
  fxUlanLib.tingla(root, document, 'click', e => { if (root.id && e.target.closest(`[data-fx-command-open="${root.id}"]`)) open(); });
  // tashqariga bosish yopadi (Ustoz 19.10: «atrofiga bossam yoʻq boʻlishi kerak»): fon (::backdrop) bosilganda nishon — dialogning oʻzi,
  // nuqta uning chegarasidan tashqarida boʻladi; ichkaridagi boʻsh joy bosilsa yopilmaydi
  root.addEventListener('pointerdown', e => {
    if (e.target !== root) return; const r = root.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) root.close();
  });
}

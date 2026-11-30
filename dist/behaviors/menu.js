// Menyu xulqi (WAI-ARIA APG «Menu Button»): ochilganda birinchi bandga fokus, ↑ ↓ Home End bilan yurish,
// harf bosilsa shu harfdan boshlanadigan bandga o'tish, band tanlansa menyu yopiladi. Ochish/yopish, Esc va
// tashqariga bosish — native popover'ning o'zida. Ulanish: <div class="fx-menu" role="menu" popover data-fx-menu>.
// Ichki menyu (2.129): <div class="fx-menu__subwrap"> band[aria-haspopup="menu"] + <div class="fx-menu__sub" role="menu" hidden>;
// → / Enter / Space / sichqoncha ochadi, ← / Esc yopadi (fokus ota bandga qaytadi).
// Menyu ichida qidiruv (2.131): <input class="fx-menu__search" type="search"> — yozilganda bandlar filtrlanadi, ↓ birinchi bandga o'tadi.
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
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
export function menu(root) {
  const menuOf = el => el.closest('[role="menu"]');
  const itemsIn = m => [...m.querySelectorAll('[role^="menuitem"]:not([aria-disabled="true"], :disabled)')].filter(i => menuOf(i) === m && !i.hidden && !i.closest('[hidden]:not(.fx-menu__sub)'));
  const items = () => itemsIn(root);
  const focusIn = (m, i) => { const list = itemsIn(m); if (list.length) list[(i + list.length) % list.length].focus(); };
  const search = root.querySelector(':scope > .fx-menu__search');
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const sub = trigger => trigger.parentElement.querySelector(':scope > .fx-menu__sub');
  const closeSub = (trigger, refocus) => {
    const s = sub(trigger); if (!s) return;
    s.hidden = true; trigger.setAttribute('aria-expanded', 'false');
    for (const t of s.querySelectorAll('[aria-haspopup="menu"]')) closeSub(t);
    if (refocus) trigger.focus();
  };
  const openSub = (trigger, focus) => {
    const s = sub(trigger); if (!s) return;
    for (const sib of trigger.parentElement.parentElement.querySelectorAll(':scope > .fx-menu__subwrap > [aria-haspopup="menu"]')) if (sib !== trigger) closeSub(sib);
    s.hidden = false; trigger.setAttribute('aria-expanded', 'true'); s.removeAttribute('data-flip');
    const r = s.getBoundingClientRect(); if (r.right > innerWidth && trigger.getBoundingClientRect().left > r.width) s.setAttribute('data-flip', '');
    if (focus) focusIn(s, 0);
  };
  for (const t of root.querySelectorAll('.fx-menu__subwrap > [aria-haspopup="menu"]')) { t.setAttribute('aria-expanded', 'false'); const s = sub(t); if (s) s.hidden = true; }
  // toggle ochilgandan keyin keladi — rAF kerak emas (yashirin varaqda u kechikadi)
  root.addEventListener('toggle', e => {
    if (e.newState === 'open') { if (search) { search.value = ''; filter(); search.focus(); } else focusIn(root, 0); }
    else for (const t of root.querySelectorAll('.fx-menu__subwrap > [aria-haspopup="menu"]')) closeSub(t);
  });
  function filter() {
    const q = norm(search.value.trim());
    for (const it of root.querySelectorAll(':scope > [role^="menuitem"], :scope > .fx-menu__subwrap')) it.hidden = q !== '' && !norm(it.textContent).includes(q);
    for (const g of root.querySelectorAll(':scope > .fx-menu__title, :scope > .fx-menu__sep')) {
      if (g.classList.contains('fx-menu__sep')) { g.hidden = q !== ''; continue; }
      let n = g.nextElementSibling, any = false;
      while (n && !n.matches('.fx-menu__title, .fx-menu__sep')) { if (n.matches('[role^="menuitem"], .fx-menu__subwrap') && !n.hidden) any = true; n = n.nextElementSibling; }
      g.hidden = q !== '' && !any;
    }
    const none = root.querySelector('.fx-menu__empty'); if (none) none.hidden = q === '' || root.querySelectorAll(':scope > [role^="menuitem"]:not([hidden]), :scope > .fx-menu__subwrap:not([hidden])').length > 0;
  }
  search?.addEventListener('input', filter);
  root.addEventListener('keydown', e => {
    const cur = document.activeElement, m = menuOf(cur) || root, list = itemsIn(m), i = list.indexOf(cur);
    const typing = cur === search;
    if (e.key === 'ArrowDown') { e.preventDefault(); focusIn(m, typing ? 0 : i + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (typing) return; if (i === 0 && search && m === root) search.focus(); else focusIn(m, i - 1); }
    else if (typing) { if (e.key === 'Tab') root.hidePopover?.(); return; }
    else if (e.key === 'Home') { e.preventDefault(); focusIn(m, 0); }
    else if (e.key === 'End') { e.preventDefault(); focusIn(m, list.length - 1); }
    else if (e.key === 'ArrowRight' && cur?.getAttribute('aria-haspopup') === 'menu') { e.preventDefault(); openSub(cur, true); }
    else if (e.key === 'ArrowLeft' && m !== root) { e.preventDefault(); closeSub(m.parentElement.querySelector(':scope > [aria-haspopup="menu"]'), true); }
    else if (e.key === 'Escape' && m !== root) { e.preventDefault(); e.stopPropagation(); closeSub(m.parentElement.querySelector(':scope > [aria-haspopup="menu"]'), true); }
    else if (e.key === 'Tab') root.hidePopover?.();
    else if (e.key.length === 1 && /\S/.test(e.key)) {
      const k = norm(e.key), n = list.length; // «c» — «Çop etiş»ni ham topadi (asciiLotin: ç → ch)
      for (let s = 1; s <= n; s++) { const it = list[(i + s) % n]; if (norm(it.textContent.trim()).startsWith(k)) { it.focus(); break; } }
    }
  });
  root.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const wrap = e.target.closest('.fx-menu__subwrap'), t = wrap?.querySelector(':scope > [aria-haspopup="menu"]');
    if (t && t.getAttribute('aria-expanded') !== 'true') openSub(t);
    else if (!wrap) for (const o of root.querySelectorAll(':scope > .fx-menu__subwrap > [aria-expanded="true"]')) if (!e.target.closest('.fx-menu__sub')) closeSub(o);
  });
  root.addEventListener('click', e => {
    const it = e.target.closest('[role^="menuitem"]');
    if (!it || it.getAttribute('aria-disabled') === 'true') return;
    if (it.getAttribute('aria-haspopup') === 'menu') { openSub(it, true); return; }
    if (it.getAttribute('role') === 'menuitemcheckbox') it.setAttribute('aria-checked', String(it.getAttribute('aria-checked') !== 'true'));
    if (it.getAttribute('role') === 'menuitemradio') for (const r of menuOf(it).querySelectorAll('[role="menuitemradio"]')) if (menuOf(r) === menuOf(it)) r.setAttribute('aria-checked', String(r === it));
    root.hidePopover?.();
  });
  for (const it of root.querySelectorAll('[role^="menuitem"]')) it.tabIndex = -1;
}

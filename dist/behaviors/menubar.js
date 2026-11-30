// Menubar (4-toʻlqin 4.148, WAI-ARIA APG «Menubar»). Ulanish: <nav class="fx-menubar" data-fx-menubar> ichida
// ul.fx-menubar__bar[role=menubar] > li[role=none].fx-menubar__entry > button.fx-menubar__trigger[role=menuitem][aria-haspopup=menu] + ul.fx-menubar__menu[role=menu].
// Menyu bandlari: [role=menuitem | menuitemcheckbox | menuitemradio].fx-menubar__item; ichki menyu — bandning yonida yana .fx-menubar__menu.
// Klaviatura: qatorda ← → (aylanma; menyu ochiq boʻlsa qoʻshnisi ham ochiladi), ↓ / Enter / Space — ochadi va birinchi bandga, ↑ — oxirgisiga,
// Home / End; menyuda ↑ ↓ Home End, → ichki menyuni ochadi (boʻlmasa keyingi menyuga oʻtadi), ← yopadi (yoki oldingi menyu), Esc — bitta
// daraja yopadi, Tab — hammasini yopadi, harf — shu harf bilan boshlanuvchi bandga. Tanlash: hodisa fx-menubar-select (detail: item, value);
// menuitemcheckbox — aria-checked almashadi, menuitemradio — guruh ([role=group] yoki menyu) ichida bittasi. Space belgilanadigan bandda menyuni yopmaydi.
// Harf bilan qidirish yozuvdan mustaqil: «c» — «Çop etiş» (foxui/slug asciiLotin).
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
export function menubar(root) {
  const bar = root.querySelector('[role="menubar"]'); if (!bar) return;
  const ITEM = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';
  const tops = [...bar.children].map(li => li.querySelector(`:scope > :is(${ITEM})`)).filter(Boolean);
  const menuOf = it => it?.nextElementSibling?.matches('[role="menu"]') ? it.nextElementSibling : null;
  const itemsOf = m => [...m.querySelectorAll(`:scope > li > :is(${ITEM}), :scope > li > [role="group"] > li > :is(${ITEM}), :scope > [role="group"] > li > :is(${ITEM})`)];
  const ownerOf = el => el.closest('[role="menu"]')?.previousElementSibling || null; // band turgan menyuni ochgan trigger
  const isTop = el => tops.includes(el);
  tops.forEach((t, i) => { t.tabIndex = i ? -1 : 0; if (menuOf(t)) { t.setAttribute('aria-haspopup', 'menu'); t.setAttribute('aria-expanded', 'false'); } });
  for (const m of root.querySelectorAll('[role="menu"]')) { const o = m.previousElementSibling; if (o && !m.hasAttribute('aria-label') && !m.hasAttribute('aria-labelledby')) { o.id ||= `fxmb-${Math.random().toString(36).slice(2, 8)}`; m.setAttribute('aria-labelledby', o.id); } for (const it of itemsOf(m)) { it.tabIndex = -1; if (menuOf(it)) { it.setAttribute('aria-haspopup', 'menu'); it.setAttribute('aria-expanded', 'false'); } } }
  const roving = t => tops.forEach(x => { x.tabIndex = x === t ? 0 : -1; });
  const close = trig => { if (!trig) return; for (const e of menuOf(trig)?.querySelectorAll('[aria-expanded="true"]') || []) e.setAttribute('aria-expanded', 'false'); trig.setAttribute('aria-expanded', 'false'); };
  const closeAll = () => tops.forEach(close);
  const openTop = () => tops.find(t => t.getAttribute('aria-expanded') === 'true');
  const open = (trig, where) => {
    const m = menuOf(trig); if (!m) return false;
    if (isTop(trig)) tops.forEach(t => t !== trig && close(t));
    else for (const sib of itemsOf(trig.closest('[role="menu"]'))) if (sib !== trig) close(sib);
    trig.setAttribute('aria-expanded', 'true');
    const its = itemsOf(m); if (where && its.length) (where === 'last' ? its.at(-1) : its[0]).focus();
    return true;
  };
  const focusTop = (i, keepOpen) => { const t = tops[(i + tops.length) % tops.length]; const was = keepOpen && openTop(); closeAll(); roving(t); t.focus(); if (was && menuOf(t)) open(t, 'first'); };
  const activate = (it, viaSpace) => {
    if (it.getAttribute('aria-disabled') === 'true') return;
    if (menuOf(it)) { open(it, 'first'); return; }
    const role = it.getAttribute('role');
    if (role === 'menuitemcheckbox') it.setAttribute('aria-checked', String(it.getAttribute('aria-checked') !== 'true'));
    if (role === 'menuitemradio') { const g = it.closest('[role="group"]') || it.closest('[role="menu"]'); for (const r of g.querySelectorAll('[role="menuitemradio"]')) if (r.closest('[role="group"], [role="menu"]') === g) r.setAttribute('aria-checked', String(r === it)); }
    root.dispatchEvent(new CustomEvent('fx-menubar-select', { bubbles: true, detail: { item: it, value: it.dataset.value ?? it.textContent.trim(), checked: role === 'menuitem' ? undefined : it.getAttribute('aria-checked') === 'true' } }));
    if (viaSpace && role !== 'menuitem') return;
    const top = tops.find(t => t.contains(it) || menuOf(t)?.contains(it)); closeAll(); if (top) { roving(top); top.focus(); }
  };
  let buf = '', bufT = 0;
  const typeahead = (list, from, ch) => {
    clearTimeout(bufT); bufT = setTimeout(() => { buf = ''; }, 500); buf += fxSlugLib.asciiLotin(ch);
    const s = list.indexOf(from), order = [...list.slice(s + (buf.length === 1 ? 1 : 0)), ...list.slice(0, s + (buf.length === 1 ? 1 : 0))];
    return order.find(x => fxSlugLib.asciiLotin(x.textContent.trim()).startsWith(buf));
  };
  root.addEventListener('keydown', e => {
    const el = e.target.closest(ITEM); if (!el || !root.contains(el)) return;
    const k = e.key; let done = true;
    if (isTop(el)) {
      const i = tops.indexOf(el);
      if (k === 'ArrowRight' || k === 'ArrowLeft') focusTop(i + (k === 'ArrowRight' ? 1 : -1) * (getComputedStyle(root).direction === 'rtl' ? -1 : 1), true);
      else if (k === 'Home') focusTop(0); else if (k === 'End') focusTop(tops.length - 1);
      else if (k === 'ArrowDown') { if (!open(el, 'first')) done = false; }
      else if (k === 'ArrowUp') { if (!open(el, 'last')) done = false; }
      else if (k === 'Enter' || k === ' ') { if (!open(el, 'first')) activate(el); }
      else if (k === 'Escape') close(el);
      else if (k === 'Tab') { closeAll(); done = false; }
      else if (k.length === 1 && /\S/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) { const t = typeahead(tops, el, k); if (t) focusTop(tops.indexOf(t)); }
      else done = false;
    } else {
      const m = el.closest('[role="menu"]'), its = itemsOf(m), i = its.indexOf(el), owner = ownerOf(el), rtl = getComputedStyle(root).direction === 'rtl';
      const fwd = rtl ? 'ArrowLeft' : 'ArrowRight', bwd = rtl ? 'ArrowRight' : 'ArrowLeft';
      if (k === 'ArrowDown') its[(i + 1) % its.length].focus();
      else if (k === 'ArrowUp') its[(i - 1 + its.length) % its.length].focus();
      else if (k === 'Home') its[0].focus(); else if (k === 'End') its.at(-1).focus();
      else if (k === fwd) { if (menuOf(el) && el.getAttribute('aria-disabled') !== 'true') open(el, 'first'); else { const t = tops.find(t => menuOf(t)?.contains(el)); focusTop(tops.indexOf(t) + 1, true); } }
      else if (k === bwd) { if (owner && !isTop(owner)) { close(owner); owner.focus(); } else focusTop(tops.indexOf(owner) - 1, true); }
      else if (k === 'Escape') { close(owner); owner?.focus(); if (owner && isTop(owner)) roving(owner); }
      else if (k === 'Enter') activate(el);
      else if (k === ' ') activate(el, true);
      else if (k === 'Tab') { closeAll(); done = false; }
      else if (k.length === 1 && /\S/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) typeahead(its, el, k)?.focus();
      else done = false;
    }
    if (done) { e.preventDefault(); e.stopPropagation(); }
  });
  // Space tugmada keyup'da «click» beradi — keydown'da ishlov berilgani uchun ikkinchi marta ishlamasin
  root.addEventListener('keyup', e => { if (e.key === ' ' && e.target.closest(ITEM)) e.preventDefault(); });
  root.addEventListener('click', e => {
    const el = e.target.closest(ITEM); if (!el || !root.contains(el)) return;
    if (isTop(el)) { roving(el); if (el.getAttribute('aria-expanded') === 'true') close(el); else if (!open(el, e.detail === 0 ? 'first' : null)) activate(el); }
    else activate(el);
  });
  // Bir menyu ochiq boʻlsa, sichqoncha qoʻshni triggerga oʻtganda — u ochiladi; ichki menyu bandi ustida — ichki menyu
  root.addEventListener('pointerover', e => {
    const el = e.target.closest(ITEM); if (!el || e.pointerType === 'touch') return;
    if (isTop(el)) { const o = openTop(); if (o && o !== el) { roving(el); el.focus(); if (!open(el)) closeAll(); } }
    else if (el.closest('[role="menu"]')) { el.focus({ preventScroll: true }); for (const sib of itemsOf(el.closest('[role="menu"]'))) if (sib !== el && sib.getAttribute('aria-expanded') === 'true') close(sib); if (menuOf(el)) open(el); }
  });
  fxUlanLib.tingla(root, document, 'pointerdown', e => { if (!root.contains(e.target)) closeAll(); });
  root.addEventListener('focusout', e => { if (e.relatedTarget && !root.contains(e.relatedTarget)) closeAll(); });
}

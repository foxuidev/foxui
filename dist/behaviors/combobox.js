// Combobox (WAI-ARIA APG «Combobox», ro'yxat bilan): yozilsa variantlar filtrlanadi, ↓ ochadi, ↑ ↓ faol variant,
// Enter yoki bosish — tanlaydi (input qiymati, aria-selected), Esc — yopadi. Ulanish: <div class="fx-combobox" data-fx-combobox>
// <input role="combobox" aria-controls="ro'yxat-id"> <div class="fx-combobox__popup" hidden> <ul class="fx-listbox" role="listbox" id>.
// Qo'shimchalar (root'dagi atributlar):
//  data-multiple — koʻp tanlov: tanlanganlar `.fx-tags` ichida chip, Backspace oxirgisini olib tashlaydi, ro'yxat ochiq qoladi;
//  data-create [data-create-label] — mos variant yo'q bo'lsa «Yaratish: «matn»» varianti (hodisa `fx-combobox-create`);
//  data-create-dialog="oyna-id" [data-create-field="nomi"] (data-create bilan) — yaratiş alohida oynada (11.11, Ustoz: CRM «yöq mijozni yaratiş»):
//    tanlanganda oyna oçiladi, maydoni yozilgan matn bilan töldiriladi, qiymat ('') kutiladi; ilova saqlagaç oyna formasiga
//    `fx-combobox-created` hodisasi (bubbles: true — tinglovçi dialog'da; detail: { value, label }) yuboradi — yangi variant tanlanadi, oyna yopiladi; oyna boşqaça yopilsa — avvalgi tanlov qaytadi.
//  data-async — mahalliy filtr yo'q: yozilganda `fx-combobox-search` hodisasi (detail.query), variantlarni tashqi kod almashtiradi;
//  data-loading — yuklanmoqda: `.fx-combobox__status` ko'rinadi, ro'yxat aria-busy.
// Yaşirin maydon (input[type=hidden] name=…): tanlov qiymati (data-value, masalan id) unga, körinadigan maydonda — nom; böşatilsa — ''.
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
export function combobox(root) {
  const input = root.querySelector('[role="combobox"]'), popup = root.querySelector('.fx-combobox__popup'), list = root.querySelector('[role="listbox"]');
  if (!input || !popup || !list) return;
  const multi = root.hasAttribute('data-multiple'), canCreate = root.hasAttribute('data-create'), isAsync = root.hasAttribute('data-async');
  const status = root.querySelector('.fx-combobox__status'), hidden = root.querySelector('input[type="hidden"]');
  if (multi) list.setAttribute('aria-multiselectable', 'true');
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const opts = () => [...list.querySelectorAll('[role="option"]:not([hidden])')];
  const label = o => (o.dataset.label || o.querySelector('.fx-option__body')?.firstChild?.textContent || o.textContent).trim();
  const val = o => o.hasAttribute('data-kutish') ? '' : (o.dataset.value || label(o));
  let active = -1, seq = 0;
  // Telefon klaviaturasi (06.11, Ustoz: CRM'da 1000+ kompaniya — yozib qidiriş): röyxat klaviaturasiz qismga sığadi — balandligi
  // visualViewport bilan çeklanadi (--_joy); pastda 3 qatordan kam joy bölsa — maydon tepaga suriladi.
  const joy = () => {
    if (popup.hidden) return;
    const vv = window.visualViewport, past = vv ? vv.offsetTop + vv.height : innerHeight, chet = 8;
    let bor = past - input.getBoundingClientRect().bottom - chet;
    if (bor < 140) { input.scrollIntoView({ block: 'start' }); bor = past - input.getBoundingClientRect().bottom - chet; }
    popup.style.setProperty('--_joy', Math.max(Math.round(bor), 96) + 'px');
  };
  if (window.visualViewport) for (const t of ['resize', 'scroll']) fxUlanLib.tingla(root, window.visualViewport, t, joy);
  const show = on => { popup.hidden = !on; input.setAttribute('aria-expanded', String(on)); if (!on) { active = -1; input.removeAttribute('aria-activedescendant'); } else joy(); };
  const setActive = i => { const v = opts(); active = v.length ? (i + v.length) % v.length : -1; for (const o of list.querySelectorAll('[role="option"]')) o.toggleAttribute('data-active', o === v[active]); if (v[active]) { input.setAttribute('aria-activedescendant', v[active].id); v[active].scrollIntoView({ block: 'nearest' }); } };
  const loading = () => root.hasAttribute('data-loading');
  const filter = () => {
    const q = input.value.trim(), nq = norm(q);
    list.querySelector('[data-create]')?.remove();
    for (const o of list.querySelectorAll('[role="option"]')) o.hidden = !isAsync && nq !== '' && !(o._fxNorm ??= norm(o.textContent)).includes(nq);   // nom bir marta normallaşadi — 1000+ variantda ham har harf tez
    // guruh sarlavhasi (.fx-listbox__group) — ostida körinadigan variant qolmasa yaşirinadi (06.11)
    for (const g of list.querySelectorAll('.fx-listbox__group')) { let n = g.nextElementSibling, bor = false; while (n && !n.classList.contains('fx-listbox__group')) { if (n.getAttribute('role') === 'option' && !n.hidden) { bor = true; break; } n = n.nextElementSibling; } g.hidden = !bor; }
    if (canCreate && q && ![...list.querySelectorAll('[role="option"]')].some(o => norm(label(o)) === nq)) {
      const c = document.createElement('li'); c.className = 'fx-option'; c.setAttribute('role', 'option'); c.dataset.create = ''; c.id = `${list.id || 'cb'}-c${++seq}`;
      c.textContent = `${root.dataset.createLabel || 'Yaratiş'}: «${q}»`; c.dataset.query = q; list.querySelector('.fx-listbox__empty')?.before(c) || list.append(c);
    }
    const empty = list.querySelector('.fx-listbox__empty'); if (empty) empty.hidden = opts().length > 0 || loading();
  };
  const values = () => [...list.querySelectorAll('[role="option"][aria-selected="true"]')].map(val);
  // forma maydoni (Fox RX 30.10, teglar): <fieldset class="fx-combobox-field"> içida checkbox röyxati (JS'siz körinadi, name=teglar) + fx-combobox;
  // JS bilan — chiplar, tanlov checkbox'larga yoziladi (har biri alohida qiymat), yangi yaratilgani — data-create-name nomli yaşirin maydon (matn)
  const field = root.closest('.fx-combobox-field'); if (field) field.dataset.js = '';
  const formaga = () => { if (!field) return; const v = new Set(values());
    for (const c of field.querySelectorAll('.fx-combobox-field__list input[type="checkbox"]')) c.checked = v.has(c.value);
    const nom = root.dataset.createName; if (!nom) return;
    const yangi = [...list.querySelectorAll('[role="option"][data-yangi][aria-selected="true"]')].map(val);
    for (const h of field.querySelectorAll('input[type="hidden"][data-yangi]')) if (!yangi.includes(h.value)) h.remove();
    for (const y of yangi) if (![...field.querySelectorAll('input[type="hidden"][data-yangi]')].some(h => h.value === y)) { const h = document.createElement('input'); h.type = 'hidden'; h.name = nom; h.value = y; h.dataset.yangi = ''; field.append(h); } };
  const emit = () => { formaga(); if (hidden) hidden.value = values().join(','); root.dispatchEvent(new CustomEvent('fx-combobox-change', { bubbles: true, detail: { values: values() } })); input.dispatchEvent(new Event('change', { bubbles: true })); };
  const chipFor = o => [...root.querySelectorAll('.fx-chip')].find(c => c.dataset.value === val(o));
  const addChip = o => {
    const c = document.createElement('span'); c.className = 'fx-chip'; c.dataset.type = 'tag'; c.dataset.value = val(o);
    if (o.dataset.color) c.dataset.color = o.dataset.color;   // variant rangi chipga ham (06.11, CRM xizmat kategoriyalari)
    const av = o.querySelector('.fx-avatar'); if (av) { const a = av.cloneNode(true); a.dataset.size = 'sm'; c.append(a); }
    c.append(label(o) + ' '); const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-chip__remove'; b.setAttribute('aria-label', 'Olib taşlaş: ' + label(o)); b.textContent = '×'; c.append(b);
    input.before(c);
  };
  const toggle = (o, on) => { o.setAttribute('aria-selected', String(on)); const c = chipFor(o); if (on && !c) addChip(o); else if (!on) c?.remove(); };
  const pick = o => {
    if (!o) return;
    if (o.hasAttribute('data-create')) {
      const avval = list.querySelector('[role="option"][aria-selected="true"]');
      const n = document.createElement('li'); n.className = 'fx-option'; n.setAttribute('role', 'option'); n.id = `${list.id || 'cb'}-n${++seq}`; n.dataset.value = o.dataset.query; n.dataset.yangi = ''; n.textContent = o.dataset.query;
      o.before(n); o.remove(); o = n; root.dispatchEvent(new CustomEvent('fx-combobox-create', { bubbles: true, detail: { value: n.dataset.value, option: n } }));
      const dlg = !multi && root.dataset.createDialog ? document.getElementById(root.dataset.createDialog) : null;
      if (dlg?.showModal) queueMicrotask(() => oyna(dlg, n, avval));
    }
    if (multi) { toggle(o, o.getAttribute('aria-selected') !== 'true'); input.value = ''; filter(); setActive(Math.max(0, opts().indexOf(o))); emit(); return; }
    // yaşirin maydon bölsa (id/qiymat — formaga), körinadigan maydonda nom turadi (Fox RX 30.10: CRM mijozi)
    input.value = hidden ? label(o) : val(o); for (const x of list.querySelectorAll('[role="option"]')) x.setAttribute('aria-selected', String(x === o)); show(false); emit();
  };
  // yaratiş oynasi (data-create-dialog): qiymat kelgunça variant «kutiş»da — yaşirin maydon böş, ota forma id'siz yuborilmaydi
  const oyna = (dlg, n, avval) => {
    n.setAttribute('data-kutish', ''); emit();
    const m = dlg.querySelector('form')?.elements.namedItem(root.dataset.createField || 'nomi'); if (m && 'value' in m) m.value = n.textContent;
    let bitdi = false;
    const tayyor = e => { const { value, label: l } = e.detail || {}; if (value == null || value === '') return; bitdi = true;
      n.dataset.value = String(value); if (l) n.textContent = String(l); n.removeAttribute('data-kutish'); input.value = label(n); emit(); if (dlg.open) dlg.close('ok'); };
    dlg.addEventListener('fx-combobox-created', tayyor);
    dlg.addEventListener('close', () => { dlg.removeEventListener('fx-combobox-created', tayyor);
      if (!bitdi) { n.remove(); avval?.setAttribute('aria-selected', 'true'); input.value = avval ? label(avval) : ''; emit(); ayt(avval ? `Tanlov qaytdi: ${label(avval)}` : 'Yangi qiymat yaratilmadi'); } input.focus(); }, { once: true });
    if (!dlg.open) dlg.showModal();
  };
  input.addEventListener('input', () => { filter(); show(true); setActive(0); if (isAsync) root.dispatchEvent(new CustomEvent('fx-combobox-search', { bubbles: true, detail: { query: input.value.trim() } })); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (popup.hidden) { filter(); show(true); } setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter' && !popup.hidden) { e.preventDefault(); pick(opts()[active]); }
    else if (e.key === 'Escape') { if (!popup.hidden) e.preventDefault(); show(false); }   // oçiq ro'yxatni yopgan Esc taşqi dialog'ni yopmasin (xOqil, #26)
    else if (e.key === 'Backspace' && multi && !input.value) { const l = list.querySelectorAll('[role="option"][aria-selected="true"]'); if (l.length) { toggle(l[l.length - 1], false); emit(); } }
  });
  list.addEventListener('mousedown', e => { const o = e.target.closest('[role="option"]'); if (o) { e.preventDefault(); pick(o); } });
  root.addEventListener('click', e => {
    const b = e.target.closest('.fx-chip__remove');
    if (b) { const o = [...list.querySelectorAll('[role="option"]')].find(x => val(x) === b.closest('.fx-chip').dataset.value); if (o) toggle(o, false); else b.closest('.fx-chip').remove(); emit(); input.focus(); }
    else if (multi && e.target.closest('.fx-tags') && e.target !== input) input.focus();
  });
  input.addEventListener('blur', () => setTimeout(() => { if (!root.contains(document.activeElement)) show(false); }, 0));
  // bitta tanlov + yaşirin maydon: fokus çiqqanda böş qolsa — tanlov olib taşlanadi (qiymat ''), aks holda tanlangan nom qaytadi
  // (yozib qöyib tanlamagan matn yaşirin qiymat bilan adaşmasin)
  // ekran öqiydiganga e'lon (Oqil 30.10): fokus çiqqanda tanlov qaytsa yoki olib taşlansa
  const ayt = t => { let l = root.querySelector('[data-combobox-live]'); if (!l) { l = document.createElement('span'); l.className = 'fx-sr-only'; l.setAttribute('aria-live', 'polite'); l.dataset.comboboxLive = ''; root.append(l); } l.textContent = ''; setTimeout(() => { l.textContent = t; }, 30); };
  if (!multi && hidden) root.addEventListener('focusout', e => {
    if (root.contains(e.relatedTarget)) return;
    const sel = list.querySelector('[role="option"][aria-selected="true"]');
    if (!input.value.trim()) { if (sel || hidden.value) { sel?.setAttribute('aria-selected', 'false'); emit(); ayt('Tanlov olib taşlandi'); } }
    else if (sel && input.value !== label(sel)) { input.value = label(sel); ayt(`Tanlov qaytdi: ${label(sel)}`); }
    else if (!sel && hidden.value === '') input.value = '';
  });
  if (status) new MutationObserver(() => { const l = loading(); status.hidden = !l; list.toggleAttribute('aria-busy', l); if (l) show(true); filter(); }).observe(root, { attributes: true, attributeFilter: ['data-loading'] });
  if (status) status.hidden = !loading();
  if (multi) for (const o of list.querySelectorAll('[role="option"][aria-selected="true"]')) if (!chipFor(o)) addChip(o);
  show(false);
}

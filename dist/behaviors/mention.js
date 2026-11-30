// Mention: textarea'da «@» + harflar yozilsa variantlar ro'yxati ochiladi (WAI-ARIA combobox/listbox). ↑ ↓ faol variant,
// Enter yoki Tab yoki bosish — «@nom » ni joylaydi, Esc yopadi. Variant: <li class="fx-option" role="option" data-value="aziz">.
// Ulanish: <div class="fx-mention" data-fx-mention> <textarea role="combobox" aria-controls> <div class="fx-mention__popup" hidden><ul class="fx-listbox" role="listbox" id>.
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
export function mention(root) {
  const ta = root.querySelector('textarea, input'), popup = root.querySelector('.fx-mention__popup'), list = root.querySelector('[role="listbox"]'); if (!ta || !popup || !list) return;
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const opts = () => [...list.querySelectorAll('[role="option"]:not([hidden])')];
  let active = 0, at = -1;
  const show = on => { popup.hidden = !on; ta.setAttribute('aria-expanded', String(on)); if (!on) { at = -1; ta.removeAttribute('aria-activedescendant'); } };
  const setActive = i => { const v = opts(); active = v.length ? (i + v.length) % v.length : 0; for (const o of list.querySelectorAll('[role="option"]')) o.toggleAttribute('data-active', o === v[active]); if (v[active]) { ta.setAttribute('aria-activedescendant', v[active].id); v[active].scrollIntoView({ block: 'nearest' }); } };
  const scan = () => {
    const c = ta.selectionStart, m = /(^|\s)@([^\s@]*)$/.exec(ta.value.slice(0, c));
    if (!m) return show(false);
    at = c - m[2].length - 1; const q = norm(m[2]);
    for (const o of list.querySelectorAll('[role="option"]')) o.hidden = q !== '' && !norm(o.textContent + ' ' + (o.dataset.value || '')).includes(q);
    const empty = list.querySelector('.fx-listbox__empty'); if (empty) empty.hidden = opts().length > 0;
    show(true); setActive(0);
  };
  const pick = o => {
    if (!o || at < 0) return; const name = '@' + (o.dataset.value || o.textContent.trim()) + ' ', c = ta.selectionStart;
    ta.value = ta.value.slice(0, at) + name + ta.value.slice(c); ta.setSelectionRange(at + name.length, at + name.length);
    show(false); ta.dispatchEvent(new Event('input', { bubbles: true })); root.dispatchEvent(new CustomEvent('fx-mention-pick', { bubbles: true, detail: { value: o.dataset.value || o.textContent.trim() } }));
  };
  ta.addEventListener('input', scan);
  ta.addEventListener('click', scan);
  ta.addEventListener('keydown', e => {
    if (popup.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if ((e.key === 'Enter' || e.key === 'Tab') && opts()[active]) { e.preventDefault(); pick(opts()[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); show(false); }
  });
  list.addEventListener('mousedown', e => { const o = e.target.closest('[role="option"]'); if (o) { e.preventDefault(); pick(o); } });
  ta.addEventListener('blur', () => setTimeout(() => show(false), 0));
  show(false);
}

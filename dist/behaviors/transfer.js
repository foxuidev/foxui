// Ikki roʻyxat oʻtkazgich: `.fx-transfer__pane[data-pane="source|target"]` ichida `.fx-transfer__list > li.fx-transfer__item > label.fx-check > input[type=checkbox][value]`,
// panel boshida `[data-all]` (hammasini belgilash), qidiruv `input[type=search]`, `[data-count]`. Oʻrtada `[data-move="right|left"]` tugmalari.
// Belgilangan (va qidiruvda koʻrinadigan) bandlar boshqa panelga koʻchadi. Hodisa `fx-transfer-change` (detail.target — tanlangan qiymatlar).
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
export function transfer(root) {
  const panes = { source: root.querySelector('[data-pane="source"]'), target: root.querySelector('[data-pane="target"]') };
  if (!panes.source || !panes.target) return;
  const list = p => p.querySelector('.fx-transfer__list'), items = p => [...list(p).querySelectorAll('.fx-transfer__item')];
  const vis = p => items(p).filter(li => !li.hidden), checked = p => vis(p).filter(li => li.querySelector('input').checked);
  const norm = s => fxSlugLib.asciiLotin(s || '');
  for (const p of Object.values(panes)) {
    const empty = document.createElement('li'); empty.className = 'fx-transfer__empty'; empty.textContent = p.dataset.empty || 'Heç narsa yöq'; empty.hidden = true; list(p).append(empty);
    const q = p.querySelector('input[type="search"]'), all = p.querySelector('[data-all]');
    q?.addEventListener('input', () => { const s = norm(q.value.trim()); for (const li of items(p)) li.hidden = s !== '' && !norm(li.textContent).includes(s); refresh(); });
    all?.addEventListener('change', () => { for (const li of vis(p)) li.querySelector('input').checked = all.checked; refresh(); });
    list(p).addEventListener('change', refresh);
  }
  function refresh() {
    for (const [name, p] of Object.entries(panes)) {
      const v = vis(p), c = checked(p), all = p.querySelector('[data-all]'), cnt = p.querySelector('[data-count]');
      if (all) { all.checked = v.length > 0 && c.length === v.length; all.indeterminate = c.length > 0 && c.length < v.length; all.disabled = !v.length; }
      if (cnt) cnt.textContent = c.length ? `${c.length} / ${items(p).length} belgilandi` : `${items(p).length} ta`;
      list(p).querySelector('.fx-transfer__empty').hidden = v.length > 0;
      const mv = root.querySelector(`[data-move="${name === 'source' ? 'right' : 'left'}"]`); if (mv) mv.disabled = !c.length;
    }
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-move]'); if (!b || b.disabled) return;
    const from = panes[b.dataset.move === 'right' ? 'source' : 'target'], to = panes[b.dataset.move === 'right' ? 'target' : 'source'];
    const moved = checked(from); for (const li of moved) { li.querySelector('input').checked = false; list(to).querySelector('.fx-transfer__empty').before(li); }
    for (const p of Object.values(panes)) { const q = p.querySelector('input[type="search"]'); if (q) q.dispatchEvent(new Event('input')); }
    refresh();
    root.dispatchEvent(new CustomEvent('fx-transfer-change', { bubbles: true, detail: { target: items(panes.target).map(li => li.querySelector('input').value) } }));
    moved[0]?.querySelector('input').focus();
  });
  refresh();
}

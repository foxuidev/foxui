// Daraxtli tanlov (APG Combobox + Tree Popup): `input[role=combobox]` + `.fx-treeselect__popup > ul[role=tree] > li.fx-treeselect__node[role=treeitem][data-value]`.
// Tugun: <li role="treeitem" aria-expanded="true"><div class="fx-treeselect__row"><span class="fx-treeselect__twisty"></span>Nom</div><ul role="group">…</ul></li>.
// Fokus maydonda: ↓ ↑ koʻrinadigan tugunlar, → ochadi/ichkariga, ← yopadi/otaga, Enter tanlaydi, Esc yopadi; yozilsa filtr. data-leaf-only — papka tanlanmaydi.
// Hodisa `fx-treeselect-change` (detail.value, detail.path).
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
export function treeselect(root) {
  const input = root.querySelector('[role="combobox"]'), pop = root.querySelector('.fx-treeselect__popup'), tree = root.querySelector('[role="tree"]'), hid = root.querySelector('input[type="hidden"]');
  if (!input || !pop || !tree) return;
  const leafOnly = root.hasAttribute('data-leaf-only'), norm = s => fxSlugLib.asciiLotin(s);
  let n = 0, active = null, hits = [];
  const nodes = [...tree.querySelectorAll('[role="treeitem"]')];
  for (const li of nodes) { li.classList.add('fx-treeselect__node'); li.id ||= `${tree.id || 'ts'}-n${++n}`; if (!li.hasAttribute('aria-selected')) li.setAttribute('aria-selected', 'false'); li.querySelector(':scope > ul')?.classList.add('fx-treeselect__group'); }
  const row = li => li.querySelector(':scope > .fx-treeselect__row'), label = li => row(li).textContent.trim(), isBranch = li => li.hasAttribute('aria-expanded');
  const visible = () => nodes.filter(li => !li.hidden && !li.parentElement.closest('[aria-expanded="false"]'));
  const setActive = li => { active?.removeAttribute('data-active'); active = li; if (li) { li.setAttribute('data-active', ''); input.setAttribute('aria-activedescendant', li.id); row(li).scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant'); };
  const show = on => { pop.hidden = !on; input.setAttribute('aria-expanded', String(on)); if (!on) setActive(null); };
  const sel = () => nodes.find(l => l.getAttribute('aria-selected') === 'true');
  const pathOf = li => { const p = []; for (let x = li; x; x = x.parentElement.closest('[role="treeitem"]')) p.unshift(label(x)); return p; };
  const filter = () => {
    const q = norm(input.value.trim()); empty.hidden = true; hits = [];
    for (const li of nodes) li.hidden = false;
    if (q) {
      for (const li of nodes) { li.hidden = !norm(label(li)).includes(q); if (!li.hidden) hits.push(li); }
      for (const li of nodes) if (!li.hidden) for (let p = li.parentElement.closest('[role="treeitem"]'); p; p = p.parentElement.closest('[role="treeitem"]')) { p.hidden = false; p.setAttribute('aria-expanded', 'true'); }
      empty.hidden = nodes.some(l => !l.hidden);
    }
  };
  const empty = Object.assign(document.createElement('div'), { className: 'fx-treeselect__empty', textContent: root.dataset.emptyLabel || 'Heç narsa topilmadi', hidden: true }); pop.append(empty);
  const toggle = (li, on) => { if (isBranch(li)) li.setAttribute('aria-expanded', String(on)); };
  const pick = li => {
    if (!li) return; if (isBranch(li) && leafOnly) { toggle(li, li.getAttribute('aria-expanded') !== 'true'); return; }
    for (const x of nodes) x.setAttribute('aria-selected', String(x === li));
    input.value = label(li); if (hid) hid.value = li.dataset.value ?? label(li); input.dataset.chosen = input.value; show(false);
    root.dispatchEvent(new CustomEvent('fx-treeselect-change', { bubbles: true, detail: { value: li.dataset.value ?? label(li), path: pathOf(li) } }));
  };
  const open = () => { if (!pop.hidden) return; filter(); show(true); setActive(sel() || visible()[0]); };
  input.addEventListener('input', () => { filter(); show(true); setActive(hits[0] || visible()[0] || null); });
  input.addEventListener('click', open);
  input.addEventListener('keydown', e => {
    const v = visible(), i = v.indexOf(active);
    if (e.key === 'ArrowDown') { e.preventDefault(); if (pop.hidden) open(); else setActive(v[Math.min(v.length - 1, i + 1)]); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (!pop.hidden) setActive(v[Math.max(0, i - 1)]); }
    else if (e.key === 'ArrowRight' && !pop.hidden && active && isBranch(active)) { e.preventDefault(); if (active.getAttribute('aria-expanded') === 'false') toggle(active, true); else setActive(visible()[visible().indexOf(active) + 1]); }
    else if (e.key === 'ArrowLeft' && !pop.hidden && active) { if (isBranch(active) && active.getAttribute('aria-expanded') === 'true') { e.preventDefault(); toggle(active, false); } else { const p = active.parentElement.closest('[role="treeitem"]'); if (p) { e.preventDefault(); setActive(p); } } }
    else if (e.key === 'Home' && !pop.hidden) { e.preventDefault(); setActive(v[0]); } else if (e.key === 'End' && !pop.hidden) { e.preventDefault(); setActive(v.at(-1)); }
    else if (e.key === 'Enter' && !pop.hidden) { e.preventDefault(); pick(active); }
    else if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); input.value = input.dataset.chosen || ''; show(false); }
  });
  pop.addEventListener('mousedown', e => e.preventDefault());
  pop.addEventListener('click', e => {
    const r = e.target.closest('.fx-treeselect__row'); if (!r) return; const li = r.parentElement;
    if (e.target.closest('.fx-treeselect__twisty') && isBranch(li)) toggle(li, li.getAttribute('aria-expanded') !== 'true'); else pick(li);
  });
  input.addEventListener('blur', () => setTimeout(() => { if (!root.contains(document.activeElement)) { input.value = input.dataset.chosen || ''; show(false); } }, 0));
  const pre = sel(); if (pre) { input.value = input.dataset.chosen = label(pre); for (let p = pre.parentElement.closest('[role="treeitem"]'); p; p = p.parentElement.closest('[role="treeitem"]')) toggle(p, true); }
  input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-haspopup', 'tree'); if (tree.id) input.setAttribute('aria-controls', tree.id);
  show(false);
}

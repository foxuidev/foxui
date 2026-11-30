// Koʻp tanlov (APG «Combobox» + koʻp tanlovli listbox). Ulanish: <div class="fx-multiselect" data-fx-multiselect [data-name="forma-nomi"] [data-max="5"] [data-visible="3"] [data-mode="count"]>
// ichida .fx-multiselect__field (.fx-multiselect__input role=combobox, [.fx-multiselect__chips]), .fx-multiselect__popup > [role=listbox aria-multiselectable] > [role=option data-value].
// Klaviatura: ↓/↑ — faol variant, Enter — belgilash, Space — belgilash (maydon boʻsh boʻlsa), Backspace (maydon boʻsh) — oxirgi chipni olib tashlash, Esc — yopish.
// Chiplar «+n» (data-visible dan ortiqchasi) yoki data-mode="count" da «3 ta tanlandi». Forma uchun data-name boʻlsa yashirin input'lar yoziladi.
// Oʻzgarganda «change» (detail.values) chiqadi.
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
export function multiselect(root) {
  const field = root.querySelector('.fx-multiselect__field'), input = root.querySelector('[role="combobox"]');
  const popup = root.querySelector('.fx-multiselect__popup'), list = root.querySelector('[role="listbox"]');
  if (!field || !input || !popup || !list) return;
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const max = Number(root.dataset.max) || Infinity, visible = Number(root.dataset.visible) || 3, count = root.dataset.mode === 'count';
  const all = () => [...list.querySelectorAll('[role="option"]')];
  const shown = () => all().filter(o => !o.hidden);
  const chosen = () => all().filter(o => o.getAttribute('aria-selected') === 'true');
  let chips = root.querySelector('.fx-multiselect__chips');
  if (!chips) { chips = document.createElement('span'); chips.className = 'fx-multiselect__chips'; field.prepend(chips); }
  let summary = root.querySelector('.fx-multiselect__summary');
  if (count && !summary) { summary = document.createElement('span'); summary.className = 'fx-multiselect__summary'; chips.after(summary); }
  const hiddenHost = document.createElement('span'); hiddenHost.hidden = true; root.append(hiddenHost);
  const allBtn = root.querySelector('.fx-multiselect__all'), status = root.querySelector('.fx-multiselect__status');
  let active = -1;
  const val = o => o.dataset.value ?? o.textContent.trim();
  const mkChip = (text, onRemove) => {
    const c = document.createElement('span'); c.className = 'fx-chip'; c.dataset.type = 'tag';
    c.append(text);
    if (onRemove) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-chip__remove'; b.tabIndex = -1; b.setAttribute('aria-label', `Olib tashlash: ${text}`); b.textContent = '×'; b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', onRemove); c.append(b); }
    return c;
  };
  const render = () => {
    const sel = chosen();
    chips.replaceChildren();
    if (count) { summary.textContent = sel.length ? `${sel.length} ta tanlandi` : ''; summary.hidden = !sel.length; }
    else {
      for (const o of sel.slice(0, visible)) chips.append(mkChip(o.textContent.trim(), () => toggle(o, false)));
      if (sel.length > visible) chips.append(mkChip(`+${sel.length - visible}`));
    }
    if (input.dataset.placeholder === undefined) input.dataset.placeholder = input.placeholder;
    input.placeholder = sel.length ? '' : input.dataset.placeholder;
    hiddenHost.replaceChildren();
    if (root.dataset.name) for (const o of sel) { const h = document.createElement('input'); h.type = 'hidden'; h.name = root.dataset.name; h.value = val(o); hiddenHost.append(h); }
    for (const o of all()) o.toggleAttribute('aria-disabled', false), (sel.length >= max && o.getAttribute('aria-selected') !== 'true') && o.setAttribute('aria-disabled', 'true');
    if (allBtn) allBtn.textContent = shown().every(o => o.getAttribute('aria-selected') === 'true') && shown().length ? 'Tozalaş' : 'Hammasini tanlaş';
    if (status) status.textContent = `${sel.length} ta tanlandi`;
  };
  const emit = () => root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { values: chosen().map(val) } }));
  const toggle = (o, force) => {
    if (!o || o.getAttribute('aria-disabled') === 'true') return;
    const on = force ?? o.getAttribute('aria-selected') !== 'true';
    if (on && chosen().length >= max) return;
    o.setAttribute('aria-selected', String(on)); render(); emit();
  };
  const show = on => { popup.hidden = !on; input.setAttribute('aria-expanded', String(on)); if (!on) setActive(-1); };
  const setActive = i => {
    const v = shown(); active = v.length && i >= 0 ? (i + v.length) % v.length : -1;
    for (const o of all()) o.toggleAttribute('data-active', o === v[active]);
    if (v[active]) { input.setAttribute('aria-activedescendant', v[active].id); v[active].scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
  };
  const filter = () => {
    const q = norm(input.value.trim());
    for (const o of all()) o.hidden = q !== '' && !norm(o.textContent).includes(q);
    const empty = list.querySelector('.fx-listbox__empty'); if (empty) empty.hidden = shown().length > 0;
  };
  input.addEventListener('input', () => { filter(); show(true); setActive(0); render(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (popup.hidden) { filter(); show(true); } setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (popup.hidden) show(true); setActive(active < 0 ? shown().length - 1 : active - 1); }
    else if (e.key === 'Enter' && !popup.hidden && active >= 0) { e.preventDefault(); toggle(shown()[active]); }
    else if (e.key === ' ' && input.value === '' && !popup.hidden && active >= 0) { e.preventDefault(); toggle(shown()[active]); }
    else if (e.key === 'Backspace' && input.value === '') { const s = chosen(); if (s.length) toggle(s.at(-1), false); }
    else if (e.key === 'Escape' && !popup.hidden) { e.preventDefault(); show(false); }
  });
  list.addEventListener('mousedown', e => { const o = e.target.closest('[role="option"]'); if (o) { e.preventDefault(); toggle(o); input.focus(); } });
  allBtn?.addEventListener('mousedown', e => e.preventDefault());
  allBtn?.addEventListener('click', () => {
    const v = shown(), every = v.every(o => o.getAttribute('aria-selected') === 'true');
    for (const o of v) { if (every) o.setAttribute('aria-selected', 'false'); else if (chosen().length < max) o.setAttribute('aria-selected', 'true'); }
    render(); emit(); input.focus();
  });
  field.addEventListener('mousedown', e => { if (e.target === field || e.target === chips) { e.preventDefault(); input.focus(); } });
  input.addEventListener('focus', () => { if (popup.hidden) { filter(); show(true); } });
  input.addEventListener('blur', () => setTimeout(() => { if (!root.contains(document.activeElement)) show(false); }, 0));
  render(); show(false);
}

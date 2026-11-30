// Telefon maydoni (4.84): mamlakat tanlagichi (bayroq + kod) + raqam niqobi. Standart — Oʻzbekiston (+998, «## ###-##-##»).
// Formaga E.164 qiymat yashirin inputda ketadi; toʻliq raqamda ildizga data-complete. «+7 701…» kabi toʻliq raqam yozilsa yoki
// joylansa mamlakat oʻzi aniqlanadi. Roʻyxat: qidiruv maydoni (role=combobox) + listbox; ↑ ↓ Home End — faol variant, Enter tanlaydi, Esc yopadi.
// Ulanish: <div class="fx-phone" data-fx-phone [data-country="UZ"] [data-countries="UZ KZ KG TJ RU TR"]>
//   <button class="fx-phone__country" popovertarget="id"></button> <input class="fx-phone__input" type="tel" name="telefon">
//   <div class="fx-popover fx-phone__pop" popover id="id"></div> </div>
// Hodisa: «fx-phone-change» (detail {value: E.164, country, complete}). element.fxSetPhone("+998901234567").
const FXPH = {
  UZ: ['Özbekiston', '998', '## ###-##-##'], KZ: ['Qozoğiston', '7', '(###) ###-##-##'], KG: ['Qirğiziston', '996', '### ###-###'],
  TJ: ['Tojikiston', '992', '## ###-####'], TM: ['Turkmaniston', '993', '## ##-##-##'], RU: ['Rossiya', '7', '(###) ###-##-##'],
  TR: ['Turkiya', '90', '### ### ## ##'], KR: ['Janubiy Koreya', '82', '##-####-####'], AE: ['BAA', '971', '## ### ####'],
  US: ['AQSH', '1', '(###) ###-####'], DE: ['Germaniya', '49', '#### #######'], GB: ['Buyuk Britaniya', '44', '#### ######'],
};
const fxphFlag = iso => String.fromCodePoint(...[...iso].map(c => 0x1f1a5 + c.charCodeAt(0)));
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
export function phone(root) {
  const btn = root.querySelector('.fx-phone__country'), input = root.querySelector('.fx-phone__input'), pop = root.querySelector('[popover]');
  if (!btn || !input || root.fxSetPhone) return;
  const keys = (root.dataset.countries || Object.keys(FXPH).join(' ')).split(/\s+/).filter(k => FXPH[k]);
  let iso = FXPH[root.dataset.country] ? root.dataset.country : 'UZ';
  let hid = root.querySelector('input[type="hidden"]');
  if (!hid) { hid = document.createElement('input'); hid.type = 'hidden'; root.append(hid); }
  if (input.name) { hid.name = input.name; input.removeAttribute('name'); }
  const uid = 'fxph' + Math.random().toString(36).slice(2, 7);
  const cap = () => [...FXPH[iso][2]].filter(c => c === '#').length;
  const build = d => { let out = '', k = 0; for (const c of FXPH[iso][2]) { if (k >= d.length) break; out += c === '#' ? d[k++] : c; } return out; };
  const field = root.closest('.fx-field');
  const paintBtn = () => {
    const [name, code] = FXPH[iso];
    btn.innerHTML = `<span class="fx-phone__flag" aria-hidden="true">${fxphFlag(iso)}</span><span class="fx-phone__code">+${code}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 8l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    btn.setAttribute('aria-label', `Mamlakat: ${name}, +${code}`);
    input.placeholder = build('901234567890'.slice(0, cap()));
  };
  const emit = () => {
    const d = input.value.replace(/\D/g, ''), full = d.length === cap();
    hid.value = d ? `+${FXPH[iso][1]}${d}` : '';
    root.toggleAttribute('data-complete', full);
    root.dispatchEvent(new CustomEvent('fx-phone-change', { bubbles: true, detail: { value: hid.value, country: iso, complete: full } }));
  };
  // Raqamni joylashda/yozishda: «+» bilan boshlansa yoki milliy uzunlikdan oshsa — mamlakat kodi ajratiladi
  const detect = (raw, plus) => {
    let d = raw.replace(/\D/g, '');
    if (plus || d.length > cap()) {
      const order = [iso, ...keys.filter(k => k !== iso)].sort((a, b) => FXPH[b][1].length - FXPH[a][1].length);
      const hit = order.find(k => d.startsWith(FXPH[k][1]) && d.length - FXPH[k][1].length <= [...FXPH[k][2]].filter(c => c === '#').length);
      if (hit) { if (hit !== iso && !(FXPH[hit][1] === FXPH[iso][1])) { iso = hit; root.dataset.country = iso; paintBtn(); } d = d.slice(FXPH[iso][1].length); }
    }
    return d.slice(0, cap());
  };
  const run = () => {
    const raw = input.value, caret = input.selectionStart ?? raw.length, atEnd = caret >= raw.length;
    const before = raw.slice(0, caret).replace(/\D/g, '').length;
    const d = detect(raw, raw.trim().startsWith('+')), v = build(d); input.value = v;
    if (!atEnd && document.activeElement === input) { let n = 0, p = 0; while (p < v.length && n < Math.min(before, d.length)) { if (/\d/.test(v[p])) n++; p++; } input.setSelectionRange(p, p); }
    emit();
  };
  input.addEventListener('input', run);
  input.addEventListener('blur', () => { if (field && input.value) { const bad = !root.hasAttribute('data-complete'); field.toggleAttribute('data-invalid', bad); input.setAttribute('aria-invalid', String(bad)); } });
  input.addEventListener('focus', () => { if (field?.hasAttribute('data-invalid')) return; input.removeAttribute('aria-invalid'); });
  input.type = 'tel'; input.inputMode = 'tel'; if (!input.autocomplete) input.autocomplete = 'tel-national';

  // ---- Mamlakatlar roʻyxati ----
  if (pop) {
    pop.innerHTML = `<input class="fx-input fx-phone__search" data-size="sm" type="search" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="${uid}-l" aria-label="Mamlakatni qidiriş" placeholder="Mamlakat yoki kod">` +
      `<ul class="fx-listbox fx-phone__list" role="listbox" id="${uid}-l" aria-label="Mamlakatlar">${keys.map(k => `<li class="fx-option" role="option" id="${uid}-${k}" data-iso="${k}" aria-selected="false"><span aria-hidden="true">${fxphFlag(k)}</span>${FXPH[k][0]}<span class="fx-option__hint">+${FXPH[k][1]}</span></li>`).join('')}</ul>`;
    const q = pop.querySelector('.fx-phone__search'), opts = () => [...pop.querySelectorAll('.fx-option:not([hidden])')];
    let active = null;
    const setActive = o => { for (const x of pop.querySelectorAll('.fx-option')) x.toggleAttribute('data-active', x === o); active = o; if (o) { q.setAttribute('aria-activedescendant', o.id); o.scrollIntoView({ block: 'nearest' }); } else q.removeAttribute('aria-activedescendant'); };
    const norm = s => fxSlugLib.asciiLotin(s).replace(/[+\s]/g, '');
    const pick = k => { iso = k; root.dataset.country = k; paintBtn(); input.value = build(input.value.replace(/\D/g, '').slice(0, cap())); emit(); pop.hidePopover(); input.focus(); };
    q.addEventListener('input', () => { const s = norm(q.value); for (const o of pop.querySelectorAll('.fx-option')) o.hidden = !!s && !norm(o.textContent).includes(s); setActive(opts()[0] || null); });
    q.addEventListener('keydown', e => {
      const list = opts(), i = list.indexOf(active);
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(list[Math.min(list.length - 1, i + 1)] || list[0]); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(list[Math.max(0, i - 1)]); }
      else if (e.key === 'Home' && !q.value) { e.preventDefault(); setActive(list[0]); }
      else if (e.key === 'End' && !q.value) { e.preventDefault(); setActive(list.at(-1)); }
      else if (e.key === 'Enter') { e.preventDefault(); if (active) pick(active.dataset.iso); }
    });
    pop.addEventListener('click', e => { const o = e.target.closest('.fx-option'); if (o) pick(o.dataset.iso); });
    pop.addEventListener('toggle', e => {
      const open = e.newState === 'open'; btn.setAttribute('aria-expanded', String(open));
      if (!open) return;
      q.value = ''; for (const o of pop.querySelectorAll('.fx-option')) { o.hidden = false; o.setAttribute('aria-selected', String(o.dataset.iso === iso)); }
      setActive(pop.querySelector(`[data-iso="${iso}"]`)); q.focus();
    });
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
  }
  root.fxSetPhone = v => { input.value = v || ''; run(); };
  paintBtn();
  if (input.value) run(); else if (hid.value) root.fxSetPhone(hid.value);
}

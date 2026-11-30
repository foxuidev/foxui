// Sana tanlagich (#3): fx-dateinput (yozib kiritish) + tugma + popover ichida fx-calendar. Tanlansa maydon toʻladi va popover yopiladi;
// maydonga yozilsa kalendar ham yangilanadi. ↓ ochadi, Esc yopadi. Ulanish:
// <div class="fx-datepicker" data-fx-datepicker> <span class="fx-input-group fx-dateinput" data-fx-dateinput …> <input …> <button popovertarget="id"> </span>
//   <div class="fx-popover fx-datepicker__pop" popover id="id"> <div class="fx-calendar" data-footer="today clear"></div> </div> </div>
// Diqqat: ichki kalendarga data-fx-calendar BERILMAYDI — min/max/disabled ni maydondan olib, xulq oʻzi ulaydi.
// Tayyor sanalar (4.101): popover ichida <div class="fx-datepicker__body"><div class="fx-datepicker__presets"></div><div class="fx-calendar"></div></div>
//   va ildizda data-presets="bugun ertaga indinga dushanba hafta oy" — roʻyxat (listbox, ↑ ↓) xulq chizadi; mumkin boʻlmagan sana oʻchiq.
// Tabiiy til: ildizda data-natural — maydonga «ertaga», «ertaga 15:00», «3 kundan keyin», «keyingi juma», «25-oktabr» yozish mumkin;
//   ostida .fx-datepicker__guess taxmin koʻrsatadi, Enter yoki fokusdan chiqish qabul qiladi. Hodisa: «fx-date-natural» {value, time, text}.
const FXD_DAY_PRESETS = {
  bugun: ['Bugun', t => t], ertaga: ['Ertaga', t => fxdAddDays(t, 1)], indinga: ['Indinga', t => fxdAddDays(t, 2)],
  dushanba: ['Keyingi duşanba', t => fxdAddDays(t, 7 - fxdDow(t))], juma: ['Şu juma', t => fxdAddDays(t, (4 - fxdDow(t) + 7) % 7)],
  hafta: ['1 haftadan keyin', t => fxdAddDays(t, 7)], oy: ['1 oydan keyin', t => fxdAddMonths(t, 1)],
};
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
// Oʻzbekcha erkin yozuvdan sana (+ ixtiyoriy vaqt). Tushunmasa null.
function fxdNatural(str, today = fxdToday()) {
  // yozuvdan mustaqil: «keça», «kecha», «кеча» — bir xil (foxui/slug asciiLotin)
  const s = ' ' + fxSlugLib.asciiLotin(String(str)).replace(/\s+/g, ' ').trim() + ' ';
  let time = null; const tm = /(?:soat\s*)?(\d{1,2})[:.](\d{2})\b/.exec(s) || /soat\s*(\d{1,2})\b/.exec(s);
  if (tm && +tm[1] < 24 && +(tm[2] || 0) < 60) time = `${fxdPad(+tm[1])}:${fxdPad(+(tm[2] || 0))}`;
  const rest = tm ? s.replace(tm[0], ' ') : s;
  const days = ['dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba', 'yakshanba'];
  let d = null, m;
  if (/ bugun /.test(rest)) d = today;
  else if (/ (indinga|ertadan keyin|ertaga emas indinga) /.test(rest)) d = fxdAddDays(today, 2);
  else if (/ ertaga /.test(rest)) d = fxdAddDays(today, 1);
  else if (/ kecha /.test(rest)) d = fxdAddDays(today, -1);
  else if ((m = / (\d{1,3}) ?(kun|hafta|oy)(?:dan|da)? (?:keyin|song|ichida) /.exec(rest))) d = m[2] === 'oy' ? fxdAddMonths(today, +m[1]) : fxdAddDays(today, +m[1] * (m[2] === 'hafta' ? 7 : 1));
  else if (/ keyingi hafta /.test(rest)) d = fxdAddDays(today, 7 - fxdDow(today));
  else if (/ keyingi oy /.test(rest)) d = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  else if ((m = new RegExp(` (keyingi |shu )?(${days.join('|')})(?:ga|da)? `).exec(rest))) {
    // «juma», «keyingi juma» — bugundan keyingi eng yaqin juma; «shu juma» — bugun juma boʻlsa, bugun
    let n = (days.indexOf(m[2]) - fxdDow(today) + 7) % 7; if (n === 0 && m[1] !== 'shu ') n = 7;
    d = fxdAddDays(today, n);
  } else if ((m = / (\d{1,2})[- ]?(yan|fev|mar|apr|may|iyun|iyul|avg|sen|okt|noy|dek)[a-z]*(?: (\d{4}))? /.exec(rest))) {
    const mo = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'].indexOf(m[2]);
    const y = m[3] ? +m[3] : today.getFullYear(); d = new Date(y, mo, +m[1]);
    if (d.getMonth() !== mo) d = null; else if (!m[3] && d < today) d = new Date(y + 1, mo, +m[1]);
  }
  if (!d && time) d = today;
  return d ? { date: d, time } : null;
}
export function datepicker(root) {
  const di = root.querySelector('[data-fx-dateinput]'), pop = root.querySelector('[popover]'), cal = root.querySelector('.fx-calendar'), btn = root.querySelector('[popovertarget]');
  const txt = di?.querySelector('input:not([type="hidden"])');
  if (!di || !pop || !cal || !txt || cal.fxSet) return;
  for (const k of ['min', 'max', 'disabled', 'offDays']) if (di.dataset[k]) cal.dataset[k] = di.dataset[k];
  const hid = () => di.querySelector('input[type="hidden"]');
  dateinput(di); calendar(cal);
  const val = () => hid()?.value || '';
  cal.fxSet(val());
  // Sana tanlanishi mumkinmi (min/max, oʻchirilgan kun, dam olish kuni) — dateinput bilan bir xil qoida
  const dis = new Set((di.dataset.disabled || '').split(',').map(s => s.trim()).filter(Boolean)), off = new Set((di.dataset.offDays || '').split(',').map(s => +s.trim()).filter(Boolean));
  const allowed = d => { const a = fxdParse(di.dataset.min), b = fxdParse(di.dataset.max); return !(a && d < a) && !(b && d > b) && !dis.has(fxdIso(d)) && !off.has(fxdDow(d) + 1); };
  // ---- Tayyor sanalar ----
  const list = root.querySelector('.fx-datepicker__presets');
  const marks = () => { for (const o of list?.children || []) o.setAttribute('aria-selected', String(o.dataset.date === val())); };
  if (list) {
    const keys = (root.dataset.presets || 'bugun ertaga dushanba hafta').split(/\s+/).filter(k => FXD_DAY_PRESETS[k]);
    list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Tayyor sanalar'); list.setAttribute('aria-orientation', 'vertical');
    list.innerHTML = keys.map((k, i) => { const d = FXD_DAY_PRESETS[k][1](fxdToday()); const ok = allowed(d);
      return `<button type="button" class="fx-datepicker__preset" role="option" data-date="${fxdIso(d)}" aria-selected="false" tabindex="${i ? -1 : 0}"${ok ? '' : ' disabled aria-disabled="true"'}>${FXD_DAY_PRESETS[k][0]}<span class="fx-datepicker__preset-date">${fxdPad(d.getDate())}.${fxdPad(d.getMonth() + 1)}, ${FXD_DAYS[fxdDow(d)]}</span></button>`; }).join('');
    list.addEventListener('click', e => { const o = e.target.closest('[data-date]'); if (!o || o.disabled) return; di.fxSetDate(o.dataset.date); pop.hidePopover(); txt.focus(); });
    list.addEventListener('keydown', e => {
      const items = [...list.children].filter(o => !o.disabled), i = items.indexOf(document.activeElement);
      const n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
      if (n === undefined || !items.length) return; e.preventDefault();
      const t = items[(n + items.length) % items.length]; for (const o of list.children) o.tabIndex = o === t ? 0 : -1; t.focus();
    });
  }
  pop.addEventListener('toggle', e => {
    btn?.setAttribute('aria-expanded', String(e.newState === 'open'));
    if (e.newState === 'open') { cal.fxSet(val()); marks(); cal.fxFocus(); }
  });
  cal.addEventListener('change', e => {
    if (e.target !== cal) return;
    di.fxSetDate(e.detail.value); pop.hidePopover(); txt.focus();
  });
  di.addEventListener('fx-date', e => { if (e.target === di) { cal.fxSet(e.detail.value); marks(); } });
  txt.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && !e.altKey && btn && !pop.matches(':popover-open')) { e.preventDefault(); btn.click(); } });
  btn?.setAttribute('aria-haspopup', 'dialog'); btn?.setAttribute('aria-expanded', 'false');
  pop.setAttribute('role', 'dialog'); if (!pop.hasAttribute('aria-label')) pop.setAttribute('aria-label', 'Sana tanlash');

  // ---- Tabiiy til: harf yozilganda dateinput niqobi chetlab oʻtiladi (capture bosqichida toʻxtatiladi) ----
  if (!root.hasAttribute('data-natural')) return;
  let guess = root.querySelector('.fx-datepicker__guess');
  if (!guess) { guess = document.createElement('p'); guess.className = 'fx-datepicker__guess'; root.append(guess); }
  guess.id ||= 'fxg' + Math.random().toString(36).slice(2, 7); guess.setAttribute('aria-live', 'polite');
  txt.setAttribute('aria-describedby', [txt.getAttribute('aria-describedby'), guess.id].filter(Boolean).join(' '));
  txt.maxLength = 40; txt.inputMode = 'text';
  if (!txt.getAttribute('placeholder') || txt.placeholder === 'KK.OO.YYYY') txt.placeholder = 'KK.OO.YYYY yoki «ertaga»';
  const words = () => /\p{L}/u.test(txt.value);
  let parsed = null;
  const show = () => {
    parsed = fxdNatural(txt.value);
    if (!parsed) { guess.dataset.state = 'error'; guess.textContent = 'Tuşunmadim. Masalan: ertaga, 3 kundan keyin, 25-oktabr'; return; }
    const okd = allowed(parsed.date); guess.dataset.state = okd ? 'ok' : 'error';
    guess.textContent = `${fxdNameLong(parsed.date)}${parsed.time ? ', soat ' + parsed.time : ''}${okd ? '' : ' — bu sana tanlanmaydi'}`;
  };
  const accept = () => {
    if (!parsed || !allowed(parsed.date)) return false;
    const iso = fxdIso(parsed.date), text = txt.value; di.fxSetDate(iso); guess.textContent = ''; delete guess.dataset.state;
    root.dispatchEvent(new CustomEvent('fx-date-natural', { bubbles: true, detail: { value: iso, time: parsed.time, text } }));
    parsed = null; return true;
  };
  di.addEventListener('input', e => { if (e.target !== txt) return; if (words()) { e.stopPropagation(); show(); } else { guess.textContent = ''; delete guess.dataset.state; } }, true);
  di.addEventListener('blur', e => { if (e.target === txt && words() && parsed && accept()) e.stopPropagation(); }, true);
  txt.addEventListener('keydown', e => { if (e.key === 'Enter' && words()) { e.preventDefault(); accept(); } });
}

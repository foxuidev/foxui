// Faset filtr paneli (4.167): <aside class="fx-facets" data-fx-facets> … <details class="fx-facets__group" open data-limit="5">
// <summary class="fx-facets__legend">Nom <span class="fx-facets__badge" hidden></span></summary> <div class="fx-facets__body">
// [input.fx-facets__search] <ul class="fx-facets__list"> li > label.fx-facets__option (input[type=checkbox|radio] + .fx-facets__label + .fx-facets__count) …
// Xulq: data-limit dan ortiq variantlar yashiriladi, «Yana N ta» / «Kamroq» (aria-expanded); guruh badge'i va [data-facets-count] — tanlanganlar soni;
// [data-facets-clear] hammasini tozalaydi; qidiruv maydoni guruh ichida filtrlaydi (ʻ va katta-kichik harfsiz); soni 0 variant — data-empty.
// Hodisa «fx-facets-change» {values: {guruh nomi (input name): [qiymatlar]}}.
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// Daraxt (Fox RX 29.10): li içida yana ul.fx-facets__list — bola variantlar (ota «Brending» → «Logo»); qidiruv bola matnini ham köradi.
// Boğliq qisqariş: li[data-bog="industriya:bank"] — «industriya» guruhida tanlov bölsa, faqat mos variantlar körinadi (tanlangani doim qoladi).
// Avto qöllaş: data-submit="auto" — özgarişdan 300 ms keyin forma (input.form — form="" atributi bilan ham) yuboriladi, [data-facets-apply] yaşiriladi;
// JS'siz — [data-facets-apply] tugmasi bilan GET forma (URL'da ?nom=qiymat). data-mobile="yigiq" — tor ekranda guruhlar yiğiq.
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
export function facets(root) {
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const groups = [...root.querySelectorAll('.fx-facets__group')];
  const inputs = () => [...root.querySelectorAll('.fx-facets__option input')];
  const clear = root.querySelector('[data-facets-clear]'), counters = root.querySelectorAll('[data-facets-count]');
  const values = () => { const v = {}; for (const i of inputs()) if (i.checked) (v[i.name || 'filter'] ||= []).push(i.value); return v; };
  const sync = () => {
    let total = 0;
    for (const g of groups) {
      const n = g.querySelectorAll('.fx-facets__option input:checked').length; total += n;
      const b = g.querySelector('.fx-facets__badge'); if (b) { b.textContent = n; b.hidden = !n; b.setAttribute('aria-label', `${n} ta tanlangan`); }
    }
    for (const c of counters) c.textContent = total;
    if (clear) clear.hidden = !total;
  };
  for (const o of root.querySelectorAll('.fx-facets__option')) { const c = o.querySelector('.fx-facets__count'); if (c && Number(c.textContent.replace(/\s/g, '')) === 0) o.dataset.empty = ''; }
  // data-mobile="yigiq": tor ekranda (< 840) guruhlar yiğiq oçiladi — röyxat darhol körinsin; tanlovi bor guruh oçiq qoladi
  if (root.dataset.mobile === 'yigiq' && matchMedia('(max-width: 839.98px)').matches) for (const g of groups) if (!g.querySelector('input:checked')) g.open = false;
  const tanlangan = () => values();
  const bogMos = (li, v) => { const b = li.dataset.bog; if (!b || li.querySelector(':scope > label input:checked')) return true; const k = b.indexOf(':'), s = v[b.slice(0, k)]; return !s || s.includes(b.slice(k + 1)); };
  const chizlar = [];
  for (const g of groups) {
    const limit = Number(g.dataset.limit) || 0, items = [...g.querySelectorAll('.fx-facets__list > li')], list = g.querySelector('.fx-facets__list');
    let more = g.querySelector('.fx-facets__more'), expanded = false, q = '';
    const none = Object.assign(document.createElement('p'), { className: 'fx-facets__none', textContent: 'Topilmadi', hidden: true });
    list?.after(none);
    const paint = () => {
      let shown = 0, match = 0; const v = tanlangan();
      for (const li of g.querySelectorAll('.fx-facets__list li[data-bog]')) if (!items.includes(li)) li.hidden = !bogMos(li, v);
      for (const li of items) {
        const ok = (!q || norm(li.textContent).includes(q)) && bogMos(li, v); if (ok) match++;
        const keep = ok && (q || expanded || !limit || shown < limit || li.querySelector('input:checked'));
        li.hidden = !keep; if (keep) shown++;
      }
      none.hidden = match > 0;
      if (more) { const rest = items.length - limit; more.hidden = !limit || rest <= 0 || !!q; more.textContent = expanded ? 'Kamroq' : `Yana ${rest} ta`; more.setAttribute('aria-expanded', String(expanded)); }
    };
    if (limit && items.length > limit && !more) { more = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-facets__more' }); (none).after(more); }
    if (more && list) { if (!list.id) list.id = `fx-fc-${Math.random().toString(36).slice(2, 8)}`; more.setAttribute('aria-controls', list.id); }
    more?.addEventListener('click', () => { expanded = !expanded; paint(); });
    g.querySelector('.fx-facets__search')?.addEventListener('input', e => { q = norm(e.target.value.trim()); paint(); });
    paint(); chizlar.push(paint);
  }
  const avto = root.dataset.submit === 'auto'; let kut;
  // WCAG 3.2.2 (Oqil 29.10): avto qöllaş sahifani yangilaydi — oxirgi belgilangan variant eslab qolinadi (sessionStorage), qaytganda fokus unga qaytadi
  // va natija soni (data-facets-natija) aria-live'da aytiladi
  const KEY = 'fx-facets-fokus', kalit = i => `${location.pathname}|${i.name}=${i.value}`;
  const yubor = () => { if (!avto) return; clearTimeout(kut); kut = setTimeout(() => { const a = document.activeElement; try { if (a?.closest?.('.fx-facets') === root) sessionStorage.setItem(KEY, a.matches('.fx-facets__option input') ? kalit(a) : `${location.pathname}|*`); } catch {} const f = inputs()[0]?.form || root.closest('form'); f?.requestSubmit?.(); }, 300); };
  if (avto) { let k = null; try { k = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch {}
    if (k && k.startsWith(`${location.pathname}|`)) { const el = inputs().find(i => kalit(i) === k) || root.querySelector('[data-facets-clear]:not([hidden])') || root.querySelector('.fx-facets__legend');
      if (el) { el.closest('details')?.setAttribute('open', ''); el.focus(); }
      const jon = root.querySelector('[data-facets-natija]'); if (jon) setTimeout(() => { jon.textContent = jon.dataset.facetsNatija; }, 150); } }
  if (avto) for (const b of root.querySelectorAll('[data-facets-apply]')) b.hidden = true;
  root.addEventListener('change', e => { if (!e.target.closest('.fx-facets__option')) return; sync(); chizlar.forEach(p => p()); root.dispatchEvent(new CustomEvent('fx-facets-change', { bubbles: true, detail: { values: values() } })); yubor(); });
  clear?.addEventListener('click', () => {
    for (const i of inputs()) i.checked = false; sync(); chizlar.forEach(p => p()); yubor();
    root.dispatchEvent(new CustomEvent('fx-facets-change', { bubbles: true, detail: { values: {} } }));
    (root.querySelector('.fx-facets__legend') || root).focus();
  });
  sync();
}

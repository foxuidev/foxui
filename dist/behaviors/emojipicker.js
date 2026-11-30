// Emoji tanlagich: ildiz `.fx-emojipicker[data-fx-emojipicker]` (ichi JS bilan quriladi). Toʻliq toʻplam (Unicode 18.0) — maʼlumot panel birinchi koʻringanda
// yuklanadi (<baza>/uz.json; foxui.js'ga kirmaydi; root.fxEmoji.ready — yuklangach, fxEmoji.load() — oldindan). Qidiruv (oʻzbekcha va inglizcha), 9 toifa + «Oxirgilar» (localStorage), teri rangi tanlovi.
// data-set="native" (standart — brauzer emojisi, rasm yoʻq) | "noto3d" (Noto 3D rasmlari: <baza>/noto3d/<sha8>/72/<kod>.webp — hamma qurilmada bir xil).
// Baza: eng yaqin [data-emoji-base] (standart «/emoji», faqat oʻz origin). Oʻrnatish: `npx foxui emoji`.
// Klaviatura: tablarda ← →, roʻyxatda ← → ↑ ↓ Home End (roving tabindex), Enter/Space tanlaydi; teri rangi — uzoq bosish, oʻng tugma yoki Alt+↓.
// Hodisa `fx-emoji-select` (detail.emoji, detail.name). data-target="#input" — tanlangan emoji shu maydonning kursor oʻrniga yoziladi. data-recent="0" — oxirgilarsiz.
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
// @lib-boshi emoji
var fxEmojiLib = fxEmojiLib || (() => {
// Emoji yadrosi — ota yordamçi (Ustoz 18.11: «Telegramga öxşaş çat yasamoqçi bölsam, emoji pack qayerdan olaman?»).
// Matndagi emoji belgilarini topadi, Noto 3D rasm manzilini yasaydi, matn tugunlarini <img alt="😂"> ga almaştiradi.
// Rasmlar — Google Noto 3D (github.com/googlefonts/noto-emoji, 3D/png; Apache 2.0), manba va töplam versiyasi qadalgan: scripts/emoji.mjs.
// Xavfsizlik: HTML qurilmaydi (createElement), faqat matn tugunlari; manzil faqat kod nuqtalaridan ([0-9a-f_]); baza — faqat öz origin.
//
//   import { emojiRasm, faqatEmoji, emojiManzil } from 'foxui/emoji';
//   emojiRasm(document.querySelector('.chat-log'));          // matndagi emojilar → <img class="fx-emoji" alt="😂">
//   faqatEmoji('😂👍')                                        // 2 — xabar faqat 1–3 emojidan iborat (aks holda 0)
//   emojiManzil('👍🏽', { olcham: 128 })                       // '/emoji/noto3d/99701e07/128/1f44d_1f3fd.webp'

/** Töplam papkasi: noto3d/<manba commit'ining 8 belgisi>. Build emoji/emoji.json bilan solişytiradi (mos kelmasa — xato). */
const TOPLAM = 'noto3d/99701e07';
/** Rasm ölçamlari (px): 72 — panel va matn içi, 128 — «faqat emoji» xabar. */
const OLCHAMLAR = [72, 128];

// Bitta emoji: bayroq (2 ta hudud belgisi) · tugma qalpoği · tegli bayroq · asos (+ teri rangi yoki FE0F) va ZWJ zanjiri.
// Matn körinişidagi belgilar (©, ™, ↔ — FE0F'siz) emoji hisoblanmaydi: ular matn bölib qoladi.
// YANGI — emoji bloklaridagi yangi belgilar (Unicode 17–18): brauzer jadvali eskiroq bölsa ham taniladi (bu oraliqlarda matn körinişli belgi yöq).
const YANGI = '[\\u{1F6D5}-\\u{1F6DF}\\u{1F900}-\\u{1F9FF}\\u{1FA70}-\\u{1FAFF}]';
const BIR = `(?:(?:\\p{Emoji_Modifier_Base}|${YANGI})\\p{Emoji_Modifier}|\\p{Emoji_Presentation}|${YANGI}|\\p{Extended_Pictographic}\\uFE0F)`;
const EMOJI = `\\p{Regional_Indicator}{2}|[#*0-9]\\uFE0F\\u20E3|\\u{1F3F4}[\\u{E0020}-\\u{E007E}]+\\u{E007F}|${BIR}(?:\\u200D(?:\\p{Emoji_Modifier_Base}\\p{Emoji_Modifier}|\\p{Extended_Pictographic}\\uFE0F?))*`;
/** Matndan emojilarni topuvçi yangi RegExp (g, u) — har çaqiruvda yangi nusxa (lastIndex aralaşmaydi). */
const emojiRe = () => new RegExp(EMOJI, 'gu');

/** Emoji → fayl nomi negizi: kod nuqtalari (kiçik hex, «_» bilan), FE0F tuşadi. «😂» → «1f602». */
function emojiKod(e) {
  return [...String(e)].map(c => c.codePointAt(0)).filter(c => c !== 0xfe0f).map(c => c.toString(16).padStart(4, '0')).join('_');
}

/** Baza manzili faqat öz origin: «/emoji», «./emoji», «../emoji». Taşqi manzil (https://…, //cdn…) rad etiladi → standart «/emoji». */
function emojiBaza(baza) {
  const b = String(baza ?? '').trim().replace(/\/+$/, '');
  return b && /^(?:\/(?!\/)|\.\.?\/)[\w\-./]*$/.test(b + '/') ? b : '/emoji';
}

/** Rasm manzili: <baza>/<töplam>/<ölçam>/<kod>.webp */
function emojiManzil(e, { baza, olcham = 72, toplam = TOPLAM } = {}) {
  return `${emojiBaza(baza)}/${/^[\w-]+\/[0-9a-f]{8}$/.test(toplam) ? toplam : TOPLAM}/${OLCHAMLAR.includes(+olcham) ? +olcham : 72}/${emojiKod(e)}.webp`;
}

/** Matn faqat 1…max ta emojidan (va böş joydan) iboratmi: soni, aks holda 0. */
function faqatEmoji(matn, max = 3) {
  const s = String(matn ?? '').replace(/\s+/g, '');
  if (!s || s.length > max * 40) return 0;
  const re = emojiRe(); let n = 0, i = 0;
  for (let m; (m = re.exec(s));) { if (m.index !== i) return 0; i = re.lastIndex; if (++n > max) return 0; }
  return i === s.length ? n : 0;
}

/** Bitta emoji uçun <img>: alt — asl belgi (copy'da belgi çiqadi), ölçam CSS'da (.fx-emoji), width/height — nisbat uçun (CLS 0). Yuklanmasa — belgi qaytadi. */
function emojiImg(e, { baza, olcham = 72, toplam, doc = document } = {}) {
  const img = doc.createElement('img');
  img.className = 'fx-emoji'; img.alt = e; img.width = img.height = olcham; img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false;
  // yuklanmasa — belgi qaytadi; data-emoji-skip: emojiRasm uni qayta rasmga aylantirmaydi (cheksiz aylanma boʻlmasin)
  img.addEventListener('error', () => { const sp = doc.createElement('span'); sp.setAttribute('data-emoji-skip', ''); sp.textContent = e; img.replaceWith(sp); }, { once: true });
  img.src = emojiManzil(e, { baza, olcham, toplam });
  return img;
}

const OTKAZ = 'script, style, textarea, input, select, code, pre, kbd, samp, svg, [contenteditable], [data-emoji-skip]';
/** root içidagi matn tugunlarida emojilarni rasmga almaştiradi. Qaytaradi: almaştirilgan emojilar soni. Qayta çaqirsa — faqat yangi matn. */
function emojiRasm(root, { baza, olcham = 72, toplam } = {}) {
  if (!root) return 0;
  const doc = root.ownerDocument || document, w = doc.createTreeWalker(root, 4 /* SHOW_TEXT */), tugunlar = [];
  for (let n; (n = w.nextNode());) if (n.nodeValue && emojiRe().test(n.nodeValue) && !n.parentElement?.closest(OTKAZ)) tugunlar.push(n);
  let soni = 0;
  for (const n of tugunlar) {
    const s = n.nodeValue, f = doc.createDocumentFragment(), re = emojiRe(); let i = 0;
    for (let m; (m = re.exec(s));) {
      if (m.index > i) f.append(s.slice(i, m.index));
      f.append(emojiImg(m[0], { baza, olcham, toplam, doc })); i = re.lastIndex; soni++;
    }
    if (i < s.length) f.append(s.slice(i));
    n.replaceWith(f);
  }
  return soni;
}

return { TOPLAM, OLCHAMLAR, emojiRe, emojiKod, emojiBaza, emojiManzil, faqatEmoji, emojiImg, emojiRasm };
})();
// @lib-oxiri emoji
const fxEmojiData = new Map(); // manzil → Promise (bir sahifada maʼlumot bir marta yuklanadi)
export function emojipicker(root) {
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, cls, attrs = {}, text) => { const e = document.createElement(tag); e.className = cls; for (const [k, x] of Object.entries(attrs)) e.setAttribute(k, x); if (text != null) e.textContent = text; return e; };
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const noto = root.dataset.set === 'noto3d', baza = fxEmojiLib.emojiBaza(root.closest('[data-emoji-base]')?.dataset.emojiBase);
  const useRecent = root.dataset.recent !== '0', KEY = 'fx-emoji-recent', SKEY = 'fx-emoji-skin';
  const oqi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  const yoz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } };
  let recent = useRecent ? [].concat(oqi(KEY, [])).filter(r => r && r.e) : [], skin = oqi(SKEY, {}), D = null, toplam, idx = null, cur = null, cell = 0, uzoq = 0, uzoqBoldi = false;
  const search = mk('input', 'fx-input fx-emojipicker__search', { type: 'search', 'aria-label': 'Emoji qidiriş', placeholder: 'Qidiriş', autocomplete: 'off', 'data-size': 'sm' });
  const tabs = mk('div', 'fx-emojipicker__tabs', { role: 'tablist', 'aria-label': 'Emoji toifalari' }), panel = mk('div', 'fx-emojipicker__panel', { role: 'tabpanel', 'aria-busy': 'true' });
  const skins = mk('div', 'fx-emojipicker__skins', { role: 'menu', 'aria-label': 'Teri rangi', popover: 'auto' });
  root.append(search, tabs, panel, skins);
  let tabEls = [], cats = [];

  // belgi: brauzer emojisi yoki Noto 3D rasm (yuklanmasa — belgi qaytadi)
  const belgi = (el, e) => el.replaceChildren(noto ? fxEmojiLib.emojiImg(e, { baza, toplam }) : e);
  const tugma = (it, birinchi) => {
    const v = it.s && it.s[skin[it.e] - 1], b = mk('button', 'fx-emojipicker__emoji', { type: 'button', 'aria-label': it.name, title: it.name, tabindex: birinchi ? '0' : '-1', 'data-e': v || it.e });
    if (it.s) { b.dataset.b = it.e; b.dataset.skin = it.s.join(' '); b.setAttribute('aria-haspopup', 'menu'); }
    if (noto) b.setAttribute('data-kut', ''); else b.textContent = v || it.e; // Noto 3D rasmi — koʻrinishga yaqinlashganda (rasmlar)
    return b;
  };
  const rasmlar = () => { // rasm faqat koʻrinadigan qatorlarga (± chorak ekran): sekin tarmoqda birinchi ekran boshqa rasmlarni kutmaydi
    if (!noto) return; const pr = panel.getBoundingClientRect(), chet = pr.height / 4; if (!pr.height) return;
    // avval hammasini oʻlchab, keyin yozamiz — oʻqish-yozish navbatlashsa har rasmda sahifa qayta hisoblanadi (0,7 s oʻlchangan)
    const yaqin = [...panel.querySelectorAll('.fx-emojipicker__emoji[data-kut]')].filter(b => { const r = b.getBoundingClientRect(); return r.bottom > pr.top - chet && r.top < pr.bottom + chet; });
    for (const b of yaqin) { b.removeAttribute('data-kut'); belgi(b, b.dataset.e); }
  };
  const rov = () => { const f = panel.querySelector('.fx-emojipicker__emoji'); if (f && !panel.querySelector('.fx-emojipicker__emoji[tabindex="0"]')) f.tabIndex = 0; };
  const itemsOf = c => c.id === 'recent' ? recent : c.items;
  const toldir = sec => { // boʻlim tugmalari faqat koʻrinishga yaqinlashganda yaratiladi (1 900 tugma birdan emas)
    if (sec.fxOk) return; sec.fxOk = true;
    const g = sec.lastElementChild, list = itemsOf(sec.fxCat);
    g.style.minBlockSize = ''; g.replaceChildren(...list.map(it => tugma(it))); rov();
    if (!list.length) g.replaceWith(mk('div', 'fx-emojipicker__empty', {}, 'Hali emoji işlatilmagan'));
  };
  const olcha = () => { // toʻldirilmagan boʻlimlar joyi: qatorlar × katak balandligi (aylantirish chizigʻi sakramaydi)
    const b = panel.querySelector('.fx-emojipicker__emoji'); if (!b) return;
    // katak — kvadrat: eni toʻr enidan hisoblanadi (ochilish animatsiyasidagi masshtab oʻlchovni buzmaydi)
    const g = b.parentElement, cs = getComputedStyle(g), cols = cs.gridTemplateColumns.split(' ').length || 1, gap = parseFloat(cs.rowGap) || 0; cell = (g.clientWidth - (cols - 1) * (parseFloat(cs.columnGap) || 0)) / cols;
    if (!(cell > 0)) return;
    for (const sec of panel.children) if (!sec.fxOk && sec.fxCat) { const r = Math.ceil(itemsOf(sec.fxCat).length / cols); sec.lastElementChild.style.minBlockSize = `${r * cell + (r - 1) * gap}px`; }
  };
  const korin = () => { // koʻrinishdagi (± bir ekran) boʻlimlarni toʻldiradi va joriy tabni belgilaydi
    if (search.value.trim() || !D) return;
    const top = panel.scrollTop, h = panel.clientHeight; let joriy = null;
    if (!h) { belgila(cats.find(c => !secOf(c.id)?.hidden)?.id); return; } // yopiq popover ichida — oʻlcham yoʻq; ochilganda ResizeObserver qayta chaqiradi
    for (const sec of panel.children) {
      if (sec.hidden || !sec.fxCat) continue;
      if (sec.offsetTop < top + 2 * h && sec.offsetTop + sec.offsetHeight > top - h) toldir(sec);
      if (sec.offsetTop <= top + 8) joriy = sec.fxCat.id;
    }
    belgila(joriy || cats.find(c => !secOf(c.id)?.hidden)?.id);
  };
  const secOf = id => [...panel.children].find(s => s.fxCat?.id === id);
  const belgila = id => { cur = id; tabEls.forEach(t => { const on = t.dataset.cat === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on || (!id && t === tabEls[0]) ? 0 : -1; }); };
  const render = () => {
    if (!D) return;
    panel.replaceChildren(); panel.scrollTop = 0; const q = norm(search.value.trim());
    if (q) {
      idx ||= D.flatMap(c => c.items).map(it => ({ it, n: norm(it.name), k: norm(it.kw).split(' | ') }));
      const soz = q.split(/\s+/), daraja = x => x.n === q || x.k.includes(q) ? 0 : x.n.startsWith(q) || x.k.some(k => k.startsWith(q)) ? 1 : 2;
      const list = idx.filter(x => soz.every(s => x.n.includes(s) || x.k.some(k => k.includes(s)))).map(x => [daraja(x), x.it]).sort((a, b) => a[0] - b[0]).slice(0, 240).map(x => x[1]);
      const grid = mk('div', 'fx-emojipicker__grid', { role: 'group', 'aria-label': 'Natija' });
      panel.append(mk('div', 'fx-emojipicker__label', {}, 'Natija'), list.length ? grid : mk('div', 'fx-emojipicker__empty', {}, 'Heç narsa topilmadi'));
      grid.append(...list.map((it, k) => tugma(it, !k))); belgila(null); rasmlar(); return;
    }
    for (const c of cats) {
      const sec = mk('section', 'fx-emojipicker__section', { 'data-cat': c.id }); sec.fxCat = c;
      sec.append(mk('div', 'fx-emojipicker__label', {}, c.label), mk('div', 'fx-emojipicker__grid', { role: 'group', 'aria-label': c.label }));
      if (c.id === 'recent' && !recent.length) sec.hidden = true;
      panel.append(sec);
    }
    toldir([...panel.children].find(s => !s.hidden)); olcha(); korin(); rasmlar();
  };
  const emojis = () => [...panel.querySelectorAll('.fx-emojipicker__emoji')];
  const pick = (b, e = b.dataset.e) => {
    const name = b.getAttribute('aria-label');
    if (useRecent) { recent = [{ e, name }, ...recent.filter(r => r.e !== e)].slice(0, 24); yoz(KEY, recent); const s = secOf('recent'); if (s) s.fxEski = true; }
    const t = root.dataset.target && document.querySelector(root.dataset.target);
    if (t && 'value' in t) { const s = t.selectionStart ?? t.value.length, en = t.selectionEnd ?? s; t.setRangeText(e, s, en, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })); t.focus(); }
    root.dispatchEvent(new CustomEvent('fx-emoji-select', { bubbles: true, detail: { emoji: e, name } }));
  };
  // teri rangi: asosiy + 5 tus; tanlangani shu emoji uchun eslab qolinadi
  const teri = b => {
    const v = [b.dataset.b, ...b.dataset.skin.split(' ')];
    skins.replaceChildren(...v.map((e, i) => { const x = mk('button', 'fx-emojipicker__emoji', { type: 'button', role: 'menuitemradio', 'aria-checked': String(e === b.dataset.e), 'aria-label': i ? `${b.getAttribute('aria-label')}: ${i}-tus` : b.getAttribute('aria-label'), 'data-e': e, 'data-i': i }); belgi(x, e); return x; }));
    skins.fxB = b;
    try { skins.showPopover(); } catch { return; }
    const r = b.getBoundingClientRect(), w = skins.offsetWidth, hh = skins.offsetHeight, vw = document.documentElement.clientWidth;
    skins.style.insetInlineStart = 'auto'; skins.style.left = `${Math.max(4, Math.min(vw - w - 4, r.left + r.width / 2 - w / 2))}px`; skins.style.top = `${r.top - hh - 4 < 4 ? r.bottom + 4 : r.top - hh - 4}px`;
    (skins.querySelector('[aria-checked="true"]') || skins.firstElementChild).focus();
  };
  skins.addEventListener('click', ev => {
    const x = ev.target.closest('.fx-emojipicker__emoji'), b = skins.fxB; if (!x || !b) return;
    if (+x.dataset.i) skin[b.dataset.b] = +x.dataset.i; else delete skin[b.dataset.b]; yoz(SKEY, skin);
    b.dataset.e = x.dataset.e; belgi(b, x.dataset.e); skins.hidePopover(); b.focus(); pick(b);
  });
  skins.addEventListener('keydown', ev => {
    const l = [...skins.children], i = l.indexOf(document.activeElement); if (i < 0) return;
    const to = ev.key === 'ArrowRight' ? (i + 1) % l.length : ev.key === 'ArrowLeft' ? (i - 1 + l.length) % l.length : ev.key === 'Home' ? 0 : ev.key === 'End' ? l.length - 1 : -1;
    if (to >= 0) { ev.preventDefault(); l[to].focus(); }
  });
  skins.addEventListener('toggle', ev => { if (ev.newState === 'closed' && skins.contains(document.activeElement)) skins.fxB?.focus(); });
  panel.addEventListener('click', ev => { const b = ev.target.closest('.fx-emojipicker__emoji'); if (uzoqBoldi) { uzoqBoldi = false; return; } if (b) pick(b); });
  panel.addEventListener('contextmenu', ev => { const b = ev.target.closest('[data-skin]'); if (b) { ev.preventDefault(); clearTimeout(uzoq); teri(b); } });
  panel.addEventListener('pointerdown', ev => { const b = ev.target.closest('[data-skin]'); uzoqBoldi = false; clearTimeout(uzoq); if (b && ev.button === 0) uzoq = setTimeout(() => { uzoqBoldi = true; teri(b); }, 450); });
  for (const n of ['pointerup', 'pointerleave', 'pointercancel']) panel.addEventListener(n, () => clearTimeout(uzoq));
  panel.addEventListener('scroll', () => { clearTimeout(uzoq); korin(); rasmlar(); }, { passive: true });
  panel.addEventListener('keydown', ev => {
    let list = emojis(); const i = list.indexOf(document.activeElement); if (i < 0) return;
    if (ev.altKey && ev.key === 'ArrowDown' && list[i].dataset.skin) { ev.preventDefault(); teri(list[i]); return; }
    const cols = list.filter(x => x.offsetTop === list[i].offsetTop).length || 1; let to = -1;
    if ((ev.key === 'ArrowRight' && i === list.length - 1) || (ev.key === 'ArrowDown' && i + cols > list.length - 1) || ev.key === 'End') { // keyingi boʻlim hali toʻldirilmagan boʻlsa
      const keyingi = [...panel.children].filter(s => s.fxCat && !s.hidden && !s.fxOk); if (keyingi.length) { (ev.key === 'End' ? keyingi : keyingi.slice(0, 1)).forEach(toldir); list = emojis(); }
    }
    if (ev.key === 'ArrowRight') to = Math.min(list.length - 1, i + 1); else if (ev.key === 'ArrowLeft') to = Math.max(0, i - 1);
    else if (ev.key === 'ArrowDown') to = Math.min(list.length - 1, i + cols); else if (ev.key === 'ArrowUp') to = Math.max(0, i - cols);
    else if (ev.key === 'Home') to = 0; else if (ev.key === 'End') to = list.length - 1; else return;
    ev.preventDefault(); list[i].tabIndex = -1; list[to].tabIndex = 0; list[to].focus(); rasmlar();
  });
  const ot = id => { // tab: oʻsha boʻlimga oʻtadi («Oxirgilar» — yangilanadi)
    if (search.value) { search.value = ''; render(); }
    let sec = secOf(id); if (!sec) return;
    if (id === 'recent') { sec.hidden = false; if (sec.fxEski || !sec.fxOk) { const y = mk('div', 'fx-emojipicker__grid', { role: 'group', 'aria-label': sec.fxCat.label }); sec.lastElementChild.replaceWith(y); sec.fxOk = sec.fxEski = false; } }
    toldir(sec); panel.scrollTop = sec.offsetTop; korin(); panel.scrollTop = sec.offsetTop; belgila(id); rasmlar();
  };
  tabs.addEventListener('click', ev => { const t = ev.target.closest('[role="tab"]'); if (t) { ot(t.dataset.cat); t.focus(); } });
  tabs.addEventListener('keydown', ev => {
    const i = tabEls.indexOf(document.activeElement); if (i < 0) return; let to = -1;
    if (ev.key === 'ArrowRight') to = (i + 1) % tabEls.length; else if (ev.key === 'ArrowLeft') to = (i - 1 + tabEls.length) % tabEls.length; else if (ev.key === 'Home') to = 0; else if (ev.key === 'End') to = tabEls.length - 1; else return;
    ev.preventDefault(); ot(tabEls[to].dataset.cat); tabEls[to].focus();
  });
  search.addEventListener('input', render);
  search.addEventListener('keydown', ev => { if (ev.key === 'ArrowDown') { const l = emojis(); if (l.length) { ev.preventDefault(); l[0].focus(); } } });
  if (typeof ResizeObserver === 'function') { let en = 0; new ResizeObserver(() => { const w = panel.clientWidth; if (w && w !== en) { en = w; boshla(); olcha(); korin(); rasmlar(); } }).observe(panel); }

  // toifa ikonlari — sahifada bir ikon bir marta (<symbol id="fx-i-…"> + <use>): sprite'da boʻlmasa, maʼlumotdagi chizmadan qoʻshiladi
  const ikon = (nom, yollar) => {
    if (!document.getElementById(`fx-i-${nom}`) && yollar) {
      let sp = document.getElementById('fx-emoji-ikonlar');
      if (!sp) { sp = document.createElementNS(NS, 'svg'); sp.id = 'fx-emoji-ikonlar'; sp.setAttribute('aria-hidden', 'true'); sp.setAttribute('width', '0'); sp.setAttribute('height', '0'); sp.style.position = 'absolute'; document.body.append(sp); }
      const sy = document.createElementNS(NS, 'symbol'); sy.id = `fx-i-${nom}`; sy.setAttribute('viewBox', '0 0 256 256'); sy.setAttribute('fill', 'currentColor');
      for (const d of yollar) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); sy.append(p); }
      sp.append(sy);
    }
    const svg = document.createElementNS(NS, 'svg'), use = document.createElementNS(NS, 'use'); svg.setAttribute('viewBox', '0 0 256 256'); svg.setAttribute('aria-hidden', 'true'); use.setAttribute('href', `#fx-i-${nom}`); svg.append(use); return svg;
  };
  // brauzer emojini chiza oladimi: rangli piksel bor (boʻsh katak — kulrang) va eni bitta emoji (ZWJ zanjiri parchalanmagan)
  const chizadi = e => {
    try {
      const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }); x.font = '24px sans-serif'; x.textBaseline = 'top';
      if (x.measureText(e).width > x.measureText('😀').width * 1.5) return false;
      x.fillText(e, 0, 2); const d = x.getImageData(0, 0, 64, 32).data;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 32 && (Math.abs(d[i] - d[i + 1]) > 24 || Math.abs(d[i + 1] - d[i + 2]) > 24)) return true;
      return false;
    } catch { return true; }
  };
  const yukla = () => {
    const url = `${baza}/uz.json`;
    if (!fxEmojiData.has(url)) fxEmojiData.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { fxEmojiData.delete(url); throw e; }));
    return fxEmojiData.get(url).then(j => {
      // native: yangi Unicode versiyasidagi emojini qurilma shrifti hali chizmasa (boʻsh katak), oʻsha versiya panelda koʻrsatilmaydi
      const yoq = new Set(); if (!noto) for (const l of Object.values(j.yangi || {})) if (!chizadi(l[0])) l.forEach(e => yoq.add(e));
      toplam = j.toplam; D = j.guruhlar.map(g => ({ id: g.id, label: g.nom, ikon: g.ikon, items: g.e.filter(r => !yoq.has(r[0])).map(([e, name, kw, s]) => ({ e, name, kw, s })) }));
      cats = [...(useRecent ? [{ id: 'recent', label: 'Oxirgilar', ikon: 'clock-counter-clockwise', items: null }] : []), ...D];
      tabEls = cats.map(c => { const t = mk('button', 'fx-emojipicker__tab', { type: 'button', role: 'tab', 'aria-label': c.label, title: c.label, 'aria-selected': 'false', tabindex: '-1', 'data-cat': c.id }); t.append(ikon(c.ikon, j.ikonlar?.[c.ikon])); return t; });
      tabs.replaceChildren(...tabEls); panel.removeAttribute('aria-busy'); render();
    }, () => {
      const qayta = mk('button', 'fx-btn', { type: 'button', 'data-variant': 'ghost', 'data-size': 'sm' }, 'Qayta uriniş'); qayta.addEventListener('click', () => { panel.setAttribute('aria-busy', 'true'); yukla(); });
      const x = mk('div', 'fx-emojipicker__empty', { role: 'alert' }, 'Emoji yuklanmadi. '); x.append(qayta); panel.removeAttribute('aria-busy'); panel.replaceChildren(x);
    });
  };
  // maʼlumot faqat panel koʻringanda yuklanadi (yopiq popover ichida — birinchi ochilishda); fxEmoji.ready — yuklangach bajariladi
  let boshla; const ready = new Promise(res => { boshla = () => { boshla = () => {}; res(yukla()); }; });
  root.fxEmoji = { search: q => { search.value = q; boshla(); ready.then(render); }, ready, load: () => { boshla(); return ready; } };
  if (panel.clientWidth || typeof ResizeObserver !== 'function') boshla();
}

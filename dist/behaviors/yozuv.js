// Yozuv tanlovi xulqi (Qaror 22.10 #4): Yangi · Eski lotin · Кирилл. Sahifa matni yangi alifboda yoziladi; tanlov brauzerda
// saqlanadi (localStorage "fx-yozuv"), matn DOM'da brauzerda oʻgiriladi va «Yangi»ga qaytganda asli tiklanadi. Tegilmaydi:
// code, pre, kbd, samp, script, style, textarea, svg, input qiymati, [translate="no"], [data-yozuv-skip], [contenteditable];
// atributlardan faqat alt, title, aria-label, placeholder oʻgiriladi. Eski lotindagi blok (masalan, koʻchirilgan ensiklopediya
// matni) — data-yozuv-manba="eski": «Yangi»da yangi alifboga, «Кирилл»da kirillga oʻgiriladi. Keyin qoʻshilgan matn ham
// (MutationObserver) oʻgiriladi. <html lang> — kirillda uz-Cyrl. Hodisa: document'da "fx-yozuv" (detail — tanlov).
// Ulanish: <div class="fx-segment fx-yozuv" role="group" aria-label="Yozuv" data-fx-yozuv data-yozuv-skip>
//   <button class="fx-segment__item" data-value="yangi|eski|kirill" aria-pressed>. Oʻgirish yadrosi — lib/yozuv.mjs (build qoʻshadi).
// @lib-boshi yozuv
var fxYozuvLib = fxYozuvLib || (() => {
// Yozuv oʻgirish yadrosi (Qaror 22.10 #4): yangi alifbo (davlat alifbosi: ş ç ö ğ; tutuq — oddiy ' U+0027, Qaror 22.10 #11) ⇄ eski lotin ⇄ kirill.
// slug.mjs bilan bitta oila. Hamma loyiha shu yerdan oladi — oʻz nusxasi yozilmaydi (RX, Manbaa, NomLab, RS, FoxOS).
//
//   import { yangiga, eskiga, kirillga, ogir, ogirHtml } from 'foxui/yozuv';
//   yangiga("Oʻzbekiston — shahar")   // "Özbekiston — şahar"     (eski lotin → yangi; bir martalik koʻchirish uchun)
//   eskiga('Özbekiston — şahar')      // "Oʻzbekiston — shahar"   (yangi → eski lotin; oʻquvchi tugmasi)
//   kirillga('Özbekiston — şahar')    // "Ўзбекистон — шаҳар"     (yangi → kirill; oʻquvchi tugmasi)
//   ogirHtml(html, kirillga)          // HTML/markdown’da faqat matn: teg, atribut, code/pre, [translate=no] tegilmaydi
//   kirilldan('маъно Қуръон')         // "ma'no Qur'on"          (kirill → yangi, 1995 imlo; tutuq — ')
//
// Tutuq (Qaror 22.10 #11) — chiqishda har doim oddiy '. Ikki rejim (Oqil, 22.10):
//   yangiga(eski)                         — ESKI matn: ' ’ ʼ ‘ ` o/g dan keyin oʻ/gʻ deb oʻqiladi (O'zbekiston → Özbekiston).
//                                           Eski matnda oddiy ' bilan yozilgan «Bio'ni» → «Biöni» — tabiiy noaniqlik, qoldir bilan.
//   yangiga(yangi, { apostrof: 'tutuq' }) — matn ALLAQACHON yangi alifboda (tutuqni bir xillashtirish, qayta oʻtkazish, sayt qatlami):
//                                           ' ’ ʼ har doim tutuq (Bio'ni, Landing'da qoladi); eski oʻ/gʻ faqat ʻ ‘ bilan taniladi.
//   Yangi alifbodagi matnni standart rejimda qayta oʻtkazmang.
//
// Tegilmaydi (har uch yoʻnalishda): `kod` va ```blok```, URL, e-mail, @username, {{…}}, [[…]], raqamli yoki aralash
// soʻz (h1, 2xl), CamelCase (FoxUI, ChatGPT), fx-/data-/aria-/-- bilan boshlanadigan nom, brend va inglizcha soʻzlar
// (CHET roʻyxati + belgilar: w, ch’siz c, th, ph, ck, ee, oo, ea, ou). Kirilga yangi alifbodagi matn beriladi —
// eski matn avval yangiga() dan oʻtadi (yangi matnni yangiga() dan qayta oʻtkazmang: «Ishoq» → «Işoq» boʻladi).
//
// MAʼLUM CHEGARA — qoldir loyiha masʼuliyati (Oqil, 22.10): chet soʻz belgilar (w, ch’siz c, th, ph, ck, ee, oo, ea, ou, tech, sch+harf,
// -ship, -ed) va CHET roʻyxati bilan aniqlanadi; 20 ming soʻzli inglizcha lugʻatdagi sh/ch’li soʻzlarning ~45 % i (she, march, machine…)
// belgisiz — oʻgiriladi. Oʻzbekcha matnda kam uchraydi; loyihaning oʻz chet soʻzlari, brend va odam ismlari — { qoldir: [...] } bilan.
// Köln, française, Aşgabat kabi oʻzbek harflaridan iborat chet nomlar ham faqat qoldir bilan himoyalanadi.

const APOS = 'ʻ‘\'’`'; // oʻ/gʻ belgisi sifatida yoziladiganlar (ʼ U+02BC — tutuq, unga tegilmaydi)
const UNLI = 'aeiouöAEIOUÖ';

// Brendlar va inglizcha soʻzlar — oʻgirilmaydi (kichik harfda; oxiriga oʻzbekcha qoʻshimcha qoʻshilsa ham)
const CHET = new Set([
  'foxui', 'foxos', 'redfox', 'webfox', 'nomlab', 'manbaa', 'figma', 'telegram', 'google', 'apple', 'microsoft', 'stripe',
  'duolingo', 'tesla', 'spotify', 'airbnb', 'linear', 'uzum', 'github', 'gitlab', 'discord', 'notion', 'mobbin', 'dribbble',
  'hostinger', 'cloudflare', 'docker', 'supabase', 'postgres', 'vercel', 'shopify', 'chatgpt', 'chrome', 'chromium', 'safari',
  'firefox', 'shadcn', 'tailwind', 'astro', 'react', 'vue', 'svelte', 'node', 'npm', 'claude', 'anthropic', 'openai', 'gemini',
  'push', 'hash', 'flash', 'fresh', 'shell', 'shop', 'sheet', 'shift', 'share', 'shape', 'sharp', 'shortcut', 'shot', 'screenshot',
  'chip', 'chips', 'chevron', 'chart', 'chunk', 'child', 'chain', 'change', 'charset', 'checkbox', 'switch', 'touch',
  'search', 'dashboard', 'smash', 'dish', 'fish', 'english', 'publish', 'refresh', 'splash', 'branch', 'match', 'batch',
  'research', 'tech', 'technology', 'tashkent', 'cache', 'prefetch', 'check', 'dash', 'chosen', 'school', 'which', 'much', 'such', 'each',
  'ship', 'short', 'wish', 'crash', 'cash', 'sch', 'shopping', 'fashion', 'chance', 'chef', 'coach', 'champion', 'archive',
  'speech', 'punch', 'lunch', 'bench', 'reach', 'teach', 'finish', 'publisher', 'brush', 'achievement', 'anchor', 'attach',
  'sha', 'ssh', 'chmod', 'chown', 'schema', 'charge', 'attachment', 'changelog', 'channel', 'chapter', 'chart', 'launch', 'launcher', 'merchant', 'mesh', 'rich', 'schedule', 'shine',
  'shiny', 'shorts', 'shrink', 'snapshot', 'shimmer', 'chev', 'shortcuts', 'oklch', 'lch', 'html', 'fetch', 'patch', 'sketch', 'catch', 'stretch', 'chill', 'cherry', 'choose', 'shadow', 'show', 'showcase', 'chatbot',
]);
const QOSHIMCHA = /^(lar|ler|ni|ning|ga|ka|qa|da|dan|gacha|dek|i|si|imiz|ingiz|lari|larni|larga|larda|lardan|laring|dagi|cha|day|siz|li)+$/;
const CHET_BELGI = /w|c(?!h)|th|ph|ck|ee|oo|ea|ou|tech|sch(?![aio])\p{L}|sch$|ship$|\p{L}{5}ed$/iu; // -ship, -ed: membership, established (Oqil sinovi); chr, tch yoʻq — «kichraytirish», «raqobatchi» // sch+harf — scheme, schedule, school (Nozim) // tech — fintech, edtech, agrotech (RX, 22.10)
const CHET_BOSH = /^(research|tech|brand|shop(ping|s|ify)?$|fresh|chat(gpt|bot))/; // shop — faqat butun soʻz: «Shopur», «Shopen» oʻzbekcha // Brandability, Technologies, Shopping…
// Apostrofdan oldingi chet negiz: «portfolio'dagi», «logo'si», «video’lar» — oʻ emas (NomLab, 22.10)
const CHET_NEGIZ = /(logo|portfolio|video|foto|photo|radio|studio|demo|promo|audio|info|kino|metro|euro|pro|avto|auto|blog|bling|ing|hero|flag|tag|bug|log|plug|drag|hashtag|catalog|config)$/i;
const KOD_BOSH = /^(fx|data|aria|js|css|ld|ix|az|crm)$/i;

// Himoyalangan bolaklar: kod, URL, e-mail, @username, {{…}}, [[…]]
const HIMOYA = /```[\s\S]*?```|`[^`\n]*`|\b(?:https?:\/\/|www\.)[^\s<>"')\]]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?<![\w.])@[\w.]+|\{\{[\s\S]*?\}\}|\[\[[\s\S]*?\]\]|\b[\w-]+(?:\.[\w-]+)*\.(?:uz|com|ru|net|org|ai|io|dev|app|png|jpe?g|webp|svg|pdf|mjs|js|css|json|md|html)\b[^\s<>"')\]]*|\b(?:font(?:-family)?|font-[a-z-]+|color|background(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|padding(?:-[a-z-]+)?|border(?:-[a-z-]+)?|display|(?:min-|max-)?(?:width|height|inline-size|block-size)|grid(?:-[a-z-]+)?|flex(?:-[a-z-]+)?|gap|position|inset|top|left|right|bottom|transform|transition|animation|opacity|z-index|line-height|letter-spacing|text-[a-z-]+|content|cursor|outline|box-shadow|overflow)\s*:[^;"<>}]*;?/gi;
// Soʻz: harflar (+ ichidagi apostrof), defis bilan qismlar
const SOZ = /[\p{L}\p{M}\d_ʻʼ‘’'`]+(?:-[\p{L}\p{M}\d_ʻʼ‘’'`]+)*/gu;

function bolakla(s, fn, ibora) {
  let out = '', i = 0;
  for (const m of s.matchAll(ibora || HIMOYA)) {
    // [[havola|taxallus]] — havola tegilmaydi, taxallus koʻrinadigan matn (Obsidian, Manbaa [[m:ID|yozuv]] — Olim)
    const t = m[0], j = t.startsWith('[[') ? t.indexOf('|') : -1;
    out += fn(s.slice(i, m.index)) + (j > 0 ? t.slice(0, j + 1) + fn(t.slice(j + 1, -2)) + ']]' : t); i = m.index + t.length;
  }
  return out + fn(s.slice(i));
}

const yalang = q => q.replace(new RegExp(`[${APOS}ʼ]`, 'g'), '').toLowerCase();
// Qisqartma boshi: 2–4 harf, kamida 2 bosh harf, ʻ siz; qolgani — boʻsh yoki oʻzbekcha qoʻshimcha. Qaytaradi: qisqartma uzunligi yoki 0.
// AQSh, AQShda, AQSHdagi, MChJga, CRMdan (Guli qoidasi, Olim, Oqil 22.10): qisqartma oʻgirilmaydi, qoʻshimcha odatdagidek oʻgiriladi.
function qisqartma(x) {
  if (/[ʻ‘'’`öğÖĞ]/.test(x)) return 0; // ʻ yoki undan kelgan Ö/Ğ — oʻzbekcha (OʻIH ⇄ ÖIH, Olim)
  for (let k = Math.min(4, x.length); k >= 2; k--) {
    const p = x.slice(0, k), r = x.slice(k);
    if ((p.match(/\p{Lu}/gu) || []).length >= 2 && (r === '' || (r === r.toLowerCase() && QOSHIMCHA.test(r.replace(/[ʻ‘'’`]/g, '').replace(/[şçöğ]/g, c => ({ ş: 'sh', ç: 'ch', ö: 'o', ğ: 'g' }[c])))))) return k;
  }
  return 0;
}
// Belgiga tushadigan oʻzbekcha negizlar (Olim, Manbaa bazasi): «inshoot» (oo), «shved» (-ed)
const OZBEK_NEGIZ = /^(inshoot|shved|shveysar|shvetsiya|ideal|transch)/; // + ideallashtirilgan (ea), transchegaraviy (sch)
function chetmi(qism, qoldir) {
  // CamelCase — chet (FoxUI, ChatGPT); ʻ bor soʻz esa oʻzbekcha qisqartma (OʻzME → ÖzME, Olim)
  if (/\d|_/.test(qism) || (/\p{Ll}\p{Lu}/u.test(qism) && !/[ʻ‘öğÖĞ]/.test(qism))) return true; // h1, 2xl, md5; ÖzME — oʻzbekcha
  // qisqartma: 4 harfgacha, kamida 2 bosh harf (SSH, CRM, AQSH, AQSh, MChJ — Guli qoidasi bilan bir xil, Mister Fox) yoki unlisiz (HTTPS, HTML); uzunroq (SHAHAR) oʻgiriladi
  if (/^\p{Lu}{2,}$/u.test(qism) && !/[AEIOUÖ]/.test(qism)) return true; // unlisiz: HTTPS, HTML
  const y = yalang(qism);
  if (OZBEK_NEGIZ.test(y.replace(/[şçöğ]/g, c => ({ ş: 'sh', ç: 'ch', ö: 'o', ğ: 'g' }[c])))) return false; // inşoot (eskiga) ham
  const yb = qism.toLowerCase().replace(/[og][ʻ‘'’`]/g, '·').replace(/[ʻʼ‘’'`]/g, ''); // oʻ/gʻ — bitta harf, belgi hosil qilmaydi
  if (CHET_BELGI.test(yb) || CHET_BOSH.test(y) || qoldir?.has(y)) return true;
  if (qoldir) for (const q of qoldir) if (y.startsWith(q) && QOSHIMCHA.test(y.slice(q.length))) return true; // «Ergashevga», «Dilshodning»
  // bir harfli qoʻshimcha faqat apostrof bilan: «chip’i» — chet, «chunki» — oʻzbekcha (Nozim)
  for (const c of CHET) if (y === c || (y.startsWith(c) && ((QOSHIMCHA.test(y.slice(c.length)) && (y.length - c.length > 1 || qism.length > y.length)) || /^(s|es|d|ed|ing|er|ers)$/.test(y.slice(c.length))))) return true;
  return false;
}
// Soʻz kod boʻlagimi: oldida - . # \\ : = (--fx-…, .klass, #id), ortida ( yoki .harf yoki = (fn(), fayl.mjs, kalit=)
function sozlarda(s, fn, chet = chetmi, qoldir, sozga = x => x) {
  const ib = qoldir?.ibora;
  return bolakla(s, t => t.replace(SOZ, (soz, off, all) => {
    const old = all[off - 1], keyin = all[off + soz.length];
    const initsial = old === '.' && /\p{Lu}/u.test(all[off - 2] || '') && !/[\p{L}\d]/u.test(all[off - 3] || '') && /^\p{Lu}/u.test(soz); // B.Toʻxliyev (Olim)
    if (old && /[.#\\:=]/.test(old) && !initsial) return soz;
    if (old === '-' && /[\p{L}_-]/u.test(all[off - 2] || '')) return soz; // --fx-…, a-b; «-yilgacha» (oldida raqam, boʻshliq yoki boshi) — matn
    if (old === '/') { // yoʻl boʻlagi (/schema/foxui.json, ${x}/admin) — tegilmaydi; «brend/toʻq/yorugʻ», «oʻqish/yozish» — matn
      const bosh = all.lastIndexOf(' ', off) + 1, ox = all.indexOf(' ', off), bol = all.slice(bosh, ox < 0 ? undefined : ox);
      if (/^\.{0,2}\/|\$\{|\u0000|\.[a-z]{2,4}\b/.test(bol)) return soz;
    } // /schema/foxui.json — yoʻl boʻlagi («oʻqish/yozish» — yoʻq)
    if (keyin === '(' || keyin === '=' || (keyin === '.' && /\p{L}/u.test(all[off + soz.length + 1] || ''))) return soz;
    if (/^[sScC][hH]$/.test(soz) && keyin !== '.') return soz; // «sh», «ch» — harf haqida gap; «Sh. Rashidov» — ism bosh harfi, oʻgiriladi
    const q = soz.split('-');
    if (q.length > 1 && KOD_BOSH.test(q[0])) return soz; // fx-chip, data-state
    if (q.length > 1 && q.some(x => /^\d+$/.test(x)) && q.some(x => /^\p{Lu}{2,5}$/u.test(x))) return soz; // SHA-256, UTF-8, ISO-8601 — texnik nom
    return q.map(x => { const k = qisqartma(x); if (k) { const r = x.slice(k); return sozga(x.slice(0, k) + (r && !chet(r, qoldir?.soz) ? fn(r) : r)); } return sozga(chet(x, qoldir?.soz) ? x : fn(x)); }).join('-');
  }), ib);
}
// Yangi alifbodan oʻgirishda (eskiga, kirillga) chet soʻz: oʻzbek alifbosida yoʻq harf (Türkçe, Bremen’dagi é…) yoki yangi harf bilan
// birga sh/ch (Österreich — yangi alifboda sh/ch yozilmaydi). Köln, française, Aşgabat — ajratib boʻlmaydi: loyiha qoldir bilan beradi (Olim, 22.10)
const CHET_HARF = /[üäéèêëıñßåøæàáâãíìîïóòôõúùûœ]/i;
const chetY = (q, qoldir) => chetmi(q, qoldir) || CHET_HARF.test(q) || (/[şçöğ]/i.test(q) && /sh|ch/i.test(q));
const chetK = (q, qoldir) => chetY(q, qoldir) || (/^\p{Lu}{2,5}$/u.test(q) && !/[ÖĞŞÇ]/.test(q));

// qoldir — loyihaning oʻz brend/mijoz nomlari (masalan RX: mijoz nomlari), kichik harfda solishtiriladi
// Bir soʻzli nom — soʻz darajasida; koʻp soʻzli («Toshkent shahar hokimligi») — butun ibora mos kelsa tegilmaydi, boshqa joydagi «shahar» oʻgiriladi (RX, 22.10)
const QKESH = new WeakMap(); // bir xil qoldir massivi — regex bir marta quriladi
const kichik = q => {
  if (!q) return undefined;
  if (typeof q === 'object' && QKESH.has(q)) return QKESH.get(q);
  const r = kichik0(q); if (typeof q === 'object') QKESH.set(q, r); return r;
};
const kichik0 = q => {
  const all = [...q].map(String), kop = all.filter(x => /\s/.test(x.trim()));
  const esc = x => x.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return { soz: new Set(all.filter(x => !/\s/.test(x.trim())).map(yalang)),
    ibora: kop.length ? new RegExp(`${HIMOYA.source}|(?<![\\p{L}])(?:${kop.map(esc).join('|')})(?![\\p{L}])`, 'giu') : undefined };
};
const katta = s => s === s.toUpperCase() && s !== s.toLowerCase();
const harfKatta = (soz, i) => { const c = soz[i]; return c && c !== c.toLowerCase(); };

// ---------- eski lotin → yangi ----------
function yangiSoz(soz) {
  if (/[şçöğŞÇÖĞ]/.test(soz)) return soz; // allaqachon yangi
  const hammaKatta = katta(soz.replace(new RegExp(`[${APOS}ʼ]`, 'g'), '')) && soz.length > 1;
  return soz
    // ’ yoki ' dan keyin faqat qoʻshimcha va oʻzak 4+ harf — ajratgich («hero’da», «logo'lar»), oʻ emas; «tog’da» — ğ
    .replace(new RegExp(`([oOgG])([${APOS}])`, 'g'), (m, h, a, i, w) => ((a === '’' || a === "'") && (((h === 'o' || h === 'O') && !/^\p{L}/u.test(w.slice(i + 2))) || CHET_NEGIZ.test(w.slice(0, i + 1)) || (/^\p{Lu}{2,}$/u.test(w.slice(0, i + 1)) && /^\p{Ll}/u.test(w.slice(i + 2))) || ((h === 'o' || h === 'O') && i >= 3 && QOSHIMCHA.test(w.slice(i + 2).toLowerCase()))) ? m : { o: 'ö', O: 'Ö', g: 'ğ', G: 'Ğ' }[h]))
    .replace(/[sScC][hH]/g, d => { const b = d[0].toLowerCase() === 's' ? 'ş' : 'ç'; return d[0] === d[0].toUpperCase() || hammaKatta ? b.toUpperCase() : b; });
}
// tutuq — oddiy ' (Qaror 22.10 #11): soʻz ichida ikki harf orasidagi ʼ ’ ‘ ʻ ` → ' (maʼno → ma'no, CSS’da → CSS'da)
// o/g dan keyingi ʻ ‘ — oʻ/gʻ belgisi (oʻgirilmagan ism yoki chet soʻzda qoladi: Ulugʻbek), tutuq emas
const TUTUQ = x => x.replace(/(?<=\p{L})[ʼ’`](?=\p{L})|(?<=[^\P{L}oOgG])[ʻ‘](?=\p{L})/gu, "'");
// kirishda ʼ ham boshqa apostroflar kabi: oʻ/gʻ yoki tutuq ekanini yangiSoz bir xil qoida bilan hal qiladi (Oʼzbekiston → Özbekiston)
const yangiSozT = x => yangiSoz(x.replace(/(?<=\p{L})ʼ(?=\p{L})/gu, "'"));
// apostrof: 'tutuq' — matn allaqachon yangi alifboda (oʻ/gʻ faqat ʻ yoki ‘ bilan yozilgan qoldiq): ' ’ ʼ — har doim tutuq (Bio'ni, Landing'da)
const yangiSozQ = x => yangiSoz(x.replace(/(?<=\p{L})['’ʼ](?=\p{L})/gu, '\uE000')).replace(/\uE000/g, "'");
const yangiga = (s, { qoldir, apostrof } = {}) => sozlarda(String(s ?? ''), apostrof === 'tutuq' ? yangiSozQ : yangiSozT, chetmi, kichik(qoldir), TUTUQ);

// ---------- yangi → eski lotin ----------
function eskiSoz(soz) {
  const hammaKatta = soz.length > 1 && katta(soz);
  return soz.replace(/[öÖğĞşŞçÇ]/g, (c, i) => {
    const k = c !== c.toLowerCase(), b = { ö: 'o', ğ: 'g', ş: 's', ç: 'c' }[c.toLowerCase()];
    if (b === 'o' || b === 'g') return (k ? b.toUpperCase() : b) + 'ʻ';
    const ikkinchi = k && harfKatta(soz, i + 1) ? 'H' : 'h'; // ŞAHAR → SHAHAR, AQŞ → AQSh
    return (k ? b.toUpperCase() : b) + ikkinchi;
  });
}
// eskiga: ʻ faqat oʻ/gʻ belgisi; tutuq ʼ har doim ', ’ ‘ ` — o/g dan boshqa harfdan keyin ' (Qaror 22.10 #11)
const TUTUQ_ESKI = x => x.replace(/(?<=\p{L})ʼ(?=\p{L})|(?<=[^\P{L}oOgG])[’‘`](?=\p{L})/gu, "'");
const eskiga = (s, { qoldir } = {}) => sozlarda(String(s ?? ''), eskiSoz, chetY, kichik(qoldir), TUTUQ_ESKI);

// ---------- yangi → kirill ----------
const K = { a: 'а', b: 'б', d: 'д', f: 'ф', g: 'г', ğ: 'ғ', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', ö: 'ў',
  p: 'п', q: 'қ', r: 'р', s: 'с', ş: 'ш', t: 'т', u: 'у', v: 'в', x: 'х', y: 'й', z: 'з', ç: 'ч' };
const KIRILL_SOZ = { // butun soʻz istisnolari (yangi alifboda → kirill): ь va ц
  yanvar: 'январь', fevral: 'февраль', aprel: 'апрель', iyun: 'июнь', iyul: 'июль', sentyabr: 'сентябрь', oktyabr: 'октябрь',
  noyabr: 'ноябрь', dekabr: 'декабрь', funksiya: 'функция', aksiya: 'акция', seksiya: 'секция', litsenziya: 'лицензия',
  sirk: 'цирк', sement: 'цемент', sentr: 'центр', konsert: 'концерт', ofitsiant: 'официант', medal: 'медаль', model: 'модель',
  pochta: 'почта', kompyuter: 'компьютер', tekst: 'текст',
};
function kirillSoz(soz) {
  const asl = soz.toLowerCase(), hammaKatta = soz.length > 1 && katta(soz), bosh = harfKatta(soz, 0);
  let k = KIRILL_SOZ[asl];
  if (!k) {
    k = '';
    for (let i = 0; i < asl.length; i++) {
      const c = asl[i], n = asl[i + 1], p = asl[i - 1];
      if (c === 'y' && n && 'eoua'.includes(n)) { k += { e: 'е', o: 'ё', u: 'ю', a: 'я' }[n]; i++; continue; }
      if (c === 't' && asl.startsWith('tsiya', i)) { k += 'ция'; i += 4; continue; }
      if (c === 'e') { k += !p || UNLI.includes(p) ? 'э' : 'е'; continue; }
      if ('ʼ\'’'.includes(c) && p && n) { if (!(p === 's' && n === 'h')) k += 'ъ'; continue; } // Isʼhoq → Исҳоқ (с+ҳ kirillda adashmaydi)
      k += K[c] ?? c;
    }
  }
  if (hammaKatta) return k.toUpperCase();
  return bosh ? k[0].toUpperCase() + k.slice(1) : k;
}
const kirillga = (s, { qoldir } = {}) => sozlarda(String(s ?? ''), kirillSoz, chetK, kichik(qoldir));

// ---------- oʻzbek kirill → yangi alifbo (1995 imlo qoidasi; Mister Fox, OʻzME importi 22.10) ----------
// е — soʻz boshida, unlidan, ъ/ь dan keyin ye; ц — unlidan keyin ts, boshqa joyda s; ъ — е/ё/ю/я oldida tushadi (объект → obyekt),
// boshqa joyda tutuq ' (маъно → ma'no, Qaror #11); ь tushadi. Katta harf soʻz boʻyicha. Lotin, raqam, tinish belgisi tegilmaydi.
const KL = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p',
  р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ч: 'ç', ш: 'ş', щ: 'ş', ы: 'i', э: 'e', ё: 'yo', ю: 'yu', я: 'ya', ў: 'ö', қ: 'q',
  ғ: 'ğ', ҳ: 'h', ь: '' };
const K_UNLI = 'аеёиоуўэюяы';
function kirSoz(w) {
  const l = w.toLowerCase(), katta = i => w[i] !== l[i]; let o = '';
  for (let i = 0; i < l.length; i++) {
    const c = l[i], p = l[i - 1], n = l[i + 1];
    let r;
    if (c === 'е') r = !p || K_UNLI.includes(p) || p === 'ъ' || p === 'ь' ? 'ye' : 'e';
    else if (c === 'ц') r = p && K_UNLI.includes(p) ? 'ts' : 's';
    else if (c === 'ъ') r = n && 'еёюя'.includes(n) ? '' : "'"; // tutuq — oddiy ' (Qaror #11)
    else r = KL[c] ?? c;
    // katta-kichik harf harfma-harf (ЎзМЭ → ÖzME, ТошДУ → ToşDU); ikki harfli natijada ikkinchisi qoʻshni harfga qarab (Ёз → Yoz, ЁЗУВ → YOZUV)
    if (r && katta(i)) { const qoshni = i + 1 < l.length ? katta(i + 1) : i > 0 && katta(i - 1); r = r[0].toUpperCase() + (qoshni ? r.slice(1).toUpperCase() : r.slice(1)); }
    o += r;
  }
  return o;
}
/** Oʻzbek kirill → yangi alifbo. Kirill boʻlmagan matn oʻzgarmaydi. */
// apostrof faqat ikki kirill harfi orasida ъ (маъно / ма’но); soʻz ortidagi yopuvchi qoʻshtirnoq (‘Тошкент’) — tinish belgisi. Qator boʻlinishi oʻzgarmaydi.
const kirilldan = s => String(s ?? '').replace(/[\p{Script=Cyrillic}](?:[\p{Script=Cyrillic}]|['’ʼ](?=\p{Script=Cyrillic}))*/gu, w => kirSoz(w.replace(/['’ʼ]/g, 'ъ')));

/** yozuv: 'yangi' | 'eski' | 'kirill' — manba yangi alifboda */
const ogir = (s, yozuv, o) => (yozuv === 'eski' ? eskiga(s, o) : yozuv === 'kirill' ? kirillga(s, o) : String(s ?? ''));

// ---------- JSON: faqat koʻrinadigan kalitlar ----------
// Sahifaga JS orqali chiqadigan maʼlumot (data-* JSON, application/json, ld+json) — id, raqam, kalit nomi tegilmaydi (Oqil, Olim korsat(), 22.10)
const KORINADI = ['label', 'title', 'name', 'description', 'text', 'headline', 'alternateName', 'caption', 'summary', 'hint', 'placeholder',
  'alt', 'note', 'question', 'answer', '$description', 'nom', 'izoh', 'matn', 'sarlavha', 'tavsif', 'yorliq', 'savol', 'javob', 'manba_nom', 'eslatma'];
function ogirObj(v, fn, { kalitlar = KORINADI } = {}, k) {
  if (typeof v === 'string') return k !== undefined && kalitlar.includes(k) ? fn(v) : v;
  if (Array.isArray(v)) return v.map(x => ogirObj(x, fn, { kalitlar }, k)); // ichma-ich massiv kalit nomini saqlaydi
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([kk, x]) => [kk, ogirObj(x, fn, { kalitlar }, kk)]));
  return v;
}
const qayta = (s, fn, o, esc) => { try { const j = JSON.parse(esc ? s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&') : s); const r = JSON.stringify(ogirObj(j, fn, o)); return esc ? r.replace(/&/g, '&amp;').replace(/"/g, '&quot;') : r.replace(/<\//g, '<\\/'); } catch { return s; } };

// ---------- HTML/markdown: faqat matn tugunlari ----------
// <template> va <noscript> ichidagi matn ham koʻrinadi (JS nusxalaydi / JS’siz) — oʻgiriladi; textarea va input qiymati — foydalanuvchi yoki baza maʼlumoti, tegilmaydi
const TEGMA = new Set(['code', 'pre', 'kbd', 'samp', 'script', 'style', 'textarea', 'svg', 'math']);
const META = /^<meta\s[^>]*(?:name|property)=["'](?:description|og:title|og:description|twitter:title|twitter:description)["']/i;
// matndagi apostrof entity’lari («bo&#39;lim») — oʻ/gʻ ni koʻrish uchun belgiga ochiladi (matnda xavfsiz)
const ENT = { '#39': "'", '#x27': "'", apos: "'", rsquo: '’', lsquo: '‘', '#8217': '’', '#8216': '‘', '#699': 'ʻ', '#x2bb': 'ʻ' };
const ochEnt = s => s.replace(/&(#39|#x27|apos|rsquo|lsquo|#8217|#8216|#699|#x2bb);/gi, (m, k) => ENT[k.toLowerCase()] ?? m);
// koʻrinadigan matn atributlari (xulqlar data-label-*, data-unit kabi matnni sahifaga chiqaradi)
const ATR = /\s(alt|title|label|aria-label|aria-description|aria-valuetext|aria-roledescription|placeholder|data-tooltip|data-greeting|data-on|data-off|data-label[\w-]*|data-[\w-]*(?:label|matn|text|title|caption|hint|placeholder|empty|nom|unit))=("([^"]*)"|'([^']*)')/g;
/** HTML (yoki HTML aralash markdown) da faqat matnni oʻgiradi: teglar, atributlar (alt, title, aria-label, placeholder’dan tashqari),
 *  code/pre/kbd/samp/script/style, translate="no", data-yozuv-skip va data-yozuv-manba="eski" ichi tegilmaydi. */
function ogirHtml(html, fn, { json = false, kalitlar } = {}) {
  let out = '', i = 0; const stek = []; let jsonTeg = false;
  // teg oxiri — qoʻshtirnoq ichidagi > hisobga olinmaydi (onclick="… b => {…}" — avval teg shu yerda uzilib, JS matn deb oʻgirilardi;
  // 'kb-av-img' → 'kb-av-imğ', qochirish qoʻriqchisi topdi, 22.10). (?=(…))\2 — atomik, orqaga qaytish portlamaydi
  const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z][\w-]*)\b(?:(?=(=\s*"[^"]*"|=\s*'[^']*'|[^>]))\2)*>/g;
  const yopiq = () => stek.length > 0;
  for (const m of String(html ?? '').matchAll(re)) {
    const matn = html.slice(i, m.index);
    out += jsonTeg ? qayta(matn, fn, { kalitlar }) : yopiq() ? matn : fn(ochEnt(matn));
    jsonTeg = false;
    let teg = m[0];
    const nom = m[1]?.toLowerCase();
    if (nom && !teg.startsWith('</')) {
      // data-yozuv-manba="eski" — asl manba matni (masalan, koʻchirilgan ensiklopediya): serverda tegilmaydi, oʻquvchi tugmasi brauzerda oʻgiradi
      const skip = TEGMA.has(nom) || /\stranslate=["']?no\b/i.test(teg) || /\sdata-yozuv-(skip\b|manba=["']?eski)/i.test(teg);
      // textarea: qiymati — foydalanuvchiniki (tegilmaydi), lekin placeholder/title/aria-label koʻrinadi — oʻgiriladi (Manbaa, 22.10)
      if (!yopiq() && (!skip || nom === 'textarea')) teg = teg.replace(ATR, (a, n, _q, d, s) => ` ${n}=${d !== undefined ? `"${fn(ochEnt(d))}"` : `'${fn(ochEnt(s)).replace(/'/g, '&#39;')}'`}`);
      // json: true — <script type="application/(ld+)json"> va {…}/[…] qiymatli data-* atributlarda koʻrinadigan kalitlar
      if (json && !yopiq() && nom === 'script' && /\stype=["']?application\/(ld\+)?json/i.test(teg)) jsonTeg = true;
      if (json && !yopiq() && !skip) teg = teg.replace(/(\sdata-[\w-]+=)"([[{][^"]*)"/g, (a, n, v) => `${n}"${qayta(v, fn, { kalitlar }, true)}"`)
        .replace(/(\sdata-[\w-]+=)'([[{][^']*)'/g, (a, n, v) => `${n}'${qayta(v, fn, { kalitlar }).replace(/'/g, '&#39;')}'`);
      if (!yopiq() && nom === 'meta' && META.test(teg)) teg = teg.replace(/\scontent="([^"]*)"/i, (a, v) => ` content="${fn(ochEnt(v))}"`);
      if (!/\/>$/.test(teg) && !/^(br|hr|img|input|meta|link|wbr|source|col|area|base|embed|param|track)$/.test(nom)) {
        if (skip || yopiq()) stek.push(nom);
      }
    } else if (nom && stek.length && stek[stek.length - 1] === nom) stek.pop();
    out += teg; i = m.index + m[0].length;
  }
  const qolgan = String(html ?? '').slice(i);
  return out + (yopiq() ? qolgan : fn(ochEnt(qolgan)));
}

return { CHET, QOSHIMCHA, yangiga, eskiga, kirillga, kirilldan, ogir, KORINADI, ogirObj, ogirHtml };
})();
// @lib-oxiri yozuv
export function yozuv(root) {
  const KEY = 'fx-yozuv', html = document.documentElement, L = fxYozuvLib;
  const S = (window.__fxYozuv ||= { joriy: 'yangi', asl: new WeakMap(), yoz: new WeakMap(), atr: new WeakMap(), obs: null, lang: html.getAttribute('lang') });
  const SKIP = 'code,pre,kbd,samp,script,style,textarea,svg,math,[translate="no"],[data-yozuv-skip],[contenteditable=""],[contenteditable="true"]';
  const ATRS = ['alt', 'title', 'aria-label', 'placeholder'];
  const hisob = (matn, el) => {
    const manba = el?.closest?.('[data-yozuv-manba]')?.dataset.yozuvManba;
    const m = S.joriy, s = manba === 'eski' ? (m === 'eski' ? matn : L.yangiga(matn)) : matn;
    return m === 'kirill' ? L.kirillga(s) : manba === 'eski' || m === 'yangi' ? s : L.eskiga(s);
  };
  const matnTugun = n => {
    const el = n.parentElement;
    if (!el || el.closest(SKIP) || !/\p{L}/u.test(n.data)) return;
    if (!S.asl.has(n) || S.yoz.get(n) !== n.data) S.asl.set(n, n.data); // tashqaridan oʻzgargan boʻlsa — yangi asl
    const v = hisob(S.asl.get(n), el);
    if (v !== n.data) n.data = v;
    S.yoz.set(n, n.data);
  };
  const atribut = el => {
    if (el.closest(SKIP)) return;
    let m = S.atr.get(el); if (!m) S.atr.set(el, (m = {}));
    for (const a of ATRS) {
      const cur = el.getAttribute(a); if (cur == null) continue;
      if (!m[a] || m[a][1] !== cur) m[a] = [cur, cur];
      const v = hisob(m[a][0], el);
      if (v !== cur) el.setAttribute(a, v);
      m[a][1] = v;
    }
  };
  const yur = node => {
    if (node.nodeType === 3) return matnTugun(node);
    if (node.nodeType !== 1) return;
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) matnTugun(n);
    for (const el of [node, ...node.querySelectorAll(ATRS.map(a => `[${a}]`).join(','))]) if (el.nodeType === 1 && ATRS.some(a => el.hasAttribute(a))) atribut(el);
  };
  const qol = v => {
    S.joriy = ['yangi', 'eski', 'kirill'].includes(v) ? v : 'yangi';
    html.dataset.fxYozuv = S.joriy;
    if (S.joriy === 'kirill') html.setAttribute('lang', 'uz-Cyrl'); else if (S.lang) html.setAttribute('lang', S.lang);
    const kerak = S.joriy !== 'yangi' || document.querySelector('[data-yozuv-manba]');
    if (kerak || S.obs) { yur(document.body); if (document.title) { S.sarlavha ??= document.title; document.title = hisob(S.sarlavha, null); } }
    // ClientRouter body'ni almaştiradi (05.11 #14): kuzatuvçi eski body'da qolmasin — joriy body'ga qayta ulanadi
    if (S.obs && S.obsBody !== document.body) { S.obs.disconnect(); S.obs = null; }
    if (kerak && !S.obs) {
      S.obsBody = document.body;
      S.obs = new MutationObserver(rs => { for (const r of rs) r.type === 'childList' ? r.addedNodes.forEach(yur) : r.type === 'characterData' ? matnTugun(r.target) : atribut(r.target); });
      S.obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRS }); // swap-ok: bitta kuzatuvçi (S.obs), body almaşsa qayta ulanadi
    }
    for (const sw of document.querySelectorAll('[data-fx-yozuv]')) for (const b of sw.querySelectorAll('[data-value]')) b.setAttribute('aria-pressed', String(b.dataset.value === S.joriy));
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-value]'); if (!b || !root.contains(b)) return;
    try { localStorage.setItem(KEY, b.dataset.value); } catch {}
    qol(b.dataset.value);
    document.dispatchEvent(new CustomEvent('fx-yozuv', { detail: S.joriy }));
  });
  let saved = null; try { saved = localStorage.getItem(KEY); } catch {}
  qol(saved || S.joriy);
  // sahifa almaşuvi (Astro ClientRouter): <html> atributlari va sarlavha yangi sahifadan keladi, almaşgiç transition:persist bölsa
  // init qayta yurmaydi — tanlangan yozuv yangi body va sarlavhaga bir marta (hujjatga bitta tinglovçi) qayta qöllanadi
  if (!S.swap) { S.swap = true; document.addEventListener('astro:after-swap', () => { S.sarlavha = null; S.lang = html.getAttribute('lang') || S.lang; qol(S.joriy); }); } // swap-ok: bir marta (S.swap)
}

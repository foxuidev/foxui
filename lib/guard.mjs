// Qo'riqchi (Guard) — CSS va o'zbekcha matnni qoidalarga solishtiradi.
// Bitta kod uch joyda ishlaydi: repo build'i (scripts/check.mjs), mijoz loyihasi (`npx foxui check`)
// va MCP `validate_snippet`. Qoida matnlari rules.json'dan keladi (WDS qoidalar kitobi bilan sinxron).

import { QOSHIMCHA } from './yozuv.mjs';
const stripComments = css => css.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));

// var(...) ichini (ichma-ich bo'lsa ham) olib tashlaydi — qolgan qismda xom qiymat qidiriladi
function withoutVars(value) {
  let prev;
  do { prev = value; value = value.replace(/var\([^()]*\)/g, 'V'); } while (value !== prev);
  return value;
}

const RAW_COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/;
// nol (0, 0px) ruxsat — formulalarda max(0px, …) uchun
const RAW_LENGTH = /(?<![\w.-])(?=[\d.]*[1-9])(?:\d*\.)?\d+(?:px|rem|em|%)/;
const RAW_SPACE = /(?<![\w-])(?:\d*\.)?[1-9]\d*(?:px|rem|em)/;
const RAW_TIME = /(?<![\w-])(?:\d*\.)?\d+m?s\b/;

// FX-BP-01 (Ustoz 24.10): ekran eni faqat oyna sinflaridan (--fx-bp-*): telefon < 600 ≤ planşet < 840 ≤ kompyuter (1200, 1600 — keng ekran).
// @media içida var() işlamaydi — qiymat aynan şu röyxatdan; container query (@container) komponentning öz eni, tekşirilmaydi.
// 1888 — bp.dock (21.11): faqat fx-shell data-layout="markaz" yaqinlaşuvçi menyusi (tokens/core bp.dock izohi)
const BP_OK = new Set(['600', '840', '1200', '1600', '1888', '599.98', '839.98', '1199.98', '1599.98', '1887.98']);
// media so'rovi matnidan birinçi notöğri çegarani qaytaradi (CSS @media va JS matchMedia uçun bitta tekşiruv)
export const bpXato = q => {
  for (const m of q.matchAll(/(?:(?:min|max)-width\s*:|\bwidth\s*[<>]=?)\s*([\d.]+)(px|em|rem)?/g)) if (m[2] !== 'px' || !BP_OK.has(m[1])) return m[0];
  return null;
};

const PROP_CHECKS = [
  { check: 'no-raw-radius', props: /^border(?:-(?:top|bottom)-(?:left|right)|-(?:start|end)-(?:start|end))?-radius$/, bad: v => RAW_LENGTH.test(withoutVars(v)) },
  { check: 'no-raw-shadow', props: /^box-shadow$/, bad: v => v.trim() !== 'none' && /\d/.test(withoutVars(v).replace(/\bV\b/g, '')) },
  { check: 'no-raw-space', props: /^(?:padding|margin|gap|row-gap|column-gap)(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?$/, bad: v => RAW_SPACE.test(withoutVars(v)) },
  { check: 'no-raw-duration', props: /^(?:transition|transition-duration|transition-delay|animation|animation-duration|animation-delay)$/, bad: v => RAW_TIME.test(withoutVars(v)) },
];

/**
 * @param {string} css
 * @param {{ file?: string, tokens?: Set<string>, rules?: object[], qatiy?: boolean }} opt
 *   tokens — mavjud --fx-* nomlari; berilsa, noma'lum token ham xato.
 *   qatiy — FoxUI'ning öz CSS'i: FX-BP-01 xato (bola loyihada — ogohlantiriş).
 */
export function checkCss(css, opt = {}) {
  const { file = '<css>', tokens } = opt;
  const out = [];
  const src = stripComments(css);
  const lines = src.split('\n');
  // Komponentning o'z kirish o'zgaruvchilari (masalan, --fx-progress-value: 0%) — shu faylda e'lon qilingan bo'lsa, token emas, lekin xato ham emas
  const declared = new Set([...src.matchAll(/(--fx-[a-z0-9-]+)\s*:/g)].map(m => m[1]));
  // FX-SCROLL-01 (Ustoz 29.10, 06.11 — «hamma agentda takrorlanyapti»): bola loyihada gorizontal surish faqat FoxUI öramida
  // (.fx-scrollarea data-axis="x", [data-fx-hscroll], .fx-table-scroll — çiziq faqat surilayotganda); scrollbar-width: none — taqiq.
  // FoxUI'ning öz komponentlari (qatiy) — istisno. Joriy selektor — oxirgi «{» oldidagi matn (bir qatorli va köp qatorli qoidalar)
  let sel = '';
  const HSCROLL_OK = /fx-scrollarea|data-fx-hscroll|fx-table-scroll/;
  // FX-SNAP-01 (Ustoz 22.11: «manbaa.uz dagi hamma horizontal skrol tormoz bölib qolgandi»; snap olingan Tekinmart toifalar qatori — «heç qanday
  // tösqinliksiz»): gorizontal lenta snap'siz. Snap faqat slaydda — selektor nomida carousel/gallery/galereya/slide/slayd/stories yoki qatorda
  // (yo bir qator ustida) «snap-ok: sabab» izohi; izoh asl matndan öqiladi. FoxUI'ning öz CSS'i (qatiy) — xato, bola loyihada — ogohlantiriş.
  const SNAP_OK = /carousel|karusel|gallery|galereya|slide|slayd|stories/i, asl = css.split('\n');
  lines.forEach((line, i) => {
    if (line.includes('{')) sel = line.slice(0, line.lastIndexOf('{'));
    else if (!line.includes('{') && !line.includes('}') && !line.includes(':') && line.trim().endsWith(',')) sel += line;
    if (!opt.qatiy) {
      for (const d of line.matchAll(/(?:^|[;{\s])(overflow-x|overflow-inline|overflow)\s*:\s*([^;{}]+)/g)) {
        const v = d[2].trim().split(/\s+/), x = d[1] === 'overflow' ? (v.length === 2 ? v[0] : '') : v[0];
        if (/^(auto|scroll)$/.test(x) && !HSCROLL_OK.test(sel)) out.push({ check: 'hscroll-ota', file, line: i + 1, found: `${d[1]}: ${d[2].trim()}` });
      }
      for (const d of line.matchAll(/(?:^|[;{\s])scrollbar-width\s*:\s*none\b/g)) out.push({ check: 'hscroll-ota', file, line: i + 1, found: d[0].trim().replace(/^[;{]\s*/, '') });
    }
    for (const d of line.matchAll(/(?:^|[;{\s])scroll-snap-type\s*:\s*([^;{}]+)/g)) {
      if (!/^(x|inline|both)\b/.test(d[1].trim()) || SNAP_OK.test(sel) || /snap-ok:/.test(`${asl[i] || ''} ${asl[i - 1] || ''}`)) continue;
      out.push({ check: 'snap-lenta', ogoh: !opt.qatiy, file, line: i + 1, found: `scroll-snap-type: ${d[1].trim()}` });
    }
    const bp = /@media\b/.test(line) ? bpXato(line.slice(line.indexOf('@media'))) : null;
    if (bp) out.push({ check: 'bp-only', ogoh: !opt.qatiy, file, line: i + 1, found: bp });
    // e'lon: prop: value;  (custom property e'lonlari — --_x / --fx-x — o'zi tekshirilmaydi, faqat ishlatilishi)
    const declRe = /(?:^|[;{\s])([a-z-]+)\s*:\s*([^;{}]+)/g;
    let m;
    while ((m = declRe.exec(line))) {
      const [, prop, value] = m;
      if (prop.startsWith('--')) continue;
      if (RAW_COLOR.test(withoutVars(value))) out.push({ check: 'no-raw-color', file, line: i + 1, found: `${prop}: ${value.trim()}` });
      for (const pc of PROP_CHECKS) if (pc.props.test(prop) && pc.bad(value)) out.push({ check: pc.check, file, line: i + 1, found: `${prop}: ${value.trim()}` });
    }
    if (tokens) {
      for (const t of line.matchAll(/var\(\s*(--fx-[a-z0-9-]+)/g)) {
        if (!tokens.has(t[1]) && !declared.has(t[1])) out.push({ check: 'unknown-token', file, line: i + 1, found: t[1] });
      }
    }
  });
  return withRuleText(out, opt.rules);
}

/** O'zbek lotin matni: Oʻ/Gʻ ichida noto'g'ri tutuq belgisi. */
export function checkUzText(text, opt = {}) {
  const { file = '<text>' } = opt;
  const out = [];
  text.split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/([OoGg])(['‘’])(?=[a-z])/g)) {
      // tutuq ' (Qaror 22.10 #11): undan keyin soʻz oxirigacha faqat qoʻshimcha boʻlsa — ajratgich (Landing'da, Bio'ni, CV'ga), oʻ/gʻ emas
      if (m[2] !== '‘' && QOSHIMCHA.test((/^\p{L}+/u.exec(line.slice(m.index + 2)) || [''])[0].toLowerCase())) continue;
      out.push({ check: 'uz-okina', file, line: i + 1, found: m[0] });
    }
  });
  return withRuleText(out, opt.rules);
}

/** HTML: tizim uslubisiz «yalangʻoch» <select> (brauzerning standart roʻyxati) — FX-SELECT-01. Ruxsat: fx-select yoki oʻz roʻyxatini chizadigan komponent qismi. */
const SELECT_OK = /(^|\s)(fx-select|fx-search__scope)(\s|$)/;
export function checkHtml(html, opt = {}) {
  const { file = '<html>' } = opt;
  const out = [];
  html.split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/<select\b([^>]*)>/gi)) {
      const cls = (m[1].match(/class(?:Name)?\s*=\s*\\?["'{]([^"'}]*)/) || [])[1] || '';
      if (!SELECT_OK.test(cls)) out.push({ check: 'select-native', file, line: i + 1, found: m[0].slice(0, 80) });
    }
  });
  out.push(...ichmaIchProse(html, file));
  // FX-SELECT-02 (ogohlantiriş; Ustoz 29.10: «2–5 variant — dropdown şartmi? UX nol»): 2–5 variantli bitta tanlov — select emas, körinib turgan chip/segment guruhi.
  // Faqat forma maydoni (name), ixcham bölmagan; statik HTML'dagi option'lar sanaladi (böş «Tanlang» hisobga olinmaydi); multiple va data-fx-select-ok — istisno.
  for (const m of html.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/gi)) {
    // faqat forma maydoni (name bor) va ixcham emas (data-size="sm" — jadval qatori, filtr, sahifalaş: u yerda dropdown örinli)
    if (!/\bname\s*=/.test(m[1]) || /data-size\s*=\s*["']sm/.test(m[1]) || /\b(multiple|data-fx-select-ok)\b/.test(m[1]) || /\$\{/.test(m[2])) continue;
    const n = [...m[2].matchAll(/<option\b([^>]*)>/gi)].filter(o => !/value\s*=\s*["']\s*["']/.test(o[1])).length;
    if (n >= 2 && n <= 5) out.push({ check: 'select-oz', ogoh: true, file, line: html.slice(0, m.index).split('\n').length, found: m[0].slice(0, 80) });
  }
  out.push(...prefiksMaydon(html, file));
  return withRuleText(out, opt.rules);
}

// FX-INPUT-01 (ogohlantiriş; Ustoz 30.10, Fox RX: «bunaqa xato hamma agentda takrorlanadi»): prefiksli maydon (+998, $, https://) qölda —
// tashqi öram va içki input ikkalasi ramka/fokus oladi. Ota: fx-input-group (__addon + __control) yoki telefon uçun fx-phone.
// Uşlaydi: (1) fx-input-group içida class="fx-input" (__control emas); (2) «+998» matnidan keyin 160 belgi içida FoxUI guruhisiz <input>.
function prefiksMaydon(html, file) {
  const out = [], qator = i => html.slice(0, i).split('\n').length;
  for (const m of html.matchAll(/<(label|div|span)\b[^>]*class\s*=\s*["'][^"']*(?<![\w-])fx-input-group(?![\w-])[^"']*["'][^>]*>([\s\S]{0,600}?)<\/\1>/gi))
    for (const k of m[2].matchAll(/<input\b[^>]*class\s*=\s*["'][^"']*(?<![\w-])fx-input(?![\w-])[^"']*["']/gi)) out.push({ check: 'prefiks-oz', ogoh: true, file, line: qator(m.index + m[0].indexOf(k[0])), found: k[0].slice(0, 80) });
  for (const m of html.matchAll(/>\s*\+998\s*</g)) {
    const keyin = html.slice(m.index, m.index + 160), inp = keyin.match(/<input\b[^>]*>/i);
    if (inp && !/fx-input-group__control|fx-phone__input/.test(inp[0]) && !/fx-input-group__addon|fx-phone/.test(html.slice(Math.max(0, m.index - 200), m.index + 1))) out.push({ check: 'prefiks-oz', ogoh: true, file, line: qator(m.index), found: keyin.replace(/\s+/g, ' ').slice(0, 80) });
  }
  return out;
}

// FX-PROSE-01 (ogohlantirish, build’ni toʻxtatmaydi; Oqil, 23.10): fx-prose → komponent (fx-*) → fx-prose. Tashqi matn uslubining chegarasi
// ichki prose’ni ham ushlaydi — ichki matn oddiy koʻrinadi. Teglar stek bilan oʻqiladi (class va JSX className; qoʻshtirnoq ichidagi > hisobga olinadi).
const VOIDT = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
function ichmaIchProse(html, file) {
  const out = [], stek = [];
  for (const m of html.matchAll(/<(\/?)([A-Za-z][\w.:-]*)((?:"[^"]*"|'[^']*'|\{[^{}]*\}|[^>"'{}])*?)(\/?)>/g)) {
    const [, yop, teg, atr, oz] = m, nom = teg.toLowerCase();
    if (yop) { const i = stek.map(x => x.nom).lastIndexOf(nom); if (i >= 0) stek.length = i; continue; }
    const cls = ((atr.match(/\bclass(?:Name)?\s*=\s*(?:"([^"]*)"|'([^']*)'|\{["'`]([^"'`]*))/) || []).slice(1).find(x => x != null) || '').split(/\s+/);
    const prose = cls.includes('fx-prose'), komp = !prose && cls.some(c => c.startsWith('fx-'));
    if (prose) {
      const p = stek.findIndex(x => x.prose);
      if (p >= 0 && stek.slice(p + 1).some(x => x.komp)) out.push({ check: 'nested-prose', ogoh: true, file, line: html.slice(0, m.index).split('\n').length, found: m[0].slice(0, 80) });
    }
    if (!oz && !VOIDT.has(nom)) stek.push({ nom, prose, komp });
  }
  return out;
}

// FX-SYNC-01: npx foxui sync olgan fayl qoʻlda oʻzgartirilgan yoki oʻchirilgan (drift — lib/sync.mjs lockDrift natijasi)
// FX-CHECK-02 (Oqil, Mister Fox 29.10): faylning importlari — `import … from '…'`, `import '…'`, `<link href="….css">`, `@import "….css"`.
// Qaytaradi: [{ spec, line }]; yo'lni CLI hal qiladi (dashboard sahifasi layout orqali brend CSS'ni olmasin).
export function importsOf(text) {
  const out = [], src = text.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
  const re = /\bimport\s+(?:[\w{}\s,*$]+\s+from\s+)?['"]([^'"]+)['"]|<link\b[^>]*\bhref=["']([^"']+\.s?css)(?:\?[^"']*)?["'][^>]*>|@import\s+(?:url\()?\s*['"]?([^'")\s;]+\.s?css)/g;
  for (const m of src.matchAll(re)) out.push({ spec: (m[1] || m[2] || m[3]).replace(/\?.*$/, ''), line: src.slice(0, m.index).split('\n').length });
  return out;
}

// FX-KESH-01 (Mister Fox 09.11, tezlik andozasi: Manbaa har sahifaga 494 KB CSS joylagan): dizayn tashqi xesh nomli faylda bir marta keshlanadi —
// Astro build.inlineStylesheets: 'always' hamma CSS'ni har HTML'ga tiqadi, takroriy ötişda ham qayta yuklanadi. 'auto' (standart) yoki 'never'.
// Izohdagi yozuv sanalmaydi (// va /* */ olib taşlanadi, qator raqami saqlanadi).
// Komponent fayli (.astro/.vue/.svelte/.html…) içidagi <style> bloklari — checkCss uçun (Mister Fox 09.11: redfox.uz WorksBento.astro'da
// overflow-x: auto + scrollbar-width: thin — lift körindi, FX-SCROLL-01 jim qoldi, çunki faqat .css/.scss tekşirilardi). CSS'dan taşqari
// hamma belgi böşliqqa aylanadi — qator raqami asl fayldagidek. HTML izohi içidagi <style> sanalmaydi. Bloksiz fayl — ''.
export function styleBloklari(text) {
  const s = String(text).replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ' '));
  let out = '', last = 0;
  for (const m of s.matchAll(/(<style\b[^>]*>)([\s\S]*?)<\/style\s*>/gi)) {
    const ich = m.index + m[1].length;
    out += s.slice(last, ich).replace(/[^\n]/g, ' ') + m[2]; last = ich + m[2].length;
  }
  return last ? out + s.slice(last).replace(/[^\n]/g, ' ') : '';
}

export function checkAstroConfig(text, opt = {}) {
  const { file = 'astro.config.mjs' } = opt;
  const toza = String(text).replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
  const out = [];
  for (const m of toza.matchAll(/inlineStylesheets\s*:\s*(['"`])always\1/g)) out.push({ check: 'kesh-inline', file, line: toza.slice(0, m.index).split('\n').length, found: m[0] });
  return withRuleText(out, opt.rules);
}

export function checkSync(drift, opt = {}) {
  return withRuleText(drift.map(d => ({ check: 'sync-drift', file: d.file, line: 1, found: d.why })), opt.rules);
}

// FX-TANLOV-01: foxui.json «tanlov»dagi yetim yozuvlar (project.mjs tanlovYozuvlar → ok:false); qator — kalit foxui.json'da birinçi uçragan joy
export function checkTanlov(yozuvlar, opt = {}) {
  const qator = k => { const i = (opt.text || '').split('\n').findIndex(l => k && l.includes(`"${k}"`)); return i >= 0 ? i + 1 : 1; };
  return withRuleText(yozuvlar.filter(y => !y.ok).map(y => ({ check: 'tanlov', file: 'foxui.json', line: qator(y.kalit || y.komponent || 'tanlov'), found: y.komponent ? `tanlov.${y.komponent}${y.kalit ? `.${y.kalit} = "${y.qiymat}"` : ''} — ${y.sabab}` : y.sabab })), opt.rules);
}

function withRuleText(findings, rules = []) {
  const byCheck = new Map(rules.filter(r => r.check).map(r => [r.check, r]));
  return findings.map(f => {
    const r = byCheck.get(f.check);
    if (f.check === 'unknown-token') return { ...f, id: 'FX-TOKEN-02', message: `Bunday token yöq: ${f.found}`, fix: 'Mavjud tokenlar röyxati: `npx foxui tokens` yoki MCP get_tokens.' };
    return r ? { ...f, id: r.id, message: r.rule, fix: r.fix, why: r.why, source: r.source } : f;
  });
}

export const xatolar = findings => findings.filter(f => !f.ogoh); // ogohlantirish (ogoh: true) — chiqishda koʻrinadi, lekin xato sanalmaydi
export function formatFindings(findings) {
  return findings.map(f =>
    `${f.ogoh ? 'OGOH' : 'XATO'} ${f.id || f.check}  ${f.file}:${f.line}\n  topildi: ${f.found}\n  qoida:   ${f.message || ''}\n  örniga: ${f.fix || ''}${f.source ? `\n  manba:   ${f.source}` : ''}`
  ).join('\n');
}

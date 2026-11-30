// `npx foxui yozuv fayl <yoʻl|glob>…` — loyiha fayllaridagi matnni yangi alifboga (Qaror 22.10 #4, #7; Mister Fox, Olim, RS — 22.10).
// Standart — quruq sinov (hech narsa yozilmaydi): har fayl boʻyicha nechta soʻz, namuna, aralash soʻz va «qayta oʻtkazsa yana oʻzgaradi» ogohlantirishi.
//   --yoz            yozadi: faqat --zaxira <papka> bilan yoki fayl git’da kuzatilgan va oʻzgartirilmagan boʻlsa (git restore bilan qaytadi)
//   --tutuq          matn allaqachon yangi alifboda — ' ’ ʼ faqat tutuq (yangiga { apostrof: 'tutuq' }); tutuqlarni bir xillashtirish uchun
//   --qoldir "A,B"   ism va iboralar (oʻgirilmaydi); --json-kalit "a,b" — JSON’da koʻrinadigan qoʻshimcha kalitlar
// Fayl turlari:
//   .html .htm       ogirHtml: faqat matn tugunlari va koʻrinadigan atributlar; script, style, code, pre tegilmaydi
//   .astro           frontmatter (---…---, JS) tegilmaydi; {…} ifodalar tegilmaydi; qolgani — HTML kabi
//   .md .mdx .txt    markdown (kod, URL, [[…]] tegilmaydi); frontmatter’da faqat koʻrinadigan kalitlar (title, description…); .mdx — import/export va {…} tegilmaydi
//   .json            faqat koʻrinadigan kalitlar qiymati (KORINADI + --json-kalit); fayl formati (boʻshliq, tartib) saqlanadi
//   .ts .js .mjs     maʼlumot fayli: faqat ichida boʻshliq bor satr va shablon matni (lib/yozuv-js.mjs — kalit, import, solishtiruv,
//                    argument, yoʻl, regex, ${…} tegilmaydi); tegilmagan eski harfli satrlar soni hisobotda «oʻtkazildi»
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, existsSync } from 'node:fs';
import { join, relative, dirname, extname, resolve, sep, isAbsolute } from 'node:path';
import { execFileSync } from 'node:child_process';
import { yangiga, ogirHtml, ogirObj, KORINADI } from './yozuv.mjs';
import { ogirJs } from './yozuv-js.mjs';

export const TURLAR = ['.astro', '.html', '.htm', '.md', '.mdx', '.txt', '.json', '.ts', '.js', '.mjs'];
const CHETLA = new Set(['node_modules', '.git', 'dist', '.astro', '.next', '.svelte-kit', 'build', 'coverage', 'vendor']);
const ARALASH = /[\p{L}ʻ‘]*(?:[oOgG][ʻ‘][\p{L}]*[şçöğŞÇÖĞ]|[şçöğŞÇÖĞ][\p{L}]*[oOgG][ʻ‘])[\p{L}ʻ‘]*/gu;

// ---------- {…} ifodalarni yashirish (.astro, .mdx): JS ichidagi soʻz oʻgirilmasin ----------
const BELGI = '';
function yashir(s) {
  const qism = []; let out = '', i = 0;
  while (i < s.length) {
    if (s[i] !== '{') { out += s[i++]; continue; }
    let j = i, d = 0;
    for (; j < s.length; j++) {
      const c = s[j];
      if (c === '"' || c === "'" || c === '`') { const q = c; for (j++; j < s.length && s[j] !== q; j++) if (s[j] === '\\') j++; continue; }
      if (c === '{') d++; else if (c === '}' && --d === 0) break;
    }
    if (j >= s.length) { out += s.slice(i); break; } // yopilmagan — qolgani ham tegilmaydi
    out += `${BELGI}${qism.length}${BELGI}`; qism.push(s.slice(i, j + 1)); i = j + 1;
  }
  return { out, qism };
}
const ochish = (s, qism) => s.replace(new RegExp(`${BELGI}(\\d+)${BELGI}`, 'g'), (_, n) => qism[+n]);
// {…} ichidagi JSX belgilari ({shart && <p>…</p>}, {x.map(i => <li title="…">…</li>)}): JS kodi tegilmaydi, faqat JSX element
// boʻlagi (kod kontekstidan keyin boshlangan <Teg … </Teg>) ogirHtml’dan oʻtadi; ichma-ich {…} — shu tartibda, rekursiv
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const TEG1 = /<(\/?)([A-Za-z][\w.:-]*)?((?:\s+(?:"[^"]*"|'[^']*'|[^\s>"'/]+(?:=(?:"[^"]*"|'[^']*'|[^\s>"']+))?))*)\s*(\/?)>/y;
function jsxBolak(s, i) { // i — «<» joyi; qaytaradi: element oxiri yoki -1
  let d = 0, p = i;
  while (p < s.length) {
    const j = s.indexOf('<', p); if (j < 0) return -1;
    TEG1.lastIndex = j; const m = TEG1.exec(s); if (!m) { p = j + 1; continue; }
    const [, yop, nom = '', , oz] = m;
    if (yop) d--; else if (!oz && !VOID.has(nom.toLowerCase())) d++;
    p = TEG1.lastIndex; if (d <= 0) return p;
  }
  return -1;
}
function ifodaOgir(ifoda, ogir) {
  const { out, qism } = yashir(ifoda.slice(1, -1)), ich = qism.map(q => ifodaOgir(q, ogir));
  let r = '', p = 0; const BOSH = /(^|[(?:,[]|&&|\|\||=>|\breturn)(\s*)(?=<[A-Za-z>])/g;
  for (let m; (m = BOSH.exec(out));) {
    const i = m.index + m[0].length; if (i < p) continue;
    const e = jsxBolak(out, i); if (e < 0) continue;
    r += out.slice(p, i) + ogir(out.slice(i, e)); p = e; BOSH.lastIndex = e;
  }
  return `{${ochish(r + out.slice(p), ich)}}`;
}


// ---------- frontmatter ----------
const FM = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/;
function frontmatter(fm, fn, kalitlar) {
  const K = new Set(kalitlar);
  return fm.replace(/^(\s*)([\w-]+)(:[ \t]+)(.+?)[ \t]*$/gm, (m, b, k, ik, v) => {
    if (!K.has(k) || /^[|>[{&*!%@`]/.test(v)) return m; // blok, roʻyxat, havola — tegilmaydi
    if (/^".*"$/.test(v)) { const y = fn(JSON.parse(v)); return `${b}${k}${ik}${JSON.stringify(y)}`; }
    if (/^'.*'$/.test(v)) { const y = fn(v.slice(1, -1).replace(/''/g, "'")); return `${b}${k}${ik}'${y.replace(/'/g, "''")}'`; }
    if (/\s#/.test(v)) return m; // izohli qiymat — qoʻlda
    return `${b}${k}${ik}${fn(v)}`;
  });
}

// ---------- JSON: format saqlanadi — faqat oʻzgargan satr qiymati oʻz joyida almashadi ----------
function jsonSatrlar(src) { // [{boshi, oxiri, yol}] — faqat qiymat satrlari
  const out = []; let i = 0;
  const ws = () => { while (/\s/.test(src[i] || '')) i++; };
  const satr = () => { const b = i; i++; while (src[i] !== '"') { if (src[i] === '\\') i++; i++; } i++; return [b, i]; };
  const qiymat = yol => {
    ws(); const c = src[i];
    if (c === '"') { const [b, e] = satr(); out.push({ b, e, yol }); }
    else if (c === '{') { i++; ws(); if (src[i] === '}') { i++; return; } for (;;) { ws(); const [b, e] = satr(); const k = JSON.parse(src.slice(b, e)); ws(); i++; qiymat([...yol, k]); ws(); if (src[i++] === '}') return; } }
    else if (c === '[') { i++; ws(); if (src[i] === ']') { i++; return; } for (let n = 0; ; n++) { qiymat([...yol, n]); ws(); if (src[i++] === ']') return; } }
    else { while (i < src.length && !/[\s,}\]]/.test(src[i])) i++; }
  };
  qiymat([]); return out;
}
function ogirJson(src, fn, kalitlar) {
  const j = JSON.parse(src), y = ogirObj(j, fn, { kalitlar });
  if (JSON.stringify(y) === JSON.stringify(j)) return src;
  const ol = (o, yol) => yol.reduce((a, k) => a?.[k], o);
  let out = '', p = 0;
  for (const { b, e, yol } of jsonSatrlar(src)) {
    const yangi = ol(y, yol); if (typeof yangi !== 'string' || yangi === ol(j, yol)) continue;
    out += src.slice(p, b) + JSON.stringify(yangi); p = e;
  }
  return out + src.slice(p);
}

/** Bitta fayl matnini oʻgiradi. tur — kengaytma (.astro, .md …). */
export function ogirMatn(src, tur, fn, { kalitlar = KORINADI, hisob } = {}) {
  tur = tur.toLowerCase();
  if (tur === '.ts' || tur === '.js' || tur === '.mjs') { const r = ogirJs(src, fn); if (hisob) hisob.otkazildi = r.otkazildi; return r.matn; }
  if (tur === '.json') return ogirJson(src, fn, kalitlar);
  if (tur === '.html' || tur === '.htm') return ogirHtml(src, fn, { json: true, kalitlar });
  const fm = (tur === '.astro' || tur === '.md' || tur === '.mdx') ? (src.match(FM)?.[0] || '') : '';
  let tana = src.slice(fm.length);
  const bosh = tur === '.astro' ? fm : frontmatter(fm, fn, kalitlar);
  if (tur === '.txt') return fn(src);
  if (tur === '.md') return bosh + ogirHtml(tana, fn);
  // .astro, .mdx — {…} ifodalar; .mdx — import/export qatorlari ham
  const qatorlar = [];
  if (tur === '.mdx') tana = tana.replace(/^(?:import|export)\s.*$/gm, m => `${BELGI}q${qatorlar.push(m) - 1}${BELGI}`);
  const { out, qism } = yashir(tana), html = x => ogirHtml(x, fn, { json: true, kalitlar });
  let r = ochish(html(out), qism.map(q => ifodaOgir(q, html)));
  if (qatorlar.length) r = r.replace(new RegExp(`${BELGI}q(\\d+)${BELGI}`, 'g'), (_, n) => qatorlar[+n]);
  return bosh + r;
}

// ---------- fayllarni topish (glob: * ** ? — tashqi bogʻliqliksiz) ----------
const globRe = g => { let r = ''; for (let i = 0; i < g.length; i++) { const c = g[i];
  if (c === '*' && g[i + 1] === '*') { if (g[i + 2] === '/') { r += '(?:.*/)?'; i += 2; } else { r += '.*'; i++; } }
  else if (c === '*') r += '[^/]*'; else if (c === '?') r += '[^/]'; else r += c.replace(/[.+^${}()|[\]\\]/g, '\\$&'); }
  return new RegExp(`^${r}$`); };
function yur(d, out) {
  for (const n of readdirSync(d)) { if (CHETLA.has(n) || n.startsWith('.')) continue; const p = join(d, n); statSync(p).isDirectory() ? yur(p, out) : TURLAR.includes(extname(n).toLowerCase()) && out.push(p); }
  return out;
}
export function fayllar(naqshlar, cwd = process.cwd()) {
  const out = new Set();
  for (const n of [].concat(naqshlar)) {
    if (!/[*?]/.test(n)) { const p = resolve(cwd, n); if (!existsSync(p)) throw new Error(`${n} — topilmadi`); (statSync(p).isDirectory() ? yur(p, []) : [p]).forEach(x => out.add(x)); continue; }
    const q = n.split('/'), k = q.findIndex(x => /[*?]/.test(x)), asos = resolve(cwd, q.slice(0, k).join('/') || '.'), re = globRe(q.slice(k).join('/'));
    if (existsSync(asos)) for (const p of yur(asos, [])) if (re.test(relative(asos, p).split(sep).join('/'))) out.add(p);
  }
  return [...out].sort();
}

const gitToza = p => { try { const d = dirname(p); execFileSync('git', ['-C', d, 'ls-files', '--error-unmatch', p], { stdio: 'ignore' }); return execFileSync('git', ['-C', d, 'status', '--porcelain', '--', p], { encoding: 'utf8' }).trim() === ''; } catch { return false; } };

/** Quruq sinov yoki yozish. Natija: { fayllar: [{fayl, sozlar, namuna, aralash, qayta}], jami, ozgar } */
// kutilgan: quruq sinovda koʻrilgan SOʻZ soni («…, N söz»; migrate’da esa qator soni). Fayl soni qoʻpol oʻlchov — fayl ichida soʻz soni
// oʻzgarsa ham oʻtib ketardi (Oqil, 23.10). Berilsa — hammasi yoki hech narsa: son farq qilsa, biror fayl rad etilsa yoki
// oʻqilgandan keyin oʻzgargan boʻlsa, birorta fayl yozilmaydi (Oqil, 22.10)
export function faylMigrate({ naqsh = [], yoz = false, zaxira, tutuq = false, qoldir = [], jsonKalit = [], kutilgan, cwd = process.cwd(), log = console.log }) {
  if (kutilgan != null && !(Number.isInteger(+kutilgan) && +kutilgan >= 0)) throw new Error(`--kutilgan «${kutilgan}» — butun son kerak`);
  const ro = fayllar(naqsh, cwd); if (!ro.length) throw new Error('mos fayl topilmadi (turlar: ' + TURLAR.join(' ') + ')');
  const o = { qoldir, ...(tutuq ? { apostrof: 'tutuq' } : {}) }, fn = s => yangiga(s, o), kalitlar = [...KORINADI, ...jsonKalit];
  const natija = [], rad = [], sozlar = new Map(), navbat = [];
  for (const p of ro) {
    const src = readFileSync(p, 'utf8'), tur = extname(p);
    const hisob = {}; let y; try { y = ogirMatn(src, tur, fn, { kalitlar, hisob }); } catch (e) { log(`  ! ${relative(cwd, p)}: ${e.message.split('\n')[0]} — tegilmadi`); continue; }
    if (y === src) continue;
    const a = src.split(/([\s<>"=]+)/), b = y.split(/([\s<>"=]+)/), f = new Map();
    const tekis = a.length === b.length; // soʻzlar joyma-joy mos kelmasa — soʻz soni aniq emas, kutilgan rejimida rad
    if (tekis) a.forEach((w, i) => { if (w !== b[i]) { const k = `${w} → ${b[i]}`; f.set(k, (f.get(k) || 0) + 1); sozlar.set(k, (sozlar.get(k) || 0) + 1); } });
    const r = { fayl: relative(cwd, p), sozlar: [...f.values()].reduce((x, z) => x + z, 0), namuna: [...f.keys()].slice(0, 5), aralash: [...new Set(y.match(ARALASH) || [])], qayta: ogirMatn(y, tur, fn, { kalitlar }) !== y, qolgan: (y.match(/[oOgG][ʻ‘]/g) || []).length, otkazildi: hisob.otkazildi || 0, tekis, yangiBor: !tutuq && /[şçöğŞÇÖĞ]/.test(src) };
    natija.push(r);
    log(`  ${r.fayl}: ${r.sozlar} söz${r.aralash.length ? ` · ARALAŞ: ${r.aralash.slice(0, 5).join(', ')}` : ''}${r.qayta ? ' · qayta ötkazsa yana özgaradi (matn allaqaçon yangi alifbodami? --tutuq)' : ''}${r.yangiBor ? ' · faylda yangi alifbo harflari bor — yangi matn bölsa --tutuq' : ''}${r.otkazildi ? ` · ${r.otkazildi} ta satr tegilmadi (kalit, solishtiruv, argument — qölda köring)` : ''}${r.qolgan ? ` · qolgan oʻ/gʻ: ${r.qolgan} (kod yoki {…} içida — qölda)` : ''}`);
    for (const n of r.namuna) log(`      ${n}`);
    navbat.push({ p, src, y, r });
  }
  // yozishdan oldin hamma tekshiruv — kutilgan rejimida bittasi oʻtmasa, hech narsa yozilmaydi
  const tayyor = [];
  if (yoz) for (const x of navbat) {
    const { p, r } = x, rel = relative(cwd, p);
    if (r.aralash.length) rad.push(`${r.fayl} (aralaş söz)`);
    // zaxira — faqat cwd ichidagi fayl (../ bilan zaxira papkasidan chiqib begona faylni bosmasin) va faqat bir marta:
    // ikkinchi yurgizishda asl nusxa oʻgirilgan matn bilan almashmasin (Oqil, 22.10)
    else if (zaxira && (rel.startsWith('..') || isAbsolute(rel))) rad.push(`${r.fayl} (cwd'dan taşqarida — zaxiraga yozilmaydi)`);
    else if (zaxira && existsSync(join(zaxira, rel))) rad.push(`${r.fayl} (zaxirada asl nusxa bor — boşqa --zaxira papka bering)`);
    else if (!zaxira && !gitToza(p)) rad.push(`${r.fayl} (git'da kuzatilmagan yoki özgartirilgan — --zaxira <papka> bering)`);
    else tayyor.push(x);
  }
  const sozJami = natija.reduce((x, r) => x + r.sozlar, 0), notekis = natija.filter(r => !r.tekis).map(r => r.fayl);
  if (yoz && kutilgan != null && (sozJami !== +kutilgan || rad.length || notekis.length)) {
    log(`YOZILMADI: kutilgan ${+kutilgan} söz, hozir ${sozJami} söz, ${natija.length} fayl${notekis.length ? `; söz soni aniq emas: ${notekis.slice(0, 5).join(', ')}` : ''}${rad.length ? `; ${rad.length} tasi rad: ${rad.slice(0, 10).join('; ')}` : ''} — heç narsa yozilmadi`);
    return { fayllar: natija, jami: sozJami, rad: rad.length ? rad : ['kutilgan söz soni farq qildi'], korildi: ro.length };
  }
  for (const { p, src, y, r } of tayyor) {
    // oʻqilgandan keyin fayl oʻzgarganmi (muharrir, boshqa agent)
    if (readFileSync(p, 'utf8') !== src) { rad.push(`${r.fayl} (öqilgandan keyin özgargan)`); continue; }
    if (zaxira) { const z = join(zaxira, relative(cwd, p)); mkdirSync(dirname(z), { recursive: true }); writeFileSync(z, src); }
    writeFileSync(p, y); r.yozildi = true;
  }
  const jami = natija.reduce((x, r) => x + r.sozlar, 0);
  log(`${yoz ? 'YOZILDI' : 'QURUQ SINOV'}: ${ro.length} fayldan ${natija.length} tasi özgar${yoz ? 'di' : 'adi'}, ${jami} söz${zaxira && yoz ? ` — zaxira: ${zaxira}` : ''}`);
  if (rad.length) log(`  YOZILMADI (${rad.length}): ${rad.slice(0, 10).join('; ')}`);
  const top = [...sozlar].sort((a, b) => b[1] - a[1]).slice(0, 15);
  if (top.length) log('  köp uçragan: ' + top.map(([k, n]) => `${k} ×${n}`).join(', '));
  return { fayllar: natija, jami, rad, korildi: ro.length };
}

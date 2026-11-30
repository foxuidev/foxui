// .ts / .js maʼlumot fayllari uchun xavfsiz oʻgirish (Oqil, Olim — 23.10: regex bilan oʻgirilgan fayl buzilgan edi).
// Oʻzimizning kichik leksik tahlilchi (bogʻliqliksiz): izoh, satr, shablon (`…${…}…`), regex literal va qavslarni ajratadi.
// Faqat ODAM MATNI oʻgiriladi — ichida boʻshliq bor satr literali yoki shablon matni; tegilmaydi:
//   • bitta soʻzli satr (kalit, id, slug, holat qiymati boʻlishi mumkin) • obyekt kaliti ({ 'a b': … }) • import/export/require manzili
//   • solishtiruv (===, !==, ==, !=, case) • qavs ichidagi argument (fn('…'), .split('…')) • «/», «./», «#», «http» bilan boshlanadigan satr
//   • ${…} ichidagi kod • escape ketma-ketliklari (\n, é) — oʻz joyida qoladi
// Natija: { matn, oʻtkazildi } — oʻtkazilgan (eski harfli, lekin tegilmagan) satrlar soni hisobotga chiqadi.

const KALIT_SOZ = new Set(['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw', 'instanceof', 'yield', 'await', 'export', 'default']);
const SOLISHTIR = new Set(['===', '!==', '==', '!=']);
const ESKI = /[oOgG][ʻ‘'’`]|[sScC][hH]/;

export function lex(src) {
  const t = []; let i = 0;
  const pushT = (tur, b, e, x = {}) => t.push({ tur, b, e, v: src.slice(b, e), ...x });
  const oldingi = () => { for (let k = t.length - 1; k >= 0; k--) if (t[k].tur !== 'izoh') return t[k]; return null; };
  const regexMi = () => {
    const p = oldingi(); if (!p) return true;
    if (p.tur === 'id') return KALIT_SOZ.has(p.v);
    if (p.tur === 'son' || p.tur === 'satr' || p.tur === 'shablon' || p.tur === 'regex') return false;
    return !(p.v === ')' || p.v === ']' || p.v === '}');
  };
  function satr(q) { const b = i++; while (i < src.length && src[i] !== q) { if (src[i] === '\\') i++; else if (src[i] === '\n') break; i++; } i++; return [b, i]; }
  function shablon() { // `…${kod}…` — qismlar: matn boʻlaklari [b,e]
    const b = i++, qism = [];
    let q0 = i;
    while (i < src.length && src[i] !== '`') {
      if (src[i] === '\\') { i += 2; continue; }
      if (src[i] === '$' && src[i + 1] === '{') { qism.push([q0, i]); i += 2; kod(true); q0 = i; continue; }
      i++;
    }
    qism.push([q0, i]); i++;
    return { b, e: i, qism };
  }
  function kod(qavsgacha) {
    let d = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { const b = i; while (i < src.length && src[i] !== '\n') i++; pushT('izoh', b, i); continue; }
      if (c === '/' && src[i + 1] === '*') { const b = i; const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; pushT('izoh', b, i); continue; }
      if (c === '"' || c === "'") { const [b, e] = satr(c); pushT('satr', b, e, { q: c }); continue; }
      if (c === '`') { const s = shablon(); pushT('shablon', s.b, s.e, { qism: s.qism }); continue; }
      if (c === '/' && regexMi()) { const b = i++; let sinf = false; while (i < src.length) { const x = src[i]; if (x === '\\') { i += 2; continue; } if (x === '\n') break; if (x === '[') sinf = true; else if (x === ']') sinf = false; else if (x === '/' && !sinf) break; i++; } i++; while (/[a-z]/i.test(src[i] || '')) i++; pushT('regex', b, i); continue; }
      if (/[\p{L}_$]/u.test(c)) { const b = i; while (i < src.length && /[\p{L}\p{N}_$]/u.test(src[i])) i++; pushT('id', b, i); continue; }
      if (/\d/.test(c)) { const b = i; while (i < src.length && /[\w.]/.test(src[i])) i++; pushT('son', b, i); continue; }
      if (qavsgacha && c === '}' && d === 0) { i++; return; }
      if (c === '{') d++; else if (c === '}') d--;
      const op = /^(===|!==|==|!=|=>|\.\.\.|&&|\|\||\?\?|\?\.)/.exec(src.slice(i, i + 3));
      const v = op ? op[0] : c; pushT('belgi', i, i + v.length); i += v.length;
    }
  }
  kod(false);
  return t;
}

import { ogirHtml } from './yozuv.mjs';
const yolmi = s => /^\s*(?:\/|\.{1,2}\/|#|https?:|mailto:|tel:)/.test(s);
// escape ketma-ketliklari oʻz joyida — faqat ular orasidagi matn oʻgiriladi. \' va \" esa soʻzning bir qismi: avval ochiladi, oʻgiriladi,
// keyin satr tirnogʻi (q) qayta qochiriladi — «ro\'yxati» boʻlinib, yarmi oʻgirilmay qolmasin (Oqil, 23.10)
function bolaklab(raw, fn, q) {
  const qism = raw.split(/(\\(?:u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[\s\S]))/);
  let out = '', bufer = '';
  const tok = () => { if (bufer) out += fn(bufer).replace(new RegExp(q === '`' ? '`|\\$\\{' : q, 'g'), m => '\\' + m); bufer = ''; };
  qism.forEach((p, k) => { if (k % 2 === 0) bufer += p; else if (p === "\\'" || p === '\\"') bufer += p[1]; else { tok(); out += p; } });
  tok();
  return out;
}
// kod qiymati boʻlishi mumkin boʻlgan maydon nomlari — qiymati tegilmaydi, hisobotga chiqadi
const KOD_MAYDON = /^(key|keys|id|ids|slug|kalit|type|tur|holat|status|state|value|qiymat|code|kod|kind|variant|role|ref|field|maydon)$/i;

export function ogirJs(src, fn0) {
  // satr ichida HTML boʻlsa — faqat matn tugunlari va koʻrinadigan atributlar (class="…" va boshqa kod qiymatlari tegilmaydi)
  const fn = s => /<[a-z][^>]*>/i.test(s) ? ogirHtml(s, fn0) : fn0(s);
  const t = lex(src), stek = [];
  let out = '', p = 0, otkazildi = 0;
  const sig = t.filter(x => x.tur !== 'izoh');
  // juft qavslar: [ … ] dan keyin «.» kelsa ([…].includes) — roʻyxat kalitlar boʻlishi mumkin
  const juft = new Map(), s0 = [];
  sig.forEach((x, k) => { if (x.tur !== 'belgi') return; if ('([{'.includes(x.v)) s0.push(k); else if (')]}'.includes(x.v)) { const o = s0.pop(); if (o != null) juft.set(o, k); } });
  for (let k = 0; k < sig.length; k++) {
    const x = sig[k];
    if (x.tur === 'belgi') {
      if ('([{'.includes(x.v)) {
        let tur = x.v;
        if (x.v === '[') {
          const o = sig[k - 1], ota = stek[stek.length - 1];
          // a['…'], f()['…'], a?.['…'] — indeks; f([…]), new Set([…]), […].includes — kalitlar roʻyxati
          if (o && ((o.tur === 'id' && !KALIT_SOZ.has(o.v)) || [')', ']', '?.'].includes(o.v) || o.tur === 'satr' || o.tur === 'shablon')) tur = 'indeks';
          else if (ota === '(' || sig[(juft.get(k) ?? -2) + 1]?.v === '.') tur = 'royxat';
        }
        stek.push(tur);
      } else if (')]}'.includes(x.v)) stek.pop();
      continue;
    }
    if (x.tur !== 'satr' && x.tur !== 'shablon') continue;
    const old = sig[k - 1], keyin = sig[k + 1], ichki = stek[stek.length - 1];
    const matn = x.tur === 'satr' ? x.v.slice(1, -1) : x.qism.map(([b, e]) => src.slice(b, e)).join(' ');
    const sabab =
      !/\s/.test(matn.trim()) ? 'soz' :
      yolmi(matn) ? 'yol' :
      (old && (old.v === 'from' || old.v === 'import' || old.v === 'require')) || (old?.v === '(' && ['import', 'require'].includes(sig[k - 2]?.v)) ? 'import' :
      (old && (SOLISHTIR.has(old.v) || old.v === 'case')) || (keyin && SOLISHTIR.has(keyin.v)) ? 'solishtiruv' :
      (old && (old.v === '{' || old.v === ',') && keyin?.v === ':') ? 'kalit' :
      ichki === '(' ? 'argument' :
      ichki === 'indeks' ? 'indeks' :
      ichki === 'royxat' ? 'royxat' :
      (old?.v === ':' && KOD_MAYDON.test(sig[k - 2]?.tur === 'satr' ? sig[k - 2].v.slice(1, -1) : sig[k - 2]?.v || '')) ? 'maydon' : '';
    if (sabab) { if (sabab !== 'soz' && ESKI.test(matn)) otkazildi++; continue; }
    if (x.tur === 'satr') {
      out += src.slice(p, x.b) + x.q + bolaklab(x.v.slice(1, -1), fn, x.q) + x.q; p = x.e; // tutuq ' bir tirnoqli satrda — \'
    } else {
      out += src.slice(p, x.b); let q = x.b;
      for (const [b, e] of x.qism) { out += src.slice(q, b) + bolaklab(src.slice(b, e), fn, '`'); q = e; }
      out += src.slice(q, x.e); p = x.e;
    }
  }
  const matn = out + src.slice(p);
  // tuzilma qoʻriqchisi: satrdan boshqa hamma token (kod, regex, izoh, qavs) oʻzgarmagan boʻlishi shart — aks holda fayl tegilmaydi
  const iz = s => lex(s).map(x => x.tur === 'satr' || x.tur === 'shablon' ? x.tur : `${x.tur}:${x.v}`).join('\u0001');
  if (matn !== src && iz(matn) !== iz(src)) throw new Error('oʻgirishdan keyin kod tuzilmasi oʻzgardi — fayl tegilmadi (qoʻlda koʻring)');
  return { matn, otkazildi };
}

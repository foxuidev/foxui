// `npx foxui yozuv migrate` — bazadagi matnni bir marta yangi alifboga yozish (Qaror 22.10 #7). Bogʻliqliksiz: ulanish — loyihaning oʻz psql'i.
// Tartib (har loyihada): quruq sinov → zaxira → Oqil koʻrigi → --yoz → oʻgirish qatlamini oʻchirish.
//
//   npx foxui yozuv migrate --psql "docker exec -i manbaa-sb-db psql -U postgres -d postgres" \
//       --ustun mavzular.nom --ustun mavzular.matn:html --ustun sahifalar.meta:json [--kalit id | --kalit a,b] [--qoldir "Toshkent shahar hokimligi,Ishonch.uz"]
//   … --yoz [--zaxira ./yozuv-zaxira]       — yozadi: avval har ustun eski qiymati zaxira JSON'ga (600), keyin bitta tranzaksiya
//   npx foxui yozuv qaytar --psql "…" --zaxira ./yozuv-zaxira/<fayl>.json   — zaxiradan tiklaydi
//   Jarayon COMMIT bilan zaxirani yakunlash orasida oʻlsa (kill, OOM), faqat <fayl>.json.qoralama qoladi: bazada yangi qiymat bor-yoʻqligini
//   koʻring va qaytar’ga shu .qoralama faylni bering (yoki .json ga oʻzgartiring). qaytar faqat hali «yangi» turgan qatorni tiklaydi —
//   yozilmagan boʻlsa, hech narsa qilmaydi (Oqil, 22.10)
//
// Ustun turi: :matn (standart; markdown ham — kod, URL, [[blok]] tegilmaydi), :html (faqat matn tugunlari), :json (faqat koʻrinadigan kalitlar).
// Rad etiladi: slug, url, email, username, login, parol, token, kalit, hash, domen, telefon nomli ustunlar (Qaror #7: URL/slug/@username/e-mail tegilmaydi).
// Odam ismi, yuridik nom, mijoz yozgan matn, iqtibos — ustunni roʻyxatga qoʻshmang yoki --qoldir bilan bering.
import { execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, mkdirSync, chmodSync, rmSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { yangiga, eskiga, ogirHtml, ogirObj, KORINADI } from './yozuv.mjs';

const MAN = /(^|_)(slug|url|uri|href|link|email|e_?mail|username|login|parol|password|token|kalit|key|hash|domen|domain|telefon|phone|telegram|tg)(_|$)/i;
const ID = /^[a-z_][a-z0-9_]*$/;

// RFC 4180 CSV (psql COPY … csv): qoʻshtirnoq, ichki "" va yangi qator
export function csv(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; } else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else if (c !== '\r') f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows;
}

function psql(cmd, stdin) {
  // cmd — loyiha ulanishi (masalan "docker exec -i db psql -U postgres -d app"); oxiriga xavfsiz bayroqlar qoʻshiladi
  return execFileSync('sh', ['-c', `${cmd} -X -q -A -t -v ON_ERROR_STOP=1`], { input: stdin, encoding: 'utf8', maxBuffer: 1 << 30 });
}

export function ustunlar(args) {
  return args.map(s => {
    const [jt, tur = 'matn'] = s.split(':'), [jadval, ustun] = jt.includes('.') ? [jt.slice(0, jt.lastIndexOf('.')), jt.slice(jt.lastIndexOf('.') + 1)] : [null, jt];
    if (!jadval || !jadval.split('.').every(x => ID.test(x)) || !ID.test(ustun)) throw new Error(`--ustun «${s}»: jadval.ustun[:matn|:html|:json] boʻlishi kerak (kichik harf, raqam, _)`);
    if (!['matn', 'html', 'json'].includes(tur)) throw new Error(`--ustun «${s}»: tur faqat matn, html yoki json`);
    if (MAN.test(ustun)) throw new Error(`--ustun «${s}»: «${ustun}» — manzil/kalit/aloqa ustuni, oʻgirilmaydi (Qaror 22.10 #7)`);
    return { jadval, ustun, tur };
  });
}

// Aralash soʻz: bitta soʻzda ham yangi (ş ç ö ğ), ham eski (oʻ gʻ) belgi
const ARALASH = /[\p{L}ʻ‘]*(?:[oOgG][ʻ‘][\p{L}]*[şçöğŞÇÖĞ]|[şçöğŞÇÖĞ][\p{L}]*[oOgG][ʻ‘])[\p{L}ʻ‘]*/gu;
// Aylanma solishtirish uchun eski yozuvni bir xil shaklga: o‘ o' o’ o` → oʻ (ajratgich apostroflar yangiga()da oʻzgarmaydi — teng qoladi)
// katta-kichik harfga befarq: eski matnda «AQSh» ham, «AQSH» ham bor — eskiga() ikkalasini bilolmaydi, ma'lumot esa yoʻqolmagan (Olim)
// tutuq (Qaror 22.10 #11): kirishda ʼ ’ ‘ ʻ ` ' teng — o/g dan keyin oʻ, boshqa harfdan keyin ' (yangiga ham shunday oʻqiydi)
const bir = s => s.replace(/([oOgG])[‘`'’ʼ]/g, '$1ʻ').replace(/(?<=\p{L})[ʼ’'`](?=\p{L})|(?<=[^\P{L}oOgG])[ʻ‘](?=\p{L})/gu, "'").toLocaleLowerCase('uz');
const ogirgich = (tur, o, fn0 = s => yangiga(s, o), kalitlar = KORINADI) => {
  const fn = fn0;
  if (tur === 'html') return s => ogirHtml(s, fn, { json: true });
  // json: ma'no oʻzgarmasa — asl matn (jsonb boʻshliqli formatini buzmaslik uchun)
  if (tur === 'json') return s => { try { const j = JSON.parse(s), y = JSON.stringify(ogirObj(j, fn, { kalitlar })); return y === JSON.stringify(j) ? s : y; } catch { return s; } };
  return fn;
};

// Kalit: bitta ustun (id) yoki tarkibiy «a,b» (jadvalda yagona id yoʻq — Mister Fox, Olim, 22.10). Tarkibiy kalit matni —
// json_build_array(a::text, b::text)::text: oʻqishda ham, yozishda ham bitta ifoda, shuning uchun bir xil chiqadi.
const kalitUstun = kalit => { const k = String(kalit).split(',').map(s => s.trim()); if (!k.length || !k.every(x => ID.test(x))) throw new Error(`--kalit «${kalit}» notoʻgʻri`); return k; };
const kalitIfoda = (kalit, t = '') => { const k = kalitUstun(kalit); return k.length === 1 ? `${t}${k[0]}::text` : `json_build_array(${k.map(x => `${t}${x}::text`).join(', ')})::text`; };

// Ikki JSON orasidagi oʻzgargan matn barglari: [yoʻl, oldin, keyin]
function jsonFarq(a, b, yol = '', out = []) {
  if (typeof a === 'string') { if (a !== b) out.push([yol || '$', a, b]); }
  else if (a && typeof a === 'object') for (const k of Object.keys(a)) jsonFarq(a[k], b?.[k], Array.isArray(a) ? `${yol}[${k}]` : yol ? `${yol}.${k}` : k, out);
  return out;
}

/** Quruq sinov yoki yozish. Natija: [{jadval, ustun, jami, ozgar, sozlar, namuna, zaxira?}] */
// kutilgan: quruq sinovda koʻrilgan son (hamma ustun boʻyicha oʻzgaradigan qatorlar). Berilsa — avval hamma ustun oʻqiladi va solishtiriladi;
// farq boʻlsa hech narsa yozilmaydi; yozishda har ustun tranzaksiyasi aynan shuncha qatorni yangilamasa — ROLLBACK (Oqil, 22.10: RX quruq sinovni
// eski versiyada koʻrib, yozganda boshqa son chiqdi)
export function migrate({ psql: cmd, ustun = [], kalit = 'id', qoldir = [], jsonKalit = [], yoz = false, zaxira, kutilgan, log = console.log }) {
  if (kutilgan != null && !(Number.isInteger(+kutilgan) && +kutilgan >= 0)) throw new Error(`--kutilgan «${kutilgan}» — butun son kerak`);
  const kalitlar = [...KORINADI, ...jsonKalit]; // loyihaning oʻz koʻrinadigan JSON kalitlari (--json-kalit)
  if (!cmd) throw new Error('--psql kerak (masalan: --psql "docker exec -i <db> psql -U postgres -d <baza>")');
  if (yoz && !zaxira) throw new Error('--yoz faqat --zaxira <papka> bilan (eski qiymatlar shu yerga yoziladi); avval quruq sinov');
  kalit = kalitUstun(kalit).join(',');
  const U = ustunlar([].concat(ustun)); if (!U.length) throw new Error('kamida bitta --ustun jadval.ustun kerak');
  const out = [], reja = [];
  for (const u of U) {
    const tip = psql(cmd, `SELECT format_type(atttypid, atttypmod) FROM pg_attribute WHERE attrelid = '${u.jadval}'::regclass AND attname = '${u.ustun}' AND NOT attisdropped;`).trim();
    if (!tip) throw new Error(`${u.jadval}.${u.ustun} topilmadi`);
    const rows = csv(psql(cmd, `COPY (SELECT ${kalitIfoda(kalit)}, ${u.ustun}::text FROM ${u.jadval} WHERE ${u.ustun} IS NOT NULL ORDER BY 1) TO STDOUT WITH (FORMAT csv);\n`));
    const f = ogirgich(u.tur, { qoldir }, undefined, kalitlar), teskari = ogirgich(u.tur, { qoldir }, s => eskiga(s, { qoldir }), kalitlar), sozlar = new Map(), oz = [], aralash = new Set(), aylanma = [];
    for (const [k, v] of rows) {
      for (const m of v.matchAll(ARALASH)) aralash.add(m[0]);
      const y = f(v); if (y === v) continue;
      oz.push([k, v, y]);
      // teskari tekshiruv: yangi → eski asl matnga teng boʻlishi shart (oʻ/gʻ yozilish shakli bir xillashtiriladi)
      const nor = s => { if (u.tur !== 'json') return bir(s); try { return bir(JSON.stringify(JSON.parse(s))); } catch { return bir(s); } };
      if (nor(teskari(y)) !== nor(v)) aylanma.push(k);
      // json — qiymat darajasida (kalit yoʻli: oldin → keyin); jsonb qayta seriyalanishi soʻzma-soʻz solishtiruvni adashtirmasin (RX, 22.10)
      const juft = u.tur === 'json' ? jsonFarq(JSON.parse(v), JSON.parse(y)) : [[null, v, y]];
      for (const [yol, a0, b0] of juft) { const a = a0.split(/(\s+)/), b = b0.split(/(\s+)/); a.forEach((w, i) => { if (w !== b[i]) { const key = `${yol ? yol + ': ' : ''}${w} → ${b[i]}`; sozlar.set(key, (sozlar.get(key) || 0) + 1); } }); }
    }
    let seed = 22102026; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31, all = [...sozlar.keys()], namuna = [];
    while (namuna.length < Math.min(10, all.length)) { const x = all[Math.floor(rnd() * all.length)]; if (!namuna.includes(x)) namuna.push(x); }
    const r = { jadval: u.jadval, ustun: u.ustun, tur: u.tur, tip, jami: rows.length, ozgar: oz.length, sozlar: [...sozlar.values()].reduce((a, b) => a + b, 0), namuna, top: [...sozlar].sort((a, b) => b[1] - a[1]).slice(0, 15), aralash: [...aralash], aylanma };
    if (yoz && (aralash.size || aylanma.length)) throw new Error(`${u.jadval}.${u.ustun}: yozilmadi — ${aralash.size ? `aralash soʻz ${aralash.size} ta (${[...aralash].slice(0, 5).join(', ')})` : ''}${aylanma.length ? ` teskari farq ${aylanma.length} qatorda (${aylanma.slice(0, 5).join(', ')})` : ''}; avval manbada tuzating yoki --qoldir`);
    reja.push({ u, r, oz, tip });
    out.push(r);
  }
  // kutilgan son — hech narsa yozilishidan oldin (bir ustun yozilib, keyingisida toʻxtab qolmasin)
  const jami = reja.reduce((a, x) => a + x.oz.length, 0);
  if (kutilgan != null && jami !== +kutilgan) throw new Error(`kutilgan ${+kutilgan} ta, hozir ${jami} ta qator oʻzgaradi (${reja.map(x => `${x.u.jadval}.${x.u.ustun}: ${x.oz.length}`).join(', ')}) — hech narsa yozilmadi; quruq sinovni shu versiyada qayta koʻring`);
  // yozish — hamma ustun bitta tranzaksiyada (Oqil, 22.10): bittasi ROLLBACK boʻlsa, hech qaysi ustun yozilmaydi.
  // Zaxira avval «.qoralama» boʻlib yoziladi va faqat COMMIT’dan keyin yakunlangan .json ga aylanadi (qaytar faqat .json’ni oladi)
  const yoziladi = yoz ? reja.filter(x => x.oz.length) : [];
  if (yoziladi.length) {
    mkdirSync(zaxira, { recursive: true, mode: 0o700 });
    const vaqt = new Date().toISOString(), belgi = vaqt.replace(/[:.]/g, '-');
    const fayllar = yoziladi.map(({ u, oz, tip }) => {
      const fayl = join(zaxira, `${u.jadval}.${u.ustun}.${belgi}.json`);
      // zaxira: [kalit, eski, yangi] — qaytar() faqat hali «yangi» turgan qatorni tiklaydi
      writeFileSync(`${fayl}.qoralama`, JSON.stringify({ jadval: u.jadval, ustun: u.ustun, kalit, tip, vaqt, qatorlar: oz }), { mode: 0o600 }); chmodSync(`${fayl}.qoralama`, 0o600);
      return fayl;
    });
    let sonlar;
    try { sonlar = yozish(cmd, kalit, yoziladi.map(({ u, oz, tip }) => ({ jadval: u.jadval, ustun: u.ustun, tip, rows: oz, aniq: kutilgan != null ? oz.length : null }))); }
    catch (e) {
      for (const f of fayllar) rmSync(`${f}.qoralama`, { force: true });
      if (kutilgan == null) throw e;
      // qaysi qator oʻqilgandan keyin oʻzgargan — har ustun boʻyicha kalitlar
      const farq = yoziladi.map(({ u, oz }) => {
        const hozir = new Map(csv(psql(cmd, `COPY (SELECT ${kalitIfoda(kalit)}, ${u.ustun}::text FROM ${u.jadval} WHERE ${u.ustun} IS NOT NULL) TO STDOUT WITH (FORMAT csv);\n`)));
        const k = oz.filter(([k, v]) => hozir.get(k) !== v).map(([k]) => k);
        return k.length ? `${u.jadval}.${u.ustun}: ${k.slice(0, 10).join(', ')}` : '';
      }).filter(Boolean);
      throw new Error(`yozishda son kutilganidan farq qildi — ROLLBACK, hech qaysi ustunga yozilmadi${farq.length ? `; oʻqilgandan keyin oʻzgargan: ${farq.join('; ')}` : ''}`);
    }
    yoziladi.forEach(({ r, oz }, i) => { renameSync(`${fayllar[i]}.qoralama`, fayllar[i]); r.yozildi = sonlar[i]; r.otkazildi = oz.length - sonlar[i]; r.zaxira = fayllar[i]; });
  }
  for (const { u, r, oz, tip } of reja) {
    log(`${u.jadval}.${u.ustun} (${u.tur}, ${tip}): ${r.jami} qator, ${r.zaxira ? `${r.yozildi} tasi yozildi` : `${oz.length} tasi oʻzgaradi`}, ${r.sozlar} soʻz; teskari farq ${r.aylanma.length}; aralash soʻz ${r.aralash.length}${r.zaxira ? ` — zaxira: ${r.zaxira}` : ''}`);
    if (r.aralash.length) log(`    ARALASH: ${r.aralash.slice(0, 10).join(', ')}`);
    if (r.otkazildi) log(`    DIQQAT: ${r.otkazildi} qator oʻqilgandan keyin oʻzgargan — tegilmadi, qayta yurgizing`);
    if (r.aylanma.length) log(`    TESKARI FARQ (${kalit}): ${r.aylanma.slice(0, 10).join(', ')}`);
    for (const n of r.namuna) log(`    ${n}`);
  }
  return out;
}

// Ma'lumot hex koʻrinishida uzatiladi — COPY oqimida faqat [0-9a-f]: matndagi yolgʻiz «\\.» qatori yoki boshqa belgi oqimni buzmaydi
const hex = s => Buffer.from(String(s), 'utf8').toString('hex');
const TIP = /^[a-z][a-z ]*(\(\d+(,\d+)?\))?(\[\])?$/;
/** rows: [kalit, kutilgan joriy qiymat, yangi qiymat]. Faqat joriy qiymat hali «kutilgan» boʻlgan qator yoziladi (oʻqish va yozish orasida
 *  sayt/admin oʻzgartirgan qator tegilmaydi — Oqil, 22.10). Qaytaradi: yozilgan qatorlar soni. */
// aniq: yangilangan qator soni aynan shu boʻlmasa — nolga boʻlish xatosi, ON_ERROR_STOP, COMMIT yetmaydi (ROLLBACK).
// «1 / 0» emas: Postgres doimiy ifodani oldindan hisoblaydi va CASE’ning ishlatilmaydigan tarmogʻida ham xato beradi
function yozish(cmd, kalit, ishlar) {
  const dec = c => `convert_from(decode(${c}, 'hex'), 'UTF8')`;
  const qism = ishlar.map(({ jadval, ustun, tip, rows, aniq = null }, i) => {
    if (!TIP.test(tip)) throw new Error(`ustun turi «${tip}» kutilmagan`);
    // joriy qiymat ustun turi boʻyicha solishtiriladi (jsonb oʻz formatida qaytaradi; json'da «=» yoʻq — jsonb orqali)
    const teng = tip === 'json' || tip === 'jsonb' ? `t.${ustun}::jsonb IS NOT DISTINCT FROM ${dec('y.eski')}::jsonb` : `t.${ustun} IS NOT DISTINCT FROM ${dec('y.eski')}::${tip}`;
    return `CREATE TEMP TABLE _fx_yozuv_${i} (k text PRIMARY KEY, eski text, v text) ON COMMIT DROP;
COPY _fx_yozuv_${i} FROM STDIN WITH (FORMAT csv);
${rows.map(([k, e, v]) => `${hex(k)},${hex(e)},${hex(v)}`).join('\n')}
\\.
WITH u AS (UPDATE ${jadval} t SET ${ustun} = ${dec('y.v')}::${tip} FROM _fx_yozuv_${i} y
  WHERE ${kalitIfoda(kalit, 't.')} = ${dec('y.k')} AND ${teng} RETURNING 1)
SELECT ${aniq == null ? 'count(*)' : `CASE WHEN count(*) = ${aniq | 0} THEN count(*) ELSE 1 / (count(*) - count(*)) END`} FROM u;`;
  });
  const out = psql(cmd, `BEGIN;\n${qism.join('\n')}\nCOMMIT;\n`);
  return out.trim().split('\n').filter(l => /^\d+$/.test(l.trim())).map(Number);
}

/** Zaxiradan tiklash */
export function qaytar({ psql: cmd, zaxira, log = console.log }) {
  const z = JSON.parse(readFileSync(zaxira, 'utf8'));
  if (!ID.test(z.ustun) || !z.jadval.split('.').every(x => ID.test(x)) || !String(z.kalit).split(',').every(x => ID.test(x))) throw new Error('zaxira fayli buzilgan');
  const [n = 0] = yozish(cmd, z.kalit, [{ jadval: z.jadval, ustun: z.ustun, tip: z.tip, rows: z.qatorlar.map(([k, eski, yangi]) => [k, yangi, eski]) }]);
  log(`${z.jadval}.${z.ustun}: ${n} qator zaxiradan tiklandi (${z.vaqt})${n < z.qatorlar.length ? ` — ${z.qatorlar.length - n} tasi oʻgirishdan keyin tahrirlangan, tegilmadi` : ''}`);
  return n;
}

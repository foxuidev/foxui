// `npx foxui emoji` — emoji töplamini loyihaning öz papkasiga örnatadi (mijoz loyihasi bizning serverdan jonli işlamaydi).
//   <out>/uz.json                          — ma'lumot (paketning öz dist'idan, tarmoqsiz)
//   <out>/noto3d/<sha8>/<ölçam>/<kod>.webp — Noto 3D rasmlari: <sayt>/emoji/noto3d-<sha8>-<ölçam>.tar (yoki --tar <fayl>, oflayn/CI)
// Xavfsizlik (Mister Fox ko'rigi 18.11): avval butun arxiv sha256 bilan tekşiriladi (qadalgan: dist/emoji/toplam.json), keyin öqiladi;
// faqat oddiy fayl yozuvi, nom faqat «<kod>.webp» yoki LICENSE-noto.txt / manifest.json; çegaralar — yozuv soni, fayl va jami hajm;
// avval vaqtinçalik papkaga, keyin atomik rename (yarim yoyilgan holat qolmaydi).
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync, rmSync, mkdtempSync } from 'node:fs';
import { join, dirname, resolve, sep, isAbsolute } from 'node:path';
import { createHash } from 'node:crypto';

export const CHEGARA = { yozuv: 4000, fayl: 64 * 1024, jami: 30 * 1024 * 1024 };
const NOM = /^(?:[0-9a-f]{4,6}(?:_[0-9a-f]{4,6})*\.webp|LICENSE-noto\.txt|manifest\.json)$/;
const sha256 = b => createHash('sha256').update(b).digest('hex');

/** ustar arxivini xotirada öqiydi: [{ nom, data }]. Şartga tömagan birinçi yozuvda xato taşlaydi (heç narsa yozilmaydi). */
export function tarOqi(buf, chegara = CHEGARA) {
  if (buf.length > chegara.jami + 1024 * 1024) throw new Error(`arxiv juda katta: ${buf.length} bayt`);
  const fayllar = [], nomlar = new Set(); let jami = 0;
  for (let p = 0; p + 512 <= buf.length;) {
    const h = buf.subarray(p, p + 512);
    if (h.every(b => b === 0)) break; // arxiv oxiri
    const matn = (a, n) => { const s = h.subarray(a, a + n); const z = s.indexOf(0); return s.subarray(0, z < 0 ? n : z).toString('latin1'); };
    const nom = matn(0, 100), tur = String.fromCharCode(h[156] || 48), olcham = parseInt(matn(124, 12).trim() || '0', 8);
    // nazorat yiğindisi: sarlavha baytlari yiğindisi (chksum maydoni böş joy deb olinadi)
    let yig = 0; for (let i = 0; i < 512; i++) yig += i >= 148 && i < 156 ? 32 : h[i];
    if (yig !== parseInt(matn(148, 8).trim() || '0', 8)) throw new Error(`arxiv buzilgan (nazorat yiğindisi): ${JSON.stringify(nom)}`);
    if (tur !== '0') throw new Error(`arxivda oddiy fayl bölmagan yozuv (tur «${tur}»): ${JSON.stringify(nom)}`);
    if (matn(345, 155) || !NOM.test(nom)) throw new Error(`arxivda kutilmagan nom: ${JSON.stringify(nom)}`);
    if (nomlar.has(nom)) throw new Error(`arxivda takror nom: ${nom}`);
    if (!Number.isInteger(olcham) || olcham < 0 || olcham > chegara.fayl) throw new Error(`${nom}: hajm çegaradan katta (${olcham} > ${chegara.fayl})`);
    if (fayllar.length + 1 > chegara.yozuv) throw new Error(`arxivda yozuvlar ${chegara.yozuv} dan köp`);
    if ((jami += olcham) > chegara.jami) throw new Error(`arxiv jami hajmi çegaradan katta (> ${chegara.jami})`);
    if (p + 512 + olcham > buf.length) throw new Error(`arxiv kesilgan: ${nom}`);
    nomlar.add(nom); fayllar.push({ nom, data: buf.subarray(p + 512, p + 512 + olcham) });
    p += 512 + Math.ceil(olcham / 512) * 512;
  }
  if (!nomlar.has('LICENSE-noto.txt')) throw new Error('arxivda LICENSE-noto.txt yöq');
  return fayllar;
}

/** ustar arxivi (aniqlangan: nom tartibi, vaqt 0, egasi 0) — scripts/emoji.mjs va sinovlar uçun. fayllar: [{ nom, data }] */
export function tarYoz(fayllar) {
  const b = [];
  for (const { nom, data } of [...fayllar].sort((x, y) => (x.nom < y.nom ? -1 : 1))) {
    const h = Buffer.alloc(512), yoz = (s, a) => h.write(s, a, 'latin1');
    if (Buffer.byteLength(nom) > 99) throw new Error(`nom uzun: ${nom}`);
    yoz(nom, 0); yoz('0000644\0', 100); yoz('0000000\0', 108); yoz('0000000\0', 116); yoz(data.length.toString(8).padStart(11, '0') + '\0', 124); yoz('00000000000\0', 136);
    yoz('        ', 148); yoz('0', 156); yoz('ustar\0' + '00', 257);
    let yig = 0; for (const x of h) yig += x; yoz(yig.toString(8).padStart(6, '0') + '\0 ', 148);
    b.push(h, data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  b.push(Buffer.alloc(1024));
  return Buffer.concat(b);
}

/**
 * Arxivni tarmoqdan oladi, hajm çegarasi bilan (Oqil 18.11): content-length kutilgandan katta bölsa — yuklamasdan rad;
 * sarlavha bölmasa yoki yolğon bölsa — oqim çegaradan oşgan zahoti uziladi. max — kutilgan hajm (toplam.json dagi bayt).
 */
export async function emojiYukla(url, max, fetchFn = fetch) {
  const r = await fetchFn(url);
  if (!r.ok) throw new Error(`${url}: ${r.status} — oflayn bölsa: --tar <fayl>`);
  const uzun = Number(r.headers.get('content-length'));
  const rad = n => new Error(`${url}: hajm kutilgandan katta (${n} > ${max} bayt) — yuklanmadi`);
  if (uzun > max) { await r.body?.cancel().catch(() => {}); throw rad(uzun); }
  const qismlar = []; let jami = 0;
  if (!r.body) return Buffer.from(await r.arrayBuffer());
  const o = r.body.getReader();
  for (;;) {
    const { done, value } = await o.read(); if (done) break;
    if ((jami += value.length) > max) { await o.cancel().catch(() => {}); throw rad(jami); }
    qismlar.push(value);
  }
  return Buffer.concat(qismlar);
}

/**
 * Örnatiş. cwd — loyiha ildizi; out — loyiha içidagi papka (masalan «public/emoji»); toplam — dist/emoji/toplam.json; olchamlar — [72] | [72, 128];
 * tar — mahalliy arxiv yöli (bitta ölçam bilan) yoki ol(url, max) → Buffer (tarmoq; max — kutilgan hajm, bayt). Qaytaradi: { out, fayllar }.
 * rename — sinov uçun (standart renameSync).
 */
export async function emojiOrnat({ cwd, out, dist, toplam, set = 'noto3d', olchamlar = [72], tar, sayt, ol, log = () => {}, rename = renameSync }) {
  if (!out || isAbsolute(out) || !resolve(cwd, out).startsWith(resolve(cwd) + sep)) throw new Error(`emoji.out loyiha içida bölsin: ${out || '(berilmagan)'}`);
  const ildiz = resolve(cwd, out); mkdirSync(ildiz, { recursive: true });
  writeFileSync(join(ildiz, 'uz.json'), readFileSync(join(dist, 'emoji/uz.json')));
  log(`✓ ${out}/uz.json — ma'lumot`);
  if (set !== 'noto3d') return { out, fayllar: 1 };
  if (!/^noto3d\/[0-9a-f]{8}$/.test(toplam?.toplam || '')) throw new Error('dist/emoji/toplam.json yöq yoki buzilgan');
  if (tar && olchamlar.length !== 1) throw new Error('--tar bitta ölçam bilan işlaydi (--olcham 72 yoki --olcham 128)');
  let soni = 1;
  for (const o of olchamlar) {
    const t = toplam.tar?.[o]; if (!t) throw new Error(`ölçam ${o} yöq (bor: ${Object.keys(toplam.tar || {}).join(', ')})`);
    const nom = `${toplam.toplam.replace('/', '-')}-${o}.tar`, url = `${sayt}/emoji/${nom}`;
    const buf = tar ? readFileSync(resolve(cwd, tar)) : await ol(url, t.bayt > 0 ? t.bayt : CHEGARA.jami + 1024 * 1024);
    const h = sha256(buf);
    if (h !== t.sha256) throw new Error(`${tar || url}: sha256 mos emas — örnatilmadi\n  keldi:    ${h}\n  kutilgan: ${t.sha256}`);
    const fayllar = tarOqi(buf), joy = join(ildiz, toplam.toplam, String(o));
    mkdirSync(dirname(joy), { recursive: true });
    const vaqt = mkdtempSync(join(dirname(joy), `.${o}-`)); // şu papka yonida — rename bitta fayl tizimida, atomik
    try {
      for (const f of fayllar) writeFileSync(join(vaqt, f.nom), f.data);
      const eski = existsSync(joy) ? `${vaqt}-eski` : null;
      if (eski) rename(joy, eski);
      // yangi papka joyiga tushmasa — eskisi qaytariladi (aks holda joy boʻsh qolardi; Oqil 18.11)
      try { rename(vaqt, joy); } catch (e) { if (eski && !existsSync(joy)) renameSync(eski, joy); throw e; }
      if (eski) rmSync(eski, { recursive: true, force: true });
    } catch (e) { rmSync(vaqt, { recursive: true, force: true }); throw e; }
    soni += fayllar.length; log(`✓ ${out}/${toplam.toplam}/${o}/ — ${fayllar.length} fayl, ${(buf.length / 1e6).toFixed(1)} MB (sha256 mos)`);
  }
  return { out, fayllar: soni };
}

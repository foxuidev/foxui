// Mijoz loyihasi bilan ishlash: konfiguratsiya, egalik manifesti, AI muhitlari fayllari.
// Egalik manifesti (.foxui/owned.json) — biz yozgan har fayl/blokning xeshi. Yangilashda mijoz o'zgartirgan
// narsaga tegilmaydi: yangi versiya yoniga `.new` bo'lib yoziladi (ECC namunasi, TZ «Yetkazish»).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const PKG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DIST = join(PKG_ROOT, 'dist');
export const sha = s => createHash('sha256').update(s).digest('hex');
export const readJson = (p, fallback) => existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : fallback;
export const pkgVersion = () => readJson(join(PKG_ROOT, 'package.json')).version;
export const registryIndex = () => readJson(join(DIST, 'registry/index.json'));
// nom faqat komponent nomi — «../» bilan boshqa fayl ochilmasin (QA 21.10)
export const registryItem = name => /^[a-z0-9-]+$/.test(String(name)) ? readJson(join(DIST, 'registry', `${name}.json`), null) : null;
export const variantProIndex = () => readJson(join(DIST, 'manifest.json'), {}).pro_variantlar || {};
export function variantBepulFayl(name, dir, ext, index = variantProIndex()) {
  const free = Object.hasOwn(index, name) && readJson(join(DIST, 'manifest.json'), {}).edition !== 'free';
  return join(free ? 'variants-free' : '', dir, `${name}.${ext}`);
}

export async function litsenziyaliVariantlar(name, token = process.env.FOXUI_TOKEN) {
  if (!token) return null;
  const site = readJson(join(DIST, 'manifest.json'), {}).site;
  try {
    const url = new URL('/mcp', site);
    if (url.protocol !== 'https:') return null;
    const response = await fetch(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_component', arguments: { name, qism: 'variantlar' } } }),
    });
    if (!response.ok) return null;
    const { result } = await response.json();
    const data = !result?.isError && JSON.parse(result?.content?.[0]?.text || 'null');
    return data?.name === name ? data.options : null;
  } catch { return null; }
}
export const rulesMd = () => readFileSync(join(DIST, 'ai/rules.md'), 'utf8');
export const changelog = () => readJson(join(DIST, 'changelog.json'), []);
export const tokenNames = () => new Set(readFileSync(join(DIST, 'all-tokens.txt'), 'utf8').split('\n').filter(Boolean));

export class Project {
  constructor(cwd, { dryRun = false, log = console.log } = {}) {
    this.cwd = cwd; this.dryRun = dryRun; this.log = log;
    this.configPath = join(cwd, 'foxui.json');
    this.ownedPath = join(cwd, '.foxui/owned.json');
    this.config = readJson(this.configPath, null);
    this.owned = readJson(this.ownedPath, {});
    this.changes = [];
  }
  get initialized() { return !!this.config; }
  write(rel, content, why) {
    this.changes.push({ path: rel, why });
    if (this.dryRun) return;
    const p = join(this.cwd, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content);
  }
  // Fayl to'liq bizniki (komponent CSS, .cursor/rules/foxui.mdc)
  writeOwnedFile(rel, content, why) {
    const p = join(this.cwd, rel);
    if (existsSync(p)) {
      const current = readFileSync(p, 'utf8');
      if (current === content) return 'same';
      const ours = this.owned[rel];
      if (!ours || sha(current) !== ours) {
        this.write(`${rel}.new`, content, `${why} — siz özgartirgansiz, yangi versiya yoniga yozildi`);
        return 'conflict';
      }
    }
    this.write(rel, content, why);
    this.owned[rel] = sha(content);
    return 'written';
  }
  // Fayl ichidagi blok bizniki (CLAUDE.md, AGENTS.md) — blokdan tashqariga tegilmaydi
  writeOwnedBlock(rel, block, why) {
    const START = '<!-- foxui:start — bu blokni `npx foxui update` yangilaydi -->', END = '<!-- foxui:end -->';
    const p = join(this.cwd, rel);
    const current = existsSync(p) ? readFileSync(p, 'utf8') : '';
    const wrapped = `${START}\n${block.trim()}\n${END}`;
    const re = /<!-- foxui:start[^>]*-->[\s\S]*?<!-- foxui:end -->/;
    const key = `${rel}#block`;
    if (re.test(current)) {
      const existing = current.match(re)[0];
      if (existing === wrapped) return 'same';
      if (this.owned[key] && sha(existing) !== this.owned[key]) {
        this.write(`${rel}.foxui.new`, wrapped + '\n', `${why} — blokni siz özgartirgansiz, yangisi yoniga yozildi`);
        return 'conflict';
      }
      this.write(rel, current.replace(re, wrapped), why);
    } else {
      this.write(rel, (current ? current.replace(/\s*$/, '\n\n') : '') + wrapped + '\n', why);
    }
    this.owned[key] = sha(wrapped);
    return 'written';
  }
  save() {
    if (this.dryRun) return;
    mkdirSync(dirname(this.ownedPath), { recursive: true });
    writeFileSync(this.ownedPath, JSON.stringify(this.owned, null, 2) + '\n');
    writeFileSync(this.configPath, JSON.stringify(this.config, null, 2) + '\n');
  }
}

export const HARNESSES = {
  claude: { file: 'CLAUDE.md', kind: 'block', label: 'Claude Code' },
  agents: { file: 'AGENTS.md', kind: 'block', label: 'AGENTS.md (Codex, Copilot, Zed, Gemini va b.)' },
  cursor: { file: '.cursor/rules/foxui.mdc', kind: 'file', label: 'Cursor' },
};
export function harnessContent(h, md) {
  if (HARNESSES[h].kind === 'file') return `---\ndescription: FoxUI dizayn tizimi qoidalari\nalwaysApply: true\n---\n\n${md}`;
  return md;
}

// ---------- Loyiha tanlovi (WDS Tamoyillar 27.11 «tanlov foydalanuvçida»; 2-bosqiç — Mister Fox «ha» 27.11) ----------
// foxui.json → "tanlov": { "<komponent>": { "<atribut>": "<qiymat>" } } — loyiha variant kartasida tanlagan körinişlar; MCP get_component
// söralgan komponentning tanlovini birinçi beradi. Kalit — pasport öqining atributi (data-loading); atribut oddiy nom bölmasa
// (masalan input «disabled | readonly») — öq nomi (qulf). Pasportdan öq yoki qiymat olib taşlansa — FX-TANLOV-01 (npx foxui check).
const ODDIY_ATTR = /^[a-z][a-z0-9-]*$/;
export const tanlovKalit = (k, o) => ODDIY_ATTR.test(o?.attr || '') ? o.attr : k;
// öqni atribut yoki öq nomi böyiça topadi: [kalit, öq] | null
export function tanlovOq(meta, kalit) {
  for (const [k, o] of Object.entries(meta?.options || {})) if (o.attr === kalit || k === kalit) return [tanlovKalit(k, o), o];
  return null;
}
let _pro = null;
const proNomlar = () => _pro ??= new Set(readJson(join(DIST, 'pro.json'), { components: [] }).components || []);
const obyektmi = x => !!x && typeof x === 'object' && !Array.isArray(x);
// har yozuv: { komponent, kalit, qiymat, ok, sabab?, ai? } — ok:false — yetim (check xatosi, --olib-tashla tozalaydi)
export function tanlovYozuvlar(tanlov, item = registryItem) {
  if (tanlov === undefined) return [];
  if (!obyektmi(tanlov)) return [{ komponent: '', kalit: '', qiymat: '', ok: false, sabab: '«tanlov» obyekt bölişi kerak: { "button": { "data-loading": "text" } }' }];
  const out = [];
  for (const [komponent, at] of Object.entries(tanlov)) {
    const it = item(komponent);
    if (!obyektmi(at)) { out.push({ komponent, kalit: '', qiymat: '', ok: false, sabab: `«${komponent}» uçun { "<atribut>": "<qiymat>" } kerak` }); continue; }
    for (const [kalit, qiymat] of Object.entries(at)) {
      const y = { komponent, kalit, qiymat: String(qiymat), ok: false };
      const oq = it && tanlovOq(it.meta, kalit), v = oq && typeof qiymat === 'string' && (oq[1].values || []).find(x => x.value === qiymat);
      if (!it && proNomlar().has(komponent)) Object.assign(y, { ok: true, pro: true }); // bepul paketda Pro pasporti yöq — tekşirib bölmaydi, yetim emas
      else if (!it) y.sabab = `«${komponent}» komponenti yöq (öçirilgan yoki nomi özgargan)`;
      else if (!oq) y.sabab = `«${komponent}»da «${kalit}» öqi yöq (pasportdan olib taşlangan yoki nomi özgargan)`;
      else if (!v) y.sabab = `«${kalit}» uçun «${qiymat}» qiymati yöq. Bor: ${(oq[1].values || []).map(x => x.value).join(', ')}`;
      else Object.assign(y, { ok: true, kalit: oq[0], ai: v.ai, ...(v.pro ? { variantPro: true } : {}) });
      out.push(y);
    }
  }
  return out;
}

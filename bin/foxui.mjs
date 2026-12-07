#!/usr/bin/env node
// foxui CLI — init, add, build, sync, emoji, update, check, tanla, list, tokens, themes, theme, mcp, yozuv. Bog'liqliksiz (faqat Node ≥ 20).
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { loadDist, markupText, collect, bundle } from '../lib/subset.mjs';
import { join, relative, extname, resolve, dirname, isAbsolute } from 'node:path';
import { Project, HARNESSES, harnessContent, pkgVersion, registryIndex, registryItem, rulesMd, changelog, tokenNames, readJson, DIST, tanlovYozuvlar, tanlovOq, litsenziyaliVariantlar } from '../lib/project.mjs';
import { checkCss, checkUzText, checkHtml, checkSync, checkTanlov, checkAstroConfig, styleBloklari, formatFindings, xatolar, importsOf } from '../lib/guard.mjs';
import { sync as syncProject, lockDrift } from '../lib/sync.mjs';

const argv = process.argv.slice(2);
const cmd = argv[0];
const flags = new Set(argv.filter(a => a.startsWith('--') && !a.includes('=')));
const opt = (name, def) => { const i = argv.indexOf(`--${name}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : def; };
const multi = name => argv.flatMap((a, i) => a === `--${name}` && argv[i + 1] ? [argv[i + 1]] : []);
const VALUE_FLAGS = ['--psql', '--ustun', '--kalit', '--kutilgan', '--qoldir', '--json-kalit', '--zaxira', '--harness', '--dir', '--filter', '--style', '--theme', '--font', '--body', '--out', '--set', '--olcham', '--tar', '--include', '--exclude', '--brand', '--name', '--label'];
const positional = argv.slice(1).filter((a, i, arr) => !a.startsWith('--') && !(i > 0 && VALUE_FLAGS.includes(arr[i - 1])));
const dryRun = flags.has('--dry-run');
const cwd = process.cwd();
const rules = readJson(join(DIST, 'rules.json'), []);

const HELP = `foxui ${pkgVersion()} — FoxUI dizayn tizimi

  npx foxuidev init [--style hard|medium|soft|round] [--theme <mavzu>] [--font <sarlavha>] [--body <matn>] [--harness claude|cursor|agents]... [--dry-run]
      loyihani ulaydi: foxui.json (uslub va rang mavzusi), tanlangan AI muhitlariga qoidalar (standart: agents)
  npx foxuidev themes               rang kutubxonasi: mavzular röyxati (+ brendlar ilhomidagi mavzular)
  npx foxuidev theme --brand "#2563EB" [--name mening-brend] [--label "Brendim"] [--out foxui-theme.css] [--dry-run]
      brend rangingizdan töliq mavzu: neytral, brend şkalasi, pastellar, yoruğ va qoronği rejim (AA kontrast)
  npx foxuidev fonts                şrift kutubxonasi: juftliklar röyxati
  npx foxuidev list                 komponentlar röyxati
  npx foxuidev add <nom>... [--dir foxui] [--dry-run]
      komponent CSS'ini loyihaga nusxalaydi (özgartiriş uçun)
  npx foxuidev build [katalog]... [--out foxui] [--include nom,…] [--exclude nom,…] [--full-tokens] [--dry-run]
      sahifa va kodni körib, faqat işlatilgan komponentlardan bitta foxui.css va bitta foxui.js yiğadi
  npx foxuidev sync [--dry-run] [--force]
      foxui.json «sync» bölimi böyiça şu relizdan nusxa oladi (işlatilgan komponentlar, şablonlar, liboslar, ikonlar)
      va foxui.lock yozadi; nusxa qölda özgartirilgan bölsa töxtaydi (--force — ustidan yozadi)
  npx foxuidev emoji [--out public/emoji] [--set noto3d|native] [--olcham 72,128] [--tar <fayl>]
      emoji töplami loyihaning öz papkasiga: ma'lumot (uz.json) + Noto 3D rasmlari (sha256 bilan tekşiriladi; --tar — oflayn)
  npx foxuidev tanla [<komponent> <atribut>=<qiymat>…] [--olib-tashla] [--dry-run]
      loyiha tanlagan variant körinişi (foxui.json «tanlov»): MCP get_component uni birinçi beradi;
      argumentsiz — röyxat; --olib-tashla — olib taşlaş (komponentsiz — hamma yetim yozuv)
  npx foxuidev update [--dry-run]   özgarişlar röyxati + nusxalarni yangilaş (siz özgartirganiga tegilmaydi)
  npx foxuidev check [yöl]...      CSS va özbekça matnni qoidalarga tekşiradi (xato bölsa çiqiş kodi 1);
                                 yöl berilmasa — foxui.json «check.paths», u ham bölmasa butun loyiha
  npx foxuidev check --baseline     hozirgi topilmalarni foxui-baseline.json ga yozadi: keyin faqat YANGI topilma xato
                                 (eski kod — baseline, yangi kod — qattiq; Qarorlar 01.11, Task #790). FX-SELECT-01 baseline'ga kirmaydi.
  npx foxuidev tokens [--filter radius]
  npx foxuidev mcp                  AI agentlar uçun MCP server (stdio)
  npx foxuidev yozuv "matn"         eski lotin → yangi alifbo (sinaş uçun); --eski, --kirill — yangi alifbodan; --kirilldan — özbek kirilldan yangiga
  npx foxuidev yozuv migrate --psql "<ulanish>" --ustun jadval.ustun[:matn|:html|:json]... [--kalit id|a,b] [--kutilgan N] [--qoldir "Nom,Ibora"] [--json-kalit "days,work_hours"]
      bazadagi matnni yangi alifboga: standart — quruq sinov (özgariş soni, 10 namuna, teskari farq, aralaş söz);
      --yoz --zaxira <papka> — eski qiymatlar zaxiraga (600), bitta tranzaksiya; slug/url/email/telefon ustunlari rad etiladi
      --kutilgan N — quruq sinovdagi QATOR soni («N tasi özgaradi»); boşqa son çiqsa heç narsa yozilmaydi (ROLLBACK)
  npx foxuidev yozuv fayl <yöl|glob>... [--yoz] [--zaxira <papka>] [--kutilgan N] [--tutuq] [--qoldir "Nom"] [--json-kalit "a,b"]
                                 .astro .html .md .mdx .txt .json .ts .js fayllar matnini yangi alifboga; standart — quruq sinov;
                                 --kutilgan N — quruq sinovdagi SÖZ soni («…, N söz»); farq qilsa heç bir fayl yozilmaydi
  npx foxuidev yozuv qaytar --psql "<ulanish>" --zaxira <fayl.json>   zaxiradan tiklaydi (jarayon yarim yolda ölgan bölsa — <fayl>.json.qoralama ham)

Ulaniş: CSS'da  @import "foxuidev";   HTML'da  <html data-fx-personality="medium" data-fx-theme="graphite">`;

function report(project) {
  if (!project.changes.length) { console.log('Özgariş yöq.'); return; }
  console.log(dryRun ? 'Yoziladigan fayllar (--dry-run, heç narsa yozilmadi):' : 'Yozildi:');
  for (const c of project.changes) console.log(`  ${c.path}  — ${c.why}`);
}

function init() {
  const p = new Project(cwd, { dryRun });
  const harness = multi('harness');
  const chosen = harness.length ? harness : (p.config?.harness || ['agents']);
  for (const h of chosen) if (!HARNESSES[h]) { console.error(`Noma'lum muhit: ${h}. Bor: ${Object.keys(HARNESSES).join(', ')}`); process.exit(2); }
  // Uslub (shakl kutubxonasi) va rang mavzusi — bitta tanlov, butun tizim (Ustoz falsafasi, 16.10)
  const mods = readJson(join(DIST, 'tokens.json')).modifiers;
  const style = opt('style', p.config?.personality || 'medium'), theme = opt('theme', p.config?.theme || mods.theme.default);
  if (!mods.personality.contexts[style]) { console.error(`Noma'lum uslub: ${style}. Bor: ${Object.keys(mods.personality.contexts).join(', ')}`); process.exit(2); }
  const font = opt('font', p.config?.font || mods.font.default), body = opt('body', p.config?.body || mods.body.default);
  if (!mods.body.contexts[body]) { console.error(`Noma'lum matn şrifti: ${body}. Bor: ${Object.keys(mods.body.contexts).join(', ')}`); process.exit(2); }
  if (!mods.font.contexts[font]) { console.error(`Noma'lum şrift: ${font}. Bor: ${Object.keys(mods.font.contexts).join(', ')} (npx foxuidev fonts)`); process.exit(2); }
  if (!mods.theme.contexts[theme]) { console.error(`Noma'lum mavzu: ${theme}. Bor: ${Object.keys(mods.theme.contexts).join(', ')} (npx foxuidev themes)`); process.exit(2); }
  p.config = { $schema: `${readJson(join(DIST, 'manifest.json')).site}/schema/foxui.json`, version: pkgVersion(), personality: style, theme, font, body, harness: chosen, dir: p.config?.dir || 'foxui', components: p.config?.components || [] };
  p.write('foxui.json', JSON.stringify(p.config, null, 2) + '\n', 'loyiha sozlamasi');
  for (const h of chosen) {
    const H = HARNESSES[h];
    const content = harnessContent(h, rulesMd());
    if (H.kind === 'file') p.writeOwnedFile(H.file, content, `${H.label} qoidalari`);
    else p.writeOwnedBlock(H.file, content, `${H.label} qoidalari bloki`);
  }
  p.changes = p.changes.filter((c, i, a) => a.findIndex(x => x.path === c.path) === i);
  p.save();
  report(p);
  console.log(`\nKeyingi qadam: CSS'ga  @import "foxuidev";  qöşing va <html data-fx-personality="${style}" data-fx-theme="${theme}" data-fx-font="${font}" data-fx-body="${body}">.${mods.font.labels?.[font]?.css ? `\nSarlavha şrifti: @import "foxuidev/fonts/${font}.css";` : ''}${mods.body.labels?.[body]?.css ? `\nMatn şrifti: @import "foxuidev/fonts/body-${body}.css";` : ''}`);
}

function themes() {
  const t = readJson(join(DIST, 'tokens.json')).modifiers.theme;
  for (const id of Object.keys(t.contexts)) console.log(`${id.padEnd(12)} ${t.labels?.[id]?.label || id}${t.labels?.[id]?.brand ? `  (brend ${t.labels[id].brand})` : ''}${id === t.default ? '  — standart' : ''}`);
  const brands = readJson(join(DIST, 'themes/index.json'), []);
  if (brands.length) { console.log('\nBrendlar ilhomida (alohida fayl: foxui/themes/<nom>.css):'); for (const b of brands) console.log(`${b.id.padEnd(12)} ${b.label}  (brend ${b.brand})`); }
  console.log('\nTanlaş: <html data-fx-theme="…">  yoki  npx foxuidev init --theme …\nÖz brendingiz: npx foxuidev theme --brand "#hex"');
}

// Brend rangidan mavzu (20.10, heroui.pro «Add your brand» kabi): lib/theme.mjs — build va saytdagi generator bilan bir yadro.
async function theme() {
  const { makeTheme, themeCss } = await import('../lib/theme.mjs');
  const brand = opt('brand'), name = opt('name', 'mening-brend'), label = opt('label', 'Brendim');
  if (!/^#?[0-9a-f]{6}$/i.test(brand || '') || !/^[a-z][a-z0-9-]*$/.test(name)) { console.error('Işlatiş: npx foxuidev theme --brand "#2563EB" [--name mening-brend] [--label "Brendim"] [--out foxui-theme.css]'); process.exit(2); }
  const t = makeTheme(brand.startsWith('#') ? brand : '#' + brand, { label });
  const css = themeCss(name, t, readJson(join(DIST, 'theme-template.json')));
  const out = opt('out', `foxui-theme-${name}.css`);
  if (dryRun) { console.log(css); return; }
  writeFileSync(join(cwd, out), css);
  console.log(`Yozildi: ${out} — brend ${t.$extensions.foxui.brand}, tugma ustidagi matn ${t.text['on-brand'].$value === '{color.white}' ? 'oq' : 'töq'}\nUlanish: <link rel="stylesheet" href="${out}">  va  <html data-fx-theme="${name}">`);
}

function fonts() {
  const mods = readJson(join(DIST, 'tokens.json')).modifiers;
  for (const [title, t] of [['Matn (data-fx-body) — etalonlar:', mods.body], ['\nSarlavha (data-fx-font):', mods.font]]) { console.log(title); for (const id of Object.keys(t.contexts)) { const l = t.labels?.[id]; console.log(`${id.padEnd(12)} ${l?.label || id}${l?.metrics ? `  (${[...new Set(Object.values(l.metrics).map(m => m.family))].join(' + ')})` : ''}${id === t.default ? '  — standart' : ''}`); } }
  console.log('\nTanlaş: <html data-fx-body="…" data-fx-font="…">  yoki  npx foxuidev init --body … --font …');
}

// npx foxuidev tanla — loyiha tanlagan variant (foxui.json «tanlov»; WDS Tamoyillar 27.11, Mister Fox 27.11): MCP get_component uni birinçi beradi.
//   tanla                                  — joriy tanlov röyxati (yetimlari belgilanadi)
//   tanla <komponent> <atribut>=<qiymat>…  — tanlaş (qiymat pasportda bölişi şart)
//   tanla <komponent> [<atribut>] --olib-tashla — olib taşlaş; argumentsiz --olib-tashla — hamma yetim yozuvni tozalaş
async function tanla() {
  const p = join(cwd, 'foxui.json'), cfg = readJson(p, null);
  if (!cfg) { console.error('foxui.json yöq — avval: npx foxuidev init'); process.exitCode = 2; return; }
  const [komp, ...juft] = positional, olib = flags.has('--olib-tashla');
  const t = cfg.tanlov && typeof cfg.tanlov === 'object' && !Array.isArray(cfg.tanlov) ? cfg.tanlov : {};
  const yoz = izoh => {
    for (const k of Object.keys(t)) if (!t[k] || typeof t[k] !== 'object' || !Object.keys(t[k]).length) delete t[k];
    if (Object.keys(t).length) cfg.tanlov = t; else delete cfg.tanlov;
    console.log(`${dryRun ? '[quruq] ' : ''}${izoh}`);
    if (!dryRun) writeFileSync(p, JSON.stringify(cfg, null, 2) + '\n');
  };
  const qator = y => `  ${y.ok ? '✓' : '✗'} ${y.komponent} ${y.kalit}=${y.qiymat}${y.ok ? '' : `  — ${y.sabab}`}`;
  if (!komp && !olib) {
    const y = tanlovYozuvlar(cfg.tanlov);
    console.log(y.length ? `Tanlov (${y.length}):\n${y.map(qator).join('\n')}` : 'Tanlov böş. Tanlaş: npx foxuidev tanla <komponent> <atribut>=<qiymat> (variant kartasi: foxui.dev/design-system/<komponent>/#variantlar)');
    if (y.some(x => !x.ok)) process.exitCode = 1; return;
  }
  if (!komp && olib) {
    const yetim = tanlovYozuvlar(cfg.tanlov).filter(y => !y.ok);
    for (const y of yetim) { if (!y.komponent) { for (const k of Object.keys(t)) delete t[k]; break; } if (!Object.hasOwn(t, y.komponent)) continue; if (!y.kalit) delete t[y.komponent]; else delete t[y.komponent][y.kalit]; }
    return yoz(yetim.length ? `Yetim tanlov olib taşlandi (${yetim.length}):\n${yetim.map(qator).join('\n')}` : 'Yetim tanlov yöq.');
  }
  if (olib) {
    // Object.hasOwn (Oqil 27.11): «__proto__» kabi nom prototipga tuşmasin — delete Object.prototype[…] bölib qolardi
    if (!Object.hasOwn(t, komp)) { console.log(`«${komp}» tanlovi yöq.`); return; }
    if (!juft.length) { delete t[komp]; return yoz(`«${komp}» tanlovi olib taşlandi.`); }
    for (const a of juft) { const k = a.split('=')[0], oq = registryItem(komp) && tanlovOq(registryItem(komp).meta, k); delete t[komp][k]; if (oq) delete t[komp][oq[0]]; }
    return yoz(`«${komp}»: ${juft.map(a => a.split('=')[0]).join(', ')} olib taşlandi.`);
  }
  // bir buyruqda bir necha komponent: «button data-loading=text icon data-container=tile» — '=' siz söz yangi komponent boşlaydi.
  // Hammasi tekşiriladi, keyin bir marta yoziladi (bittasi xato bölsa — heç narsa yozilmaydi)
  const chiq = [], guruh = [];
  for (const a of positional) if (!a.includes('=')) guruh.push([a, []]); else guruh.at(-1)[1].push(a);
  for (const [komp, juft] of guruh) {
  const it = registryItem(komp);
  if (!it) { console.error(`«${komp}» komponenti yöq. Röyxat: npx foxuidev list`); process.exitCode = 2; return; }
  if (!juft.length) { console.error(`Atribut va qiymat kerak: npx foxuidev tanla ${komp} <atribut>=<qiymat>`); process.exitCode = 2; return; }
  for (const a of juft) {
    const i = a.indexOf('='), k = a.slice(0, i), v = a.slice(i + 1), oq = i > 0 && tanlovOq(it.meta, k);
    if (!oq) { console.error(`«${komp}»da «${i > 0 ? k : a}» öqi yöq. Bor: ${Object.entries(it.meta.options || {}).map(([n, o]) => `${o.attr} (${n})`).join(', ') || '—'}`); process.exitCode = 2; return; }
    let q = (oq[1].values || []).find(x => x.value === v);
    if (!q) { console.error(`«${oq[0]}» uçun «${v}» yöq. Bor: ${(oq[1].values || []).map(x => x.value).join(', ')}`); process.exitCode = 2; return; }
    if (q.pro) {
      const options = await litsenziyaliVariantlar(komp);
      const allowed = tanlovOq({ options }, k)?.[1].values.find(x => x.value === v && x.pro === true && !x.qulf && x.ai);
      if (!allowed) { console.error(`«${komp} ${oq[0]}=${v}» — Pro variant. Faol Pro litsenziya kerak (FOXUI_TOKEN).`); process.exitCode = 2; return; }
      q = allowed;
    }
    if (!Object.hasOwn(t, komp)) t[komp] = {}; t[komp][oq[0]] = v; chiq.push(`  ${komp} ${oq[0]}=${v}${q.nom ? ` — ${q.nom}` : ''}${q.ai ? `\n    AI: ${q.ai}` : ''}`);
  }
  }
  yoz(`Tanlandi (foxui.json → tanlov):\n${chiq.join('\n')}`);
}

function list() {
  for (const c of registryIndex().items) console.log(`  ${c.name.padEnd(10)} ${c.status.padEnd(6)} ${c.title} — ${c.description}`);
}

// ---------- build: loyihaga faqat ishlatilgani (bitta CSS + bitta JS) ----------
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.astro', '.svelte-kit', '.output', 'coverage', 'vendor']);
const MARKUP = new Set(['.html', '.htm', '.md']);
const CODE = new Set(['.astro', '.vue', '.svelte', '.jsx', '.tsx', '.js', '.mjs', '.ts', '.php', '.erb', '.twig', '.liquid', '.njk', '.hbs', '.mdx']);
function build() {
  const out = opt('out', 'foxui');
  const roots = positional.length ? positional : ['.'];
  const list = v => (v || '').split(',').map(x => x.trim()).filter(Boolean);
  // .css — faqat token skaneri uchun (Fox RX 24.10: loyiha va şablon CSS'idagi --fx-* tokenlar qisqartirişda yöqolardi)
  const files = [], cssFiles = [];
  const walk = dir => {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, f.name);
      if (f.isDirectory()) { if (!SKIP.has(f.name) && !f.name.startsWith('.') && relative(cwd, p) !== out) walk(p); }
      else if (MARKUP.has(extname(f.name)) || CODE.has(extname(f.name))) files.push(p);
      else if (extname(f.name) === '.css') cssFiles.push(p);
    }
  };
  for (const r of roots) { if (!existsSync(r)) { console.error(`«${r}» topilmadi`); process.exit(2); } statSync(r).isDirectory() ? walk(r) : (extname(r) === '.css' ? cssFiles : files).push(r); }
  const texts = files.map(f => { const t = readFileSync(f, 'utf8'); return MARKUP.has(extname(f)) ? markupText(t) : t; });
  const d = loadDist(DIST);
  const picked = collect(d, texts, { include: list(opt('include')), exclude: list(opt('exclude')) });
  const b = bundle(d, picked, { version: pkgVersion(), label: relative(process.cwd(), cwd) || 'loyiha', refs: [...files, ...cssFiles].map(f => readFileSync(f, 'utf8')), fullTokens: flags.has('--full-tokens') });
  const kb = n => `${(n / 1024).toFixed(1)} KB`, gz = t => gzipSync(t).length;
  const full = readFileSync(join(DIST, 'foxui.css'), 'utf8'), fullJs = readFileSync(join(DIST, 'foxui.js'), 'utf8');
  console.log(`Körildi: ${files.length} fayl. Topildi: ${picked.css.length} komponent, ${picked.js.length} xulq.`);
  if (picked.css.length) console.log(`  CSS: ${picked.css.join(', ')}`);
  if (picked.js.length) console.log(`  JS:  ${picked.js.join(', ')}`);
  if (picked.unknown.length) console.log(`  Tanilmagan fx-* (komponent emas — tekşiring): ${picked.unknown.slice(0, 12).join(', ')}${picked.unknown.length > 12 ? ' …' : ''}`);
  console.log(`  foxui.css: ${kb(gz(b.css))} gzip (toʻliq: ${kb(gz(full))})${b.js ? ` · foxui.js: ${kb(gz(b.js))} gzip (töliq: ${kb(gz(fullJs))})` : ' · JS kerak emas'}`);
  if (dryRun) { console.log('--dry-run: heç narsa yozilmadi.'); return; }
  mkdirSync(join(cwd, out), { recursive: true });
  writeFileSync(join(cwd, out, 'foxui.css'), b.css);
  if (b.js) writeFileSync(join(cwd, out, 'foxui.js'), b.js);
  console.log(`Yozildi: ${out}/foxui.css${b.js ? ` va ${out}/foxui.js` : ''}`);
  console.log(`Ulaniş: <link rel="stylesheet" href="/${out}/foxui.css">${b.js ? `  <script type="module" src="/${out}/foxui.js"></script>` : ''}`);
}

function add() {
  const p = new Project(cwd, { dryRun });
  if (!p.initialized) { console.error('Avval: npx foxuidev init'); process.exit(2); }
  if (!positional.length) { console.error('Qaysi komponent? Masalan: npx foxuidev add button'); process.exit(2); }
  const dir = opt('dir', p.config.dir || 'foxui');
  for (const name of positional) {
    const item = registryItem(name);
    if (!item) { const pro = readJson(join(DIST, 'pro.json'), { components: [] }).components.includes(name); console.error(pro ? `«${name}» — Pro komponent: litsenziya kaliti bilan olinadi. https://foxui.dev/narxlar/` : `«${name}» yöq. Röyxat: npx foxuidev list`); process.exitCode = 2; continue; }
    const r = p.writeOwnedFile(`${dir}/${name}.css`, item.files[0].content, `${item.title} v${item.meta.version}`);
    if (r === 'same') console.log(`  ${name}: allaqaçon eng sönggi`);
    if (!p.config.components.includes(name)) p.config.components.push(name);
  }
  p.config.dir = dir;
  p.save();
  report(p);
}

function sync() {
  let r;
  try { r = syncProject(cwd, { dryRun, force: flags.has('--force'), version: pkgVersion() }); }
  catch (e) { console.error(e.message); process.exit(e.code === 'EDITED' ? 1 : 2); }
  console.log(`FoxUI ${r.from && r.from !== r.version ? `${r.from} → ` : ''}${r.version} → ${r.out}: ${r.picked.css.length} komponent, ${r.picked.js.length} xulq, ${r.files.length} fayl`);
  if (r.picked.unknown.length) console.log(`  Tanilmagan fx-* (FoxUI'da yöq — sörov yoki xato): ${r.picked.unknown.slice(0, 12).join(', ')}${r.picked.unknown.length > 12 ? ' …' : ''}`);
  console.log(r.changed.length ? `${dryRun ? 'Yoziladi (--dry-run)' : 'Yangilandi'}: ${r.changed.join(', ')}` : 'Özgariş yöq.');
  if (r.stale.length) console.log(`${dryRun ? 'Öçiriladi' : 'Öçirildi'} (endi kerak emas): ${r.stale.join(', ')}`);
}

// emoji töplami: ma'lumot (uz.json) paketdan, Noto 3D rasmlari — qadalgan arxivdan (sha256), loyihaning öz papkasiga (lib/emoji-ornat.mjs)
async function emoji() {
  const cfg = readJson(join(cwd, 'foxui.json'), {})?.emoji || {}, out = opt('out', cfg.out);
  if (!out) { console.error('Papka kerak: npx foxuidev emoji --out public/emoji  (yoki foxui.json: { "emoji": { "out": "public/emoji" } })'); process.exit(2); }
  const set = opt('set', cfg.set || 'noto3d'), olchamlar = String(opt('olcham', (cfg.olcham || [72]).join(','))).split(',').map(Number);
  if (!['noto3d', 'native'].includes(set)) { console.error('--set noto3d | native'); process.exit(2); }
  const { emojiOrnat, emojiYukla } = await import('../lib/emoji-ornat.mjs');
  const ol = (url, max) => { console.log(`  yuklanmoqda: ${url}`); return emojiYukla(url, max); };
  try {
    if (dryRun) { console.log(`--dry-run: ${out}/uz.json${set === 'noto3d' ? ` + Noto 3D (${olchamlar.join(', ')} px)` : ''} yoziladi`); return; }
    const r = await emojiOrnat({ cwd, out, dist: DIST, toplam: readJson(join(DIST, 'emoji/toplam.json'), null), set, olchamlar, tar: opt('tar'), sayt: readJson(join(DIST, 'manifest.json')).site, ol, log: console.log });
    console.log(`Tayyor: ${r.fayllar} fayl. Sahifada: <html data-emoji-base="/${out.replace(/^(?:\.\/)?(?:public|static)\//, '')}"> va data-set="noto3d" (fx-emojipicker, data-fx-emoji).`);
  } catch (e) { console.error(e.message); process.exit(1); }
}

function update() {
  const p = new Project(cwd, { dryRun });
  if (!p.initialized) { console.error('Avval: npx foxuidev init'); process.exit(2); }
  const from = p.config.version, to = pkgVersion();
  const newer = changelog().filter(e => cmpVer(e.version, from) > 0);
  console.log(from === to ? `Versiya: ${to} (özgarmagan)` : `Versiya: ${from} → ${to}`);
  for (const e of newer) {
    console.log(`\n${e.version} (${e.date}) — ${e.title}`);
    for (const it of e.items) {
      const mine = it.component && p.config.components.includes(it.component) ? '  ← siz işlatasiz' : '';
      console.log(`  ${it.type === 'breaking' ? '⚠ ' : ''}${it.text}${mine}`);
    }
  }
  let conflicts = 0;
  for (const name of p.config.components) {
    const item = registryItem(name);
    if (!item) { console.log(`  ${name}: yangi versiyada yöq — qölda körib çiqing`); continue; }
    if (p.writeOwnedFile(`${p.config.dir}/${name}.css`, item.files[0].content, `${item.title} → v${to}`) === 'conflict') conflicts++;
  }
  for (const h of p.config.harness) {
    const H = HARNESSES[h];
    const content = harnessContent(h, rulesMd());
    const r = H.kind === 'file' ? p.writeOwnedFile(H.file, content, `${H.label} qoidalari`) : p.writeOwnedBlock(H.file, content, `${H.label} qoidalari bloki`);
    if (r === 'conflict') conflicts++;
  }
  p.config.version = to;
  p.write('foxui.json', JSON.stringify(p.config, null, 2) + '\n', `versiya ${to}`);
  p.save();
  report(p);
  if (conflicts) console.log(`\n${conflicts} ta faylni siz özgartirgansiz — yangi versiya «.new» bölib yoniga yozildi, soliştirib birlaştiring.`);
}

function cmpVer(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
}

function walk(path, out = []) {
  const st = statSync(path);
  if (st.isFile()) { out.push(path); return out; }
  for (const f of readdirSync(path)) {
    // build bilan bir xil istisno + har nuqtali papka (.astro keşi, .svelte-kit, .foxui…): generatsiya va vendor fayllari tekşirilmaydi (Oqil 02.11)
    if (SKIP.has(f) || f.startsWith('.')) continue;
    walk(join(path, f), out);
  }
  return out;
}

const BELGILASH = ['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro', '.php', '.erb', '.twig', '.njk', '.hbs'];
const SELECT_QATTIQ = '2026-11-05T00:00:00+05:00';
const SCROLL_QATTIQ = '2026-11-12T00:00:00+05:00'; // FX-SCROLL-01 check.paths'dan taşqarida (Mister Fox 09.11)
// JS/TS ičidagi HTML (şablon satrlari — FoxOS server/*.mjs; RedFox 02.11): faqat FX-SELECT-01, boşqa HTML qoidalari JS'da soxta topilma beradi
const KOD_HTML = ['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts'];
const faqatSelect = (t, file) => checkHtml(t, { file, rules }).filter(x => x.check === 'select-native');
function check() {
  // doira: buyruqdagi yoʻllar → foxui.json «check.paths» (masalan faqat dashboard: ochiq sayt libosi tekshirilmaydi, Fox RX 21.10) → butun loyiha
  // bo'ş yoki yöq check.paths — hammasi tekşiriladi (fail-closed, Mister Fox 29.10)
  const cfg = readJson(join(cwd, 'foxui.json'), null), doira = (cfg?.check?.paths || []).filter(Boolean);
  const targets = positional.length ? positional : doira.length ? doira : ['.'];
  const tokens = tokenNames();
  const findings = [];
  let n = 0;
  // foxui sync olgan fayllar (foxui.lock) — FoxUI'ning öz komponentlari: bola qoidalari (FX-SCROLL, FX-SPACE…) ularga qöllanmaydi, butunligini
  // FX-SYNC-01 qöriqlaydi (Olim 09.11: «foxui check src» sync nusxasidagi chip.css, tabs.css… ni FX-SCROLL deb uşlardi)
  const sinxF = new Set(Object.keys(readJson(join(cwd, 'foxui.lock'), null)?.files || {}));
  for (const t of targets) {
    if (!existsSync(t)) { console.error(`Topilmadi: ${t}`); process.exit(2); }
    for (const f of walk(t)) {
      const ext = extname(f), rel = relative(cwd, f) || f;
      if (sinxF.has(rel.replace(/\\/g, '/'))) continue;
      if (['.css', '.scss'].includes(ext)) { n++; findings.push(...checkCss(readFileSync(f, 'utf8'), { file: rel, tokens, rules })); }
      // FX-SELECT-01: belgilashli fayllarda yalangʻoch <select> yoʻq
      if (BELGILASH.includes(ext)) {
        const t = readFileSync(f, 'utf8'); n++; findings.push(...checkHtml(t, { file: rel, rules }));
        // <style> bloklari — oddiy CSS fayl kabi (Mister Fox 09.11, FX-SCROLL redfox.uz'da jim qolgan)
        const css = styleBloklari(t); if (css) findings.push(...checkCss(css, { file: rel, tokens, rules }));
      }
      else if (KOD_HTML.includes(ext)) { const t = readFileSync(f, 'utf8'); if (/<select\b/i.test(t)) { n++; findings.push(...faqatSelect(t, rel)); } }
      if (flags.has('--uz') && ['.html', '.md', '.json', '.jsx', '.tsx', '.vue'].includes(ext)) { n++; findings.push(...checkUzText(readFileSync(f, 'utf8'), { file: rel, rules })); }
    }
  }
  if (doira.length) findings.push(...qamrov(doira, cfg));
  // FX-SELECT-01 butun loyihada (Ustoz 02.11: «bizning heç qaysi loyihamizda bunday qadimiy dropdown qolib ketmasligi kerak»): check.paths faqat
  // admin'ni qamrasa ham, ochiq sahifalardagi yalangʻoch <select> topiladi — bu brend libosi emas, UX qoidasi. 05.11 gacha ogohlantiriş, keyin xato
  // (check.qattiq: true — darhol). Faqat select-native; prose va boşqa qoidalar doira bilan qoladi.
  if (doira.length && !positional.length) {
    const ichida = f => doira.some(d => { const r = relative(d, f); return r === '' || (!r.startsWith('..') && !isAbsolute(r)); });
    const qattiqS = cfg?.check?.qattiq === true || Date.now() >= Date.parse(SELECT_QATTIQ);
    for (const f of walk('.')) {
      const e = extname(f); if (!(BELGILASH.includes(e) || KOD_HTML.includes(e)) || ichida(f)) continue;
      const t = readFileSync(f, 'utf8'); if (!/<select\b/i.test(t)) continue;
      n++; for (const x of faqatSelect(t, relative(cwd, f) || f)) findings.push(qattiqS ? x : { ...x, ogoh: true });
    }
    // FX-SCROLL-01 ham butun loyihada (Mister Fox 09.11: redfox.uz WorksBento — check.paths faqat admin, lift körindi; Ustoz: «100 marta
    // kelişgan edik»): doiradan taşqari .css/.scss va <style> bloklarida faqat hscroll-ota. 12.11 gaça ogohlantiriş (egalar tuzatsin,
    // sync branch'i birdan qizil bölmasin), keyin xato; check.qattiq — darhol. FoxUI'ning öz fayllari tekşirilmaydi: foxui sync olganlari
    // (foxui.lock, FX-SYNC-01 qöriqlaydi) va FoxUI yiğgan to'plamlar (bosh izoh «/* FoxUI …» + @layer fx.* — yengil foxui.css, Guli paneli).
    const qattiqSc = cfg?.check?.qattiq === true || Date.now() >= Date.parse(SCROLL_QATTIQ);
    for (const f of walk('.')) {
      const e = extname(f), r = (relative(cwd, f) || f).replace(/\\/g, '/');
      if (ichida(f) || sinxF.has(r)) continue;
      const t = ['.css', '.scss'].includes(e) || BELGILASH.includes(e) ? readFileSync(f, 'utf8') : '';
      if (!t || (/^\s*\/\* FoxUI /.test(t) && /@layer fx\./.test(t))) continue;
      const css = BELGILASH.includes(e) ? styleBloklari(t) : t;
      if (!/overflow|scrollbar-width|scroll-snap/.test(css)) continue;
      // FX-SNAP-01 (22.11) ham butun loyihada — snap'li lenta ko'pincha ochiq sayt CSS'ida (Manbaa, redfox.uz); doim ogohlantiriş
      n++; for (const x of checkCss(css, { file: r, tokens, rules }).filter(x => x.check === 'hscroll-ota' || x.check === 'snap-lenta')) findings.push(qattiqSc ? x : { ...x, ogoh: true });
    }
  }
  // FX-KESH-01 (Mister Fox 09.11): loyiha ildizidagi Astro config — check.paths'dan qat'i nazar (sayt tezligi, libos emas).
  // Hozircha OGOHLANTIRIŞ (Oqil 09.11 şarti): Manbaa'da 'always' ataylab (31.10: 'auto' bilan 8 ta render-blocking CSS, mobil LCP 3,7 → 5,5 s) —
  // avval CSS bölaklari 1–2 xeshli faylga yiğiladi, keyin xatoga kötariladi. check.qattiq: true — darhol xato.
  const qattiqK = cfg?.check?.qattiq === true;
  for (const f of ['astro.config.mjs', 'astro.config.js', 'astro.config.ts', 'astro.config.mts', 'astro.config.cjs']) {
    const p = join(cwd, f); if (existsSync(p)) { n++; for (const x of checkAstroConfig(readFileSync(p, 'utf8'), { file: f, rules })) findings.push(qattiqK ? x : { ...x, ogoh: true }); }
  }
  // FX-SYNC-01: loyihada foxui.lock boʻlsa — olingan nusxa qoʻlda oʻzgartirilmaganmi
  const lk = lockDrift(cwd);
  if (lk) { n += Object.keys(lk.lock.files || {}).length; findings.push(...checkSync(lk.drift, { rules })); }
  // FX-TANLOV-01 (Mister Fox 27.11): foxui.json «tanlov» pasportga mos — öq/qiymat öçirilsa yoki nomi özgarsa yetim yozuv xato
  if (cfg?.tanlov !== undefined) { const y = tanlovYozuvlar(cfg.tanlov); n += y.length; findings.push(...checkTanlov(y, { rules, text: readFileSync(join(cwd, 'foxui.json'), 'utf8') })); }
  // hujjatlaştirilgan istisno (Qarorlar 30.10 #2, Mister Fox): foxui.json check.istisno: [{ yol, qoida, sabab, qaror }] — faqat şu yöl va qoida(lar),
  // sabab va qaror majburiy, har tekşiruvda sanab çiqariladi (jim emas). Yaroqsiz yozuv — xato. Import zanjirida yöl ildiz fayl (sahifa) böyiça.
  const ist = Array.isArray(cfg?.check?.istisno) ? cfg.check.istisno : [], qoldiq = [], hisob = [];
  const yolN = p => String(p || '').replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '');
  const ichida = (f, y) => !!y && (f === y || f.startsWith(y + '/'));
  ist.forEach((x, i) => { const q = [].concat(x?.qoida || []).filter(Boolean);
    // qaror — tekşirib bölinadigan havola (Oqil): «Qarorlar KK.OO #N», erkin matn («Ustoz aytdi») emas
    if (!yolN(x?.yol) || !q.length || !String(x?.sabab || '').trim() || !/^Qarorlar \d{2}\.\d{2} #\d+$/.test(String(x?.qaror || '').trim())) findings.push({ check: 'istisno-yaroqsiz', id: 'FX-CHECK-03', file: 'foxui.json', line: 1, found: `check.istisno[${i}]`, message: "Istisnoda yol, qoida, sabab majburiy; qaror — «Qarorlar KK.OO #N» formatida.", fix: '{ "yol": "src/pages/admin", "qoida": ["FX-CHECK-02"], "sabab": "…", "qaror": "Qarorlar 30.10 #2" }' });
    else hisob.push({ ...x, yol: yolN(x.yol), qoida: q, n: 0 }); });
  // import zanjiri topilmasi (grup bor) — faqat ildiz (sahifa) böyiça: istisnodagi ildizning layout'i boşqa ildizga ham ötsa, u qizil qoladi (RedFox 11.11)
  const mos = (f, x) => ichida(yolN(f.ildiz), x.yol) || (!f.grup && ichida(yolN(f.file), x.yol));
  const grupN = new Map();
  for (const f of findings) { const h = hisob.find(x => x.qoida.includes(f.id) && mos(f, x)); if (h) { if (!f.grup || !grupN.has(`${h.yol}\0${f.grup}`)) { h.n++; if (f.grup) grupN.set(`${h.yol}\0${f.grup}`, 1); } } else qoldiq.push(f); }
  // bitta CSS — bitta topilma (birinçi istisnosiz ildiz zanjiri bilan); qolgan ildizlar soni izohda emas — baseline izi özgarmasin
  const korildi = new Set();
  findings.length = 0; for (const f of qoldiq) { if (f.grup) { if (korildi.has(f.grup)) continue; korildi.add(f.grup); } const { grup, ...x } = f; findings.push(x); }
  // Baseline (RedFox 02.11, FoxOS ws*.css: 63 eski topilma; Qarorlar 01.11 «eski kod baseline, yangi kodga qattiq»): foxui-baseline.json — izlar
  // (qoida|fayl|topilgan matn, qator raqamisiz — tahrir siljitsa ham turadi; bir xil iz necha marta — son bilan). Faqat kamayadi: tuzatilgan iz
  // «eskirgan» deb aytiladi, qayta yozilganda çiqib ketadi. FX-SELECT-01 (yalangʻoch dropdown) baseline'ga heç qaçon kirmaydi (Ustoz 02.11).
  const BL = join(cwd, 'foxui-baseline.json'), iz = f => [f.id || f.check, String(f.file || '').replace(/\\/g, '/'), String(f.found || '').replace(/\s+/g, ' ').trim()].join('|');
  const baseOlmaydi = f => f.check === 'select-native' || f.id === 'FX-SELECT-01';
  // CI'da --baseline rad (Oqil 02.11): har yurişda joriy xatolarni muzlatib, himoyani öldirmasin — baseline faqat qölda, lokal
  if (flags.has('--baseline') && process.env.CI) { console.error("«--baseline» CI'da ishlamaydi: CI faqat «npx foxuidev check». Baseline'ni lokal yarating va commit qiling."); process.exit(2); }
  if (flags.has('--baseline')) {
    const sanoq = {}; for (const f of xatolar(findings)) if (!baseOlmaydi(f)) sanoq[iz(f)] = (sanoq[iz(f)] || 0) + 1;
    writeFileSync(BL, JSON.stringify({ $izoh: "npx foxuidev check --baseline — eski topilmalar; yangi kodda xato bölsa baribir yiqiladi. Qöl bilan qöşmang, faqat kamaytiring.", yaratilgan: new Date().toISOString().slice(0, 10), izlar: sanoq }, null, 2) + '\n');
    console.error(`Baseline: ${Object.values(sanoq).reduce((a, b) => a + b, 0)} ta eski topilma → foxui-baseline.json`);
  }
  const base = readJson(BL, null)?.izlar;
  if (base && typeof base === 'object') {
    const qolgan = { ...base }; let yashirildi = 0; const yangi = [];
    for (const f of findings) { const k = iz(f); if (!f.ogoh && !baseOlmaydi(f) && qolgan[k] > 0) { qolgan[k]--; yashirildi++; } else yangi.push(f); }
    findings.length = 0; findings.push(...yangi);
    const eskir = Object.values(qolgan).reduce((a, b) => a + (b > 0 ? b : 0), 0);
    (flags.has('--json') ? console.error : console.log)(`Baseline: ${yashirildi} ta eski topilma o'tkazildi${eskir ? `; ${eskir} tasi tuzatilgan — «npx foxuidev check --baseline» bilan ro'yxatni qisqartiring` : ''}.`);
  }
  if (hisob.length) (flags.has('--json') ? console.error : console.log)(hisob.map(h => `Istisno: ${h.yol} — ${h.qoida.join(', ')} — ${h.n} ta topilma o'tkazildi (sabab: ${h.sabab}; qaror: ${h.qaror})`).join('\n'));
  if (flags.has('--json')) { console.log(JSON.stringify(findings, null, 2)); }
  else if (findings.length) console.error(formatFindings(findings));
  const xn = xatolar(findings).length, on = findings.length - xn;
  if (xn) { if (!flags.has('--json')) console.error(`\n${xn} ta xato${on ? `, ${on} ta ogohlantiriş` : ''}, ${n} ta fayl tekşirildi.`); process.exit(1); }
  // --json: stdout faqat JSON (boşqa vosita öqiydi) — xulosa stderr'ga
  (flags.has('--json') ? console.error : console.log)(`Toza: ${n} ta fayl tekşirildi${on ? ` (${on} ta ogohlantiriş — yuqorida)` : ''}.`);
}

// FX-CHECK-01/02 (Mister Fox, Oqil 29.10): check.paths — oq röyxat. Undan taşqarida qolgan admin|kabinet|dashboard yöli
// va röyxatdagi sahifa (layout, komponent orqali ham) import qilgan tekşirilmagan CSS — xato: brend CSS dashboard'ga yetmasin.
const BELGI = ['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro', '.php', '.erb', '.twig', '.njk', '.hbs'];
const KOD = [...BELGI, '.js', '.mjs', '.ts', '.css', '.scss'];
const QAMROV_QATTIQ = '2026-11-05T00:00:00+05:00';
function qamrov(doira, cfg) {
  const norm = p => relative(cwd, resolve(cwd, p)).split('\\').join('/');
  const ichida = (rel, roots) => roots.some(r => r === '' || rel === r || rel.startsWith(r + '/'));
  const roots = doira.map(norm), vendor = [norm(cfg?.sync?.out || 'src/vendor/foxui')];
  const tekshir = rel => ichida(rel, roots) || ichida(rel, vendor);
  const out = [], qoldi = new Set();
  for (const f of walk(cwd)) {
    const rel = norm(f);
    if (!['.css', '.scss', ...BELGI].includes(extname(f)) || tekshir(rel)) continue;
    const seg = rel.split('/'), k = seg.findIndex(x => /^(?:[Aa]dmin|[Kk]abinet|[Dd]ashboard)(?![a-z])/.test(x));
    if (k >= 0) qoldi.add(seg.slice(0, k + 1).join('/'));
  }
  for (const q of qoldi) out.push({ check: 'qamrov', file: 'foxui.json', line: 1, found: `${q} — check.paths'da yöq` });
  // import zanjiri: röyxatdagi fayllardan loyiha içidagi importlar böylab (node_modules va paketlar — yöq)
  const yech = (from, spec) => {
    let p;
    if (/^\.{1,2}\//.test(spec)) p = resolve(dirname(from), spec);
    else if (/^[~@]\//.test(spec)) p = join(cwd, 'src', spec.slice(2));
    else if (spec.startsWith('/') && !spec.startsWith('//')) p = [join(cwd, spec), join(cwd, 'public', spec)].find(existsSync) || join(cwd, spec);
    else return null;
    if (existsSync(p) && statSync(p).isFile()) return p;
    for (const e of ['.astro', '.jsx', '.tsx', '.js', '.ts', '.mjs', '.vue', '.svelte', '/index.astro', '/index.js', '/index.ts']) if (existsSync(p + e)) return p + e;
    return null;
  };
  // Har ildiz (check.paths dagi fayl) öz zanjiri bilan yuriladi (RedFox 11.11): umumiy layout ikki ildizdan kelsa, ikkalasi ham hisobga olinadi —
  // aks holda birinçi (istisnodagi) ildiz ikkinçisining buzilişini yopib qöyardi. Boşqa ildiz faylida yuriş töxtaydi (u öz ildizi bilan yuriladi).
  // Topilma — har (CSS, ildiz) uçun; ekranda bitta CSS bir marta (istisnodan keyin, check() da `grup` böyiça).
  const ota = new Map(), navbat = [], ildizlar = new Set(), K = (f, r) => `${f}\0${r}`;
  for (const t of doira) if (existsSync(t)) for (const w of walk(t)) { const f = resolve(cwd, w); if (KOD.includes(extname(f)) && !ildizlar.has(f)) { ildizlar.add(f); ota.set(K(f, f), null); navbat.push([f, f]); } }
  // FX-CHECK-02 — arxitekturaviy topilma (admin brend layout'ini meros oladi): 05.11 gacha ogohlantiriş, keyin xato (Oqil 29.10); check.qattiq: true — darhol
  const qattiq = cfg?.check?.qattiq === true || Date.now() >= Date.parse(QAMROV_QATTIQ);
  const aytildi = new Set();
  while (navbat.length) {
    const [f, ild] = navbat.shift();
    let matn; try { matn = readFileSync(f, 'utf8'); } catch { continue; }
    for (const { spec, line } of importsOf(matn)) {
      const p = yech(f, spec);
      if (!p || p.includes('/node_modules/') || !KOD.includes(extname(p))) continue;
      const rel = norm(p);
      if (rel.startsWith('..')) continue;
      if (['.css', '.scss'].includes(extname(p)) && !tekshir(rel)) {
        if (aytildi.has(K(rel, ild))) continue;
        aytildi.add(K(rel, ild));
        const zanjir = []; for (let x = K(f, ild); x; x = ota.get(x)) zanjir.unshift(norm(x.split('\0')[0]));
        out.push({ check: 'qamrov-import', ogoh: !qattiq, file: norm(f), ildiz: zanjir[0], grup: rel, line, found: `${rel} (zanjir: ${zanjir.join(' → ')})` });
      } else if (!ildizlar.has(p) && !ota.has(K(p, ild))) { ota.set(K(p, ild), K(f, ild)); navbat.push([p, ild]); }
    }
  }
  return withRules(out);
}
const withRules = f => f.map(x => { const r = rules.find(y => y.check === x.check); return r ? { ...x, id: r.id, message: r.rule, fix: r.fix, why: r.why, source: r.source } : x; });

function tokens() {
  const t = readJson(join(DIST, 'tokens.json'));
  const f = opt('filter', '');
  for (const [k, v] of Object.entries(t.base)) if (k.includes(f)) console.log(`${k}: ${v}`);
}

// Yangi alifbo (Qaror 22.10 #4, #7): matnni sinash, bazani bir marta oʻgirish va zaxiradan qaytarish
async function yozuv() {
  const sub = positional[0];
  try {
    if (sub === 'migrate') {
      const { migrate } = await import('../lib/yozuv-migrate.mjs');
      const qoldir = (opt('qoldir', '') || '').split(',').map(s => s.trim()).filter(Boolean);
      const yoz = flags.has('--yoz') && !dryRun;
      console.log(yoz ? 'YOZIŞ — zaxira bilan, bitta tranzaksiya' : 'QURUQ SINOV — bazaga heç narsa yozilmaydi (yoziş: --yoz --zaxira <papka>)');
      const jsonKalit = (opt('json-kalit', '') || '').split(',').map(s => s.trim()).filter(Boolean);
      migrate({ psql: opt('psql'), ustun: multi('ustun'), kalit: opt('kalit', 'id'), qoldir, jsonKalit, yoz, zaxira: opt('zaxira'), kutilgan: opt('kutilgan') });
    } else if (sub === 'fayl') {
      const { faylMigrate } = await import('../lib/yozuv-fayl.mjs');
      const ro = s => (opt(s, '') || '').split(',').map(x => x.trim()).filter(Boolean);
      const yoz = flags.has('--yoz') && !dryRun, naqsh = positional.slice(1);
      if (!naqsh.length) throw new Error('fayl, papka yoki glob kerak: npx foxuidev yozuv fayl "src/**/*.astro"');
      console.log(yoz ? 'YOZIŞ' : 'QURUQ SINOV — heç narsa yozilmaydi (yoziş: --yoz, git toza bölmasa --zaxira <papka>)');
      const r = faylMigrate({ naqsh, yoz, zaxira: opt('zaxira'), tutuq: flags.has('--tutuq'), qoldir: ro('qoldir'), jsonKalit: ro('json-kalit'), kutilgan: opt('kutilgan') });
      if (yoz && r.rad.length) process.exitCode = 1;
    } else if (sub === 'qaytar') {
      const { qaytar } = await import('../lib/yozuv-migrate.mjs');
      if (!opt('zaxira')) throw new Error('--zaxira <fayl.json> kerak');
      qaytar({ psql: opt('psql'), zaxira: opt('zaxira') });
    } else {
      const L = await import('../lib/yozuv.mjs'), s = positional.join(' ');
      if (!s) { console.log(HELP); process.exitCode = 2; return; }
      console.log(flags.has('--kirilldan') ? L.kirilldan(s) : flags.has('--kirill') ? L.kirillga(s) : flags.has('--eski') ? L.eskiga(s) : L.yangiga(s));
    }
  } catch (e) { console.error(`xato: ${e.message.split('\n')[0]}`); process.exitCode = 1; }
}

switch (cmd) {
  case 'init': init(); break;
  case 'list': list(); break;
  case 'themes': themes(); break;
  case 'theme': await theme(); break;
  case 'fonts': fonts(); break;
  case 'add': add(); break;
  case 'build': build(); break;
  case 'sync': sync(); break;
  case 'emoji': await emoji(); break;
  case 'update': update(); break;
  case 'check': check(); break;
  case 'tanla': await tanla(); break;
  case 'tokens': tokens(); break;
  case 'mcp': (await import('../lib/mcp.mjs')).serve(); break;
  case 'yozuv': await yozuv(); break;
  case '--version': case '-v': console.log(pkgVersion()); break;
  default: console.log(HELP); if (cmd && cmd !== 'help' && cmd !== '--help') process.exitCode = 2;
}

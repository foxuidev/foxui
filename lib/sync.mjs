// `npx foxui sync` — bola loyiha FoxUI'ni bitta yoʻl bilan oladi (Qarorlar 21.10 #7: hamma dashboard 100 % FoxUI).
// Manba — shu CLI'ning oʻz dist'i: qaysi versiyadagi foxui ishga tushsa, oʻsha reliz olinadi (ish papkasidan emas).
// Sozlama — foxui.json ichidagi «sync» boʻlimi; natija — sozlangan papkaga yigʻilgan fayllar va foxui.lock (versiya + har fayl xeshi).
// Olingan fayl qoʻlda oʻzgartirilmaydi: oʻzgartirilgan boʻlsa sync toʻxtaydi (--force bilan ustidan yozadi), `npx foxui check` xato beradi.
//
//   "sync": {
//     "out": "src/vendor/foxui",          // yigʻiladigan papka
//     "scan": ["src"],                    // fx-* va data-fx-* qidiriladigan papkalar (shu papka va out oʻqilmaydi)
//     "include": [], "exclude": [],       // skaner topmagan yoki keraksiz komponentlar
//     "tokens": "slim" | "full",          // faqat ishlatilgan tokenlar (standart) yoki hammasi
//     "modes": true,                      // false — libos almashtirgich yoʻq sayt: mavzu/uslub bloklari olib tashlanadi; ["edge"] — faqat shu oʻqlar
//     "scheme": "system",                 // "attr" — rejim faqat data-fx-scheme bilan: tizimning qorongʻi rejimiga qaralmaydi
//                                         //        (@media prefers-color-scheme bloklari olib tashlanadi — Fox MB 21.10)
//     "split": false,                     // true — bitta foxui.css oʻrniga tokens.css + base.css + components/<nom>.css + behaviors/<nom>.js
//                                         //        + index.css (hammasini @import qiladi; sahifalab ulaydigan loyiha — o'lchamasdan ulamasin)
//                                         //        (sahifa faqat keraklisini import qiladi — Manbaa usuli)
//     "templates": ["crm", "task"],       // shablonlar: <out>/templates/<nom>.mjs (+ .css)
//     "lib": ["slug", "yozuv", "sana"],   // yordamchi yadrolar: <out>/lib/<nom>.mjs (+ slug.sql) — manzil, yozuv, sana; shablon importlari oʻzi qoʻshiladi
//     "themes": ["telegram"],             // brend libosi fayllari: <out>/themes/<nom>.css
//     "icons": ["house", "plus"] | "all"  // <out>/icons.json — faqat roʻyxatdagilari + shablonlar ishlatadigan ikonlar (oʻzi) va lib/ikon.mjs (sprite)
//   }
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync, rmSync } from 'node:fs';
import { join, dirname, relative, extname, resolve, sep, isAbsolute } from 'node:path';
import { loadDist, markupText, collect, bundle, slimTokens } from './subset.mjs';
import { sha, readJson, PKG_ROOT, DIST } from './project.mjs';

export const LOCK = 'foxui.lock';
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.astro', '.svelte-kit', '.output', 'coverage']);
const TEXT = new Set(['.html', '.htm', '.md', '.astro', '.vue', '.svelte', '.jsx', '.tsx', '.js', '.mjs', '.ts', '.php', '.erb', '.twig', '.liquid', '.njk', '.hbs', '.mdx', '.css']);
const MARKUP = new Set(['.html', '.htm', '.md']);

// Lock'dagi har fayl hozir ham oʻsha xeshdami — qoʻlda tahrir qilingan yoki oʻchirilganlar roʻyxati
export function lockDrift(cwd) {
  const lock = readJson(join(cwd, LOCK), null);
  if (!lock) return null;
  const drift = [];
  for (const [rel, h] of Object.entries(lock.files || {})) {
    const p = join(cwd, rel);
    if (!existsSync(p)) drift.push({ file: rel, why: 'öçirilgan' });
    else if (sha(readFileSync(p, 'utf8')) !== h) drift.push({ file: rel, why: 'qölda özgartirilgan' });
  }
  return { lock, drift };
}

// @media (prefers-color-scheme: …) { … } bloklarini (ichma-ich qavslar bilan) olib tashlaydi
export function stripSystemScheme(css) {
  let out = '', i = 0;
  for (let at; (at = css.indexOf('@media (prefers-color-scheme', i)) >= 0;) {
    out += css.slice(i, at);
    let j = css.indexOf('{', at), depth = 1;
    for (j++; depth && j < css.length; j++) depth += css[j] === '{' ? 1 : css[j] === '}' ? -1 : 0;
    i = j;
  }
  return out + css.slice(i);
}

export function sync(cwd, { dryRun = false, force = false, version, log = console.log } = {}) {
  const cfg = readJson(join(cwd, 'foxui.json'), null)?.sync;
  if (!cfg) throw new Error('foxui.json ichida «sync» boʻlimi yoʻq. Namuna: { "sync": { "out": "src/vendor/foxui", "scan": ["src"] } }');
  const out = cfg.out || 'src/vendor/foxui';
  // yoʻl loyiha ichida: «a/../../x» ham ushlanadi (QA 21.10)
  const ichida = p => { const r = resolve(cwd, p); return r.startsWith(resolve(cwd) + sep); };
  if (isAbsolute(out) || !ichida(out)) throw new Error(`sync.out loyiha ichida boʻlsin: ${out}`);

  // Avvalgi nusxa qoʻlda oʻzgartirilganmi — ustidan jimgina yozilmaydi
  const prev = lockDrift(cwd);
  const edited = (prev?.drift || []).filter(d => d.why !== 'öçirilgan');
  if (edited.length && !force) {
    const e = new Error(`FoxUI nusxasi qölda özgartirilgan — özgariş FoxUI'ga sörov bölib borsin (loyihada emas):\n${edited.map(d => `  ${d.file}`).join('\n')}\nUstidan yoziş: npx foxui sync --force`);
    e.code = 'EDITED'; throw e;
  }

  // Skan: loyiha kodi (out papkasi oʻqilmaydi) + tanlangan shablonlar (ular ham fx-* ishlatadi)
  const texts = [];
  const walk = dir => {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, f.name);
      if (f.isDirectory()) { if (!SKIP.has(f.name) && !f.name.startsWith('.') && relative(join(cwd, out), p) !== '') walk(p); }
      else if (TEXT.has(extname(f.name))) { const t = readFileSync(p, 'utf8'); texts.push(MARKUP.has(extname(f.name)) ? markupText(t) : t); }
    }
  };
  for (const s of cfg.scan || ['src']) { const p = join(cwd, s); if (!existsSync(p)) throw new Error(`sync.scan: «${s}» topilmadi`); statSync(p).isDirectory() ? walk(p) : texts.push(readFileSync(p, 'utf8')); }

  const files = {};
  const tplSrc = n => [join(PKG_ROOT, 'templates', `${n}.mjs`), join(PKG_ROOT, 'templates', `${n}.css`), join(DIST, 'templates', `${n}.css`)];
  // shablon boşqa shablonni import qilsa (tahrir.mjs → ./admin.mjs) — u ham özi olinadi (Fox RX 29.10: qölda qöşişga töğri kelardi)
  const navbat = [...(cfg.templates || [])], olindi = new Set();
  while (navbat.length) {
    const n = navbat.shift(); if (olindi.has(n)) continue; olindi.add(n);
    const [mjs, css, built] = tplSrc(n);
    if (!existsSync(mjs)) throw new Error(`Şablon yöq: ${n}`);
    files[`templates/${n}.mjs`] = readFileSync(mjs, 'utf8');
    for (const m of files[`templates/${n}.mjs`].matchAll(/from '\.\/([\w-]+)\.mjs'/g)) navbat.push(m[1]);
    const c = existsSync(css) ? css : existsSync(built) ? built : null;
    if (c) files[`templates/${n}.css`] = readFileSync(c, 'utf8');
    texts.push(files[`templates/${n}.mjs`], files[`templates/${n}.css`] || '');
  }
  const LIB = ['slug', 'yozuv', 'sana', 'globus', 'blokmatn', 'bosqich-ikonlar', 'ikon', 'sw', 'karkas', 'avatar', 'graf', 'skrol', 'ai-katalog', 'emoji'];
  // shablon import qilgan yadro (../lib/sana.mjs) — oʻzi qoʻshiladi, aks holda loyihada import buziladi
  const libKerak = new Set(cfg.lib || []);
  for (const [f, t] of Object.entries(files)) if (f.startsWith('templates/') && f.endsWith('.mjs')) for (const m of t.matchAll(/from '\.\.\/lib\/([\w-]+)\.mjs'/g)) libKerak.add(m[1]);
  for (const n of libKerak) {
    if (!LIB.includes(n)) throw new Error(`sync.lib: «${n}» yoʻq (bor: ${LIB.join(', ')})`);
    files[`lib/${n}.mjs`] = readFileSync(join(PKG_ROOT, 'lib', `${n}.mjs`), 'utf8');
    // lib ham skanerlanadi (Olim 25.10): globus tokenlarni JS'da oʻqiydi (--fx-viz-map-*) va fx-btn yasaydi — slim tokens.css va komponentlar ularni koʻrsin
    texts.push(files[`lib/${n}.mjs`]);
    for (const q of ['sql', 'd.mts', 'css']) { const f = join(PKG_ROOT, 'lib', `${n}.${q}`); if (existsSync(f)) files[`lib/${n}.${q}`] = readFileSync(f, 'utf8'); }
  }

  const d = loadDist(DIST);
  const picked = collect(d, texts, { include: cfg.include || [], exclude: cfg.exclude || [] });
  if (cfg.split) {
    const rd = f => readFileSync(join(DIST, f), 'utf8'), head = f => `/* FoxUI ${version} — ${f}. Qölda tahrirlamang: npx foxui sync */\n`;
    const parts = [rd('base.css'), ...picked.css.map(c => rd(`components/${c}.css`))], jsSrc = picked.js.map(x => rd(`behaviors/${x}.js`));
    const tokens = cfg.tokens === 'full' ? rd('tokens.css') : slimTokens(rd('tokens.css'), [...parts, ...jsSrc, ...texts].join('\n'), { modes: cfg.modes ?? true });
    files['tokens.css'] = head('tokens.css') + tokens;
    files['base.css'] = head('base.css') + parts[0];
    for (const c of picked.css) files[`components/${c}.css`] = head(`components/${c}.css`) + rd(`components/${c}.css`);
    for (const x of picked.js) files[`behaviors/${x}.js`] = head(`behaviors/${x}.js`).replace('/*', '//').replace(' */', '') + rd(`behaviors/${x}.js`);
    // index.css (Tojir 31.10: product.css ulanib badge.css ulanmagan — stiker ikoni kartaning yarmini egalladi): bitta kirish fayli —
    // tokens, base va sync olgan HAMMA komponent; loyiha komponentlarni bittalab tanlamaydi, şablon bogʻliqligi tushib qolmaydi
    // Diqqat (Oqil 31.10): index.css HAMMA olingan komponentni har sahifaga ulaydi — sahifalab ulaydigan (inline CSS, LCP chegarasi) loyiha uni o'lchamasdan ulamasin
    files['index.css'] = head('index.css') + '/* Hamma olingan komponentni ulaydi. Sahifalab ulaydigan loyiha (inline CSS, LCP chegarasi) — ölçamasdan ulamang; aks holda components/<nom>.css ni özingiz tanlang. */\n' + ['tokens.css', 'base.css', ...picked.css.map(c => `components/${c}.css`)].map(f => `@import "./${f}";`).join('\n') + '\n';
  } else {
    const b = bundle(d, picked, { version, label: 'loyiha', refs: texts, fullTokens: cfg.tokens === 'full', modes: cfg.modes ?? true });
    files['foxui.css'] = b.css.replace('npx foxui build', 'npx foxui sync');
    if (b.js) files['foxui.js'] = b.js.replaceAll('npx foxui build', 'npx foxui sync');
  }

  for (const n of cfg.themes || []) {
    const p = join(DIST, 'themes', `${n}.css`);
    if (!existsSync(p)) throw new Error(`Libos fayli yöq: ${n} (bor: ${readJson(join(DIST, 'themes/index.json'), []).map(t => t.id).join(', ')})`);
    files[`themes/${n}.css`] = readFileSync(p, 'utf8');
  }
  // şablon işlatadigan ikonlar (Olim 29.10) — ic('sign-out'), || 'circle', DAR_IC kabi xaritalar: şablondagi ikon nomiga teng har satr literal;
  // ortiqçasi (masalan, 'list' boşqa ma'noda) faqat bir necha bayt — bola sprite'i böş qolmasligi muhimroq
  const shablonMjs = Object.entries(files).filter(([f]) => f.startsWith('templates/') && f.endsWith('.mjs')).map(([, t]) => t);
  if (cfg.icons || shablonMjs.length) {
    const all = readJson(join(DIST, 'icons.json'));
    const names = cfg.icons === 'all' ? Object.keys(all.icons) : [...(cfg.icons || [])];
    const miss = names.filter(n => !all.icons[n]);
    if (miss.length) throw new Error(`FoxUI'da ikon yöq: ${miss.join(', ')} — kerak bölsa FoxUI'ga sörov`);
    if (cfg.icons !== 'all') for (const t of shablonMjs) for (const m of t.matchAll(/'([a-z0-9-]+)'/g)) for (const k of [m[1], ...(t.includes("'-fill'") ? [m[1] + '-fill'] : [])]) if (all.icons[k] && !names.includes(k)) names.push(k);
    if (names.length) {
      files['icons.json'] = JSON.stringify({ ...all, icons: Object.fromEntries(names.map(n => [n, all.icons[n]])) }, null, 2) + '\n';
      files['lib/ikon.mjs'] = readFileSync(join(PKG_ROOT, 'lib', 'ikon.mjs'), 'utf8');
    }
  }

  if (cfg.scheme === 'attr') for (const f of Object.keys(files)) if (f.endsWith('.css')) files[f] = stripSystemScheme(files[f]);

  // Yozish: yangi lock; avvalgi lock'da boʻlib, endi kerak boʻlmagan fayllar oʻchiriladi
  const lock = { $comment: 'npx foxui sync yozadi — qölda özgartirmang', version, components: picked.css, behaviors: picked.js, files: {} };
  for (const [rel, text] of Object.entries(files)) lock.files[`${out}/${rel}`] = sha(text);
  const stale = Object.keys(prev?.lock.files || {}).filter(f => !lock.files[f]);
  const changed = Object.entries(files).filter(([rel, text]) => { const p = join(cwd, out, rel); return !existsSync(p) || readFileSync(p, 'utf8') !== text; }).map(([rel]) => `${out}/${rel}`);
  if (!dryRun) {
    for (const [rel, text] of Object.entries(files)) { const p = join(cwd, out, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); }
    for (const f of stale) {
      if (!ichida(f)) { log(`  ötkazib yuborildi (loyihadan taşqarida): ${f}`); continue; }
      rmSync(join(cwd, f), { force: true });
      // boʻshab qolgan papka (masalan themes/) ham ketadi — out'ning oʻzigacha
      for (let dir = dirname(join(cwd, f)); dir.startsWith(join(cwd, out) + '/') && existsSync(dir) && !readdirSync(dir).length; dir = dirname(dir)) rmSync(dir, { recursive: true });
    }
    writeFileSync(join(cwd, LOCK), JSON.stringify(lock, null, 2) + '\n');
  }
  return { out, from: prev?.lock.version || null, version, picked, changed, stale, files: Object.keys(files) };
}

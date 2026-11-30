// Loyihaga faqat ishlatilgan FoxUI (Ustoz 19.10): sahifalar va kod koʻrib chiqiladi, qaysi fx-* komponent va data-fx-* xulq
// ishlatilgani topiladi, shulardan bitta CSS va bitta JS yigʻiladi. Har sahifaga alohida fayl emas — umumiy fayl bir marta
// yuklanadi va brauzer xotirasidan olinadi. Bogʻliqliksiz (faqat Node). Ishlatadi: `npx foxui build`, foxui.dev landing'i.
//
// Egalik: komponent pasport anatomiyasidagi klasslarga ega (fx-site-footer__slots → site-footer). Xulq oʻzi yaratadigan
// klasslar ham hisobga olinadi (xulq fayli koʻrib chiqiladi), xulq bogʻliqliklari — behaviors/manifest.json.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const TOKEN = /(?<![\w-])fx-([a-z0-9]+(?:-[a-z0-9]+)*)/g;
const BEHAVIOR = /data-fx-([a-z0-9]+)(?![\w-])/g;

export function loadDist(dist) {
  const reg = join(dist, 'registry');
  const comps = new Set(), own = {};
  for (const f of readdirSync(reg).filter(f => f.endsWith('.json'))) {
    const item = JSON.parse(readFileSync(join(reg, f), 'utf8'));
    comps.add(item.name);
    for (const a of item.meta?.anatomy || []) {
      const m = String(a.selector).match(/\.fx-([a-z0-9]+(?:-[a-z0-9]+)*)/);
      if (m) (own[m[1].split('__')[0]] ??= new Set()).add(item.name);
    }
  }
  // Zaxira egalik: pasportda yozilmagan, lekin komponent CSS'ida selektor boshida turgan klass (masalan, yordamchi qator) — oʻsha komponentniki
  for (const c of comps) {
    const f = join(dist, 'components', `${c}.css`); if (!existsSync(f)) continue;
    for (const [, r] of readFileSync(f, 'utf8').matchAll(/(?:^|[{},]\s*)\.fx-([a-z0-9]+(?:-[a-z0-9]+)*)/gm)) { const root = r.split('__')[0]; if (!comps.has(root) && !own[root]) (own[root] = new Set()).add(c); }
  }
  // Atribut bilan ulanadigan effektlar: [data-fx~="spotlight"] → shu CSS egasi (effects)
  const attr = {};
  for (const c of comps) {
    const f = join(dist, 'components', `${c}.css`); if (!existsSync(f)) continue;
    for (const [, v] of readFileSync(f, 'utf8').matchAll(/\[data-fx[~|^*]?="?([a-z0-9-]+)/g)) (attr[v] ??= new Set()).add(c);
  }
  const deps = JSON.parse(readFileSync(join(dist, 'behaviors/manifest.json'), 'utf8')).deps;
  // base.css har doim ichida — uning klasslari (fx-sr-only…) «tanilmagan» emas
  const base = new Set([...readFileSync(join(dist, 'base.css'), 'utf8').matchAll(/\.fx-([a-z0-9]+(?:-[a-z0-9]+)*)/g)].map(m => m[1].split('__')[0]));
  // Nomli import (Fox RX 24.10: `import { fxConfirm } from '/foxui.js'` — dialog xulqi tushib qolardi): eksport nomi → xulq fayli
  const exportsOf = {};
  for (const b of Object.keys(deps)) {
    const f = join(dist, 'behaviors', `${b}.js`); if (!existsSync(f)) continue;
    for (const [, n] of readFileSync(f, 'utf8').matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([\w$]+)/gm)) (exportsOf[n] ??= new Set()).add(b);
  }
  return { dist, comps, own, attr, deps, base, exportsOf };
}

// Markup (HTML, Markdown): faqat class va data-fx-* atributlari hamda <script> ichi — koʻrinadigan matndagi «fx-nom» yozuvi hisobga olinmaydi.
export function markupText(html) {
  const cls = [...html.matchAll(/\s(?:class|className)\s*=\s*["']([^"']*)["']/g)].map(m => m[1].split(/\s+/).map(c => ` ${c}`).join('')).join(' ');
  const attrs = [...html.matchAll(/\s(data-fx-[a-z0-9]+|data-fx\s*=\s*["'][^"']*["'])/g)].map(m => m[1]).join(' ');
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).join('\n');
  return `${cls} ${attrs}\n${scripts}`;
}

export function collect(d, texts, { include = [], exclude = [] } = {}) {
  const css = new Set(), js = new Set(), unknown = new Set();
  const scan = (text, user = true) => {
    for (const [, t] of text.matchAll(TOKEN)) {
      const root = t.split('__')[0];
      const owners = [...(d.comps.has(root) ? [root] : []), ...(d.own[root] || [])];
      if (owners.length) for (const c of owners) css.add(c); else if (user && !d.base.has(root)) unknown.add(root);
    }
    for (const [, n] of text.matchAll(BEHAVIOR)) if (d.deps[n]) js.add(n);
    for (const [, v] of text.matchAll(/data-fx\s*=\s*["']([^"']*)["']/g)) for (const w of v.split(/\s+/)) for (const c of d.attr[w] || []) css.add(c);
    for (const [, names] of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*["'][^"']*foxui(?:\.js|\.mjs)?["']/g))
      for (const n of names.split(',').map(s => s.trim().split(/\s+as\s+/)[0]).filter(Boolean)) for (const b of d.exportsOf?.[n] || []) js.add(b);
  };
  for (const t of texts) scan(t);
  for (const n of include) { if (d.comps.has(n)) css.add(n); if (d.deps[n.replace(/-/g, '')]) js.add(n.replace(/-/g, '')); }
  // skrol — asos xulqi (base.css bilan doim): gorizontal çiziq faqat surilganda (Ustoz 29.10); bola bundle'iga ham tuşadi (avval faqat foxui.dev'da edi)
  if (d.deps.skrol && !exclude.includes('skrol')) js.add('skrol');
  // sahifa — asos xulqi (05.11 #14): Astro ClientRouter almaşuvida xulqlar qayta ulanadi, <html> sozlamalari saqlanadi
  if (d.deps.sahifa && !exclude.includes('sahifa')) js.add('sahifa');
  // xulqlar bogʻliqligi va xulq yaratadigan klasslar — barqaror boʻlguncha
  for (let size = -1; size !== css.size + js.size;) {
    size = css.size + js.size;
    for (const b of [...js]) { for (const dep of d.deps[b]) js.add(dep); for (const c of d.comps) if (c.replace(/-/g, '') === b) css.add(c); if (b !== 'skrol' && b !== 'sahifa') scan(readFileSync(join(d.dist, 'behaviors', `${b}.js`), 'utf8'), false); }   // skrol — asos xulqi, uning selektorlari komponent tortmaydi
  }
  for (const n of exclude) { css.delete(n); js.delete(n.replace(/-/g, '')); }
  const cssList = [...css].filter(c => existsSync(join(d.dist, 'components', `${c}.css`))).sort();
  return { css: cssList, js: [...js].sort(), unknown: [...unknown].filter(u => !/^(scheme|theme|personality|font|body|density|edge|motion|i)$/.test(u)).sort() };   // i — ikon id'lari (#fx-i-…)
}

// Yengil tokenlar (Manbaa taklifi, 19.10): tokens.css'dan faqat komponentlar, xulqlar va loyiha matnlari tilga olgan --fx-* va
// ular bogʻliq boʻlganlar (yopiq toʻplam) qoladi; boʻsh qolgan bloklar olib tashlanadi. JS'dagi `--fx-viz-${…}` kabi yasaladigan
// nomlar — shu boshlanishdagi hammasi qoladi. Mavzu, uslub, rejim bloklari saqlanadi (faqat keraksiz qatorlari ketadi).
// modes: false — mavzu, uslub, shrift, zichlik, chegara, harakat bloklari ham olib tashlanadi (sayt bitta libosda, almashtirgich yoʻq; Fox RX 19.10);
// modes: ["edge", …] — faqat shu oʻqlar qoladi
export function slimTokens(tokens, usedText, { modes = true } = {}) {
  // standart blok (selektorida :root bor — masalan «:root, [data-fx-personality="medium"]») qoladi: undagi qiymatlar standart rejimniki (Fox RX 21.10: maydon ramkasi, control-h, motion yoʻqolardi)
  // modes: ["edge"] — faqat koʻrsatilgan oʻqlar bloklari qoladi (Fox MB 21.10: Manbaa bitta libosda, lekin chegara oʻqi kerak — gibrid, chiziqsiz)
  const keepAx = Array.isArray(modes) ? modes : modes ? null : [];
  if (keepAx) tokens = tokens.replace(/(^|\n)[ \t]*[^{}\n]*\[data-fx-(?:theme|personality|font|body|density|edge|motion|type)[^{}]*\{[^{}]*\}/g, m => {
    const sel = m.slice(0, m.indexOf('{')); if (/:root/.test(sel)) return m;
    const ax = sel.match(/\[data-fx-([a-z]+)/)?.[1]; return ax && keepAx.includes(ax) ? m : ''; });
  const deps = new Map();
  for (const [, n, v] of tokens.matchAll(/(--fx-[\w-]+)\s*:\s*([^;{}]*);/g)) { const s = deps.get(n) || new Set(); for (const [m] of v.matchAll(/--fx-[\w-]+/g)) s.add(m); deps.set(n, s); }
  const prefixes = [...usedText.matchAll(/(--fx-[\w-]*)\$\{/g)].map(m => m[1]);
  const stack = [...usedText.matchAll(/--fx-[\w-]+/g)].map(m => m[0]), keep = new Set();
  for (const n of deps.keys()) if (prefixes.some(p => n.startsWith(p))) stack.push(n);
  while (stack.length) { const n = stack.pop(); if (keep.has(n)) continue; keep.add(n); for (const m of deps.get(n) || []) stack.push(m); }
  let out = tokens.replace(/[ \t]*(--fx-[\w-]+)\s*:\s*[^;{}]*;[ \t]*\n?/g, (m, n) => (keep.has(n) ? m : ''));
  for (let prev; prev !== out;) { prev = out; out = out.replace(/(^|[;{}]\s*)[^;{}@/]+\{\s*\}/g, '$1').replace(/@(media|supports|layer)[^{;]*\{\s*\}/g, ''); }
  return out;
}

/** Bitta to'plamda har lib yadrosi (// @lib-boshi n … // @lib-oxiri n) bir marta qoladi — birinçisi; keyingilari olib taşlanadi (var + || bilan baribir bir marta quriladi). */
export const libBir = t => { const bor = new Set(); return t.replace(/\/\/ @lib-boshi (\w+)\n[\s\S]*?\/\/ @lib-oxiri \1\n/g, (m, n) => bor.has(n) ? '' : (bor.add(n), m)); };

export function bundle(d, { css, js }, { version = '', label = 'loyiha', refs = [], fullTokens = false, modes = true, componentPath = c => `components/${c}.css` } = {}) {
  const rd = p => readFileSync(join(d.dist, p), 'utf8');
  const parts = [rd('base.css'), ...css.map(c => rd(componentPath(c)))];
  const jsSrc = js.map(b => rd(`behaviors/${b}.js`)).join('\n');
  const tokens = fullTokens ? rd('tokens.css') : slimTokens(rd('tokens.css'), [...parts, jsSrc, ...refs].join('\n'), { modes });
  const cssText = [`/* FoxUI ${version} — ${label} uçun yiğilgan: ${css.length} komponent (${css.join(', ')})${fullTokens ? '' : ', faqat işlatilgan tokenlar'}. Qölda tahrirlamang — npx foxui build qayta yiğadi. */`,
    tokens, ...parts].join('\n');
  const jsText = !js.length ? '' : libBir(`// FoxUI ${version} — ${label} uçun yiğilgan xulqlar: ${js.join(', ')}. Qölda tahrirlamang — npx foxui build qayta yiğadi.\n` +
    js.map(b => rd(`behaviors/${b}.js`).replace(/^export function/m, 'function')).join('\n') +
    (js.includes('skrol') ? `\nif (typeof document !== 'undefined') skrol(document);` : '') +
    (js.includes('sahifa') ? `\nif (typeof document !== 'undefined') sahifa(document);` : '') +
    `\nconst FX = { ${js.join(', ')} };\nexport function init(scope = document) { for (const [n, fn] of Object.entries(FX)) for (const el of scope.querySelectorAll(\`[data-fx-\${n}]:not([data-fx-ready~="\${n}"])\`)) { fn(el); el.dataset.fxReady = ((el.dataset.fxReady || '') + ' ' + n).trim(); } }\nexport { ${js.join(', ')} };\nif (typeof document !== 'undefined') { document.addEventListener('fx-init', e => init(e.target)); document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', () => init()) : init(); }\n`);
  return { css: cssText, js: jsText };
}

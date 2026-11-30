// Rang mavzusi generatori — bitta brend rangidan toʻliq mavzu (Ustoz falsafasi, 16.10: FoxUI shakl va tizim beradi, rang — Telegram
// mavzulari kabi tanlanadigan kutubxona). Bogʻliqliksiz, brauzerda ham ishlaydi (20.10: saytdagi «Brendingizni qoʻshing» shu fayldan).
//   makeTheme('#2563EB', { label: 'Okean' }) → DTCG mavzu obyekti (tokens/themes/*.tokens.json bilan bir xil shakl)
//   themeCss('mening-brend', theme, template) → CSS: yorugʻ + qorongʻi bloklar (build'dagi mavzu bloklari bilan bir xil shakl)
// template — dist/theme-template.json (build yozadi): mavzu bloki qayta e'lon qiladigan hamma token (hosilalar bilan).
// Ishlatuvchilar: scripts/theme.mjs (fayl yozadi), scripts/build.mjs (brend mavzulari alohida CSS), `npx foxui theme`, sayt.
import { hexToOklch, oklchToHex, contrast } from './color.mjs';

// Yorugʻlik zinapoyasi: hamma mavzuda bir xil (Radix/Tailwind qonuniyati — «N-pogʻona» har tusda bir xil kontrast)
const BRAND_L = { 50: 0.97, 100: 0.935, 200: 0.875, 300: 0.8, 400: 0.715, 500: 0.635, 600: 0.56, 700: 0.49, 800: 0.42, 900: 0.35, 950: 0.27 };
const NEUTRAL_L = { 25: 0.988, 50: 0.975, 100: 0.955, 200: 0.92, 300: 0.87, 400: 0.715, 500: 0.53, 600: 0.445, 700: 0.375, 800: 0.275, 900: 0.215, 950: 0.18 };
const HUES = { yellow: 92, pink: 350, blue: 255, coral: 38, green: 140, purple: 300 };
const hueDist = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

export function makeTheme(brandHex, { label = 'Brend', pastels } = {}) {
  brandHex = String(brandHex).toUpperCase();
  if (!/^#[0-9A-F]{6}$/.test(brandHex)) throw new Error(`Brend rangi #RRGGBB koʻrinishida boʻlsin: ${brandHex}`);
  const [bL, bC, bH] = hexToOklch(brandHex);
  // toʻyinganlik oʻrtada eng katta, chetlarda kamayadi
  const chromaAt = L => bC * Math.max(0.18, 1 - Math.abs(L - 0.6) * 1.9);
  const brand = Object.fromEntries(Object.entries(BRAND_L).map(([s, L]) => [s, oklchToHex(L, chromaAt(L), bH)]));
  // Brendning oʻzi: yorugʻligi eng yaqin pogʻonaga aynan qoʻyiladi (mijoz logosi rangi oʻzgarmaydi)
  const solid = ['500', '600', '700'].reduce((a, s) => Math.abs(BRAND_L[s] - bL) < Math.abs(BRAND_L[a] - bL) ? s : a, '600');
  brand[solid] = brandHex;
  const neutral = Object.fromEntries(Object.entries(NEUTRAL_L).map(([s, L]) => [s, oklchToHex(L, L > 0.9 ? 0.005 : 0.011, bH)]));
  // Pastellar: kanonik 6 tus, yaqinlari brendga biroz tortilgan; brend tusiga eng yaqini — brend tusida
  const nearest = Object.keys(HUES).reduce((a, k) => hueDist(HUES[k], bH) < hueDist(HUES[a], bH) ? k : a, 'yellow');
  const pastel = Object.fromEntries(Object.entries(HUES).map(([k, h], i) => {
    if (pastels?.[i]) return [k, pastels[i].toUpperCase()];
    // yaqin tuslargina brendga 10 % tortiladi (uzoq tusni tortish rangni buzadi: sariq → limon)
    const d = (((bH - h + 540) % 360) - 180);
    const hue = k === nearest ? bH : Math.abs(d) < 90 ? h + d * 0.1 : h;
    return [k, oklchToHex(k === 'yellow' ? 0.89 : 0.86, k === 'yellow' ? 0.11 : 0.085, hue)];
  }));
  const on = hex => contrast('#FFFFFF', hex) >= 4.5 ? '{color.white}' : '{color.neutral.950}';
  // Fokus halqasi va brend matni sahifa fonida yetarli kontrastli boʻlsin (UI ≥ 3, matn ≥ 4,5): kerak boʻlsa toʻqroq pogʻona
  const firstStep = (from, min, bg) => ['500', '600', '700', '800', '900'].filter(s => Number(s) >= Number(from)).find(s => contrast(brand[s], bg) >= min) || '900';
  const focusLight = firstStep(solid, 3, neutral[25]), textLight = firstStep(Math.max(Number(solid), 700), 4.5, neutral[25]);
  const darkSolid = '400', railSel = '500';
  return {
    $description: `«${label}» — brend ${brandHex}. FoxUI mavzu generatori (lib/theme.mjs) bilan yaratilgan; qölda sozlansa, şu izohga yozing.`,
    $extensions: { foxui: { label, brand: brandHex, swatches: [neutral[25], brandHex, ...Object.values(pastel).slice(0, 4)] } },
    color: {
      neutral: Object.fromEntries(Object.entries(neutral).map(([s, v]) => [s, { $value: v }])),
      brand: Object.fromEntries(Object.entries(brand).map(([s, v]) => [s, { $value: v }])),
      pastel: Object.fromEntries(Object.entries(pastel).map(([k, v]) => [k, { $value: v }])),
    },
    text: { 'on-brand': { $value: on(brand[solid]) }, brand: { $value: `{color.brand.${textLight}}` }, 'on-rail-selected': { $value: on(brand[railSel]) } },
    bg: { 'brand-solid': { $value: `{color.brand.${solid}}` }, 'brand-solid-hover': { $value: `{color.brand.${Number(solid) + 100}}` }, 'brand-solid-active': { $value: `{color.brand.${Math.min(Number(solid) + 200, 900)}}` }, 'brand-subtle': { $value: '{color.brand.50}' }, rail: { $value: 'color-mix(in oklab, {color.brand.950} 70%, {color.neutral.950})' }, 'rail-selected': { $value: `{color.brand.${railSel}}` } },
    border: { color: { focus: { $value: `{color.brand.${focusLight}}` } } },
    // grafik: 2-rol — asosiy brend rangi (WDS «Grafiklar»)
    viz: { brand: { $value: `{color.brand.${textLight}}` } },
    dark: {
      text: { 'on-brand': { $value: on(brand[darkSolid]) }, brand: { $value: '{color.brand.300}' } },
      bg: { 'brand-solid': { $value: `{color.brand.${darkSolid}}` }, 'brand-solid-hover': { $value: '{color.brand.300}' }, 'brand-solid-active': { $value: '{color.brand.200}' }, 'brand-subtle': { $value: 'color-mix(in oklab, {bg.brand-solid} 20%, {bg.surface})' } },
      border: { color: { focus: { $value: `{color.brand.${darkSolid}}` } } },
      viz: { brand: { $value: `{color.brand.${darkSolid}}` } },
    },
  };
}

// DTCG obyekt → [css nom, css qiymat] (yorugʻ va qorongʻi alohida); {a.b} → var(--fx-a-b)
export function themeDecls(theme, P = 'fx') {
  const name = id => `--${P}-${id.replace(/\./g, '-')}`, val = v => String(v).replace(/\{([^}]+)\}/g, (_, id) => `var(${name(id)})`);
  const walk = (o, path, out) => { for (const [k, v] of Object.entries(o)) { if (k.startsWith('$') || !v || typeof v !== 'object') continue; if ('$value' in v) out.push([name([...path, k].join('.')), val(v.$value)]); else walk(v, [...path, k], out); } return out; };
  const { dark = {}, ...light } = theme;
  return { light: walk(light, [], []), dark: walk(dark, [], []) };
}

// Mavzu bloklari — build (scripts/build.mjs, tokens.css'dagi mavzular) bilan bir xil shakl: yorugʻ blok (+ ichki yorugʻ hudud),
// tizim qorongʻi boʻlsa, va aniq qorongʻi rejim. Ichma-ich ishlaydi: <div data-fx-theme="…"> sahifaning bir qismida ham kiyinadi.
export function themeBlocks(id, light, dark, { P = 'fx', attr = `data-${P}-theme`, schemeAttr = `data-${P}-scheme` } = {}) {
  const d = (pairs, ind = '  ') => pairs.map(([k, v]) => `${ind}${k}: ${v};`).join('\n');
  const t = `[${attr}="${id}"]`;
  // tashqi mavzuning ichki yorugʻ/qorongʻi hudud qoidasi oʻz mavzusi bor elementga tegmaydi; element ustidagi mavzu + rejim — ustun (20.10)
  let css = `${t}, ${t}[${schemeAttr}="light"], ${t} [${schemeAttr}="light"]:not([${attr}]) {\n${d(light)}\n}\n`;
  if (dark.length) {
    css += `@media (prefers-color-scheme: dark) {\n  ${t}:not([${schemeAttr}="light"], [${schemeAttr}="light"] *) {\n${d(dark, '    ')}\n  }\n}\n`;
    css += `${t}[${schemeAttr}="dark"], ${t} [${schemeAttr}="dark"]:not([${attr}]), [${schemeAttr}="dark"] ${t}:not([${schemeAttr}="light"]) {\n${d(dark)}\n}\n`;
  }
  return css;
}

// Brend rangidan tayyor CSS (template — dist/theme-template.json): mavzu oʻzi yozgan tokenlar shablondagi qiymat ustidan yoziladi,
// qolganlari (hosila — xom rangga suyangan ma'noli tokenlar) shablondan oʻzgarishsiz olinadi.
export function themeCss(id, theme, template, opts = {}) {
  const P = template.prefix || opts.P || 'fx';
  const own = themeDecls(theme, P), merge = (base, over) => { const m = new Map(base); for (const [k, v] of over) m.set(k, v); return [...m]; };
  return `/* ${theme.$extensions?.foxui?.label || id} — FoxUI mavzusi, brend ${theme.$extensions?.foxui?.brand || ''}. lib/theme.mjs bilan yaratilgan. */\n@layer ${P}.tokens {\n${themeBlocks(id, merge(template.light, own.light), merge(template.dark, own.dark), { P, ...opts })}}\n`;
}

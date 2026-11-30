// Rang matematikasi (bogʻliqliksiz, brauzerda ham ishlaydi): sRGB ↔ OKLab/OKLCH, color-mix(in oklab), WCAG 2 kontrasti.
// lib/theme.mjs (mavzu generatori), build'dagi kontrast qoʻriqchisi va saytdagi «Brendingizni qoʻshing» ishlatadi.
const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export const hexToRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const rgbToHex = rgb => '#' + rgb.map(c => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();

export function hexToOklab(hex) {
  const [r, g, b] = hexToRgb(hex).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function oklabToLinear([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
export const oklabToHex = lab => rgbToHex(oklabToLinear(lab).map(gam));

export function hexToOklch(hex) {
  const [L, a, b] = hexToOklab(hex);
  return [L, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360];
}
// sRGB gamutidan chiqsa — to'yinganlik kamaytiriladi (tus va yorug'lik saqlanadi)
export function oklchToHex(L, C, H) {
  const h = (H * Math.PI) / 180;
  for (let c = C; c >= 0; c -= 0.002) {
    const rgb = oklabToLinear([L, c * Math.cos(h), c * Math.sin(h)]);
    if (rgb.every(v => v >= -0.0005 && v <= 1.0005)) return rgbToHex(rgb.map(gam));
  }
  return oklabToHex([L, 0, 0]);
}

// color-mix(in oklab, A p%, B) — CSS bilan bir xil (ikkinchi rang ulushi 100 − p)
export function mixOklab(hexA, pct, hexB) {
  const A = hexToOklab(hexA), B = hexToOklab(hexB), t = pct / 100;
  return oklabToHex(A.map((v, i) => v * t + B[i] * (1 - t)));
}

const relLum = hex => { const [r, g, b] = hexToRgb(hex).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function contrast(a, b) {
  const [x, y] = [relLum(a), relLum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// Hal qilingan qiymat (hex yoki ichma-ich color-mix) → hex. Boshqa narsa bo'lsa null.
export function evalColor(v) {
  v = String(v).trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(v)) return ('#' + [...v.slice(1)].map(c => c + c).join('')).toUpperCase();
  const m = v.match(/^color-mix\(in oklab,\s*(.+)\)$/);
  if (!m) return null;
  // eng tashqi vergul bo'yicha ikki qismga bo'lish
  let depth = 0, cut = -1;
  for (let i = 0; i < m[1].length; i++) { const ch = m[1][i]; if (ch === '(') depth++; else if (ch === ')') depth--; else if (ch === ',' && !depth) { cut = i; break; } }
  if (cut < 0) return null;
  const left = m[1].slice(0, cut).trim(), right = m[1].slice(cut + 1).trim();
  // ulush: «40%» yoki tugma qiymati qoʻyilgan «calc(0 * 100%)» (knob bilan bogʻlangan token, masalan bg.page ← knob.page-tint)
  let lp = left.match(/^(.*)\s+([\d.]+)%$/);
  const lc = !lp && left.match(/^(.*)\s+calc\(\s*([\d.]+)\s*\*\s*([\d.]+)%\s*\)$/);
  if (lc) lp = [null, lc[1], String(Number(lc[2]) * Number(lc[3]))];
  const a = evalColor(lp ? lp[1] : left), b = right === 'transparent' ? null : evalColor(right);
  if (!a || !b) return null;
  return mixOklab(a, lp ? Number(lp[2]) : 50, b);
}

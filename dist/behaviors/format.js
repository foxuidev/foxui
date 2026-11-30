// Formatlash yordamchisi (4-toʻlqin 4.23): son, pul (soʻm), foiz, bayt, birlik, ixcham son, sana va nisbiy vaqt — bitta funksiya, oʻzbekcha.
// fxFormat(qiymat, tur, { decimals, currency, unit, style, base, sign, now }) → matn. Turlar: number · compact · currency · percent · bytes ·
// unit · date · time · relative. Minglar oraligʻi — boʻlinmas boʻsh joy (1 250 000), kasr — vergul (1,2), manfiy — «−» (U+2212).
// Brauzer ICU'sidagi uz ma'lumotiga tayanmaydi (ba'zi brauzerda chala) — natija hamma joyda bir xil.
// Ulanish: <data class="fx-format" data-fx-format data-type="bytes" value="1258291">1258291</data> yoki
// <time class="fx-format" data-fx-format data-type="relative" datetime="…">. Parametrlar data-* da (data-decimals, data-currency …);
// value/datetime oʻzgarsa matn qayta yoziladi. JS'siz — element ichidagi matn (zaxira) koʻrinadi.
const FXF_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
const FXF_CUR = { UZS: 'söm', USD: '$', EUR: '€', RUB: '₽', KZT: '₸' };
const fxfPad = n => String(n).padStart(2, '0');
function fxfNum(n, max = 0, min = 0) {
  if (!Number.isFinite(n)) return '—';
  const neg = n < 0 && Math.abs(n).toFixed(max) !== (0).toFixed(max);
  let [i, f = ''] = Math.abs(n).toFixed(max).split('.');
  f = f.replace(/0+$/, ''); while (f.length < min) f += '0';
  return (neg ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + (f ? ',' + f : '');
}
function fxfDate(d, style) {
  if (style === 'short') return `${fxfPad(d.getDate())}.${fxfPad(d.getMonth() + 1)}.${d.getFullYear()}`;
  const day = `${d.getDate()} ${FXF_MONTHS[d.getMonth()]}`;
  return style === 'day' ? day : `${day} ${d.getFullYear()}`;
}
function fxFormat(value, type = 'number', o = {}) {
  const dec = o.decimals != null && o.decimals !== '' ? +o.decimals : null;
  const sign = (n, s) => (o.sign && n > 0 ? '+' : '') + s;
  if (type === 'date' || type === 'time' || type === 'datetime' || type === 'relative') {
    const d = value instanceof Date ? value : new Date(value); if (isNaN(d)) return String(value ?? '');
    const hm = `${fxfPad(d.getHours())}:${fxfPad(d.getMinutes())}`;
    if (type === 'time') return hm;
    if (type === 'datetime') return `${fxfDate(d, o.style)}, ${hm}`;
    if (type === 'date') return fxfDate(d, o.style);
    const now = o.now ? new Date(o.now) : new Date(), sec = Math.round((d - now) / 1000), a = Math.abs(sec);
    if (a < 45) return 'hozirgina';
    if (a > 7 * 86400 && o.style === 'auto') return fxfDate(d);
    const U = [['yil', 31536000], ['oy', 2592000], ['hafta', 604800], ['kun', 86400], ['soat', 3600], ['daqiqa', 60]];
    const [u, s] = U.find(x => a >= x[1]) || U[5], k = Math.max(1, Math.round(a / s));
    if (u === 'kun' && k === 1) return sec < 0 ? 'keça' : 'ertaga';
    return sec < 0 ? `${k} ${u} oldin` : `${k} ${u}dan keyin`;
  }
  const n = typeof value === 'number' ? value : parseFloat(String(value).replace(/[\s\u00a0]/g, '').replace(',', '.'));
  if (!Number.isFinite(n)) return String(value ?? '');
  switch (type) {
    case 'currency': {
      const c = (o.currency || 'UZS').toUpperCase();
      return sign(n, `${fxfNum(n, dec ?? (c === 'UZS' ? 0 : 2), dec ?? (c === 'UZS' ? 0 : 2))}\u00a0${FXF_CUR[c] || c}`);
    }
    case 'percent': {
      const p = o.scale === '100' || o.scale === 100 ? n : n * 100;
      return sign(p, `${fxfNum(p, dec ?? (Math.abs(p) < 10 && p % 1 ? 1 : 0))}\u00a0%`);
    }
    case 'bytes': {
      const base = +o.base || 1024, U = ['bayt', 'KB', 'MB', 'GB', 'TB'];
      let v = Math.abs(n), i = 0; while (v >= base && i < U.length - 1) { v /= base; i++; }
      return `${n < 0 ? '−' : ''}${fxfNum(v, i ? dec ?? 1 : 0)}\u00a0${U[i]}`;
    }
    case 'compact': {
      const U = [[1e12, 'trln'], [1e9, 'mlrd'], [1e6, 'mln'], [1e3, 'ming']], a = Math.abs(n), u = U.find(x => a >= x[0]);
      return sign(n, u ? `${fxfNum(n / u[0], dec ?? (a / u[0] < 100 ? 1 : 0))}\u00a0${u[1]}` : fxfNum(n, dec ?? 0));
    }
    case 'unit': return sign(n, `${fxfNum(n, dec ?? 2)}${o.unit ? '\u00a0' + o.unit : ''}`);
    default: return sign(n, fxfNum(n, dec ?? 2, o.min ? +o.min : 0));
  }
}
if (typeof window !== 'undefined') window.fxFormat = fxFormat;
export function format(root) {
  const txt = root.textContent.trim(); // zaxira matn — atribut boʻlmasa qiymat shu (keyin matn almashadi, asl qiymat saqlanadi)
  const read = () => root.getAttribute('value') ?? root.getAttribute('datetime') ?? root.dataset.value ?? txt;
  const paint = () => {
    const type = root.dataset.type || 'number', v = read();
    const o = { ...root.dataset, sign: root.hasAttribute('data-sign') }, t = fxFormat(v, type, o);
    if (o.sign) { const n = parseFloat(String(v).replace(',', '.')); root.dataset.trend = n > 0 ? 'up' : n < 0 ? 'down' : 'flat'; }
    if (root.textContent !== t) root.textContent = t;
    if ((type === 'relative' || type === 'date') && !root.title) { const d = new Date(v); if (!isNaN(d)) root.title = fxFormat(d, 'datetime'); }
  };
  paint();
  new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['value', 'datetime', 'data-value', 'data-type', 'data-currency', 'data-decimals', 'data-unit', 'data-sign'] });
  root.fxFormat = paint;
}

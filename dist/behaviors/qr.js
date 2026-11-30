// QR kod (4.143): bogʻliqliksiz kodlovchi — bayt rejimi (UTF-8), xato tuzatish M (≈15 %), versiya 1–10 (213 baytgacha), 8 niqobdan
// eng past jarimalisi. Ulanish: <figure class="fx-qr" data-fx-qr data-value="https://…" [data-label="…"] [data-state="expired|loading"]>.
// Ichidagi .fx-qr__logo (ixtiyoriy) markazga qoʻyiladi (≤ 20 % en), eskirgan holatda .fx-qr__overlay ichidagi [data-qr-refresh] «fx-qr-refresh»
// hodisasini chiqaradi. data-value oʻzgarsa — qayta chiziladi. API: root.fxQr.matrix (boolean[][]), qr.encode(matn) → matritsa.
const QR_EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], QR_BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const qrRaw = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
const qrMul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
function qrEcc(data, deg) {
  const div = new Array(deg).fill(0); div[deg - 1] = 1; let root = 1;
  for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { div[j] = qrMul(div[j], root); if (j + 1 < deg) div[j] ^= div[j + 1]; } root = qrMul(root, 2); }
  const res = new Array(deg).fill(0);
  for (const b of data) { const f = b ^ res.shift(); res.push(0); div.forEach((c, i) => { res[i] ^= qrMul(c, f); }); }
  return res;
}
function fxQrEncode(text) {
  const bytes = [...new TextEncoder().encode(text)];
  let ver = 1;
  for (; ver <= 10; ver++) if (bytes.length * 8 + 12 + (ver >= 10 ? 8 : 0) <= (Math.floor(qrRaw(ver) / 8) - QR_EC[ver] * QR_BLOCKS[ver]) * 8) break;
  if (ver > 10) throw new Error('QR: matn juda uzun (213 baytgaça)');
  const total = Math.floor(qrRaw(ver) / 8), ecLen = QR_EC[ver], nb = QR_BLOCKS[ver], cap = total - ecLen * nb;
  const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  put(4, 4); put(bytes.length, ver >= 10 ? 16 : 8); for (const b of bytes) put(b, 8);
  put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0));
  for (let p = 0xec; data.length < cap; p ^= 0xec ^ 0x11) data.push(p);
  // bloklar va interlivlash
  const shortN = nb - total % nb, shortLen = Math.floor(total / nb), blocks = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k + shortLen - ecLen + (i < shortN ? 0 : 1)); k += d.length; const b = [...d, ...qrEcc(d, ecLen)]; if (i < shortN) b.splice(d.length, 0, 0); blocks.push(b); }
  const words = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - ecLen || j >= shortN) words.push(b[i]); });
  // matritsa
  const size = ver * 4 + 17, M = Array.from({ length: size }, () => new Array(size).fill(false)), F = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4); } };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  if (ver > 1) {
    const n = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2, pos = [6];
    for (let p = size - 7; pos.length < n; p -= step) pos.splice(1, 0, p);
    pos.forEach((a, i) => pos.forEach((b, j) => { if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  }
  const format = mask => {
    const d = mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412, bit = i => ((b >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  format(0);
  if (ver >= 7) { let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (ver << 12) | r; for (let i = 0; i < 18; i++) { const d = ((b >>> i) & 1) === 1, a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, d); set(c, a, d); } }
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - v : v;
      if (!F[y][x] && i < words.length * 8) { M[y][x] = ((words[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
    }
  }
  const MASK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
  const apply = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!F[y][x] && MASK[m](x, y)) M[y][x] = !M[y][x]; };
  const penalty = () => {
    let p = 0, dark = 0;
    const line = get => { let run = 1, prev = get(0); const seq = [prev]; for (let k = 1; k < size; k++) { const c = get(k); seq.push(c); if (c === prev) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else { run = 1; prev = c; } }
      const s = seq.map(Number).join(''); for (const pat of ['10111010000', '00001011101']) { let at = s.indexOf(pat); while (at >= 0) { p += 40; at = s.indexOf(pat, at + 1); } } };
    for (let k = 0; k < size; k++) { line(x => M[k][x]); line(y => M[y][k]); }
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
    for (const r of M) for (const c of r) if (c) dark++;
    return p + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
  };
  let best = 0, bestP = Infinity;
  for (let m = 0; m < 8; m++) { apply(m); format(m); const p = penalty(); if (p < bestP) { bestP = p; best = m; } apply(m); }
  apply(best); format(best);
  return M;
}
export function qr(root) {
  const NS = 'http://www.w3.org/2000/svg';
  let code = root.querySelector('.fx-qr__code');
  if (!code) { code = Object.assign(document.createElement('div'), { className: 'fx-qr__code' }); root.prepend(code); }
  const draw = () => {
    const value = root.dataset.value || '';
    code.querySelector('svg')?.remove();
    let M; try { M = fxQrEncode(value); } catch (e) { root.dataset.state = 'error'; code.title = e.message; return; }
    const n = M.length, q = 4, svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${n + q * 2} ${n + q * 2}`); svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', root.dataset.label || `QR kod: ${value}`);
    let d = ''; M.forEach((row, y) => row.forEach((c, x) => { if (c) d += `M${x + q} ${y + q}h1v1h-1z`; }));
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', 'fx-qr__modules'); svg.append(p);
    code.prepend(svg); root.fxQr = { matrix: M, value };
  };
  root.addEventListener('click', e => { if (e.target.closest('[data-qr-refresh]')) root.dispatchEvent(new CustomEvent('fx-qr-refresh', { bubbles: true, detail: { value: root.dataset.value } })); });
  new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ['data-value'] });
  draw();
}
qr.encode = fxQrEncode;

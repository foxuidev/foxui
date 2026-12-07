// Aylanuvchi raqam (4-toʻlqin 4.35): qiymat oʻzgarganda raqamlar barabandek aylanadi (stat, count, currency).
// <span class="fx-ticker" data-fx-ticker data-value="126400000" [data-decimals="1"] [data-locale="ru-RU"] [data-from="0"]>126 400 000</span>
// Yangi qiymat: el.dataset.value = 131200000 (yoki el.setAttribute). Birinchi aylanish — element koʻrinish maydoniga kirganda.
// Ekran oʻquvchi faqat yakuniy qiymatni oʻqiydi (lentalar aria-hidden); harakat kamaytirilsa — raqam darhol almashadi.
export function ticker(root) {
  const dec = Math.max(0, Math.min(6, parseInt(root.dataset.decimals || '0', 10) || 0));
  // Standart — oʻzbekcha format (126 400 000,5) qoʻlda: brauzer ICU'siz boʻlsa ham bir xil; data-locale berilsa — Intl
  const loc = root.dataset.locale;
  let nf = null;
  if (loc) try { nf = new Intl.NumberFormat(loc, { minimumFractionDigits: dec, maximumFractionDigits: dec }); } catch {}
  const uz = v => { const [i, f] = Math.abs(v).toFixed(dec).split('.'); return (v < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + (f ? ',' + f : ''); };
  const parse = s => { const v = parseFloat(String(s ?? '').replace(/[\s  ]/g, '').replace('−', '-').replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let value = parse(root.dataset.value) ?? parse(root.textContent) ?? 0;
  const sr = document.createElement('span'); sr.className = 'fx-sr-only';
  const track = document.createElement('span'); track.className = 'fx-ticker__track'; track.setAttribute('aria-hidden', 'true');
  root.replaceChildren(sr, track);
  let cols = []; // oʻngdan chapga: { el, reel, digit }
  const make = ch => {
    if (!/\d/.test(ch)) { const el = document.createElement('span'); el.className = 'fx-ticker__sym'; el.textContent = ch; return { el, ch }; }
    const el = document.createElement('span'); el.className = 'fx-ticker__digit';
    const reel = document.createElement('span'); reel.className = 'fx-ticker__reel';
    for (let d = 0; d <= 9; d++) { const s = document.createElement('span'); s.textContent = d; reel.append(s); }
    el.append(reel); return { el, reel, digit: true };
  };
  const draw = (str, roll) => {
    const chars = [...str].reverse();
    const next = chars.map((ch, i) => { const c = cols[i], d = /\d/.test(ch); return c && (d ? c.digit : c.ch === ch) ? c : make(ch); });
    track.replaceChildren(...next.slice().reverse().map(c => c.el));
    const set = () => next.forEach((c, i) => { if (c.digit) { c.el.style.setProperty('--_i', i); c.reel.style.setProperty('--_d', chars[i]); } });
    // yangi ustun 0 dan boshlab aylanishi uchun: avval chiziladi, keyingi kadrda qiymat qoʻyiladi
    if (roll && !still.matches) { track.getBoundingClientRect(); requestAnimationFrame(set); } else set();
    cols = next;
  };
  const text = v => nf ? nf.format(v).replace('-', '−') : uz(v);
  const show = (v, roll) => { sr.textContent = text(v); draw(text(v), roll); };
  const from = parse(root.dataset.from);
  let started = false;
  const start = () => { if (started) return; started = true; if (from != null && !still.matches) { draw(text(from), false); requestAnimationFrame(() => show(value, true)); } else show(value, true); };
  sr.textContent = text(value);
  if (from != null && typeof IntersectionObserver !== 'undefined' && !still.matches) {
    draw(text(from), false);
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); start(); } });
    io.observe(root);
  } else { started = true; show(value, false); }
  new MutationObserver(() => {
    const v = parse(root.dataset.value);
    if (v == null || v === value) return;
    const up = v > value; value = v;
    if (root.hasAttribute('data-trend')) root.dataset.tone = up ? 'up' : 'down';
    if (!started) { sr.textContent = text(v); return; }
    show(v, true);
  }).observe(root, { attributes: true, attributeFilter: ['data-value'] });
}

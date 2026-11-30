// Slider: to'lgan qism foizini --fx-slider-value ga yozadi (input va boshida). Ulanish: <input type="range" class="fx-slider" data-fx-slider>.
// Diapazon (ikki tutqich) / belgilar / pufak: <div class="fx-slider-range" data-fx-slider [data-bubble="always|focus"] [data-ticks] [data-unit="so'm"]>
// Tik: <input class="fx-slider" type="range" data-orientation="vertical" data-fx-slider>. Gistogramma: .fx-slider-range[data-histogram="3,8,12,…"].
// <div class="fx-slider-range__rail"><span class="fx-slider-range__fill"></span></div> <input class="fx-slider" type="range"> ×1–2 <ol class="fx-slider-range__marks"><li data-value="50">50</li>…
export function slider(root) {
  if (!root.classList.contains('fx-slider-range')) {
    // Markazdan (4.94): data-origin="center" — toʻldirish nol (yoki data-zero) nuqtasidan qiymatgacha; aria-valuetext ishora bilan (+20 / −15).
    // Yonidagi <output for="id"> ham shu matnni oladi. Boshlangʻich qiymatga qaytish: ikki marta bosish yoki Delete.
    const center = root.dataset.origin === 'center', unit = root.dataset.unit ? (root.dataset.unit === '%' ? '%' : ' ' + root.dataset.unit) : '';
    const outs = center && root.id ? [...document.querySelectorAll(`output[for~="${root.id}"]`)] : [];
    const upd = () => {
      const min = +root.min || 0, max = +root.max || 100, f = v => ((v - min) / (max - min || 1)) * 100, v = +root.value;
      root.style.setProperty('--fx-slider-value', `${f(v)}%`);
      if (!center) return;
      const z = Math.min(max, Math.max(min, +(root.dataset.zero ?? 0))), a = f(z), b = f(v);
      root.style.setProperty('--fx-slider-zero', `${a}%`); root.style.setProperty('--fx-slider-lo', `${Math.min(a, b)}%`); root.style.setProperty('--fx-slider-hi', `${Math.max(a, b)}%`);
      const d = v - z, t = (d > 0 ? '+' : d < 0 ? '−' : '') + String(Math.abs(d)).replace('.', ',') + unit;
      root.setAttribute('aria-valuetext', t); for (const o of outs) o.textContent = t;
    };
    if (center) {
      const init = root.getAttribute('value') ?? root.dataset.zero ?? '0';
      const reset = () => { root.value = init; upd(); root.dispatchEvent(new Event('input', { bubbles: true })); root.dispatchEvent(new Event('change', { bubbles: true })); };
      root.addEventListener('dblclick', reset);
      root.addEventListener('keydown', e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); reset(); } });
    }
    if (root.dataset.orientation === 'vertical') root.setAttribute('aria-orientation', 'vertical');
    root.addEventListener('input', upd);
    upd();
    return;
  }
  const ins = [...root.querySelectorAll('input[type="range"]')].slice(0, 2); if (!ins.length) return;
  const min = +ins[0].min || 0, max = +ins[0].max || 100, step = +ins[0].step || 1, unit = root.dataset.unit ? ' ' + root.dataset.unit : '';
  const frac = v => (v - min) / (max - min || 1), fmt = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + unit;
  const bub = root.dataset.bubble && root.dataset.bubble !== 'off' ? ins.map(() => { const b = document.createElement('span'); b.className = 'fx-slider-range__bubble'; b.setAttribute('aria-hidden', 'true'); root.append(b); return b; }) : [];
  let marks = root.querySelector('.fx-slider-range__marks');
  if (!marks && root.hasAttribute('data-ticks') && (max - min) / step <= 40) {
    marks = document.createElement('ol'); marks.className = 'fx-slider-range__marks'; marks.setAttribute('aria-hidden', 'true');
    for (let v = min; v <= max; v += step) { const li = document.createElement('li'); li.dataset.value = v; marks.append(li); }
    root.append(marks);
  }
  for (const li of marks?.children || []) li.style.setProperty('--p', frac(+li.dataset.value));
  // Gistogramma (4.95): data-histogram="3,8,12" — har ustuncha oraliqning teng boʻlagi; balandlik eng kattasiga nisbatan
  // boʻsh atribut gistogramma emas: ''.split(',') → [''] → Number('') = 0 edi — butun en boʻylab 2 px chiziq chizilardi (Ustoz 21.10: «tepasiga defekt liniya»)
  const hv = (root.dataset.histogram || '').split(',').map(s => s.trim()).filter(Boolean).map(Number).filter(n => !isNaN(n));
  let hist = null;
  if (hv.length) {
    hist = document.createElement('div'); hist.className = 'fx-slider-range__histogram'; hist.setAttribute('aria-hidden', 'true');
    const top = Math.max(...hv) || 1;
    hist.innerHTML = hv.map(n => `<i style="--h:${(n / top).toFixed(3)}"></i>`).join('');
    root.prepend(hist);
  }
  const upd = ch => {
    if (ins.length === 2 && +ins[0].value > +ins[1].value) (ch === ins[0] ? ins[0] : ins[1]).value = (ch === ins[0] ? ins[1] : ins[0]).value;
    const v = ins.map(i => +i.value), lo = ins.length === 2 ? v[0] : min, hi = v[v.length - 1];
    root.style.setProperty('--fx-range-lo', frac(lo)); root.style.setProperty('--fx-range-hi', frac(hi));
    if (ins.length === 2) ins[0].toggleAttribute('data-top', v[0] > (min + max) / 2);
    ins.forEach((i, k) => { i.setAttribute('aria-valuetext', fmt(v[k])); if (bub[k]) { bub[k].textContent = fmt(v[k]); bub[k].style.setProperty('--p', frac(v[k])); } });
    for (const li of marks?.children || []) li.toggleAttribute('data-in', +li.dataset.value >= lo && +li.dataset.value <= hi);
    if (hist) [...hist.children].forEach((b, k) => { const c = min + (k + 0.5) * (max - min) / hv.length; b.toggleAttribute('data-in', c >= lo && c <= hi); });
    root.dispatchEvent(new CustomEvent('fx-range-change', { bubbles: true, detail: { values: v } }));
  };
  for (const i of ins) i.addEventListener('input', () => upd(i));
  upd();
}

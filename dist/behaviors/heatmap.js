// Faollik xaritasi xulqi: data-start (ISO) dan boshlab data-values (vergul bilan) bo'yicha kunlik kataklarni quradi — ustunlar haftalar (Dushanbadan),
// oy yozuvlari, hafta kunlari yozuvi, daraja 0–4 (0 — yo'q; qolgani data-max yoki eng kattasiga nisbatan) va Kam…Ko'p shkalasi.
// Har katak role="listitem" + aria-label/title «17-oktyabr: 5 ta faollik» (data-unit — «ta faollik»). Tayyor kataklar (.fx-heatmap__cell) berilgan bo'lsa — tegmaydi.
// Ulanish: <div class="fx-heatmap" data-fx-heatmap data-start="2026-06-01" data-values="0,2,5,…">.
export function heatmap(root) {
  if (root.querySelector('.fx-heatmap__cell')) return;
  const MS = 864e5;
  const SHORT = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
  const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
  const [y, m, d] = (root.dataset.start || '').split('-').map(Number);
  const vals = (root.dataset.values || '').split(',').map(s => parseFloat(s) || 0);
  if (!y || !vals.length) return;
  const unit = root.dataset.unit || 'ta faollik';
  const t0 = Date.UTC(y, m - 1, d), lead = (new Date(t0).getUTCDay() + 6) % 7;
  const max = parseFloat(root.dataset.max) || Math.max(...vals, 1);
  const level = v => v <= 0 ? 0 : Math.min(4, Math.ceil(4 * v / max));
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  const grid = el('div', 'fx-heatmap__grid'); grid.setAttribute('role', 'list');
  if (root.hasAttribute('aria-label')) grid.setAttribute('aria-label', root.getAttribute('aria-label'));
  for (let i = 0; i < lead; i++) { const c = el('span', 'fx-heatmap__cell'); c.dataset.empty = ''; c.setAttribute('aria-hidden', 'true'); grid.append(c); }
  const months = el('div', 'fx-heatmap__months'); months.setAttribute('aria-hidden', 'true');
  let lastMonth = -1;
  vals.forEach((v, i) => {
    const day = new Date(t0 + i * MS), col = Math.floor((lead + i) / 7) + 1;
    // oy yozuvi — oy yangi boshlangan haftaning (Du–Pay) ustunida
    if (day.getUTCMonth() !== lastMonth && (i === 0 || (lead + i) % 7 < 4)) { const s = el('span', null, SHORT[day.getUTCMonth()]); s.style.gridColumn = col; months.append(s); lastMonth = day.getUTCMonth(); }
    const c = el('span', 'fx-heatmap__cell'); c.dataset.level = level(v); c.setAttribute('role', 'listitem');
    const lab = `${day.getUTCDate()}-${MON[day.getUTCMonth()]}: ${v} ${unit}`; c.setAttribute('aria-label', lab); c.title = lab;
    grid.append(c);
  });
  const dows = el('div', 'fx-heatmap__dows'); dows.setAttribute('aria-hidden', 'true');
  ['Du', '', 'Çor', '', 'Ju', '', 'Yak'].forEach(t => dows.append(el('span', null, t)));
  const plot = el('div', 'fx-heatmap__plot');
  plot.append(el('span'), months, dows, grid);
  const legend = el('div', 'fx-heatmap__legend'); legend.setAttribute('aria-hidden', 'true');
  legend.append(el('span', null, 'Kam'));
  for (let i = 0; i <= 4; i++) { const c = el('span', 'fx-heatmap__cell'); c.dataset.level = i; legend.append(c); }
  legend.append(el('span', null, 'Köp'));
  root.append(plot, legend);
}

// Interaktiv legenda (4.126): <div class="fx-legend" data-interactive data-fx-legend aria-controls="<grafik id>"> ichida
// <button class="fx-legend__item" aria-pressed="true" [data-series="Nom"]>. Bosilganda band almashadi (oxirgi yoqilgani oʻchmaydi),
// bogʻlangan fx-chart'ning data-hidden atributi yangilanadi va «fx-legend-toggle» {series, visible} hodisasi chiqadi.
// Klaviatura — oddiy tugmalar (Tab, Enter/Boʻsh joy); guruh role="group".
export function legend(root) {
  const items = () => [...root.querySelectorAll('button.fx-legend__item')];
  const name = b => b.dataset.series || b.querySelector('.fx-legend__label')?.textContent.trim() || b.textContent.trim();
  const sync = () => {
    const chart = document.getElementById(root.getAttribute('aria-controls') || '');
    if (chart) chart.dataset.hidden = items().filter(b => b.getAttribute('aria-pressed') === 'false').map(name).join(',');
  };
  if (!root.hasAttribute('role')) root.setAttribute('role', 'group');
  for (const b of items()) if (!b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', 'true');
  root.addEventListener('click', e => {
    const b = e.target.closest('button.fx-legend__item');
    if (!b || !root.contains(b)) return;
    const on = b.getAttribute('aria-pressed') !== 'false';
    if (on && items().filter(x => x.getAttribute('aria-pressed') !== 'false').length <= 1) return;
    b.setAttribute('aria-pressed', String(!on));
    sync();
    root.dispatchEvent(new CustomEvent('fx-legend-toggle', { bubbles: true, detail: { series: name(b), visible: !on } }));
  });
  sync();
}

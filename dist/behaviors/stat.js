// Tanlanadigan KPI plitkalar (4.128, WAI-ARIA APG «Tabs»): <div class="fx-stat-row" data-selectable role="tablist" data-fx-stat aria-controls="<grafik id>">
// ichida <button class="fx-stat" role="tab" aria-selected data-series="Seriya nomi">. ← → (↑ ↓) Home End — fokus va tanlov (avtomatik faollashtirish),
// bitta Tab nuqtasi (roving tabindex). Tanlanganda bogʻlangan fx-chart'da faqat shu seriya qoladi (data-hidden), «fx-stat-select» {series, index}.
export function stat(root) {
  const tabs = () => [...root.querySelectorAll(':scope > .fx-stat[role="tab"], :scope > * > .fx-stat[role="tab"]')];
  const chart = () => document.getElementById(root.getAttribute('aria-controls') || '');
  const select = (t, focus) => {
    const list = tabs();
    for (const x of list) { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; }
    const c = chart(), keep = t.dataset.series;
    if (c && keep) {
      const names = [...(c.querySelector('.fx-chart__data')?.tHead?.rows[0]?.cells || [])].slice(1).map(h => h.textContent.trim());
      c.dataset.hidden = names.filter(n => n !== keep).join(',');
      if (c.id && !t.hasAttribute('aria-controls')) t.setAttribute('aria-controls', c.id);
    }
    if (focus) t.focus();
    root.dispatchEvent(new CustomEvent('fx-stat-select', { bubbles: true, detail: { series: keep, index: list.indexOf(t) } }));
  };
  root.addEventListener('click', e => { const t = e.target.closest('.fx-stat[role="tab"]'); if (t && root.contains(t)) select(t); });
  root.addEventListener('keydown', e => {
    const list = tabs(), i = list.indexOf(document.activeElement); if (i < 0) return;
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); select(list[(to + list.length) % list.length], true);
  });
  const cur = tabs().find(t => t.getAttribute('aria-selected') === 'true') || tabs()[0];
  if (cur) select(cur);
}

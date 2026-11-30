// Bildirishnomalar markazi: tablar (Hammasi / Eslatmalar) ichidagi .fx-inbox'ni filtrlaydi (data-filter = tab'ning data-filter'i),
// «hammasini oʻqilgan» tugmasi ([data-notify="read-all"]) va tugmadagi son (.fx-count, oʻqilmagan qatorlar soni; 0 bo'lsa yashirinadi,
// tugma aria-label'i «<nom>, N ta yangi»). Tab klaviaturasi — data-fx-tabs (tabs xulqi). Ulanish: <div class="fx-notify" data-fx-notify>.
export function notify(root) {
  const inbox = root.querySelector('.fx-inbox'), tabs = root.querySelector('[role="tablist"]');
  const trigger = root.querySelector('.fx-notify__trigger'), count = trigger?.querySelector('.fx-count');
  const base = trigger?.dataset.label || trigger?.getAttribute('aria-label') || '';
  if (trigger && !trigger.dataset.label) trigger.dataset.label = base;
  if (!inbox) return;
  const apply = () => {
    const t = tabs?.querySelector('[aria-selected="true"]');
    inbox.dataset.filter = t?.dataset.filter || 'all';
    const panel = root.querySelector('[role="tabpanel"]'); if (panel && t?.id) panel.setAttribute('aria-labelledby', t.id);
  };
  if (tabs) new MutationObserver(apply).observe(tabs, { attributes: true, attributeFilter: ['aria-selected'], subtree: true });
  root.addEventListener('click', e => { if (e.target.closest('[data-notify="read-all"]')) inbox.dispatchEvent(new Event('fx-inbox-read-all')); });
  inbox.addEventListener('fx-inbox-change', e => {
    const n = e.detail.unread;
    if (count) { count.textContent = n > 99 ? '99+' : String(n); count.hidden = n === 0; }
    if (trigger) trigger.setAttribute('aria-label', n ? `${base}, ${n} ta yangi` : base);
    const all = root.querySelector('[data-notify="read-all"]'); if (all) all.disabled = n === 0;
  });
  apply();
}

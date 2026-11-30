// Kiruvchilar xulqi: qator bosilsa oʻqilgan boʻladi; [data-inbox="read|snooze|archive"] tugmalari qator amallari
// ("read" — oʻqilgan/oʻqilmagan almashadi), [data-inbox="read-all"] — hammasi oʻqilgan. Qator yoʻqolsa (archive/snooze)
// kun sarlavhasi ham yashirinadi, hammasi boʻlmasa .fx-inbox__empty koʻrinadi. Fokus keyingi qatorga oʻtadi.
// Hodisalar (bubbles): fx-inbox-change {unread} — son oʻzgarganda; fx-inbox-action {action, item} — ilova serverga yozishi uchun.
// Tashqaridan: root.dataset.filter = "mention" — faqat data-kind mos qatorlar; root.dispatchEvent(new Event('fx-inbox-read-all')).
// Ulanish: <div class="fx-inbox" data-fx-inbox>.
export function inbox(root) {
  const rows = () => [...root.querySelectorAll('.fx-inbox__item')];
  const live = r => !r.hidden;
  const sync = () => {
    const f = root.dataset.filter || '';
    for (const r of rows()) r.hidden = r.hasAttribute('data-gone') || (f !== '' && f !== 'all' && r.dataset.kind !== f);
    for (const g of root.querySelectorAll('.fx-inbox__group')) g.hidden = ![...g.querySelectorAll('.fx-inbox__item')].some(live);
    const e = root.querySelector('.fx-inbox__empty'); if (e) e.hidden = rows().some(live);
    const unread = rows().filter(r => !r.hasAttribute('data-gone') && r.hasAttribute('data-unread')).length;
    for (const r of rows()) { const t = r.querySelector('[data-inbox="read"]'); if (t) { const u = r.hasAttribute('data-unread'); t.setAttribute('aria-label', u ? 'Öqilgan deb belgilaş' : 'Öqilmagan deb belgilaş'); t.setAttribute('aria-pressed', String(!u)); } }
    root.dispatchEvent(new CustomEvent('fx-inbox-change', { bubbles: true, detail: { unread } }));
  };
  const emit = (action, item) => root.dispatchEvent(new CustomEvent('fx-inbox-action', { bubbles: true, detail: { action, item } }));
  const leave = (item, how) => {
    const vis = rows().filter(live), next = vis[vis.indexOf(item) + 1] || vis[vis.indexOf(item) - 1];
    const done = () => { item.setAttribute('data-gone', how); item.removeAttribute('data-leaving'); sync(); next?.querySelector('a, button')?.focus(); };
    item.setAttribute('data-leaving', '');
    matchMedia('(prefers-reduced-motion: reduce)').matches ? done() : setTimeout(done, 160);
  };
  const readAll = () => { for (const r of rows()) r.removeAttribute('data-unread'); emit('read-all', null); sync(); };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-inbox]');
    if (b && root.contains(b)) {
      const item = b.closest('.fx-inbox__item'), a = b.dataset.inbox;
      if (a === 'read-all') readAll();
      else if (item && a === 'read') { item.toggleAttribute('data-unread'); emit('read', item); sync(); }
      else if (item && (a === 'archive' || a === 'snooze')) { emit(a, item); leave(item, a); }
      return;
    }
    const link = e.target.closest('.fx-inbox__body'), item = link?.closest('.fx-inbox__item');
    if (item?.hasAttribute('data-unread')) { item.removeAttribute('data-unread'); emit('read', item); sync(); }
  });
  root.addEventListener('fx-inbox-read-all', readAll);
  root.addEventListener('keydown', e => {
    if (e.target.closest('input, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
    const item = e.target.closest?.('.fx-inbox__item'); if (!item) return;
    const k = { e: 'archive', h: 'snooze', u: 'read' }[e.key.toLowerCase()]; if (!k) return;
    root.querySelector(`.fx-inbox__item:focus-within [data-inbox="${k}"]`)?.click();
  });
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-filter'] });
  sync();
}

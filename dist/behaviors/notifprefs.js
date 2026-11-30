// Bildirishnoma matritsasi (4.190): <table class="fx-notifprefs" data-fx-notifprefs>. Katak checkbox'lari data-col="email|telegram|…"
// (qator <tr> ichida), ustun «hammasi» — thead'da input[data-col-all="email"], qator «hammasi» — input[data-row-all].
// Ustun/qator «hammasi» bosilsa faol (disabled boʻlmagan) kataklar birga almashadi; qisman belgilanganda indeterminate («–»).
// Oʻzgarish: «fx-notifprefs-change» (detail {name, checked} — har katak; ommaviy almashtirishda {bulk: true, changed: [...] }).
export function notifprefs(root) {
  const cells = () => [...root.querySelectorAll('tbody input[type="checkbox"][data-col]')];
  const live = c => cells().filter(i => i.dataset.col === c && !i.disabled);
  const rowCells = tr => [...tr.querySelectorAll('input[type="checkbox"][data-col]')].filter(i => !i.disabled);
  const tri = (box, list) => { if (!box) return; const on = list.filter(i => i.checked).length; box.checked = !!list.length && on === list.length; box.indeterminate = on > 0 && on < list.length; box.disabled = !list.length; };
  const sync = () => {
    for (const h of root.querySelectorAll('[data-col-all]')) tri(h, live(h.dataset.colAll));
    for (const r of root.querySelectorAll('[data-row-all]')) tri(r, rowCells(r.closest('tr')));
  };
  const set = (list, v) => { const ch = []; for (const i of list) if (i.checked !== v) { i.checked = v; ch.push(i.name || i.dataset.col); } return ch; };
  root.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-col-all]')) { const ch = set(live(t.dataset.colAll), t.checked); root.dispatchEvent(new CustomEvent('fx-notifprefs-change', { bubbles: true, detail: { bulk: true, changed: ch } })); }
    else if (t.matches('[data-row-all]')) { const ch = set(rowCells(t.closest('tr')), t.checked); root.dispatchEvent(new CustomEvent('fx-notifprefs-change', { bubbles: true, detail: { bulk: true, changed: ch } })); }
    else if (t.matches('[data-col]')) root.dispatchEvent(new CustomEvent('fx-notifprefs-change', { bubbles: true, detail: { name: t.name, checked: t.checked } }));
    else return;
    sync();
  });
  sync();
}

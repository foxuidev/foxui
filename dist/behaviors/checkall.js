// «Hammasini belgilash» guruhi: input[data-all] boshliq — bandlar holatini yigʻadi (hammasi / qisman / hech biri).
// Boshliq bosilsa: hammasi belgilanadi yoki (hammasi belgilangan boʻlsa) hammasi yechiladi. Oʻchiq (disabled) bandlarga tegilmaydi.
// Ulanish: <div class="fx-checkgroup" role="group" aria-labelledby="…" data-fx-checkall> <label class="fx-check"><input type="checkbox" data-all>…</label>
//   <div class="fx-checkgroup__items"> <label class="fx-check"><input type="checkbox">…</label> … </div> [<span data-all-count aria-live="polite">]
export function checkall(root) {
  const all = root.querySelector('input[data-all]');
  if (!all) return;
  const items = () => [...root.querySelectorAll('input[type="checkbox"]:not([data-all])')].filter(i => i.closest('[data-fx-checkall]') === root);
  const cnt = root.querySelector('[data-all-count]');
  let uid = 0;
  const ensureIds = () => items().forEach(i => { if (!i.id) i.id = `fx-ca-${Math.random().toString(36).slice(2, 8)}-${uid++}`; });
  const sync = () => {
    const its = items(), on = its.filter(i => i.checked).length, usable = its.filter(i => !i.disabled);
    all.checked = its.length > 0 && on === its.length;
    all.indeterminate = on > 0 && on < its.length;
    all.disabled = !usable.length;
    if (cnt) cnt.textContent = `${on} / ${its.length} tanlandi`;
  };
  ensureIds();
  all.setAttribute('aria-controls', items().map(i => i.id).join(' '));
  all.addEventListener('change', () => {
    const want = all.checked;
    for (const i of items()) if (!i.disabled && i.checked !== want) { i.checked = want; i.dispatchEvent(new Event('change', { bubbles: true })); }
    sync();
  });
  root.addEventListener('change', e => { if (e.target !== all && e.target.matches?.('input[type="checkbox"]')) sync(); });
  sync();
}

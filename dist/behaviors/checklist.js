// Boshlash roʻyxati xulqi: qadam belgisi (button role="checkbox") bosilsa qadam bajarildi/bajarilmadi boʻladi; birinchi bajarilmagan
// qadam "current" (kengayadi), jarayon chizigʻi va «N / M» yangilanadi; hammasi tugasa data-complete (tabrik matni koʻrinadi).
// [data-checklist="dismiss"] — roʻyxatni yashiradi (localStorage'da eslab qoladi, data-fx-checklist-key bilan). Qadamdagi amal tugmasi
// [data-checklist="done"] bosilsa ham qadam bajariladi. Hodisalar: fx-checklist-change {done, total, id}, fx-checklist-dismiss.
// Ulanish: <section class="fx-checklist" data-fx-checklist data-fx-checklist-key="boshlash">.
export function checklist(root) {
  const items = () => [...root.querySelectorAll('.fx-checklist__item')];
  const key = root.dataset.fxChecklistKey && 'fx-checklist:' + root.dataset.fxChecklistKey;
  try { if (key && localStorage.getItem(key + ':dismissed')) root.hidden = true; } catch {}
  const render = changed => {
    const list = items(), done = list.filter(i => i.dataset.state === 'done').length, cur = list.find(i => i.dataset.state !== 'done');
    for (const i of list) {
      const isDone = i.dataset.state === 'done';
      i.dataset.state = isDone ? 'done' : (i === cur ? 'current' : 'todo');
      i.querySelector('.fx-checklist__box')?.setAttribute('aria-checked', String(isDone));
    }
    const pct = list.length ? Math.round(done / list.length * 100) : 0, tr = root.querySelector('.fx-checklist__track');
    if (tr) { tr.style.setProperty('--_val', pct); tr.setAttribute('aria-valuenow', String(pct)); }
    const c = root.querySelector('.fx-checklist__count'); if (c) c.textContent = `${done} / ${list.length}`;
    root.toggleAttribute('data-complete', done === list.length && list.length > 0);
    if (changed) root.dispatchEvent(new CustomEvent('fx-checklist-change', { bubbles: true, detail: { done, total: list.length, id: changed.dataset.id || null } }));
  };
  const toggle = (item, force) => { item.dataset.state = (force ?? item.dataset.state !== 'done') ? 'done' : 'todo'; render(item); };
  root.addEventListener('click', e => {
    const b = e.target.closest('.fx-checklist__box, [data-checklist]'); if (!b || !root.contains(b)) return;
    const item = b.closest('.fx-checklist__item');
    if (b.matches('.fx-checklist__box')) toggle(item);
    else if (b.dataset.checklist === 'done' && item) toggle(item, true);
    else if (b.dataset.checklist === 'dismiss') { root.hidden = true; try { key && localStorage.setItem(key + ':dismissed', '1'); } catch {} root.dispatchEvent(new CustomEvent('fx-checklist-dismiss', { bubbles: true })); }
  });
  render();
}

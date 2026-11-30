// Fikrlash: data-state "thinking" → "done" ga oʻtganda <details> yopiladi va sarlavhadagi shimmer toʻxtaydi; foydalanuvchi oʻzi
// ochib/yopgan boʻlsa — tegilmaydi. Ulanish: <details class="fx-reasoning" data-fx-reasoning data-state="thinking" open>
// <summary> … <span class="fx-reasoning__label fx-shimmer-text">…</span></summary>.
export function reasoning(root) {
  const label = root.querySelector('.fx-reasoning__label');
  let touched = false, auto = false, prev = root.dataset.state;
  root.addEventListener('toggle', () => { if (!auto) touched = true; auto = false; });
  const sync = () => {
    const thinking = root.dataset.state === 'thinking', changed = prev !== root.dataset.state;
    prev = root.dataset.state;
    label?.classList.toggle('fx-shimmer-text', thinking);
    if (!changed) return;
    if (!thinking && !touched && root.open) { auto = true; root.open = false; }
    if (thinking && !root.open) { auto = true; root.open = true; }
  };
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-state'] });
  sync();
}

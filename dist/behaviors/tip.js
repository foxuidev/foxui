// Tooltip guruhi (4-toʻlqin 4.166; Radix skipDelayDuration, Fluent, React Aria): ikon-tugmalar qatorida bitta tooltip ochilgach, qoʻshni
// tugmaga oʻtilganda keyingisi kechikishsiz chiqadi; guruhdan chiqilgach data-skip (standart 300 ms) oʻtsa — yana odatdagi kechikish.
// Esc ochiq tooltipni yopadi (WCAG 1.4.13 — yopish mumkin), sichqoncha/fokus ketguncha qaytib chiqmaydi.
// Ulanish: <div class="fx-tip-group" data-fx-tip> ichida .fx-tip lar; yoki bitta <span class="fx-tip" data-fx-tip> (faqat Esc).
// CSS'siz holat: guruhda data-warm («isigan» — kechikishsiz), tooltipda data-dismissed.
export function tip(root) {
  const ms = v => { v = String(v).trim(); return v.endsWith('ms') ? parseFloat(v) : v.endsWith('s') ? parseFloat(v) * 1000 : parseFloat(v) || 0; };
  const delay = () => ms(getComputedStyle(root).getPropertyValue('--fx-duration-delay-tip')) || 400;
  const skip = () => (root.dataset.skip ? +root.dataset.skip : 300);
  let warmT = 0, coolT = 0;
  const active = () => root.querySelector('.fx-tip:hover, .fx-tip:focus-within');
  const enter = t => {
    clearTimeout(coolT);
    if (root.hasAttribute('data-warm')) return;
    clearTimeout(warmT);
    warmT = setTimeout(() => { if (t.matches(':hover, :focus-within') || t.hasAttribute('data-pointer')) root.setAttribute('data-warm', ''); }, delay());
  };
  const leave = () => {
    clearTimeout(warmT); clearTimeout(coolT);
    coolT = setTimeout(() => { if (!active() && !root.querySelector('.fx-tip[data-pointer]')) root.removeAttribute('data-warm'); }, skip());
  };
  const tipOf = e => e.target.closest?.('.fx-tip');
  root.addEventListener('pointerover', e => { const t = tipOf(e); if (!t || t.contains(e.relatedTarget)) return; t.setAttribute('data-pointer', ''); enter(t); });
  root.addEventListener('pointerout', e => { const t = tipOf(e); if (!t || t.contains(e.relatedTarget)) return; t.removeAttribute('data-pointer'); t.removeAttribute('data-dismissed'); leave(); });
  root.addEventListener('focusin', e => { const t = tipOf(e); if (t) enter(t); });
  root.addEventListener('focusout', e => { const t = tipOf(e); if (!t || t.contains(e.relatedTarget)) return; t.removeAttribute('data-dismissed'); leave(); });
  root.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const t = tipOf(e) || active(); if (!t || t.hasAttribute('data-dismissed')) return;
    t.setAttribute('data-dismissed', ''); e.preventDefault(); e.stopPropagation(); // dialog ichida boʻlsa — avval faqat tooltip yopilsin
  });
}

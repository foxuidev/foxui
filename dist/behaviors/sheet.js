// Varaq: toʻxtash nuqtalari (4.153). <dialog class="fx-sheet" data-side="bottom" data-detents="half full" data-fx-sheet> ichida birinchi bola —
// <button class="fx-sheet__grip" type="button" aria-label="Varaq balandligi">. Ochilganda birinchi toʻxtash nuqtasida (data-detent).
// Tutqich yoki sarlavhani sudrash — barmoq ortidan siljiydi, qoʻyib yuborilsa eng yaqin nuqtaga yopishadi; eng pastdan yana ~25 % pastga
// (yoki tez silkitish) — yopiladi. Klaviatura (tutqichda): ↑ — kattaroq, ↓ — kichikroq (eng kichigidan pastda — yopish), Enter/Boʻsh joy — almashtirish.
// Tutqichda aria-valuetext emas, aria-label + holat matni («yarim ochiq»/«toʻliq ochiq»). Hodisa «fx-sheet-detent» {detent}.
export function sheet(root) {
  if (!root.hasAttribute('data-detents')) return;
  const det = (root.dataset.detents || 'half full').split(/\s+/).filter(d => d === 'half' || d === 'full');
  const grip = root.querySelector('.fx-sheet__grip'), head = root.querySelector('.fx-sheet__head');
  const word = { half: 'yarim oçiq', full: 'töliq oçiq' };
  const set = d => {
    root.dataset.detent = d;
    if (grip) { grip.setAttribute('aria-label', `Varaq balandligi: ${word[d]}`); grip.setAttribute('aria-expanded', String(d === det.at(-1))); }
    root.dispatchEvent(new CustomEvent('fx-sheet-detent', { bubbles: true, detail: { detent: d } }));
  };
  const step = k => { const i = det.indexOf(root.dataset.detent) + k; if (i < 0) root.close(); else set(det[Math.min(i, det.length - 1)]); };
  new MutationObserver(() => { if (root.open && !root.dataset.detent) set(det[0]); if (!root.open) delete root.dataset.detent; }).observe(root, { attributes: true, attributeFilter: ['open'] });
  if (root.open) set(det[0]);
  grip?.addEventListener('click', () => { if (!moved) set(root.dataset.detent === det.at(-1) ? det[0] : det.at(-1)); });
  grip?.addEventListener('keydown', e => { if (e.key === 'ArrowUp') { e.preventDefault(); step(1); } else if (e.key === 'ArrowDown') { e.preventDefault(); step(-1); } });
  let y0 = 0, h0 = 0, t0 = 0, moved = false, drag = null;
  const down = e => {
    if (e.target.closest('button:not(.fx-sheet__grip), a, input, select, textarea')) return;
    drag = e.pointerId; y0 = e.clientY; t0 = performance.now(); h0 = root.getBoundingClientRect().height; moved = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = e => {
    if (drag !== e.pointerId) return;
    const dy = e.clientY - y0; if (Math.abs(dy) > 4) moved = true; if (!moved) return;
    root.dataset.dragging = '';
    const maxH = innerHeight * 0.92, h = Math.min(maxH, h0 - dy);
    if (h >= innerHeight * 0.3) { root.style.blockSize = `${h}px`; root.style.translate = '0 0'; }
    else { root.style.blockSize = `${innerHeight * 0.3}px`; root.style.translate = `0 ${innerHeight * 0.3 - h}px`; }
  };
  const up = e => {
    if (drag !== e.pointerId) return; drag = null;
    delete root.dataset.dragging;
    if (!moved) return;
    const h = h0 - (e.clientY - y0), v = (e.clientY - y0) / Math.max(performance.now() - t0, 1);
    root.style.blockSize = ''; root.style.translate = '';
    const H = { half: innerHeight * 0.5, full: innerHeight * 0.92 };
    if (h < H[det[0]] * 0.75 || v > 1.2) { root.close(); return; }
    set(det.reduce((a, b) => (Math.abs(H[b] - h) < Math.abs(H[a] - h) ? b : a)));
    setTimeout(() => { moved = false; }, 0);
  };
  for (const el of [grip, head].filter(Boolean)) { el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
}

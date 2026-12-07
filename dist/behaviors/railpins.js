// Rels pinlari (data-fx-railpins, .fx-rail__pins; Ustoz 21.10): sudrab tartiblash (HTML drag & drop) va Alt + ↑/↓;
// har oʻzgarishda «fx-railpins-order» hodisasi (detail.hrefs — yangi tartib) — ilova saqlaydi (FoxOS: serverda, har a'zoniki).
export function railpins(root) {
  const items = () => [...root.querySelectorAll(':scope > .fx-rail__item')];
  const emit = () => root.dispatchEvent(new CustomEvent('fx-railpins-order', { bubbles: true, detail: { hrefs: items().map(a => a.getAttribute('href')) } }));
  for (const a of items()) { a.draggable = true; if (!a.title) a.title = a.querySelector('.fx-rail__label')?.textContent.trim() || ''; }
  let drag = null;
  root.addEventListener('dragstart', e => { drag = e.target.closest('.fx-rail__item'); if (!drag) return; drag.setAttribute('data-dragging', ''); e.dataTransfer.effectAllowed = 'move'; });
  root.addEventListener('dragover', e => { if (!drag) return; e.preventDefault(); const t = e.target.closest('.fx-rail__item'); for (const x of items()) x.toggleAttribute('data-drop-before', x === t && t !== drag); });
  root.addEventListener('drop', e => { if (!drag) return; e.preventDefault(); const t = e.target.closest('.fx-rail__item'); if (t && t !== drag) root.insertBefore(drag, t); else if (!t) root.append(drag); emit(); });
  root.addEventListener('dragend', () => { drag?.removeAttribute('data-dragging'); for (const x of items()) x.removeAttribute('data-drop-before'); drag = null; });
  root.addEventListener('keydown', e => {
    const a = e.target.closest('.fx-rail__item'); if (!a || !e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault(); const sib = e.key === 'ArrowUp' ? a.previousElementSibling : a.nextElementSibling?.nextElementSibling;
    if (e.key === 'ArrowUp' && !sib) return; root.insertBefore(a, sib || null); a.focus(); emit();
  });
}

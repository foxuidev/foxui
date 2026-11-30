// Boʻlinadigan panellar xulqi (WAI-ARIA APG «Window Splitter»): ajratgich [role="separator"] tortilsa (pointer capture, sichqoncha va sensor)
// yoki ← → (ustma-ust boʻlsa ↑ ↓) bosilsa birinchi panel eni oʻzgaradi; Shift — katta qadam; Home/End — chegaralar;
// Enter — birinchi panelni yigʻadi/qaytaradi (ikki marta bosish ham shu). Qiymat — aria-valuenow (foiz), aria-valuemin/max chegara.
// Ixtiyoriy: data-fx-split-key="nom" — qiymat localStorage'da saqlanadi. Hodisa: fx-split-change {value}.
// Ulanish: <div class="fx-split" data-fx-split> pane, [role=separator][tabindex=0], pane.
export function split(root) {
  const handle = root.querySelector(':scope > [role="separator"]'); if (!handle) return;
  const vertical = () => root.dataset.orientation === 'vertical';
  const min = () => +handle.getAttribute('aria-valuemin') || 10, max = () => +handle.getAttribute('aria-valuemax') || 90;
  const step = +handle.dataset.step || 5, key = root.dataset.fxSplitKey && 'fx-split:' + root.dataset.fxSplitKey;
  let last = +handle.getAttribute('aria-valuenow') || 50;
  const set = (v, quiet) => {
    v = Math.round(Math.min(max(), Math.max(min(), v)) * 10) / 10;
    root.style.setProperty('--_val', v); handle.setAttribute('aria-valuenow', String(v)); root.removeAttribute('data-collapsed');
    if (!quiet) { last = v; root.dispatchEvent(new CustomEvent('fx-split-change', { bubbles: true, detail: { value: v } })); try { key && localStorage.setItem(key, String(v)); } catch {} }
  };
  const collapse = on => {
    if (on) { root.style.setProperty('--_val', 0); handle.setAttribute('aria-valuenow', '0'); root.setAttribute('data-collapsed', ''); }
    else set(last);
  };
  handle.setAttribute('aria-orientation', vertical() ? 'horizontal' : 'vertical');
  handle.setAttribute('aria-valuemin', String(min())); handle.setAttribute('aria-valuemax', String(max()));
  let saved; try { saved = key && +localStorage.getItem(key); } catch {}
  set(saved || last, true); last = saved || last;
  const first = root.querySelector(':scope > .fx-split__pane'); if (first) { first.id ||= 'fxs-' + Math.random().toString(36).slice(2, 7); handle.setAttribute('aria-controls', first.id); }
  handle.addEventListener('pointerdown', e => {
    if (e.button) return; e.preventDefault(); handle.setPointerCapture(e.pointerId); root.setAttribute('data-dragging', ''); handle.focus();
  });
  handle.addEventListener('pointermove', e => {
    if (!handle.hasPointerCapture(e.pointerId)) return;
    const r = root.getBoundingClientRect();
    set(vertical() ? (e.clientY - r.top) / r.height * 100 : (getComputedStyle(root).direction === 'rtl' ? r.right - e.clientX : e.clientX - r.left) / r.width * 100);
  });
  const end = e => { if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId); root.removeAttribute('data-dragging'); };
  handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
  handle.addEventListener('dblclick', () => collapse(!root.hasAttribute('data-collapsed')));
  handle.addEventListener('keydown', e => {
    const rtl = getComputedStyle(root).direction === 'rtl', cur = +handle.getAttribute('aria-valuenow'), s = e.shiftKey ? step * 4 : step;
    const dec = vertical() ? 'ArrowUp' : (rtl ? 'ArrowRight' : 'ArrowLeft'), inc = vertical() ? 'ArrowDown' : (rtl ? 'ArrowLeft' : 'ArrowRight');
    if (e.key === dec) set(cur - s); else if (e.key === inc) set(cur + s);
    else if (e.key === 'Home') set(min()); else if (e.key === 'End') set(max());
    else if (e.key === 'Enter') collapse(!root.hasAttribute('data-collapsed'));
    else return;
    e.preventDefault();
  });
}

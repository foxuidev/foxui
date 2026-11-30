// Kartalar toʻri (4.138): <ul class="fx-gridlist" data-fx-gridlist data-select="multiple|single|none" aria-label="Fayllar">
//   <li class="fx-gridlist__item" data-value="…"> [.fx-gridlist__media] .fx-gridlist__body(.fx-gridlist__title, __meta) [.fx-gridlist__actions > button…] </li></ul>
// APG grid (har karta — role="row", bitta Tab bekati). ← → ↑ ↓ — joylashuv boʻyicha qoʻshni karta (ustunlar soni ekran eniga bogʻliq),
// Home/End — birinchi/oxirgi, Ctrl+Home/End ham. Boʻshliq — tanlash (single: bittasi), Shift+strelka — tanlovni kengaytirish, Ctrl+A — hammasi,
// Esc — tanlovni tozalash. Enter — karta ichidagi amallarga kiradi (Tab/Shift+Tab ular orasida, Esc — kartaga qaytadi); amal boʻlmasa —
// «fx-gridlist-open». Ikki marta bosish — ochish. Hodisa «fx-gridlist-select» {values, items}. Yonidagi [data-fx-gridlist-status="<id>"] ga «N ta tanlandi».
export function gridlist(root) {
  if (root.fxGrid) return;
  const mode = root.dataset.select || 'multiple';
  const items = () => [...root.querySelectorAll(':scope > .fx-gridlist__item')].filter(i => !i.hidden);
  root.setAttribute('role', 'grid'); if (mode === 'multiple') root.setAttribute('aria-multiselectable', 'true');
  for (const it of items()) {
    it.setAttribute('role', 'row'); it.tabIndex = -1; if (mode !== 'none' && !it.hasAttribute('aria-selected')) it.setAttribute('aria-selected', 'false');
    if (!it.querySelector('.fx-gridlist__check') && mode !== 'none') { const c = document.createElement('span'); c.className = 'fx-gridlist__check'; c.setAttribute('aria-hidden', 'true'); it.prepend(c); }
    // gridcell: karta ichidagi hamma narsa bitta katakda
    if (!it.querySelector(':scope > [role="gridcell"]')) { const cell = document.createElement('div'); cell.setAttribute('role', 'gridcell'); cell.style.display = 'contents'; cell.append(...[...it.childNodes].filter(n => !(n.classList?.contains('fx-gridlist__check')))); it.append(cell); }
    for (const a of it.querySelectorAll('.fx-gridlist__actions :is(button, a, input)')) a.tabIndex = -1;
    const t = it.querySelector('.fx-gridlist__title'); if (t && !it.hasAttribute('aria-label')) it.setAttribute('aria-label', [t.textContent.trim(), it.querySelector('.fx-gridlist__meta')?.textContent.trim()].filter(Boolean).join(', '));
  }
  const status = root.id ? document.querySelector(`[data-fx-gridlist-status="${root.id}"]`) : null;
  let cur = items().find(i => i.getAttribute('aria-selected') === 'true') || items()[0], anchor = cur;
  if (cur) cur.tabIndex = 0;
  const focusItem = (it, move = true) => { if (!it) return; if (cur && cur !== it) cur.tabIndex = -1; cur = it; it.tabIndex = 0; if (move) { it.focus(); it.scrollIntoView?.({ block: 'nearest' }); } };
  const selected = () => items().filter(i => i.getAttribute('aria-selected') === 'true');
  const emit = () => {
    const s = selected(); if (status) status.textContent = s.length ? `${s.length} ta tanlandi` : '';
    root.dispatchEvent(new CustomEvent('fx-gridlist-select', { bubbles: true, detail: { values: s.map(i => i.dataset.value ?? i.querySelector('.fx-gridlist__title')?.textContent.trim()), items: s } }));
  };
  const setSel = (it, v) => { if (mode === 'none' || it.getAttribute('aria-disabled') === 'true') return; if (mode === 'single' && v) for (const o of items()) o.setAttribute('aria-selected', 'false'); it.setAttribute('aria-selected', String(v)); };
  const range = (a, b) => { const L = items(), i = L.indexOf(a), j = L.indexOf(b); for (const o of L) o.setAttribute('aria-selected', 'false'); for (let k = Math.min(i, j); k <= Math.max(i, j); k++) setSel(L[k], true); };
  // geometriya boʻyicha qoʻshni: bir xil qatordagi (top) chap/oʻng; yuqori/pastki qatordagi eng yaqin markaz
  const neighbor = (it, dir) => {
    const L = items(), i = L.indexOf(it);
    if (dir === 'left') return L[i - 1]; if (dir === 'right') return L[i + 1];
    const r = it.getBoundingClientRect(), cx = r.left + r.width / 2;
    const rows = [...new Set(L.map(o => Math.round(o.getBoundingClientRect().top)))].sort((a, b) => a - b), ri = rows.indexOf(Math.round(r.top));
    const target = rows[ri + (dir === 'down' ? 1 : -1)]; if (target === undefined) return null;
    return L.filter(o => Math.round(o.getBoundingClientRect().top) === target).sort((a, b) => Math.abs(a.getBoundingClientRect().left + a.getBoundingClientRect().width / 2 - cx) - Math.abs(b.getBoundingClientRect().left + b.getBoundingClientRect().width / 2 - cx))[0];
  };
  const acts = it => [...it.querySelectorAll('.fx-gridlist__actions :is(button, a, input):not(:disabled)')];
  root.addEventListener('keydown', e => {
    const inAct = e.target.closest('.fx-gridlist__actions'), it = e.target.closest('.fx-gridlist__item');
    if (!it || !root.contains(it)) return;
    if (inAct) {
      const A = acts(it), i = A.indexOf(e.target);
      if (e.key === 'Escape') { e.preventDefault(); focusItem(it); }
      else if (e.key === 'Tab') { e.preventDefault(); A[(i + (e.shiftKey ? -1 : 1) + A.length) % A.length].focus(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); A[(i + (e.key === 'ArrowRight' ? 1 : -1) + A.length) % A.length].focus(); }
      return;
    }
    if (e.target !== it) return;
    const L = items(), k = e.key, ctrl = e.ctrlKey || e.metaKey;
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    let n = null;
    if (map[k]) n = neighbor(it, document.dir === 'rtl' && (k === 'ArrowLeft' || k === 'ArrowRight') ? (k === 'ArrowLeft' ? 'right' : 'left') : map[k]);
    else if (k === 'Home') n = L[0]; else if (k === 'End') n = L.at(-1);
    if (map[k] || k === 'Home' || k === 'End') {
      e.preventDefault(); if (!n) return;
      focusItem(n);
      if (e.shiftKey && mode === 'multiple') { range(anchor || it, n); emit(); } else anchor = n;
      return;
    }
    if (k === ' ') { e.preventDefault(); setSel(it, it.getAttribute('aria-selected') !== 'true'); anchor = it; emit(); }
    else if (k === 'Enter') { e.preventDefault(); const A = acts(it); if (A.length) A[0].focus(); else root.dispatchEvent(new CustomEvent('fx-gridlist-open', { bubbles: true, detail: { item: it, value: it.dataset.value } })); }
    else if (k === 'Escape' && selected().length) { e.preventDefault(); for (const o of L) o.setAttribute('aria-selected', 'false'); emit(); }
    else if (ctrl && k.toLowerCase() === 'a' && mode === 'multiple') { e.preventDefault(); for (const o of L) setSel(o, true); emit(); }
  });
  root.addEventListener('click', e => {
    const it = e.target.closest('.fx-gridlist__item'); if (!it || !root.contains(it)) return;
    if (e.target.closest('.fx-gridlist__actions')) return;
    focusItem(it);
    if (e.shiftKey && mode === 'multiple') { range(anchor || it, it); }
    else if (mode === 'multiple' && !(e.ctrlKey || e.metaKey) && root.hasAttribute('data-replace')) { for (const o of items()) o.setAttribute('aria-selected', 'false'); setSel(it, true); anchor = it; }
    else { setSel(it, it.getAttribute('aria-selected') !== 'true'); anchor = it; }
    emit();
  });
  root.addEventListener('dblclick', e => { const it = e.target.closest('.fx-gridlist__item'); if (it && root.contains(it)) root.dispatchEvent(new CustomEvent('fx-gridlist-open', { bubbles: true, detail: { item: it, value: it.dataset.value } })); });
  root.addEventListener('focusin', e => { const it = e.target.closest('.fx-gridlist__item'); if (it && e.target === it && it !== cur) focusItem(it, false); });
  root.fxGrid = { selected, clear() { for (const o of items()) o.setAttribute('aria-selected', 'false'); emit(); } };
}

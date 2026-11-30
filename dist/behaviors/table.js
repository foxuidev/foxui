// Jadval xulqi: saralash (sarlavhadagi .fx-table__sort; raqam — data-value yoki matndagi son, matn — uz-Latn tartibida),
// qator tanlash («hammasi» belgisi qisman holat bilan; Shift+bosish — oraliq tanlash) va ommaviy amallar paneli (data-fx-table-bulk="<jadval id>"),
// kengaytiriladigan qator (.fx-table__expand → keyingi .fx-table__detail), ustun koʻrinishi (data-fx-table-cols="<jadval id>": checkbox value = th[data-col])
// va zichlik (data-fx-table-density="<jadval id>": radio value = compact | default | comfortable).
// Ulanish: <table class="fx-table" id="…" data-fx-table>.
export function table(root) {
  // telefonda kartalar (4.134): data-stack bilan — katakka sarlavha matni data-label sifatida (qoʻlda berilgani saqlanadi)
  if (root.hasAttribute('data-stack') && root.tHead) {
    const hs = [...root.tHead.rows[0].cells].map(h => h.textContent.trim());
    for (const r of root.tBodies[0]?.rows || []) [...r.cells].forEach((c, i) => { if (!c.hasAttribute('data-label') && hs[i]) c.dataset.label = hs[i]; });
  }
  const body = root.tBodies[0];
  const coll = new Intl.Collator('uz', { numeric: true, sensitivity: 'base' });
  const val = (row, i) => { const c = row.cells[i]; return c?.dataset.value ?? c?.textContent.trim() ?? ''; };
  const isDetail = r => r.classList.contains('fx-table__detail');
  root.addEventListener('click', e => {
    const btn = e.target.closest('.fx-table__sort');
    if (!btn || !body) return;
    const th = btn.closest('th'), i = th.cellIndex;
    const dir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    for (const h of root.tHead.rows[0].cells) if (h.hasAttribute('aria-sort')) h.setAttribute('aria-sort', 'none');
    th.setAttribute('aria-sort', dir);
    const num = th.dataset.type === 'num';
    const rows = [...body.rows].filter(r => !isDetail(r));
    const detail = new Map();
    for (const r of rows) { const d = r.nextElementSibling; if (d && isDetail(d)) detail.set(r, d); }
    rows.sort((a, b) => {
      const x = val(a, i), y = val(b, i);
      const r = num ? (parseFloat(x.replace(/[^\d.,-]/g, '').replace(',', '.')) || 0) - (parseFloat(y.replace(/[^\d.,-]/g, '').replace(',', '.')) || 0) : coll.compare(x, y);
      return dir === 'ascending' ? r : -r;
    });
    for (const r of rows) { body.append(r); if (detail.get(r)) body.append(detail.get(r)); }
  });
  const all = root.querySelector('[data-select-all]');
  const boxes = () => [...(body?.querySelectorAll('.fx-table__check input[type="checkbox"]') || [])];
  const bulk = root.id ? document.querySelector(`[data-fx-table-bulk="${root.id}"]`) : null;
  const sync = () => {
    const list = boxes(), n = list.filter(b => b.checked).length;
    if (all) { all.checked = n > 0 && n === list.length; all.indeterminate = n > 0 && n < list.length; }
    if (bulk) { bulk.hidden = n === 0; const c = bulk.querySelector('[data-count]'); if (c) c.textContent = n; }
  };
  // Shift+bosish: oxirgi bosilgan belgi bilan hozirgisi orasidagi hamma qator hozirgi holatga keladi.
  // Belgi katakchasi <label> ichida boʻlsa, Shift birinchi (label) bosishda keladi — shuning uchun oldindan eslab qolamiz.
  let last = null, shift = false;
  root.addEventListener('click', e => { if (e.target.closest('.fx-table__check')) shift = e.shiftKey; }, true);
  root.addEventListener('click', e => {
    const box = e.target;
    if (!(box instanceof HTMLInputElement) || box === all || !box.closest('tbody .fx-table__check')) return;
    const list = boxes();
    if ((e.shiftKey || shift) && last && last !== box && list.includes(last)) {
      const a = list.indexOf(last), b = list.indexOf(box);
      for (let i = Math.min(a, b); i <= Math.max(a, b); i++) list[i].checked = box.checked;
      box.dispatchEvent(new Event('change', { bubbles: true }));
    }
    last = box; shift = false;
  });
  root.addEventListener('change', e => {
    if (e.target === all) for (const b of boxes()) b.checked = all.checked;
    sync();
  });
  // Kengaytiriladigan qator
  root.addEventListener('click', e => {
    const btn = e.target.closest('.fx-table__expand');
    if (!btn) return;
    const d = btn.closest('tr')?.nextElementSibling;
    if (!d || !isDetail(d)) return;
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    d.hidden = !open;
  });
  // Ustun koʻrinishi: checkbox value = th[data-col]; yashirin ustun barcha qatorda hidden, tafsilot qatori colspan'i yangilanadi
  const cols = root.id ? document.querySelector(`[data-fx-table-cols="${root.id}"]`) : null;
  if (cols) cols.addEventListener('change', e => {
    const cb = e.target;
    if (!(cb instanceof HTMLInputElement)) return;
    const th = [...root.tHead.rows[0].cells].find(h => h.dataset.col === cb.value);
    if (!th) return;
    const i = th.cellIndex;
    for (const r of root.rows) if (!isDetail(r) && r.cells[i]) r.cells[i].hidden = !cb.checked;
    const visible = [...root.tHead.rows[0].cells].filter(h => !h.hidden).length;
    for (const d of root.querySelectorAll('.fx-table__detail > td')) d.colSpan = visible;
  });
  // Zichlik
  const dens = root.id ? document.querySelector(`[data-fx-table-density="${root.id}"]`) : null;
  if (dens) dens.addEventListener('change', e => {
    if (e.target instanceof HTMLInputElement) e.target.value === 'default' ? root.removeAttribute('data-density') : root.setAttribute('data-density', e.target.value);
  });
  // Ustun enini oʻzgartirish (4.135): data-resizable — sarlavha chetidagi tutqich (role="separator", fokuslanadi): sichqoncha bilan sudrash,
  // ← → 16 px (Shift — 64), Home — eng tor, ikki marta bosish yoki Enter — avtomatik en. Birinchi teginishda jadval table-layout: fixed boʻladi
  // (hamma ustun hozirgi enida qotadi). Hodisa «fx-table-resize» {col, width}.
  if (root.hasAttribute('data-resizable') && root.tHead) {
    const MIN = 56, hs = [...root.tHead.rows[0].cells];
    let fixed = false;
    const freeze = () => { if (fixed) return; const w = hs.map(h => h.getBoundingClientRect().width); hs.forEach((h, i) => { h.style.inlineSize = `${Math.round(w[i])}px`; }); root.style.tableLayout = 'fixed'; root.style.inlineSize = `${Math.round(w.reduce((a, b) => a + b, 0))}px`; fixed = true; };
    const total = () => { root.style.inlineSize = `${Math.round(hs.reduce((a, h) => a + parseFloat(h.style.inlineSize || h.getBoundingClientRect().width), 0))}px`; };
    const setW = (h, px, grip) => { freeze(); const w = Math.max(MIN, Math.round(px)); h.style.inlineSize = `${w}px`; total(); grip.setAttribute('aria-valuenow', w); root.dispatchEvent(new CustomEvent('fx-table-resize', { bubbles: true, detail: { col: h.cellIndex, width: w } })); };
    hs.forEach((h, i) => {
      if (h.classList.contains('fx-table__check') || h.hasAttribute('data-no-resize') || i === hs.length - 1 && !h.textContent.trim()) return;
      const g = document.createElement('span'); g.className = 'fx-table__resize'; g.setAttribute('role', 'separator'); g.setAttribute('aria-orientation', 'vertical'); g.tabIndex = 0;
      g.setAttribute('aria-label', `Ustun eni: ${h.textContent.trim() || i + 1}`); g.setAttribute('aria-valuemin', MIN); g.setAttribute('aria-valuenow', Math.round(h.getBoundingClientRect().width));
      h.append(g);
      g.addEventListener('pointerdown', e => {
        if (e.button > 0) return; e.preventDefault(); freeze();
        const x0 = e.clientX, w0 = parseFloat(h.style.inlineSize); try { g.setPointerCapture(e.pointerId); } catch {}
        g.dataset.active = ''; root.dataset.resizing = '';
        const mv = ev => setW(h, w0 + (ev.clientX - x0) * (getComputedStyle(root).direction === 'rtl' ? -1 : 1), g);
        const up = () => { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); delete g.dataset.active; delete root.dataset.resizing; };
        g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
      });
      const auto = () => { root.style.tableLayout = ''; root.style.inlineSize = ''; hs.forEach(x => { x.style.inlineSize = ''; }); fixed = false; g.setAttribute('aria-valuenow', Math.round(h.getBoundingClientRect().width)); };
      g.addEventListener('dblclick', auto);
      g.addEventListener('click', e => e.stopPropagation());
      g.addEventListener('keydown', e => {
        const st = e.shiftKey ? 64 : 16, cur = parseFloat(h.style.inlineSize) || h.getBoundingClientRect().width;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); setW(h, cur + (e.key === 'ArrowRight' ? st : -st), g); }
        else if (e.key === 'Home') { e.preventDefault(); setW(h, MIN, g); }
        else if (e.key === 'Enter') { e.preventDefault(); auto(); }
      });
    });
  }
  sync();
}

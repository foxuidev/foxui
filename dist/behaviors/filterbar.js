// Filtr qatori xulqi (data-fx-filterbar): faol filtr tegidagi × (.fx-chip__remove) tegni olib tashlaydi, [data-clear-all] hammasini tozalaydi;
// teglar qolmasa qator yashirinadi, [data-filter-count] da faol filtrlar soni yoziladi. Faset chip (aria-pressed, popovertarget'siz) bosilganda almashadi.
// Hodisalar (ilova filtrni qoʻllashi uchun): «fx-filter-remove» (detail.value — tegning data-value'si), «fx-filter-clear».
export function filterbar(root) {
  const tags = root.querySelector('.fx-filterbar__tags');
  const counts = root.querySelectorAll('[data-filter-count]');
  const items = () => [...(tags?.querySelectorAll('.fx-chip[data-type="tag"]') || [])];
  const sync = () => {
    const n = items().length;
    if (tags) tags.hidden = n === 0;
    for (const c of counts) { c.textContent = n; c.hidden = n === 0; }
  };
  root.addEventListener('click', e => {
    const rm = e.target.closest('.fx-chip__remove');
    if (rm && tags?.contains(rm)) {
      const chip = rm.closest('.fx-chip'), next = chip.nextElementSibling?.matches('.fx-chip') ? chip.nextElementSibling : chip.previousElementSibling;
      root.dispatchEvent(new CustomEvent('fx-filter-remove', { bubbles: true, detail: { value: chip.dataset.value ?? chip.textContent.trim() } }));
      chip.remove(); sync();
      (next?.querySelector('.fx-chip__remove') || root.querySelector('.fx-search__input, [type="search"]'))?.focus();
      return;
    }
    if (e.target.closest('[data-clear-all]')) {
      for (const c of items()) c.remove();
      root.dispatchEvent(new CustomEvent('fx-filter-clear', { bubbles: true }));
      sync();
      root.querySelector('.fx-search__input, [type="search"]')?.focus();
      return;
    }
    const facet = e.target.closest('.fx-filterbar__facets .fx-chip[aria-pressed]');
    if (facet && !facet.hasAttribute('popovertarget')) facet.setAttribute('aria-pressed', String(facet.getAttribute('aria-pressed') !== 'true'));
  });
  sync();
  if (root.hasAttribute('data-builder')) builder(root);
}
// Soʻrov quruvchi (4.168): <div class="fx-filterbar" data-builder data-fx-filterbar> <div class="fx-filterbar__group" role="group">
// <div class="fx-filterbar__join" role="radiogroup"> button[role=radio][data-op=and|or] … <div class="fx-filterbar__rule"> (select maydon, select operator,
// input qiymat, button.fx-filterbar__remove) … <div class="fx-filterbar__add"> button[data-add=rule|group] … <output class="fx-filterbar__summary">.
// Yangi shart birinchi shart nusxasidan (qiymati boʻsh). VA/YOKI — radio guruhi: ← → bilan almashadi. Hodisa «fx-filter-query» {query: {op, rules:[…]}}.
function builder(root) {
  const top = root.querySelector(':scope > .fx-filterbar__group'); if (!top) return;
  const tpl = top.querySelector('.fx-filterbar__rule')?.cloneNode(true);
  const out = root.querySelector('.fx-filterbar__summary');
  const OPW = { and: 'VA', or: 'YOKI' };
  const join = g => g.querySelector(':scope > .fx-filterbar__join [aria-checked="true"]')?.dataset.op || 'and';
  const txt = el => el.tagName === 'SELECT' ? el.selectedOptions[0]?.textContent.trim() || '' : el.value.trim();
  const tree = g => ({ op: join(g), rules: [...g.children].filter(c => c.matches('.fx-filterbar__rule, .fx-filterbar__group')).map(c => c.matches('.fx-filterbar__group') ? tree(c) : (([f, o, v]) => ({ field: f?.value, op: o?.value, value: v?.value ?? '', text: [f, o, v].filter(Boolean).map(txt) }))([...c.querySelectorAll('select, input')])) });
  const say = (t, nested) => { const parts = t.rules.map(r => r.rules ? say(r, true) : `<b>${esc(r.text[0])}</b> ${esc(r.text[1])} «${esc(r.text[2] || '…')}»`); const s = parts.join(` ${OPW[t.op]} `); return nested && parts.length > 1 ? `(${s})` : s; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const update = () => {
    for (const g of root.querySelectorAll('.fx-filterbar__group')) for (const r of g.querySelectorAll(':scope > .fx-filterbar__rule')) r.dataset.join = OPW[join(g)];
    const t = tree(top);
    if (out) out.innerHTML = t.rules.length ? say(t) : 'Şart yöq — hammasi körsatiladi';
    root.dispatchEvent(new CustomEvent('fx-filter-query', { bubbles: true, detail: { query: t } }));
  };
  const newRule = () => { const r = tpl.cloneNode(true); for (const i of r.querySelectorAll('input')) i.value = ''; for (const s of r.querySelectorAll('select')) s.selectedIndex = 0; return r; };
  const newGroup = () => {
    const g = document.createElement('div'); g.className = 'fx-filterbar__group'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Ichki guruh');
    g.append(top.querySelector(':scope > .fx-filterbar__join').cloneNode(true), newRule(), top.querySelector(':scope > .fx-filterbar__add').cloneNode(true));
    g.querySelector('[data-add="group"]')?.remove();
    g.querySelectorAll('.fx-filterbar__join > [role="radio"]').forEach((b, i) => { b.setAttribute('aria-checked', String(i === 1)); b.tabIndex = i === 1 ? 0 : -1; });
    return g;
  };
  root.addEventListener('click', e => {
    const add = e.target.closest('[data-add]'), rm = e.target.closest('.fx-filterbar__remove'), jb = e.target.closest('.fx-filterbar__join > [role="radio"]');
    if (add) { const g = add.closest('.fx-filterbar__group'), n = add.dataset.add === 'group' ? newGroup() : newRule(); add.parentElement.before(n); (n.querySelector('select, input'))?.focus(); update(); }
    else if (rm) { const r = rm.closest('.fx-filterbar__rule'), g = r.parentElement; const next = r.nextElementSibling?.querySelector?.('select, input') || g.querySelector('[data-add]'); r.remove(); if (g !== top && !g.querySelector('.fx-filterbar__rule')) { const f = g.nextElementSibling?.querySelector?.('select, input, button') || top.querySelector('[data-add]'); g.remove(); f?.focus(); } else next?.focus(); update(); }
    else if (jb) { for (const b of jb.parentElement.children) { b.setAttribute('aria-checked', String(b === jb)); b.tabIndex = b === jb ? 0 : -1; } update(); }
  });
  root.addEventListener('keydown', e => {
    const jb = e.target.closest?.('.fx-filterbar__join > [role="radio"]'); if (!jb) return;
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!k) return;
    e.preventDefault(); const bs = [...jb.parentElement.children], t = bs[(bs.indexOf(jb) + k + bs.length) % bs.length]; t.click(); t.focus();
  });
  root.addEventListener('input', update); root.addEventListener('change', update);
  for (const j of root.querySelectorAll('.fx-filterbar__join')) for (const b of j.children) b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
  update();
}

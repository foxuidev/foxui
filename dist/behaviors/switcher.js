// Almashtirgich xulqi: [data-fx-switcher] tugmasi popovertarget menyusidagi menuitemradio tanlansa — nom, ikkinchi qator va
// belgi tugmaga koʻchadi, aria-expanded yangilanadi, «fx-switch» hodisasi (detail.value) yuboriladi. ✓ va yopish — menu.js.
export function switcher(root) {
  const menu = document.getElementById(root.getAttribute('popovertarget'));
  if (!menu) return;
  menu.addEventListener('toggle', e => root.setAttribute('aria-expanded', String(e.newState === 'open')));
  menu.addEventListener('click', e => {
    const it = e.target.closest('[role="menuitemradio"]');
    if (!it || it.getAttribute('aria-disabled') === 'true') return;
    const text = [...it.childNodes].filter(n => !n.classList?.contains('fx-switcher__logo')).map(n => n.textContent).join('').trim();
    const set = (sel, v) => { const el = root.querySelector(sel); if (el && v != null) el.textContent = v; };
    set('.fx-switcher__name', it.dataset.label ?? text);
    if (it.dataset.sub != null) set('.fx-switcher__sub', it.dataset.sub);
    const logo = it.querySelector('.fx-switcher__logo'), mine = root.querySelector('.fx-switcher__logo');
    if (logo && mine) { mine.innerHTML = logo.innerHTML; if (logo.dataset.color) mine.dataset.color = logo.dataset.color; else delete mine.dataset.color; }
    root.dispatchEvent(new CustomEvent('fx-switch', { bubbles: true, detail: { value: it.dataset.value ?? text } }));
  });
}

// Overflow «+n»: bitta qatorga sig‘maganlarni yashiradi, «+n» tugmasiga son va aria-label («yana 3 ta») qo‘yadi.
// Bosilsa data-expanded — hammasi o‘raladi; yana bosilsa yig‘iladi. Kenglik o‘zgarsa qayta hisoblaydi.
// Ulanish: <div class="fx-overflow" data-fx-overflow> …elementlar… <button class="fx-overflow__more" hidden></button></div>
export function overflow(root) {
  const more = root.querySelector('.fx-overflow__more');
  if (!more) return;
  const items = () => [...root.children].filter(c => c !== more);
  const run = () => {
    const list = items();
    list.forEach(i => { i.hidden = false; });
    more.hidden = true;
    if (root.hasAttribute('data-expanded')) { more.hidden = false; more.textContent = '−'; more.setAttribute('aria-label', 'Yigʻish'); more.setAttribute('aria-expanded', 'true'); return; }
    const fits = () => root.scrollWidth <= root.clientWidth + 1;
    if (fits()) return;
    more.hidden = false;
    let hidden = 0;
    const label = () => { more.textContent = '+' + hidden; more.setAttribute('aria-label', 'yana ' + hidden + ' ta'); more.setAttribute('aria-expanded', 'false'); };
    for (let i = list.length - 1; i >= 0; i--) {
      hidden++; list[i].hidden = true; label();
      if (fits()) break;
    }
  };
  more.addEventListener('click', () => { root.toggleAttribute('data-expanded'); run(); });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (!root.hasAttribute('data-expanded')) run(); }).observe(root);
  run();
}

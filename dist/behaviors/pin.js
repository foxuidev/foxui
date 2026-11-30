// Pin tugmasi (fx-pin, data-fx-pin; Ustoz 21.10): bosilganda aria-pressed almashadi, yozuv yangilanadi va «fx-pin» hodisasi chiqadi
// (detail: { href, nom, on }) — ilova saqlaydi; saqlash xato boʻlsa ilova tugmaning aria-pressed'ini qaytaradi (event.detail.qaytar()).
export function pin(root) {
  const label = () => { const on = root.getAttribute('aria-pressed') === 'true'; const t = on ? 'Pindan oliş' : 'Relsga pin qiliş'; root.setAttribute('aria-label', t); root.title = t; };
  label();
  root.addEventListener('click', () => {
    const on = root.getAttribute('aria-pressed') !== 'true'; root.setAttribute('aria-pressed', String(on)); label();
    root.dispatchEvent(new CustomEvent('fx-pin', { bubbles: true, detail: { href: root.dataset.href || location.pathname + location.search, nom: root.dataset.nom || document.title, on, qaytar: () => { root.setAttribute('aria-pressed', String(!on)); label(); } } }));
  });
}

// <button class="fx-nav__item fx-nav__toggle" aria-expanded> bosilsa — keyingi .fx-nav__subs ochiladi/yopiladi.
// Joriy sahifa (aria-current) ichida boʻlgan guruh boshidan ochiq. Ulanish: <nav class="fx-nav" data-fx-nav>.
// data-fx-nav="single" — bir vaqtda bitta guruh ochiq (akkordeon): biri ochilsa, qolganlari yopiladi.
export function nav(root) {
  for (const t of root.querySelectorAll('.fx-nav__toggle')) {
    const subs = t.nextElementSibling;
    if (subs?.classList.contains('fx-nav__subs')) {
      if (!subs.id) subs.id = 'fx-nav-' + Math.random().toString(36).slice(2, 8);
      t.setAttribute('aria-controls', subs.id);
      if (subs.querySelector('[aria-current="page"]')) t.setAttribute('aria-expanded', 'true');
      else if (!t.hasAttribute('aria-expanded')) t.setAttribute('aria-expanded', 'false');
    }
  }
  root.addEventListener('click', e => {
    const t = e.target.closest('.fx-nav__toggle');
    if (!t || !root.contains(t)) return;
    const open = t.getAttribute('aria-expanded') !== 'true';
    if (open && root.dataset.fxNav === 'single') for (const o of root.querySelectorAll('.fx-nav__toggle[aria-expanded="true"]')) if (o !== t) o.setAttribute('aria-expanded', 'false');
    t.setAttribute('aria-expanded', String(open));
  });
}

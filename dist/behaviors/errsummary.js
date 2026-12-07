// Xatolar xulosasi: ko'rinadigan bo'lganda (hidden olinsa yoki sahifa shu holda kelsa) fokus blokka ketadi;
// havola bosilsa tegishli maydonga fokus (label emas, input'ning o'ziga) va u ko'rinishga keltiriladi.
// Dasturiy to'ldirish: el.fxErrors([{ id: 'email', text: 'Email yozing' }, …]) — ro'yxat qayta quriladi va ko'rsatiladi.
// Ulanish: <div class="fx-errors" data-fx-errsummary role="alert" tabindex="-1" hidden> <h2 class="fx-errors__title"> <ul class="fx-errors__list"> <li><a href="#id">
export function errsummary(root) {
  if (!root.hasAttribute('tabindex')) root.tabIndex = -1;
  const list = root.querySelector('.fx-errors__list');
  const show = () => { root.hidden = false; root.focus({ preventScroll: false }); };
  const target = id => { const el = document.getElementById(id); if (!el) return null; return el.matches('input,select,textarea,button,[tabindex]') ? el : el.querySelector('input,select,textarea,button') || el; };
  root.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const el = target(decodeURIComponent(a.getAttribute('href').slice(1)));
    if (!el) return;
    e.preventDefault();
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'center' });
  });
  new MutationObserver(() => { if (!root.hidden) root.focus(); }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
  root.fxErrors = items => {
    if (!list) return;
    list.replaceChildren(...items.map(it => { const li = document.createElement('li'), a = document.createElement('a'); a.href = `#${it.id}`; a.textContent = it.text; li.append(a); return li; }));
    items.length ? show() : (root.hidden = true);
  };
  if (!root.hidden) queueMicrotask(() => root.focus());
}

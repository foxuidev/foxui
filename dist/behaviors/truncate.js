// Qisqartirish: matn kesilgan bo‘lsa to‘liq matnni title'ga qo‘yadi va «Ko‘proq» tugmasini ko‘rsatadi (data-overflow);
// tugma data-expanded + aria-expanded ni almashtiradi. Kenglik o‘zgarsa qayta o‘lchaydi.
// Ulanish: <div class="fx-truncate" data-fx-truncate data-lines="2"><p class="fx-truncate__text">…</p><button class="fx-truncate__toggle" aria-expanded="false">Ko‘proq</button></div>
// Fayl yo‘li: data-mode="middle" — title'ga start+end matni qo‘yiladi.
export function truncate(root) {
  const text = root.querySelector('.fx-truncate__text, .fx-truncate__start');
  const btn = root.querySelector('.fx-truncate__toggle');
  if (!text) return;
  const full = () => root.dataset.mode === 'middle' ? root.textContent.trim().replace(/\s+/g, '') : text.textContent.trim();
  const measure = () => {
    if (root.hasAttribute('data-expanded')) return;
    const cut = text.scrollHeight > text.clientHeight + 1 || text.scrollWidth > text.clientWidth + 1;
    root.toggleAttribute('data-overflow', cut);
    if (cut && !btn) root.title = full(); else root.removeAttribute('title');
  };
  btn?.addEventListener('click', () => {
    const open = root.toggleAttribute('data-expanded');
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? (btn.dataset.less || 'Kamroq') : (btn.dataset.more || 'Köproq');
    if (open) root.setAttribute('data-overflow', ''); else measure();
  });
  if (btn && !btn.dataset.more) btn.dataset.more = btn.textContent.trim();
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(measure).observe(root);
  measure();
}

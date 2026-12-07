// Sayt pastki qismi (fx-site-footer, data-fx-footer): ustun guruhlari (<details class="fx-site-footer__group">) kengda doim ochiq va yopilmaydi,
// telefonda (< 640 px) yigʻiladigan qator — boshida yopiq (Ustoz 20.10, Hostinger kabi). Ekran oʻlchami oʻzgarsa holat moslashadi.
export function footer(root) {
  const mq = matchMedia('(max-width: 599.98px)');
  const groups = () => root.querySelectorAll('.fx-site-footer__group');
  const sync = () => { for (const g of groups()) g.open = !mq.matches; };
  root.addEventListener('click', e => { if (!mq.matches && e.target.closest('.fx-site-footer__group > summary')) e.preventDefault(); });
  mq.addEventListener('change', sync);
  sync();
}

// Savat (marketplace, Ustoz 29.10): <section class="fx-cart" data-fx-cart [data-delivery="25000" data-free-from="300000"] [data-unit="söm"]>.
// Qator: <li class="fx-cart__item" data-id data-price="129000" [data-old="159000"]> + fx-number (miqdor) + [data-cart-line] + [data-cart-remove].
// Miqdor özgarsa yoki qator olib taşlansa — [data-cart-count|subtotal|discount|delivery|total] qayta hisoblanadi (minglar böş joy bilan),
// hodisa «fx-cart-change» (detail {items: [{id, qty, price}], total}); hammasi olib taşlansa — .fx-cart__empty körinadi, xulosa yaşirinadi.
// Olib taşlaşda fokus keyingi qatorning «×» tugmasiga (yoki böş holatga), [data-cart-live] — ekran öqiydigan xabar.
// Narx — faqat körsatiş uçun; haqiqiy summa serverda qayta hisoblanadi.
export function cart(root) {
  const unit = root.dataset.unit || 'söm';
  // pul — butun son (söm yoki tiyin), float qöşiş yöq (0,1 + 0,2) (Oqil 29.10). Minglar böş joy bilan — Intl'ga boğlanmaydi:
  // uz-UZ ma'lumoti yöq brauzer «389,000» berardi; currency komponenti bilan bir xil yoziş (1 250 000)
  const butun = v => Math.round(Number(v) || 0);
  const fmt = n => `${String(Math.abs(butun(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}\u00a0${unit}`;
  const set = (sel, v) => { for (const el of root.querySelectorAll(sel)) el.textContent = v; };
  const live = root.querySelector('[data-cart-live]');
  const items = () => [...root.querySelectorAll('.fx-cart__item')];
  const qty = li => Math.max(0, Math.floor(Number(li.querySelector('.fx-number input, input[data-cart-qty]')?.value)) || 1);
  const hisob = () => {
    const L = items().map(li => ({ li, id: li.dataset.id || '', qty: qty(li), price: butun(li.dataset.price), old: butun(li.dataset.old) }));
    let count = 0, sub = 0, disc = 0;
    for (const x of L) {
      count += x.qty; sub += (x.old || x.price) * x.qty; if (x.old > x.price) disc += (x.old - x.price) * x.qty;
      const line = x.li.querySelector('[data-cart-line]'); if (line) line.textContent = fmt(x.price * x.qty);
    }
    const net = sub - disc, d = butun(root.dataset.delivery), free = butun(root.dataset.freeFrom);
    const del = !L.length || (free && net >= free) ? 0 : d;
    set('[data-cart-count]', String(count));
    set('[data-cart-subtotal]', fmt(sub));
    set('[data-cart-discount]', disc ? `−${fmt(disc)}` : fmt(0));
    for (const el of root.querySelectorAll('[data-cart-discount]')) el.closest('.fx-cart__row')?.toggleAttribute('hidden', !disc);
    set('[data-cart-delivery]', del ? fmt(del) : (root.dataset.freeText || 'Bepul'));
    set('[data-cart-total]', fmt(net + del));
    for (const el of root.querySelectorAll('[data-cart-left]')) { const q = free - net; el.hidden = !free || q <= 0; el.textContent = q > 0 ? `Bepul yetkaziş uçun yana ${fmt(q)}` : ''; }
    const bos = !L.length;
    for (const el of root.querySelectorAll('.fx-cart__empty')) el.hidden = !bos;
    for (const el of root.querySelectorAll('.fx-cart__sum, .fx-cart__items')) el.hidden = bos;
    root.dispatchEvent(new CustomEvent('fx-cart-change', { bubbles: true, detail: { items: L.map(({ id, qty, price }) => ({ id, qty, price })), total: net + del } }));
  };
  root.addEventListener('input', e => { if (e.target.closest('.fx-cart__item')) hisob(); });
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-cart-remove]');
    if (!b || !root.contains(b)) return;
    const li = b.closest('.fx-cart__item'), all = items(), i = all.indexOf(li);
    const nom = li.querySelector('.fx-cart__title')?.textContent.trim() || '';
    li.remove(); hisob();
    if (live) live.textContent = `Olib taşlandi: ${nom}`;
    const rest = items();
    (rest[Math.min(i, rest.length - 1)]?.querySelector('[data-cart-remove]') || root.querySelector('.fx-cart__empty a, .fx-cart__empty button, .fx-cart__empty'))?.focus?.();
  });
  hisob();
}

// Mahsulot kartasi (marketplace, Ustoz 29.10): <article class="fx-product" data-fx-product data-id="…" data-price="129000">.
// [data-product-fav] — sevimli (aria-pressed, aria-label almashadi), hodisa «fx-product-fav» (detail {id, on}).
// [data-product-cart] — «Savatga»: hodisa «fx-product-cart» (detail {id, price, title}, bekor qilsa böladi — preventDefault),
//   bekor qilinmasa tugma «Savatda» holatiga ötadi (aria-pressed=true); yana bosilsa data-cart-href bölsa — savat sahifasiga.
// Saqlaş, savat soni va server — loyihaniki; xulq faqat holat va hodisa beradi.
export function product(root) {
  const id = root.dataset.id || '';
  root.addEventListener('click', e => {
    const fav = e.target.closest('[data-product-fav]');
    if (fav && root.contains(fav)) {
      const on = fav.getAttribute('aria-pressed') !== 'true';
      fav.setAttribute('aria-pressed', String(on));
      const t = fav.dataset[on ? 'labelOn' : 'labelOff'];
      if (t) fav.setAttribute('aria-label', t);
      root.dispatchEvent(new CustomEvent('fx-product-fav', { bubbles: true, detail: { id, on } }));
      return;
    }
    const cart = e.target.closest('[data-product-cart]');
    if (!cart || !root.contains(cart)) return;
    if (cart.getAttribute('aria-pressed') === 'true') { if (cart.dataset.cartHref) location.assign(cart.dataset.cartHref); return; }
    const title = root.querySelector('.fx-product__title, [data-product-title]')?.textContent.trim() || '';
    const ok = root.dispatchEvent(new CustomEvent('fx-product-cart', { bubbles: true, cancelable: true, detail: { id, price: Number(root.dataset.price) || 0, title } }));
    if (!ok) return;
    cart.setAttribute('aria-pressed', 'true');
    const label = cart.querySelector('[data-cart-label]');
    if (label) { cart.dataset.cartAdd ??= label.textContent; label.textContent = cart.dataset.cartDone || 'Savatda'; }
  });
}

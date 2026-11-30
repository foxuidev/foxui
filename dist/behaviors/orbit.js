// Orbita (4.78): <div class="fx-orbit" data-fx-orbit> — cheksiz aylanish faqat koʻrinishda (data-inview); ekrandan chiqsa toʻxtaydi.
// Joylashuv va aylanish — toʻliq CSS (components/orbit.css); JS boʻlmasa orbita harakatsiz turadi.
export function orbit(root) {
  if (!('IntersectionObserver' in window)) { root.setAttribute('data-inview', ''); return; }
  new IntersectionObserver(([e]) => root.toggleAttribute('data-inview', e.isIntersecting)).observe(root);
}

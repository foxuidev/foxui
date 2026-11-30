// Rasm xulqi: yuklanish holatini ildizga yozadi — data-state="loading|loaded|error" (blur xira joy va zaxira holat shunga tayanadi).
// Ulanish: <figure class="fx-image" data-fx-image> ichida <img>. Rasm keyin qoʻshilsa ham (lazy) load/error eshitiladi.
export function image(root) {
  const img = root.querySelector('img'); if (!img) return;
  const set = s => { root.dataset.state = s; if (s !== 'loading') root.dispatchEvent(new CustomEvent('fx-image-' + s, { bubbles: true })); };
  img.addEventListener('load', () => set('loaded'));
  img.addEventListener('error', () => set('error'));
  if (img.complete) set(img.naturalWidth > 0 ? 'loaded' : (img.getAttribute('src') ? 'error' : 'loading')); else set('loading');
}

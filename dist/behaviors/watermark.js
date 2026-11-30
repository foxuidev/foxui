// Suv belgisi (4.144): <div class="fx-watermark" data-fx-watermark data-text="Maxfiy · Aziz Karimov · 18.10.2026"> … hujjat … </div>
// Ichiga aria-hidden qatlam (.fx-watermark__layer) qoʻshiladi, matn yetarli marta takrorlanadi (oʻlcham oʻzgarsa qayta hisoblanadi).
// Qatlam oʻchirilsa yoki yashirilsa — qayta qoʻyiladi (MutationObserver). data-text oʻzgarsa yangilanadi. Ekran oʻquvchi uchun bitta
// koʻrinmas izoh: «Suv belgisi: …» (aria-hidden emas). element.fxWatermark(matn) — matnni almashtiradi.
export function watermark(root) {
  if (root.fxWatermark) return;
  let layer = null, note = null, busy = false;
  const text = () => (root.dataset.text || 'Maxfiy').trim();
  const fill = () => {
    if (!layer) return;
    const r = root.getBoundingClientRect(), w = Math.max(r.width, 320), h = Math.max(r.height, 200);
    const n = Math.min(400, Math.max(6, Math.ceil((w * h) / (root.dataset.density === 'high' ? 9000 : root.dataset.density === 'low' ? 40000 : 20000))));
    const t = text();
    if (layer.childElementCount === n && layer.firstElementChild?.textContent === t) return;
    busy = true; layer.replaceChildren(...Array.from({ length: n }, () => Object.assign(document.createElement('span'), { textContent: t }))); busy = false;
  };
  const ensure = () => {
    busy = true;
    if (!layer || !layer.isConnected || layer.parentElement !== root) {
      layer = document.createElement('div'); layer.className = 'fx-watermark__layer'; layer.setAttribute('aria-hidden', 'true'); root.append(layer);
    }
    for (const a of ['style', 'hidden', 'class']) if (a === 'class' ? layer.className !== 'fx-watermark__layer' : layer.hasAttribute(a)) a === 'class' ? (layer.className = 'fx-watermark__layer') : layer.removeAttribute(a);
    if (!note || !note.isConnected) { note = document.createElement('span'); note.className = 'fx-sr-only'; root.prepend(note); }
    note.textContent = `Suv belgisi: ${text()}`;
    busy = false; fill();
  };
  new MutationObserver(ms => { if (!busy && ms.some(m => m.type === 'attributes' ? m.target === layer || m.attributeName === 'data-text' : [...m.removedNodes].some(x => x === layer || x === note))) ensure(); })
    .observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'hidden', 'class', 'data-text'] });
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => fill()).observe(root);
  root.fxWatermark = t => { root.dataset.text = t; ensure(); };
  ensure();
}

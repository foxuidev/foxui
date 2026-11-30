// Ikon sprite (WDS r203): sync qilingan icons.json'dan sahifaga bir marta <symbol id="fx-i-…">, qolgan joyda <use href="#fx-i-…">.
// FoxUI şablonlari (admin, crm, task…) sukut böyiça şu id'larni kutadi — bola loyiha spriteni özi yasamaydi (Olim 29.10).
// icons — icons.json obyekti ({ viewBox, icons: { nom: '<path …>' } }); nomlar — faqat şular (berilmasa — hammasi).
export function ikonSprite(icons, nomlar) {
  const all = icons?.icons || {}, vb = icons?.viewBox || '0 0 256 256';
  const n = (nomlar || Object.keys(all)).filter(k => /^[a-z0-9-]+$/.test(k) && all[k]);
  return n.length ? `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${n.map(k => `<symbol id="fx-i-${k}" viewBox="${vb}" fill="currentColor">${all[k]}</symbol>`).join('')}</svg>` : '';
}

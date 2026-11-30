// Interfeys ölçami (80–150 %, 10 qadam): slayder nişonga data-fx-scale qöyadi (CSS zoom — components/uiscale.css), «Standart ölçam» 100 % ga qaytaradi.
// Ulaniş: <div class="fx-uiscale" data-fx-uiscale> içida <input type="range" min="80" max="150" step="10">, .fx-uiscale__value va .fx-uiscale__reset.
// Nişon: standart — <html>; data-target="<selektor>" — eng yaqin ota, bölmasa hujjatdagi birinçi mos element (selektor — loyiha markup'i, foydalanuvçi kiritmaydi).
// Saqlaş: localStorage (kalit data-store, standart «fx-scale»; data-store="none" — saqlanmaydi), try/catch içida. Qiymat faqat son: 80…150 ga qisiladi.
// Hodisa: fx-uiscale {value}. Tashqaridan: root.fxUiscale.set(110) / .get(). Miltillamasin: <head>'da kiçik skript saqlangan qiymatni <html>'ga qöyadi (pasportda).
export function uiscale(root) {
  const inp = root.querySelector('input[type="range"]'); if (!inp) return;
  const out = root.querySelector('.fx-uiscale__value'), reset = root.querySelector('.fx-uiscale__reset'), doc = root.ownerDocument;
  const MIN = 80, MAX = 150, STEP = 10, key = root.dataset.store === 'none' ? '' : (root.dataset.store || 'fx-scale');
  let target = doc.documentElement;
  if (root.dataset.target) { try { target = root.closest(root.dataset.target) || doc.querySelector(root.dataset.target) || target; } catch {} }
  const norm = v => { v = Math.round(Number(v) / STEP) * STEP; return Number.isFinite(v) ? Math.min(MAX, Math.max(MIN, v)) : 100; };
  const get = () => norm(target.getAttribute('data-fx-scale') || 100);
  const set = (v, saqla = true) => {
    v = norm(v);
    if (v === 100) target.removeAttribute('data-fx-scale'); else target.setAttribute('data-fx-scale', String(v));
    inp.value = String(v); inp.setAttribute('aria-valuetext', `${v} %`);
    if (out) out.textContent = `${v} %`;
    if (reset) reset.disabled = v === 100;
    if (saqla && key) { try { if (v === 100) localStorage.removeItem(key); else localStorage.setItem(key, String(v)); } catch {} }
    return v;
  };
  const xabar = v => root.dispatchEvent(new CustomEvent('fx-uiscale', { bubbles: true, detail: { value: v } }));
  inp.min = String(MIN); inp.max = String(MAX); inp.step = String(STEP);
  let v0 = target.getAttribute('data-fx-scale');
  if (!v0 && key) { try { v0 = localStorage.getItem(key); } catch {} }
  set(v0 || 100, false);
  inp.addEventListener('input', () => xabar(set(inp.value)));
  reset?.addEventListener('click', () => xabar(set(100)));
  root.fxUiscale = { set: v => set(v), get };
}

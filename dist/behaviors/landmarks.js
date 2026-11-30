// Hududlar navigatsiyasi (4-toʻlqin 4.24; React Aria Landmarks, Fluent, Spectrum): F6 — keyingi hudud (header → nav → main → aside → footer),
// Shift+F6 — oldingisi, oxiridan boshiga aylanadi. Hududga qaytilganda fokus u yerda oxirgi fokuslangan elementga tushadi (boʻlmasa hududning
// oʻziga, tabindex=-1). Pastda qisqa yorliq (hudud nomi) chiqadi; ekran oʻquvchi nomni fokusdan oʻqiydi. Modal dialog ochiq boʻlsa — ishlamaydi.
// Ulanish: <body class="fx-landmarks" data-fx-landmarks> (yoki istalgan oʻram). Hudud nomi: aria-label / aria-labelledby, boʻlmasa rol nomi.
const FXL_ROOTS = new Set();
let fxlUlangan = false; // global tinglovçilar bir marta (05.11: to'plam uzilgan ildizlardan tozalanadi — size'ga tayanib bölmaydi)
const FXL_SEL = 'header, [role="banner"], nav, [role="navigation"], main, [role="main"], aside, [role="complementary"], footer, [role="contentinfo"], search, [role="search"], section[aria-label], section[aria-labelledby], [role="region"][aria-label], [role="region"][aria-labelledby], form[aria-label], form[aria-labelledby]';
const FXL_NAMES = { HEADER: 'Sarlavha', NAV: 'Navigatsiya', MAIN: 'Asosiy mazmun', ASIDE: 'Yon panel', FOOTER: 'Pastki qism', SEARCH: 'Qidiruv', FORM: 'Forma', SECTION: 'Bölim', banner: 'Sarlavha', navigation: 'Navigatsiya', main: 'Asosiy mazmun', complementary: 'Yon panel', contentinfo: 'Pastki qism', search: 'Qidiruv', region: 'Bölim', form: 'Forma' };
const FXL_LAST = new WeakMap();
function fxlName(el) {
  const by = el.getAttribute('aria-labelledby');
  const lab = el.getAttribute('aria-label') || (by ? by.split(/\s+/).map(id => document.getElementById(id)?.textContent.trim()).filter(Boolean).join(' ') : '');
  const kind = FXL_NAMES[el.getAttribute('role')] || FXL_NAMES[el.tagName] || 'Hudud';
  return lab ? `${kind}: ${lab}` : kind;
}
function fxlList(root) {
  // header/footer article, section ichida boʻlsa hudud emas (HTML-AAM); koʻrinmaydiganlari tashlanadi
  return [...root.querySelectorAll(FXL_SEL)].filter(el => !(/^(HEADER|FOOTER)$/.test(el.tagName) && !el.hasAttribute('role') && el.parentElement?.closest('article, aside, main, nav, section'))
    && (el.checkVisibility ? el.checkVisibility() : el.offsetParent !== null || getComputedStyle(el).position === 'fixed'));
}
function fxlMove(root, back) {
  const list = fxlList(root); if (!list.length) return false;
  const a = document.activeElement;
  let cur = -1; list.forEach((el, i) => { if (el === a || el.contains(a)) cur = i; }); // eng ichkisi (keyingi indeks)
  const next = list[cur < 0 ? (back ? list.length - 1 : 0) : (cur + (back ? -1 : 1) + list.length) % list.length];
  const last = FXL_LAST.get(next);
  if (last && last.isConnected && next.contains(last) && (!last.checkVisibility || last.checkVisibility())) last.focus();
  else { if (!next.hasAttribute('tabindex')) { next.tabIndex = -1; next.dataset.landmarkFocus = ''; } next.focus(); }
  let hint = root.querySelector(':scope > .fx-landmarks__hint');
  if (!hint) { hint = document.createElement('div'); hint.className = 'fx-landmarks__hint'; hint.setAttribute('aria-hidden', 'true'); root.append(hint); }
  hint.replaceChildren(Object.assign(document.createElement('kbd'), { textContent: back ? 'Shift+F6' : 'F6' }), fxlName(next)); hint.dataset.show = ''; clearTimeout(hint._t); hint._t = setTimeout(() => delete hint.dataset.show, 1600);
  root.dispatchEvent(new CustomEvent('fx-landmark', { bubbles: true, detail: { landmark: next, name: fxlName(next) } }));
  return true;
}
function fxlKey(e) {
  if (e.key !== 'F6' || e.ctrlKey || e.altKey || e.metaKey) return;
  if (document.querySelector('dialog:modal')) return;
  const a = document.activeElement, roots = [...FXL_ROOTS].filter(r => r.isConnected || (FXL_ROOTS.delete(r), false));
  const root = roots.find(r => r.contains(a) && r !== a) || roots[0];
  if (root && fxlMove(root, e.shiftKey)) e.preventDefault();
}
function fxlFocus(e) { for (let l = e.target.closest?.(FXL_SEL); l; l = l.parentElement?.closest(FXL_SEL)) if (e.target !== l) FXL_LAST.set(l, e.target); }
export function landmarks(root) {
  if (!fxlUlangan) { fxlUlangan = true; document.addEventListener('keydown', fxlKey); document.addEventListener('focusin', fxlFocus); } // swap-ok: hujjatga bir marta, uzilgan ildiz e'tiborsiz
  FXL_ROOTS.add(root);
  root.fxLandmarks = { next: () => fxlMove(root, false), prev: () => fxlMove(root, true), list: () => fxlList(root) };
}

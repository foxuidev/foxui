// View Transitions (4-toʻlqin 4.28–4.29): sahifalararo (MPA) va bir sahifa ichidagi oʻtishlar.
// 1) Sahifa oʻtishi: <html data-fx-vt="fade|axis|slide"> — har ikki sahifada. Xulq @view-transition { navigation: auto } ni yoqadi,
//    «orqaga» (tarix boʻyicha) oʻtishga "back" turini qoʻshadi (axis/slide teskari yoʻnaladi). Harakat kamaytirilsa — yoqilmaydi.
// 2) Umumiy element (container transform): <a data-fx-vt data-vt-name="bitim-12"> roʻyxatda va tafsilot sahifasida bir xil nom —
//    rasm/sarlavha «uchib» oʻtadi. Bir sahifa ichida: fxMorph(kartaEl, panelEl, () => panelni ochish).
// 3) Bir sahifa ichidagi oʻtish: fxTransition(() => DOM'ni yangilash, { type: 'forward' | 'back' }) — qoʻllanmasa darhol yangilaydi.
const fxvtOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches || getComputedStyle(document.documentElement).getPropertyValue('--fx-knob-motion').trim() === '0';
function fxTransition(update, opt = {}) {
  const run = () => { const r = update?.(); return r; };
  if (!document.startViewTransition || fxvtOff()) { const r = run(); return { finished: Promise.resolve(r), ready: Promise.resolve(), updateCallbackDone: Promise.resolve(r) }; }
  const types = opt.type ? [opt.type] : opt.types || [];
  try { return document.startViewTransition({ update: run, types }); } catch { return document.startViewTransition(run); } // types'siz eski brauzer
}
function fxMorph(from, to, update) {
  const name = from.dataset.vtName || `fx-morph-${Math.random().toString(36).slice(2, 8)}`;
  const set = (el, on) => { if (!el) return; el.style.viewTransitionName = on ? name : ''; el.style.viewTransitionClass = on ? 'fx-morph' : ''; };
  // nom bir vaqtda faqat bitta elementda boʻladi: oldin — kartada, keyin — panelda
  set(from, true);
  const t = fxTransition(() => { set(from, false); const r = update?.(); const target = typeof to === 'function' ? to() : to; set(target, true); return r; });
  t.finished.finally(() => { set(typeof to === 'function' ? to() : to, false); if (from.dataset.vtName) set(from, true); });
  return t;
}
if (typeof window !== 'undefined') Object.assign(window, { fxTransition, fxMorph });
export function vt(root) {
  if (root === document.documentElement) {
    if (fxvtOff() || document.getElementById('fx-vt-nav')) return;
    const st = document.createElement('style'); st.id = 'fx-vt-nav'; st.textContent = '@view-transition { navigation: auto; }';
    document.head.append(st);
    // tarix boʻyicha orqaga — "back" turi (yangi sahifa tomonida)
    addEventListener('pagereveal', e => { // swap-ok: bir marta (#fx-vt-nav)
      const a = window.navigation?.activation;
      if (e.viewTransition && a?.navigationType === 'traverse' && a.from && a.entry && a.entry.index < a.from.index) e.viewTransition.types.add('back');
    });
    return;
  }
  // umumiy element: data-vt-name — nom; sahifada yagona boʻlishi shart
  const name = root.dataset.vtName;
  if (name) { root.style.viewTransitionName = name; root.style.viewTransitionClass = 'fx-morph'; }
}

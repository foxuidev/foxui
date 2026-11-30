// Suzuvchi oyna (4-toʻlqin 4.152): modal boʻlmagan panel (role=dialog, aria-modal=false). Ulanish:
// <section class="fx-floatwin" data-fx-floatwin aria-labelledby="…"> > .fx-floatwin__bar (sudrash joyi: .fx-floatwin__grip tugmasi, .fx-floatwin__title,
// [data-floatwin="collapse"], [data-floatwin="close"]) + .fx-floatwin__body. Ochish: <button data-floatwin-open="id"> yoki el.fxFloatwin.open().
// Sudrash: sarlavha qatorini sichqoncha/barmoq bilan; klaviatura — tutqich (.fx-floatwin__grip) fokusda: strelkalar suradi (Shift bilan — 4 barobar),
// Alt+strelka oʻlchamni oʻzgartiradi, Home — joyiga qaytaradi. Esc — yopadi (yopish tugmasi boʻlsa). Oyna ekrandan chiqmaydi.
// Hodisalar: fx-floatwin-open, fx-floatwin-close, fx-floatwin-move (detail: x, y), fx-floatwin-toggle (detail: collapsed).
// @lib-boshi ulan
var fxUlanLib = fxUlanLib || (() => {
// Sahifa almaşuviga xavfsiz ulaniş (Qarorlar 05.11 #14 — «Uzum texnologiyasi»: Astro ClientRouter, sahifa qayta yuklanmaydi).
// Muammo: ClientRouter <body>ni almaştiradi, document va window esa öşa qoladi. Xulq öz elementi uçun document/window'ga
// qöygan tinglovçi, setInterval va MutationObserver eski (uzilgan) element bilan işlayveradi — xotira oqadi, eski dialog
// yangi sahifadagi tugmaga javob beradi, animatsiya köz körmas kanvasda CPU yeydi.
// Yeçim: ega element (root) uzilsa (isConnected === false), tinglovçi / taymer / kuzatuvçi birinçi imkoniyatda özini öçiradi.
// transition:persist bilan köçirilgan element ulangan qoladi — uning tinglovçilari işlayveradi.
// Ulaniş: xulq faylida «// @lib ulan», keyin fxUlanLib.tingla(root, document, 'click', fn) va h.k.

/** root ulangan ekan — target'dagi hodisani tinglaydi; root uzilgaç birinçi hodisada özini oladi. Qaytaradi: oliş funksiyasi. */
function tingla(root, target, type, fn, opts) {
  const w = e => { if (!root.isConnected) { target.removeEventListener(type, w, opts); return; } fn(e); };
  target.addEventListener(type, w, opts);
  return () => target.removeEventListener(type, w, opts);
}

/** setInterval — root uzilgaç keyingi qadamda töxtaydi. Qaytaradi: interval id (clearInterval bilan ham töxtatsa böladi). */
function takror(root, fn, ms) {
  const id = setInterval(() => { if (!root.isConnected) { clearInterval(id); return; } fn(); }, ms);
  return id;
}

/** MutationObserver — root uzilgaç uzib qöyiladi. */
function kuzat(root, target, cb, opts) {
  const mo = new MutationObserver((l, o) => { if (!root.isConnected) { o.disconnect(); return; } cb(l, o); });
  mo.observe(target, opts);
  return mo;
}

/** requestAnimationFrame — root uzilgan bölsa kadr çizilmaydi (sikl özi töxtaydi). */
function kadr(root, fn) {
  return requestAnimationFrame(t => { if (root.isConnected) fn(t); });
}

return { tingla, takror, kuzat, kadr };
})();
// @lib-oxiri ulan
export function floatwin(root) {
  const bar = root.querySelector('.fx-floatwin__bar'), grip = root.querySelector('.fx-floatwin__grip');
  const closeBtn = root.querySelector('[data-floatwin="close"]'), colBtn = root.querySelector('[data-floatwin="collapse"]');
  if (!root.hasAttribute('role')) root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'false');
  const title = root.querySelector('.fx-floatwin__title');
  if (title && !root.hasAttribute('aria-labelledby') && !root.hasAttribute('aria-label')) { title.id ||= `fxfw-${Math.random().toString(36).slice(2, 8)}`; root.setAttribute('aria-labelledby', title.id); }
  const STEP = 16, M = 8;
  let x = 0, y = 0, opener = null;
  const inline = () => root.dataset.placement === 'inline';
  const apply = (nx, ny, clamp = true) => {
    x = nx; y = ny; root.style.setProperty('--_x', `${x}px`); root.style.setProperty('--_y', `${y}px`);
    if (clamp && !inline()) {
      const r = root.getBoundingClientRect(), vw = innerWidth, vh = innerHeight; let dx = 0, dy = 0;
      if (r.right > vw - M) dx = vw - M - r.right; if (r.left + dx < M) dx = M - r.left;
      if (r.bottom > vh - M) dy = vh - M - r.bottom; if (r.top + dy < M) dy = M - r.top;
      if (dx || dy) { x += dx; y += dy; root.style.setProperty('--_x', `${x}px`); root.style.setProperty('--_y', `${y}px`); }
    }
    root.dispatchEvent(new CustomEvent('fx-floatwin-move', { bubbles: true, detail: { x, y } }));
  };
  const setCollapsed = on => {
    root.toggleAttribute('data-collapsed', on); colBtn?.setAttribute('aria-expanded', String(!on));
    if (colBtn) colBtn.setAttribute('aria-label', on ? 'Yoyiş' : 'Yiğiş');
    root.dispatchEvent(new CustomEvent('fx-floatwin-toggle', { bubbles: true, detail: { collapsed: on } }));
  };
  const open = from => {
    opener = from || document.activeElement; root.hidden = false; apply(x, y);
    (grip || root.querySelector('button, [href], input, select, textarea, [tabindex]'))?.focus();
    root.dispatchEvent(new CustomEvent('fx-floatwin-open', { bubbles: true }));
  };
  const close = () => {
    if (root.hidden) return; root.hidden = true;
    root.dispatchEvent(new CustomEvent('fx-floatwin-close', { bubbles: true }));
    if (opener?.isConnected) opener.focus(); opener = null;
  };
  colBtn?.setAttribute('aria-expanded', String(!root.hasAttribute('data-collapsed')));
  colBtn?.addEventListener('click', () => setCollapsed(!root.hasAttribute('data-collapsed')));
  closeBtn?.addEventListener('click', close);
  fxUlanLib.tingla(root, document, 'click', e => { const b = e.target.closest?.('[data-floatwin-open]'); if (b && b.dataset.floatwinOpen === root.id) { if (root.hidden) open(b); else { opener = b; root.querySelector('.fx-floatwin__grip, button')?.focus(); } } });
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && closeBtn) { e.preventDefault(); close(); return; }
    if (e.target !== grip) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === 'Home') { e.preventDefault(); apply(0, 0); return; }
    if (!d) return;
    e.preventDefault();
    if (e.altKey && !root.hasAttribute('data-collapsed') && root.dataset.resize !== 'none') {
      root.style.inlineSize = `${Math.max(1, root.offsetWidth + d[0] * STEP)}px`; root.style.blockSize = `${Math.max(1, root.offsetHeight + d[1] * STEP)}px`;
      return;
    }
    const s = STEP * (e.shiftKey ? 4 : 1); apply(x + d[0] * s, y + d[1] * s);
  });
  // Sichqoncha / barmoq bilan sudrash — sarlavha qatoridan (tugmalardan emas, tutqichdan mumkin)
  bar?.addEventListener('pointerdown', e => {
    if (e.button !== 0 || (e.target.closest('button') && e.target.closest('button') !== grip)) return;
    e.preventDefault();
    const sx = e.clientX - x, sy = e.clientY - y;
    root.setAttribute('data-dragging', ''); bar.setPointerCapture?.(e.pointerId);
    const move = ev => apply(ev.clientX - sx, ev.clientY - sy);
    const up = ev => { bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); root.removeAttribute('data-dragging'); bar.releasePointerCapture?.(ev.pointerId); };
    bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
  });
  bar?.addEventListener('dblclick', e => { if (colBtn && !e.target.closest('button')) setCollapsed(!root.hasAttribute('data-collapsed')); });
  fxUlanLib.tingla(root, window, 'resize', () => { if (!root.hidden) apply(x, y); });
  root.fxFloatwin = { open: () => open(null), close, moveTo: (nx, ny) => apply(nx, ny), collapse: on => setCollapsed(on ?? !root.hasAttribute('data-collapsed')) };
}

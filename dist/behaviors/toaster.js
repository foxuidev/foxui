// Toaster (2.82–2.86): toast hududi. Andoza — bitta toast (yangisi eskisini almashtiradi, WDS qoidasi); data-stack — ustma-ust yigʻiladi
// (ko‘pi bilan data-max, andoza 3), data-timer — qolgan vaqt chizigʻi, data-swipe — yon tomonga siljitib yopish. Hover/fokusda taymer toʻxtaydi.
// API: fxToast({ text, tone: success|warning|error|loading, action: { label, onClick }, duration }) → { dismiss(), update(opts) };
//      fxToast.promise(promise, { loading, success, error }); fxToast.dismiss(); duration 0 — oʻzi yopilmaydi.
// Ulanish: <div class="fx-toaster" data-fx-toaster data-stack data-timer data-swipe data-placement="bottom-end"></div> (boʻlmasa, birinchi chaqiruvda yaratiladi).
export function toaster(root) {
  if (root._fxToaster) return root._fxToaster;
  const has = a => root.hasAttribute(a), stack = has('data-stack'), swipe = has('data-swipe'), timer = has('data-timer');
  const max = Number(root.dataset.max) || 3, base = Number(root.dataset.duration) || 5000;
  root.popover = 'manual';
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', root.getAttribute('aria-label') || 'Xabarlar');
  root.setAttribute('aria-live', 'polite');
  const live = () => [...root.children].filter(t => t.dataset.state !== 'leaving');
  const reindex = () => { live().forEach((t, i) => t.style.setProperty('--_i', i)); if (!live().length && root.matches(':popover-open')) root.hidePopover(); };
  const remove = (el, now) => {
    clearTimeout(el._t);
    if (el.dataset.state === 'leaving') return;
    el.dataset.state = 'leaving';
    reindex();
    const done = () => { el.remove(); reindex(); };
    now ? done() : (el.addEventListener('transitionend', done, { once: true }), setTimeout(done, 400));
  };
  const arm = (el, ms) => {
    clearTimeout(el._t);
    el._left = ms; el._at = Date.now();
    el.querySelector('.fx-toast__timer')?.remove();
    if (!ms) return;
    el._t = setTimeout(() => remove(el), ms);
    if (timer) { const bar = document.createElement('span'); bar.className = 'fx-toast__timer'; bar.style.setProperty('--_ms', ms + 'ms'); bar.setAttribute('aria-hidden', 'true'); el.append(bar); }
  };
  const pauseAll = () => { for (const el of live()) if (el._left && el._t) { clearTimeout(el._t); el._t = 0; el._left -= Date.now() - el._at; el.dataset.paused = ''; } };
  const resumeAll = () => { for (const el of live()) if (el._left && !el._t) { delete el.dataset.paused; el._at = Date.now(); el._t = setTimeout(() => remove(el), Math.max(el._left, 1000)); } };
  root.addEventListener('pointerenter', pauseAll);
  root.addEventListener('pointerleave', resumeAll);
  root.addEventListener('focusin', pauseAll);
  root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) resumeAll(); });

  const render = (el, o) => {
    delete el.dataset.tone;
    if (o.tone) el.dataset.tone = o.tone;
    el.setAttribute('role', o.tone === 'error' ? 'alert' : 'status');
    el.replaceChildren();
    const text = document.createElement('span'); text.className = 'fx-toast__text'; text.textContent = o.text ?? ''; el.append(text);
    if (o.action?.label) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-toast__action'; b.textContent = o.action.label;
      b.addEventListener('click', () => { o.action.onClick?.(); remove(el); });
      el.append(b);
    }
  };
  const duration = o => o.duration ?? (o.tone === 'loading' ? 0 : o.action ? Math.max(base, 8000) : base);

  function add(o) {
    o = typeof o === 'string' ? { text: o } : { ...o };
    if (!stack) for (const t of live()) remove(t, true);
    const el = document.createElement('div');
    el.className = 'fx-toast';
    render(el, o);
    root.prepend(el);
    if (stack) for (const t of live().slice(max)) remove(t);
    reindex();
    if (!root.matches(':popover-open')) root.showPopover();
    arm(el, duration(o));
    if (swipe) enableSwipe(el);
    return { el, dismiss: () => remove(el), update(n) { n = { ...o, ...(typeof n === 'string' ? { text: n } : n) }; o = n; render(el, n); arm(el, duration(n)); } };
  }
  function enableSwipe(el) {
    let x0 = null;
    el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; x0 = e.clientX; el.setPointerCapture(e.pointerId); el.dataset.dragging = ''; });
    el.addEventListener('pointermove', e => { if (x0 !== null) el.style.setProperty('--_dx', (e.clientX - x0) + 'px'); });
    const end = e => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null; delete el.dataset.dragging;
      if (Math.abs(dx) > el.offsetWidth * 0.35) { el.style.setProperty('--_dx', (dx > 0 ? 1 : -1) * el.offsetWidth + 'px'); remove(el); }
      else el.style.removeProperty('--_dx');
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  root.addEventListener('keydown', e => { if (e.key === 'Escape') for (const t of live()) remove(t); });
  return (root._fxToaster = { add, clear: () => live().forEach(t => remove(t)) });
}

function fxToasterRoot() {
  let r = document.querySelector('[data-fx-toaster]');
  if (!r) { r = document.createElement('div'); r.className = 'fx-toaster'; r.setAttribute('data-fx-toaster', ''); document.body.append(r); }
  if (!(r.dataset.fxReady || '').split(' ').includes('toaster')) r.dataset.fxReady = ((r.dataset.fxReady || '') + ' toaster').trim();   // har çaqiruvda qayta qöşilmasin
  return toaster(r);
}
if (typeof window !== 'undefined' && !window.fxToast) {
  const fn = o => fxToasterRoot().add(o);
  fn.dismiss = () => fxToasterRoot().clear();
  fn.promise = (p, m) => {
    const t = fn({ text: m.loading, tone: 'loading' }), pick = (v, x) => (typeof v === 'function' ? v(x) : v);
    Promise.resolve(p).then(v => t.update({ text: pick(m.success, v), tone: 'success' }), err => t.update({ text: pick(m.error, err), tone: 'error' }));
    return p;
  };
  window.fxToast = fn;
}

// Dialog xulqi (2.73 «yozib tasdiqlang»): kiritilgan matn kutilgan matnga aynan teng boʻlsagina tasdiq tugmasi faollashadi.
// Ulanish: <dialog class="fx-dialog" data-fx-dialog> ichida <input data-fx-dialog-match="kutilgan matn"> va
// <button data-fx-dialog-confirm disabled>. Dialog yopilganda maydon tozalanadi, tugma yana oʻchadi.
// Ustma-ust (4.154): data-stack'li dialog ustida boshqasi ochilsa, pastdagisiga data-behind="1|2", ustkisiga data-over qoʻyiladi.
// Sudraladigan (4.154): data-draggable — .fx-dialog__title (yoki .fx-dialog__head) sichqoncha/barmoq bilan, .fx-dialog__grip fokusda strelkalar
// (Shift — 4×), Home — markazga. Yopilganda markazga qaytadi. Ikkalasi ham data-fx-dialog bilan ulanadi.
export function dialog(root) {
  fxdlgTrack(root);
  if (root.hasAttribute('data-draggable')) fxdlgDrag(root);
  const input = root.querySelector('[data-fx-dialog-match]'), btn = root.querySelector('[data-fx-dialog-confirm]');
  if (!input || !btn) return;
  const sync = () => { btn.disabled = input.value.trim() !== input.getAttribute('data-fx-dialog-match'); };
  input.addEventListener('input', sync);
  root.addEventListener('close', () => { input.value = ''; sync(); });
  sync();
}

const FXDLG_OPEN = [];
function fxdlgStack() {
  for (let i = FXDLG_OPEN.length - 1; i >= 0; i--) if (!FXDLG_OPEN[i].isConnected || !FXDLG_OPEN[i].open) FXDLG_OPEN.splice(i, 1);
  FXDLG_OPEN.forEach((d, i) => {
    const depth = FXDLG_OPEN.length - 1 - i;
    if (depth) d.dataset.behind = String(Math.min(depth, 2)); else delete d.dataset.behind;
    d.toggleAttribute('data-over', !depth && i > 0);
  });
}
function fxdlgTrack(d) {
  if (d._fxdlgTracked) return; d._fxdlgTracked = true;
  const sync = () => { const i = FXDLG_OPEN.indexOf(d); if (d.open && d.matches(':modal')) { if (i < 0) FXDLG_OPEN.push(d); } else if (i >= 0) { FXDLG_OPEN.splice(i, 1); delete d.dataset.behind; d.removeAttribute('data-over'); } fxdlgStack(); };
  new MutationObserver(sync).observe(d, { attributes: true, attributeFilter: ['open'] });
  if (d.open) sync();
}
function fxdlgDrag(d) {
  const handle = d.querySelector('.fx-dialog__head') || d.querySelector('.fx-dialog__title'), grip = d.querySelector('.fx-dialog__grip');
  let x = 0, y = 0;
  const set = (nx, ny) => {
    x = nx; y = ny; d.style.setProperty('--_dx', `${x}px`); d.style.setProperty('--_dy', `${y}px`);
    const r = d.getBoundingClientRect(), M = 8; let dx = 0, dy = 0;
    if (r.right > innerWidth - M) dx = innerWidth - M - r.right; if (r.left + dx < M) dx = M - r.left;
    if (r.bottom > innerHeight - M) dy = innerHeight - M - r.bottom; if (r.top + dy < M) dy = M - r.top;
    if (dx || dy) { x += dx; y += dy; d.style.setProperty('--_dx', `${x}px`); d.style.setProperty('--_dy', `${y}px`); }
  };
  handle?.addEventListener('pointerdown', e => {
    if (e.button !== 0 || (e.target.closest('button, a, input, select, textarea') && e.target.closest('button') !== grip)) return;
    e.preventDefault();
    const sx = e.clientX - x, sy = e.clientY - y; d.setAttribute('data-dragging', ''); handle.setPointerCapture?.(e.pointerId);
    const mv = ev => set(ev.clientX - sx, ev.clientY - sy);
    const up = ev => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); d.removeAttribute('data-dragging'); handle.releasePointerCapture?.(ev.pointerId); };
    handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
  });
  grip?.addEventListener('keydown', e => {
    const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === 'Home') { e.preventDefault(); set(0, 0); return; }
    if (!v) return; e.preventDefault(); const s = e.shiftKey ? 64 : 16; set(x + v[0] * s, y + v[1] * s);
  });
  new MutationObserver(() => { if (!d.open) { x = 0; y = 0; d.style.removeProperty('--_dx'); d.style.removeProperty('--_dy'); } }).observe(d, { attributes: true, attributeFilter: ['open'] });
}

// ---- Dasturiy dialoglar (4.112): HTML yozmasdan Promise qaytaradigan tasdiq / kiritish / xabar oynasi ----
// fxConfirm({ title, text, confirm, cancel, tone: 'danger', match }) → Promise<boolean>
// fxPrompt({ title, text, label, value, placeholder, type, required, confirm, cancel }) → Promise<string|null>
// fxAlert({ title, text, ok }) → Promise<void>
// Oyna mavjud fx-dialog qolipida quriladi (role="alertdialog" tasdiq va xabar uchun), Esc = bekor; yopilgach DOMdan olib tashlanadi,
// fokus oynani ochgan elementga qaytadi. Bir paytda bir nechta chaqirilsa — navbat bilan ochiladi.
let fxdlgQueue = Promise.resolve();
function fxdlgOpen(kind, o = {}) {
  const run = () => new Promise(resolve => {
    const opt = typeof o === 'string' ? { title: o } : o;
    const uid = 'fxq' + Math.random().toString(36).slice(2, 7), back = document.activeElement;
    const d = document.createElement('dialog');
    d.className = 'fx-dialog'; d.dataset.size = 'sm'; d.setAttribute('aria-labelledby', `${uid}-t`);
    if (kind !== 'prompt') d.setAttribute('role', 'alertdialog');
    if (opt.tone === 'danger') d.dataset.variant = 'alert';
    const h = document.createElement('h2'); h.className = 'fx-dialog__title'; h.id = `${uid}-t`; h.textContent = opt.title || (kind === 'alert' ? 'Diqqat' : kind === 'prompt' ? 'Qiymat kiriting' : 'Işonçingiz komilmi?');
    const body = document.createElement('div'); body.className = 'fx-dialog__body';
    if (opt.text) { const p = document.createElement('p'); p.id = `${uid}-d`; p.style.margin = '0'; p.textContent = opt.text; body.append(p); d.setAttribute('aria-describedby', p.id); }
    let input = null;
    if (kind === 'prompt' || opt.match) {
      const wrap = document.createElement('div'); wrap.className = opt.match ? 'fx-dialog__confirm' : 'fx-field';
      if (!opt.match) wrap.style.marginBlockStart = 'var(--fx-space-4)';
      const lab = document.createElement('label'); lab.className = opt.match ? 'fx-dialog__confirm-label' : 'fx-label'; lab.htmlFor = `${uid}-i`;
      if (opt.match) { lab.append('Tasdiqlaş uçun '); const c = document.createElement('code'); c.textContent = opt.match; lab.append(c, ' deb yozing'); } else lab.textContent = opt.label || opt.title || 'Qiymat';
      input = document.createElement('input'); input.className = 'fx-input'; input.id = `${uid}-i`; input.autocomplete = 'off';
      input.type = opt.type || 'text'; if (opt.placeholder) input.placeholder = opt.placeholder; if (opt.value != null) input.value = opt.value; if (opt.required) input.required = true;
      wrap.append(lab, input); body.append(wrap);
    }
    const form = document.createElement('form'); form.method = 'dialog'; form.className = 'fx-dialog__actions';
    const mk = (txt, val, variant) => { const b = document.createElement('button'); b.className = 'fx-btn'; b.value = val; b.textContent = txt; if (variant) b.dataset.variant = variant; return b; };
    const ok = mk(opt.confirm || opt.ok || (kind === 'alert' ? 'Tuşunarli' : kind === 'prompt' ? 'Saqlaş' : 'Tasdiqlaş'), 'ok', opt.tone === 'danger' ? 'danger' : 'primary');
    let cancel = null;
    if (kind !== 'alert') { cancel = mk(opt.cancel || 'Bekor qiliş', 'cancel'); cancel.type = 'button'; form.append(cancel); }
    form.append(ok);
    if (input) {
      const sync = () => { ok.disabled = opt.match ? input.value.trim() !== opt.match : !!opt.required && !input.value.trim(); };
      input.addEventListener('input', sync); sync();
    }
    d.append(h, body, form);
    // Xavfli amalda fokus «Bekor qilish»da (tasodifiy Enter oʻchirmasin), kiritishda — maydonda, qolganida — asosiy tugmada
    (opt.tone === 'danger' && cancel ? cancel : input || ok).autofocus = true;
    // Natija «close» hodisasini kutmasdan beriladi (bir marta); tashqaridan d.close() qilinsa ham ishlaydi
    let done = false;
    const finish = val => {
      if (done) return; done = true;
      if (d.open) d.close(val);
      const yes = val === 'ok';
      resolve(kind === 'confirm' ? yes : kind === 'prompt' ? (yes ? input.value : null) : undefined);
      setTimeout(() => d.remove(), 400);
      if (back && back.isConnected && typeof back.focus === 'function') back.focus();
    };
    cancel?.addEventListener('click', () => finish('cancel'));
    form.addEventListener('submit', e => { e.preventDefault(); if (ok.disabled) return; if (input && !opt.match && !input.checkValidity()) { input.reportValidity(); return; } finish('ok'); });
    d.addEventListener('cancel', e => { e.preventDefault(); finish('cancel'); });
    d.addEventListener('close', () => finish(d.returnValue === 'ok' ? 'ok' : 'cancel'));
    document.body.append(d);
    fxdlgTrack(d); // ustma-ust: fxConfirm data-stack'li dialog ustida ochilsa, u orqaga ketadi
    d.returnValue = '';
    d.showModal();
  });
  const p = fxdlgQueue.then(run);
  fxdlgQueue = p.catch(() => {});
  return p;
}
export function fxConfirm(o) { return fxdlgOpen('confirm', o); }
export function fxPrompt(o) { return fxdlgOpen('prompt', o); }
export function fxAlert(o) { return fxdlgOpen('alert', o); }
if (typeof window !== 'undefined') Object.assign(window, { fxConfirm, fxPrompt, fxAlert });

// Xabar amallari: toolbar klaviaturasi (← → Home End, roving tabindex), nusxa (clipboard, ✓ 2 s), 👍/👎 (aria-pressed, bir-birini bekor qiladi),
// tarmoq ‹ 2/3 › (data-index, data-total). Har bosish: fx-action {action, pressed?, index?} (bubbles). Ulanish: <div class="fx-msgactions" role="toolbar"
// data-fx-msgactions> <button class="fx-msgactions__btn" data-action="copy|retry|like|dislike|edit|prev|next|…">; nusxa matni — data-copy-target="#id"
// yoki eng yaqin .fx-message__body.
export function msgactions(root) {
  const btns = () => [...root.querySelectorAll('.fx-msgactions__btn:not(:disabled)')];
  const status = root.querySelector('.fx-msgactions__status');
  const say = t => { if (status) { status.textContent = t; setTimeout(() => { status.textContent = ''; }, 2000); } };
  const rove = b => btns().forEach(x => { x.tabIndex = x === b ? 0 : -1; });
  rove(btns()[0]);
  root.addEventListener('focusin', e => { const b = e.target.closest('.fx-msgactions__btn'); if (b) rove(b); });
  root.addEventListener('keydown', e => {
    const l = btns(), i = l.indexOf(document.activeElement); if (i < 0) return;
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: l.length - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault(); l[(j + l.length) % l.length].focus();
  });
  const emit = (action, detail = {}) => root.dispatchEvent(new CustomEvent('fx-action', { bubbles: true, detail: { action, ...detail } }));
  const branch = root.querySelector('.fx-msgactions__branch');
  const paint = () => { if (branch) branch.textContent = (root.dataset.index || 1) + '/' + (root.dataset.total || 1); };
  paint();
  root.addEventListener('click', async e => {
    const b = e.target.closest('.fx-msgactions__btn'); if (!b || !root.contains(b)) return;
    const a = b.dataset.action;
    if (a === 'copy') {
      const src = (b.dataset.copyTarget && document.querySelector(b.dataset.copyTarget)) || root.closest('.fx-message')?.querySelector('.fx-message__body');
      try { await navigator.clipboard.writeText((b.dataset.copy ?? src?.innerText ?? '').trim()); b.dataset.state = 'copied'; say(b.dataset.labelCopied || 'Nusxalandi'); setTimeout(() => { delete b.dataset.state; }, 2000); }
      catch { say(b.dataset.labelError || 'Nusxa olib bölmadi'); }
    } else if (a === 'like' || a === 'dislike') {
      const on = b.getAttribute('aria-pressed') !== 'true';
      root.querySelectorAll('[data-action="like"], [data-action="dislike"]').forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', String(on));
      return emit(a, { pressed: on });
    } else if (a === 'prev' || a === 'next') {
      const total = +(root.dataset.total || 1), idx = Math.min(total, Math.max(1, +(root.dataset.index || 1) + (a === 'next' ? 1 : -1)));
      root.dataset.index = idx; paint();
      root.querySelector('[data-action="prev"]')?.toggleAttribute('disabled', idx <= 1);
      root.querySelector('[data-action="next"]')?.toggleAttribute('disabled', idx >= total);
      return emit(a, { index: idx });
    }
    if (a) emit(a);
  });
}

// Suhbat oqimi: pastda boʻlsangiz yangi xabar/oqim matni avtomatik pastga tushadi; yuqoriga chiqsangiz — joyingiz saqlanadi va
// «↓ Yangi xabar» tugmasi (yangi xabarlar soni bilan) chiqadi. Ulanish: <div class="fx-conversation" data-fx-conversation>
// <div class="fx-conversation__log" role="log" aria-live="polite" tabindex="0"> … <button class="fx-conversation__jump" hidden>… <span data-count></span>.
// root.fxScrollToBottom() — qoʻlda pastga. Oqimli xabarga aria-busy="true" qoʻying (tugagach olib tashlang) — ekran oʻqigich butun oqimni takrorlamaydi.
export function conversation(root) {
  const log = root.querySelector('.fx-conversation__log'), jump = root.querySelector('.fx-conversation__jump');
  if (!log) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const atBottom = () => log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  let stick = true, fresh = 0, lock = 0;
  const paint = () => {
    root.toggleAttribute('data-at-bottom', stick);
    if (stick) fresh = 0;
    if (jump) { jump.hidden = stick; const c = jump.querySelector('[data-count]'); if (c) c.textContent = fresh ? String(fresh) : ''; }
  };
  const toBottom = smooth => {
    stick = true; paint();
    if (smooth && !reduce) { clearTimeout(lock); lock = setTimeout(() => { lock = 0; stick = atBottom(); paint(); }, 700); }
    log.scrollTo({ top: log.scrollHeight, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  };
  root.fxScrollToBottom = () => toBottom(true);
  log.addEventListener('scroll', () => { if (lock) return; stick = atBottom(); paint(); }, { passive: true });
  jump?.addEventListener('click', () => toBottom(true));
  new MutationObserver(muts => {
    if (stick) { toBottom(false); return; }
    for (const m of muts) if (m.target === log) fresh += [...m.addedNodes].filter(n => n.nodeType === 1 && !n.matches('.fx-message-divider')).length;
    paint();
  }).observe(log, { childList: true, subtree: true, characterData: true });
  toBottom(false);
}

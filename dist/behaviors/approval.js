// Tasdiqlash soʻrovi: [data-approve] / [data-deny] / [data-always] tugmalari qarorni yozadi — data-state="approved|denied", natija
// .fx-approval__result da (role="status"), fokus natijaga oʻtadi (tugmalar yashirinadi). Hodisa: fx-approval {decision: approve|deny|always} (bubbles).
// data-autofocus boʻlsa, soʻrov paydo boʻlganda fokus XAVFSIZ tugmaga ([data-deny]) tushadi. Matnlar: data-text-approved / -denied / -always.
export function approval(root) {
  const result = root.querySelector('.fx-approval__result');
  const T = { approve: root.dataset.textApproved || 'Ruxsat berildi', always: root.dataset.textAlways || 'Har doim ruxsat etildi', deny: root.dataset.textDenied || 'Rad etildi' };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-approve], [data-deny], [data-always]');
    if (!b || !root.contains(b) || (root.dataset.state && root.dataset.state !== 'pending')) return;
    const d = b.hasAttribute('data-deny') ? 'deny' : b.hasAttribute('data-always') ? 'always' : 'approve';
    root.dataset.state = d === 'deny' ? 'denied' : 'approved';
    if (result) { result.textContent = T[d]; result.tabIndex = -1; result.focus(); }
    root.dispatchEvent(new CustomEvent('fx-approval', { bubbles: true, detail: { decision: d } }));
  });
  if (root.hasAttribute('data-autofocus') && root.dataset.state !== 'approved' && root.dataset.state !== 'denied') root.querySelector('[data-deny]')?.focus();
}

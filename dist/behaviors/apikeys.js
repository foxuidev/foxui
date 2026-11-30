// API kalitlari (4.188): <section class="fx-apikeys" data-fx-apikeys> — «Yangi kalit» dialogi (<dialog> ichida form.fx-apikeys__form:
// name, muddat select [name="expires"] (kun; 0 — muddatsiz), ruxsat radio [name="scope"]), bir martalik panel .fx-apikeys__reveal
// (.fx-apikeys__key + fx-copy + [data-apikeys-done]), jadval tbody'da .fx-apikeys__row. Yaratish: «fx-apikey-create» (cancelable, detail
// {name, expires, scope, reveal(key)}) — server kalit bersa: e.preventDefault() va keyin e.detail.reveal('fx_live_…'); aks holda namuna
// uchun brauzerda tasodifiy kalit yasaladi. Panel yopilganda kalit DOMdan oʻchiriladi. Bekor qilish — fxConfirm, qator «Bekor qilingan».
// Hodisa: «fx-apikey-revoke» {name, prefix}.
export function apikeys(root) {
  const dlg = root.querySelector('dialog'), form = dlg?.querySelector('.fx-apikeys__form'), tbody = root.querySelector('.fx-apikeys__table tbody');
  const panel = root.querySelector('.fx-apikeys__reveal'), keyEl = panel?.querySelector('.fx-apikeys__key'), title = panel?.querySelector('.fx-apikeys__reveal-title');
  if (!form || !tbody || !panel || !keyEl) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const p2 = n => String(n).padStart(2, '0'), dmy = d => `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`;
  const rand = n => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => a[x % a.length]).join(''); };
  let newRow = null;
  const reveal = ({ name, key, expires, scope }) => {
    const exp = +expires ? new Date(Date.now() + +expires * 864e5) : null;
    const tr = document.createElement('tr'); tr.className = 'fx-apikeys__row'; tr.dataset.state = 'new'; tr.dataset.name = name;
    tr.innerHTML = `<td><span class="fx-apikeys__name">${esc(name)}</span></td><td><span class="fx-apikeys__prefix">${esc(key.slice(0, 12))}…</span></td><td>${esc(scope)}</td>` +
      `<td class="fx-apikeys__muted">${dmy(new Date())}</td><td class="fx-apikeys__muted">Hali işlatilmagan</td><td class="fx-apikeys__muted fx-apikeys__expires">${exp ? dmy(exp) : 'Muddatsiz'}</td>` +
      `<td><button class="fx-btn" type="button" data-variant="danger-ghost" data-size="sm" data-apikeys-revoke aria-label="«${esc(name)}» kalitini bekor qiliş">Bekor qiliş</button></td>`;
    tbody.prepend(tr); newRow = tr;
    keyEl.textContent = key; if (title) title.textContent = `«${name}» kaliti yaratildi`;
    panel.hidden = false; (title || panel).setAttribute('tabindex', '-1'); (title || panel).focus();
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const fd = new FormData(form), name = String(fd.get('name') || '').trim(), expires = String(fd.get('expires') || '0');
    const scopeEl = form.querySelector('[name="scope"]:checked'), scope = scopeEl ? (scopeEl.closest('label')?.textContent.trim() || scopeEl.value) : 'Töliq';
    dlg.close();
    let done = false;
    const ev = new CustomEvent('fx-apikey-create', { bubbles: true, cancelable: true, detail: { name, expires: +expires, scope, reveal: key => { if (!done) { done = true; reveal({ name, key, expires, scope }); } } } });
    root.dispatchEvent(ev);
    if (!ev.defaultPrevented) ev.detail.reveal('fx_live_' + rand(32));
    form.reset();
  });
  panel.querySelector('[data-apikeys-done]')?.addEventListener('click', () => {
    keyEl.textContent = ''; panel.hidden = true;
    if (newRow) { newRow.querySelector('[data-apikeys-revoke]')?.focus(); setTimeout(() => { if (newRow?.dataset.state === 'new') delete newRow.dataset.state; }, 4000); }
  });
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-apikeys-revoke]'); if (!b) return;
    const tr = b.closest('.fx-apikeys__row'), name = tr?.querySelector('.fx-apikeys__name')?.textContent.trim() || '', prefix = tr?.querySelector('.fx-apikeys__prefix')?.textContent.trim() || '';
    const yes = await fxConfirm({ title: `«${name}» kaliti bekor qilinsinmi?`, text: 'Şu kalitdan foydalanayotgan integratsiyalar darhol işlamay qoladi. Buni qaytarib bölmaydi.', confirm: 'Bekor qiliş', cancel: 'Qoldiriş', tone: 'danger' });
    if (!yes) { b.focus(); return; }
    tr.dataset.state = 'revoked';
    const st = tr.querySelector('.fx-apikeys__expires'); if (st) st.innerHTML = '<span class="fx-status" data-tone="neutral">Bekor qilingan</span>';
    const cell = b.parentElement; b.remove(); cell.innerHTML = '<span class="fx-apikeys__muted">—</span>';
    root.dispatchEvent(new CustomEvent('fx-apikey-revoke', { bubbles: true, detail: { name, prefix } }));
    (root.querySelector('.fx-apikeys__row:not([data-state="revoked"]) [data-apikeys-revoke]') || root.querySelector('.fx-apikeys__head .fx-btn'))?.focus();
  });
}

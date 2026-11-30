// Jamoa a'zolari (4.186): <section class="fx-members" data-fx-members data-seats="10"> — taklif formasi [data-members-invite]
// (email + rol), jadval tbody'da qatorlar .fx-members__row[data-state="active|pending"][data-email]. Taklif yuborilsa qator
// «Kutilmoqda» bilan qoʻshiladi (takroriy email va oʻrin tugashi tekshiriladi), «Bekor qilish/Olib tashlash» — fxConfirm bilan
// tasdiqlanib olib tashlanadi, fokus qoʻshni qatorga oʻtadi; «Qayta yuborish» bir daqiqaga oʻchadi. Natijalar jonli hududda aytiladi.
// Hodisalar: fx-members-invite {email, role}, fx-members-remove {email, pending}, fx-members-resend {email}, fx-members-role {email, role}.
export function members(root) {
  const form = root.querySelector('[data-members-invite]'), tbody = root.querySelector('.fx-members__table tbody');
  if (!form || !tbody) return;
  const seats = () => +(root.dataset.seats || 0), msg = root.querySelector('.fx-members__msg'), seatOut = root.querySelector('[data-members-seats]'), bar = root.querySelector('.fx-members__seats .fx-progress');
  const say = (text, tone) => { if (!msg) return; msg.textContent = text; if (tone) msg.dataset.tone = tone; else delete msg.dataset.tone; };
  const rows = () => [...tbody.querySelectorAll('.fx-members__row:not([data-state="removing"])')];
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sync = () => {
    const n = rows().length, S = seats(), full = S && n >= S;
    if (seatOut) seatOut.textContent = S ? `${n} / ${S}` : String(n);
    if (bar && S) { bar.style.setProperty('--fx-progress-value', `${Math.min(100, n / S * 100)}%`); bar.setAttribute('aria-valuenow', String(n)); bar.setAttribute('aria-valuemax', String(S)); }
    form.toggleAttribute('data-full', !!full);
    for (const el of form.querySelectorAll('input, select, button')) el.disabled = !!full;
    if (full) say(`Hamma ${S} örin band. Taklif uçun tarifni kengaytiring yoki a'zoni olib taşlang.`, 'error');
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (seats() && rows().length >= seats()) { sync(); return; }
    const em = form.querySelector('input[type="email"]'), roleSel = form.querySelector('select');
    if (!em.checkValidity() || !em.value.trim()) { say('Töğri email kiriting, masalan: hamkasb@kompaniya.uz', 'error'); em.focus(); return; }
    const email = em.value.trim().toLowerCase(), role = roleSel ? roleSel.selectedOptions[0].text : 'A\'zo';
    if (rows().some(r => r.dataset.email === email)) { say(`${email} allaqaçon jamoada yoki taklif kutilmoqda`, 'error'); em.focus(); return; }
    const opts = roleSel ? [...roleSel.options].map(o => `<option${o.text === role ? ' selected' : ''}>${esc(o.text)}</option>`).join('') : '';
    const tr = document.createElement('tr'); tr.className = 'fx-members__row'; tr.dataset.state = 'pending'; tr.dataset.email = email;
    const ini = email.slice(0, 2).toUpperCase();
    tr.innerHTML = `<td><div class="fx-persona" data-size="sm"><span class="fx-avatar" data-size="sm" role="img" aria-label="${esc(email)}">${esc(ini)}</span><span class="fx-persona__text"><span class="fx-persona__name">${esc(email)}</span><span class="fx-persona__meta">Taklif hozir yuborildi</span></span></div></td>` +
      `<td><span class="fx-select-wrap"><select class="fx-select fx-members__role" data-size="sm" aria-label="Rol: ${esc(email)}">${opts}</select></span></td>` +
      `<td><span class="fx-status" data-tone="pending">Kutilmoqda</span></td><td class="fx-members__when">—</td>` +
      `<td><div class="fx-members__actions"><button class="fx-btn" type="button" data-variant="ghost" data-size="sm" data-members-resend>Qayta yuboriş</button><button class="fx-btn" type="button" data-variant="danger-ghost" data-size="sm" data-members-remove>Bekor qiliş</button></div></td>`;
    tbody.append(tr);
    root.dispatchEvent(new CustomEvent('fx-members-invite', { bubbles: true, detail: { email, role } }));
    em.value = ''; say(`Taklif ${email} manziliga yuborildi`, 'success'); sync();
    if (!form.hasAttribute('data-full')) em.focus();
  });
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-members-remove], [data-members-resend]'); if (!b) return;
    const tr = b.closest('.fx-members__row'), email = tr?.dataset.email || '', pending = tr?.dataset.state === 'pending';
    const name = tr?.querySelector('.fx-persona__name')?.textContent.trim() || email;
    if (b.hasAttribute('data-members-resend')) {
      root.dispatchEvent(new CustomEvent('fx-members-resend', { bubbles: true, detail: { email } }));
      const t0 = b.textContent; b.disabled = true; b.textContent = 'Yuborildi ✓'; say(`Taklif ${email} manziliga qayta yuborildi`, 'success');
      setTimeout(() => { b.disabled = false; b.textContent = t0; }, +(root.dataset.resendCooldown || 60) * 1000); return;
    }
    const yes = await fxConfirm(pending
      ? { title: 'Taklif bekor qilinsinmi?', text: `${email} manziliga yuborilgan havola işlamay qoladi.`, confirm: 'Bekor qiliş', cancel: 'Qoldiriş', tone: 'danger' }
      : { title: `${name} jamoadan olib taşlansinmi?`, text: 'U kira olmaydi; yaratgan yozuvlari jamoada qoladi.', confirm: 'Olib taşlaş', cancel: 'Qoldiriş', tone: 'danger' });
    if (!yes) return;
    const list = rows(), i = list.indexOf(tr), next = list[i + 1] || list[i - 1];
    tr.dataset.state = 'removing';
    root.dispatchEvent(new CustomEvent('fx-members-remove', { bubbles: true, detail: { email, pending } }));
    say(pending ? `${email} taklifi bekor qilindi` : `${name} jamoadan olib taşlandi`, 'success'); sync();
    setTimeout(() => tr.remove(), 250);
    (next?.querySelector('[data-members-remove], select') || form.querySelector('input'))?.focus();
  });
  root.addEventListener('change', e => {
    const s = e.target.closest('.fx-members__role'); if (!s) return;
    const tr = s.closest('.fx-members__row'); root.dispatchEvent(new CustomEvent('fx-members-role', { bubbles: true, detail: { email: tr?.dataset.email, role: s.selectedOptions[0].text } }));
    say(`Rol özgardi: ${tr?.querySelector('.fx-persona__name')?.textContent.trim()} — ${s.selectedOptions[0].text}`, 'success');
  });
  if (msg) msg.setAttribute('aria-live', 'polite');
  sync();
}

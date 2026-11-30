// «Foydali boʻldimi?» (4.199): <section class="fx-helpful" data-fx-helpful data-id="sahifa-kaliti"> — [data-helpful="yes|no"] tugmalari
// (aria-pressed), tanlovdan keyin .fx-helpful__form ochiladi: [data-helpful-for="no"] / [data-helpful-for="yes"] qismlari faqat shu
// javobda koʻrinadi (sabab chip'lari — checkbox, izoh — textarea). «Yuborish» yoki [data-helpful-skip] → hodisa «fx-helpful»
// {id, value: 'yes'|'no', reasons: [], comment} va .fx-helpful__thanks (fokus shu yerga). Javob localStorage'da «fx-helpful:<id>» —
// qayta kirganda rahmat holati koʻrinadi (data-demo — saqlamaydi). Esc formada — tanlovni bekor qiladi, fokus tugmaga qaytadi.
export function helpful(root) {
  const id = root.dataset.id || location.pathname, key = `fx-helpful:${id}`, demo = root.hasAttribute('data-demo');
  const btns = [...root.querySelectorAll('[data-helpful]')], form = root.querySelector('.fx-helpful__form'), thanks = root.querySelector('.fx-helpful__thanks'), ask = root.querySelector('.fx-helpful__ask');
  let value = null;
  const show = v => {
    value = v;
    for (const b of btns) b.setAttribute('aria-pressed', String(b.dataset.helpful === v));
    root.dataset.state = v ? 'answered' : 'idle';
    if (!form) return;
    form.hidden = !v;
    for (const el of form.querySelectorAll('[data-helpful-for]')) el.hidden = el.dataset.helpfulFor !== v;
    if (v) (form.querySelector('[data-helpful-for]:not([hidden]) input, [data-helpful-for]:not([hidden]) textarea, textarea') || form).focus();
  };
  const finish = (skip) => {
    const vis = el => !el.closest('[hidden]');
    const reasons = form ? [...form.querySelectorAll('input[type="checkbox"]:checked')].filter(vis).map(i => i.value) : [];
    const ta = form ? [...form.querySelectorAll('textarea')].find(vis) : null;
    const detail = { id, value, reasons: skip ? [] : reasons, comment: skip ? '' : (ta?.value.trim() || '') };
    if (!demo) try { localStorage.setItem(key, JSON.stringify({ value, at: new Date().toISOString() })); } catch { /* xususiy rejim */ }
    root.dispatchEvent(new CustomEvent('fx-helpful', { bubbles: true, detail }));
    if (ask) ask.hidden = true; if (form) form.hidden = true;
    root.dataset.state = 'done';
    if (thanks) { thanks.hidden = false; thanks.tabIndex = -1; thanks.focus(); }
  };
  // formasiz (ixcham) variant — bosish darhol yuboradi
  for (const b of btns) b.addEventListener('click', () => { if (!form) { show(b.dataset.helpful); finish(true); return; } show(b.getAttribute('aria-pressed') === 'true' && !form.hidden ? null : b.dataset.helpful); });
  form?.addEventListener('submit', e => { e.preventDefault(); finish(false); });
  root.querySelector('[data-helpful-skip]')?.addEventListener('click', () => finish(true));
  form?.addEventListener('keydown', e => { if (e.key === 'Escape') { const was = value; show(null); btns.find(b => b.dataset.helpful === was)?.focus(); } });
  root.querySelector('[data-helpful-again]')?.addEventListener('click', () => {
    if (!demo) try { localStorage.removeItem(key); } catch {}
    if (thanks) thanks.hidden = true; if (ask) ask.hidden = false; show(null); btns[0]?.focus();
  });
  if (form) form.hidden = true;
  if (thanks) thanks.hidden = true;
  let saved = null; if (!demo) try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  if (saved?.value) { value = saved.value; if (ask) ask.hidden = true; if (thanks) thanks.hidden = false; root.dataset.state = 'done'; } else show(null);
}

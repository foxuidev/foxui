// AI savolnoma (4.202): <div class="fx-questionnaire" data-fx-questionnaire> <form class="fx-questionnaire__form">
//   <fieldset class="fx-questionnaire__step" [data-optional]> <legend class="fx-questionnaire__q"> … <label class="fx-questionnaire__option">
//   <input type="radio|checkbox" name value> <span class="fx-questionnaire__key">1</span> <span class="fx-questionnaire__label"> … [data-other + input.fx-questionnaire__other]
//   </fieldset> … <div class="fx-questionnaire__actions"> [data-q="skip|back|next"] </div> </form> <dl class="fx-questionnaire__summary" hidden></dl> </div>
// Savollar bittadan: «Keyingi» javob boʻlmaguncha oʻchiq (data-optional boʻlmasa), 1–9 raqam tugmalari variantni tanlaydi/almashtiradi,
// Enter — keyingi, «Boshqa» tanlansa matn maydoniga fokus. Oxirida javoblar xulosasi. Hodisa: «fx-questionnaire-submit» (detail {answers}).
export function questionnaire(root) {
  const form = root.querySelector('.fx-questionnaire__form'), steps = [...root.querySelectorAll('.fx-questionnaire__step')];
  if (!form || !steps.length) return;
  const btn = k => root.querySelector(`[data-q="${k}"]`), next = btn('next'), back = btn('back'), skip = btn('skip');
  const prog = root.querySelector('.fx-questionnaire__progress'), summary = root.querySelector('.fx-questionnaire__summary');
  let bar = root.querySelector('.fx-questionnaire__bar');
  if (!bar && steps.length > 1) { bar = document.createElement('div'); bar.className = 'fx-questionnaire__bar'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = steps.map(() => '<i></i>').join(''); form.before(bar); }
  const skipped = new Set(); let cur = 0;
  const inputs = s => [...s.querySelectorAll('.fx-questionnaire__option > input:is([type="radio"], [type="checkbox"])')];
  const answered = s => inputs(s).some(i => i.checked && (!i.closest('[data-other]') || i.closest('[data-other]').querySelector('.fx-questionnaire__other')?.value.trim()));
  const valueOf = s => inputs(s).filter(i => i.checked).map(i => { const o = i.closest('[data-other]'); return o ? (o.querySelector('.fx-questionnaire__other')?.value.trim() || '') : (i.closest('label').querySelector('.fx-questionnaire__label')?.textContent.trim() || i.value); }).filter(Boolean);
  const sync = () => {
    const s = steps[cur];
    if (next) { next.disabled = !answered(s) && !s.hasAttribute('data-optional'); next.textContent = cur === steps.length - 1 ? (next.dataset.last || 'Yuboriş') : (next.dataset.label || 'Keyingi'); }
    if (back) back.hidden = cur === 0;
    if (prog) prog.textContent = `${cur + 1} / ${steps.length}`;
    [...(bar?.children || [])].forEach((b, k) => { b.toggleAttribute('data-done', k < cur); b.toggleAttribute('data-current', k === cur); });
  };
  const show = (i, focus = true) => {
    cur = Math.max(0, Math.min(steps.length - 1, i));
    steps.forEach((s, k) => { s.hidden = k !== cur; });
    sync();
    if (focus) { const s = steps[cur], f = inputs(s).find(x => x.checked) || inputs(s)[0]; f?.focus(); }
  };
  const finish = () => {
    const answers = {};
    for (const s of steps) { const name = inputs(s)[0]?.name || ''; const v = skipped.has(s) ? null : valueOf(s); answers[name] = v && (inputs(s)[0]?.type === 'checkbox' ? v : v[0] ?? null); }
    if (summary) {
      summary.innerHTML = '';
      for (const s of steps) {
        const dt = document.createElement('dt'), dd = document.createElement('dd'), v = skipped.has(s) ? null : valueOf(s);
        dt.textContent = s.querySelector('.fx-questionnaire__q')?.textContent.trim() || '';
        dd.textContent = v && v.length ? v.join(', ') : 'Ötkazib yuborildi'; if (!v || !v.length) dd.dataset.skipped = '';
        summary.append(dt, dd);
      }
      summary.hidden = false; summary.setAttribute('tabindex', '-1');
    }
    root.dataset.state = 'done'; if (prog) prog.textContent = 'Javoblar yuborildi';
    [...(bar?.children || [])].forEach(b => { b.setAttribute('data-done', ''); b.removeAttribute('data-current'); });
    root.dispatchEvent(new CustomEvent('fx-questionnaire-submit', { bubbles: true, detail: { answers } }));
    summary?.focus();
  };
  const go = () => { if (next?.disabled) return; skipped.delete(steps[cur]); cur === steps.length - 1 ? finish() : show(cur + 1); };
  form.addEventListener('submit', e => { e.preventDefault(); go(); });
  next?.addEventListener('click', e => { e.preventDefault(); go(); });
  back?.addEventListener('click', () => show(cur - 1));
  skip?.addEventListener('click', () => { skipped.add(steps[cur]); cur === steps.length - 1 ? finish() : show(cur + 1); });
  form.addEventListener('change', e => { const o = e.target.closest('[data-other]'); if (o && e.target.checked && e.target.matches('.fx-questionnaire__option > input:is([type="radio"], [type="checkbox"])')) o.querySelector('.fx-questionnaire__other')?.focus(); sync(); });
  form.addEventListener('input', e => { if (e.target.matches('.fx-questionnaire__other')) { const i = e.target.closest('label').querySelector(':scope > input:is([type="radio"], [type="checkbox"])'); if (i && !i.checked) i.checked = true; sync(); } });
  // 1–9: joriy savolda shu raqamli variant (matn maydonida yozilayotganda emas)
  root.addEventListener('keydown', e => {
    if (e.target.matches('input[type="text"], input:not([type]), textarea') || e.ctrlKey || e.metaKey || e.altKey) { if (e.key === 'Enter' && e.target.matches('.fx-questionnaire__other')) { e.preventDefault(); go(); } return; }
    const n = /^[1-9]$/.test(e.key) ? +e.key : 0; if (!n || root.dataset.state === 'done') return;
    const i = inputs(steps[cur])[n - 1]; if (!i) return;
    e.preventDefault(); i.checked = i.type === 'checkbox' ? !i.checked : true; i.focus(); i.dispatchEvent(new Event('change', { bubbles: true }));
  });
  show(0, false);
}

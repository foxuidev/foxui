// Koʻp bosqichli forma: Qadamlar (fx-steps) + har qadam panel + Orqaga/Keyingi/Yuborish. "Keyingi" joriy panelni brauzer
// tekshiruvi (required, pattern, type) bilan tekshiradi; xato boʻlsa oʻsha maydonda toʻxtaydi va qadam «xato» belgisini oladi.
// Qadam almashganda fokus panel sarlavhasiga (.fx-wizard__title) ketadi. data-review paneli — javoblar xulosasi («Oʻzgartirish» bilan).
// Hodisa: "fx-wizard-step" (detail.index). Ulanish: <form class="fx-wizard" data-fx-wizard> <ol class="fx-steps"> <section class="fx-wizard__panel"> … <div class="fx-wizard__footer">
//   tugmalar: [data-wizard="prev|next|submit"], holat matni: [data-wizard-status]
export function wizard(root) {
  const panels = [...root.querySelectorAll('.fx-wizard__panel')];
  if (!panels.length) return;
  const steps = [...root.querySelectorAll('.fx-steps__item')], last = panels.length - 1;
  const btn = k => root.querySelector(`[data-wizard="${k}"]`);
  const prev = btn('prev'), next = btn('next'), submit = btn('submit'), status = root.querySelector('[data-wizard-status]');
  const reviewIdx = panels.findIndex(p => p.hasAttribute('data-review'));
  const bad = new Set();
  let cur = Math.max(0, panels.findIndex(p => !p.hidden));
  const controls = i => [...panels[i].querySelectorAll('input,select,textarea')].filter(el => !el.disabled);
  const check = i => {
    const el = controls(i).find(c => !c.checkValidity());
    if (el) { bad.add(i); el.reportValidity(); return false; }
    bad.delete(i); return true;
  };
  const text = el => (el?.textContent || '').replace(/\s*\*\s*$/, '').trim();
  const review = () => {
    const dl = panels[reviewIdx].querySelector('dl'); if (!dl) return;
    const rows = [];
    panels.forEach((p, k) => {
      if (k === reviewIdx) return;
      for (const u of p.querySelectorAll('fieldset, .fx-field')) {
        if (u.matches('.fx-field') && u.closest('fieldset') && p.contains(u.closest('fieldset'))) continue;
        let label, val;
        if (u.matches('fieldset')) {
          label = text(u.querySelector('legend'));
          val = [...u.querySelectorAll('input:checked')].map(i => text(i.closest('label'))).join(', ');
        } else {
          label = text(u.querySelector('.fx-label'));
          const c = u.querySelector('input,select,textarea');
          if (!c) continue;
          val = c.type === 'password' ? (c.value ? '••••••••' : '') : c.type === 'checkbox' ? (c.checked ? 'Ha' : 'Yöq')
            : c.type === 'file' ? [...c.files].map(f => f.name).join(', ') : c.tagName === 'SELECT' ? [...c.selectedOptions].map(o => o.text).join(', ') : c.value;
        }
        if (label) rows.push([label, val || '—', k]);
      }
    });
    dl.replaceChildren(...rows.flatMap(([l, v, k]) => {
      const dt = document.createElement('dt'), dd = document.createElement('dd'), s = document.createElement('span'), b = document.createElement('button');
      dt.textContent = l; s.textContent = v;
      b.type = 'button'; b.className = 'fx-wizard__edit'; b.dataset.goto = k; b.textContent = 'Özgartiriş'; b.setAttribute('aria-label', `${l}: oʻzgartirish`);
      dd.append(s, b); return [dt, dd];
    }));
  };
  const show = (i, focus = true) => {
    cur = i;
    panels.forEach((p, k) => { p.hidden = k !== i; });
    steps.forEach((s, k) => {
      s.removeAttribute('aria-current'); s.removeAttribute('data-state');
      s.querySelector('[data-sr]')?.remove();
      const mark = word => { const sr = document.createElement('span'); sr.className = 'fx-sr-only'; sr.dataset.sr = ''; sr.textContent = `, ${word}`; s.append(sr); };
      if (k === i) s.setAttribute('aria-current', 'step');
      else if (bad.has(k)) { s.dataset.state = 'error'; mark('xato bor'); }
      else if (k < i) { s.dataset.state = 'done'; mark('bajarildi'); }
    });
    if (prev) prev.hidden = i === 0;
    if (next) next.hidden = i === last;
    if (submit) submit.hidden = i !== last;
    if (status) status.textContent = `${i + 1}-qadam / ${panels.length}`;
    if (i === reviewIdx) review();
    root.dispatchEvent(new CustomEvent('fx-wizard-step', { bubbles: true, detail: { index: i } }));
    if (focus) { const t = panels[i].querySelector('.fx-wizard__title') || panels[i]; if (!t.hasAttribute('tabindex')) t.tabIndex = -1; t.focus(); }
  };
  next?.addEventListener('click', () => { if (check(cur)) show(Math.min(cur + 1, last)); else show(cur, false); });
  prev?.addEventListener('click', () => show(Math.max(cur - 1, 0)));
  root.addEventListener('click', e => { const g = e.target.closest('[data-goto]'); if (g && root.contains(g)) show(+g.dataset.goto); });
  root.addEventListener('submit', e => {
    if (cur < last) { e.preventDefault(); next?.click(); return; }   // Enter oxirgi qadamdan oldin yubormaydi
    for (let k = 0; k <= last; k++) if (k !== reviewIdx && !check(k)) { e.preventDefault(); show(k, false); controls(k).find(c => !c.checkValidity())?.focus(); return; }
  });
  show(cur, false);
}

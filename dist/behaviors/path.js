// Bosqich yoʻli (4.140): <div class="fx-path" data-fx-path> <div class="fx-path__stages" role="tablist" aria-label> button.fx-path__stage[role=tab]
// (data-state="done|lost", joriysi aria-current="step") … <button class="fx-path__action">. APG «Tabs» (qoʻlda faollashtirish): ← → Home End fokus,
// Enter/Boʻsh joy yoki bosish — bosqichni koʻrish (aria-selected). Amal tugmasi: koʻrilayotgan = joriy boʻlsa «Bosqichni yakunlash» (joriy → done,
// keyingisi joriy), aks holda «Joriy bosqich qilish». Hodisa «fx-path-change» {index, stage, action: view|complete|set}; holat aria-live'da e'lon qilinadi.
export function path(root) {
  const list = root.querySelector('.fx-path__stages'), btn = root.querySelector('.fx-path__action');
  if (!list) return;
  const stages = () => [...list.querySelectorAll('.fx-path__stage')];
  const name = s => s.querySelector('.fx-path__label')?.textContent.trim() || s.textContent.trim();
  let live = root.querySelector('.fx-path__status');
  if (!live) { live = Object.assign(document.createElement('span'), { className: 'fx-path__status' }); live.setAttribute('aria-live', 'polite'); root.append(live); }
  list.setAttribute('role', 'tablist');
  const cur = () => stages().findIndex(s => s.getAttribute('aria-current') === 'step');
  const sel = () => stages().findIndex(s => s.getAttribute('aria-selected') === 'true');
  const label = s => { const st = s.getAttribute('aria-current') === 'step' ? 'joriy bosqiç' : s.dataset.state === 'done' ? 'ötilgan' : s.dataset.state === 'lost' ? 'yöqotilgan' : 'keyingi'; s.setAttribute('aria-description', st); };
  const paint = () => {
    const ss = stages(), c = cur(), v = sel() < 0 ? Math.max(c, 0) : sel();
    ss.forEach((s, i) => { s.setAttribute('role', 'tab'); s.setAttribute('aria-selected', String(i === v)); s.tabIndex = i === v ? 0 : -1; if (c >= 0 && s.dataset.state !== 'lost') { if (i < c) s.dataset.state = 'done'; else delete s.dataset.state; } label(s); });
    if (btn) { const last = c === ss.length - 1; btn.textContent = v === c ? (last ? 'Yakunlangan' : 'Bosqiçni yakunlaş') : 'Joriy bosqiç qiliş'; btn.disabled = v === c && last; }
  };
  const emit = (action, i) => { const s = stages()[i]; root.dispatchEvent(new CustomEvent('fx-path-change', { bubbles: true, detail: { index: i, stage: name(s), action } })); };
  const setCurrent = i => { stages().forEach((s, k) => { if (k === i) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); if (s.dataset.state === 'lost') delete s.dataset.state; }); };
  list.addEventListener('click', e => { const s = e.target.closest('.fx-path__stage'); if (!s) return; stages().forEach(x => x.setAttribute('aria-selected', String(x === s))); paint(); emit('view', stages().indexOf(s)); });
  list.addEventListener('keydown', e => {
    const ss = stages(), i = ss.indexOf(document.activeElement); if (i < 0) return;
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ss.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); const t = ss[(to + ss.length) % ss.length]; ss.forEach(x => x.tabIndex = x === t ? 0 : -1); t.focus();
  });
  btn?.addEventListener('click', () => {
    const c = cur(), v = sel(), ss = stages();
    if (v === c && c < ss.length - 1) { setCurrent(c + 1); ss.forEach((x, k) => x.setAttribute('aria-selected', String(k === c + 1))); paint(); emit('complete', c + 1); live.textContent = `«${name(ss[c])}» yakunlandi. Joriy bosqiç: ${name(ss[c + 1])}`; }
    else if (v >= 0 && v !== c) { setCurrent(v); paint(); emit('set', v); live.textContent = `Joriy bosqiç: ${name(ss[v])}`; }
  });
  paint();
}

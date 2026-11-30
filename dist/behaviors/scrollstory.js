// Yopishqoq scroll hikoyasi (4.39): <section class="fx-scrollstory" data-fx-scrollstory> — .fx-scrollstory__step qadamlari va
// .fx-scrollstory__media ichidagi .fx-scrollstory__panel panellari tartib boʻyicha juftlanadi (yoki step[data-panel] = panel id).
// Koʻrinish markazidagi qadam faol boʻladi (IntersectionObserver, rootMargin bilan markaziy tasma) — scroll hodisasi tinglanmaydi.
// Faol qadamda data-active va aria-current="step"; panel almashganda «fx-scrollstory-change» (detail: {index}) chiqadi.
// Qadamni fokuslab (Tab, ichidagi havola) ham faollashtirsa boʻladi. Panellar bezak boʻlsa aria-hidden, aks holda faol boʻlmaganlari inert.
export function scrollstory(root) {
  const steps = [...root.querySelectorAll('.fx-scrollstory__step')];
  const panels = [...root.querySelectorAll('.fx-scrollstory__panel')];
  if (!steps.length) return;
  const panelOf = (s, i) => (s.dataset.panel && root.querySelector(`#${CSS.escape(s.dataset.panel)}`)) || panels[i];
  let cur = -1;
  const activate = i => {
    if (i === cur || i < 0) return;
    cur = i;
    steps.forEach((s, k) => { s.toggleAttribute('data-active', k === i); if (k === i) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); });
    const on = panelOf(steps[i], i);
    for (const p of panels) { p.toggleAttribute('data-active', p === on); p.inert = p !== on; }
    root.dispatchEvent(new CustomEvent('fx-scrollstory-change', { bubbles: true, detail: { index: i } }));
  };
  activate(0);
  root.addEventListener('focusin', e => { const i = steps.findIndex(s => s.contains(e.target)); if (i >= 0) activate(i); });
  if (!('IntersectionObserver' in window)) return;
  const seen = new Set();
  const io = new IntersectionObserver(list => {
    for (const e of list) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }
    // markaziy tasmada bir nechta boʻlsa — eng pastdagisi (yangi kirgani)
    const vis = steps.filter(s => seen.has(s));
    if (vis.length) activate(steps.indexOf(vis[vis.length - 1]));
  }, { rootMargin: '-45% 0px -45% 0px' });
  for (const s of steps) io.observe(s);
}

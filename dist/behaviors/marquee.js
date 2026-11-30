// Yugurik qator (4.71): <div class="fx-marquee" data-fx-marquee [data-speed="40"]><ul class="fx-marquee__track">…</ul></div>
// Tasma ekran enidan qisqa boʻlsa, ichi toʻlguncha takrorlanadi; keyin butun tasma bir marta nusxalanadi (aria-hidden + inert) —
// ikkalasi birga -100% ga suriladi, choki koʻrinmaydi. Davomiylik = uzunlik / tezlik (data-speed, px/soniya, standart 40) —
// har ekranda bir xil tezlik. Ekrandan chiqsa data-paused (toʻxtaydi). Ixtiyoriy pauza tugmasi:
// <button class="fx-btn fx-marquee__toggle" aria-controls="<qator id>" aria-pressed="false">Toʻxtatish</button>
export function marquee(root) {
  const track = root.querySelector(':scope > .fx-marquee__track');
  if (!track) return;
  const vertical = root.dataset.orientation === 'vertical';
  const len = el => (vertical ? el.offsetHeight : el.offsetWidth);
  const box = () => (vertical ? root.clientHeight : root.clientWidth);
  const items = [...track.children];
  const mute = el => { el.setAttribute('aria-hidden', 'true'); el.inert = true; el.removeAttribute('id'); for (const x of el.querySelectorAll('[id]')) x.removeAttribute('id'); return el; };
  // qisqa tasma — ekranni toʻldirguncha takrorlash (koʻpi bilan 6 marta)
  for (let k = 0; items.length && len(track) < box() && k < 6; k++) for (const it of items) track.append(mute(it.cloneNode(true)));
  const clone = mute(track.cloneNode(true)); clone.dataset.clone = '';
  track.after(clone);
  const speed = Math.max(5, +root.dataset.speed || 40);
  const fit = () => root.style.setProperty('--_dur', `${Math.max(4, len(track) / speed).toFixed(2)}s`);
  fit();
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(track);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => root.toggleAttribute('data-paused', !e.isIntersecting)).observe(root);
  const btn = root.id && document.querySelector(`.fx-marquee__toggle[aria-controls="${root.id}"]`);
  if (btn) btn.addEventListener('click', () => {
    const stop = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(stop)); root.toggleAttribute('data-stopped', stop);
  });
}

// Bogʻlovchi nur (4.70): <div class="fx-beam" data-fx-beam data-links="sayt>crm, bot>crm, crm<1c" role="img" aria-label="…">
//   … <span class="fx-beam__node" data-node="sayt">…</span> …
// Har bogʻlanish — tugunlar chetidan chetiga yumshoq egri (kubik Bezier), ustida yuguruvchi nur (stroke-dash, pathLength=1).
// `a>b` — nur a dan b ga, `a<b` — b dan a ga. Oʻlcham oʻzgarsa (ResizeObserver) qayta chiziladi; nur faqat koʻrinishda (data-inview).
export function beam(root) {
  const NSB = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NSB, 'svg'); svg.setAttribute('class', 'fx-beam__svg'); svg.setAttribute('aria-hidden', 'true');
  root.prepend(svg);
  const mk = (n, a, p) => { const e = document.createElementNS(NSB, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); p.append(e); return e; };
  const links = () => (root.dataset.links || '').split(',').map(s => s.trim()).filter(Boolean).map(s => { const rev = s.includes('<'); const [a, b] = s.split(/[<>]/).map(x => x.trim()); return { a, b, rev }; });
  const node = n => root.querySelector(`.fx-beam__node[data-node="${CSS.escape(n)}"]`);
  const draw = () => {
    svg.replaceChildren();
    const R = root.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`);
    links().forEach(({ a, b, rev }, k) => {
      const A = node(a), B = node(b); if (!A || !B) return;
      const ra = A.getBoundingClientRect(), rb = B.getBoundingClientRect();
      const ca = [ra.left + ra.width / 2 - R.left, ra.top + ra.height / 2 - R.top], cb = [rb.left + rb.width / 2 - R.left, rb.top + rb.height / 2 - R.top];
      const horiz = Math.abs(cb[0] - ca[0]) >= Math.abs(cb[1] - ca[1]), s = Math.sign(horiz ? cb[0] - ca[0] : cb[1] - ca[1]) || 1;
      // chetdan chetga (tugun ichidan emas)
      const p0 = horiz ? [ca[0] + s * ra.width / 2, ca[1]] : [ca[0], ca[1] + s * ra.height / 2];
      const p1 = horiz ? [cb[0] - s * rb.width / 2, cb[1]] : [cb[0], cb[1] - s * rb.height / 2];
      const d = horiz ? (p1[0] - p0[0]) / 2 : (p1[1] - p0[1]) / 2;
      const path = horiz ? `M${p0[0]} ${p0[1]}C${p0[0] + d} ${p0[1]} ${p1[0] - d} ${p1[1]} ${p1[0]} ${p1[1]}` : `M${p0[0]} ${p0[1]}C${p0[0]} ${p0[1] + d} ${p1[0]} ${p1[1] - d} ${p1[0]} ${p1[1]}`;
      mk('path', { d: path, class: 'fx-beam__track' }, svg);
      const g = mk('path', { d: path, class: 'fx-beam__glow', pathLength: 1 }, svg);
      g.style.animationDelay = `${(k * 0.37) % 2}s`;
      if (rev) g.setAttribute('data-reverse', '');
      // yoʻnalish strelkasi oxirida (rang yolgʻiz emas — harakatsiz rejimda ham yoʻnalish koʻrinadi)
      const [tx, ty] = rev ? p0 : p1, ang = rev ? (horiz ? (s > 0 ? 180 : 0) : (s > 0 ? 270 : 90)) : (horiz ? (s > 0 ? 0 : 180) : (s > 0 ? 90 : 270));
      mk('path', { d: 'M0 0L-6 -3.5L-6 3.5Z', class: 'fx-beam__arrow', transform: `translate(${tx} ${ty}) rotate(${ang})` }, svg);
    });
  };
  let raf = 0;
  const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
  new ResizeObserver(schedule).observe(root);
  new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ['data-links'] });
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => root.toggleAttribute('data-inview', e.isIntersecting)).observe(root);
  else root.setAttribute('data-inview', '');
  draw();
}

// Linza (4.58): <figure class="fx-lens" data-fx-lens data-zoom="2.5"><img src="…" alt="…"></figure>.
// Oyna rasm nusxasini (currentSrc) zoom marta katta qilib, kursor nuqtasini oyna markaziga keltiradi.
// Sichqoncha — ergashadi; barmoq — bosib ushlab surilsa; klaviatura — konteyner fokusda (tabindex beriladi): oyna markazda,
// ← → ↑ ↓ suradi (Shift — tezroq), + / − kattalashtiradi (1,5–5), Esc yopadi. Oyna aria-hidden — rasmning alt matni yetarli.
export function lens(root) {
  const img = root.querySelector(':scope > img');
  if (!img) return;
  let zoom = Math.min(5, Math.max(1.5, +root.dataset.zoom || 2));
  if (!root.hasAttribute('tabindex')) root.tabIndex = 0;
  if (!root.getAttribute('aria-label') && !root.getAttribute('aria-labelledby')) root.setAttribute('aria-label', `${img.alt || 'Rasm'} — kattalashtirish: strelkalar, + va −`);
  const glass = document.createElement('div');
  glass.className = 'fx-lens__glass'; glass.setAttribute('aria-hidden', 'true');
  const copy = document.createElement('img'); copy.alt = ''; copy.decoding = 'async';
  glass.append(copy); root.append(glass);
  let px = 0.5, py = 0.5;
  const paint = () => {
    const w = img.offsetWidth, h = img.offsetHeight;
    if (copy.src !== (img.currentSrc || img.src)) copy.src = img.currentSrc || img.src;
    root.style.setProperty('--fx-lens-zoom', zoom);
    root.style.setProperty('--fx-lens-x', `${(px * w).toFixed(1)}px`);
    root.style.setProperty('--fx-lens-y', `${(py * h).toFixed(1)}px`);
    glass.style.setProperty('--_w', `${w}px`); glass.style.setProperty('--_h', `${h}px`);
    glass.style.setProperty('--_px', `${(px * w).toFixed(1)}px`); glass.style.setProperty('--_py', `${(py * h).toFixed(1)}px`);
  };
  const at = e => { const r = img.getBoundingClientRect(); px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)); };
  const show = () => { root.dataset.active = ''; paint(); };
  const hide = () => delete root.dataset.active;
  let touching = false;
  root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { at(e); show(); } });
  root.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { touching = true; at(e); show(); try { root.setPointerCapture(e.pointerId); } catch {} } });
  root.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || touching) { at(e); if (root.dataset.active == null) show(); else paint(); } });
  root.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && document.activeElement !== root) hide(); });
  for (const t of ['pointerup', 'pointercancel']) root.addEventListener(t, e => { if (e.pointerType !== 'mouse') { touching = false; hide(); } });
  root.addEventListener('focus', () => { if (root.matches(':focus-visible')) { px = py = 0.5; show(); } });
  root.addEventListener('blur', hide);
  root.addEventListener('keydown', e => {
    const s = e.shiftKey ? 0.1 : 0.04;
    const mv = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (mv) { e.preventDefault(); px = Math.min(1, Math.max(0, px + mv[0])); py = Math.min(1, Math.max(0, py + mv[1])); show(); return; }
    if (e.key === '+' || e.key === '=') { e.preventDefault(); zoom = Math.min(5, zoom + 0.5); show(); return; }
    if (e.key === '-') { e.preventDefault(); zoom = Math.max(1.5, zoom - 0.5); show(); return; }
    if (e.key === 'Escape' && root.dataset.active != null) { e.preventDefault(); hide(); }
  });
}

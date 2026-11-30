// Prujinali sudrash (4.34): <article class="fx-card" data-fx-drag data-axis="x" data-release="dismiss" tabindex="0">.
// Sudralayotganda element koʻrsatkichga yopishadi (--fx-drag-x/y). Qoʻyib yuborilganda: tezlik (px/ms) oxirgi ~100 ms'dan olinadi;
// dismiss — siljish eni/boʻyining 40 %idan yoki tezlik 0,6 px/ms dan oshsa, element shu tomonga uchadi va «fx-drag-dismiss»
// (detail: {direction}) hodisasi chiqadi (preventDefault — qaytaradi); aks holda inersiya bilan biroz davom etib (glide),
// prujina bilan 0 ga qaytadi va «fx-drag-return» chiqadi. Klaviatura: strelkalar elementni turtib qoʻyadi va qaytaradi;
// data-release="dismiss"da Delete/Backspace — yopadi. Harakat kamaytirilsa inersiya yoʻq. Ichidagi tugma/havoladan sudralmaydi.
export function drag(root) {
  const axis = root.dataset.axis || 'x';
  const dismissable = root.dataset.release === 'dismiss';
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.closest('[data-fx-motion="none"]');
  const set = (x, y) => { root.style.setProperty('--fx-drag-x', `${Math.round(x)}px`); root.style.setProperty('--fx-drag-y', `${Math.round(y)}px`); };
  // CSS oʻtishi tugashini kutadi: davomiylik hisoblangan qiymatdan (0 boʻlsa — darhol)
  const after = fn => { const ms = Math.max(...getComputedStyle(root).transitionDuration.split(',').map(s => parseFloat(s) * (s.includes('ms') ? 1 : 1000))); setTimeout(fn, ms + 20); };
  let timer = 0;
  const settle = (x = 0, y = 0) => {
    delete root.dataset.armed;
    if (still() || (!x && !y)) { delete root.dataset.phase; set(0, 0); root.dispatchEvent(new CustomEvent('fx-drag-return', { bubbles: true })); return; }
    root.dataset.phase = 'glide'; set(x, y);
    after(() => { delete root.dataset.phase; set(0, 0); root.dispatchEvent(new CustomEvent('fx-drag-return', { bubbles: true })); });
  };
  const dismiss = dir => {
    const ev = new CustomEvent('fx-drag-dismiss', { bubbles: true, cancelable: true, detail: { direction: dir } });
    if (!root.dispatchEvent(ev)) { settle(); return; }
    const r = root.getBoundingClientRect(), far = (axis === 'y' ? r.height : r.width) * 1.5;
    const s = { left: [-far, 0], right: [far, 0], up: [0, -far], down: [0, far] }[dir];
    root.dataset.phase = 'dismiss'; delete root.dataset.armed; set(...s);
    after(() => { root.hidden = true; root.dispatchEvent(new CustomEvent('fx-drag-dismissed', { bubbles: true, detail: { direction: dir } })); });
  };
  const dirOf = (dx, dy) => (axis === 'y' || (axis === 'both' && Math.abs(dy) > Math.abs(dx)) ? (dy < 0 ? 'up' : 'down') : (dx < 0 ? 'left' : 'right'));
  let start = null, samples = [], dx = 0, dy = 0;
  root.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button, a, input, select, textarea, [contenteditable]') || root.dataset.phase === 'dismiss') return;
    clearTimeout(timer); delete root.dataset.phase;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId }; samples = [{ t: e.timeStamp, x: 0, y: 0 }]; dx = dy = 0;
    try { root.setPointerCapture(e.pointerId); } catch {}
  });
  root.addEventListener('pointermove', e => {
    if (!start || e.pointerId !== start.id) return;
    let mx = axis === 'y' ? 0 : e.clientX - start.x, my = axis === 'x' ? 0 : e.clientY - start.y;
    if (!root.dataset.dragging) { if (Math.hypot(mx, my) < 4) return; root.dataset.dragging = ''; }
    // qaytariladigan elementda qarshilik: uzoqlashgan sari sekinlashadi (rezina)
    if (!dismissable) { const k = v => Math.sign(v) * (Math.abs(v) ** 0.82); mx = k(mx); my = k(my); }
    dx = mx; dy = my; set(dx, dy);
    samples.push({ t: e.timeStamp, x: dx, y: dy }); samples = samples.filter(s => e.timeStamp - s.t < 100);
    if (dismissable) { const r = root.getBoundingClientRect(); root.toggleAttribute('data-armed', Math.abs(axis === 'y' ? dy : dx) > (axis === 'y' ? r.height : r.width) * 0.4); }
  });
  const end = e => {
    if (!start || (e.pointerId !== undefined && e.pointerId !== start.id)) return;
    const wasDragging = root.dataset.dragging != null; start = null; delete root.dataset.dragging;
    if (!wasDragging) return;
    const a = samples[0], b = samples[samples.length - 1], dt = Math.max(16, b.t - a.t);
    const vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt;
    const r = root.getBoundingClientRect();
    if (dismissable) {
      const far = axis === 'y' ? Math.abs(dy) > r.height * 0.4 : Math.abs(dx) > r.width * 0.4;
      const fast = Math.abs(axis === 'y' ? vy : vx) > 0.6 && Math.sign(axis === 'y' ? vy : vx) === Math.sign(axis === 'y' ? dy : dx);
      if (far || fast) { dismiss(dirOf(dx, dy)); return; }
    }
    // inersiya: ~120 ms tezlik bilan davom etadi, keyin prujina qaytaradi
    settle(dx + vx * 120, dy + vy * 120);
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
  root.addEventListener('lostpointercapture', end);
  root.addEventListener('click', e => { if (Math.hypot(dx, dy) > 4) { e.preventDefault(); e.stopPropagation(); dx = dy = 0; } }, true);
  root.addEventListener('keydown', e => {
    if (e.target !== root) return;
    const step = 24, k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (k && (axis === 'both' || (axis === 'x') === (k[1] === 0))) { e.preventDefault(); settle(...k); return; }
    if (dismissable && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); dismiss(axis === 'y' ? 'down' : 'right'); }
  });
}

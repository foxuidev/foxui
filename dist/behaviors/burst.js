// «Yoqdi» portlashi va konfetti (4.40). Ulanish:
//   <button class="fx-btn" data-fx-burst aria-pressed="false" data-toggle>…</button> — oʻzi aria-pressed'ni almashtiradi
//      (ichidagi [data-count] ham ±1); data-toggle boʻlmasa — boshqa xulq (reactbar) almashtiradi, burst faqat natijaga qaraydi.
//   <div class="fx-reactbar" data-fx-reactbar data-fx-burst> — guruhdagi har tugma uchun.
//   <button data-fx-burst="confetti"> — bosilganda tugmadan konfetti.
//   window.fxConfetti({ origin: element | {x, y}, count: 48 }) — istalgan joydan (masalan, toʻlov muvaffaqiyatli boʻlganda).
// Portlash yoqilganda (aria-pressed → true) chiqadi, oʻchirilganda — yoʻq. Harakat kamaytirilsa / none / calm — vizual yoʻq.
export function burst(root) {
  const quiet = el => matchMedia('(prefers-reduced-motion: reduce)').matches || /^(none|calm)$/.test(el.closest('[data-fx-motion]')?.dataset.fxMotion || '');
  const pop = btn => {
    if (quiet(btn)) return;
    const icon = btn.querySelector('.fx-burst__icon, .fx-reactbar__emoji, svg') || btn;
    const b = btn.getBoundingClientRect(), r = icon.getBoundingClientRect();
    const s = document.createElement('span');
    s.className = 'fx-burst'; s.setAttribute('aria-hidden', 'true');
    s.style.setProperty('--_x', `${Math.round(r.left - b.left + r.width / 2)}px`);
    s.style.setProperty('--_y', `${Math.round(r.top - b.top + r.height / 2)}px`);
    s.append(Object.assign(document.createElement('span'), { className: 'fx-burst__ring' }));
    for (let i = 0; i < 8; i++) { const d = document.createElement('span'); d.className = 'fx-burst__dot'; d.style.setProperty('--_a', `${i * 45 + 22}deg`); s.append(d); }
    btn.querySelector(':scope > .fx-burst')?.remove();
    btn.append(s);
    btn.dataset.pop = '';
    clearTimeout(btn._fxBurst);
    btn._fxBurst = setTimeout(() => { s.remove(); delete btn.dataset.pop; }, 800);
  };
  root.addEventListener('click', e => {
    const btn = e.target.closest('button, [role="button"]');
    if (!btn || !root.contains(btn) || btn.disabled) return;
    const mode = (btn.closest('[data-fx-burst]') || root).dataset.fxBurst;
    if (mode === 'confetti') { if (!quiet(btn)) window.fxConfetti?.({ origin: btn }); return; }
    const host = btn.closest('[data-fx-burst]');
    if (host?.hasAttribute('data-toggle') && host === btn) {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      const c = btn.querySelector('[data-count]');
      if (c) { const n = Math.max(0, (parseInt(c.textContent.replace(/\D/g, ''), 10) || 0) + (on ? 1 : -1)); c.textContent = n.toLocaleString('uz-UZ'); }
    }
    // boshqa xulq (reactbar) holatni oʻzgartirib ulgursin
    setTimeout(() => { if (btn.getAttribute('aria-pressed') !== 'false') pop(btn); }, 0);
  });
}

function fxConfettiFire({ origin, count = 48 } = {}) {
  if (typeof document === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('[data-fx-motion="none"]')) return null;
  let x = innerWidth / 2, y = innerHeight / 2;
  if (origin instanceof Element) { const r = origin.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
  else if (origin && typeof origin.x === 'number') ({ x, y } = origin);
  const layer = document.createElement('div');
  layer.className = 'fx-confetti'; layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span'), ang = (-90 + (Math.random() - 0.5) * 110) * Math.PI / 180, v = 140 + Math.random() * 220;
    p.className = 'fx-confetti__piece';
    p.style.cssText = `--_ox:${Math.round(x)}px;--_oy:${Math.round(y)}px;--_dx:${Math.round(Math.cos(ang) * v)}px;--_dy:${Math.round(Math.sin(ang) * v)}px;--_rot:${Math.round((Math.random() - 0.5) * 1080)}deg;--_delay:${Math.round(Math.random() * 120)}ms`;
    layer.append(p);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 2400);
  return layer;
}
if (typeof window !== 'undefined' && !window.fxConfetti) window.fxConfetti = fxConfettiFire;

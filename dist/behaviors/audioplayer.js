// Audio pleyer: `.fx-audioplayer > audio` + `.fx-audioplayer__meta` (sarlavha). Tugma, toʻlqinsimon progress, vaqt va tezlik JS bilan yaratiladi.
// Toʻlqin balandligi: data-peaks="30,55,80,…" (0–100) yoki sarlavhadan barqaror tasodifiy; data-bars — chiziqlar soni (48).
// Toʻlqin role="slider": ← → ±5 s, Home/End, bosish/surish. Tezlik tugmasi 1× → 1,5× → 2×. Bir vaqtda faqat bitta pleyer yangraydi. Hodisa: `fx-audioplayer-play|pause|ended`.
export function audioplayer(root) {
  const a = root.querySelector('audio'); if (!a) return;
  const meta = root.querySelector('.fx-audioplayer__meta'), title = root.querySelector('.fx-audioplayer__title')?.textContent.trim() || 'Audio';
  const mk = (tag, cls, attrs = {}) => { const e = document.createElement(tag); e.className = cls; for (const [k, x] of Object.entries(attrs)) e.setAttribute(k, x); return e; };
  const play = mk('button', 'fx-audioplayer__play', { type: 'button', 'data-icon': 'play', 'aria-label': `Ijro etiş: ${title}` });
  const body = mk('div', 'fx-audioplayer__body'), wave = mk('div', 'fx-audioplayer__wave', { role: 'slider', tabindex: '0', 'aria-label': 'Joylaşuv', 'aria-valuemin': '0', 'aria-valuenow': '0' });
  const time = mk('span', 'fx-audioplayer__time'), speed = mk('button', 'fx-audioplayer__speed', { type: 'button', 'aria-label': 'Ijro tezligi' });
  const n = Math.max(12, +root.dataset.bars || 48);
  let peaks = (root.dataset.peaks || '').split(',').map(Number).filter(x => !isNaN(x));
  if (peaks.length < 2) { let s = 0; for (const c of title + (a.getAttribute('src') || '')) s = (s * 31 + c.charCodeAt(0)) >>> 0; peaks = Array.from({ length: n }, (_, i) => { s = (s * 1664525 + 1013904223) >>> 0; return 22 + Math.round(((s >>> 8) % 100) * 0.78 * (0.55 + 0.45 * Math.sin((i / n) * Math.PI * 2.4 + 1))); }); }
  const bars = Array.from({ length: n }, (_, i) => { const b = mk('span', 'fx-audioplayer__bar', { 'aria-hidden': 'true' }); b.style.setProperty('--_h', String(Math.min(100, Math.max(12, peaks[Math.floor((i / n) * peaks.length)])))); return b; });
  wave.append(...bars);
  if (meta) { body.append(meta, wave); } else body.append(wave);
  root.prepend(play); root.append(body, time, speed);
  const SP = [1, 1.5, 2], sp = x => String(x).replace('.', ',') + '×';
  let si = 0; speed.textContent = sp(1);
  const f = s => { if (!isFinite(s)) s = 0; s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const upd = () => {
    const d = a.duration || 0, p = d ? a.currentTime / d : 0, k = Math.round(p * n);
    bars.forEach((b, i) => b.toggleAttribute('data-played', i < k));
    wave.setAttribute('aria-valuenow', String(Math.round(a.currentTime))); wave.setAttribute('aria-valuemax', String(Math.round(d)));
    wave.setAttribute('aria-valuetext', `${f(a.currentTime)} / ${f(d)}`); time.textContent = `${f(a.currentTime)} / ${f(d)}`;
  };
  const seekTo = e => { const r = wave.getBoundingClientRect(); if (a.duration) a.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * a.duration; };
  const toggle = () => a.paused || a.ended ? a.play().catch(() => {}) : a.pause();
  const updPlay = () => { const on = !a.paused && !a.ended; play.dataset.icon = on ? 'pause' : 'play'; play.setAttribute('aria-label', `${on ? 'Pauza' : 'Ijro etiş'}: ${title}`); root.toggleAttribute('data-playing', on); };
  play.addEventListener('click', toggle);
  a.addEventListener('play', () => { for (const o of document.querySelectorAll('audio, video')) if (o !== a && !o.paused) o.pause(); updPlay(); root.dispatchEvent(new CustomEvent('fx-audioplayer-play', { bubbles: true })); });
  a.addEventListener('pause', () => { updPlay(); root.dispatchEvent(new CustomEvent('fx-audioplayer-pause', { bubbles: true })); });
  a.addEventListener('ended', () => { updPlay(); root.dispatchEvent(new CustomEvent('fx-audioplayer-ended', { bubbles: true })); });
  for (const e of ['timeupdate', 'durationchange', 'loadedmetadata', 'seeked']) a.addEventListener(e, upd);
  wave.addEventListener('pointerdown', e => { wave.setPointerCapture(e.pointerId); seekTo(e); });
  wave.addEventListener('pointermove', e => { if (wave.hasPointerCapture(e.pointerId)) seekTo(e); });
  wave.addEventListener('keydown', e => {
    const d = a.duration || 0; let used = true;
    if (e.key === 'ArrowRight') a.currentTime = Math.min(d, a.currentTime + 5); else if (e.key === 'ArrowLeft') a.currentTime = Math.max(0, a.currentTime - 5);
    else if (e.key === 'Home') a.currentTime = 0; else if (e.key === 'End') a.currentTime = d; else if (e.key === ' ') toggle(); else used = false;
    if (used) e.preventDefault();
  });
  speed.addEventListener('click', () => { si = (si + 1) % SP.length; a.playbackRate = SP[si]; speed.textContent = sp(SP[si]); speed.setAttribute('aria-label', `Ijro tezligi: ${sp(SP[si])}`); });
  root.fxAudio = { audio: a, toggle };
  upd(); updPlay();
}

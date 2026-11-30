// Video pleyer: `.fx-videoplayer > video.fx-videoplayer__video` (+ ixtiyoriy <track kind="captions">). Boshqaruv (katta tugma, progress, ijro, ovoz, vaqt, CC, toʻliq ekran) JS bilan yaratiladi.
// Klaviatura (pleyer fokusda): Space/K ijro, ← → ±5 s, J L ±10 s, ↑ ↓ ovoz ±10 %, M ovozsiz, C taglavha, F toʻliq ekran, 0–9 joylashuv. Hodisa: `fx-videoplayer-play|pause|ended`.
// @lib-boshi ulan
var fxUlanLib = fxUlanLib || (() => {
// Sahifa almaşuviga xavfsiz ulaniş (Qarorlar 05.11 #14 — «Uzum texnologiyasi»: Astro ClientRouter, sahifa qayta yuklanmaydi).
// Muammo: ClientRouter <body>ni almaştiradi, document va window esa öşa qoladi. Xulq öz elementi uçun document/window'ga
// qöygan tinglovçi, setInterval va MutationObserver eski (uzilgan) element bilan işlayveradi — xotira oqadi, eski dialog
// yangi sahifadagi tugmaga javob beradi, animatsiya köz körmas kanvasda CPU yeydi.
// Yeçim: ega element (root) uzilsa (isConnected === false), tinglovçi / taymer / kuzatuvçi birinçi imkoniyatda özini öçiradi.
// transition:persist bilan köçirilgan element ulangan qoladi — uning tinglovçilari işlayveradi.
// Ulaniş: xulq faylida «// @lib ulan», keyin fxUlanLib.tingla(root, document, 'click', fn) va h.k.

/** root ulangan ekan — target'dagi hodisani tinglaydi; root uzilgaç birinçi hodisada özini oladi. Qaytaradi: oliş funksiyasi. */
function tingla(root, target, type, fn, opts) {
  const w = e => { if (!root.isConnected) { target.removeEventListener(type, w, opts); return; } fn(e); };
  target.addEventListener(type, w, opts);
  return () => target.removeEventListener(type, w, opts);
}

/** setInterval — root uzilgaç keyingi qadamda töxtaydi. Qaytaradi: interval id (clearInterval bilan ham töxtatsa böladi). */
function takror(root, fn, ms) {
  const id = setInterval(() => { if (!root.isConnected) { clearInterval(id); return; } fn(); }, ms);
  return id;
}

/** MutationObserver — root uzilgaç uzib qöyiladi. */
function kuzat(root, target, cb, opts) {
  const mo = new MutationObserver((l, o) => { if (!root.isConnected) { o.disconnect(); return; } cb(l, o); });
  mo.observe(target, opts);
  return mo;
}

/** requestAnimationFrame — root uzilgan bölsa kadr çizilmaydi (sikl özi töxtaydi). */
function kadr(root, fn) {
  return requestAnimationFrame(t => { if (root.isConnected) fn(t); });
}

return { tingla, takror, kuzat, kadr };
})();
// @lib-oxiri ulan
export function videoplayer(root) {
  const v = root.querySelector('video'); if (!v) return;
  v.controls = false; v.classList.add('fx-videoplayer__video');
  root.tabIndex = 0; root.setAttribute('role', 'group'); if (!root.hasAttribute('aria-label')) root.setAttribute('aria-label', 'Video pleyer');
  const mk = (tag, cls, attrs = {}) => { const e = document.createElement(tag); e.className = cls; for (const [k, x] of Object.entries(attrs)) e.setAttribute(k, x); return e; };
  const btn = (act, icon, label) => mk('button', 'fx-videoplayer__btn', { type: 'button', 'data-act': act, 'data-icon': icon, 'aria-label': label });
  const big = mk('button', 'fx-videoplayer__big', { type: 'button', 'aria-label': 'Ijro etiş' });
  const bar = mk('div', 'fx-videoplayer__bar'), row = mk('div', 'fx-videoplayer__row');
  const seek = mk('input', 'fx-slider fx-videoplayer__seek', { type: 'range', min: '0', max: '1000', step: '1', value: '0', 'aria-label': 'Joylaşuv' });
  const play = btn('play', 'play', 'Ijro etiş'), mute = btn('mute', 'volume', 'Ovozni öçiriş');
  const vol = mk('input', 'fx-slider fx-videoplayer__vol', { type: 'range', min: '0', max: '100', step: '1', value: '100', 'aria-label': 'Ovoz balandligi' });
  const time = mk('span', 'fx-videoplayer__time'), sp = mk('span', 'fx-videoplayer__spacer');
  const cc = btn('cc', 'cc', 'Taglavha'), fs = btn('fs', 'fs', 'Töliq ekran'); cc.setAttribute('aria-pressed', 'false'); fs.setAttribute('aria-pressed', 'false');
  row.append(play, mute, vol, time, sp, cc, fs); bar.append(seek, row); root.append(big, bar);
  const f = s => { if (!isFinite(s)) s = 0; s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const tracks = () => [...v.textTracks].filter(t => t.kind === 'captions' || t.kind === 'subtitles');
  const upd = () => {
    const d = v.duration || 0, p = d ? v.currentTime / d : 0;
    seek.value = Math.round(p * 1000); seek.style.setProperty('--fx-slider-value', `${p * 100}%`);
    seek.setAttribute('aria-valuetext', `${f(v.currentTime)} / ${f(d)}`); time.textContent = `${f(v.currentTime)} / ${f(d)}`;
  };
  const updVol = () => { const m = v.muted || v.volume === 0; mute.dataset.icon = m ? 'mute' : 'volume'; mute.setAttribute('aria-label', m ? 'Ovozni yoqiş' : 'Ovozni öçiriş'); vol.value = m ? 0 : Math.round(v.volume * 100); vol.style.setProperty('--fx-slider-value', `${vol.value}%`); };
  const updPlay = () => { const on = !v.paused && !v.ended; root.toggleAttribute('data-playing', on); play.dataset.icon = on ? 'pause' : 'play'; play.setAttribute('aria-label', on ? 'Pauza' : 'Ijro etiş'); big.setAttribute('aria-label', on ? 'Pauza' : 'Ijro etiş'); wake(); };
  let idle = 0;
  const wake = () => { root.removeAttribute('data-idle'); clearTimeout(idle); if (!v.paused) idle = setTimeout(() => { if (!root.matches(':focus-within') || !root.querySelector(':focus-visible')) root.setAttribute('data-idle', ''); }, 2500); };
  const toggle = () => v.paused || v.ended ? v.play().catch(() => {}) : v.pause();
  const jump = d => { v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + d)); };
  const setCC = on => { for (const t of tracks()) t.mode = on ? 'showing' : 'hidden'; cc.setAttribute('aria-pressed', String(on)); };
  const toggleFs = () => document.fullscreenElement === root ? document.exitFullscreen() : root.requestFullscreen?.();
  cc.hidden = !tracks().length; if (tracks().length) setCC([...tracks()].some(t => t.mode === 'showing'));
  v.textTracks.addEventListener?.('addtrack', () => { cc.hidden = !tracks().length; });
  fs.hidden = !root.requestFullscreen;
  for (const e of ['timeupdate', 'durationchange', 'loadedmetadata', 'seeked']) v.addEventListener(e, upd);
  v.addEventListener('volumechange', updVol); v.addEventListener('play', updPlay); v.addEventListener('pause', updPlay);
  v.addEventListener('play', () => root.dispatchEvent(new CustomEvent('fx-videoplayer-play', { bubbles: true })));
  v.addEventListener('pause', () => root.dispatchEvent(new CustomEvent('fx-videoplayer-pause', { bubbles: true })));
  v.addEventListener('ended', () => { updPlay(); root.dispatchEvent(new CustomEvent('fx-videoplayer-ended', { bubbles: true })); });
  v.addEventListener('click', toggle); big.addEventListener('click', toggle); play.addEventListener('click', toggle);
  mute.addEventListener('click', () => { v.muted = !(v.muted || v.volume === 0); if (!v.muted && v.volume === 0) v.volume = 0.5; });
  vol.addEventListener('input', () => { v.volume = vol.value / 100; v.muted = v.volume === 0; });
  seek.addEventListener('input', () => { if (v.duration) v.currentTime = (seek.value / 1000) * v.duration; });
  cc.addEventListener('click', () => setCC(cc.getAttribute('aria-pressed') !== 'true'));
  fs.addEventListener('click', toggleFs);
  fxUlanLib.tingla(root, document, 'fullscreenchange', () => { const on = document.fullscreenElement === root; fs.dataset.icon = on ? 'fsx' : 'fs'; fs.setAttribute('aria-pressed', String(on)); fs.setAttribute('aria-label', on ? 'Töliq ekrandan çiqiş' : 'Töliq ekran'); });
  root.addEventListener('pointermove', wake); root.addEventListener('focusin', wake);
  root.addEventListener('keydown', e => {
    if (e.target !== root && e.target !== v) return; if (e.ctrlKey || e.metaKey || e.altKey) return; let used = true; const k = e.key.toLowerCase();
    if (k === ' ' || k === 'k') toggle(); else if (k === 'arrowleft') jump(-5); else if (k === 'arrowright') jump(5); else if (k === 'j') jump(-10); else if (k === 'l') jump(10);
    else if (k === 'arrowup') { v.muted = false; v.volume = Math.min(1, v.volume + 0.1); } else if (k === 'arrowdown') v.volume = Math.max(0, v.volume - 0.1);
    else if (k === 'm') mute.click(); else if (k === 'c' && !cc.hidden) cc.click(); else if (k === 'f') toggleFs(); else if (/^[0-9]$/.test(k) && v.duration) v.currentTime = v.duration * (+k / 10); else used = false;
    if (used) { e.preventDefault(); wake(); }
  });
  root.fxPlayer = { video: v, toggle };
  upd(); updVol(); updPlay();
}

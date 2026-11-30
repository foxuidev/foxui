// Rang tanlagich: maydon (role="slider": ← → toʻyinganlik, ↑ ↓ yorqinlik, Shift — 10 qadam, Home/End), ton chizigʻi (input range), HEX va RGB maydonlari,
// tayyor ranglar (`.fx-colorpicker__swatch[data-color="#…"]`), pipetka (window.EyeDropper boʻlsa). Boshlangʻich: root data-value="#rrggbb".
// Hodisa: `fx-colorpicker-change` (detail.hex, detail.rgb, detail.alpha). root.fxColor = { get, set(hex) }.
// Alfa va gʻildirak (4.106): data-alpha — shaffoflik chizigʻi (.fx-colorpicker__alpha, boʻlmasa xulq qoʻshadi), HEX 8 xonali (#RRGGBBAA) boʻladi;
// data-shape="wheel" — maydon aylana: burchak — ton, markazdan masofa — toʻyinganlik; ton chizigʻi yorqinlikka aylanadi.
// Gʻildirakda klaviatura: ← → ton (1°, Shift — 10°), ↑ ↓ toʻyinganlik.
export function colorpicker(root) {
  const $ = s => root.querySelector(s), area = $('.fx-colorpicker__area'), hue = $('.fx-colorpicker__hue'), hex = $('.fx-colorpicker__hex');
  const rgbIn = [...root.querySelectorAll('.fx-colorpicker__rgb input')], sw = [...root.querySelectorAll('.fx-colorpicker__swatch')], pip = $('.fx-colorpicker__pipette');
  if (!area || !hue || !hex) return;
  let h = 0, s = 0, v = 1, al = 1; // h 0–360, s va v 0–1, al — alfa 0–1
  const wheel = root.dataset.shape === 'wheel', useA = root.hasAttribute('data-alpha');
  let alpha = root.querySelector('.fx-colorpicker__alpha');
  if (useA && !alpha) { alpha = document.createElement('input'); alpha.type = 'range'; alpha.className = 'fx-slider fx-colorpicker__alpha'; alpha.min = 0; alpha.max = 100; alpha.setAttribute('aria-label', 'Shaffoflik'); hue.after(alpha); }
  if (wheel) root.style.setProperty('--fx-cp-wheel', 'conic-gradient(' + [0, 60, 120, 180, 240, 300, 360].map(d => `hsl(${d} 100% 50%)`).join(',') + ')');
  if (wheel) { hue.min = 0; hue.max = 100; hue.setAttribute('aria-label', 'Yorqinlik'); hue.classList.add('fx-colorpicker__value'); }
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const toRgb = (h, s, v) => { const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)].map(x => Math.round(x * 255)); };
  const toHsv = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); let hh = 0; if (d) hh = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [hh * 60, mx ? d / mx : 0, mx]; };
  const toHex6 = rgb => '#' + rgb.map(x => x.toString(16).padStart(2, '0')).join('');
  const toHex = rgb => toHex6(rgb) + (useA && al < 1 ? Math.round(al * 255).toString(16).padStart(2, '0') : '');
  const parse = t => { t = t.trim().replace(/^#/, ''); if (/^[0-9a-f]{3,4}$/i.test(t)) t = [...t].map(c => c + c).join(''); if (/^[0-9a-f]{8}$/i.test(t) && useA) { const r = [0, 2, 4].map(i => parseInt(t.slice(i, i + 2), 16)); r.a = parseInt(t.slice(6), 16) / 255; return r; } return /^[0-9a-f]{6}$/i.test(t) ? [0, 2, 4].map(i => parseInt(t.slice(i, i + 2), 16)) : null; };
  const render = (fromText) => {
    const rgb = toRgb(h, s, v), hx = toHex(rgb);
    const solid = toHex6(rgb);
    root.style.setProperty('--fx-cp-hue', `hsl(${h} 100% 50%)`); root.style.setProperty('--fx-cp-color', hx); root.style.setProperty('--fx-cp-solid', solid);
    if (wheel) {
      root.style.setProperty('--fx-cp-rail', `linear-gradient(to right, black, ${toHex6(toRgb(h, s, 1))})`); root.style.setProperty('--fx-cp-dim', String(1 - v));
      const a = (h - 90) * Math.PI / 180; root.style.setProperty('--fx-cp-x', `${50 + Math.cos(a) * s * 50}%`); root.style.setProperty('--fx-cp-y', `${50 + Math.sin(a) * s * 50}%`);
      hue.value = Math.round(v * 100); hue.setAttribute('aria-valuetext', `Yorqinlik ${Math.round(v * 100)}%`);
      area.setAttribute('aria-valuetext', `Ton ${Math.round(h)}°, toʻyinganlik ${Math.round(s * 100)}%`); area.setAttribute('aria-valuenow', Math.round(h)); area.setAttribute('aria-valuemax', '359');
    } else {
      root.style.setProperty('--fx-cp-rail', 'linear-gradient(to right,' + [0, 60, 120, 180, 240, 300, 360].map(d => `hsl(${d} 100% 50%)`).join(',') + ')');
      root.style.setProperty('--fx-cp-x', `${s * 100}%`); root.style.setProperty('--fx-cp-y', `${(1 - v) * 100}%`);
      hue.value = Math.round(h); area.setAttribute('aria-valuetext', `Toʻyinganlik ${Math.round(s * 100)}%, yorqinlik ${Math.round(v * 100)}%`);
      area.setAttribute('aria-valuenow', Math.round(s * 100));
    }
    if (alpha) { alpha.value = Math.round(al * 100); alpha.setAttribute('aria-valuetext', `${Math.round(al * 100)}% koʻrinadi`); }
    if (!fromText) hex.value = hx; rgbIn.forEach((i, k) => { if (document.activeElement !== i) i.value = rgb[k]; });
    for (const b of sw) b.setAttribute('aria-pressed', String(parse(b.dataset.color) && toHex6(parse(b.dataset.color)) === solid));
    root.dispatchEvent(new CustomEvent('fx-colorpicker-change', { bubbles: true, detail: { hex: hx, rgb, alpha: Math.round(al * 100) / 100 } }));
  };
  const hueNow = () => (wheel ? h : +hue.value || 0);
  const set = (t, keepAlpha) => { const rgb = parse(t); if (!rgb) return false; const keepH = hueNow(); [h, s, v] = toHsv(...rgb); if (s === 0) h = keepH; if (rgb.a !== undefined) al = rgb.a; else if (!keepAlpha) al = 1; render(); return true; };
  for (const b of sw) { b.style.setProperty('--fx-sw', b.dataset.color); b.setAttribute('aria-label', b.getAttribute('aria-label') || b.dataset.color); }
  area.setAttribute('role', 'slider'); area.tabIndex = 0; area.setAttribute('aria-valuemin', '0'); area.setAttribute('aria-valuemax', '100');
  const move = e => {
    const r = area.getBoundingClientRect();
    if (wheel) { const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2); h = (Math.atan2(y, x) * 180 / Math.PI + 90 + 360) % 360; s = clamp(Math.hypot(x, y) / (r.width / 2), 0, 1); return render(); }
    s = clamp((e.clientX - r.left) / r.width, 0, 1); v = 1 - clamp((e.clientY - r.top) / r.height, 0, 1); render();
  };
  area.addEventListener('pointerdown', e => { area.setPointerCapture(e.pointerId); area.focus(); move(e); });
  area.addEventListener('pointermove', e => { if (area.hasPointerCapture(e.pointerId)) move(e); });
  area.addEventListener('keydown', e => {
    const st = e.shiftKey ? 0.1 : 0.01; let ok = true;
    if (wheel) {
      if (e.key === 'ArrowRight') h = (h + (e.shiftKey ? 10 : 1)) % 360; else if (e.key === 'ArrowLeft') h = (h - (e.shiftKey ? 10 : 1) + 360) % 360;
      else if (e.key === 'ArrowUp') s = clamp(s + st, 0, 1); else if (e.key === 'ArrowDown') s = clamp(s - st, 0, 1);
      else if (e.key === 'Home') s = 0; else if (e.key === 'End') s = 1; else ok = false;
      if (ok) { e.preventDefault(); render(); } return;
    }
    if (e.key === 'ArrowRight') s = clamp(s + st, 0, 1); else if (e.key === 'ArrowLeft') s = clamp(s - st, 0, 1);
    else if (e.key === 'ArrowUp') v = clamp(v + st, 0, 1); else if (e.key === 'ArrowDown') v = clamp(v - st, 0, 1);
    else if (e.key === 'Home') s = 0; else if (e.key === 'End') s = 1; else ok = false;
    if (ok) { e.preventDefault(); render(); }
  });
  hue.addEventListener('input', () => { if (wheel) v = +hue.value / 100; else h = +hue.value; render(); });
  alpha?.addEventListener('input', () => { al = +alpha.value / 100; render(); });
  hex.addEventListener('input', () => { const rgb = parse(hex.value); if (rgb) { const keepH = hueNow(); [h, s, v] = toHsv(...rgb); if (s === 0) h = keepH; al = rgb.a ?? 1; hex.removeAttribute('aria-invalid'); render(true); } else hex.setAttribute('aria-invalid', 'true'); });
  hex.addEventListener('blur', () => { hex.removeAttribute('aria-invalid'); hex.value = toHex(toRgb(h, s, v)); });
  rgbIn.forEach(i => i.addEventListener('input', () => { const c = rgbIn.map(x => clamp(+x.value || 0, 0, 255)), keepH = hueNow(); [h, s, v] = toHsv(...c); if (s === 0) h = keepH; render(); }));
  for (const b of sw) b.addEventListener('click', () => set(b.dataset.color, true));
  if (pip) { if ('EyeDropper' in window) { pip.hidden = false; pip.addEventListener('click', async () => { try { set((await new window.EyeDropper().open()).sRGBHex); } catch { /* bekor qilindi */ } }); } else pip.hidden = true; }
  if (useA) hex.maxLength = 9;
  root.fxColor = { get: () => toHex(toRgb(h, s, v)), set };
  set(root.dataset.value || hex.value || '#3366ff');
}

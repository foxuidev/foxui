// Magnit tugma (4.57): <button class="fx-btn" data-fx-magnet><span class="fx-magnet__label">Boshlash</span></button>.
// Kursor tugma atrofidagi maydonga (data-range px, standart — tugma oʻlchamining yarmi) kirsa, tugma kursor tomonga
// data-strength (0–1, standart 0,35) ulushida siljiydi, eng koʻpi — max(12px, tugma balandligining 30 %i). Maydon tugmaning
// otasida tinglanadi (tugmadan tashqarida ham tortadi). Faqat sichqoncha; harakat kamaytirilsa / calm / none — siljimaydi.
export function magnet(root) {
  const field = root.parentElement || root;
  const strength = Math.min(1, Math.max(0, +(root.dataset.strength ?? 0.35)));
  const off = () => matchMedia('(pointer: coarse)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches || /^(none|calm)$/.test(root.closest('[data-fx-motion]')?.dataset.fxMotion || '');
  const reset = () => { delete root.dataset.pulling; root.style.removeProperty('--fx-magnet-x'); root.style.removeProperty('--fx-magnet-y'); };
  field.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || off()) return;
    // oʻz siljishisiz markaz: translate hisobdan chiqariladi
    const r = root.getBoundingClientRect();
    const tx = parseFloat(root.style.getPropertyValue('--fx-magnet-x')) || 0, ty = parseFloat(root.style.getPropertyValue('--fx-magnet-y')) || 0;
    const cx = r.left - tx + r.width / 2, cy = r.top - ty + r.height / 2;
    const range = +root.dataset.range || Math.max(r.width, r.height) / 2;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const inside = Math.abs(dx) <= r.width / 2 + range && Math.abs(dy) <= r.height / 2 + range;
    if (!inside) { if (root.dataset.pulling != null) reset(); return; }
    const cap = Math.max(12, r.height * 0.3), clamp = v => Math.max(-cap, Math.min(cap, v * strength));
    root.dataset.pulling = '';
    root.style.setProperty('--fx-magnet-x', `${clamp(dx).toFixed(1)}px`);
    root.style.setProperty('--fx-magnet-y', `${clamp(dy).toFixed(1)}px`);
  });
  field.addEventListener('pointerleave', reset);
  root.addEventListener('focus', reset);
}

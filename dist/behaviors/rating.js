// Reyting: role="slider" (o'zgaruvchan) yoki role="img" (data-readonly). Bosish (yarim qadam — data-step="0.5": yulduzning chap yarmi),
// ← → ↑ ↓ qadam, Home 0, End maksimum. Ulanish: <div class="fx-rating" data-fx-rating data-max="5" data-value="3.5" aria-label="Baho"><span class="fx-rating__stars"></span><span class="fx-rating__fill"></span></div>.
// Forma: <fieldset class="fx-rating-field"><legend>…</legend><div class="fx-rating-field__radios">radio 0–5</div><div class="fx-rating" data-fx-rating data-clearable></div></fieldset>.
// Yurak va emoji (4.108): data-shape="heart" — yurak shakli; data-shape="emoji" — 5 ta yuz (1 — juda yomon … 5 — ajoyib), bittasi tanlanadi;
// aria-valuetext «4 / 5 — Yaxshi», yonidagi [data-fx-rating-word="<id>"] ga ham shu soʻz yoziladi.
const FXR_MOOD = ['Juda yomon', 'Yomon', 'Örtaça', 'Yaxşi', 'Ajoyib'];
export function rating(root) {
  const emoji = root.dataset.shape === 'emoji';
  const max = emoji ? 5 : +root.dataset.max || 5, step = emoji ? 1 : +root.dataset.step || 1, ro = root.hasAttribute('data-readonly');
  root.style.setProperty('--_n', max);
  const faces = emoji ? (root.querySelector('.fx-rating__face') ? [...root.querySelectorAll('.fx-rating__face')] : FXR_MOOD.map((t, i) => { const f = document.createElement('span'); f.className = 'fx-rating__face'; f.dataset.v = i + 1; f.setAttribute('aria-hidden', 'true'); root.append(f); return f; })) : [];
  const wordEl = root.id ? document.querySelector(`[data-fx-rating-word="${root.id}"]`) : null;
  const word = v => `${String(v).replace('.', ',')} / ${max}` + (emoji && v ? ` — ${FXR_MOOD[v - 1]}` : '');
  const hoverFace = v => faces.forEach(f => f.toggleAttribute('data-hover', +f.dataset.v === v));
  // forma maydoni (Fox RX 30.10, portfolio bahosi): <fieldset class="fx-rating-field"> içida radiolar (JS'siz körinadi) + fx-rating;
  // JS bilan yulduzlar körinadi, tanlov mos radioga yoziladi (forma bitta name bilan yuboradi), 0 — baho yöq
  const maydon = root.closest('.fx-rating-field'); if (maydon) maydon.dataset.js = '';
  const radio = v => { if (!maydon) return; for (const r of maydon.querySelectorAll('input[type="radio"]')) r.checked = +r.value === v; };
  const set = (v, fire) => {
    v = Math.min(max, Math.max(0, Math.round(v / step) * step)); root.dataset.value = v; radio(v); root.style.setProperty('--fx-rating-value', v / max);
    faces.forEach(f => f.toggleAttribute('data-on', +f.dataset.v === v)); if (wordEl) wordEl.textContent = emoji ? (v ? FXR_MOOD[v - 1] : 'Baho berilmagan') : word(v);
    if (ro) root.setAttribute('aria-label', `${root.dataset.label || root.getAttribute('aria-label')?.split(':')[0] || 'Baho'}: ${word(v)}`); else { root.setAttribute('aria-valuenow', v); root.setAttribute('aria-valuetext', word(v)); }
    if (fire) root.dispatchEvent(new CustomEvent('fx-rating-change', { bubbles: true, detail: { value: v } }));
  };
  if (!root.dataset.label && root.getAttribute('aria-label')) root.dataset.label = root.getAttribute('aria-label').split(':')[0];
  if (ro) { root.setAttribute('role', 'img'); set(+root.dataset.value || 0); return; }
  root.setAttribute('role', 'slider'); root.tabIndex = 0; root.setAttribute('aria-valuemin', 0); root.setAttribute('aria-valuemax', max);
  const at = e => { const r = root.getBoundingClientRect(), x = Math.min(Math.max(e.clientX - r.left, 0), r.width); return Math.max(step, Math.ceil((x / r.width) * max / step) * step); };
  root.addEventListener('click', e => { const v = at(e); set(v === +root.dataset.value && root.hasAttribute('data-clearable') ? 0 : v, true); });
  root.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { root.toggleAttribute('data-hover', true); root.style.setProperty('--fx-rating-value', at(e) / max); hoverFace(at(e)); } });
  root.addEventListener('pointerleave', () => { root.removeAttribute('data-hover'); root.style.setProperty('--fx-rating-value', (+root.dataset.value || 0) / max); hoverFace(0); });
  root.addEventListener('keydown', e => {
    const v = +root.dataset.value || 0, d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[e.key];
    if (d) { e.preventDefault(); set(v + d, true); } else if (e.key === 'Home') { e.preventDefault(); set(0, true); } else if (e.key === 'End') { e.preventDefault(); set(max, true); }
  });
  set(+root.dataset.value || 0);
}

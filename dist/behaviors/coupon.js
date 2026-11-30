// Promo-kod (4.92): <div class="fx-coupon" data-fx-coupon> <div class="fx-coupon__form"> <input class="fx-input fx-coupon__input" name="promo">
//   <button class="fx-btn" data-coupon-apply>Qoʻllash</button> </div> <p class="fx-coupon__msg" aria-live="polite"></p> </div>
// (Forma ichida turishi mumkin — ichki <form> yoʻq, Enter tashqi formani yubormaydi.) Tekshiruv: ilova «fx-coupon-apply» hodisasini tinglaydi
// va e.preventDefault() qilib, server javobidan keyin e.detail.resolve({ ok, value: '−50 000 soʻm', message }) chaqiradi. Namuna uchun: data-codes='{"KUZ30":{"value":"−30 %"}}'.
// Natija: «fx-coupon-change» (detail {code, value} yoki {code: null}). Qoʻllangan chipdagi × olib tashlaydi, fokus maydonga qaytadi.
export function coupon(root) {
  const input = root.querySelector('.fx-coupon__input'), btn = root.querySelector('[data-coupon-apply]');
  if (!input || !btn) return;
  let msg = root.querySelector('.fx-coupon__msg');
  if (!msg) { msg = document.createElement('p'); msg.className = 'fx-coupon__msg'; root.append(msg); }
  msg.setAttribute('aria-live', 'polite'); msg.id ||= 'fxcp' + Math.random().toString(36).slice(2, 7);
  input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), msg.id].filter(Boolean).join(' '));
  input.autocomplete = 'off'; input.spellcheck = false; input.setAttribute('autocapitalize', 'characters');
  let chip = root.querySelector('.fx-coupon__applied');
  if (!chip) {
    chip = document.createElement('div'); chip.className = 'fx-coupon__applied';
    chip.innerHTML = '<span class="fx-coupon__code"></span><span class="fx-coupon__value"></span><button type="button" class="fx-coupon__remove">×</button>';
    msg.before(chip);
  }
  const codes = (() => { try { return JSON.parse(root.dataset.codes || 'null'); } catch { return null; } })();
  const set = (state, text) => { if (state) root.dataset.state = state; else delete root.dataset.state; msg.textContent = text || ''; input.setAttribute('aria-invalid', String(state === 'error')); };
  const apply = () => {
    const code = input.value.trim().toUpperCase();
    if (!code) { set('error', 'Promo-kodni kiriting'); input.focus(); return; }
    input.value = code; btn.setAttribute('aria-busy', 'true'); btn.disabled = true; input.readOnly = true; set('loading', 'Tekşirilmoqda…');
    let settled = false;
    const resolve = r => {
      if (settled) return; settled = true;
      btn.removeAttribute('aria-busy'); btn.disabled = false; input.readOnly = false;
      if (!r || !r.ok) { set('error', r?.message || 'Bunday promo-kod yöq yoki muddati tugagan'); input.focus(); input.select(); return; }
      chip.querySelector('.fx-coupon__code').textContent = code;
      chip.querySelector('.fx-coupon__value').textContent = r.value || '';
      chip.querySelector('.fx-coupon__remove').setAttribute('aria-label', `Promo-kodni olib tashlash: ${code}`);
      set('applied', r.message || `${code} qöllandi${r.value ? ': ' + r.value : ''}`);
      chip.querySelector('.fx-coupon__remove').focus();
      root.dispatchEvent(new CustomEvent('fx-coupon-change', { bubbles: true, detail: { code, value: r.value || '' } }));
    };
    const ev = new CustomEvent('fx-coupon-apply', { bubbles: true, cancelable: true, detail: { code, resolve } });
    root.dispatchEvent(ev);
    if (!ev.defaultPrevented && codes) setTimeout(() => resolve(codes[code] ? { ok: true, ...codes[code] } : { ok: false }), 400);
    else if (!ev.defaultPrevented && !codes) resolve({ ok: false, message: 'Tekşiruv ulanmagan' });
  };
  btn.type = 'button';
  btn.addEventListener('click', apply);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); apply(); } });
  input.addEventListener('input', () => { if (root.dataset.state === 'error') set(null, ''); });
  chip.querySelector('.fx-coupon__remove').addEventListener('click', () => {
    set(null, 'Promo-kod olib taşlandi'); input.value = ''; input.focus();
    root.dispatchEvent(new CustomEvent('fx-coupon-change', { bubbles: true, detail: { code: null, value: '' } }));
  });
}

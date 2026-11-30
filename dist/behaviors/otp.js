// OTP / PIN kod: har katak alohida input; yozilganda keyingisiga oʻtadi, Backspace boʻsh katakda orqaga qaytadi,
// qoʻyish (paste) va SMS-avto-toʻldirish hamma kataklarga taqsimlanadi, ←/→/Home/End bilan yuriladi.
// Toʻliq boʻlsa root.dataset.state="complete" va "fx-otp-complete" hodisasi (detail.value). Xato holatini muallif qoʻyadi: data-state="error".
// Ulanish: <div class="fx-otp" data-fx-otp [data-type="numeric|alnum"] [data-mask]> <div class="fx-otp__cells" role="group"> <input class="fx-otp__cell"> … </div> [<input type="hidden" data-otp-value>] [<button data-resend data-seconds="30">] </div>
export function otp(root) {
  const cells = [...root.querySelectorAll('.fx-otp__cell')];
  if (!cells.length) return;
  const n = cells.length, hid = root.querySelector('[data-otp-value]');
  const ok = ch => root.dataset.type === 'alnum' ? /^[\p{L}\p{N}]$/u.test(ch) : /^\d$/.test(ch);
  const focusAt = i => { const c = cells[Math.max(0, Math.min(n - 1, i))]; c.focus(); c.select(); };
  const sync = () => {
    const v = cells.map(c => c.value).join('');
    cells.forEach(c => c.toggleAttribute('data-filled', !!c.value));
    if (hid) hid.value = v;
    if (v.length === n) {
      if (root.dataset.state !== 'complete') { root.dataset.state = 'complete'; root.dispatchEvent(new CustomEvent('fx-otp-complete', { bubbles: true, detail: { value: v } })); }
    } else root.removeAttribute('data-state');
  };
  const fill = (start, str) => {
    const chars = [...str].filter(ok);
    chars.forEach((ch, k) => { if (cells[start + k]) cells[start + k].value = ch; });
    sync();
    if (chars.length) focusAt(Math.min(start + chars.length, n - 1));
  };
  cells.forEach((c, i) => {
    c.setAttribute('inputmode', root.dataset.type === 'alnum' ? 'text' : 'numeric');
    c.setAttribute('autocomplete', i ? 'off' : 'one-time-code');
    c.setAttribute('autocapitalize', 'off'); c.autocorrect = false; c.spellcheck = false;
    if (root.hasAttribute('data-mask')) c.type = 'password';
    if (!c.hasAttribute('aria-label')) c.setAttribute('aria-label', `${i + 1}-belgi, ${n} tadan`);
    c.addEventListener('focus', () => c.select());
    c.addEventListener('beforeinput', e => { if (e.inputType === 'insertText' && e.data && ![...e.data].some(ok)) e.preventDefault(); });
    c.addEventListener('input', () => { const v = c.value; c.value = ''; v ? fill(i, v) : sync(); });
    c.addEventListener('paste', e => { e.preventDefault(); fill(i, e.clipboardData?.getData('text') || ''); });
    c.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        if (c.value) { c.value = ''; sync(); } else if (i) { cells[i - 1].value = ''; sync(); focusAt(i - 1); }
      } else if (e.key === 'Delete') { e.preventDefault(); c.value = ''; sync(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); focusAt(i - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); focusAt(i + 1); }
      else if (e.key === 'Home') { e.preventDefault(); focusAt(0); }
      else if (e.key === 'End') { e.preventDefault(); focusAt(n - 1); }
    });
  });
  // "Qayta yuborish": taymer tugamaguncha tugma oʻchiq; har soniya ekran oʻquvchiga aytilmaydi (faqat matn yangilanadi)
  const rs = root.querySelector('[data-resend]');
  if (rs) {
    const label = rs.textContent.trim(); let left = 0, t;
    const tick = () => { rs.disabled = left > 0; rs.textContent = left > 0 ? `${label} (${left} s)` : label; if (left > 0) t = setTimeout(() => { left--; tick(); }, 1000); };
    const start = () => { clearTimeout(t); left = +rs.dataset.seconds || 30; tick(); };
    rs.addEventListener('click', () => { root.dispatchEvent(new CustomEvent('fx-otp-resend', { bubbles: true })); start(); });
    start();
  }
  sync();
}

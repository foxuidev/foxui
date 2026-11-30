// «Xat» (fx-letter, data-fx-letter): belgilar sanogʻi — «12 / 3000»; minlength'ga yetmasa sanoq qizil va «Yuborish» oʻchiq (brauzer required bilan birga).
// Yuborishda tugma band (aria-busy) — ikki marta bosilmaydi. Server forma yuborish (POST) oʻzgarmaydi — xulq faqat qulaylik.
export function letter(root) {
  const input = root.querySelector('.fx-letter__input'), count = root.querySelector('.fx-letter__count'), send = root.querySelector('.fx-letter__send');
  if (!input) return;
  const min = +input.getAttribute('minlength') || 0, max = +input.getAttribute('maxlength') || 0;
  const sync = () => { const n = input.value.trim().length;
    if (count) { count.textContent = max ? `${n} / ${max}` : String(n); count.toggleAttribute('data-low', n > 0 && n < min); }
    if (send) send.disabled = n < Math.max(1, min); };
  input.addEventListener('input', sync);
  input.form?.addEventListener('submit', () => { if (send) { send.setAttribute('aria-busy', 'true'); setTimeout(() => { send.disabled = true; }); } });
  sync();
}

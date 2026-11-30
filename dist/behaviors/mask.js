// Maskali kiritish: data-fx-mask="+998 (##) ###-##-##" — «#» raqam, qolgani doimiy belgi (telefon, karta, sana).
// Joylashda +998 yoki 998 oldidan kelsa kesiladi. Qiymat: input.value (ko'rinadigan), dataset.raw (faqat raqamlar), data-complete (to'lgan).
// Ulanish: <input class="fx-input" data-fx-mask="…" inputmode="numeric">.
export function mask(root) {
  const pat = root.dataset.fxMask || '###'; const cap = [...pat].filter(c => c === '#').length;
  const pre = pat.slice(0, Math.max(0, pat.indexOf('#'))).replace(/\D/g, '');
  if (!root.inputMode) root.inputMode = 'numeric';
  root.autocomplete = root.autocomplete || 'off';
  const digitsOf = s => { let d = s.replace(/\D/g, ''); if (pre && ((s.trim().startsWith('+') && d.startsWith(pre)) || (d.length > cap && d.startsWith(pre)))) d = d.slice(pre.length); return d.slice(0, cap); };
  const build = d => { let out = '', k = 0; for (const c of pat) { if (k >= d.length) break; if (c === '#') out += d[k++]; else out += c; } return out; };
  const run = () => {
    const raw = root.value, caret = root.selectionStart ?? raw.length, atEnd = caret >= raw.length;
    const d = digitsOf(raw), v = build(d), before = digitsOf(raw.slice(0, caret)).length;
    root.value = v; root.dataset.raw = d; root.toggleAttribute('data-complete', d.length === cap);
    if (!atEnd) { let n = 0, p = 0; while (p < v.length && n < before) { if (/\d/.test(v[p]) && pat[p] === '#') n++; p++; } root.setSelectionRange(p, p); }
  };
  root.addEventListener('input', run);
  root.addEventListener('blur', () => { if (!root.dataset.raw) root.value = ''; });
  run();
}

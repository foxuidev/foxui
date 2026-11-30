// Pul maydoni: minglar bo'sh joy bilan ajraladi (1 250 000), faqat raqam (data-decimals="2" bo'lsa kasr ham), tabular raqamlar.
// Qiymat: dataset.raw (formatsiz son, masalan «1250000»); forma yuborilganda server ham shuni oladi. Birlik («so'm») — input-group addon'ida. Ulanish: <input class="fx-input" data-fx-currency inputmode="numeric">.
export function currency(root) {
  const dec = +root.dataset.decimals || 0, sep = ',';
  if (!root.inputMode) root.inputMode = dec ? 'decimal' : 'numeric';
  root.autocomplete = root.autocomplete || 'off';
  const group = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  // Ajratgichlarni tushunish (RX, FoxOS «Tölov», 24.10): yozganda bitta «.» yoki «,» — kasr; joylashtirish va boshlangʻich qiymatda
  // «1,000,000», «1.000.000», «1 000 000,50», «1.250.000,5», «12'500» ham: ikkala belgi boʻlsa — oxirgisi kasr; bitta belgi bir necha marta —
  // minglar; bitta belgidan keyin aynan 3 raqam va kasr 3 xonadan kam — minglar («1,000» → 1000)
  const ajrat = (s, aqlli) => {
    s = s.replace(/[^\d.,]/g, ''); if (!dec && !aqlli) return { i: s.replace(/[.,]/g, ''), f: undefined };
    const belgilar = s.match(/[.,]/g) || [];
    let k = -1; // kasr belgisi joyi
    if (belgilar.length) {
      const oxirgi = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
      if (!aqlli) k = s.search(/[.,]/);
      else if (new Set(belgilar).size > 1) k = oxirgi;
      else if (belgilar.length === 1 && !(s.length - oxirgi - 1 === 3 && dec < 3)) k = oxirgi;
      // bitta belgi + aynan 3 raqam (Oqil, 24.10): butun qism 0 — doim kasr (0.125); kasrli maydonda boshqasi noaniq («1.125» —
      // 1125 mi, 1,125 mi?) — jim tanlanmaydi; kasrsiz maydonda — minglar
      else if (belgilar.length === 1 && dec) { if (/^0*$/.test(s.slice(0, oxirgi))) k = oxirgi; else return { noaniq: true }; }
    }
    if (k < 0) return { i: s.replace(/[.,]/g, ''), f: undefined };
    // kasrsiz maydon: serverdan «1250000.00» kelsa — kasr tashlanadi (avval nuqta olib tashlanib 125000000 boʻlardi)
    if (!dec) return { i: s.slice(0, k).replace(/[.,]/g, ''), f: undefined };
    return { i: s.slice(0, k).replace(/[.,]/g, ''), f: s.slice(k + 1).replace(/[.,]/g, '').slice(0, dec) };
  };
  const run = e => {
    const raw = root.value, caret = root.selectionStart ?? raw.length, atEnd = caret >= raw.length;
    const count = s => (s.match(/[\d]/g) || []).length;
    // boshlangʻich qiymat mashina formatida boʻlsa (server/JS: 12650.125, 1250000.00) — nuqta har doim kasr, noaniqlik yoʻq
    const mashina = !e && /^\d+(\.\d+)?$/.test(raw.trim()) ? raw.trim().split('.') : null;
    const { i, f, noaniq } = mashina ? { i: mashina[0], f: dec && mashina[1] !== undefined ? mashina[1].slice(0, dec) : undefined } : ajrat(raw, !e || e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop' || e.inputType === 'insertReplacementText');
    // noaniq qiymat oʻzgarmasdan qoladi, forma yuborilmaydi (setCustomValidity), ekran oʻquvchi ham biladi (aria-invalid)
    root.setCustomValidity?.(noaniq ? `«${raw.trim()}» noaniq: mingmi yoki kasrmi? Minglarni boʻshliq bilan (1 125), kasrni vergul bilan (1,13) yozing.` : '');
    if (noaniq) { root.setAttribute('aria-invalid', 'true'); root.dataset.noaniq = ''; root.dataset.raw = ''; return; }
    if ('noaniq' in root.dataset) { delete root.dataset.noaniq; root.removeAttribute('aria-invalid'); }
    const ip = (i || '').replace(/^0+(?=\d)/, ''), bosh = ip === '' && f === undefined;
    const v = bosh ? '' : group(ip || (f !== undefined ? '0' : '')) + (f !== undefined ? sep + f : '');
    const before = count(raw.slice(0, caret));
    root.value = v; root.dataset.raw = bosh ? '' : (ip || '0') + (f !== undefined && f !== '' ? '.' + f : '');
    if (!atEnd) { let n = 0, p = 0; while (p < v.length && n < before) { if (/\d/.test(v[p])) n++; p++; } root.setSelectionRange(p, p); }
  };
  // forma yuborilganda server toza son oladi (1 000 000,50 → 1000000.50): FormData yasalganda («formdata» hodisasi — oddiy submit va
  // new FormData(form) ikkalasida ham) shu maydon qiymati dataset.raw bilan almashtiriladi; koʻrinishdagi qiymat oʻzgarmaydi
  root.form?.addEventListener('formdata', ev => { if (root.name && !root.disabled) ev.formData.set(root.name, root.dataset.raw ?? ''); });
  root.addEventListener('input', run);
  run();
}

// Oldin/keyin taqqoslash (4.77): <div class="fx-compare" data-fx-compare> … <input class="fx-compare__range" type="range" min="0" max="100" value="50" aria-label="…">
// Range qiymati --fx-compare-pos ga yoziladi (bitta CSS oʻzgaruvchi — arzon). Klaviatura, barmoq va sichqoncha — brauzerning oʻz range boshqaruvi.
// Hodisa: "fx-compare" (detail.value, 0–100).
export function compare(root) {
  const range = root.querySelector('.fx-compare__range');
  if (!range) return;
  const set = () => {
    const v = Math.min(100, Math.max(0, +range.value || 0));
    root.style.setProperty('--fx-compare-pos', `${v}%`);
    range.setAttribute('aria-valuetext', `${Math.round(v)}% — ${range.dataset.before || 'oldin'}, ${100 - Math.round(v)}% — ${range.dataset.after || 'keyin'}`);
    root.dispatchEvent(new CustomEvent('fx-compare', { bubbles: true, detail: { value: v } }));
  };
  range.addEventListener('input', set);
  set();
}

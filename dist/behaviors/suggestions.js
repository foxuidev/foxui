// Takliflar: tugma bosilsa fx-suggest {text} hodisasi chiqadi; data-target="#composer" boʻlsa matn shu composer'ga yoziladi
// (data-send boʻlsa darhol yuboriladi). Ulanish: <div class="fx-suggestions" data-fx-suggestions data-target="#chat-composer"> <button class="fx-suggestions__item">.
export function suggestions(root) {
  root.addEventListener('click', e => {
    const b = e.target.closest('.fx-suggestions__item');
    if (!b || !root.contains(b)) return;
    const text = b.dataset.text || b.textContent.trim();
    if (!root.dispatchEvent(new CustomEvent('fx-suggest', { bubbles: true, cancelable: true, detail: { text } }))) return;
    const target = root.dataset.target && document.querySelector(root.dataset.target);
    target?.fxSetText?.(text, { send: root.hasAttribute('data-send') });
  });
}

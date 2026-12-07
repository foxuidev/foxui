// Qidiruv misollari (fx-search__hints, data-fx-searchhint; Fox MB 21.10): ichidagi [data-value] tugma bosilsa — qidiruv maydoni shu matn bilan
// toʻladi, input hodisasi chiqadi, fokus maydonga oʻtadi; data-submit boʻlsa — forma darhol yuboriladi. Maydon: data-for="<id>" yoki
// oldingi qoʻshni .fx-search ichidagi .fx-search__input.
export function searchhint(root) {
  const field = () => (root.dataset.for && document.getElementById(root.dataset.for)) || root.previousElementSibling?.querySelector?.('.fx-search__input');
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-value]'); const inp = b && field(); if (!inp) return;
    inp.value = b.dataset.value; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus();
    if (root.hasAttribute('data-submit')) inp.form?.requestSubmit();
  });
}

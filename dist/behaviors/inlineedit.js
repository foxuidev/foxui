// Joyida tahrir: ko'rinish tugmasi bosilsa/Enter — maydon; Enter yoki fokus ketishi saqlaydi, Esc bekor qiladi.
// Ulanish: <span class="fx-inline-edit" data-fx-inlineedit> <button type="button" class="fx-inline-edit__view">Matn</button> <input class="fx-input fx-inline-edit__input" hidden>.
export function inlineedit(root) {
  const view = root.querySelector('.fx-inline-edit__view'), input = root.querySelector('.fx-inline-edit__input'); if (!view || !input) return;
  const empty = root.dataset.placeholder || 'Qöşiş';
  const paint = () => { const t = input.value.trim(); view.textContent = t || empty; view.toggleAttribute('data-empty', !t); };
  if (!input.value) input.value = view.hasAttribute('data-empty') ? '' : view.textContent.trim(); paint();
  let before = '', done = false;
  const open = () => { before = input.value; done = false; view.hidden = true; input.hidden = false; input.focus(); input.select(); };
  const close = (save, refocus) => {
    if (done) return; done = true;
    if (!save) input.value = before; else if (input.required && !input.value.trim()) input.value = before;
    paint(); input.hidden = true; view.hidden = false; if (refocus) view.focus();
    if (save && input.value !== before) { root.setAttribute('data-saved', ''); setTimeout(() => root.removeAttribute('data-saved'), 900); root.dispatchEvent(new CustomEvent('fx-inline-edit-save', { bubbles: true, detail: { value: input.value } })); }
  };
  view.addEventListener('click', open);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); close(true, true); } else if (e.key === "Escape") { e.preventDefault(); close(false, true); } });
  input.addEventListener('blur', () => close(true));
}

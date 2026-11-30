// Biriktirma: × bosilsa fx-attachment-remove (bekor qilsa boʻladi) chiqadi, soʻng element olib tashlanadi va fokus qoʻshni biriktirmaga
// (yoki eng yaqin composer maydoniga) oʻtadi. Ulanish: <div class="fx-attachment" data-fx-attachment> <button class="fx-attachment__remove" aria-label="… ni olib tashlash">.
export function attachment(root) {
  root.querySelector('.fx-attachment__remove')?.addEventListener('click', () => {
    if (!root.dispatchEvent(new CustomEvent('fx-attachment-remove', { bubbles: true, cancelable: true, detail: { name: root.querySelector('.fx-attachment__name')?.textContent || '' } }))) return;
    const next = root.nextElementSibling?.matches('.fx-attachment') ? root.nextElementSibling : root.previousElementSibling?.matches('.fx-attachment') ? root.previousElementSibling : null;
    const fallback = root.closest('.fx-composer')?.querySelector('.fx-composer__input');
    root.remove();
    (next?.querySelector('.fx-attachment__remove') || fallback)?.focus();
  });
}

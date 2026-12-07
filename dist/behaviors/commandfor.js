// Invoker polyfill (Oqil, Qaror 22.10 #11): <button commandfor="id" command="show-modal|close|request-close|toggle-popover|show-popover|hide-popover" data-fx-commandfor>
// Brauzer commandfor'ni bilsa — hech narsa qilmaydi (native ishlaydi). Bilmasa — bosilganda nishonga oʻsha amalni qiladi.
// Inline onclick oʻrniga: id HTML'da faqat atribut qiymati (esc bilan), JS matniga kirmaydi — qochirish xatosi boʻlmaydi.
export function commandfor(root) {
  if ('commandForElement' in HTMLButtonElement.prototype) return;
  root.addEventListener('click', () => {
    const t = root.ownerDocument.getElementById(root.getAttribute('commandfor') || ''); if (!t) return;
    const c = (root.getAttribute('command') || '').toLowerCase();
    try {
      if (c === 'show-modal') { if (!t.open) t.showModal?.(); }
      else if (c === 'close') t.close?.(root.value || undefined);
      else if (c === 'request-close') (t.requestClose || t.close)?.call(t, root.value || undefined);
      else if (c === 'toggle-popover') t.togglePopover?.();
      else if (c === 'show-popover') t.showPopover?.();
      else if (c === 'hide-popover') t.hidePopover?.();
    } catch { /* holat allaqachon shunday (ochiq/yopiq) */ }
  });
}

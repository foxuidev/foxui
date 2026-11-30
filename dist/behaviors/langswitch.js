// Til almashtirgich: <div class="fx-langswitch" data-fx-langswitch> ichida tugma (popovertarget) va fx-menu (role="menu").
// Band <a hreflang> boʻlsa — oddiy havola (til boshqa manzilda), xulq faqat belgini yangilaydi. Band <button data-value> boʻlsa — til shu
// sahifada almashadi: joriy til yozuvi yangilanadi, menyu yopiladi va «fx-lang» hodisasi chiqadi (detail: { lang }).
// data-apply="html" — <html lang> ham oʻzgaradi. Klaviatura va joylashuv — fx-menu xulqida.
export function langswitch(root) {
  const btn = root.querySelector('.fx-langswitch__trigger'), menu = root.querySelector('.fx-langswitch__menu');
  if (!btn || !menu) return;
  btn.setAttribute('aria-expanded', 'false');
  menu.addEventListener('toggle', e => btn.setAttribute('aria-expanded', String(e.newState === 'open')));
  const pick = item => {
    for (const i of menu.querySelectorAll('[role="menuitemradio"]')) i.setAttribute('aria-checked', String(i === item));
    const name = btn.querySelector('.fx-langswitch__name'), code = btn.querySelector('.fx-langswitch__code');
    if (name) name.textContent = item.dataset.name || item.querySelector('.fx-langswitch__endonym')?.textContent || item.textContent.trim();
    const lang = item.dataset.value || item.getAttribute('hreflang') || '';
    if (code) code.textContent = lang.toUpperCase();
    if (root.dataset.apply === 'html' && lang) document.documentElement.lang = lang;
    return lang;
  };
  menu.addEventListener('click', e => {
    const item = e.target.closest('[role="menuitemradio"]');
    if (!item || !menu.contains(item) || item.getAttribute('aria-disabled') === 'true') return;
    const lang = pick(item);
    if (item.tagName !== 'A') { menu.hidePopover?.(); btn.focus(); root.dispatchEvent(new CustomEvent('fx-lang', { bubbles: true, detail: { lang } })); }
  });
}

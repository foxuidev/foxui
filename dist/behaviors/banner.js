// Banner xulqi (#68): yopish tugmasi bannerni yashiradi; data-fx-banner="kalit" berilsa, yopilgani brauzerda eslab qolinadi
// (localStorage «fx-banner:kalit»). Saqlash yopiq boʻlsa ham banner ishlaydi — faqat keyingi tashrifda yana koʻrinadi.
// Ulanish: <div class="fx-banner" data-fx-banner="obuna-2026-10"> … <button class="fx-banner__close" aria-label="Yopish">.
export function banner(root) {
  const key = root.getAttribute('data-fx-banner'), store = key ? `fx-banner:${key}` : null;
  const get = () => { try { return localStorage.getItem(store) === '1'; } catch { return false; } };
  const set = () => { try { localStorage.setItem(store, '1'); } catch { /* saqlab boʻlmadi — mayli */ } };
  if (store && get()) { root.hidden = true; return; }
  root.addEventListener('click', e => {
    if (!e.target.closest('.fx-banner__close')) return;
    root.hidden = true;
    if (store) set();
    root.dispatchEvent(new CustomEvent('fx-banner-close', { bubbles: true, detail: { key } }));
  });
}

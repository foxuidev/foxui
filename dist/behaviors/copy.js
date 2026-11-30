// Nusxa tugmasi: bosilsa matn clipboard'ga yoziladi, tugma 2 soniya data-state="copied" (✓), xatoda "error".
// Ulanish: <button class="fx-copy" data-fx-copy data-copy-target="#kod"> yoki data-copy="matn"; ichida <svg data-fx-icon="copy"> va <svg data-fx-icon="check">
// va <span class="fx-copy__status" role="status"> (e'lon matni); ixtiyoriy data-label-copied="Nusxalandi".
export function copy(root) {
  const status = root.querySelector('.fx-copy__status');
  let timer;
  const set = (state, msg) => {
    root.dataset.state = state;
    if (status) status.textContent = msg;
    clearTimeout(timer);
    timer = setTimeout(() => { delete root.dataset.state; if (status) status.textContent = ''; }, 2000);
  };
  root.addEventListener('click', async () => {
    const target = root.dataset.copyTarget && document.querySelector(root.dataset.copyTarget);
    const text = root.dataset.copy ?? target?.innerText ?? target?.textContent ?? '';
    try {
      await navigator.clipboard.writeText(text.replace(/\n$/, ''));
      set('copied', root.dataset.labelCopied || 'Nusxalandi');
    } catch {
      set('error', root.dataset.labelError || 'Nusxa olib bölmadi');
    }
  });
}

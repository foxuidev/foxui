// Ulashish: havolani nusxalash (status aria-live), odam roli (Olib tashlash tanlansa qator oʻchadi), umumiy kirish izohi.
// Ulanish: <div class="fx-share" data-fx-share> ichida .fx-share__url (input), .fx-share__copy, .fx-share__status, .fx-share__role (select, option "remove" — olib tashlash),
// .fx-share__access select (option data-hint — izoh matni) va .fx-share__hint. Hodisalar: fx-share-copy, fx-share-role {who, role}, fx-share-access {value}.
export function share(root) {
  const url = root.querySelector('.fx-share__url'), copy = root.querySelector('.fx-share__copy'), status = root.querySelector('.fx-share__status');
  if (status) { status.setAttribute('role', 'status'); }
  let t = 0;
  copy?.addEventListener('click', async () => {
    let ok = false;
    try { await Promise.race([navigator.clipboard.writeText(url.value), new Promise((_, no) => setTimeout(no, 600))]); ok = true; } catch { try { url.select(); ok = document.execCommand('copy'); } catch { ok = false; } }
    if (status) { status.textContent = ok ? 'Havola nusxalandi' : 'Nusxalab bölmadi — havolani qölda belgilang'; clearTimeout(t); t = setTimeout(() => { status.textContent = ''; }, 2400); }
    root.dispatchEvent(new CustomEvent('fx-share-copy', { bubbles: true, detail: { ok } }));
  });
  root.addEventListener('change', e => {
    const s = e.target;
    if (s.matches('.fx-share__role')) {
      const li = s.closest('.fx-share__person'), who = li?.dataset.who || li?.querySelector('.fx-share__who b')?.textContent || '';
      if (s.value === 'remove') { const next = li.nextElementSibling?.querySelector('select') || li.previousElementSibling?.querySelector('select') || copy; li.remove(); next?.focus(); }
      root.dispatchEvent(new CustomEvent('fx-share-role', { bubbles: true, detail: { who, role: s.value } }));
    } else if (s.matches('.fx-share__access select, select.fx-share__level')) {
      const h = root.querySelector('.fx-share__hint'), o = s.selectedOptions[0]; if (h && o?.dataset.hint) h.textContent = o.dataset.hint;
      root.dispatchEvent(new CustomEvent('fx-share-access', { bubbles: true, detail: { value: s.value } }));
    }
  });
}

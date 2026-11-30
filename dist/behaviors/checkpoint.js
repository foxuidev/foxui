// AI checkpoint (4.204, Vercel AI Elements «Checkpoint»): suhbat lentasidagi «shu nuqtaga qaytish» belgisi.
// <div class="fx-checkpoint" data-fx-checkpoint data-id="cp-2" role="group" aria-label="…"> … <button data-checkpoint="restore">.
// Bosilsa bekor qilinadigan hodisa «fx-checkpoint-restore» {id, after: [elementlar]} — ilova holatni (fayllar, xabarlar) shu nuqtaga qaytaradi;
// toʻxtatilmasa: belgidan keyingi qoʻshni elementlar data-reverted oladi (xira, «bekor qilingan»), belgi data-state="restored",
// tugma «Qaytarishni bekor qilish»ga aylanadi (yana bosilsa — «fx-checkpoint-undo», hammasi joyiga). Natija jonli hududda aytiladi.
// Bir lentada bitta belgi qaytarilgan boʻla oladi — boshqasi bosilsa avvalgisi oʻz holiga qaytadi.
export function checkpoint(root) {
  const btn = root.querySelector('[data-checkpoint="restore"]'); if (!btn) return;
  const id = root.dataset.id || '', label = btn.textContent.trim();
  let live = root.querySelector('.fx-checkpoint__live');
  if (!live) { live = document.createElement('span'); live.className = 'fx-sr-only fx-checkpoint__live'; live.setAttribute('aria-live', 'polite'); root.append(live); }
  const after = () => { const out = []; let n = root.nextElementSibling; while (n) { out.push(n); n = n.nextElementSibling; } return out; };
  const undo = (silent) => {
    for (const el of root.parentElement?.querySelectorAll(':scope > [data-reverted]') || []) { el.removeAttribute('data-reverted'); el.removeAttribute('inert'); }
    delete root.dataset.state; btn.textContent = label; btn.setAttribute('aria-pressed', 'false');
    if (!silent) { live.textContent = 'Qaytariş bekor qilindi, hamma xabarlar joyida'; root.dispatchEvent(new CustomEvent('fx-checkpoint-undo', { bubbles: true, detail: { id } })); }
  };
  btn.setAttribute('aria-pressed', 'false');
  btn.addEventListener('click', () => {
    if (root.dataset.state === 'restored') { undo(false); return; }
    const list = after();
    const ev = new CustomEvent('fx-checkpoint-restore', { bubbles: true, cancelable: true, detail: { id, after: list } });
    if (!root.dispatchEvent(ev)) return;
    for (const other of root.parentElement?.querySelectorAll(':scope > .fx-checkpoint[data-state="restored"]') || []) if (other !== root) other.querySelector('[data-checkpoint="restore"]')?.click();
    for (const el of list) { el.setAttribute('data-reverted', ''); el.setAttribute('inert', ''); }
    root.dataset.state = 'restored'; btn.textContent = 'Qaytarişni bekor qiliş'; btn.setAttribute('aria-pressed', 'true');
    live.textContent = `Şu nuqtaga qaytildi: keyingi ${list.length} ta yozuv bekor qilindi`;
  });
}

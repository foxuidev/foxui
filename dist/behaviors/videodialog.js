// Video dialog (4.83): <div class="fx-videodialog" data-fx-videodialog> <button class="fx-videodialog__cover" commandfor="vd1" command="show-modal">…
//   <dialog class="fx-videodialog__dialog" id="vd1"> … <iframe data-src="https://…/embed/…" title="…"> yoki <video preload="none" src="…">
// Ochilganda iframe manbasi yuklanadi (autoplay=1 bilan), yopilganda olib tashlanadi — ovoz fonda davom etmaydi; <video> — play/pause.
// Fon (backdrop) bosilsa yopiladi. commandfor'ni bilmaydigan brauzerda muqova oʻzi showModal() qiladi. Hodisa «fx-video-open» / «fx-video-close».
export function videodialog(root) {
  const cover = root.querySelector('.fx-videodialog__cover'), dlg = root.querySelector('dialog');
  if (!cover || !dlg) return;
  const frame = dlg.querySelector('iframe[data-src]'), video = dlg.querySelector('video');
  const open = () => {
    if (frame && !frame.getAttribute('src')) { const u = new URL(frame.dataset.src, location.href); if (!u.searchParams.has('autoplay')) u.searchParams.set('autoplay', '1'); frame.src = u.href; }
    if (video && !matchMedia('(prefers-reduced-motion: reduce)').matches) video.play?.().catch(() => {});
    root.dispatchEvent(new CustomEvent('fx-video-open', { bubbles: true }));
  };
  const close = () => {
    if (frame) frame.removeAttribute('src');
    video?.pause?.();
    if (!document.activeElement || document.activeElement === document.body || dlg.contains(document.activeElement)) cover.focus();
    root.dispatchEvent(new CustomEvent('fx-video-close', { bubbles: true }));
  };
  new MutationObserver(() => dlg.open ? open() : close()).observe(dlg, { attributes: true, attributeFilter: ['open'] });
  cover.addEventListener('click', () => { if (!('commandForElement' in HTMLButtonElement.prototype) && !dlg.open) dlg.showModal(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
}

// Brauzer oynasi (Ustoz 29–30.11): <dialog class="fx-browserdialog" data-fx-browserdialog data-src="/sahifa/" [data-sandbox="allow-scripts"] [data-title="…"]>
//   <figure class="fx-mockup" data-device="browser" data-dots="rang" data-ratio="auto"> … .fx-mockup__bar (manzil va tugmalar) + .fx-mockup__screen (böş)
// Oçiş: <button commandfor="id" command="show-modal"> yoki dialog.fxBrowserdialog.open({ src, url, scheme, olcham }). Manba faqat oçilganda yuklanadi (iframe),
// yopilganda olinadi (resurs böşaydi), fokus oçgan elementga qaytadi. Qismlar (hammasi ixtiyoriy): [data-browserdialog-url] — manzil matni,
// [data-browserdialog-reload], [data-browserdialog-tab] (havola — manzili manbaga tenglaşadi), [data-browserdialog-full] (Fullscreen API; yöq bölsa yaşiriladi),
// [data-browserdialog-close], [data-browserdialog-scheme] içida [data-scheme="light|dark"] — rejim faqat iframe hujjatiga (öz origin bölsa) qöyiladi.
// [data-browserdialog-size] içida [data-width="full|768|390"] — ekran ölçami (Ustoz 01.12): iframe eni şu px'ga torayadi (src qayta yuklanmaydi), dialog'da data-olcham.
// Sandbox — standart xavfsiz (Oqil 30.11): data-sandbox berilmasa iframe «allow-scripts» bilan oçiladi (hujjati yopiq: rejim qöyilmaydi, içkaridagi Esc
// ushlanmaydi); boşqa qiymat — aynan şu; sandboxsiz oçiş faqat aniq data-sandbox="none" bilan (faqat öz, işonçli sahifa uçun). Fon bosilsa yopiladi.
// Hodisalar (dialog'da, kötariladi): fx-browserdialog:open, :load {frame}, :scheme {scheme}, :olcham {olcham}, :close. Global tinglovçi yöq (FX-SWAP-01).
export function browserdialog(root) {
  if (typeof root.showModal !== 'function') return;
  const screen = root.querySelector('.fx-mockup__screen'); if (!screen) return;
  const q = s => root.querySelector(s), doc = root.ownerDocument, oyna = q('.fx-mockup') || screen;   // töliq ekranga ramka çiqadi: <dialog>ning özi Fullscreen API'da taqiqlangan
  const urlEl = q('[data-browserdialog-url]'), olchamEl = q('[data-browserdialog-size]'), tab = q('[data-browserdialog-tab]'), full = q('[data-browserdialog-full]'), rejim = q('[data-browserdialog-scheme]');
  const emit = (n, detail) => root.dispatchEvent(new CustomEvent('fx-browserdialog:' + n, { bubbles: true, detail }));
  const frame = () => screen.querySelector(':scope > iframe');
  let scheme = null, opener = null;
  const olcham = w => {
    const px = /^\d{3,4}$/.test(w) ? +w : 0; w = px ? String(px) : 'full';
    root.dataset.olcham = w;
    if (px) root.style.setProperty('--_w', px + 'px'); else root.style.removeProperty('--_w');
    if (olchamEl) for (const b of olchamEl.querySelectorAll('[data-width]')) b.setAttribute('aria-pressed', String(b.dataset.width === w));
    return w;
  };
  if (olchamEl) olcham(olchamEl.querySelector('[data-width][aria-pressed="true"]')?.dataset.width || 'full');
  const sync = () => {
    if (rejim) for (const b of rejim.querySelectorAll('[data-scheme]')) b.setAttribute('aria-pressed', String(b.dataset.scheme === scheme));
    const f = frame(); if (!f || !scheme) return;
    f.dataset.fxScheme = scheme;
    try { const h = f.contentDocument?.documentElement; if (h) h.setAttribute('data-fx-scheme', scheme); } catch {}
  };
  const mount = () => {
    if (frame() || !root.dataset.src) return;
    const src = new URL(root.dataset.src, doc.baseURI).href;
    if (!/^(https?|file):/.test(src)) return;   // javascript:, data: — yöq
    if (tab) tab.href = src;
    const f = doc.createElement('iframe');
    if (root.dataset.sandbox !== 'none') f.setAttribute('sandbox', root.dataset.sandbox ?? 'allow-scripts');   // src'dan oldin — birinçi yuklanişdayoq sandbox'da; atribut yöq — standart
    Object.assign(f, { src, title: root.dataset.title || root.getAttribute('aria-label') || 'Sahifa' });
    f.addEventListener('load', () => {
      sync();
      // Fokus iframe içida bölsa Esc ota dialog'ga yetmaydi (ayniqsa WebKit) — öz origin hujjatida ushlab yopamiz; içkarida öz dialog/popover oçiq bölsa — avval u
      try { const w = f.contentWindow, d = w.document; w.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && !doc.fullscreenElement && !d.querySelector('dialog[open], :popover-open')) { e.preventDefault(); root.close(); } }); } catch {}
      emit('load', { frame: f });
    });
    screen.replaceChildren(f); sync(); emit('open', { frame: f });
  };
  const unmount = () => {
    if (doc.fullscreenElement === oyna) doc.exitFullscreen?.().catch(() => {});
    screen.replaceChildren();
    const o = opener; opener = null;
    if (o?.isConnected) o.focus();   // Safari'da bosilgan tugma fokus olmasligi mumkin — aniq qaytaramiz
    emit('close');
  };
  const open = (o = {}) => {
    if (o.src) root.dataset.src = o.src;
    if (o.url != null && urlEl) urlEl.textContent = o.url;
    if (o.scheme) scheme = o.scheme;
    if (o.olcham) olcham(String(o.olcham));
    if (!root.open) { opener = o.opener || doc.activeElement; root.showModal(); }
    else { screen.replaceChildren(); mount(); }
  };
  new MutationObserver(() => { if (root.open) { const a = doc.activeElement; if (!opener && a && a !== doc.body && !root.contains(a)) opener = a; mount(); } else unmount(); }).observe(root, { attributes: true, attributeFilter: ['open'] });
  root.addEventListener('click', e => {
    if (e.target === root) return root.close();   // fon (backdrop)
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    if (b.matches('[data-browserdialog-close]')) root.close();
    else if (b.matches('[data-browserdialog-reload]')) { const f = frame(); if (f) f.src = f.src; }
    else if (b.matches('[data-browserdialog-full]')) { if (doc.fullscreenElement === oyna) doc.exitFullscreen(); else oyna.requestFullscreen?.().catch(() => {}); }
    else if (b.dataset.scheme && rejim?.contains(b)) { scheme = b.dataset.scheme; sync(); emit('scheme', { scheme }); }
    else if (b.dataset.width && olchamEl?.contains(b)) emit('olcham', { olcham: olcham(b.dataset.width) });
  });
  if (full) {
    full.hidden = !doc.fullscreenEnabled || typeof oyna.requestFullscreen !== 'function';
    oyna.addEventListener('fullscreenchange', () => full.setAttribute('aria-pressed', String(doc.fullscreenElement === oyna)));
  }
  root.fxBrowserdialog = { open, close: () => root.close(), reload: () => { const f = frame(); if (f) f.src = f.src; }, get frame() { return frame(); }, get scheme() { return scheme; }, olcham: w => olcham(String(w)) };
  if (root.open) mount();
}

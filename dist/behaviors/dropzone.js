// Fayl maydoni: sudrab olib kelinganda data-over, tashlanganda fayllar input'ga yoziladi, tanlangan fayllar nomi
// [data-files] ichida ko'rsatiladi. Ulanish: <label class="fx-dropzone" data-fx-dropzone> <input type="file">.
// Buferdan joylash va papka (4.105): data-paste — dropzone fokusda yoki ustida turganda Ctrl+V bilan skrinshot/fayl qoʻshiladi
// (data-paste="page" — sahifaning istalgan joyida); papka tashlansa ichidagi hamma fayl (ichki papkalar bilan) olinadi;
// [data-folder] tugma papka tanlash oynasini ochadi. Fayllar input.files ga yoziladi (accept boʻyicha saralanadi) va «change» yuboriladi.
// Hodisa: «fx-dropzone-files» (detail {files, source: drop|paste|folder|pick}).
// @lib-boshi ulan
var fxUlanLib = fxUlanLib || (() => {
// Sahifa almaşuviga xavfsiz ulaniş (Qarorlar 05.11 #14 — «Uzum texnologiyasi»: Astro ClientRouter, sahifa qayta yuklanmaydi).
// Muammo: ClientRouter <body>ni almaştiradi, document va window esa öşa qoladi. Xulq öz elementi uçun document/window'ga
// qöygan tinglovçi, setInterval va MutationObserver eski (uzilgan) element bilan işlayveradi — xotira oqadi, eski dialog
// yangi sahifadagi tugmaga javob beradi, animatsiya köz körmas kanvasda CPU yeydi.
// Yeçim: ega element (root) uzilsa (isConnected === false), tinglovçi / taymer / kuzatuvçi birinçi imkoniyatda özini öçiradi.
// transition:persist bilan köçirilgan element ulangan qoladi — uning tinglovçilari işlayveradi.
// Ulaniş: xulq faylida «// @lib ulan», keyin fxUlanLib.tingla(root, document, 'click', fn) va h.k.

/** root ulangan ekan — target'dagi hodisani tinglaydi; root uzilgaç birinçi hodisada özini oladi. Qaytaradi: oliş funksiyasi. */
function tingla(root, target, type, fn, opts) {
  const w = e => { if (!root.isConnected) { target.removeEventListener(type, w, opts); return; } fn(e); };
  target.addEventListener(type, w, opts);
  return () => target.removeEventListener(type, w, opts);
}

/** setInterval — root uzilgaç keyingi qadamda töxtaydi. Qaytaradi: interval id (clearInterval bilan ham töxtatsa böladi). */
function takror(root, fn, ms) {
  const id = setInterval(() => { if (!root.isConnected) { clearInterval(id); return; } fn(); }, ms);
  return id;
}

/** MutationObserver — root uzilgaç uzib qöyiladi. */
function kuzat(root, target, cb, opts) {
  const mo = new MutationObserver((l, o) => { if (!root.isConnected) { o.disconnect(); return; } cb(l, o); });
  mo.observe(target, opts);
  return mo;
}

/** requestAnimationFrame — root uzilgan bölsa kadr çizilmaydi (sikl özi töxtaydi). */
function kadr(root, fn) {
  return requestAnimationFrame(t => { if (root.isConnected) fn(t); });
}

return { tingla, takror, kuzat, kadr };
})();
// @lib-oxiri ulan
export function dropzone(root) {
  const input = root.querySelector('input[type="file"]'), out = root.querySelector('[data-files]');
  const show = () => { if (out) { const f = [...(input?.files || [])]; out.textContent = f.length > 3 ? `${f.length} ta fayl: ${f.slice(0, 2).map(x => x.name).join(', ')} va yana ${f.length - 2} ta` : f.map(x => x.name).join(', '); } };
  for (const t of ['dragenter', 'dragover']) root.addEventListener(t, e => { e.preventDefault(); root.setAttribute('data-over', ''); });
  for (const t of ['dragleave', 'drop']) root.addEventListener(t, () => root.removeAttribute('data-over'));
  // accept="image/*,.pdf" boʻyicha tekshiruv; mos kelmagan fayl tashlanadi (xabar hodisada)
  const accepts = f => { const a = (input?.accept || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean); if (!a.length) return true;
    const n = f.name.toLowerCase(), t = (f.type || '').toLowerCase(); return a.some(x => x.startsWith('.') ? n.endsWith(x) : x.endsWith('/*') ? t.startsWith(x.slice(0, -1)) : t === x); };
  const put = (files, source) => {
    if (!input) return;
    const ok = files.filter(accepts), dt = new DataTransfer();
    // Joylash mavjud roʻyxatga qoʻshadi (bir nechta skrinshot ketma-ket), tashlash va papka — almashtiradi
    for (const f of [...(input.multiple && source === 'paste' ? input.files : []), ...(input.multiple ? ok : ok.slice(0, 1))]) dt.items.add(f);
    input.files = dt.files;
    root.dispatchEvent(new CustomEvent('fx-dropzone-files', { bubbles: true, detail: { files: ok, rejected: files.length - ok.length, source } }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  // Papka: webkitGetAsEntry orqali ichma-ich oʻqiladi
  const walk = entry => new Promise(res => {
    if (!entry) return res([]);
    if (entry.isFile) return entry.file(f => res([f]), () => res([]));
    const r = entry.createReader(), all = [];
    const more = () => r.readEntries(async es => { if (!es.length) return res((await Promise.all(all.map(walk))).flat()); all.push(...es); more(); }, () => res([]));
    more();
  });
  root.addEventListener('drop', async e => {
    e.preventDefault(); const items = [...(e.dataTransfer?.items || [])];
    const entries = items.map(i => i.webkitGetAsEntry?.()).filter(Boolean);
    if (entries.some(x => x.isDirectory)) put((await Promise.all(entries.map(walk))).flat(), 'folder');
    else if (e.dataTransfer?.files?.length) put([...e.dataTransfer.files], 'drop');
  });
  // Buferdan joylash: nomsiz skrinshotga oʻqiladigan nom beriladi (skrinshot-2026-10-18-1430.png)
  if (root.hasAttribute('data-paste')) {
    const target = root.dataset.paste === 'page' ? document : root;
    let hot = false;
    root.addEventListener('pointerenter', () => { hot = true; }); root.addEventListener('pointerleave', () => { hot = false; });
    fxUlanLib.tingla(root, document, 'paste', e => {
      if (target === root && !hot && !root.contains(document.activeElement)) return;
      const files = [...(e.clipboardData?.files || [])]; if (!files.length) return;
      e.preventDefault();
      const d = new Date(), p = n => String(n).padStart(2, '0'), stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
      put(files.map((f, i) => (!f.name || f.name === 'image.png') && f.type.startsWith('image/') ? new File([f], `skrinshot-${stamp}${i ? '-' + (i + 1) : ''}.${f.type.split('/')[1] || 'png'}`, { type: f.type }) : f), 'paste');
    });
  }
  // Papka tanlash tugmasi: alohida yashirin input (webkitdirectory) — natija asosiy inputga qoʻshiladi
  const fb = root.querySelector('[data-folder]') || root.parentElement?.querySelector(`[data-folder="${root.id}"]`);
  if (fb && input) {
    const dirIn = document.createElement('input'); dirIn.type = 'file'; dirIn.webkitdirectory = true; dirIn.multiple = true; dirIn.hidden = true; dirIn.tabIndex = -1;
    fb.after(dirIn);
    fb.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); dirIn.click(); });
    dirIn.addEventListener('change', () => { put([...dirIn.files], 'folder'); dirIn.value = ''; });
  }
  input?.addEventListener('change', show);
}

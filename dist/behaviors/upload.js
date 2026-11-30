// Rasm yuklaş galereyasi (Tojir 02.11, Task #799 — Tekinmart e'loni): 1–N rasm, birinçisi «Muqova», sudrab yoki ← → bilan tartib, har birida öçiriş.
// Ulaniş: <div class="fx-upload" data-fx-upload data-max="5" [data-name="rasmlar"]> içida <ul class="fx-upload__list"> va fx-dropzone (tanlaş, sudrab taşlaş,
// Ctrl+V — dropzone xulqi). Brauzerda siqiş: WebP (bölmasa JPEG), uzun tomoni ≤ data-px (1600), hajmi ≤ data-mb (2) — sifat, keyin ölçam pasayadi.
// Yuklaşning özi — loyihaniki (masalan R2 imzolangan URL). Hodisalar (bubbles):
//   fx-upload-file  {id, blob, nom, tartib}  — siqilgan rasm tayyor, loyiha yuklaydi va natijani el.fxUpload.holat(id, …) bilan qaytaradi:
//                   {progress: 0..1} | {xato: 'matn'} | {url: 'https://…'} (tayyor). Xatoda «Qayta uriniş» şu hodisani qayta yuboradi.
//   fx-upload-order {idlar, urllar}           — tartib özgardi yoki rasm öçirildi (birinçisi — muqova).
//   fx-upload-remove {id}
// data-name bölsa — yaşirin input[name] ga tayyor URL'lar JSON röyxati (tartibda) yoziladi: oddiy forma ham işlaydi.
// Telegram'dan taşqarida va JS'siz: dropzone'ning öz input'i qoladi (siqişsiz oddiy fayl maydoni).
export function upload(root) {
  const input = root.querySelector('input[type="file"]'), list = root.querySelector('.fx-upload__list'), zone = root.querySelector('.fx-dropzone');
  if (!input || !list) return;
  const MAX = Math.max(1, +root.dataset.max || 5), PX = Math.max(320, +root.dataset.px || 1600), BAYT = Math.max(0.2, +root.dataset.mb || 2) * 1048576;
  let live = root.querySelector('.fx-upload__live');
  if (!live) { live = document.createElement('p'); live.className = 'fx-upload__live'; root.append(live); }
  live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
  const say = m => { live.textContent = m; };
  let yashirin = null;
  if (root.dataset.name) { yashirin = document.createElement('input'); yashirin.type = 'hidden'; yashirin.name = root.dataset.name; root.append(yashirin); input.removeAttribute('name'); }
  const R = new Map();   // id → {blob, nom, url, holat, li, kor}
  let n = 0;
  const tiles = () => [...list.querySelectorAll(':scope > .fx-upload__item')];
  const idlar = () => tiles().map(li => li.dataset.id);
  const urllar = () => idlar().map(id => R.get(id)?.url).filter(Boolean);
  const sync = () => {
    if (yashirin) yashirin.value = JSON.stringify(urllar());
    const k = tiles().length; root.toggleAttribute('data-full', k >= MAX);
    if (zone) zone.hidden = k >= MAX;
    const lim = root.querySelector('.fx-upload__count'); if (lim) lim.textContent = `${k} / ${MAX}`;
    tiles().forEach((li, i) => { const b = li.querySelector('.fx-upload__handle'); if (b) b.setAttribute('aria-label', `${i + 1}-rasm${i === 0 ? ', muqova' : ''}. Tartib: ← →`); });
  };
  const emit = (t, detail) => root.dispatchEvent(new CustomEvent(t, { bubbles: true, detail }));
  const tartibEmit = () => { sync(); emit('fx-upload-order', { idlar: idlar(), urllar: urllar() }); };
  const holatQoy = (id, h = {}) => {
    const r = R.get(id); if (!r) return; const li = r.li;
    if ('progress' in h) { r.holat = 'yukla'; li.dataset.state = 'yukla'; li.style.setProperty('--_p', String(Math.max(0, Math.min(1, +h.progress || 0)))); }
    if (h.xato) { r.holat = 'xato'; li.dataset.state = 'xato'; li.querySelector('.fx-upload__err').textContent = String(h.xato); say(`${idlar().indexOf(id) + 1}-rasm: ${h.xato}`); }
    if (h.url) { r.url = String(h.url); r.holat = 'tayyor'; li.dataset.state = 'tayyor'; li.style.removeProperty('--_p'); say(`${idlar().indexOf(id) + 1}-rasm yuklandi`); }
    sync();
  };
  const yubor = id => { const r = R.get(id); if (!r?.blob) return; holatQoy(id, { progress: 0 }); emit('fx-upload-file', { id, blob: r.blob, nom: r.nom, tartib: idlar().indexOf(id) }); };
  const ochir = id => { const r = R.get(id); if (!r) return; const i = idlar().indexOf(id); r.li.remove(); if (r.kor) URL.revokeObjectURL(r.kor); R.delete(id);
    emit('fx-upload-remove', { id }); tartibEmit(); say(`Rasm öçirildi. ${tiles().length} ta qoldi`);
    (tiles()[i] || tiles()[i - 1])?.querySelector('.fx-upload__handle')?.focus() || input.focus(); };
  const tile = (id, src, nom) => {
    const li = document.createElement('li'); li.className = 'fx-upload__item'; li.dataset.id = id; li.dataset.state = 'siq';
    li.innerHTML = '<img class="fx-upload__img" alt=""><span class="fx-upload__cover">Muqova</span>'
      + '<button type="button" class="fx-upload__handle"></button>'
      + '<button type="button" class="fx-upload__remove" aria-label="Rasmni öçiriş"><svg viewBox="0 0 256 256" aria-hidden="true"><path fill="currentColor" d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"/></svg></button>'
      + '<span class="fx-upload__bar" aria-hidden="true"></span><span class="fx-upload__err"></span>'
      + '<button type="button" class="fx-upload__retry">Qayta uriniş</button>';
    const img = li.querySelector('img'); img.src = src; img.alt = nom;
    list.append(li); return li;
  };
  async function qabul(files) {
    const joy = MAX - tiles().length, ol = files.filter(f => /^image\//.test(f.type)), oshgan = ol.length - Math.max(0, joy);
    for (const f of ol.slice(0, Math.max(0, joy))) {
      const id = `r${Date.now().toString(36)}${(n++).toString(36)}`, kor = URL.createObjectURL(f);
      const li = tile(id, kor, f.name); R.set(id, { nom: f.name, li, kor, holat: 'siq' }); sync();
      try { const blob = await upload.siq(f, { px: PX, bayt: BAYT }); const r = R.get(id); if (!r) continue; r.blob = blob; r.nom = f.name.replace(/\.[^.]+$/, '') + (blob.type === 'image/webp' ? '.webp' : '.jpg'); yubor(id); }
      catch { holatQoy(id, { xato: "Rasmni öqib bölmadi" }); }
    }
    if (oshgan > 0) say(`Eng köpi ${MAX} ta rasm — ${oshgan} tasi qöşilmadi`);
    tartibEmit();
  }
  input.addEventListener('change', () => { const f = [...(input.files || [])]; if (!f.length) return; qabul(f); try { input.value = ''; } catch {} });
  root.addEventListener('click', e => {
    const li = e.target.closest('.fx-upload__item'); if (!li) return;
    if (e.target.closest('.fx-upload__remove')) ochir(li.dataset.id);
    else if (e.target.closest('.fx-upload__retry')) yubor(li.dataset.id);
  });
  // tartib: ushlagiç (butun rasm ustidagi tugma) — ← → (↑ ↓) bir örin, Home/End — çetga; siçqonça/barmoq — sudraş
  const joyla = (li, to) => { const l = tiles(); to = Math.max(0, Math.min(l.length - 1, to)); const ref = l.filter(x => x !== li)[to]; list.insertBefore(li, ref || null); };
  root.addEventListener('keydown', e => {
    const h = e.target.closest('.fx-upload__handle'); if (!h) return; const li = h.closest('.fx-upload__item'), i = tiles().indexOf(li);
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); ochir(li.dataset.id); return; }
    const to = { ArrowLeft: i - 1, ArrowUp: i - 1, ArrowRight: i + 1, ArrowDown: i + 1, Home: 0, End: tiles().length - 1 }[e.key];
    if (to === undefined || to === i || to < 0 || to >= tiles().length) return;
    e.preventDefault(); joyla(li, to); h.focus(); tartibEmit(); say(`${to + 1}-örin${to === 0 ? ', muqova' : ''}`);
  });
  root.addEventListener('pointerdown', e => {
    const h = e.target.closest('.fx-upload__handle'); if (!h || e.button > 0) return;
    const li = h.closest('.fx-upload__item'), oldin = idlar(); let surildi = false; const x0 = e.clientX, y0 = e.clientY;
    const move = ev => {
      if (!surildi && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      if (!surildi) { surildi = true; li.setAttribute('data-grabbed', ''); }
      const t = tiles().find(x => { if (x === li) return false; const r = x.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; });
      if (t) { const a = tiles().indexOf(li), b = tiles().indexOf(t); list.insertBefore(li, b < a ? t : t.nextSibling); }
    };
    const up = () => {
      document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      li.removeAttribute('data-grabbed'); if (oldin.some((x, k) => x !== idlar()[k])) { tartibEmit(); say(`${idlar().indexOf(li.dataset.id) + 1}-örin`); }
    };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); // swap-ok: sudraş vaqtida, up'da olinadi
  });
  root.fxUpload = { holat: holatQoy, idlar, urllar, ochir };
  sync();
}
// Siqiş (alohida — loyiha özi ham çaqira oladi: FX.upload.siq(file, {px, bayt})): EXIF burilişi hisobga olinadi,
// uzun tomoni ≤ px; WebP 0.85 → 0.75 → 0.65, sığmasa ölçam 0.8 baravar kiçrayadi (6 urinişgaça). WebP yöq brauzerda — JPEG.
upload.olcham = (w, h, px) => { const k = Math.min(1, px / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; };
upload.siq = async (file, { px = 1600, bayt = 2 * 1048576 } = {}) => {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  let [w, h] = upload.olcham(bmp.width, bmp.height, px), blob = null;
  const chiz = (q, tur) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, w, h);
    return new Promise(res => c.toBlob(res, tur, q)); };
  for (let i = 0; i < 6; i++) {
    for (const q of [0.85, 0.75, 0.65]) {
      blob = await chiz(q, 'image/webp');
      if (blob && blob.type !== 'image/webp') blob = await chiz(q, 'image/jpeg');
      if (blob && blob.size <= bayt) { bmp.close?.(); return blob; }
    }
    [w, h] = [Math.round(w * 0.8), Math.round(h * 0.8)];
  }
  bmp.close?.(); return blob;
};

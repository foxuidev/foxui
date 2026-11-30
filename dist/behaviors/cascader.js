// Kaskad tanlov (menyu naqshi): tugma `.fx-cascader__trigger` (aria-haspopup="menu"), `.fx-cascader__popup` ichida ichma-ich `ul.fx-cascader__list[role=menu]`.
// Band — `button.fx-cascader__item[role=menuitem][data-value]`; ichki roʻyxati bor bandda aria-haspopup. ↓ ↑ band, → ichkariga, ← orqaga, Enter/Space tanlash/ochish, Esc yopadi, Home/End.
// Barg band tanlansa trigger yoʻl bilan toʻladi («Toshkent / Chilonzor»), `input[type=hidden]` ga oxirgi qiymat yoziladi. Hodisa `fx-cascader-change` (detail.path, detail.value).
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
export function cascader(root) {
  const trig = root.querySelector('.fx-cascader__trigger'), pop = root.querySelector('.fx-cascader__popup'), val = root.querySelector('.fx-cascader__value'), hid = root.querySelector('input[type="hidden"]');
  if (!trig || !pop) return;
  const sep = root.dataset.separator || ' / ';
  trig.setAttribute('aria-haspopup', 'menu'); trig.setAttribute('aria-expanded', 'false'); pop.hidden = true;
  for (const ul of pop.querySelectorAll('ul')) { ul.setAttribute('role', 'menu'); ul.classList.add('fx-cascader__list'); }
  for (const li of pop.querySelectorAll('li')) { li.setAttribute('role', 'none'); const b = li.querySelector(':scope > .fx-cascader__item'); b.setAttribute('role', 'menuitem'); b.type = 'button'; b.tabIndex = -1; if (li.querySelector(':scope > ul')) { b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); } }
  const items = ul => [...ul.querySelectorAll(':scope > li > .fx-cascader__item')];
  const closeSub = li => { li.removeAttribute('data-open'); const b = li.querySelector(':scope > .fx-cascader__item'); b.setAttribute('aria-expanded', 'false'); for (const o of li.querySelectorAll('li[data-open]')) closeSub(o); };
  const openSub = li => { for (const s of li.parentElement.children) if (s !== li && s.hasAttribute('data-open')) closeSub(s); li.setAttribute('data-open', ''); li.querySelector(':scope > .fx-cascader__item').setAttribute('aria-expanded', 'true'); };
  const close = back => { pop.hidden = true; trig.setAttribute('aria-expanded', 'false'); for (const o of pop.querySelectorAll('li[data-open]')) closeSub(o); if (back) trig.focus(); };
  const open = () => { pop.hidden = false; trig.setAttribute('aria-expanded', 'true'); const sel = pop.querySelector('[aria-checked="true"]'); (items(pop.querySelector('ul'))[0]).focus(); void sel; };
  const path = b => { const out = []; for (let li = b.closest('li'); li; li = li.parentElement.closest('li')) out.unshift(li.querySelector(':scope > .fx-cascader__item')); return out; };
  const choose = b => {
    const p = path(b); for (const x of pop.querySelectorAll('[aria-checked]')) x.removeAttribute('aria-checked'); p.forEach(x => x.setAttribute('aria-checked', 'true'));
    const labels = p.map(x => x.firstChild.textContent.trim()); if (val) { val.textContent = labels.join(sep); val.removeAttribute('data-empty'); }
    if (hid) hid.value = b.dataset.value ?? labels.at(-1);
    root.dispatchEvent(new CustomEvent('fx-cascader-change', { bubbles: true, detail: { path: labels, value: b.dataset.value ?? labels.at(-1) } })); close(true);
  };
  const act = b => { const li = b.closest('li'); if (li.querySelector(':scope > ul')) { openSub(li); items(li.querySelector(':scope > ul'))[0].focus(); } else choose(b); };
  trig.addEventListener('click', () => pop.hidden ? open() : close());
  trig.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && pop.hidden) { e.preventDefault(); open(); } });
  pop.addEventListener('click', e => { const b = e.target.closest('.fx-cascader__item'); if (b) act(b); });
  pop.addEventListener('mouseover', e => { const li = e.target.closest('li'); if (li && li.querySelector(':scope > ul')) openSub(li); else if (li) for (const s of li.parentElement.children) if (s.hasAttribute('data-open')) closeSub(s); });
  pop.addEventListener('keydown', e => {
    const b = e.target.closest('.fx-cascader__item'); if (!b) return; const ul = b.closest('ul'), list = items(ul), i = list.indexOf(b), li = b.closest('li'); let used = true;
    if (e.key === 'ArrowDown') list[(i + 1) % list.length].focus(); else if (e.key === 'ArrowUp') list[(i - 1 + list.length) % list.length].focus();
    else if (e.key === 'Home') list[0].focus(); else if (e.key === 'End') list.at(-1).focus();
    else if (e.key === 'ArrowRight') { if (li.querySelector(':scope > ul')) act(b); }
    else if (e.key === 'ArrowLeft') { const par = ul.closest('li'); if (par) { closeSub(par); par.querySelector(':scope > .fx-cascader__item').focus(); } }
    else if (e.key === 'Escape') close(true); else if (e.key === 'Tab') close(); else used = false;
    if (used && e.key !== 'Tab') e.preventDefault();
  });
  fxUlanLib.tingla(root, document, 'pointerdown', e => { if (!pop.hidden && !root.contains(e.target)) close(); });
  const pre = pop.querySelector('[aria-checked="true"]:not([aria-haspopup])'); if (pre) { const p = path(pre); if (val) { val.textContent = p.map(x => x.firstChild.textContent.trim()).join(sep); val.removeAttribute('data-empty'); } }
}

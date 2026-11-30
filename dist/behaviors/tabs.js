// Tablar xulqi (WAI-ARIA APG «Tabs», avtomatik faollashtirish): bosilsa yoki ← → Home End bilan tanlanadi (tik tablarda ↑ ↓),
// paneli ko'rsatiladi, qolganlari hidden; roving tabindex — faqat tanlangan tab Tab bilan fokus oladi.
// Qo'shimcha: yopiladigan tab ([data-fx-tab-close] tugma yoki Delete) va siljitish tugmalari (.fx-tabs__wrap ichida).
// Ulanish: <div class="fx-tabs" role="tablist" data-fx-tabs> … role="tab" aria-controls="panel-id".
// Dangasa panel (Ustoz 24.10, Mister Fox): panelda data-src — faqat ochilganda yuklanadi. HTML parcha panelga qöyiladi (içidagi FoxUI xulqlari
// «fx-init» bilan jonlanadi), JSON — panelda «fx-tab-data» hodisasi (detail.data), loyiha özi çizadi. Yuklaş paytida panel aria-busy="true":
// içidagi skelet 300 ms dan keyin körinadi (fx-skeleton). Oldindan yuklaş — siçqonça ustiga kelganda yoki fokusda; siçqonçasiz qurilmada
// böş paytda qöşni tablar. Javob keşda — qayta bosilsa tarmoq yöq. Faqat öz sayt manzili. Xato — panelda «Qayta uriniş».
// URL: tablist'da data-url="tab" — ?tab=<data-tab yoki id>; orqaga tugmasi va ulaşilgan havola öşa tabni oçadi.
const TABS_KESH = new Map(), TABS_ZAXIRA = new WeakMap();
const tabsOl = src => {
  const url = new URL(src, location.href);
  if (url.origin !== location.origin) return Promise.reject(new Error('boşqa manzil'));
  if (!TABS_KESH.has(url.href)) TABS_KESH.set(url.href, fetch(url.href, { headers: { Accept: 'text/html, application/json' } }).then(async r => {
    if (!r.ok) throw new Error(String(r.status));
    // yönaltiriş (redirect) boşqa manzilga olib ketsa — panelga qöyilmaydi (Oqil 24.10)
    if (r.url && new URL(r.url).origin !== location.origin) throw new Error('boşqa manzil');
    return /json/.test(r.headers.get('content-type') || '') ? { json: await r.json() } : { html: await r.text() };
  }).catch(e => { TABS_KESH.delete(url.href); throw e; }));
  return TABS_KESH.get(url.href);
};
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
export function tabs(root) {
  const wrap = root.closest('.fx-tabs__wrap');
  const list = () => [...root.querySelectorAll('[role="tab"]')];
  const vertical = root.dataset.orientation === 'vertical';
  const panelOf = t => t && document.getElementById(t.getAttribute('aria-controls'));
  const kutiladi = p => p?.dataset.src && !['loaded', 'loading'].includes(p.dataset.state) ? p.dataset.src : null;
  const yukla = async p => {
    const src = kutiladi(p); if (!src) return;
    if (!TABS_ZAXIRA.has(p)) TABS_ZAXIRA.set(p, [...p.childNodes].map(n => n.cloneNode(true)));
    p.dataset.state = 'loading'; p.setAttribute('aria-busy', 'true');
    try {
      const r = await tabsOl(src);
      if ('json' in r) p.dispatchEvent(new CustomEvent('fx-tab-data', { bubbles: true, detail: { data: r.json, src } }));
      else p.innerHTML = r.html;
      p.dataset.state = 'loaded'; p.setAttribute('aria-busy', 'false');
      p.dispatchEvent(new CustomEvent('fx-init', { bubbles: true }));
    } catch {
      p.dataset.state = 'error'; p.removeAttribute('aria-busy');
      const box = document.createElement('div'), msg = document.createElement('span'), b = document.createElement('button');
      box.className = 'fx-tabs__error'; box.setAttribute('role', 'alert');
      msg.textContent = root.dataset.errorText || 'Yuklab bölmadi.';
      b.type = 'button'; b.className = 'fx-btn'; b.dataset.variant = 'secondary'; b.dataset.size = 'sm'; b.textContent = 'Qayta uriniş';
      b.addEventListener('click', () => { p.replaceChildren(...TABS_ZAXIRA.get(p).map(n => n.cloneNode(true))); p.dataset.state = ''; yukla(p); });
      box.append(msg, b); p.replaceChildren(box);
    }
  };
  const oldin = t => { const src = kutiladi(panelOf(t)); if (src) tabsOl(src).catch(() => {}); };
  const sensor = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches && !navigator.connection?.saveData;
  const qoshni = tab => { const all = list(), i = all.indexOf(tab); (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => { oldin(all[i + 1]); oldin(all[i - 1]); }); };
  const param = root.dataset.url, nomi = t => t.dataset.tab || t.id;
  const urlga = (tab, replace) => {
    if (!param) return;
    const u = new URL(location.href); if (u.searchParams.get(param) === nomi(tab)) return;
    u.searchParams.set(param, nomi(tab)); history[replace ? 'replaceState' : 'pushState'](history.state, '', u);
  };
  if (vertical) root.setAttribute('aria-orientation', 'vertical');
  const select = (tab, focus) => {
    if (!tab) return;
    for (const t of list()) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = panelOf(t);
      if (panel) panel.hidden = !on;
    }
    yukla(panelOf(tab));
    if (sensor) qoshni(tab);
    if (focus) tab.focus();
    if (wrap && focus !== undefined) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const close = tab => {
    const all = list(), i = all.indexOf(tab), wasSelected = tab.getAttribute('aria-selected') === 'true';
    document.getElementById(tab.getAttribute('aria-controls'))?.remove();
    (tab.closest('.fx-tabs__item') || tab).remove();
    root.dispatchEvent(new CustomEvent('fx-tab-close', { bubbles: true, detail: { id: tab.id } }));
    const rest = list();
    if (wasSelected && rest.length) { select(rest[Math.min(i, rest.length - 1)], true); urlga(rest[Math.min(i, rest.length - 1)], true); }
  };
  root.addEventListener('click', e => {
    const x = e.target.closest('[data-fx-tab-close]');
    if (x && root.contains(x)) { const t = (x.closest('.fx-tabs__item') || root).querySelector('[role="tab"]'); if (t) close(t); return; }
    const t = e.target.closest('[role="tab"]'); if (t && root.contains(t)) { select(t); urlga(t); }
  });
  root.addEventListener('pointerover', e => { const t = e.pointerType === 'mouse' && e.target.closest('[role="tab"]'); if (t && root.contains(t)) oldin(t); });
  root.addEventListener('focusin', e => { const t = e.target.closest('[role="tab"]'); if (t && root.contains(t)) oldin(t); });
  root.addEventListener('keydown', e => {
    const all = list(), i = all.indexOf(document.activeElement);
    if (i < 0) return;
    if (e.key === 'Delete' && all[i].closest('.fx-tabs__item')?.querySelector('[data-fx-tab-close]')) { e.preventDefault(); close(all[i]); return; }
    const rtl = getComputedStyle(root).direction === 'rtl';
    const [nx, pv] = vertical ? ['ArrowDown', 'ArrowUp'] : [rtl ? 'ArrowLeft' : 'ArrowRight', rtl ? 'ArrowRight' : 'ArrowLeft'];
    const next = { [nx]: i + 1, [pv]: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const t = all[(next + all.length) % all.length]; select(t, true); urlga(t);
  });
  if (wrap) {
    const prev = wrap.querySelector('[data-dir="prev"]'), nextB = wrap.querySelector('[data-dir="next"]');
    const sync = () => {
      const max = root.scrollWidth - root.clientWidth, x = Math.abs(root.scrollLeft);
      if (prev) prev.hidden = x < 1;
      if (nextB) nextB.hidden = max - x < 1;
    };
    for (const [b, d] of [[prev, -1], [nextB, 1]]) b?.addEventListener('click', () => root.scrollBy({ left: d * root.clientWidth * 0.6 }));
    root.addEventListener('scroll', sync, { passive: true });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(sync).observe(root);
    sync();
  }
  const boshi = list().find(t => t.getAttribute('aria-selected') === 'true') || list()[0];
  const urlTab = () => { const v = param && new URLSearchParams(location.search).get(param); return v && list().find(t => nomi(t) === v); };
  if (param) fxUlanLib.tingla(root, window, 'popstate', () => { if (root.isConnected) select(urlTab() || boshi); });
  select(urlTab() || boshi);
}

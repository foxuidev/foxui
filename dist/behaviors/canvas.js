// AI artefakt/kanvas paneli (4.203, Vercel AI Elements «Artifact»): <aside class="fx-canvas" data-fx-canvas data-view="preview">
// Koʻrinish ↔ Kod yorliqlari [role="tab"][data-canvas-view="preview|code"] (← → Home End, roving tabindex) — ildizdagi data-view'ni almashtiradi;
// versiyalar .fx-canvas__version[data-version] — [data-canvas="prev|next"] bilan, [data-canvas-label] «v2 / 3» yangilanadi va aytiladi;
// [data-canvas="copy"] joriy versiya kodini (.fx-canvas__code) nusxalaydi; [data-canvas="expand"] — toʻliq ekran (aria-pressed, Esc qaytaradi);
// [data-canvas="close"] — yashiradi, hodisa «fx-canvas-close», fokus [data-canvas-open="<id>"] tugmasiga. Ochish: shu tugma yoki el.fxCanvas.open().
// Hodisalar: fx-canvas-version {version}, fx-canvas-view {view}. Yangi versiya: el.fxCanvas.add(articleEl) — oxiriga qoʻshib, unga oʻtadi.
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
export function canvas(root) {
  if (root.fxCanvas) return;
  const $$ = s => [...root.querySelectorAll(s)];
  const tabs = $$('[data-canvas-view]'), label = root.querySelector('[data-canvas-label]');
  const live = document.createElement('span'); live.className = 'fx-sr-only'; live.setAttribute('aria-live', 'polite'); root.append(live);
  const say = t => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 30); };
  const versions = () => $$('.fx-canvas__version');
  let cur = Math.max(0, versions().findIndex(v => !v.hidden && v.hasAttribute('data-current')));
  if (cur < 0 || !versions()[cur]) cur = versions().length - 1;
  const setView = (view, focus) => {
    root.dataset.view = view;
    for (const t of tabs) { const on = t.dataset.canvasView === view; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); }
    root.dispatchEvent(new CustomEvent('fx-canvas-view', { bubbles: true, detail: { view } }));
  };
  const showVersion = (i, announce) => {
    const vs = versions(); if (!vs.length) return;
    cur = Math.max(0, Math.min(vs.length - 1, i));
    vs.forEach((v, k) => { v.hidden = k !== cur; v.toggleAttribute('data-current', k === cur); });
    const n = vs[cur].dataset.version || String(cur + 1);
    if (label) label.textContent = `v${n} / ${vs.length}`;
    const prev = root.querySelector('[data-canvas="prev"]'), next = root.querySelector('[data-canvas="next"]');
    if (prev) prev.disabled = cur === 0; if (next) next.disabled = cur === vs.length - 1;
    if (announce) say(`${n}-versiya${cur === vs.length - 1 ? ', eng sönggi' : ''}`);
    root.dispatchEvent(new CustomEvent('fx-canvas-version', { bubbles: true, detail: { version: n } }));
  };
  const expand = on => { root.toggleAttribute('data-expanded', on); root.querySelector('[data-canvas="expand"]')?.setAttribute('aria-pressed', String(on)); };
  const opener = () => root.id && document.querySelector(`[data-canvas-open="${root.id}"]`);
  const open = () => { root.hidden = false; opener()?.setAttribute('aria-expanded', 'true'); (tabs.find(t => t.tabIndex === 0) || root.querySelector('button'))?.focus(); };
  const close = () => {
    expand(false); root.hidden = true; const o = opener(); o?.setAttribute('aria-expanded', 'false'); o?.focus();
    root.dispatchEvent(new CustomEvent('fx-canvas-close', { bubbles: true }));
  };
  tabs.forEach(t => {
    t.addEventListener('click', () => setView(t.dataset.canvasView));
    t.addEventListener('keydown', e => {
      const i = tabs.indexOf(t), k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (k === undefined) return; e.preventDefault(); setView(tabs[(k + tabs.length) % tabs.length].dataset.canvasView, true);
    });
  });
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-canvas]'); if (!b) return;
    const a = b.dataset.canvas;
    if (a === 'prev') showVersion(cur - 1, true);
    else if (a === 'next') showVersion(cur + 1, true);
    else if (a === 'expand') expand(!root.hasAttribute('data-expanded'));
    else if (a === 'close') close();
    else if (a === 'copy') {
      const code = versions()[cur]?.querySelector('.fx-canvas__code')?.textContent ?? '';
      try { await navigator.clipboard.writeText(code); b.dataset.state = 'copied'; say('Kod nusxalandi'); } catch { b.dataset.state = 'error'; say('Nusxalab bölmadi'); }
      setTimeout(() => { delete b.dataset.state; }, 2000);
    }
  });
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && root.hasAttribute('data-expanded')) { e.preventDefault(); expand(false); root.querySelector('[data-canvas="expand"]')?.focus(); } });
  if (root.id) fxUlanLib.tingla(root, document, 'click', e => { if (e.target.closest(`[data-canvas-open="${root.id}"]`)) { if (root.hidden) open(); else close(); } });
  root.fxCanvas = { open, close, add(v) { root.querySelector('.fx-canvas__body')?.append(v); showVersion(versions().length - 1, true); }, show: i => showVersion(i, true) };
  setView(root.dataset.view || 'preview'); showVersion(cur, false);
}

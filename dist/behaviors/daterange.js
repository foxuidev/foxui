// Sana oraligʻi (#4): tugma-maydon + popover: chapda tayyor oraliqlar (Bugun, Kecha, Oxirgi 7 kun, Shu oy…), oʻngda 2 oylik kalendar,
// pastda Bekor / Qoʻllash. Qoʻllash bosilganda: yashirin inputlar (<name>_dan, <name>_gacha, ISO) yangilanadi, maydonga «KK.OO.YYYY – KK.OO.YYYY» yoziladi,
// «fx-range» (detail {start, end}) va yashirin inputdan «change» yuboriladi. Ulanish:
// <div class="fx-daterange" data-fx-daterange data-name="davr" data-value="2026-10-01/2026-10-17" [data-presets="bugun kecha 7 30 oy otgan-oy yil"]>
//   <button type="button" class="fx-input fx-daterange__trigger" popovertarget="id"> <span class="fx-daterange__text" data-empty="Davrni tanlang"></span> </button>
//   <div class="fx-popover fx-daterange__pop" popover id="id"> <div class="fx-daterange__body"> <div class="fx-daterange__presets"></div> <div class="fx-calendar" data-mode="range" data-months="2"></div> </div>
//   <div class="fx-popover__actions"> <button type="button" class="fx-btn" data-act="cancel">Bekor</button> <button type="button" class="fx-btn" data-variant="primary" data-act="apply">Qoʻllash</button> </div> </div> </div>
const FXD_PRESETS = {
  'bugun': ['Bugun', t => [t, t]],
  'kecha': ['Keça', t => [fxdAddDays(t, -1), fxdAddDays(t, -1)]],
  '7': ['Oxirgi 7 kun', t => [fxdAddDays(t, -6), t]],
  '30': ['Oxirgi 30 kun', t => [fxdAddDays(t, -29), t]],
  'oy': ['Şu oy', t => [new Date(t.getFullYear(), t.getMonth(), 1), new Date(t.getFullYear(), t.getMonth() + 1, 0)]],
  'otgan-oy': ['Ötgan oy', t => [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)]],
  'yil': ['Şu yil', t => [new Date(t.getFullYear(), 0, 1), new Date(t.getFullYear(), 11, 31)]],
};
// Nisbiy oraliq + avto yangilash (4.102): data-relative="15m 1h 24h 7d" — roʻyxat boshida «Oxirgi 15 daqiqa / 1 soat / 24 soat…»;
// qoʻllanganda yashirin inputlar «now-15m» / «now», maydonda «Oxirgi 15 daqiqa», «fx-range» detail {start, end, relative, from, to} (from/to — hisoblangan ISO).
// data-refresh="off|10s|30s|1m|5m" — yonida «Yangilash» tanlovi; yoqilsa har N soniyada «fx-range-refresh» {from, to, relative} (sahifa yashirin boʻlsa toʻxtaydi),
// holat soʻz bilan: «har 30 s». element.fxRefresh(kalit) — tanlovni oʻzgartiradi.
const FXD_REL = { '5m': ['Oxirgi 5 daqiqa', 3e5], '15m': ['Oxirgi 15 daqiqa', 9e5], '30m': ['Oxirgi 30 daqiqa', 18e5], '1h': ['Oxirgi 1 soat', 36e5], '6h': ['Oxirgi 6 soat', 216e5], '24h': ['Oxirgi 24 soat', 864e5], '7d': ['Oxirgi 7 kun', 6048e5], '30d': ['Oxirgi 30 kun', 2592e6] };
const FXD_REFRESH = { off: ['Öçiq', 0], '10s': ['har 10 s', 1e4], '30s': ['har 30 s', 3e4], '1m': ['har 1 daq', 6e4], '5m': ['har 5 daq', 3e5] };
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
export function daterange(root) {
  const btn = root.querySelector('.fx-daterange__trigger'), pop = root.querySelector('[popover]'), cal = root.querySelector('.fx-calendar'), list = root.querySelector('.fx-daterange__presets'), text = root.querySelector('.fx-daterange__text');
  if (!btn || !pop || !cal || cal.fxSet) return;
  const name = root.dataset.name, mk = suffix => { const i = document.createElement('input'); i.type = 'hidden'; if (name) i.name = name + suffix; root.append(i); return i; };
  const from = mk('_dan'), to = mk('_gacha');
  const apply = root.querySelector('[data-act="apply"]'), cancel = root.querySelector('[data-act="cancel"]');
  for (const k of ['min', 'max', 'disabled', 'offDays']) if (root.dataset[k]) cal.dataset[k] = root.dataset[k];
  cal.dataset.mode = 'range'; if (!cal.dataset.months) cal.dataset.months = '2';
  calendar(cal);
  const keys = (root.dataset.presets || 'bugun kecha 7 30 oy otgan-oy').split(/\s+/).filter(k => FXD_PRESETS[k]);
  const rels = root.hasAttribute('data-relative') ? (root.dataset.relative || '15m 1h 24h 7d').split(/\s+/).filter(k => FXD_REL[k]) : [];
  let rel = null, relPending = null;
  if (list) {
    list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Tayyor oraliqlar'); list.setAttribute('aria-orientation', 'vertical');
    list.innerHTML = rels.map(k => `<button type="button" class="fx-daterange__preset" role="option" data-rel="${k}" aria-selected="false" tabindex="-1">${FXD_REL[k][0]}</button>`).join('') +
      (rels.length && keys.length ? '<span class="fx-daterange__sep" role="separator"></span>' : '') +
      keys.map(k => `<button type="button" class="fx-daterange__preset" role="option" data-preset="${k}" aria-selected="false" tabindex="-1">${FXD_PRESETS[k][0]}</button>`).join('');
    const f0 = list.querySelector('[role="option"]'); if (f0) f0.tabIndex = 0;
  }
  const opts = () => [...(list?.querySelectorAll('[role="option"]') || [])];
  const resolveRel = k => { const t = new Date(); return { from: new Date(t - FXD_REL[k][1]).toISOString(), to: t.toISOString() }; };
  const label = (a, b) => rel ? FXD_REL[rel][0] : a && b ? (a === b ? fxdShow(fxdParse(a)) : `${fxdShow(fxdParse(a))} – ${fxdShow(fxdParse(b))}`) : '';
  const show = () => { const s = label(from.value, to.value); text.textContent = s || text.dataset.empty || 'Davrni tanlang'; btn.toggleAttribute('data-empty', !s); };
  const marks = () => {
    const { start, end } = cal.fxGet();
    for (const o of opts()) { if (o.dataset.rel) { o.setAttribute('aria-selected', String(o.dataset.rel === relPending)); continue; } const [a, b] = FXD_PRESETS[o.dataset.preset][1](fxdToday()); o.setAttribute('aria-selected', String(!relPending && fxdIso(a) === start && fxdIso(b) === end)); }
    if (apply) apply.disabled = !(relPending || (start && end));
  };
  const init = (root.dataset.value || '').split('/');
  const relInit = /^now-(\w+)$/.exec(init[0] || ''); if (relInit && FXD_REL[relInit[1]]) { rel = relInit[1]; from.value = init[0]; to.value = 'now'; }
  else if (init[0] && init[1] && fxdParse(init[0]) && fxdParse(init[1])) { from.value = init[0]; to.value = init[1]; }
  show();
  pop.addEventListener('toggle', e => {
    btn.setAttribute('aria-expanded', String(e.newState === 'open'));
    if (e.newState === 'open') { relPending = rel; if (rel) { const t = fxdToday(); cal.fxSet(fxdAddDays(t, -Math.max(0, Math.ceil(FXD_REL[rel][1] / 864e5) - 1)), t); } else cal.fxSet(from.value, to.value); marks(); cal.fxFocus(); }
  });
  cal.addEventListener('change', e => { if (e.target === cal) { relPending = null; marks(); } });
  cal.addEventListener('fx-range-start', () => { relPending = null; marks(); });
  list?.addEventListener('click', e => {
    const r = e.target.closest('[data-rel]');
    if (r) { relPending = r.dataset.rel; const t = fxdToday(); cal.fxSet(fxdAddDays(t, -Math.max(0, Math.ceil(FXD_REL[relPending][1] / 864e5) - 1)), t); return marks(); }
    const o = e.target.closest('[data-preset]'); if (!o) return;
    relPending = null; const [a, b] = FXD_PRESETS[o.dataset.preset][1](fxdToday()); cal.fxSet(a, b); marks();
  });
  list?.addEventListener('keydown', e => {
    const k = e.key, items = opts(), i = items.indexOf(document.activeElement); if (i < 0) return;
    const n = k === 'ArrowDown' ? i + 1 : k === 'ArrowUp' ? i - 1 : k === 'Home' ? 0 : k === 'End' ? items.length - 1 : null;
    if (n == null) return; e.preventDefault();
    const t = items[(n + items.length) % items.length]; for (const x of items) x.tabIndex = x === t ? 0 : -1; t.focus();
  });
  cancel?.addEventListener('click', () => pop.hidePopover());
  apply?.addEventListener('click', () => {
    if (relPending) {
      const s0 = `now-${relPending}`, changed = from.value !== s0 || to.value !== 'now'; rel = relPending; from.value = s0; to.value = 'now'; show(); pop.hidePopover(); btn.focus();
      if (changed) { from.dispatchEvent(new Event('change', { bubbles: true })); root.dispatchEvent(new CustomEvent('fx-range', { bubbles: true, detail: { start: s0, end: 'now', relative: rel, ...resolveRel(rel) } })); }
      return;
    }
    const { start, end } = cal.fxGet(); if (!start || !end) return;
    const changed = from.value !== start || to.value !== end || rel; rel = null; from.value = start; to.value = end; show(); pop.hidePopover(); btn.focus();
    if (changed) { from.dispatchEvent(new Event('change', { bubbles: true })); root.dispatchEvent(new CustomEvent('fx-range', { bubbles: true, detail: { start, end } })); }
  });
  // Avto yangilash
  if (root.hasAttribute('data-refresh')) {
    const box = document.createElement('label'); box.className = 'fx-daterange__refresh';
    box.innerHTML = `<span class="fx-sr-only">Avto yangilaş</span><select class="fx-select" data-size="sm">${Object.entries(FXD_REFRESH).map(([k, [t]]) => `<option value="${k}">${k === 'off' ? 'Yangilaş: öçiq' : t}</option>`).join('')}</select><span class="fx-daterange__live" aria-live="polite"></span>`;
    btn.after(box);
    const selEl = box.querySelector('select'), live = box.querySelector('.fx-daterange__live'); let timer = 0;
    const tick = () => { if (document.hidden) return; const d = rel ? { relative: rel, ...resolveRel(rel) } : { from: from.value, to: to.value, relative: null }; root.dispatchEvent(new CustomEvent('fx-range-refresh', { bubbles: true, detail: d })); };
    const setR = k => {
      if (!FXD_REFRESH[k]) k = 'off'; selEl.value = k; clearInterval(timer); timer = 0;
      const ms = FXD_REFRESH[k][1]; root.dataset.live = k; if (k === 'off') delete root.dataset.live;
      live.textContent = ms ? `Jonli · ${FXD_REFRESH[k][0]}` : '';
      if (ms && typeof setInterval === 'function') timer = fxUlanLib.takror(root, tick, ms);
    };
    selEl.addEventListener('change', () => setR(selEl.value));
    root.fxRefresh = setR; setR(root.dataset.refresh || 'off');
  }
  btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
  pop.setAttribute('role', 'dialog'); if (!pop.hasAttribute('aria-label')) pop.setAttribute('aria-label', 'Sana oraligʻini tanlash');
}

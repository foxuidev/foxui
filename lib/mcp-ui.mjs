// MCP Apps (SEP-1865, 2026-01-26): get_component javobida komponentning jonli namunasi — çat içida, sandbox iframe'da.
// Mister Fox şartlari (10.11, Task #1007):
// 1) Orqaga moslik — ui faqat mijoz initialize'da «io.modelcontextprotocol/ui» kengaytmasini aytganda qöşiladi
//    (tools/list'da _meta.ui, natijada structuredContent); aks holda javoblar bayt-bayt avvalgidek.
// 2) Pro — kalitsiz (ctx.pro yöq) sörovda Pro komponentning na HTML'i, na CSS'i iframe'ga tuşadi: faqat nomi va «Pro» belgisi.
//    Tekşiruv şu yerda, serverda; view hech narsa hal qilmaydi.
// 3) Iframe — CSP default-src 'none'; skript faqat xeşi bilan (inline on*-atributlar işlamaydi), tarmoq, forma, base yöq;
//    havola va forma bosilsa — preventDefault (yuqoriga ötiş yöq). Resurs _meta.ui.csp — böş domenlar.
// 4) Hajm — bitta namuna (HTML + CSS) ≤ 100 KB: faqat misolda işlatilgan komponentlar CSS'i va ular tilga olgan tokenlar.
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { DIST, readJson, registryItem, pkgVersion, tanlovKalit, variantBepulFayl, variantProIndex } from './project.mjs';
import { loadDist, collect, bundle, markupText } from './subset.mjs';
import { ikonSprite } from './ikon.mjs';
import { variantlar, bepulVariantPasport } from './variant.mjs';

export const UI_EXT = 'io.modelcontextprotocol/ui';
export const UI_MIME = 'text/html;profile=mcp-app';
export const UI_URI = 'ui://foxui/namuna';
export const UI_MAX = 100 * 1024;

/** initialize params'dan: mijoz MCP Apps'ni (bizning MIME bilan) qöllaydimi */
export const uiQollaydi = params => {
  const m = params?.capabilities?.extensions?.[UI_EXT]?.mimeTypes;
  return Array.isArray(m) && m.includes(UI_MIME);
};

let _d = null, _bepul = null;
const dist = () => _d ??= loadDist(DIST);
const bepul = () => _bepul ??= new Set(readJson(join(DIST, 'manifest.json'), {}).bepul || []);
export const proKomponent = name => !bepul().has(name);

// Misol HTML — paketning özidan, lekin baribir tozalanadi. Bu — çuqur himoya, asosiy himoya emas: asosiysi view CSP'si
// (skript faqat xeş bilan, inline on* va javascript: işlamaydi, tarmoq/forma yöq) va bosişda preventDefault (Oqil 10.11).
// Olinadi: skript, uslub, iframe/obyekt, meta/base/link, on*-atributlar (oldida bo'şliq yoki /), srcdoc, formaction,
// javascript:/vbscript:/data: havolalar (HTML entity bilan yozilgani ham).
const ENT = s => s.replace(/&#x([0-9a-f]+);?/gi, (m, h) => String.fromCodePoint(parseInt(h, 16) || 32)).replace(/&#(\d+);?/g, (m, d) => String.fromCodePoint(Number(d) || 32)).replace(/&(colon|tab|newline);/gi, (m, n) => ({ colon: ':', tab: '\t', newline: '\n' })[n.toLowerCase()]);
const xavfliUrl = v => /^(?:javascript|vbscript|data):/i.test(ENT(String(v).replace(/^["']|["']$/g, '')).replace(/[\u0000-\u0020]+/g, ''));
export function tozala(html) {
  return String(html || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|template|noscript|svg:script)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<\/?(script|style|iframe|object|embed|meta|base|link|frame|frameset|applet)\b[^>]*>/gi, '')
    .replace(/[\s/](on[a-z]+|srcdoc|formaction|xlink:href)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, ' ')
    .replace(/([\s/])(href|src|action|poster|background)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, (m, a, k, v) => xavfliUrl(v) ? `${a}${k}="#"` : m);
}

const sprite = html => {
  const ikon = [...new Set([...html.matchAll(/#fx-i-([a-z0-9-]+)/g)].map(m => m[1]))];
  return ikon.length ? ikonSprite(readJson(join(DIST, 'icons.json'), {}), ikon) : '';
};

/** structuredContent.foxui — view uçun; null — komponent yöq */
export function namuna(name, { pro = false, variantPro = pro, tanlov } = {}) {
  const it = registryItem(name);
  if (!it) return null;
  const title = it.title || name;
  const foxui = { name, title, pro: proKomponent(name) };
  if (foxui.pro && !pro) return { foxui: { ...foxui, qulf: true } };
  const misol = tozala(it.meta?.example);
  const html = sprite(misol) + misol;
  const d = dist();
  const mixed = !variantPro && variantProIndex();
  const cssYig = (css, refs = []) => bundle(d, { css, js: [] }, {
    version: pkgVersion(), label: `MCP namuna (${name})`, modes: false, refs,
    ...(mixed ? { componentPath: c => variantBepulFayl(c, 'components', 'css', mixed) } : {}),
  }).css;
  const yigish = (sahnalar, include = [name]) => {
    const { css } = collect(d, sahnalar.map(markupText), { include });
    return pro ? css : css.filter(c => !proKomponent(c));
  };
  const korinishlar = variantlar(mixed && Object.hasOwn(mixed, name) ? bepulVariantPasport(it.meta) : it.meta).flatMap(karta => {
    const { oq, attr, values } = karta;
    const kalit = tanlovKalit(oq, karta);
    const loyiha = tanlov?.find(t => t.atribut === kalit)?.qiymat;
    const tanlangan = values.find(v => v.value === loyiha)?.value ?? values.find(v => v.value === karta.default)?.value ?? values[0].value;
    return values.map(v => ({ oq, attr, kalit, ...v, ...(v.qulf ? {} : { html: tozala(v.html) }), tanlangan: v.value === tanlangan }));
  });
  if (korinishlar.length) {
    const sahnalar = korinishlar.flatMap(v => v.html ? [v.html] : []);
    const sahnaHtml = sahnalar.join('');
    const ikonlar = sprite(sahnaHtml);
    const css = cssYig(yigish([html, ...sahnalar], [name, 'segment', 'button']), sahnalar);
    if (Buffer.byteLength(css + html + ikonlar + sahnaHtml) <= UI_MAX)
      return { foxui: { ...foxui, html, css, variantlar: korinishlar, ...(ikonlar ? { ikonlar } : {}) } };
  }
  let css = cssYig(yigish([html]));
  if (Buffer.byteLength(css + html) > UI_MAX) css = cssYig([name]);
  if (Buffer.byteLength(css + html) > UI_MAX) return { foxui: { ...foxui, katta: true } };
  return { foxui: { ...foxui, html, css } };
}

// ---- view (iframe içidagi sahifa) ----
const SKRIPT = `(() => {
  let n = 0; const kut = new Map(), root = document.documentElement, box = document.getElementById('fx-namuna'), st = document.getElementById('fx-namuna-css'), bosh = document.getElementById('fx-namuna-bosh');
  const yubor = m => parent.postMessage(m, '*');
  const sora = (method, params) => new Promise(r => { const id = ++n; kut.set(id, r); yubor({ jsonrpc: '2.0', id, method, params }); });
  const xabar = (method, params = {}) => yubor({ jsonrpc: '2.0', method, params });
  const tema = t => { if (t === 'dark' || t === 'light') root.setAttribute('data-fx-scheme', t); };
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e; };
  const tugma = (c, s) => Object.assign(el('button', c, s), { type: 'button' });
  const karta = (nom, variantlar) => {
    const { kalit } = variantlar[0];
    const segment = el('div', 'fx-segment');
    segment.dataset.size = 'sm';
    segment.setAttribute('role', 'group');
    segment.setAttribute('aria-label', 'Körinişlar · ' + kalit);
    const sahna = el('div', 'namuna-sahna'), farq = el('p', 'izoh'), ai = el('p', 'izoh');
    farq.setAttribute('aria-live', 'polite');
    const kod = el('code'), copy = tugma('fx-btn', 'Copy');
    copy.dataset.size = 'sm';
    copy.dataset.variant = 'ghost';
    copy.addEventListener('click', async () => {
      const buyruq = kod.textContent;
      try { await navigator.clipboard.writeText(buyruq); }
      catch {
        if (!kod.isConnected || kod.textContent !== buyruq) return;
        const belgi = getSelection(); if (!belgi) return;
        const oraliq = document.createRange();
        oraliq.selectNodeContents(kod);
        belgi.removeAllRanges(); belgi.addRange(oraliq);
      }
    });
    const tugmalar = variantlar.map((v, i) => {
      const b = tugma('fx-segment__item', v.nom + (v.pro ? ' · Pro' : ''));
      b.addEventListener('click', () => tanla(i));
      b.addEventListener('keydown', e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const yon = e.key === 'ArrowLeft' ? -1 : 1;
        const keyingi = (i + yon + tugmalar.length) % tugmalar.length;
        tanla(keyingi); tugmalar[keyingi].focus();
      });
      return b;
    });
    const tanla = i => {
      const v = variantlar[i];
      tugmalar.forEach((b, j) => { b.setAttribute('aria-pressed', String(j === i)); b.tabIndex = j === i ? 0 : -1; });
      if (v.qulf) sahna.textContent = 'Pro — namuna va körsatma litsenziya bilan oçiladi.';
      else sahna.innerHTML = v.html;
      farq.textContent = v.farq;
      ai.textContent = v.ai || '';
      buyruq.hidden = !!v.qulf;
      kod.textContent = v.qulf ? '' : 'npx foxui tanla ' + nom + ' ' + kalit + '=' + v.value;
    };
    const tanlangan = variantlar.findIndex(v => v.tanlangan);
    segment.append(...tugmalar);
    const buyruq = el('div', 'namuna-buyruq'); buyruq.append(kod, copy);
    tanla(Math.max(0, tanlangan));
    const bolim = el('section', 'namuna-karta'); bolim.append(segment, sahna, farq, ai, buyruq);
    return bolim;
  };
  const chiz = sc => {
    const f = sc && sc.foxui; if (!f || typeof f.name !== 'string') return;
    bosh.replaceChildren(el('b', '', f.title || f.name), el('code', '', f.name));
    if (f.pro) bosh.append(el('span', 'pro', 'Pro'));
    if (f.qulf || f.katta) { st.textContent = ''; box.replaceChildren(el('p', 'izoh', f.qulf ? 'Pro komponent — namuna va kod litsenziya kaliti bilan körinadi: foxui.dev/narxlar' : 'Namuna katta — foxui.dev/design-system/' + f.name + '/ sahifasida körinadi.')); return; }
    st.textContent = String(f.css || '');
    if (!f.variantlar?.length) { box.innerHTML = String(f.html || ''); return; }
    const oqlar = new Map();
    for (const v of f.variantlar) {
      if (!oqlar.has(v.oq)) oqlar.set(v.oq, []);
      oqlar.get(v.oq).push(v);
    }
    box.innerHTML = String(f.ikonlar || '');
    box.append(...Array.from(oqlar.values(), variantlar => karta(f.name, variantlar)));
  };
  addEventListener('message', e => {
    if (e.source !== parent) return; const m = e.data; if (!m || m.jsonrpc !== '2.0') return;
    if (m.id != null && !m.method) { const r = kut.get(m.id); if (r) { kut.delete(m.id); r(m.result || {}); } return; }
    if (m.method === 'ui/notifications/tool-result') chiz(m.params && m.params.structuredContent);
    else if (m.method === 'ui/notifications/host-context-changed') tema(m.params && m.params.theme);
    else if (m.id != null && (m.method === 'ping' || m.method === 'ui/resource-teardown')) yubor({ jsonrpc: '2.0', id: m.id, result: {} });
  });
  box.addEventListener('click', e => { if (e.target.closest?.('a, area')) e.preventDefault(); }, true);
  box.addEventListener('submit', e => e.preventDefault(), true);
  new ResizeObserver(() => xabar('ui/notifications/size-changed', { width: Math.ceil(root.scrollWidth), height: Math.ceil(document.body.getBoundingClientRect().height) })).observe(document.body);
  sora('ui/initialize', { protocolVersion: '2026-01-26', clientInfo: { name: 'foxui-namuna', version: '__V__' }, appCapabilities: { availableDisplayModes: ['inline'] } })
    .then(r => { tema(r.hostContext && r.hostContext.theme); xabar('ui/notifications/initialized', {}); });
})();`;

let _view = null;
export function viewHtml() {
  if (_view) return _view;
  const js = SKRIPT.replace('__V__', pkgVersion());
  const h = createHash('sha256').update(js).digest('base64');
  const csp = `default-src 'none'; script-src 'sha256-${h}'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; connect-src 'none'; media-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'`;
  return _view = `<!doctype html>
<html lang="uz" data-fx-scheme="light">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>FoxUI namuna</title>
<style>
body { margin: 0; padding: 16px; background: var(--fx-bg-page, Canvas); color: var(--fx-text-primary, CanvasText); font-family: system-ui, sans-serif; }
#fx-namuna-bosh { display: flex; gap: 8px; align-items: center; margin-bottom: 12px; font-size: 13px; }
#fx-namuna-bosh code { opacity: .7; }
#fx-namuna-bosh .pro { padding: 0 8px; border-radius: 9999px; background: #1f2937; color: #fff; font-size: 12px; line-height: 20px; }
.izoh { margin: 0; font-size: 14px; opacity: .8; }
.namuna-karta { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: start; gap: var(--fx-space-3); }
.namuna-karta + .namuna-karta { margin-block-start: var(--fx-space-5); }
.namuna-sahna { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; justify-self: stretch; gap: var(--fx-space-3); padding: var(--fx-space-4); background: var(--fx-bg-muted); border-radius: var(--fx-radius-control); }
.namuna-buyruq { display: flex; flex-wrap: wrap; align-items: center; gap: var(--fx-space-2); }
.namuna-buyruq code { user-select: text; overflow-wrap: anywhere; }
</style>
<style id="fx-namuna-css"></style>
</head>
<body>
<div id="fx-namuna-bosh"></div>
<div id="fx-namuna"></div>
<script>${js}</script>
</body>
</html>
`;
}

export const uiResurs = () => ({ uri: UI_URI, name: 'foxui_namuna', description: 'FoxUI komponentining jonli namunasi (get_component)', mimeType: UI_MIME });
export const uiOqish = () => ({ contents: [{ uri: UI_URI, mimeType: UI_MIME, text: viewHtml(), _meta: { ui: { csp: { connectDomains: [], resourceDomains: [], frameDomains: [], baseUriDomains: [] }, prefersBorder: true } } }] });

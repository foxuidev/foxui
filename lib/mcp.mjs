// FoxUI MCP server (stdio, JSON-RPC 2.0, qatorma-qator). Bog'liqliksiz.
// MVP: mahalliy ishlaydi va paket ichidagi ma'lumotni beradi; kalit (FOXUI_TOKEN) va masofaviy API — keyingi bosqich
// (TZ, tadqiqot: 2025-11-25 spetsifikatsiyasi — stdio server kalitni muhitdan oladi).
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { pkgVersion, registryIndex, registryItem, changelog, tokenNames, readJson, DIST, tanlovYozuvlar, variantProIndex, variantBepulFayl, litsenziyaliVariantlar } from './project.mjs';
import { checkCss, checkUzText, checkHtml } from './guard.mjs';
import { asciiLotin } from './slug.mjs';
import { uiQollaydi, UI_URI, uiResurs, uiOqish, namuna, proKomponent } from './mcp-ui.mjs';
import { variantlar } from './variant.mjs';

const SUPPORTED = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };

// Tejamkor javoblar (Task #785, Mister Fox 31.10: list_components ~46K token edi — agent har qadamda qayta öqiydi, hamkorlar $ töladi):
// kiriş nuqtasi — search_components (5 ta mos komponent, 1–2 qator); to'liq ma'lumot — faqat get_component (standart qisqa, qism= bilan qolgani).
// Aktiv | Taklif | Arxiv (Ustoz 22.11: «aktiv uçun mcp işlaydi, takliflar uçun emas»): MCP faqat status «stable» (Aktiv) komponentni ködiradi va beradi;
// beta/experimental — Taklif, deprecated — Arxiv: saytda körinadi, MCP'da yöq. Aktivga ötkaziş — pasportda status + tasdiq (Ustoz yoki Fable körigi).
const aktivmi = m => m?.status === 'stable';
let _kat = null;
const katalog = () => _kat ??= registryIndex().items.filter(i => aktivmi(registryItem(i.name)?.meta)).map(i => {
  const m = registryItem(i.name)?.meta || {};
  return { name: i.name, title: i.title, category: m.category || 'boshqa', description: i.description || '', when: (m.whenToUse || []).join(' '), not: (m.whenNotToUse || []).map(x => x.text).join(' ') };
});
const katalogRuxsat = ctx => ctx?.pro === true ? katalog() : katalog().filter(k => !proKomponent(k.name));
const birJumla = (s, n = 160) => { const t = String(s || '').split(/(?<=[.!?])\s|\n/)[0].trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const norm = s => asciiLotin(String(s || '')).toLowerCase();
// sinonimlar: agent ko'pincha inglizça yoki boşqa söz bilan so'raydi — komponent nomiga yönaltiradi (nom mosligi — eng katta ball)
const SINONIM = {
  modal: ['dialog'], oyna: ['dialog', 'sheet'], popup: ['popover', 'dialog'], dropdown: ['select', 'menu', 'combobox'], ochiladigan: ['select', 'menu', 'combobox'],
  tanlov: ['select', 'combobox', 'radio'], royxat: ['list', 'select'], jadval: ['table'], table: ['table'], filtr: ['filterbar', 'facets'], filter: ['filterbar', 'facets'],
  tugma: ['button'], knopka: ['button'], forma: ['field', 'input'], form: ['field', 'input'], maydon: ['input', 'field'], kiritish: ['input'],
  sana: ['datepicker', 'dateinput', 'calendar'], kalendar: ['calendar', 'datepicker'], yuklash: ['dropzone', 'file'], upload: ['dropzone', 'file'], fayl: ['file', 'dropzone'],
  menyu: ['menu', 'nav'], tab: ['tabs'], tablar: ['tabs'], bildirish: ['toast', 'alert'], xabar: ['toast', 'alert'], notification: ['toast', 'alert'],
  yonpanel: ['sheet'], drawer: ['sheet'], sidebar: ['nav'], qadam: ['steps'], stepper: ['steps'], sahifalash: ['pagination'], qidiruv: ['search', 'command'],
  grafik: ['chart'], diagramma: ['chart'], yuklanish: ['loading', 'spinner', 'skeleton'], progress: ['progress'], belgi: ['badge'], karta: ['card'],
  checkbox: ['check'], radio: ['check'], switch: ['check'], toggle: ['check', 'segment'], slider: ['slider'], tooltip: ['tooltip'], maslahat: ['tooltip'],
};
// Loyiha tanlovi (Mister Fox 27.11 şarti): faqat stdio sessiyada (ctx.loyiha — loyiha papkasi; masofaviy server fayl öqimaydi), faqat söralgan
// komponentniki, faqat yaroqli yozuvlar (yetimni FX-TANLOV-01 ushlaydi), ai matni ≤ 200 belgi. Boşqa komponentlar tanlovi javobga kirmaydi.
const qirq = (s, n = 200) => { const t = String(s || ''); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const loyihaTanlovi = (ctx, name) => {
  if (!ctx?.loyiha) return null;
  let t; try { t = readJson(join(ctx.loyiha, 'foxui.json'), null)?.tanlov; } catch { return null; }
  if (!t || typeof t !== 'object' || !Object.hasOwn(t, name)) return null; // Object.hasOwn — «__proto__» prototipga tuşmasin (Oqil 27.11)
  const y = tanlovYozuvlar({ [name]: t[name] }).filter(x => x.ok && !x.pro && (!x.variantPro || ctx.variantPro === true)).map(x => ({ atribut: x.kalit, qiymat: x.qiymat, ...(x.ai ? { ai: qirq(x.ai) } : {}) }));
  return y.length ? y : null;
};
const QISMLAR = ['anatomiya', 'variantlar', 'holatlar', 'a11y', 'css', 'misollar', 'tarix', 'hammasi'];

export const TOOLS = [
  {
    name: 'search_components',
    description: "ASOSIY KIRIŞ NUQTASI. Vazifaga mos FoxUI komponentlarini topadi («sana tanlaş», «jadval filtr», «modal oyna»): eng mos 5 tasi, har biri 1–2 qator. Tartib: search_components → get_component → validate_snippet.",
    inputSchema: { type: 'object', properties: { query: { type: 'string', description: "nima kerak — özbekça yoki inglizça, masalan: sana tanlaş" }, limit: { type: 'number', description: '1–10, standart 5' } }, required: ['query'] },
    run: ({ query, limit = 5 } = {}, ctx = {}) => {
      const sozlar = norm(query).split(/[^a-z0-9]+/).filter(w => w.length >= 2), sin = new Set(sozlar.flatMap(w => SINONIM[w] || SINONIM[w.replace(/(lar|ni|da|ga|ning|sh)$/, '')] || [])), ildiz = w => w.slice(0, Math.max(3, Math.min(w.length, w.length > 5 ? w.length - 2 : w.length)));
      if (!sozlar.length) throw new Error("query böş — nima kerakligini yozing, masalan: «sana tanlaş»");
      const natija = katalogRuxsat(ctx).map(k => {
        const f = { name: norm(k.name).replace(/-/g, ''), title: norm(k.title), when: norm(k.when), desc: norm(k.description) };
        let ball = sin.has(k.name) ? 10 : 0;
        for (const w of sozlar) { const r = ildiz(w); if (f.name.includes(w.replace(/-/g, ''))) ball += 8; if (f.title.includes(r)) ball += 5; if (f.when.includes(r)) ball += 3; if (f.desc.includes(r)) ball += 1; }
        return { k, ball };
      }).filter(x => x.ball > 0).sort((a, b) => b.ball - a.ball || a.k.name.length - b.k.name.length).slice(0, Math.max(1, Math.min(10, Math.floor(+limit) || 5)));
      return { query, natija: natija.map(({ k }) => ({ name: k.name, title: k.title, category: k.category, vazifa: birJumla(k.when || k.description) })), keyingi: natija.length ? 'get_component(name) — qisqa pasport va misol' : "Topilmadi — boşqa söz bilan qidiring yoki list_components" };
    },
  },
  {
    name: 'list_components',
    description: "Hamma komponent nomlari toifalar böyiça (nom — sarlavha). Qidirişga search_components qulayroq; to'liq ma'lumot — get_component.",
    inputSchema: { type: 'object', properties: {} },
    run: (_args = {}, ctx = {}) => {
      const g = {}, r = katalogRuxsat(ctx);
      for (const k of r) (g[k.category] ??= []).push(`${k.name} — ${k.title}`);
      return { jami: r.length, toifalar: g, keyingi: 'search_components(query) yoki get_component(name)' };
    },
  },
  {
    name: 'get_component',
    description: "Komponent pasporti. Standart — qisqa: qaçon işlatiladi va işlatilmaydi (örniga nima), atributlar, asosiy misol. Qolgani qism= bilan: anatomiya, variantlar, holatlar, a11y, css, misollar, tarix, hammasi. Yozgandan keyin — validate_snippet.",
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'masalan: button' }, qism: { type: 'string', enum: QISMLAR, description: "ixtiyoriy: kerakli qism" } }, required: ['name'] },
    run: ({ name, qism } = {}, ctx = {}) => {
      let it = registryItem(name);
      // bepul paketda (Qaror #45) Pro komponent kodi yöq — dist/pro.json'da faqat nomi: «yöq» emas, «Pro» deyiladi
      if (!it) throw new Error(readJson(join(DIST, 'pro.json'), { components: [] }).components?.includes?.(name) ? `«${name}» — Pro komponent: kodi bepul paketda yöq, MCP Pro (kalit bilan) beradi. https://foxui.dev/narxlar/` : `«${name}» yöq. search_components bilan qidiring.`);
      const mixed = variantProIndex();
      const variantPro = ctx.variantPro ?? ctx.pro === true;
      if (!variantPro && Object.hasOwn(mixed, name)) it = readJson(join(DIST, variantBepulFayl(name, 'registry', 'json', mixed)));
      const m = it.meta;
      if (!aktivmi(m)) throw new Error(`«${name}» — ${m.status === 'deprecated' ? 'Arxiv' : 'Taklif (hali tasdiqlanmagan)'}: MCP faqat Aktiv komponentlarni beradi. Örniga search_components bilan Aktiv komponent toping.`);
      if (proKomponent(name) && ctx.pro !== true) {
        const msg = `«${name}» — Pro komponent: kodi bepul tarifda yöq, MCP Pro bilan oçiladi. https://foxui.dev/narxlar/`;
        if (qism) throw new Error(msg);
        return { name, title: it.title, pro: true, qulf: true, xabar: msg };
      }
      if (qism && !QISMLAR.includes(qism)) throw new Error(`qism: ${QISMLAR.join(' | ')}`);
      if (qism === 'hammasi') { const { version, status, example, dont, a11y, ...passport } = m; return { name, title: it.title, description: it.description, version, status, example_html: example, dont, a11y, ...passport, css: it.files[0].content }; }
      if (qism === 'anatomiya') return { name, anatomy: m.anatomy || [] };
      const tanlov = loyihaTanlovi({ ...ctx, variantPro }, name);
      if (qism === 'variantlar') return { name, ...(tanlov ? { tanlov } : {}), options: m.options || {} };
      if (qism === 'holatlar') return { name, states: m.states || [] };
      if (qism === 'a11y') return { name, a11y: m.a11y, accessibility: m.accessibility, dont: m.dont };
      if (qism === 'css') return { name, css: it.files[0].content };
      if (qism === 'misollar') return { name, example_html: m.example };
      if (qism === 'tarix') return { name, since: m.since, updated: m.updated, changes: m.changes };
      const misol = String(m.example || '').split(/\n\s*\n|\n<!--/)[0];
      const proVariants = Object.hasOwn(mixed, name) ? variantlar(m).flatMap(o => o.values
        .filter(v => v.pro).map(v => ({ oq: o.oq, attr: o.attr, ...v }))) : [];
      return {
        name, ...(tanlov ? { tanlov } : {}), title: it.title, category: m.category, description: birJumla(it.description, 400),
        qachon: m.whenToUse || [], qachon_emas: (m.whenNotToUse || []).map(x => `${x.text} → ${x.use}`),
        atributlar: Object.fromEntries(Object.values(m.options || {}).map(o => [o.attr, (o.values || []).map(v => v.value)])),
        ...(proVariants.length ? { pro_variantlar: proVariants } : {}),
        misol: misol.length > 2400 ? `${misol.slice(0, 2400)}…` : misol,
        usage: 'CSS paketda bor (@import "foxuidev"). Qolgan ma\'lumot: get_component(name, qism: anatomiya | variantlar | holatlar | a11y | css | misollar | tarix | hammasi).',
      };
    },
  },
  {
    name: 'get_tokens',
    description: "Dizayn tokenlari (CSS özgaruvçilari). filter'siz — guruhlar röyxati (qisqa); filter bilan (masalan: radius, text, space, bg) — nomlar va qiymatlar. Rang, yoy, oraliq, soya uçun faqat şu nomlarni işlating.",
    inputSchema: { type: 'object', properties: { filter: { type: 'string', description: 'nom bölagi, masalan: radius, text, space' } } },
    run: ({ filter = '' } = {}) => {
      const t = readJson(join(DIST, 'tokens.json'));
      if (!String(filter).trim()) {
        const g = {};
        for (const k of [...Object.keys(t.base), ...Object.keys(t.derived)]) { const n = k.replace(/^--fx-/, '').split('-')[0]; (g[n] ??= []).push(k); }
        return { guruhlar: Object.fromEntries(Object.entries(g).map(([n, l]) => [n, { soni: l.length, misol: l.slice(0, 3) }])), oqlar: Object.fromEntries(Object.entries(t.modifiers).map(([m, v]) => [m, v.attribute])), keyingi: "get_tokens(filter: '<guruh>') — masalan filter: 'radius'" };
      }
      const pick = o => Object.fromEntries(Object.entries(o).filter(([k]) => k.includes(filter)));
      return { base: pick(t.base), derived: pick(t.derived), modifiers: Object.fromEntries(Object.entries(t.modifiers).map(([m, v]) => [m, { attribute: v.attribute, default: v.default, contexts: Object.fromEntries(Object.entries(v.contexts).map(([c, o]) => [c, pick(o)])) }])) };
    },
  },
  {
    name: 'get_rules',
    description: 'Dizayn tizimi qoidalari (id, qoida, örniga nima, sabab). Kod yozişdan oldin öqing.',
    inputSchema: { type: 'object', properties: {} },
    run: () => readJson(join(DIST, 'rules.json')),
  },
  {
    name: 'get_personality',
    description: 'Xarakter tugmasi: butun tizim şaklini (Yumşoq / Örta / Qattiq), ziçlik va Light/Dark rejimini qanday almaştiriş.',
    inputSchema: { type: 'object', properties: {} },
    run: () => {
      const t = readJson(join(DIST, 'tokens.json'));
      return {
        how: 'Atributni <html> yoki istalgan blokka qöying; içidagi hamma komponent özgaradi. Qiymatni qölda border-radius bilan yozmang.',
        axes: Object.fromEntries(Object.entries(t.modifiers).map(([m, v]) => [m, { attribute: v.attribute, default: v.default, values: Object.keys(v.contexts) }])),
        example: '<html data-fx-personality="soft" data-fx-theme="ocean" data-fx-font="inter" data-fx-scheme="dark">',
        note: 'personality — uslub (hard: Fluent kabi, medium: Untitled kabi, soft: yoysimon HeroUI kabi, round: tugma/maydon töliq aylana). edge — çegara (auto | line | shadow). theme — rang kutubxonasi (brendga eng yaqinini tanlang). font — sarlavha şrifti, body — matn şrifti (etalonlar); ölçamlar saqlanadi. Hammasi <html> da.',
      };
    },
  },
  {
    name: 'check_updates',
    description: 'Loyihadagi FoxUI versiyasidan keyingi özgarişlar. Loyihaning foxui.json → version qiymatini bering.',
    inputSchema: { type: 'object', properties: { current_version: { type: 'string' }, components: { type: 'array', items: { type: 'string' }, description: 'loyiha işlatayotgan komponentlar (ixtiyoriy)' } }, required: ['current_version'] },
    run: ({ current_version, components = [] }) => {
      const latest = pkgVersion();
      const newer = changelog().filter(e => cmp(e.version, current_version) > 0).map(e => ({ ...e, items: e.items.map(i => ({ ...i, affects_you: !!(i.component && components.includes(i.component)) })) }));
      return { current_version, latest, update_available: cmp(latest, current_version) > 0, changes: newer, command: 'npx foxuidev update' };
    },
  },
  {
    name: 'validate_snippet',
    description: 'Yozgan CSS, HTML (masalan, yalanğoç <select>) va ixtiyoriy özbekça matnni qoidalarga tekşiradi. Böş röyxat = toza. Xato bölsa — «fix» böyiça tuzating va qayta tekşiring.',
    inputSchema: { type: 'object', properties: { css: { type: 'string' }, html: { type: 'string' }, uz_text: { type: 'string' } } },
    run: ({ css = '', html = '', uz_text = '' } = {}) => {
      const rules = readJson(join(DIST, 'rules.json'));
      const findings = [...(css ? checkCss(css, { file: 'snippet.css', tokens: tokenNames(), rules }) : []), ...(uz_text ? checkUzText(uz_text, { file: 'text', rules }) : []), ...(html ? checkHtml(html, { file: 'snippet.html', rules }) : [])];
      return { ok: !findings.some(f => !f.ogoh), findings }; // ogohlantirish (ogoh) — ok’ni buzmaydi
    },
  },
];

// ctx — sessiya holati: { ui } (mijoz MCP Apps'ni aytgan — initialize'da öziga yoziladi), { pro } (litsenziya: Pro namunalari — faqat true bölsa).
// ctx'siz çaqiriş — eskiça (ui yöq, Pro yopiq).
export function handle(msg, ctx = {}) {
  const { id, method, params = {} } = msg;
  const reply = result => ({ jsonrpc: '2.0', id, result });
  const fail = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
  switch (method) {
    case 'initialize':
      ctx.ui = uiQollaydi(params);
      return reply({
        protocolVersion: SUPPORTED.includes(params.protocolVersion) ? params.protocolVersion : SUPPORTED[0],
        capabilities: { tools: { listChanged: false }, ...(ctx.ui ? { resources: {} } : {}) },
        serverInfo: { name: 'foxui', version: pkgVersion() },
        instructions: 'FoxUI dizayn tizimi. Tartib: search_components (vazifaga mos komponent) → get_component (qisqa pasport; qolgani qism= bilan) → kod → validate_snippet. Qoidalar — get_rules. Rang, yoy, oraliqni öylab topmang — faqat get_tokens nomlari (filter bilan).',
      });
    case 'ping': return reply({});
    case 'tools/list': return reply({ tools: TOOLS.map(({ run, ...t }) => ctx.ui && t.name === 'get_component' ? { ...t, _meta: { ui: { resourceUri: UI_URI } } } : t) });
    // MCP Apps resursi (faqat ui kelişilgan bölsa röyxatda; öqiş — har doim, boşqa resurs yöq)
    case 'resources/list': if (!ctx.ui) break; return reply({ resources: [uiResurs()] });
    case 'resources/read': return params.uri === UI_URI ? reply(uiOqish()) : fail(-32002, `Resurs topilmadi: ${params.uri}`);
    case 'tools/call': {
      const tool = TOOLS.find(t => t.name === params.name);
      if (!tool) return fail(-32602, `Noma'lum vosita: ${params.name}`);
      try {
        const natija = tool.run(params.arguments || {}, ctx);
        const content = [{ type: 'text', text: JSON.stringify(natija, null, 2) }];
        // jonli namuna — faqat ui mijozga, faqat asosiy (qism'siz) javobda; content (model uçun) özgarmaydi
        const sc = ctx.ui && tool.name === 'get_component' && !params.arguments?.qism ? namuna(natija.name, { pro: ctx.pro === true, variantPro: ctx.variantPro ?? ctx.pro === true, tanlov: natija.tanlov }) : null;
        return reply(sc ? { content, structuredContent: sc } : { content });
      } catch (e) {
        return reply({ content: [{ type: 'text', text: e.message }], isError: true });
      }
    }
  }
  switch (method) {
    default:
      if (id === undefined) return null; // bildirishnoma (masalan notifications/initialized) — javob yo'q
      return fail(-32601, `Usul yöq: ${method}`);
  }
}

export function serve() {
  // stdio — bitta sessiya. Pro namunalari: FOXUI_TOKEN berilgan bölsa (kalit tekşiruvi masofaviy serverda — server/mcp.mjs)
  const ctx = { pro: !!process.env.FOXUI_TOKEN, variantPro: false, loyiha: process.cwd() };
  const rl = createInterface({ input: process.stdin });
  rl.on('line', async line => {
    if (!line.trim()) return;
    let msg;
    try { msg = JSON.parse(line); } catch { process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }) + '\n'); return; }
    const name = msg?.params?.arguments?.name;
    let active = ctx;
    if (ctx.pro && msg?.params?.name === 'get_component' && Object.hasOwn(variantProIndex(), name)) {
      const options = await litsenziyaliVariantlar(name);
      const allowed = Object.values(options || {}).some(o => o.values?.some(v => v.pro === true && !v.qulf && v.ai));
      active = { ...ctx, variantPro: allowed };
    }
    const out = handle(msg, active);
    if (out) process.stdout.write(JSON.stringify(out) + '\n');
  });
}

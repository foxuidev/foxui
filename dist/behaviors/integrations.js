// Integratsiyalar katalogi (4.189): <section class="fx-integrations" data-fx-integrations> — toifa chip'lari [data-integrations-filter="tolov"]
// (aria-pressed, "all" — hammasi), qidiruv input[data-integrations-search], kartalar .fx-integrations__item[data-id][data-category]
// [data-state="connected|disconnected|pending|error"], ichida .fx-integrations__status (fx-status) va tugma [data-integrations="toggle"].
// Ulash: holat «pending» + bekor qilinadigan hodisa «fx-integrations-connect» {id, done(ok, xato matni)}; ilova preventDefault qilsa —
// natijani done() bilan qaytaradi (OAuth oynasi va h.k.), aks holda darhol «Ulangan». Uzish — fxConfirm bilan tasdiq, hodisa «fx-integrations-disconnect».
// Soni [data-integrations-count] («3 ta ulangan»), boʻsh natija .fx-integrations__empty, oʻzgarishlar jonli hududda aytiladi.
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
export function integrations(root) {
  const items = () => [...root.querySelectorAll('.fx-integrations__item')];
  const chips = [...root.querySelectorAll('[data-integrations-filter]')];
  const search = root.querySelector('[data-integrations-search]'), empty = root.querySelector('.fx-integrations__empty');
  const counts = root.querySelectorAll('[data-integrations-count]');
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const live = document.createElement('span'); live.className = 'fx-sr-only'; live.setAttribute('aria-live', 'polite'); root.append(live);
  const say = t => { live.textContent = ''; requestAnimationFrame(() => { live.textContent = t; }); };
  const L = { connected: ['success', 'Ulangan', 'Uziş'], disconnected: ['neutral', 'Ulanmagan', 'Ulaş'], pending: ['pending', 'Ulanmoqda…', 'Ulanmoqda…'], error: ['error', 'Xato', 'Qayta ulaş'] };
  const nameOf = it => it.querySelector('.fx-integrations__name')?.textContent.trim() || it.dataset.id;
  const paint = (it, state, err) => {
    it.dataset.state = state;
    const [tone, word, act] = L[state] || L.disconnected, st = it.querySelector('.fx-integrations__status'), btn = it.querySelector('[data-integrations="toggle"]');
    if (st) { st.dataset.tone = tone; st.textContent = state === 'error' && err ? `Xato: ${err}` : word; }
    if (btn) {
      btn.textContent = act; btn.disabled = state === 'pending'; btn.setAttribute('aria-busy', String(state === 'pending'));
      btn.dataset.variant = state === 'disconnected' || state === 'error' ? 'primary' : 'secondary';
      btn.setAttribute('aria-label', `${act}: ${nameOf(it)}`);
    }
  };
  const recount = () => { const n = items().filter(i => i.dataset.state === 'connected').length; for (const c of counts) c.textContent = `${n} ta ulangan`; };
  const apply = () => {
    const cat = chips.find(c => c.getAttribute('aria-pressed') === 'true')?.dataset.integrationsFilter || 'all', q = norm(search?.value.trim());
    let shown = 0;
    for (const it of items()) {
      const ok = (cat === 'all' || (cat === 'connected' ? it.dataset.state === 'connected' : it.dataset.category === cat)) && (!q || norm(it.textContent).includes(q));
      it.hidden = !ok; if (ok) shown++;
    }
    if (empty) empty.hidden = shown > 0;
    return shown;
  };
  for (const it of items()) paint(it, it.dataset.state || 'disconnected', it.dataset.error);
  recount(); apply();
  for (const c of chips) c.addEventListener('click', () => {
    for (const o of chips) o.setAttribute('aria-pressed', String(o === c));
    const n = apply(); say(`${c.textContent.replace(/\d+/g, '').trim()}: ${n} ta integratsiya`);
  });
  search?.addEventListener('input', () => { const n = apply(); say(n ? `${n} ta integratsiya topildi` : 'Heç narsa topilmadi'); });
  root.addEventListener('click', async e => {
    const btn = e.target.closest('[data-integrations="toggle"]'); if (!btn || !root.contains(btn)) return;
    const it = btn.closest('.fx-integrations__item'); if (!it || it.dataset.state === 'pending') return;
    const id = it.dataset.id, name = nameOf(it);
    if (it.dataset.state === 'connected') {
      const yes = typeof fxConfirm === 'function' ? await fxConfirm({ title: `${name} uzilsinmi?`, text: 'Ma\'lumot almaşinuvi töxtaydi. Keyin istalgan vaqtda qayta ulaş mumkin.', confirm: 'Uziş', cancel: 'Qoldiriş', tone: 'danger' }) : true;
      if (!yes) return;
      paint(it, 'disconnected'); recount(); apply(); btn.focus();
      root.dispatchEvent(new CustomEvent('fx-integrations-disconnect', { bubbles: true, detail: { id } }));
      say(`${name} uzildi`); return;
    }
    paint(it, 'pending'); say(`${name} ulanmoqda`);
    let settled = false;
    const done = (ok = true, err = '') => {
      if (settled) return; settled = true;
      paint(it, ok ? 'connected' : 'error', err); recount(); apply();
      if (document.activeElement === document.body || !document.activeElement) btn.focus();
      say(ok ? `${name} ulandi` : `${name} ulanmadi${err ? ': ' + err : ''}`);
    };
    const ev = new CustomEvent('fx-integrations-connect', { bubbles: true, cancelable: true, detail: { id, done } });
    if (root.dispatchEvent(ev)) done(true);
  });
}

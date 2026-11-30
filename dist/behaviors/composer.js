// Yozish paneli (composer): avto-oʻsuvchi maydon, mikrofon ↔ yuborish ↔ toʻxtatish, javob/tahrir qatori, @eslatma menyusi, ovoz yozish.
// Enter — yuboradi, Shift+Enter — yangi qator, Esc — javob/tahrirni (yoki yozishni) bekor qiladi, ↑ (maydon boʻsh) — «oxirgi xabarni tahrirlash» hodisasi.
// Ulanish: <form class="fx-composer" data-fx-composer> … <textarea class="fx-composer__input"> <button class="fx-composer__send" type="button">.
// Hodisalar (root'da, bubbles): fx-send {text, reply, edit, voice, seconds} (bekor qilsa boʻladi), fx-stop, fx-record {state: start|cancel, seconds},
// fx-mention {query}, fx-attach {files}, fx-emoji, fx-edit-last, fx-composer-cancel {kind}. Usullar: root.fxContext({kind, author, text, id}) | fxContext(null),
// root.fxSetText(text, {send}), root.fxInsert(text).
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
export function composer(root) {
  const ta = root.querySelector('.fx-composer__input'), send = root.querySelector('.fx-composer__send');
  if (!ta || !send) return;
  const ctx = root.querySelector('.fx-composer__ctx'), menu = root.querySelector('.fx-composer__mention'), timeEl = root.querySelector('.fx-composer__rec-time');
  const file = root.querySelector('input[type="file"]');
  const labels = { mic: send.dataset.labelMic || 'Ovoz yoziş', send: send.dataset.labelSend || 'Yuboriş', stop: send.dataset.labelStop || 'Töxtatiş' };
  const live = document.createElement('span'); live.className = 'fx-sr-only'; live.setAttribute('role', 'status'); root.append(live);
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const emit = (name, detail, cancelable = false) => { const e = new CustomEvent(name, { bubbles: true, cancelable, detail }); root.dispatchEvent(e); return !e.defaultPrevented; };
  let mode = null, secs = 0, tick = 0, mStart = -1, active = -1;

  const grow = () => { if (!CSS.supports('field-sizing', 'content')) { ta.style.blockSize = 'auto'; ta.style.blockSize = ta.scrollHeight + 'px'; } };
  const sync = () => {
    const has = ta.value.trim() !== '';
    root.toggleAttribute('data-filled', has);
    const key = root.hasAttribute('data-streaming') ? 'stop' : (has || root.hasAttribute('data-recording') || root.dataset.voice === 'off') ? 'send' : 'mic';
    send.setAttribute('aria-label', labels[key]);
  };
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-streaming'] });

  // kontekst qatori
  const setCtx = c => {
    mode = c || null;
    if (!ctx) return;
    ctx.hidden = !c;
    if (!c) { delete ctx.dataset.kind; return; }
    ctx.dataset.kind = c.kind || 'reply';
    const a = ctx.querySelector('.fx-composer__ctx-author'), t = ctx.querySelector('.fx-composer__ctx-text');
    if (a) a.textContent = c.author || ''; if (t) t.textContent = c.text || '';
    if (c.kind === 'edit') { ta.value = c.value ?? c.text ?? ''; ta.setSelectionRange(ta.value.length, ta.value.length); grow(); sync(); }
    ta.focus();
  };
  const cancelCtx = () => { const k = mode?.kind; if (!k) return; if (k === 'edit') ta.value = ''; setCtx(null); grow(); sync(); emit('fx-composer-cancel', { kind: k }); ta.focus(); };
  if (ctx && !ctx.hidden) mode = { kind: ctx.dataset.kind || 'reply', author: ctx.querySelector('.fx-composer__ctx-author')?.textContent || '', text: ctx.querySelector('.fx-composer__ctx-text')?.textContent || '' };
  root.fxContext = setCtx;
  ctx?.querySelector('.fx-composer__ctx-close')?.addEventListener('click', cancelCtx);

  // yuborish
  const doSend = () => {
    const text = ta.value.trim();
    if (!text || root.hasAttribute('data-locked')) return;
    if (!emit('fx-send', { text, reply: mode?.kind === 'reply' ? mode : null, edit: mode?.kind === 'edit' ? mode : null }, true)) return;
    ta.value = ''; setCtx(null); closeMenu(); grow(); sync(); ta.focus();
  };

  // ovoz yozish
  const fmt = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  const endRec = () => { clearInterval(tick); root.removeAttribute('data-recording'); sync(); };
  const startRec = () => {
    if (!emit('fx-record', { state: 'start' }, true)) return;
    secs = 0; if (timeEl) timeEl.textContent = fmt(0);
    root.setAttribute('data-recording', ''); sync(); live.textContent = 'Ovoz yozilmoqda';
    tick = setInterval(() => { // swap-ok: tick içida isConnected — yozuv bekor qilinadi
      // sahifa almaşdi (ClientRouter) — yozuv bekor: uzilgan elementdan hodisa document'ga yetmaydi, şuning uçun document'ga ham (loyiha mikrofonni öçiradi)
      if (!root.isConnected) { const s = secs; endRec(); document.dispatchEvent(new CustomEvent('fx-record', { detail: { state: 'cancel', seconds: s, sabab: 'sahifa' } })); return; }
      secs++; if (timeEl) timeEl.textContent = fmt(secs);
    }, 1000);
  };
  const cancelRec = () => { const s = secs; endRec(); live.textContent = 'Ovoz yoziş bekor qilindi'; emit('fx-record', { state: 'cancel', seconds: s }); send.focus(); };
  root.querySelector('.fx-composer__rec-cancel')?.addEventListener('click', cancelRec);

  send.addEventListener('click', () => {
    if (root.hasAttribute('data-locked')) return;
    if (root.hasAttribute('data-streaming')) emit('fx-stop', {});
    else if (root.hasAttribute('data-recording')) { const s = secs; endRec(); emit('fx-send', { text: '', voice: true, seconds: s }); }
    else if (root.hasAttribute('data-filled')) doSend();
    else if (root.dataset.voice !== 'off') startRec(); // data-voice="off" — faqat matn (izoh, agentga xat): boʻsh maydonda tugma hech narsa qilmaydi
  });
  root.addEventListener('submit', e => { e.preventDefault(); doSend(); });

  // @eslatma menyusi
  const items = () => menu ? [...menu.querySelectorAll('[role="option"]:not([hidden])')] : [];
  const menuOpen = () => !!menu && !menu.hidden;
  function closeMenu() {
    if (!menu || menu.hidden) return;
    menu.hidden = true; mStart = -1; active = -1;
    ta.removeAttribute('role'); ta.removeAttribute('aria-expanded'); ta.removeAttribute('aria-controls'); ta.removeAttribute('aria-activedescendant'); ta.removeAttribute('aria-autocomplete');
  }
  const setActive = i => {
    const v = items(); if (!v.length) return;
    active = (i + v.length) % v.length;
    v.forEach((o, n) => { o.toggleAttribute('data-active', n === active); o.setAttribute('aria-selected', String(n === active)); });
    ta.setAttribute('aria-activedescendant', v[active].id); v[active].scrollIntoView({ block: 'nearest' });
  };
  const openMenu = q => {
    if (!menu) return;
    const nq = norm(q);
    menu.querySelectorAll('[role="option"]').forEach(o => { o.hidden = nq !== '' && !norm(o.textContent).includes(nq); });
    if (!items().length) { closeMenu(); return; }
    if (menu.hidden) {
      menu.hidden = false; ta.setAttribute('role', 'combobox'); ta.setAttribute('aria-expanded', 'true'); ta.setAttribute('aria-autocomplete', 'list');
      if (menu.id) ta.setAttribute('aria-controls', menu.id);
    }
    setActive(0);
  };
  const pick = o => {
    if (!o) return;
    const val = '@' + (o.dataset.value || o.textContent.trim().split(/\s+/)[0]) + ' ', caret = ta.selectionStart;
    ta.value = ta.value.slice(0, mStart) + val + ta.value.slice(caret);
    const pos = mStart + val.length; ta.setSelectionRange(pos, pos);
    closeMenu(); grow(); sync(); emit('fx-mention-pick', { value: o.dataset.value || o.textContent.trim() }); ta.focus();
  };
  menu?.addEventListener('mousedown', e => { const o = e.target.closest('[role="option"]'); if (o) { e.preventDefault(); pick(o); } });

  ta.addEventListener('input', () => {
    grow(); sync();
    const before = ta.value.slice(0, ta.selectionStart), m = /(^|\s)@([^\s@]*)$/.exec(before);
    if (m) { mStart = ta.selectionStart - m[2].length - 1; emit('fx-mention', { query: m[2] }); openMenu(m[2]); } else closeMenu();
  });
  ta.addEventListener('keydown', e => {
    if (menuOpen()) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); return; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(items()[active]); return; }
      if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); doSend(); }
    else if (e.key === 'Escape' && mode) { e.preventDefault(); cancelCtx(); }
    else if (e.key === 'ArrowUp' && ta.value === '' && !mode) emit('fx-edit-last', {}, false);
  });
  ta.addEventListener('blur', () => setTimeout(closeMenu, 0));
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && root.hasAttribute('data-recording')) { e.preventDefault(); cancelRec(); } });
  ta.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length) { e.preventDefault(); emit('fx-attach', { files: f }); } });

  // biriktirish, emoji, tashqi usullar
  root.querySelector('[data-composer-attach]')?.addEventListener('click', () => { if (file) file.click(); else emit('fx-attach', { files: [] }); });
  file?.addEventListener('change', () => { emit('fx-attach', { files: [...file.files] }); file.value = ''; });
  root.querySelector('[data-composer-emoji]')?.addEventListener('click', () => emit('fx-emoji', {}));
  root.fxInsert = text => { const a = ta.selectionStart, b = ta.selectionEnd; ta.value = ta.value.slice(0, a) + text + ta.value.slice(b); ta.setSelectionRange(a + text.length, a + text.length); grow(); sync(); ta.focus(); };
  root.fxSetText = (text, o = {}) => { ta.value = text; grow(); sync(); ta.focus(); if (o.send) doSend(); };

  sync(); grow();
}

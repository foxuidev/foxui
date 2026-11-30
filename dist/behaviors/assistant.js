// AI yordamchi widget'i («Guli saytda»): oʻng pastki burchakda dumaloq tugma → suhbat oynasi. Har sayt faqat sozlama beradi (ota — FoxUI).
// <div class="fx-assistant" data-fx-assistant data-endpoint="https://…" data-site="redfox" data-name="Guli" data-color="coral"
//      [data-lang="uz|ru|en"] [data-greeting="…"] [data-suggestions="Narxlar|Muddat|Portfolio"] [data-handoff-telegram="@…"]
//      [data-handoff-phone="+998…"] [data-greet-delay="8000"] [data-greet="off"] [data-link-hosts="redfox.uz,t.me"] [data-i18n='{"placeholder":"…"}']
//      [data-greeting-ru="…"] [data-suggestions-ru="…"]   ← til boʻyicha matn (<html lang> yoki data-lang; yoʻq boʻlsa — umumiysi)
//      [data-surface="var(--c-bg)"] [data-text="var(--c-text)"]  ← panel foni/matni saytnikidan (yoki CSS: --assistant-surface / --assistant-text)
//      shrift — mustaqil widget'da saytnikidan (meros); boshqasi kerak boʻlsa CSS: --assistant-font
//      [data-okina="‘"]  ← sayt shriftida ʻ (U+02BB) yoʻq boʻlsa: koʻrsatishda shu belgiga almashtiriladi (RedFox — ‘ U+2018)
//      [data-panel-css="/_astro/assistant-panel.x.css"]   ← mustaqil widget: panel CSS manzili (bundler'li saytda), birinchi ochilishda yuklanadi
//      [data-exclude="/admin*,/login*"]>                    ← bu sahifalarda widget chiqmaydi (standart: admin, kabinet, login, checkout)
//   <img class="fx-assistant__mascot" src="…" alt="">   ← ixtiyoriy personaj; yoʻq boʻlsa — tugmada chat ikonkasi, sarlavhada bosh harf
//   yoki data-face="orb" — abstrakt shar (fx-orb, Siri kabi), holatlarga harakat bilan javob beradi
// </div>
// Backend (FoxOS shartnomasi 17.10): POST endpoint {site, session_id, message ≤ 800, page_url} → {reply, suggestions?, handoff?: {telegram?, phone?, reason?}}.
// handoff — byudjet tugagan yoki odam kerak: widget «menejer bilan bogʻlaning» holatini koʻrsatadi. Cookie yoʻq; sessiya — sessionStorage.
// ui?: string — foxui/ai-katalog HTML (09.11): javob ostida blok, oq röyxat bilan tozalanadi; LeadForm vidjet içida → kontakt: {ism, telefon, email, xabar}
// form?: {ism?, telefon?, xato?} (FoxOS 21.10) — Guli kontakt soʻraganda pufak ostida ixcham forma: POST {site, session_id, page_url, kontakt: {ism, telefon}}
// (message yoʻq) → {reply, suggestions, form?}; yana form kelsa — xato maydon ostida, aks holda «✓ Yuborildi» (takror bosilmaydi).
const T = {
  uz: { more: 'Davomi', open: 'Yordamçi bilan suhbat', close: 'Yopiş', online: 'onlayn', placeholder: 'Savolingizni yozing…', send: 'Yuboriş', typing: 'Yozmoqda', note: 'Javobni AI beradi — xato bölişi mumkin.', error: 'Javob kelmadi. Qayta urinib köring.', failed: 'Xatolik yuz berdi — menejerimiz bilan boğlaning:', retry: 'Qayta uriniş', handoff: 'Bu savolga menejerimiz aniqroq javob beradi:', offline: 'Yordamçi hozir işlamayapti. Biz bilan boğlaning:', telegram: 'Telegram\'da yoziş', call: 'Qönğiroq qiliş', greeting: 'Salom! Qanday yordam bera olaman?', you: 'Siz', unread: 'yangi xabar', subtitle: 'Sun\'iy intellekt yordamçisi', thinking: 'Öylayapman', reset: 'Yangi suhbat', copy: 'Nusxa oliş', copied: 'Nusxa olindi', ask: 'Masalan:', kIsm: 'Ismingiz', kTel: 'Telefon', kSend: 'Yuboriş', kSent: 'Yuborildi', kTelErr: 'Telefon raqamini töliq yozing', kIsmErr: 'Ismingizni yozing' },
  ru: { more: 'Ещё', open: 'Чат с помощником', close: 'Закрыть', online: 'онлайн', placeholder: 'Напишите вопрос…', send: 'Отправить', typing: 'Печатает', note: 'Отвечает ИИ — возможны ошибки.', error: 'Ответ не пришёл. Попробуйте ещё раз.', failed: 'Произошла ошибка — свяжитесь с менеджером:', retry: 'Повторить', handoff: 'На этот вопрос точнее ответит наш менеджер:', offline: 'Помощник сейчас недоступен. Свяжитесь с нами:', telegram: 'Написать в Telegram', call: 'Позвонить', greeting: 'Здравствуйте! Чем могу помочь?', you: 'Вы', unread: 'новое сообщение', subtitle: 'ИИ-ассистент', thinking: 'Думаю', reset: 'Новый чат', copy: 'Копировать', copied: 'Скопировано', ask: 'Например:', kIsm: 'Ваше имя', kTel: 'Телефон', kSend: 'Отправить', kSent: 'Отправлено', kTelErr: 'Введите номер полностью', kIsmErr: 'Введите имя' },
  en: { more: 'More', open: 'Çat with assistant', close: 'Close', online: 'online', placeholder: 'Type your question…', send: 'Send', typing: 'Typing', note: 'Answers are AI-generated and may be wrong.', error: 'No reply. Please try again.', failed: 'Something went wrong — please contact our manager:', retry: 'Retry', handoff: 'Our manager will answer this best:', offline: 'The assistant is offline. Contact us:', telegram: 'Write on Telegram', call: 'Call us', greeting: 'Hi! How can I help?', you: 'You', unread: 'new message', subtitle: 'AI assistant', thinking: 'Thinking', reset: 'New çat', copy: 'Copy', copied: 'Copied', ask: 'Try asking:', kIsm: 'Your name', kTel: 'Phone', kSend: 'Send', kSent: 'Sent', kTelErr: 'Enter the full phone number', kIsmErr: 'Enter your name' },
};
const ICON = {
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z" fill="currentColor"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h8M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
// Javob matni: xavfsiz (avval escape), keyin yengil belgilash — **qalin**, havola, «- » roʻyxat, boʻsh qator — xatboshi
// Markdown link [matn](https://…) → <a> (Ustoz 09.11, Fox RX: yalang'oç URL matnda uzun körinadi). Faqat http(s); şu saytdagi — öşa oynada,
// taşqisi — yangi oynada (noopener). Matn esc() dan keyin keladi: href — qayta qoçirilgan, yorliq — allaqaçon xavfsiz. Link içi yana avtomatik link bölmaydi.
// hosts (data-link-hosts="redfox.uz,t.me", Oqil 09.11 — fişing yuzasi): berilsa, yorliq faqat şu host'lar (va subdomenlari) hamda öz saytga link bölib qoladi;
// boşqasi — yalang'oç URL (foydalanuvçi haqiqiy manzilni köradi). Berilmasa — har http(s).
const mdLink = (u, label, hosts) => { let url; try { url = new URL(u.replace(/&amp;/g, '&')); } catch { return null; }
  if (!/^https?:$/.test(url.protocol)) return null;
  const ichki = typeof location !== 'undefined' && url.origin === location.origin;
  if (hosts && !ichki && !hosts.some(h => url.hostname === h || url.hostname.endsWith('.' + h))) return null;
  return `<a href="${esc(url.href)}"${ichki ? '' : ' target="_blank" rel="noopener"'}>${label}</a>`; };
const rich = (s, hosts) => esc(s).split(/\n{2,}/).map(p => {
  const lines = p.split('\n'), li = lines.every(l => /^\s*([-•*]|\d+[.)])\s+/.test(l));
  const inl = x => { const L = [];
    x = x.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s<()]+)\)/g, (m, t, u) => { const a = mdLink(u, t, hosts); if (!a) return m; L.push(a); return `\u0000${L.length - 1}\u0000`; });
    x = x.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(https?:\/\/[^\s<\u0000]+[^\s<.,;:!?)\u0000])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    return x.replace(/\u0000(\d+)\u0000/g, (_, i) => L[i]); };
  return li ? `<ul>${lines.map(l => `<li>${inl(l.replace(/^\s*([-•*]|\d+[.)])\s+/, ''))}</li>`).join('')}</ul>` : `<p>${inl(lines.join('<br>'))}</p>`;
}).join('');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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
export function assistant(root) {
  const d = root.dataset;
  // istisno sahifalar: yulduzcha — prefiks (/admin* → /admin, /admin/…)
  const skip = (d.exclude ?? '/admin*,/kabinet*,/cabinet*,/login*,/checkout*').split(',').map(x => x.trim()).filter(Boolean);
  if (skip.some(x => (x.endsWith('*') ? location.pathname.startsWith(x.slice(0, -1)) : location.pathname === x))) { root.hidden = true; return; }
  const lang = (d.lang || document.documentElement.lang || 'uz').slice(0, 2);
  const L = k => d[k + lang[0].toUpperCase() + lang.slice(1)] ?? d[k];
  const hosts = d.linkHosts ? d.linkHosts.split(',').map(x => x.trim().toLowerCase().replace(/^www\./, '')).filter(Boolean) : null;  // data-greeting-ru → greetingRu
  let custom = {}; try { custom = JSON.parse(d.i18n || '{}'); } catch {}
  const t = { ...(T[lang] || T.uz), ...custom };
  const name = d.name || 'Guli';
  // ʻ → sayt belgisi (faqat koʻrsatishda; yuboriladigan matn oʻzgarmaydi)
  const ok = d.okina ? x => String(x ?? '').replaceAll('ʻ', d.okina) : x => x;
  const store = { get: k => { try { return sessionStorage.getItem(`fx-assistant:${d.site}:${k}`); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(`fx-assistant:${d.site}:${k}`, v); } catch {} } };
  let sid = store.get('sid'); if (!sid) { sid = (crypto.randomUUID?.() || String(Date.now()) + Math.random()).replace(/-/g, ''); store.set('sid', sid); }
  const mascotSrc = root.querySelector('.fx-assistant__mascot');
  // personaj nusxasi: ichki id'lar olib tashlanadi (sahifada takror id boʻlmasin)
  const glyph = () => Object.assign(document.createElement('span'), { className: 'fx-assistant__glyph', innerHTML: ICON.chat });
  const orbFace = () => { const o = Object.assign(document.createElement('span'), { className: 'fx-orb', innerHTML: '<span class="fx-orb__wave"></span>'.repeat(3) }); o.dataset.fxReady = 'orb'; queueMicrotask(() => orb(o)); return o; };
  // yuz (19.10): personaj boʻlmasa standart — ovoz shari (fx-orb); eski chat ikonkasi kerak boʻlsa data-face="icon"
  const useOrb = d.face === 'orb' || (!mascotSrc && d.face !== 'icon');
  const face = () => { if (useOrb) return orbFace(); if (!mascotSrc) return Object.assign(document.createElement('span'), { className: 'fx-assistant__initial', textContent: name[0] }); const c = mascotSrc.cloneNode(true); c.classList.remove('fx-assistant__mascot'); for (const el of [c, ...c.querySelectorAll('[id]')]) el.removeAttribute('id'); return c; };
  // rang: mavzu kategoriyasi (coral, blue …), «light» (och doira) yoki saytning brend rangi (#hex) — ikon rangi yorugʻligiga qarab
  if (/^#[\da-f]{3}([\da-f]{3})?$/i.test(d.color || '')) {
    const h = d.color.length === 4 ? d.color.replace(/\w/g, c => c + c) : d.color, [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
    const lum = 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2;
    root.style.setProperty('--_c', d.color); root.style.setProperty('--_ink', lum > 0.18 ? 'var(--fx-text-on-static-light)' : 'var(--fx-bg-static-light)');
  } else if (d.color) { root.style.setProperty('--_c', d.color === 'light' ? 'var(--fx-bg-static-light)' : `var(--fx-bg-category-${d.color})`);
    // pastel doira ustida yozuv toʻq: «Yuborish» va chat tugmasi ham launcher bilan bir xil siyohda (oq yozuv pastelda oʻqilmaydi)
    root.style.setProperty('--_ink', d.color === 'light' ? 'var(--fx-text-on-static-light)' : 'var(--fx-text-on-category)'); }
  // panel foni va matni saytnikidan (qorongʻi saytda panel sayt fonida): data-surface / data-text — rang yoki var(--sayt-tokeni)
  if (d.surface) root.style.setProperty('--assistant-surface', d.surface);
  if (d.text) root.style.setProperty('--assistant-text', d.text);

  // tugma
  const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-assistant__launcher' });
  btn.setAttribute('aria-label', t.open); btn.setAttribute('aria-expanded', 'false');
  const face1 = mascotSrc || useOrb ? face() : glyph(); face1.classList.add('fx-assistant__face'); btn.append(face1);
  // nosemgrep: typescript.react.security.audit.react-unsanitized-method.react-unsanitized-method — ICON.x — oʻzimizning doimiy SVG, matn esc() dan oʻtgan
  btn.insertAdjacentHTML('beforeend', `<span class="fx-assistant__icon">${ICON.x}</span><span class="fx-assistant__badge" hidden aria-label="${esc(t.unread)}"></span>`);
  // salom pufakchasi
  const greet = Object.assign(document.createElement('div'), { className: 'fx-assistant__greet', hidden: true });
  greet.innerHTML = `<span></span><button type="button" class="fx-assistant__x" aria-label="${esc(t.close)}">${ICON.x}</button>`;
  greet.firstChild.textContent = ok(L('greeting') || t.greeting);
  // panel
  const panel = Object.assign(document.createElement('section'), { className: 'fx-assistant__panel', hidden: true });
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', `${name} — ${t.open}`);
  // panel (Ustoz 19.10 redizayni — Claude, Gemini, Copilot, Notion AI tajribasi): sarlavha tinch (nom + kimligi, «yangi suhbat», yopish);
  // boshida — tanishuv (shar, salom, savol namunalari roʻyxati); javob — pufak emas, toza matn; yozish maydoni va yuborish — bitta karta
  panel.innerHTML = `<header class="fx-assistant__head"><span class="fx-assistant__avatar"></span><span class="fx-assistant__who"><b></b><small></small></span><button type="button" class="fx-assistant__x fx-assistant__reset" aria-label="${esc(t.reset)}" title="${esc(t.reset)}" hidden>${ICON.reset}</button><button type="button" class="fx-assistant__x fx-assistant__close" aria-label="${esc(t.close)}">${ICON.x}</button></header>
    <div class="fx-assistant__log" role="log" aria-live="polite"></div>
    <div class="fx-assistant__chips"></div>
    <form class="fx-assistant__form"><div class="fx-assistant__box"><textarea rows="1" placeholder="${esc(t.placeholder)}" aria-label="${esc(t.placeholder)}" maxlength="800"></textarea><button type="submit" class="fx-assistant__send" aria-label="${esc(t.send)}" disabled>${ICON.send}</button></div></form>
    <p class="fx-assistant__note">${esc(t.note)}</p>`;
  panel.querySelector('.fx-assistant__avatar').append(face());
  panel.querySelector('.fx-assistant__who b').textContent = name;
  panel.querySelector('.fx-assistant__who small').textContent = L('subtitle') || t.subtitle;
  root.append(greet, panel, btn);
  const log = panel.querySelector('.fx-assistant__log'), chips = panel.querySelector('.fx-assistant__chips');
  const ta = panel.querySelector('textarea'), form = panel.querySelector('form'), badge = btn.querySelector('.fx-assistant__badge');
  const sendBtn = panel.querySelector('.fx-assistant__send'), resetBtn = panel.querySelector('.fx-assistant__reset');
  const syncSend = () => { sendBtn.disabled = !ta.value.trim() || root.dataset.state === 'sending'; };

  // personaj holati: data-mascot + inline SVG'ga klass (salom — qoʻl silkitish, oylayapti — kutish, gapiryapti — javob);
  // CSS animatsiyali SVG (Fox CMO personaji) shu klasslarni tinglaydi; Lottie/Rive — fx-assistant:mascot hodisasini
  const MCLS = { wave: 'salom', thinking: 'oylayapti', talking: 'gapiryapti', handoff: 'uzatyapti' };
  const mascot = state => {
    root.dataset.mascot = state;
    for (const o of root.querySelectorAll('.fx-orb')) o.dataset.state = state === 'wave' ? 'talking' : state;
    for (const svg of root.querySelectorAll('.fx-assistant__face svg, svg.fx-assistant__face, .fx-assistant__avatar svg')) {
      for (const c of Object.values(MCLS)) svg.classList.remove(c);
      if (MCLS[state]) { void svg.getBoundingClientRect(); svg.classList.add(MCLS[state]); }
    }
    root.dispatchEvent(new CustomEvent('fx-assistant:mascot', { bubbles: true, detail: { state } }));
  };
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  // javob — toza matn (belgilash bilan), ostida «nusxa»; savol — oʻng tomonda yumshoq pufak
  const bubble = (who, text) => {
    const m = document.createElement('div'); m.className = 'fx-assistant__msg'; m.dataset.who = who;
    if (who === 'bot') m.innerHTML = rich(ok(text), hosts); else m.textContent = text;
    log.append(m);
    // uzun javob (telefonda ekranni bosmasin, Ustoz 19.10): ~9 qatordan oshsa yigʻiladi, «Davomi» ochadi
    if (who === 'bot' && m.scrollHeight > parseFloat(getComputedStyle(m).lineHeight || '24') * 10) {
      m.dataset.long = '';
      const more = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-assistant__more', textContent: t.more });
      more.addEventListener('click', () => { m.dataset.open = ''; more.remove(); });
      m.after(more);
    }
    if (who === 'bot' && text !== (L('greeting') || t.greeting)) {
      const acts = document.createElement('div'); acts.className = 'fx-assistant__acts';
      acts.innerHTML = `<button type="button" class="fx-assistant__act" aria-label="${esc(t.copy)}" title="${esc(t.copy)}">${ICON.copy}</button>`;
      acts.firstChild.addEventListener('click', e => { const b = e.currentTarget; navigator.clipboard?.writeText(text).then(() => { b.innerHTML = ICON.check; b.title = t.copied; setTimeout(() => { b.innerHTML = ICON.copy; b.title = t.copy; }, 1600); }).catch(() => {}); });
      log.append(acts);
    }
    resetBtn.hidden = !log.querySelector('.fx-assistant__msg[data-who="user"]');
    scroll(); return m;
  };
  // tanishuv: suhbat boshida — shar, salom (birinchi gap — sarlavha), savol namunalari bitta roʻyxatda (hammasi bir xil qator)
  const intro = () => {
    const g = L('greeting') || t.greeting, cut = g.search(/[!?.](\s|$)/), title = cut > 0 ? g.slice(0, cut + 1) : g, rest = cut > 0 ? g.slice(cut + 1).trim() : '';
    const box = document.createElement('div'); box.className = 'fx-assistant__intro';
    box.innerHTML = `<span class="fx-assistant__hero"></span><h2></h2>${rest ? '<p></p>' : ''}`;
    box.firstChild.append(face()); box.querySelector('h2').textContent = ok(title); if (rest) box.querySelector('p').textContent = ok(rest);
    const list = (L('suggestions') || '').split('|').filter(Boolean).slice(0, 4);
    if (list.length) {
      const ul = document.createElement('div'); ul.className = 'fx-assistant__starters'; ul.setAttribute('role', 'group'); ul.setAttribute('aria-label', t.ask);
      for (const q of list) { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-assistant__starter' }); b.innerHTML = `<span></span>${ICON.arrow}`; b.firstChild.textContent = ok(q); b.addEventListener('click', () => send(q)); ul.append(b); }
      box.append(ul);
    }
    log.replaceChildren(box); setChips([]); resetBtn.hidden = true;
  };
  const setChips = list => { chips.replaceChildren(...(list || []).slice(0, 4).map(s => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-assistant__chip', textContent: ok(s) }); b.addEventListener('click', () => send(s)); return b; })); };
  const handoff = (h = {}, lead) => {
    const tg = (h.telegram || d.handoffTelegram || '').replace(/^@/, ''), ph = h.phone || d.handoffPhone || '';
    const box = document.createElement('div'); box.className = 'fx-assistant__handoff';
    box.innerHTML = `<p></p>${tg ? `<a class="fx-btn" data-variant="primary" data-size="sm" href="https://t.me/${esc(tg)}" target="_blank" rel="noopener">${esc(t.telegram)}</a>` : ''}${ph ? `<a class="fx-btn" data-size="sm" href="tel:${esc(ph.replace(/[^\d+]/g, ''))}">${esc(t.call)} · ${esc(ph)}</a>` : ''}`;
    box.firstChild.textContent = h.reason || lead;
    log.append(box); scroll(); root.dataset.state = 'handoff'; mascot('handoff');
    root.dispatchEvent(new CustomEvent('fx-assistant:handoff', { bubbles: true, detail: { telegram: tg, phone: ph } }));
  };
  // kontakt formasi (FoxOS 21.10): oxirgi bot javobi ostida; yuborilmagan eski forma almashtiriladi; +998 maska — «90 123 45 67»
  const post = body => fetch(d.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site: d.site, session_id: sid, page_url: location.href, ...body }) });
  const contact = (f = {}) => {
    log.querySelector('.fx-assistant__contact:not([data-sent])')?.remove();
    const box = document.createElement('form'); box.className = 'fx-assistant__contact'; box.noValidate = true;
    box.innerHTML = `${f.ism !== false ? `<label class="fx-assistant__cf"><span>${esc(t.kIsm)}</span><input name="ism" autocomplete="name" maxlength="80"></label>` : ''}${f.telefon !== false ? `<label class="fx-assistant__cf"><span>${esc(t.kTel)}</span><span class="fx-assistant__tel"><b>+998</b><input name="telefon" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="90 123 45 67" maxlength="12"></span></label>` : ''}<p class="fx-assistant__cerr" role="alert" hidden></p><button type="submit" class="fx-assistant__csend">${esc(t.kSend)}</button>`;
    const ism = box.querySelector('[name="ism"]'), tel = box.querySelector('[name="telefon"]'), err = box.querySelector('.fx-assistant__cerr'), go = box.querySelector('button');
    const xato = m => { err.textContent = m || ''; err.hidden = !m; };
    if (f.xato) xato(f.xato);
    tel?.addEventListener('input', () => { const n = tel.value.replace(/\D/g, '').replace(/^998/, '').slice(0, 9); tel.value = [n.slice(0, 2), n.slice(2, 5), n.slice(5, 7), n.slice(7, 9)].filter(Boolean).join(' '); });
    box.addEventListener('submit', async e => { e.preventDefault(); if (box.dataset.sent != null || box.dataset.busy != null) return;
      const nomi = ism?.value.trim() || '', raqam = (tel?.value || '').replace(/\D/g, '');
      if (ism && !nomi) { xato(t.kIsmErr); ism.focus(); return; }
      if (tel && raqam.length !== 9) { xato(t.kTelErr); tel.focus(); return; }
      xato(''); box.dataset.busy = ''; go.disabled = true; mascot('thinking');
      try {
        const r = await post({ kontakt: { ism: nomi, telefon: raqam ? `+998${raqam}` : '' } }); const j = await r.json(); delete box.dataset.busy; go.disabled = false;
        if (j.form) { xato(j.form.xato || t.kTelErr); mascot('idle'); return; }
        box.dataset.sent = ''; box.replaceChildren(Object.assign(document.createElement('p'), { className: 'fx-assistant__csent', innerHTML: `${ICON.check}<span>${esc(t.kSent)}</span>` }));
        if (j.reply) { bubble('bot', j.reply); history.push({ role: 'bot', text: j.reply }); mascot('talking'); }
        setChips(j.suggestions);
        root.dispatchEvent(new CustomEvent('fx-assistant:contact', { bubbles: true, detail: { ism: nomi, telefon: `+998${raqam}` } }));
      } catch { delete box.dataset.busy; go.disabled = false; xato(t.error); mascot('idle'); }
    });
    log.append(box); scroll();
  };
  // AI katalogi bloki (Fox RX 09.11, Mister Fox CTO qarori): javobdagi `ui` — foxui/ai-katalog renderer HTML'i (serverda escape qilingan).
  // Vidjet uni yana oq röyxat bilan tozalaydi (ikkinçi kamar): faqat katalog teglari, fx-ai/card/btn/badge/field sinflari, link — şu sayt
  // yoki data-link-hosts, rasm — https; forma manzili olinmaydi — yuboriş vidjet içida (kontakt oqimi).
  const UI_TEG = new Set(['DIV', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'H3', 'P', 'UL', 'LI', 'DL', 'DT', 'DD', 'SPAN', 'A', 'IMG', 'FORM', 'LABEL', 'INPUT', 'TEXTAREA', 'BUTTON']);
  const UI_ATR = new Set(['class', 'href', 'src', 'alt', 'loading', 'decoding', 'target', 'rel', 'id', 'for', 'name', 'type', 'required', 'maxlength', 'autocomplete', 'rows', 'data-ai', 'data-fx-ai-form', 'data-variant', 'data-size', 'data-stretched', 'data-required']);
  const UI_SINF = /^fx-(ai|card|btn|badge|field|label|input|textarea)(__[a-z-]+)?$/;
  const uiUrl = (v, rasm) => { const s = String(v || '').trim(); if (!rasm && /^\/(?![\/\\])[^\s\x00-\x1f\x7f]*$/.test(s)) return s;
    let u; try { u = new URL(s, location.href); } catch { return null; } if (rasm ? u.protocol !== 'https:' : !/^https?:$/.test(u.protocol)) return null;
    return u.origin === location.origin || (hosts || []).some(h => u.hostname === h || u.hostname.endsWith('.' + h)) ? u.href : null; };
  const uiToza = html => {
    const tpl = document.createElement('template'); tpl.innerHTML = String(html || '');
    const yur = el => { for (const c of [...el.children]) {
      if (!UI_TEG.has(c.tagName)) { c.remove(); continue; }
      for (const a of [...c.attributes]) { const n = a.name.toLowerCase();
        if (!UI_ATR.has(n)) c.removeAttribute(a.name);
        else if (n === 'class') { const k = a.value.split(/\s+/).filter(x => UI_SINF.test(x)); k.length ? c.setAttribute('class', k.join(' ')) : c.removeAttribute('class'); }
        else if (n === 'href' || n === 'src') { const u = uiUrl(a.value, n === 'src'); if (u) c.setAttribute(n, u); else c.removeAttribute(n); }
        else if (n === 'type' && !['text', 'tel', 'email', 'submit'].includes(a.value)) c.setAttribute('type', 'text');
        // DOM clobbering'ga qarşi (Oqil 09.11): id/for — faqat fx-ai…, name — faqat forma maydonlari (window.X / document.X egallanmasin)
        else if ((n === 'id' || n === 'for') && !/^fx-ai[\w-]{0,60}$/.test(a.value)) c.removeAttribute(a.name);
        else if (n === 'name' && !['name', 'phone', 'email', 'message'].includes(a.value)) c.removeAttribute(a.name); }
      if (c.tagName === 'A') { if (!c.hasAttribute('href')) { c.replaceWith(...c.childNodes); continue; } const ich = new URL(c.getAttribute('href'), location.href).origin === location.origin;   // template hujjatida c.href nisbiy qoladi
        if (ich) { c.removeAttribute('target'); c.removeAttribute('rel'); } else { c.target = '_blank'; c.rel = 'noopener'; } }
      if (c.tagName === 'IMG' && !c.hasAttribute('src')) { c.remove(); continue; }
      yur(c); } };
    yur(tpl.content); return tpl.content;
  };
  const uiForm = f => {
    const err = Object.assign(document.createElement('p'), { className: 'fx-assistant__cerr', hidden: true }); err.setAttribute('role', 'alert'); f.querySelector('button')?.before(err);
    const xato = m => { err.textContent = m || ''; err.hidden = !m; };
    f.addEventListener('submit', async e => { e.preventDefault(); if (f.dataset.sent != null || f.dataset.busy != null) return;
      const v = n => (f.querySelector(`[name="${n}"]`)?.value || '').trim(), go = f.querySelector('button');
      const ism = v('name'), raw = v('phone').replace(/\D/g, ''), email = v('email'), xabar = v('message');
      const telefon = raw.length === 9 ? `+998${raw}` : raw.length === 12 && raw.startsWith('998') ? `+${raw}` : raw ? `+${raw}` : '';
      if (f.querySelector('[name="name"]') && !ism) { xato(t.kIsmErr); f.querySelector('[name="name"]').focus(); return; }
      if (f.querySelector('[name="phone"]') && (raw.length < 9 || raw.length > 15)) { xato(t.kTelErr); f.querySelector('[name="phone"]').focus(); return; }
      if (f.querySelector('[name="email"]') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { xato(t.error); f.querySelector('[name="email"]').focus(); return; }
      xato(''); f.dataset.busy = ''; if (go) go.disabled = true; mascot('thinking');
      try {
        const r = await post({ kontakt: { ism, telefon, email, xabar: xabar.slice(0, 1000) } }); const j = await r.json(); delete f.dataset.busy; if (go) go.disabled = false;
        if (j.form) { xato(j.form.xato || t.kTelErr); mascot('idle'); return; }
        f.dataset.sent = ''; f.replaceChildren(Object.assign(document.createElement('p'), { className: 'fx-assistant__csent', innerHTML: `${ICON.check}<span>${esc(t.kSent)}</span>` }));
        if (j.reply) { bubble('bot', j.reply); history.push({ role: 'bot', text: j.reply }); mascot('talking'); }
        setChips(j.suggestions);
        root.dispatchEvent(new CustomEvent('fx-assistant:contact', { bubbles: true, detail: { ism, telefon, email } }));
      } catch { delete f.dataset.busy; if (go) go.disabled = false; xato(t.error); mascot('idle'); }
    });
  };
  const uiBlok = html => { const fr = uiToza(html); if (!fr.childElementCount) return;
    const box = Object.assign(document.createElement('div'), { className: 'fx-assistant__ui' }); box.append(fr);
    for (const f of box.querySelectorAll('form')) { f.removeAttribute('action'); f.noValidate = true; uiForm(f); }
    log.append(box); scroll(); };
  const history = [];
  async function send(text) {
    text = String(text || '').trim(); if (!text || root.dataset.state === 'sending') return;
    log.querySelector('.fx-assistant__intro')?.remove();
    bubble('user', text); history.push({ role: 'user', text }); ta.value = ''; ta.style.blockSize = ''; setChips([]);
    root.dispatchEvent(new CustomEvent('fx-assistant:message', { bubbles: true, detail: { role: 'user', text } }));
    if (!d.endpoint) return handoff({}, t.offline);
    root.dataset.state = 'sending'; syncSend(); mascot('thinking');
    // kutish: nuqtalar emas — «Oʻylayapman» yozuvi ustidan yorugʻlik yuguradi (super-aql hissi, bot emas)
    const typing = Object.assign(document.createElement('div'), { className: 'fx-assistant__thinking', innerHTML: `<span role="status">${esc(t.thinking)}</span>` });
    log.append(typing); scroll();
    try {
      const r = await post({ message: text.slice(0, 800) });
      typing.remove();
      // shartnoma (FoxOS): 429 — reply matni bilan; 400/403 — xato, menejerga; byudjet tugasa ham 200 + handoff
      if (r.status === 400 || r.status === 403) { root.dataset.state = 'open'; syncSend(); mascot('idle'); return handoff({}, t.failed); }
      if (!r.ok && r.status !== 429) throw new Error(String(r.status));
      const j = await r.json();
      if (j.reply) { bubble('bot', j.reply); history.push({ role: 'bot', text: j.reply }); mascot('talking'); }
      if (typeof j.ui === 'string' && j.ui) try { uiBlok(j.ui); } catch { /* blok çiqmasa ham matnli javob turadi */ }
      root.dataset.state = 'open'; syncSend();
      if (j.handoff) handoff(j.handoff, t.handoff);
      if (j.form) contact(j.form);
      setChips(j.suggestions);
      if (panel.hidden && j.reply) { badge.hidden = false; badge.textContent = '1'; }
      root.dispatchEvent(new CustomEvent('fx-assistant:message', { bubbles: true, detail: { role: 'bot', text: j.reply } }));
    } catch {
      typing.remove(); root.dataset.state = 'error'; syncSend(); mascot('idle');
      const e = document.createElement('div'); e.className = 'fx-assistant__error';
      e.innerHTML = `<span></span><button type="button" class="fx-assistant__link">${esc(t.retry)}</button>`; e.firstChild.textContent = t.error;
      e.querySelector('button').addEventListener('click', () => { e.remove(); log.querySelector('.fx-assistant__msg[data-who="user"]:last-of-type')?.remove(); history.pop(); send(text); });
      log.append(e); scroll();
    }
  }
  // mustaqil widget: panel uslubi alohida faylda, birinchi ochilishda yuklanadi (tugmaga yaqinlashganda oldindan) — boshlangʻich yuk faqat tugma
  // Ochiq shartnoma (bola saytlar tayanadi, nomi oʻzgarmaydi): globalThis.__fxAssistantPanelCss — panel CSS manzili; false — panel CSS sahifada allaqachon bor, yuklanmaydi
  // data-panel-css="<url>" — bundler (Vite …) ishlatadigan sayt uchun: panel CSS manzili (masalan import url from '…/assistant-panel.css?url'); globaldan ustun
  // Panel CSS'i dangasa. «Tayyor» — bayroq emas, link hujjatda borligi (06.11, RedFox: Astro ClientRouter almaşuvda head'dagi linkni olib taşlardi,
  // widget esa persist bilan qolib, panel uslubsiz oçilardi) — yöqolgan bölsa qayta qöşiladi; Astro uçun link persist ham qilinadi.
  const PANEL_CSS = d.panelCss || globalThis.__fxAssistantPanelCss; let panelLoad = null, cssXato = false;
  const panelReady = () => !PANEL_CSS || cssXato || !!document.querySelector('link[data-fx-assistant-css]')?.sheet;
  const loadPanel = () => panelReady() ? Promise.resolve() : (panelLoad ??= new Promise(r => {
    const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: PANEL_CSS });
    l.setAttribute('data-fx-assistant-css', ''); l.setAttribute('data-astro-transition-persist', 'fx-assistant-panel-css');
    l.onload = () => { panelLoad = null; r(); }; l.onerror = () => { cssXato = true; panelLoad = null; r(); };
    document.head.append(l);
  }));
  if (!panelReady()) for (const ev of ['pointerenter', 'focus', 'touchstart']) btn.addEventListener(ev, loadPanel, { once: true, passive: true });
  const open = () => {
    if (!panel.hidden) return;
    if (!panelReady()) { loadPanel().then(open); return; }
    panel.hidden = false; greet.hidden = true; badge.hidden = true; btn.setAttribute('aria-expanded', 'true'); root.dataset.state = root.dataset.state === 'handoff' ? 'handoff' : 'open';
    if (!log.children.length) intro();
    // telefonda ochilganda klaviatura oʻzi chiqmasin (ekranni bosadi) — fokus panelda; sichqonchali qurilmada darrov yozish maydonida
    store.set('greeted', '1'); if (matchMedia('(pointer: fine)').matches) ta.focus(); else { panel.tabIndex = -1; panel.focus({ preventScroll: true }); }
    root.dispatchEvent(new CustomEvent('fx-assistant:open', { bubbles: true }));
  };
  const close = () => { if (panel.hidden) return; panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (root.dataset.state !== 'handoff') root.dataset.state = 'idle'; btn.focus(); };
  btn.addEventListener('click', () => (panel.hidden ? open() : close()));
  panel.querySelector('.fx-assistant__close').addEventListener('click', close);
  resetBtn.addEventListener('click', () => { history.length = 0; root.dataset.state = 'open'; intro(); ta.focus(); });
  greet.querySelector('.fx-assistant__x').addEventListener('click', e => { e.stopPropagation(); greet.hidden = true; store.set('greeted', '1'); });
  greet.firstChild.addEventListener('click', open);
  form.addEventListener('submit', e => { e.preventDefault(); send(ta.value); });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(ta.value); } });
  ta.addEventListener('input', () => { ta.style.blockSize = 'auto'; ta.style.blockSize = `${Math.min(ta.scrollHeight, 132)}px`; syncSend(); });
  root.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  root.dataset.state = 'idle';
  // personaj: sahifa ochilganda bir marta qoʻl silkitadi (sessiyada), keyin tinch «nafas»; tab yashirinsa — toʻxtaydi
  if (!store.get('waved')) { mascot('wave'); store.set('waved', '1'); setTimeout(() => mascot('idle'), 2800); } else mascot('idle');
  fxUlanLib.tingla(root, document, 'visibilitychange', () => root.toggleAttribute('data-paused', document.hidden));
  // salom pufakchasi — bir marta, kechikish bilan
  // salom pufakchasi oʻzi ham yoʻqoladi (10 s) — telefonda kontent ustida turib qolmasin
  // data-greet="off" (Ustoz 09.11, Fox RX: «özi oçilib salom bermaydi») — pufakça özi çiqmaydi, faqat tugma turadi
  if (d.greet !== 'off' && !store.get('greeted')) setTimeout(() => { if (!panel.hidden) return; greet.hidden = false; store.set('greeted', '1'); setTimeout(() => { greet.hidden = true; }, Number(d.greetHide ?? 10000)); }, Number(d.greetDelay ?? 8000));
  // tashqi API
  window.FoxAssistant = { open, close, send };
}

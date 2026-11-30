// Kirish sahifasi xulqi (magic link): forma [data-auth-form] toʻgʻri toʻldirilib yuborilsa — sahifa yangilanmaydi, "yuborildi" ko'rinishi
// ([data-view="sent"]) ochiladi, email [data-auth-email]ga yoziladi, "Qayta yuborish" [data-auth-resend] 30 soniya (data-cooldown) sanaladi.
// Ilova ishi hodisalarda: fx-auth-submit {email, view, step} (cancelable emas — serverga shu yerda yuboring), fx-auth-resend {email, view}.
// "Boshqa email" [data-auth-back] formaga qaytaradi. Ulanish: <main class="fx-auth" data-fx-auth>.
// Bosqichlar (4.109): .fx-auth__view[data-view="form|sent|verify|forgot|reset|done"]; joriysi ildizdagi data-step (CSS ham shunga qarab
// koʻrsatadi — server istalgan bosqichni oʻzi ochishi mumkin). Oʻtish: [data-auth-go="forgot"] tugma/havola yoki formadagi
// data-auth-next="verify" (yuborilganda). Tasdiqlash kodida fx-otp toʻlsa forma oʻzi yuboriladi. Yangi parol: [data-auth-match="#id"]
// maydoni parolga teng boʻlmasa xato beradi. Bosqich almashganda fokus oʻsha bosqich sarlavhasiga oʻtadi.
export function auth(root) {
  const views = [...root.querySelectorAll('.fx-auth__view[data-view]')];
  if (!views.length || !root.querySelector('[data-auth-form]')) return;
  let email = '';
  const go = (name, focus = true) => {
    const v = views.find(x => x.dataset.view === name); if (!v) return;
    for (const x of views) x.hidden = x !== v;
    root.dataset.step = name;
    const t = v.querySelector('.fx-auth__title'); t?.setAttribute('tabindex', '-1');
    if (focus) (name === 'form' ? v.querySelector('input') : t)?.focus();
    root.dispatchEvent(new CustomEvent('fx-auth-step', { bubbles: true, detail: { step: name } }));
  };
  // Qayta yuborish taymerlari — har tugmaning oʻzi
  const timers = new Map();
  const startCd = b => {
    const label = b.querySelector('[data-auth-count]'); let left = +(b.dataset.cooldown || 30); clearTimeout(timers.get(b));
    const tick = () => { b.disabled = left > 0; b.setAttribute('aria-disabled', String(left > 0)); if (label) label.textContent = left > 0 ? ` (${left} s)` : ''; if (left > 0) { left--; timers.set(b, setTimeout(tick, 1000)); } };
    tick();
  };
  for (const f of root.querySelectorAll('[data-auth-form]')) {
    const view = f.closest('.fx-auth__view')?.dataset.view || 'form';
    // Parol tasdigʻi: ikkinchi maydon birinchisiga teng boʻlsin
    for (const m of f.querySelectorAll('[data-auth-match]')) {
      const src = root.querySelector(m.dataset.authMatch);
      const chk = () => m.setCustomValidity(src && m.value && m.value !== src.value ? 'Parollar mos emas' : '');
      m.addEventListener('input', chk); src?.addEventListener('input', chk);
    }
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      const em = f.querySelector('input[type="email"]')?.value.trim(); if (em) email = em;
      for (const t of root.querySelectorAll('[data-auth-email]')) t.textContent = email;
      const next = f.dataset.authNext || (view === 'form' ? 'sent' : '');
      root.dispatchEvent(new CustomEvent('fx-auth-submit', { bubbles: true, detail: { email, view, step: next } }));
      if (next) { go(next); const r = views.find(x => x.dataset.view === next)?.querySelector('[data-auth-resend]'); if (r) startCd(r); }
    });
    // Kod toʻlsa — avtomatik yuborish
    f.addEventListener('fx-otp-complete', () => f.requestSubmit());
  }
  // Parol talablari roʻyxati: <ul class="fx-auth__rules" data-for="#id"><li data-rule="len|digit|case|symbol"> — bajarilgani ✓ (data-ok)
  const RULES = { len: v => v.length >= 8, digit: v => /\d/.test(v), case: v => /\p{Lu}/u.test(v) && /\p{Ll}/u.test(v), symbol: v => /[^\p{L}\d\s]/u.test(v) };
  for (const ul of root.querySelectorAll('.fx-auth__rules[data-for]')) {
    const src = root.querySelector(ul.dataset.for); if (!src) continue;
    const upd = () => { for (const li of ul.querySelectorAll('[data-rule]')) { const okr = !!RULES[li.dataset.rule]?.(src.value); li.toggleAttribute('data-ok', okr); let sr = li.querySelector('.fx-sr-only'); if (!sr) { sr = document.createElement('span'); sr.className = 'fx-sr-only'; li.prepend(sr); } sr.textContent = okr ? 'Bajarildi: ' : 'Bajarilmagan: '; } };
    src.addEventListener('input', upd); upd();
  }
  for (const r of root.querySelectorAll('[data-auth-resend]')) r.addEventListener('click', () => {
    if (r.disabled) return;
    root.dispatchEvent(new CustomEvent('fx-auth-resend', { bubbles: true, detail: { email, view: r.closest('.fx-auth__view')?.dataset.view } }));
    startCd(r);
  });
  root.addEventListener('click', e => {
    const g = e.target.closest('[data-auth-go], [data-auth-back]'); if (!g || !root.contains(g)) return;
    e.preventDefault(); go(g.dataset.authGo || 'form');
  });
  const first = root.dataset.step && views.some(v => v.dataset.view === root.dataset.step) ? root.dataset.step : (views.find(v => !v.hidden) || views[0]).dataset.view;
  go(first, false);
}

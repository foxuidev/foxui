// Captcha ramkasi (4.110): <div class="fx-captcha" data-fx-captcha data-name="captcha_token" [data-expires="120"] [data-mode="invisible"]>
//   <button type="button" class="fx-captcha__check"><span class="fx-captcha__box" aria-hidden="true"></span><span>Men robot emasman</span></button>
//   <span class="fx-captcha__brand">…</span><div class="fx-captcha__slot"></div><p class="fx-captcha__msg" aria-live="polite"></p></div>
// Belgi bosilganda «fx-captcha-verify» hodisasi (detail {slot, done(token), fail(matn)}) — integratsiya uchinchi tomon vidjetini chaqiradi va
// natijani done/fail bilan qaytaradi. Hodisani hech kim olmasa (namuna) — data-demo bilan oʻzi tasdiqlaydi. Tasdiqdan keyin data-expires soniyadan
// soʻng «Muddati tugadi» holatiga oʻtadi va token tozalanadi. API: element.fxCaptcha = { state, reset(), verify(), done(token), fail(matn), expire() }.
// Klaviatura: belgi — role="checkbox" (Boʻshliq/Enter). Hodisa «fx-captcha-change» {state, token}.
export function captcha(root) {
  if (root.fxCaptcha) return;
  const btn = root.querySelector('.fx-captcha__check'), msg = root.querySelector('.fx-captcha__msg'), slot = root.querySelector('.fx-captcha__slot');
  let hid = root.querySelector('input[type="hidden"]');
  if (!hid) { hid = document.createElement('input'); hid.type = 'hidden'; root.append(hid); }
  hid.name = root.dataset.name || 'captcha_token';
  const TXT = { idle: '', loading: 'Tekşirilmoqda…', verified: 'Tasdiqlandi', expired: 'Tasdiq muddati tugadi — qayta belgilang', error: 'Tekşiruv ötmadi — qayta urinib köring' };
  let state = 'idle', timer = 0;
  const set = (s, text, token = '') => {
    state = s; root.dataset.state = s; hid.value = s === 'verified' ? token : '';
    if (btn) { btn.setAttribute('aria-checked', s === 'verified' ? 'true' : s === 'loading' ? 'mixed' : 'false'); btn.setAttribute('aria-disabled', String(s === 'loading' || s === 'verified')); }
    root.setAttribute('aria-busy', String(s === 'loading'));
    if (msg) msg.textContent = text ?? TXT[s];
    clearTimeout(timer);
    if (s === 'verified' && +root.dataset.expires > 0) timer = setTimeout(() => api.expire(), +root.dataset.expires * 1000);
    root.dispatchEvent(new CustomEvent('fx-captcha-change', { bubbles: true, detail: { state: s, token: hid.value } }));
  };
  const api = {
    get state() { return state; },
    reset: () => set('idle'),
    done: token => set('verified', null, token || 'ok'),
    fail: text => set('error', text || TXT.error),
    expire: () => { if (state === 'verified') set('expired'); },
    verify() {
      if (state === 'loading' || state === 'verified') return;
      set('loading');
      const ev = new CustomEvent('fx-captcha-verify', { bubbles: true, cancelable: true, detail: { slot, done: api.done, fail: api.fail } });
      const handled = !root.dispatchEvent(ev);
      if (!handled && root.hasAttribute('data-demo')) setTimeout(() => api.done('demo-' + Math.random().toString(36).slice(2, 10)), +root.dataset.demo || 700);
    },
  };
  if (btn) {
    btn.setAttribute('role', 'checkbox');
    btn.addEventListener('click', () => api.verify());
    btn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); api.verify(); } });
  }
  // Forma tasdiqsiz yuborilmaydi
  root.closest('form')?.addEventListener('submit', e => { if (state !== 'verified' && !root.hasAttribute('data-optional')) { e.preventDefault(); if (state !== 'loading') set('error', 'Avval «Men robot emasman» belgisini qöying'); btn?.focus(); } });
  root.fxCaptcha = api;
  set(root.dataset.state && TXT[root.dataset.state] !== undefined ? root.dataset.state : 'idle');
  if (root.dataset.mode === 'invisible' && root.hasAttribute('data-auto')) api.verify();
}

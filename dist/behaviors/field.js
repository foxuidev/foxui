// Maydon xulqi: parolni koʻrsatish/yashirish, Caps Lock ogohlantirishi, parol kuchliligi, tozalash tugmasi, belgilar hisoblagichi,
// textarea avto-oʻsishi (field-sizing yoʻq brauzerda). Barchasi markazdagi atributlar bilan yoqiladi:
//   [data-reveal] tugma · [data-caps] izoh · [data-strength] .fx-strength · [data-clear] tugma · [data-count] hisoblagich.
// Ulanish: <div class="fx-field" data-fx-field> (yoki bevosita <textarea data-autosize data-fx-field>).
export function field(root) {
  const q = s => root.querySelector(s);
  const ctl = root.matches('input,textarea') ? root : q('.fx-input-group__control, .fx-input, .fx-textarea');
  if (!ctl) return;
  const live = (el, msg) => { if (el && el.textContent !== msg) el.textContent = msg; };

  // Parolni koʻrsatish: tugma aria-pressed, input turi password <-> text; fokus va kursor joyida qoladi
  const reveal = q('[data-reveal]');
  reveal?.addEventListener('click', () => {
    const show = ctl.type === 'password', a = ctl.selectionStart, b = ctl.selectionEnd;
    ctl.type = show ? 'text' : 'password';
    reveal.setAttribute('aria-pressed', String(show));
    ctl.focus(); try { ctl.setSelectionRange(a, b); } catch (_) { /* ba'zi turlarda yo'q */ }
  });
  // Maydondan chiqqanda parol yana yashirinmaydi (foydalanuvchi tanlovi) — lekin yuborishda yashiriladi
  ctl.form?.addEventListener('submit', () => { if (reveal && ctl.type === 'text') { ctl.type = 'password'; reveal.setAttribute('aria-pressed', 'false'); } });

  // Caps Lock: klavishdan holat olinadi
  const caps = q('[data-caps]');
  if (caps) {
    caps.hidden = true;
    const chk = e => { caps.hidden = !(e.getModifierState && e.getModifierState('CapsLock')); };
    ctl.addEventListener('keydown', chk); ctl.addEventListener('keyup', chk);
    ctl.addEventListener('blur', () => { caps.hidden = true; });
  }

  // Kuchlilik: uzunlik + belgi xillari; sr-only holat faqat daraja oʻzgarganda yangilanadi
  const str = q('[data-strength]');
  if (str) {
    const names = ['', 'Zaif', 'Örtaça', 'Yaxşi', 'Kuçli'], lab = str.querySelector('.fx-strength__label');
    const score = v => { if (!v) return 0; let n = [/[a-zʻ]/, /[A-Z]/, /\d/, /[^\w\s]/].filter(r => r.test(v)).length + (v.length >= 12 ? 1 : 0);
      return v.length < 8 ? 1 : Math.min(4, Math.max(1, n - (v.length < 10 ? 1 : 0))); };
    const upd = () => { const l = score(ctl.value); if (str.dataset.level !== String(l)) { str.dataset.level = l; live(lab, names[l]); } };
    str.setAttribute('role', 'status');
    ctl.addEventListener('input', upd); upd();
  }

  // Tozalash: qiymat boʻlsa koʻrinadi; Esc ham tozalaydi (qiymat boʻlsa)
  const clr = q('[data-clear]');
  if (clr) {
    const sync = () => { clr.hidden = !ctl.value || ctl.readOnly || ctl.disabled; };
    const wipe = () => { ctl.value = ''; ctl.dispatchEvent(new Event('input', { bubbles: true })); ctl.focus(); };
    clr.addEventListener('click', wipe);
    ctl.addEventListener('input', sync);
    ctl.addEventListener('keydown', e => { if (e.key === 'Escape' && ctl.value) { e.preventDefault(); wipe(); } });
    ctl.form?.addEventListener('reset', () => setTimeout(sync));
    sync();
  }

  // Hisoblagich: «42/280». Koʻrinadigan matn aria-hidden; ekran oʻquvchiga faqat 90% va limitdan oshganda xabar beriladi
  const cnt = q('[data-count]');
  if (cnt) {
    const max = +(ctl.maxLength > 0 ? ctl.maxLength : (cnt.dataset.max || 0));
    const say = root.querySelector('[data-count-live]') || (() => { const s = document.createElement('span'); s.className = 'fx-sr-only'; s.setAttribute('role', 'status'); s.dataset.countLive = ''; cnt.after(s); return s; })();
    cnt.setAttribute('aria-hidden', 'true');
    let last = '';
    const upd = () => {
      const n = [...ctl.value].length;
      cnt.textContent = max ? `${n}/${max}` : String(n);
      const st = !max ? '' : n > max ? 'over' : n >= max * 0.9 ? 'near' : '';
      st ? cnt.dataset.state = st : cnt.removeAttribute('data-state');
      if (st !== last) { last = st; live(say, st === 'over' ? `Limitdan ${n - max} belgi oşdi` : st === 'near' ? `${max - n} belgi qoldi` : ''); }
    };
    ctl.addEventListener('input', upd); ctl.form?.addEventListener('reset', () => setTimeout(upd)); upd();
  }

  // Avto-oʻsish (zaxira): CSS field-sizing bor boʻlsa kerak emas
  if (ctl.matches('textarea[data-autosize]') && !(globalThis.CSS && CSS.supports('field-sizing', 'content'))) {
    const fit = () => { ctl.style.blockSize = 'auto'; ctl.style.blockSize = `${ctl.scrollHeight + ctl.offsetHeight - ctl.clientHeight}px`; };
    ctl.addEventListener('input', fit); fit();
  }
}

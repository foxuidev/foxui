// Vaqt maydoni (#5, 24 soatli): soat va daqiqa (ixtiyoriy soniya) segmentlari — har biri spinbutton. ↑ ↓ qiymat (daqiqa data-step qadami bilan),
// PgUp/PgDn katta qadam, Home/End chegara, raqam yozilsa keyingi segmentga oʻtadi, ← → segmentlar, Backspace tozalaydi. Hamma segment toʻlsa
// yashirin input «HH:MM» (yoki «HH:MM:SS») boʻladi va «change» yuboriladi. Ulanish: <div class="fx-timefield" data-fx-timefield data-name="vaqt" data-value="09:30" data-step="5" [data-seconds] aria-label="Boshlanish vaqti"></div>
// Segmentlar xulq tomonidan chiziladi (bor boʻlsa shu ishlatiladi). «fx-time» — ildizdan (detail.value).
export function timefield(root) {
  if (root.fxSetTime) return;
  const secs = root.hasAttribute('data-seconds'), step = Math.max(1, +root.dataset.step || 1);
  const parts = [{ k: 'h', label: 'Soat', max: 23, step: 1 }, { k: 'm', label: 'Daqiqa', max: 59, step }, ...(secs ? [{ k: 's', label: 'Soniya', max: 59, step }] : [])];
  let hid = root.querySelector('input[type="hidden"]');
  if (!root.querySelector('.fx-timefield__seg')) {
    root.setAttribute('role', 'group');
    root.innerHTML = parts.map((p, i) => (i ? '<span class="fx-timefield__sep" aria-hidden="true">:</span>' : '') +
      `<input class="fx-timefield__seg" role="spinbutton" inputmode="numeric" autocomplete="off" maxlength="2" data-part="${p.k}" aria-label="${p.label}" aria-valuemin="0" aria-valuemax="${p.max}" placeholder="––">`).join('');
  }
  if (!hid) { hid = document.createElement('input'); hid.type = 'hidden'; if (root.dataset.name) hid.name = root.dataset.name; root.append(hid); }
  const segs = [...root.querySelectorAll('.fx-timefield__seg')], P = Object.fromEntries(parts.map(p => [p.k, p]));
  const pad = n => String(n).padStart(2, '0');
  const get = s => (s.value === '' ? null : +s.value);
  const paint = (s, v) => { s.value = v == null ? '' : pad(v); if (v == null) { s.removeAttribute('aria-valuenow'); s.setAttribute('aria-valuetext', 'bosh'); } else { s.setAttribute('aria-valuenow', v); s.setAttribute('aria-valuetext', pad(v)); } };
  function commit() {
    const vals = segs.map(get), ok = vals.every(v => v != null), v = ok ? vals.map(pad).join(':') : '';
    if (hid.value === v) return; hid.value = v;
    hid.dispatchEvent(new Event('change', { bubbles: true }));
    root.dispatchEvent(new CustomEvent('fx-time', { bubbles: true, detail: { value: v } }));
  }
  const setSeg = (s, v) => { paint(s, v); commit(); };
  let buf = '';
  segs.forEach((s, i) => {
    const p = P[s.dataset.part]; s.setAttribute('aria-valuetext', 'bosh');
    s.addEventListener('focus', () => { buf = ''; s.select(); });
    s.addEventListener('keydown', e => {
      const k = e.key, cur = get(s); let n = null;
      if (k === 'ArrowUp' || k === 'ArrowDown') {
        const d = k === 'ArrowUp' ? 1 : -1, st = p.step, top = Math.floor(p.max / st) * st;
        if (cur == null) n = d > 0 ? 0 : top;
        else if (d > 0) { n = (Math.floor(cur / st) + 1) * st; if (n > p.max) n = 0; }
        else { n = cur % st ? Math.floor(cur / st) * st : cur - st; if (n < 0) n = top; }
      } else if (k === 'PageUp' || k === 'PageDown') { const d = k === 'PageUp' ? 1 : -1, big = p.k === 'h' ? 6 : 10; n = (((cur ?? 0) + d * big) % (p.max + 1) + p.max + 1) % (p.max + 1); }
      else if (k === 'Home') n = 0; else if (k === 'End') n = p.max;
      else if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); buf = ''; return setSeg(s, null); }
      else if (k === 'ArrowLeft' && i > 0) { e.preventDefault(); return segs[i - 1].focus(); }
      else if (k === 'ArrowRight' && i < segs.length - 1) { e.preventDefault(); return segs[i + 1].focus(); }
      else if (/^\d$/.test(k) && !e.ctrlKey && !e.metaKey) {
        e.preventDefault(); const t = buf + k, v = +t;
        if (v > p.max) { buf = ''; return digit(s, i, +k, true); }
        if (t.length === 2 || v * 10 > p.max) { buf = ''; return digit(s, i, v, true); }
        buf = t; return digit(s, i, v, false);
      } else if (k.length === 1 && !e.ctrlKey && !e.metaKey) { e.preventDefault(); return; } else return;
      e.preventDefault(); buf = ''; setSeg(s, n);
    });
    s.addEventListener('input', () => { // mobil klaviatura: key «Unidentified» boʻlsa
      const d = s.value.replace(/\D/g, '').slice(-2); if (!d) return setSeg(s, null);
      const v = Math.min(+d, p.max); setSeg(s, v); if (d.length === 2 || v * 10 > p.max) segs[i + 1]?.focus();
    });
    s.addEventListener('blur', () => { buf = ''; const v = get(s); if (v != null) paint(s, v); });
  });
  function digit(s, i, v, done) { setSeg(s, v); if (done) segs[i + 1]?.focus(); else s.select(); }
  root.fxSetTime = t => { const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(t || ''); segs.forEach((s, i) => paint(s, m ? Math.min(+m[i + 1] || 0, P[s.dataset.part].max) : null)); commit(); };
  // Siferblat va roʻyxat (4.103): data-variant="dial" — telefon uchun soat siferblati (tashqi halqa 12, 1…11, ichki 00, 13…23; keyin daqiqa 00…55),
  // data-variant="list" — kompyuter uchun roʻyxat (data-list-step daqiqa, standart 15; data-from / data-to). Maydon yonidagi soat tugmasi popover ochadi.
  // Roʻyxat — APG listbox (↑ ↓ Home End, Enter tanlaydi); siferblat — radio guruh (← → / ↑ ↓ bir qadam, Enter/Boʻshliq tanlaydi: soat → daqiqa → yopiladi).
  const variant = root.dataset.variant;
  if ((variant === 'dial' || variant === 'list') && !root.querySelector('.fx-timefield__toggle')) {
    const pid = (root.id || 'fxt' + Math.random().toString(36).slice(2, 7)) + '-pick';
    const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'fx-timefield__toggle'; tg.setAttribute('popovertarget', pid);
    tg.setAttribute('aria-label', variant === 'dial' ? 'Siferblatdan tanlaş' : 'Röyxatdan tanlaş'); tg.setAttribute('aria-haspopup', variant === 'dial' ? 'dialog' : 'listbox'); tg.setAttribute('aria-expanded', 'false');
    tg.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 6v4l2.5 1.5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const pop = document.createElement('div'); pop.className = 'fx-popover fx-timefield__panel'; pop.id = pid; pop.setAttribute('popover', ''); pop.dataset.variant = variant;
    root.append(tg, pop);
    const cur = () => segs.map(get);
    const apply = (h, m) => { paint(segs[0], h); if (segs[1]) paint(segs[1], m); if (segs[2] && get(segs[2]) == null) paint(segs[2], 0); commit(); };
    if (variant === 'list') {
      const ls = Math.max(1, +root.dataset.listStep || 15), toMin = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
      const a = toMin(root.dataset.from) ?? 0, b = toMin(root.dataset.to) ?? 24 * 60 - ls;
      pop.setAttribute('role', 'listbox'); pop.setAttribute('aria-label', 'Vaqtni tanlang'); pop.tabIndex = -1;
      const opts = []; for (let t = a; t <= b; t += ls) opts.push(`<div class="fx-timefield__opt" role="option" id="${pid}-${t}" data-min="${t}" aria-selected="false">${pad(Math.floor(t / 60))}:${pad(t % 60)}</div>`);
      pop.innerHTML = opts.join('');
      const O = () => [...pop.querySelectorAll('[role="option"]')];
      const act = o => { for (const x of O()) x.toggleAttribute('data-active', x === o); if (o) { pop.setAttribute('aria-activedescendant', o.id); o.scrollIntoView?.({ block: 'nearest' }); } };
      pop.addEventListener('toggle', e => {
        tg.setAttribute('aria-expanded', String(e.newState === 'open')); if (e.newState !== 'open') return;
        const [h, m] = cur(), v = h == null ? null : h * 60 + (m ?? 0);
        for (const o of O()) o.setAttribute('aria-selected', String(+o.dataset.min === v));
        act(O().find(o => +o.dataset.min === v) || O().find(o => v != null && +o.dataset.min >= v) || O()[0]); pop.focus();
      });
      const pickO = o => { if (!o) return; apply(Math.floor(+o.dataset.min / 60), +o.dataset.min % 60); pop.hidePopover(); segs[0].focus(); };
      pop.addEventListener('click', e => pickO(e.target.closest('[role="option"]')));
      pop.addEventListener('keydown', e => {
        const L = O(), i = L.findIndex(o => o.hasAttribute('data-active')), k = e.key;
        const n = k === 'ArrowDown' ? i + 1 : k === 'ArrowUp' ? i - 1 : k === 'Home' ? 0 : k === 'End' ? L.length - 1 : k === 'PageDown' ? i + 4 : k === 'PageUp' ? i - 4 : null;
        if (n != null) { e.preventDefault(); act(L[Math.max(0, Math.min(L.length - 1, n))]); }
        else if (k === 'Enter' || k === ' ') { e.preventDefault(); pickO(L[i]); }
      });
    } else {
      pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Vaqtni siferblatdan tanlang');
      pop.innerHTML = '<div class="fx-timefield__readout"><button type="button" class="fx-timefield__unit" data-unit="h" aria-pressed="true"></button><span aria-hidden="true">:</span><button type="button" class="fx-timefield__unit" data-unit="m" aria-pressed="false"></button></div><div class="fx-timefield__face" role="radiogroup"><span class="fx-timefield__hand" aria-hidden="true"></span></div>';
      const face = pop.querySelector('.fx-timefield__face'), hand = face.firstElementChild, U = [...pop.querySelectorAll('.fx-timefield__unit')];
      let mode = 'h', H = 9, M = 0;
      const items = () => mode === 'h' ? [12, ...Array.from({ length: 11 }, (_, i) => i + 1), 0, ...Array.from({ length: 11 }, (_, i) => i + 13)] : Array.from({ length: 12 }, (_, i) => i * 5);
      const draw = (focus) => {
        U[0].textContent = pad(H); U[1].textContent = pad(M); U.forEach(u => u.setAttribute('aria-pressed', String(u.dataset.unit === mode)));
        U[0].setAttribute('aria-label', `Soat: ${pad(H)}`); U[1].setAttribute('aria-label', `Daqiqa: ${pad(M)}`);
        face.setAttribute('aria-label', mode === 'h' ? 'Soat' : 'Daqiqa'); face.dataset.mode = mode;
        const val = mode === 'h' ? H : M - (M % 5);
        face.replaceChildren(hand, ...items().map((v, i) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-timefield__num'; b.setAttribute('role', 'radio'); b.dataset.v = v;
          b.style.setProperty('--_i', i % 12); if (mode === 'h' && i >= 12) b.dataset.inner = '';
          b.textContent = mode === 'm' ? pad(v) : v === 0 ? '00' : String(v); b.setAttribute('aria-label', mode === 'h' ? `${pad(v)} soat` : `${pad(v)} daqiqa`);
          b.setAttribute('aria-checked', String(v === val)); b.tabIndex = v === val ? 0 : -1; return b;
        }));
        const idx = items().indexOf(val); hand.style.setProperty('--_i', idx % 12); hand.toggleAttribute('data-inner', mode === 'h' && idx >= 12);
        if (focus) face.querySelector('[tabindex="0"]')?.focus();
      };
      pop.addEventListener('toggle', e => {
        tg.setAttribute('aria-expanded', String(e.newState === 'open')); if (e.newState !== 'open') return;
        const [h, m] = cur(); H = h ?? 9; M = m ?? 0; mode = 'h'; draw(true);
      });
      const choose = v => {
        if (mode === 'h') { H = v; apply(H, M); mode = 'm'; draw(true); }
        else { M = v; apply(H, M); pop.hidePopover(); segs[1]?.focus(); }
      };
      face.addEventListener('click', e => { const b = e.target.closest('.fx-timefield__num'); if (b) choose(+b.dataset.v); });
      pop.addEventListener('click', e => { const u = e.target.closest('.fx-timefield__unit'); if (u) { mode = u.dataset.unit; draw(true); } });
      face.addEventListener('keydown', e => {
        const b = e.target.closest('.fx-timefield__num'); if (!b) return;
        const L = items(), i = L.indexOf(+b.dataset.v), k = e.key;
        const d = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 0;
        if (d) { e.preventDefault(); const sorted = [...L].sort((x, y) => x - y), j = (sorted.indexOf(+b.dataset.v) + d + sorted.length) % sorted.length; if (mode === 'h') H = sorted[j]; else M = sorted[j]; apply(H, M); draw(true); }
        else if (k === 'Enter' || k === ' ') { e.preventDefault(); choose(+b.dataset.v); }
      });
    }
  }
  const init = root.dataset.value; if (init) { const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(init); if (m) { segs.forEach((s, i) => paint(s, Math.min(+m[i + 1] || 0, P[s.dataset.part].max))); hid.value = segs.map(get).map(pad).join(':'); } }
  else segs.forEach(s => { const v = get(s); paint(s, v); });
}

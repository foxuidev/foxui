// JSON maydoni (4.90): <div class="fx-jsonfield" data-fx-jsonfield [data-indent="2"] [data-required]>
//   <div class="fx-jsonfield__box"><ol class="fx-jsonfield__gutter" aria-hidden="true"></ol><textarea class="fx-jsonfield__input" name="…" spellcheck="false"></textarea></div>
//   <p class="fx-jsonfield__error" id="…" aria-live="polite"></p></div>
// Yozilayotganda qator raqamlari yangilanadi; fokusdan chiqqanda (blur) yoki Ctrl+Shift+F — tekshiradi: toʻgʻri boʻlsa formatlaydi,
// xato boʻlsa aria-invalid, xato qatori raqami «!» bilan va pastda «3-qator, 5-ustun: …» matni. [data-json="format"] tugmasi — formatlash.
// Hodisa «fx-json-change» {valid, value, error}. element.fxJson = { get(), set(obj|matn), format() }.
export function jsonfield(root) {
  if (root.fxJson) return;
  const ta = root.querySelector('.fx-jsonfield__input'), gut = root.querySelector('.fx-jsonfield__gutter'), err = root.querySelector('.fx-jsonfield__error');
  if (!ta) return;
  const ind = +root.dataset.indent || 2;
  if (err) { if (!err.id) err.id = 'fxj' + Math.random().toString(36).slice(2, 7); ta.setAttribute('aria-describedby', [ta.getAttribute('aria-describedby'), err.id].filter(Boolean).join(' ')); }
  const lines = () => {
    if (!gut) return; const n = ta.value.split('\n').length;
    if (gut.childElementCount !== n) gut.replaceChildren(...Array.from({ length: n }, (_, i) => Object.assign(document.createElement('li'), { textContent: i + 1 })));
  };
  const where = (msg, text) => { // V8: «… at position 42» yoki «(line 3 column 5)»; Firefox: «at line 3 column 5»
    let m = /line (\d+) column (\d+)/i.exec(msg); if (m) return [+m[1], +m[2]];
    m = /position (\d+)/i.exec(msg); if (m) { const before = text.slice(0, +m[1]).split('\n'); return [before.length, before.at(-1).length + 1]; }
    return [text.split('\n').length, 1];
  };
  const uz = msg => {
    if (/Unexpected end/i.test(msg)) return 'matn kutilmaganda tugadi (yopuvçi qavs yöqmi?)';
    const t = /token '?([^'\s,])'?/.exec(msg); if (t) return `kutilmagan belgi «${t[1]}»`;
    if (/double-quoted/i.test(msg)) return 'xususiyat nomi qöştirnoqda bölişi kerak (oxirgi vergul ortiqçami?)';
    if (/Expected/i.test(msg)) return 'vergul, ikki nuqta yoki qavs yetişmaydi';
    return 'notöğri JSON';
  };
  let state = { valid: true, value: null, error: null };
  const mark = (line) => { for (const li of gut?.children || []) li.toggleAttribute('data-error', +li.textContent === line); };
  const check = (format, fire = true) => {
    const t = ta.value;
    if (!t.trim()) {
      state = { valid: !root.hasAttribute('data-required'), value: null, error: root.hasAttribute('data-required') ? 'Maydon böş — JSON kiriting' : null };
    } else {
      try { const v = JSON.parse(t); state = { valid: true, value: v, error: null }; if (format) { const f = JSON.stringify(v, null, ind); if (f !== t) ta.value = f; } }
      catch (e) { const [l, c] = where(e.message, t); state = { valid: false, value: null, error: `${l}-qator, ${c}-ustun: ${uz(e.message)}`, line: l }; }
    }
    lines();
    ta.setAttribute('aria-invalid', String(!state.valid)); root.toggleAttribute('data-invalid', !state.valid);
    ta.style.setProperty('--_line', state.line ? state.line - 1 : 0); mark(state.line || 0);
    if (err) err.textContent = state.error || '';
    ta.setCustomValidity(state.error || '');
    if (fire) root.dispatchEvent(new CustomEvent('fx-json-change', { bubbles: true, detail: { valid: state.valid, value: state.value, error: state.error } }));
    return state.valid;
  };
  ta.spellcheck = false; ta.autocomplete = 'off'; ta.setAttribute('autocapitalize', 'off');
  ta.addEventListener('input', () => { lines(); if (root.hasAttribute('data-invalid')) { try { JSON.parse(ta.value); check(false); } catch { /* xato hali bor — blur'da yangilanadi */ } } });
  ta.addEventListener('blur', () => check(true));
  ta.addEventListener('scroll', () => { if (gut) gut.scrollTop = ta.scrollTop; });
  ta.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') { e.preventDefault(); check(true); } });
  root.addEventListener('click', e => { if (e.target.closest('[data-json="format"]')) { check(true); ta.focus(); } });
  root.fxJson = { get: () => (check(false, false) ? state.value : undefined), set: v => { ta.value = typeof v === 'string' ? v : JSON.stringify(v, null, ind); check(true); }, format: () => check(true) };
  lines(); if (ta.value.trim()) check(true, false);
}

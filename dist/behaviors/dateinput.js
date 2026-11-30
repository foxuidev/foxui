// Sana maydoni (#1): KK.OO.YYYY niqobi bilan yozib kiritiladi (nuqtalar oʻzi qoʻyiladi), toʻliq sana tekshiriladi (mavjudligi, min/max, oʻchirilgan kun).
// Ulanish: <span class="fx-input-group fx-dateinput" data-fx-dateinput data-value="2026-10-17" data-min data-max data-disabled data-off-days>
//   <input class="fx-input-group__control" name="tugilgan" inputmode="numeric" placeholder="KK.OO.YYYY"> </span>
// Formaga ISO (YYYY-MM-DD) yashirin input orqali ketadi (name matn maydonidan koʻchiriladi). «change» — yashirin inputdan (target.value = ISO),
// «fx-date» — ildizdan (detail.value). element.fxSetDate(iso) tashqaridan qoʻyadi. Xato matni maydon ichidagi .fx-hint ga yoziladi (rang yolgʻiz emas).
export function dateinput(root) {
  const txt = root.querySelector('input:not([type="hidden"])');
  if (!txt || root.fxSetDate) return;
  let hid = root.querySelector('input[type="hidden"]');
  if (!hid) { hid = document.createElement('input'); hid.type = 'hidden'; root.append(hid); }
  if (txt.name) { hid.name = txt.name; txt.removeAttribute('name'); }
  const field = root.closest('.fx-field'), hint = field?.querySelector('.fx-hint'), hint0 = hint?.textContent;
  const dis = new Set((root.dataset.disabled || '').split(',').map(s => s.trim()).filter(Boolean));
  const off = new Set((root.dataset.offDays || '').split(',').map(s => +s.trim()).filter(Boolean));
  const fmt = digits => { const d = digits.slice(0, 8); let o = d.slice(0, 2); if (d.length > 2) o += '.' + d.slice(2, 4); if (d.length > 4) o += '.' + d.slice(4); return o; };
  const toIso = s => { const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(s); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
  function problem(iso) {
    const d = fxdParse(iso); if (!d) return 'Bunday sana yöq';
    const a = fxdParse(root.dataset.min), b = fxdParse(root.dataset.max);
    if (a && d < a) return `Sana ${fxdShow(a)} dan oldin bölmasin`;
    if (b && d > b) return `Sana ${fxdShow(b)} dan keyin bölmasin`;
    if (dis.has(iso) || off.has(fxdDow(d) + 1)) return 'Bu sana tanlanmaydi';
    return '';
  }
  function flag(msg) {
    txt.toggleAttribute('aria-invalid', !!msg); if (!msg) txt.removeAttribute('aria-invalid'); else txt.setAttribute('aria-invalid', 'true');
    if (field) field.toggleAttribute('data-invalid', !!msg);
    if (hint && hint0 != null) hint.textContent = msg || hint0;
  }
  function commit(iso) {
    if (hid.value === iso) return;
    hid.value = iso;
    hid.dispatchEvent(new Event('change', { bubbles: true }));
    root.dispatchEvent(new CustomEvent('fx-date', { bubbles: true, detail: { value: iso } }));
  }
  function sync(final) {
    const v = txt.value;
    if (!v) { flag(''); return commit(''); }
    if (v.length < 10) { flag(final ? 'Sanani KK.OO.YYYY koʻrinishida kiriting' : ''); return commit(''); }
    const iso = toIso(v), msg = iso ? problem(iso) : 'Sanani KK.OO.YYYY koʻrinishida kiriting';
    flag(msg); commit(msg ? '' : iso);
  }
  txt.addEventListener('input', () => {
    const pos = txt.selectionStart ?? txt.value.length, before = txt.value.slice(0, pos).replace(/\D/g, '').length;
    const f = fmt(txt.value.replace(/\D/g, '')); txt.value = f;
    let p = 0, c = 0; while (p < f.length && c < before) { if (/\d/.test(f[p])) c++; p++; }
    if (document.activeElement === txt) txt.setSelectionRange(p, p);
    sync(false);
  });
  txt.addEventListener('blur', () => sync(true));
  txt.addEventListener('change', e => e.stopPropagation());
  root.fxSetDate = iso => { const d = fxdParse(iso); txt.value = d ? fxdShow(d) : ''; if (d) flag(problem(iso)); else flag(''); commit(d && !problem(iso) ? iso : ''); };
  if (!txt.hasAttribute('placeholder')) txt.placeholder = 'KK.OO.YYYY';
  txt.setAttribute('inputmode', 'numeric'); txt.setAttribute('autocomplete', 'off'); txt.maxLength = 10;
  const init = root.dataset.value; if (init) { const d = fxdParse(init); if (d) { txt.value = fxdShow(d); hid.value = init; } }
  else if (txt.value) { txt.value = fmt(txt.value.replace(/\D/g, '')); const i = toIso(txt.value); if (i && !problem(i)) hid.value = i; }
}

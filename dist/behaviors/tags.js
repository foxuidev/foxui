// Teg kiritish: Enter/vergul — qo'shadi, bo'sh maydonda Backspace — oxirgisini olib tashlaydi, joylangan matn bo'linadi, takror yo'q,
// fokus ketganda yozilgan matn teg bo'ladi. Ulanish: <div class="fx-tags" data-fx-tags data-max="8"> chiplar <input class="fx-tags__input"> <input type="hidden">.
export function tags(root) {
  const input = root.querySelector('.fx-tags__input'); if (!input) return;
  const hidden = root.querySelector('input[type="hidden"]'), max = +root.dataset.max || Infinity;
  const live = document.createElement('span'); live.className = 'fx-sr-only'; live.setAttribute('aria-live', 'polite'); root.append(live);
  const chips = () => [...root.querySelectorAll('.fx-chip')];
  const sync = () => { const v = chips().map(c => c.dataset.value); if (hidden) hidden.value = v.join(','); root.toggleAttribute('data-full', v.length >= max); root.dispatchEvent(new CustomEvent('fx-tags-change', { bubbles: true, detail: { values: v } })); };
  const make = t => { const c = document.createElement('span'); c.className = 'fx-chip'; c.dataset.type = 'tag'; c.dataset.value = t; c.append(t + ' ');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-chip__remove'; b.setAttribute('aria-label', 'Olib taşlaş: ' + t); b.textContent = '×'; c.append(b); return c; };
  const add = raw => { const t = raw.trim(); if (!t || chips().length >= max || chips().some(c => c.dataset.value.toLocaleLowerCase('uz') === t.toLocaleLowerCase('uz'))) return false;
    input.before(make(t)); live.textContent = 'Qöşildi: ' + t; sync(); return true; };
  const remove = c => { live.textContent = 'Olib taşlandi: ' + c.dataset.value; c.remove(); sync(); };
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); if (add(input.value)) input.value = ''; else if (e.key === ',') input.value = input.value.replace(/,/g, ''); }
    else if (e.key === 'Backspace' && !input.value) { const l = chips().at(-1); if (l) remove(l); }
  });
  input.addEventListener('paste', e => { const t = e.clipboardData?.getData('text'); if (!t || !/[,;\n\t]/.test(t)) return; e.preventDefault(); for (const p of t.split(/[,;\n\t]+/)) add(p); });
  input.addEventListener('blur', () => { if (add(input.value)) input.value = ''; });
  root.addEventListener('click', e => { const b = e.target.closest('.fx-chip__remove'); if (b) { remove(b.closest('.fx-chip')); input.focus(); } else if (e.target === root) input.focus(); });
  sync();
}

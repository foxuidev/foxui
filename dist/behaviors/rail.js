// Rels telefonda — «Yana» (Fox OS 21.10: 7 band 390 px'ga sigʻmay, CRM ekrandan chiqib ketardi).
// <nav class="fx-rail" data-fx-rail data-max="5"> — tor ekranda (≤ 840 px, pastki panel) koʻpi bilan data-max ta band koʻrinadi:
// boshidagi bandlar + data-pin bandlar (doim koʻrinadi, oʻz joyida — masalan oxirgi CRM) + «Yana». Qolganlari «Yana» varagʻida (popover).
// Joriy sahifa varaqdagi bandda boʻlsa — «Yana» tanlangan koʻrinadi. Keng ekranda hech narsa oʻzgarmaydi. JS boʻlmasa — panel yonga suriladi.
// data-more-label — tugma yozuvi (standart «Yana»).
const DOTS = '<svg viewBox="0 0 256 256" aria-hidden="true"><circle cx="60" cy="128" r="16"/><circle cx="128" cy="128" r="16"/><circle cx="196" cy="128" r="16"/></svg>';
let n = 0;
export function rail(root) {
  // foydalanuvchi pinlari (.fx-rail__pins, Ustoz 21.10) — asosiy bandlar emas: telefonda «Yana» varagʻining «Pinlar» qismida
  const items = [...root.querySelectorAll('.fx-rail__item')].filter(i => !i.closest('.fx-rail__sheet, .fx-rail__foot, .fx-rail__pins'));
  const pinsBox = root.querySelector('.fx-rail__pins');
  const max = Math.max(3, Number(root.dataset.max) || 5);
  if (items.length <= max && !pinsBox) return;
  const pinned = items.filter(i => i.hasAttribute('data-pin'));
  const keep = new Set(items.length > max - (pinsBox ? 1 : 0) ? [...items.filter(i => !i.hasAttribute('data-pin')).slice(0, Math.max(1, max - 1 - pinned.length)), ...pinned] : items);
  const over = items.filter(i => !keep.has(i));

  const id = `${root.id || 'fx-rail'}-yana-${++n}`;
  const more = document.createElement('button');
  more.type = 'button'; more.className = 'fx-rail__item fx-rail__more'; more.hidden = true;
  more.setAttribute('popovertarget', id); more.setAttribute('aria-haspopup', 'menu');
  more.innerHTML = `<span class="fx-rail__icon">${DOTS}${DOTS}</span><span class="fx-rail__label">${root.dataset.moreLabel || 'Yana'}</span>`;
  // «Yana» — oxirgi koʻrinadigan erkin banddan keyin (pin qilingan bandlar oʻz joyida, masalan oxirida qoladi)
  const lastFree = items.filter(i => keep.has(i) && !i.hasAttribute('data-pin')).at(-1) || items.at(-1);
  lastFree.after(more);

  const sheet = document.createElement('div');
  sheet.className = 'fx-rail__sheet'; sheet.id = id; sheet.setAttribute('popover', '');
  sheet.setAttribute('aria-label', root.dataset.moreLabel || 'Yana');
  for (const i of over) { const c = i.cloneNode(true); c.removeAttribute('id'); c.removeAttribute('data-tip'); sheet.append(c); }
  // pinlar — varaq ochilganda joriy holatdan (ilova relsni qayta chizsa ham yangisi chiqadi)
  const pinsK = document.createElement('p'); pinsK.className = 'fx-rail__sheet-k'; pinsK.textContent = 'Pinlar';
  const pinSlot = document.createElement('div'); pinSlot.className = 'fx-rail__sheet-pins';
  if (pinsBox) sheet.append(pinsK, pinSlot);
  const pinItems = () => [...(root.querySelector('.fx-rail__pins')?.querySelectorAll(':scope > .fx-rail__item') || [])];
  const fillPins = () => { const l = pinItems(); pinsK.hidden = pinSlot.hidden = !l.length; pinSlot.replaceChildren(...l.map(i => { const c = i.cloneNode(true); c.removeAttribute('id'); c.removeAttribute('draggable'); return c; })); };
  sheet.addEventListener('toggle', e => { if (e.newState === 'open') fillPins(); });
  fillPins();
  sheet.addEventListener('click', e => { if (e.target.closest('.fx-rail__item')) sheet.hidePopover?.(); });
  root.append(sheet);

  const mq = matchMedia('(max-width: 839.98px)');
  const apply = () => {
    const on = mq.matches;
    for (const i of over) i.hidden = on;
    more.hidden = !on || (!over.length && !pinItems().length);
    if (on && over.some(i => i.hasAttribute('aria-current'))) more.setAttribute('aria-current', 'true'); else more.removeAttribute('aria-current');
    if (!on && sheet.matches(':popover-open')) sheet.hidePopover();
  };
  mq.addEventListener('change', apply);
  apply();
}

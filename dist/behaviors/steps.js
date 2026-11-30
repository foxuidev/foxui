// Bosiladigan qadamlar (4.141): <ol class="fx-steps" data-fx-steps data-clickable [="all"]> … .fx-steps__item[data-state="done"] / [aria-current="step"] …
// Oʻtilgan (va joriy) qadamlar tugmaga aylanadi — bosilsa shu qadamga qaytiladi (keyingilar yoʻqolmaydi: erishilgan eng uzoq qadamgacha bosish mumkin).
// data-clickable="all" — hamma qadam bosiladi (erkin tartibli forma). Kelajakdagi qadam — aria-disabled tugma. ← → (Home/End) — qadam tugmalari orasida.
// Har tugma aria-label: «2-qadam: Toʻlov, bajarildi». Hodisa «fx-steps-change» {index, label} (preventDefault — oʻtishni bekor qiladi). element.fxStep(i).
export function steps(root) {
  if (root.fxStep || !root.hasAttribute('data-clickable')) return;
  const all = root.dataset.clickable === 'all';
  const items = [...root.querySelectorAll(':scope > .fx-steps__item')];
  const lbl = it => (it.querySelector('.fx-steps__label') || it).textContent.trim();
  let cur = items.findIndex(i => i.getAttribute('aria-current') === 'step'); if (cur < 0) cur = items.filter(i => i.dataset.state === 'done').length;
  let reached = Math.max(cur, ...items.map((i, k) => (i.dataset.state === 'done' ? k : -1)));
  const btns = items.map(it => {
    let b = it.querySelector(':scope > button');
    if (!b && !it.querySelector(':scope > a')) { b = document.createElement('button'); b.type = 'button'; b.append(...[...it.childNodes]); it.append(b); }
    return b;
  });
  const paint = () => items.forEach((it, k) => {
    const b = btns[k]; if (!b) return;
    const ok = all || k <= reached, st = it.dataset.state === 'done' ? 'bajarildi' : it.dataset.state === 'error' ? 'xato bor' : k === cur ? 'joriy' : ok ? 'körilgan' : 'hali oçilmagan';
    if (k === cur) it.setAttribute('aria-current', 'step'); else it.removeAttribute('aria-current');
    b.setAttribute('aria-label', `${k + 1}-qadam: ${lbl(it)}, ${st}`);
    if (ok) b.removeAttribute('aria-disabled'); else b.setAttribute('aria-disabled', 'true');
    if (k === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  const go = (k, focus) => {
    if (k === cur || k < 0 || k >= items.length || (!all && k > reached)) return;
    const ev = new CustomEvent('fx-steps-change', { bubbles: true, cancelable: true, detail: { index: k, label: lbl(items[k]), from: cur } });
    if (!root.dispatchEvent(ev)) return;
    cur = k; reached = Math.max(reached, k); paint(); if (focus) btns[k]?.focus();
  };
  root.addEventListener('click', e => { const b = e.target.closest('.fx-steps__item > button'); if (!b || b.getAttribute('aria-disabled') === 'true') return; go(btns.indexOf(b)); });
  root.addEventListener('keydown', e => {
    const b = e.target.closest?.('.fx-steps__item > button'); if (!b) return;
    const L = btns.filter(x => x && x.getAttribute('aria-disabled') !== 'true'), i = L.indexOf(b), v = root.dataset.orientation === 'vertical';
    const n = e.key === (v ? 'ArrowDown' : 'ArrowRight') ? i + 1 : e.key === (v ? 'ArrowUp' : 'ArrowLeft') ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? L.length - 1 : null;
    if (n == null || !L.length) return; e.preventDefault(); L[(n + L.length) % L.length].focus();
  });
  root.fxStep = k => go(k);
  root.fxDone = k => { const it = items[k]; if (!it) return; it.dataset.state = 'done'; reached = Math.max(reached, k + 1 < items.length ? k + 1 : k); paint(); };
  paint();
}

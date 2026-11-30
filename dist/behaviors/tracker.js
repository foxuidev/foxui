// Tracker (4.129): <div class="fx-tracker" data-fx-tracker> … <ol class="fx-tracker__bars" aria-label> <li class="fx-tracker__bar" data-status="ok|warn|down|none"
// aria-label="12-okt: ishladi, 100 %"> … Bitta Tab nuqtasi (roving tabindex), ← → Home End bilan kunlar boʻylab yuradi, maslahat (role=tooltip,
// aria-describedby) hover va fokusda chiqadi, Esc yopadi. Matn — aria-label (yoki data-tip), rang yolgʻiz belgi emas.
export function tracker(root) {
  const box = root.querySelector('.fx-tracker__bars'); if (!box) return;
  const bars = [...box.querySelectorAll('.fx-tracker__bar')];
  const tip = Object.assign(document.createElement('div'), { className: 'fx-tracker__tip', hidden: true, id: `fx-trk-${Math.random().toString(36).slice(2, 8)}` });
  tip.setAttribute('role', 'tooltip'); box.append(tip);
  const text = b => b.dataset.tip || b.getAttribute('aria-label') || '';
  const show = b => {
    if (!b) { tip.hidden = true; return; }
    tip.textContent = text(b); tip.hidden = false;
    const bw = box.clientWidth, tw = tip.offsetWidth, x = b.offsetLeft + b.offsetWidth / 2;
    tip.style.insetInlineStart = `${Math.min(Math.max(x - tw / 2, 0), Math.max(bw - tw, 0))}px`;
    for (const x of bars) x.toggleAttribute('aria-describedby', false);
    b.setAttribute('aria-describedby', tip.id);
  };
  const go = (i, focus = true) => { const b = bars[(i + bars.length) % bars.length]; for (const x of bars) x.tabIndex = x === b ? 0 : -1; if (focus) b.focus(); show(b); };
  bars.forEach((b, i) => { b.tabIndex = i === bars.length - 1 ? 0 : -1; if (!b.hasAttribute('role')) b.setAttribute('role', 'img'); });
  box.addEventListener('pointerover', e => { const b = e.target.closest('.fx-tracker__bar'); if (b) show(b); });
  box.addEventListener('pointerleave', () => { if (!box.contains(document.activeElement)) show(null); });
  box.addEventListener('focusin', e => { const b = e.target.closest('.fx-tracker__bar'); if (b) show(b); });
  box.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget)) show(null); });
  box.addEventListener('keydown', e => {
    const i = bars.indexOf(document.activeElement); if (i < 0) return;
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: bars.length - 1 }[e.key];
    if (e.key === 'Escape') { show(null); return; }
    if (to === undefined) return;
    e.preventDefault(); go(Math.max(0, Math.min(bars.length - 1, to)));
  });
}

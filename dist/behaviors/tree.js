// Daraxt: sudrab koʻchirish va qayta nomlash (4.136). Ulanish: <ul class="fx-tree" data-fx-tree data-dnd data-rename aria-label="…">.
// Sichqoncha: bandni (papka yoki fayl) sudrab papkaga tashlash — ichiga, faylga — undan keyin. Klaviatura muqobili: Ctrl+X — bandni «olish»,
// boshqa papkaga (yoki faylga) oʻtib Ctrl+V — koʻchirish, Esc — bekor. Holat yashirin jonli hududda soʻz bilan aytiladi.
// F2 (yoki ikki marta bosish, data-rename) — joyida qayta nomlash: Enter saqlaydi, Esc bekor qiladi; boʻsh nom qabul qilinmaydi.
// Hodisalar: «fx-tree-move» {item, from, to, position} va «fx-tree-rename» {item, old, name} — ikkalasi bekor qilinishi mumkin (preventDefault).
export function tree(root) {
  if (root.fxTree) return;
  const dnd = root.hasAttribute('data-dnd'), ren = root.hasAttribute('data-rename');
  const live = document.createElement('span'); live.className = 'fx-sr-only'; live.setAttribute('aria-live', 'polite'); root.after(live);
  const say = t => { live.textContent = ''; live.textContent = t; };
  const items = () => [...root.querySelectorAll('.fx-tree__item')];
  const textNode = it => [...it.childNodes].reverse().find(n => n.nodeType === 3 && n.textContent.trim());
  const name = it => (textNode(it)?.textContent || it.textContent).trim();
  const li = it => it.closest('li');
  const isFolder = it => it.tagName === 'SUMMARY';
  const parentFolder = l => l.parentElement.closest('li')?.querySelector(':scope > details > summary') || null;
  if (dnd) for (const it of items()) { it.draggable = true; if (!it.hasAttribute('aria-describedby')) it.setAttribute('aria-keyshortcuts', 'Control+X Control+V F2'); }
  const canMove = (src, tgt) => src && tgt && src !== tgt && !li(src).contains(li(tgt));
  const move = (src, tgt, how) => {
    if (!canMove(src, tgt)) { say('Bu joyga köçirib bölmaydi'); return false; }
    const from = parentFolder(li(src)), into = how === 'into' && isFolder(tgt);
    const ev = new CustomEvent('fx-tree-move', { bubbles: true, cancelable: true, detail: { item: src, from, to: into ? tgt : parentFolder(li(tgt)), position: into ? 'into' : 'after' } });
    if (!root.dispatchEvent(ev)) return false;
    if (into) { const d = tgt.parentElement; let ul = d.querySelector(':scope > ul'); if (!ul) { ul = document.createElement('ul'); d.append(ul); } ul.append(li(src)); if (!d.open) { d.dataset.instant = ''; d.open = true; setTimeout(() => delete d.dataset.instant, 50); } }
    else li(tgt).after(li(src));
    src.focus();
    say(`«${name(src)}» ${into ? `«${name(tgt)}» papkasiga` : `«${name(tgt)}» dan keyin`} köçirildi`);
    return true;
  };
  // --- sichqoncha bilan sudrash
  let drag = null;
  const clearMarks = () => root.querySelectorAll('[data-drop]').forEach(x => x.removeAttribute('data-drop'));
  if (dnd) {
    root.addEventListener('dragstart', e => { const it = e.target.closest?.('.fx-tree__item'); if (!it) return; drag = it; it.dataset.dragging = ''; e.dataTransfer?.setData('text/plain', name(it)); if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'; });
    root.addEventListener('dragover', e => {
      const t = e.target.closest?.('.fx-tree__item'); if (!drag || !t) return;
      clearMarks(); if (!canMove(drag, t)) return;
      e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; t.dataset.drop = isFolder(t) ? 'into' : 'after';
    });
    root.addEventListener('dragleave', e => { const t = e.target.closest?.('.fx-tree__item'); if (t && !t.contains(e.relatedTarget)) t.removeAttribute('data-drop'); });
    root.addEventListener('drop', e => { const t = e.target.closest?.('.fx-tree__item'); if (!drag || !t) return; e.preventDefault(); const how = t.dataset.drop; clearMarks(); move(drag, t, how || 'after'); });
    root.addEventListener('dragend', () => { if (drag) delete drag.dataset.dragging; drag = null; clearMarks(); });
  }
  // --- klaviatura: Ctrl+X / Ctrl+V / Esc, F2
  let cut = null;
  const startRename = it => {
    if (!ren || it.querySelector('.fx-tree__rename')) return;
    const tn = textNode(it); if (!tn) return;
    const old = tn.textContent.trim(), inp = document.createElement('input');
    inp.className = 'fx-tree__rename'; inp.value = old; inp.setAttribute('aria-label', `Yangi nom: ${old}`); inp.size = Math.max(6, old.length + 2);
    tn.replaceWith(inp); it.dataset.renaming = ''; inp.focus(); inp.setSelectionRange(0, old.replace(/\.[^.]+$/, '').length || old.length);
    let done = false;
    const finish = save => {
      if (done) return; const v = inp.value.trim();
      if (save && !v) { inp.setAttribute('aria-invalid', 'true'); say('Nom böş bölişi mumkin emas'); inp.focus(); return; }
      done = true; const nn = document.createTextNode(save ? v : old);
      inp.replaceWith(nn); delete it.dataset.renaming; it.focus();
      if (save && v !== old) {
        const ev = new CustomEvent('fx-tree-rename', { bubbles: true, cancelable: true, detail: { item: it, old, name: v } });
        if (!root.dispatchEvent(ev)) { nn.textContent = old; say('Nom özgarmadi'); } else say(`Nom özgartirildi: ${v}`);
      }
    };
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); finish(false); } });
    inp.addEventListener('keyup', e => { e.stopPropagation(); if (e.key === ' ') e.preventDefault(); });
    inp.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
    inp.addEventListener('blur', () => finish(true));
  };
  root.addEventListener('keydown', e => {
    const it = e.target.closest?.('.fx-tree__item'); if (!it || e.target !== it) return;
    const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (k === 'f2' && ren) { e.preventDefault(); startRename(it); }
    else if (dnd && ctrl && k === 'x') { e.preventDefault(); if (cut) delete cut.dataset.cut; cut = it; it.dataset.cut = ''; say(`«${name(it)}» olindi. Papkaga öting va Ctrl+V bosing, bekor qiliş — Esc`); }
    else if (dnd && ctrl && k === 'v' && cut) { e.preventDefault(); const c = cut; if (move(c, it, isFolder(it) ? 'into' : 'after')) { delete c.dataset.cut; cut = null; } }
    else if (k === 'escape' && cut) { e.preventDefault(); delete cut.dataset.cut; say(`«${name(cut)}» köçiriş bekor qilindi`); cut = null; }
  });
  if (ren) root.addEventListener('dblclick', e => { const it = e.target.closest?.('.fx-tree__item'); if (it && !e.target.closest('.fx-tree__rename')) { e.preventDefault(); startRename(it); } });
  root.fxTree = { move: (a, b, how) => move(a, b, how || (isFolder(b) ? 'into' : 'after')), rename: startRename };
}

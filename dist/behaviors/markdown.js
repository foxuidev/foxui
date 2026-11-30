// Markdown muharrir (4.91): <div class="fx-markdown" data-fx-markdown> — tablar (fx-tabs: «Yozish» → textarea paneli, «Koʻrish» →
// .fx-markdown__preview paneli), formatlash paneli [data-md="bold|italic|heading|link|code|quote|ul|ol|task|mention"], textarea.fx-markdown__input.
// Tugmalar va Ctrl+B / Ctrl+I / Ctrl+K tanlangan matnni oʻraydi (Ctrl+Z bilan qaytadi — execCommand insertText). Roʻyxat ichida Enter keyingi
// bandni davom ettiradi (boʻsh bandda — tugatadi). Ctrl+Enter — «fx-markdown-submit». Fayl tashlash/joylash yoki [type=file] —
// «![nomi](yuklanmoqda-N)» qoʻyiladi va «fx-markdown-file» (cancelable, detail {file, done(url)}) yuboriladi; ilova e.preventDefault()
// qilib yuklagach done(url) chaqiradi (aks holda namuna uchun blob: manzil). «Koʻrish» — xavfsiz HTML (avval hammasi ekranlanadi).
function fxmdInline(s) {
  const safe = u => /^(https?:|mailto:|blob:|#|\/)/i.test(u) ? u.replace(/"/g, '%22') : '#';
  return s
    .replace(/`([^`]+)`/g, (_, c) => `<code>${c}</code>`)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, a, u) => /^(https?:|blob:)/i.test(u) ? `<img src="${safe(u)}" alt="${a}">` : `<span class="fx-markdown__empty">[${a || 'rasm'} — yuklanmoqda]</span>`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${safe(u)}" rel="noopener noreferrer">${t}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w*])[*_]([^*_\n]+)[*_](?=[^\w*]|$)/g, '$1<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/(^|[\s(])@([\p{L}\d_.-]+)/gu, '$1<span class="fx-markdown__mention">@$2</span>');
}
function fxmdRender(src) {
  const esc = src.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const lines = esc.split('\n'), out = []; let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) { const buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); i++; out.push(`<pre><code>${buf.join('\n')}</code></pre>`); continue; }
    let m;
    if ((m = /^(#{1,4})\s+(.*)$/.exec(l))) { out.push(`<h${m[1].length + 1}>${fxmdInline(m[2])}</h${m[1].length + 1}>`); i++; continue; }
    if (/^(-{3,}|\*{3,})\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (/^&gt;\s?/.test(l)) { const buf = []; while (i < lines.length && /^&gt;\s?/.test(lines[i])) buf.push(lines[i++].replace(/^&gt;\s?/, '')); out.push(`<blockquote><p>${fxmdInline(buf.join('<br>'))}</p></blockquote>`); continue; }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const ordered = /^\s*\d+\./.test(l), buf = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
        const t = lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''), task = /^\[( |x)\]\s+/i.exec(t);
        buf.push(task ? `<li class="fx-markdown__task"${task[1].toLowerCase() === 'x' ? ' data-done' : ''}><span class="fx-sr-only">${task[1].toLowerCase() === 'x' ? 'Bajarilgan: ' : 'Bajarilmagan: '}</span>${fxmdInline(t.slice(task[0].length))}</li>` : `<li>${fxmdInline(t)}</li>`);
      }
      out.push(`<${ordered ? 'ol' : 'ul'}>${buf.join('')}</${ordered ? 'ol' : 'ul'}>`); continue;
    }
    if (!l.trim()) { i++; continue; }
    const buf = []; while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|&gt;|\s*([-*]|\d+\.)\s+|-{3,}\s*$)/.test(lines[i])) buf.push(lines[i++]);
    out.push(`<p>${fxmdInline(buf.join('<br>'))}</p>`);
  }
  return out.join('\n');
}
export function markdown(root) {
  const ta = root.querySelector('.fx-markdown__input'), pv = root.querySelector('.fx-markdown__preview');
  if (!ta || root.fxMarkdown) return;
  root.fxMarkdown = true;
  const tools = [...root.querySelectorAll('[data-md]')];
  const insert = (text, selA, selB) => {
    ta.focus();
    if (!document.execCommand?.('insertText', false, text)) { ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input', { bubbles: true })); }
    if (selA != null) ta.setSelectionRange(selA, selB ?? selA);
  };
  const wrap = (l, r, ph) => { const a = ta.selectionStart, b = ta.selectionEnd, sel = ta.value.slice(a, b) || ph; insert(l + sel + r, a + l.length, a + l.length + sel.length); };
  const lineStart = () => ta.value.lastIndexOf('\n', ta.selectionStart - 1) + 1;
  const prefixLines = fn => {
    const a = lineStart(), endIdx = ta.value.indexOf('\n', ta.selectionEnd), b = endIdx < 0 ? ta.value.length : endIdx;
    ta.setSelectionRange(a, b); const lines = ta.value.slice(a, b).split('\n'); const t = lines.map((x, k) => fn(k) + x).join('\n'); insert(t, a, a + t.length);
  };
  const act = k => {
    if (k === 'bold') wrap('**', '**', 'qalin matn');
    else if (k === 'italic') wrap('_', '_', 'qiya matn');
    else if (k === 'code') { const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd); sel.includes('\n') ? wrap('```\n', '\n```', '') : wrap('`', '`', 'kod'); }
    else if (k === 'link') { const a = ta.selectionStart, sel = ta.value.slice(a, ta.selectionEnd) || 'havola matni', t = `[${sel}](https://)`; insert(t, a + sel.length + 3, a + t.length - 1); }
    else if (k === 'heading') prefixLines(() => '### ');
    else if (k === 'quote') prefixLines(() => '> ');
    else if (k === 'ul') prefixLines(() => '- ');
    else if (k === 'ol') prefixLines(n => `${n + 1}. `);
    else if (k === 'task') prefixLines(() => '- [ ] ');
    else if (k === 'mention') { const a = ta.selectionStart, pre = a && !/\s/.test(ta.value[a - 1]) ? ' @' : '@'; insert(pre); }
  };
  for (const b of tools) { b.type = 'button'; b.addEventListener('click', () => act(b.dataset.md)); }
  ta.addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.shiftKey && ['b', 'i', 'k'].includes(e.key.toLowerCase())) { e.preventDefault(); act({ b: 'bold', i: 'italic', k: 'link' }[e.key.toLowerCase()]); return; }
    if (mod && e.key === 'Enter') { e.preventDefault(); root.dispatchEvent(new CustomEvent('fx-markdown-submit', { bubbles: true, detail: { value: ta.value } })); return; }
    // Roʻyxatni davom ettirish (mention roʻyxati ochiq boʻlsa — unga tegmaymiz)
    if (e.key === 'Enter' && !e.shiftKey && !mod && ta.getAttribute('aria-expanded') !== 'true' && ta.selectionStart === ta.selectionEnd) {
      const a = lineStart(), line = ta.value.slice(a, ta.selectionStart), m = /^(\s*)([-*] \[[ x]\] |[-*] |(\d+)\. )(.*)$/i.exec(line);
      if (!m) return;
      e.preventDefault();
      if (!m[4].trim()) { ta.setSelectionRange(a, ta.selectionStart); insert(''); return; }
      const next = m[3] ? `${+m[3] + 1}. ` : m[2].replace(/\[x\]/i, '[ ]');
      insert('\n' + m[1] + next);
    }
  });
  // Fayllar: tashlash, joylash, tanlash
  let n = 0;
  const addFiles = files => {
    for (const f of files) {
      const id = `yuklanmoqda-${++n}`, img = f.type.startsWith('image/'), name = f.name || 'skrinshot.png';
      insert(`${ta.selectionStart && ta.value[ta.selectionStart - 1] !== '\n' ? '\n' : ''}${img ? '!' : ''}[${name}](${id})\n`);
      const done = url => { const s = ta.value.replace(`(${id})`, `(${url})`); if (s !== ta.value) { const p = ta.selectionStart; ta.value = s; ta.setSelectionRange(p, p); ta.dispatchEvent(new Event('input', { bubbles: true })); } };
      const ev = new CustomEvent('fx-markdown-file', { bubbles: true, cancelable: true, detail: { file: f, done } });
      root.dispatchEvent(ev);
      if (!ev.defaultPrevented) setTimeout(() => done(URL.createObjectURL(f)), 300);
    }
  };
  for (const t of ['dragenter', 'dragover']) ta.addEventListener(t, e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); root.setAttribute('data-over', ''); } });
  for (const t of ['dragleave', 'drop']) ta.addEventListener(t, () => root.removeAttribute('data-over'));
  ta.addEventListener('drop', e => { if (e.dataTransfer?.files?.length) { e.preventDefault(); addFiles([...e.dataTransfer.files]); } });
  ta.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length) { e.preventDefault(); addFiles(f); } });
  const fileIn = root.querySelector('.fx-markdown__attach input[type="file"]');
  fileIn?.addEventListener('change', () => { addFiles([...fileIn.files]); fileIn.value = ''; });
  // Koʻrish: panel koʻringanda chiziladi; yozish vositalari koʻrish rejimida oʻchiq
  const paint = () => { if (pv) pv.innerHTML = ta.value.trim() ? fxmdRender(ta.value) : '<p class="fx-markdown__empty">Körsatiş uçun heç narsa yöq</p>'; };
  const panelOf = el => el?.closest('.fx-markdown__panel') || el;
  const sync = () => { const previewing = pv && !panelOf(pv).hidden; for (const b of tools) b.disabled = previewing; if (previewing) paint(); };
  if (pv) new MutationObserver(sync).observe(panelOf(pv), { attributes: true, attributeFilter: ['hidden'] });
  root.fxRender = () => fxmdRender(ta.value);
  sync();
}

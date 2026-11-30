// Izohlar ipi. Ulanish: <section class="fx-comments" data-fx-comments data-me="Siz"> > ol.fx-comments__list > li.fx-comment[id] ...
// Har li: .fx-avatar, .fx-comment__main (head [author, time, badge], body, actions), ichma-ich javoblar ol.fx-comment__replies (faqat 1 qavat).
// Amallar: button.fx-comment__action[data-action="reply|edit|resolve"]. Javob/tahrir formasini xulq quradi (textarea + Yuborish/Bekor).
// Hal qilish faqat yuqori qavat izohda: li[data-resolved], aria-pressed, «Hal qilingan» belgisi. Javob javobga yozilsa ham 1-qavatda qoladi (@muallif bilan).
// Hodisalar: fx-comment-reply {parent, text}, fx-comment-edit {id, text}, fx-comment-resolve {id, resolved}.
export function comments(root) {
  const me = root.dataset.me || 'Siz';
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const emit = (n, d) => root.dispatchEvent(new CustomEvent('fx-comment-' + n, { bubbles: true, detail: d }));
  let uid = 0;
  const closeForms = () => root.querySelectorAll('.fx-comment__form').forEach(f => f.remove());
  const form = (li, kind, text, onSubmit) => {
    closeForms();
    const main = li.querySelector(':scope > .fx-comment__main'), f = mk('form', 'fx-comment__form'), ta = mk('textarea', 'fx-textarea'), a = mk('div', 'fx-comment__form-actions');
    ta.rows = 2; ta.value = text; ta.required = true; ta.setAttribute('aria-label', kind === 'edit' ? 'Izohni tahrirlaş' : 'Javob yoziş');
    const ok = mk('button', 'fx-btn', kind === 'edit' ? 'Saqlaş' : 'Yuboriş'); ok.type = 'submit'; ok.dataset.variant = 'primary'; ok.dataset.size = 'sm';
    const no = mk('button', 'fx-btn', 'Bekor qiliş'); no.type = 'button'; no.dataset.variant = 'ghost'; no.dataset.size = 'sm';
    a.append(ok, no); f.append(ta, a); main.insertBefore(f, main.querySelector('.fx-comment__actions')?.nextSibling || null);
    const back = li.querySelector(`:scope > .fx-comment__main [data-action="${kind}"]`);
    no.addEventListener('click', () => { f.remove(); back?.focus(); });
    f.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); f.remove(); back?.focus(); } });
    f.addEventListener('submit', e => { e.preventDefault(); const v = ta.value.trim(); if (!v) return; f.remove(); onSubmit(v); });
    ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-action]'); if (!b || !root.contains(b)) return;
    const li = b.closest('.fx-comment'), a = b.dataset.action; if (!li) return;
    const top = li.parentElement.closest('.fx-comment') || li, author = li.querySelector('.fx-comment__author')?.textContent || '';
    if (a === 'reply') {
      form(top, 'reply', top === li ? '' : `@${author} `, v => {
        let ol = top.querySelector(':scope > .fx-comment__replies'); if (!ol) { ol = mk('ol', 'fx-comment__replies'); top.append(ol); }
        const r = mk('li', 'fx-comment'), av = mk('span', 'fx-avatar', me.slice(0, 2).toUpperCase()), main = mk('div', 'fx-comment__main'), head = mk('header', 'fx-comment__head');
        r.id = `${top.id || 'c'}-r${++uid}-${Date.now() % 1e5}`; r.dataset.reply = ''; r.dataset.own = ''; av.dataset.size = 'sm'; av.dataset.color = 'green'; av.setAttribute('role', 'img'); av.setAttribute('aria-label', me);
        head.append(mk('b', 'fx-comment__author', me), mk('time', 'fx-comment__time', 'hozir'));
        const body = mk('div', 'fx-comment__body'); body.append(mk('p', '', v));
        const acts = mk('div', 'fx-comment__actions'); for (const [k, t] of [['reply', 'Javob'], ['edit', 'Tahrirlaş']]) { const x = mk('button', 'fx-comment__action', t); x.type = 'button'; x.dataset.action = k; acts.append(x); }
        main.append(head, body, acts); r.append(av, main); ol.append(r);
        emit('reply', { parent: top.id, text: v }); r.querySelector('[data-action="reply"]').focus();
      });
    } else if (a === 'edit') {
      const body = li.querySelector(':scope > .fx-comment__main > .fx-comment__body');
      form(li, 'edit', body.textContent.trim(), v => {
        body.replaceChildren(mk('p', '', v)); const head = li.querySelector(':scope > .fx-comment__main > .fx-comment__head');
        if (!head.querySelector('.fx-comment__edited')) head.append(mk('span', 'fx-comment__edited', '(tahrirlangan)'));
        emit('edit', { id: li.id, text: v }); b.focus();
      });
    } else if (a === 'resolve') {
      const on = !li.hasAttribute('data-resolved'); li.toggleAttribute('data-resolved', on);
      b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Qayta oçiş' : 'Hal qiliş';
      const badge = li.querySelector(':scope > .fx-comment__main > .fx-comment__head > .fx-comment__badge'); if (badge) badge.hidden = !on;
      emit('resolve', { id: li.id, resolved: on });
    }
  });
}

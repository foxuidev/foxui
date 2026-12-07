// Segment — ikki bandli guruh switch kabi (Ustoz 30.11: «sviç'ga öxşab işlaşi kerak edi, ya'ni klik bosganda qayerga bosişidan
// qat'iy nazar 2 tasi örtasida yurişi kerak»): data-fx-segment bilan, faqat 2 ta band va data-multi'siz. Tanlangan bandni yoki
// guruhning böş joyini bosiş — ikkinçi bandni bosiş bilan teng (öşa bandning öz click işlovçisi işlaydi). 3+ bandda — oddiy segment.
// Ulaniş: <div class="fx-segment" role="group" data-fx-segment>…2 ta .fx-segment__item…</div>
export function segment(root) {
  const items = () => [...root.querySelectorAll(':scope > .fx-segment__item')].filter(b => !b.disabled && !b.hasAttribute('aria-disabled'));
  if (root.hasAttribute('data-multi') || items().length !== 2) return;
  root.dataset.switch = '';
  const tanlangan = x => x.getAttribute('aria-pressed') === 'true' || x.getAttribute('aria-selected') === 'true' || x.querySelector('input:checked');
  // Forma varianti (radio): brauzer checked'ni click hodisasidan OLDIN özgartiradi — qaysi band tanlangan edi, change'dan eslab qolamiz (01.12)
  let joriy = items().find(tanlangan);
  root.addEventListener('change', () => { joriy = items().find(tanlangan); });
  root.addEventListener('click', e => {
    const l = items(); if (l.length !== 2) return;
    const b = e.target.closest('.fx-segment__item');
    if (e.target.matches?.('input')) {               // radio bosildi: yangi band — brauzerniki; tanlangan edi — click tugagaç ikkinçisini tanlaymiz
      const boshqa = b === joriy && l.find(x => x !== b);
      if (boshqa) queueMicrotask(() => boshqa.querySelector('input')?.click());
      return;
    }
    if (b && !tanlangan(b)) return;                    // tanlanmagan band — öz işlovçisi bilan, aralaşmaymiz
    const boshqa = l.find(x => x !== b && !tanlangan(x)) || l.find(x => x !== b); if (!boshqa) return;
    e.preventDefault(); e.stopPropagation();
    (boshqa.querySelector('input') || boshqa).click();
    boshqa.focus?.({ preventScroll: true });
  }, true);
}

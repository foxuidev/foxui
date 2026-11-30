// Matn effektlari (4.44 type, 4.45 rotate, 4.46 split, 4.48 mark): <span class="fx-textfx" data-fx-textfx data-effect="…">.
// type   — matn (yoki data-words="a|b|c" roʻyxati) harfma-harf yoziladi; roʻyxat boʻlsa oʻchirib-yozib aylanadi. data-speed (ms/harf).
// rotate — ichidagi .fx-textfx__word soʻzlari data-interval (ms) bilan almashadi.
// split  — matn soʻzlarga (data-by="char" — harflarga) boʻlinadi va koʻrinishga kirganda pogʻonali chiqadi.
// mark   — koʻrinishga kirganda marker chiziladi.
// morph  — rotate kabi .fx-textfx__word soʻzlari almashadi, lekin siljishsiz: blur orqali bir-biriga eriydi (4.51).
// shine / gradient — CSS; JS faqat ekrandan chiqqanda toʻxtatadi (data-paused) va harakat kamaytirilsa data-still qoʻyadi (4.47, 4.49).
// scramble — harflar tasodifiy belgilardan asl matnga yechiladi; data-trigger="hover" — kursor/fokusda qayta (4.50).
// Ekran oʻquvchi: toʻliq matn .fx-sr-only da (type, rotate) yoki aria-label'da (char). Harakat kamaytirilsa — toʻliq statik matn.
// Aylanuvchi effektlar ekrandan chiqsa yoki tab yashirin boʻlsa toʻxtaydi.
// @lib-boshi ulan
var fxUlanLib = fxUlanLib || (() => {
// Sahifa almaşuviga xavfsiz ulaniş (Qarorlar 05.11 #14 — «Uzum texnologiyasi»: Astro ClientRouter, sahifa qayta yuklanmaydi).
// Muammo: ClientRouter <body>ni almaştiradi, document va window esa öşa qoladi. Xulq öz elementi uçun document/window'ga
// qöygan tinglovçi, setInterval va MutationObserver eski (uzilgan) element bilan işlayveradi — xotira oqadi, eski dialog
// yangi sahifadagi tugmaga javob beradi, animatsiya köz körmas kanvasda CPU yeydi.
// Yeçim: ega element (root) uzilsa (isConnected === false), tinglovçi / taymer / kuzatuvçi birinçi imkoniyatda özini öçiradi.
// transition:persist bilan köçirilgan element ulangan qoladi — uning tinglovçilari işlayveradi.
// Ulaniş: xulq faylida «// @lib ulan», keyin fxUlanLib.tingla(root, document, 'click', fn) va h.k.

/** root ulangan ekan — target'dagi hodisani tinglaydi; root uzilgaç birinçi hodisada özini oladi. Qaytaradi: oliş funksiyasi. */
function tingla(root, target, type, fn, opts) {
  const w = e => { if (!root.isConnected) { target.removeEventListener(type, w, opts); return; } fn(e); };
  target.addEventListener(type, w, opts);
  return () => target.removeEventListener(type, w, opts);
}

/** setInterval — root uzilgaç keyingi qadamda töxtaydi. Qaytaradi: interval id (clearInterval bilan ham töxtatsa böladi). */
function takror(root, fn, ms) {
  const id = setInterval(() => { if (!root.isConnected) { clearInterval(id); return; } fn(); }, ms);
  return id;
}

/** MutationObserver — root uzilgaç uzib qöyiladi. */
function kuzat(root, target, cb, opts) {
  const mo = new MutationObserver((l, o) => { if (!root.isConnected) { o.disconnect(); return; } cb(l, o); });
  mo.observe(target, opts);
  return mo;
}

/** requestAnimationFrame — root uzilgan bölsa kadr çizilmaydi (sikl özi töxtaydi). */
function kadr(root, fn) {
  return requestAnimationFrame(t => { if (root.isConnected) fn(t); });
}

return { tingla, takror, kuzat, kadr };
})();
// @lib-oxiri ulan
export function textfx(root) {
  const fx = root.dataset.effect || 'type';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !!root.closest('[data-fx-motion="none"]');
  let seen = !('IntersectionObserver' in window);
  const wake = new Set();
  const watch = (once, fn) => {
    if (seen) { fn?.(); return; }
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen) { fn?.(); for (const w of wake) w(); wake.clear(); if (once) io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(root);
  };
  const awake = () => new Promise(r => { if (seen && !document.hidden) r(); else wake.add(r); });
  fxUlanLib.tingla(root, document, 'visibilitychange', () => { if (!document.hidden && seen) { for (const w of wake) w(); wake.clear(); } });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const sr = text => { const s = document.createElement('span'); s.className = 'fx-sr-only'; s.textContent = text; return s; };
  const hide = el => { el.setAttribute('aria-hidden', 'true'); return el; };

  if (fx === 'type') {
    const words = (root.dataset.words || root.textContent.trim()).split('|').map(w => w.trim()).filter(Boolean);
    const live = hide(Object.assign(document.createElement('span'), { className: 'fx-textfx__live' }));
    const caret = hide(Object.assign(document.createElement('span'), { className: 'fx-textfx__caret' }));
    root.replaceChildren(sr(words.join(', ')), live, caret);
    if (still) { live.textContent = words[0]; return; }
    const speed = +root.dataset.speed || 55;
    const type = async word => { root.dataset.typing = ''; for (let i = 1; i <= word.length; i++) { await awake(); live.textContent = word.slice(0, i); await sleep(speed * (0.6 + Math.random() * 0.8)); } delete root.dataset.typing; };
    const erase = async () => { root.dataset.typing = ''; while (live.textContent) { await awake(); live.textContent = live.textContent.slice(0, -1); await sleep(speed * 0.45); } delete root.dataset.typing; };
    watch(words.length === 1);
    (async () => {
      for (let i = 0; ; i = (i + 1) % words.length) {
        await awake(); await type(words[i]);
        if (words.length === 1) return;
        await sleep(+root.dataset.hold || 1800); await awake(); await erase(); await sleep(speed * 4);
      }
    })();
    return;
  }

  if (fx === 'rotate' || fx === 'morph') {
    const words = [...root.querySelectorAll(':scope > .fx-textfx__word')];
    if (!words.length) return;
    words.forEach(hide); words[0].dataset.active = '';
    root.append(sr(words.map(w => w.textContent.trim()).join(', ')));
    if (still || words.length < 2) return;
    let i = 0;
    watch(false);
    (async () => {
      for (;;) {
        await sleep(+root.dataset.interval || 2400); await awake();
        const prev = words[i]; i = (i + 1) % words.length; const next = words[i];
        next.removeAttribute('data-was'); next.style.transition = 'none'; void next.offsetWidth; next.style.transition = '';
        prev.removeAttribute('data-active'); prev.dataset.was = ''; next.dataset.active = '';
      }
    })();
    return;
  }

  if (fx === 'split') {
    if (still) return;
    const byChar = root.dataset.by === 'char';
    if (byChar) root.setAttribute('aria-label', root.textContent.replace(/\s+/g, ' ').trim());
    let n = 0;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    const part = (text, i) => { const s = document.createElement('span'); s.className = 'fx-textfx__part'; s.textContent = text; s.style.setProperty('--_i', i); return s; };
    for (const node of nodes) {
      const frag = document.createDocumentFragment();
      for (const tok of node.textContent.split(/(\s+)/)) {
        if (!tok) continue;
        if (/^\s+$/.test(tok)) { frag.append(tok); continue; }
        if (!byChar) { frag.append(part(tok, n++)); continue; }
        const w = hide(document.createElement('span')); w.style.display = 'inline-block'; w.style.whiteSpace = 'nowrap';
        for (const ch of tok) w.append(part(ch, n++));
        frag.append(w);
      }
      node.replaceWith(frag);
    }
    root.dataset.armed = '';
    watch(true, () => { root.dataset.in = ''; });
    return;
  }

  if (fx === 'mark') {
    if (still) return;
    root.dataset.armed = '';
    watch(true, () => requestAnimationFrame(() => { root.dataset.in = ''; }));
    return;
  }

  // shine / gradient[data-flow]: cheksiz — faqat koʻrinishda (data-paused), harakat kamaytirilsa — statik (data-still)
  if (fx === 'shine' || fx === 'gradient') {
    if (still) { root.dataset.still = ''; return; }
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => root.toggleAttribute('data-paused', !e.isIntersecting)).observe(root);
    fxUlanLib.tingla(root, document, 'visibilitychange', () => root.toggleAttribute('data-paused', document.hidden));
    return;
  }

  // scramble: koʻrinishga kirganda (va data-trigger="hover" boʻlsa — kursor/fokusda) harflar tasodifiy belgilardan yechiladi
  if (fx === 'scramble') {
    const text = root.textContent.replace(/\s+/g, ' ').trim();
    const ghost = Object.assign(document.createElement('span'), { className: 'fx-textfx__ghost', textContent: text });
    const live = Object.assign(document.createElement('span'), { className: 'fx-textfx__live', textContent: text });
    const box = hide(Object.assign(document.createElement('span'), { className: 'fx-textfx__scramble' }));
    box.append(ghost, live);
    root.replaceChildren(sr(text), box);
    if (still) return;
    const UP = 'ABCDEFGHIJKLMNOPQRSTUVXYZ0123456789', LOW = 'abcdefghijklmnopqrstuvxyz';
    const rnd = ch => { const set = /[a-zʻ]/.test(ch) ? LOW : UP; return set[Math.floor(Math.random() * set.length)]; };
    const speed = +root.dataset.speed || 32;
    let run = 0;
    const play = () => {
      const id = ++run; let done = 0;
      root.dataset.scrambling = '';
      const frame = () => {
        if (id !== run) return;
        live.textContent = [...text].map((ch, i) => (i < done || /[\s.,:;!?—-]/.test(ch) ? ch : rnd(ch))).join('');
        if (done > text.length) { live.textContent = text; delete root.dataset.scrambling; return; }
        done += text.length > 24 ? 2 : 1;
        setTimeout(frame, speed);
      };
      frame();
    };
    watch(true, play);
    if (root.dataset.trigger === 'hover') {
      const host = root.closest('a, button') || root;
      host.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') play(); });
      host.addEventListener('focus', play);
    }
  }
}

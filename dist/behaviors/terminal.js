// Terminal oynasi (4.74): <div class="fx-terminal" data-fx-terminal> … <pre class="fx-terminal__body"><span class="fx-terminal__line" data-kind="cmd|out|ok|err|info">
// Koʻrinishga kirganda: buyruq qatorlari harfma-harf yoziladi (CSS clip-path + steps; matn DOM'da toʻliq turadi), natija qatorlari
// ketma-ket chiqadi, oxirida kursor miltillaydi. data-speed — ms/harf (standart 45). [data-terminal="replay"] tugmasi qayta ijro etadi.
// Harakat kamaytirilsa yoki data-fx-motion="none" — hammasi darhol koʻrinadi. Ekrandan chiqsa kursor toʻxtaydi (data-paused).
export function terminal(root) {
  const lines = [...root.querySelectorAll('.fx-terminal__line')];
  const body = root.querySelector('.fx-terminal__body');
  if (!lines.length || !body) return;
  const prompt = Object.assign(document.createElement('span'), { className: 'fx-terminal__prompt' });
  prompt.setAttribute('aria-hidden', 'true');
  prompt.append(Object.assign(document.createElement('span'), { className: 'fx-terminal__caret' }));
  lines.at(-1).after(prompt);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !!root.closest('[data-fx-motion="none"]');
  if (!still) {
    const speed = +root.dataset.speed || 45;
    let t = 250;
    for (const ln of lines) {
      if (ln.dataset.kind === 'cmd') {
        const n = ln.textContent.length + 2, dur = n * speed;
        ln.style.setProperty('--_n', n); ln.style.setProperty('--_t', `${dur}ms`); ln.style.setProperty('--_d', `${t}ms`);
        t += dur + 350;
      } else {
        ln.style.setProperty('--_d', `${t}ms`);
        t += +(ln.dataset.delay || 140);
      }
    }
    root.dataset.armed = '';
    let timer;
    const play = () => {
      delete root.dataset.in; delete root.dataset.done; void root.offsetWidth;
      root.dataset.in = ''; clearTimeout(timer); timer = setTimeout(() => { root.dataset.done = ''; }, t);
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { play(); io.disconnect(); } }, { threshold: 0.4 });
      io.observe(root);
    } else play();
    root.querySelector('[data-terminal="replay"]')?.addEventListener('click', play);
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => root.toggleAttribute('data-paused', !e.isIntersecting)).observe(root);
}

// «Raqamni köriş» (marketplace, Tojir 31.10): raqam sahifada yozilmaydi — bosilganda serverdan olinadi (lid hisobi, spam himoyasi).
// Ulaniş: <div class="fx-reveal" data-fx-reveal data-src="/api/dokon/12/raqam"> <button class="fx-btn" data-reveal-btn>…Raqamni köriş</button> </div>
// Server javobi — JSON { tel: "+998 90 123 45 67", telegram?: "username" }. Faqat öz origin (yönaltiriş ham), 10 soniya kutiladi,
// usul — data-method (standart POST: bosiş — lid, keşlanmaydi). Sörovdan oldin «fx-reveal-request» (bekor qilsa böladi — CSRF sarlavhasi
// detail.headers ga qöşiladi), muvaffaqiyatda «fx-reveal-open» (detail { tel, telegram }). Raqam — tel: havola, Telegram — t.me havola.
const TEL = /^\+?[0-9][0-9 ()-]{4,22}$/, TG = /^[A-Za-z][A-Za-z0-9_]{4,31}$/;
export function reveal(root) {
  const btn = root.querySelector('[data-reveal-btn]');
  if (!btn || root.dataset.state === 'open') return;
  const xabar = matn => { let e = root.querySelector('.fx-reveal__err'); if (!matn) { e?.remove(); return; }
    if (!e) { e = document.createElement('p'); e.className = 'fx-reveal__err'; e.setAttribute('role', 'alert'); root.append(e); } e.textContent = matn; };
  const och = (tel, telegram) => {
    const a = document.createElement('a'); a.className = 'fx-btn fx-reveal__tel'; a.dataset.variant = 'secondary'; a.dataset.size = btn.dataset.size || 'sm';
    a.href = `tel:${tel.replace(/[^\d+]/g, '')}`; a.textContent = tel;
    const ik = btn.querySelector('svg'); if (ik) a.prepend(ik.cloneNode(true));
    btn.replaceWith(a);
    if (telegram && !root.querySelector('.fx-reveal__tg')) {
      const t = document.createElement('a'); t.className = 'fx-btn fx-reveal__tg'; t.dataset.variant = 'secondary'; t.dataset.size = a.dataset.size;
      t.href = `https://t.me/${telegram}`; t.rel = 'noopener'; t.target = '_blank'; t.textContent = 'Telegram'; a.after(t);
    }
    root.dataset.state = 'open'; a.focus();
    root.dispatchEvent(new CustomEvent('fx-reveal-open', { bubbles: true, detail: { tel, telegram: telegram || null } }));
  };
  btn.addEventListener('click', async () => {
    if (root.dataset.state === 'loading') return;
    let url; try { url = new URL(root.dataset.src || '', location.href); } catch { url = null; }
    if (!url || url.origin !== location.origin) { xabar("Raqamni olib bölmadi"); return; }
    const headers = { Accept: 'application/json' };
    if (!root.dispatchEvent(new CustomEvent('fx-reveal-request', { bubbles: true, cancelable: true, detail: { url: url.href, headers } }))) return;
    root.dataset.state = 'loading'; root.setAttribute('aria-busy', 'true'); btn.disabled = true; xabar('');
    const ac = new AbortController(), soat = setTimeout(() => ac.abort(), 10000);
    try {
      const r = await fetch(url.href, { method: (root.dataset.method || 'POST').toUpperCase() === 'GET' ? 'GET' : 'POST', headers, credentials: 'same-origin', cache: 'no-store', signal: ac.signal });
      if (r.url && new URL(r.url).origin !== location.origin) throw new Error('boşqa manzil');
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json(), tel = String(j?.tel ?? '').trim(), tg = String(j?.telegram ?? '').replace(/^@/, '').trim();
      if (!TEL.test(tel)) throw new Error('raqam yöq');
      och(tel, TG.test(tg) ? tg : '');
    } catch {
      delete root.dataset.state; xabar('Raqamni olib bölmadi — qayta urinib köring'); btn.disabled = false;
    } finally { clearTimeout(soat); root.removeAttribute('aria-busy'); }
  });
}

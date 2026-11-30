// Nisbiy vaqt (#8): <time datetime> matni «5 daqiqa oldin» koʻrinishida yangilanib turadi; hoverda/fokusda toʻliq sana (title). Intl.RelativeTimeFormat('uz')
// bor boʻlsa shu, boʻlmasa oʻz zaxira matnimiz. data-format="relative" (andoza) | "absolute" («17 oktyabr 2026, 10:00») | "auto" (7 kundan keyin — sana).
// Ulanish: <time class="fx-reltime" data-fx-reltime datetime="2026-10-17T10:00:00+05:00">17 oktyabr</time> (matn — JS'siz zaxira). Bitta umumiy taymer (30 soniya, sahifa yashirin boʻlsa toʻxtaydi).
const FXR_SET = new Set();
let fxrTimer = 0;
function fxrFormat(d, now, mode) {
  const abs = `${d.getDate()} ${FXD_MONTHS[d.getMonth()].toLowerCase()} ${d.getFullYear()}, ${fxdPad(d.getHours())}:${fxdPad(d.getMinutes())}`;
  const sec = Math.round((d - now) / 1000), a = Math.abs(sec);
  if (mode === 'absolute' || (mode === 'auto' && a > 7 * 86400)) return abs;
  if (a < 45) return 'hozirgina';
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  const [u, s] = units.find(x => a >= x[1]) || units[5];
  const n = Math.round(sec / s) || (sec < 0 ? -1 : 1);
  // Intl'ning oʻzbekcha ma'lumoti eski lotinda — yangi alifbo (Qaror 22.10 #4) uchun faqat oʻz formatlovchimiz
  const nm = { year: 'yil', month: 'oy', week: 'hafta', day: 'kun', hour: 'soat', minute: 'daqiqa' }[u], k = Math.abs(n);
  if (u === 'day' && k === 1) return n < 0 ? 'keça' : 'ertaga';
  return n < 0 ? `${k} ${nm} oldin` : `${k} ${nm}dan keyin`;
}
function fxrTick() { const now = new Date(); for (const el of FXR_SET) { if (!el.isConnected) { FXR_SET.delete(el); continue; } fxrPaint(el, now); } }
function fxrPaint(el, now) {
  const d = new Date(el.getAttribute('datetime')); if (isNaN(d)) return;
  const t = fxrFormat(d, now, el.dataset.format || 'relative'); if (el.textContent !== t) el.textContent = t;
}
// Vaqt zonalari kartasi (4.146): data-card — hover/fokusda karta: nisbiy vaqt, mahalliy (brauzer zonasi), UTC va data-zones="Europe/Moscow:Moskva, America/New_York:Nyu-York"
// boʻyicha aniq sana-vaqt (UTC siljishi bilan). <time> fokus oladi (tabindex=0), karta role="tooltip" + aria-describedby; Esc yopadi. title ishlatilmaydi.
function fxrZone(d, tz) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'shortOffset' });
  const p = Object.fromEntries(f.formatToParts(d).map(x => [x.type, x.value]));
  const off = (p.timeZoneName || 'GMT').replace('GMT', 'UTC').replace(/^UTC$/, 'UTC+0').replace('-', '−');
  return { text: `${+p.day} ${FXD_MONTHS[+p.month - 1].toLowerCase()} ${p.year}, ${p.hour}:${p.minute}`, off };
}
function fxrCard(root, d) {
  const card = document.createElement('span'); card.className = 'fx-reltime__card'; card.setAttribute('popover', 'manual'); card.setAttribute('role', 'tooltip');
  card.id = 'fxr' + Math.random().toString(36).slice(2, 8);
  let local = 'Mahalliy'; try { local = Intl.DateTimeFormat().resolvedOptions().timeZone || local; } catch {}
  const zones = [[undefined, root.dataset.localLabel || `Mahalliy (${({ Tashkent: 'Toşkent', Samarkand: 'Samarqand', Almaty: 'Olmaota', Moscow: 'Moskva', Dubai: 'Dubay' })[local.split('/').pop()] || local.split('/').pop().replace(/_/g, ' ')})`], ['UTC', 'UTC'],
    ...(root.dataset.zones || '').split(',').map(z => z.trim()).filter(Boolean).map(z => { const [tz, nm] = z.split(':'); return [tz.trim(), (nm || tz.split('/').pop().replace(/_/g, ' ')).trim()]; })];
  const fill = () => {
    const rows = zones.map(([tz, nm]) => { try { const z = fxrZone(d, tz); return `<span class="fx-reltime__zone">${nm}</span><span class="fx-reltime__at">${z.text}</span><span class="fx-reltime__off">${z.off}</span>`; } catch { return ''; } }).join('');
    card.innerHTML = `<span class="fx-reltime__rel">${fxrFormat(d, new Date(), 'relative')}</span><span class="fx-reltime__grid">${rows}</span>`;
  };
  root.after(card); root.setAttribute('aria-describedby', card.id); if (!root.hasAttribute('tabindex')) root.tabIndex = 0;
  let t = 0;
  const show = () => {
    clearTimeout(t); fill(); if (!card.matches(':popover-open')) card.showPopover?.();
    const r = root.getBoundingClientRect(), c = card.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    card.style.left = `${Math.max(8, Math.min(vw - c.width - 8, r.left + r.width / 2 - c.width / 2))}px`;
    card.style.top = `${r.bottom + 8 + c.height > innerHeight && r.top > c.height + 8 ? r.top - c.height - 8 : r.bottom + 8}px`;
  };
  const hide = () => { clearTimeout(t); t = setTimeout(() => { if (card.matches(':popover-open')) card.hidePopover(); }, 120); };
  root.addEventListener('mouseenter', show); root.addEventListener('focus', show);
  root.addEventListener('mouseleave', hide); root.addEventListener('blur', hide);
  card.addEventListener('mouseenter', () => clearTimeout(t)); card.addEventListener('mouseleave', hide);
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && card.matches(':popover-open')) { e.preventDefault(); card.hidePopover(); } });
}
export function reltime(root) {
  const d = new Date(root.getAttribute('datetime')); if (isNaN(d) || FXR_SET.has(root)) return;
  if (root.hasAttribute('data-card')) fxrCard(root, d);
  if (!root.title && !root.hasAttribute('data-card')) root.title = `${d.getDate()} ${FXD_MONTHS[d.getMonth()].toLowerCase()} ${d.getFullYear()}, ${fxdPad(d.getHours())}:${fxdPad(d.getMinutes())}`;
  FXR_SET.add(root); fxrPaint(root, new Date());
  if (!fxrTimer && typeof setInterval === 'function') {
    fxrTimer = setInterval(() => { if (!document.hidden) fxrTick(); }, 30000); // swap-ok: bitta umumiy taymer
    document.addEventListener('visibilitychange', () => { if (!document.hidden) fxrTick(); }); // swap-ok: fxrTimer bilan bir marta, uzilgan element tick'da setdan oçadi
  }
}

// Jonli soat (20.10, Fox MB «Hozir» paneli ⑤): <time class="fx-now__value" data-fx-clock data-tz="Europe/Paris" [data-format="hm"]>22:39:59</time>
// Matn — JS'siz zaxira (server vaqti); JS har soniyada yangilaydi. Vaqt mintaqasi — IANA nomi (Intl), notoʻgʻri boʻlsa — brauzer vaqti.
// Bitta umumiy taymer, sahifa yashirin boʻlsa yangilamaydi; elementlar DOM'dan chiqsa — roʻyxatdan oʻchadi. Ekran oʻquvchiga har soniya aytilmaydi.
const FXC_SET = new Set();
let fxcTimer = 0;
// Soniyalar alohida <span class="fx-clock__s">:47</span> (Ustoz 29.10: «soniyalar asabga tegmasin» — rang --fx-clock-seconds); DOM bir marta quriladi, keyin faqat matn
function fxcYoz(el, now) {
  if (!el.fxcSek) { el.textContent = el.fxcFmt.format(now); return; }
  const p = el.fxcFmt.formatToParts(now), i = p.findIndex(x => x.type === 'second');
  if (i < 1) { el.textContent = el.fxcFmt.format(now); return; }
  const asos = p.slice(0, i - 1).map(x => x.value).join(''), sek = p.slice(i - 1).map(x => x.value).join('');
  if (!el.fxcA?.isConnected) { el.textContent = ''; el.fxcA = document.createTextNode(''); el.fxcS = Object.assign(document.createElement('span'), { className: 'fx-clock__s' }); el.append(el.fxcA, el.fxcS); }
  if (el.fxcA.data !== asos) el.fxcA.data = asos;
  el.fxcS.textContent = sek;
}
function fxcTick() {
  const now = new Date();
  for (const el of FXC_SET) { if (!el.isConnected) { FXC_SET.delete(el); continue; } fxcYoz(el, now); }
  if (!FXC_SET.size) { clearInterval(fxcTimer); fxcTimer = 0; }
}
export function clock(el) {
  const opts = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
  if (el.dataset.format !== 'hm') opts.second = '2-digit';
  el.fxcSek = !!opts.second;
  if (el.dataset.tz) opts.timeZone = el.dataset.tz;
  try { el.fxcFmt = new Intl.DateTimeFormat('uz', opts); } catch { delete opts.timeZone; el.fxcFmt = new Intl.DateTimeFormat('uz', opts); }
  FXC_SET.add(el); fxcTick();
  if (!fxcTimer) fxcTimer = setInterval(() => { if (!document.hidden) fxcTick(); }, 1000); // swap-ok: bitta umumiy taymer, uzilgan soat setdan oçadi
}

// Teskari sanoq (4.88): <div class="fx-countdown" data-fx-countdown data-to="2026-11-01T00:00:00+05:00"> yoki data-seconds="90".
// Birliklar boshlanishda bir marta tanlanadi (kun bor boʻlsa kun·soat·daqiqa·soniya, aks holda soat yoki daqiqadan) — joy sakramaydi;
// data-units="dhms|hms|ms" bilan qat'iy; y — yil (365 kun): data-units="yd" → «1 yil · 354 kun» (soniyasiz birliklarda daqiqada bir yangilanadi). Ixtiyoriy: .fx-countdown__label, data-urgent="60" (oz qoldi chegarasi, soniya), data-done="Aksiya tugadi".
// Ekran oʻquvchi: ildiz role="timer" (oʻzi aytmaydi), alohida jonli hudud faqat 5 daq, 1 daq, 10 s qolganda va tugaganda gapiradi;
// ildizning aria-label'i har daqiqa yangilanadi. Hodisa: «fx-countdown-end». element.fxRestart(soniya | ISO).
export function countdown(root) {
  if (root.fxRestart) return;
  const NAMES = { y: 'yil', d: 'kun', h: 'soat', m: 'daqiqa', s: 'soniya' }, SEC = { y: 365 * 86400, d: 86400, h: 3600, m: 60, s: 1 };
  const label = root.querySelector('.fx-countdown__label')?.textContent.trim() || 'Qolgan vaqt';
  let end = 0, units = [], timer, said = new Set(), lastMin = -1;
  const live = document.createElement('span'); live.className = 'fx-sr-only'; live.setAttribute('aria-live', 'polite');
  let box = root.querySelector('.fx-countdown__units');
  if (!box) { box = document.createElement('div'); box.className = 'fx-countdown__units'; root.append(box); }
  box.setAttribute('aria-hidden', 'true');
  let done = root.querySelector('.fx-countdown__done');
  if (!done && root.dataset.done) { done = document.createElement('p'); done.className = 'fx-countdown__done'; done.textContent = root.dataset.done; root.append(done); }
  if (done) done.hidden = true;
  root.append(live); root.setAttribute('role', 'timer');
  const pad = n => String(n).padStart(2, '0');
  const words = left => { const parts = []; let r = left; for (const u of units) { const v = Math.floor(r / SEC[u]); r -= v * SEC[u]; if (v || u === 's' && !parts.length) parts.push(`${v} ${NAMES[u]}`); } return parts.join(' ') || '0 soniya'; };
  const build = left => {
    units = (root.dataset.units || (left >= 86400 ? 'dhms' : left >= 3600 ? 'hms' : 'ms')).split('').filter(u => SEC[u]);
    box.innerHTML = units.map((u, i) => `${i ? '<span class="fx-countdown__sep">:</span>' : ''}<span class="fx-countdown__unit"><span class="fx-countdown__num" data-u="${u}">00</span><span class="fx-countdown__name">${NAMES[u]}</span></span>`).join('');
  };
  const paint = left => {
    let r = left;
    // r har qadamda kamayadi — qoldiq kerak emas (yil·kun: kun 365 gaça)
    for (const u of units) { const v = Math.floor(r / SEC[u]); r -= v * SEC[u]; const el = box.querySelector(`[data-u="${u}"]`); if (el) el.textContent = u === 'd' || u === 'y' ? String(v) : pad(v); }
    const urgent = +(root.dataset.urgent ?? 60);
    root.dataset.state = left <= 0 ? 'ended' : urgent && left <= urgent ? 'urgent' : 'running';
    const min = Math.ceil(left / 60);
    if (min !== lastMin || left <= 0) { lastMin = min; root.setAttribute('aria-label', left > 0 ? `${label}: ${words(left)}` : `${label}: vaqt tugadi`); }
    for (const t of [300, 60, 10]) if (left <= t && left > 0 && !said.has(t)) { said.add(t); live.textContent = `${label}: ${words(left)} qoldi`; break; }
  };
  const tick = () => {
    const left = Math.max(0, Math.round((end - Date.now()) / 1000));
    paint(left);
    if (left <= 0) {
      clearTimeout(timer); if (done) done.hidden = false;
      live.textContent = done?.textContent || `${label}: vaqt tugadi`;
      root.dispatchEvent(new CustomEvent('fx-countdown-end', { bubbles: true })); return;
    }
    // eng kiçik birlik soniya bölmasa (masalan «yil · kun») — har soniyada emas, daqiqada bir yangilanadi
    const step = Math.min(SEC[units[units.length - 1]] || 1, 60) * 1000;
    timer = setTimeout(tick, step - ((end - Date.now()) % step + step) % step || step);
  };
  root.fxRestart = v => {
    clearTimeout(timer); said = new Set(); lastMin = -1; if (done) done.hidden = true;
    end = typeof v === 'number' || /^\d+$/.test(String(v)) ? Date.now() + +v * 1000 : Date.parse(v) || Date.now();
    // Sahifa yuklanganda allaqachon 5 daqiqadan kam qolgan boʻlsa — chegaralar oʻsha zahoti aytilmaydi
    const left0 = Math.max(0, Math.round((end - Date.now()) / 1000)); for (const t of [300, 60, 10]) if (left0 <= t) said.add(t);
    build(left0); tick();
  };
  root.fxRestart(root.dataset.to || root.dataset.seconds || 0);
}

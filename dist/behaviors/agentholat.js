// Agent holati mini animatsiyasi (Ustoz 03.12 musobaqasi ğolibi):
// <span class="fx-agent-holat" data-fx-agentholat data-holat="oylash" data-variant="zarra|chiziq" data-size="sm|md|lg"></span>
// 13 holat × 2 variant: «zarra» — nuqtalardan qurilgan şakl, «chiziq» — bitta çiziqli geometriya. Har harakat holat ma'nosini aytadi.
// Yengillik: sahifadagi hamma belgi BITTA requestAnimationFrame siklida çiziladi; ekrandan taşqaridagi (IntersectionObserver),
// yaşirin tabdagi va yakuniy holatga yetgan (tayyor, toxtatildi, xato — bir marta öynaydi) belgi kadr olmaydi; hammasi tinsa — sikl töxtaydi.
// Rang CSS'dan: asos — `color`, urğu — `text-decoration-color` (ikkalasi token; kun/tun va mavzu almaşsa qayta öqiladi).
// Harakat kamaytirilgan yoki data-fx-motion="none|calm" — bitta statik kadr. data-holat özgarsa — yangi sahna 0 dan boşlanadi.
// role="img" va aria-label (holat matni) — özi qöyiladi, qölda yozilgani saqlanadi.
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
const fxAgentHolat = (() => {
  const { sin, cos, PI, min, floor, exp, hypot, sqrt } = Math, TAU = PI * 2;
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const eo = x => 1 - (1 - x) ** 3;
  const eio = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
  const back = x => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
  const rnd = i => { const v = sin(i * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
  const mix = (a, b, k) => a + (b - a) * k;
  const NOM = { oylash: 'Öylayapman', reja: 'Reja tuzyapman', qidiruv: 'Qidiryapman', oqish: 'Öqiyapman', buyruq: 'Buyruq işlatyapman', yozish: 'Yozyapman', sinov: 'Sinayapman', tuzatish: 'Tuzatyapman', yuklash: 'Yuklayapman', kutish: 'Javobingizni kutyapman', tayyor: 'Tayyor', toxtatildi: 'Töxtatildi', xato: 'Xato' };

  // ---- çiziş yordamçilari: birlik — belgi yarim eni (markaz 0,0; çet ±1); g.px — bir CSS piksel şu birlikda ----
  // Nuqtalar darhol çizilmaydi: şaffoflik (16 pog'ona) va rang böyiça savatga yiğiladi, sahna oxirida har savat BITTA fill bilan çiziladi —
  // 44 nuqtali şar 44 ta emas, 6–8 ta çiziş amali (CPU ~3 baravar kam). Nuqtalar çiziqlar ustida qoladi.
  const SAVAT = Array.from({ length: 34 }, () => []);
  const d = (g, x, y, r, a, ac) => { if (a <= .03) return; const q = Math.round((a > 1 ? 1 : a) * 16); if (q) SAVAT[(ac ? 17 : 0) + q].push(x, y, r * g.px); };
  const tok = g => { const c = g.c; for (let i = 1; i < 34; i++) { const s = SAVAT[i], n = s.length; if (!n) continue; c.globalAlpha = (i > 17 ? i - 17 : i) / 16; c.fillStyle = i > 17 ? g.acc : g.base; c.beginPath(); for (let j = 0; j < n; j += 3) { c.moveTo(s[j] + s[j + 2], s[j + 1]); c.arc(s[j], s[j + 1], s[j + 2], 0, TAU); } c.fill(); s.length = 0; } };
  const d2 = (g, x, y, r, a, k) => { if (k < .99) d(g, x, y, r, a * (1 - k * k), 0); if (k > .01) d(g, x, y, r, a * k, 1); };   // asos → urğu silliq
  const st = (g, a, ac, w) => { const c = g.c; c.globalAlpha = cl(a); c.strokeStyle = ac ? g.acc : g.base; c.lineWidth = (w || g.w) * g.px; c.beginPath(); return c; };
  const poly = (c, pts, p) => {                            // siniq çiziqning p (0…1) qismi
    let L = 0; const ls = []; for (let i = 1; i < pts.length; i++) { const l = hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); ls.push(l); L += l; }
    let rest = L * cl(p); if (rest <= 0) return null; c.moveTo(pts[0][0], pts[0][1]); let end = pts[0];
    for (let i = 1; i < pts.length; i++) { const l = ls[i - 1], k = min(1, rest / l); end = [mix(pts[i - 1][0], pts[i][0], k), mix(pts[i - 1][1], pts[i][1], k)]; c.lineTo(end[0], end[1]); rest -= l; if (rest <= 0) break; }
    return end;
  };
  const rr = (c, x0, y0, x1, y1, r) => { c.moveTo(x0 + r, y0); c.arcTo(x1, y0, x1, y1, r); c.arcTo(x1, y1, x0, y1, r); c.arcTo(x0, y1, x0, y0, r); c.arcTo(x0, y0, x1, y0, r); c.closePath(); };
  const silkin = t => t > 0 ? .17 * sin(t * TAU * 5) * exp(-t * 7) : 0;   // bir marta silkiniş, özi sönadi

  // ================= A · «zarra» — nuqtalardan =================
  const A = {
    // Hajmli şar: zarralar 3D aylanadi — oldindagilari yirik va yoruğ, orqadagilari mayda va xira; bir neçtasi urğu («fikr uçquni»)
    oylash: { p: 1.2, f(g, t) {
      const L = g.lod, n = [12, 30, 64][L], R = L ? .8 : .82, ry = t * .65, ct = cos(.42), sn = sin(.42);
      for (let i = 0; i < n; i++) {
        const y0 = 1 - (i + .5) * 2 / n, q = sqrt(1 - y0 * y0), th = i * 2.39996 + ry, x = cos(th) * q, z0 = sin(th) * q;
        const y = y0 * ct - z0 * sn, k = (y0 * sn + z0 * ct + 1) / 2, ac = L ? i % 17 === 4 : i === 3;
        d(g, x * R, y * R, g.r * (L ? .45 + .85 * k : .7 + .45 * k), ac ? .45 + .55 * k : .16 + .84 * k * k, ac);
      }
    } },
    // Sochilgan nuqtalar tartibli reja qatorlariga tizilyapti: tugun + qadamlar
    reja: { p: 2.4, f(g, t) {
      const T = 4.4, u = t % T, m = [[2, 1, 2], [3, 2, 4], [4, 3, 5]][g.lod], sp = [.5, .3, .27][g.lod], x0 = [-.62, -.62, -.66][g.lod];
      const out = eio(seg(u, 3.3, 4.1)); let faol = 0; for (let k = 0; k < 3; k++) if (u >= .2 + k * .5) faol = k;
      // nuqtalar heç qaçon yöqolmaydi: soçilgan holda xira turadi, qatorga tizilganda yorişadi — birinçi kadr ham böş emas
      for (let k = 0, id = 0; k < 3; k++) for (let j = 0; j <= m[k]; j++, id++) {
        const s = .2 + k * .5 + j * .07, w = eo(seg(u, s, s + .5)) * (1 - out), sx = rnd(id) * 1.3 - .65, sy = rnd(id + 40) * 1.3 - .65, tx = x0 + j * sp, ty = (k - 1) * .5;
        d(g, mix(sx, tx, w), mix(sy, ty, w), g.r * (j ? .95 : mix(.95, 1.45, w)), mix(.45, j ? .75 : 1, w), !j && k === faol && u >= .2 && u < 3.3);
      }
    } },
    // Nuqtalar töri ustida linza kezadi: yaqinidagilar yorişadi, topilgani — urğu
    qidiruv: { p: .9, f(g, t) {
      const n = [3, 4, 5][g.lod], S = [.6, .63, .66][g.lod], RL = [.7, .64, .6][g.lod], lx = .44 * sin(t * 1.1 + .3), ly = .44 * sin(t * 1.7);
      const nishon = floor(rnd(floor(t / 3.6) + 7) * n * n);
      for (let i = 0; i < n * n; i++) {
        const x = mix(-S, S, (i % n) / (n - 1)), y = mix(-S, S, floor(i / n) / (n - 1)), k = cl(1 - hypot(x - lx, y - ly) / RL) ** 1.5;
        d2(g, x, y, g.r * (g.lod ? .8 + .8 * k : .9 + .5 * k), .45 + .55 * k, i === nishon ? cl(k * 2.2) : 0);
      }
    } },
    // Matn qatorlari: öqilgan nuqtalar yorişadi, köz — urğu nuqta
    oqish: { p: 1.6, f(g, t) {
      const rows = [[3, 3, 2], [6, 5, 6, 3], [8, 6, 8, 7, 4]][g.lod], sp = [.6, .26, .2][g.lod], x0 = [-.6, -.65, -.7][g.lod], sy = [.5, .36, .3][g.lod], v = [4.5, 7, 10][g.lod];
      const N = rows.reduce((a, b) => a + b, 0), pa = v * .9, p = (t * v) % (N + pa), q = p >= N ? eio((p - N) / pa * 1.6) : 0;
      for (let r = 0, i = 0; r < rows.length; r++) for (let j = 0; j < rows[r]; j++, i++) {
        const x = x0 + j * sp, y = (r - (rows.length - 1) / 2) * sy, bosh = p < N && i === floor(p);
        d(g, x, y, g.r * (bosh ? 1.4 : 1), p >= N ? mix(1, .45, cl(q)) : i < p ? 1 : .45, bosh);
      }
    } },
    // Terminal: «>» belgisi, buyruq nuqtalari teriladi, kursor — urğu; «Enter» — buyruq uçib ketadi, pastda natija qatori
    buyruq: { p: 1.2, f(g, t) {
      const T = 3.1, u = t % T, L = g.lod, y0 = L ? -.2 : 0, m = [1, 3, 5][L], sp = [.4, .24, .2][L], tx0 = [.08, -.14, -.16][L];
      const ch = L ? [[-.74, -.3], [-.6, -.15], [-.46, 0], [-.6, .15], [-.74, .3]] : [[-.72, -.34], [-.38, 0], [-.72, .34]];
      const te = .25 + m * .2, rs = te + .4, run = seg(u, rs, rs + .45), e = eo(run), shown = u < rs + .45 ? min(m, floor((u - .25) / .2 + 1)) : 0;
      for (const [x, y] of ch) d(g, x + .06 * sin(PI * run), y + y0, g.r, .95, 0);
      for (let j = 0; j < shown; j++) d(g, tx0 + j * sp + .5 * e, y0, g.r, 1 - e, 0);
      const cx = tx0 + (run > 0 ? 0 : (shown > 0 ? shown : 0)) * sp, yon = (u > .25 && u < te + .05) || (t * 1.7 % 1) < .55, h = g.r * 1.25 * g.px;
      const c = g.c; c.globalAlpha = yon ? 1 : .22; c.fillStyle = g.acc; c.fillRect(cx - h, y0 - h, h * 2, h * 2);
      if (L) { const n = L === 1 ? 6 : 8; for (let j = 0; j < n - 2 * (L === 1); j++) { const s = rs + .1 + j * .045; d(g, -.74 + j * (L === 1 ? .27 : .21), .44, g.r * .9, .5 * eo(seg(u, s, s + .2)) * (1 - seg(u, T - .5, T - .1)), 0); } }
    } },
    // Yozuv: nuqtalar birin-ketin paydo böladi (qöl yozuvidek biroz tölqinli), oldinda urğu «qalam uçi»; tölgaç — yuqoriga surilib ketadi
    yozish: { p: 1.5, f(g, t) {
      const L = g.lod, rows = [[4, 3], [5, 6, 3], [7, 8, 5]][L], sp = [.42, .27, .2][L], x0 = [-.63, -.68, -.7][L], sy = [.6, .44, .42][L], v = [3.4, 6, 8][L];
      const N = rows.reduce((a, b) => a + b, 0), tw = N / v, T = tw + 1.1, u = t % T, q = eio(seg(u, tw + .5, T)), bosh = floor(u * v);
      let i = 0, lx = 0, ly = 0;
      for (let r = 0; r < rows.length; r++) for (let j = 0; j < rows[r]; j++, i++) {
        const x = x0 + j * sp, y = (r - (rows.length - 1) / 2) * sy + (L ? .05 * sin(j * 1.9 + r * 2) : 0) - .4 * q, k = seg(u, i / v, i / v + .18);
        if (u < tw && i === bosh) d(g, x, y, g.r * 1.4, 1, 1); else d(g, x, y, g.r * back(k), k * (1 - q), 0);
        lx = x + sp; ly = y;
      }
      if (u >= tw) d(g, lx, ly, g.r * 1.4, ((t * 1.6 % 1) < .55 ? 1 : .25) * (1 - q), 1);
    } },
    // Sinov: «kutilgan» va «haqiqiy» qatorlar juft-juft solishtiriladi — mos kelgan juft bir-biriga tortilib yorişadi, orasida boğ paydo böladi
    sinov: { p: 9, f(g, t) {
      const m = [3, 4, 6][g.lod], sp = [.56, .42, .27][g.lod], gy = [.34, .32, .3][g.lod], te = .2 + m * .42, T = te + 1.1, u = t % T, q = eio(seg(u, te + .5, te + .95));
      for (let i = 0; i < m; i++) {
        const x = (i - (m - 1) / 2) * sp, ti = .2 + i * .42, k = seg(u, ti, ti + .32), pull = .12 * sin(PI * k), a = mix(k >= 1 ? 1 : .45 + .55 * k, .45, q), ac = k > 0 && k < 1;
        d(g, x, -gy + pull, g.r * (ac ? 1.3 : 1), a, ac); d(g, x, gy - pull, g.r * (ac ? 1.3 : 1), a, ac);
        if (g.lod) d(g, x, 0, g.r * .6, .55 * seg(u, ti + .26, ti + .42) * (1 - q), 0);
      }
    } },
    // Tuzatiş: soçilib ketgan zarralar birma-bir (urğu bölib) öz joyiga qaytadi va olti burçakli «gayka» bölib yiğiladi
    tuzatish: { p: 2.3, f(g, t) {
      const per = [1, 2, 3][g.lod], N = 6 * per, R = .72, T = 4, c = floor(t / T), u = t % T, out = eo(seg(u, 0, .35));
      for (let i = 0; i < N; i++) {
        const sd = floor(i / per), f = (i % per) / per, a0 = sd * TAU / 6 - PI / 2, a1 = a0 + TAU / 6, tx = mix(cos(a0), cos(a1), f) * R, ty = mix(sin(a0), sin(a1), f) * R;
        const sa = rnd(i + c * 7) * TAU, sr = .2 + .62 * rnd(i * 3 + c), tj = .6 + ((i * 5) % N) * (1.9 / N), w = out * (1 - back(seg(u, tj, tj + .45))), yur = u > tj - .15 && u < tj + .45, j = w > .5 ? .025 : 0;
        d(g, mix(tx, cos(sa) * sr, w) + j * sin(t * 5 + i), mix(ty, sin(sa) * sr, w) + j * cos(t * 4 + i * 2), g.r * (yur ? 1.4 : 1.1), yur ? 1 : mix(1, .5, cl(w)), yur);
      }
    } },
    // Yuklaş: zarralar girdob bölib aylanib yuqoriga çiqadi (3D: oldindagisi yirik, orqadagisi xira), tepada torayib erib ketadi
    yuklash: { p: .8, f(g, t) {
      const L = g.lod, n = [8, 20, 36][L], W = L ? .6 : .52;
      for (let i = 0; i < n; i++) {
        const u = (t * .3 + rnd(i + 3)) % 1, th = i * 2.39996 + t * 1.3 + u * 3, k = (sin(th) + 1) / 2, env = sin(PI * u) ** .7;
        d(g, cos(th) * W * (1 - .3 * u), .86 - 1.72 * u, g.r * (L ? .5 + .8 * k : .75 + .4 * k) * (.6 + .4 * env), (.22 + .78 * k) * env, L ? i % 11 === 3 : i === 2);
      }
    } },
    // Kutiş: markazda urğu nuqta sokin nafas oladi, atrofida qiya orbita(lar) sekin aylanadi — oldingi zarralar yirik, orqadagilari xira
    kutish: { p: .6, f(g, t) {
      const L = g.lod, n = [8, 14, 18][L], s = .5 + .5 * sin(t * TAU / 2.4), R = .76;
      d(g, 0, 0, g.r * (1.6 + .5 * s), .6 + .4 * s, 1);
      for (let r = 0; r < (L === 2 ? 2 : 1); r++) { const tl = r ? -1.08 : 1.08, ph = r ? -.62 : .62, cp = cos(ph), sp = sin(ph);
        for (let i = 0; i < n; i++) { const a = i * TAU / n + t * .45 * (r ? -1 : 1), x = cos(a) * R, y0 = sin(a) * R, y = y0 * cos(tl), k = (sin(a) * sin(tl) + 1) / 2;
          d(g, x * cp - y * sp, x * sp + y * cp, g.r * (L ? .5 + .8 * k : .75 + .4 * k), .22 + .78 * k, !i); } }
    } },
    // Tayyor: sochilgan nuqtalar yiğilib «✓» böladi, ustidan urğu tölqini ötib — belgi urğu rangida qoladi
    tayyor: { once: 1.3, f(g, t) {
      const N = [5, 7, 10][g.lod], n1 = [1, 2, 3][g.lod], P = [[-.54, .04], [-.17, .42], [.56, -.4]];
      for (let i = 0; i < N; i++) {
        const tx = i <= n1 ? mix(P[0][0], P[1][0], i / n1) : mix(P[1][0], P[2][0], (i - n1) / (N - 1 - n1)), ty = i <= n1 ? mix(P[0][1], P[1][1], i / n1) : mix(P[1][1], P[2][1], (i - n1) / (N - 1 - n1));
        const a0 = rnd(i + 5) * TAU, k = eo(seg(t, i * .05, i * .05 + .55)), ak = seg(t, .6 + i * .04, .82 + i * .04);
        d2(g, mix(cos(a0) * .82, tx, k), mix(sin(a0) * .82, ty, k), g.r * 1.25 * (1 + .5 * sin(PI * ak)), .5 + .5 * k, ak);
      }
    } },
    // Töxtatildi: aylanayotgan halqa sekinlaşib, ikki ustunli «pauza» belgisiga tizilib qotadi
    toxtatildi: { once: 1.1, f(g, t) {
      const n = [3, 4, 5][g.lod], tau = min(t, .7), rot = 4.2 * (tau - tau * tau / 1.4) - 4.2 * .35, m = eio(seg(t, .35, 1)), X = .3, Hh = .54;
      for (let sd = 0; sd < 2; sd++) for (let k = 0; k < n; k++) { const a = (sd ? -PI / 2 : PI / 2) + PI * (k + .5) / n + rot, ty = (sd ? 1 : -1) * mix(-Hh, Hh, k / (n - 1));
        d(g, mix(cos(a) * .68, sd ? X : -X, m), mix(sin(a) * .68, ty, m), g.r * 1.25, .95, 0); }
    } },
    // Xato: nuqtalar «×» bölib yiğiladi, bir marta silkinadi va töxtaydi (urğu — xato rangi)
    xato: { once: 1.05, f(g, t) {
      const q = g.lod === 2 ? [.22, .44, .66] : g.lod ? [.3, .6] : [.52], pts = [[0, 0]]; for (const v of q) pts.push([v, v], [-v, v], [v, -v], [-v, -v]);
      const dx = silkin(t - .42);
      pts.forEach(([x, y], i) => { const a0 = rnd(i + 2) * TAU, k = eo(seg(t, i * .015, i * .015 + .36)); d(g, mix(cos(a0) * .85, x, k) + dx, mix(sin(a0) * .85, y, k), g.r * 1.2, .5 + .5 * k, 1); });
    } },
  };

  // ================= B · «chiziq» — çiziqli geometriya =================
  const B = {
    // Fikr halqasi: «∞» izi böylab yoruğ dum yuguradi, uçida urğu nuqta
    oylash: { p: 1, f(g, t) {
      const a = .86, ky = g.lod ? 1.5 : 1.75, P = th => { const q = 1 + sin(th) ** 2; return [a * cos(th) / q, ky * a * sin(th) * cos(th) / q]; };
      let c = st(g, .16, 0); const n = g.lod ? 56 : 36; for (let i = 0; i <= n; i++) { const p = P(i * TAU / n); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke();
      const h = t * TAU / 2.6, m = 14; g.c.lineCap = 'butt';
      for (let i = 0; i < m; i++) { c = st(g, ((i + 1) / m) ** 1.6, 0); for (let s = 0; s <= 3; s++) { const p = P(h - 1.9 * (1 - (i + s / 3) / m)); s ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke(); }
      g.c.lineCap = 'round'; const p = P(h); d(g, p[0], p[1], g.w * 1.25, 1, 1);
    } },
    // Reja: uç qadam ketma-ket çiziladi (tugun + çiziq), joriy qadam — urğu
    reja: { p: 2.4, f(g, t) {
      const T = 4.2, u = t % T, L = g.lod, nx = L ? -.64 : -.7, lx = L ? -.36 : -.34, ends = [.74, .38, .58]; let faol = 0; for (let k = 0; k < 3; k++) if (u >= .15 + k * .45) faol = k;
      for (let k = 0; k < 3; k++) { const y = (k - 1) * (L ? .5 : .54), c = st(g, .35, 0); c.moveTo(lx, y); c.lineTo(ends[k], y); c.stroke(); d(g, nx, y, g.w * .7, .4, 0); }   // xira karkas — birinçi kadr böş emas
      for (let k = 0; k < 3; k++) {
        const s = .15 + k * .45, y = (k - 1) * (L ? .5 : .54), n = back(seg(u, s, s + .28)), ln = eo(seg(u, s + .1, s + .5)), e = eio(seg(u, 3.2 + k * .08, 3.6 + k * .08)), ac = k === faol && u < 3.2;
        if (L && k) { const c = st(g, .32 * seg(u, s - .1, s + .15) * (1 - e), 0); c.moveTo(nx, y - .36); c.lineTo(nx, y - .14); c.stroke(); }
        if (n > 0 && e < 1) { if (L) { const c = st(g, (1 - e) * .95, ac); c.arc(nx, y, .095 * n, 0, TAU); c.stroke(); } else d(g, nx, y, g.r * 1.4 * n, 1 - e, ac); }
        if (ln > 0 && e < 1) { const c = st(g, ac ? .95 : .55, 0); c.moveTo(lx, y); c.lineTo(mix(lx, ends[k], ln * (1 - e)), y); c.stroke(); }
      }
    } },
    // Radar: nur doira böylab aylanib skanerlaydi, topilgan joy urğu bölib yonadi
    qidiruv: { p: 1.1, f(g, t) {
      const R = .76, sa = t * TAU / 2.2, n = [4, 7, 10][g.lod]; let c = st(g, .3, 0); c.arc(0, 0, R, 0, TAU); c.stroke();
      g.c.lineCap = 'butt'; for (let k = n; k >= 0; k--) { c = st(g, k ? .5 * (1 - k / (n + 1)) ** 2 : .95, 0); c.moveTo(0, 0); c.lineTo(cos(sa - k * .075) * (R - .08), sin(sa - k * .075) * (R - .08)); c.stroke(); } g.c.lineCap = 'round';
      const cy = floor((sa + 1) / (2 * TAU)), ba = rnd(cy + 3) * TAU, br = .3 + .28 * rnd(cy + 9), df = (((sa - ba) % TAU) + TAU) % TAU / TAU * 2.2;
      d(g, cos(ba) * br, sin(ba) * br, g.w * (1 + .5 * exp(-df * 6)), exp(-df * 1.5), 1); d(g, 0, 0, g.w * .75, 1, 0);
    } },
    // Hujjat: qatorlar birma-bir «öqiladi» — yoruğ qism çapdan öngga ösadi, köz — urğu nuqta
    oqish: { p: 1.5, f(g, t) {
      const L = g.lod, ys = L ? [-.42, -.14, .14, .42] : [-.5, 0, .5], x0 = L ? -.3 : -.72, x1 = L ? .3 : .72, xl = L ? .04 : .16, n = ys.length, per = .55, T = n * per + .8, u = t % T, q = eio(seg(u, n * per + .3, T - .05));
      if (L) { const c = st(g, .42, 0); rr(c, -.56, -.76, .56, .76, .15); c.stroke(); }
      ys.forEach((y, i) => { const e = i === n - 1 ? xl : x1, p = eio(seg(u, i * per, i * per + per * .9)); let c = st(g, .4, 0); c.moveTo(x0, y); c.lineTo(e, y); c.stroke();
        if (p > 0) { c = st(g, mix(.95, 0, q), 0); c.moveTo(x0, y); c.lineTo(mix(x0, e, p), y); c.stroke(); if (p < 1) d(g, mix(x0, e, p), y, g.w * 1.05, 1, 1); } });
    } },
    // Terminal: «>» va urğu kursor; buyruq teriladi, «Enter» — qator yuqoriga uçib ketadi, belgi turtki oladi
    buyruq: { p: 1, f(g, t) {
      const T = 2.9, u = t % T, e = eo(seg(u, 1.5, 1.9)), run = seg(u, 1.5, 1.9), tx = u < 1.9 ? .38 * floor(seg(u, .2, 1.1) * 4) / 4 : 0, nx = .1 * sin(PI * run), y = .4;
      let c = st(g, .95, 0); c.lineJoin = 'round'; c.moveTo(-.68 + nx, -.4); c.lineTo(-.26 + nx, 0); c.lineTo(-.68 + nx, .4); c.stroke();
      if (tx > 0 && e < 1) { c = st(g, .7 * (1 - e), 0); c.moveTo(.02, y - .3 * e); c.lineTo(.02 + tx, y - .3 * e); c.stroke(); }
      const cx = .02 + (run > 0 ? 0 : tx) + (tx && !run ? .08 : 0), yon = (u > .2 && u < 1.15) || (t * 1.7 % 1) < .55; c = st(g, yon ? 1 : .2, 1, g.w * 1.15); c.moveTo(cx, y); c.lineTo(cx + .24, y); c.stroke();
    } },
    // Qöl yozuvi: tölqinli çiziq qalam ostidan çiqib boradi, uçida urğu nuqta
    yozish: { p: 1.9, f(g, t) {
      const L = g.lod, rows = L ? [[-.3, .76, .13, 10], [.32, .26, .13, 10]] : [[0, .76, .27, 7.4]], len = rows.reduce((a, r) => a + r[1] + .76, 0), tw = len / 1.45, T = tw + 1, u = t % T, q = eio(seg(u, tw + .5, T));
      let done = u * 1.45, tip = null;
      for (const [y0, x1, amp, kf] of rows) { const l = x1 + .76, p = cl(done / l); done -= l; if (p <= 0) break;
        const c = st(g, .95 * (1 - q), 0), xe = mix(-.76, x1, p); let x = -.76, y;
        for (; ; x = min(x + .025, xe)) { y = y0 + amp * sin((x + .76) * kf) * min(1, (x + .76) * 5); x === -.76 ? c.moveTo(x, y) : c.lineTo(x, y); if (x >= xe) break; }
        c.stroke(); tip = [x, y]; }
      if (!tip) tip = [-.76, rows[0][0]];
      if (tip) d(g, tip[0], tip[1], g.w * 1.15, (u < tw ? 1 : (t * 1.6 % 1) < .55 ? 1 : .25) * (1 - q), 1);
    } },
    // Sinov: quti içini skaner çizigi tekşiradi, keyin urğu «✓» çiziladi — har ölçamda bir xil ğoya
    sinov: { p: .72, f(g, t) {
      const v = t % 1.05, h = g.lod ? .62 : .66, s = h / .52;
      let c = st(g, .55, 0); rr(c, -h, -h, h, h, .17 * s); c.stroke();
      const k = seg(v, 0, .4), a = .6 * sin(PI * k); if (a > .01) { c = st(g, a, 0); const y = mix(-h + .14, h - .14, eio(k)); c.moveTo(-h + .16, y); c.lineTo(h - .16, y); c.stroke(); }
      const p = eo(seg(v, .38, .66)); if (p > 0) { c = st(g, 1 - seg(v, .88, 1.02), 1, g.w * 1.1); c.lineJoin = 'round'; poly(c, [[-.27 * s, .02 * s], [-.07 * s, .22 * s], [.29 * s, -.2 * s]], p); c.stroke(); }
    } },
    // Tuzatiş: uzilib, uçlari ikki yoqqa qayrilgan çiziq — uçlari (urğu) bir-biriga tortilib ulanadi va töğrilanadi; ulangan joyda uçqun
    tuzatish: { p: 1.5, f(g, t) {
      const T = 3.4, cyc = floor(t / T), u = t % T, sg = (cyc + (u > 2.9 ? 1 : 0)) % 2 ? -1 : 1, dd = u < 2.9 ? 1 - back(seg(u, .95, 1.45)) : eo(seg(u, 2.9, 3.15)), ad = dd < 0 ? -dd : dd, j = ad > .5 ? .02 * sin(t * 9) : 0;
      const lx = -.13 * ad, ly = -sg * dd * .36 + j, rx = .13 * ad, ry = sg * dd * .36 - j;
      let c = st(g, .95, 0); c.moveTo(-.8, 0); c.lineTo(-.42, 0); c.lineTo(lx, ly); c.moveTo(rx, ry); c.lineTo(.42, 0); c.lineTo(.8, 0); c.stroke();
      d(g, lx, ly, g.w * .95, cl(ad * 2), 1); d(g, rx, ry, g.w * .95, cl(ad * 2), 1);
      const k = seg(u, 1.38, 1.9); if (k > 0 && k < 1) { c = st(g, 1 - k, 1); c.arc(0, 0, .08 + .32 * eo(k), 0, TAU); c.stroke(); }
    } },
    // Yuklaş: burçaklar yuqoriga oqadi (birinçisi — urğu), pastda manba çizigi
    yuklash: { p: .5, f(g, t) {
      const L = g.lod, n = L ? 3 : 2, w = .46, hh = .25;
      if (L) { const c = st(g, .4, 0); c.moveTo(-w, .86); c.lineTo(w, .86); c.stroke(); }
      for (let k = 0; k < n; k++) { const u = (t * .55 + k / n) % 1, y = (L ? .52 : .62) - (L ? 1.12 : 1.24) * u, c = st(g, sin(PI * u) ** .8, !k); c.lineJoin = 'round'; c.moveTo(-w, y + hh); c.lineTo(0, y - hh); c.lineTo(w, y + hh); c.stroke(); }
    } },
    // Kutiş: xabar pufagi sokin nafas oladi, içida urğu kursor — «navbat sizda»
    kutish: { p: 0, f(g, t) {
      const x0 = -.78, x1 = .78, y0 = -.64, y1 = .36, r = .27; let c = st(g, .62 + .2 * sin(t * TAU / 2.4), 0); c.lineJoin = 'round';
      c.moveTo(x0 + r, y0); c.arcTo(x1, y0, x1, y1, r); c.arcTo(x1, y1, x0, y1, r); c.lineTo(-.18, y1); c.lineTo(-.52, .72); c.lineTo(-.5, y1); c.arcTo(x0, y1, x0, y0, r * .8); c.arcTo(x0, y0, x1, y0, r); c.closePath(); c.stroke();
      c = st(g, cl(.5 + .95 * cos(t * TAU / 1.2)), 1, g.w * 1.15); c.moveTo(-.34, -.4); c.lineTo(-.34, .1); c.stroke();
    } },
    // Tayyor: doira yopiladi, içida urğu «✓» çiziladi, yengil «nafas» bilan qotadi
    tayyor: { once: 1.05, f(g, t) {
      const c0 = g.c, s = 1 + .07 * sin(PI * seg(t, .7, 1.05)); c0.save(); c0.scale(s, s);
      let c = st(g, .35, 0); c.arc(0, 0, .76, 0, TAU); c.stroke();
      c = st(g, .9, 0); c.arc(0, 0, .76, -PI / 2, -PI / 2 + TAU * eio(seg(t, 0, .5)) + .001); c.stroke();
      const p = eo(seg(t, .38, .74)); if (p > 0) { c = st(g, 1, 1, g.w * 1.15); c.lineJoin = 'round'; poly(c, [[-.34, .03], [-.09, .28], [.37, -.24]], p); c.stroke(); }
      c0.restore();
    } },
    // Töxtatildi: aylanayotgan yoy sekinlaşib doiraga yopiladi, içida «stop» kvadrati paydo böladi
    toxtatildi: { once: .95, f(g, t) {
      const tau = min(t, .7), a0 = -PI / 2 + 5 * (tau - tau * tau / 1.4) - 5 * .35, sw = mix(1.4, TAU, eio(seg(t, .12, .7)));
      let c = st(g, mix(.9, .5, seg(t, .4, .8)), 0); c.arc(0, 0, .76, a0, a0 + sw); c.stroke();
      const k = seg(t, .4, .75); if (k > 0) { const h = .27 * mix(.6, 1, back(k)); c = g.c; c.globalAlpha = .95 * seg(t, .4, .6); c.fillStyle = g.base; c.beginPath(); rr(c, -h, -h, h, h, h * .28); c.fill(); }
    } },
    // Xato: doira va «!» xato rangida çiziladi, bir marta silkinadi va töxtaydi
    xato: { once: 1.05, f(g, t) {
      const dx = silkin(t - .5); let c = st(g, .35, 1); c.arc(dx, 0, .76, 0, TAU); c.stroke();
      c = st(g, .92, 1); c.arc(dx, 0, .76, -PI / 2, -PI / 2 + TAU * eo(seg(t, 0, .34)) + .001); c.stroke();
      const p = eo(seg(t, .2, .46)); if (p > 0) { c = st(g, 1, 1, g.w * 1.2); c.moveTo(dx, -.38); c.lineTo(dx, mix(-.38, .1, p)); c.stroke(); }
      const k = seg(t, .4, .62); if (k > 0) d(g, dx, .37, g.w * .78 * back(k), 1, 1);
    } },
  };
  const SAHNA = { zarra: A, chiziq: B };

  // ---- umumiy sikl ----
  const hamma = new Set(), mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  let raf = 0, io = null;
  const chiz = it => {
    const S = it.S || (it.S = it.root.clientWidth || 24), dpr = min(window.devicePixelRatio || 1, 3), px = Math.round(S * dpr), cv = it.cv;
    if (cv.width !== px) { cv.width = cv.height = px; }
    const c = it.c, sc = it.sahna, t = it.tinch ? (sc.once || sc.p) : sc.once ? min(it.t, sc.once) : it.t;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, px, px); c.setTransform(px / 2, 0, 0, px / 2, px / 2, px / 2);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const lod = S < 20 ? 0 : S < 36 ? 1 : 2, g = { c, px: 2 / S, lod, base: it.base, acc: it.acc, r: [1.1, 1.05, 1.3][lod], w: [1.3, 1.5, 1.6][lod] };
    sc.f(g, t); tok(g);
    if (!it.tinch && it.t < .16) { c.globalCompositeOperation = 'destination-in'; c.globalAlpha = .75 + .25 * eo(it.t / .16); c.fillStyle = '#000'; c.fillRect(-1, -1, 2, 2); c.globalCompositeOperation = 'source-over'; }   // yangi holat 160 ms da yumşoq kiradi; birinçi kadr ham körinadi (böş kadr yöq)
    c.globalAlpha = 1; it.iflos = false;
    if (sc.once && it.t >= sc.once) it.tugadi = true;
  };
  const yurar = it => it.kor && !it.tinch && !it.tugadi;
  const sikl = now => {
    raf = 0; let jonli = 0;
    for (const it of hamma) {
      if (!it.root.isConnected) { hamma.delete(it); io && io.unobserve(it.root); continue; }
      if (yurar(it)) { if (it.oxirgi) it.t += min(now - it.oxirgi, 64) / 1000; it.oxirgi = now; chiz(it); if (yurar(it)) jonli++; }
      else { it.oxirgi = 0; if (it.iflos && it.kor) chiz(it); }
    }
    // Kadr byudjeti: har kadr brauzerga butun sahifa siklini yurgizadi (bu sahifa ağirligiga boğliq, belgiga emas), şuning uçun 60 kadr/s
    // kiçik belgi uçun isrof. 12 tagaça jonli belgi — ~30 kadr/s; undan köp (demo töri kabi) — ~20 kadr/s (60 Hz ekranda 24 bölmaydi):
    // 26 ta belgi bilan ham asosiy oqim ~7 % atrofida qoladi (ölçov — jurnal 03.12).
    if (jonli && !document.hidden) raf = setTimeout(() => { raf = requestAnimationFrame(sikl); }, jonli > 12 ? 34 : 24);
  };
  const turt = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(sikl); };

  const ula = root => {
    const cv = document.createElement('canvas'); cv.className = 'fx-agent-holat__kanvas'; cv.setAttribute('aria-hidden', 'true'); root.append(cv);
    const it = { root, cv, c: cv.getContext('2d'), t: 0, oxirgi: 0, kor: !('IntersectionObserver' in window), tinch: false, tugadi: false, iflos: true, S: 0, base: '#888', acc: '#888', sahna: A.oylash };
    let avto = !root.hasAttribute('aria-label') && !root.hasAttribute('aria-hidden');
    if (!root.hasAttribute('role') && !root.hasAttribute('aria-hidden')) root.setAttribute('role', 'img');
    const rang = () => { const cs = getComputedStyle(root); it.base = cs.color; it.acc = cs.textDecorationColor || cs.color; it.iflos = true; };
    const tinchmi = () => { it.tinch = mq.matches || !!root.closest('[data-fx-motion="none"], [data-fx-motion="calm"]'); it.iflos = true; };
    const holat = () => {
      const h = root.dataset.holat, set = SAHNA[root.dataset.variant] || A; it.sahna = set[h] || set.oylash; it.t = 0; it.oxirgi = 0; it.tugadi = false; it.iflos = true;
      if (avto) root.setAttribute('aria-label', NOM[h] || NOM.oylash);
    };
    holat(); rang(); tinchmi(); hamma.add(it);
    new MutationObserver(() => { holat(); rang(); turt(); }).observe(root, { attributes: true, attributeFilter: ['data-holat', 'data-variant'] });
    new ResizeObserver(() => { it.S = 0; it.iflos = true; turt(); }).observe(root);
    if ('IntersectionObserver' in window) { io = io || new IntersectionObserver(es => { for (const e of es) if (e.target.fxAgentHolat) e.target.fxAgentHolat.kor = e.isIntersecting; turt(); }); root.fxAgentHolat = it; io.observe(root); }
    // Mavzu/rejim almaşdi: joriy kadr darhol yangi rangda çiziladi (vaqt siljimaydi — navbatdagi kadrni kutmaydi);
    // rang CSS ötişi bilan kelsa — ötiş tugagaç yana bir bor öqiladi
    const yangila = () => {
      rang(); tinchmi(); if (it.kor) chiz(it); turt();
      setTimeout(() => { if (!root.isConnected) return; const b = it.base, a = it.acc; rang(); if (b !== it.base || a !== it.acc) { if (it.kor) chiz(it); turt(); } }, 400);
    };
    fxUlanLib.tingla(root, document, 'visibilitychange', turt);
    fxUlanLib.kuzat(root, document.documentElement, yangila, { attributes: true, attributeFilter: ['data-fx-scheme', 'data-fx-theme', 'data-fx-motion', 'class', 'style'] });
    if (mq.addEventListener) { fxUlanLib.tingla(root, mq, 'change', yangila); fxUlanLib.tingla(root, matchMedia('(prefers-color-scheme: dark)'), 'change', yangila); }
    turt();
  };
  return { ula, NOM };
})();

export function agentholat(root) {
  if (root.querySelector(':scope > .fx-agent-holat__kanvas')) return;
  fxAgentHolat.ula(root);
}

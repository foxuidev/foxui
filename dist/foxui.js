// FoxUI (bepul) xulq qatlami — avtomatik yaratilgan. Ulaniş: <script type="module" src="foxui/foxui.js"></script>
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

function agentholat(root) {
  if (root.querySelector(':scope > .fx-agent-holat__kanvas')) return;
  fxAgentHolat.ula(root);
}

// API kalitlari (4.188): <section class="fx-apikeys" data-fx-apikeys> — «Yangi kalit» dialogi (<dialog> ichida form.fx-apikeys__form:
// name, muddat select [name="expires"] (kun; 0 — muddatsiz), ruxsat radio [name="scope"]), bir martalik panel .fx-apikeys__reveal
// (.fx-apikeys__key + fx-copy + [data-apikeys-done]), jadval tbody'da .fx-apikeys__row. Yaratish: «fx-apikey-create» (cancelable, detail
// {name, expires, scope, reveal(key)}) — server kalit bersa: e.preventDefault() va keyin e.detail.reveal('fx_live_…'); aks holda namuna
// uchun brauzerda tasodifiy kalit yasaladi. Panel yopilganda kalit DOMdan oʻchiriladi. Bekor qilish — fxConfirm, qator «Bekor qilingan».
// Hodisa: «fx-apikey-revoke» {name, prefix}.
function apikeys(root) {
  const dlg = root.querySelector('dialog'), form = dlg?.querySelector('.fx-apikeys__form'), tbody = root.querySelector('.fx-apikeys__table tbody');
  const panel = root.querySelector('.fx-apikeys__reveal'), keyEl = panel?.querySelector('.fx-apikeys__key'), title = panel?.querySelector('.fx-apikeys__reveal-title');
  if (!form || !tbody || !panel || !keyEl) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const p2 = n => String(n).padStart(2, '0'), dmy = d => `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`;
  const rand = n => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => a[x % a.length]).join(''); };
  let newRow = null;
  const reveal = ({ name, key, expires, scope }) => {
    const exp = +expires ? new Date(Date.now() + +expires * 864e5) : null;
    const tr = document.createElement('tr'); tr.className = 'fx-apikeys__row'; tr.dataset.state = 'new'; tr.dataset.name = name;
    tr.innerHTML = `<td><span class="fx-apikeys__name">${esc(name)}</span></td><td><span class="fx-apikeys__prefix">${esc(key.slice(0, 12))}…</span></td><td>${esc(scope)}</td>` +
      `<td class="fx-apikeys__muted">${dmy(new Date())}</td><td class="fx-apikeys__muted">Hali işlatilmagan</td><td class="fx-apikeys__muted fx-apikeys__expires">${exp ? dmy(exp) : 'Muddatsiz'}</td>` +
      `<td><button class="fx-btn" type="button" data-variant="danger-ghost" data-size="sm" data-apikeys-revoke aria-label="«${esc(name)}» kalitini bekor qiliş">Bekor qiliş</button></td>`;
    tbody.prepend(tr); newRow = tr;
    keyEl.textContent = key; if (title) title.textContent = `«${name}» kaliti yaratildi`;
    panel.hidden = false; (title || panel).setAttribute('tabindex', '-1'); (title || panel).focus();
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const fd = new FormData(form), name = String(fd.get('name') || '').trim(), expires = String(fd.get('expires') || '0');
    const scopeEl = form.querySelector('[name="scope"]:checked'), scope = scopeEl ? (scopeEl.closest('label')?.textContent.trim() || scopeEl.value) : 'Töliq';
    dlg.close();
    let done = false;
    const ev = new CustomEvent('fx-apikey-create', { bubbles: true, cancelable: true, detail: { name, expires: +expires, scope, reveal: key => { if (!done) { done = true; reveal({ name, key, expires, scope }); } } } });
    root.dispatchEvent(ev);
    if (!ev.defaultPrevented) ev.detail.reveal('fx_live_' + rand(32));
    form.reset();
  });
  panel.querySelector('[data-apikeys-done]')?.addEventListener('click', () => {
    keyEl.textContent = ''; panel.hidden = true;
    if (newRow) { newRow.querySelector('[data-apikeys-revoke]')?.focus(); setTimeout(() => { if (newRow?.dataset.state === 'new') delete newRow.dataset.state; }, 4000); }
  });
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-apikeys-revoke]'); if (!b) return;
    const tr = b.closest('.fx-apikeys__row'), name = tr?.querySelector('.fx-apikeys__name')?.textContent.trim() || '', prefix = tr?.querySelector('.fx-apikeys__prefix')?.textContent.trim() || '';
    const yes = await fxConfirm({ title: `«${name}» kaliti bekor qilinsinmi?`, text: 'Şu kalitdan foydalanayotgan integratsiyalar darhol işlamay qoladi. Buni qaytarib bölmaydi.', confirm: 'Bekor qiliş', cancel: 'Qoldiriş', tone: 'danger' });
    if (!yes) { b.focus(); return; }
    tr.dataset.state = 'revoked';
    const st = tr.querySelector('.fx-apikeys__expires'); if (st) st.innerHTML = '<span class="fx-status" data-tone="neutral">Bekor qilingan</span>';
    const cell = b.parentElement; b.remove(); cell.innerHTML = '<span class="fx-apikeys__muted">—</span>';
    root.dispatchEvent(new CustomEvent('fx-apikey-revoke', { bubbles: true, detail: { name, prefix } }));
    (root.querySelector('.fx-apikeys__row:not([data-state="revoked"]) [data-apikeys-revoke]') || root.querySelector('.fx-apikeys__head .fx-btn'))?.focus();
  });
}

// Tasdiqlash soʻrovi: [data-approve] / [data-deny] / [data-always] tugmalari qarorni yozadi — data-state="approved|denied", natija
// .fx-approval__result da (role="status"), fokus natijaga oʻtadi (tugmalar yashirinadi). Hodisa: fx-approval {decision: approve|deny|always} (bubbles).
// data-autofocus boʻlsa, soʻrov paydo boʻlganda fokus XAVFSIZ tugmaga ([data-deny]) tushadi. Matnlar: data-text-approved / -denied / -always.
function approval(root) {
  const result = root.querySelector('.fx-approval__result');
  const T = { approve: root.dataset.textApproved || 'Ruxsat berildi', always: root.dataset.textAlways || 'Har doim ruxsat etildi', deny: root.dataset.textDenied || 'Rad etildi' };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-approve], [data-deny], [data-always]');
    if (!b || !root.contains(b) || (root.dataset.state && root.dataset.state !== 'pending')) return;
    const d = b.hasAttribute('data-deny') ? 'deny' : b.hasAttribute('data-always') ? 'always' : 'approve';
    root.dataset.state = d === 'deny' ? 'denied' : 'approved';
    if (result) { result.textContent = T[d]; result.tabIndex = -1; result.focus(); }
    root.dispatchEvent(new CustomEvent('fx-approval', { bubbles: true, detail: { decision: d } }));
  });
  if (root.hasAttribute('data-autofocus') && root.dataset.state !== 'approved' && root.dataset.state !== 'denied') root.querySelector('[data-deny]')?.focus();
}

// AI yordamchi widget'i («Guli saytda»): oʻng pastki burchakda dumaloq tugma → suhbat oynasi. Har sayt faqat sozlama beradi (ota — FoxUI).
// <div class="fx-assistant" data-fx-assistant data-endpoint="https://…" data-site="redfox" data-name="Guli" data-color="coral"
//      [data-lang="uz|ru|en"] [data-greeting="…"] [data-suggestions="Narxlar|Muddat|Portfolio"] [data-handoff-telegram="@…"]
//      [data-handoff-phone="+998…"] [data-greet-delay="8000"] [data-greet="off"] [data-link-hosts="redfox.uz,t.me"] [data-i18n='{"placeholder":"…"}']
//      [data-greeting-ru="…"] [data-suggestions-ru="…"]   ← til boʻyicha matn (<html lang> yoki data-lang; yoʻq boʻlsa — umumiysi)
//      [data-surface="var(--c-bg)"] [data-text="var(--c-text)"]  ← panel foni/matni saytnikidan (yoki CSS: --assistant-surface / --assistant-text)
//      shrift — mustaqil widget'da saytnikidan (meros); boshqasi kerak boʻlsa CSS: --assistant-font
//      [data-okina="‘"]  ← sayt shriftida ʻ (U+02BB) yoʻq boʻlsa: koʻrsatishda shu belgiga almashtiriladi (RedFox — ‘ U+2018)
//      [data-panel-css="/_astro/assistant-panel.x.css"]   ← mustaqil widget: panel CSS manzili (bundler'li saytda), birinchi ochilishda yuklanadi
//      [data-exclude="/admin*,/login*"]>                    ← bu sahifalarda widget chiqmaydi (standart: admin, kabinet, login, checkout)
//   <img class="fx-assistant__mascot" src="…" alt="">   ← ixtiyoriy personaj; yoʻq boʻlsa — tugmada chat ikonkasi, sarlavhada bosh harf
//   yoki data-face="orb" — abstrakt shar (fx-orb, Siri kabi), holatlarga harakat bilan javob beradi
// </div>
// Backend (FoxOS shartnomasi 17.10): POST endpoint {site, session_id, message ≤ 800, page_url} → {reply, suggestions?, handoff?: {telegram?, phone?, reason?}}.
// handoff — byudjet tugagan yoki odam kerak: widget «menejer bilan bogʻlaning» holatini koʻrsatadi. Cookie yoʻq; sessiya — sessionStorage.
// ui?: string — foxui/ai-katalog HTML (09.11): javob ostida blok, oq röyxat bilan tozalanadi; LeadForm vidjet içida → kontakt: {ism, telefon, email, xabar}
// form?: {ism?, telefon?, xato?} (FoxOS 21.10) — Guli kontakt soʻraganda pufak ostida ixcham forma: POST {site, session_id, page_url, kontakt: {ism, telefon}}
// (message yoʻq) → {reply, suggestions, form?}; yana form kelsa — xato maydon ostida, aks holda «✓ Yuborildi» (takror bosilmaydi).
const T = {
  uz: { more: 'Davomi', open: 'Yordamçi bilan suhbat', close: 'Yopiş', online: 'onlayn', placeholder: 'Savolingizni yozing…', send: 'Yuboriş', typing: 'Yozmoqda', note: 'Javobni AI beradi — xato bölişi mumkin.', error: 'Javob kelmadi. Qayta urinib köring.', failed: 'Xatolik yuz berdi — menejerimiz bilan boğlaning:', retry: 'Qayta uriniş', handoff: 'Bu savolga menejerimiz aniqroq javob beradi:', offline: 'Yordamçi hozir işlamayapti. Biz bilan boğlaning:', telegram: 'Telegram\'da yoziş', call: 'Qönğiroq qiliş', greeting: 'Salom! Qanday yordam bera olaman?', you: 'Siz', unread: 'yangi xabar', subtitle: 'Sun\'iy intellekt yordamçisi', thinking: 'Öylayapman', reset: 'Yangi suhbat', copy: 'Nusxa oliş', copied: 'Nusxa olindi', ask: 'Masalan:', kIsm: 'Ismingiz', kTel: 'Telefon', kSend: 'Yuboriş', kSent: 'Yuborildi', kTelErr: 'Telefon raqamini töliq yozing', kIsmErr: 'Ismingizni yozing' },
  ru: { more: 'Ещё', open: 'Чат с помощником', close: 'Закрыть', online: 'онлайн', placeholder: 'Напишите вопрос…', send: 'Отправить', typing: 'Печатает', note: 'Отвечает ИИ — возможны ошибки.', error: 'Ответ не пришёл. Попробуйте ещё раз.', failed: 'Произошла ошибка — свяжитесь с менеджером:', retry: 'Повторить', handoff: 'На этот вопрос точнее ответит наш менеджер:', offline: 'Помощник сейчас недоступен. Свяжитесь с нами:', telegram: 'Написать в Telegram', call: 'Позвонить', greeting: 'Здравствуйте! Чем могу помочь?', you: 'Вы', unread: 'новое сообщение', subtitle: 'ИИ-ассистент', thinking: 'Думаю', reset: 'Новый чат', copy: 'Копировать', copied: 'Скопировано', ask: 'Например:', kIsm: 'Ваше имя', kTel: 'Телефон', kSend: 'Отправить', kSent: 'Отправлено', kTelErr: 'Введите номер полностью', kIsmErr: 'Введите имя' },
  en: { more: 'More', open: 'Çat with assistant', close: 'Close', online: 'online', placeholder: 'Type your question…', send: 'Send', typing: 'Typing', note: 'Answers are AI-generated and may be wrong.', error: 'No reply. Please try again.', failed: 'Something went wrong — please contact our manager:', retry: 'Retry', handoff: 'Our manager will answer this best:', offline: 'The assistant is offline. Contact us:', telegram: 'Write on Telegram', call: 'Call us', greeting: 'Hi! How can I help?', you: 'You', unread: 'new message', subtitle: 'AI assistant', thinking: 'Thinking', reset: 'New çat', copy: 'Copy', copied: 'Copied', ask: 'Try asking:', kIsm: 'Your name', kTel: 'Phone', kSend: 'Send', kSent: 'Sent', kTelErr: 'Enter the full phone number', kIsmErr: 'Enter your name' },
};
const ICON = {
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z" fill="currentColor"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h8M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
// Javob matni: xavfsiz (avval escape), keyin yengil belgilash — **qalin**, havola, «- » roʻyxat, boʻsh qator — xatboshi
// Markdown link [matn](https://…) → <a> (Ustoz 09.11, Fox RX: yalang'oç URL matnda uzun körinadi). Faqat http(s); şu saytdagi — öşa oynada,
// taşqisi — yangi oynada (noopener). Matn esc() dan keyin keladi: href — qayta qoçirilgan, yorliq — allaqaçon xavfsiz. Link içi yana avtomatik link bölmaydi.
// hosts (data-link-hosts="redfox.uz,t.me", Oqil 09.11 — fişing yuzasi): berilsa, yorliq faqat şu host'lar (va subdomenlari) hamda öz saytga link bölib qoladi;
// boşqasi — yalang'oç URL (foydalanuvçi haqiqiy manzilni köradi). Berilmasa — har http(s).
const mdLink = (u, label, hosts) => { let url; try { url = new URL(u.replace(/&amp;/g, '&')); } catch { return null; }
  if (!/^https?:$/.test(url.protocol)) return null;
  const ichki = typeof location !== 'undefined' && url.origin === location.origin;
  if (hosts && !ichki && !hosts.some(h => url.hostname === h || url.hostname.endsWith('.' + h))) return null;
  return `<a href="${esc(url.href)}"${ichki ? '' : ' target="_blank" rel="noopener"'}>${label}</a>`; };
const rich = (s, hosts) => esc(s).split(/\n{2,}/).map(p => {
  const lines = p.split('\n'), li = lines.every(l => /^\s*([-•*]|\d+[.)])\s+/.test(l));
  const inl = x => { const L = [];
    x = x.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s<()]+)\)/g, (m, t, u) => { const a = mdLink(u, t, hosts); if (!a) return m; L.push(a); return `\u0000${L.length - 1}\u0000`; });
    x = x.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(https?:\/\/[^\s<\u0000]+[^\s<.,;:!?)\u0000])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    return x.replace(/\u0000(\d+)\u0000/g, (_, i) => L[i]); };
  return li ? `<ul>${lines.map(l => `<li>${inl(l.replace(/^\s*([-•*]|\d+[.)])\s+/, ''))}</li>`).join('')}</ul>` : `<p>${inl(lines.join('<br>'))}</p>`;
}).join('');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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
function assistant(root) {
  const d = root.dataset;
  // istisno sahifalar: yulduzcha — prefiks (/admin* → /admin, /admin/…)
  const skip = (d.exclude ?? '/admin*,/kabinet*,/cabinet*,/login*,/checkout*').split(',').map(x => x.trim()).filter(Boolean);
  if (skip.some(x => (x.endsWith('*') ? location.pathname.startsWith(x.slice(0, -1)) : location.pathname === x))) { root.hidden = true; return; }
  const lang = (d.lang || document.documentElement.lang || 'uz').slice(0, 2);
  const L = k => d[k + lang[0].toUpperCase() + lang.slice(1)] ?? d[k];
  const hosts = d.linkHosts ? d.linkHosts.split(',').map(x => x.trim().toLowerCase().replace(/^www\./, '')).filter(Boolean) : null;  // data-greeting-ru → greetingRu
  let custom = {}; try { custom = JSON.parse(d.i18n || '{}'); } catch {}
  const t = { ...(T[lang] || T.uz), ...custom };
  const name = d.name || 'Guli';
  // ʻ → sayt belgisi (faqat koʻrsatishda; yuboriladigan matn oʻzgarmaydi)
  const ok = d.okina ? x => String(x ?? '').replaceAll('ʻ', d.okina) : x => x;
  const store = { get: k => { try { return sessionStorage.getItem(`fx-assistant:${d.site}:${k}`); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(`fx-assistant:${d.site}:${k}`, v); } catch {} } };
  let sid = store.get('sid'); if (!sid) { sid = (crypto.randomUUID?.() || String(Date.now()) + Math.random()).replace(/-/g, ''); store.set('sid', sid); }
  const mascotSrc = root.querySelector('.fx-assistant__mascot');
  // personaj nusxasi: ichki id'lar olib tashlanadi (sahifada takror id boʻlmasin)
  const glyph = () => Object.assign(document.createElement('span'), { className: 'fx-assistant__glyph', innerHTML: ICON.chat });
  const orbFace = () => { const o = Object.assign(document.createElement('span'), { className: 'fx-orb', innerHTML: '<span class="fx-orb__wave"></span>'.repeat(3) }); o.dataset.fxReady = 'orb'; queueMicrotask(() => orb(o)); return o; };
  // yuz (19.10): personaj boʻlmasa standart — ovoz shari (fx-orb); eski chat ikonkasi kerak boʻlsa data-face="icon"
  const useOrb = d.face === 'orb' || (!mascotSrc && d.face !== 'icon');
  const face = () => { if (useOrb) return orbFace(); if (!mascotSrc) return Object.assign(document.createElement('span'), { className: 'fx-assistant__initial', textContent: name[0] }); const c = mascotSrc.cloneNode(true); c.classList.remove('fx-assistant__mascot'); for (const el of [c, ...c.querySelectorAll('[id]')]) el.removeAttribute('id'); return c; };
  // rang: mavzu kategoriyasi (coral, blue …), «light» (och doira) yoki saytning brend rangi (#hex) — ikon rangi yorugʻligiga qarab
  if (/^#[\da-f]{3}([\da-f]{3})?$/i.test(d.color || '')) {
    const h = d.color.length === 4 ? d.color.replace(/\w/g, c => c + c) : d.color, [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
    const lum = 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2;
    root.style.setProperty('--_c', d.color); root.style.setProperty('--_ink', lum > 0.18 ? 'var(--fx-text-on-static-light)' : 'var(--fx-bg-static-light)');
  } else if (d.color) { root.style.setProperty('--_c', d.color === 'light' ? 'var(--fx-bg-static-light)' : `var(--fx-bg-category-${d.color})`);
    // pastel doira ustida yozuv toʻq: «Yuborish» va chat tugmasi ham launcher bilan bir xil siyohda (oq yozuv pastelda oʻqilmaydi)
    root.style.setProperty('--_ink', d.color === 'light' ? 'var(--fx-text-on-static-light)' : 'var(--fx-text-on-category)'); }
  // panel foni va matni saytnikidan (qorongʻi saytda panel sayt fonida): data-surface / data-text — rang yoki var(--sayt-tokeni)
  if (d.surface) root.style.setProperty('--assistant-surface', d.surface);
  if (d.text) root.style.setProperty('--assistant-text', d.text);

  // tugma
  const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-assistant__launcher' });
  btn.setAttribute('aria-label', t.open); btn.setAttribute('aria-expanded', 'false');
  const face1 = mascotSrc || useOrb ? face() : glyph(); face1.classList.add('fx-assistant__face'); btn.append(face1);
  // nosemgrep: typescript.react.security.audit.react-unsanitized-method.react-unsanitized-method — ICON.x — oʻzimizning doimiy SVG, matn esc() dan oʻtgan
  btn.insertAdjacentHTML('beforeend', `<span class="fx-assistant__icon">${ICON.x}</span><span class="fx-assistant__badge" hidden aria-label="${esc(t.unread)}"></span>`);
  // salom pufakchasi
  const greet = Object.assign(document.createElement('div'), { className: 'fx-assistant__greet', hidden: true });
  greet.innerHTML = `<span></span><button type="button" class="fx-assistant__x" aria-label="${esc(t.close)}">${ICON.x}</button>`;
  greet.firstChild.textContent = ok(L('greeting') || t.greeting);
  // panel
  const panel = Object.assign(document.createElement('section'), { className: 'fx-assistant__panel', hidden: true });
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', `${name} — ${t.open}`);
  // panel (Ustoz 19.10 redizayni — Claude, Gemini, Copilot, Notion AI tajribasi): sarlavha tinch (nom + kimligi, «yangi suhbat», yopish);
  // boshida — tanishuv (shar, salom, savol namunalari roʻyxati); javob — pufak emas, toza matn; yozish maydoni va yuborish — bitta karta
  panel.innerHTML = `<header class="fx-assistant__head"><span class="fx-assistant__avatar"></span><span class="fx-assistant__who"><b></b><small></small></span><button type="button" class="fx-assistant__x fx-assistant__reset" aria-label="${esc(t.reset)}" title="${esc(t.reset)}" hidden>${ICON.reset}</button><button type="button" class="fx-assistant__x fx-assistant__close" aria-label="${esc(t.close)}">${ICON.x}</button></header>
    <div class="fx-assistant__log" role="log" aria-live="polite"></div>
    <div class="fx-assistant__chips"></div>
    <form class="fx-assistant__form"><div class="fx-assistant__box"><textarea rows="1" placeholder="${esc(t.placeholder)}" aria-label="${esc(t.placeholder)}" maxlength="800"></textarea><button type="submit" class="fx-assistant__send" aria-label="${esc(t.send)}" disabled>${ICON.send}</button></div></form>
    <p class="fx-assistant__note">${esc(t.note)}</p>`;
  panel.querySelector('.fx-assistant__avatar').append(face());
  panel.querySelector('.fx-assistant__who b').textContent = name;
  panel.querySelector('.fx-assistant__who small').textContent = L('subtitle') || t.subtitle;
  root.append(greet, panel, btn);
  const log = panel.querySelector('.fx-assistant__log'), chips = panel.querySelector('.fx-assistant__chips');
  const ta = panel.querySelector('textarea'), form = panel.querySelector('form'), badge = btn.querySelector('.fx-assistant__badge');
  const sendBtn = panel.querySelector('.fx-assistant__send'), resetBtn = panel.querySelector('.fx-assistant__reset');
  const syncSend = () => { sendBtn.disabled = !ta.value.trim() || root.dataset.state === 'sending'; };

  // personaj holati: data-mascot + inline SVG'ga klass (salom — qoʻl silkitish, oylayapti — kutish, gapiryapti — javob);
  // CSS animatsiyali SVG (Fox CMO personaji) shu klasslarni tinglaydi; Lottie/Rive — fx-assistant:mascot hodisasini
  const MCLS = { wave: 'salom', thinking: 'oylayapti', talking: 'gapiryapti', handoff: 'uzatyapti' };
  const mascot = state => {
    root.dataset.mascot = state;
    for (const o of root.querySelectorAll('.fx-orb')) o.dataset.state = state === 'wave' ? 'talking' : state;
    for (const svg of root.querySelectorAll('.fx-assistant__face svg, svg.fx-assistant__face, .fx-assistant__avatar svg')) {
      for (const c of Object.values(MCLS)) svg.classList.remove(c);
      if (MCLS[state]) { void svg.getBoundingClientRect(); svg.classList.add(MCLS[state]); }
    }
    root.dispatchEvent(new CustomEvent('fx-assistant:mascot', { bubbles: true, detail: { state } }));
  };
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  // javob — toza matn (belgilash bilan), ostida «nusxa»; savol — oʻng tomonda yumshoq pufak
  const bubble = (who, text) => {
    const m = document.createElement('div'); m.className = 'fx-assistant__msg'; m.dataset.who = who;
    if (who === 'bot') m.innerHTML = rich(ok(text), hosts); else m.textContent = text;
    log.append(m);
    // uzun javob (telefonda ekranni bosmasin, Ustoz 19.10): ~9 qatordan oshsa yigʻiladi, «Davomi» ochadi
    if (who === 'bot' && m.scrollHeight > parseFloat(getComputedStyle(m).lineHeight || '24') * 10) {
      m.dataset.long = '';
      const more = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-assistant__more', textContent: t.more });
      more.addEventListener('click', () => { m.dataset.open = ''; more.remove(); });
      m.after(more);
    }
    if (who === 'bot' && text !== (L('greeting') || t.greeting)) {
      const acts = document.createElement('div'); acts.className = 'fx-assistant__acts';
      acts.innerHTML = `<button type="button" class="fx-assistant__act" aria-label="${esc(t.copy)}" title="${esc(t.copy)}">${ICON.copy}</button>`;
      acts.firstChild.addEventListener('click', e => { const b = e.currentTarget; navigator.clipboard?.writeText(text).then(() => { b.innerHTML = ICON.check; b.title = t.copied; setTimeout(() => { b.innerHTML = ICON.copy; b.title = t.copy; }, 1600); }).catch(() => {}); });
      log.append(acts);
    }
    resetBtn.hidden = !log.querySelector('.fx-assistant__msg[data-who="user"]');
    scroll(); return m;
  };
  // tanishuv: suhbat boshida — shar, salom (birinchi gap — sarlavha), savol namunalari bitta roʻyxatda (hammasi bir xil qator)
  const intro = () => {
    const g = L('greeting') || t.greeting, cut = g.search(/[!?.](\s|$)/), title = cut > 0 ? g.slice(0, cut + 1) : g, rest = cut > 0 ? g.slice(cut + 1).trim() : '';
    const box = document.createElement('div'); box.className = 'fx-assistant__intro';
    box.innerHTML = `<span class="fx-assistant__hero"></span><h2></h2>${rest ? '<p></p>' : ''}`;
    box.firstChild.append(face()); box.querySelector('h2').textContent = ok(title); if (rest) box.querySelector('p').textContent = ok(rest);
    const list = (L('suggestions') || '').split('|').filter(Boolean).slice(0, 4);
    if (list.length) {
      const ul = document.createElement('div'); ul.className = 'fx-assistant__starters'; ul.setAttribute('role', 'group'); ul.setAttribute('aria-label', t.ask);
      for (const q of list) { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-assistant__starter' }); b.innerHTML = `<span></span>${ICON.arrow}`; b.firstChild.textContent = ok(q); b.addEventListener('click', () => send(q)); ul.append(b); }
      box.append(ul);
    }
    log.replaceChildren(box); setChips([]); resetBtn.hidden = true;
  };
  const setChips = list => { chips.replaceChildren(...(list || []).slice(0, 4).map(s => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-assistant__chip', textContent: ok(s) }); b.addEventListener('click', () => send(s)); return b; })); };
  const handoff = (h = {}, lead) => {
    const tg = (h.telegram || d.handoffTelegram || '').replace(/^@/, ''), ph = h.phone || d.handoffPhone || '';
    const box = document.createElement('div'); box.className = 'fx-assistant__handoff';
    box.innerHTML = `<p></p>${tg ? `<a class="fx-btn" data-variant="primary" data-size="sm" href="https://t.me/${esc(tg)}" target="_blank" rel="noopener">${esc(t.telegram)}</a>` : ''}${ph ? `<a class="fx-btn" data-size="sm" href="tel:${esc(ph.replace(/[^\d+]/g, ''))}">${esc(t.call)} · ${esc(ph)}</a>` : ''}`;
    box.firstChild.textContent = h.reason || lead;
    log.append(box); scroll(); root.dataset.state = 'handoff'; mascot('handoff');
    root.dispatchEvent(new CustomEvent('fx-assistant:handoff', { bubbles: true, detail: { telegram: tg, phone: ph } }));
  };
  // kontakt formasi (FoxOS 21.10): oxirgi bot javobi ostida; yuborilmagan eski forma almashtiriladi; +998 maska — «90 123 45 67»
  const post = body => fetch(d.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site: d.site, session_id: sid, page_url: location.href, ...body }) });
  const contact = (f = {}) => {
    log.querySelector('.fx-assistant__contact:not([data-sent])')?.remove();
    const box = document.createElement('form'); box.className = 'fx-assistant__contact'; box.noValidate = true;
    box.innerHTML = `${f.ism !== false ? `<label class="fx-assistant__cf"><span>${esc(t.kIsm)}</span><input name="ism" autocomplete="name" maxlength="80"></label>` : ''}${f.telefon !== false ? `<label class="fx-assistant__cf"><span>${esc(t.kTel)}</span><span class="fx-assistant__tel"><b>+998</b><input name="telefon" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="90 123 45 67" maxlength="12"></span></label>` : ''}<p class="fx-assistant__cerr" role="alert" hidden></p><button type="submit" class="fx-assistant__csend">${esc(t.kSend)}</button>`;
    const ism = box.querySelector('[name="ism"]'), tel = box.querySelector('[name="telefon"]'), err = box.querySelector('.fx-assistant__cerr'), go = box.querySelector('button');
    const xato = m => { err.textContent = m || ''; err.hidden = !m; };
    if (f.xato) xato(f.xato);
    tel?.addEventListener('input', () => { const n = tel.value.replace(/\D/g, '').replace(/^998/, '').slice(0, 9); tel.value = [n.slice(0, 2), n.slice(2, 5), n.slice(5, 7), n.slice(7, 9)].filter(Boolean).join(' '); });
    box.addEventListener('submit', async e => { e.preventDefault(); if (box.dataset.sent != null || box.dataset.busy != null) return;
      const nomi = ism?.value.trim() || '', raqam = (tel?.value || '').replace(/\D/g, '');
      if (ism && !nomi) { xato(t.kIsmErr); ism.focus(); return; }
      if (tel && raqam.length !== 9) { xato(t.kTelErr); tel.focus(); return; }
      xato(''); box.dataset.busy = ''; go.disabled = true; mascot('thinking');
      try {
        const r = await post({ kontakt: { ism: nomi, telefon: raqam ? `+998${raqam}` : '' } }); const j = await r.json(); delete box.dataset.busy; go.disabled = false;
        if (j.form) { xato(j.form.xato || t.kTelErr); mascot('idle'); return; }
        box.dataset.sent = ''; box.replaceChildren(Object.assign(document.createElement('p'), { className: 'fx-assistant__csent', innerHTML: `${ICON.check}<span>${esc(t.kSent)}</span>` }));
        if (j.reply) { bubble('bot', j.reply); history.push({ role: 'bot', text: j.reply }); mascot('talking'); }
        setChips(j.suggestions);
        root.dispatchEvent(new CustomEvent('fx-assistant:contact', { bubbles: true, detail: { ism: nomi, telefon: `+998${raqam}` } }));
      } catch { delete box.dataset.busy; go.disabled = false; xato(t.error); mascot('idle'); }
    });
    log.append(box); scroll();
  };
  // AI katalogi bloki (Fox RX 09.11, Mister Fox CTO qarori): javobdagi `ui` — foxui/ai-katalog renderer HTML'i (serverda escape qilingan).
  // Vidjet uni yana oq röyxat bilan tozalaydi (ikkinçi kamar): faqat katalog teglari, fx-ai/card/btn/badge/field sinflari, link — şu sayt
  // yoki data-link-hosts, rasm — https; forma manzili olinmaydi — yuboriş vidjet içida (kontakt oqimi).
  const UI_TEG = new Set(['DIV', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'H3', 'P', 'UL', 'LI', 'DL', 'DT', 'DD', 'SPAN', 'A', 'IMG', 'FORM', 'LABEL', 'INPUT', 'TEXTAREA', 'BUTTON']);
  const UI_ATR = new Set(['class', 'href', 'src', 'alt', 'loading', 'decoding', 'target', 'rel', 'id', 'for', 'name', 'type', 'required', 'maxlength', 'autocomplete', 'rows', 'data-ai', 'data-fx-ai-form', 'data-variant', 'data-size', 'data-stretched', 'data-required']);
  const UI_SINF = /^fx-(ai|card|btn|badge|field|label|input|textarea)(__[a-z-]+)?$/;
  const uiUrl = (v, rasm) => { const s = String(v || '').trim(); if (!rasm && /^\/(?![\/\\])[^\s\x00-\x1f\x7f]*$/.test(s)) return s;
    let u; try { u = new URL(s, location.href); } catch { return null; } if (rasm ? u.protocol !== 'https:' : !/^https?:$/.test(u.protocol)) return null;
    return u.origin === location.origin || (hosts || []).some(h => u.hostname === h || u.hostname.endsWith('.' + h)) ? u.href : null; };
  const uiToza = html => {
    const tpl = document.createElement('template'); tpl.innerHTML = String(html || '');
    const yur = el => { for (const c of [...el.children]) {
      if (!UI_TEG.has(c.tagName)) { c.remove(); continue; }
      for (const a of [...c.attributes]) { const n = a.name.toLowerCase();
        if (!UI_ATR.has(n)) c.removeAttribute(a.name);
        else if (n === 'class') { const k = a.value.split(/\s+/).filter(x => UI_SINF.test(x)); k.length ? c.setAttribute('class', k.join(' ')) : c.removeAttribute('class'); }
        else if (n === 'href' || n === 'src') { const u = uiUrl(a.value, n === 'src'); if (u) c.setAttribute(n, u); else c.removeAttribute(n); }
        else if (n === 'type' && !['text', 'tel', 'email', 'submit'].includes(a.value)) c.setAttribute('type', 'text');
        // DOM clobbering'ga qarşi (Oqil 09.11): id/for — faqat fx-ai…, name — faqat forma maydonlari (window.X / document.X egallanmasin)
        else if ((n === 'id' || n === 'for') && !/^fx-ai[\w-]{0,60}$/.test(a.value)) c.removeAttribute(a.name);
        else if (n === 'name' && !['name', 'phone', 'email', 'message'].includes(a.value)) c.removeAttribute(a.name); }
      if (c.tagName === 'A') { if (!c.hasAttribute('href')) { c.replaceWith(...c.childNodes); continue; } const ich = new URL(c.getAttribute('href'), location.href).origin === location.origin;   // template hujjatida c.href nisbiy qoladi
        if (ich) { c.removeAttribute('target'); c.removeAttribute('rel'); } else { c.target = '_blank'; c.rel = 'noopener'; } }
      if (c.tagName === 'IMG' && !c.hasAttribute('src')) { c.remove(); continue; }
      yur(c); } };
    yur(tpl.content); return tpl.content;
  };
  const uiForm = f => {
    const err = Object.assign(document.createElement('p'), { className: 'fx-assistant__cerr', hidden: true }); err.setAttribute('role', 'alert'); f.querySelector('button')?.before(err);
    const xato = m => { err.textContent = m || ''; err.hidden = !m; };
    f.addEventListener('submit', async e => { e.preventDefault(); if (f.dataset.sent != null || f.dataset.busy != null) return;
      const v = n => (f.querySelector(`[name="${n}"]`)?.value || '').trim(), go = f.querySelector('button');
      const ism = v('name'), raw = v('phone').replace(/\D/g, ''), email = v('email'), xabar = v('message');
      const telefon = raw.length === 9 ? `+998${raw}` : raw.length === 12 && raw.startsWith('998') ? `+${raw}` : raw ? `+${raw}` : '';
      if (f.querySelector('[name="name"]') && !ism) { xato(t.kIsmErr); f.querySelector('[name="name"]').focus(); return; }
      if (f.querySelector('[name="phone"]') && (raw.length < 9 || raw.length > 15)) { xato(t.kTelErr); f.querySelector('[name="phone"]').focus(); return; }
      if (f.querySelector('[name="email"]') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { xato(t.error); f.querySelector('[name="email"]').focus(); return; }
      xato(''); f.dataset.busy = ''; if (go) go.disabled = true; mascot('thinking');
      try {
        const r = await post({ kontakt: { ism, telefon, email, xabar: xabar.slice(0, 1000) } }); const j = await r.json(); delete f.dataset.busy; if (go) go.disabled = false;
        if (j.form) { xato(j.form.xato || t.kTelErr); mascot('idle'); return; }
        f.dataset.sent = ''; f.replaceChildren(Object.assign(document.createElement('p'), { className: 'fx-assistant__csent', innerHTML: `${ICON.check}<span>${esc(t.kSent)}</span>` }));
        if (j.reply) { bubble('bot', j.reply); history.push({ role: 'bot', text: j.reply }); mascot('talking'); }
        setChips(j.suggestions);
        root.dispatchEvent(new CustomEvent('fx-assistant:contact', { bubbles: true, detail: { ism, telefon, email } }));
      } catch { delete f.dataset.busy; if (go) go.disabled = false; xato(t.error); mascot('idle'); }
    });
  };
  const uiBlok = html => { const fr = uiToza(html); if (!fr.childElementCount) return;
    const box = Object.assign(document.createElement('div'), { className: 'fx-assistant__ui' }); box.append(fr);
    for (const f of box.querySelectorAll('form')) { f.removeAttribute('action'); f.noValidate = true; uiForm(f); }
    log.append(box); scroll(); };
  const history = [];
  async function send(text) {
    text = String(text || '').trim(); if (!text || root.dataset.state === 'sending') return;
    log.querySelector('.fx-assistant__intro')?.remove();
    bubble('user', text); history.push({ role: 'user', text }); ta.value = ''; ta.style.blockSize = ''; setChips([]);
    root.dispatchEvent(new CustomEvent('fx-assistant:message', { bubbles: true, detail: { role: 'user', text } }));
    if (!d.endpoint) return handoff({}, t.offline);
    root.dataset.state = 'sending'; syncSend(); mascot('thinking');
    // kutish: nuqtalar emas — «Oʻylayapman» yozuvi ustidan yorugʻlik yuguradi (super-aql hissi, bot emas)
    const typing = Object.assign(document.createElement('div'), { className: 'fx-assistant__thinking', innerHTML: `<span role="status">${esc(t.thinking)}</span>` });
    log.append(typing); scroll();
    try {
      const r = await post({ message: text.slice(0, 800) });
      typing.remove();
      // shartnoma (FoxOS): 429 — reply matni bilan; 400/403 — xato, menejerga; byudjet tugasa ham 200 + handoff
      if (r.status === 400 || r.status === 403) { root.dataset.state = 'open'; syncSend(); mascot('idle'); return handoff({}, t.failed); }
      if (!r.ok && r.status !== 429) throw new Error(String(r.status));
      const j = await r.json();
      if (j.reply) { bubble('bot', j.reply); history.push({ role: 'bot', text: j.reply }); mascot('talking'); }
      if (typeof j.ui === 'string' && j.ui) try { uiBlok(j.ui); } catch { /* blok çiqmasa ham matnli javob turadi */ }
      root.dataset.state = 'open'; syncSend();
      if (j.handoff) handoff(j.handoff, t.handoff);
      if (j.form) contact(j.form);
      setChips(j.suggestions);
      if (panel.hidden && j.reply) { badge.hidden = false; badge.textContent = '1'; }
      root.dispatchEvent(new CustomEvent('fx-assistant:message', { bubbles: true, detail: { role: 'bot', text: j.reply } }));
    } catch {
      typing.remove(); root.dataset.state = 'error'; syncSend(); mascot('idle');
      const e = document.createElement('div'); e.className = 'fx-assistant__error';
      e.innerHTML = `<span></span><button type="button" class="fx-assistant__link">${esc(t.retry)}</button>`; e.firstChild.textContent = t.error;
      e.querySelector('button').addEventListener('click', () => { e.remove(); log.querySelector('.fx-assistant__msg[data-who="user"]:last-of-type')?.remove(); history.pop(); send(text); });
      log.append(e); scroll();
    }
  }
  // mustaqil widget: panel uslubi alohida faylda, birinchi ochilishda yuklanadi (tugmaga yaqinlashganda oldindan) — boshlangʻich yuk faqat tugma
  // Ochiq shartnoma (bola saytlar tayanadi, nomi oʻzgarmaydi): globalThis.__fxAssistantPanelCss — panel CSS manzili; false — panel CSS sahifada allaqachon bor, yuklanmaydi
  // data-panel-css="<url>" — bundler (Vite …) ishlatadigan sayt uchun: panel CSS manzili (masalan import url from '…/assistant-panel.css?url'); globaldan ustun
  // Panel CSS'i dangasa. «Tayyor» — bayroq emas, link hujjatda borligi (06.11, RedFox: Astro ClientRouter almaşuvda head'dagi linkni olib taşlardi,
  // widget esa persist bilan qolib, panel uslubsiz oçilardi) — yöqolgan bölsa qayta qöşiladi; Astro uçun link persist ham qilinadi.
  const PANEL_CSS = d.panelCss || globalThis.__fxAssistantPanelCss; let panelLoad = null, cssXato = false;
  const panelReady = () => !PANEL_CSS || cssXato || !!document.querySelector('link[data-fx-assistant-css]')?.sheet;
  const loadPanel = () => panelReady() ? Promise.resolve() : (panelLoad ??= new Promise(r => {
    const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: PANEL_CSS });
    l.setAttribute('data-fx-assistant-css', ''); l.setAttribute('data-astro-transition-persist', 'fx-assistant-panel-css');
    l.onload = () => { panelLoad = null; r(); }; l.onerror = () => { cssXato = true; panelLoad = null; r(); };
    document.head.append(l);
  }));
  if (!panelReady()) for (const ev of ['pointerenter', 'focus', 'touchstart']) btn.addEventListener(ev, loadPanel, { once: true, passive: true });
  const open = () => {
    if (!panel.hidden) return;
    if (!panelReady()) { loadPanel().then(open); return; }
    panel.hidden = false; greet.hidden = true; badge.hidden = true; btn.setAttribute('aria-expanded', 'true'); root.dataset.state = root.dataset.state === 'handoff' ? 'handoff' : 'open';
    if (!log.children.length) intro();
    // telefonda ochilganda klaviatura oʻzi chiqmasin (ekranni bosadi) — fokus panelda; sichqonchali qurilmada darrov yozish maydonida
    store.set('greeted', '1'); if (matchMedia('(pointer: fine)').matches) ta.focus(); else { panel.tabIndex = -1; panel.focus({ preventScroll: true }); }
    root.dispatchEvent(new CustomEvent('fx-assistant:open', { bubbles: true }));
  };
  const close = () => { if (panel.hidden) return; panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (root.dataset.state !== 'handoff') root.dataset.state = 'idle'; btn.focus(); };
  btn.addEventListener('click', () => (panel.hidden ? open() : close()));
  panel.querySelector('.fx-assistant__close').addEventListener('click', close);
  resetBtn.addEventListener('click', () => { history.length = 0; root.dataset.state = 'open'; intro(); ta.focus(); });
  greet.querySelector('.fx-assistant__x').addEventListener('click', e => { e.stopPropagation(); greet.hidden = true; store.set('greeted', '1'); });
  greet.firstChild.addEventListener('click', open);
  form.addEventListener('submit', e => { e.preventDefault(); send(ta.value); });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(ta.value); } });
  ta.addEventListener('input', () => { ta.style.blockSize = 'auto'; ta.style.blockSize = `${Math.min(ta.scrollHeight, 132)}px`; syncSend(); });
  root.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  root.dataset.state = 'idle';
  // personaj: sahifa ochilganda bir marta qoʻl silkitadi (sessiyada), keyin tinch «nafas»; tab yashirinsa — toʻxtaydi
  if (!store.get('waved')) { mascot('wave'); store.set('waved', '1'); setTimeout(() => mascot('idle'), 2800); } else mascot('idle');
  fxUlanLib.tingla(root, document, 'visibilitychange', () => root.toggleAttribute('data-paused', document.hidden));
  // salom pufakchasi — bir marta, kechikish bilan
  // salom pufakchasi oʻzi ham yoʻqoladi (10 s) — telefonda kontent ustida turib qolmasin
  // data-greet="off" (Ustoz 09.11, Fox RX: «özi oçilib salom bermaydi») — pufakça özi çiqmaydi, faqat tugma turadi
  if (d.greet !== 'off' && !store.get('greeted')) setTimeout(() => { if (!panel.hidden) return; greet.hidden = false; store.set('greeted', '1'); setTimeout(() => { greet.hidden = true; }, Number(d.greetHide ?? 10000)); }, Number(d.greetDelay ?? 8000));
  // tashqi API
  window.FoxAssistant = { open, close, send };
}

// Biriktirma: × bosilsa fx-attachment-remove (bekor qilsa boʻladi) chiqadi, soʻng element olib tashlanadi va fokus qoʻshni biriktirmaga
// (yoki eng yaqin composer maydoniga) oʻtadi. Ulanish: <div class="fx-attachment" data-fx-attachment> <button class="fx-attachment__remove" aria-label="… ni olib tashlash">.
function attachment(root) {
  root.querySelector('.fx-attachment__remove')?.addEventListener('click', () => {
    if (!root.dispatchEvent(new CustomEvent('fx-attachment-remove', { bubbles: true, cancelable: true, detail: { name: root.querySelector('.fx-attachment__name')?.textContent || '' } }))) return;
    const next = root.nextElementSibling?.matches('.fx-attachment') ? root.nextElementSibling : root.previousElementSibling?.matches('.fx-attachment') ? root.previousElementSibling : null;
    const fallback = root.closest('.fx-composer')?.querySelector('.fx-composer__input');
    root.remove();
    (next?.querySelector('.fx-attachment__remove') || fallback)?.focus();
  });
}

// Audio pleyer: `.fx-audioplayer > audio` + `.fx-audioplayer__meta` (sarlavha). Tugma, toʻlqinsimon progress, vaqt va tezlik JS bilan yaratiladi.
// Toʻlqin balandligi: data-peaks="30,55,80,…" (0–100) yoki sarlavhadan barqaror tasodifiy; data-bars — chiziqlar soni (48).
// Toʻlqin role="slider": ← → ±5 s, Home/End, bosish/surish. Tezlik tugmasi 1× → 1,5× → 2×. Bir vaqtda faqat bitta pleyer yangraydi. Hodisa: `fx-audioplayer-play|pause|ended`.
function audioplayer(root) {
  const a = root.querySelector('audio'); if (!a) return;
  const meta = root.querySelector('.fx-audioplayer__meta'), title = root.querySelector('.fx-audioplayer__title')?.textContent.trim() || 'Audio';
  const mk = (tag, cls, attrs = {}) => { const e = document.createElement(tag); e.className = cls; for (const [k, x] of Object.entries(attrs)) e.setAttribute(k, x); return e; };
  const play = mk('button', 'fx-audioplayer__play', { type: 'button', 'data-icon': 'play', 'aria-label': `Ijro etiş: ${title}` });
  const body = mk('div', 'fx-audioplayer__body'), wave = mk('div', 'fx-audioplayer__wave', { role: 'slider', tabindex: '0', 'aria-label': 'Joylaşuv', 'aria-valuemin': '0', 'aria-valuenow': '0' });
  const time = mk('span', 'fx-audioplayer__time'), speed = mk('button', 'fx-audioplayer__speed', { type: 'button', 'aria-label': 'Ijro tezligi' });
  const n = Math.max(12, +root.dataset.bars || 48);
  let peaks = (root.dataset.peaks || '').split(',').map(Number).filter(x => !isNaN(x));
  if (peaks.length < 2) { let s = 0; for (const c of title + (a.getAttribute('src') || '')) s = (s * 31 + c.charCodeAt(0)) >>> 0; peaks = Array.from({ length: n }, (_, i) => { s = (s * 1664525 + 1013904223) >>> 0; return 22 + Math.round(((s >>> 8) % 100) * 0.78 * (0.55 + 0.45 * Math.sin((i / n) * Math.PI * 2.4 + 1))); }); }
  const bars = Array.from({ length: n }, (_, i) => { const b = mk('span', 'fx-audioplayer__bar', { 'aria-hidden': 'true' }); b.style.setProperty('--_h', String(Math.min(100, Math.max(12, peaks[Math.floor((i / n) * peaks.length)])))); return b; });
  wave.append(...bars);
  if (meta) { body.append(meta, wave); } else body.append(wave);
  root.prepend(play); root.append(body, time, speed);
  const SP = [1, 1.5, 2], sp = x => String(x).replace('.', ',') + '×';
  let si = 0; speed.textContent = sp(1);
  const f = s => { if (!isFinite(s)) s = 0; s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const upd = () => {
    const d = a.duration || 0, p = d ? a.currentTime / d : 0, k = Math.round(p * n);
    bars.forEach((b, i) => b.toggleAttribute('data-played', i < k));
    wave.setAttribute('aria-valuenow', String(Math.round(a.currentTime))); wave.setAttribute('aria-valuemax', String(Math.round(d)));
    wave.setAttribute('aria-valuetext', `${f(a.currentTime)} / ${f(d)}`); time.textContent = `${f(a.currentTime)} / ${f(d)}`;
  };
  const seekTo = e => { const r = wave.getBoundingClientRect(); if (a.duration) a.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * a.duration; };
  const toggle = () => a.paused || a.ended ? a.play().catch(() => {}) : a.pause();
  const updPlay = () => { const on = !a.paused && !a.ended; play.dataset.icon = on ? 'pause' : 'play'; play.setAttribute('aria-label', `${on ? 'Pauza' : 'Ijro etiş'}: ${title}`); root.toggleAttribute('data-playing', on); };
  play.addEventListener('click', toggle);
  a.addEventListener('play', () => { for (const o of document.querySelectorAll('audio, video')) if (o !== a && !o.paused) o.pause(); updPlay(); root.dispatchEvent(new CustomEvent('fx-audioplayer-play', { bubbles: true })); });
  a.addEventListener('pause', () => { updPlay(); root.dispatchEvent(new CustomEvent('fx-audioplayer-pause', { bubbles: true })); });
  a.addEventListener('ended', () => { updPlay(); root.dispatchEvent(new CustomEvent('fx-audioplayer-ended', { bubbles: true })); });
  for (const e of ['timeupdate', 'durationchange', 'loadedmetadata', 'seeked']) a.addEventListener(e, upd);
  wave.addEventListener('pointerdown', e => { wave.setPointerCapture(e.pointerId); seekTo(e); });
  wave.addEventListener('pointermove', e => { if (wave.hasPointerCapture(e.pointerId)) seekTo(e); });
  wave.addEventListener('keydown', e => {
    const d = a.duration || 0; let used = true;
    if (e.key === 'ArrowRight') a.currentTime = Math.min(d, a.currentTime + 5); else if (e.key === 'ArrowLeft') a.currentTime = Math.max(0, a.currentTime - 5);
    else if (e.key === 'Home') a.currentTime = 0; else if (e.key === 'End') a.currentTime = d; else if (e.key === ' ') toggle(); else used = false;
    if (used) e.preventDefault();
  });
  speed.addEventListener('click', () => { si = (si + 1) % SP.length; a.playbackRate = SP[si]; speed.textContent = sp(SP[si]); speed.setAttribute('aria-label', `Ijro tezligi: ${sp(SP[si])}`); });
  root.fxAudio = { audio: a, toggle };
  upd(); updPlay();
}

// Kirish sahifasi xulqi (magic link): forma [data-auth-form] toʻgʻri toʻldirilib yuborilsa — sahifa yangilanmaydi, "yuborildi" ko'rinishi
// ([data-view="sent"]) ochiladi, email [data-auth-email]ga yoziladi, "Qayta yuborish" [data-auth-resend] 30 soniya (data-cooldown) sanaladi.
// Ilova ishi hodisalarda: fx-auth-submit {email, view, step} (cancelable emas — serverga shu yerda yuboring), fx-auth-resend {email, view}.
// "Boshqa email" [data-auth-back] formaga qaytaradi. Ulanish: <main class="fx-auth" data-fx-auth>.
// Bosqichlar (4.109): .fx-auth__view[data-view="form|sent|verify|forgot|reset|done"]; joriysi ildizdagi data-step (CSS ham shunga qarab
// koʻrsatadi — server istalgan bosqichni oʻzi ochishi mumkin). Oʻtish: [data-auth-go="forgot"] tugma/havola yoki formadagi
// data-auth-next="verify" (yuborilganda). Tasdiqlash kodida fx-otp toʻlsa forma oʻzi yuboriladi. Yangi parol: [data-auth-match="#id"]
// maydoni parolga teng boʻlmasa xato beradi. Bosqich almashganda fokus oʻsha bosqich sarlavhasiga oʻtadi.
function auth(root) {
  const views = [...root.querySelectorAll('.fx-auth__view[data-view]')];
  if (!views.length || !root.querySelector('[data-auth-form]')) return;
  let email = '';
  const go = (name, focus = true) => {
    const v = views.find(x => x.dataset.view === name); if (!v) return;
    for (const x of views) x.hidden = x !== v;
    root.dataset.step = name;
    const t = v.querySelector('.fx-auth__title'); t?.setAttribute('tabindex', '-1');
    if (focus) (name === 'form' ? v.querySelector('input') : t)?.focus();
    root.dispatchEvent(new CustomEvent('fx-auth-step', { bubbles: true, detail: { step: name } }));
  };
  // Qayta yuborish taymerlari — har tugmaning oʻzi
  const timers = new Map();
  const startCd = b => {
    const label = b.querySelector('[data-auth-count]'); let left = +(b.dataset.cooldown || 30); clearTimeout(timers.get(b));
    const tick = () => { b.disabled = left > 0; b.setAttribute('aria-disabled', String(left > 0)); if (label) label.textContent = left > 0 ? ` (${left} s)` : ''; if (left > 0) { left--; timers.set(b, setTimeout(tick, 1000)); } };
    tick();
  };
  for (const f of root.querySelectorAll('[data-auth-form]')) {
    const view = f.closest('.fx-auth__view')?.dataset.view || 'form';
    // Parol tasdigʻi: ikkinchi maydon birinchisiga teng boʻlsin
    for (const m of f.querySelectorAll('[data-auth-match]')) {
      const src = root.querySelector(m.dataset.authMatch);
      const chk = () => m.setCustomValidity(src && m.value && m.value !== src.value ? 'Parollar mos emas' : '');
      m.addEventListener('input', chk); src?.addEventListener('input', chk);
    }
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      const em = f.querySelector('input[type="email"]')?.value.trim(); if (em) email = em;
      for (const t of root.querySelectorAll('[data-auth-email]')) t.textContent = email;
      const next = f.dataset.authNext || (view === 'form' ? 'sent' : '');
      root.dispatchEvent(new CustomEvent('fx-auth-submit', { bubbles: true, detail: { email, view, step: next } }));
      if (next) { go(next); const r = views.find(x => x.dataset.view === next)?.querySelector('[data-auth-resend]'); if (r) startCd(r); }
    });
    // Kod toʻlsa — avtomatik yuborish
    f.addEventListener('fx-otp-complete', () => f.requestSubmit());
  }
  // Parol talablari roʻyxati: <ul class="fx-auth__rules" data-for="#id"><li data-rule="len|digit|case|symbol"> — bajarilgani ✓ (data-ok)
  const RULES = { len: v => v.length >= 8, digit: v => /\d/.test(v), case: v => /\p{Lu}/u.test(v) && /\p{Ll}/u.test(v), symbol: v => /[^\p{L}\d\s]/u.test(v) };
  for (const ul of root.querySelectorAll('.fx-auth__rules[data-for]')) {
    const src = root.querySelector(ul.dataset.for); if (!src) continue;
    const upd = () => { for (const li of ul.querySelectorAll('[data-rule]')) { const okr = !!RULES[li.dataset.rule]?.(src.value); li.toggleAttribute('data-ok', okr); let sr = li.querySelector('.fx-sr-only'); if (!sr) { sr = document.createElement('span'); sr.className = 'fx-sr-only'; li.prepend(sr); } sr.textContent = okr ? 'Bajarildi: ' : 'Bajarilmagan: '; } };
    src.addEventListener('input', upd); upd();
  }
  for (const r of root.querySelectorAll('[data-auth-resend]')) r.addEventListener('click', () => {
    if (r.disabled) return;
    root.dispatchEvent(new CustomEvent('fx-auth-resend', { bubbles: true, detail: { email, view: r.closest('.fx-auth__view')?.dataset.view } }));
    startCd(r);
  });
  root.addEventListener('click', e => {
    const g = e.target.closest('[data-auth-go], [data-auth-back]'); if (!g || !root.contains(g)) return;
    e.preventDefault(); go(g.dataset.authGo || 'form');
  });
  const first = root.dataset.step && views.some(v => v.dataset.view === root.dataset.step) ? root.dataset.step : (views.find(v => !v.hidden) || views[0]).dataset.view;
  go(first, false);
}

// Yuqoriga qaytish (4-toʻlqin 4.151). Ulanish: <a class="fx-backtotop" href="#top" data-fx-backtotop> (href — sahifa boshidagi nishon,
// fokus shu yerga oʻtadi; topilmasa <main> yoki birinchi h1). data-offset="600" — necha px aylantirilgach chiqadi (standart: bir ekran
// balandligi), data-target="#ichki-maydon" — oyna emas, ichki aylanuvchi maydon kuzatiladi. data-progress — halqa (--_p 0…100).
// Yashirin holat: data-state="hidden" + inert (Tab bilan kelinmaydi). Harakat kamaytirilgan boʻlsa aylantirish darhol.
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
function backtotop(root) {
  const sel = root.dataset.target, box = sel ? document.querySelector(sel) : null;
  const top = () => (box ? box.scrollTop : scrollY), max = () => (box ? box.scrollHeight - box.clientHeight : document.documentElement.scrollHeight - innerHeight);
  const limit = () => (root.dataset.offset ? +root.dataset.offset : (box ? box.clientHeight : innerHeight));
  const sync = () => {
    const y = top(), show = y > limit();
    const st = show ? 'visible' : 'hidden'; if (root.dataset.state !== st) { root.dataset.state = st; root.inert = !show; }
    if (root.hasAttribute('data-progress')) root.style.setProperty('--_p', String(Math.round(Math.min(100, Math.max(0, (y / Math.max(1, max())) * 100)))));
  };
  fxUlanLib.tingla(root, box || window, 'scroll', sync, { passive: true });
  fxUlanLib.tingla(root, window, 'resize', sync, { passive: true });
  root.addEventListener('click', e => {
    e.preventDefault();
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    (box || window).scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
    const id = (root.getAttribute('href') || '').startsWith('#') ? root.getAttribute('href').slice(1) : '';
    const t = (id && document.getElementById(id)) || (box ? box : document.querySelector('main') || document.querySelector('h1'));
    if (t) { if (!t.matches('a[href], button, input, select, textarea, [tabindex]')) t.tabIndex = -1; t.focus({ preventScroll: true }); }
    root.dispatchEvent(new CustomEvent('fx-backtotop', { bubbles: true }));
  });
  sync();
}

// Banner xulqi (#68): yopish tugmasi bannerni yashiradi; data-fx-banner="kalit" berilsa, yopilgani brauzerda eslab qolinadi
// (localStorage «fx-banner:kalit»). Saqlash yopiq boʻlsa ham banner ishlaydi — faqat keyingi tashrifda yana koʻrinadi.
// Ulanish: <div class="fx-banner" data-fx-banner="obuna-2026-10"> … <button class="fx-banner__close" aria-label="Yopish">.
function banner(root) {
  const key = root.getAttribute('data-fx-banner'), store = key ? `fx-banner:${key}` : null;
  const get = () => { try { return localStorage.getItem(store) === '1'; } catch { return false; } };
  const set = () => { try { localStorage.setItem(store, '1'); } catch { /* saqlab boʻlmadi — mayli */ } };
  if (store && get()) { root.hidden = true; return; }
  root.addEventListener('click', e => {
    if (!e.target.closest('.fx-banner__close')) return;
    root.hidden = true;
    if (store) set();
    root.dispatchEvent(new CustomEvent('fx-banner-close', { bubbles: true, detail: { key } }));
  });
}

// Bogʻlovchi nur (4.70): <div class="fx-beam" data-fx-beam data-links="sayt>crm, bot>crm, crm<1c" role="img" aria-label="…">
//   … <span class="fx-beam__node" data-node="sayt">…</span> …
// Har bogʻlanish — tugunlar chetidan chetiga yumshoq egri (kubik Bezier), ustida yuguruvchi nur (stroke-dash, pathLength=1).
// `a>b` — nur a dan b ga, `a<b` — b dan a ga. Oʻlcham oʻzgarsa (ResizeObserver) qayta chiziladi; nur faqat koʻrinishda (data-inview).
function beam(root) {
  const NSB = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NSB, 'svg'); svg.setAttribute('class', 'fx-beam__svg'); svg.setAttribute('aria-hidden', 'true');
  root.prepend(svg);
  const mk = (n, a, p) => { const e = document.createElementNS(NSB, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); p.append(e); return e; };
  const links = () => (root.dataset.links || '').split(',').map(s => s.trim()).filter(Boolean).map(s => { const rev = s.includes('<'); const [a, b] = s.split(/[<>]/).map(x => x.trim()); return { a, b, rev }; });
  const node = n => root.querySelector(`.fx-beam__node[data-node="${CSS.escape(n)}"]`);
  const draw = () => {
    svg.replaceChildren();
    const R = root.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`);
    links().forEach(({ a, b, rev }, k) => {
      const A = node(a), B = node(b); if (!A || !B) return;
      const ra = A.getBoundingClientRect(), rb = B.getBoundingClientRect();
      const ca = [ra.left + ra.width / 2 - R.left, ra.top + ra.height / 2 - R.top], cb = [rb.left + rb.width / 2 - R.left, rb.top + rb.height / 2 - R.top];
      const horiz = Math.abs(cb[0] - ca[0]) >= Math.abs(cb[1] - ca[1]), s = Math.sign(horiz ? cb[0] - ca[0] : cb[1] - ca[1]) || 1;
      // chetdan chetga (tugun ichidan emas)
      const p0 = horiz ? [ca[0] + s * ra.width / 2, ca[1]] : [ca[0], ca[1] + s * ra.height / 2];
      const p1 = horiz ? [cb[0] - s * rb.width / 2, cb[1]] : [cb[0], cb[1] - s * rb.height / 2];
      const d = horiz ? (p1[0] - p0[0]) / 2 : (p1[1] - p0[1]) / 2;
      const path = horiz ? `M${p0[0]} ${p0[1]}C${p0[0] + d} ${p0[1]} ${p1[0] - d} ${p1[1]} ${p1[0]} ${p1[1]}` : `M${p0[0]} ${p0[1]}C${p0[0]} ${p0[1] + d} ${p1[0]} ${p1[1] - d} ${p1[0]} ${p1[1]}`;
      mk('path', { d: path, class: 'fx-beam__track' }, svg);
      const g = mk('path', { d: path, class: 'fx-beam__glow', pathLength: 1 }, svg);
      g.style.animationDelay = `${(k * 0.37) % 2}s`;
      if (rev) g.setAttribute('data-reverse', '');
      // yoʻnalish strelkasi oxirida (rang yolgʻiz emas — harakatsiz rejimda ham yoʻnalish koʻrinadi)
      const [tx, ty] = rev ? p0 : p1, ang = rev ? (horiz ? (s > 0 ? 180 : 0) : (s > 0 ? 270 : 90)) : (horiz ? (s > 0 ? 0 : 180) : (s > 0 ? 90 : 270));
      mk('path', { d: 'M0 0L-6 -3.5L-6 3.5Z', class: 'fx-beam__arrow', transform: `translate(${tx} ${ty}) rotate(${ang})` }, svg);
    });
  };
  let raf = 0;
  const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
  new ResizeObserver(schedule).observe(root);
  new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ['data-links'] });
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => root.toggleAttribute('data-inview', e.isIntersecting)).observe(root);
  else root.setAttribute('data-inview', '');
  draw();
}

// Fon effektlari xulqi (4.63–4.69): <div class="fx-bg" data-fx="aurora|retro-grid|meteors|rays|flicker|ripple" data-fx-bg aria-hidden="true">.
// 1) Cheksiz CSS harakati faqat koʻrinishda: ekranga kirsa data-inview, chiqsa olinadi (tab yashirin boʻlsa brauzer oʻzi toʻxtatadi).
// 2) meteors — data-count (standart 8) ta .fx-bg__meteor yaratadi, joyi va kechikishi tasodifiy (qoʻlda yozilgan boʻlsa tegmaydi).
// 3) flicker — canvas'da kataklar: tasodifiy yonib-oʻchadi; data-interactive boʻlsa kursor yonidagilar ham yonadi (fon bosilmaydi —
//    kursor ota blokdan oʻqiladi). DPR hisobga olinadi, rang CSS'dan (--_ink), koʻrinmasa chizmaydi, harakat kamaytirilsa — bitta statik kadr.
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
function bg(root) {
  const fx = root.dataset.fx || '';
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!root.closest('[data-fx-motion="none"], [data-fx-motion="calm"]');
  let seen = false, onSeen = () => {};
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; root.toggleAttribute('data-inview', seen); onSeen(); }).observe(root);
  else { seen = true; root.setAttribute('data-inview', ''); }

  if (fx === 'meteors' && !root.querySelector('.fx-bg__meteor')) {
    const n = Math.min(Number(root.dataset.count) || 8, 30);
    for (let i = 0; i < n; i++) {
      const m = document.createElement('i'); m.className = 'fx-bg__meteor';
      m.style.setProperty('--_x', `${Math.round(8 + Math.random() * 100)}%`);
      m.style.setProperty('--_y', `${Math.round(-15 + Math.random() * 40)}%`);
      m.style.setProperty('--_delay', `${(Math.random() * 5).toFixed(2)}s`);
      root.append(m);
    }
  }
  if (fx !== 'flicker') return;

  const cv = document.createElement('canvas'); cv.className = 'fx-bg__canvas'; root.append(cv);
  const ctx = cv.getContext('2d'); if (!ctx) return;
  cv.style.color = 'var(--_ink, currentColor)';
  const ink = () => getComputedStyle(cv).color;
  let col = ink(), dpr = 1, w = 0, h = 0, cols = 0, rows = 0, cells = new Float32Array(0), hot = new Float32Array(0), raf = 0, last = 0, mx = -1e4, my = -1e4;
  const cell = () => { const s = getComputedStyle(root).getPropertyValue('--_cell').trim(); const probe = document.createElement('i'); probe.style.cssText = `position:absolute;inline-size:${s || '24px'}`; root.append(probe); const v = probe.getBoundingClientRect().width || 24; probe.remove(); return Math.max(8, v * 0.6); };
  let size = 14, gap = 4;
  const resize = () => {
    const r = root.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    w = r.width; h = r.height; cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
    size = cell(); gap = Math.max(2, Math.round(size / 4));
    cols = Math.ceil(w / (size + gap)); rows = Math.ceil(h / (size + gap));
    cells = new Float32Array(cols * rows).map(() => Math.random() * 0.3); hot = new Float32Array(cols * rows);
  };
  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.fillStyle = col;
    const R = (size + gap) * 3;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x, cx = x * (size + gap), cy = y * (size + gap);
      const d = Math.hypot(cx + size / 2 - mx, cy + size / 2 - my), near = d < R ? (1 - d / R) * 0.55 : 0;
      hot[i] = Math.max(near, hot[i] * 0.92);
      ctx.globalAlpha = Math.min(0.06 + cells[i] * 0.32 + hot[i], 0.8);
      ctx.fillRect(cx, cy, size, size);
    }
    ctx.globalAlpha = 1;
  };
  const tick = now => {
    raf = 0;
    if (now - last > 90) { last = now; for (let k = 0; k < cells.length * 0.04; k++) { const i = (Math.random() * cells.length) | 0; cells[i] = Math.random() < 0.25 ? Math.random() : cells[i] * 0.4; } }
    draw();
    if (seen && !document.hidden && !still()) raf = requestAnimationFrame(tick);
  };
  const go = () => { if (!raf && seen && !still()) raf = requestAnimationFrame(tick); };
  onSeen = go;
  resize(); draw();
  new ResizeObserver(() => { resize(); draw(); }).observe(root);
  fxUlanLib.tingla(root, document, 'visibilitychange', go);
  fxUlanLib.kuzat(root, document.documentElement, () => { col = ink(); if (!raf) draw(); }, { attributes: true, attributeFilter: ['data-fx-scheme', 'data-fx-theme', 'class', 'style'] });
  const host = root.parentElement;
  if (root.hasAttribute('data-interactive') && host) {
    host.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = root.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; if (still()) draw(); else go(); }, { passive: true });
    host.addEventListener('pointerleave', () => { mx = my = -1e4; if (still()) draw(); });
  }
}

// Brauzer oynasi (Ustoz 29–30.11): <dialog class="fx-browserdialog" data-fx-browserdialog data-src="/sahifa/" [data-sandbox="allow-scripts"] [data-title="…"]>
//   <figure class="fx-mockup" data-device="browser" data-dots="rang" data-ratio="auto"> … .fx-mockup__bar (manzil va tugmalar) + .fx-mockup__screen (böş)
// Oçiş: <button commandfor="id" command="show-modal"> yoki dialog.fxBrowserdialog.open({ src, url, scheme, olcham }). Manba faqat oçilganda yuklanadi (iframe),
// yopilganda olinadi (resurs böşaydi), fokus oçgan elementga qaytadi. Qismlar (hammasi ixtiyoriy): [data-browserdialog-url] — manzil matni,
// [data-browserdialog-reload], [data-browserdialog-tab] (havola — manzili manbaga tenglaşadi), [data-browserdialog-full] (Fullscreen API; yöq bölsa yaşiriladi),
// [data-browserdialog-close], [data-browserdialog-scheme] içida [data-scheme="light|dark"] — rejim faqat iframe hujjatiga (öz origin bölsa) qöyiladi.
// [data-browserdialog-size] içida [data-width="full|768|390"] — ekran ölçami (Ustoz 01.12): iframe eni şu px'ga torayadi (src qayta yuklanmaydi), dialog'da data-olcham.
// Sandbox — standart xavfsiz (Oqil 30.11): data-sandbox berilmasa iframe «allow-scripts» bilan oçiladi (hujjati yopiq: rejim qöyilmaydi, içkaridagi Esc
// ushlanmaydi); boşqa qiymat — aynan şu; sandboxsiz oçiş faqat aniq data-sandbox="none" bilan (faqat öz, işonçli sahifa uçun). Fon bosilsa yopiladi.
// Hodisalar (dialog'da, kötariladi): fx-browserdialog:open, :load {frame}, :scheme {scheme}, :olcham {olcham}, :close. Global tinglovçi yöq (FX-SWAP-01).
function browserdialog(root) {
  if (typeof root.showModal !== 'function') return;
  const screen = root.querySelector('.fx-mockup__screen'); if (!screen) return;
  const q = s => root.querySelector(s), doc = root.ownerDocument, oyna = q('.fx-mockup') || screen;   // töliq ekranga ramka çiqadi: <dialog>ning özi Fullscreen API'da taqiqlangan
  const urlEl = q('[data-browserdialog-url]'), olchamEl = q('[data-browserdialog-size]'), tab = q('[data-browserdialog-tab]'), full = q('[data-browserdialog-full]'), rejim = q('[data-browserdialog-scheme]');
  const emit = (n, detail) => root.dispatchEvent(new CustomEvent('fx-browserdialog:' + n, { bubbles: true, detail }));
  const frame = () => screen.querySelector(':scope > iframe');
  let scheme = null, opener = null;
  const olcham = w => {
    const px = /^\d{3,4}$/.test(w) ? +w : 0; w = px ? String(px) : 'full';
    root.dataset.olcham = w;
    if (px) root.style.setProperty('--_w', px + 'px'); else root.style.removeProperty('--_w');
    if (olchamEl) for (const b of olchamEl.querySelectorAll('[data-width]')) b.setAttribute('aria-pressed', String(b.dataset.width === w));
    return w;
  };
  if (olchamEl) olcham(olchamEl.querySelector('[data-width][aria-pressed="true"]')?.dataset.width || 'full');
  const sync = () => {
    if (rejim) for (const b of rejim.querySelectorAll('[data-scheme]')) b.setAttribute('aria-pressed', String(b.dataset.scheme === scheme));
    const f = frame(); if (!f || !scheme) return;
    f.dataset.fxScheme = scheme;
    try { const h = f.contentDocument?.documentElement; if (h) h.setAttribute('data-fx-scheme', scheme); } catch {}
  };
  const mount = () => {
    if (frame() || !root.dataset.src) return;
    const src = new URL(root.dataset.src, doc.baseURI).href;
    if (!/^(https?|file):/.test(src)) return;   // javascript:, data: — yöq
    if (tab) tab.href = src;
    const f = doc.createElement('iframe');
    if (root.dataset.sandbox !== 'none') f.setAttribute('sandbox', root.dataset.sandbox ?? 'allow-scripts');   // src'dan oldin — birinçi yuklanişdayoq sandbox'da; atribut yöq — standart
    Object.assign(f, { src, title: root.dataset.title || root.getAttribute('aria-label') || 'Sahifa' });
    f.addEventListener('load', () => {
      sync();
      // Fokus iframe içida bölsa Esc ota dialog'ga yetmaydi (ayniqsa WebKit) — öz origin hujjatida ushlab yopamiz; içkarida öz dialog/popover oçiq bölsa — avval u
      try { const w = f.contentWindow, d = w.document; w.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && !doc.fullscreenElement && !d.querySelector('dialog[open], :popover-open')) { e.preventDefault(); root.close(); } }); } catch {}
      emit('load', { frame: f });
    });
    screen.replaceChildren(f); sync(); emit('open', { frame: f });
  };
  const unmount = () => {
    if (doc.fullscreenElement === oyna) doc.exitFullscreen?.().catch(() => {});
    screen.replaceChildren();
    const o = opener; opener = null;
    if (o?.isConnected) o.focus();   // Safari'da bosilgan tugma fokus olmasligi mumkin — aniq qaytaramiz
    emit('close');
  };
  const open = (o = {}) => {
    if (o.src) root.dataset.src = o.src;
    if (o.url != null && urlEl) urlEl.textContent = o.url;
    if (o.scheme) scheme = o.scheme;
    if (o.olcham) olcham(String(o.olcham));
    if (!root.open) { opener = o.opener || doc.activeElement; root.showModal(); }
    else { screen.replaceChildren(); mount(); }
  };
  new MutationObserver(() => { if (root.open) { const a = doc.activeElement; if (!opener && a && a !== doc.body && !root.contains(a)) opener = a; mount(); } else unmount(); }).observe(root, { attributes: true, attributeFilter: ['open'] });
  root.addEventListener('click', e => {
    if (e.target === root) return root.close();   // fon (backdrop)
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    if (b.matches('[data-browserdialog-close]')) root.close();
    else if (b.matches('[data-browserdialog-reload]')) { const f = frame(); if (f) f.src = f.src; }
    else if (b.matches('[data-browserdialog-full]')) { if (doc.fullscreenElement === oyna) doc.exitFullscreen(); else oyna.requestFullscreen?.().catch(() => {}); }
    else if (b.dataset.scheme && rejim?.contains(b)) { scheme = b.dataset.scheme; sync(); emit('scheme', { scheme }); }
    else if (b.dataset.width && olchamEl?.contains(b)) emit('olcham', { olcham: olcham(b.dataset.width) });
  });
  if (full) {
    full.hidden = !doc.fullscreenEnabled || typeof oyna.requestFullscreen !== 'function';
    oyna.addEventListener('fullscreenchange', () => full.setAttribute('aria-pressed', String(doc.fullscreenElement === oyna)));
  }
  root.fxBrowserdialog = { open, close: () => root.close(), reload: () => { const f = frame(); if (f) f.src = f.src; }, get frame() { return frame(); }, get scheme() { return scheme; }, olcham: w => olcham(String(w)) };
  if (root.open) mount();
}

// Ommaviy panel xulqi: data-fx-bulkbar="#roʻyxat" — roʻyxatdagi belgilangan checkbox'larni sanaydi, panelni koʻrsatadi/yashiradi;
// [data-sum] boʻlsa belgilangan qatorlarning data-amount yigʻindisini yozadi; [data-clear] — tanlovni bekor qiladi; Esc ham.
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
function bulkbar(root) {
  const list = document.querySelector(root.dataset.fxBulkbar);
  if (!list) return;
  const boxes = () => [...list.querySelectorAll('input[type="checkbox"]:not([data-select-all])')];
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const sync = () => {
    const on = boxes().filter(b => b.checked);
    root.hidden = on.length === 0;
    const c = root.querySelector('[data-count]'); if (c) c.textContent = on.length;
    const s = root.querySelector('[data-sum]');
    if (s) s.textContent = fmt(on.reduce((a, b) => a + (Number(b.closest('[data-amount]')?.dataset.amount) || 0), 0));
  };
  // Sanaş document darajasida (bubbling oxirida): «Hammasini tanlaş» kabi boşqa xulq (fx-table) qatorlarni öz change
  // tinglovçisida dasturiy belgilaydi — röyxatning özida tinglasak, undan oldin işlab eski sonni körsatardik.
  fxUlanLib.tingla(root, document, 'change', e => { if (list.contains(e.target)) sync(); });
  root.querySelector('[data-clear]')?.addEventListener('click', () => { for (const b of boxes()) b.checked = false; sync(); boxes()[0]?.focus(); });
  fxUlanLib.tingla(root, window, 'keydown', e => { if (e.key === 'Escape' && !root.hidden && list.contains(document.activeElement)) { for (const b of boxes()) b.checked = false; sync(); } });
  sync();
}

// «Yoqdi» portlashi va konfetti (4.40). Ulanish:
//   <button class="fx-btn" data-fx-burst aria-pressed="false" data-toggle>…</button> — oʻzi aria-pressed'ni almashtiradi
//      (ichidagi [data-count] ham ±1); data-toggle boʻlmasa — boshqa xulq (reactbar) almashtiradi, burst faqat natijaga qaraydi.
//   <div class="fx-reactbar" data-fx-reactbar data-fx-burst> — guruhdagi har tugma uchun.
//   <button data-fx-burst="confetti"> — bosilganda tugmadan konfetti.
//   window.fxConfetti({ origin: element | {x, y}, count: 48 }) — istalgan joydan (masalan, toʻlov muvaffaqiyatli boʻlganda).
// Portlash yoqilganda (aria-pressed → true) chiqadi, oʻchirilganda — yoʻq. Harakat kamaytirilsa / none / calm — vizual yoʻq.
function burst(root) {
  const quiet = el => matchMedia('(prefers-reduced-motion: reduce)').matches || /^(none|calm)$/.test(el.closest('[data-fx-motion]')?.dataset.fxMotion || '');
  const pop = btn => {
    if (quiet(btn)) return;
    const icon = btn.querySelector('.fx-burst__icon, .fx-reactbar__emoji, svg') || btn;
    const b = btn.getBoundingClientRect(), r = icon.getBoundingClientRect();
    const s = document.createElement('span');
    s.className = 'fx-burst'; s.setAttribute('aria-hidden', 'true');
    s.style.setProperty('--_x', `${Math.round(r.left - b.left + r.width / 2)}px`);
    s.style.setProperty('--_y', `${Math.round(r.top - b.top + r.height / 2)}px`);
    s.append(Object.assign(document.createElement('span'), { className: 'fx-burst__ring' }));
    for (let i = 0; i < 8; i++) { const d = document.createElement('span'); d.className = 'fx-burst__dot'; d.style.setProperty('--_a', `${i * 45 + 22}deg`); s.append(d); }
    btn.querySelector(':scope > .fx-burst')?.remove();
    btn.append(s);
    btn.dataset.pop = '';
    clearTimeout(btn._fxBurst);
    btn._fxBurst = setTimeout(() => { s.remove(); delete btn.dataset.pop; }, 800);
  };
  root.addEventListener('click', e => {
    const btn = e.target.closest('button, [role="button"]');
    if (!btn || !root.contains(btn) || btn.disabled) return;
    const mode = (btn.closest('[data-fx-burst]') || root).dataset.fxBurst;
    if (mode === 'confetti') { if (!quiet(btn)) window.fxConfetti?.({ origin: btn }); return; }
    const host = btn.closest('[data-fx-burst]');
    if (host?.hasAttribute('data-toggle') && host === btn) {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      const c = btn.querySelector('[data-count]');
      if (c) { const n = Math.max(0, (parseInt(c.textContent.replace(/\D/g, ''), 10) || 0) + (on ? 1 : -1)); c.textContent = n.toLocaleString('uz-UZ'); }
    }
    // boshqa xulq (reactbar) holatni oʻzgartirib ulgursin
    setTimeout(() => { if (btn.getAttribute('aria-pressed') !== 'false') pop(btn); }, 0);
  });
}

function fxConfettiFire({ origin, count = 48 } = {}) {
  if (typeof document === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('[data-fx-motion="none"]')) return null;
  let x = innerWidth / 2, y = innerHeight / 2;
  if (origin instanceof Element) { const r = origin.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
  else if (origin && typeof origin.x === 'number') ({ x, y } = origin);
  const layer = document.createElement('div');
  layer.className = 'fx-confetti'; layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span'), ang = (-90 + (Math.random() - 0.5) * 110) * Math.PI / 180, v = 140 + Math.random() * 220;
    p.className = 'fx-confetti__piece';
    p.style.cssText = `--_ox:${Math.round(x)}px;--_oy:${Math.round(y)}px;--_dx:${Math.round(Math.cos(ang) * v)}px;--_dy:${Math.round(Math.sin(ang) * v)}px;--_rot:${Math.round((Math.random() - 0.5) * 1080)}deg;--_delay:${Math.round(Math.random() * 120)}ms`;
    layer.append(p);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 2400);
  return layer;
}
if (typeof window !== 'undefined' && !window.fxConfetti) window.fxConfetti = fxConfettiFire;

// Kalendar (WAI-ARIA APG «Date Picker Dialog» toʻri): oy toʻri, kun tanlash yoki oraliq, oy/yil koʻrinishi. Hafta Dushanbadan.
// Ulanish: <div class="fx-calendar" data-fx-calendar data-value="2026-10-17"> — hamma narsani xulq chizadi. Atributlar:
// data-mode="single|range|month|multiple", data-value (ISO; multiple — vergul bilan bir nechta) yoki data-start/data-end, data-min/data-max (ISO), data-disabled="ISO,ISO",
// data-off-days="6,7" (haftaning oʻchirilgan kunlari, 1=Du), data-months="1|2", data-footer="today clear".
// Klaviatura: ←→ kun, ↑↓ hafta, Home/End haftaning boshi/oxiri, PgUp/PgDn oy, Shift+PgUp/PgDn yil, Enter/Boʻshliq tanlaydi, Esc — yuqori koʻrinishdan qaytadi.
// Hodisa: «change» (bubbles) — detail {value}, {start, end} yoki {values} (multiple: kun bosilsa qoʻshiladi/olib tashlanadi); element.fxSet(a, b) qiymat qoʻyadi; fxGo(iso) oyga oʻtadi.
// Hafta raqamlari (4.98): data-weeknums — chapda ISO hafta raqami (th scope=row). Yil va oʻn yillik (4.100): data-mode="year" — faqat yil (qiymat «2026»),
// data-level="decade|year|month" — boshlangʻich koʻrinish (tugʻilgan sana: oʻn yilliklar → yil → oy → kun); yillar sarlavhasi bosilsa — oʻn yilliklar (120 yil).
// Shu fayldagi fxd* yordamchilar datepicker/daterange/dateinput bilan umumiy (foxui.js bitta modul).
const FXD_MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktyabr', 'Noyabr', 'Dekabr'];
const FXD_DAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
const FXD_DAYS_LONG = ['dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba', 'yakshanba'];
const fxdPad = n => String(n).padStart(2, '0');
const fxdIso = d => `${d.getFullYear()}-${fxdPad(d.getMonth() + 1)}-${fxdPad(d.getDate())}`;
function fxdParse(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
}
const fxdShow = d => `${fxdPad(d.getDate())}.${fxdPad(d.getMonth() + 1)}.${d.getFullYear()}`;
const fxdDow = d => (d.getDay() + 6) % 7;
const fxdAddDays = (d, n) => { const r = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return r; };
function fxdAddMonths(d, n) { const r = new Date(d.getFullYear(), d.getMonth() + n, 1); r.setDate(Math.min(d.getDate(), new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate())); return r; }
const fxdToday = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
const fxdWeek = d => { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - fxdDow(d)), w1 = new Date(t.getFullYear(), 0, 4); return 1 + Math.round(((t - w1) / 864e5 - 3 + fxdDow(w1)) / 7); };
const fxdNameLong = d => `${d.getDate()}-${FXD_MONTHS[d.getMonth()].toLowerCase()} ${d.getFullYear()}, ${FXD_DAYS_LONG[fxdDow(d)]}`;
const FXD_CHEV = d => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function calendar(root) {
  if (root.fxSet) return;
  const mode = root.dataset.mode || 'single', nMonths = mode === 'range' ? Math.min(2, +root.dataset.months || 1) : 1;
  const base = mode === 'month' ? 'months' : mode === 'year' ? 'years' : 'days', weeknums = root.hasAttribute('data-weeknums');
  const dis = new Set((root.dataset.disabled || '').split(',').map(s => s.trim()).filter(Boolean));
  const off = new Set((root.dataset.offDays || '').split(',').map(s => +s.trim()).filter(Boolean));
  const min = () => fxdParse(root.dataset.min), max = () => fxdParse(root.dataset.max);
  const footer = (root.dataset.footer || '').split(/\s+/).filter(Boolean);
  const uid = 'fxc' + Math.random().toString(36).slice(2, 7);
  const parseV = s => fxdParse(mode === 'month' && /^\d{4}-\d{2}$/.test(s || '') ? s + '-01' : mode === 'year' && /^\d{4}$/.test(s || '') ? s + '-01-01' : s);
  const multi = new Set(mode === 'multiple' ? (root.dataset.value || '').split(',').map(s => s.trim()).filter(s => fxdParse(s)) : []);
  let sel = mode === 'multiple' ? null : parseV(root.dataset.value || root.dataset.start), end = fxdParse(root.dataset.end), hover = null;
  let focus = sel || fxdParse([...multi].sort()[0]) || fxdToday(), level = { decade: 'decades', year: 'years', month: 'months' }[root.dataset.level] || base, wantFocus = false;
  if (mode === 'year' && level !== 'decades') level = 'years';
  let view = new Date(focus.getFullYear(), focus.getMonth(), 1);
  const isOff = d => { const k = fxdIso(d), a = min(), b = max(); return dis.has(k) || off.has(fxdDow(d) + 1) || (a && d < a) || (b && d > b); };
  const same = (a, b) => a && b && a.getTime() === b.getTime();

  function dayCell(d, inMonth, m) {
    const k = fxdIso(d), td = document.createElement('td'); td.className = 'fx-calendar__cell'; td.setAttribute('role', 'gridcell');
    if (!inMonth && nMonths > 1) return td;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-calendar__day'; b.dataset.date = k; b.textContent = d.getDate();
    b.setAttribute('aria-label', fxdNameLong(d));
    b.tabIndex = same(d, focus) ? 0 : -1;
    if (!inMonth) b.dataset.outside = '';
    if (same(d, fxdToday())) { b.dataset.today = ''; b.setAttribute('aria-current', 'date'); }
    if (isOff(d)) { b.setAttribute('aria-disabled', 'true'); b.dataset.disabled = ''; }
    const a0 = sel, b0 = mode === 'range' ? (end || (sel && hover && hover > sel ? hover : null)) : null;
    let picked = false;
    if (mode === 'range') {
      if (same(d, a0)) { td.dataset.rangeStart = ''; picked = true; }
      if (b0 && same(d, b0)) { td.dataset.rangeEnd = ''; picked = true; }
      if (a0 && b0 && d > a0 && d < b0) td.dataset.inRange = '';
      if (a0 && b0 && !same(a0, b0)) { if (same(d, a0)) td.dataset.band = 'start'; if (same(d, b0)) td.dataset.band = 'end'; }
      if (!end && b0) td.dataset.preview = '';
    } else picked = mode === 'multiple' ? multi.has(k) : same(d, sel);
    if (picked) b.dataset.selected = '';
    td.setAttribute('aria-selected', String(picked));
    td.append(b); return td;
  }

  function monthGrid(first) {
    const y = first.getFullYear(), mo = first.getMonth();
    const tb = document.createElement('table'); tb.className = 'fx-calendar__grid'; tb.setAttribute('role', 'grid');
    tb.setAttribute('aria-label', `${FXD_MONTHS[mo]} ${y}`); if (mode === 'multiple') tb.setAttribute('aria-multiselectable', 'true');
    const hr = (weeknums ? '<th scope="col" class="fx-calendar__dow fx-calendar__wk" abbr="hafta raqami">Hf</th>' : '') + FXD_DAYS.map((n, i) => `<th scope="col" class="fx-calendar__dow" abbr="${FXD_DAYS_LONG[i]}">${n}</th>`).join('');
    tb.innerHTML = `<thead><tr>${hr}</tr></thead><tbody></tbody>`;
    const bodyEl = tb.tBodies[0]; let d = fxdAddDays(first, -fxdDow(first));
    for (let r = 0; r < 6; r++) {
      const tr = document.createElement('tr');
      if (weeknums) { const w = fxdWeek(d), th = document.createElement('th'); th.scope = 'row'; th.className = 'fx-calendar__wk'; th.textContent = w; th.setAttribute('aria-label', `${w}-hafta`); tr.append(th); }
      for (let c = 0; c < 7; c++) { tr.append(dayCell(d, d.getMonth() === mo, mo)); d = fxdAddDays(d, 1); }
      bodyEl.append(tr);
    }
    return tb;
  }

  function grid3(items, cur, kind) { // oy yoki yil toʻri: 4 qator x 3 ustun
    const tb = document.createElement('table'); tb.className = 'fx-calendar__grid'; tb.dataset.kind = kind; tb.setAttribute('role', 'grid');
    tb.setAttribute('aria-label', kind === 'months' ? `Oy tanlaş, ${view.getFullYear()}` : kind === 'decades' ? 'Ön yillik tanlaş' : 'Yil tanlaş');
    const body = document.createElement('tbody'); tb.append(body);
    for (let r = 0; r < 4; r++) {
      const tr = document.createElement('tr');
      for (let c = 0; c < 3; c++) {
        const it = items[r * 3 + c], td = document.createElement('td'); td.className = 'fx-calendar__cell'; td.setAttribute('role', 'gridcell');
        const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-calendar__day'; b.dataset.pick = it.v; b.textContent = it.t; b.tabIndex = it.v === cur ? 0 : -1;
        if (it.now) { b.dataset.today = ''; b.setAttribute('aria-current', 'date'); }
        const picked = it.sel; if (picked) b.dataset.selected = ''; td.setAttribute('aria-selected', String(!!picked));
        td.append(b); tr.append(td);
      }
      body.append(tr);
    }
    return tb;
  }

  function render() {
    const y = view.getFullYear(), now = fxdToday();
    let title, nav = ['Oldingi', 'Keyingi'];
    const wrap = document.createElement('div'); wrap.className = 'fx-calendar__months';
    if (level === 'days') {
      for (let i = 0; i < nMonths; i++) { const f = new Date(view.getFullYear(), view.getMonth() + i, 1); const g = document.createElement('div'); g.className = 'fx-calendar__month'; g.append(monthGrid(f)); wrap.append(g); }
      const last = new Date(y, view.getMonth() + nMonths - 1, 1);
      title = nMonths > 1 ? (last.getFullYear() === y ? `${FXD_MONTHS[view.getMonth()]} – ${FXD_MONTHS[last.getMonth()]} ${y}` : `${FXD_MONTHS[view.getMonth()]} ${y} – ${FXD_MONTHS[last.getMonth()]} ${last.getFullYear()}`) : `${FXD_MONTHS[view.getMonth()]} ${y}`;
      nav = ['Oldingi oy', 'Keyingi oy'];
    } else if (level === 'months') {
      const items = FXD_MONTHS.map((t, i) => ({ t, v: i, now: now.getFullYear() === y && now.getMonth() === i, sel: mode === 'month' ? (sel && sel.getFullYear() === y && sel.getMonth() === i) : (focus.getFullYear() === y && focus.getMonth() === i && false) }));
      const g = document.createElement('div'); g.className = 'fx-calendar__month'; g.append(grid3(items, focus.getMonth(), 'months')); wrap.append(g);
      title = String(y); nav = ['Oldingi yil', 'Keyingi yil'];
    } else if (level === 'years') {
      const y0 = Math.floor(y / 12) * 12;
      const items = Array.from({ length: 12 }, (_, i) => ({ t: String(y0 + i), v: y0 + i, now: now.getFullYear() === y0 + i, sel: sel && sel.getFullYear() === y0 + i && (mode === 'month' || mode === 'year') }));
      const g = document.createElement('div'); g.className = 'fx-calendar__month'; g.append(grid3(items, focus.getFullYear(), 'years')); wrap.append(g);
      title = `${y0} – ${y0 + 11}`; nav = ['Oldingi yillar', 'Keyingi yillar'];
    } else { // oʻn yilliklar: 12 ta, 120 yil
      const c0 = Math.floor(y / 120) * 120, fd = Math.floor(focus.getFullYear() / 10) * 10;
      const items = Array.from({ length: 12 }, (_, i) => ({ t: `${c0 + i * 10}–${c0 + i * 10 + 9}`, v: c0 + i * 10, now: Math.floor(now.getFullYear() / 10) * 10 === c0 + i * 10, sel: sel && Math.floor(sel.getFullYear() / 10) * 10 === c0 + i * 10 }));
      const g = document.createElement('div'); g.className = 'fx-calendar__month'; g.append(grid3(items, fd, 'decades')); wrap.append(g);
      title = `${c0} – ${c0 + 119}`; nav = ['Oldingi 120 yil', 'Keyingi 120 yil'];
    }
    const head = document.createElement('div'); head.className = 'fx-calendar__head';
    head.innerHTML = `<button type="button" class="fx-calendar__nav" data-nav="-1" aria-label="${nav[0]}">${FXD_CHEV('M12 5l-5 5 5 5')}</button>` +
      `<button type="button" class="fx-calendar__title" id="${uid}-t" aria-live="polite"${level === 'decades' ? ' disabled' : ''}>${title}</button>` +
      `<button type="button" class="fx-calendar__nav" data-nav="1" aria-label="${nav[1]}">${FXD_CHEV('M8 5l5 5-5 5')}</button>`;
    const kids = [head, wrap];
    if (footer.length && level === base) {
      const f = document.createElement('div'); f.className = 'fx-calendar__foot';
      f.innerHTML = (mode === 'multiple' ? `<span class="fx-calendar__count" aria-live="polite">${multi.size ? `${multi.size} kun tanlandi` : 'Kun tanlanmagan'}</span>` : '') + (footer.includes('clear') ? '<button type="button" class="fx-btn" data-variant="ghost" data-size="sm" data-act="clear">Tozalaş</button>' : '') + (footer.includes('today') ? `<button type="button" class="fx-btn" data-variant="ghost" data-size="sm" data-act="today">${mode === 'month' ? 'Şu oy' : mode === 'year' ? 'Şu yil' : 'Bugun'}</button>` : '');
      kids.push(f);
    }
    root.replaceChildren(...kids);
    if (wantFocus) { wantFocus = false; (root.querySelector('.fx-calendar__day[tabindex="0"]') || root.querySelector('.fx-calendar__day'))?.focus(); }
  }

  const emit = () => root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: mode === 'multiple' ? { values: [...multi].sort() } : mode === 'range' ? { start: sel ? fxdIso(sel) : '', end: end ? fxdIso(end) : '' } : { value: sel ? fxdIso(sel).slice(0, mode === 'month' ? 7 : mode === 'year' ? 4 : 10) : '' } }));
  function pickDay(d) {
    if (isOff(d)) return;
    focus = d; if (d.getMonth() !== view.getMonth() && nMonths === 1) view = new Date(d.getFullYear(), d.getMonth(), 1);
    if (mode === 'range') {
      if (!sel || end) { sel = d; end = null; hover = null; } else { if (d < sel) { end = sel; sel = d; } else end = d; hover = null; }
      wantFocus = true; render(); if (end || !sel) emit(); else root.dispatchEvent(new CustomEvent('fx-range-start', { bubbles: true, detail: { start: fxdIso(sel) } }));
    } else if (mode === 'multiple') { const k = fxdIso(d); multi.has(k) ? multi.delete(k) : multi.add(k); wantFocus = true; render(); emit(); }
    else { sel = d; wantFocus = true; render(); emit(); }
  }
  function pickMonthYear(v) {
    if (level === 'decades') { const yy = Math.min(+v + 9, Math.max(+v, focus.getFullYear())); view = new Date(yy, view.getMonth(), 1); focus = new Date(yy, focus.getMonth(), 1); level = 'years'; wantFocus = true; return render(); }
    if (level === 'years' && mode === 'year') { focus = new Date(+v, 0, 1); view = new Date(+v, 0, 1); sel = focus; wantFocus = true; render(); return emit(); }
    if (level === 'years') { view = new Date(+v, view.getMonth(), 1); focus = new Date(+v, focus.getMonth(), 1); level = 'months'; wantFocus = true; return render(); }
    focus = new Date(view.getFullYear(), +v, 1); view = new Date(view.getFullYear(), +v, 1);
    if (mode === 'month') { sel = focus; wantFocus = true; render(); emit(); } else { level = 'days'; wantFocus = true; render(); }
  }
  function move(next) { // fokusni boshqa sanaga oʻtkazadi; kerak boʻlsa koʻrinishni siljitadi
    focus = next;
    if (level === 'days') {
      const lo = view, hi = new Date(view.getFullYear(), view.getMonth() + nMonths, 0);
      if (focus < lo || focus > hi) view = new Date(focus.getFullYear(), focus.getMonth() - (focus > hi ? nMonths - 1 : 0), 1);
    } else view = new Date(focus.getFullYear(), focus.getMonth(), 1);
    if (mode === 'range' && sel && !end) hover = focus;
    wantFocus = true; render();
  }
  function shift(dir) { // ‹ › tugmalari
    if (level === 'days') { view = new Date(view.getFullYear(), view.getMonth() + dir, 1); focus = fxdAddMonths(focus, dir); if (nMonths > 1) focus = new Date(view.getFullYear(), view.getMonth(), Math.min(focus.getDate(), 28)); }
    else if (level === 'months') { view = new Date(view.getFullYear() + dir, view.getMonth(), 1); focus = fxdAddMonths(focus, dir * 12); }
    else if (level === 'years') { view = new Date(view.getFullYear() + dir * 12, view.getMonth(), 1); focus = new Date(focus.getFullYear() + dir * 12, focus.getMonth(), 1); }
    else { view = new Date(view.getFullYear() + dir * 120, view.getMonth(), 1); focus = new Date(focus.getFullYear() + dir * 120, focus.getMonth(), 1); }
    render();
  }

  root.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t || !root.contains(t)) return;
    if (t.dataset.nav) return shift(+t.dataset.nav);
    if (t.classList.contains('fx-calendar__title')) { level = level === 'days' ? 'months' : level === 'months' ? 'years' : 'decades'; wantFocus = false; return render(); }
    if (t.dataset.date) return pickDay(fxdParse(t.dataset.date));
    if (t.dataset.pick != null) return pickMonthYear(t.dataset.pick);
    if (t.dataset.act === 'clear') { sel = null; end = null; multi.clear(); render(); emit(); }
    if (t.dataset.act === 'today') { const n = fxdToday(); view = new Date(n.getFullYear(), n.getMonth(), 1); if (mode === 'month' || mode === 'year') { focus = n; view = new Date(n.getFullYear(), n.getMonth(), 1); sel = new Date(n.getFullYear(), mode === 'year' ? 0 : n.getMonth(), 1); render(); emit(); } else { level = 'days'; pickDay(n); } }
  });
  root.addEventListener('mouseover', e => {
    if (mode !== 'range' || !sel || end) return;
    const b = e.target.closest('.fx-calendar__day[data-date]'); if (!b) return;
    const d = fxdParse(b.dataset.date); if (same(d, hover)) return; hover = d;
    for (const td of root.querySelectorAll('.fx-calendar__cell')) { const bb = td.firstElementChild; if (!bb?.dataset.date) continue; const x = fxdParse(bb.dataset.date); td.toggleAttribute('data-in-range', x > sel && x < hover); td.toggleAttribute('data-range-end', hover > sel && same(x, hover)); td.toggleAttribute('data-preview', hover > sel); }
  });
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && level !== base) { e.stopPropagation(); level = base; wantFocus = true; return render(); }
    const b = e.target.closest?.('.fx-calendar__day'); if (!b) return;
    const k = e.key, cur = level === 'days' ? fxdParse(b.dataset.date) : level === 'months' ? new Date(view.getFullYear(), +b.dataset.pick, 1) : new Date(+b.dataset.pick, level === 'decades' ? focus.getMonth() : 0, 1);
    let n = null;
    if (level === 'days') {
      if (k === 'ArrowLeft') n = fxdAddDays(cur, -1); else if (k === 'ArrowRight') n = fxdAddDays(cur, 1);
      else if (k === 'ArrowUp') n = fxdAddDays(cur, -7); else if (k === 'ArrowDown') n = fxdAddDays(cur, 7);
      else if (k === 'Home') n = fxdAddDays(cur, -fxdDow(cur)); else if (k === 'End') n = fxdAddDays(cur, 6 - fxdDow(cur));
      else if (k === 'PageUp') n = fxdAddMonths(cur, e.shiftKey ? -12 : -1); else if (k === 'PageDown') n = fxdAddMonths(cur, e.shiftKey ? 12 : 1);
    } else {
      const unit = level === 'months' ? (x, c) => new Date(x.getFullYear(), x.getMonth() + c, 1) : level === 'decades' ? (x, c) => new Date(Math.floor(x.getFullYear() / 10) * 10 + c * 10, 0, 1) : (x, c) => new Date(x.getFullYear() + c, 0, 1);
      const idx = level === 'months' ? cur.getMonth() : level === 'decades' ? (Math.floor(cur.getFullYear() / 10) * 10 - Math.floor(cur.getFullYear() / 120) * 120) / 10 : cur.getFullYear() - Math.floor(cur.getFullYear() / 12) * 12;
      if (k === 'ArrowLeft') n = unit(cur, -1); else if (k === 'ArrowRight') n = unit(cur, 1); else if (k === 'ArrowUp') n = unit(cur, -3); else if (k === 'ArrowDown') n = unit(cur, 3);
      else if (k === 'PageUp') n = unit(cur, -12); else if (k === 'PageDown') n = unit(cur, 12);
      else if (k === 'Home') n = unit(cur, -(idx % 3));
      else if (k === 'End') n = unit(cur, 2 - (idx % 3));
    }
    if (n) { e.preventDefault(); move(n); }
  });

  root.fxSet = (a, b) => {
    if (mode === 'multiple') { multi.clear(); for (const s of (Array.isArray(a) ? a : String(a || '').split(','))) if (fxdParse(String(s).trim())) multi.add(String(s).trim()); a = [...multi].sort()[0] || null; }
    sel = typeof a === 'string' ? parseV(a) : a || null; end = mode === 'range' ? (typeof b === 'string' ? fxdParse(b) : b || null) : null; hover = null;
    if (sel) { focus = sel; view = new Date(sel.getFullYear(), sel.getMonth(), 1); } else { focus = fxdToday(); view = new Date(focus.getFullYear(), focus.getMonth(), 1); }
    level = base; render();
  };
  root.fxFocus = () => { wantFocus = true; render(); };
  root.fxGet = () => ({ start: sel ? fxdIso(sel) : '', end: end ? fxdIso(end) : '', values: [...multi].sort() });
  root.setAttribute('role', 'group'); if (!root.hasAttribute('aria-label')) root.setAttribute('aria-label', mode === 'range' ? 'Sana oraliği kalendari' : mode === 'multiple' ? 'Bir neçta kun tanlaş kalendari' : mode === 'month' ? 'Oy tanlaş kalendari' : mode === 'year' ? 'Yil tanlaş' : 'Kalendar');
  render();
}

// AI artefakt/kanvas paneli (4.203, Vercel AI Elements «Artifact»): <aside class="fx-canvas" data-fx-canvas data-view="preview">
// Koʻrinish ↔ Kod yorliqlari [role="tab"][data-canvas-view="preview|code"] (← → Home End, roving tabindex) — ildizdagi data-view'ni almashtiradi;
// versiyalar .fx-canvas__version[data-version] — [data-canvas="prev|next"] bilan, [data-canvas-label] «v2 / 3» yangilanadi va aytiladi;
// [data-canvas="copy"] joriy versiya kodini (.fx-canvas__code) nusxalaydi; [data-canvas="expand"] — toʻliq ekran (aria-pressed, Esc qaytaradi);
// [data-canvas="close"] — yashiradi, hodisa «fx-canvas-close», fokus [data-canvas-open="<id>"] tugmasiga. Ochish: shu tugma yoki el.fxCanvas.open().
// Hodisalar: fx-canvas-version {version}, fx-canvas-view {view}. Yangi versiya: el.fxCanvas.add(articleEl) — oxiriga qoʻshib, unga oʻtadi.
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
function canvas(root) {
  if (root.fxCanvas) return;
  const $$ = s => [...root.querySelectorAll(s)];
  const tabs = $$('[data-canvas-view]'), label = root.querySelector('[data-canvas-label]');
  const live = document.createElement('span'); live.className = 'fx-sr-only'; live.setAttribute('aria-live', 'polite'); root.append(live);
  const say = t => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 30); };
  const versions = () => $$('.fx-canvas__version');
  let cur = Math.max(0, versions().findIndex(v => !v.hidden && v.hasAttribute('data-current')));
  if (cur < 0 || !versions()[cur]) cur = versions().length - 1;
  const setView = (view, focus) => {
    root.dataset.view = view;
    for (const t of tabs) { const on = t.dataset.canvasView === view; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); }
    root.dispatchEvent(new CustomEvent('fx-canvas-view', { bubbles: true, detail: { view } }));
  };
  const showVersion = (i, announce) => {
    const vs = versions(); if (!vs.length) return;
    cur = Math.max(0, Math.min(vs.length - 1, i));
    vs.forEach((v, k) => { v.hidden = k !== cur; v.toggleAttribute('data-current', k === cur); });
    const n = vs[cur].dataset.version || String(cur + 1);
    if (label) label.textContent = `v${n} / ${vs.length}`;
    const prev = root.querySelector('[data-canvas="prev"]'), next = root.querySelector('[data-canvas="next"]');
    if (prev) prev.disabled = cur === 0; if (next) next.disabled = cur === vs.length - 1;
    if (announce) say(`${n}-versiya${cur === vs.length - 1 ? ', eng sönggi' : ''}`);
    root.dispatchEvent(new CustomEvent('fx-canvas-version', { bubbles: true, detail: { version: n } }));
  };
  const expand = on => { root.toggleAttribute('data-expanded', on); root.querySelector('[data-canvas="expand"]')?.setAttribute('aria-pressed', String(on)); };
  const opener = () => root.id && document.querySelector(`[data-canvas-open="${root.id}"]`);
  const open = () => { root.hidden = false; opener()?.setAttribute('aria-expanded', 'true'); (tabs.find(t => t.tabIndex === 0) || root.querySelector('button'))?.focus(); };
  const close = () => {
    expand(false); root.hidden = true; const o = opener(); o?.setAttribute('aria-expanded', 'false'); o?.focus();
    root.dispatchEvent(new CustomEvent('fx-canvas-close', { bubbles: true }));
  };
  tabs.forEach(t => {
    t.addEventListener('click', () => setView(t.dataset.canvasView));
    t.addEventListener('keydown', e => {
      const i = tabs.indexOf(t), k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (k === undefined) return; e.preventDefault(); setView(tabs[(k + tabs.length) % tabs.length].dataset.canvasView, true);
    });
  });
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-canvas]'); if (!b) return;
    const a = b.dataset.canvas;
    if (a === 'prev') showVersion(cur - 1, true);
    else if (a === 'next') showVersion(cur + 1, true);
    else if (a === 'expand') expand(!root.hasAttribute('data-expanded'));
    else if (a === 'close') close();
    else if (a === 'copy') {
      const code = versions()[cur]?.querySelector('.fx-canvas__code')?.textContent ?? '';
      try { await navigator.clipboard.writeText(code); b.dataset.state = 'copied'; say('Kod nusxalandi'); } catch { b.dataset.state = 'error'; say('Nusxalab bölmadi'); }
      setTimeout(() => { delete b.dataset.state; }, 2000);
    }
  });
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && root.hasAttribute('data-expanded')) { e.preventDefault(); expand(false); root.querySelector('[data-canvas="expand"]')?.focus(); } });
  if (root.id) fxUlanLib.tingla(root, document, 'click', e => { if (e.target.closest(`[data-canvas-open="${root.id}"]`)) { if (root.hidden) open(); else close(); } });
  root.fxCanvas = { open, close, add(v) { root.querySelector('.fx-canvas__body')?.append(v); showVersion(versions().length - 1, true); }, show: i => showVersion(i, true) };
  setView(root.dataset.view || 'preview'); showVersion(cur, false);
}

// Captcha ramkasi (4.110): <div class="fx-captcha" data-fx-captcha data-name="captcha_token" [data-expires="120"] [data-mode="invisible"]>
//   <button type="button" class="fx-captcha__check"><span class="fx-captcha__box" aria-hidden="true"></span><span>Men robot emasman</span></button>
//   <span class="fx-captcha__brand">…</span><div class="fx-captcha__slot"></div><p class="fx-captcha__msg" aria-live="polite"></p></div>
// Belgi bosilganda «fx-captcha-verify» hodisasi (detail {slot, done(token), fail(matn)}) — integratsiya uchinchi tomon vidjetini chaqiradi va
// natijani done/fail bilan qaytaradi. Hodisani hech kim olmasa (namuna) — data-demo bilan oʻzi tasdiqlaydi. Tasdiqdan keyin data-expires soniyadan
// soʻng «Muddati tugadi» holatiga oʻtadi va token tozalanadi. API: element.fxCaptcha = { state, reset(), verify(), done(token), fail(matn), expire() }.
// Klaviatura: belgi — role="checkbox" (Boʻshliq/Enter). Hodisa «fx-captcha-change» {state, token}.
function captcha(root) {
  if (root.fxCaptcha) return;
  const btn = root.querySelector('.fx-captcha__check'), msg = root.querySelector('.fx-captcha__msg'), slot = root.querySelector('.fx-captcha__slot');
  let hid = root.querySelector('input[type="hidden"]');
  if (!hid) { hid = document.createElement('input'); hid.type = 'hidden'; root.append(hid); }
  hid.name = root.dataset.name || 'captcha_token';
  const TXT = { idle: '', loading: 'Tekşirilmoqda…', verified: 'Tasdiqlandi', expired: 'Tasdiq muddati tugadi — qayta belgilang', error: 'Tekşiruv ötmadi — qayta urinib köring' };
  let state = 'idle', timer = 0;
  const set = (s, text, token = '') => {
    state = s; root.dataset.state = s; hid.value = s === 'verified' ? token : '';
    if (btn) { btn.setAttribute('aria-checked', s === 'verified' ? 'true' : s === 'loading' ? 'mixed' : 'false'); btn.setAttribute('aria-disabled', String(s === 'loading' || s === 'verified')); }
    root.setAttribute('aria-busy', String(s === 'loading'));
    if (msg) msg.textContent = text ?? TXT[s];
    clearTimeout(timer);
    if (s === 'verified' && +root.dataset.expires > 0) timer = setTimeout(() => api.expire(), +root.dataset.expires * 1000);
    root.dispatchEvent(new CustomEvent('fx-captcha-change', { bubbles: true, detail: { state: s, token: hid.value } }));
  };
  const api = {
    get state() { return state; },
    reset: () => set('idle'),
    done: token => set('verified', null, token || 'ok'),
    fail: text => set('error', text || TXT.error),
    expire: () => { if (state === 'verified') set('expired'); },
    verify() {
      if (state === 'loading' || state === 'verified') return;
      set('loading');
      const ev = new CustomEvent('fx-captcha-verify', { bubbles: true, cancelable: true, detail: { slot, done: api.done, fail: api.fail } });
      const handled = !root.dispatchEvent(ev);
      if (!handled && root.hasAttribute('data-demo')) setTimeout(() => api.done('demo-' + Math.random().toString(36).slice(2, 10)), +root.dataset.demo || 700);
    },
  };
  if (btn) {
    btn.setAttribute('role', 'checkbox');
    btn.addEventListener('click', () => api.verify());
    btn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); api.verify(); } });
  }
  // Forma tasdiqsiz yuborilmaydi
  root.closest('form')?.addEventListener('submit', e => { if (state !== 'verified' && !root.hasAttribute('data-optional')) { e.preventDefault(); if (state !== 'loading') set('error', 'Avval «Men robot emasman» belgisini qöying'); btn?.focus(); } });
  root.fxCaptcha = api;
  set(root.dataset.state && TXT[root.dataset.state] !== undefined ? root.dataset.state : 'idle');
  if (root.dataset.mode === 'invisible' && root.hasAttribute('data-auto')) api.verify();
}

// Kartalar dastasi (4.80): <div class="fx-cardstack" data-fx-cardstack [data-autoplay="6000"] role="region" aria-roledescription="kartalar dastasi" aria-label="…">
//   <ul class="fx-cardstack__list"> <li class="fx-cardstack__card">…</li> … </ul>
//   <div class="fx-cardstack__nav"> <button data-stack="prev"> <span class="fx-cardstack__count" aria-live="polite"></span> <button data-stack="next"> </div>
// Oldingi karta — data-depth="0", orqadagilar 1–2, qolganlari 3 (yashirin); orqadagilar inert. ← → (fokus ichida), tugmalar, avtomatik
// almashish (faqat koʻrinishda; hover/fokusda va reduced-motion'da toʻxtaydi). Hodisa «fx-cardstack-change» { index }.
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
function cardstack(root) {
  const cards = [...root.querySelectorAll('.fx-cardstack__card')], n = cards.length; if (!n) return;
  const count = root.querySelector('.fx-cardstack__count');
  const delay = Number(root.dataset.autoplay) || 0;
  let i = 0, timer = 0, seen = true, hold = false;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!root.closest('[data-fx-motion="none"]');
  const paint = () => {
    cards.forEach((c, k) => { const d = (k - i + n) % n; c.dataset.depth = Math.min(d, 3); c.inert = d !== 0; c.setAttribute('aria-hidden', String(d !== 0)); });
    if (count) count.textContent = `${i + 1} / ${n}`;
  };
  const go = (k, user) => {
    const prev = cards[i]; const next = (k + n) % n; if (next === i) return;
    if (k > i || (i === n - 1 && next === 0)) { prev.setAttribute('data-leaving', ''); setTimeout(() => prev.removeAttribute('data-leaving'), 260); }
    i = next; paint();
    root.dispatchEvent(new CustomEvent('fx-cardstack-change', { bubbles: true, detail: { index: i } }));
    if (user) arm();
  };
  const arm = () => { clearInterval(timer); timer = 0; if (delay && seen && !hold && !still() && !document.hidden) timer = fxUlanLib.takror(root, () => go(i + 1), Math.max(delay, 2500)); };
  root.querySelector('[data-stack="next"]')?.addEventListener('click', () => go(i + 1, true));
  root.querySelector('[data-stack="prev"]')?.addEventListener('click', () => go(i - 1, true));
  root.addEventListener('keydown', e => {
    if (e.target.closest('input, textarea, select')) return;
    const rtl = getComputedStyle(root).direction === 'rtl';
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(i + ((e.key === 'ArrowRight') !== rtl ? 1 : -1), true); }
  });
  for (const [ev, v] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) root.addEventListener(ev, () => { hold = v; arm(); });
  fxUlanLib.tingla(root, document, 'visibilitychange', arm);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; arm(); }).observe(root);
  paint(); arm();
  root.fxGo = k => go(k, true);
}

// Karusel (APG carousel): oldingi/keyingi, nuqtalar (tablist), avto-oʻynatish + pauza, scroll-snap bilan surish.
// Ulanish: <div class="fx-carousel" data-fx-carousel [data-autoplay="4000"] [data-loop]> ichida .fx-carousel__viewport > .fx-carousel__slide*,
// .fx-carousel__btn[data-dir=prev|next], .fx-carousel__dots (bosh boʻlsa xulq nuqtalarni quradi), .fx-carousel__play.
// Avto-oʻynatish: sichqoncha/fokus ustida pauza; "prefers-reduced-motion" da hech qachon boshlanmaydi.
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
function carousel(root) {
  const vp = root.querySelector('.fx-carousel__viewport'), slides = [...root.querySelectorAll('.fx-carousel__slide')], n = slides.length;
  if (!vp || n < 2) return;
  const prev = root.querySelector('[data-dir="prev"]'), next = root.querySelector('[data-dir="next"]'), dotsBox = root.querySelector('.fx-carousel__thumbs, .fx-carousel__dots'), play = root.querySelector('.fx-carousel__play');
  const loop = root.hasAttribute('data-loop'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, delay = +root.dataset.autoplay || 0;
  if (!root.hasAttribute('role')) { root.setAttribute('role', 'region'); root.setAttribute('aria-roledescription', 'karusel'); }
  if (!vp.hasAttribute('tabindex')) vp.tabIndex = 0;
  slides.forEach((s, i) => { s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'slayd'); if (!s.hasAttribute('aria-label')) s.setAttribute('aria-label', `${i + 1} / ${n}`); });
  let cur = 0, timer = 0, playing = !!delay && !reduce, hold = false;
  let dots = [];
  if (dotsBox) {
    dotsBox.setAttribute('role', 'tablist'); dotsBox.setAttribute('aria-label', 'Slaydni tanlash');
    if (!dotsBox.children.length) for (let i = 0; i < n; i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-carousel__dot'; b.setAttribute('aria-label', `${i + 1}-slayd`); dotsBox.append(b); }
    dots = [...dotsBox.children]; dots.forEach((b, i) => { b.setAttribute('role', 'tab'); if (!b.hasAttribute('aria-label') && !b.textContent.trim()) b.setAttribute('aria-label', b.querySelector('img')?.alt || `${i + 1}-slayd`); });
    // kichik rasmlar (4.159): .fx-carousel__thumbs > button.fx-carousel__thumb — nuqtalar oʻrnida, joriysi koʻrinishga suriladi
  }
  const paint = () => {
    dots.forEach((b, i) => { b.setAttribute('aria-selected', String(i === cur)); b.tabIndex = i === cur ? 0 : -1; });
    if (dotsBox?.classList.contains('fx-carousel__thumbs')) { const t = dots[cur]; if (t) dotsBox.scrollTo({ left: t.offsetLeft - (dotsBox.clientWidth - t.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' }); }
    if (prev) prev.disabled = !loop && cur === 0; if (next) next.disabled = !loop && cur === n - 1;
    slides.forEach((s, i) => s.toggleAttribute('data-active', i === cur));
    vp.setAttribute('aria-live', playing && !hold ? 'off' : 'polite');
    if (play) { play.setAttribute('aria-pressed', String(!playing)); play.textContent = playing ? 'Pauza' : 'Öynatiş'; }
  };
  const go = i => { cur = loop ? (i + n) % n : Math.max(0, Math.min(n - 1, i)); vp.scrollTo({ left: slides[cur].offsetLeft, top: 0 }); paint(); root.dispatchEvent(new CustomEvent('fx-carousel-change', { bubbles: true, detail: { index: cur } })); };
  let raf = 0;
  vp.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
    let best = 0, d = Infinity; slides.forEach((s, i) => { const x = Math.abs(s.offsetLeft - vp.scrollLeft); if (x < d) { d = x; best = i; } });
    if (Math.abs(vp.scrollLeft) >= vp.scrollWidth - vp.clientWidth - 2) best = n - 1; // oxiriga yetdi (multi: bir nechta slayd birga koʻrinadi)
    if (best !== cur) { cur = best; paint(); }
  }); }, { passive: true });
  prev?.addEventListener('click', () => go(cur - 1)); next?.addEventListener('click', () => go(cur + 1));
  dots.forEach((b, i) => b.addEventListener('click', () => go(i)));
  dotsBox?.addEventListener('keydown', e => {
    const k = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 0, End: n - 1 }[e.key]; if (k === undefined) return;
    e.preventDefault(); go(k); dots[cur].focus();
  });
  vp.addEventListener('keydown', e => { if (e.target !== vp) return; const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); go(cur + k); } });
  const stop = () => { clearInterval(timer); timer = 0; };
  const start = () => { stop(); if (playing && !hold) timer = fxUlanLib.takror(root, () => go(cur + 1 >= n ? 0 : cur + 1), delay); };
  if (delay && !reduce) {
    const pause = v => () => { hold = v; paint(); start(); };
    root.addEventListener('mouseenter', pause(true)); root.addEventListener('mouseleave', pause(false));
    root.addEventListener('focusin', pause(true)); root.addEventListener('focusout', pause(false));
    play?.addEventListener('click', () => { playing = !playing; paint(); start(); });
  } else if (play) { play.hidden = true; }
  paint(); start();
}

// Savat (marketplace, Ustoz 29.10): <section class="fx-cart" data-fx-cart [data-delivery="25000" data-free-from="300000"] [data-unit="söm"]>.
// Qator: <li class="fx-cart__item" data-id data-price="129000" [data-old="159000"]> + fx-number (miqdor) + [data-cart-line] + [data-cart-remove].
// Miqdor özgarsa yoki qator olib taşlansa — [data-cart-count|subtotal|discount|delivery|total] qayta hisoblanadi (minglar böş joy bilan),
// hodisa «fx-cart-change» (detail {items: [{id, qty, price}], total}); hammasi olib taşlansa — .fx-cart__empty körinadi, xulosa yaşirinadi.
// Olib taşlaşda fokus keyingi qatorning «×» tugmasiga (yoki böş holatga), [data-cart-live] — ekran öqiydigan xabar.
// Narx — faqat körsatiş uçun; haqiqiy summa serverda qayta hisoblanadi.
function cart(root) {
  const unit = root.dataset.unit || 'söm';
  // pul — butun son (söm yoki tiyin), float qöşiş yöq (0,1 + 0,2) (Oqil 29.10). Minglar böş joy bilan — Intl'ga boğlanmaydi:
  // uz-UZ ma'lumoti yöq brauzer «389,000» berardi; currency komponenti bilan bir xil yoziş (1 250 000)
  const butun = v => Math.round(Number(v) || 0);
  const fmt = n => `${String(Math.abs(butun(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}\u00a0${unit}`;
  const set = (sel, v) => { for (const el of root.querySelectorAll(sel)) el.textContent = v; };
  const live = root.querySelector('[data-cart-live]');
  const items = () => [...root.querySelectorAll('.fx-cart__item')];
  const qty = li => Math.max(0, Math.floor(Number(li.querySelector('.fx-number input, input[data-cart-qty]')?.value)) || 1);
  const hisob = () => {
    const L = items().map(li => ({ li, id: li.dataset.id || '', qty: qty(li), price: butun(li.dataset.price), old: butun(li.dataset.old) }));
    let count = 0, sub = 0, disc = 0;
    for (const x of L) {
      count += x.qty; sub += (x.old || x.price) * x.qty; if (x.old > x.price) disc += (x.old - x.price) * x.qty;
      const line = x.li.querySelector('[data-cart-line]'); if (line) line.textContent = fmt(x.price * x.qty);
    }
    const net = sub - disc, d = butun(root.dataset.delivery), free = butun(root.dataset.freeFrom);
    const del = !L.length || (free && net >= free) ? 0 : d;
    set('[data-cart-count]', String(count));
    set('[data-cart-subtotal]', fmt(sub));
    set('[data-cart-discount]', disc ? `−${fmt(disc)}` : fmt(0));
    for (const el of root.querySelectorAll('[data-cart-discount]')) el.closest('.fx-cart__row')?.toggleAttribute('hidden', !disc);
    set('[data-cart-delivery]', del ? fmt(del) : (root.dataset.freeText || 'Bepul'));
    set('[data-cart-total]', fmt(net + del));
    for (const el of root.querySelectorAll('[data-cart-left]')) { const q = free - net; el.hidden = !free || q <= 0; el.textContent = q > 0 ? `Bepul yetkaziş uçun yana ${fmt(q)}` : ''; }
    const bos = !L.length;
    for (const el of root.querySelectorAll('.fx-cart__empty')) el.hidden = !bos;
    for (const el of root.querySelectorAll('.fx-cart__sum, .fx-cart__items')) el.hidden = bos;
    root.dispatchEvent(new CustomEvent('fx-cart-change', { bubbles: true, detail: { items: L.map(({ id, qty, price }) => ({ id, qty, price })), total: net + del } }));
  };
  root.addEventListener('input', e => { if (e.target.closest('.fx-cart__item')) hisob(); });
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-cart-remove]');
    if (!b || !root.contains(b)) return;
    const li = b.closest('.fx-cart__item'), all = items(), i = all.indexOf(li);
    const nom = li.querySelector('.fx-cart__title')?.textContent.trim() || '';
    li.remove(); hisob();
    if (live) live.textContent = `Olib taşlandi: ${nom}`;
    const rest = items();
    (rest[Math.min(i, rest.length - 1)]?.querySelector('[data-cart-remove]') || root.querySelector('.fx-cart__empty a, .fx-cart__empty button, .fx-cart__empty'))?.focus?.();
  });
  hisob();
}

// Kaskad tanlov (menyu naqshi): tugma `.fx-cascader__trigger` (aria-haspopup="menu"), `.fx-cascader__popup` ichida ichma-ich `ul.fx-cascader__list[role=menu]`.
// Band — `button.fx-cascader__item[role=menuitem][data-value]`; ichki roʻyxati bor bandda aria-haspopup. ↓ ↑ band, → ichkariga, ← orqaga, Enter/Space tanlash/ochish, Esc yopadi, Home/End.
// Barg band tanlansa trigger yoʻl bilan toʻladi («Toshkent / Chilonzor»), `input[type=hidden]` ga oxirgi qiymat yoziladi. Hodisa `fx-cascader-change` (detail.path, detail.value).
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
function cascader(root) {
  const trig = root.querySelector('.fx-cascader__trigger'), pop = root.querySelector('.fx-cascader__popup'), val = root.querySelector('.fx-cascader__value'), hid = root.querySelector('input[type="hidden"]');
  if (!trig || !pop) return;
  const sep = root.dataset.separator || ' / ';
  trig.setAttribute('aria-haspopup', 'menu'); trig.setAttribute('aria-expanded', 'false'); pop.hidden = true;
  for (const ul of pop.querySelectorAll('ul')) { ul.setAttribute('role', 'menu'); ul.classList.add('fx-cascader__list'); }
  for (const li of pop.querySelectorAll('li')) { li.setAttribute('role', 'none'); const b = li.querySelector(':scope > .fx-cascader__item'); b.setAttribute('role', 'menuitem'); b.type = 'button'; b.tabIndex = -1; if (li.querySelector(':scope > ul')) { b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); } }
  const items = ul => [...ul.querySelectorAll(':scope > li > .fx-cascader__item')];
  const closeSub = li => { li.removeAttribute('data-open'); const b = li.querySelector(':scope > .fx-cascader__item'); b.setAttribute('aria-expanded', 'false'); for (const o of li.querySelectorAll('li[data-open]')) closeSub(o); };
  const openSub = li => { for (const s of li.parentElement.children) if (s !== li && s.hasAttribute('data-open')) closeSub(s); li.setAttribute('data-open', ''); li.querySelector(':scope > .fx-cascader__item').setAttribute('aria-expanded', 'true'); };
  const close = back => { pop.hidden = true; trig.setAttribute('aria-expanded', 'false'); for (const o of pop.querySelectorAll('li[data-open]')) closeSub(o); if (back) trig.focus(); };
  const open = () => { pop.hidden = false; trig.setAttribute('aria-expanded', 'true'); const sel = pop.querySelector('[aria-checked="true"]'); (items(pop.querySelector('ul'))[0]).focus(); void sel; };
  const path = b => { const out = []; for (let li = b.closest('li'); li; li = li.parentElement.closest('li')) out.unshift(li.querySelector(':scope > .fx-cascader__item')); return out; };
  const choose = b => {
    const p = path(b); for (const x of pop.querySelectorAll('[aria-checked]')) x.removeAttribute('aria-checked'); p.forEach(x => x.setAttribute('aria-checked', 'true'));
    const labels = p.map(x => x.firstChild.textContent.trim()); if (val) { val.textContent = labels.join(sep); val.removeAttribute('data-empty'); }
    if (hid) hid.value = b.dataset.value ?? labels.at(-1);
    root.dispatchEvent(new CustomEvent('fx-cascader-change', { bubbles: true, detail: { path: labels, value: b.dataset.value ?? labels.at(-1) } })); close(true);
  };
  const act = b => { const li = b.closest('li'); if (li.querySelector(':scope > ul')) { openSub(li); items(li.querySelector(':scope > ul'))[0].focus(); } else choose(b); };
  trig.addEventListener('click', () => pop.hidden ? open() : close());
  trig.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && pop.hidden) { e.preventDefault(); open(); } });
  pop.addEventListener('click', e => { const b = e.target.closest('.fx-cascader__item'); if (b) act(b); });
  pop.addEventListener('mouseover', e => { const li = e.target.closest('li'); if (li && li.querySelector(':scope > ul')) openSub(li); else if (li) for (const s of li.parentElement.children) if (s.hasAttribute('data-open')) closeSub(s); });
  pop.addEventListener('keydown', e => {
    const b = e.target.closest('.fx-cascader__item'); if (!b) return; const ul = b.closest('ul'), list = items(ul), i = list.indexOf(b), li = b.closest('li'); let used = true;
    if (e.key === 'ArrowDown') list[(i + 1) % list.length].focus(); else if (e.key === 'ArrowUp') list[(i - 1 + list.length) % list.length].focus();
    else if (e.key === 'Home') list[0].focus(); else if (e.key === 'End') list.at(-1).focus();
    else if (e.key === 'ArrowRight') { if (li.querySelector(':scope > ul')) act(b); }
    else if (e.key === 'ArrowLeft') { const par = ul.closest('li'); if (par) { closeSub(par); par.querySelector(':scope > .fx-cascader__item').focus(); } }
    else if (e.key === 'Escape') close(true); else if (e.key === 'Tab') close(); else used = false;
    if (used && e.key !== 'Tab') e.preventDefault();
  });
  fxUlanLib.tingla(root, document, 'pointerdown', e => { if (!pop.hidden && !root.contains(e.target)) close(); });
  const pre = pop.querySelector('[aria-checked="true"]:not([aria-haspopup])'); if (pre) { const p = path(pre); if (val) { val.textContent = p.map(x => x.firstChild.textContent.trim()).join(sep); val.removeAttribute('data-empty'); } }
}

// Grafik (WDS «Grafiklar», 13.10): faqat ma'lumot API'si — ichidagi <table class="fx-chart__data"> manba; chizish, oʻqlar,
// tooltip, klaviatura, «Jadval» koʻrinishi va holatlar shu yerda. Mahsulot SVG yozmaydi va HEX tanlamaydi — rol kalitini beradi.
// Ulanish: <figure class="fx-chart" data-fx-chart data-type="bar|hbar|line|spark|donut|share|gauge|heatmap" [data-roles="ink,brand"]
//   [data-stacked] [data-area="false"] [data-unit="mln soʻm"] [data-height="220"]> <figcaption>…</figcaption> <table class="fx-chart__data">…
// Kengaytma (4-toʻlqin): data-type="area" (koʻp seriyali; data-stacked — ustma-ust, data-stacked="percent" — 100 %), data-type="funnel"
//   (voronka: bosqichlar va oʻtish foizi, eng katta yoʻqotish yozuv bilan), data-ref="100:Reja; 60:Minimum" (punktir maqsad/chegara chiziqlari,
//   yorligʻi oʻng chetda), <td data-note="Aksiya boshlandi"> (bitta izoh + ingichka chiziq), data-legend="interactive" (legenda bandi — tugma,
//   aria-pressed, seriyani yashiradi), data-hidden="Seriya,…" (tashqaridan: fx-legend, fx-stat tanlovi) → «fx-chart-toggle» hodisasi.
// 5-toʻlqin: radar (4.121), scatter — <td>X</td><td>Y</td>[<td>hajm</td>] (4.118), combo — ikki panel, umumiy X, data-unit2 (4.120),
//   treemap — ≤ data-max (8) katak + «Boshqa» (4.122), waterfall — <tr data-total> jami (4.123), sankey — <th>manba</th><td>maqsad</td><td>qiymat</td>
//   (4.123), bullet — fakt, reja, zonalar (4.124); data-brush[="12"] — line/area/bar ostida mini-grafik va oraliq tanlagich (4.127) → «fx-chart-brush».
// Jadval: thead — 1-ustun toifa nomi, qolganlari seriya nomlari; tbody — <th>toifa</th><td>qiymat</td>…; nuqtaga urgʻu: <td data-role="accent">.
const NS = 'http://www.w3.org/2000/svg';
const ROLE = { 1: 'ink', 2: 'brand', 3: 'accent', r: 'risk', x: 'context', ink: 'ink', brand: 'brand', accent: 'accent', risk: 'risk', context: 'context' };
const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) if (v != null) e.setAttribute(k, v); p?.append(e); return e; };
// X yorliği öz katagiga siğmasa — «…» bilan qisqaradi (töliq nom <title>da); qöşni yorliq ustiga çiqmaydi (Fable ko'rigi 22.11)
const sigdir = (t, max) => { try { if (!t.isConnected || t.getComputedTextLength() <= max) return t; const full = t.textContent; let k = full.length; while (k > 1 && t.getComputedTextLength() > max) t.textContent = full.slice(0, --k).trimEnd() + '…'; el('title', {}, t).textContent = full; } catch {} return t; };
const num = s => { const t = String(s ?? '').replace(/[\s  ]/g, '').replace('−', '-').replace(',', '.'); const v = parseFloat(t); return Number.isFinite(v) ? v : null; };
const fmt = v => { if (v == null) return '—'; const a = Math.abs(v), s = v < 0 ? '−' : ''; const r = a >= 100 ? Math.round(a) : Math.round(a * 10) / 10; return s + String(r).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
const nice = (max) => { if (max <= 0) return 1; const e = 10 ** Math.floor(Math.log10(max / 4)); const f = max / 4 / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };

function read(root) {
  const t = root.querySelector('.fx-chart__data');
  if (!t) return { cats: [], series: [] };
  const head = [...(t.tHead?.rows[0]?.cells ?? [])].slice(1).map(c => c.textContent.trim());
  const rows = [...(t.tBodies[0]?.rows ?? [])];
  const cats = rows.map(r => r.cells[0].textContent.trim());
  const roles = (root.dataset.roles || '').split(',').map(s => ROLE[s.trim()]).filter(Boolean);
  const def = head.length === 1 ? ['brand'] : ['ink', 'brand', 'accent', 'context'];
  const series = head.map((name, j) => ({
    name, role: roles[j] || def[j % def.length],
    values: rows.map(r => { const c = r.cells[j + 1]; return c ? num(c.dataset.value ?? c.textContent) : null; }),
    roles: rows.map(r => ROLE[r.cells[j + 1]?.dataset.role] || null),
  }));
  return { cats, series, extra: rows.map(r => [...r.cells].slice(1).map(c => c.dataset)) };
}

function chart(root) {
  // qayta ulaşga qarşi (Olim/Oqil 09.11: ClientRouter'da bir nechta astro:page-load tinglovçisi toğridan-toğri chart(el) çaqirsa — ikki plot, ikki «Jadval»).
  // fx-init bilan bir xil belgi: data-fx-ready="… chart"
  const tayyor = (root.dataset.fxReady || '').split(' ');
  if (tayyor.includes('chart')) return;
  root.dataset.fxReady = [...tayyor.filter(Boolean), 'chart'].join(' ');
  const type = root.dataset.type || 'bar';
  const table = root.querySelector('.fx-chart__data');
  const head = root.querySelector('figcaption') || root;
  // «Jadval» koʻrinishi (WDS r181): grafik ↔ jadval; jadval doim ekran oʻquvchida bor
  const plot = Object.assign(document.createElement('div'), { className: 'fx-chart__plot' });
  const tip = Object.assign(document.createElement('div'), { className: 'fx-chart__tip', hidden: true });
  tip.setAttribute('role', 'status');
  plot.append(tip);
  table?.before(plot);
  table?.classList.add('fx-sr-only');
  if (table && !root.hasAttribute('data-no-table')) {
    const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-chart__toggle', textContent: 'Jadval' });
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on)); btn.textContent = on ? 'Grafik' : 'Jadval';
      table.classList.toggle('fx-sr-only', !on); plot.hidden = on; legend.hidden = on; if (brush) brush.hidden = on;
    });
    (head === root ? root : head).append(btn);
  }
  const legend = Object.assign(document.createElement('ul'), { className: 'fx-chart__legend' });
  plot.after(legend);
  // zoom / brush (4.127): mini-grafik + ikki tutqichli oraliq (role=slider) — asosiy grafik faqat tanlangan oraliqni chizadi
  const brush = root.hasAttribute('data-brush') && ['line', 'area', 'bar'].includes(type) ? document.createElement('div') : null;
  let view = null;

  let data = read(root), active = -1, first = true;
  const unit = root.dataset.unit || '';
  const H = Number(root.dataset.height) || (type === 'spark' ? 40 : 220);
  const hiddenSet = () => new Set((root.dataset.hidden || '').split(',').map(x => x.trim()).filter(Boolean));
  const refs = () => (root.dataset.ref || '').split(';').map(x => { const [v, ...l] = x.split(':'); return { v: num(v), label: l.join(':').trim() }; }).filter(r => r.v != null);
  let legFocus = -1;

  const showTip = (i, x, y, rows) => {
    if (i < 0) { tip.hidden = true; return; }
    tip.replaceChildren(...rows.map(([v, name, role]) => { const r = document.createElement('div'); r.className = 'fx-chart__tip-row'; r.dataset.role = role; r.innerHTML = '<b></b><span></span>'; r.firstChild.textContent = typeof v === 'string' ? v : fmt(v) + (unit ? ` ${unit}` : ''); r.lastChild.textContent = name; return r; }));
    tip.hidden = false;
    const pw = plot.clientWidth, tw = tip.offsetWidth;
    tip.style.left = `${Math.min(Math.max(x - tw / 2, 0), pw - tw)}px`;
    tip.style.top = `${Math.max(y - tip.offsetHeight - 8, 0)}px`;
  };
  const setActive = (svg, i, pos) => {
    active = i;
    svg.toggleAttribute('data-active', i >= 0);
    for (const m of svg.querySelectorAll('[data-i]')) m.toggleAttribute('data-on', Number(m.dataset.i) === i);
    if (i < 0) return showTip(-1);
    const { x, y, rows } = pos(i);
    showTip(i, x, y, rows);
  };
  const interact = (svg, n, pos, pick) => {
    svg.setAttribute('tabindex', '0');
    svg.addEventListener('pointermove', e => { const r = svg.getBoundingClientRect(); const i = pick(e.clientX - r.left, e.clientY - r.top); if (i !== active) setActive(svg, i, pos); });
    svg.addEventListener('pointerleave', () => setActive(svg, -1, pos));
    svg.addEventListener('blur', () => setActive(svg, -1, pos));
    svg.addEventListener('keydown', e => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k) { e.preventDefault(); setActive(svg, (active < 0 ? (k > 0 ? 0 : n - 1) : (active + k + n) % n), pos); }
      else if (e.key === 'Home') { e.preventDefault(); setActive(svg, 0, pos); }
      else if (e.key === 'End') { e.preventDefault(); setActive(svg, n - 1, pos); }
      else if (e.key === 'Escape') setActive(svg, -1, pos);
    });
  };

  function render() {
    const W = Math.max(plot.clientWidth, 120);
    for (const c of [...plot.children]) if (c !== tip) c.remove();
    legend.replaceChildren();
    if (brush) paintBrush(W);
    const dat = view ? { cats: data.cats.slice(view[0], view[1] + 1), series: data.series.map(s => ({ ...s, values: s.values.slice(view[0], view[1] + 1), roles: s.roles.slice(view[0], view[1] + 1) })), extra: data.extra?.slice(view[0], view[1] + 1) } : data;
    const { cats } = dat;
    const hid = hiddenSet(), all = dat.series;
    const NOLEG = ['scatter', 'treemap', 'waterfall', 'sankey', 'bullet'];
    let series = NOLEG.includes(type) ? all : all.filter(s => !hid.has(s.name));
    if (!series.length) series = all.slice(0, 1);
    const n = cats.length;
    if (!n || !series.length) {
      const e = Object.assign(document.createElement('p'), { className: 'fx-chart__empty', textContent: root.dataset.empty || 'Ma\'lumot yöq' });
      plot.append(e); return;
    }
    // legenda: 2+ seriyada (WDS r181)
    // interaktiv legenda (4.126): band — tugma (aria-pressed); oʻchirilgan seriya xira va chizilgan, oxirgi koʻrinadigan seriya oʻchmaydi
    const live = root.dataset.legend === 'interactive' && !['donut', 'share', 'gauge', 'heatmap', 'funnel', ...NOLEG].includes(type);
    const legSeries = live ? all : series;
    const legItems = type === 'donut' || type === 'share' ? cats.map((c, i) => [c, series[0].roles[i] || ['ink', 'brand', 'accent', 'context'][i % 4], series[0].values[i]]) : legSeries.length > 1 && type !== 'funnel' && !NOLEG.includes(type) ? legSeries.map(s => [s.name, type === 'radar' && s.role === 'accent' && !root.dataset.roles ? 'context' : s.role]) : [];
    if (live) legend.setAttribute('aria-label', 'Seriyalarni koʻrsatish'); else legend.removeAttribute('aria-label');
    legItems.forEach(([name, role, v], k) => {
      const li = document.createElement('li'); li.dataset.role = role;
      if (live) {
        const b = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-chart__legend-btn', textContent: name });
        b.setAttribute('aria-pressed', String(!hid.has(name))); li.toggleAttribute('data-off', hid.has(name));
        b.addEventListener('click', () => {
          const h = hiddenSet(), on = h.has(name);
          if (!on && all.filter(s => !h.has(s.name)).length <= 1) return;
          if (on) h.delete(name); else h.add(name);
          legFocus = k; root.dataset.hidden = [...h].join(',');
          root.dispatchEvent(new CustomEvent('fx-chart-toggle', { bubbles: true, detail: { name, hidden: !on } }));
        });
        li.append(b);
      } else li.textContent = name;
      if (v != null && (type === 'donut' || type === 'share')) { const b = document.createElement('b'); b.textContent = fmt(v); li.append(b); }
      legend.append(li);
    });
    if (legFocus >= 0) { legend.querySelectorAll('button')[legFocus]?.focus(); legFocus = -1; }

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': `${root.querySelector('figcaption')?.textContent.trim() || 'Grafik'}: ${series.map(s => `${s.name} — ${s.values.map(fmt).join(', ')}`).join('; ')}` });
    if (first) svg.classList.add('fx-chart--enter');
    plot.prepend(svg);
    const summary = i => series.map(s => [s.values[i], `${s.name} · ${cats[i]}`, s.roles[i] || s.role]);

    if (type === 'donut') {
      // ≤ 4 boʻlak (WDS); markazda jami
      const vals = series[0].values.map(v => Math.max(v ?? 0, 0)), total = vals.reduce((a, b) => a + b, 0) || 1;
      const R = Math.min(W, H) / 2 - 4, r = R * 0.62, cx = W / 2, cy = H / 2;
      let a0 = -Math.PI / 2;
      const gap = vals.length > 1 ? 0.02 : 0;
      vals.forEach((v, i) => {
        const a1 = a0 + (v / total) * Math.PI * 2;
        const s = a0 + gap, e = Math.max(a1 - gap, s + 0.001), big = e - s > Math.PI ? 1 : 0;
        const P = (rad, ang) => `${cx + rad * Math.cos(ang)} ${cy + rad * Math.sin(ang)}`;
        el('path', { d: `M${P(R, s)}A${R} ${R} 0 ${big} 1 ${P(R, e)}L${P(r, e)}A${r} ${r} 0 ${big} 0 ${P(r, s)}Z`, class: 'fx-chart__mark', 'data-role': series[0].roles[i] || ['ink', 'brand', 'accent', 'context'][i % 4], 'data-i': i }, svg);
        a0 = a1;
      });
      el('text', { x: cx, y: cy, class: 'fx-chart__total', 'dominant-baseline': 'central', 'text-anchor': 'middle' }, svg).textContent = root.dataset.center ?? fmt(total);
      const angles = []; let acc = -Math.PI / 2; vals.forEach(v => { angles.push([acc, acc + (v / total) * Math.PI * 2]); acc += (v / total) * Math.PI * 2; });
      interact(svg, n, i => { const m = (angles[i][0] + angles[i][1]) / 2; return { x: cx + R * Math.cos(m), y: cy + R * Math.sin(m), rows: [[vals[i], `${cats[i]} · ${Math.round(vals[i] / total * 100)}%`, series[0].roles[i] || ['ink', 'brand', 'accent', 'context'][i % 4]]] }; },
        (x, y) => { const d = Math.hypot(x - cx, y - cy); if (d < r || d > R) return -1; let a = Math.atan2(y - cy, x - cx); if (a < -Math.PI / 2) a += Math.PI * 2; return angles.findIndex(([s, e]) => a >= s && a < e); });
      return;
    }
    if (type === 'share') {
      // tartibli ulushlar — bitta 8 px boʻlakli chiziq (WDS r180)
      const vals = series[0].values.map(v => Math.max(v ?? 0, 0)), total = vals.reduce((a, b) => a + b, 0) || 1;
      svg.setAttribute('height', 8); svg.setAttribute('viewBox', `0 0 ${W} 8`);
      let x = 0; const gap = 2, rects = [];
      vals.forEach((v, i) => { const w = Math.max(v / total * (W - gap * (n - 1)), 0); rects.push([x, w]); el('rect', { x, y: 0, width: w, height: 8, rx: 2, class: 'fx-chart__mark', 'data-role': series[0].roles[i] || ['ink', 'brand', 'accent', 'context'][i % 4], 'data-i': i }, svg); x += w + gap; });
      interact(svg, n, i => ({ x: rects[i][0] + rects[i][1] / 2, y: 0, rows: [[vals[i], `${cats[i]} · ${Math.round(vals[i] / total * 100)}%`, series[0].roles[i] || 'ink']] }), px => rects.findIndex(([x0, w]) => px >= x0 && px <= x0 + w + gap));
      return;
    }
    if (type === 'gauge') {
      // chiziqli oʻlchagich (WDS 11.10): qiymat / maksimum (2-ustun yoki data-max), maqsad — data-target
      svg.remove(); legend.replaceChildren();
      const max = num(root.dataset.max) ?? 100, target = num(root.dataset.target);
      const box = document.createElement('div'); box.className = 'fx-chart__gauges';
      cats.forEach((c, i) => {
        const v = series[0].values[i] ?? 0, m = series[1]?.values[i] ?? max, p = Math.max(0, Math.min(100, v / m * 100));
        const g = document.createElement('div'); g.className = 'fx-chart__gauge';
        g.innerHTML = '<span class="fx-chart__gauge-name"></span><span class="fx-chart__gauge-value"></span><span class="fx-chart__gauge-bar"><i></i></span>';
        g.children[0].textContent = c; g.children[1].textContent = fmt(v) + (unit ? ` ${unit}` : '');
        g.children[2].firstChild.style.inlineSize = `${p}%`; g.children[2].firstChild.dataset.role = series[0].roles[i] || series[0].role;
        if (target != null) { const t = document.createElement('b'); t.style.insetInlineStart = `${Math.min(100, target / m * 100)}%`; t.title = `Maqsad: ${fmt(target)}`; g.children[2].append(t); }
        box.append(g);
      });
      plot.prepend(box); return;
    }
    if (type === 'heatmap') {
      // ketma-ket shkala: bitta tus, eng kichigi — kulrang (WDS r91)
      svg.remove(); legend.replaceChildren();
      const all = series.flatMap(s => s.values).filter(v => v != null), lo = Math.min(...all), hi = Math.max(...all);
      const grid = document.createElement('div'); grid.className = 'fx-chart__heat'; grid.style.setProperty('--_cols', series.length);
      grid.append(document.createElement('span'), ...series.map(s => Object.assign(document.createElement('span'), { className: 'fx-chart__heat-h fx-chart__heat-col', textContent: s.name })));
      cats.forEach((c, i) => { grid.append(Object.assign(document.createElement('span'), { className: 'fx-chart__heat-h', textContent: c })); for (const s of series) { const v = s.values[i]; const cell = document.createElement('span'); cell.className = 'fx-chart__heat-cell'; const st = v == null || hi === lo ? 0 : Math.round((v - lo) / (hi - lo) * 4); cell.dataset.step = st; cell.title = `${c} · ${s.name}: ${fmt(v)}`; cell.textContent = fmt(v); grid.append(cell); } });
      plot.prepend(grid); return;
    }

    if (type === 'funnel') {
      // voronka (4.117): kamayib boruvchi markazlashgan ustunlar, oraliqda oʻtish foizi; eng katta yoʻqotish — bitta, soʻz bilan (rang yolgʻiz emas)
      const vals = series[0].values.map(v => Math.max(v ?? 0, 0)), max = Math.max(...vals) || 1, rowH = 32, gapH = 24;
      const Hf = n * rowH + (n - 1) * gapH;
      svg.setAttribute('height', Hf); svg.setAttribute('viewBox', `0 0 ${W} ${Hf}`);
      const labW = Math.min(Math.max(...cats.map(c => c.length)) * 7 + 16, W * 0.3), valW = Math.min(Math.max(...vals.map(v => (fmt(v) + unit).length)) * 7 + 64, W * 0.3);
      const x0 = labW, pw = Math.max(W - labW - valW, 40), cx = x0 + pw / 2;
      const conv = vals.slice(1).map((v, i) => vals[i] ? v / vals[i] : 0), worst = conv.length ? conv.indexOf(Math.min(...conv)) : -1;
      vals.forEach((v, i) => {
        const y = i * (rowH + gapH), w = Math.max(v / max * pw, 4);
        el('rect', { x: cx - w / 2, y, width: w, height: rowH, rx: 4, class: 'fx-chart__mark fx-chart__bar', 'data-role': series[0].roles[i] || series[0].role, 'data-i': i, style: `transform-origin: ${cx}px 0` }, svg);
        el('text', { x: labW - 12, y: y + rowH / 2, 'text-anchor': 'end', 'dominant-baseline': 'central', class: 'fx-chart__cat' }, svg).textContent = cats[i];
        const t = el('text', { x: x0 + pw + 12, y: y + rowH / 2, 'dominant-baseline': 'central', class: 'fx-chart__fval' }, svg);
        t.textContent = fmt(v) + (unit ? ` ${unit}` : '');
        if (i) el('tspan', { class: 'fx-chart__fpct', dx: 6 }, t).textContent = `${fmt(v / (vals[0] || 1) * 100)} %`;
        if (i < n - 1) {
          const c = el('text', { x: cx, y: y + rowH + gapH / 2, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'fx-chart__conv', 'data-max': i === worst && n > 2 ? '' : null }, svg);
          c.textContent = `↓ ${fmt(conv[i] * 100)} %` + (i === worst && n > 2 ? ' · eng katta yöqotiş' : '');
        }
      });
      interact(svg, n, i => ({ x: cx, y: i * (rowH + gapH), rows: [[vals[i], `${cats[i]} · ${fmt(vals[i] / (vals[0] || 1) * 100)} %`, series[0].roles[i] || series[0].role]] }),
        (x, y) => { const i = Math.floor(y / (rowH + gapH)); return i >= 0 && i < n ? i : -1; });
      first = false; return;
    }

    // ---------- 5-toʻlqin: radar, nuqtali/pufakli, kombinatsiya, treemap, sharshara, sankey, bullet ----------
    const sizeTo = h => { svg.setAttribute('height', h); svg.setAttribute('viewBox', `0 0 ${W} ${h}`); };
    const tickW = (lo, hi, suf = '') => { const st = nice(hi - lo || Math.abs(hi) || 1); let m = 1; for (let t = Math.floor(lo / st) * st; t <= Math.ceil(hi / st) * st + st / 2; t += st) m = Math.max(m, (fmt(t) + suf).length); return m * 7 + 12; };
    // gorizontal toʻr + chap yorliqlar; [past, tepa] chegaralari yaxlitlanadi; y(v) qaytaradi
    const axisY = (lo, hi, top, bottom, left, right, suf = '') => {
      const st = nice(hi - lo || Math.abs(hi) || 1), t1 = Math.ceil(hi / st) * st, b1 = Math.floor(lo / st) * st, g = el('g', { class: 'fx-chart__grid' }, svg);
      const sy = v => bottom - ((v - b1) / ((t1 - b1) || 1)) * (bottom - top);
      for (let t = b1; t <= t1 + st / 2; t += st) { el('line', { x1: left, x2: right, y1: sy(t), y2: sy(t), 'data-zero': Math.abs(t) < st / 1e6 ? '' : null }, g); el('text', { x: left - 8, y: sy(t), 'text-anchor': 'end', 'dominant-baseline': 'central' }, g).textContent = fmt(t) + suf; }
      return sy;
    };
    const xLabels = (left, slotW, y) => { const every = Math.ceil(n / 7); cats.forEach((c, i) => { if (i % every) return; const t = el('text', { x: left + slotW * i + slotW / 2, y, 'text-anchor': 'middle', class: 'fx-chart__cat' }, svg); t.textContent = c; sigdir(t, slotW * every - 4); }); };
    const withUnit = (v, u = unit) => fmt(v) + (u ? ` ${u}` : '');
    const title = root.querySelector('figcaption')?.textContent.trim() || 'Grafik';

    if (type === 'radar') {
      // radar (4.121): koʻp mezonli profil (≥ 3 oʻq); ≤ 3 seriya; aksent chiziqqa berilmaydi — standartda kontekst
      const Hr = Number(root.dataset.height) || 300; sizeTo(Hr);
      const cx = W / 2, cy = Hr / 2, R = Math.max(Math.min(W / 2 - Math.max(...cats.map(c => c.length)) * 7 - 20, Hr / 2 - 22), 40);
      const vmax = num(root.dataset.max) ?? (() => { const m = Math.max(...series.flatMap(s => s.values).filter(v => v != null), 1), st = nice(m); return Math.ceil(m / st) * st; })();
      const ang = i => -Math.PI / 2 + (i / n) * Math.PI * 2;
      const pt = (i, v) => { const r = R * Math.min(Math.max(v ?? 0, 0) / vmax, 1.05); return [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))]; };
      const g = el('g', { class: 'fx-chart__grid' }, svg);
      for (let k = 1; k <= 4; k++) el('polygon', { points: cats.map((_, i) => pt(i, vmax * k / 4).join(',')).join(' ') }, g);
      for (const k of [2, 4]) el('text', { x: cx + 4, y: cy - R * k / 4 + 2, 'dominant-baseline': 'hanging' }, g).textContent = fmt(vmax * k / 4);
      cats.forEach((c, i) => {
        const [x, y] = pt(i, vmax), ca = Math.cos(ang(i));
        el('line', { x1: cx, y1: cy, x2: x, y2: y, class: 'fx-chart__spoke' }, g);
        el('text', { x: cx + (R + 10) * ca, y: cy + (R + 10) * Math.sin(ang(i)), 'text-anchor': Math.abs(ca) < 0.2 ? 'middle' : ca > 0 ? 'start' : 'end', 'dominant-baseline': 'central', class: 'fx-chart__cat' }, svg).textContent = c;
      });
      const rr = s => s.role === 'accent' && !root.dataset.roles ? 'context' : s.role;
      series.forEach(s => {
        const d = 'M' + cats.map((_, i) => pt(i, s.values[i]).join(' ')).join('L') + 'Z';
        el('path', { d, class: 'fx-chart__band', 'data-role': rr(s) }, svg);
        el('path', { d, class: 'fx-chart__line', 'data-role': rr(s), 'data-dash': rr(s) === 'context' && series.length > 1 ? '' : null, pathLength: 1 }, svg);
        s.values.forEach((v, i) => { const [x, y] = pt(i, v); el('circle', { cx: x, cy: y, r: 4, class: 'fx-chart__dot', 'data-role': s.roles[i] || rr(s), 'data-i': i }, svg); });
      });
      interact(svg, n, i => { const [x, y] = pt(i, Math.max(...series.map(s => s.values[i] ?? 0))); return { x, y, rows: series.map(s => [s.values[i], `${s.name} · ${cats[i]}`, rr(s)]) }; },
        (x, y) => { if (Math.hypot(x - cx, y - cy) > R + 28) return -1; let a = Math.atan2(y - cy, x - cx) + Math.PI / 2; if (a < 0) a += Math.PI * 2; return Math.round(a / (Math.PI * 2) * n) % n; });
      first = false; return;
    }

    if (type === 'scatter') {
      // nuqtali / pufakli (4.118): <th>nom</th><td>X</td><td>Y</td>[<td>hajm</td>] — sarlavhalar oʻq nomlari; urgʻu — <td data-role="accent">
      const [sx, sy, sz] = all;
      const pts = cats.map((c, i) => ({ c, x: sx?.values[i], y: sy?.values[i], z: sz?.values[i], role: all.map(s => s.roles[i]).find(Boolean) || 'ink' })).filter(p => p.x != null && p.y != null);
      if (!pts.length) { svg.remove(); plot.append(Object.assign(document.createElement('p'), { className: 'fx-chart__empty', textContent: root.dataset.empty || 'Ma\'lumot yöq' })); return; }
      const Hs = Number(root.dataset.height) || 280; sizeTo(Hs);
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y), zmax = Math.max(...pts.map(p => p.z ?? 0), 1);
      const ext = (lo, hi) => { const st = nice(hi - lo || Math.abs(hi) || 1); return [Math.floor(lo / st) * st, Math.ceil(hi / st) * st, st]; };
      const [x0, x1, xst] = ext(Math.min(...xs), Math.max(...xs)), [y0, y1] = ext(Math.min(...ys), Math.max(...ys));
      const pad = { l: tickW(y0, y1), r: sz ? 26 : 18, t: 22, b: 42 };
      const Y = axisY(y0, y1, pad.t, Hs - pad.b, pad.l, W - pad.r);
      const X = v => pad.l + (v - x0) / ((x1 - x0) || 1) * (W - pad.l - pad.r);
      for (let t = x0; t <= x1 + xst / 2; t += xst) el('text', { x: X(t), y: Hs - pad.b + 16, 'text-anchor': 'middle', class: 'fx-chart__cat' }, svg).textContent = fmt(t);
      el('text', { x: W - pad.r, y: Hs - 4, 'text-anchor': 'end', class: 'fx-chart__axis-title' }, svg).textContent = `${sx.name} →`;
      el('text', { x: 0, y: 10, class: 'fx-chart__axis-title' }, svg).textContent = `↑ ${sy.name}`;
      const rad = p => sz ? 4 + 18 * Math.sqrt(Math.max(p.z ?? 0, 0) / zmax) : 5;
      const order = [...pts].sort((a, b) => a.x - b.x);
      [...order.keys()].sort((a, b) => rad(order[b]) - rad(order[a])).forEach(k => {
        const p = order[k];
        el('circle', { cx: X(p.x), cy: Y(p.y), r: rad(p), class: 'fx-chart__mark fx-chart__pt', 'data-role': p.role, 'data-i': k }, svg);
        if (p.role !== 'ink') el('text', { x: X(p.x) + rad(p) + 6, y: Y(p.y), 'dominant-baseline': 'central', class: 'fx-chart__pt-label' }, svg).textContent = p.c;
      });
      const desc = p => `${sx.name}: ${fmt(p.x)} · ${sy.name}: ${fmt(p.y)}${sz ? ` · ${sz.name}: ${fmt(p.z)}` : ''}`;
      svg.setAttribute('aria-label', `${title}: ${order.map(p => `${p.c} — ${desc(p)}`).join('; ')}`);
      interact(svg, order.length, k => ({ x: X(order[k].x), y: Y(order[k].y) - rad(order[k]), rows: [[order[k].c, desc(order[k]), order[k].role]] }),
        (x, y) => { let best = -1, bd = 28; order.forEach((p, k) => { const d = Math.hypot(X(p.x) - x, Y(p.y) - y) - rad(p); if (d < bd) { bd = d; best = k; } }); return best; });
      first = false; return;
    }

    if (type === 'combo') {
      // kombinatsiya (4.120): WDS — ikki Y oʻqi bitta panelda yoʻq; umumiy X, yuqorida chiziq (2-seriya, data-unit2), pastda ustun (1-seriya, data-unit)
      const bS = hid.has(all[0].name) && all[1] ? null : all[0], lS = all[1] && !hid.has(all[1].name) ? all[1] : null;
      const unit2 = root.dataset.unit2 || '', suf2 = unit2 === '%' ? '%' : '';
      const Hc = Number(root.dataset.height) || 300; sizeTo(Hc);
      const top = 4, bottom = Hc - 24, gapP = 30, head = 16;
      const both = bS && lS, hTop = both ? (bottom - top - gapP) * 0.42 : bottom - top;
      const ok = s => s.values.filter(v => v != null);
      const bHi = bS ? Math.max(...ok(bS), 0) : 0, lLo = lS ? Math.min(...ok(lS)) : 0, lHi = lS ? Math.max(...ok(lS)) : 0;
      const left = Math.max(bS ? tickW(0, bHi) : 0, lS ? tickW(lLo, lHi, suf2) : 0), pw = W - left - 8, slotW = pw / n, cxs = i => left + slotW * i + slotW / 2;
      let ly = null, by = null;
      if (lS) {
        const y0p = top + head, y1p = top + hTop;
        el('text', { x: 0, y: top + 8, class: 'fx-chart__axis-title' }, svg).textContent = `${lS.name}${unit2 && !suf2 ? `, ${unit2}` : suf2 ? ', %' : ''}`;
        ly = axisY(lLo, lHi, y0p, y1p, left, W - 8, suf2);
        const pts = lS.values.map((v, i) => v == null ? null : [cxs(i), ly(v)]);
        let d = '', pen = false; for (const p of pts) { if (!p) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${p[0]} ${p[1]}`; pen = true; }
        el('path', { d, class: 'fx-chart__line', 'data-role': lS.role, pathLength: 1 }, svg);
        const last = pts.findLastIndex(Boolean);
        pts.forEach((p, i) => { if (p) el('circle', { cx: p[0], cy: p[1], r: 4, class: 'fx-chart__dot', 'data-role': lS.roles[i] || lS.role, 'data-i': i, 'data-last': i === last ? '' : null }, svg); });
      }
      if (bS) {
        const y0p = (lS ? top + hTop + gapP : top) + head;
        el('text', { x: 0, y: y0p - head + 8, class: 'fx-chart__axis-title' }, svg).textContent = `${bS.name}${unit ? `, ${unit}` : ''}`;
        by = axisY(0, bHi, y0p, bottom, left, W - 8);
        const bw = Math.max(Math.min(slotW * 0.62, 24), 4), base = by(0);
        bS.values.forEach((v, i) => {
          if (v == null) return;
          const x = cxs(i) - bw / 2, y0 = Math.min(by(v), base), y1 = Math.max(by(v), base), r = Math.min(4, bw / 2, y1 - y0);
          el('path', { d: `M${x} ${y1}V${y0 + r}Q${x} ${y0} ${x + r} ${y0}H${x + bw - r}Q${x + bw} ${y0} ${x + bw} ${y0 + r}V${y1}Z`, class: 'fx-chart__mark fx-chart__bar', 'data-role': bS.roles[i] || bS.role, 'data-i': i, style: `transform-origin: 0 ${base}px` }, svg);
        });
      }
      xLabels(left, slotW, Hc - 6);
      interact(svg, n, i => ({ x: cxs(i), y: lS && lS.values[i] != null ? ly(lS.values[i]) : by && bS.values[i] != null ? by(bS.values[i]) : top,
        rows: [bS && [withUnit(bS.values[i]), `${bS.name} · ${cats[i]}`, bS.roles[i] || bS.role], lS && [withUnit(lS.values[i], unit2), `${lS.name} · ${cats[i]}`, lS.role]].filter(Boolean) }),
        x => { const i = Math.floor((x - left) / slotW); return i >= 0 && i < n ? i : -1; });
      first = false; return;
    }

    if (type === 'treemap') {
      // treemap (4.122): ierarxik ulush — maydon = qiymat (squarified); ≤ 8 katak, qolgani «Boshqa» (kontekst)
      const Ht = Number(root.dataset.height) || 280; sizeTo(Ht);
      const lim = Math.max(Number(root.dataset.max) || 8, 2);
      let items = cats.map((c, i) => ({ c, v: Math.max(series[0].values[i] ?? 0, 0), role: series[0].roles[i] })).filter(d => d.v > 0).sort((a, b) => b.v - a.v);
      if (items.length > lim) { const rest = items.slice(lim - 1); items = [...items.slice(0, lim - 1), { c: root.dataset.other || 'Boşqa', v: rest.reduce((a, d) => a + d.v, 0), role: 'context', other: rest.length }]; }
      const total = items.reduce((a, d) => a + d.v, 0) || 1, scale = W * Ht / total, rects = [];
      const worst = (row, side) => { const s = row.reduce((a, d) => a + d.a, 0), mx = Math.max(...row.map(d => d.a)), mn = Math.min(...row.map(d => d.a)); return Math.max(side * side * mx / (s * s), (s * s) / (side * side * mn)); };
      const lay = (row, b) => { const s = row.reduce((a, d) => a + d.a, 0); if (b.w >= b.h) { const cw = s / b.h; let y = b.y; for (const d of row) { const h = d.a / cw; rects.push({ ...d, x: b.x, y, w: cw, h }); y += h; } return { x: b.x + cw, y: b.y, w: b.w - cw, h: b.h }; } const rh = s / b.w; let x = b.x; for (const d of row) { const w = d.a / rh; rects.push({ ...d, x, y: b.y, w, h: rh }); x += w; } return { x: b.x, y: b.y + rh, w: b.w, h: b.h - rh }; };
      let box = { x: 0, y: 0, w: W, h: Ht }, row = [];
      const queue = items.map(d => ({ ...d, a: d.v * scale }));
      while (queue.length) { const side = Math.min(box.w, box.h); if (!row.length || worst([...row, queue[0]], side) <= worst(row, side)) row.push(queue.shift()); else { box = lay(row, box); row = []; } }
      if (row.length) lay(row, box);
      const gp = 2, q = Math.max(1, rects.length / 4);
      rects.forEach((r, k) => {
        const role = r.role || (r.other ? 'context' : 'ink'), step = r.role || r.other ? 0 : Math.min(3, Math.floor(k / q));
        el('rect', { x: r.x + gp / 2, y: r.y + gp / 2, width: Math.max(r.w - gp, 0), height: Math.max(r.h - gp, 0), rx: 4, class: 'fx-chart__mark fx-chart__tile', 'data-role': role, 'data-step': step, 'data-i': k }, svg);
        if (r.w > 64 && r.h > 30) {
          const dark = ['ink', 'brand', 'risk'].includes(role) && step <= 1 ? 'dark' : null, maxc = Math.floor((r.w - 16) / 7);
          el('text', { x: r.x + 10, y: r.y + 20, class: 'fx-chart__tile-label', 'data-on': dark }, svg).textContent = r.c.length > maxc ? r.c.slice(0, Math.max(maxc - 1, 1)) + '…' : r.c;
          if (r.h > 50) el('text', { x: r.x + 10, y: r.y + 38, class: 'fx-chart__tile-label fx-chart__tile-sub', 'data-on': dark }, svg).textContent = `${fmt(r.v / total * 100)} %`;
        }
      });
      svg.setAttribute('aria-label', `${title}: ${rects.map(r => `${r.c} — ${withUnit(r.v)} (${fmt(r.v / total * 100)} %)`).join('; ')}`);
      interact(svg, rects.length, k => ({ x: rects[k].x + rects[k].w / 2, y: rects[k].y + 6, rows: [[rects[k].v, `${rects[k].c} · ${fmt(rects[k].v / total * 100)} %${rects[k].other ? ` · ${rects[k].other} ta` : ''}`, rects[k].role || (rects[k].other ? 'context' : 'ink')]] }),
        (x, y) => rects.findIndex(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h));
      first = false; return;
    }

    if (type === 'waterfall') {
      // sharshara (4.123): 1-qator — boshlangʻich, keyingilari oʻzgarish (+/−), <tr data-total> — oraliq yoki yakuniy jami (qiymati boʻsh boʻlsa hisoblanadi).
      // Jami — siyoh, oʻsish — brend, kamayish — kontekst; ma'no belgida (+ / −) va yorliqda, rang yolgʻiz emas.
      const trs = [...(table?.tBodies[0]?.rows ?? [])];
      let run = 0;
      const bars = cats.map((c, i) => {
        const v = series[0].values[i];
        if (i === 0 || trs[i]?.hasAttribute('data-total')) { const val = v ?? run; run = val; return { c, a: 0, b: val, v: val, total: true }; }
        const a = run; run += v ?? 0; return { c, a, b: run, v: v ?? 0 };
      });
      const lo = Math.min(0, ...bars.flatMap(b => [b.a, b.b])), hi = Math.max(...bars.flatMap(b => [b.a, b.b]));
      const pad = { l: tickW(lo, hi), r: 8, t: 22, b: 24 }, slotW = (W - pad.l - pad.r) / n;
      const Y = axisY(lo, hi, pad.t, H - pad.b, pad.l, W - pad.r), bw = Math.max(Math.min(slotW * 0.62, 28), 4);
      const roleOf = (b, i) => series[0].roles[i] || (b.total ? 'ink' : b.v >= 0 ? 'brand' : 'context');
      bars.forEach((b, i) => {
        const x = pad.l + slotW * i + (slotW - bw) / 2, y0 = Math.min(Y(b.a), Y(b.b)), y1 = Math.max(Y(b.a), Y(b.b));
        el('rect', { x, y: y0, width: bw, height: Math.max(y1 - y0, 1), rx: 2, class: 'fx-chart__mark fx-chart__bar', 'data-role': roleOf(b, i), 'data-i': i, style: `transform-origin: 0 ${Y(b.total ? 0 : b.a)}px` }, svg);
        if (i < n - 1) el('line', { x1: x + bw, x2: x + slotW, y1: Y(b.b), y2: Y(b.b), class: 'fx-chart__conn' }, svg);
        el('text', { x: x + bw / 2, y: y0 - 6, 'text-anchor': 'middle', class: b.total ? 'fx-chart__fval' : 'fx-chart__wval' }, svg).textContent = b.total ? fmt(b.v) : (b.v >= 0 ? '+' : '−') + fmt(Math.abs(b.v));
      });
      xLabels(pad.l, slotW, H - 6);
      interact(svg, n, i => ({ x: pad.l + slotW * i + slotW / 2, y: Math.min(Y(bars[i].a), Y(bars[i].b)), rows: [[bars[i].total ? withUnit(bars[i].v) : (bars[i].v >= 0 ? '+' : '−') + withUnit(Math.abs(bars[i].v)), `${cats[i]} · ${bars[i].total ? 'jami' : bars[i].v >= 0 ? 'ösiş' : 'kamayish'}`, roleOf(bars[i], i)]] }),
        x => { const i = Math.floor((x - pad.l) / slotW); return i >= 0 && i < n ? i : -1; });
      first = false; return;
    }

    if (type === 'sankey') {
      // sankey (4.123): <th>manba</th><td>maqsad</td><td>qiymat</td> — tugunlar ustunlarda (eng uzun yoʻl boʻyicha), oqim eni = qiymat
      const flows = [...(table?.tBodies[0]?.rows ?? [])].map(r => ({ s: r.cells[0]?.textContent.trim(), t: r.cells[1]?.textContent.trim(), v: Math.max(num(r.cells[2]?.dataset.value ?? r.cells[2]?.textContent) ?? 0, 0), role: ROLE[r.cells[2]?.dataset.role || r.cells[1]?.dataset.role] || null })).filter(f => f.s && f.t && f.v > 0 && f.s !== f.t);
      const names = [...new Set(flows.flatMap(f => [f.s, f.t]))];
      const N = Object.fromEntries(names.map(nm => [nm, { nm, in: 0, out: 0, depth: 0, ins: [], outs: [] }]));
      for (const f of flows) { N[f.s].out += f.v; N[f.t].in += f.v; N[f.s].outs.push(f); N[f.t].ins.push(f); }
      for (let k = 0; k < names.length; k++) for (const f of flows) N[f.t].depth = Math.min(Math.max(N[f.t].depth, N[f.s].depth + 1), names.length);
      const D = Math.max(...names.map(nm => N[nm].depth), 1);
      for (const nm of names) if (!N[nm].outs.length) N[nm].depth = D;
      const Hs = Number(root.dataset.height) || 300; sizeTo(Hs);
      const nw = 12, gapN = 14, val = d => Math.max(d.in, d.out);
      const cols = Array.from({ length: D + 1 }, (_, d) => names.filter(nm => N[nm].depth === d).map(nm => N[nm]));
      const k = Math.min(...cols.filter(c => c.length).map(c => (Hs - 8 - gapN * (c.length - 1)) / (c.reduce((a, d) => a + val(d), 0) || 1)));
      cols.forEach((c, d) => { let y = (Hs - (c.reduce((a, nd) => a + val(nd) * k, 0) + gapN * (c.length - 1))) / 2; for (const nd of c) { nd.x = d * (W - nw) / D; nd.y = y; nd.h = val(nd) * k; nd.oy = nd.iy = y; y += nd.h + gapN; } });
      for (const nm of names) { N[nm].outs.sort((a, b) => N[a.t].y - N[b.t].y); N[nm].ins.sort((a, b) => N[a.s].y - N[b.s].y); }
      for (const nm of names) { for (const f of N[nm].outs) { f.y0 = N[nm].oy; N[nm].oy += f.v * k; } for (const f of N[nm].ins) { f.y1 = N[nm].iy; N[nm].iy += f.v * k; } }
      flows.forEach((f, j) => {
        const x0 = N[f.s].x + nw, x1 = N[f.t].x, h = f.v * k, mx = (x0 + x1) / 2;
        el('path', { d: `M${x0} ${f.y0}C${mx} ${f.y0} ${mx} ${f.y1} ${x1} ${f.y1}L${x1} ${f.y1 + h}C${mx} ${f.y1 + h} ${mx} ${f.y0 + h} ${x0} ${f.y0 + h}Z`, class: 'fx-chart__link', 'data-role': f.role || 'context', 'data-i': j }, svg);
      });
      for (const nm of names) {
        const nd = N[nm], end = nd.depth === D;
        el('rect', { x: nd.x, y: nd.y, width: nw, height: Math.max(nd.h, 1), rx: 2, class: 'fx-chart__node', 'data-role': 'ink' }, svg);
        const t = el('text', { x: end ? nd.x - 6 : nd.x + nw + 6, y: nd.y + nd.h / 2, 'text-anchor': end ? 'end' : 'start', 'dominant-baseline': 'central', class: 'fx-chart__node-label' }, svg);
        t.textContent = nm; el('tspan', { class: 'fx-chart__fpct', dx: 6 }, t).textContent = fmt(val(nd));
      }
      svg.setAttribute('aria-label', `${title}: ${flows.map(f => `${f.s} → ${f.t}: ${withUnit(f.v)}`).join('; ')}`);
      interact(svg, flows.length, j => { const f = flows[j]; return { x: (N[f.s].x + nw + N[f.t].x) / 2, y: (f.y0 + f.y1) / 2, rows: [[withUnit(f.v), `${f.s} → ${f.t} · ${fmt(f.v / (N[f.s].out || 1) * 100)} %`, f.role || 'context']] }; },
        (x, y) => { let best = -1, bh = Infinity; flows.forEach((f, j) => { const x0 = N[f.s].x + nw, x1 = N[f.t].x; if (x < x0 || x > x1) return; const s = (x - x0) / ((x1 - x0) || 1), yy = f.y0 + (f.y1 - f.y0) * (3 * s * s - 2 * s * s * s), h = f.v * k; if (y >= yy - 2 && y <= yy + h + 2 && h < bh) { bh = h; best = j; } }); return best; });
      first = false; return;
    }

    if (type === 'bullet') {
      // bullet (4.124): har qator — bitta koʻrsatkich: 1-ustun fakt, 2-ustun reja (maqsad tayoqchasi), 3+ ustunlar — zonalar yuqori chegarasi
      // (oʻsish tartibida, oxirgisi — shkala oxiri). Zonalar kulrang tonlarda, fakt — ingichka siyoh ustun; har qatorning oʻz shkalasi.
      const [sf, st, ...zs] = all, rowH = 30, gapB = 26, Hb = n * rowH + (n - 1) * gapB + 4; sizeTo(Hb);
      const labW = Math.min(Math.max(...cats.map(c => c.length)) * 7 + 14, W * 0.3);
      const valTxt = i => `${withUnit(sf.values[i])}${st?.values[i] != null ? ` / ${fmt(st.values[i])}` : ''}`;
      const valW = Math.max(...cats.map((_, i) => valTxt(i).length)) * 7 + 16, x0 = labW, pw = Math.max(W - labW - valW, 40);
      cats.forEach((c, i) => {
        const y = 2 + i * (rowH + gapB), f = sf.values[i] ?? 0, t = st?.values[i];
        const zones = zs.map(s => s.values[i]).filter(v => v != null && v > 0).sort((a, b) => a - b);
        const max = zones.length ? zones.at(-1) : (() => { const m = Math.max(f, t ?? 0) * 1.1 || 1, s = nice(m); return Math.ceil(m / s) * s; })();
        const X = v => x0 + Math.min(Math.max(v, 0) / max, 1) * pw;
        let prev = 0; (zones.length ? zones : [max]).forEach((z, k) => { el('rect', { x: X(prev), y, width: Math.max(X(z) - X(prev), 0), height: rowH, class: 'fx-chart__zone', 'data-step': zones.length ? Math.min(k + (3 - zones.length), 2) : 2 }, svg); prev = z; });
        el('rect', { x: x0, y: y + rowH / 3, width: Math.max(X(f) - x0, 1), height: rowH / 3, rx: 1, class: 'fx-chart__mark fx-chart__bar', 'data-role': sf.roles[i] || 'ink', 'data-i': i, style: `transform-origin: ${x0}px 0` }, svg);
        if (t != null) el('line', { x1: X(t), x2: X(t), y1: y + rowH * 0.15, y2: y + rowH * 0.85, class: 'fx-chart__target' }, svg);
        el('text', { x: labW - 12, y: y + rowH / 2, 'text-anchor': 'end', 'dominant-baseline': 'central', class: 'fx-chart__cat' }, svg).textContent = c;
        const tv = el('text', { x: x0 + pw + 12, y: y + rowH / 2, 'dominant-baseline': 'central', class: 'fx-chart__fval' }, svg);
        tv.textContent = withUnit(f); if (t != null) el('tspan', { class: 'fx-chart__fpct', dx: 4 }, tv).textContent = `/ ${fmt(t)}`;
      });
      interact(svg, n, i => ({ x: x0 + pw / 2, y: 2 + i * (rowH + gapB), rows: [[sf.values[i], `${cats[i]} · ${sf.name}`, sf.roles[i] || 'ink'], ...(st?.values[i] != null ? [[st.values[i], `${st.name} · ${fmt((sf.values[i] ?? 0) / (st.values[i] || 1) * 100)} % bajarildi`, 'context']] : [])] }),
        (x, y) => { const i = Math.floor((y - 2 + gapB / 2) / (rowH + gapB)); return i >= 0 && i < n ? i : -1; });
      first = false; return;
    }

    // ---------- oʻqli grafiklar: bar, hbar, line, area, spark ----------
    const area = type === 'area';
    const stacked = root.hasAttribute('data-stacked') && (type === 'bar' || area);
    const percent = stacked && root.dataset.stacked === 'percent';
    const spark = type === 'spark', horiz = type === 'hbar';
    const raw = series;
    if (percent) series = series.map(s => ({ ...s, raw: s.values, values: s.values.map((v, i) => { const t = raw.reduce((a, r) => a + Math.max(r.values[i] ?? 0, 0), 0); return v == null ? null : (t ? Math.max(v, 0) / t * 100 : 0); }) }));
    const pu = percent ? '%' : unit;
    const vals = series.flatMap(s => s.values).filter(v => v != null);
    const sums = cats.map((_, i) => series.reduce((a, s) => a + Math.max(s.values[i] ?? 0, 0), 0));
    const rf = spark ? [] : refs();
    let hi = stacked ? Math.max(...sums) : Math.max(...vals), lo = Math.min(0, ...vals);
    for (const r of rf) { hi = Math.max(hi, r.v); lo = Math.min(lo, r.v); }
    if (percent) hi = 100;
    if (spark) { lo = Math.min(...vals); }
    const step = nice(hi - lo), top = spark ? hi : Math.ceil(hi / step) * step, bot = spark ? lo : Math.floor(lo / step) * step;
    const ticks = []; if (!spark) for (let t = bot; t <= top + step / 2; t += step) ticks.push(t);
    const labW = spark ? 0 : horiz ? Math.min(Math.max(...cats.map(c => c.length)) * 7 + 12, W * 0.35) : Math.max(...ticks.map(t => fmt(t).length)) * 7 + 10;
    const refW = rf.length && !horiz ? Math.max(...rf.map(r => (r.label || fmt(r.v)).length)) * 6.5 + 12 : 0;
    const pad = spark ? { l: 2, r: 4, t: 4, b: 4 } : { l: labW, r: 8 + refW, t: horiz && rf.length ? 24 : 10, b: horiz ? 20 : 24 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const vy = v => pad.t + ph - ((v - bot) / ((top - bot) || 1)) * ph;
    const vx = v => pad.l + ((v - bot) / ((top - bot) || 1)) * pw;
    const gGrid = el('g', { class: 'fx-chart__grid' }, svg);
    for (const t of ticks) {
      if (horiz) { el('line', { x1: vx(t), x2: vx(t), y1: pad.t, y2: pad.t + ph }, gGrid); el('text', { x: vx(t), y: H - 4, 'text-anchor': 'middle' }, gGrid).textContent = fmt(t); }
      else { el('line', { x1: pad.l, x2: W - pad.r, y1: vy(t), y2: vy(t), 'data-zero': t === 0 ? '' : null }, gGrid); el('text', { x: pad.l - 8, y: vy(t), 'text-anchor': 'end', 'dominant-baseline': 'central' }, gGrid).textContent = fmt(t) + (percent ? '%' : ''); }
    }
    const summaryAx = i => series.map(s => percent ? [s.raw[i], `${s.name} · ${cats[i]} · ${fmt(s.values[i])} %`, s.roles[i] || s.role] : [s.values[i], `${s.name} · ${cats[i]}`, s.roles[i] || s.role]);
    const slot = (horiz ? ph : pw) / n;
    const every = horiz ? 1 : Math.ceil(n / 7); // x yorliqlari ≤ 7 (WDS r181)
    if (!spark) cats.forEach((c, i) => { if (i % every) return; const p = slot * i + slot / 2; el('text', horiz ? { x: pad.l - 8, y: pad.t + p, 'text-anchor': 'end', 'dominant-baseline': 'central', class: 'fx-chart__cat' } : { x: pad.l + p, y: H - 6, 'text-anchor': 'middle', class: 'fx-chart__cat' }, svg).textContent = c; if (!horiz) sigdir(svg.lastChild, slot * every - 4); });

    let tops = null;
    if (type === 'bar' || horiz) {
      // ustun: slotning ~62 %, eni 8–24 px, yoy faqat ma'lumot uchida (WDS r181)
      const group = Math.min(slot * 0.62, stacked ? 24 : 24 * series.length);
      const bw = Math.max(Math.min(stacked ? group : group / series.length, 24), 4);
      const base = horiz ? vx(Math.max(bot, 0)) : vy(Math.max(bot, 0));
      cats.forEach((_, i) => {
        let accPos = 0, accNeg = 0;
        series.forEach((s, j) => {
          const v = s.values[i]; if (v == null) return;
          const start = stacked ? (v >= 0 ? accPos : accNeg) : 0, end = start + v;
          if (stacked) { if (v >= 0) accPos = end; else accNeg = end; }
          const off = slot * i + (slot - (stacked ? bw : bw * series.length)) / 2 + (stacked ? 0 : j * bw);
          const a = horiz ? vx(start) : vy(start), b = horiz ? vx(end) : vy(end);
          const len = Math.abs(b - a), r = Math.min(4, bw / 2, len);
          const isTop = !stacked || j === series.length - 1 || series.slice(j + 1).every(t => (t.values[i] ?? 0) === 0);
          let d;
          if (horiz) { const y = pad.t + off, x0 = Math.min(a, b), x1 = Math.max(a, b); d = isTop && v >= 0 ? `M${x0} ${y}H${x1 - r}Q${x1} ${y} ${x1} ${y + r}V${y + bw - r}Q${x1} ${y + bw} ${x1 - r} ${y + bw}H${x0}Z` : `M${x0} ${y}H${x1}V${y + bw}H${x0}Z`; }
          else { const x = pad.l + off, y0 = Math.min(a, b), y1 = Math.max(a, b); d = isTop && v >= 0 ? `M${x} ${y1}V${y0 + r}Q${x} ${y0} ${x + r} ${y0}H${x + bw - r}Q${x + bw} ${y0} ${x + bw} ${y0 + r}V${y1}Z` : `M${x} ${y0}H${x + bw}V${y1}H${x}Z`; }
          el('path', { d, class: 'fx-chart__mark fx-chart__bar', 'data-role': s.roles[i] || s.role, 'data-i': i, style: `transform-origin: ${horiz ? `${base}px 0` : `0 ${base}px`}` }, svg);
        });
      });
      interact(svg, n, i => ({ x: horiz ? vx(stacked ? sums[i] : Math.max(...series.map(s => s.values[i] ?? 0))) : pad.l + slot * i + slot / 2, y: horiz ? pad.t + slot * i : vy(stacked ? sums[i] : Math.max(...series.map(s => s.values[i] ?? 0))), rows: summaryAx(i) }),
        (x, y) => { const p = horiz ? y - pad.t : x - pad.l; const i = Math.floor(p / slot); return i >= 0 && i < n ? i : -1; });
    } else {
      // chiziq: 2 px; yakka seriyada maydon (tepadan pastga soʻnuvchi), oxirgi nuqta 8 px + fon halqasi
      const px = i => pad.l + (n === 1 ? pw / 2 : (pw / (n - 1)) * i);
      const single = !area && series.length === 1 && root.dataset.area !== 'false';
      // maydon (4.119): har seriya — yumshoq toʻldirish; ustma-ust boʻlsa pastki chegara oldingi seriyaning ustki chizigʻi (birinchisi — pastda)
      const acc = cats.map(() => 0);
      tops = series.map(s => s.values.map((v, i) => { if (v == null) return null; if (!stacked) return v; acc[i] += Math.max(v, 0); return acc[i]; }));
      if (area) series.forEach((s, j) => {
        const up = tops[j].map((v, i) => [px(i), vy(v ?? (stacked ? (j ? tops[j - 1][i] ?? 0 : 0) : 0))]);
        const down = cats.map((_, i) => [px(i), stacked && j ? vy(tops[j - 1][i] ?? 0) : vy(Math.max(bot, 0))]).reverse();
        el('path', { d: 'M' + [...up, ...down].map(p => p.join(' ')).join('L') + 'Z', class: 'fx-chart__band', 'data-role': s.role, 'data-stacked': stacked ? '' : null }, svg);
      });
      series.forEach((s, j) => {
        const pts = tops[j].map((v, i) => v == null ? null : [px(i), vy(v)]);
        let d = '', pen = false;
        for (const p of pts) { if (!p) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${p[0]} ${p[1]}`; pen = true; }
        if (single) {
          const id = `fx-g${Math.random().toString(36).slice(2, 8)}`;
          const g = el('linearGradient', { id, x1: 0, x2: 0, y1: 0, y2: 1 }, el('defs', {}, svg));
          el('stop', { offset: '0', class: 'fx-chart__stop', 'data-role': s.role, 'stop-opacity': spark ? 0.22 : 0.3 }, g);
          el('stop', { offset: '1', class: 'fx-chart__stop', 'data-role': s.role, 'stop-opacity': 0 }, g);
          const ok = pts.filter(Boolean);
          if (ok.length > 1) el('path', { d: `${d}L${ok.at(-1)[0]} ${pad.t + ph}L${ok[0][0]} ${pad.t + ph}Z`, fill: `url(#${id})`, class: 'fx-chart__area' }, svg);
        }
        el('path', { d, class: 'fx-chart__line', 'data-role': s.role, 'data-dash': j > 0 && s.role === 'context' ? '' : null, pathLength: 1 }, svg);
        const last = pts.findLastIndex(Boolean);
        pts.forEach((p, i) => { if (p) el('circle', { cx: p[0], cy: p[1], r: 4, class: 'fx-chart__dot', 'data-role': s.roles[i] || s.role, 'data-i': i, 'data-last': i === last ? '' : null }, svg); });
      });
      if (!spark) interact(svg, n, i => ({ x: px(i), y: Math.min(...tops.map(t => t[i] == null ? H : vy(t[i]))), rows: summaryAx(i) }),
        x => { const i = n === 1 ? 0 : Math.round((x - pad.l) / (pw / (n - 1))); return i >= 0 && i < n ? i : -1; });
    }
    // maqsad / chegara chiziqlari (4.125): faqat shular punktir; yorliq oʻng chetda (plot ustida emas)
    for (const r of rf) {
      const g = el('g', { class: 'fx-chart__ref' }, svg);
      if (horiz) { el('line', { x1: vx(r.v), x2: vx(r.v), y1: pad.t - 4, y2: pad.t + ph }, g); el('text', { x: vx(r.v), y: pad.t - 10, 'text-anchor': 'middle', class: 'fx-chart__ref-label' }, g).textContent = r.label || fmt(r.v); }
      else { el('line', { x1: pad.l, x2: W - pad.r + 4, y1: vy(r.v), y2: vy(r.v) }, g); el('text', { x: W - pad.r + 8, y: vy(r.v), 'dominant-baseline': 'central', class: 'fx-chart__ref-label' }, g).textContent = r.label || fmt(r.v); }
      el('title', {}, g).textContent = `${r.label || 'Çegara'}: ${fmt(r.v)}${unit ? ` ${unit}` : ''}`;
    }
    // izoh (4.125): birinchi data-note — bitta callout, nuqtaga ingichka chiziq
    if (!spark && !horiz) {
      let ni = -1, nj = -1, na = -1;
      (dat.extra || []).some((row, i) => row.some((d, j) => { if (d.note && !hid.has(all[j]?.name)) { ni = i; na = j; nj = series.findIndex(x => x.name === all[j].name); return true; } return false; }));
      if (ni >= 0 && nj >= 0) {
        const lineLike = type !== 'bar';
        const x = lineLike ? pad.l + (n === 1 ? pw / 2 : (pw / (n - 1)) * ni) : pad.l + slot * ni + slot / 2;
        const v = lineLike ? tops?.[nj]?.[ni] : (stacked ? sums[ni] : series[nj].values[ni]);
        if (v != null) {
          const yv = vy(v), ty = Math.max(pad.t + 4, yv - 36), anchor = x > pad.l + pw * 0.65 ? 'end' : x < pad.l + pw * 0.2 ? 'start' : 'middle';
          const g = el('g', { class: 'fx-chart__notes' }, svg);
          el('line', { x1: x, x2: x, y1: ty + 6, y2: yv - 6, class: 'fx-chart__lead' }, g);
          el('text', { x: anchor === 'end' ? x + 4 : anchor === 'start' ? x - 4 : x, y: ty, 'text-anchor': anchor, class: 'fx-chart__note' }, g).textContent = dat.extra[ni][na].note;
        }
      }
    }
    first = false;
  }

  function paintBrush(W) {
    const nAll = data.cats.length, s = data.series.find(x => !hiddenSet().has(x.name)) || data.series[0];
    if (view && (view[1] > nAll - 1 || view[0] >= view[1])) view = null;
    const [a, b] = view || [0, Math.max(nAll - 1, 0)], pc = i => nAll > 1 ? i / (nAll - 1) * 100 : 0;
    brush.style.setProperty('--_a', `${pc(a)}%`); brush.style.setProperty('--_b', `${pc(b)}%`);
    brush.querySelectorAll('.fx-chart__brush-handle').forEach((h, k) => { const v = k ? b : a; h.setAttribute('aria-valuemin', '0'); h.setAttribute('aria-valuemax', String(nAll - 1)); h.setAttribute('aria-valuenow', String(v)); h.setAttribute('aria-valuetext', data.cats[v] ?? ''); });
    const mini = brush.firstElementChild, Hm = 40; mini.replaceChildren(); mini.setAttribute('viewBox', `0 0 ${W} ${Hm}`);
    const vals = s?.values ?? [], ok = vals.filter(v => v != null); if (ok.length < 2) return;
    const lo = Math.min(0, ...ok), hi = Math.max(...ok), X = i => pc(i) / 100 * W, Y = v => Hm - 3 - ((v - lo) / ((hi - lo) || 1)) * (Hm - 8);
    const d = vals.map((v, i) => v == null ? '' : `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join('');
    el('path', { d: `${d}L${W} ${Hm}L0 ${Hm}Z`, class: 'fx-chart__brush-area' }, mini);
    el('path', { d, class: 'fx-chart__brush-line' }, mini);
  }
  if (brush) {
    brush.className = 'fx-chart__brush';
    brush.innerHTML = '<svg class="fx-chart__brush-mini" aria-hidden="true" preserveAspectRatio="none"></svg><span class="fx-chart__brush-win"></span><span class="fx-chart__brush-handle" data-edge="0" role="slider" tabindex="0" aria-label="Oraliq boşi"></span><span class="fx-chart__brush-handle" data-edge="1" role="slider" tabindex="0" aria-label="Oraliq oxiri"></span>';
    plot.after(brush);
    const nAll = () => data.cats.length;
    const k0 = Number(root.dataset.brush); if (k0 > 1 && k0 < nAll()) view = [nAll() - k0, nAll() - 1];
    const setView = (a, b) => {
      const n = nAll(); a = Math.max(0, Math.min(a, n - 2)); b = Math.max(a + 1, Math.min(b, n - 1));
      const nv = a === 0 && b === n - 1 ? null : [a, b];
      if (String(nv) === String(view)) return;
      view = nv; cancelAnimationFrame(raf); render();
      root.dispatchEvent(new CustomEvent('fx-chart-brush', { bubbles: true, detail: { from: data.cats[a], to: data.cats[b], start: a, end: b } }));
    };
    const cur = () => view || [0, nAll() - 1];
    const idx = x => { const r = brush.getBoundingClientRect(); return Math.round(Math.max(0, Math.min(1, (x - r.left) / (r.width || 1))) * (nAll() - 1)); };
    let drag = null;
    brush.addEventListener('pointerdown', e => {
      const h = e.target.closest('.fx-chart__brush-handle'), [a, b] = cur(), i = idx(e.clientX);
      drag = h ? { edge: +h.dataset.edge } : e.target.closest('.fx-chart__brush-win') ? { move: i - a, w: b - a } : null;
      if (!drag) { const w = b - a; setView(i - Math.floor(w / 2), i - Math.floor(w / 2) + w); drag = { move: Math.floor(w / 2), w }; }
      brush.setPointerCapture(e.pointerId); e.preventDefault();
    });
    brush.addEventListener('pointermove', e => {
      if (!drag) return; const i = idx(e.clientX), [a, b] = cur();
      if (drag.edge === 0) setView(Math.min(i, b - 1), b); else if (drag.edge === 1) setView(a, Math.max(i, a + 1)); else setView(i - drag.move, i - drag.move + drag.w);
    });
    const stop = () => { drag = null; };
    brush.addEventListener('pointerup', stop); brush.addEventListener('pointercancel', stop);
    brush.addEventListener('keydown', e => {
      const h = e.target.closest('.fx-chart__brush-handle'); if (!h) return;
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key], [a, b] = cur(), edge = +h.dataset.edge;
      let v = edge ? b : a;
      if (step) v += step; else if (e.key === 'Home') v = edge ? a + 1 : 0; else if (e.key === 'End') v = edge ? nAll() - 1 : b - 1; else return;
      e.preventDefault(); edge ? setView(a, Math.max(v, a + 1)) : setView(Math.min(v, b - 1), b);
    });
  }

  let raf = 0;
  const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); };
  new ResizeObserver(schedule).observe(plot);
  // jadval oʻzgarsa (ma'lumot yangilandi) — qayta chiziladi
  if (table) new MutationObserver(() => { data = read(root); schedule(); }).observe(table, { subtree: true, childList: true, characterData: true, attributes: true });
  // seriya yashirish/qaytarish — darhol (rAF fon varaqda kechikadi, fokus tugmada qolishi kerak)
  new MutationObserver(() => { cancelAnimationFrame(raf); render(); }).observe(root, { attributes: true, attributeFilter: ['data-hidden', 'data-ref', 'data-stacked'] });
  render();
}

// «Hammasini belgilash» guruhi: input[data-all] boshliq — bandlar holatini yigʻadi (hammasi / qisman / hech biri).
// Boshliq bosilsa: hammasi belgilanadi yoki (hammasi belgilangan boʻlsa) hammasi yechiladi. Oʻchiq (disabled) bandlarga tegilmaydi.
// Ulanish: <div class="fx-checkgroup" role="group" aria-labelledby="…" data-fx-checkall> <label class="fx-check"><input type="checkbox" data-all>…</label>
//   <div class="fx-checkgroup__items"> <label class="fx-check"><input type="checkbox">…</label> … </div> [<span data-all-count aria-live="polite">]
function checkall(root) {
  const all = root.querySelector('input[data-all]');
  if (!all) return;
  const items = () => [...root.querySelectorAll('input[type="checkbox"]:not([data-all])')].filter(i => i.closest('[data-fx-checkall]') === root);
  const cnt = root.querySelector('[data-all-count]');
  let uid = 0;
  const ensureIds = () => items().forEach(i => { if (!i.id) i.id = `fx-ca-${Math.random().toString(36).slice(2, 8)}-${uid++}`; });
  const sync = () => {
    const its = items(), on = its.filter(i => i.checked).length, usable = its.filter(i => !i.disabled);
    all.checked = its.length > 0 && on === its.length;
    all.indeterminate = on > 0 && on < its.length;
    all.disabled = !usable.length;
    if (cnt) cnt.textContent = `${on} / ${its.length} tanlandi`;
  };
  ensureIds();
  all.setAttribute('aria-controls', items().map(i => i.id).join(' '));
  all.addEventListener('change', () => {
    const want = all.checked;
    for (const i of items()) if (!i.disabled && i.checked !== want) { i.checked = want; i.dispatchEvent(new Event('change', { bubbles: true })); }
    sync();
  });
  root.addEventListener('change', e => { if (e.target !== all && e.target.matches?.('input[type="checkbox"]')) sync(); });
  sync();
}

// Boshlash roʻyxati xulqi: qadam belgisi (button role="checkbox") bosilsa qadam bajarildi/bajarilmadi boʻladi; birinchi bajarilmagan
// qadam "current" (kengayadi), jarayon chizigʻi va «N / M» yangilanadi; hammasi tugasa data-complete (tabrik matni koʻrinadi).
// [data-checklist="dismiss"] — roʻyxatni yashiradi (localStorage'da eslab qoladi, data-fx-checklist-key bilan). Qadamdagi amal tugmasi
// [data-checklist="done"] bosilsa ham qadam bajariladi. Hodisalar: fx-checklist-change {done, total, id}, fx-checklist-dismiss.
// Ulanish: <section class="fx-checklist" data-fx-checklist data-fx-checklist-key="boshlash">.
function checklist(root) {
  const items = () => [...root.querySelectorAll('.fx-checklist__item')];
  const key = root.dataset.fxChecklistKey && 'fx-checklist:' + root.dataset.fxChecklistKey;
  try { if (key && localStorage.getItem(key + ':dismissed')) root.hidden = true; } catch {}
  const render = changed => {
    const list = items(), done = list.filter(i => i.dataset.state === 'done').length, cur = list.find(i => i.dataset.state !== 'done');
    for (const i of list) {
      const isDone = i.dataset.state === 'done';
      i.dataset.state = isDone ? 'done' : (i === cur ? 'current' : 'todo');
      i.querySelector('.fx-checklist__box')?.setAttribute('aria-checked', String(isDone));
    }
    const pct = list.length ? Math.round(done / list.length * 100) : 0, tr = root.querySelector('.fx-checklist__track');
    if (tr) { tr.style.setProperty('--_val', pct); tr.setAttribute('aria-valuenow', String(pct)); }
    const c = root.querySelector('.fx-checklist__count'); if (c) c.textContent = `${done} / ${list.length}`;
    root.toggleAttribute('data-complete', done === list.length && list.length > 0);
    if (changed) root.dispatchEvent(new CustomEvent('fx-checklist-change', { bubbles: true, detail: { done, total: list.length, id: changed.dataset.id || null } }));
  };
  const toggle = (item, force) => { item.dataset.state = (force ?? item.dataset.state !== 'done') ? 'done' : 'todo'; render(item); };
  root.addEventListener('click', e => {
    const b = e.target.closest('.fx-checklist__box, [data-checklist]'); if (!b || !root.contains(b)) return;
    const item = b.closest('.fx-checklist__item');
    if (b.matches('.fx-checklist__box')) toggle(item);
    else if (b.dataset.checklist === 'done' && item) toggle(item, true);
    else if (b.dataset.checklist === 'dismiss') { root.hidden = true; try { key && localStorage.setItem(key + ':dismissed', '1'); } catch {} root.dispatchEvent(new CustomEvent('fx-checklist-dismiss', { bubbles: true })); }
  });
  render();
}

// AI checkpoint (4.204, Vercel AI Elements «Checkpoint»): suhbat lentasidagi «shu nuqtaga qaytish» belgisi.
// <div class="fx-checkpoint" data-fx-checkpoint data-id="cp-2" role="group" aria-label="…"> … <button data-checkpoint="restore">.
// Bosilsa bekor qilinadigan hodisa «fx-checkpoint-restore» {id, after: [elementlar]} — ilova holatni (fayllar, xabarlar) shu nuqtaga qaytaradi;
// toʻxtatilmasa: belgidan keyingi qoʻshni elementlar data-reverted oladi (xira, «bekor qilingan»), belgi data-state="restored",
// tugma «Qaytarishni bekor qilish»ga aylanadi (yana bosilsa — «fx-checkpoint-undo», hammasi joyiga). Natija jonli hududda aytiladi.
// Bir lentada bitta belgi qaytarilgan boʻla oladi — boshqasi bosilsa avvalgisi oʻz holiga qaytadi.
function checkpoint(root) {
  const btn = root.querySelector('[data-checkpoint="restore"]'); if (!btn) return;
  const id = root.dataset.id || '', label = btn.textContent.trim();
  let live = root.querySelector('.fx-checkpoint__live');
  if (!live) { live = document.createElement('span'); live.className = 'fx-sr-only fx-checkpoint__live'; live.setAttribute('aria-live', 'polite'); root.append(live); }
  const after = () => { const out = []; let n = root.nextElementSibling; while (n) { out.push(n); n = n.nextElementSibling; } return out; };
  const undo = (silent) => {
    for (const el of root.parentElement?.querySelectorAll(':scope > [data-reverted]') || []) { el.removeAttribute('data-reverted'); el.removeAttribute('inert'); }
    delete root.dataset.state; btn.textContent = label; btn.setAttribute('aria-pressed', 'false');
    if (!silent) { live.textContent = 'Qaytariş bekor qilindi, hamma xabarlar joyida'; root.dispatchEvent(new CustomEvent('fx-checkpoint-undo', { bubbles: true, detail: { id } })); }
  };
  btn.setAttribute('aria-pressed', 'false');
  btn.addEventListener('click', () => {
    if (root.dataset.state === 'restored') { undo(false); return; }
    const list = after();
    const ev = new CustomEvent('fx-checkpoint-restore', { bubbles: true, cancelable: true, detail: { id, after: list } });
    if (!root.dispatchEvent(ev)) return;
    for (const other of root.parentElement?.querySelectorAll(':scope > .fx-checkpoint[data-state="restored"]') || []) if (other !== root) other.querySelector('[data-checkpoint="restore"]')?.click();
    for (const el of list) { el.setAttribute('data-reverted', ''); el.setAttribute('inert', ''); }
    root.dataset.state = 'restored'; btn.textContent = 'Qaytarişni bekor qiliş'; btn.setAttribute('aria-pressed', 'true');
    live.textContent = `Şu nuqtaga qaytildi: keyingi ${list.length} ta yozuv bekor qilindi`;
  });
}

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
function clock(el) {
  const opts = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
  if (el.dataset.format !== 'hm') opts.second = '2-digit';
  el.fxcSek = !!opts.second;
  if (el.dataset.tz) opts.timeZone = el.dataset.tz;
  try { el.fxcFmt = new Intl.DateTimeFormat('uz', opts); } catch { delete opts.timeZone; el.fxcFmt = new Intl.DateTimeFormat('uz', opts); }
  FXC_SET.add(el); fxcTick();
  if (!fxcTimer) fxcTimer = setInterval(() => { if (!document.hidden) fxcTick(); }, 1000); // swap-ok: bitta umumiy taymer, uzilgan soat setdan oçadi
}

// Rang tanlagich: maydon (role="slider": ← → toʻyinganlik, ↑ ↓ yorqinlik, Shift — 10 qadam, Home/End), ton chizigʻi (input range), HEX va RGB maydonlari,
// tayyor ranglar (`.fx-colorpicker__swatch[data-color="#…"]`), pipetka (window.EyeDropper boʻlsa). Boshlangʻich: root data-value="#rrggbb".
// Hodisa: `fx-colorpicker-change` (detail.hex, detail.rgb, detail.alpha). root.fxColor = { get, set(hex) }.
// Alfa va gʻildirak (4.106): data-alpha — shaffoflik chizigʻi (.fx-colorpicker__alpha, boʻlmasa xulq qoʻshadi), HEX 8 xonali (#RRGGBBAA) boʻladi;
// data-shape="wheel" — maydon aylana: burchak — ton, markazdan masofa — toʻyinganlik; ton chizigʻi yorqinlikka aylanadi.
// Gʻildirakda klaviatura: ← → ton (1°, Shift — 10°), ↑ ↓ toʻyinganlik.
function colorpicker(root) {
  const $ = s => root.querySelector(s), area = $('.fx-colorpicker__area'), hue = $('.fx-colorpicker__hue'), hex = $('.fx-colorpicker__hex');
  const rgbIn = [...root.querySelectorAll('.fx-colorpicker__rgb input')], sw = [...root.querySelectorAll('.fx-colorpicker__swatch')], pip = $('.fx-colorpicker__pipette');
  if (!area || !hue || !hex) return;
  let h = 0, s = 0, v = 1, al = 1; // h 0–360, s va v 0–1, al — alfa 0–1
  const wheel = root.dataset.shape === 'wheel', useA = root.hasAttribute('data-alpha');
  let alpha = root.querySelector('.fx-colorpicker__alpha');
  if (useA && !alpha) { alpha = document.createElement('input'); alpha.type = 'range'; alpha.className = 'fx-slider fx-colorpicker__alpha'; alpha.min = 0; alpha.max = 100; alpha.setAttribute('aria-label', 'Shaffoflik'); hue.after(alpha); }
  if (wheel) root.style.setProperty('--fx-cp-wheel', 'conic-gradient(' + [0, 60, 120, 180, 240, 300, 360].map(d => `hsl(${d} 100% 50%)`).join(',') + ')');
  if (wheel) { hue.min = 0; hue.max = 100; hue.setAttribute('aria-label', 'Yorqinlik'); hue.classList.add('fx-colorpicker__value'); }
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const toRgb = (h, s, v) => { const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)].map(x => Math.round(x * 255)); };
  const toHsv = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); let hh = 0; if (d) hh = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [hh * 60, mx ? d / mx : 0, mx]; };
  const toHex6 = rgb => '#' + rgb.map(x => x.toString(16).padStart(2, '0')).join('');
  const toHex = rgb => toHex6(rgb) + (useA && al < 1 ? Math.round(al * 255).toString(16).padStart(2, '0') : '');
  const parse = t => { t = t.trim().replace(/^#/, ''); if (/^[0-9a-f]{3,4}$/i.test(t)) t = [...t].map(c => c + c).join(''); if (/^[0-9a-f]{8}$/i.test(t) && useA) { const r = [0, 2, 4].map(i => parseInt(t.slice(i, i + 2), 16)); r.a = parseInt(t.slice(6), 16) / 255; return r; } return /^[0-9a-f]{6}$/i.test(t) ? [0, 2, 4].map(i => parseInt(t.slice(i, i + 2), 16)) : null; };
  const render = (fromText) => {
    const rgb = toRgb(h, s, v), hx = toHex(rgb);
    const solid = toHex6(rgb);
    root.style.setProperty('--fx-cp-hue', `hsl(${h} 100% 50%)`); root.style.setProperty('--fx-cp-color', hx); root.style.setProperty('--fx-cp-solid', solid);
    if (wheel) {
      root.style.setProperty('--fx-cp-rail', `linear-gradient(to right, black, ${toHex6(toRgb(h, s, 1))})`); root.style.setProperty('--fx-cp-dim', String(1 - v));
      const a = (h - 90) * Math.PI / 180; root.style.setProperty('--fx-cp-x', `${50 + Math.cos(a) * s * 50}%`); root.style.setProperty('--fx-cp-y', `${50 + Math.sin(a) * s * 50}%`);
      hue.value = Math.round(v * 100); hue.setAttribute('aria-valuetext', `Yorqinlik ${Math.round(v * 100)}%`);
      area.setAttribute('aria-valuetext', `Ton ${Math.round(h)}°, toʻyinganlik ${Math.round(s * 100)}%`); area.setAttribute('aria-valuenow', Math.round(h)); area.setAttribute('aria-valuemax', '359');
    } else {
      root.style.setProperty('--fx-cp-rail', 'linear-gradient(to right,' + [0, 60, 120, 180, 240, 300, 360].map(d => `hsl(${d} 100% 50%)`).join(',') + ')');
      root.style.setProperty('--fx-cp-x', `${s * 100}%`); root.style.setProperty('--fx-cp-y', `${(1 - v) * 100}%`);
      hue.value = Math.round(h); area.setAttribute('aria-valuetext', `Toʻyinganlik ${Math.round(s * 100)}%, yorqinlik ${Math.round(v * 100)}%`);
      area.setAttribute('aria-valuenow', Math.round(s * 100));
    }
    if (alpha) { alpha.value = Math.round(al * 100); alpha.setAttribute('aria-valuetext', `${Math.round(al * 100)}% koʻrinadi`); }
    if (!fromText) hex.value = hx; rgbIn.forEach((i, k) => { if (document.activeElement !== i) i.value = rgb[k]; });
    for (const b of sw) b.setAttribute('aria-pressed', String(parse(b.dataset.color) && toHex6(parse(b.dataset.color)) === solid));
    root.dispatchEvent(new CustomEvent('fx-colorpicker-change', { bubbles: true, detail: { hex: hx, rgb, alpha: Math.round(al * 100) / 100 } }));
  };
  const hueNow = () => (wheel ? h : +hue.value || 0);
  const set = (t, keepAlpha) => { const rgb = parse(t); if (!rgb) return false; const keepH = hueNow(); [h, s, v] = toHsv(...rgb); if (s === 0) h = keepH; if (rgb.a !== undefined) al = rgb.a; else if (!keepAlpha) al = 1; render(); return true; };
  for (const b of sw) { b.style.setProperty('--fx-sw', b.dataset.color); b.setAttribute('aria-label', b.getAttribute('aria-label') || b.dataset.color); }
  area.setAttribute('role', 'slider'); area.tabIndex = 0; area.setAttribute('aria-valuemin', '0'); area.setAttribute('aria-valuemax', '100');
  const move = e => {
    const r = area.getBoundingClientRect();
    if (wheel) { const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2); h = (Math.atan2(y, x) * 180 / Math.PI + 90 + 360) % 360; s = clamp(Math.hypot(x, y) / (r.width / 2), 0, 1); return render(); }
    s = clamp((e.clientX - r.left) / r.width, 0, 1); v = 1 - clamp((e.clientY - r.top) / r.height, 0, 1); render();
  };
  area.addEventListener('pointerdown', e => { area.setPointerCapture(e.pointerId); area.focus(); move(e); });
  area.addEventListener('pointermove', e => { if (area.hasPointerCapture(e.pointerId)) move(e); });
  area.addEventListener('keydown', e => {
    const st = e.shiftKey ? 0.1 : 0.01; let ok = true;
    if (wheel) {
      if (e.key === 'ArrowRight') h = (h + (e.shiftKey ? 10 : 1)) % 360; else if (e.key === 'ArrowLeft') h = (h - (e.shiftKey ? 10 : 1) + 360) % 360;
      else if (e.key === 'ArrowUp') s = clamp(s + st, 0, 1); else if (e.key === 'ArrowDown') s = clamp(s - st, 0, 1);
      else if (e.key === 'Home') s = 0; else if (e.key === 'End') s = 1; else ok = false;
      if (ok) { e.preventDefault(); render(); } return;
    }
    if (e.key === 'ArrowRight') s = clamp(s + st, 0, 1); else if (e.key === 'ArrowLeft') s = clamp(s - st, 0, 1);
    else if (e.key === 'ArrowUp') v = clamp(v + st, 0, 1); else if (e.key === 'ArrowDown') v = clamp(v - st, 0, 1);
    else if (e.key === 'Home') s = 0; else if (e.key === 'End') s = 1; else ok = false;
    if (ok) { e.preventDefault(); render(); }
  });
  hue.addEventListener('input', () => { if (wheel) v = +hue.value / 100; else h = +hue.value; render(); });
  alpha?.addEventListener('input', () => { al = +alpha.value / 100; render(); });
  hex.addEventListener('input', () => { const rgb = parse(hex.value); if (rgb) { const keepH = hueNow(); [h, s, v] = toHsv(...rgb); if (s === 0) h = keepH; al = rgb.a ?? 1; hex.removeAttribute('aria-invalid'); render(true); } else hex.setAttribute('aria-invalid', 'true'); });
  hex.addEventListener('blur', () => { hex.removeAttribute('aria-invalid'); hex.value = toHex(toRgb(h, s, v)); });
  rgbIn.forEach(i => i.addEventListener('input', () => { const c = rgbIn.map(x => clamp(+x.value || 0, 0, 255)), keepH = hueNow(); [h, s, v] = toHsv(...c); if (s === 0) h = keepH; render(); }));
  for (const b of sw) b.addEventListener('click', () => set(b.dataset.color, true));
  if (pip) { if ('EyeDropper' in window) { pip.hidden = false; pip.addEventListener('click', async () => { try { set((await new window.EyeDropper().open()).sRGBHex); } catch { /* bekor qilindi */ } }); } else pip.hidden = true; }
  if (useA) hex.maxLength = 9;
  root.fxColor = { get: () => toHex(toRgb(h, s, v)), set };
  set(root.dataset.value || hex.value || '#3366ff');
}

// Combobox (WAI-ARIA APG «Combobox», ro'yxat bilan): yozilsa variantlar filtrlanadi, ↓ ochadi, ↑ ↓ faol variant,
// Enter yoki bosish — tanlaydi (input qiymati, aria-selected), Esc — yopadi. Ulanish: <div class="fx-combobox" data-fx-combobox>
// <input role="combobox" aria-controls="ro'yxat-id"> <div class="fx-combobox__popup" hidden> <ul class="fx-listbox" role="listbox" id>.
// Qo'shimchalar (root'dagi atributlar):
//  data-multiple — koʻp tanlov: tanlanganlar `.fx-tags` ichida chip, Backspace oxirgisini olib tashlaydi, ro'yxat ochiq qoladi;
//  data-create [data-create-label] — mos variant yo'q bo'lsa «Yaratish: «matn»» varianti (hodisa `fx-combobox-create`);
//  data-create-dialog="oyna-id" [data-create-field="nomi"] (data-create bilan) — yaratiş alohida oynada (11.11, Ustoz: CRM «yöq mijozni yaratiş»):
//    tanlanganda oyna oçiladi, maydoni yozilgan matn bilan töldiriladi, qiymat ('') kutiladi; ilova saqlagaç oyna formasiga
//    `fx-combobox-created` hodisasi (bubbles: true — tinglovçi dialog'da; detail: { value, label }) yuboradi — yangi variant tanlanadi, oyna yopiladi; oyna boşqaça yopilsa — avvalgi tanlov qaytadi.
//  data-async — mahalliy filtr yo'q: yozilganda `fx-combobox-search` hodisasi (detail.query), variantlarni tashqi kod almashtiradi;
//  data-loading — yuklanmoqda: `.fx-combobox__status` ko'rinadi, ro'yxat aria-busy.
// Yaşirin maydon (input[type=hidden] name=…): tanlov qiymati (data-value, masalan id) unga, körinadigan maydonda — nom; böşatilsa — ''.
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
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
function combobox(root) {
  const input = root.querySelector('[role="combobox"]'), popup = root.querySelector('.fx-combobox__popup'), list = root.querySelector('[role="listbox"]');
  if (!input || !popup || !list) return;
  const multi = root.hasAttribute('data-multiple'), canCreate = root.hasAttribute('data-create'), isAsync = root.hasAttribute('data-async');
  const status = root.querySelector('.fx-combobox__status'), hidden = root.querySelector('input[type="hidden"]');
  if (multi) list.setAttribute('aria-multiselectable', 'true');
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const opts = () => [...list.querySelectorAll('[role="option"]:not([hidden])')];
  const label = o => (o.dataset.label || o.querySelector('.fx-option__body')?.firstChild?.textContent || o.textContent).trim();
  const val = o => o.hasAttribute('data-kutish') ? '' : (o.dataset.value || label(o));
  let active = -1, seq = 0;
  // Telefon klaviaturasi (06.11, Ustoz: CRM'da 1000+ kompaniya — yozib qidiriş): röyxat klaviaturasiz qismga sığadi — balandligi
  // visualViewport bilan çeklanadi (--_joy); pastda 3 qatordan kam joy bölsa — maydon tepaga suriladi.
  const joy = () => {
    if (popup.hidden) return;
    const vv = window.visualViewport, past = vv ? vv.offsetTop + vv.height : innerHeight, chet = 8;
    let bor = past - input.getBoundingClientRect().bottom - chet;
    if (bor < 140) { input.scrollIntoView({ block: 'start' }); bor = past - input.getBoundingClientRect().bottom - chet; }
    popup.style.setProperty('--_joy', Math.max(Math.round(bor), 96) + 'px');
  };
  if (window.visualViewport) for (const t of ['resize', 'scroll']) fxUlanLib.tingla(root, window.visualViewport, t, joy);
  const show = on => { popup.hidden = !on; input.setAttribute('aria-expanded', String(on)); if (!on) { active = -1; input.removeAttribute('aria-activedescendant'); } else joy(); };
  const setActive = i => { const v = opts(); active = v.length ? (i + v.length) % v.length : -1; for (const o of list.querySelectorAll('[role="option"]')) o.toggleAttribute('data-active', o === v[active]); if (v[active]) { input.setAttribute('aria-activedescendant', v[active].id); v[active].scrollIntoView({ block: 'nearest' }); } };
  const loading = () => root.hasAttribute('data-loading');
  const filter = () => {
    const q = input.value.trim(), nq = norm(q);
    list.querySelector('[data-create]')?.remove();
    for (const o of list.querySelectorAll('[role="option"]')) o.hidden = !isAsync && nq !== '' && !(o._fxNorm ??= norm(o.textContent)).includes(nq);   // nom bir marta normallaşadi — 1000+ variantda ham har harf tez
    // guruh sarlavhasi (.fx-listbox__group) — ostida körinadigan variant qolmasa yaşirinadi (06.11)
    for (const g of list.querySelectorAll('.fx-listbox__group')) { let n = g.nextElementSibling, bor = false; while (n && !n.classList.contains('fx-listbox__group')) { if (n.getAttribute('role') === 'option' && !n.hidden) { bor = true; break; } n = n.nextElementSibling; } g.hidden = !bor; }
    if (canCreate && q && ![...list.querySelectorAll('[role="option"]')].some(o => norm(label(o)) === nq)) {
      const c = document.createElement('li'); c.className = 'fx-option'; c.setAttribute('role', 'option'); c.dataset.create = ''; c.id = `${list.id || 'cb'}-c${++seq}`;
      c.textContent = `${root.dataset.createLabel || 'Yaratiş'}: «${q}»`; c.dataset.query = q; list.querySelector('.fx-listbox__empty')?.before(c) || list.append(c);
    }
    const empty = list.querySelector('.fx-listbox__empty'); if (empty) empty.hidden = opts().length > 0 || loading();
  };
  const values = () => [...list.querySelectorAll('[role="option"][aria-selected="true"]')].map(val);
  // forma maydoni (Fox RX 30.10, teglar): <fieldset class="fx-combobox-field"> içida checkbox röyxati (JS'siz körinadi, name=teglar) + fx-combobox;
  // JS bilan — chiplar, tanlov checkbox'larga yoziladi (har biri alohida qiymat), yangi yaratilgani — data-create-name nomli yaşirin maydon (matn)
  const field = root.closest('.fx-combobox-field'); if (field) field.dataset.js = '';
  const formaga = () => { if (!field) return; const v = new Set(values());
    for (const c of field.querySelectorAll('.fx-combobox-field__list input[type="checkbox"]')) c.checked = v.has(c.value);
    const nom = root.dataset.createName; if (!nom) return;
    const yangi = [...list.querySelectorAll('[role="option"][data-yangi][aria-selected="true"]')].map(val);
    for (const h of field.querySelectorAll('input[type="hidden"][data-yangi]')) if (!yangi.includes(h.value)) h.remove();
    for (const y of yangi) if (![...field.querySelectorAll('input[type="hidden"][data-yangi]')].some(h => h.value === y)) { const h = document.createElement('input'); h.type = 'hidden'; h.name = nom; h.value = y; h.dataset.yangi = ''; field.append(h); } };
  const emit = () => { formaga(); if (hidden) hidden.value = values().join(','); root.dispatchEvent(new CustomEvent('fx-combobox-change', { bubbles: true, detail: { values: values() } })); input.dispatchEvent(new Event('change', { bubbles: true })); };
  const chipFor = o => [...root.querySelectorAll('.fx-chip')].find(c => c.dataset.value === val(o));
  const addChip = o => {
    const c = document.createElement('span'); c.className = 'fx-chip'; c.dataset.type = 'tag'; c.dataset.value = val(o);
    if (o.dataset.color) c.dataset.color = o.dataset.color;   // variant rangi chipga ham (06.11, CRM xizmat kategoriyalari)
    const av = o.querySelector('.fx-avatar'); if (av) { const a = av.cloneNode(true); a.dataset.size = 'sm'; c.append(a); }
    c.append(label(o) + ' '); const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-chip__remove'; b.setAttribute('aria-label', 'Olib taşlaş: ' + label(o)); b.textContent = '×'; c.append(b);
    input.before(c);
  };
  const toggle = (o, on) => { o.setAttribute('aria-selected', String(on)); const c = chipFor(o); if (on && !c) addChip(o); else if (!on) c?.remove(); };
  const pick = o => {
    if (!o) return;
    if (o.hasAttribute('data-create')) {
      const avval = list.querySelector('[role="option"][aria-selected="true"]');
      const n = document.createElement('li'); n.className = 'fx-option'; n.setAttribute('role', 'option'); n.id = `${list.id || 'cb'}-n${++seq}`; n.dataset.value = o.dataset.query; n.dataset.yangi = ''; n.textContent = o.dataset.query;
      o.before(n); o.remove(); o = n; root.dispatchEvent(new CustomEvent('fx-combobox-create', { bubbles: true, detail: { value: n.dataset.value, option: n } }));
      const dlg = !multi && root.dataset.createDialog ? document.getElementById(root.dataset.createDialog) : null;
      if (dlg?.showModal) queueMicrotask(() => oyna(dlg, n, avval));
    }
    if (multi) { toggle(o, o.getAttribute('aria-selected') !== 'true'); input.value = ''; filter(); setActive(Math.max(0, opts().indexOf(o))); emit(); return; }
    // yaşirin maydon bölsa (id/qiymat — formaga), körinadigan maydonda nom turadi (Fox RX 30.10: CRM mijozi)
    input.value = hidden ? label(o) : val(o); for (const x of list.querySelectorAll('[role="option"]')) x.setAttribute('aria-selected', String(x === o)); show(false); emit();
  };
  // yaratiş oynasi (data-create-dialog): qiymat kelgunça variant «kutiş»da — yaşirin maydon böş, ota forma id'siz yuborilmaydi
  const oyna = (dlg, n, avval) => {
    n.setAttribute('data-kutish', ''); emit();
    const m = dlg.querySelector('form')?.elements.namedItem(root.dataset.createField || 'nomi'); if (m && 'value' in m) m.value = n.textContent;
    let bitdi = false;
    const tayyor = e => { const { value, label: l } = e.detail || {}; if (value == null || value === '') return; bitdi = true;
      n.dataset.value = String(value); if (l) n.textContent = String(l); n.removeAttribute('data-kutish'); input.value = label(n); emit(); if (dlg.open) dlg.close('ok'); };
    dlg.addEventListener('fx-combobox-created', tayyor);
    dlg.addEventListener('close', () => { dlg.removeEventListener('fx-combobox-created', tayyor);
      if (!bitdi) { n.remove(); avval?.setAttribute('aria-selected', 'true'); input.value = avval ? label(avval) : ''; emit(); ayt(avval ? `Tanlov qaytdi: ${label(avval)}` : 'Yangi qiymat yaratilmadi'); } input.focus(); }, { once: true });
    if (!dlg.open) dlg.showModal();
  };
  input.addEventListener('input', () => { filter(); show(true); setActive(0); if (isAsync) root.dispatchEvent(new CustomEvent('fx-combobox-search', { bubbles: true, detail: { query: input.value.trim() } })); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (popup.hidden) { filter(); show(true); } setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter' && !popup.hidden) { e.preventDefault(); pick(opts()[active]); }
    else if (e.key === 'Escape') { if (!popup.hidden) e.preventDefault(); show(false); }   // oçiq ro'yxatni yopgan Esc taşqi dialog'ni yopmasin (xOqil, #26)
    else if (e.key === 'Backspace' && multi && !input.value) { const l = list.querySelectorAll('[role="option"][aria-selected="true"]'); if (l.length) { toggle(l[l.length - 1], false); emit(); } }
  });
  list.addEventListener('mousedown', e => { const o = e.target.closest('[role="option"]'); if (o) { e.preventDefault(); pick(o); } });
  root.addEventListener('click', e => {
    const b = e.target.closest('.fx-chip__remove');
    if (b) { const o = [...list.querySelectorAll('[role="option"]')].find(x => val(x) === b.closest('.fx-chip').dataset.value); if (o) toggle(o, false); else b.closest('.fx-chip').remove(); emit(); input.focus(); }
    else if (multi && e.target.closest('.fx-tags') && e.target !== input) input.focus();
  });
  input.addEventListener('blur', () => setTimeout(() => { if (!root.contains(document.activeElement)) show(false); }, 0));
  // bitta tanlov + yaşirin maydon: fokus çiqqanda böş qolsa — tanlov olib taşlanadi (qiymat ''), aks holda tanlangan nom qaytadi
  // (yozib qöyib tanlamagan matn yaşirin qiymat bilan adaşmasin)
  // ekran öqiydiganga e'lon (Oqil 30.10): fokus çiqqanda tanlov qaytsa yoki olib taşlansa
  const ayt = t => { let l = root.querySelector('[data-combobox-live]'); if (!l) { l = document.createElement('span'); l.className = 'fx-sr-only'; l.setAttribute('aria-live', 'polite'); l.dataset.comboboxLive = ''; root.append(l); } l.textContent = ''; setTimeout(() => { l.textContent = t; }, 30); };
  if (!multi && hidden) root.addEventListener('focusout', e => {
    if (root.contains(e.relatedTarget)) return;
    const sel = list.querySelector('[role="option"][aria-selected="true"]');
    if (!input.value.trim()) { if (sel || hidden.value) { sel?.setAttribute('aria-selected', 'false'); emit(); ayt('Tanlov olib taşlandi'); } }
    else if (sel && input.value !== label(sel)) { input.value = label(sel); ayt(`Tanlov qaytdi: ${label(sel)}`); }
    else if (!sel && hidden.value === '') input.value = '';
  });
  if (status) new MutationObserver(() => { const l = loading(); status.hidden = !l; list.toggleAttribute('aria-busy', l); if (l) show(true); filter(); }).observe(root, { attributes: true, attributeFilter: ['data-loading'] });
  if (status) status.hidden = !loading();
  if (multi) for (const o of list.querySelectorAll('[role="option"][aria-selected="true"]')) if (!chipFor(o)) addChip(o);
  show(false);
}

// Buyruqlar oynasi: Ctrl/⌘+K (yoki [data-fx-command-open]) ochadi; yozilgan matn bo'yicha variantlar filtrlanadi
// (o'zbekcha, katta-kichik harfsiz); ↑ ↓ faol variant (aria-activedescendant), Enter — bosadi; Esc — dialog o'zi; tashqariga bosish — yopadi.
// Ulanish: <dialog class="fx-command" data-fx-command> <input class="fx-command__input"> <ul class="fx-listbox" role="listbox">.
// Ichma-ich sahifalar (2.133): variantda data-page="id" — bosilsa shu sahifaga kiradi (data-parent="id" variantlar ko'rinadi),
// yo'l .fx-command__crumbs'da; Backspace (bo'sh maydonda) yoki Esc — bir qadam orqaga. Ildizda qidiruv hamma sahifadan qidiradi.
// Oxirgilar (2.134): <li class="fx-listbox__group" data-fx-recent> — ostiga oxirgi tanlangan 3 variant nusxasi qo'yiladi
// (localStorage, faqat bo'sh qidiruvda ildiz sahifada). Bo'lim sahifaga kirish (data-page) oxirgilarga yozilmaydi.
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şrift» = «shrift» = «шрифт» = «Shrift» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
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
function command(root) {
  const input = root.querySelector('.fx-command__input'), list = root.querySelector('[role="listbox"]'), empty = root.querySelector('.fx-listbox__empty');
  if (!input || !list) return;
  const crumbs = root.querySelector('.fx-command__crumbs'), recentHead = list.querySelector('[data-fx-recent]');
  const KEY = 'fx-command-recent:' + (root.id || 'default'), MAX = 3;
  const norm = s => fxSlugLib.asciiLotin(s);
  const opts = () => list.querySelectorAll('[role="option"]');
  const visible = () => [...list.querySelectorAll('[role="option"]:not([hidden])')];
  const stack = [];
  let active = -1;
  const setActive = i => {
    const v = visible(); active = v.length ? (i + v.length) % v.length : -1;
    for (const o of opts()) o.removeAttribute('data-active');
    const cur = v[active];
    if (cur) { cur.setAttribute('data-active', ''); input.setAttribute('aria-activedescendant', cur.id); cur.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
  };
  const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} } };
  const renderRecent = () => {
    for (const c of list.querySelectorAll('[data-recent-clone]')) c.remove();
    if (!recentHead) return;
    let after = recentHead;
    for (const id of store.get()) {
      const src = list.querySelector(`[role="option"][id="${CSS.escape(id)}"]:not([data-recent-clone])`); if (!src) continue;
      const c = src.cloneNode(true); c.id = id + '-recent'; c.setAttribute('data-recent-clone', ''); c.removeAttribute('data-active'); c.removeAttribute('data-parent');
      after.after(c); after = c;
    }
  };
  const remember = o => {
    const id = (o.dataset.recentClone !== undefined ? o.id.replace(/-recent$/, '') : o.id);
    if (!id || o.dataset.page !== undefined) return;
    store.set([id, ...store.get().filter(x => x !== id)].slice(0, MAX));
  };
  const page = () => stack.at(-1) || '';
  const drawCrumbs = () => {
    if (!crumbs) return;
    crumbs.hidden = stack.length === 0;
    crumbs.replaceChildren(...stack.map(id => { const s = document.createElement('span'); s.className = 'fx-command__crumb'; s.textContent = list.querySelector(`[data-page="${CSS.escape(id)}"]`)?.dataset.pageLabel || list.querySelector(`[data-page="${CSS.escape(id)}"]`)?.textContent.trim() || id; return s; }));
    input.placeholder = stack.length ? (input.dataset.placeholderPage || input.dataset.placeholderRoot || input.placeholder) : (input.dataset.placeholderRoot ||= input.placeholder);
  };
  const filter = () => {
    const q = norm(input.value.trim()), p = page();
    for (const o of opts()) {
      const recent = o.dataset.recentClone !== undefined, parent = o.dataset.parent || '';
      const inPage = q !== '' && p === '' ? !recent : (recent ? p === '' && q === '' : parent === p);
      o.hidden = !inPage || (q !== '' && !norm(o.textContent + ' ' + (o.dataset.keywords || '')).includes(q));
    }
    // saralash (19.10): har guruh ichida nomi soʻzdan boshlangani birinchi, keyin nomida bor, keyin faqat kalit soʻzda; boʻsh qidiruvda — asl tartib
    const rank = o => { if (!q) return 0; const t = norm(o.textContent.trim()); return t.startsWith(q) ? 0 : (' ' + t).includes(' ' + q) ? 1 : t.includes(q) ? 2 : 3; };
    for (const o of opts()) o.dataset.fxI ??= String([...list.children].indexOf(o));
    let seg = [];
    const flush = () => { if (seg.length > 1) { const anchor = seg[0].previousElementSibling; const sorted = [...seg].sort((a, b) => rank(a) - rank(b) || a.dataset.fxI - b.dataset.fxI); let at = anchor; for (const o of sorted) { if (at) at.after(o); else list.prepend(o); at = o; } } seg = []; };
    for (const el of [...list.children]) { if (el.matches('[role="option"]:not([data-recent-clone])')) seg.push(el); else flush(); }
    flush();
    for (const g of list.querySelectorAll('.fx-listbox__group')) { let n = g.nextElementSibling, any = false; while (n && !n.classList.contains('fx-listbox__group')) { if (n.matches('[role="option"]:not([hidden])')) any = true; n = n.nextElementSibling; } g.hidden = !any; }
    if (empty) empty.hidden = visible().length > 0;
    setActive(0);
  };
  const enter = id => { stack.push(id); input.value = ''; drawCrumbs(); filter(); input.focus(); };
  const back = () => { if (!stack.length) return false; stack.pop(); input.value = ''; drawCrumbs(); filter(); return true; };
  const open = () => { if (!root.open) { stack.length = 0; renderRecent(); root.showModal(); input.value = ''; drawCrumbs(); filter(); input.focus(); } };
  input.addEventListener('input', filter);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); visible()[active]?.click(); }
    else if (e.key === 'Backspace' && input.value === '' && stack.length) { e.preventDefault(); back(); }
    else if (e.key === 'Escape' && stack.length) { e.preventDefault(); e.stopPropagation(); back(); }
  });
  root.addEventListener('cancel', e => { if (stack.length) { e.preventDefault(); back(); } });
  list.addEventListener('click', e => {
    const o = e.target.closest('[role="option"]'); if (!o) return;
    if (o.dataset.page !== undefined) { enter(o.dataset.page); return; }
    remember(o);
    if (o.tagName !== 'A') o.querySelector('a')?.click(); root.close();
  });
  list.addEventListener('mousemove', e => { const o = e.target.closest('[role="option"]'); if (o) setActive(visible().indexOf(o)); });
  fxUlanLib.tingla(root, window, 'keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); root.open ? root.close() : open(); } });
  if (root.dataset.hotkey === '/') fxUlanLib.tingla(root, window, 'keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || root.open || e.defaultPrevented) return;
    const t = e.target; if (t instanceof Element && t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    e.preventDefault(); open();
  });
  fxUlanLib.tingla(root, document, 'click', e => { if (root.id && e.target.closest(`[data-fx-command-open="${root.id}"]`)) open(); });
  // tashqariga bosish yopadi (Ustoz 19.10: «atrofiga bossam yoʻq boʻlishi kerak»): fon (::backdrop) bosilganda nishon — dialogning oʻzi,
  // nuqta uning chegarasidan tashqarida boʻladi; ichkaridagi boʻsh joy bosilsa yopilmaydi
  root.addEventListener('pointerdown', e => {
    if (e.target !== root) return; const r = root.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) root.close();
  });
}

// Invoker polyfill (Oqil, Qaror 22.10 #11): <button commandfor="id" command="show-modal|close|request-close|toggle-popover|show-popover|hide-popover" data-fx-commandfor>
// Brauzer commandfor'ni bilsa — hech narsa qilmaydi (native ishlaydi). Bilmasa — bosilganda nishonga oʻsha amalni qiladi.
// Inline onclick oʻrniga: id HTML'da faqat atribut qiymati (esc bilan), JS matniga kirmaydi — qochirish xatosi boʻlmaydi.
function commandfor(root) {
  if ('commandForElement' in HTMLButtonElement.prototype) return;
  root.addEventListener('click', () => {
    const t = root.ownerDocument.getElementById(root.getAttribute('commandfor') || ''); if (!t) return;
    const c = (root.getAttribute('command') || '').toLowerCase();
    try {
      if (c === 'show-modal') { if (!t.open) t.showModal?.(); }
      else if (c === 'close') t.close?.(root.value || undefined);
      else if (c === 'request-close') (t.requestClose || t.close)?.call(t, root.value || undefined);
      else if (c === 'toggle-popover') t.togglePopover?.();
      else if (c === 'show-popover') t.showPopover?.();
      else if (c === 'hide-popover') t.hidePopover?.();
    } catch { /* holat allaqachon shunday (ochiq/yopiq) */ }
  });
}

// Izohlar ipi. Ulanish: <section class="fx-comments" data-fx-comments data-me="Siz"> > ol.fx-comments__list > li.fx-comment[id] ...
// Har li: .fx-avatar, .fx-comment__main (head [author, time, badge], body, actions), ichma-ich javoblar ol.fx-comment__replies (faqat 1 qavat).
// Amallar: button.fx-comment__action[data-action="reply|edit|resolve"]. Javob/tahrir formasini xulq quradi (textarea + Yuborish/Bekor).
// Hal qilish faqat yuqori qavat izohda: li[data-resolved], aria-pressed, «Hal qilingan» belgisi. Javob javobga yozilsa ham 1-qavatda qoladi (@muallif bilan).
// Hodisalar: fx-comment-reply {parent, text}, fx-comment-edit {id, text}, fx-comment-resolve {id, resolved}.
function comments(root) {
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

// Oldin/keyin taqqoslash (4.77): <div class="fx-compare" data-fx-compare> … <input class="fx-compare__range" type="range" min="0" max="100" value="50" aria-label="…">
// Range qiymati --fx-compare-pos ga yoziladi (bitta CSS oʻzgaruvchi — arzon). Klaviatura, barmoq va sichqoncha — brauzerning oʻz range boshqaruvi.
// Hodisa: "fx-compare" (detail.value, 0–100).
function compare(root) {
  const range = root.querySelector('.fx-compare__range');
  if (!range) return;
  const set = () => {
    const v = Math.min(100, Math.max(0, +range.value || 0));
    root.style.setProperty('--fx-compare-pos', `${v}%`);
    range.setAttribute('aria-valuetext', `${Math.round(v)}% — ${range.dataset.before || 'oldin'}, ${100 - Math.round(v)}% — ${range.dataset.after || 'keyin'}`);
    root.dispatchEvent(new CustomEvent('fx-compare', { bubbles: true, detail: { value: v } }));
  };
  range.addEventListener('input', set);
  set();
}

// Yozish paneli (composer): avto-oʻsuvchi maydon, mikrofon ↔ yuborish ↔ toʻxtatish, javob/tahrir qatori, @eslatma menyusi, ovoz yozish.
// Enter — yuboradi, Shift+Enter — yangi qator, Esc — javob/tahrirni (yoki yozishni) bekor qiladi, ↑ (maydon boʻsh) — «oxirgi xabarni tahrirlash» hodisasi.
// Ulanish: <form class="fx-composer" data-fx-composer> … <textarea class="fx-composer__input"> <button class="fx-composer__send" type="button">.
// Hodisalar (root'da, bubbles): fx-send {text, reply, edit, voice, seconds} (bekor qilsa boʻladi), fx-stop, fx-record {state: start|cancel, seconds},
// fx-mention {query}, fx-attach {files}, fx-emoji, fx-edit-last, fx-composer-cancel {kind}. Usullar: root.fxContext({kind, author, text, id}) | fxContext(null),
// root.fxSetText(text, {send}), root.fxInsert(text).
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
function composer(root) {
  const ta = root.querySelector('.fx-composer__input'), send = root.querySelector('.fx-composer__send');
  if (!ta || !send) return;
  const ctx = root.querySelector('.fx-composer__ctx'), menu = root.querySelector('.fx-composer__mention'), timeEl = root.querySelector('.fx-composer__rec-time');
  const file = root.querySelector('input[type="file"]');
  const labels = { mic: send.dataset.labelMic || 'Ovoz yoziş', send: send.dataset.labelSend || 'Yuboriş', stop: send.dataset.labelStop || 'Töxtatiş' };
  const live = document.createElement('span'); live.className = 'fx-sr-only'; live.setAttribute('role', 'status'); root.append(live);
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const emit = (name, detail, cancelable = false) => { const e = new CustomEvent(name, { bubbles: true, cancelable, detail }); root.dispatchEvent(e); return !e.defaultPrevented; };
  let mode = null, secs = 0, tick = 0, mStart = -1, active = -1;

  const grow = () => { if (!CSS.supports('field-sizing', 'content')) { ta.style.blockSize = 'auto'; ta.style.blockSize = ta.scrollHeight + 'px'; } };
  const sync = () => {
    const has = ta.value.trim() !== '';
    root.toggleAttribute('data-filled', has);
    const key = root.hasAttribute('data-streaming') ? 'stop' : (has || root.hasAttribute('data-recording') || root.dataset.voice === 'off') ? 'send' : 'mic';
    send.setAttribute('aria-label', labels[key]);
  };
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-streaming'] });

  // kontekst qatori
  const setCtx = c => {
    mode = c || null;
    if (!ctx) return;
    ctx.hidden = !c;
    if (!c) { delete ctx.dataset.kind; return; }
    ctx.dataset.kind = c.kind || 'reply';
    const a = ctx.querySelector('.fx-composer__ctx-author'), t = ctx.querySelector('.fx-composer__ctx-text');
    if (a) a.textContent = c.author || ''; if (t) t.textContent = c.text || '';
    if (c.kind === 'edit') { ta.value = c.value ?? c.text ?? ''; ta.setSelectionRange(ta.value.length, ta.value.length); grow(); sync(); }
    ta.focus();
  };
  const cancelCtx = () => { const k = mode?.kind; if (!k) return; if (k === 'edit') ta.value = ''; setCtx(null); grow(); sync(); emit('fx-composer-cancel', { kind: k }); ta.focus(); };
  if (ctx && !ctx.hidden) mode = { kind: ctx.dataset.kind || 'reply', author: ctx.querySelector('.fx-composer__ctx-author')?.textContent || '', text: ctx.querySelector('.fx-composer__ctx-text')?.textContent || '' };
  root.fxContext = setCtx;
  ctx?.querySelector('.fx-composer__ctx-close')?.addEventListener('click', cancelCtx);

  // yuborish
  const doSend = () => {
    const text = ta.value.trim();
    if (!text || root.hasAttribute('data-locked')) return;
    if (!emit('fx-send', { text, reply: mode?.kind === 'reply' ? mode : null, edit: mode?.kind === 'edit' ? mode : null }, true)) return;
    ta.value = ''; setCtx(null); closeMenu(); grow(); sync(); ta.focus();
  };

  // ovoz yozish
  const fmt = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  const endRec = () => { clearInterval(tick); root.removeAttribute('data-recording'); sync(); };
  const startRec = () => {
    if (!emit('fx-record', { state: 'start' }, true)) return;
    secs = 0; if (timeEl) timeEl.textContent = fmt(0);
    root.setAttribute('data-recording', ''); sync(); live.textContent = 'Ovoz yozilmoqda';
    tick = setInterval(() => { // swap-ok: tick içida isConnected — yozuv bekor qilinadi
      // sahifa almaşdi (ClientRouter) — yozuv bekor: uzilgan elementdan hodisa document'ga yetmaydi, şuning uçun document'ga ham (loyiha mikrofonni öçiradi)
      if (!root.isConnected) { const s = secs; endRec(); document.dispatchEvent(new CustomEvent('fx-record', { detail: { state: 'cancel', seconds: s, sabab: 'sahifa' } })); return; }
      secs++; if (timeEl) timeEl.textContent = fmt(secs);
    }, 1000);
  };
  const cancelRec = () => { const s = secs; endRec(); live.textContent = 'Ovoz yoziş bekor qilindi'; emit('fx-record', { state: 'cancel', seconds: s }); send.focus(); };
  root.querySelector('.fx-composer__rec-cancel')?.addEventListener('click', cancelRec);

  send.addEventListener('click', () => {
    if (root.hasAttribute('data-locked')) return;
    if (root.hasAttribute('data-streaming')) emit('fx-stop', {});
    else if (root.hasAttribute('data-recording')) { const s = secs; endRec(); emit('fx-send', { text: '', voice: true, seconds: s }); }
    else if (root.hasAttribute('data-filled')) doSend();
    else if (root.dataset.voice !== 'off') startRec(); // data-voice="off" — faqat matn (izoh, agentga xat): boʻsh maydonda tugma hech narsa qilmaydi
  });
  root.addEventListener('submit', e => { e.preventDefault(); doSend(); });

  // @eslatma menyusi
  const items = () => menu ? [...menu.querySelectorAll('[role="option"]:not([hidden])')] : [];
  const menuOpen = () => !!menu && !menu.hidden;
  function closeMenu() {
    if (!menu || menu.hidden) return;
    menu.hidden = true; mStart = -1; active = -1;
    ta.removeAttribute('role'); ta.removeAttribute('aria-expanded'); ta.removeAttribute('aria-controls'); ta.removeAttribute('aria-activedescendant'); ta.removeAttribute('aria-autocomplete');
  }
  const setActive = i => {
    const v = items(); if (!v.length) return;
    active = (i + v.length) % v.length;
    v.forEach((o, n) => { o.toggleAttribute('data-active', n === active); o.setAttribute('aria-selected', String(n === active)); });
    ta.setAttribute('aria-activedescendant', v[active].id); v[active].scrollIntoView({ block: 'nearest' });
  };
  const openMenu = q => {
    if (!menu) return;
    const nq = norm(q);
    menu.querySelectorAll('[role="option"]').forEach(o => { o.hidden = nq !== '' && !norm(o.textContent).includes(nq); });
    if (!items().length) { closeMenu(); return; }
    if (menu.hidden) {
      menu.hidden = false; ta.setAttribute('role', 'combobox'); ta.setAttribute('aria-expanded', 'true'); ta.setAttribute('aria-autocomplete', 'list');
      if (menu.id) ta.setAttribute('aria-controls', menu.id);
    }
    setActive(0);
  };
  const pick = o => {
    if (!o) return;
    const val = '@' + (o.dataset.value || o.textContent.trim().split(/\s+/)[0]) + ' ', caret = ta.selectionStart;
    ta.value = ta.value.slice(0, mStart) + val + ta.value.slice(caret);
    const pos = mStart + val.length; ta.setSelectionRange(pos, pos);
    closeMenu(); grow(); sync(); emit('fx-mention-pick', { value: o.dataset.value || o.textContent.trim() }); ta.focus();
  };
  menu?.addEventListener('mousedown', e => { const o = e.target.closest('[role="option"]'); if (o) { e.preventDefault(); pick(o); } });

  ta.addEventListener('input', () => {
    grow(); sync();
    const before = ta.value.slice(0, ta.selectionStart), m = /(^|\s)@([^\s@]*)$/.exec(before);
    if (m) { mStart = ta.selectionStart - m[2].length - 1; emit('fx-mention', { query: m[2] }); openMenu(m[2]); } else closeMenu();
  });
  ta.addEventListener('keydown', e => {
    if (menuOpen()) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); return; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(items()[active]); return; }
      if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); doSend(); }
    else if (e.key === 'Escape' && mode) { e.preventDefault(); cancelCtx(); }
    else if (e.key === 'ArrowUp' && ta.value === '' && !mode) emit('fx-edit-last', {}, false);
  });
  ta.addEventListener('blur', () => setTimeout(closeMenu, 0));
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && root.hasAttribute('data-recording')) { e.preventDefault(); cancelRec(); } });
  ta.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length) { e.preventDefault(); emit('fx-attach', { files: f }); } });

  // biriktirish, emoji, tashqi usullar
  root.querySelector('[data-composer-attach]')?.addEventListener('click', () => { if (file) file.click(); else emit('fx-attach', { files: [] }); });
  file?.addEventListener('change', () => { emit('fx-attach', { files: [...file.files] }); file.value = ''; });
  root.querySelector('[data-composer-emoji]')?.addEventListener('click', () => emit('fx-emoji', {}));
  root.fxInsert = text => { const a = ta.selectionStart, b = ta.selectionEnd; ta.value = ta.value.slice(0, a) + text + ta.value.slice(b); ta.setSelectionRange(a + text.length, a + text.length); grow(); sync(); ta.focus(); };
  root.fxSetText = (text, o = {}) => { ta.value = text; grow(); sync(); ta.focus(); if (o.send) doSend(); };

  sync(); grow();
}

// Cookie roziligi (4.180): <section class="fx-consent" data-fx-consent="sayt" aria-labelledby="…"> … tugmalar data-consent="accept|reject|settings|save|hide".
// Toifalar: .fx-consent__prefs ichidagi <input type="checkbox" name="statistika"> (zarur toifa — disabled checked).
// Tanlov localStorage'da "fx-consent:<kalit>" ({ cats, at }) — keyingi tashrifda banner chiqmaydi. data-demo — saqlamaydi (hujjat namunasi).
// Tanlovdan keyin .fx-consent__done koʻrinadi va fokus unga oʻtadi (GOV.UK). Hodisa "fx-consent" (detail: { cats, at }).
// Qayta ochish: <button data-consent-open="sayt">Cookie sozlamalari</button> (istalgan joyda).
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
function consent(root) {
  const id = root.dataset.fxConsent || 'sayt', key = `fx-consent:${id}`, demo = root.hasAttribute('data-demo');
  const $ = s => root.querySelector(s);
  const main = $('.fx-consent__main'), prefs = $('.fx-consent__prefs'), done = $('.fx-consent__done'), doneText = $('.fx-consent__done-text');
  const settingsBtn = $('[data-consent="settings"]'), saveBtn = $('[data-consent="save"]');
  const boxes = () => [...root.querySelectorAll('.fx-consent__prefs input[type="checkbox"][name]')];
  const read = () => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const openPrefs = on => { if (!prefs) return; prefs.hidden = !on; if (saveBtn) saveBtn.hidden = !on; settingsBtn?.setAttribute('aria-expanded', String(on)); };
  const reset = () => { const s = read(); if (s) for (const b of boxes()) if (!b.disabled) b.checked = !!s.cats[b.name]; if (main) main.hidden = false; if (done) done.hidden = true; openPrefs(false); };
  const finish = (cats, msg) => {
    const v = { cats, at: new Date().toISOString() };
    if (!demo) try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* xususiy rejim — faqat shu sahifa */ }
    root.dispatchEvent(new CustomEvent('fx-consent', { bubbles: true, detail: v }));
    if (!done) { root.hidden = true; return; }
    if (main) main.hidden = true; openPrefs(false);
    if (doneText) doneText.textContent = msg;
    done.hidden = false; done.tabIndex = -1; done.focus();
  };
  const all = on => Object.fromEntries(boxes().map(b => [b.name, b.disabled ? b.checked : on]));
  if (settingsBtn && prefs) settingsBtn.setAttribute('aria-controls', prefs.id || (prefs.id = `${key.replace(/[^a-z0-9-]/gi, '-')}-prefs`));
  openPrefs(false);
  if (done) done.hidden = true;
  if (read() && !demo) root.hidden = true;
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-consent]'); if (!b) return;
    const act = b.dataset.consent;
    if (act === 'accept') finish(all(true), root.dataset.acceptText || 'Siz barça cookie fayllarni qabul qildingiz.');
    else if (act === 'reject') finish(all(false), root.dataset.rejectText || 'Siz qöşimça cookie fayllarni rad etdingiz.');
    else if (act === 'save') finish(Object.fromEntries(boxes().map(x => [x.name, x.checked])), root.dataset.saveText || 'Cookie sozlamalaringiz saqlandi.');
    else if (act === 'settings') openPrefs(prefs?.hidden ?? false);
    else if (act === 'hide') root.hidden = true;
  });
  fxUlanLib.tingla(root, document, 'click', e => {
    if (!e.target.closest(`[data-consent-open="${id}"]`)) return;
    reset(); root.hidden = false; openPrefs(true); (prefs?.querySelector('input:not([disabled])') || settingsBtn)?.focus();
  });
}

// Kontekst menyu xulqi: maydonda oʻng tugma (contextmenu), sensorda uzoq bosish (~500 ms) yoki klaviaturada Shift+F10 / ContextMenu tugmasi
// data-fx-context="menyu-id" ko'rsatgan .fx-menu[data-context][popover]ni kursor oʻrnida ochadi (ekran chetiga sigʻmasa suriladi).
// Menyu klaviaturasi — data-fx-menu xulqi (↑ ↓, Esc). Maydon tabindex="0" olishi kerak. Menyu yopilganda fokus maydonga qaytadi.
// Hodisa: fx-context-open {target} — qaysi element ustida ochilgani (ilova menyuni shunga moslaydi). Ulanish: <div class="fx-context" data-fx-context="m">.
function context(root) {
  const menu = document.getElementById(root.dataset.fxContext); if (!menu) return;
  menu.setAttribute('data-context', '');
  const openAt = (x, y, target) => {
    root.dispatchEvent(new CustomEvent('fx-context-open', { bubbles: true, detail: { target } }));
    if (menu.matches(':popover-open')) menu.hidePopover();
    menu.showPopover();
    const w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.insetInlineStart = Math.max(4, Math.min(x, innerWidth - w - 4)) + 'px';
    menu.style.insetBlockStart = Math.max(4, Math.min(y, innerHeight - h - 4)) + 'px';
    root.setAttribute('data-context-open', '');
  };
  menu.addEventListener('toggle', e => { if (e.newState === 'closed') { root.removeAttribute('data-context-open'); if (root.contains(document.activeElement) || document.activeElement === document.body || menu.contains(document.activeElement)) root.focus({ preventScroll: true }); } });
  root.addEventListener('contextmenu', e => { if (e.shiftKey && e.ctrlKey) return; e.preventDefault(); if (e.clientX === 0 && e.clientY === 0 && e.button !== 2) return; openAt(e.clientX, e.clientY, e.target); });
  root.addEventListener('keydown', e => {
    if (!((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu')) return;
    e.preventDefault();
    const t = e.target.closest?.('[data-context-target]') || e.target, r = t.getBoundingClientRect();
    openAt(r.left + Math.min(r.width / 2, 24), r.bottom - Math.min(r.height / 2, 8), t);
  });
  let timer, sx, sy;
  const clear = () => clearTimeout(timer);
  root.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; sx = e.clientX; sy = e.clientY; clear(); timer = setTimeout(() => openAt(sx, sy, e.target), 500); });
  root.addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8) clear(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) root.addEventListener(ev, clear);
}

// Kontekst menyu (4.147): <div class="fx-contextmenu" data-fx-contextmenu data-menu="<fx-menu id>"> ichida nishonlar .fx-contextmenu__target
// (tabindex="0", ixtiyoriy). Ochiladi: oʻng tugma (kursor joyida), uzoq bosish ~550 ms (barmoq), Shift+F10 yoki ContextMenu tugmasi (fokusdagi
// nishon ostida). Menyu — popover fx-menu (data-fx-menu): fokus birinchi bandga, ↑ ↓, Esc, tashqariga bosish — menu xulqida. Yopilganda fokus
// nishonga qaytadi. Hodisa «fx-contextmenu-open» {target, menu}; ilova menu.fxContextTarget'dan qaysi qator ekanini oladi.
function contextmenu(root) {
  const menu = document.getElementById(root.dataset.menu || '');
  if (!menu) return;
  menu.classList.add('fx-contextmenu__menu');
  let invoker = null, timer = 0, start = null;
  const open = (x, y, target) => {
    for (const t of root.querySelectorAll('[data-context-open]')) t.removeAttribute('data-context-open');
    invoker = target || root;
    target?.setAttribute('data-context-open', '');
    menu.fxContextTarget = target || null;
    menu.style.setProperty('--_x', `${x}px`); menu.style.setProperty('--_y', `${y}px`);
    if (menu.matches(':popover-open')) menu.hidePopover();
    menu.showPopover();
    // ekrandan chiqmasin
    const r = menu.getBoundingClientRect(), m = 8;
    if (r.right > innerWidth - m) menu.style.setProperty('--_x', `${Math.max(m, x - r.width)}px`);
    if (r.bottom > innerHeight - m) menu.style.setProperty('--_y', `${Math.max(m, y - r.height)}px`);
    root.dispatchEvent(new CustomEvent('fx-contextmenu-open', { bubbles: true, detail: { target: target || null, menu } }));
  };
  const targetOf = el => el?.closest?.('.fx-contextmenu__target');
  root.addEventListener('contextmenu', e => {
    e.preventDefault();
    const t = targetOf(e.target);
    if (e.clientX || e.clientY) open(e.clientX, e.clientY, t);
    else { const r = (t || root).getBoundingClientRect(); open(r.left + 8, r.bottom, t); }
  });
  root.addEventListener('keydown', e => {
    if (!((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu')) return;
    e.preventDefault();
    const t = targetOf(document.activeElement), r = (t || root).getBoundingClientRect();
    open(r.left + 8, r.bottom, t);
  });
  root.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    start = [e.clientX, e.clientY];
    const t = targetOf(e.target);
    timer = setTimeout(() => { timer = 0; open(start[0], start[1], t); navigator.vibrate?.(10); }, 550);
  });
  const cancel = () => { clearTimeout(timer); timer = 0; };
  root.addEventListener('pointermove', e => { if (timer && start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10) cancel(); });
  root.addEventListener('pointerup', cancel); root.addEventListener('pointercancel', cancel);
  menu.addEventListener('toggle', e => {
    if (e.newState !== 'closed') return;
    for (const t of root.querySelectorAll('[data-context-open]')) t.removeAttribute('data-context-open');
    if (invoker && (document.activeElement === document.body || menu.contains(document.activeElement) || !document.activeElement)) (invoker.matches('[tabindex], a, button') ? invoker : root).focus?.();
    invoker = null;
  });
}

// Suhbat oqimi: pastda boʻlsangiz yangi xabar/oqim matni avtomatik pastga tushadi; yuqoriga chiqsangiz — joyingiz saqlanadi va
// «↓ Yangi xabar» tugmasi (yangi xabarlar soni bilan) chiqadi. Ulanish: <div class="fx-conversation" data-fx-conversation>
// <div class="fx-conversation__log" role="log" aria-live="polite" tabindex="0"> … <button class="fx-conversation__jump" hidden>… <span data-count></span>.
// root.fxScrollToBottom() — qoʻlda pastga. Oqimli xabarga aria-busy="true" qoʻying (tugagach olib tashlang) — ekran oʻqigich butun oqimni takrorlamaydi.
function conversation(root) {
  const log = root.querySelector('.fx-conversation__log'), jump = root.querySelector('.fx-conversation__jump');
  if (!log) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const atBottom = () => log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  let stick = true, fresh = 0, lock = 0;
  const paint = () => {
    root.toggleAttribute('data-at-bottom', stick);
    if (stick) fresh = 0;
    if (jump) { jump.hidden = stick; const c = jump.querySelector('[data-count]'); if (c) c.textContent = fresh ? String(fresh) : ''; }
  };
  const toBottom = smooth => {
    stick = true; paint();
    if (smooth && !reduce) { clearTimeout(lock); lock = setTimeout(() => { lock = 0; stick = atBottom(); paint(); }, 700); }
    log.scrollTo({ top: log.scrollHeight, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  };
  root.fxScrollToBottom = () => toBottom(true);
  log.addEventListener('scroll', () => { if (lock) return; stick = atBottom(); paint(); }, { passive: true });
  jump?.addEventListener('click', () => toBottom(true));
  new MutationObserver(muts => {
    if (stick) { toBottom(false); return; }
    for (const m of muts) if (m.target === log) fresh += [...m.addedNodes].filter(n => n.nodeType === 1 && !n.matches('.fx-message-divider')).length;
    paint();
  }).observe(log, { childList: true, subtree: true, characterData: true });
  toBottom(false);
}

// Nusxa tugmasi: bosilsa matn clipboard'ga yoziladi, tugma 2 soniya data-state="copied" (✓), xatoda "error".
// Ulanish: <button class="fx-copy" data-fx-copy data-copy-target="#kod"> yoki data-copy="matn"; ichida <svg data-fx-icon="copy"> va <svg data-fx-icon="check">
// va <span class="fx-copy__status" role="status"> (e'lon matni); ixtiyoriy data-label-copied="Nusxalandi".
function copy(root) {
  const status = root.querySelector('.fx-copy__status');
  let timer;
  const set = (state, msg) => {
    root.dataset.state = state;
    if (status) status.textContent = msg;
    clearTimeout(timer);
    timer = setTimeout(() => { delete root.dataset.state; if (status) status.textContent = ''; }, 2000);
  };
  root.addEventListener('click', async () => {
    const target = root.dataset.copyTarget && document.querySelector(root.dataset.copyTarget);
    const text = root.dataset.copy ?? target?.innerText ?? target?.textContent ?? '';
    try {
      await navigator.clipboard.writeText(text.replace(/\n$/, ''));
      set('copied', root.dataset.labelCopied || 'Nusxalandi');
    } catch {
      set('error', root.dataset.labelError || 'Nusxa olib bölmadi');
    }
  });
}

// Teskari sanoq (4.88): <div class="fx-countdown" data-fx-countdown data-to="2026-11-01T00:00:00+05:00"> yoki data-seconds="90".
// Birliklar boshlanishda bir marta tanlanadi (kun bor boʻlsa kun·soat·daqiqa·soniya, aks holda soat yoki daqiqadan) — joy sakramaydi;
// data-units="dhms|hms|ms" bilan qat'iy; y — yil (365 kun): data-units="yd" → «1 yil · 354 kun» (soniyasiz birliklarda daqiqada bir yangilanadi). Ixtiyoriy: .fx-countdown__label, data-urgent="60" (oz qoldi chegarasi, soniya), data-done="Aksiya tugadi".
// Ekran oʻquvchi: ildiz role="timer" (oʻzi aytmaydi), alohida jonli hudud faqat 5 daq, 1 daq, 10 s qolganda va tugaganda gapiradi;
// ildizning aria-label'i har daqiqa yangilanadi. Hodisa: «fx-countdown-end». element.fxRestart(soniya | ISO).
function countdown(root) {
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

// Promo-kod (4.92): <div class="fx-coupon" data-fx-coupon> <div class="fx-coupon__form"> <input class="fx-input fx-coupon__input" name="promo">
//   <button class="fx-btn" data-coupon-apply>Qoʻllash</button> </div> <p class="fx-coupon__msg" aria-live="polite"></p> </div>
// (Forma ichida turishi mumkin — ichki <form> yoʻq, Enter tashqi formani yubormaydi.) Tekshiruv: ilova «fx-coupon-apply» hodisasini tinglaydi
// va e.preventDefault() qilib, server javobidan keyin e.detail.resolve({ ok, value: '−50 000 soʻm', message }) chaqiradi. Namuna uchun: data-codes='{"KUZ30":{"value":"−30 %"}}'.
// Natija: «fx-coupon-change» (detail {code, value} yoki {code: null}). Qoʻllangan chipdagi × olib tashlaydi, fokus maydonga qaytadi.
function coupon(root) {
  const input = root.querySelector('.fx-coupon__input'), btn = root.querySelector('[data-coupon-apply]');
  if (!input || !btn) return;
  let msg = root.querySelector('.fx-coupon__msg');
  if (!msg) { msg = document.createElement('p'); msg.className = 'fx-coupon__msg'; root.append(msg); }
  msg.setAttribute('aria-live', 'polite'); msg.id ||= 'fxcp' + Math.random().toString(36).slice(2, 7);
  input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), msg.id].filter(Boolean).join(' '));
  input.autocomplete = 'off'; input.spellcheck = false; input.setAttribute('autocapitalize', 'characters');
  let chip = root.querySelector('.fx-coupon__applied');
  if (!chip) {
    chip = document.createElement('div'); chip.className = 'fx-coupon__applied';
    chip.innerHTML = '<span class="fx-coupon__code"></span><span class="fx-coupon__value"></span><button type="button" class="fx-coupon__remove">×</button>';
    msg.before(chip);
  }
  const codes = (() => { try { return JSON.parse(root.dataset.codes || 'null'); } catch { return null; } })();
  const set = (state, text) => { if (state) root.dataset.state = state; else delete root.dataset.state; msg.textContent = text || ''; input.setAttribute('aria-invalid', String(state === 'error')); };
  const apply = () => {
    const code = input.value.trim().toUpperCase();
    if (!code) { set('error', 'Promo-kodni kiriting'); input.focus(); return; }
    input.value = code; btn.setAttribute('aria-busy', 'true'); btn.disabled = true; input.readOnly = true; set('loading', 'Tekşirilmoqda…');
    let settled = false;
    const resolve = r => {
      if (settled) return; settled = true;
      btn.removeAttribute('aria-busy'); btn.disabled = false; input.readOnly = false;
      if (!r || !r.ok) { set('error', r?.message || 'Bunday promo-kod yöq yoki muddati tugagan'); input.focus(); input.select(); return; }
      chip.querySelector('.fx-coupon__code').textContent = code;
      chip.querySelector('.fx-coupon__value').textContent = r.value || '';
      chip.querySelector('.fx-coupon__remove').setAttribute('aria-label', `Promo-kodni olib tashlash: ${code}`);
      set('applied', r.message || `${code} qöllandi${r.value ? ': ' + r.value : ''}`);
      chip.querySelector('.fx-coupon__remove').focus();
      root.dispatchEvent(new CustomEvent('fx-coupon-change', { bubbles: true, detail: { code, value: r.value || '' } }));
    };
    const ev = new CustomEvent('fx-coupon-apply', { bubbles: true, cancelable: true, detail: { code, resolve } });
    root.dispatchEvent(ev);
    if (!ev.defaultPrevented && codes) setTimeout(() => resolve(codes[code] ? { ok: true, ...codes[code] } : { ok: false }), 400);
    else if (!ev.defaultPrevented && !codes) resolve({ ok: false, message: 'Tekşiruv ulanmagan' });
  };
  btn.type = 'button';
  btn.addEventListener('click', apply);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); apply(); } });
  input.addEventListener('input', () => { if (root.dataset.state === 'error') set(null, ''); });
  chip.querySelector('.fx-coupon__remove').addEventListener('click', () => {
    set(null, 'Promo-kod olib taşlandi'); input.value = ''; input.focus();
    root.dispatchEvent(new CustomEvent('fx-coupon-change', { bubbles: true, detail: { code: null, value: '' } }));
  });
}

// Pul maydoni: minglar bo'sh joy bilan ajraladi (1 250 000), faqat raqam (data-decimals="2" bo'lsa kasr ham), tabular raqamlar.
// Qiymat: dataset.raw (formatsiz son, masalan «1250000»); forma yuborilganda server ham shuni oladi. Birlik («so'm») — input-group addon'ida. Ulanish: <input class="fx-input" data-fx-currency inputmode="numeric">.
function currency(root) {
  const dec = +root.dataset.decimals || 0, sep = ',';
  if (!root.inputMode) root.inputMode = dec ? 'decimal' : 'numeric';
  root.autocomplete = root.autocomplete || 'off';
  const group = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  // Ajratgichlarni tushunish (RX, FoxOS «Tölov», 24.10): yozganda bitta «.» yoki «,» — kasr; joylashtirish va boshlangʻich qiymatda
  // «1,000,000», «1.000.000», «1 000 000,50», «1.250.000,5», «12'500» ham: ikkala belgi boʻlsa — oxirgisi kasr; bitta belgi bir necha marta —
  // minglar; bitta belgidan keyin aynan 3 raqam va kasr 3 xonadan kam — minglar («1,000» → 1000)
  const ajrat = (s, aqlli) => {
    s = s.replace(/[^\d.,]/g, ''); if (!dec && !aqlli) return { i: s.replace(/[.,]/g, ''), f: undefined };
    const belgilar = s.match(/[.,]/g) || [];
    let k = -1; // kasr belgisi joyi
    if (belgilar.length) {
      const oxirgi = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
      if (!aqlli) k = s.search(/[.,]/);
      else if (new Set(belgilar).size > 1) k = oxirgi;
      else if (belgilar.length === 1 && !(s.length - oxirgi - 1 === 3 && dec < 3)) k = oxirgi;
      // bitta belgi + aynan 3 raqam (Oqil, 24.10): butun qism 0 — doim kasr (0.125); kasrli maydonda boshqasi noaniq («1.125» —
      // 1125 mi, 1,125 mi?) — jim tanlanmaydi; kasrsiz maydonda — minglar
      else if (belgilar.length === 1 && dec) { if (/^0*$/.test(s.slice(0, oxirgi))) k = oxirgi; else return { noaniq: true }; }
    }
    if (k < 0) return { i: s.replace(/[.,]/g, ''), f: undefined };
    // kasrsiz maydon: serverdan «1250000.00» kelsa — kasr tashlanadi (avval nuqta olib tashlanib 125000000 boʻlardi)
    if (!dec) return { i: s.slice(0, k).replace(/[.,]/g, ''), f: undefined };
    return { i: s.slice(0, k).replace(/[.,]/g, ''), f: s.slice(k + 1).replace(/[.,]/g, '').slice(0, dec) };
  };
  const run = e => {
    const raw = root.value, caret = root.selectionStart ?? raw.length, atEnd = caret >= raw.length;
    const count = s => (s.match(/[\d]/g) || []).length;
    // boshlangʻich qiymat mashina formatida boʻlsa (server/JS: 12650.125, 1250000.00) — nuqta har doim kasr, noaniqlik yoʻq
    const mashina = !e && /^\d+(\.\d+)?$/.test(raw.trim()) ? raw.trim().split('.') : null;
    const { i, f, noaniq } = mashina ? { i: mashina[0], f: dec && mashina[1] !== undefined ? mashina[1].slice(0, dec) : undefined } : ajrat(raw, !e || e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop' || e.inputType === 'insertReplacementText');
    // noaniq qiymat oʻzgarmasdan qoladi, forma yuborilmaydi (setCustomValidity), ekran oʻquvchi ham biladi (aria-invalid)
    root.setCustomValidity?.(noaniq ? `«${raw.trim()}» noaniq: mingmi yoki kasrmi? Minglarni boʻshliq bilan (1 125), kasrni vergul bilan (1,13) yozing.` : '');
    if (noaniq) { root.setAttribute('aria-invalid', 'true'); root.dataset.noaniq = ''; root.dataset.raw = ''; return; }
    if ('noaniq' in root.dataset) { delete root.dataset.noaniq; root.removeAttribute('aria-invalid'); }
    const ip = (i || '').replace(/^0+(?=\d)/, ''), bosh = ip === '' && f === undefined;
    const v = bosh ? '' : group(ip || (f !== undefined ? '0' : '')) + (f !== undefined ? sep + f : '');
    const before = count(raw.slice(0, caret));
    root.value = v; root.dataset.raw = bosh ? '' : (ip || '0') + (f !== undefined && f !== '' ? '.' + f : '');
    if (!atEnd) { let n = 0, p = 0; while (p < v.length && n < before) { if (/\d/.test(v[p])) n++; p++; } root.setSelectionRange(p, p); }
  };
  // forma yuborilganda server toza son oladi (1 000 000,50 → 1000000.50): FormData yasalganda («formdata» hodisasi — oddiy submit va
  // new FormData(form) ikkalasida ham) shu maydon qiymati dataset.raw bilan almashtiriladi; koʻrinishdagi qiymat oʻzgarmaydi
  root.form?.addEventListener('formdata', ev => { if (root.name && !root.disabled) ev.formData.set(root.name, root.dataset.raw ?? ''); });
  root.addEventListener('input', run);
  run();
}

// Maxsus kursor (4.59): <div class="fx-cursor" data-fx-cursor> … <span class="fx-cursor__pointer" aria-hidden="true">…</span></div>.
// Hudud ichida sichqoncha yursa, .fx-cursor__pointer kursor nuqtasiga (hududga nisbatan) koʻchadi va data-active qoʻyiladi;
// hududdan chiqsa — soʻnadi. Har harakatda sinxron (ikki CSS oʻzgaruvchi), rAF kerak emas. Belgi boʻlmasa — oʻzi
// yaratiladi (data-label matni bilan). Faqat sichqoncha; harakat kamaytirilsa belgi koʻrsatilmaydi (tizim kursori qoladi).
function cursor(root) {
  let ptr = root.querySelector(':scope > .fx-cursor__pointer');
  if (!ptr) {
    ptr = document.createElement('span');
    ptr.className = 'fx-cursor__pointer'; ptr.dataset.variant = 'bubble';
    ptr.innerHTML = '<span class="fx-cursor__label"></span>';
    ptr.firstChild.textContent = root.dataset.label || 'Köriş';
    root.append(ptr);
  }
  ptr.setAttribute('aria-hidden', 'true');
  const off = () => matchMedia('(pointer: coarse)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches || !!root.closest('[data-fx-motion="none"]');
  const move = e => {
    if (e.pointerType !== 'mouse' || off()) return;
    const r = root.getBoundingClientRect();
    root.style.setProperty('--fx-cursor-x', `${Math.round(e.clientX - r.left)}px`);
    root.style.setProperty('--fx-cursor-y', `${Math.round(e.clientY - r.top)}px`);
    root.dataset.active = '';
  };
  root.addEventListener('pointerenter', move);
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerleave', () => { delete root.dataset.active; delete root.dataset.pressed; });
  root.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') root.dataset.pressed = ''; });
  root.addEventListener('pointerup', () => delete root.dataset.pressed);
}

// Sana maydoni (#1): KK.OO.YYYY niqobi bilan yozib kiritiladi (nuqtalar oʻzi qoʻyiladi), toʻliq sana tekshiriladi (mavjudligi, min/max, oʻchirilgan kun).
// Ulanish: <span class="fx-input-group fx-dateinput" data-fx-dateinput data-value="2026-10-17" data-min data-max data-disabled data-off-days>
//   <input class="fx-input-group__control" name="tugilgan" inputmode="numeric" placeholder="KK.OO.YYYY"> </span>
// Formaga ISO (YYYY-MM-DD) yashirin input orqali ketadi (name matn maydonidan koʻchiriladi). «change» — yashirin inputdan (target.value = ISO),
// «fx-date» — ildizdan (detail.value). element.fxSetDate(iso) tashqaridan qoʻyadi. Xato matni maydon ichidagi .fx-hint ga yoziladi (rang yolgʻiz emas).
function dateinput(root) {
  const txt = root.querySelector('input:not([type="hidden"])');
  if (!txt || root.fxSetDate) return;
  let hid = root.querySelector('input[type="hidden"]');
  if (!hid) { hid = document.createElement('input'); hid.type = 'hidden'; root.append(hid); }
  if (txt.name) { hid.name = txt.name; txt.removeAttribute('name'); }
  const field = root.closest('.fx-field'), hint = field?.querySelector('.fx-hint'), hint0 = hint?.textContent;
  const dis = new Set((root.dataset.disabled || '').split(',').map(s => s.trim()).filter(Boolean));
  const off = new Set((root.dataset.offDays || '').split(',').map(s => +s.trim()).filter(Boolean));
  const fmt = digits => { const d = digits.slice(0, 8); let o = d.slice(0, 2); if (d.length > 2) o += '.' + d.slice(2, 4); if (d.length > 4) o += '.' + d.slice(4); return o; };
  const toIso = s => { const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(s); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
  function problem(iso) {
    const d = fxdParse(iso); if (!d) return 'Bunday sana yöq';
    const a = fxdParse(root.dataset.min), b = fxdParse(root.dataset.max);
    if (a && d < a) return `Sana ${fxdShow(a)} dan oldin bölmasin`;
    if (b && d > b) return `Sana ${fxdShow(b)} dan keyin bölmasin`;
    if (dis.has(iso) || off.has(fxdDow(d) + 1)) return 'Bu sana tanlanmaydi';
    return '';
  }
  function flag(msg) {
    txt.toggleAttribute('aria-invalid', !!msg); if (!msg) txt.removeAttribute('aria-invalid'); else txt.setAttribute('aria-invalid', 'true');
    if (field) field.toggleAttribute('data-invalid', !!msg);
    if (hint && hint0 != null) hint.textContent = msg || hint0;
  }
  function commit(iso) {
    if (hid.value === iso) return;
    hid.value = iso;
    hid.dispatchEvent(new Event('change', { bubbles: true }));
    root.dispatchEvent(new CustomEvent('fx-date', { bubbles: true, detail: { value: iso } }));
  }
  function sync(final) {
    const v = txt.value;
    if (!v) { flag(''); return commit(''); }
    if (v.length < 10) { flag(final ? 'Sanani KK.OO.YYYY koʻrinishida kiriting' : ''); return commit(''); }
    const iso = toIso(v), msg = iso ? problem(iso) : 'Sanani KK.OO.YYYY koʻrinishida kiriting';
    flag(msg); commit(msg ? '' : iso);
  }
  txt.addEventListener('input', () => {
    const pos = txt.selectionStart ?? txt.value.length, before = txt.value.slice(0, pos).replace(/\D/g, '').length;
    const f = fmt(txt.value.replace(/\D/g, '')); txt.value = f;
    let p = 0, c = 0; while (p < f.length && c < before) { if (/\d/.test(f[p])) c++; p++; }
    if (document.activeElement === txt) txt.setSelectionRange(p, p);
    sync(false);
  });
  txt.addEventListener('blur', () => sync(true));
  txt.addEventListener('change', e => e.stopPropagation());
  root.fxSetDate = iso => { const d = fxdParse(iso); txt.value = d ? fxdShow(d) : ''; if (d) flag(problem(iso)); else flag(''); commit(d && !problem(iso) ? iso : ''); };
  if (!txt.hasAttribute('placeholder')) txt.placeholder = 'KK.OO.YYYY';
  txt.setAttribute('inputmode', 'numeric'); txt.setAttribute('autocomplete', 'off'); txt.maxLength = 10;
  const init = root.dataset.value; if (init) { const d = fxdParse(init); if (d) { txt.value = fxdShow(d); hid.value = init; } }
  else if (txt.value) { txt.value = fmt(txt.value.replace(/\D/g, '')); const i = toIso(txt.value); if (i && !problem(i)) hid.value = i; }
}

// Sana tanlagich (#3): fx-dateinput (yozib kiritish) + tugma + popover ichida fx-calendar. Tanlansa maydon toʻladi va popover yopiladi;
// maydonga yozilsa kalendar ham yangilanadi. ↓ ochadi, Esc yopadi. Ulanish:
// <div class="fx-datepicker" data-fx-datepicker> <span class="fx-input-group fx-dateinput" data-fx-dateinput …> <input …> <button popovertarget="id"> </span>
//   <div class="fx-popover fx-datepicker__pop" popover id="id"> <div class="fx-calendar" data-footer="today clear"></div> </div> </div>
// Diqqat: ichki kalendarga data-fx-calendar BERILMAYDI — min/max/disabled ni maydondan olib, xulq oʻzi ulaydi.
// Tayyor sanalar (4.101): popover ichida <div class="fx-datepicker__body"><div class="fx-datepicker__presets"></div><div class="fx-calendar"></div></div>
//   va ildizda data-presets="bugun ertaga indinga dushanba hafta oy" — roʻyxat (listbox, ↑ ↓) xulq chizadi; mumkin boʻlmagan sana oʻchiq.
// Tabiiy til: ildizda data-natural — maydonga «ertaga», «ertaga 15:00», «3 kundan keyin», «keyingi juma», «25-oktabr» yozish mumkin;
//   ostida .fx-datepicker__guess taxmin koʻrsatadi, Enter yoki fokusdan chiqish qabul qiladi. Hodisa: «fx-date-natural» {value, time, text}.
const FXD_DAY_PRESETS = {
  bugun: ['Bugun', t => t], ertaga: ['Ertaga', t => fxdAddDays(t, 1)], indinga: ['Indinga', t => fxdAddDays(t, 2)],
  dushanba: ['Keyingi duşanba', t => fxdAddDays(t, 7 - fxdDow(t))], juma: ['Şu juma', t => fxdAddDays(t, (4 - fxdDow(t) + 7) % 7)],
  hafta: ['1 haftadan keyin', t => fxdAddDays(t, 7)], oy: ['1 oydan keyin', t => fxdAddMonths(t, 1)],
};
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
// Oʻzbekcha erkin yozuvdan sana (+ ixtiyoriy vaqt). Tushunmasa null.
function fxdNatural(str, today = fxdToday()) {
  // yozuvdan mustaqil: «keça», «kecha», «кеча» — bir xil (foxui/slug asciiLotin)
  const s = ' ' + fxSlugLib.asciiLotin(String(str)).replace(/\s+/g, ' ').trim() + ' ';
  let time = null; const tm = /(?:soat\s*)?(\d{1,2})[:.](\d{2})\b/.exec(s) || /soat\s*(\d{1,2})\b/.exec(s);
  if (tm && +tm[1] < 24 && +(tm[2] || 0) < 60) time = `${fxdPad(+tm[1])}:${fxdPad(+(tm[2] || 0))}`;
  const rest = tm ? s.replace(tm[0], ' ') : s;
  const days = ['dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba', 'yakshanba'];
  let d = null, m;
  if (/ bugun /.test(rest)) d = today;
  else if (/ (indinga|ertadan keyin|ertaga emas indinga) /.test(rest)) d = fxdAddDays(today, 2);
  else if (/ ertaga /.test(rest)) d = fxdAddDays(today, 1);
  else if (/ kecha /.test(rest)) d = fxdAddDays(today, -1);
  else if ((m = / (\d{1,3}) ?(kun|hafta|oy)(?:dan|da)? (?:keyin|song|ichida) /.exec(rest))) d = m[2] === 'oy' ? fxdAddMonths(today, +m[1]) : fxdAddDays(today, +m[1] * (m[2] === 'hafta' ? 7 : 1));
  else if (/ keyingi hafta /.test(rest)) d = fxdAddDays(today, 7 - fxdDow(today));
  else if (/ keyingi oy /.test(rest)) d = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  else if ((m = new RegExp(` (keyingi |shu )?(${days.join('|')})(?:ga|da)? `).exec(rest))) {
    // «juma», «keyingi juma» — bugundan keyingi eng yaqin juma; «shu juma» — bugun juma boʻlsa, bugun
    let n = (days.indexOf(m[2]) - fxdDow(today) + 7) % 7; if (n === 0 && m[1] !== 'shu ') n = 7;
    d = fxdAddDays(today, n);
  } else if ((m = / (\d{1,2})[- ]?(yan|fev|mar|apr|may|iyun|iyul|avg|sen|okt|noy|dek)[a-z]*(?: (\d{4}))? /.exec(rest))) {
    const mo = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'].indexOf(m[2]);
    const y = m[3] ? +m[3] : today.getFullYear(); d = new Date(y, mo, +m[1]);
    if (d.getMonth() !== mo) d = null; else if (!m[3] && d < today) d = new Date(y + 1, mo, +m[1]);
  }
  if (!d && time) d = today;
  return d ? { date: d, time } : null;
}
function datepicker(root) {
  const di = root.querySelector('[data-fx-dateinput]'), pop = root.querySelector('[popover]'), cal = root.querySelector('.fx-calendar'), btn = root.querySelector('[popovertarget]');
  const txt = di?.querySelector('input:not([type="hidden"])');
  if (!di || !pop || !cal || !txt || cal.fxSet) return;
  for (const k of ['min', 'max', 'disabled', 'offDays']) if (di.dataset[k]) cal.dataset[k] = di.dataset[k];
  const hid = () => di.querySelector('input[type="hidden"]');
  dateinput(di); calendar(cal);
  const val = () => hid()?.value || '';
  cal.fxSet(val());
  // Sana tanlanishi mumkinmi (min/max, oʻchirilgan kun, dam olish kuni) — dateinput bilan bir xil qoida
  const dis = new Set((di.dataset.disabled || '').split(',').map(s => s.trim()).filter(Boolean)), off = new Set((di.dataset.offDays || '').split(',').map(s => +s.trim()).filter(Boolean));
  const allowed = d => { const a = fxdParse(di.dataset.min), b = fxdParse(di.dataset.max); return !(a && d < a) && !(b && d > b) && !dis.has(fxdIso(d)) && !off.has(fxdDow(d) + 1); };
  // ---- Tayyor sanalar ----
  const list = root.querySelector('.fx-datepicker__presets');
  const marks = () => { for (const o of list?.children || []) o.setAttribute('aria-selected', String(o.dataset.date === val())); };
  if (list) {
    const keys = (root.dataset.presets || 'bugun ertaga dushanba hafta').split(/\s+/).filter(k => FXD_DAY_PRESETS[k]);
    list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Tayyor sanalar'); list.setAttribute('aria-orientation', 'vertical');
    list.innerHTML = keys.map((k, i) => { const d = FXD_DAY_PRESETS[k][1](fxdToday()); const ok = allowed(d);
      return `<button type="button" class="fx-datepicker__preset" role="option" data-date="${fxdIso(d)}" aria-selected="false" tabindex="${i ? -1 : 0}"${ok ? '' : ' disabled aria-disabled="true"'}>${FXD_DAY_PRESETS[k][0]}<span class="fx-datepicker__preset-date">${fxdPad(d.getDate())}.${fxdPad(d.getMonth() + 1)}, ${FXD_DAYS[fxdDow(d)]}</span></button>`; }).join('');
    list.addEventListener('click', e => { const o = e.target.closest('[data-date]'); if (!o || o.disabled) return; di.fxSetDate(o.dataset.date); pop.hidePopover(); txt.focus(); });
    list.addEventListener('keydown', e => {
      const items = [...list.children].filter(o => !o.disabled), i = items.indexOf(document.activeElement);
      const n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
      if (n === undefined || !items.length) return; e.preventDefault();
      const t = items[(n + items.length) % items.length]; for (const o of list.children) o.tabIndex = o === t ? 0 : -1; t.focus();
    });
  }
  pop.addEventListener('toggle', e => {
    btn?.setAttribute('aria-expanded', String(e.newState === 'open'));
    if (e.newState === 'open') { cal.fxSet(val()); marks(); cal.fxFocus(); }
  });
  cal.addEventListener('change', e => {
    if (e.target !== cal) return;
    di.fxSetDate(e.detail.value); pop.hidePopover(); txt.focus();
  });
  di.addEventListener('fx-date', e => { if (e.target === di) { cal.fxSet(e.detail.value); marks(); } });
  txt.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && !e.altKey && btn && !pop.matches(':popover-open')) { e.preventDefault(); btn.click(); } });
  btn?.setAttribute('aria-haspopup', 'dialog'); btn?.setAttribute('aria-expanded', 'false');
  pop.setAttribute('role', 'dialog'); if (!pop.hasAttribute('aria-label')) pop.setAttribute('aria-label', 'Sana tanlash');

  // ---- Tabiiy til: harf yozilganda dateinput niqobi chetlab oʻtiladi (capture bosqichida toʻxtatiladi) ----
  if (!root.hasAttribute('data-natural')) return;
  let guess = root.querySelector('.fx-datepicker__guess');
  if (!guess) { guess = document.createElement('p'); guess.className = 'fx-datepicker__guess'; root.append(guess); }
  guess.id ||= 'fxg' + Math.random().toString(36).slice(2, 7); guess.setAttribute('aria-live', 'polite');
  txt.setAttribute('aria-describedby', [txt.getAttribute('aria-describedby'), guess.id].filter(Boolean).join(' '));
  txt.maxLength = 40; txt.inputMode = 'text';
  if (!txt.getAttribute('placeholder') || txt.placeholder === 'KK.OO.YYYY') txt.placeholder = 'KK.OO.YYYY yoki «ertaga»';
  const words = () => /\p{L}/u.test(txt.value);
  let parsed = null;
  const show = () => {
    parsed = fxdNatural(txt.value);
    if (!parsed) { guess.dataset.state = 'error'; guess.textContent = 'Tuşunmadim. Masalan: ertaga, 3 kundan keyin, 25-oktabr'; return; }
    const okd = allowed(parsed.date); guess.dataset.state = okd ? 'ok' : 'error';
    guess.textContent = `${fxdNameLong(parsed.date)}${parsed.time ? ', soat ' + parsed.time : ''}${okd ? '' : ' — bu sana tanlanmaydi'}`;
  };
  const accept = () => {
    if (!parsed || !allowed(parsed.date)) return false;
    const iso = fxdIso(parsed.date), text = txt.value; di.fxSetDate(iso); guess.textContent = ''; delete guess.dataset.state;
    root.dispatchEvent(new CustomEvent('fx-date-natural', { bubbles: true, detail: { value: iso, time: parsed.time, text } }));
    parsed = null; return true;
  };
  di.addEventListener('input', e => { if (e.target !== txt) return; if (words()) { e.stopPropagation(); show(); } else { guess.textContent = ''; delete guess.dataset.state; } }, true);
  di.addEventListener('blur', e => { if (e.target === txt && words() && parsed && accept()) e.stopPropagation(); }, true);
  txt.addEventListener('keydown', e => { if (e.key === 'Enter' && words()) { e.preventDefault(); accept(); } });
}

// Sana oraligʻi (#4): tugma-maydon + popover: chapda tayyor oraliqlar (Bugun, Kecha, Oxirgi 7 kun, Shu oy…), oʻngda 2 oylik kalendar,
// pastda Bekor / Qoʻllash. Qoʻllash bosilganda: yashirin inputlar (<name>_dan, <name>_gacha, ISO) yangilanadi, maydonga «KK.OO.YYYY – KK.OO.YYYY» yoziladi,
// «fx-range» (detail {start, end}) va yashirin inputdan «change» yuboriladi. Ulanish:
// <div class="fx-daterange" data-fx-daterange data-name="davr" data-value="2026-10-01/2026-10-17" [data-presets="bugun kecha 7 30 oy otgan-oy yil"]>
//   <button type="button" class="fx-input fx-daterange__trigger" popovertarget="id"> <span class="fx-daterange__text" data-empty="Davrni tanlang"></span> </button>
//   <div class="fx-popover fx-daterange__pop" popover id="id"> <div class="fx-daterange__body"> <div class="fx-daterange__presets"></div> <div class="fx-calendar" data-mode="range" data-months="2"></div> </div>
//   <div class="fx-popover__actions"> <button type="button" class="fx-btn" data-act="cancel">Bekor</button> <button type="button" class="fx-btn" data-variant="primary" data-act="apply">Qoʻllash</button> </div> </div> </div>
const FXD_PRESETS = {
  'bugun': ['Bugun', t => [t, t]],
  'kecha': ['Keça', t => [fxdAddDays(t, -1), fxdAddDays(t, -1)]],
  '7': ['Oxirgi 7 kun', t => [fxdAddDays(t, -6), t]],
  '30': ['Oxirgi 30 kun', t => [fxdAddDays(t, -29), t]],
  'oy': ['Şu oy', t => [new Date(t.getFullYear(), t.getMonth(), 1), new Date(t.getFullYear(), t.getMonth() + 1, 0)]],
  'otgan-oy': ['Ötgan oy', t => [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)]],
  'yil': ['Şu yil', t => [new Date(t.getFullYear(), 0, 1), new Date(t.getFullYear(), 11, 31)]],
};
// Nisbiy oraliq + avto yangilash (4.102): data-relative="15m 1h 24h 7d" — roʻyxat boshida «Oxirgi 15 daqiqa / 1 soat / 24 soat…»;
// qoʻllanganda yashirin inputlar «now-15m» / «now», maydonda «Oxirgi 15 daqiqa», «fx-range» detail {start, end, relative, from, to} (from/to — hisoblangan ISO).
// data-refresh="off|10s|30s|1m|5m" — yonida «Yangilash» tanlovi; yoqilsa har N soniyada «fx-range-refresh» {from, to, relative} (sahifa yashirin boʻlsa toʻxtaydi),
// holat soʻz bilan: «har 30 s». element.fxRefresh(kalit) — tanlovni oʻzgartiradi.
const FXD_REL = { '5m': ['Oxirgi 5 daqiqa', 3e5], '15m': ['Oxirgi 15 daqiqa', 9e5], '30m': ['Oxirgi 30 daqiqa', 18e5], '1h': ['Oxirgi 1 soat', 36e5], '6h': ['Oxirgi 6 soat', 216e5], '24h': ['Oxirgi 24 soat', 864e5], '7d': ['Oxirgi 7 kun', 6048e5], '30d': ['Oxirgi 30 kun', 2592e6] };
const FXD_REFRESH = { off: ['Öçiq', 0], '10s': ['har 10 s', 1e4], '30s': ['har 30 s', 3e4], '1m': ['har 1 daq', 6e4], '5m': ['har 5 daq', 3e5] };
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
function daterange(root) {
  const btn = root.querySelector('.fx-daterange__trigger'), pop = root.querySelector('[popover]'), cal = root.querySelector('.fx-calendar'), list = root.querySelector('.fx-daterange__presets'), text = root.querySelector('.fx-daterange__text');
  if (!btn || !pop || !cal || cal.fxSet) return;
  const name = root.dataset.name, mk = suffix => { const i = document.createElement('input'); i.type = 'hidden'; if (name) i.name = name + suffix; root.append(i); return i; };
  const from = mk('_dan'), to = mk('_gacha');
  const apply = root.querySelector('[data-act="apply"]'), cancel = root.querySelector('[data-act="cancel"]');
  for (const k of ['min', 'max', 'disabled', 'offDays']) if (root.dataset[k]) cal.dataset[k] = root.dataset[k];
  cal.dataset.mode = 'range'; if (!cal.dataset.months) cal.dataset.months = '2';
  calendar(cal);
  const keys = (root.dataset.presets || 'bugun kecha 7 30 oy otgan-oy').split(/\s+/).filter(k => FXD_PRESETS[k]);
  const rels = root.hasAttribute('data-relative') ? (root.dataset.relative || '15m 1h 24h 7d').split(/\s+/).filter(k => FXD_REL[k]) : [];
  let rel = null, relPending = null;
  if (list) {
    list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Tayyor oraliqlar'); list.setAttribute('aria-orientation', 'vertical');
    list.innerHTML = rels.map(k => `<button type="button" class="fx-daterange__preset" role="option" data-rel="${k}" aria-selected="false" tabindex="-1">${FXD_REL[k][0]}</button>`).join('') +
      (rels.length && keys.length ? '<span class="fx-daterange__sep" role="separator"></span>' : '') +
      keys.map(k => `<button type="button" class="fx-daterange__preset" role="option" data-preset="${k}" aria-selected="false" tabindex="-1">${FXD_PRESETS[k][0]}</button>`).join('');
    const f0 = list.querySelector('[role="option"]'); if (f0) f0.tabIndex = 0;
  }
  const opts = () => [...(list?.querySelectorAll('[role="option"]') || [])];
  const resolveRel = k => { const t = new Date(); return { from: new Date(t - FXD_REL[k][1]).toISOString(), to: t.toISOString() }; };
  const label = (a, b) => rel ? FXD_REL[rel][0] : a && b ? (a === b ? fxdShow(fxdParse(a)) : `${fxdShow(fxdParse(a))} – ${fxdShow(fxdParse(b))}`) : '';
  const show = () => { const s = label(from.value, to.value); text.textContent = s || text.dataset.empty || 'Davrni tanlang'; btn.toggleAttribute('data-empty', !s); };
  const marks = () => {
    const { start, end } = cal.fxGet();
    for (const o of opts()) { if (o.dataset.rel) { o.setAttribute('aria-selected', String(o.dataset.rel === relPending)); continue; } const [a, b] = FXD_PRESETS[o.dataset.preset][1](fxdToday()); o.setAttribute('aria-selected', String(!relPending && fxdIso(a) === start && fxdIso(b) === end)); }
    if (apply) apply.disabled = !(relPending || (start && end));
  };
  const init = (root.dataset.value || '').split('/');
  const relInit = /^now-(\w+)$/.exec(init[0] || ''); if (relInit && FXD_REL[relInit[1]]) { rel = relInit[1]; from.value = init[0]; to.value = 'now'; }
  else if (init[0] && init[1] && fxdParse(init[0]) && fxdParse(init[1])) { from.value = init[0]; to.value = init[1]; }
  show();
  pop.addEventListener('toggle', e => {
    btn.setAttribute('aria-expanded', String(e.newState === 'open'));
    if (e.newState === 'open') { relPending = rel; if (rel) { const t = fxdToday(); cal.fxSet(fxdAddDays(t, -Math.max(0, Math.ceil(FXD_REL[rel][1] / 864e5) - 1)), t); } else cal.fxSet(from.value, to.value); marks(); cal.fxFocus(); }
  });
  cal.addEventListener('change', e => { if (e.target === cal) { relPending = null; marks(); } });
  cal.addEventListener('fx-range-start', () => { relPending = null; marks(); });
  list?.addEventListener('click', e => {
    const r = e.target.closest('[data-rel]');
    if (r) { relPending = r.dataset.rel; const t = fxdToday(); cal.fxSet(fxdAddDays(t, -Math.max(0, Math.ceil(FXD_REL[relPending][1] / 864e5) - 1)), t); return marks(); }
    const o = e.target.closest('[data-preset]'); if (!o) return;
    relPending = null; const [a, b] = FXD_PRESETS[o.dataset.preset][1](fxdToday()); cal.fxSet(a, b); marks();
  });
  list?.addEventListener('keydown', e => {
    const k = e.key, items = opts(), i = items.indexOf(document.activeElement); if (i < 0) return;
    const n = k === 'ArrowDown' ? i + 1 : k === 'ArrowUp' ? i - 1 : k === 'Home' ? 0 : k === 'End' ? items.length - 1 : null;
    if (n == null) return; e.preventDefault();
    const t = items[(n + items.length) % items.length]; for (const x of items) x.tabIndex = x === t ? 0 : -1; t.focus();
  });
  cancel?.addEventListener('click', () => pop.hidePopover());
  apply?.addEventListener('click', () => {
    if (relPending) {
      const s0 = `now-${relPending}`, changed = from.value !== s0 || to.value !== 'now'; rel = relPending; from.value = s0; to.value = 'now'; show(); pop.hidePopover(); btn.focus();
      if (changed) { from.dispatchEvent(new Event('change', { bubbles: true })); root.dispatchEvent(new CustomEvent('fx-range', { bubbles: true, detail: { start: s0, end: 'now', relative: rel, ...resolveRel(rel) } })); }
      return;
    }
    const { start, end } = cal.fxGet(); if (!start || !end) return;
    const changed = from.value !== start || to.value !== end || rel; rel = null; from.value = start; to.value = end; show(); pop.hidePopover(); btn.focus();
    if (changed) { from.dispatchEvent(new Event('change', { bubbles: true })); root.dispatchEvent(new CustomEvent('fx-range', { bubbles: true, detail: { start, end } })); }
  });
  // Avto yangilash
  if (root.hasAttribute('data-refresh')) {
    const box = document.createElement('label'); box.className = 'fx-daterange__refresh';
    box.innerHTML = `<span class="fx-sr-only">Avto yangilaş</span><select class="fx-select" data-size="sm">${Object.entries(FXD_REFRESH).map(([k, [t]]) => `<option value="${k}">${k === 'off' ? 'Yangilaş: öçiq' : t}</option>`).join('')}</select><span class="fx-daterange__live" aria-live="polite"></span>`;
    btn.after(box);
    const selEl = box.querySelector('select'), live = box.querySelector('.fx-daterange__live'); let timer = 0;
    const tick = () => { if (document.hidden) return; const d = rel ? { relative: rel, ...resolveRel(rel) } : { from: from.value, to: to.value, relative: null }; root.dispatchEvent(new CustomEvent('fx-range-refresh', { bubbles: true, detail: d })); };
    const setR = k => {
      if (!FXD_REFRESH[k]) k = 'off'; selEl.value = k; clearInterval(timer); timer = 0;
      const ms = FXD_REFRESH[k][1]; root.dataset.live = k; if (k === 'off') delete root.dataset.live;
      live.textContent = ms ? `Jonli · ${FXD_REFRESH[k][0]}` : '';
      if (ms && typeof setInterval === 'function') timer = fxUlanLib.takror(root, tick, ms);
    };
    selEl.addEventListener('change', () => setR(selEl.value));
    root.fxRefresh = setR; setR(root.dataset.refresh || 'off');
  }
  btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
  pop.setAttribute('role', 'dialog'); if (!pop.hasAttribute('aria-label')) pop.setAttribute('aria-label', 'Sana oraligʻini tanlash');
}

// Kunlar tasmasi (4.104): <div class="fx-daystrip" data-fx-daystrip data-value="2026-10-20" [data-name] [data-min] [data-max] [data-marks="ISO,ISO"]
//   [data-disabled="ISO,…"] [data-off-days="7"] [data-align="week|today"] aria-label="Bron sanasi"></div> — hamma narsani xulq chizadi.
// APG radio group: bitta Tab bekati, ← → kun (hafta chetidan oʻtsa — keyingi/oldingi hafta), Home/End — hafta boshi/oxiri, PgUp/PgDn — hafta,
// Boʻshliq/Enter — tanlaydi (strelka tanlovni ham suradi). ‹ › tugmalari — hafta. Hodisa «change» {value}; yashirin input (data-name).
// element.fxSetDay(iso). Kalendardagi fxd* yordamchilardan foydalanadi (foxui.js bitta modul).
function daystrip(root) {
  if (root.fxSetDay) return;
  const parse = s => fxdParse(s), min = parse(root.dataset.min), max = parse(root.dataset.max);
  const set = s => new Set((s || '').split(',').map(x => x.trim()).filter(Boolean));
  const marks = set(root.dataset.marks), dis = set(root.dataset.disabled), off = new Set([...set(root.dataset.offDays)].map(Number));
  const rolling = root.dataset.align === 'today';
  const isOff = d => dis.has(fxdIso(d)) || off.has(fxdDow(d) + 1) || (min && d < min) || (max && d > max);
  let sel = parse(root.dataset.value), focus = sel || fxdToday(), wantFocus = false;
  const anchorOf = d => rolling ? fxdAddDays(fxdToday(), Math.floor(Math.round((d - fxdToday()) / 864e5) / 7) * 7) : fxdAddDays(d, -fxdDow(d));
  let start = anchorOf(focus);
  let hid = root.querySelector('input[type="hidden"]');
  if (root.dataset.name && !hid) { hid = document.createElement('input'); hid.type = 'hidden'; hid.name = root.dataset.name; }
  const uid = 'fxds' + Math.random().toString(36).slice(2, 7);
  const chev = d => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function render() {
    const days = Array.from({ length: 7 }, (_, i) => fxdAddDays(start, i)), end = days[6], today = fxdToday();
    const t = start.getMonth() === end.getMonth() ? `${FXD_MONTHS[start.getMonth()]} ${start.getFullYear()}` : `${FXD_MONTHS[start.getMonth()]} – ${FXD_MONTHS[end.getMonth()]} ${end.getFullYear()}`;
    if (!days.some(d => d.getTime() === focus.getTime())) focus = days.find(d => !isOff(d)) || days[0];
    const head = `<div class="fx-daystrip__head"><p class="fx-daystrip__title" id="${uid}-t" aria-live="polite">${t}</p>` +
      `<button type="button" class="fx-daystrip__nav" data-week="-1" aria-label="Oldingi hafta"${min && fxdAddDays(start, -1) < min ? ' disabled' : ''}>${chev('M12 5l-5 5 5 5')}</button>` +
      `<button type="button" class="fx-daystrip__nav" data-week="1" aria-label="Keyingi hafta"${max && fxdAddDays(end, 1) > max ? ' disabled' : ''}>${chev('M8 5l5 5-5 5')}</button></div>`;
    const list = days.map(d => {
      const k = fxdIso(d), on = sel && d.getTime() === sel.getTime(), isT = d.getTime() === today.getTime(), o = isOff(d), m = marks.has(k);
      const lbl = `${fxdNameLong(d)}${isT ? ', bugun' : ''}${m ? ', bron bor' : ''}${o ? ', yopiq' : ''}`;
      return `<button type="button" class="fx-daystrip__day" role="radio" data-date="${k}" aria-checked="${!!on}" aria-label="${lbl}" tabindex="${d.getTime() === focus.getTime() ? 0 : -1}"${isT ? ' data-today' : ''}${m ? ' data-mark' : ''}${o ? ' aria-disabled="true"' : ''}>` +
        `<span class="fx-daystrip__dow" aria-hidden="true">${FXD_DAYS[fxdDow(d)]}</span><span class="fx-daystrip__num" aria-hidden="true">${d.getDate()}</span><span class="fx-daystrip__sub" aria-hidden="true">${isT ? 'Bugun' : o ? 'yopiq' : ''}</span></button>`;
    }).join('');
    root.innerHTML = head + `<div class="fx-daystrip__days" role="radiogroup" aria-labelledby="${uid}-t">${list}</div>`;
    if (hid) root.append(hid);
    if (wantFocus) { wantFocus = false; root.querySelector('.fx-daystrip__day[tabindex="0"]')?.focus(); }
  }
  const choose = d => {
    if (isOff(d)) return;
    const ch = !sel || sel.getTime() !== d.getTime(); sel = d; focus = d; if (hid) hid.value = fxdIso(d);
    wantFocus = true; render();
    if (ch) root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { value: fxdIso(d) } }));
  };
  const go = (d, pick) => {
    if ((min && d < min) || (max && d > max)) return;
    focus = d; if (d < start || d > fxdAddDays(start, 6)) start = anchorOf(d);
    if (pick && !isOff(d)) return choose(d);
    wantFocus = true; render();
  };
  root.addEventListener('click', e => {
    const w = e.target.closest('[data-week]'); if (w) { start = fxdAddDays(start, 7 * +w.dataset.week); focus = fxdAddDays(focus, 7 * +w.dataset.week); return render(); }
    const b = e.target.closest('.fx-daystrip__day'); if (b && root.contains(b)) choose(fxdParse(b.dataset.date));
  });
  root.addEventListener('keydown', e => {
    const b = e.target.closest?.('.fx-daystrip__day'); if (!b) return;
    const cur = fxdParse(b.dataset.date), k = e.key;
    const n = k === 'ArrowRight' ? fxdAddDays(cur, 1) : k === 'ArrowLeft' ? fxdAddDays(cur, -1) : k === 'PageDown' ? fxdAddDays(cur, 7) : k === 'PageUp' ? fxdAddDays(cur, -7)
      : k === 'Home' ? start : k === 'End' ? fxdAddDays(start, 6) : null;
    if (n) { e.preventDefault(); go(n, k.startsWith('Arrow')); }
    else if (k === ' ' || k === 'Enter') { e.preventDefault(); choose(cur); }
  });
  root.fxSetDay = iso => { const d = parse(iso); if (!d) return; sel = d; focus = d; start = anchorOf(d); if (hid) hid.value = iso; render(); };
  if (!root.hasAttribute('role')) root.setAttribute('role', 'group');
  if (hid && sel) hid.value = fxdIso(sel);
  render();
}

// Dialog xulqi (2.73 «yozib tasdiqlang»): kiritilgan matn kutilgan matnga aynan teng boʻlsagina tasdiq tugmasi faollashadi.
// Ulanish: <dialog class="fx-dialog" data-fx-dialog> ichida <input data-fx-dialog-match="kutilgan matn"> va
// <button data-fx-dialog-confirm disabled>. Dialog yopilganda maydon tozalanadi, tugma yana oʻchadi.
// Ustma-ust (4.154): data-stack'li dialog ustida boshqasi ochilsa, pastdagisiga data-behind="1|2", ustkisiga data-over qoʻyiladi.
// Sudraladigan (4.154): data-draggable — .fx-dialog__title (yoki .fx-dialog__head) sichqoncha/barmoq bilan, .fx-dialog__grip fokusda strelkalar
// (Shift — 4×), Home — markazga. Yopilganda markazga qaytadi. Ikkalasi ham data-fx-dialog bilan ulanadi.
function dialog(root) {
  fxdlgTrack(root);
  if (root.hasAttribute('data-draggable')) fxdlgDrag(root);
  const input = root.querySelector('[data-fx-dialog-match]'), btn = root.querySelector('[data-fx-dialog-confirm]');
  if (!input || !btn) return;
  const sync = () => { btn.disabled = input.value.trim() !== input.getAttribute('data-fx-dialog-match'); };
  input.addEventListener('input', sync);
  root.addEventListener('close', () => { input.value = ''; sync(); });
  sync();
}

const FXDLG_OPEN = [];
function fxdlgStack() {
  for (let i = FXDLG_OPEN.length - 1; i >= 0; i--) if (!FXDLG_OPEN[i].isConnected || !FXDLG_OPEN[i].open) FXDLG_OPEN.splice(i, 1);
  FXDLG_OPEN.forEach((d, i) => {
    const depth = FXDLG_OPEN.length - 1 - i;
    if (depth) d.dataset.behind = String(Math.min(depth, 2)); else delete d.dataset.behind;
    d.toggleAttribute('data-over', !depth && i > 0);
  });
}
function fxdlgTrack(d) {
  if (d._fxdlgTracked) return; d._fxdlgTracked = true;
  const sync = () => { const i = FXDLG_OPEN.indexOf(d); if (d.open && d.matches(':modal')) { if (i < 0) FXDLG_OPEN.push(d); } else if (i >= 0) { FXDLG_OPEN.splice(i, 1); delete d.dataset.behind; d.removeAttribute('data-over'); } fxdlgStack(); };
  new MutationObserver(sync).observe(d, { attributes: true, attributeFilter: ['open'] });
  if (d.open) sync();
}
function fxdlgDrag(d) {
  const handle = d.querySelector('.fx-dialog__head') || d.querySelector('.fx-dialog__title'), grip = d.querySelector('.fx-dialog__grip');
  let x = 0, y = 0;
  const set = (nx, ny) => {
    x = nx; y = ny; d.style.setProperty('--_dx', `${x}px`); d.style.setProperty('--_dy', `${y}px`);
    const r = d.getBoundingClientRect(), M = 8; let dx = 0, dy = 0;
    if (r.right > innerWidth - M) dx = innerWidth - M - r.right; if (r.left + dx < M) dx = M - r.left;
    if (r.bottom > innerHeight - M) dy = innerHeight - M - r.bottom; if (r.top + dy < M) dy = M - r.top;
    if (dx || dy) { x += dx; y += dy; d.style.setProperty('--_dx', `${x}px`); d.style.setProperty('--_dy', `${y}px`); }
  };
  handle?.addEventListener('pointerdown', e => {
    if (e.button !== 0 || (e.target.closest('button, a, input, select, textarea') && e.target.closest('button') !== grip)) return;
    e.preventDefault();
    const sx = e.clientX - x, sy = e.clientY - y; d.setAttribute('data-dragging', ''); handle.setPointerCapture?.(e.pointerId);
    const mv = ev => set(ev.clientX - sx, ev.clientY - sy);
    const up = ev => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); d.removeAttribute('data-dragging'); handle.releasePointerCapture?.(ev.pointerId); };
    handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
  });
  grip?.addEventListener('keydown', e => {
    const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === 'Home') { e.preventDefault(); set(0, 0); return; }
    if (!v) return; e.preventDefault(); const s = e.shiftKey ? 64 : 16; set(x + v[0] * s, y + v[1] * s);
  });
  new MutationObserver(() => { if (!d.open) { x = 0; y = 0; d.style.removeProperty('--_dx'); d.style.removeProperty('--_dy'); } }).observe(d, { attributes: true, attributeFilter: ['open'] });
}

// ---- Dasturiy dialoglar (4.112): HTML yozmasdan Promise qaytaradigan tasdiq / kiritish / xabar oynasi ----
// fxConfirm({ title, text, confirm, cancel, tone: 'danger', match }) → Promise<boolean>
// fxPrompt({ title, text, label, value, placeholder, type, required, confirm, cancel }) → Promise<string|null>
// fxAlert({ title, text, ok }) → Promise<void>
// Oyna mavjud fx-dialog qolipida quriladi (role="alertdialog" tasdiq va xabar uchun), Esc = bekor; yopilgach DOMdan olib tashlanadi,
// fokus oynani ochgan elementga qaytadi. Bir paytda bir nechta chaqirilsa — navbat bilan ochiladi.
let fxdlgQueue = Promise.resolve();
function fxdlgOpen(kind, o = {}) {
  const run = () => new Promise(resolve => {
    const opt = typeof o === 'string' ? { title: o } : o;
    const uid = 'fxq' + Math.random().toString(36).slice(2, 7), back = document.activeElement;
    const d = document.createElement('dialog');
    d.className = 'fx-dialog'; d.dataset.size = 'sm'; d.setAttribute('aria-labelledby', `${uid}-t`);
    if (kind !== 'prompt') d.setAttribute('role', 'alertdialog');
    if (opt.tone === 'danger') d.dataset.variant = 'alert';
    const h = document.createElement('h2'); h.className = 'fx-dialog__title'; h.id = `${uid}-t`; h.textContent = opt.title || (kind === 'alert' ? 'Diqqat' : kind === 'prompt' ? 'Qiymat kiriting' : 'Işonçingiz komilmi?');
    const body = document.createElement('div'); body.className = 'fx-dialog__body';
    if (opt.text) { const p = document.createElement('p'); p.id = `${uid}-d`; p.style.margin = '0'; p.textContent = opt.text; body.append(p); d.setAttribute('aria-describedby', p.id); }
    let input = null;
    if (kind === 'prompt' || opt.match) {
      const wrap = document.createElement('div'); wrap.className = opt.match ? 'fx-dialog__confirm' : 'fx-field';
      if (!opt.match) wrap.style.marginBlockStart = 'var(--fx-space-4)';
      const lab = document.createElement('label'); lab.className = opt.match ? 'fx-dialog__confirm-label' : 'fx-label'; lab.htmlFor = `${uid}-i`;
      if (opt.match) { lab.append('Tasdiqlaş uçun '); const c = document.createElement('code'); c.textContent = opt.match; lab.append(c, ' deb yozing'); } else lab.textContent = opt.label || opt.title || 'Qiymat';
      input = document.createElement('input'); input.className = 'fx-input'; input.id = `${uid}-i`; input.autocomplete = 'off';
      input.type = opt.type || 'text'; if (opt.placeholder) input.placeholder = opt.placeholder; if (opt.value != null) input.value = opt.value; if (opt.required) input.required = true;
      wrap.append(lab, input); body.append(wrap);
    }
    const form = document.createElement('form'); form.method = 'dialog'; form.className = 'fx-dialog__actions';
    const mk = (txt, val, variant) => { const b = document.createElement('button'); b.className = 'fx-btn'; b.value = val; b.textContent = txt; if (variant) b.dataset.variant = variant; return b; };
    const ok = mk(opt.confirm || opt.ok || (kind === 'alert' ? 'Tuşunarli' : kind === 'prompt' ? 'Saqlaş' : 'Tasdiqlaş'), 'ok', opt.tone === 'danger' ? 'danger' : 'primary');
    let cancel = null;
    if (kind !== 'alert') { cancel = mk(opt.cancel || 'Bekor qiliş', 'cancel'); cancel.type = 'button'; form.append(cancel); }
    form.append(ok);
    if (input) {
      const sync = () => { ok.disabled = opt.match ? input.value.trim() !== opt.match : !!opt.required && !input.value.trim(); };
      input.addEventListener('input', sync); sync();
    }
    d.append(h, body, form);
    // Xavfli amalda fokus «Bekor qilish»da (tasodifiy Enter oʻchirmasin), kiritishda — maydonda, qolganida — asosiy tugmada
    (opt.tone === 'danger' && cancel ? cancel : input || ok).autofocus = true;
    // Natija «close» hodisasini kutmasdan beriladi (bir marta); tashqaridan d.close() qilinsa ham ishlaydi
    let done = false;
    const finish = val => {
      if (done) return; done = true;
      if (d.open) d.close(val);
      const yes = val === 'ok';
      resolve(kind === 'confirm' ? yes : kind === 'prompt' ? (yes ? input.value : null) : undefined);
      setTimeout(() => d.remove(), 400);
      if (back && back.isConnected && typeof back.focus === 'function') back.focus();
    };
    cancel?.addEventListener('click', () => finish('cancel'));
    form.addEventListener('submit', e => { e.preventDefault(); if (ok.disabled) return; if (input && !opt.match && !input.checkValidity()) { input.reportValidity(); return; } finish('ok'); });
    d.addEventListener('cancel', e => { e.preventDefault(); finish('cancel'); });
    d.addEventListener('close', () => finish(d.returnValue === 'ok' ? 'ok' : 'cancel'));
    document.body.append(d);
    fxdlgTrack(d); // ustma-ust: fxConfirm data-stack'li dialog ustida ochilsa, u orqaga ketadi
    d.returnValue = '';
    d.showModal();
  });
  const p = fxdlgQueue.then(run);
  fxdlgQueue = p.catch(() => {});
  return p;
}
export function fxConfirm(o) { return fxdlgOpen('confirm', o); }
export function fxPrompt(o) { return fxdlgOpen('prompt', o); }
export function fxAlert(o) { return fxdlgOpen('alert', o); }
if (typeof window !== 'undefined') Object.assign(window, { fxConfirm, fxPrompt, fxAlert });

// Prujinali sudrash (4.34): <article class="fx-card" data-fx-drag data-axis="x" data-release="dismiss" tabindex="0">.
// Sudralayotganda element koʻrsatkichga yopishadi (--fx-drag-x/y). Qoʻyib yuborilganda: tezlik (px/ms) oxirgi ~100 ms'dan olinadi;
// dismiss — siljish eni/boʻyining 40 %idan yoki tezlik 0,6 px/ms dan oshsa, element shu tomonga uchadi va «fx-drag-dismiss»
// (detail: {direction}) hodisasi chiqadi (preventDefault — qaytaradi); aks holda inersiya bilan biroz davom etib (glide),
// prujina bilan 0 ga qaytadi va «fx-drag-return» chiqadi. Klaviatura: strelkalar elementni turtib qoʻyadi va qaytaradi;
// data-release="dismiss"da Delete/Backspace — yopadi. Harakat kamaytirilsa inersiya yoʻq. Ichidagi tugma/havoladan sudralmaydi.
function drag(root) {
  const axis = root.dataset.axis || 'x';
  const dismissable = root.dataset.release === 'dismiss';
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.closest('[data-fx-motion="none"]');
  const set = (x, y) => { root.style.setProperty('--fx-drag-x', `${Math.round(x)}px`); root.style.setProperty('--fx-drag-y', `${Math.round(y)}px`); };
  // CSS oʻtishi tugashini kutadi: davomiylik hisoblangan qiymatdan (0 boʻlsa — darhol)
  const after = fn => { const ms = Math.max(...getComputedStyle(root).transitionDuration.split(',').map(s => parseFloat(s) * (s.includes('ms') ? 1 : 1000))); setTimeout(fn, ms + 20); };
  let timer = 0;
  const settle = (x = 0, y = 0) => {
    delete root.dataset.armed;
    if (still() || (!x && !y)) { delete root.dataset.phase; set(0, 0); root.dispatchEvent(new CustomEvent('fx-drag-return', { bubbles: true })); return; }
    root.dataset.phase = 'glide'; set(x, y);
    after(() => { delete root.dataset.phase; set(0, 0); root.dispatchEvent(new CustomEvent('fx-drag-return', { bubbles: true })); });
  };
  const dismiss = dir => {
    const ev = new CustomEvent('fx-drag-dismiss', { bubbles: true, cancelable: true, detail: { direction: dir } });
    if (!root.dispatchEvent(ev)) { settle(); return; }
    const r = root.getBoundingClientRect(), far = (axis === 'y' ? r.height : r.width) * 1.5;
    const s = { left: [-far, 0], right: [far, 0], up: [0, -far], down: [0, far] }[dir];
    root.dataset.phase = 'dismiss'; delete root.dataset.armed; set(...s);
    after(() => { root.hidden = true; root.dispatchEvent(new CustomEvent('fx-drag-dismissed', { bubbles: true, detail: { direction: dir } })); });
  };
  const dirOf = (dx, dy) => (axis === 'y' || (axis === 'both' && Math.abs(dy) > Math.abs(dx)) ? (dy < 0 ? 'up' : 'down') : (dx < 0 ? 'left' : 'right'));
  let start = null, samples = [], dx = 0, dy = 0;
  root.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button, a, input, select, textarea, [contenteditable]') || root.dataset.phase === 'dismiss') return;
    clearTimeout(timer); delete root.dataset.phase;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId }; samples = [{ t: e.timeStamp, x: 0, y: 0 }]; dx = dy = 0;
    try { root.setPointerCapture(e.pointerId); } catch {}
  });
  root.addEventListener('pointermove', e => {
    if (!start || e.pointerId !== start.id) return;
    let mx = axis === 'y' ? 0 : e.clientX - start.x, my = axis === 'x' ? 0 : e.clientY - start.y;
    if (!root.dataset.dragging) { if (Math.hypot(mx, my) < 4) return; root.dataset.dragging = ''; }
    // qaytariladigan elementda qarshilik: uzoqlashgan sari sekinlashadi (rezina)
    if (!dismissable) { const k = v => Math.sign(v) * (Math.abs(v) ** 0.82); mx = k(mx); my = k(my); }
    dx = mx; dy = my; set(dx, dy);
    samples.push({ t: e.timeStamp, x: dx, y: dy }); samples = samples.filter(s => e.timeStamp - s.t < 100);
    if (dismissable) { const r = root.getBoundingClientRect(); root.toggleAttribute('data-armed', Math.abs(axis === 'y' ? dy : dx) > (axis === 'y' ? r.height : r.width) * 0.4); }
  });
  const end = e => {
    if (!start || (e.pointerId !== undefined && e.pointerId !== start.id)) return;
    const wasDragging = root.dataset.dragging != null; start = null; delete root.dataset.dragging;
    if (!wasDragging) return;
    const a = samples[0], b = samples[samples.length - 1], dt = Math.max(16, b.t - a.t);
    const vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt;
    const r = root.getBoundingClientRect();
    if (dismissable) {
      const far = axis === 'y' ? Math.abs(dy) > r.height * 0.4 : Math.abs(dx) > r.width * 0.4;
      const fast = Math.abs(axis === 'y' ? vy : vx) > 0.6 && Math.sign(axis === 'y' ? vy : vx) === Math.sign(axis === 'y' ? dy : dx);
      if (far || fast) { dismiss(dirOf(dx, dy)); return; }
    }
    // inersiya: ~120 ms tezlik bilan davom etadi, keyin prujina qaytaradi
    settle(dx + vx * 120, dy + vy * 120);
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
  root.addEventListener('lostpointercapture', end);
  root.addEventListener('click', e => { if (Math.hypot(dx, dy) > 4) { e.preventDefault(); e.stopPropagation(); dx = dy = 0; } }, true);
  root.addEventListener('keydown', e => {
    if (e.target !== root) return;
    const step = 24, k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (k && (axis === 'both' || (axis === 'x') === (k[1] === 0))) { e.preventDefault(); settle(...k); return; }
    if (dismissable && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); dismiss(axis === 'y' ? 'down' : 'right'); }
  });
}

// Fayl maydoni: sudrab olib kelinganda data-over, tashlanganda fayllar input'ga yoziladi, tanlangan fayllar nomi
// [data-files] ichida ko'rsatiladi. Ulanish: <label class="fx-dropzone" data-fx-dropzone> <input type="file">.
// Buferdan joylash va papka (4.105): data-paste — dropzone fokusda yoki ustida turganda Ctrl+V bilan skrinshot/fayl qoʻshiladi
// (data-paste="page" — sahifaning istalgan joyida); papka tashlansa ichidagi hamma fayl (ichki papkalar bilan) olinadi;
// [data-folder] tugma papka tanlash oynasini ochadi. Fayllar input.files ga yoziladi (accept boʻyicha saralanadi) va «change» yuboriladi.
// Hodisa: «fx-dropzone-files» (detail {files, source: drop|paste|folder|pick}).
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
function dropzone(root) {
  const input = root.querySelector('input[type="file"]'), out = root.querySelector('[data-files]');
  const show = () => { if (out) { const f = [...(input?.files || [])]; out.textContent = f.length > 3 ? `${f.length} ta fayl: ${f.slice(0, 2).map(x => x.name).join(', ')} va yana ${f.length - 2} ta` : f.map(x => x.name).join(', '); } };
  for (const t of ['dragenter', 'dragover']) root.addEventListener(t, e => { e.preventDefault(); root.setAttribute('data-over', ''); });
  for (const t of ['dragleave', 'drop']) root.addEventListener(t, () => root.removeAttribute('data-over'));
  // accept="image/*,.pdf" boʻyicha tekshiruv; mos kelmagan fayl tashlanadi (xabar hodisada)
  const accepts = f => { const a = (input?.accept || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean); if (!a.length) return true;
    const n = f.name.toLowerCase(), t = (f.type || '').toLowerCase(); return a.some(x => x.startsWith('.') ? n.endsWith(x) : x.endsWith('/*') ? t.startsWith(x.slice(0, -1)) : t === x); };
  const put = (files, source) => {
    if (!input) return;
    const ok = files.filter(accepts), dt = new DataTransfer();
    // Joylash mavjud roʻyxatga qoʻshadi (bir nechta skrinshot ketma-ket), tashlash va papka — almashtiradi
    for (const f of [...(input.multiple && source === 'paste' ? input.files : []), ...(input.multiple ? ok : ok.slice(0, 1))]) dt.items.add(f);
    input.files = dt.files;
    root.dispatchEvent(new CustomEvent('fx-dropzone-files', { bubbles: true, detail: { files: ok, rejected: files.length - ok.length, source } }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  // Papka: webkitGetAsEntry orqali ichma-ich oʻqiladi
  const walk = entry => new Promise(res => {
    if (!entry) return res([]);
    if (entry.isFile) return entry.file(f => res([f]), () => res([]));
    const r = entry.createReader(), all = [];
    const more = () => r.readEntries(async es => { if (!es.length) return res((await Promise.all(all.map(walk))).flat()); all.push(...es); more(); }, () => res([]));
    more();
  });
  root.addEventListener('drop', async e => {
    e.preventDefault(); const items = [...(e.dataTransfer?.items || [])];
    const entries = items.map(i => i.webkitGetAsEntry?.()).filter(Boolean);
    if (entries.some(x => x.isDirectory)) put((await Promise.all(entries.map(walk))).flat(), 'folder');
    else if (e.dataTransfer?.files?.length) put([...e.dataTransfer.files], 'drop');
  });
  // Buferdan joylash: nomsiz skrinshotga oʻqiladigan nom beriladi (skrinshot-2026-10-18-1430.png)
  if (root.hasAttribute('data-paste')) {
    const target = root.dataset.paste === 'page' ? document : root;
    let hot = false;
    root.addEventListener('pointerenter', () => { hot = true; }); root.addEventListener('pointerleave', () => { hot = false; });
    fxUlanLib.tingla(root, document, 'paste', e => {
      if (target === root && !hot && !root.contains(document.activeElement)) return;
      const files = [...(e.clipboardData?.files || [])]; if (!files.length) return;
      e.preventDefault();
      const d = new Date(), p = n => String(n).padStart(2, '0'), stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
      put(files.map((f, i) => (!f.name || f.name === 'image.png') && f.type.startsWith('image/') ? new File([f], `skrinshot-${stamp}${i ? '-' + (i + 1) : ''}.${f.type.split('/')[1] || 'png'}`, { type: f.type }) : f), 'paste');
    });
  }
  // Papka tanlash tugmasi: alohida yashirin input (webkitdirectory) — natija asosiy inputga qoʻshiladi
  const fb = root.querySelector('[data-folder]') || root.parentElement?.querySelector(`[data-folder="${root.id}"]`);
  if (fb && input) {
    const dirIn = document.createElement('input'); dirIn.type = 'file'; dirIn.webkitdirectory = true; dirIn.multiple = true; dirIn.hidden = true; dirIn.tabIndex = -1;
    fb.after(dirIn);
    fb.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); dirIn.click(); });
    dirIn.addEventListener('change', () => { put([...dirIn.files], 'folder'); dirIn.value = ''; });
  }
  input?.addEventListener('change', show);
}

// Effektlar xulqi (4.52 spotlight, 4.56 beam, 4.54 glare — faqat CSS, 4.55 direction): konteynerga data-fx-effects qoʻyiladi, ichidagi [data-fx] yuzalar boshqariladi.
// 1) Kursor koordinatasi: sichqoncha konteyner ichida yursa, har [data-fx~="spotlight"] yuzaga oʻziga nisbatan --fx-mx/--fx-my
//    yoziladi (rAF bilan, kadrda bir marta) va data-lit qoʻyiladi — kursor yaqinidagi qoʻshni kartalar chegarasi ham yonadi.
//    Barmoq/qalamda ishlamaydi (hover yoʻq). 2) Cheksiz effektlar (beam) faqat koʻrinishda: ekrandan chiqsa data-paused.
// Ulanish: <div data-fx-effects> <article class="fx-card" data-fx="spotlight beam">…</article> … </div>
function effects(root) {
  const surfaces = sel => [...(root.matches(sel) ? [root] : []), ...root.querySelectorAll(sel)];
  let raf = 0, px = 0, py = 0;
  const paint = () => {
    raf = 0;
    for (const el of surfaces('[data-fx~="spotlight"]')) {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--fx-mx', `${Math.round(px - r.left)}px`);
      el.style.setProperty('--fx-my', `${Math.round(py - r.top)}px`);
    }
  };
  const lit = on => { for (const el of surfaces('[data-fx~="spotlight"]')) el.toggleAttribute('data-lit', on); };
  root.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY;
    if (!raf) raf = requestAnimationFrame(paint);
  }, { passive: true });
  root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { px = e.clientX; py = e.clientY; paint(); lit(true); } });
  root.addEventListener('pointerleave', () => lit(false));
  // 4.55 yoʻnalishni sezuvchi hover: kirgan/chiqqan tomon (eng yaqin chet, oʻlchamga nisbatan) → data-from, koʻrinish → data-in.
  // Kirishda qoplama oʻtishsiz oʻsha tomonga qoʻyiladi (data-snap + reflow), keyin sirpanib chiqadi. Faqat sichqoncha.
  for (const el of surfaces('[data-fx~="direction"]')) {
    const side = e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'bottom' : 'top'); };
    el.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; el.dataset.snap = ''; el.dataset.from = side(e); void el.offsetWidth; delete el.dataset.snap; el.dataset.in = ''; });
    el.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; el.dataset.from = side(e); delete el.dataset.in; });
  }
  // cheksiz animatsiya — faqat koʻrinish maydonida
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(list => { for (const e of list) e.target.toggleAttribute('data-paused', !e.isIntersecting); });
  for (const el of surfaces('[data-fx]')) io.observe(el);
}

// Matn ichidagi emoji: `data-fx-emoji` qoʻyilgan element ichida (masalan, xabarlar roʻyxati) emoji belgilari Noto 3D rasmga almashadi
// (data-set="noto3d"; standart "native" — belgi qoladi) va faqat 1–3 emojidan iborat xabar (`.fx-message`) `data-emoji="1…3"` oladi — katta koʻrinish.
// Rasm: <img class="fx-emoji" alt="😂"> — copy qilganda belgi chiqadi; oʻlcham CSS'da (satr balandligi oʻzgarmaydi, CLS 0); yuklanmasa — belgi qaytadi.
// Xavfsiz: faqat matn tugunlari almashadi, HTML qurilmaydi. Keyin qoʻshilgan xabarlar ham koʻriladi (kuzatuvchi faqat shu element ichida).
// Baza: eng yaqin [data-emoji-base] (standart «/emoji», faqat oʻz origin). Server tomonda: foxui/emoji → faqatEmoji(matn).
// @lib-boshi emoji
var fxEmojiLib = fxEmojiLib || (() => {
// Emoji yadrosi — ota yordamçi (Ustoz 18.11: «Telegramga öxşaş çat yasamoqçi bölsam, emoji pack qayerdan olaman?»).
// Matndagi emoji belgilarini topadi, Noto 3D rasm manzilini yasaydi, matn tugunlarini <img alt="😂"> ga almaştiradi.
// Rasmlar — Google Noto 3D (github.com/googlefonts/noto-emoji, 3D/png; Apache 2.0), manba va töplam versiyasi qadalgan: scripts/emoji.mjs.
// Xavfsizlik: HTML qurilmaydi (createElement), faqat matn tugunlari; manzil faqat kod nuqtalaridan ([0-9a-f_]); baza — faqat öz origin.
//
//   import { emojiRasm, faqatEmoji, emojiManzil } from 'foxui/emoji';
//   emojiRasm(document.querySelector('.chat-log'));          // matndagi emojilar → <img class="fx-emoji" alt="😂">
//   faqatEmoji('😂👍')                                        // 2 — xabar faqat 1–3 emojidan iborat (aks holda 0)
//   emojiManzil('👍🏽', { olcham: 128 })                       // '/emoji/noto3d/99701e07/128/1f44d_1f3fd.webp'

/** Töplam papkasi: noto3d/<manba commit'ining 8 belgisi>. Build emoji/emoji.json bilan solişytiradi (mos kelmasa — xato). */
const TOPLAM = 'noto3d/99701e07';
/** Rasm ölçamlari (px): 72 — panel va matn içi, 128 — «faqat emoji» xabar. */
const OLCHAMLAR = [72, 128];

// Bitta emoji: bayroq (2 ta hudud belgisi) · tugma qalpoği · tegli bayroq · asos (+ teri rangi yoki FE0F) va ZWJ zanjiri.
// Matn körinişidagi belgilar (©, ™, ↔ — FE0F'siz) emoji hisoblanmaydi: ular matn bölib qoladi.
// YANGI — emoji bloklaridagi yangi belgilar (Unicode 17–18): brauzer jadvali eskiroq bölsa ham taniladi (bu oraliqlarda matn körinişli belgi yöq).
const YANGI = '[\\u{1F6D5}-\\u{1F6DF}\\u{1F900}-\\u{1F9FF}\\u{1FA70}-\\u{1FAFF}]';
const BIR = `(?:(?:\\p{Emoji_Modifier_Base}|${YANGI})\\p{Emoji_Modifier}|\\p{Emoji_Presentation}|${YANGI}|\\p{Extended_Pictographic}\\uFE0F)`;
const EMOJI = `\\p{Regional_Indicator}{2}|[#*0-9]\\uFE0F\\u20E3|\\u{1F3F4}[\\u{E0020}-\\u{E007E}]+\\u{E007F}|${BIR}(?:\\u200D(?:\\p{Emoji_Modifier_Base}\\p{Emoji_Modifier}|\\p{Extended_Pictographic}\\uFE0F?))*`;
/** Matndan emojilarni topuvçi yangi RegExp (g, u) — har çaqiruvda yangi nusxa (lastIndex aralaşmaydi). */
const emojiRe = () => new RegExp(EMOJI, 'gu');

/** Emoji → fayl nomi negizi: kod nuqtalari (kiçik hex, «_» bilan), FE0F tuşadi. «😂» → «1f602». */
function emojiKod(e) {
  return [...String(e)].map(c => c.codePointAt(0)).filter(c => c !== 0xfe0f).map(c => c.toString(16).padStart(4, '0')).join('_');
}

/** Baza manzili faqat öz origin: «/emoji», «./emoji», «../emoji». Taşqi manzil (https://…, //cdn…) rad etiladi → standart «/emoji». */
function emojiBaza(baza) {
  const b = String(baza ?? '').trim().replace(/\/+$/, '');
  return b && /^(?:\/(?!\/)|\.\.?\/)[\w\-./]*$/.test(b + '/') ? b : '/emoji';
}

/** Rasm manzili: <baza>/<töplam>/<ölçam>/<kod>.webp */
function emojiManzil(e, { baza, olcham = 72, toplam = TOPLAM } = {}) {
  return `${emojiBaza(baza)}/${/^[\w-]+\/[0-9a-f]{8}$/.test(toplam) ? toplam : TOPLAM}/${OLCHAMLAR.includes(+olcham) ? +olcham : 72}/${emojiKod(e)}.webp`;
}

/** Matn faqat 1…max ta emojidan (va böş joydan) iboratmi: soni, aks holda 0. */
function faqatEmoji(matn, max = 3) {
  const s = String(matn ?? '').replace(/\s+/g, '');
  if (!s || s.length > max * 40) return 0;
  const re = emojiRe(); let n = 0, i = 0;
  for (let m; (m = re.exec(s));) { if (m.index !== i) return 0; i = re.lastIndex; if (++n > max) return 0; }
  return i === s.length ? n : 0;
}

/** Bitta emoji uçun <img>: alt — asl belgi (copy'da belgi çiqadi), ölçam CSS'da (.fx-emoji), width/height — nisbat uçun (CLS 0). Yuklanmasa — belgi qaytadi. */
function emojiImg(e, { baza, olcham = 72, toplam, doc = document } = {}) {
  const img = doc.createElement('img');
  img.className = 'fx-emoji'; img.alt = e; img.width = img.height = olcham; img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false;
  // yuklanmasa — belgi qaytadi; data-emoji-skip: emojiRasm uni qayta rasmga aylantirmaydi (cheksiz aylanma boʻlmasin)
  img.addEventListener('error', () => { const sp = doc.createElement('span'); sp.setAttribute('data-emoji-skip', ''); sp.textContent = e; img.replaceWith(sp); }, { once: true });
  img.src = emojiManzil(e, { baza, olcham, toplam });
  return img;
}

const OTKAZ = 'script, style, textarea, input, select, code, pre, kbd, samp, svg, [contenteditable], [data-emoji-skip]';
/** root içidagi matn tugunlarida emojilarni rasmga almaştiradi. Qaytaradi: almaştirilgan emojilar soni. Qayta çaqirsa — faqat yangi matn. */
function emojiRasm(root, { baza, olcham = 72, toplam } = {}) {
  if (!root) return 0;
  const doc = root.ownerDocument || document, w = doc.createTreeWalker(root, 4 /* SHOW_TEXT */), tugunlar = [];
  for (let n; (n = w.nextNode());) if (n.nodeValue && emojiRe().test(n.nodeValue) && !n.parentElement?.closest(OTKAZ)) tugunlar.push(n);
  let soni = 0;
  for (const n of tugunlar) {
    const s = n.nodeValue, f = doc.createDocumentFragment(), re = emojiRe(); let i = 0;
    for (let m; (m = re.exec(s));) {
      if (m.index > i) f.append(s.slice(i, m.index));
      f.append(emojiImg(m[0], { baza, olcham, toplam, doc })); i = re.lastIndex; soni++;
    }
    if (i < s.length) f.append(s.slice(i));
    n.replaceWith(f);
  }
  return soni;
}

return { TOPLAM, OLCHAMLAR, emojiRe, emojiKod, emojiBaza, emojiManzil, faqatEmoji, emojiImg, emojiRasm };
})();
// @lib-oxiri emoji
function emoji(root) {
  const noto = root.dataset.set === 'noto3d', baza = root.closest('[data-emoji-base]')?.dataset.emojiBase;
  const xabar = m => { // faqat emoji xabarmi: tana ichida matn/emoji, <p>, <br> va vaqt belgisidan boshqa narsa yoʻq
    const body = m.querySelector(':scope > .fx-message__body');
    if (body) {
      let matn = '', toza = true;
      const yur = el => { for (const n of el.childNodes) {
        if (n.nodeType === 3) matn += n.nodeValue;
        else if (n.nodeType !== 1 || n.matches('.fx-message__time, br')) continue;
        else if (n.matches('img.fx-emoji')) matn += n.alt;
        else if (n.matches('span[data-emoji-skip]')) matn += n.textContent;
        else if (n.matches('p')) yur(n);
        else toza = false;
      } };
      yur(body);
      const n = toza ? fxEmojiLib.faqatEmoji(matn) : 0;
      if (n) { if (m.dataset.emoji !== String(n)) m.dataset.emoji = n; } else if (m.hasAttribute('data-emoji')) m.removeAttribute('data-emoji');
      if (noto) fxEmojiLib.emojiRasm(body, { baza, olcham: n ? 128 : 72 });
    }
    if (noto) fxEmojiLib.emojiRasm(m, { baza }); // tanadan tashqari qismlar (reaksiya, ism)
  };
  const kor = el => { // el — ildiz yoki oʻzgargan boʻlak: xabar ichida boʻlsa — faqat oʻsha xabar
    const m = el.closest('.fx-message');
    if (m && root.contains(m)) { xabar(m); return; }
    for (const x of el.querySelectorAll('.fx-message')) xabar(x);
    if (noto) fxEmojiLib.emojiRasm(el, { baza });
  };
  // keyin qoʻshilgan yoki oʻzgargan matn: faqat oʻzgargan boʻlaklar koʻriladi (uzun chatda har harf uchun butun roʻyxat aylanmaydi)
  let navbat = new Set();
  new MutationObserver(l => {
    const bosh = !navbat.size;
    // childList'da r.target — ota (butun roʻyxat): navbatga faqat qoʻshilgan tugunlar tushadi (Oqil 18.11 — har yangi xabarda butun roʻyxat aylanardi)
    for (const r of l) {
      if (r.type !== 'childList') { if (r.target.parentElement) navbat.add(r.target.parentElement); continue; }
      for (const n of r.addedNodes) { const t = n.nodeType === 1 ? n : n.nodeType === 3 ? n.parentElement : null; if (t) navbat.add(t); }
      // faqat olib tashlash (masalan, xabardan ilova oʻchdi) — oʻsha xabarning oʻzi qayta baholanadi
      if (!r.addedNodes.length) { const m = r.target.nodeType === 1 && r.target.closest('.fx-message'); if (m) navbat.add(m); }
    }
    if (bosh && navbat.size) queueMicrotask(() => { const n = [...navbat]; navbat = new Set(); if (root.isConnected) n.filter(e => e.isConnected && !n.some(o => o !== e && o.contains(e))).forEach(kor); });
  }).observe(root, { childList: true, subtree: true, characterData: true });
  kor(root);
}

// Emoji tanlagich: ildiz `.fx-emojipicker[data-fx-emojipicker]` (ichi JS bilan quriladi). Toʻliq toʻplam (Unicode 18.0) — maʼlumot panel birinchi koʻringanda
// yuklanadi (<baza>/uz.json; foxui.js'ga kirmaydi; root.fxEmoji.ready — yuklangach, fxEmoji.load() — oldindan). Qidiruv (oʻzbekcha va inglizcha), 9 toifa + «Oxirgilar» (localStorage), teri rangi tanlovi.
// data-set="native" (standart — brauzer emojisi, rasm yoʻq) | "noto3d" (Noto 3D rasmlari: <baza>/noto3d/<sha8>/72/<kod>.webp — hamma qurilmada bir xil).
// Baza: eng yaqin [data-emoji-base] (standart «/emoji», faqat oʻz origin). Oʻrnatish: `npx foxui emoji`.
// Klaviatura: tablarda ← →, roʻyxatda ← → ↑ ↓ Home End (roving tabindex), Enter/Space tanlaydi; teri rangi — uzoq bosish, oʻng tugma yoki Alt+↓.
// Hodisa `fx-emoji-select` (detail.emoji, detail.name). data-target="#input" — tanlangan emoji shu maydonning kursor oʻrniga yoziladi. data-recent="0" — oxirgilarsiz.
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
// @lib-boshi emoji
var fxEmojiLib = fxEmojiLib || (() => {
// Emoji yadrosi — ota yordamçi (Ustoz 18.11: «Telegramga öxşaş çat yasamoqçi bölsam, emoji pack qayerdan olaman?»).
// Matndagi emoji belgilarini topadi, Noto 3D rasm manzilini yasaydi, matn tugunlarini <img alt="😂"> ga almaştiradi.
// Rasmlar — Google Noto 3D (github.com/googlefonts/noto-emoji, 3D/png; Apache 2.0), manba va töplam versiyasi qadalgan: scripts/emoji.mjs.
// Xavfsizlik: HTML qurilmaydi (createElement), faqat matn tugunlari; manzil faqat kod nuqtalaridan ([0-9a-f_]); baza — faqat öz origin.
//
//   import { emojiRasm, faqatEmoji, emojiManzil } from 'foxui/emoji';
//   emojiRasm(document.querySelector('.chat-log'));          // matndagi emojilar → <img class="fx-emoji" alt="😂">
//   faqatEmoji('😂👍')                                        // 2 — xabar faqat 1–3 emojidan iborat (aks holda 0)
//   emojiManzil('👍🏽', { olcham: 128 })                       // '/emoji/noto3d/99701e07/128/1f44d_1f3fd.webp'

/** Töplam papkasi: noto3d/<manba commit'ining 8 belgisi>. Build emoji/emoji.json bilan solişytiradi (mos kelmasa — xato). */
const TOPLAM = 'noto3d/99701e07';
/** Rasm ölçamlari (px): 72 — panel va matn içi, 128 — «faqat emoji» xabar. */
const OLCHAMLAR = [72, 128];

// Bitta emoji: bayroq (2 ta hudud belgisi) · tugma qalpoği · tegli bayroq · asos (+ teri rangi yoki FE0F) va ZWJ zanjiri.
// Matn körinişidagi belgilar (©, ™, ↔ — FE0F'siz) emoji hisoblanmaydi: ular matn bölib qoladi.
// YANGI — emoji bloklaridagi yangi belgilar (Unicode 17–18): brauzer jadvali eskiroq bölsa ham taniladi (bu oraliqlarda matn körinişli belgi yöq).
const YANGI = '[\\u{1F6D5}-\\u{1F6DF}\\u{1F900}-\\u{1F9FF}\\u{1FA70}-\\u{1FAFF}]';
const BIR = `(?:(?:\\p{Emoji_Modifier_Base}|${YANGI})\\p{Emoji_Modifier}|\\p{Emoji_Presentation}|${YANGI}|\\p{Extended_Pictographic}\\uFE0F)`;
const EMOJI = `\\p{Regional_Indicator}{2}|[#*0-9]\\uFE0F\\u20E3|\\u{1F3F4}[\\u{E0020}-\\u{E007E}]+\\u{E007F}|${BIR}(?:\\u200D(?:\\p{Emoji_Modifier_Base}\\p{Emoji_Modifier}|\\p{Extended_Pictographic}\\uFE0F?))*`;
/** Matndan emojilarni topuvçi yangi RegExp (g, u) — har çaqiruvda yangi nusxa (lastIndex aralaşmaydi). */
const emojiRe = () => new RegExp(EMOJI, 'gu');

/** Emoji → fayl nomi negizi: kod nuqtalari (kiçik hex, «_» bilan), FE0F tuşadi. «😂» → «1f602». */
function emojiKod(e) {
  return [...String(e)].map(c => c.codePointAt(0)).filter(c => c !== 0xfe0f).map(c => c.toString(16).padStart(4, '0')).join('_');
}

/** Baza manzili faqat öz origin: «/emoji», «./emoji», «../emoji». Taşqi manzil (https://…, //cdn…) rad etiladi → standart «/emoji». */
function emojiBaza(baza) {
  const b = String(baza ?? '').trim().replace(/\/+$/, '');
  return b && /^(?:\/(?!\/)|\.\.?\/)[\w\-./]*$/.test(b + '/') ? b : '/emoji';
}

/** Rasm manzili: <baza>/<töplam>/<ölçam>/<kod>.webp */
function emojiManzil(e, { baza, olcham = 72, toplam = TOPLAM } = {}) {
  return `${emojiBaza(baza)}/${/^[\w-]+\/[0-9a-f]{8}$/.test(toplam) ? toplam : TOPLAM}/${OLCHAMLAR.includes(+olcham) ? +olcham : 72}/${emojiKod(e)}.webp`;
}

/** Matn faqat 1…max ta emojidan (va böş joydan) iboratmi: soni, aks holda 0. */
function faqatEmoji(matn, max = 3) {
  const s = String(matn ?? '').replace(/\s+/g, '');
  if (!s || s.length > max * 40) return 0;
  const re = emojiRe(); let n = 0, i = 0;
  for (let m; (m = re.exec(s));) { if (m.index !== i) return 0; i = re.lastIndex; if (++n > max) return 0; }
  return i === s.length ? n : 0;
}

/** Bitta emoji uçun <img>: alt — asl belgi (copy'da belgi çiqadi), ölçam CSS'da (.fx-emoji), width/height — nisbat uçun (CLS 0). Yuklanmasa — belgi qaytadi. */
function emojiImg(e, { baza, olcham = 72, toplam, doc = document } = {}) {
  const img = doc.createElement('img');
  img.className = 'fx-emoji'; img.alt = e; img.width = img.height = olcham; img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false;
  // yuklanmasa — belgi qaytadi; data-emoji-skip: emojiRasm uni qayta rasmga aylantirmaydi (cheksiz aylanma boʻlmasin)
  img.addEventListener('error', () => { const sp = doc.createElement('span'); sp.setAttribute('data-emoji-skip', ''); sp.textContent = e; img.replaceWith(sp); }, { once: true });
  img.src = emojiManzil(e, { baza, olcham, toplam });
  return img;
}

const OTKAZ = 'script, style, textarea, input, select, code, pre, kbd, samp, svg, [contenteditable], [data-emoji-skip]';
/** root içidagi matn tugunlarida emojilarni rasmga almaştiradi. Qaytaradi: almaştirilgan emojilar soni. Qayta çaqirsa — faqat yangi matn. */
function emojiRasm(root, { baza, olcham = 72, toplam } = {}) {
  if (!root) return 0;
  const doc = root.ownerDocument || document, w = doc.createTreeWalker(root, 4 /* SHOW_TEXT */), tugunlar = [];
  for (let n; (n = w.nextNode());) if (n.nodeValue && emojiRe().test(n.nodeValue) && !n.parentElement?.closest(OTKAZ)) tugunlar.push(n);
  let soni = 0;
  for (const n of tugunlar) {
    const s = n.nodeValue, f = doc.createDocumentFragment(), re = emojiRe(); let i = 0;
    for (let m; (m = re.exec(s));) {
      if (m.index > i) f.append(s.slice(i, m.index));
      f.append(emojiImg(m[0], { baza, olcham, toplam, doc })); i = re.lastIndex; soni++;
    }
    if (i < s.length) f.append(s.slice(i));
    n.replaceWith(f);
  }
  return soni;
}

return { TOPLAM, OLCHAMLAR, emojiRe, emojiKod, emojiBaza, emojiManzil, faqatEmoji, emojiImg, emojiRasm };
})();
// @lib-oxiri emoji
const fxEmojiData = new Map(); // manzil → Promise (bir sahifada maʼlumot bir marta yuklanadi)
function emojipicker(root) {
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, cls, attrs = {}, text) => { const e = document.createElement(tag); e.className = cls; for (const [k, x] of Object.entries(attrs)) e.setAttribute(k, x); if (text != null) e.textContent = text; return e; };
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const noto = root.dataset.set === 'noto3d', baza = fxEmojiLib.emojiBaza(root.closest('[data-emoji-base]')?.dataset.emojiBase);
  const useRecent = root.dataset.recent !== '0', KEY = 'fx-emoji-recent', SKEY = 'fx-emoji-skin';
  const oqi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  const yoz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } };
  let recent = useRecent ? [].concat(oqi(KEY, [])).filter(r => r && r.e) : [], skin = oqi(SKEY, {}), D = null, toplam, idx = null, cur = null, cell = 0, uzoq = 0, uzoqBoldi = false;
  const search = mk('input', 'fx-input fx-emojipicker__search', { type: 'search', 'aria-label': 'Emoji qidiriş', placeholder: 'Qidiriş', autocomplete: 'off', 'data-size': 'sm' });
  const tabs = mk('div', 'fx-emojipicker__tabs', { role: 'tablist', 'aria-label': 'Emoji toifalari' }), panel = mk('div', 'fx-emojipicker__panel', { role: 'tabpanel', 'aria-busy': 'true' });
  const skins = mk('div', 'fx-emojipicker__skins', { role: 'menu', 'aria-label': 'Teri rangi', popover: 'auto' });
  root.append(search, tabs, panel, skins);
  let tabEls = [], cats = [];

  // belgi: brauzer emojisi yoki Noto 3D rasm (yuklanmasa — belgi qaytadi)
  const belgi = (el, e) => el.replaceChildren(noto ? fxEmojiLib.emojiImg(e, { baza, toplam }) : e);
  const tugma = (it, birinchi) => {
    const v = it.s && it.s[skin[it.e] - 1], b = mk('button', 'fx-emojipicker__emoji', { type: 'button', 'aria-label': it.name, title: it.name, tabindex: birinchi ? '0' : '-1', 'data-e': v || it.e });
    if (it.s) { b.dataset.b = it.e; b.dataset.skin = it.s.join(' '); b.setAttribute('aria-haspopup', 'menu'); }
    if (noto) b.setAttribute('data-kut', ''); else b.textContent = v || it.e; // Noto 3D rasmi — koʻrinishga yaqinlashganda (rasmlar)
    return b;
  };
  const rasmlar = () => { // rasm faqat koʻrinadigan qatorlarga (± chorak ekran): sekin tarmoqda birinchi ekran boshqa rasmlarni kutmaydi
    if (!noto) return; const pr = panel.getBoundingClientRect(), chet = pr.height / 4; if (!pr.height) return;
    // avval hammasini oʻlchab, keyin yozamiz — oʻqish-yozish navbatlashsa har rasmda sahifa qayta hisoblanadi (0,7 s oʻlchangan)
    const yaqin = [...panel.querySelectorAll('.fx-emojipicker__emoji[data-kut]')].filter(b => { const r = b.getBoundingClientRect(); return r.bottom > pr.top - chet && r.top < pr.bottom + chet; });
    for (const b of yaqin) { b.removeAttribute('data-kut'); belgi(b, b.dataset.e); }
  };
  const rov = () => { const f = panel.querySelector('.fx-emojipicker__emoji'); if (f && !panel.querySelector('.fx-emojipicker__emoji[tabindex="0"]')) f.tabIndex = 0; };
  const itemsOf = c => c.id === 'recent' ? recent : c.items;
  const toldir = sec => { // boʻlim tugmalari faqat koʻrinishga yaqinlashganda yaratiladi (1 900 tugma birdan emas)
    if (sec.fxOk) return; sec.fxOk = true;
    const g = sec.lastElementChild, list = itemsOf(sec.fxCat);
    g.style.minBlockSize = ''; g.replaceChildren(...list.map(it => tugma(it))); rov();
    if (!list.length) g.replaceWith(mk('div', 'fx-emojipicker__empty', {}, 'Hali emoji işlatilmagan'));
  };
  const olcha = () => { // toʻldirilmagan boʻlimlar joyi: qatorlar × katak balandligi (aylantirish chizigʻi sakramaydi)
    const b = panel.querySelector('.fx-emojipicker__emoji'); if (!b) return;
    // katak — kvadrat: eni toʻr enidan hisoblanadi (ochilish animatsiyasidagi masshtab oʻlchovni buzmaydi)
    const g = b.parentElement, cs = getComputedStyle(g), cols = cs.gridTemplateColumns.split(' ').length || 1, gap = parseFloat(cs.rowGap) || 0; cell = (g.clientWidth - (cols - 1) * (parseFloat(cs.columnGap) || 0)) / cols;
    if (!(cell > 0)) return;
    for (const sec of panel.children) if (!sec.fxOk && sec.fxCat) { const r = Math.ceil(itemsOf(sec.fxCat).length / cols); sec.lastElementChild.style.minBlockSize = `${r * cell + (r - 1) * gap}px`; }
  };
  const korin = () => { // koʻrinishdagi (± bir ekran) boʻlimlarni toʻldiradi va joriy tabni belgilaydi
    if (search.value.trim() || !D) return;
    const top = panel.scrollTop, h = panel.clientHeight; let joriy = null;
    if (!h) { belgila(cats.find(c => !secOf(c.id)?.hidden)?.id); return; } // yopiq popover ichida — oʻlcham yoʻq; ochilganda ResizeObserver qayta chaqiradi
    for (const sec of panel.children) {
      if (sec.hidden || !sec.fxCat) continue;
      if (sec.offsetTop < top + 2 * h && sec.offsetTop + sec.offsetHeight > top - h) toldir(sec);
      if (sec.offsetTop <= top + 8) joriy = sec.fxCat.id;
    }
    belgila(joriy || cats.find(c => !secOf(c.id)?.hidden)?.id);
  };
  const secOf = id => [...panel.children].find(s => s.fxCat?.id === id);
  const belgila = id => { cur = id; tabEls.forEach(t => { const on = t.dataset.cat === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on || (!id && t === tabEls[0]) ? 0 : -1; }); };
  const render = () => {
    if (!D) return;
    panel.replaceChildren(); panel.scrollTop = 0; const q = norm(search.value.trim());
    if (q) {
      idx ||= D.flatMap(c => c.items).map(it => ({ it, n: norm(it.name), k: norm(it.kw).split(' | ') }));
      const soz = q.split(/\s+/), daraja = x => x.n === q || x.k.includes(q) ? 0 : x.n.startsWith(q) || x.k.some(k => k.startsWith(q)) ? 1 : 2;
      const list = idx.filter(x => soz.every(s => x.n.includes(s) || x.k.some(k => k.includes(s)))).map(x => [daraja(x), x.it]).sort((a, b) => a[0] - b[0]).slice(0, 240).map(x => x[1]);
      const grid = mk('div', 'fx-emojipicker__grid', { role: 'group', 'aria-label': 'Natija' });
      panel.append(mk('div', 'fx-emojipicker__label', {}, 'Natija'), list.length ? grid : mk('div', 'fx-emojipicker__empty', {}, 'Heç narsa topilmadi'));
      grid.append(...list.map((it, k) => tugma(it, !k))); belgila(null); rasmlar(); return;
    }
    for (const c of cats) {
      const sec = mk('section', 'fx-emojipicker__section', { 'data-cat': c.id }); sec.fxCat = c;
      sec.append(mk('div', 'fx-emojipicker__label', {}, c.label), mk('div', 'fx-emojipicker__grid', { role: 'group', 'aria-label': c.label }));
      if (c.id === 'recent' && !recent.length) sec.hidden = true;
      panel.append(sec);
    }
    toldir([...panel.children].find(s => !s.hidden)); olcha(); korin(); rasmlar();
  };
  const emojis = () => [...panel.querySelectorAll('.fx-emojipicker__emoji')];
  const pick = (b, e = b.dataset.e) => {
    const name = b.getAttribute('aria-label');
    if (useRecent) { recent = [{ e, name }, ...recent.filter(r => r.e !== e)].slice(0, 24); yoz(KEY, recent); const s = secOf('recent'); if (s) s.fxEski = true; }
    const t = root.dataset.target && document.querySelector(root.dataset.target);
    if (t && 'value' in t) { const s = t.selectionStart ?? t.value.length, en = t.selectionEnd ?? s; t.setRangeText(e, s, en, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })); t.focus(); }
    root.dispatchEvent(new CustomEvent('fx-emoji-select', { bubbles: true, detail: { emoji: e, name } }));
  };
  // teri rangi: asosiy + 5 tus; tanlangani shu emoji uchun eslab qolinadi
  const teri = b => {
    const v = [b.dataset.b, ...b.dataset.skin.split(' ')];
    skins.replaceChildren(...v.map((e, i) => { const x = mk('button', 'fx-emojipicker__emoji', { type: 'button', role: 'menuitemradio', 'aria-checked': String(e === b.dataset.e), 'aria-label': i ? `${b.getAttribute('aria-label')}: ${i}-tus` : b.getAttribute('aria-label'), 'data-e': e, 'data-i': i }); belgi(x, e); return x; }));
    skins.fxB = b;
    try { skins.showPopover(); } catch { return; }
    const r = b.getBoundingClientRect(), w = skins.offsetWidth, hh = skins.offsetHeight, vw = document.documentElement.clientWidth;
    skins.style.insetInlineStart = 'auto'; skins.style.left = `${Math.max(4, Math.min(vw - w - 4, r.left + r.width / 2 - w / 2))}px`; skins.style.top = `${r.top - hh - 4 < 4 ? r.bottom + 4 : r.top - hh - 4}px`;
    (skins.querySelector('[aria-checked="true"]') || skins.firstElementChild).focus();
  };
  skins.addEventListener('click', ev => {
    const x = ev.target.closest('.fx-emojipicker__emoji'), b = skins.fxB; if (!x || !b) return;
    if (+x.dataset.i) skin[b.dataset.b] = +x.dataset.i; else delete skin[b.dataset.b]; yoz(SKEY, skin);
    b.dataset.e = x.dataset.e; belgi(b, x.dataset.e); skins.hidePopover(); b.focus(); pick(b);
  });
  skins.addEventListener('keydown', ev => {
    const l = [...skins.children], i = l.indexOf(document.activeElement); if (i < 0) return;
    const to = ev.key === 'ArrowRight' ? (i + 1) % l.length : ev.key === 'ArrowLeft' ? (i - 1 + l.length) % l.length : ev.key === 'Home' ? 0 : ev.key === 'End' ? l.length - 1 : -1;
    if (to >= 0) { ev.preventDefault(); l[to].focus(); }
  });
  skins.addEventListener('toggle', ev => { if (ev.newState === 'closed' && skins.contains(document.activeElement)) skins.fxB?.focus(); });
  panel.addEventListener('click', ev => { const b = ev.target.closest('.fx-emojipicker__emoji'); if (uzoqBoldi) { uzoqBoldi = false; return; } if (b) pick(b); });
  panel.addEventListener('contextmenu', ev => { const b = ev.target.closest('[data-skin]'); if (b) { ev.preventDefault(); clearTimeout(uzoq); teri(b); } });
  panel.addEventListener('pointerdown', ev => { const b = ev.target.closest('[data-skin]'); uzoqBoldi = false; clearTimeout(uzoq); if (b && ev.button === 0) uzoq = setTimeout(() => { uzoqBoldi = true; teri(b); }, 450); });
  for (const n of ['pointerup', 'pointerleave', 'pointercancel']) panel.addEventListener(n, () => clearTimeout(uzoq));
  panel.addEventListener('scroll', () => { clearTimeout(uzoq); korin(); rasmlar(); }, { passive: true });
  panel.addEventListener('keydown', ev => {
    let list = emojis(); const i = list.indexOf(document.activeElement); if (i < 0) return;
    if (ev.altKey && ev.key === 'ArrowDown' && list[i].dataset.skin) { ev.preventDefault(); teri(list[i]); return; }
    const cols = list.filter(x => x.offsetTop === list[i].offsetTop).length || 1; let to = -1;
    if ((ev.key === 'ArrowRight' && i === list.length - 1) || (ev.key === 'ArrowDown' && i + cols > list.length - 1) || ev.key === 'End') { // keyingi boʻlim hali toʻldirilmagan boʻlsa
      const keyingi = [...panel.children].filter(s => s.fxCat && !s.hidden && !s.fxOk); if (keyingi.length) { (ev.key === 'End' ? keyingi : keyingi.slice(0, 1)).forEach(toldir); list = emojis(); }
    }
    if (ev.key === 'ArrowRight') to = Math.min(list.length - 1, i + 1); else if (ev.key === 'ArrowLeft') to = Math.max(0, i - 1);
    else if (ev.key === 'ArrowDown') to = Math.min(list.length - 1, i + cols); else if (ev.key === 'ArrowUp') to = Math.max(0, i - cols);
    else if (ev.key === 'Home') to = 0; else if (ev.key === 'End') to = list.length - 1; else return;
    ev.preventDefault(); list[i].tabIndex = -1; list[to].tabIndex = 0; list[to].focus(); rasmlar();
  });
  const ot = id => { // tab: oʻsha boʻlimga oʻtadi («Oxirgilar» — yangilanadi)
    if (search.value) { search.value = ''; render(); }
    let sec = secOf(id); if (!sec) return;
    if (id === 'recent') { sec.hidden = false; if (sec.fxEski || !sec.fxOk) { const y = mk('div', 'fx-emojipicker__grid', { role: 'group', 'aria-label': sec.fxCat.label }); sec.lastElementChild.replaceWith(y); sec.fxOk = sec.fxEski = false; } }
    toldir(sec); panel.scrollTop = sec.offsetTop; korin(); panel.scrollTop = sec.offsetTop; belgila(id); rasmlar();
  };
  tabs.addEventListener('click', ev => { const t = ev.target.closest('[role="tab"]'); if (t) { ot(t.dataset.cat); t.focus(); } });
  tabs.addEventListener('keydown', ev => {
    const i = tabEls.indexOf(document.activeElement); if (i < 0) return; let to = -1;
    if (ev.key === 'ArrowRight') to = (i + 1) % tabEls.length; else if (ev.key === 'ArrowLeft') to = (i - 1 + tabEls.length) % tabEls.length; else if (ev.key === 'Home') to = 0; else if (ev.key === 'End') to = tabEls.length - 1; else return;
    ev.preventDefault(); ot(tabEls[to].dataset.cat); tabEls[to].focus();
  });
  search.addEventListener('input', render);
  search.addEventListener('keydown', ev => { if (ev.key === 'ArrowDown') { const l = emojis(); if (l.length) { ev.preventDefault(); l[0].focus(); } } });
  if (typeof ResizeObserver === 'function') { let en = 0; new ResizeObserver(() => { const w = panel.clientWidth; if (w && w !== en) { en = w; boshla(); olcha(); korin(); rasmlar(); } }).observe(panel); }

  // toifa ikonlari — sahifada bir ikon bir marta (<symbol id="fx-i-…"> + <use>): sprite'da boʻlmasa, maʼlumotdagi chizmadan qoʻshiladi
  const ikon = (nom, yollar) => {
    if (!document.getElementById(`fx-i-${nom}`) && yollar) {
      let sp = document.getElementById('fx-emoji-ikonlar');
      if (!sp) { sp = document.createElementNS(NS, 'svg'); sp.id = 'fx-emoji-ikonlar'; sp.setAttribute('aria-hidden', 'true'); sp.setAttribute('width', '0'); sp.setAttribute('height', '0'); sp.style.position = 'absolute'; document.body.append(sp); }
      const sy = document.createElementNS(NS, 'symbol'); sy.id = `fx-i-${nom}`; sy.setAttribute('viewBox', '0 0 256 256'); sy.setAttribute('fill', 'currentColor');
      for (const d of yollar) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); sy.append(p); }
      sp.append(sy);
    }
    const svg = document.createElementNS(NS, 'svg'), use = document.createElementNS(NS, 'use'); svg.setAttribute('viewBox', '0 0 256 256'); svg.setAttribute('aria-hidden', 'true'); use.setAttribute('href', `#fx-i-${nom}`); svg.append(use); return svg;
  };
  // brauzer emojini chiza oladimi: rangli piksel bor (boʻsh katak — kulrang) va eni bitta emoji (ZWJ zanjiri parchalanmagan)
  const chizadi = e => {
    try {
      const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }); x.font = '24px sans-serif'; x.textBaseline = 'top';
      if (x.measureText(e).width > x.measureText('😀').width * 1.5) return false;
      x.fillText(e, 0, 2); const d = x.getImageData(0, 0, 64, 32).data;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 32 && (Math.abs(d[i] - d[i + 1]) > 24 || Math.abs(d[i + 1] - d[i + 2]) > 24)) return true;
      return false;
    } catch { return true; }
  };
  const yukla = () => {
    const url = `${baza}/uz.json`;
    if (!fxEmojiData.has(url)) fxEmojiData.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { fxEmojiData.delete(url); throw e; }));
    return fxEmojiData.get(url).then(j => {
      // native: yangi Unicode versiyasidagi emojini qurilma shrifti hali chizmasa (boʻsh katak), oʻsha versiya panelda koʻrsatilmaydi
      const yoq = new Set(); if (!noto) for (const l of Object.values(j.yangi || {})) if (!chizadi(l[0])) l.forEach(e => yoq.add(e));
      toplam = j.toplam; D = j.guruhlar.map(g => ({ id: g.id, label: g.nom, ikon: g.ikon, items: g.e.filter(r => !yoq.has(r[0])).map(([e, name, kw, s]) => ({ e, name, kw, s })) }));
      cats = [...(useRecent ? [{ id: 'recent', label: 'Oxirgilar', ikon: 'clock-counter-clockwise', items: null }] : []), ...D];
      tabEls = cats.map(c => { const t = mk('button', 'fx-emojipicker__tab', { type: 'button', role: 'tab', 'aria-label': c.label, title: c.label, 'aria-selected': 'false', tabindex: '-1', 'data-cat': c.id }); t.append(ikon(c.ikon, j.ikonlar?.[c.ikon])); return t; });
      tabs.replaceChildren(...tabEls); panel.removeAttribute('aria-busy'); render();
    }, () => {
      const qayta = mk('button', 'fx-btn', { type: 'button', 'data-variant': 'ghost', 'data-size': 'sm' }, 'Qayta uriniş'); qayta.addEventListener('click', () => { panel.setAttribute('aria-busy', 'true'); yukla(); });
      const x = mk('div', 'fx-emojipicker__empty', { role: 'alert' }, 'Emoji yuklanmadi. '); x.append(qayta); panel.removeAttribute('aria-busy'); panel.replaceChildren(x);
    });
  };
  // maʼlumot faqat panel koʻringanda yuklanadi (yopiq popover ichida — birinchi ochilishda); fxEmoji.ready — yuklangach bajariladi
  let boshla; const ready = new Promise(res => { boshla = () => { boshla = () => {}; res(yukla()); }; });
  root.fxEmoji = { search: q => { search.value = q; boshla(); ready.then(render); }, ready, load: () => { boshla(); return ready; } };
  if (panel.clientWidth || typeof ResizeObserver !== 'function') boshla();
}

// Xatolar xulosasi: ko'rinadigan bo'lganda (hidden olinsa yoki sahifa shu holda kelsa) fokus blokka ketadi;
// havola bosilsa tegishli maydonga fokus (label emas, input'ning o'ziga) va u ko'rinishga keltiriladi.
// Dasturiy to'ldirish: el.fxErrors([{ id: 'email', text: 'Email yozing' }, …]) — ro'yxat qayta quriladi va ko'rsatiladi.
// Ulanish: <div class="fx-errors" data-fx-errsummary role="alert" tabindex="-1" hidden> <h2 class="fx-errors__title"> <ul class="fx-errors__list"> <li><a href="#id">
function errsummary(root) {
  if (!root.hasAttribute('tabindex')) root.tabIndex = -1;
  const list = root.querySelector('.fx-errors__list');
  const show = () => { root.hidden = false; root.focus({ preventScroll: false }); };
  const target = id => { const el = document.getElementById(id); if (!el) return null; return el.matches('input,select,textarea,button,[tabindex]') ? el : el.querySelector('input,select,textarea,button') || el; };
  root.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const el = target(decodeURIComponent(a.getAttribute('href').slice(1)));
    if (!el) return;
    e.preventDefault();
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'center' });
  });
  new MutationObserver(() => { if (!root.hidden) root.focus(); }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
  root.fxErrors = items => {
    if (!list) return;
    list.replaceChildren(...items.map(it => { const li = document.createElement('li'), a = document.createElement('a'); a.href = `#${it.id}`; a.textContent = it.text; li.append(a); return li; }));
    items.length ? show() : (root.hidden = true);
  };
  if (!root.hidden) queueMicrotask(() => root.focus());
}

// FAB va speed dial (4.150): <div class="fx-fab" data-fx-fab> <ul class="fx-fab__actions" role="menu" id hidden> li > button.fx-fab__action[role=menuitem] …
// <button class="fx-fab__btn" aria-haspopup="menu" aria-controls aria-expanded="false"> (APG «Menu Button»). Bosish / Enter / Boʻsh joy / ↑ — ochadi va
// birinchi (eng pastdagi) amalga fokus; ↑ ↓ Home End — amallar, Esc yoki tashqariga bosish — yopadi (fokus asosiy tugmaga), amal tanlansa yopiladi.
// Amallarsiz FAB — oddiy tugma (xulq hech narsa qilmaydi). Hodisa «fx-fab-select» {action: data-action yoki matn}.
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
function fab(root) {
  const btn = root.querySelector('.fx-fab__btn'), list = root.querySelector('.fx-fab__actions');
  if (!btn || !list) return;
  const items = () => [...list.querySelectorAll('.fx-fab__action')];
  items().forEach((it, i) => { it.tabIndex = -1; it.style.setProperty('--i', i); if (!it.hasAttribute('role')) it.setAttribute('role', 'menuitem'); });
  list.setAttribute('role', 'menu'); btn.setAttribute('aria-haspopup', 'menu'); if (list.id) btn.setAttribute('aria-controls', list.id);
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  const open = (k = 0) => { list.hidden = false; btn.setAttribute('aria-expanded', 'true'); const it = items(); it[(k + it.length) % it.length]?.focus(); };
  const close = (refocus = true) => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (refocus) btn.focus(); };
  list.hidden = true; btn.setAttribute('aria-expanded', 'false');
  btn.addEventListener('click', () => (isOpen() ? close() : open()));
  btn.addEventListener('keydown', e => { if (e.key === 'ArrowUp') { e.preventDefault(); open(0); } else if (e.key === 'ArrowDown') { e.preventDefault(); open(-1); } });
  list.addEventListener('keydown', e => {
    const it = items(), i = it.indexOf(document.activeElement);
    // amallar pastdan yuqoriga yoyiladi: ↑ — keyingi (yuqoridagi), ↓ — oldingi
    const to = { ArrowUp: i + 1, ArrowDown: i - 1, Home: 0, End: it.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); it[(to + it.length) % it.length].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') close(false);
  });
  list.addEventListener('click', e => {
    const it = e.target.closest('.fx-fab__action'); if (!it) return;
    root.dispatchEvent(new CustomEvent('fx-fab-select', { bubbles: true, detail: { action: it.dataset.action || it.textContent.trim() } }));
    close();
  });
  fxUlanLib.tingla(root, document, 'pointerdown', e => { if (isOpen() && !root.contains(e.target)) close(false); });
}

// Faset filtr paneli (4.167): <aside class="fx-facets" data-fx-facets> … <details class="fx-facets__group" open data-limit="5">
// <summary class="fx-facets__legend">Nom <span class="fx-facets__badge" hidden></span></summary> <div class="fx-facets__body">
// [input.fx-facets__search] <ul class="fx-facets__list"> li > label.fx-facets__option (input[type=checkbox|radio] + .fx-facets__label + .fx-facets__count) …
// Xulq: data-limit dan ortiq variantlar yashiriladi, «Yana N ta» / «Kamroq» (aria-expanded); guruh badge'i va [data-facets-count] — tanlanganlar soni;
// [data-facets-clear] hammasini tozalaydi; qidiruv maydoni guruh ichida filtrlaydi (ʻ va katta-kichik harfsiz); soni 0 variant — data-empty.
// Hodisa «fx-facets-change» {values: {guruh nomi (input name): [qiymatlar]}}.
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// Daraxt (Fox RX 29.10): li içida yana ul.fx-facets__list — bola variantlar (ota «Brending» → «Logo»); qidiruv bola matnini ham köradi.
// Boğliq qisqariş: li[data-bog="industriya:bank"] — «industriya» guruhida tanlov bölsa, faqat mos variantlar körinadi (tanlangani doim qoladi).
// Avto qöllaş: data-submit="auto" — özgarişdan 300 ms keyin forma (input.form — form="" atributi bilan ham) yuboriladi, [data-facets-apply] yaşiriladi;
// JS'siz — [data-facets-apply] tugmasi bilan GET forma (URL'da ?nom=qiymat). data-mobile="yigiq" — tor ekranda guruhlar yiğiq.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
function facets(root) {
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const groups = [...root.querySelectorAll('.fx-facets__group')];
  const inputs = () => [...root.querySelectorAll('.fx-facets__option input')];
  const clear = root.querySelector('[data-facets-clear]'), counters = root.querySelectorAll('[data-facets-count]');
  const values = () => { const v = {}; for (const i of inputs()) if (i.checked) (v[i.name || 'filter'] ||= []).push(i.value); return v; };
  const sync = () => {
    let total = 0;
    for (const g of groups) {
      const n = g.querySelectorAll('.fx-facets__option input:checked').length; total += n;
      const b = g.querySelector('.fx-facets__badge'); if (b) { b.textContent = n; b.hidden = !n; b.setAttribute('aria-label', `${n} ta tanlangan`); }
    }
    for (const c of counters) c.textContent = total;
    if (clear) clear.hidden = !total;
  };
  for (const o of root.querySelectorAll('.fx-facets__option')) { const c = o.querySelector('.fx-facets__count'); if (c && Number(c.textContent.replace(/\s/g, '')) === 0) o.dataset.empty = ''; }
  // data-mobile="yigiq": tor ekranda (< 840) guruhlar yiğiq oçiladi — röyxat darhol körinsin; tanlovi bor guruh oçiq qoladi
  if (root.dataset.mobile === 'yigiq' && matchMedia('(max-width: 839.98px)').matches) for (const g of groups) if (!g.querySelector('input:checked')) g.open = false;
  const tanlangan = () => values();
  const bogMos = (li, v) => { const b = li.dataset.bog; if (!b || li.querySelector(':scope > label input:checked')) return true; const k = b.indexOf(':'), s = v[b.slice(0, k)]; return !s || s.includes(b.slice(k + 1)); };
  const chizlar = [];
  for (const g of groups) {
    const limit = Number(g.dataset.limit) || 0, items = [...g.querySelectorAll('.fx-facets__list > li')], list = g.querySelector('.fx-facets__list');
    let more = g.querySelector('.fx-facets__more'), expanded = false, q = '';
    const none = Object.assign(document.createElement('p'), { className: 'fx-facets__none', textContent: 'Topilmadi', hidden: true });
    list?.after(none);
    const paint = () => {
      let shown = 0, match = 0; const v = tanlangan();
      for (const li of g.querySelectorAll('.fx-facets__list li[data-bog]')) if (!items.includes(li)) li.hidden = !bogMos(li, v);
      for (const li of items) {
        const ok = (!q || norm(li.textContent).includes(q)) && bogMos(li, v); if (ok) match++;
        const keep = ok && (q || expanded || !limit || shown < limit || li.querySelector('input:checked'));
        li.hidden = !keep; if (keep) shown++;
      }
      none.hidden = match > 0;
      if (more) { const rest = items.length - limit; more.hidden = !limit || rest <= 0 || !!q; more.textContent = expanded ? 'Kamroq' : `Yana ${rest} ta`; more.setAttribute('aria-expanded', String(expanded)); }
    };
    if (limit && items.length > limit && !more) { more = Object.assign(document.createElement('button'), { type: 'button', className: 'fx-facets__more' }); (none).after(more); }
    if (more && list) { if (!list.id) list.id = `fx-fc-${Math.random().toString(36).slice(2, 8)}`; more.setAttribute('aria-controls', list.id); }
    more?.addEventListener('click', () => { expanded = !expanded; paint(); });
    g.querySelector('.fx-facets__search')?.addEventListener('input', e => { q = norm(e.target.value.trim()); paint(); });
    paint(); chizlar.push(paint);
  }
  const avto = root.dataset.submit === 'auto'; let kut;
  // WCAG 3.2.2 (Oqil 29.10): avto qöllaş sahifani yangilaydi — oxirgi belgilangan variant eslab qolinadi (sessionStorage), qaytganda fokus unga qaytadi
  // va natija soni (data-facets-natija) aria-live'da aytiladi
  const KEY = 'fx-facets-fokus', kalit = i => `${location.pathname}|${i.name}=${i.value}`;
  const yubor = () => { if (!avto) return; clearTimeout(kut); kut = setTimeout(() => { const a = document.activeElement; try { if (a?.closest?.('.fx-facets') === root) sessionStorage.setItem(KEY, a.matches('.fx-facets__option input') ? kalit(a) : `${location.pathname}|*`); } catch {} const f = inputs()[0]?.form || root.closest('form'); f?.requestSubmit?.(); }, 300); };
  if (avto) { let k = null; try { k = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch {}
    if (k && k.startsWith(`${location.pathname}|`)) { const el = inputs().find(i => kalit(i) === k) || root.querySelector('[data-facets-clear]:not([hidden])') || root.querySelector('.fx-facets__legend');
      if (el) { el.closest('details')?.setAttribute('open', ''); el.focus(); }
      const jon = root.querySelector('[data-facets-natija]'); if (jon) setTimeout(() => { jon.textContent = jon.dataset.facetsNatija; }, 150); } }
  if (avto) for (const b of root.querySelectorAll('[data-facets-apply]')) b.hidden = true;
  root.addEventListener('change', e => { if (!e.target.closest('.fx-facets__option')) return; sync(); chizlar.forEach(p => p()); root.dispatchEvent(new CustomEvent('fx-facets-change', { bubbles: true, detail: { values: values() } })); yubor(); });
  clear?.addEventListener('click', () => {
    for (const i of inputs()) i.checked = false; sync(); chizlar.forEach(p => p()); yubor();
    root.dispatchEvent(new CustomEvent('fx-facets-change', { bubbles: true, detail: { values: {} } }));
    (root.querySelector('.fx-facets__legend') || root).focus();
  });
  sync();
}

// Maydon xulqi: parolni koʻrsatish/yashirish, Caps Lock ogohlantirishi, parol kuchliligi, tozalash tugmasi, belgilar hisoblagichi,
// textarea avto-oʻsishi (field-sizing yoʻq brauzerda). Barchasi markazdagi atributlar bilan yoqiladi:
//   [data-reveal] tugma · [data-caps] izoh · [data-strength] .fx-strength · [data-clear] tugma · [data-count] hisoblagich.
// Ulanish: <div class="fx-field" data-fx-field> (yoki bevosita <textarea data-autosize data-fx-field>).
function field(root) {
  const q = s => root.querySelector(s);
  const ctl = root.matches('input,textarea') ? root : q('.fx-input-group__control, .fx-input, .fx-textarea');
  if (!ctl) return;
  const live = (el, msg) => { if (el && el.textContent !== msg) el.textContent = msg; };

  // Parolni koʻrsatish: tugma aria-pressed, input turi password <-> text; fokus va kursor joyida qoladi
  const reveal = q('[data-reveal]');
  reveal?.addEventListener('click', () => {
    const show = ctl.type === 'password', a = ctl.selectionStart, b = ctl.selectionEnd;
    ctl.type = show ? 'text' : 'password';
    reveal.setAttribute('aria-pressed', String(show));
    ctl.focus(); try { ctl.setSelectionRange(a, b); } catch (_) { /* ba'zi turlarda yo'q */ }
  });
  // Maydondan chiqqanda parol yana yashirinmaydi (foydalanuvchi tanlovi) — lekin yuborishda yashiriladi
  ctl.form?.addEventListener('submit', () => { if (reveal && ctl.type === 'text') { ctl.type = 'password'; reveal.setAttribute('aria-pressed', 'false'); } });

  // Caps Lock: klavishdan holat olinadi
  const caps = q('[data-caps]');
  if (caps) {
    caps.hidden = true;
    const chk = e => { caps.hidden = !(e.getModifierState && e.getModifierState('CapsLock')); };
    ctl.addEventListener('keydown', chk); ctl.addEventListener('keyup', chk);
    ctl.addEventListener('blur', () => { caps.hidden = true; });
  }

  // Kuchlilik: uzunlik + belgi xillari; sr-only holat faqat daraja oʻzgarganda yangilanadi
  const str = q('[data-strength]');
  if (str) {
    const names = ['', 'Zaif', 'Örtaça', 'Yaxşi', 'Kuçli'], lab = str.querySelector('.fx-strength__label');
    const score = v => { if (!v) return 0; let n = [/[a-zʻ]/, /[A-Z]/, /\d/, /[^\w\s]/].filter(r => r.test(v)).length + (v.length >= 12 ? 1 : 0);
      return v.length < 8 ? 1 : Math.min(4, Math.max(1, n - (v.length < 10 ? 1 : 0))); };
    const upd = () => { const l = score(ctl.value); if (str.dataset.level !== String(l)) { str.dataset.level = l; live(lab, names[l]); } };
    str.setAttribute('role', 'status');
    ctl.addEventListener('input', upd); upd();
  }

  // Tozalash: qiymat boʻlsa koʻrinadi; Esc ham tozalaydi (qiymat boʻlsa)
  const clr = q('[data-clear]');
  if (clr) {
    const sync = () => { clr.hidden = !ctl.value || ctl.readOnly || ctl.disabled; };
    const wipe = () => { ctl.value = ''; ctl.dispatchEvent(new Event('input', { bubbles: true })); ctl.focus(); };
    clr.addEventListener('click', wipe);
    ctl.addEventListener('input', sync);
    ctl.addEventListener('keydown', e => { if (e.key === 'Escape' && ctl.value) { e.preventDefault(); wipe(); } });
    ctl.form?.addEventListener('reset', () => setTimeout(sync));
    sync();
  }

  // Hisoblagich: «42/280». Koʻrinadigan matn aria-hidden; ekran oʻquvchiga faqat 90% va limitdan oshganda xabar beriladi
  const cnt = q('[data-count]');
  if (cnt) {
    const max = +(ctl.maxLength > 0 ? ctl.maxLength : (cnt.dataset.max || 0));
    const say = root.querySelector('[data-count-live]') || (() => { const s = document.createElement('span'); s.className = 'fx-sr-only'; s.setAttribute('role', 'status'); s.dataset.countLive = ''; cnt.after(s); return s; })();
    cnt.setAttribute('aria-hidden', 'true');
    let last = '';
    const upd = () => {
      const n = [...ctl.value].length;
      cnt.textContent = max ? `${n}/${max}` : String(n);
      const st = !max ? '' : n > max ? 'over' : n >= max * 0.9 ? 'near' : '';
      st ? cnt.dataset.state = st : cnt.removeAttribute('data-state');
      if (st !== last) { last = st; live(say, st === 'over' ? `Limitdan ${n - max} belgi oşdi` : st === 'near' ? `${max - n} belgi qoldi` : ''); }
    };
    ctl.addEventListener('input', upd); ctl.form?.addEventListener('reset', () => setTimeout(upd)); upd();
  }

  // Avto-oʻsish (zaxira): CSS field-sizing bor boʻlsa kerak emas
  if (ctl.matches('textarea[data-autosize]') && !(globalThis.CSS && CSS.supports('field-sizing', 'content'))) {
    const fit = () => { ctl.style.blockSize = 'auto'; ctl.style.blockSize = `${ctl.scrollHeight + ctl.offsetHeight - ctl.clientHeight}px`; };
    ctl.addEventListener('input', fit); fit();
  }
}

// Filtr qatori xulqi (data-fx-filterbar): faol filtr tegidagi × (.fx-chip__remove) tegni olib tashlaydi, [data-clear-all] hammasini tozalaydi;
// teglar qolmasa qator yashirinadi, [data-filter-count] da faol filtrlar soni yoziladi. Faset chip (aria-pressed, popovertarget'siz) bosilganda almashadi.
// Hodisalar (ilova filtrni qoʻllashi uchun): «fx-filter-remove» (detail.value — tegning data-value'si), «fx-filter-clear».
function filterbar(root) {
  const tags = root.querySelector('.fx-filterbar__tags');
  const counts = root.querySelectorAll('[data-filter-count]');
  const items = () => [...(tags?.querySelectorAll('.fx-chip[data-type="tag"]') || [])];
  const sync = () => {
    const n = items().length;
    if (tags) tags.hidden = n === 0;
    for (const c of counts) { c.textContent = n; c.hidden = n === 0; }
  };
  root.addEventListener('click', e => {
    const rm = e.target.closest('.fx-chip__remove');
    if (rm && tags?.contains(rm)) {
      const chip = rm.closest('.fx-chip'), next = chip.nextElementSibling?.matches('.fx-chip') ? chip.nextElementSibling : chip.previousElementSibling;
      root.dispatchEvent(new CustomEvent('fx-filter-remove', { bubbles: true, detail: { value: chip.dataset.value ?? chip.textContent.trim() } }));
      chip.remove(); sync();
      (next?.querySelector('.fx-chip__remove') || root.querySelector('.fx-search__input, [type="search"]'))?.focus();
      return;
    }
    if (e.target.closest('[data-clear-all]')) {
      for (const c of items()) c.remove();
      root.dispatchEvent(new CustomEvent('fx-filter-clear', { bubbles: true }));
      sync();
      root.querySelector('.fx-search__input, [type="search"]')?.focus();
      return;
    }
    const facet = e.target.closest('.fx-filterbar__facets .fx-chip[aria-pressed]');
    if (facet && !facet.hasAttribute('popovertarget')) facet.setAttribute('aria-pressed', String(facet.getAttribute('aria-pressed') !== 'true'));
  });
  sync();
  if (root.hasAttribute('data-builder')) builder(root);
}
// Soʻrov quruvchi (4.168): <div class="fx-filterbar" data-builder data-fx-filterbar> <div class="fx-filterbar__group" role="group">
// <div class="fx-filterbar__join" role="radiogroup"> button[role=radio][data-op=and|or] … <div class="fx-filterbar__rule"> (select maydon, select operator,
// input qiymat, button.fx-filterbar__remove) … <div class="fx-filterbar__add"> button[data-add=rule|group] … <output class="fx-filterbar__summary">.
// Yangi shart birinchi shart nusxasidan (qiymati boʻsh). VA/YOKI — radio guruhi: ← → bilan almashadi. Hodisa «fx-filter-query» {query: {op, rules:[…]}}.
function builder(root) {
  const top = root.querySelector(':scope > .fx-filterbar__group'); if (!top) return;
  const tpl = top.querySelector('.fx-filterbar__rule')?.cloneNode(true);
  const out = root.querySelector('.fx-filterbar__summary');
  const OPW = { and: 'VA', or: 'YOKI' };
  const join = g => g.querySelector(':scope > .fx-filterbar__join [aria-checked="true"]')?.dataset.op || 'and';
  const txt = el => el.tagName === 'SELECT' ? el.selectedOptions[0]?.textContent.trim() || '' : el.value.trim();
  const tree = g => ({ op: join(g), rules: [...g.children].filter(c => c.matches('.fx-filterbar__rule, .fx-filterbar__group')).map(c => c.matches('.fx-filterbar__group') ? tree(c) : (([f, o, v]) => ({ field: f?.value, op: o?.value, value: v?.value ?? '', text: [f, o, v].filter(Boolean).map(txt) }))([...c.querySelectorAll('select, input')])) });
  const say = (t, nested) => { const parts = t.rules.map(r => r.rules ? say(r, true) : `<b>${esc(r.text[0])}</b> ${esc(r.text[1])} «${esc(r.text[2] || '…')}»`); const s = parts.join(` ${OPW[t.op]} `); return nested && parts.length > 1 ? `(${s})` : s; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const update = () => {
    for (const g of root.querySelectorAll('.fx-filterbar__group')) for (const r of g.querySelectorAll(':scope > .fx-filterbar__rule')) r.dataset.join = OPW[join(g)];
    const t = tree(top);
    if (out) out.innerHTML = t.rules.length ? say(t) : 'Şart yöq — hammasi körsatiladi';
    root.dispatchEvent(new CustomEvent('fx-filter-query', { bubbles: true, detail: { query: t } }));
  };
  const newRule = () => { const r = tpl.cloneNode(true); for (const i of r.querySelectorAll('input')) i.value = ''; for (const s of r.querySelectorAll('select')) s.selectedIndex = 0; return r; };
  const newGroup = () => {
    const g = document.createElement('div'); g.className = 'fx-filterbar__group'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Ichki guruh');
    g.append(top.querySelector(':scope > .fx-filterbar__join').cloneNode(true), newRule(), top.querySelector(':scope > .fx-filterbar__add').cloneNode(true));
    g.querySelector('[data-add="group"]')?.remove();
    g.querySelectorAll('.fx-filterbar__join > [role="radio"]').forEach((b, i) => { b.setAttribute('aria-checked', String(i === 1)); b.tabIndex = i === 1 ? 0 : -1; });
    return g;
  };
  root.addEventListener('click', e => {
    const add = e.target.closest('[data-add]'), rm = e.target.closest('.fx-filterbar__remove'), jb = e.target.closest('.fx-filterbar__join > [role="radio"]');
    if (add) { const g = add.closest('.fx-filterbar__group'), n = add.dataset.add === 'group' ? newGroup() : newRule(); add.parentElement.before(n); (n.querySelector('select, input'))?.focus(); update(); }
    else if (rm) { const r = rm.closest('.fx-filterbar__rule'), g = r.parentElement; const next = r.nextElementSibling?.querySelector?.('select, input') || g.querySelector('[data-add]'); r.remove(); if (g !== top && !g.querySelector('.fx-filterbar__rule')) { const f = g.nextElementSibling?.querySelector?.('select, input, button') || top.querySelector('[data-add]'); g.remove(); f?.focus(); } else next?.focus(); update(); }
    else if (jb) { for (const b of jb.parentElement.children) { b.setAttribute('aria-checked', String(b === jb)); b.tabIndex = b === jb ? 0 : -1; } update(); }
  });
  root.addEventListener('keydown', e => {
    const jb = e.target.closest?.('.fx-filterbar__join > [role="radio"]'); if (!jb) return;
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!k) return;
    e.preventDefault(); const bs = [...jb.parentElement.children], t = bs[(bs.indexOf(jb) + k + bs.length) % bs.length]; t.click(); t.focus();
  });
  root.addEventListener('input', update); root.addEventListener('change', update);
  for (const j of root.querySelectorAll('.fx-filterbar__join')) for (const b of j.children) b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
  update();
}

// Suzuvchi oyna (4-toʻlqin 4.152): modal boʻlmagan panel (role=dialog, aria-modal=false). Ulanish:
// <section class="fx-floatwin" data-fx-floatwin aria-labelledby="…"> > .fx-floatwin__bar (sudrash joyi: .fx-floatwin__grip tugmasi, .fx-floatwin__title,
// [data-floatwin="collapse"], [data-floatwin="close"]) + .fx-floatwin__body. Ochish: <button data-floatwin-open="id"> yoki el.fxFloatwin.open().
// Sudrash: sarlavha qatorini sichqoncha/barmoq bilan; klaviatura — tutqich (.fx-floatwin__grip) fokusda: strelkalar suradi (Shift bilan — 4 barobar),
// Alt+strelka oʻlchamni oʻzgartiradi, Home — joyiga qaytaradi. Esc — yopadi (yopish tugmasi boʻlsa). Oyna ekrandan chiqmaydi.
// Hodisalar: fx-floatwin-open, fx-floatwin-close, fx-floatwin-move (detail: x, y), fx-floatwin-toggle (detail: collapsed).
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
function floatwin(root) {
  const bar = root.querySelector('.fx-floatwin__bar'), grip = root.querySelector('.fx-floatwin__grip');
  const closeBtn = root.querySelector('[data-floatwin="close"]'), colBtn = root.querySelector('[data-floatwin="collapse"]');
  if (!root.hasAttribute('role')) root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'false');
  const title = root.querySelector('.fx-floatwin__title');
  if (title && !root.hasAttribute('aria-labelledby') && !root.hasAttribute('aria-label')) { title.id ||= `fxfw-${Math.random().toString(36).slice(2, 8)}`; root.setAttribute('aria-labelledby', title.id); }
  const STEP = 16, M = 8;
  let x = 0, y = 0, opener = null;
  const inline = () => root.dataset.placement === 'inline';
  const apply = (nx, ny, clamp = true) => {
    x = nx; y = ny; root.style.setProperty('--_x', `${x}px`); root.style.setProperty('--_y', `${y}px`);
    if (clamp && !inline()) {
      const r = root.getBoundingClientRect(), vw = innerWidth, vh = innerHeight; let dx = 0, dy = 0;
      if (r.right > vw - M) dx = vw - M - r.right; if (r.left + dx < M) dx = M - r.left;
      if (r.bottom > vh - M) dy = vh - M - r.bottom; if (r.top + dy < M) dy = M - r.top;
      if (dx || dy) { x += dx; y += dy; root.style.setProperty('--_x', `${x}px`); root.style.setProperty('--_y', `${y}px`); }
    }
    root.dispatchEvent(new CustomEvent('fx-floatwin-move', { bubbles: true, detail: { x, y } }));
  };
  const setCollapsed = on => {
    root.toggleAttribute('data-collapsed', on); colBtn?.setAttribute('aria-expanded', String(!on));
    if (colBtn) colBtn.setAttribute('aria-label', on ? 'Yoyiş' : 'Yiğiş');
    root.dispatchEvent(new CustomEvent('fx-floatwin-toggle', { bubbles: true, detail: { collapsed: on } }));
  };
  const open = from => {
    opener = from || document.activeElement; root.hidden = false; apply(x, y);
    (grip || root.querySelector('button, [href], input, select, textarea, [tabindex]'))?.focus();
    root.dispatchEvent(new CustomEvent('fx-floatwin-open', { bubbles: true }));
  };
  const close = () => {
    if (root.hidden) return; root.hidden = true;
    root.dispatchEvent(new CustomEvent('fx-floatwin-close', { bubbles: true }));
    if (opener?.isConnected) opener.focus(); opener = null;
  };
  colBtn?.setAttribute('aria-expanded', String(!root.hasAttribute('data-collapsed')));
  colBtn?.addEventListener('click', () => setCollapsed(!root.hasAttribute('data-collapsed')));
  closeBtn?.addEventListener('click', close);
  fxUlanLib.tingla(root, document, 'click', e => { const b = e.target.closest?.('[data-floatwin-open]'); if (b && b.dataset.floatwinOpen === root.id) { if (root.hidden) open(b); else { opener = b; root.querySelector('.fx-floatwin__grip, button')?.focus(); } } });
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && closeBtn) { e.preventDefault(); close(); return; }
    if (e.target !== grip) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === 'Home') { e.preventDefault(); apply(0, 0); return; }
    if (!d) return;
    e.preventDefault();
    if (e.altKey && !root.hasAttribute('data-collapsed') && root.dataset.resize !== 'none') {
      root.style.inlineSize = `${Math.max(1, root.offsetWidth + d[0] * STEP)}px`; root.style.blockSize = `${Math.max(1, root.offsetHeight + d[1] * STEP)}px`;
      return;
    }
    const s = STEP * (e.shiftKey ? 4 : 1); apply(x + d[0] * s, y + d[1] * s);
  });
  // Sichqoncha / barmoq bilan sudrash — sarlavha qatoridan (tugmalardan emas, tutqichdan mumkin)
  bar?.addEventListener('pointerdown', e => {
    if (e.button !== 0 || (e.target.closest('button') && e.target.closest('button') !== grip)) return;
    e.preventDefault();
    const sx = e.clientX - x, sy = e.clientY - y;
    root.setAttribute('data-dragging', ''); bar.setPointerCapture?.(e.pointerId);
    const move = ev => apply(ev.clientX - sx, ev.clientY - sy);
    const up = ev => { bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); root.removeAttribute('data-dragging'); bar.releasePointerCapture?.(ev.pointerId); };
    bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
  });
  bar?.addEventListener('dblclick', e => { if (colBtn && !e.target.closest('button')) setCollapsed(!root.hasAttribute('data-collapsed')); });
  fxUlanLib.tingla(root, window, 'resize', () => { if (!root.hidden) apply(x, y); });
  root.fxFloatwin = { open: () => open(null), close, moveTo: (nx, ny) => apply(nx, ny), collapse: on => setCollapsed(on ?? !root.hasAttribute('data-collapsed')) };
}

// Sayt pastki qismi (fx-site-footer, data-fx-footer): ustun guruhlari (<details class="fx-site-footer__group">) kengda doim ochiq va yopilmaydi,
// telefonda (< 640 px) yigʻiladigan qator — boshida yopiq (Ustoz 20.10, Hostinger kabi). Ekran oʻlchami oʻzgarsa holat moslashadi.
function footer(root) {
  const mq = matchMedia('(max-width: 599.98px)');
  const groups = () => root.querySelectorAll('.fx-site-footer__group');
  const sync = () => { for (const g of groups()) g.open = !mq.matches; };
  root.addEventListener('click', e => { if (!mq.matches && e.target.closest('.fx-site-footer__group > summary')) e.preventDefault(); });
  mq.addEventListener('change', sync);
  sync();
}

// Formatlash yordamchisi (4-toʻlqin 4.23): son, pul (soʻm), foiz, bayt, birlik, ixcham son, sana va nisbiy vaqt — bitta funksiya, oʻzbekcha.
// fxFormat(qiymat, tur, { decimals, currency, unit, style, base, sign, now }) → matn. Turlar: number · compact · currency · percent · bytes ·
// unit · date · time · relative. Minglar oraligʻi — boʻlinmas boʻsh joy (1 250 000), kasr — vergul (1,2), manfiy — «−» (U+2212).
// Brauzer ICU'sidagi uz ma'lumotiga tayanmaydi (ba'zi brauzerda chala) — natija hamma joyda bir xil.
// Ulanish: <data class="fx-format" data-fx-format data-type="bytes" value="1258291">1258291</data> yoki
// <time class="fx-format" data-fx-format data-type="relative" datetime="…">. Parametrlar data-* da (data-decimals, data-currency …);
// value/datetime oʻzgarsa matn qayta yoziladi. JS'siz — element ichidagi matn (zaxira) koʻrinadi.
const FXF_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
const FXF_CUR = { UZS: 'söm', USD: '$', EUR: '€', RUB: '₽', KZT: '₸' };
const fxfPad = n => String(n).padStart(2, '0');
function fxfNum(n, max = 0, min = 0) {
  if (!Number.isFinite(n)) return '—';
  const neg = n < 0 && Math.abs(n).toFixed(max) !== (0).toFixed(max);
  let [i, f = ''] = Math.abs(n).toFixed(max).split('.');
  f = f.replace(/0+$/, ''); while (f.length < min) f += '0';
  return (neg ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + (f ? ',' + f : '');
}
function fxfDate(d, style) {
  if (style === 'short') return `${fxfPad(d.getDate())}.${fxfPad(d.getMonth() + 1)}.${d.getFullYear()}`;
  const day = `${d.getDate()} ${FXF_MONTHS[d.getMonth()]}`;
  return style === 'day' ? day : `${day} ${d.getFullYear()}`;
}
function fxFormat(value, type = 'number', o = {}) {
  const dec = o.decimals != null && o.decimals !== '' ? +o.decimals : null;
  const sign = (n, s) => (o.sign && n > 0 ? '+' : '') + s;
  if (type === 'date' || type === 'time' || type === 'datetime' || type === 'relative') {
    const d = value instanceof Date ? value : new Date(value); if (isNaN(d)) return String(value ?? '');
    const hm = `${fxfPad(d.getHours())}:${fxfPad(d.getMinutes())}`;
    if (type === 'time') return hm;
    if (type === 'datetime') return `${fxfDate(d, o.style)}, ${hm}`;
    if (type === 'date') return fxfDate(d, o.style);
    const now = o.now ? new Date(o.now) : new Date(), sec = Math.round((d - now) / 1000), a = Math.abs(sec);
    if (a < 45) return 'hozirgina';
    if (a > 7 * 86400 && o.style === 'auto') return fxfDate(d);
    const U = [['yil', 31536000], ['oy', 2592000], ['hafta', 604800], ['kun', 86400], ['soat', 3600], ['daqiqa', 60]];
    const [u, s] = U.find(x => a >= x[1]) || U[5], k = Math.max(1, Math.round(a / s));
    if (u === 'kun' && k === 1) return sec < 0 ? 'keça' : 'ertaga';
    return sec < 0 ? `${k} ${u} oldin` : `${k} ${u}dan keyin`;
  }
  const n = typeof value === 'number' ? value : parseFloat(String(value).replace(/[\s\u00a0]/g, '').replace(',', '.'));
  if (!Number.isFinite(n)) return String(value ?? '');
  switch (type) {
    case 'currency': {
      const c = (o.currency || 'UZS').toUpperCase();
      return sign(n, `${fxfNum(n, dec ?? (c === 'UZS' ? 0 : 2), dec ?? (c === 'UZS' ? 0 : 2))}\u00a0${FXF_CUR[c] || c}`);
    }
    case 'percent': {
      const p = o.scale === '100' || o.scale === 100 ? n : n * 100;
      return sign(p, `${fxfNum(p, dec ?? (Math.abs(p) < 10 && p % 1 ? 1 : 0))}\u00a0%`);
    }
    case 'bytes': {
      const base = +o.base || 1024, U = ['bayt', 'KB', 'MB', 'GB', 'TB'];
      let v = Math.abs(n), i = 0; while (v >= base && i < U.length - 1) { v /= base; i++; }
      return `${n < 0 ? '−' : ''}${fxfNum(v, i ? dec ?? 1 : 0)}\u00a0${U[i]}`;
    }
    case 'compact': {
      const U = [[1e12, 'trln'], [1e9, 'mlrd'], [1e6, 'mln'], [1e3, 'ming']], a = Math.abs(n), u = U.find(x => a >= x[0]);
      return sign(n, u ? `${fxfNum(n / u[0], dec ?? (a / u[0] < 100 ? 1 : 0))}\u00a0${u[1]}` : fxfNum(n, dec ?? 0));
    }
    case 'unit': return sign(n, `${fxfNum(n, dec ?? 2)}${o.unit ? '\u00a0' + o.unit : ''}`);
    default: return sign(n, fxfNum(n, dec ?? 2, o.min ? +o.min : 0));
  }
}
if (typeof window !== 'undefined') window.fxFormat = fxFormat;
function format(root) {
  const txt = root.textContent.trim(); // zaxira matn — atribut boʻlmasa qiymat shu (keyin matn almashadi, asl qiymat saqlanadi)
  const read = () => root.getAttribute('value') ?? root.getAttribute('datetime') ?? root.dataset.value ?? txt;
  const paint = () => {
    const type = root.dataset.type || 'number', v = read();
    const o = { ...root.dataset, sign: root.hasAttribute('data-sign') }, t = fxFormat(v, type, o);
    if (o.sign) { const n = parseFloat(String(v).replace(',', '.')); root.dataset.trend = n > 0 ? 'up' : n < 0 ? 'down' : 'flat'; }
    if (root.textContent !== t) root.textContent = t;
    if ((type === 'relative' || type === 'date') && !root.title) { const d = new Date(v); if (!isNaN(d)) root.title = fxFormat(d, 'datetime'); }
  };
  paint();
  new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['value', 'datetime', 'data-value', 'data-type', 'data-currency', 'data-decimals', 'data-unit', 'data-sign'] });
  root.fxFormat = paint;
}

// Gradient tanlagich (4.107): <div class="fx-gradientpicker" data-fx-gradientpicker data-name="fon" data-type="linear|radial" data-angle="135"
//   data-stops="#e8590c 0, #7048e8 100"> … .fx-gradientpicker__preview, __track, __color, __pos, [data-gtype] tugmalari, __angle (ichida knob), __css </div>
// Nuqtalar: yoʻlakni bosish — yangi nuqta (shu joydagi rang bilan), tutqichni sudrash; klaviatura (nuqta = role="slider"): ← → 1 %, Shift — 10 %,
// Home/End — 0/100, Delete/Backspace — oʻchirish (kamida 2 ta qoladi). Tanlangan nuqta rangi — input type="color", oʻrni — son maydoni.
// Burchak — ichidagi .fx-knob[data-type=angle] (input/change). Natija: CSS matni (.fx-gradientpicker__css, yashirin input) va «fx-gradient-change» {css, type, angle, stops}.
function gradientpicker(root) {
  if (root.fxGradient) return;
  const $ = s => root.querySelector(s), prev = $('.fx-gradientpicker__preview'), track = $('.fx-gradientpicker__track');
  if (!track) return;
  const color = $('.fx-gradientpicker__color'), pos = $('.fx-gradientpicker__pos'), out = $('.fx-gradientpicker__css'), angleBox = $('.fx-gradientpicker__angle'), kn = $('.fx-gradientpicker__angle .fx-knob');
  let hid = root.querySelector('input[type="hidden"]');
  if (root.dataset.name && !hid) { hid = document.createElement('input'); hid.type = 'hidden'; hid.name = root.dataset.name; root.append(hid); }
  let type = root.dataset.type === 'radial' ? 'radial' : 'linear', angle = +(root.dataset.angle ?? 90) % 360;
  let stops = (root.dataset.stops || '#1c7ed6 0, #7048e8 100').split(',').map(s => s.trim().split(/\s+/)).map(([c, p]) => ({ c: c.toLowerCase(), p: Math.min(100, Math.max(0, +p || 0)) }));
  if (stops.length < 2) stops.push({ c: '#ffffff', p: 100 });
  let cur = 0;
  const hx = n => n.toString(16).padStart(2, '0');
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const sorted = () => [...stops].sort((a, b) => a.p - b.p);
  const colorAt = p => { const s = sorted(); if (p <= s[0].p) return s[0].c; for (let i = 1; i < s.length; i++) if (p <= s[i].p) { const a = s[i - 1], b = s[i], t = (p - a.p) / (b.p - a.p || 1), A = rgb(a.c), B = rgb(b.c); return '#' + A.map((x, k) => hx(Math.round(x + (B[k] - x) * t))).join(''); } return s.at(-1).c; };
  const list = () => sorted().map(s => `${s.c} ${s.p}%`).join(', ');
  const css = () => type === 'radial' ? `radial-gradient(circle, ${list()})` : `linear-gradient(${angle}deg, ${list()})`;
  function render(fire = true) {
    root.style.setProperty('--_g', css()); track.style.setProperty('--_line', `linear-gradient(90deg, ${list()})`);
    const btns = [...track.querySelectorAll('.fx-gradientpicker__stop')];
    while (btns.length < stops.length) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-gradientpicker__stop'; b.setAttribute('role', 'slider'); b.setAttribute('aria-valuemin', '0'); b.setAttribute('aria-valuemax', '100'); track.append(b); btns.push(b); }
    while (btns.length > stops.length) btns.pop().remove();
    const order = sorted();
    stops.forEach((s, i) => {
      const b = btns[i]; b.dataset.i = i; b.style.setProperty('--_pos', s.p); b.style.setProperty('--_c', s.c);
      b.setAttribute('aria-valuenow', s.p); b.setAttribute('aria-valuetext', `${s.c.toUpperCase()}, ${s.p} %`);
      b.setAttribute('aria-label', `Toʻxtash nuqtasi ${order.indexOf(s) + 1} / ${stops.length}`);
      b.setAttribute('aria-selected', String(i === cur)); b.tabIndex = i === cur ? 0 : -1;
    });
    if (color) color.value = stops[cur].c; if (pos && document.activeElement !== pos) pos.value = stops[cur].p;
    for (const t of root.querySelectorAll('[data-gtype]')) t.setAttribute('aria-pressed', String(t.dataset.gtype === type));
    if (angleBox) angleBox.hidden = type === 'radial';
    if (out) out.value = css(); if (hid) hid.value = css();
    if (fire) root.dispatchEvent(new CustomEvent('fx-gradient-change', { bubbles: true, detail: { css: css(), type, angle, stops: sorted().map(s => ({ ...s })) } }));
  }
  const pick = (i, focus) => { cur = i; render(false); if (focus) track.querySelector(`[data-i="${i}"]`)?.focus(); };
  const pctOf = e => { const r = track.getBoundingClientRect(); return Math.round(Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100))); };
  let drag = null;
  track.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const b = e.target.closest('.fx-gradientpicker__stop');
    if (b) { e.preventDefault(); drag = +b.dataset.i; pick(drag, true); try { track.setPointerCapture(e.pointerId); } catch {} return; }
    const p = pctOf(e); stops.push({ c: colorAt(p), p }); pick(stops.length - 1, true); render();
  });
  track.addEventListener('pointermove', e => { if (drag != null) { stops[drag].p = pctOf(e); render(); } });
  const end = () => { drag = null; };
  track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
  track.addEventListener('keydown', e => {
    const b = e.target.closest('.fx-gradientpicker__stop'); if (!b) return;
    const i = +b.dataset.i, s = stops[i], st = e.shiftKey ? 10 : 1;
    const d = { ArrowRight: st, ArrowUp: st, ArrowLeft: -st, ArrowDown: -st }[e.key];
    if (d) { e.preventDefault(); s.p = Math.min(100, Math.max(0, s.p + d)); render(); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); s.p = e.key === 'Home' ? 0 : 100; render(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && stops.length > 2) { e.preventDefault(); stops.splice(i, 1); pick(Math.max(0, i - 1), true); render(); }
    else if (e.key === 'Tab') return;
  });
  track.addEventListener('focusin', e => { const b = e.target.closest('.fx-gradientpicker__stop'); if (b && +b.dataset.i !== cur) pick(+b.dataset.i); });
  color?.addEventListener('input', () => { stops[cur].c = color.value.toLowerCase(); render(); });
  pos?.addEventListener('input', () => { if (pos.value === '') return; stops[cur].p = Math.min(100, Math.max(0, Math.round(+pos.value))); render(); });
  root.addEventListener('click', e => { const t = e.target.closest('[data-gtype]'); if (t && root.contains(t)) { type = t.dataset.gtype; render(); } });
  if (kn) {
    kn.dataset.type = 'angle'; kn.dataset.value = angle;
    const onKnob = e => { if (e.target !== kn) return; angle = +e.detail?.value || 0; render(); };
    kn.addEventListener('input', onKnob); kn.addEventListener('change', onKnob);
  }
  root.fxGradient = { get: css, set: (t, a, s) => { if (t) type = t; if (a != null) { angle = +a; kn?.fxSetKnob?.(a); } if (s) stops = s.map(x => ({ c: x.c.toLowerCase(), p: x.p })); cur = 0; render(); } };
  render(false);
}

// Kartalar toʻri (4.138): <ul class="fx-gridlist" data-fx-gridlist data-select="multiple|single|none" aria-label="Fayllar">
//   <li class="fx-gridlist__item" data-value="…"> [.fx-gridlist__media] .fx-gridlist__body(.fx-gridlist__title, __meta) [.fx-gridlist__actions > button…] </li></ul>
// APG grid (har karta — role="row", bitta Tab bekati). ← → ↑ ↓ — joylashuv boʻyicha qoʻshni karta (ustunlar soni ekran eniga bogʻliq),
// Home/End — birinchi/oxirgi, Ctrl+Home/End ham. Boʻshliq — tanlash (single: bittasi), Shift+strelka — tanlovni kengaytirish, Ctrl+A — hammasi,
// Esc — tanlovni tozalash. Enter — karta ichidagi amallarga kiradi (Tab/Shift+Tab ular orasida, Esc — kartaga qaytadi); amal boʻlmasa —
// «fx-gridlist-open». Ikki marta bosish — ochish. Hodisa «fx-gridlist-select» {values, items}. Yonidagi [data-fx-gridlist-status="<id>"] ga «N ta tanlandi».
function gridlist(root) {
  if (root.fxGrid) return;
  const mode = root.dataset.select || 'multiple';
  const items = () => [...root.querySelectorAll(':scope > .fx-gridlist__item')].filter(i => !i.hidden);
  root.setAttribute('role', 'grid'); if (mode === 'multiple') root.setAttribute('aria-multiselectable', 'true');
  for (const it of items()) {
    it.setAttribute('role', 'row'); it.tabIndex = -1; if (mode !== 'none' && !it.hasAttribute('aria-selected')) it.setAttribute('aria-selected', 'false');
    if (!it.querySelector('.fx-gridlist__check') && mode !== 'none') { const c = document.createElement('span'); c.className = 'fx-gridlist__check'; c.setAttribute('aria-hidden', 'true'); it.prepend(c); }
    // gridcell: karta ichidagi hamma narsa bitta katakda
    if (!it.querySelector(':scope > [role="gridcell"]')) { const cell = document.createElement('div'); cell.setAttribute('role', 'gridcell'); cell.style.display = 'contents'; cell.append(...[...it.childNodes].filter(n => !(n.classList?.contains('fx-gridlist__check')))); it.append(cell); }
    for (const a of it.querySelectorAll('.fx-gridlist__actions :is(button, a, input)')) a.tabIndex = -1;
    const t = it.querySelector('.fx-gridlist__title'); if (t && !it.hasAttribute('aria-label')) it.setAttribute('aria-label', [t.textContent.trim(), it.querySelector('.fx-gridlist__meta')?.textContent.trim()].filter(Boolean).join(', '));
  }
  const status = root.id ? document.querySelector(`[data-fx-gridlist-status="${root.id}"]`) : null;
  let cur = items().find(i => i.getAttribute('aria-selected') === 'true') || items()[0], anchor = cur;
  if (cur) cur.tabIndex = 0;
  const focusItem = (it, move = true) => { if (!it) return; if (cur && cur !== it) cur.tabIndex = -1; cur = it; it.tabIndex = 0; if (move) { it.focus(); it.scrollIntoView?.({ block: 'nearest' }); } };
  const selected = () => items().filter(i => i.getAttribute('aria-selected') === 'true');
  const emit = () => {
    const s = selected(); if (status) status.textContent = s.length ? `${s.length} ta tanlandi` : '';
    root.dispatchEvent(new CustomEvent('fx-gridlist-select', { bubbles: true, detail: { values: s.map(i => i.dataset.value ?? i.querySelector('.fx-gridlist__title')?.textContent.trim()), items: s } }));
  };
  const setSel = (it, v) => { if (mode === 'none' || it.getAttribute('aria-disabled') === 'true') return; if (mode === 'single' && v) for (const o of items()) o.setAttribute('aria-selected', 'false'); it.setAttribute('aria-selected', String(v)); };
  const range = (a, b) => { const L = items(), i = L.indexOf(a), j = L.indexOf(b); for (const o of L) o.setAttribute('aria-selected', 'false'); for (let k = Math.min(i, j); k <= Math.max(i, j); k++) setSel(L[k], true); };
  // geometriya boʻyicha qoʻshni: bir xil qatordagi (top) chap/oʻng; yuqori/pastki qatordagi eng yaqin markaz
  const neighbor = (it, dir) => {
    const L = items(), i = L.indexOf(it);
    if (dir === 'left') return L[i - 1]; if (dir === 'right') return L[i + 1];
    const r = it.getBoundingClientRect(), cx = r.left + r.width / 2;
    const rows = [...new Set(L.map(o => Math.round(o.getBoundingClientRect().top)))].sort((a, b) => a - b), ri = rows.indexOf(Math.round(r.top));
    const target = rows[ri + (dir === 'down' ? 1 : -1)]; if (target === undefined) return null;
    return L.filter(o => Math.round(o.getBoundingClientRect().top) === target).sort((a, b) => Math.abs(a.getBoundingClientRect().left + a.getBoundingClientRect().width / 2 - cx) - Math.abs(b.getBoundingClientRect().left + b.getBoundingClientRect().width / 2 - cx))[0];
  };
  const acts = it => [...it.querySelectorAll('.fx-gridlist__actions :is(button, a, input):not(:disabled)')];
  root.addEventListener('keydown', e => {
    const inAct = e.target.closest('.fx-gridlist__actions'), it = e.target.closest('.fx-gridlist__item');
    if (!it || !root.contains(it)) return;
    if (inAct) {
      const A = acts(it), i = A.indexOf(e.target);
      if (e.key === 'Escape') { e.preventDefault(); focusItem(it); }
      else if (e.key === 'Tab') { e.preventDefault(); A[(i + (e.shiftKey ? -1 : 1) + A.length) % A.length].focus(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); A[(i + (e.key === 'ArrowRight' ? 1 : -1) + A.length) % A.length].focus(); }
      return;
    }
    if (e.target !== it) return;
    const L = items(), k = e.key, ctrl = e.ctrlKey || e.metaKey;
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    let n = null;
    if (map[k]) n = neighbor(it, document.dir === 'rtl' && (k === 'ArrowLeft' || k === 'ArrowRight') ? (k === 'ArrowLeft' ? 'right' : 'left') : map[k]);
    else if (k === 'Home') n = L[0]; else if (k === 'End') n = L.at(-1);
    if (map[k] || k === 'Home' || k === 'End') {
      e.preventDefault(); if (!n) return;
      focusItem(n);
      if (e.shiftKey && mode === 'multiple') { range(anchor || it, n); emit(); } else anchor = n;
      return;
    }
    if (k === ' ') { e.preventDefault(); setSel(it, it.getAttribute('aria-selected') !== 'true'); anchor = it; emit(); }
    else if (k === 'Enter') { e.preventDefault(); const A = acts(it); if (A.length) A[0].focus(); else root.dispatchEvent(new CustomEvent('fx-gridlist-open', { bubbles: true, detail: { item: it, value: it.dataset.value } })); }
    else if (k === 'Escape' && selected().length) { e.preventDefault(); for (const o of L) o.setAttribute('aria-selected', 'false'); emit(); }
    else if (ctrl && k.toLowerCase() === 'a' && mode === 'multiple') { e.preventDefault(); for (const o of L) setSel(o, true); emit(); }
  });
  root.addEventListener('click', e => {
    const it = e.target.closest('.fx-gridlist__item'); if (!it || !root.contains(it)) return;
    if (e.target.closest('.fx-gridlist__actions')) return;
    focusItem(it);
    if (e.shiftKey && mode === 'multiple') { range(anchor || it, it); }
    else if (mode === 'multiple' && !(e.ctrlKey || e.metaKey) && root.hasAttribute('data-replace')) { for (const o of items()) o.setAttribute('aria-selected', 'false'); setSel(it, true); anchor = it; }
    else { setSel(it, it.getAttribute('aria-selected') !== 'true'); anchor = it; }
    emit();
  });
  root.addEventListener('dblclick', e => { const it = e.target.closest('.fx-gridlist__item'); if (it && root.contains(it)) root.dispatchEvent(new CustomEvent('fx-gridlist-open', { bubbles: true, detail: { item: it, value: it.dataset.value } })); });
  root.addEventListener('focusin', e => { const it = e.target.closest('.fx-gridlist__item'); if (it && e.target === it && it !== cur) focusItem(it, false); });
  root.fxGrid = { selected, clear() { for (const o of items()) o.setAttribute('aria-selected', 'false'); emit(); } };
}

// Faollik xaritasi xulqi: data-start (ISO) dan boshlab data-values (vergul bilan) bo'yicha kunlik kataklarni quradi — ustunlar haftalar (Dushanbadan),
// oy yozuvlari, hafta kunlari yozuvi, daraja 0–4 (0 — yo'q; qolgani data-max yoki eng kattasiga nisbatan) va Kam…Ko'p shkalasi.
// Har katak role="listitem" + aria-label/title «17-oktyabr: 5 ta faollik» (data-unit — «ta faollik»). Tayyor kataklar (.fx-heatmap__cell) berilgan bo'lsa — tegmaydi.
// Ulanish: <div class="fx-heatmap" data-fx-heatmap data-start="2026-06-01" data-values="0,2,5,…">.
function heatmap(root) {
  if (root.querySelector('.fx-heatmap__cell')) return;
  const MS = 864e5;
  const SHORT = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
  const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
  const [y, m, d] = (root.dataset.start || '').split('-').map(Number);
  const vals = (root.dataset.values || '').split(',').map(s => parseFloat(s) || 0);
  if (!y || !vals.length) return;
  const unit = root.dataset.unit || 'ta faollik';
  const t0 = Date.UTC(y, m - 1, d), lead = (new Date(t0).getUTCDay() + 6) % 7;
  const max = parseFloat(root.dataset.max) || Math.max(...vals, 1);
  const level = v => v <= 0 ? 0 : Math.min(4, Math.ceil(4 * v / max));
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  const grid = el('div', 'fx-heatmap__grid'); grid.setAttribute('role', 'list');
  if (root.hasAttribute('aria-label')) grid.setAttribute('aria-label', root.getAttribute('aria-label'));
  for (let i = 0; i < lead; i++) { const c = el('span', 'fx-heatmap__cell'); c.dataset.empty = ''; c.setAttribute('aria-hidden', 'true'); grid.append(c); }
  const months = el('div', 'fx-heatmap__months'); months.setAttribute('aria-hidden', 'true');
  let lastMonth = -1;
  vals.forEach((v, i) => {
    const day = new Date(t0 + i * MS), col = Math.floor((lead + i) / 7) + 1;
    // oy yozuvi — oy yangi boshlangan haftaning (Du–Pay) ustunida
    if (day.getUTCMonth() !== lastMonth && (i === 0 || (lead + i) % 7 < 4)) { const s = el('span', null, SHORT[day.getUTCMonth()]); s.style.gridColumn = col; months.append(s); lastMonth = day.getUTCMonth(); }
    const c = el('span', 'fx-heatmap__cell'); c.dataset.level = level(v); c.setAttribute('role', 'listitem');
    const lab = `${day.getUTCDate()}-${MON[day.getUTCMonth()]}: ${v} ${unit}`; c.setAttribute('aria-label', lab); c.title = lab;
    grid.append(c);
  });
  const dows = el('div', 'fx-heatmap__dows'); dows.setAttribute('aria-hidden', 'true');
  ['Du', '', 'Çor', '', 'Ju', '', 'Yak'].forEach(t => dows.append(el('span', null, t)));
  const plot = el('div', 'fx-heatmap__plot');
  plot.append(el('span'), months, dows, grid);
  const legend = el('div', 'fx-heatmap__legend'); legend.setAttribute('aria-hidden', 'true');
  legend.append(el('span', null, 'Kam'));
  for (let i = 0; i <= 4; i++) { const c = el('span', 'fx-heatmap__cell'); c.dataset.level = i; legend.append(c); }
  legend.append(el('span', null, 'Köp'));
  root.append(plot, legend);
}

// «Foydali boʻldimi?» (4.199): <section class="fx-helpful" data-fx-helpful data-id="sahifa-kaliti"> — [data-helpful="yes|no"] tugmalari
// (aria-pressed), tanlovdan keyin .fx-helpful__form ochiladi: [data-helpful-for="no"] / [data-helpful-for="yes"] qismlari faqat shu
// javobda koʻrinadi (sabab chip'lari — checkbox, izoh — textarea). «Yuborish» yoki [data-helpful-skip] → hodisa «fx-helpful»
// {id, value: 'yes'|'no', reasons: [], comment} va .fx-helpful__thanks (fokus shu yerga). Javob localStorage'da «fx-helpful:<id>» —
// qayta kirganda rahmat holati koʻrinadi (data-demo — saqlamaydi). Esc formada — tanlovni bekor qiladi, fokus tugmaga qaytadi.
function helpful(root) {
  const id = root.dataset.id || location.pathname, key = `fx-helpful:${id}`, demo = root.hasAttribute('data-demo');
  const btns = [...root.querySelectorAll('[data-helpful]')], form = root.querySelector('.fx-helpful__form'), thanks = root.querySelector('.fx-helpful__thanks'), ask = root.querySelector('.fx-helpful__ask');
  let value = null;
  const show = v => {
    value = v;
    for (const b of btns) b.setAttribute('aria-pressed', String(b.dataset.helpful === v));
    root.dataset.state = v ? 'answered' : 'idle';
    if (!form) return;
    form.hidden = !v;
    for (const el of form.querySelectorAll('[data-helpful-for]')) el.hidden = el.dataset.helpfulFor !== v;
    if (v) (form.querySelector('[data-helpful-for]:not([hidden]) input, [data-helpful-for]:not([hidden]) textarea, textarea') || form).focus();
  };
  const finish = (skip) => {
    const vis = el => !el.closest('[hidden]');
    const reasons = form ? [...form.querySelectorAll('input[type="checkbox"]:checked')].filter(vis).map(i => i.value) : [];
    const ta = form ? [...form.querySelectorAll('textarea')].find(vis) : null;
    const detail = { id, value, reasons: skip ? [] : reasons, comment: skip ? '' : (ta?.value.trim() || '') };
    if (!demo) try { localStorage.setItem(key, JSON.stringify({ value, at: new Date().toISOString() })); } catch { /* xususiy rejim */ }
    root.dispatchEvent(new CustomEvent('fx-helpful', { bubbles: true, detail }));
    if (ask) ask.hidden = true; if (form) form.hidden = true;
    root.dataset.state = 'done';
    if (thanks) { thanks.hidden = false; thanks.tabIndex = -1; thanks.focus(); }
  };
  // formasiz (ixcham) variant — bosish darhol yuboradi
  for (const b of btns) b.addEventListener('click', () => { if (!form) { show(b.dataset.helpful); finish(true); return; } show(b.getAttribute('aria-pressed') === 'true' && !form.hidden ? null : b.dataset.helpful); });
  form?.addEventListener('submit', e => { e.preventDefault(); finish(false); });
  root.querySelector('[data-helpful-skip]')?.addEventListener('click', () => finish(true));
  form?.addEventListener('keydown', e => { if (e.key === 'Escape') { const was = value; show(null); btns.find(b => b.dataset.helpful === was)?.focus(); } });
  root.querySelector('[data-helpful-again]')?.addEventListener('click', () => {
    if (!demo) try { localStorage.removeItem(key); } catch {}
    if (thanks) thanks.hidden = true; if (ask) ask.hidden = false; show(null); btns[0]?.focus();
  });
  if (form) form.hidden = true;
  if (thanks) thanks.hidden = true;
  let saved = null; if (!demo) try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  if (saved?.value) { value = saved.value; if (ask) ask.hidden = true; if (thanks) thanks.hidden = false; root.dataset.state = 'done'; } else show(null);
}

// Hover karta (4.149): nishon <a|button data-fx-hovercard="<karta id>"> + <div class="fx-hovercard" id popover="manual">.
// Sichqoncha ustida ~500 ms, klaviatura fokusida ~300 ms dan keyin ochiladi (data-delay bilan oʻzgartiriladi), nishon va karta ustidan
// chiqilgach ~250 ms da yopiladi; Esc yopadi (fokus nishonda qoladi). Karta nishon ostida (sigʻmasa tepasida), ekran chetidan chiqmaydi.
// Nishonga aria-describedby (karta matni ekran oʻquvchida e'lon qilinadi) va aria-expanded qoʻyiladi. Hodisa «fx-hovercard-open».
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
function hovercard(trigger) {
  const card = document.getElementById(trigger.dataset.fxHovercard || '');
  if (!card || !card.showPopover) return;
  let openT = 0, closeT = 0;
  const delay = Number(trigger.dataset.delay) || 500;
  if (!card.hasAttribute('popover')) card.setAttribute('popover', 'manual');
  trigger.setAttribute('aria-describedby', [trigger.getAttribute('aria-describedby'), card.id].filter(Boolean).join(' '));
  trigger.setAttribute('aria-expanded', 'false');
  const place = () => {
    const r = trigger.getBoundingClientRect(), c = card.getBoundingClientRect(), m = 8, gap = 8;
    let x = Math.min(Math.max(m, r.left), innerWidth - c.width - m), y = r.bottom + gap, side = 'bottom';
    if (y + c.height > innerHeight - m && r.top - gap - c.height > m) { y = r.top - gap - c.height; side = 'top'; }
    card.style.setProperty('--_x', `${x}px`); card.style.setProperty('--_y', `${y}px`); card.dataset.side = side;
  };
  const open = () => { clearTimeout(closeT); if (card.matches(':popover-open')) return; card.showPopover(); place(); trigger.setAttribute('aria-expanded', 'true'); trigger.dispatchEvent(new CustomEvent('fx-hovercard-open', { bubbles: true, detail: { card } })); };
  const close = () => { clearTimeout(openT); if (card.matches(':popover-open')) card.hidePopover(); trigger.setAttribute('aria-expanded', 'false'); };
  const later = (fn, ms) => () => { clearTimeout(openT); clearTimeout(closeT); if (fn === open) openT = setTimeout(open, ms); else closeT = setTimeout(close, ms); };
  trigger.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') later(open, delay)(); });
  trigger.addEventListener('pointerleave', later(close, 250));
  card.addEventListener('pointerenter', () => clearTimeout(closeT));
  card.addEventListener('pointerleave', later(close, 250));
  trigger.addEventListener('focus', () => { if (trigger.matches(':focus-visible')) later(open, Math.min(delay, 300))(); });
  trigger.addEventListener('blur', e => { if (!card.contains(e.relatedTarget)) later(close, 150)(); });
  card.addEventListener('focusout', e => { if (!card.contains(e.relatedTarget) && e.relatedTarget !== trigger) later(close, 150)(); });
  const esc = e => { if (e.key === 'Escape' && card.matches(':popover-open')) { e.preventDefault(); close(); trigger.focus(); } };
  trigger.addEventListener('keydown', esc); card.addEventListener('keydown', esc);
  fxUlanLib.tingla(trigger, window, 'scroll', () => { if (card.matches(':popover-open')) place(); }, { passive: true, capture: true });
}

// Ikon harakati — CSS yetmaydigan uç holat uçun (WU #1386). Ulaniş: <svg class="fx-icon" data-motion="bell" data-fx-iconmotion>.
// Hover va focus-visible — CSS'da (icon.css). Xulq qöşadi: 1) tap — sensorli ekranda (hover yöq) ota boşqaruvni bosganda;
// 2) holat almaşişi — ota boşqaruvda data-state / aria-pressed / aria-checked / aria-selected / aria-current / aria-expanded
//    yangi qiymat olganda (bekor qilinişi — "false", olib taşlaş — harakatsiz); 3) bildirişnoma — ota içidagi matn (masalan .fx-count) özgarsa.
// data-motion-on="tap state text" — qaysilari (standart: hammasi). Bir vaqtda bitta: yangi harakat boşlansa oldingisi töxtaydi.
// draw uçun eng uzun çiziq uzunligi ölçanadi (--fx-icon-draw-len), path'da pathLength="1" bölsa — 1. Harakat kamaytirilsa — CSS statik qiladi.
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
let fxIconMotionJoriy = null;
function iconmotion(root) {
  const ota = root.closest('a[href], button, [role="button"], [role="tab"], [role="menuitem"], [role="link"], summary, label') || root.parentElement;
  const on = (root.dataset.motionOn || 'tap state text').split(/\s+/);
  const oyna = () => { if (root.hasAttribute('data-motion-play')) root.removeAttribute('data-motion-play'); };
  const play = () => {
    if (fxIconMotionJoriy && fxIconMotionJoriy !== root) fxIconMotionJoriy.removeAttribute('data-motion-play');
    root.removeAttribute('data-motion-play'); void root.getBoundingClientRect(); root.setAttribute('data-motion-play', '');
    fxIconMotionJoriy = root;
  };
  root.addEventListener('animationend', oyna); root.addEventListener('animationcancel', oyna);
  if (root.dataset.motion === 'draw' && !root.style.getPropertyValue('--fx-icon-draw-len')) {
    const id = (root.querySelector('use')?.getAttribute('href') || '').replace(/^#/, '');
    const manba = (id && document.getElementById(id)) || root;
    const yollar = [...manba.querySelectorAll('path, line, polyline, polygon, circle, ellipse, rect')];
    if (yollar.length && yollar.every(p => p.getAttribute('pathLength') === '1')) root.style.setProperty('--fx-icon-draw-len', '1');
    else { const L = Math.max(0, ...yollar.map(p => { try { return p.getTotalLength(); } catch { return 0; } })); if (L) root.style.setProperty('--fx-icon-draw-len', String(Math.ceil(L) + 1)); }
  }
  if (!ota) return;
  if (on.includes('tap')) ota.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !ota.matches(':disabled, [aria-disabled="true"]')) play(); });
  const ATTR = ['data-state', 'aria-pressed', 'aria-checked', 'aria-selected', 'aria-current', 'aria-expanded'];
  if (on.includes('state') || on.includes('text')) fxUlanLib.kuzat(root, ota, list => {
    for (const m of list) {
      if (m.type === 'attributes' && on.includes('state') && m.target === ota) { const v = ota.getAttribute(m.attributeName); if (v !== null && v !== 'false' && v !== m.oldValue) return play(); }
      if (!on.includes('text') || root.contains(m.target)) continue;
      if (m.type === 'characterData') return play();
      // childList: ota içidagi element yoki otaga bevosita yozilgan matn tuguni almaşdi (ikonning özi emas)
      if (m.type === 'childList' && [...m.addedNodes, ...m.removedNodes].some(x => x !== root && !(x.contains && x.contains(root)) && (x.nodeType === 3 || m.target !== ota))) return play();
    }
  }, { ...(on.includes('state') ? { attributes: true, attributeFilter: ATTR, attributeOldValue: true } : {}),   // attributeFilter attributes:false bilan — TypeError
    ...(on.includes('text') ? { subtree: true, childList: true, characterData: true } : {}) });
}

// Rasm xulqi: yuklanish holatini ildizga yozadi — data-state="loading|loaded|error" (blur xira joy va zaxira holat shunga tayanadi).
// Ulanish: <figure class="fx-image" data-fx-image> ichida <img>. Rasm keyin qoʻshilsa ham (lazy) load/error eshitiladi.
function image(root) {
  const img = root.querySelector('img'); if (!img) return;
  const set = s => { root.dataset.state = s; if (s !== 'loading') root.dispatchEvent(new CustomEvent('fx-image-' + s, { bubbles: true })); };
  img.addEventListener('load', () => set('loaded'));
  img.addEventListener('error', () => set('error'));
  if (img.complete) set(img.naturalWidth > 0 ? 'loaded' : (img.getAttribute('src') ? 'error' : 'loading')); else set('loading');
}

// Kiruvchilar xulqi: qator bosilsa oʻqilgan boʻladi; [data-inbox="read|snooze|archive"] tugmalari qator amallari
// ("read" — oʻqilgan/oʻqilmagan almashadi), [data-inbox="read-all"] — hammasi oʻqilgan. Qator yoʻqolsa (archive/snooze)
// kun sarlavhasi ham yashirinadi, hammasi boʻlmasa .fx-inbox__empty koʻrinadi. Fokus keyingi qatorga oʻtadi.
// Hodisalar (bubbles): fx-inbox-change {unread} — son oʻzgarganda; fx-inbox-action {action, item} — ilova serverga yozishi uchun.
// Tashqaridan: root.dataset.filter = "mention" — faqat data-kind mos qatorlar; root.dispatchEvent(new Event('fx-inbox-read-all')).
// Ulanish: <div class="fx-inbox" data-fx-inbox>.
function inbox(root) {
  const rows = () => [...root.querySelectorAll('.fx-inbox__item')];
  const live = r => !r.hidden;
  const sync = () => {
    const f = root.dataset.filter || '';
    for (const r of rows()) r.hidden = r.hasAttribute('data-gone') || (f !== '' && f !== 'all' && r.dataset.kind !== f);
    for (const g of root.querySelectorAll('.fx-inbox__group')) g.hidden = ![...g.querySelectorAll('.fx-inbox__item')].some(live);
    const e = root.querySelector('.fx-inbox__empty'); if (e) e.hidden = rows().some(live);
    const unread = rows().filter(r => !r.hasAttribute('data-gone') && r.hasAttribute('data-unread')).length;
    for (const r of rows()) { const t = r.querySelector('[data-inbox="read"]'); if (t) { const u = r.hasAttribute('data-unread'); t.setAttribute('aria-label', u ? 'Öqilgan deb belgilaş' : 'Öqilmagan deb belgilaş'); t.setAttribute('aria-pressed', String(!u)); } }
    root.dispatchEvent(new CustomEvent('fx-inbox-change', { bubbles: true, detail: { unread } }));
  };
  const emit = (action, item) => root.dispatchEvent(new CustomEvent('fx-inbox-action', { bubbles: true, detail: { action, item } }));
  const leave = (item, how) => {
    const vis = rows().filter(live), next = vis[vis.indexOf(item) + 1] || vis[vis.indexOf(item) - 1];
    const done = () => { item.setAttribute('data-gone', how); item.removeAttribute('data-leaving'); sync(); next?.querySelector('a, button')?.focus(); };
    item.setAttribute('data-leaving', '');
    matchMedia('(prefers-reduced-motion: reduce)').matches ? done() : setTimeout(done, 160);
  };
  const readAll = () => { for (const r of rows()) r.removeAttribute('data-unread'); emit('read-all', null); sync(); };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-inbox]');
    if (b && root.contains(b)) {
      const item = b.closest('.fx-inbox__item'), a = b.dataset.inbox;
      if (a === 'read-all') readAll();
      else if (item && a === 'read') { item.toggleAttribute('data-unread'); emit('read', item); sync(); }
      else if (item && (a === 'archive' || a === 'snooze')) { emit(a, item); leave(item, a); }
      return;
    }
    const link = e.target.closest('.fx-inbox__body'), item = link?.closest('.fx-inbox__item');
    if (item?.hasAttribute('data-unread')) { item.removeAttribute('data-unread'); emit('read', item); sync(); }
  });
  root.addEventListener('fx-inbox-read-all', readAll);
  root.addEventListener('keydown', e => {
    if (e.target.closest('input, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
    const item = e.target.closest?.('.fx-inbox__item'); if (!item) return;
    const k = { e: 'archive', h: 'snooze', u: 'read' }[e.key.toLowerCase()]; if (!k) return;
    root.querySelector(`.fx-inbox__item:focus-within [data-inbox="${k}"]`)?.click();
  });
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-filter'] });
  sync();
}

// Joyida tahrir: ko'rinish tugmasi bosilsa/Enter — maydon; Enter yoki fokus ketishi saqlaydi, Esc bekor qiladi.
// Ulanish: <span class="fx-inline-edit" data-fx-inlineedit> <button type="button" class="fx-inline-edit__view">Matn</button> <input class="fx-input fx-inline-edit__input" hidden>.
function inlineedit(root) {
  const view = root.querySelector('.fx-inline-edit__view'), input = root.querySelector('.fx-inline-edit__input'); if (!view || !input) return;
  const empty = root.dataset.placeholder || 'Qöşiş';
  const paint = () => { const t = input.value.trim(); view.textContent = t || empty; view.toggleAttribute('data-empty', !t); };
  if (!input.value) input.value = view.hasAttribute('data-empty') ? '' : view.textContent.trim(); paint();
  let before = '', done = false;
  const open = () => { before = input.value; done = false; view.hidden = true; input.hidden = false; input.focus(); input.select(); };
  const close = (save, refocus) => {
    if (done) return; done = true;
    if (!save) input.value = before; else if (input.required && !input.value.trim()) input.value = before;
    paint(); input.hidden = true; view.hidden = false; if (refocus) view.focus();
    if (save && input.value !== before) { root.setAttribute('data-saved', ''); setTimeout(() => root.removeAttribute('data-saved'), 900); root.dispatchEvent(new CustomEvent('fx-inline-edit-save', { bubbles: true, detail: { value: input.value } })); }
  };
  view.addEventListener('click', open);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); close(true, true); } else if (e.key === "Escape") { e.preventDefault(); close(false, true); } });
  input.addEventListener('blur', () => close(true));
}

// «Ilovani örnating» kartasi (Olim — Manbaa, FoxOS; Ustoz 30.10: «Android va iOS uçun yuklab oliş qayerda?»).
// Ulaniş: <section class="fx-install" data-fx-install="manbaa" hidden> … [data-install-prompt] … [data-install-ios] … [data-install-close].
// Android/Chrome/Edge: brauzer «beforeinstallprompt» bersa — karta va bitta «Örnatiş» tugmasi (brauzer oynasini oçadi).
// iOS (Safari va boşqa iOS brauzerlar): örnatiş tugmasi yöq — «Ulaşiş → Bosh ekranga qöşiş» qadamlari körinadi.
// Örnatilgan (standalone) ilovada, prompt bermaydigan brauzerda va yopilgandan keyin (data-again kun, standart 30) — karta yaşirin.
// data-platform="android|ios" — namuna va sinov uçun platformani majburlaş. Hodisalar: fx-install-shown, fx-install-done, fx-install-close.
let fxInstallPrompt = null;
if (typeof window !== 'undefined') {
  // hodisa foxui.js yuklanişidan oldin kelişi mumkin — modul darajasida uşlab qolamiz
  // brauzerning öz taklifi faqat kartasi bor sahifada töxtatiladi (Oqil 30.10) — kartasiz sahifada foydalanuvçi örnatiş yölini yöqotmasin
  addEventListener('beforeinstallprompt', e => { fxInstallPrompt = e; if (document.querySelector('[data-fx-install]')) e.preventDefault(); dispatchEvent(new CustomEvent('fx-install-ready')); }); // swap-ok: modul darajasida, bir marta
}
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
function install(root) {
  const key = `fx-install:${root.dataset.fxInstall || location.host}`, kun = Number(root.dataset.again) || 30;
  const yopilgan = () => { try { const t = Number(localStorage.getItem(key)); return t > 0 && Date.now() - t < kun * 864e5; } catch { return false; } };
  const eslab = () => { try { localStorage.setItem(key, String(Date.now())); } catch { /* saqlab bölmadi — mayli */ } };
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = root.dataset.platform ? root.dataset.platform === 'ios'
    : /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const tugma = root.querySelector('[data-install-prompt]'), qadam = root.querySelector('[data-install-ios]');
  const korsat = tur => {
    if (standalone() || yopilgan()) return;
    if (tugma) tugma.hidden = tur !== 'prompt';
    if (qadam) qadam.hidden = tur !== 'ios';
    root.hidden = false; root.dataset.tur = tur;
    root.dispatchEvent(new CustomEvent('fx-install-shown', { bubbles: true, detail: { tur } }));
  };
  const yashir = () => { root.hidden = true; };
  if (ios) korsat('ios');
  else if (fxInstallPrompt || root.dataset.platform === 'android') korsat('prompt');
  fxUlanLib.tingla(root, window, 'fx-install-ready', () => { if (!ios) korsat('prompt'); });
  fxUlanLib.tingla(root, window, 'appinstalled', () => { eslab(); yashir(); root.dispatchEvent(new CustomEvent('fx-install-done', { bubbles: true })); });
  tugma?.addEventListener('click', async () => {
    const p = fxInstallPrompt; if (!p) return;
    fxInstallPrompt = null; tugma.disabled = true;
    try { await p.prompt(); const r = await p.userChoice; if (r?.outcome === 'accepted') { eslab(); yashir(); root.dispatchEvent(new CustomEvent('fx-install-done', { bubbles: true })); } }
    catch { /* brauzer rad etdi */ }
    tugma.disabled = false;
  });
  root.querySelector('[data-install-close]')?.addEventListener('click', () => {
    eslab(); yashir(); root.dispatchEvent(new CustomEvent('fx-install-close', { bubbles: true }));
  });
}

// Integratsiyalar katalogi (4.189): <section class="fx-integrations" data-fx-integrations> — toifa chip'lari [data-integrations-filter="tolov"]
// (aria-pressed, "all" — hammasi), qidiruv input[data-integrations-search], kartalar .fx-integrations__item[data-id][data-category]
// [data-state="connected|disconnected|pending|error"], ichida .fx-integrations__status (fx-status) va tugma [data-integrations="toggle"].
// Ulash: holat «pending» + bekor qilinadigan hodisa «fx-integrations-connect» {id, done(ok, xato matni)}; ilova preventDefault qilsa —
// natijani done() bilan qaytaradi (OAuth oynasi va h.k.), aks holda darhol «Ulangan». Uzish — fxConfirm bilan tasdiq, hodisa «fx-integrations-disconnect».
// Soni [data-integrations-count] («3 ta ulangan»), boʻsh natija .fx-integrations__empty, oʻzgarishlar jonli hududda aytiladi.
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
function integrations(root) {
  const items = () => [...root.querySelectorAll('.fx-integrations__item')];
  const chips = [...root.querySelectorAll('[data-integrations-filter]')];
  const search = root.querySelector('[data-integrations-search]'), empty = root.querySelector('.fx-integrations__empty');
  const counts = root.querySelectorAll('[data-integrations-count]');
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const live = document.createElement('span'); live.className = 'fx-sr-only'; live.setAttribute('aria-live', 'polite'); root.append(live);
  const say = t => { live.textContent = ''; requestAnimationFrame(() => { live.textContent = t; }); };
  const L = { connected: ['success', 'Ulangan', 'Uziş'], disconnected: ['neutral', 'Ulanmagan', 'Ulaş'], pending: ['pending', 'Ulanmoqda…', 'Ulanmoqda…'], error: ['error', 'Xato', 'Qayta ulaş'] };
  const nameOf = it => it.querySelector('.fx-integrations__name')?.textContent.trim() || it.dataset.id;
  const paint = (it, state, err) => {
    it.dataset.state = state;
    const [tone, word, act] = L[state] || L.disconnected, st = it.querySelector('.fx-integrations__status'), btn = it.querySelector('[data-integrations="toggle"]');
    if (st) { st.dataset.tone = tone; st.textContent = state === 'error' && err ? `Xato: ${err}` : word; }
    if (btn) {
      btn.textContent = act; btn.disabled = state === 'pending'; btn.setAttribute('aria-busy', String(state === 'pending'));
      btn.dataset.variant = state === 'disconnected' || state === 'error' ? 'primary' : 'secondary';
      btn.setAttribute('aria-label', `${act}: ${nameOf(it)}`);
    }
  };
  const recount = () => { const n = items().filter(i => i.dataset.state === 'connected').length; for (const c of counts) c.textContent = `${n} ta ulangan`; };
  const apply = () => {
    const cat = chips.find(c => c.getAttribute('aria-pressed') === 'true')?.dataset.integrationsFilter || 'all', q = norm(search?.value.trim());
    let shown = 0;
    for (const it of items()) {
      const ok = (cat === 'all' || (cat === 'connected' ? it.dataset.state === 'connected' : it.dataset.category === cat)) && (!q || norm(it.textContent).includes(q));
      it.hidden = !ok; if (ok) shown++;
    }
    if (empty) empty.hidden = shown > 0;
    return shown;
  };
  for (const it of items()) paint(it, it.dataset.state || 'disconnected', it.dataset.error);
  recount(); apply();
  for (const c of chips) c.addEventListener('click', () => {
    for (const o of chips) o.setAttribute('aria-pressed', String(o === c));
    const n = apply(); say(`${c.textContent.replace(/\d+/g, '').trim()}: ${n} ta integratsiya`);
  });
  search?.addEventListener('input', () => { const n = apply(); say(n ? `${n} ta integratsiya topildi` : 'Heç narsa topilmadi'); });
  root.addEventListener('click', async e => {
    const btn = e.target.closest('[data-integrations="toggle"]'); if (!btn || !root.contains(btn)) return;
    const it = btn.closest('.fx-integrations__item'); if (!it || it.dataset.state === 'pending') return;
    const id = it.dataset.id, name = nameOf(it);
    if (it.dataset.state === 'connected') {
      const yes = typeof fxConfirm === 'function' ? await fxConfirm({ title: `${name} uzilsinmi?`, text: 'Ma\'lumot almaşinuvi töxtaydi. Keyin istalgan vaqtda qayta ulaş mumkin.', confirm: 'Uziş', cancel: 'Qoldiriş', tone: 'danger' }) : true;
      if (!yes) return;
      paint(it, 'disconnected'); recount(); apply(); btn.focus();
      root.dispatchEvent(new CustomEvent('fx-integrations-disconnect', { bubbles: true, detail: { id } }));
      say(`${name} uzildi`); return;
    }
    paint(it, 'pending'); say(`${name} ulanmoqda`);
    let settled = false;
    const done = (ok = true, err = '') => {
      if (settled) return; settled = true;
      paint(it, ok ? 'connected' : 'error', err); recount(); apply();
      if (document.activeElement === document.body || !document.activeElement) btn.focus();
      say(ok ? `${name} ulandi` : `${name} ulanmadi${err ? ': ' + err : ''}`);
    };
    const ev = new CustomEvent('fx-integrations-connect', { bubbles: true, cancelable: true, detail: { id, done } });
    if (root.dispatchEvent(ev)) done(true);
  });
}

// JSON maydoni (4.90): <div class="fx-jsonfield" data-fx-jsonfield [data-indent="2"] [data-required]>
//   <div class="fx-jsonfield__box"><ol class="fx-jsonfield__gutter" aria-hidden="true"></ol><textarea class="fx-jsonfield__input" name="…" spellcheck="false"></textarea></div>
//   <p class="fx-jsonfield__error" id="…" aria-live="polite"></p></div>
// Yozilayotganda qator raqamlari yangilanadi; fokusdan chiqqanda (blur) yoki Ctrl+Shift+F — tekshiradi: toʻgʻri boʻlsa formatlaydi,
// xato boʻlsa aria-invalid, xato qatori raqami «!» bilan va pastda «3-qator, 5-ustun: …» matni. [data-json="format"] tugmasi — formatlash.
// Hodisa «fx-json-change» {valid, value, error}. element.fxJson = { get(), set(obj|matn), format() }.
function jsonfield(root) {
  if (root.fxJson) return;
  const ta = root.querySelector('.fx-jsonfield__input'), gut = root.querySelector('.fx-jsonfield__gutter'), err = root.querySelector('.fx-jsonfield__error');
  if (!ta) return;
  const ind = +root.dataset.indent || 2;
  if (err) { if (!err.id) err.id = 'fxj' + Math.random().toString(36).slice(2, 7); ta.setAttribute('aria-describedby', [ta.getAttribute('aria-describedby'), err.id].filter(Boolean).join(' ')); }
  const lines = () => {
    if (!gut) return; const n = ta.value.split('\n').length;
    if (gut.childElementCount !== n) gut.replaceChildren(...Array.from({ length: n }, (_, i) => Object.assign(document.createElement('li'), { textContent: i + 1 })));
  };
  const where = (msg, text) => { // V8: «… at position 42» yoki «(line 3 column 5)»; Firefox: «at line 3 column 5»
    let m = /line (\d+) column (\d+)/i.exec(msg); if (m) return [+m[1], +m[2]];
    m = /position (\d+)/i.exec(msg); if (m) { const before = text.slice(0, +m[1]).split('\n'); return [before.length, before.at(-1).length + 1]; }
    return [text.split('\n').length, 1];
  };
  const uz = msg => {
    if (/Unexpected end/i.test(msg)) return 'matn kutilmaganda tugadi (yopuvçi qavs yöqmi?)';
    const t = /token '?([^'\s,])'?/.exec(msg); if (t) return `kutilmagan belgi «${t[1]}»`;
    if (/double-quoted/i.test(msg)) return 'xususiyat nomi qöştirnoqda bölişi kerak (oxirgi vergul ortiqçami?)';
    if (/Expected/i.test(msg)) return 'vergul, ikki nuqta yoki qavs yetişmaydi';
    return 'notöğri JSON';
  };
  let state = { valid: true, value: null, error: null };
  const mark = (line) => { for (const li of gut?.children || []) li.toggleAttribute('data-error', +li.textContent === line); };
  const check = (format, fire = true) => {
    const t = ta.value;
    if (!t.trim()) {
      state = { valid: !root.hasAttribute('data-required'), value: null, error: root.hasAttribute('data-required') ? 'Maydon böş — JSON kiriting' : null };
    } else {
      try { const v = JSON.parse(t); state = { valid: true, value: v, error: null }; if (format) { const f = JSON.stringify(v, null, ind); if (f !== t) ta.value = f; } }
      catch (e) { const [l, c] = where(e.message, t); state = { valid: false, value: null, error: `${l}-qator, ${c}-ustun: ${uz(e.message)}`, line: l }; }
    }
    lines();
    ta.setAttribute('aria-invalid', String(!state.valid)); root.toggleAttribute('data-invalid', !state.valid);
    ta.style.setProperty('--_line', state.line ? state.line - 1 : 0); mark(state.line || 0);
    if (err) err.textContent = state.error || '';
    ta.setCustomValidity(state.error || '');
    if (fire) root.dispatchEvent(new CustomEvent('fx-json-change', { bubbles: true, detail: { valid: state.valid, value: state.value, error: state.error } }));
    return state.valid;
  };
  ta.spellcheck = false; ta.autocomplete = 'off'; ta.setAttribute('autocapitalize', 'off');
  ta.addEventListener('input', () => { lines(); if (root.hasAttribute('data-invalid')) { try { JSON.parse(ta.value); check(false); } catch { /* xato hali bor — blur'da yangilanadi */ } } });
  ta.addEventListener('blur', () => check(true));
  ta.addEventListener('scroll', () => { if (gut) gut.scrollTop = ta.scrollTop; });
  ta.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') { e.preventDefault(); check(true); } });
  root.addEventListener('click', e => { if (e.target.closest('[data-json="format"]')) { check(true); ta.focus(); } });
  root.fxJson = { get: () => (check(false, false) ? state.value : undefined), set: v => { ta.value = typeof v === 'string' ? v : JSON.stringify(v, null, ind); check(true); }, format: () => check(true) };
  lines(); if (ta.value.trim()) check(true, false);
}

// Burchak / knob (4.89): <div class="fx-knob" data-fx-knob data-min="0" data-max="100" data-step="1" data-value="40" data-unit="%" data-name="ovoz" aria-label="Ovoz balandligi"></div>
// data-type="angle" — 0…359°, aylanib oʻtadi (359 → 0). Ichki qismlar (.fx-knob__track, __dial, __value) boʻlmasa xulq chizadi.
// Klaviatura (APG slider): → ↑ +qadam, ← ↓ −qadam, PgUp/PgDn ×10 (burchakda 15°), Home/End — min/max. Sichqoncha/barmoq: markaz atrofida sudrash.
// Hodisalar: «input» (sudrash davomida), «change» (qoʻyib yuborilganda / klaviatura) — detail {value}; yashirin input (data-name). element.fxSetKnob(n).
function knob(root) {
  if (root.fxSetKnob) return;
  const angle = root.dataset.type === 'angle';
  const min = angle ? 0 : +(root.dataset.min ?? 0), max = angle ? 360 : +(root.dataset.max ?? 100), step = +root.dataset.step || 1;
  const unit = root.dataset.unit ?? (angle ? '°' : '');
  if (!root.querySelector('.fx-knob__dial')) root.innerHTML = '<span class="fx-knob__track" aria-hidden="true"></span><span class="fx-knob__dial" aria-hidden="true"></span><span class="fx-knob__value" aria-hidden="true"></span>';
  const out = root.querySelector('.fx-knob__value');
  let hid = root.querySelector('input[type="hidden"]');
  if (root.dataset.name && !hid) { hid = document.createElement('input'); hid.type = 'hidden'; hid.name = root.dataset.name; root.append(hid); }
  root.setAttribute('role', 'slider'); if (!root.hasAttribute('tabindex')) root.tabIndex = 0;
  root.setAttribute('aria-valuemin', min); root.setAttribute('aria-valuemax', angle ? 359 : max);
  const dec = (String(step).split('.')[1] || '').length;
  const norm = v => {
    v = Math.round(v / step) * step;
    v = angle ? ((v % 360) + 360) % 360 : Math.min(max, Math.max(min, v));
    return +v.toFixed(dec);
  };
  const word = v => `${String(v).replace('.', ',')}${unit === '%' || unit === '°' ? unit : unit ? ' ' + unit : ''}`;
  let value = norm(+(root.dataset.value ?? min));
  const paint = () => {
    const p = angle ? value / 360 : (value - min) / (max - min || 1);
    root.style.setProperty('--_p', p.toFixed(4)); root.style.setProperty('--_a', `${angle ? value : -135 + p * 270}deg`);
    root.setAttribute('aria-valuenow', value); root.setAttribute('aria-valuetext', word(value)); root.dataset.value = value;
    if (out) out.textContent = word(value); if (hid) hid.value = value;
  };
  const set = (v, type) => { const n = norm(v); if (n === value && type !== 'change') return; value = n; paint(); if (type) root.dispatchEvent(new CustomEvent(type, { bubbles: true, detail: { value } })); };
  const fromPoint = e => {
    const r = root.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    let deg = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360; // 0° — tepada, soat yoʻnalishi boʻyicha
    if (angle) return deg;
    let rel = (deg + 135) % 360; // yoy boshi (−135°) → 0
    if (rel > 270) rel = rel > 315 ? 0 : 270; // pastdagi boʻsh joy — yaqin chetga
    return min + (rel / 270) * (max - min);
  };
  let drag = false;
  root.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); drag = true; root.dataset.dragging = ''; try { root.setPointerCapture(e.pointerId); } catch {} root.focus(); set(fromPoint(e), 'input'); });
  root.addEventListener('pointermove', e => { if (drag) set(fromPoint(e), 'input'); });
  const up = () => { if (!drag) return; drag = false; delete root.dataset.dragging; root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { value } })); };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  root.addEventListener('keydown', e => {
    const big = angle ? 15 : step * 10;
    const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: big, PageDown: -big }[e.key];
    if (d) { e.preventDefault(); set(value + d, 'change'); }
    else if (e.key === 'Home') { e.preventDefault(); set(min, 'change'); }
    else if (e.key === 'End') { e.preventDefault(); set(angle ? 360 - step : max, 'change'); }
  });
  root.fxSetKnob = n => set(+n);
  paint();
}

// Hududlar navigatsiyasi (4-toʻlqin 4.24; React Aria Landmarks, Fluent, Spectrum): F6 — keyingi hudud (header → nav → main → aside → footer),
// Shift+F6 — oldingisi, oxiridan boshiga aylanadi. Hududga qaytilganda fokus u yerda oxirgi fokuslangan elementga tushadi (boʻlmasa hududning
// oʻziga, tabindex=-1). Pastda qisqa yorliq (hudud nomi) chiqadi; ekran oʻquvchi nomni fokusdan oʻqiydi. Modal dialog ochiq boʻlsa — ishlamaydi.
// Ulanish: <body class="fx-landmarks" data-fx-landmarks> (yoki istalgan oʻram). Hudud nomi: aria-label / aria-labelledby, boʻlmasa rol nomi.
const FXL_ROOTS = new Set();
let fxlUlangan = false; // global tinglovçilar bir marta (05.11: to'plam uzilgan ildizlardan tozalanadi — size'ga tayanib bölmaydi)
const FXL_SEL = 'header, [role="banner"], nav, [role="navigation"], main, [role="main"], aside, [role="complementary"], footer, [role="contentinfo"], search, [role="search"], section[aria-label], section[aria-labelledby], [role="region"][aria-label], [role="region"][aria-labelledby], form[aria-label], form[aria-labelledby]';
const FXL_NAMES = { HEADER: 'Sarlavha', NAV: 'Navigatsiya', MAIN: 'Asosiy mazmun', ASIDE: 'Yon panel', FOOTER: 'Pastki qism', SEARCH: 'Qidiruv', FORM: 'Forma', SECTION: 'Bölim', banner: 'Sarlavha', navigation: 'Navigatsiya', main: 'Asosiy mazmun', complementary: 'Yon panel', contentinfo: 'Pastki qism', search: 'Qidiruv', region: 'Bölim', form: 'Forma' };
const FXL_LAST = new WeakMap();
function fxlName(el) {
  const by = el.getAttribute('aria-labelledby');
  const lab = el.getAttribute('aria-label') || (by ? by.split(/\s+/).map(id => document.getElementById(id)?.textContent.trim()).filter(Boolean).join(' ') : '');
  const kind = FXL_NAMES[el.getAttribute('role')] || FXL_NAMES[el.tagName] || 'Hudud';
  return lab ? `${kind}: ${lab}` : kind;
}
function fxlList(root) {
  // header/footer article, section ichida boʻlsa hudud emas (HTML-AAM); koʻrinmaydiganlari tashlanadi
  return [...root.querySelectorAll(FXL_SEL)].filter(el => !(/^(HEADER|FOOTER)$/.test(el.tagName) && !el.hasAttribute('role') && el.parentElement?.closest('article, aside, main, nav, section'))
    && (el.checkVisibility ? el.checkVisibility() : el.offsetParent !== null || getComputedStyle(el).position === 'fixed'));
}
function fxlMove(root, back) {
  const list = fxlList(root); if (!list.length) return false;
  const a = document.activeElement;
  let cur = -1; list.forEach((el, i) => { if (el === a || el.contains(a)) cur = i; }); // eng ichkisi (keyingi indeks)
  const next = list[cur < 0 ? (back ? list.length - 1 : 0) : (cur + (back ? -1 : 1) + list.length) % list.length];
  const last = FXL_LAST.get(next);
  if (last && last.isConnected && next.contains(last) && (!last.checkVisibility || last.checkVisibility())) last.focus();
  else { if (!next.hasAttribute('tabindex')) { next.tabIndex = -1; next.dataset.landmarkFocus = ''; } next.focus(); }
  let hint = root.querySelector(':scope > .fx-landmarks__hint');
  if (!hint) { hint = document.createElement('div'); hint.className = 'fx-landmarks__hint'; hint.setAttribute('aria-hidden', 'true'); root.append(hint); }
  hint.replaceChildren(Object.assign(document.createElement('kbd'), { textContent: back ? 'Shift+F6' : 'F6' }), fxlName(next)); hint.dataset.show = ''; clearTimeout(hint._t); hint._t = setTimeout(() => delete hint.dataset.show, 1600);
  root.dispatchEvent(new CustomEvent('fx-landmark', { bubbles: true, detail: { landmark: next, name: fxlName(next) } }));
  return true;
}
function fxlKey(e) {
  if (e.key !== 'F6' || e.ctrlKey || e.altKey || e.metaKey) return;
  if (document.querySelector('dialog:modal')) return;
  const a = document.activeElement, roots = [...FXL_ROOTS].filter(r => r.isConnected || (FXL_ROOTS.delete(r), false));
  const root = roots.find(r => r.contains(a) && r !== a) || roots[0];
  if (root && fxlMove(root, e.shiftKey)) e.preventDefault();
}
function fxlFocus(e) { for (let l = e.target.closest?.(FXL_SEL); l; l = l.parentElement?.closest(FXL_SEL)) if (e.target !== l) FXL_LAST.set(l, e.target); }
function landmarks(root) {
  if (!fxlUlangan) { fxlUlangan = true; document.addEventListener('keydown', fxlKey); document.addEventListener('focusin', fxlFocus); } // swap-ok: hujjatga bir marta, uzilgan ildiz e'tiborsiz
  FXL_ROOTS.add(root);
  root.fxLandmarks = { next: () => fxlMove(root, false), prev: () => fxlMove(root, true), list: () => fxlList(root) };
}

// Til almashtirgich: <div class="fx-langswitch" data-fx-langswitch> ichida tugma (popovertarget) va fx-menu (role="menu").
// Band <a hreflang> boʻlsa — oddiy havola (til boshqa manzilda), xulq faqat belgini yangilaydi. Band <button data-value> boʻlsa — til shu
// sahifada almashadi: joriy til yozuvi yangilanadi, menyu yopiladi va «fx-lang» hodisasi chiqadi (detail: { lang }).
// data-apply="html" — <html lang> ham oʻzgaradi. Klaviatura va joylashuv — fx-menu xulqida.
function langswitch(root) {
  const btn = root.querySelector('.fx-langswitch__trigger'), menu = root.querySelector('.fx-langswitch__menu');
  if (!btn || !menu) return;
  btn.setAttribute('aria-expanded', 'false');
  menu.addEventListener('toggle', e => btn.setAttribute('aria-expanded', String(e.newState === 'open')));
  const pick = item => {
    for (const i of menu.querySelectorAll('[role="menuitemradio"]')) i.setAttribute('aria-checked', String(i === item));
    const name = btn.querySelector('.fx-langswitch__name'), code = btn.querySelector('.fx-langswitch__code');
    if (name) name.textContent = item.dataset.name || item.querySelector('.fx-langswitch__endonym')?.textContent || item.textContent.trim();
    const lang = item.dataset.value || item.getAttribute('hreflang') || '';
    if (code) code.textContent = lang.toUpperCase();
    if (root.dataset.apply === 'html' && lang) document.documentElement.lang = lang;
    return lang;
  };
  menu.addEventListener('click', e => {
    const item = e.target.closest('[role="menuitemradio"]');
    if (!item || !menu.contains(item) || item.getAttribute('aria-disabled') === 'true') return;
    const lang = pick(item);
    if (item.tagName !== 'A') { menu.hidePopover?.(); btn.focus(); root.dispatchEvent(new CustomEvent('fx-lang', { bubbles: true, detail: { lang } })); }
  });
}

// Interaktiv legenda (4.126): <div class="fx-legend" data-interactive data-fx-legend aria-controls="<grafik id>"> ichida
// <button class="fx-legend__item" aria-pressed="true" [data-series="Nom"]>. Bosilganda band almashadi (oxirgi yoqilgani oʻchmaydi),
// bogʻlangan fx-chart'ning data-hidden atributi yangilanadi va «fx-legend-toggle» {series, visible} hodisasi chiqadi.
// Klaviatura — oddiy tugmalar (Tab, Enter/Boʻsh joy); guruh role="group".
function legend(root) {
  const items = () => [...root.querySelectorAll('button.fx-legend__item')];
  const name = b => b.dataset.series || b.querySelector('.fx-legend__label')?.textContent.trim() || b.textContent.trim();
  const sync = () => {
    const chart = document.getElementById(root.getAttribute('aria-controls') || '');
    if (chart) chart.dataset.hidden = items().filter(b => b.getAttribute('aria-pressed') === 'false').map(name).join(',');
  };
  if (!root.hasAttribute('role')) root.setAttribute('role', 'group');
  for (const b of items()) if (!b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', 'true');
  root.addEventListener('click', e => {
    const b = e.target.closest('button.fx-legend__item');
    if (!b || !root.contains(b)) return;
    const on = b.getAttribute('aria-pressed') !== 'false';
    if (on && items().filter(x => x.getAttribute('aria-pressed') !== 'false').length <= 1) return;
    b.setAttribute('aria-pressed', String(!on));
    sync();
    root.dispatchEvent(new CustomEvent('fx-legend-toggle', { bubbles: true, detail: { series: name(b), visible: !on } }));
  });
  sync();
}

// Linza (4.58): <figure class="fx-lens" data-fx-lens data-zoom="2.5"><img src="…" alt="…"></figure>.
// Oyna rasm nusxasini (currentSrc) zoom marta katta qilib, kursor nuqtasini oyna markaziga keltiradi.
// Sichqoncha — ergashadi; barmoq — bosib ushlab surilsa; klaviatura — konteyner fokusda (tabindex beriladi): oyna markazda,
// ← → ↑ ↓ suradi (Shift — tezroq), + / − kattalashtiradi (1,5–5), Esc yopadi. Oyna aria-hidden — rasmning alt matni yetarli.
function lens(root) {
  const img = root.querySelector(':scope > img');
  if (!img) return;
  let zoom = Math.min(5, Math.max(1.5, +root.dataset.zoom || 2));
  if (!root.hasAttribute('tabindex')) root.tabIndex = 0;
  if (!root.getAttribute('aria-label') && !root.getAttribute('aria-labelledby')) root.setAttribute('aria-label', `${img.alt || 'Rasm'} — kattalashtirish: strelkalar, + va −`);
  const glass = document.createElement('div');
  glass.className = 'fx-lens__glass'; glass.setAttribute('aria-hidden', 'true');
  const copy = document.createElement('img'); copy.alt = ''; copy.decoding = 'async';
  glass.append(copy); root.append(glass);
  let px = 0.5, py = 0.5;
  const paint = () => {
    const w = img.offsetWidth, h = img.offsetHeight;
    if (copy.src !== (img.currentSrc || img.src)) copy.src = img.currentSrc || img.src;
    root.style.setProperty('--fx-lens-zoom', zoom);
    root.style.setProperty('--fx-lens-x', `${(px * w).toFixed(1)}px`);
    root.style.setProperty('--fx-lens-y', `${(py * h).toFixed(1)}px`);
    glass.style.setProperty('--_w', `${w}px`); glass.style.setProperty('--_h', `${h}px`);
    glass.style.setProperty('--_px', `${(px * w).toFixed(1)}px`); glass.style.setProperty('--_py', `${(py * h).toFixed(1)}px`);
  };
  const at = e => { const r = img.getBoundingClientRect(); px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)); };
  const show = () => { root.dataset.active = ''; paint(); };
  const hide = () => delete root.dataset.active;
  let touching = false;
  root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { at(e); show(); } });
  root.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { touching = true; at(e); show(); try { root.setPointerCapture(e.pointerId); } catch {} } });
  root.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || touching) { at(e); if (root.dataset.active == null) show(); else paint(); } });
  root.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && document.activeElement !== root) hide(); });
  for (const t of ['pointerup', 'pointercancel']) root.addEventListener(t, e => { if (e.pointerType !== 'mouse') { touching = false; hide(); } });
  root.addEventListener('focus', () => { if (root.matches(':focus-visible')) { px = py = 0.5; show(); } });
  root.addEventListener('blur', hide);
  root.addEventListener('keydown', e => {
    const s = e.shiftKey ? 0.1 : 0.04;
    const mv = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (mv) { e.preventDefault(); px = Math.min(1, Math.max(0, px + mv[0])); py = Math.min(1, Math.max(0, py + mv[1])); show(); return; }
    if (e.key === '+' || e.key === '=') { e.preventDefault(); zoom = Math.min(5, zoom + 0.5); show(); return; }
    if (e.key === '-') { e.preventDefault(); zoom = Math.max(1.5, zoom - 0.5); show(); return; }
    if (e.key === 'Escape' && root.dataset.active != null) { e.preventDefault(); hide(); }
  });
}

// «Xat» (fx-letter, data-fx-letter): belgilar sanogʻi — «12 / 3000»; minlength'ga yetmasa sanoq qizil va «Yuborish» oʻchiq (brauzer required bilan birga).
// Yuborishda tugma band (aria-busy) — ikki marta bosilmaydi. Server forma yuborish (POST) oʻzgarmaydi — xulq faqat qulaylik.
function letter(root) {
  const input = root.querySelector('.fx-letter__input'), count = root.querySelector('.fx-letter__count'), send = root.querySelector('.fx-letter__send');
  if (!input) return;
  const min = +input.getAttribute('minlength') || 0, max = +input.getAttribute('maxlength') || 0;
  const sync = () => { const n = input.value.trim().length;
    if (count) { count.textContent = max ? `${n} / ${max}` : String(n); count.toggleAttribute('data-low', n > 0 && n < min); }
    if (send) send.disabled = n < Math.max(1, min); };
  input.addEventListener('input', sync);
  input.form?.addEventListener('submit', () => { if (send) { send.setAttribute('aria-busy', 'true'); setTimeout(() => { send.disabled = true; }); } });
  sync();
}

// Lightbox: <dialog class="fx-lightbox" id="…" data-fx-lightbox>; ichki tuzilmani xulq quradi.
// Ochuvchilar: istalgan element/havola data-fx-lightbox-target="<dialog id>" (+ href katta rasmga, data-caption). Bir id — bir guruh.
// Klaviatura: ← → rasmlar, Esc yopadi (native dialog). Surish (swipe): stage boʻylab gorizontal. Rasm atrofidagi böş joy bosilsa — yopiladi
// (≤ 10 px surilgan bosiş; Ustoz 11.11, redfox.uz). Yaqinlaştiriş — faqat data-zoomable bilan (⊕, rasmni bosiş, +/− yoki Z; Ustoz 11.11:
// «1 tasi özi yaxşigina kattalaşdi» — standart öçiq). Ikonlar — Phosphor (icons/), matn belgisi emas.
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
function lightbox(root) {
  const id = root.id; if (!id || root.querySelector('.fx-lightbox__img')) return;
  // Phosphor 2.1.1 (MIT): arrow-left, arrow-right, x, magnifying-glass-plus — dialog içida bir martadan
  const IK = { prev: 'M224,128a8,8,0,0,1-8,8H59.31l58.35,58.34a8,8,0,0,1-11.32,11.32l-72-72a8,8,0,0,1,0-11.32l72-72a8,8,0,0,1,11.32,11.32L59.31,120H216A8,8,0,0,1,224,128Z', next: 'M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z', x: 'M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z', zoom: 'M152,112a8,8,0,0,1-8,8H120v24a8,8,0,0,1-16,0V120H80a8,8,0,0,1,0-16h24V80a8,8,0,0,1,16,0v24h24A8,8,0,0,1,152,112Zm77.66,117.66a8,8,0,0,1-11.32,0l-50.06-50.07a88.11,88.11,0,1,1,11.31-11.31l50.07,50.06A8,8,0,0,1,229.66,229.66ZM112,184a72,72,0,1,0-72-72A72.08,72.08,0,0,0,112,184Z' };
  const ik = k => `<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="${IK[k]}"/></svg>`, zoomable = root.hasAttribute('data-zoomable');
  const btn = (cls, label, txt, extra = '') => `<button type="button" class="fx-lightbox__btn ${cls}" aria-label="${label}" ${extra}>${txt}</button>`;
  // Tartib (06.11): boşqaruvlar DOM'da rasmdan KEYIN — CSS anchor positioning ularni rasm çegarasiga bog'laydi (Chrome: langar oldin kelişi şart).
  // __bar — tepadagi böş joy (telefonda ✕ va sanagiç şu qatorda körinadi). Fokus oçilganda — «Yopiş» (autofocus).
  root.innerHTML = `<div class="fx-lightbox__bar" aria-hidden="true"></div>` +
    `<div class="fx-lightbox__stage"><img class="fx-lightbox__img" alt="">${btn('fx-lightbox__nav', 'Oldingi rasm', ik('prev'), 'data-dir="prev"')}${btn('fx-lightbox__nav', 'Keyingi rasm', ik('next'), 'data-dir="next"')}</div>` +
    `<span class="fx-lightbox__count" aria-live="polite"></span><span class="fx-lightbox__actions">${zoomable ? btn('fx-lightbox__zoom', 'Yaqinlaştiriş', ik('zoom'), 'aria-pressed="false"') : ''}${btn('fx-lightbox__close', 'Yopiş', ik('x'), 'autofocus')}</span>` +
    `<p class="fx-lightbox__caption"></p>`;
  if (!root.hasAttribute('aria-label') && !root.hasAttribute('aria-labelledby')) root.setAttribute('aria-label', 'Rasm koʻrgich');
  const $ = s => root.querySelector(s), img = $('.fx-lightbox__img'), stage = $('.fx-lightbox__stage'), zoomBtn = $('.fx-lightbox__zoom');
  let items = [], i = 0, opener = null;
  const zoom = (on, e) => {
    if (!zoomable) return;
    root.toggleAttribute('data-zoom', on); zoomBtn.setAttribute('aria-pressed', String(on)); zoomBtn.setAttribute('aria-label', on ? 'Kiçraytiriş' : 'Yaqinlaştiriş');
    if (on) origin(e); else img.style.transformOrigin = '';
  };
  const origin = e => { if (!e) return; const r = img.getBoundingClientRect(); img.style.transformOrigin = `${Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100))}% ${Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100))}%`; };
  const show = n => {
    i = (n + items.length) % items.length; const el = items[i], t = el.querySelector('img');
    img.src = el.dataset.full || el.getAttribute('href') || t?.currentSrc || t?.src || ''; img.alt = t?.alt || el.getAttribute('aria-label') || '';
    $('.fx-lightbox__caption').textContent = el.dataset.caption || t?.alt || '';
    $('.fx-lightbox__count').textContent = `${i + 1} / ${items.length}`; root.toggleAttribute('data-single', items.length < 2); zoom(false);
  };
  fxUlanLib.tingla(root, document, 'click', e => {
    const a = e.target.closest(`[data-fx-lightbox-target="${id}"]`); if (!a) return;
    e.preventDefault(); opener = a; items = [...document.querySelectorAll(`[data-fx-lightbox-target="${id}"]`)]; show(items.indexOf(a)); root.showModal();
  });
  root.addEventListener('close', () => { zoom(false); opener?.focus?.(); });
  $('.fx-lightbox__close').addEventListener('click', () => root.close());
  zoomBtn?.addEventListener('click', () => zoom(!root.hasAttribute('data-zoom')));
  root.querySelectorAll('.fx-lightbox__nav').forEach(b => b.addEventListener('click', () => show(i + (b.dataset.dir === 'next' ? 1 : -1))));
  img.addEventListener('click', e => zoom(!root.hasAttribute('data-zoom'), e));
  stage.addEventListener('pointermove', e => { if (root.hasAttribute('data-zoom') && e.pointerType === 'mouse') origin(e); });
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(i + 1); else if (e.key === 'ArrowLeft') show(i - 1);
    else if (e.key === '+' || e.key === '=') zoom(true); else if (e.key === '-') zoom(false); else if (e.key.toLowerCase() === 'z' && !e.metaKey && !e.ctrlKey) zoom(!root.hasAttribute('data-zoom'));
  });
  let x0 = null, p0 = null;
  stage.addEventListener('pointerdown', e => { x0 = e.clientX; });
  // böş joy (rasm, tugma, imzo emas) bosilsa — yopiladi; boşlanişi ham, oxiri ham böş joyda, ≤ 10 px surilgan (swipe yoki belgilaş emas)
  const bosh = t => !t.closest('.fx-lightbox__img, .fx-lightbox__btn, .fx-lightbox__caption, .fx-lightbox__count');
  root.addEventListener('pointerdown', e => { p0 = e.button === 0 && bosh(e.target) ? [e.clientX, e.clientY] : null; });
  root.addEventListener('click', e => { const p = p0; p0 = null;
    if (p && bosh(e.target) && Math.hypot(e.clientX - p[0], e.clientY - p[1]) <= 10 && !('swiped' in root.dataset)) root.close(); });
  stage.addEventListener('pointerup', e => {
    if (x0 === null) return; const dx = e.clientX - x0; x0 = null;
    if (!root.hasAttribute('data-zoom') && Math.abs(dx) > 50) { show(i + (dx < 0 ? 1 : -1)); root.dataset.swiped = ''; setTimeout(() => delete root.dataset.swiped, 0); }
  });
  img.addEventListener('click', e => { if ('swiped' in root.dataset) e.stopImmediatePropagation(); }, true);
}

// Magnit tugma (4.57): <button class="fx-btn" data-fx-magnet><span class="fx-magnet__label">Boshlash</span></button>.
// Kursor tugma atrofidagi maydonga (data-range px, standart — tugma oʻlchamining yarmi) kirsa, tugma kursor tomonga
// data-strength (0–1, standart 0,35) ulushida siljiydi, eng koʻpi — max(12px, tugma balandligining 30 %i). Maydon tugmaning
// otasida tinglanadi (tugmadan tashqarida ham tortadi). Faqat sichqoncha; harakat kamaytirilsa / calm / none — siljimaydi.
function magnet(root) {
  const field = root.parentElement || root;
  const strength = Math.min(1, Math.max(0, +(root.dataset.strength ?? 0.35)));
  const off = () => matchMedia('(pointer: coarse)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches || /^(none|calm)$/.test(root.closest('[data-fx-motion]')?.dataset.fxMotion || '');
  const reset = () => { delete root.dataset.pulling; root.style.removeProperty('--fx-magnet-x'); root.style.removeProperty('--fx-magnet-y'); };
  field.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || off()) return;
    // oʻz siljishisiz markaz: translate hisobdan chiqariladi
    const r = root.getBoundingClientRect();
    const tx = parseFloat(root.style.getPropertyValue('--fx-magnet-x')) || 0, ty = parseFloat(root.style.getPropertyValue('--fx-magnet-y')) || 0;
    const cx = r.left - tx + r.width / 2, cy = r.top - ty + r.height / 2;
    const range = +root.dataset.range || Math.max(r.width, r.height) / 2;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const inside = Math.abs(dx) <= r.width / 2 + range && Math.abs(dy) <= r.height / 2 + range;
    if (!inside) { if (root.dataset.pulling != null) reset(); return; }
    const cap = Math.max(12, r.height * 0.3), clamp = v => Math.max(-cap, Math.min(cap, v * strength));
    root.dataset.pulling = '';
    root.style.setProperty('--fx-magnet-x', `${clamp(dx).toFixed(1)}px`);
    root.style.setProperty('--fx-magnet-y', `${clamp(dy).toFixed(1)}px`);
  });
  field.addEventListener('pointerleave', reset);
  root.addEventListener('focus', reset);
}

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
function markdown(root) {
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

// Yugurik qator (4.71): <div class="fx-marquee" data-fx-marquee [data-speed="40"]><ul class="fx-marquee__track">…</ul></div>
// Tasma ekran enidan qisqa boʻlsa, ichi toʻlguncha takrorlanadi; keyin butun tasma bir marta nusxalanadi (aria-hidden + inert) —
// ikkalasi birga -100% ga suriladi, choki koʻrinmaydi. Davomiylik = uzunlik / tezlik (data-speed, px/soniya, standart 40) —
// har ekranda bir xil tezlik. Ekrandan chiqsa data-paused (toʻxtaydi). Ixtiyoriy pauza tugmasi:
// <button class="fx-btn fx-marquee__toggle" aria-controls="<qator id>" aria-pressed="false">Toʻxtatish</button>
function marquee(root) {
  const track = root.querySelector(':scope > .fx-marquee__track');
  if (!track) return;
  const vertical = root.dataset.orientation === 'vertical';
  const len = el => (vertical ? el.offsetHeight : el.offsetWidth);
  const box = () => (vertical ? root.clientHeight : root.clientWidth);
  const items = [...track.children];
  const mute = el => { el.setAttribute('aria-hidden', 'true'); el.inert = true; el.removeAttribute('id'); for (const x of el.querySelectorAll('[id]')) x.removeAttribute('id'); return el; };
  // qisqa tasma — ekranni toʻldirguncha takrorlash (koʻpi bilan 6 marta)
  for (let k = 0; items.length && len(track) < box() && k < 6; k++) for (const it of items) track.append(mute(it.cloneNode(true)));
  const clone = mute(track.cloneNode(true)); clone.dataset.clone = '';
  track.after(clone);
  const speed = Math.max(5, +root.dataset.speed || 40);
  const fit = () => root.style.setProperty('--_dur', `${Math.max(4, len(track) / speed).toFixed(2)}s`);
  fit();
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(track);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => root.toggleAttribute('data-paused', !e.isIntersecting)).observe(root);
  const btn = root.id && document.querySelector(`.fx-marquee__toggle[aria-controls="${root.id}"]`);
  if (btn) btn.addEventListener('click', () => {
    const stop = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(stop)); root.toggleAttribute('data-stopped', stop);
  });
}

// Maskali kiritish: data-fx-mask="+998 (##) ###-##-##" — «#» raqam, qolgani doimiy belgi (telefon, karta, sana).
// Joylashda +998 yoki 998 oldidan kelsa kesiladi. Qiymat: input.value (ko'rinadigan), dataset.raw (faqat raqamlar), data-complete (to'lgan).
// Ulanish: <input class="fx-input" data-fx-mask="…" inputmode="numeric">.
function mask(root) {
  const pat = root.dataset.fxMask || '###'; const cap = [...pat].filter(c => c === '#').length;
  const pre = pat.slice(0, Math.max(0, pat.indexOf('#'))).replace(/\D/g, '');
  if (!root.inputMode) root.inputMode = 'numeric';
  root.autocomplete = root.autocomplete || 'off';
  const digitsOf = s => { let d = s.replace(/\D/g, ''); if (pre && ((s.trim().startsWith('+') && d.startsWith(pre)) || (d.length > cap && d.startsWith(pre)))) d = d.slice(pre.length); return d.slice(0, cap); };
  const build = d => { let out = '', k = 0; for (const c of pat) { if (k >= d.length) break; if (c === '#') out += d[k++]; else out += c; } return out; };
  const run = () => {
    const raw = root.value, caret = root.selectionStart ?? raw.length, atEnd = caret >= raw.length;
    const d = digitsOf(raw), v = build(d), before = digitsOf(raw.slice(0, caret)).length;
    root.value = v; root.dataset.raw = d; root.toggleAttribute('data-complete', d.length === cap);
    if (!atEnd) { let n = 0, p = 0; while (p < v.length && n < before) { if (/\d/.test(v[p]) && pat[p] === '#') n++; p++; } root.setSelectionRange(p, p); }
  };
  root.addEventListener('input', run);
  root.addEventListener('blur', () => { if (!root.dataset.raw) root.value = ''; });
  run();
}

// Jamoa a'zolari (4.186): <section class="fx-members" data-fx-members data-seats="10"> — taklif formasi [data-members-invite]
// (email + rol), jadval tbody'da qatorlar .fx-members__row[data-state="active|pending"][data-email]. Taklif yuborilsa qator
// «Kutilmoqda» bilan qoʻshiladi (takroriy email va oʻrin tugashi tekshiriladi), «Bekor qilish/Olib tashlash» — fxConfirm bilan
// tasdiqlanib olib tashlanadi, fokus qoʻshni qatorga oʻtadi; «Qayta yuborish» bir daqiqaga oʻchadi. Natijalar jonli hududda aytiladi.
// Hodisalar: fx-members-invite {email, role}, fx-members-remove {email, pending}, fx-members-resend {email}, fx-members-role {email, role}.
function members(root) {
  const form = root.querySelector('[data-members-invite]'), tbody = root.querySelector('.fx-members__table tbody');
  if (!form || !tbody) return;
  const seats = () => +(root.dataset.seats || 0), msg = root.querySelector('.fx-members__msg'), seatOut = root.querySelector('[data-members-seats]'), bar = root.querySelector('.fx-members__seats .fx-progress');
  const say = (text, tone) => { if (!msg) return; msg.textContent = text; if (tone) msg.dataset.tone = tone; else delete msg.dataset.tone; };
  const rows = () => [...tbody.querySelectorAll('.fx-members__row:not([data-state="removing"])')];
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sync = () => {
    const n = rows().length, S = seats(), full = S && n >= S;
    if (seatOut) seatOut.textContent = S ? `${n} / ${S}` : String(n);
    if (bar && S) { bar.style.setProperty('--fx-progress-value', `${Math.min(100, n / S * 100)}%`); bar.setAttribute('aria-valuenow', String(n)); bar.setAttribute('aria-valuemax', String(S)); }
    form.toggleAttribute('data-full', !!full);
    for (const el of form.querySelectorAll('input, select, button')) el.disabled = !!full;
    if (full) say(`Hamma ${S} örin band. Taklif uçun tarifni kengaytiring yoki a'zoni olib taşlang.`, 'error');
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (seats() && rows().length >= seats()) { sync(); return; }
    const em = form.querySelector('input[type="email"]'), roleSel = form.querySelector('select');
    if (!em.checkValidity() || !em.value.trim()) { say('Töğri email kiriting, masalan: hamkasb@kompaniya.uz', 'error'); em.focus(); return; }
    const email = em.value.trim().toLowerCase(), role = roleSel ? roleSel.selectedOptions[0].text : 'A\'zo';
    if (rows().some(r => r.dataset.email === email)) { say(`${email} allaqaçon jamoada yoki taklif kutilmoqda`, 'error'); em.focus(); return; }
    const opts = roleSel ? [...roleSel.options].map(o => `<option${o.text === role ? ' selected' : ''}>${esc(o.text)}</option>`).join('') : '';
    const tr = document.createElement('tr'); tr.className = 'fx-members__row'; tr.dataset.state = 'pending'; tr.dataset.email = email;
    const ini = email.slice(0, 2).toUpperCase();
    tr.innerHTML = `<td><div class="fx-persona" data-size="sm"><span class="fx-avatar" data-size="sm" role="img" aria-label="${esc(email)}">${esc(ini)}</span><span class="fx-persona__text"><span class="fx-persona__name">${esc(email)}</span><span class="fx-persona__meta">Taklif hozir yuborildi</span></span></div></td>` +
      `<td><span class="fx-select-wrap"><select class="fx-select fx-members__role" data-size="sm" aria-label="Rol: ${esc(email)}">${opts}</select></span></td>` +
      `<td><span class="fx-status" data-tone="pending">Kutilmoqda</span></td><td class="fx-members__when">—</td>` +
      `<td><div class="fx-members__actions"><button class="fx-btn" type="button" data-variant="ghost" data-size="sm" data-members-resend>Qayta yuboriş</button><button class="fx-btn" type="button" data-variant="danger-ghost" data-size="sm" data-members-remove>Bekor qiliş</button></div></td>`;
    tbody.append(tr);
    root.dispatchEvent(new CustomEvent('fx-members-invite', { bubbles: true, detail: { email, role } }));
    em.value = ''; say(`Taklif ${email} manziliga yuborildi`, 'success'); sync();
    if (!form.hasAttribute('data-full')) em.focus();
  });
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-members-remove], [data-members-resend]'); if (!b) return;
    const tr = b.closest('.fx-members__row'), email = tr?.dataset.email || '', pending = tr?.dataset.state === 'pending';
    const name = tr?.querySelector('.fx-persona__name')?.textContent.trim() || email;
    if (b.hasAttribute('data-members-resend')) {
      root.dispatchEvent(new CustomEvent('fx-members-resend', { bubbles: true, detail: { email } }));
      const t0 = b.textContent; b.disabled = true; b.textContent = 'Yuborildi ✓'; say(`Taklif ${email} manziliga qayta yuborildi`, 'success');
      setTimeout(() => { b.disabled = false; b.textContent = t0; }, +(root.dataset.resendCooldown || 60) * 1000); return;
    }
    const yes = await fxConfirm(pending
      ? { title: 'Taklif bekor qilinsinmi?', text: `${email} manziliga yuborilgan havola işlamay qoladi.`, confirm: 'Bekor qiliş', cancel: 'Qoldiriş', tone: 'danger' }
      : { title: `${name} jamoadan olib taşlansinmi?`, text: 'U kira olmaydi; yaratgan yozuvlari jamoada qoladi.', confirm: 'Olib taşlaş', cancel: 'Qoldiriş', tone: 'danger' });
    if (!yes) return;
    const list = rows(), i = list.indexOf(tr), next = list[i + 1] || list[i - 1];
    tr.dataset.state = 'removing';
    root.dispatchEvent(new CustomEvent('fx-members-remove', { bubbles: true, detail: { email, pending } }));
    say(pending ? `${email} taklifi bekor qilindi` : `${name} jamoadan olib taşlandi`, 'success'); sync();
    setTimeout(() => tr.remove(), 250);
    (next?.querySelector('[data-members-remove], select') || form.querySelector('input'))?.focus();
  });
  root.addEventListener('change', e => {
    const s = e.target.closest('.fx-members__role'); if (!s) return;
    const tr = s.closest('.fx-members__row'); root.dispatchEvent(new CustomEvent('fx-members-role', { bubbles: true, detail: { email: tr?.dataset.email, role: s.selectedOptions[0].text } }));
    say(`Rol özgardi: ${tr?.querySelector('.fx-persona__name')?.textContent.trim()} — ${s.selectedOptions[0].text}`, 'success');
  });
  if (msg) msg.setAttribute('aria-live', 'polite');
  sync();
}

// Mention: textarea'da «@» + harflar yozilsa variantlar ro'yxati ochiladi (WAI-ARIA combobox/listbox). ↑ ↓ faol variant,
// Enter yoki Tab yoki bosish — «@nom » ni joylaydi, Esc yopadi. Variant: <li class="fx-option" role="option" data-value="aziz">.
// Ulanish: <div class="fx-mention" data-fx-mention> <textarea role="combobox" aria-controls> <div class="fx-mention__popup" hidden><ul class="fx-listbox" role="listbox" id>.
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
function mention(root) {
  const ta = root.querySelector('textarea, input'), popup = root.querySelector('.fx-mention__popup'), list = root.querySelector('[role="listbox"]'); if (!ta || !popup || !list) return;
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const opts = () => [...list.querySelectorAll('[role="option"]:not([hidden])')];
  let active = 0, at = -1;
  const show = on => { popup.hidden = !on; ta.setAttribute('aria-expanded', String(on)); if (!on) { at = -1; ta.removeAttribute('aria-activedescendant'); } };
  const setActive = i => { const v = opts(); active = v.length ? (i + v.length) % v.length : 0; for (const o of list.querySelectorAll('[role="option"]')) o.toggleAttribute('data-active', o === v[active]); if (v[active]) { ta.setAttribute('aria-activedescendant', v[active].id); v[active].scrollIntoView({ block: 'nearest' }); } };
  const scan = () => {
    const c = ta.selectionStart, m = /(^|\s)@([^\s@]*)$/.exec(ta.value.slice(0, c));
    if (!m) return show(false);
    at = c - m[2].length - 1; const q = norm(m[2]);
    for (const o of list.querySelectorAll('[role="option"]')) o.hidden = q !== '' && !norm(o.textContent + ' ' + (o.dataset.value || '')).includes(q);
    const empty = list.querySelector('.fx-listbox__empty'); if (empty) empty.hidden = opts().length > 0;
    show(true); setActive(0);
  };
  const pick = o => {
    if (!o || at < 0) return; const name = '@' + (o.dataset.value || o.textContent.trim()) + ' ', c = ta.selectionStart;
    ta.value = ta.value.slice(0, at) + name + ta.value.slice(c); ta.setSelectionRange(at + name.length, at + name.length);
    show(false); ta.dispatchEvent(new Event('input', { bubbles: true })); root.dispatchEvent(new CustomEvent('fx-mention-pick', { bubbles: true, detail: { value: o.dataset.value || o.textContent.trim() } }));
  };
  ta.addEventListener('input', scan);
  ta.addEventListener('click', scan);
  ta.addEventListener('keydown', e => {
    if (popup.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if ((e.key === 'Enter' || e.key === 'Tab') && opts()[active]) { e.preventDefault(); pick(opts()[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); show(false); }
  });
  list.addEventListener('mousedown', e => { const o = e.target.closest('[role="option"]'); if (o) { e.preventDefault(); pick(o); } });
  ta.addEventListener('blur', () => setTimeout(() => show(false), 0));
  show(false);
}

// Menyu xulqi (WAI-ARIA APG «Menu Button»): ochilganda birinchi bandga fokus, ↑ ↓ Home End bilan yurish,
// harf bosilsa shu harfdan boshlanadigan bandga o'tish, band tanlansa menyu yopiladi. Ochish/yopish, Esc va
// tashqariga bosish — native popover'ning o'zida. Ulanish: <div class="fx-menu" role="menu" popover data-fx-menu>.
// Ichki menyu (2.129): <div class="fx-menu__subwrap"> band[aria-haspopup="menu"] + <div class="fx-menu__sub" role="menu" hidden>;
// → / Enter / Space / sichqoncha ochadi, ← / Esc yopadi (fokus ota bandga qaytadi).
// Menyu ichida qidiruv (2.131): <input class="fx-menu__search" type="search"> — yozilganda bandlar filtrlanadi, ↓ birinchi bandga o'tadi.
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
function menu(root) {
  const menuOf = el => el.closest('[role="menu"]');
  const itemsIn = m => [...m.querySelectorAll('[role^="menuitem"]:not([aria-disabled="true"], :disabled)')].filter(i => menuOf(i) === m && !i.hidden && !i.closest('[hidden]:not(.fx-menu__sub)'));
  const items = () => itemsIn(root);
  const focusIn = (m, i) => { const list = itemsIn(m); if (list.length) list[(i + list.length) % list.length].focus(); };
  const search = root.querySelector(':scope > .fx-menu__search');
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const sub = trigger => trigger.parentElement.querySelector(':scope > .fx-menu__sub');
  const closeSub = (trigger, refocus) => {
    const s = sub(trigger); if (!s) return;
    s.hidden = true; trigger.setAttribute('aria-expanded', 'false');
    for (const t of s.querySelectorAll('[aria-haspopup="menu"]')) closeSub(t);
    if (refocus) trigger.focus();
  };
  const openSub = (trigger, focus) => {
    const s = sub(trigger); if (!s) return;
    for (const sib of trigger.parentElement.parentElement.querySelectorAll(':scope > .fx-menu__subwrap > [aria-haspopup="menu"]')) if (sib !== trigger) closeSub(sib);
    s.hidden = false; trigger.setAttribute('aria-expanded', 'true'); s.removeAttribute('data-flip');
    const r = s.getBoundingClientRect(); if (r.right > innerWidth && trigger.getBoundingClientRect().left > r.width) s.setAttribute('data-flip', '');
    if (focus) focusIn(s, 0);
  };
  for (const t of root.querySelectorAll('.fx-menu__subwrap > [aria-haspopup="menu"]')) { t.setAttribute('aria-expanded', 'false'); const s = sub(t); if (s) s.hidden = true; }
  // toggle ochilgandan keyin keladi — rAF kerak emas (yashirin varaqda u kechikadi)
  root.addEventListener('toggle', e => {
    if (e.newState === 'open') { if (search) { search.value = ''; filter(); search.focus(); } else focusIn(root, 0); }
    else for (const t of root.querySelectorAll('.fx-menu__subwrap > [aria-haspopup="menu"]')) closeSub(t);
  });
  function filter() {
    const q = norm(search.value.trim());
    for (const it of root.querySelectorAll(':scope > [role^="menuitem"], :scope > .fx-menu__subwrap')) it.hidden = q !== '' && !norm(it.textContent).includes(q);
    for (const g of root.querySelectorAll(':scope > .fx-menu__title, :scope > .fx-menu__sep')) {
      if (g.classList.contains('fx-menu__sep')) { g.hidden = q !== ''; continue; }
      let n = g.nextElementSibling, any = false;
      while (n && !n.matches('.fx-menu__title, .fx-menu__sep')) { if (n.matches('[role^="menuitem"], .fx-menu__subwrap') && !n.hidden) any = true; n = n.nextElementSibling; }
      g.hidden = q !== '' && !any;
    }
    const none = root.querySelector('.fx-menu__empty'); if (none) none.hidden = q === '' || root.querySelectorAll(':scope > [role^="menuitem"]:not([hidden]), :scope > .fx-menu__subwrap:not([hidden])').length > 0;
  }
  search?.addEventListener('input', filter);
  root.addEventListener('keydown', e => {
    const cur = document.activeElement, m = menuOf(cur) || root, list = itemsIn(m), i = list.indexOf(cur);
    const typing = cur === search;
    if (e.key === 'ArrowDown') { e.preventDefault(); focusIn(m, typing ? 0 : i + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (typing) return; if (i === 0 && search && m === root) search.focus(); else focusIn(m, i - 1); }
    else if (typing) { if (e.key === 'Tab') root.hidePopover?.(); return; }
    else if (e.key === 'Home') { e.preventDefault(); focusIn(m, 0); }
    else if (e.key === 'End') { e.preventDefault(); focusIn(m, list.length - 1); }
    else if (e.key === 'ArrowRight' && cur?.getAttribute('aria-haspopup') === 'menu') { e.preventDefault(); openSub(cur, true); }
    else if (e.key === 'ArrowLeft' && m !== root) { e.preventDefault(); closeSub(m.parentElement.querySelector(':scope > [aria-haspopup="menu"]'), true); }
    else if (e.key === 'Escape' && m !== root) { e.preventDefault(); e.stopPropagation(); closeSub(m.parentElement.querySelector(':scope > [aria-haspopup="menu"]'), true); }
    else if (e.key === 'Tab') root.hidePopover?.();
    else if (e.key.length === 1 && /\S/.test(e.key)) {
      const k = norm(e.key), n = list.length; // «c» — «Çop etiş»ni ham topadi (asciiLotin: ç → ch)
      for (let s = 1; s <= n; s++) { const it = list[(i + s) % n]; if (norm(it.textContent.trim()).startsWith(k)) { it.focus(); break; } }
    }
  });
  root.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const wrap = e.target.closest('.fx-menu__subwrap'), t = wrap?.querySelector(':scope > [aria-haspopup="menu"]');
    if (t && t.getAttribute('aria-expanded') !== 'true') openSub(t);
    else if (!wrap) for (const o of root.querySelectorAll(':scope > .fx-menu__subwrap > [aria-expanded="true"]')) if (!e.target.closest('.fx-menu__sub')) closeSub(o);
  });
  root.addEventListener('click', e => {
    const it = e.target.closest('[role^="menuitem"]');
    if (!it || it.getAttribute('aria-disabled') === 'true') return;
    if (it.getAttribute('aria-haspopup') === 'menu') { openSub(it, true); return; }
    if (it.getAttribute('role') === 'menuitemcheckbox') it.setAttribute('aria-checked', String(it.getAttribute('aria-checked') !== 'true'));
    if (it.getAttribute('role') === 'menuitemradio') for (const r of menuOf(it).querySelectorAll('[role="menuitemradio"]')) if (menuOf(r) === menuOf(it)) r.setAttribute('aria-checked', String(r === it));
    root.hidePopover?.();
  });
  for (const it of root.querySelectorAll('[role^="menuitem"]')) it.tabIndex = -1;
}

// Menubar (4-toʻlqin 4.148, WAI-ARIA APG «Menubar»). Ulanish: <nav class="fx-menubar" data-fx-menubar> ichida
// ul.fx-menubar__bar[role=menubar] > li[role=none].fx-menubar__entry > button.fx-menubar__trigger[role=menuitem][aria-haspopup=menu] + ul.fx-menubar__menu[role=menu].
// Menyu bandlari: [role=menuitem | menuitemcheckbox | menuitemradio].fx-menubar__item; ichki menyu — bandning yonida yana .fx-menubar__menu.
// Klaviatura: qatorda ← → (aylanma; menyu ochiq boʻlsa qoʻshnisi ham ochiladi), ↓ / Enter / Space — ochadi va birinchi bandga, ↑ — oxirgisiga,
// Home / End; menyuda ↑ ↓ Home End, → ichki menyuni ochadi (boʻlmasa keyingi menyuga oʻtadi), ← yopadi (yoki oldingi menyu), Esc — bitta
// daraja yopadi, Tab — hammasini yopadi, harf — shu harf bilan boshlanuvchi bandga. Tanlash: hodisa fx-menubar-select (detail: item, value);
// menuitemcheckbox — aria-checked almashadi, menuitemradio — guruh ([role=group] yoki menyu) ichida bittasi. Space belgilanadigan bandda menyuni yopmaydi.
// Harf bilan qidirish yozuvdan mustaqil: «c» — «Çop etiş» (foxui/slug asciiLotin).
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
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
function menubar(root) {
  const bar = root.querySelector('[role="menubar"]'); if (!bar) return;
  const ITEM = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';
  const tops = [...bar.children].map(li => li.querySelector(`:scope > :is(${ITEM})`)).filter(Boolean);
  const menuOf = it => it?.nextElementSibling?.matches('[role="menu"]') ? it.nextElementSibling : null;
  const itemsOf = m => [...m.querySelectorAll(`:scope > li > :is(${ITEM}), :scope > li > [role="group"] > li > :is(${ITEM}), :scope > [role="group"] > li > :is(${ITEM})`)];
  const ownerOf = el => el.closest('[role="menu"]')?.previousElementSibling || null; // band turgan menyuni ochgan trigger
  const isTop = el => tops.includes(el);
  tops.forEach((t, i) => { t.tabIndex = i ? -1 : 0; if (menuOf(t)) { t.setAttribute('aria-haspopup', 'menu'); t.setAttribute('aria-expanded', 'false'); } });
  for (const m of root.querySelectorAll('[role="menu"]')) { const o = m.previousElementSibling; if (o && !m.hasAttribute('aria-label') && !m.hasAttribute('aria-labelledby')) { o.id ||= `fxmb-${Math.random().toString(36).slice(2, 8)}`; m.setAttribute('aria-labelledby', o.id); } for (const it of itemsOf(m)) { it.tabIndex = -1; if (menuOf(it)) { it.setAttribute('aria-haspopup', 'menu'); it.setAttribute('aria-expanded', 'false'); } } }
  const roving = t => tops.forEach(x => { x.tabIndex = x === t ? 0 : -1; });
  const close = trig => { if (!trig) return; for (const e of menuOf(trig)?.querySelectorAll('[aria-expanded="true"]') || []) e.setAttribute('aria-expanded', 'false'); trig.setAttribute('aria-expanded', 'false'); };
  const closeAll = () => tops.forEach(close);
  const openTop = () => tops.find(t => t.getAttribute('aria-expanded') === 'true');
  const open = (trig, where) => {
    const m = menuOf(trig); if (!m) return false;
    if (isTop(trig)) tops.forEach(t => t !== trig && close(t));
    else for (const sib of itemsOf(trig.closest('[role="menu"]'))) if (sib !== trig) close(sib);
    trig.setAttribute('aria-expanded', 'true');
    const its = itemsOf(m); if (where && its.length) (where === 'last' ? its.at(-1) : its[0]).focus();
    return true;
  };
  const focusTop = (i, keepOpen) => { const t = tops[(i + tops.length) % tops.length]; const was = keepOpen && openTop(); closeAll(); roving(t); t.focus(); if (was && menuOf(t)) open(t, 'first'); };
  const activate = (it, viaSpace) => {
    if (it.getAttribute('aria-disabled') === 'true') return;
    if (menuOf(it)) { open(it, 'first'); return; }
    const role = it.getAttribute('role');
    if (role === 'menuitemcheckbox') it.setAttribute('aria-checked', String(it.getAttribute('aria-checked') !== 'true'));
    if (role === 'menuitemradio') { const g = it.closest('[role="group"]') || it.closest('[role="menu"]'); for (const r of g.querySelectorAll('[role="menuitemradio"]')) if (r.closest('[role="group"], [role="menu"]') === g) r.setAttribute('aria-checked', String(r === it)); }
    root.dispatchEvent(new CustomEvent('fx-menubar-select', { bubbles: true, detail: { item: it, value: it.dataset.value ?? it.textContent.trim(), checked: role === 'menuitem' ? undefined : it.getAttribute('aria-checked') === 'true' } }));
    if (viaSpace && role !== 'menuitem') return;
    const top = tops.find(t => t.contains(it) || menuOf(t)?.contains(it)); closeAll(); if (top) { roving(top); top.focus(); }
  };
  let buf = '', bufT = 0;
  const typeahead = (list, from, ch) => {
    clearTimeout(bufT); bufT = setTimeout(() => { buf = ''; }, 500); buf += fxSlugLib.asciiLotin(ch);
    const s = list.indexOf(from), order = [...list.slice(s + (buf.length === 1 ? 1 : 0)), ...list.slice(0, s + (buf.length === 1 ? 1 : 0))];
    return order.find(x => fxSlugLib.asciiLotin(x.textContent.trim()).startsWith(buf));
  };
  root.addEventListener('keydown', e => {
    const el = e.target.closest(ITEM); if (!el || !root.contains(el)) return;
    const k = e.key; let done = true;
    if (isTop(el)) {
      const i = tops.indexOf(el);
      if (k === 'ArrowRight' || k === 'ArrowLeft') focusTop(i + (k === 'ArrowRight' ? 1 : -1) * (getComputedStyle(root).direction === 'rtl' ? -1 : 1), true);
      else if (k === 'Home') focusTop(0); else if (k === 'End') focusTop(tops.length - 1);
      else if (k === 'ArrowDown') { if (!open(el, 'first')) done = false; }
      else if (k === 'ArrowUp') { if (!open(el, 'last')) done = false; }
      else if (k === 'Enter' || k === ' ') { if (!open(el, 'first')) activate(el); }
      else if (k === 'Escape') close(el);
      else if (k === 'Tab') { closeAll(); done = false; }
      else if (k.length === 1 && /\S/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) { const t = typeahead(tops, el, k); if (t) focusTop(tops.indexOf(t)); }
      else done = false;
    } else {
      const m = el.closest('[role="menu"]'), its = itemsOf(m), i = its.indexOf(el), owner = ownerOf(el), rtl = getComputedStyle(root).direction === 'rtl';
      const fwd = rtl ? 'ArrowLeft' : 'ArrowRight', bwd = rtl ? 'ArrowRight' : 'ArrowLeft';
      if (k === 'ArrowDown') its[(i + 1) % its.length].focus();
      else if (k === 'ArrowUp') its[(i - 1 + its.length) % its.length].focus();
      else if (k === 'Home') its[0].focus(); else if (k === 'End') its.at(-1).focus();
      else if (k === fwd) { if (menuOf(el) && el.getAttribute('aria-disabled') !== 'true') open(el, 'first'); else { const t = tops.find(t => menuOf(t)?.contains(el)); focusTop(tops.indexOf(t) + 1, true); } }
      else if (k === bwd) { if (owner && !isTop(owner)) { close(owner); owner.focus(); } else focusTop(tops.indexOf(owner) - 1, true); }
      else if (k === 'Escape') { close(owner); owner?.focus(); if (owner && isTop(owner)) roving(owner); }
      else if (k === 'Enter') activate(el);
      else if (k === ' ') activate(el, true);
      else if (k === 'Tab') { closeAll(); done = false; }
      else if (k.length === 1 && /\S/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) typeahead(its, el, k)?.focus();
      else done = false;
    }
    if (done) { e.preventDefault(); e.stopPropagation(); }
  });
  // Space tugmada keyup'da «click» beradi — keydown'da ishlov berilgani uchun ikkinchi marta ishlamasin
  root.addEventListener('keyup', e => { if (e.key === ' ' && e.target.closest(ITEM)) e.preventDefault(); });
  root.addEventListener('click', e => {
    const el = e.target.closest(ITEM); if (!el || !root.contains(el)) return;
    if (isTop(el)) { roving(el); if (el.getAttribute('aria-expanded') === 'true') close(el); else if (!open(el, e.detail === 0 ? 'first' : null)) activate(el); }
    else activate(el);
  });
  // Bir menyu ochiq boʻlsa, sichqoncha qoʻshni triggerga oʻtganda — u ochiladi; ichki menyu bandi ustida — ichki menyu
  root.addEventListener('pointerover', e => {
    const el = e.target.closest(ITEM); if (!el || e.pointerType === 'touch') return;
    if (isTop(el)) { const o = openTop(); if (o && o !== el) { roving(el); el.focus(); if (!open(el)) closeAll(); } }
    else if (el.closest('[role="menu"]')) { el.focus({ preventScroll: true }); for (const sib of itemsOf(el.closest('[role="menu"]'))) if (sib !== el && sib.getAttribute('aria-expanded') === 'true') close(sib); if (menuOf(el)) open(el); }
  });
  fxUlanLib.tingla(root, document, 'pointerdown', e => { if (!root.contains(e.target)) closeAll(); });
  root.addEventListener('focusout', e => { if (e.relatedTarget && !root.contains(e.relatedTarget)) closeAll(); });
}

// Pastga qadalgan yozish oynalari (4.201, Gmail/SLDS «Docked composer»): <div class="fx-minichat" data-fx-minichat data-max="2">
// ichida <section class="fx-minichat__window" data-state="open|minimized|expanded">: sarlavha tugmasi .fx-minichat__toggle (aria-expanded,
// aria-controls → .fx-minichat__body), [data-minichat="expand"] (kattalashtirish, aria-pressed), [data-minichat="close"].
// Yigʻish/ochish sarlavha bosilganda; Esc oyna ichida — yigʻadi va fokus sarlavhaga; ochiq oynalar data-max dan oshsa eng eskisi yigʻiladi.
// Yopilsa oyna olib tashlanadi, fokus qoʻshni oynaga (yoki ildiz oldidagi elementga) oʻtadi. Hodisalar: fx-minichat-close {id},
// fx-minichat-toggle {id, state}. Dasturiy: root.fxMinichat.add(sectionEl) — yangi oyna (oʻngdan), ochiq holda, fokus ichiga.
function minichat(root) {
  if (root.fxMinichat) return;
  const max = () => Math.max(1, +(root.dataset.max || 3));
  const wins = () => [...root.querySelectorAll(':scope > .fx-minichat__window')];
  let seq = 0; const order = new WeakMap(); const touch = w => order.set(w, ++seq);
  const idOf = w => w.id || w.dataset.id || '';
  const set = (w, state, focusIn) => {
    w.dataset.state = state;
    const t = w.querySelector('.fx-minichat__toggle'), body = w.querySelector('.fx-minichat__body'), ex = w.querySelector('[data-minichat="expand"]');
    const open = state !== 'minimized';
    t?.setAttribute('aria-expanded', String(open));
    if (body) body.hidden = !open;
    ex?.setAttribute('aria-pressed', String(state === 'expanded'));
    if (ex) ex.hidden = !open;
    if (open) { touch(w); limit(w); if (focusIn) (body?.querySelector('textarea, input, [contenteditable], button') || t)?.focus(); }
    root.dispatchEvent(new CustomEvent('fx-minichat-toggle', { bubbles: true, detail: { id: idOf(w), state } }));
  };
  const limit = keep => {
    const open = wins().filter(w => w.dataset.state !== 'minimized');
    open.sort((a, b) => (order.get(a) || 0) - (order.get(b) || 0));
    while (open.length > max()) { const old = open.shift(); if (old === keep) continue; set(old, 'minimized'); }
  };
  const wire = w => {
    const t = w.querySelector('.fx-minichat__toggle'), body = w.querySelector('.fx-minichat__body');
    if (t && body) { if (!body.id) body.id = `fx-minichat-${Math.random().toString(36).slice(2, 8)}`; t.setAttribute('aria-controls', body.id); }
    if (!w.dataset.state) w.dataset.state = 'open';
    touch(w);
    set(w, w.dataset.state);
  };
  root.addEventListener('click', e => {
    const w = e.target.closest('.fx-minichat__window'); if (!w || !root.contains(w)) return;
    if (e.target.closest('.fx-minichat__toggle')) { set(w, w.dataset.state === 'minimized' ? 'open' : 'minimized', w.dataset.state === 'minimized'); return; }
    const a = e.target.closest('[data-minichat]')?.dataset.minichat;
    if (a === 'expand') set(w, w.dataset.state === 'expanded' ? 'open' : 'expanded');
    else if (a === 'close') {
      const list = wins(), i = list.indexOf(w), next = list[i + 1] || list[i - 1];
      const ev = new CustomEvent('fx-minichat-close', { bubbles: true, cancelable: true, detail: { id: idOf(w) } });
      if (!root.dispatchEvent(ev)) return;
      w.remove();
      (next?.querySelector('.fx-minichat__toggle') || root.previousElementSibling?.querySelector?.('button, a') || document.body).focus?.();
    }
  });
  root.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const w = e.target.closest('.fx-minichat__window'); if (!w || w.dataset.state === 'minimized') return;
    e.preventDefault(); set(w, 'minimized'); w.querySelector('.fx-minichat__toggle')?.focus();
  });
  root.addEventListener('focusin', e => { const w = e.target.closest('.fx-minichat__window'); if (w && w.dataset.state !== 'minimized') touch(w); });
  for (const w of wins()) wire(w);
  limit();
  root.fxMinichat = { add(w) { root.append(w); wire(w); set(w, 'open', true); return w; } };
}

// Xabar amallari: toolbar klaviaturasi (← → Home End, roving tabindex), nusxa (clipboard, ✓ 2 s), 👍/👎 (aria-pressed, bir-birini bekor qiladi),
// tarmoq ‹ 2/3 › (data-index, data-total). Har bosish: fx-action {action, pressed?, index?} (bubbles). Ulanish: <div class="fx-msgactions" role="toolbar"
// data-fx-msgactions> <button class="fx-msgactions__btn" data-action="copy|retry|like|dislike|edit|prev|next|…">; nusxa matni — data-copy-target="#id"
// yoki eng yaqin .fx-message__body.
function msgactions(root) {
  const btns = () => [...root.querySelectorAll('.fx-msgactions__btn:not(:disabled)')];
  const status = root.querySelector('.fx-msgactions__status');
  const say = t => { if (status) { status.textContent = t; setTimeout(() => { status.textContent = ''; }, 2000); } };
  const rove = b => btns().forEach(x => { x.tabIndex = x === b ? 0 : -1; });
  rove(btns()[0]);
  root.addEventListener('focusin', e => { const b = e.target.closest('.fx-msgactions__btn'); if (b) rove(b); });
  root.addEventListener('keydown', e => {
    const l = btns(), i = l.indexOf(document.activeElement); if (i < 0) return;
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: l.length - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault(); l[(j + l.length) % l.length].focus();
  });
  const emit = (action, detail = {}) => root.dispatchEvent(new CustomEvent('fx-action', { bubbles: true, detail: { action, ...detail } }));
  const branch = root.querySelector('.fx-msgactions__branch');
  const paint = () => { if (branch) branch.textContent = (root.dataset.index || 1) + '/' + (root.dataset.total || 1); };
  paint();
  root.addEventListener('click', async e => {
    const b = e.target.closest('.fx-msgactions__btn'); if (!b || !root.contains(b)) return;
    const a = b.dataset.action;
    if (a === 'copy') {
      const src = (b.dataset.copyTarget && document.querySelector(b.dataset.copyTarget)) || root.closest('.fx-message')?.querySelector('.fx-message__body');
      try { await navigator.clipboard.writeText((b.dataset.copy ?? src?.innerText ?? '').trim()); b.dataset.state = 'copied'; say(b.dataset.labelCopied || 'Nusxalandi'); setTimeout(() => { delete b.dataset.state; }, 2000); }
      catch { say(b.dataset.labelError || 'Nusxa olib bölmadi'); }
    } else if (a === 'like' || a === 'dislike') {
      const on = b.getAttribute('aria-pressed') !== 'true';
      root.querySelectorAll('[data-action="like"], [data-action="dislike"]').forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', String(on));
      return emit(a, { pressed: on });
    } else if (a === 'prev' || a === 'next') {
      const total = +(root.dataset.total || 1), idx = Math.min(total, Math.max(1, +(root.dataset.index || 1) + (a === 'next' ? 1 : -1)));
      root.dataset.index = idx; paint();
      root.querySelector('[data-action="prev"]')?.toggleAttribute('disabled', idx <= 1);
      root.querySelector('[data-action="next"]')?.toggleAttribute('disabled', idx >= total);
      return emit(a, { index: idx });
    }
    if (a) emit(a);
  });
}

// Koʻp tanlov (APG «Combobox» + koʻp tanlovli listbox). Ulanish: <div class="fx-multiselect" data-fx-multiselect [data-name="forma-nomi"] [data-max="5"] [data-visible="3"] [data-mode="count"]>
// ichida .fx-multiselect__field (.fx-multiselect__input role=combobox, [.fx-multiselect__chips]), .fx-multiselect__popup > [role=listbox aria-multiselectable] > [role=option data-value].
// Klaviatura: ↓/↑ — faol variant, Enter — belgilash, Space — belgilash (maydon boʻsh boʻlsa), Backspace (maydon boʻsh) — oxirgi chipni olib tashlash, Esc — yopish.
// Chiplar «+n» (data-visible dan ortiqchasi) yoki data-mode="count" da «3 ta tanlandi». Forma uchun data-name boʻlsa yashirin input'lar yoziladi.
// Oʻzgarganda «change» (detail.values) chiqadi.
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
function multiselect(root) {
  const field = root.querySelector('.fx-multiselect__field'), input = root.querySelector('[role="combobox"]');
  const popup = root.querySelector('.fx-multiselect__popup'), list = root.querySelector('[role="listbox"]');
  if (!field || !input || !popup || !list) return;
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const max = Number(root.dataset.max) || Infinity, visible = Number(root.dataset.visible) || 3, count = root.dataset.mode === 'count';
  const all = () => [...list.querySelectorAll('[role="option"]')];
  const shown = () => all().filter(o => !o.hidden);
  const chosen = () => all().filter(o => o.getAttribute('aria-selected') === 'true');
  let chips = root.querySelector('.fx-multiselect__chips');
  if (!chips) { chips = document.createElement('span'); chips.className = 'fx-multiselect__chips'; field.prepend(chips); }
  let summary = root.querySelector('.fx-multiselect__summary');
  if (count && !summary) { summary = document.createElement('span'); summary.className = 'fx-multiselect__summary'; chips.after(summary); }
  const hiddenHost = document.createElement('span'); hiddenHost.hidden = true; root.append(hiddenHost);
  const allBtn = root.querySelector('.fx-multiselect__all'), status = root.querySelector('.fx-multiselect__status');
  let active = -1;
  const val = o => o.dataset.value ?? o.textContent.trim();
  const mkChip = (text, onRemove) => {
    const c = document.createElement('span'); c.className = 'fx-chip'; c.dataset.type = 'tag';
    c.append(text);
    if (onRemove) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-chip__remove'; b.tabIndex = -1; b.setAttribute('aria-label', `Olib tashlash: ${text}`); b.textContent = '×'; b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', onRemove); c.append(b); }
    return c;
  };
  const render = () => {
    const sel = chosen();
    chips.replaceChildren();
    if (count) { summary.textContent = sel.length ? `${sel.length} ta tanlandi` : ''; summary.hidden = !sel.length; }
    else {
      for (const o of sel.slice(0, visible)) chips.append(mkChip(o.textContent.trim(), () => toggle(o, false)));
      if (sel.length > visible) chips.append(mkChip(`+${sel.length - visible}`));
    }
    if (input.dataset.placeholder === undefined) input.dataset.placeholder = input.placeholder;
    input.placeholder = sel.length ? '' : input.dataset.placeholder;
    hiddenHost.replaceChildren();
    if (root.dataset.name) for (const o of sel) { const h = document.createElement('input'); h.type = 'hidden'; h.name = root.dataset.name; h.value = val(o); hiddenHost.append(h); }
    for (const o of all()) o.toggleAttribute('aria-disabled', false), (sel.length >= max && o.getAttribute('aria-selected') !== 'true') && o.setAttribute('aria-disabled', 'true');
    if (allBtn) allBtn.textContent = shown().every(o => o.getAttribute('aria-selected') === 'true') && shown().length ? 'Tozalaş' : 'Hammasini tanlaş';
    if (status) status.textContent = `${sel.length} ta tanlandi`;
  };
  const emit = () => root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { values: chosen().map(val) } }));
  const toggle = (o, force) => {
    if (!o || o.getAttribute('aria-disabled') === 'true') return;
    const on = force ?? o.getAttribute('aria-selected') !== 'true';
    if (on && chosen().length >= max) return;
    o.setAttribute('aria-selected', String(on)); render(); emit();
  };
  const show = on => { popup.hidden = !on; input.setAttribute('aria-expanded', String(on)); if (!on) setActive(-1); };
  const setActive = i => {
    const v = shown(); active = v.length && i >= 0 ? (i + v.length) % v.length : -1;
    for (const o of all()) o.toggleAttribute('data-active', o === v[active]);
    if (v[active]) { input.setAttribute('aria-activedescendant', v[active].id); v[active].scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
  };
  const filter = () => {
    const q = norm(input.value.trim());
    for (const o of all()) o.hidden = q !== '' && !norm(o.textContent).includes(q);
    const empty = list.querySelector('.fx-listbox__empty'); if (empty) empty.hidden = shown().length > 0;
  };
  input.addEventListener('input', () => { filter(); show(true); setActive(0); render(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (popup.hidden) { filter(); show(true); } setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (popup.hidden) show(true); setActive(active < 0 ? shown().length - 1 : active - 1); }
    else if (e.key === 'Enter' && !popup.hidden && active >= 0) { e.preventDefault(); toggle(shown()[active]); }
    else if (e.key === ' ' && input.value === '' && !popup.hidden && active >= 0) { e.preventDefault(); toggle(shown()[active]); }
    else if (e.key === 'Backspace' && input.value === '') { const s = chosen(); if (s.length) toggle(s.at(-1), false); }
    else if (e.key === 'Escape' && !popup.hidden) { e.preventDefault(); show(false); }
  });
  list.addEventListener('mousedown', e => { const o = e.target.closest('[role="option"]'); if (o) { e.preventDefault(); toggle(o); input.focus(); } });
  allBtn?.addEventListener('mousedown', e => e.preventDefault());
  allBtn?.addEventListener('click', () => {
    const v = shown(), every = v.every(o => o.getAttribute('aria-selected') === 'true');
    for (const o of v) { if (every) o.setAttribute('aria-selected', 'false'); else if (chosen().length < max) o.setAttribute('aria-selected', 'true'); }
    render(); emit(); input.focus();
  });
  field.addEventListener('mousedown', e => { if (e.target === field || e.target === chips) { e.preventDefault(); input.focus(); } });
  input.addEventListener('focus', () => { if (popup.hidden) { filter(); show(true); } });
  input.addEventListener('blur', () => setTimeout(() => { if (!root.contains(document.activeElement)) show(false); }, 0));
  render(); show(false);
}

// <button class="fx-nav__item fx-nav__toggle" aria-expanded> bosilsa — keyingi .fx-nav__subs ochiladi/yopiladi.
// Joriy sahifa (aria-current) ichida boʻlgan guruh boshidan ochiq. Ulanish: <nav class="fx-nav" data-fx-nav>.
// data-fx-nav="single" — bir vaqtda bitta guruh ochiq (akkordeon): biri ochilsa, qolganlari yopiladi.
function nav(root) {
  for (const t of root.querySelectorAll('.fx-nav__toggle')) {
    const subs = t.nextElementSibling;
    if (subs?.classList.contains('fx-nav__subs')) {
      if (!subs.id) subs.id = 'fx-nav-' + Math.random().toString(36).slice(2, 8);
      t.setAttribute('aria-controls', subs.id);
      if (subs.querySelector('[aria-current="page"]')) t.setAttribute('aria-expanded', 'true');
      else if (!t.hasAttribute('aria-expanded')) t.setAttribute('aria-expanded', 'false');
    }
  }
  root.addEventListener('click', e => {
    const t = e.target.closest('.fx-nav__toggle');
    if (!t || !root.contains(t)) return;
    const open = t.getAttribute('aria-expanded') !== 'true';
    if (open && root.dataset.fxNav === 'single') for (const o of root.querySelectorAll('.fx-nav__toggle[aria-expanded="true"]')) if (o !== t) o.setAttribute('aria-expanded', 'false');
    t.setAttribute('aria-expanded', String(open));
  });
}

// Bildirishnoma matritsasi (4.190): <table class="fx-notifprefs" data-fx-notifprefs>. Katak checkbox'lari data-col="email|telegram|…"
// (qator <tr> ichida), ustun «hammasi» — thead'da input[data-col-all="email"], qator «hammasi» — input[data-row-all].
// Ustun/qator «hammasi» bosilsa faol (disabled boʻlmagan) kataklar birga almashadi; qisman belgilanganda indeterminate («–»).
// Oʻzgarish: «fx-notifprefs-change» (detail {name, checked} — har katak; ommaviy almashtirishda {bulk: true, changed: [...] }).
function notifprefs(root) {
  const cells = () => [...root.querySelectorAll('tbody input[type="checkbox"][data-col]')];
  const live = c => cells().filter(i => i.dataset.col === c && !i.disabled);
  const rowCells = tr => [...tr.querySelectorAll('input[type="checkbox"][data-col]')].filter(i => !i.disabled);
  const tri = (box, list) => { if (!box) return; const on = list.filter(i => i.checked).length; box.checked = !!list.length && on === list.length; box.indeterminate = on > 0 && on < list.length; box.disabled = !list.length; };
  const sync = () => {
    for (const h of root.querySelectorAll('[data-col-all]')) tri(h, live(h.dataset.colAll));
    for (const r of root.querySelectorAll('[data-row-all]')) tri(r, rowCells(r.closest('tr')));
  };
  const set = (list, v) => { const ch = []; for (const i of list) if (i.checked !== v) { i.checked = v; ch.push(i.name || i.dataset.col); } return ch; };
  root.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-col-all]')) { const ch = set(live(t.dataset.colAll), t.checked); root.dispatchEvent(new CustomEvent('fx-notifprefs-change', { bubbles: true, detail: { bulk: true, changed: ch } })); }
    else if (t.matches('[data-row-all]')) { const ch = set(rowCells(t.closest('tr')), t.checked); root.dispatchEvent(new CustomEvent('fx-notifprefs-change', { bubbles: true, detail: { bulk: true, changed: ch } })); }
    else if (t.matches('[data-col]')) root.dispatchEvent(new CustomEvent('fx-notifprefs-change', { bubbles: true, detail: { name: t.name, checked: t.checked } }));
    else return;
    sync();
  });
  sync();
}

// Bildirishnomalar markazi: tablar (Hammasi / Eslatmalar) ichidagi .fx-inbox'ni filtrlaydi (data-filter = tab'ning data-filter'i),
// «hammasini oʻqilgan» tugmasi ([data-notify="read-all"]) va tugmadagi son (.fx-count, oʻqilmagan qatorlar soni; 0 bo'lsa yashirinadi,
// tugma aria-label'i «<nom>, N ta yangi»). Tab klaviaturasi — data-fx-tabs (tabs xulqi). Ulanish: <div class="fx-notify" data-fx-notify>.
function notify(root) {
  const inbox = root.querySelector('.fx-inbox'), tabs = root.querySelector('[role="tablist"]');
  const trigger = root.querySelector('.fx-notify__trigger'), count = trigger?.querySelector('.fx-count');
  const base = trigger?.dataset.label || trigger?.getAttribute('aria-label') || '';
  if (trigger && !trigger.dataset.label) trigger.dataset.label = base;
  if (!inbox) return;
  const apply = () => {
    const t = tabs?.querySelector('[aria-selected="true"]');
    inbox.dataset.filter = t?.dataset.filter || 'all';
    const panel = root.querySelector('[role="tabpanel"]'); if (panel && t?.id) panel.setAttribute('aria-labelledby', t.id);
  };
  if (tabs) new MutationObserver(apply).observe(tabs, { attributes: true, attributeFilter: ['aria-selected'], subtree: true });
  root.addEventListener('click', e => { if (e.target.closest('[data-notify="read-all"]')) inbox.dispatchEvent(new Event('fx-inbox-read-all')); });
  inbox.addEventListener('fx-inbox-change', e => {
    const n = e.detail.unread;
    if (count) { count.textContent = n > 99 ? '99+' : String(n); count.hidden = n === 0; }
    if (trigger) trigger.setAttribute('aria-label', n ? `${base}, ${n} ta yangi` : base);
    const all = root.querySelector('[data-notify="read-all"]'); if (all) all.disabled = n === 0;
  });
  apply();
}

// Son maydoni: [data-step="-1|1"] tugmalari stepDown/stepUp chaqiradi, chegarada tugma o'chadi, input hodisasi yuboriladi.
// Ulanish: <span class="fx-number" data-fx-number> <button data-step="-1"> <input type="number"> <button data-step="1">.
// Formatlash (4.96): <span class="fx-number" data-fx-number data-format="number|percent|compact" [data-decimals="2"]>
//   <input class="fx-number__input" type="text" name="summa" value="1200000" data-min="0" data-max="…" data-step="50000"> —
//   yozilayotganda minglik ajratgich (1 200 000), kasr vergul bilan (Intl.NumberFormat, uz); compact — fokusdan chiqqanda «1,2 mln».
//   Formaga xom son yashirin inputda ketadi. Klaviatura (APG spinbutton): ↑ ↓ qadam, PgUp/PgDn ×10, Home/End — min/max.
//   Hodisa: «fx-number-change» (detail {value}). element.fxSetNumber(n).
// Sudrab qiymat va gʻildirak (4.97): data-scrub — .fx-number__scrub (yorliq/belgi) ni chapga-oʻngga sudrash qiymatni oʻzgartiradi
//   (data-scrub="4" — necha pikselda bir qadam; Shift ×10, Alt ×0,1); data-wheel — maydon fokusda boʻlsa sichqoncha gʻildiragi qadam bosadi
//   (fokussiz — sahifa odatdagidek aylanadi). Ikkalasi oddiy va formatli maydonda ishlaydi.
function number(root) {
  if (root.dataset.format) return fxNumberFormatted(root);
  const input = root.querySelector('input[type="number"]');
  if (!input) return;
  const sync = () => {
    for (const b of root.querySelectorAll('[data-step]')) {
      const up = +b.dataset.step > 0, v = +input.value;
      b.disabled = up ? input.max !== '' && v >= +input.max : input.min !== '' && v <= +input.min;
    }
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-step]');
    if (!b) return;
    +b.dataset.step > 0 ? input.stepUp() : input.stepDown();
    input.dispatchEvent(new Event('input', { bubbles: true }));
    sync();
  });
  input.addEventListener('input', sync);
  sync();
  const lim = v => Math.min(input.max === '' ? Infinity : +input.max, Math.max(input.min === '' ? -Infinity : +input.min, v));
  fxNumberScrub(root, input, () => +input.value || 0, v => { const st = +input.step || 1, d = (String(st).split('.')[1] || '').length; input.value = +lim(v).toFixed(Math.max(d, 1)); input.dispatchEvent(new Event('input', { bubbles: true })); }, +input.step || 1);
}
function fxNumberScrub(root, input, get, set, step) {
  const handle = root.querySelector('.fx-number__scrub');
  if (root.hasAttribute('data-scrub') && handle) {
    const px = +root.dataset.scrub || 4;
    handle.setAttribute('aria-hidden', 'true');
    let x0 = 0, v0 = 0, on = false;
    handle.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); on = true; x0 = e.clientX; v0 = get(); root.dataset.scrubbing = ''; try { handle.setPointerCapture(e.pointerId); } catch {} });
    handle.addEventListener('pointermove', e => {
      if (!on) return; const k = e.shiftKey ? 10 : e.altKey ? 0.1 : 1;
      const n = Math.round((e.clientX - x0) / px); set(+(v0 + n * step * k).toFixed(6));
    });
    const end = () => { if (!on) return; on = false; delete root.dataset.scrubbing; input.dispatchEvent(new Event('change', { bubbles: true })); };
    handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
  }
  if (root.hasAttribute('data-wheel')) input.addEventListener('wheel', e => {
    if (document.activeElement !== input || !e.deltaY) return;
    e.preventDefault(); const k = e.shiftKey ? 10 : 1; set(+(get() + (e.deltaY < 0 ? 1 : -1) * step * k).toFixed(6));
  }, { passive: false });
}
function fxNumberFormatted(root) {
  const input = root.querySelector('.fx-number__input'); if (!input || root.fxSetNumber) return;
  const fmt = root.dataset.format, dec = +(root.dataset.decimals || (fmt === 'percent' ? 1 : 0));
  const num = s => (s === undefined || s === '' || s === null || isNaN(+s) ? null : +s);
  const min = num(input.dataset.min), max = num(input.dataset.max), step = num(input.dataset.step) || 1;
  // Intl.NumberFormat (en-US qismlari) + oʻzbek belgilari: guruh — NBSP, kasr — vergul. uz-UZ ma'lumoti har brauzer yigʻmasida
  // (masalan, headless Chromium) boʻlmaydi — natija hamma joyda bir xil chiqsin deb belgilar qoʻlda almashtiriladi.
  const nf = o => { const f = new Intl.NumberFormat('en-US', o); return { format: v => f.formatToParts(v).map(p => p.type === 'group' ? '\u00a0' : p.type === 'decimal' ? ',' : p.value).join('') }; };
  const grp = nf({ maximumFractionDigits: 0 }), full = nf({ minimumFractionDigits: 0, maximumFractionDigits: dec }), one = nf({ maximumFractionDigits: 1 });
  const compact = { format: v => { const a = Math.abs(v), u = [[1e12, 'trln'], [1e9, 'mlrd'], [1e6, 'mln'], [1e3, 'ming']].find(([k]) => a >= k); return u ? `${one.format(v / u[0])} ${u[1]}` : full.format(v); } };
  let hid = root.querySelector('input[type="hidden"]');
  if (!hid) { hid = document.createElement('input'); hid.type = 'hidden'; root.append(hid); }
  if (input.name) { hid.name = input.name; input.removeAttribute('name'); }
  input.type = 'text'; input.inputMode = dec ? 'decimal' : 'numeric'; input.autocomplete = 'off';
  input.setAttribute('role', 'spinbutton');
  if (min !== null) input.setAttribute('aria-valuemin', min); if (max !== null) input.setAttribute('aria-valuemax', max);
  // Matndan son: boʻshliqlar (oddiy, NBSP, tor) olib tashlanadi, vergul ham nuqta ham kasr ajratgich
  const parse = s => { let t = String(s).replace(/[\s  ]/g, '').replace(',', '.').replace(/[^\d.-]/g, ''); if (!(min !== null && min < 0)) t = t.replace(/-/g, ''); return t === '' || t === '-' || t === '.' ? null : +t; };
  const clamp = v => (v === null ? null : Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v)));
  const round = v => (v === null ? null : +v.toFixed(dec));
  let value = round(parse(input.value));
  const commit = v => {
    value = v; hid.value = v === null ? '' : String(v);
    if (v === null) { input.removeAttribute('aria-valuenow'); input.removeAttribute('aria-valuetext'); }
    else { input.setAttribute('aria-valuenow', v); input.setAttribute('aria-valuetext', (fmt === 'compact' ? full.format(v) : full.format(v)) + (fmt === 'percent' ? ' foiz' : '')); }
    for (const b of root.querySelectorAll('[data-step]')) b.disabled = +b.dataset.step > 0 ? max !== null && v !== null && v >= max : min !== null && v !== null && v <= min;
    root.dispatchEvent(new CustomEvent('fx-number-change', { bubbles: true, detail: { value: v } }));
  };
  const show = (v, focused) => (v === null ? '' : fmt === 'compact' && !focused && Math.abs(v) >= 10000 ? compact.format(v) : full.format(v));
  // Yozish paytida: butun qism guruhlanadi, kasr qismi yozilgandek qoladi (oxirgi vergul ham); kursor raqamlar soni boʻyicha tiklanadi
  input.addEventListener('input', () => {
    const raw = input.value, caret = input.selectionStart ?? raw.length;
    const countBefore = raw.slice(0, caret).replace(/[^\d]/g, '').length;
    let t = raw.replace(/[\s  ]/g, '').replace(/\./g, ',');
    const neg = min !== null && min < 0 && t.startsWith('-');
    t = t.replace(/[^\d,]/g, '');
    let [i, f] = t.split(','); const hasSep = dec > 0 && t.includes(',');
    i = (i || '').replace(/^0+(?=\d)/, ''); f = (f || '').slice(0, dec);
    const out = (neg ? '-' : '') + (i ? grp.format(+i) : (hasSep ? '0' : '')) + (hasSep ? ',' + f : '');
    input.value = out;
    let p = 0, n = 0; while (p < out.length && n < countBefore) { if (/\d/.test(out[p])) n++; p++; }
    if (document.activeElement === input) input.setSelectionRange(p, p);
    commit(parse(out));
  });
  input.addEventListener('focus', () => { if (fmt === 'compact') input.value = show(value, true); });
  input.addEventListener('blur', () => { const v = round(clamp(value)); input.value = show(v, false); commit(v); });
  const bump = k => { const base = value ?? (min !== null && min > 0 ? min : 0); const v = round(clamp(base + k * step)); input.value = show(v, document.activeElement === input); commit(v); };
  input.addEventListener('keydown', e => {
    const m = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (m) { e.preventDefault(); bump(m); }
    else if (e.key === 'Home' && min !== null) { e.preventDefault(); input.value = show(min, true); commit(min); }
    else if (e.key === 'End' && max !== null) { e.preventDefault(); input.value = show(max, true); commit(max); }
  });
  root.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) bump(+b.dataset.step > 0 ? 1 : -1); });
  root.fxSetNumber = n => { const v = round(clamp(num(n))); input.value = show(v, document.activeElement === input); commit(v); };
  input.value = show(value, false); commit(value);
  root.fxGetNumber = () => value;
  fxNumberScrub(root, input, () => value ?? 0, n => root.fxSetNumber(n), step);
}

// Ulanish / oflayn banneri (4.163): <div class="fx-offline" data-fx-offline hidden> … <p class="fx-offline__text">.
// Internet uzilsa — koʻrinadi (data-state="offline"), qaytsa — «qayta ulandi» (data-state="online") va data-hide-after (ms, standart 3000)
// dan keyin yashirinadi. Matnlar: data-offline-text, data-online-text. [data-offline="retry"] — holatni qayta tekshiradi.
// Hodisa: "fx-connection" (detail.online). Matn koʻringandan keyin yoziladi — role="status" uni bir marta aytadi.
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
function offline(root) {
  const text = root.querySelector('.fx-offline__text');
  const words = {
    offline: root.dataset.offlineText || 'Internet yöq — özgarişlar qurilmada saqlanib turibdi',
    online: root.dataset.onlineText || 'Internet qayta ulandi',
  };
  if (!root.hasAttribute('role')) root.setAttribute('role', 'status');
  let timer;
  const show = state => {
    clearTimeout(timer);
    root.dataset.state = state; root.hidden = false;
    if (text) { text.textContent = ''; setTimeout(() => { text.textContent = words[state]; }, 30); }
    if (state === 'online') timer = setTimeout(() => { root.hidden = true; }, +root.dataset.hideAfter || 3000);
    root.dispatchEvent(new CustomEvent('fx-connection', { bubbles: true, detail: { online: state === 'online' } }));
  };
  if (navigator.onLine === false) show('offline');
  else if (root.dataset.position !== 'inline') root.hidden = true;
  fxUlanLib.tingla(root, window, 'offline', () => show('offline'));
  fxUlanLib.tingla(root, window, 'online', () => show('online'));
  root.querySelector('[data-offline="retry"]')?.addEventListener('click', () => show(navigator.onLine ? 'online' : 'offline'));
}

// Shar ichidagi ovoz toʻlqinlari (Ustoz 18.10: «ichida liniyalar bilan qimirlab turadigan toʻlqin»): canvas 2D, Siri kabi lentalar.
// <span class="fx-orb" data-fx-orb [data-state="idle|thinking|talking|handoff"]>…</span>
// Ranglar — sharning oʻz CSS'idan (--_w1…3, brenddan yasalgan); holat — data-state (amplituda va tezlik silliq oʻzgaradi).
// Koʻrinmasa (ekrandan tashqari, tab yashirin) — chizmaydi; harakat kamaytirilsa — bitta tinch kadr. JS boʻlmasa — CSS gradient shar qoladi.
const FX_ORB_STATE = { idle: [0.22, 0.5], thinking: [0.38, 1.6], talking: [0.85, 1.1], handoff: [1, 0.8] }; // [amplituda, tezlik]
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
function orb(root) {
  const cv = document.createElement('canvas'); cv.className = 'fx-orb__lines'; cv.setAttribute('aria-hidden', 'true');
  root.append(cv); root.dataset.lines = '';
  const ctx = cv.getContext('2d'); if (!ctx) return;
  // CSS rangini (oklch(from …) ham) hisoblangan qiymatga aylantirish
  const probe = document.createElement('i'); probe.hidden = true; root.append(probe);
  const colors = () => ['--_w1', '--_w2', '--_w3'].map(v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; });
  let col = colors(), w = 0, h = 0, amp = 0.2, speed = 0.5, t = Math.random() * 100, raf = 0, seen = true, last = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const size = () => { const r = root.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); w = cv.width = Math.max(1, Math.round(r.width * d)); h = cv.height = Math.max(1, Math.round(r.height * d)); };
  // Siri (iOS 9) formulasi: sinus × chetga soʻnish; har lenta — oʻz chastotasi, fazasi va «nafasi»
  const curves = [0, 1, 2].map(i => ({ f: 1.6 + i * 0.7, p: i * 2.1, a: 0.9 - i * 0.18, s: 0.9 + i * 0.35 }));
  const draw = dt => {
    if (!col[0] || col[0] === 'rgba(0, 0, 0, 0)') col = colors(); // DOM'ga qoʻshilmasdan oldin rang hisoblanmaydi
    const [ta, ts] = FX_ORB_STATE[root.dataset.state] || FX_ORB_STATE.idle;
    amp += (ta - amp) * Math.min(1, dt * 4); speed += (ts - speed) * Math.min(1, dt * 3); t += dt * speed;
    ctx.clearRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter';
    const mid = h / 2, n = 48;
    curves.forEach((c, i) => {
      const talk = root.dataset.state === 'talking' ? 0.65 + 0.35 * Math.abs(Math.sin(t * 7 + i)) : 1;
      const A = mid * 0.62 * amp * c.a * talk * (0.75 + 0.25 * Math.sin(t * c.s + c.p));
      ctx.beginPath();
      for (let k = 0; k <= n; k++) { const x = -2 + (4 * k) / n, att = (4 / (4 + x ** 4)) ** 4; ctx.lineTo(((x + 2) / 4) * w, mid + A * att * Math.sin(c.f * x * 2.2 - t * 3 * c.s + c.p)); }
      for (let k = n; k >= 0; k--) { const x = -2 + (4 * k) / n, att = (4 / (4 + x ** 4)) ** 4; ctx.lineTo(((x + 2) / 4) * w, mid - A * att * Math.sin(c.f * x * 2.2 - t * 3 * c.s + c.p) * 0.35); }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'transparent'); g.addColorStop(0.5, col[i] || col[0]); g.addColorStop(1, 'transparent');
      ctx.fillStyle = g; ctx.globalAlpha = 0.75; ctx.fill();
      ctx.globalAlpha = 1; ctx.lineWidth = Math.max(1, w / 90); ctx.strokeStyle = g; ctx.stroke();
    });
    ctx.globalCompositeOperation = 'source-over';
  };
  const loop = now => { const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; draw(dt); raf = seen && !document.hidden && !still.matches ? requestAnimationFrame(loop) : 0; };
  const go = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
  size(); draw(0);
  new ResizeObserver(() => { size(); draw(0); }).observe(root);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }).observe(root);
  fxUlanLib.tingla(root, document, 'visibilitychange', () => { if (!document.hidden) go(); });
  // mavzu yoki rang almashsa — ranglarni qayta oʻqish
  fxUlanLib.kuzat(root, document.documentElement, () => { col = colors(); if (!raf) draw(0); }, { attributes: true, attributeFilter: ['data-fx-scheme', 'data-fx-theme', 'style'] });
  new MutationObserver(() => { col = colors(); go(); }).observe(root, { attributes: true, attributeFilter: ['data-state', 'data-color', 'style'] });
  if (!still.matches) go();
}

// Orbita (4.78): <div class="fx-orbit" data-fx-orbit> — cheksiz aylanish faqat koʻrinishda (data-inview); ekrandan chiqsa toʻxtaydi.
// Joylashuv va aylanish — toʻliq CSS (components/orbit.css); JS boʻlmasa orbita harakatsiz turadi.
function orbit(root) {
  if (!('IntersectionObserver' in window)) { root.setAttribute('data-inview', ''); return; }
  new IntersectionObserver(([e]) => root.toggleAttribute('data-inview', e.isIntersecting)).observe(root);
}

// OTP / PIN kod: har katak alohida input; yozilganda keyingisiga oʻtadi, Backspace boʻsh katakda orqaga qaytadi,
// qoʻyish (paste) va SMS-avto-toʻldirish hamma kataklarga taqsimlanadi, ←/→/Home/End bilan yuriladi.
// Toʻliq boʻlsa root.dataset.state="complete" va "fx-otp-complete" hodisasi (detail.value). Xato holatini muallif qoʻyadi: data-state="error".
// Ulanish: <div class="fx-otp" data-fx-otp [data-type="numeric|alnum"] [data-mask]> <div class="fx-otp__cells" role="group"> <input class="fx-otp__cell"> … </div> [<input type="hidden" data-otp-value>] [<button data-resend data-seconds="30">] </div>
function otp(root) {
  const cells = [...root.querySelectorAll('.fx-otp__cell')];
  if (!cells.length) return;
  const n = cells.length, hid = root.querySelector('[data-otp-value]');
  const ok = ch => root.dataset.type === 'alnum' ? /^[\p{L}\p{N}]$/u.test(ch) : /^\d$/.test(ch);
  const focusAt = i => { const c = cells[Math.max(0, Math.min(n - 1, i))]; c.focus(); c.select(); };
  const sync = () => {
    const v = cells.map(c => c.value).join('');
    cells.forEach(c => c.toggleAttribute('data-filled', !!c.value));
    if (hid) hid.value = v;
    if (v.length === n) {
      if (root.dataset.state !== 'complete') { root.dataset.state = 'complete'; root.dispatchEvent(new CustomEvent('fx-otp-complete', { bubbles: true, detail: { value: v } })); }
    } else root.removeAttribute('data-state');
  };
  const fill = (start, str) => {
    const chars = [...str].filter(ok);
    chars.forEach((ch, k) => { if (cells[start + k]) cells[start + k].value = ch; });
    sync();
    if (chars.length) focusAt(Math.min(start + chars.length, n - 1));
  };
  cells.forEach((c, i) => {
    c.setAttribute('inputmode', root.dataset.type === 'alnum' ? 'text' : 'numeric');
    c.setAttribute('autocomplete', i ? 'off' : 'one-time-code');
    c.setAttribute('autocapitalize', 'off'); c.autocorrect = false; c.spellcheck = false;
    if (root.hasAttribute('data-mask')) c.type = 'password';
    if (!c.hasAttribute('aria-label')) c.setAttribute('aria-label', `${i + 1}-belgi, ${n} tadan`);
    c.addEventListener('focus', () => c.select());
    c.addEventListener('beforeinput', e => { if (e.inputType === 'insertText' && e.data && ![...e.data].some(ok)) e.preventDefault(); });
    c.addEventListener('input', () => { const v = c.value; c.value = ''; v ? fill(i, v) : sync(); });
    c.addEventListener('paste', e => { e.preventDefault(); fill(i, e.clipboardData?.getData('text') || ''); });
    c.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        if (c.value) { c.value = ''; sync(); } else if (i) { cells[i - 1].value = ''; sync(); focusAt(i - 1); }
      } else if (e.key === 'Delete') { e.preventDefault(); c.value = ''; sync(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); focusAt(i - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); focusAt(i + 1); }
      else if (e.key === 'Home') { e.preventDefault(); focusAt(0); }
      else if (e.key === 'End') { e.preventDefault(); focusAt(n - 1); }
    });
  });
  // "Qayta yuborish": taymer tugamaguncha tugma oʻchiq; har soniya ekran oʻquvchiga aytilmaydi (faqat matn yangilanadi)
  const rs = root.querySelector('[data-resend]');
  if (rs) {
    const label = rs.textContent.trim(); let left = 0, t;
    const tick = () => { rs.disabled = left > 0; rs.textContent = left > 0 ? `${label} (${left} s)` : label; if (left > 0) t = setTimeout(() => { left--; tick(); }, 1000); };
    const start = () => { clearTimeout(t); left = +rs.dataset.seconds || 30; tick(); };
    rs.addEventListener('click', () => { root.dispatchEvent(new CustomEvent('fx-otp-resend', { bubbles: true })); start(); });
    start();
  }
  sync();
}

// Overflow «+n»: bitta qatorga sig‘maganlarni yashiradi, «+n» tugmasiga son va aria-label («yana 3 ta») qo‘yadi.
// Bosilsa data-expanded — hammasi o‘raladi; yana bosilsa yig‘iladi. Kenglik o‘zgarsa qayta hisoblaydi.
// Ulanish: <div class="fx-overflow" data-fx-overflow> …elementlar… <button class="fx-overflow__more" hidden></button></div>
function overflow(root) {
  const more = root.querySelector('.fx-overflow__more');
  if (!more) return;
  const items = () => [...root.children].filter(c => c !== more);
  const run = () => {
    const list = items();
    list.forEach(i => { i.hidden = false; });
    more.hidden = true;
    if (root.hasAttribute('data-expanded')) { more.hidden = false; more.textContent = '−'; more.setAttribute('aria-label', 'Yigʻish'); more.setAttribute('aria-expanded', 'true'); return; }
    const fits = () => root.scrollWidth <= root.clientWidth + 1;
    if (fits()) return;
    more.hidden = false;
    let hidden = 0;
    const label = () => { more.textContent = '+' + hidden; more.setAttribute('aria-label', 'yana ' + hidden + ' ta'); more.setAttribute('aria-expanded', 'false'); };
    for (let i = list.length - 1; i >= 0; i--) {
      hidden++; list[i].hidden = true; label();
      if (fits()) break;
    }
  };
  more.addEventListener('click', () => { root.toggleAttribute('data-expanded'); run(); });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (!root.hasAttribute('data-expanded')) run(); }).observe(root);
  run();
}

// Zarrachalar (4.66): <div class="fx-particles" data-fx-particles [data-count="70"] [data-links] [data-tone="brand"] aria-hidden="true">
// ota blok ichida (position: relative). Nuqtalar sekin suzadi, kursor yaqinida itariladi (fon bosilmaydi — kursor ota blokdan oʻqiladi),
// data-links — yaqin nuqtalar ingichka chiziq bilan bogʻlanadi. Koʻrinmasa yoki tab yashirin — chizmaydi; DPR (≤ 2) hisobga olinadi;
// rang — CSS (--_c, mavzu va rejim almashsa qayta oʻqiladi); prefers-reduced-motion yoki data-fx-motion="calm|none" — bitta statik kadr.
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
function particles(root) {
  const cv = document.createElement('canvas'); cv.className = 'fx-particles__canvas'; root.append(cv);
  const ctx = cv.getContext('2d'); if (!ctx) return;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!root.closest('[data-fx-motion="none"], [data-fx-motion="calm"]');
  const links = root.hasAttribute('data-links');
  let col = getComputedStyle(root).color, w = 0, h = 0, dpr = 1, pts = [], raf = 0, last = 0, seen = false, mx = -1e4, my = -1e4;
  const seed = () => {
    const n = Math.min(Number(root.dataset.count) || Math.round(w * h / 9000), 220);
    pts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 12, vy: (Math.random() - 0.5) * 12, r: 0.8 + Math.random() * 1.6, a: 0.35 + Math.random() * 0.65, ox: 0, oy: 0 }));
  };
  const size = () => {
    const r = root.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    const nw = r.width, nh = r.height, re = Math.abs(nw - w) > 40 || Math.abs(nh - h) > 40 || !pts.length;
    w = nw; h = nh; cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
    if (re) seed();
  };
  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.fillStyle = ctx.strokeStyle = col;
    if (links) {
      const L = 90; ctx.lineWidth = 0.6;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const p = pts[i], q = pts[j], d = Math.hypot(p.x + p.ox - q.x - q.ox, p.y + p.oy - q.y - q.oy);
        if (d < L) { ctx.globalAlpha = (1 - d / L) * 0.35; ctx.beginPath(); ctx.moveTo(p.x + p.ox, p.y + p.oy); ctx.lineTo(q.x + q.ox, q.y + q.oy); ctx.stroke(); }
      }
    }
    for (const p of pts) { ctx.globalAlpha = p.a; ctx.beginPath(); ctx.arc(p.x + p.ox, p.y + p.oy, p.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  };
  const step = dt => {
    const R = 110;
    for (const p of pts) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
      const dx = p.x + p.ox - mx, dy = p.y + p.oy - my, d = Math.hypot(dx, dy);
      if (d < R && d > 0.1) { const f = (1 - d / R) * 40; p.ox += (dx / d) * f * dt * 4; p.oy += (dy / d) * f * dt * 4; }
      p.ox *= 0.94; p.oy *= 0.94;
    }
  };
  const loop = now => { raf = 0; const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; step(dt); draw(); if (seen && !document.hidden && !still()) raf = requestAnimationFrame(loop); };
  const go = () => { if (!raf && seen && !still()) { last = 0; raf = requestAnimationFrame(loop); } };
  size(); draw();
  new ResizeObserver(() => { size(); draw(); }).observe(root);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(root); else { seen = true; go(); }
  fxUlanLib.tingla(root, document, 'visibilitychange', go);
  const recolor = () => { col = getComputedStyle(root).color; if (!raf) draw(); };
  fxUlanLib.kuzat(root, document.documentElement, recolor, { attributes: true, attributeFilter: ['data-fx-scheme', 'data-fx-theme', 'class', 'style'] });
  new MutationObserver(recolor).observe(root, { attributes: true, attributeFilter: ['data-tone', 'data-on', 'style'] });
  const host = root.parentElement;
  host?.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = root.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }, { passive: true });
  host?.addEventListener('pointerleave', () => { mx = my = -1e4; });
}

// Bosqich yoʻli (4.140): <div class="fx-path" data-fx-path> <div class="fx-path__stages" role="tablist" aria-label> button.fx-path__stage[role=tab]
// (data-state="done|lost", joriysi aria-current="step") … <button class="fx-path__action">. APG «Tabs» (qoʻlda faollashtirish): ← → Home End fokus,
// Enter/Boʻsh joy yoki bosish — bosqichni koʻrish (aria-selected). Amal tugmasi: koʻrilayotgan = joriy boʻlsa «Bosqichni yakunlash» (joriy → done,
// keyingisi joriy), aks holda «Joriy bosqich qilish». Hodisa «fx-path-change» {index, stage, action: view|complete|set}; holat aria-live'da e'lon qilinadi.
function path(root) {
  const list = root.querySelector('.fx-path__stages'), btn = root.querySelector('.fx-path__action');
  if (!list) return;
  const stages = () => [...list.querySelectorAll('.fx-path__stage')];
  const name = s => s.querySelector('.fx-path__label')?.textContent.trim() || s.textContent.trim();
  let live = root.querySelector('.fx-path__status');
  if (!live) { live = Object.assign(document.createElement('span'), { className: 'fx-path__status' }); live.setAttribute('aria-live', 'polite'); root.append(live); }
  list.setAttribute('role', 'tablist');
  const cur = () => stages().findIndex(s => s.getAttribute('aria-current') === 'step');
  const sel = () => stages().findIndex(s => s.getAttribute('aria-selected') === 'true');
  const label = s => { const st = s.getAttribute('aria-current') === 'step' ? 'joriy bosqiç' : s.dataset.state === 'done' ? 'ötilgan' : s.dataset.state === 'lost' ? 'yöqotilgan' : 'keyingi'; s.setAttribute('aria-description', st); };
  const paint = () => {
    const ss = stages(), c = cur(), v = sel() < 0 ? Math.max(c, 0) : sel();
    ss.forEach((s, i) => { s.setAttribute('role', 'tab'); s.setAttribute('aria-selected', String(i === v)); s.tabIndex = i === v ? 0 : -1; if (c >= 0 && s.dataset.state !== 'lost') { if (i < c) s.dataset.state = 'done'; else delete s.dataset.state; } label(s); });
    if (btn) { const last = c === ss.length - 1; btn.textContent = v === c ? (last ? 'Yakunlangan' : 'Bosqiçni yakunlaş') : 'Joriy bosqiç qiliş'; btn.disabled = v === c && last; }
  };
  const emit = (action, i) => { const s = stages()[i]; root.dispatchEvent(new CustomEvent('fx-path-change', { bubbles: true, detail: { index: i, stage: name(s), action } })); };
  const setCurrent = i => { stages().forEach((s, k) => { if (k === i) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); if (s.dataset.state === 'lost') delete s.dataset.state; }); };
  list.addEventListener('click', e => { const s = e.target.closest('.fx-path__stage'); if (!s) return; stages().forEach(x => x.setAttribute('aria-selected', String(x === s))); paint(); emit('view', stages().indexOf(s)); });
  list.addEventListener('keydown', e => {
    const ss = stages(), i = ss.indexOf(document.activeElement); if (i < 0) return;
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ss.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); const t = ss[(to + ss.length) % ss.length]; ss.forEach(x => x.tabIndex = x === t ? 0 : -1); t.focus();
  });
  btn?.addEventListener('click', () => {
    const c = cur(), v = sel(), ss = stages();
    if (v === c && c < ss.length - 1) { setCurrent(c + 1); ss.forEach((x, k) => x.setAttribute('aria-selected', String(k === c + 1))); paint(); emit('complete', c + 1); live.textContent = `«${name(ss[c])}» yakunlandi. Joriy bosqiç: ${name(ss[c + 1])}`; }
    else if (v >= 0 && v !== c) { setCurrent(v); paint(); emit('set', v); live.textContent = `Joriy bosqiç: ${name(ss[v])}`; }
  });
  paint();
}

// Ichkaridan koʻrish paneli xulqi: [data-peek-open="id"] element (qator/havola) bosilsa panelda .fx-peek__item[data-id] ochiladi,
// ochiq qator aria-current="true" oladi. Panelda [data-peek="prev|next|close"] tugmalari; J/K — keyingi/oldingi, Esc — yopish
// (input ichida emas). Yopilganda fokus ochgan elementga qaytadi; ochilganda — panel sarlavhasiga. Panel yopiqda inert.
// Hodisa: fx-peek-change {id}. Ulanish: <div class="fx-peek" data-fx-peek> … <aside class="fx-peek__panel" aria-label="…">.
function peek(root) {
  const panel = root.querySelector('.fx-peek__panel'); if (!panel) return;
  const triggers = () => [...root.querySelectorAll('[data-peek-open]')].filter(t => !panel.contains(t) && !t.closest('[hidden]'));
  const items = () => [...panel.querySelectorAll('.fx-peek__item')];
  let cur = null, opener = null;
  panel.inert = true;
  const show = (t, focus) => {
    const id = t.dataset.peekOpen, item = items().find(i => i.dataset.id === id); if (!item) return;
    cur = t;
    for (const x of triggers()) x.toggleAttribute('aria-current', x === t) || x.removeAttribute('aria-current'), x === t && x.setAttribute('aria-current', 'true');
    for (const i of items()) i.hidden = i !== item;
    const all = triggers(), n = all.indexOf(t);
    const c = panel.querySelector('.fx-peek__count'); if (c) c.textContent = `${n + 1} / ${all.length}`;
    const prev = panel.querySelector('[data-peek="prev"]'), next = panel.querySelector('[data-peek="next"]');
    if (prev) prev.disabled = n <= 0; if (next) next.disabled = n >= all.length - 1;
    panel.inert = false; panel.setAttribute('data-open', '');
    if (focus) (item.querySelector('.fx-peek__title') || panel).focus({ preventScroll: true });
    root.dispatchEvent(new CustomEvent('fx-peek-change', { bubbles: true, detail: { id } }));
  };
  const close = () => {
    if (!cur) return;
    for (const x of triggers()) x.removeAttribute('aria-current');
    panel.removeAttribute('data-open'); panel.inert = true;
    (opener || cur).focus?.({ preventScroll: true }); cur = null;
  };
  const go = d => { const all = triggers(), t = all[all.indexOf(cur) + d]; if (t) { opener = t; show(t, false); t.scrollIntoView?.({ block: 'nearest' }); panel.querySelector(`[data-peek="${d > 0 ? 'next' : 'prev'}"]`)?.focus(); } };
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-peek-open]');
    if (t && root.contains(t) && !panel.contains(t)) { if (t.tagName === 'A') e.preventDefault(); opener = t; show(t, true); return; }
    const b = e.target.closest('[data-peek]');
    if (b && panel.contains(b)) { const a = b.dataset.peek; if (a === 'close') close(); else go(a === 'next' ? 1 : -1); }
  });
  root.addEventListener('keydown', e => {
    if (!cur || e.target.closest('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'j' || e.key === 'J') { e.preventDefault(); go(1); }
    else if (e.key === 'k' || e.key === 'K') { e.preventDefault(); go(-1); }
  });
  for (const t of triggers()) if (!t.matches('a, button')) { t.tabIndex = t.tabIndex < 0 ? 0 : t.tabIndex; if (!t.getAttribute('role')) t.setAttribute('role', 'button'); t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.click(); } }); }
}

// Telefon maydoni (4.84): mamlakat tanlagichi (bayroq + kod) + raqam niqobi. Standart — Oʻzbekiston (+998, «## ###-##-##»).
// Formaga E.164 qiymat yashirin inputda ketadi; toʻliq raqamda ildizga data-complete. «+7 701…» kabi toʻliq raqam yozilsa yoki
// joylansa mamlakat oʻzi aniqlanadi. Roʻyxat: qidiruv maydoni (role=combobox) + listbox; ↑ ↓ Home End — faol variant, Enter tanlaydi, Esc yopadi.
// Ulanish: <div class="fx-phone" data-fx-phone [data-country="UZ"] [data-countries="UZ KZ KG TJ RU TR"]>
//   <button class="fx-phone__country" popovertarget="id"></button> <input class="fx-phone__input" type="tel" name="telefon">
//   <div class="fx-popover fx-phone__pop" popover id="id"></div> </div>
// Hodisa: «fx-phone-change» (detail {value: E.164, country, complete}). element.fxSetPhone("+998901234567").
const FXPH = {
  UZ: ['Özbekiston', '998', '## ###-##-##'], KZ: ['Qozoğiston', '7', '(###) ###-##-##'], KG: ['Qirğiziston', '996', '### ###-###'],
  TJ: ['Tojikiston', '992', '## ###-####'], TM: ['Turkmaniston', '993', '## ##-##-##'], RU: ['Rossiya', '7', '(###) ###-##-##'],
  TR: ['Turkiya', '90', '### ### ## ##'], KR: ['Janubiy Koreya', '82', '##-####-####'], AE: ['BAA', '971', '## ### ####'],
  US: ['AQSH', '1', '(###) ###-####'], DE: ['Germaniya', '49', '#### #######'], GB: ['Buyuk Britaniya', '44', '#### ######'],
};
const fxphFlag = iso => String.fromCodePoint(...[...iso].map(c => 0x1f1a5 + c.charCodeAt(0)));
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
function phone(root) {
  const btn = root.querySelector('.fx-phone__country'), input = root.querySelector('.fx-phone__input'), pop = root.querySelector('[popover]');
  if (!btn || !input || root.fxSetPhone) return;
  const keys = (root.dataset.countries || Object.keys(FXPH).join(' ')).split(/\s+/).filter(k => FXPH[k]);
  let iso = FXPH[root.dataset.country] ? root.dataset.country : 'UZ';
  let hid = root.querySelector('input[type="hidden"]');
  if (!hid) { hid = document.createElement('input'); hid.type = 'hidden'; root.append(hid); }
  if (input.name) { hid.name = input.name; input.removeAttribute('name'); }
  const uid = 'fxph' + Math.random().toString(36).slice(2, 7);
  const cap = () => [...FXPH[iso][2]].filter(c => c === '#').length;
  const build = d => { let out = '', k = 0; for (const c of FXPH[iso][2]) { if (k >= d.length) break; out += c === '#' ? d[k++] : c; } return out; };
  const field = root.closest('.fx-field');
  const paintBtn = () => {
    const [name, code] = FXPH[iso];
    btn.innerHTML = `<span class="fx-phone__flag" aria-hidden="true">${fxphFlag(iso)}</span><span class="fx-phone__code">+${code}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 8l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    btn.setAttribute('aria-label', `Mamlakat: ${name}, +${code}`);
    input.placeholder = build('901234567890'.slice(0, cap()));
  };
  const emit = () => {
    const d = input.value.replace(/\D/g, ''), full = d.length === cap();
    hid.value = d ? `+${FXPH[iso][1]}${d}` : '';
    root.toggleAttribute('data-complete', full);
    root.dispatchEvent(new CustomEvent('fx-phone-change', { bubbles: true, detail: { value: hid.value, country: iso, complete: full } }));
  };
  // Raqamni joylashda/yozishda: «+» bilan boshlansa yoki milliy uzunlikdan oshsa — mamlakat kodi ajratiladi
  const detect = (raw, plus) => {
    let d = raw.replace(/\D/g, '');
    if (plus || d.length > cap()) {
      const order = [iso, ...keys.filter(k => k !== iso)].sort((a, b) => FXPH[b][1].length - FXPH[a][1].length);
      const hit = order.find(k => d.startsWith(FXPH[k][1]) && d.length - FXPH[k][1].length <= [...FXPH[k][2]].filter(c => c === '#').length);
      if (hit) { if (hit !== iso && !(FXPH[hit][1] === FXPH[iso][1])) { iso = hit; root.dataset.country = iso; paintBtn(); } d = d.slice(FXPH[iso][1].length); }
    }
    return d.slice(0, cap());
  };
  const run = () => {
    const raw = input.value, caret = input.selectionStart ?? raw.length, atEnd = caret >= raw.length;
    const before = raw.slice(0, caret).replace(/\D/g, '').length;
    const d = detect(raw, raw.trim().startsWith('+')), v = build(d); input.value = v;
    if (!atEnd && document.activeElement === input) { let n = 0, p = 0; while (p < v.length && n < Math.min(before, d.length)) { if (/\d/.test(v[p])) n++; p++; } input.setSelectionRange(p, p); }
    emit();
  };
  input.addEventListener('input', run);
  input.addEventListener('blur', () => { if (field && input.value) { const bad = !root.hasAttribute('data-complete'); field.toggleAttribute('data-invalid', bad); input.setAttribute('aria-invalid', String(bad)); } });
  input.addEventListener('focus', () => { if (field?.hasAttribute('data-invalid')) return; input.removeAttribute('aria-invalid'); });
  input.type = 'tel'; input.inputMode = 'tel'; if (!input.autocomplete) input.autocomplete = 'tel-national';

  // ---- Mamlakatlar roʻyxati ----
  if (pop) {
    pop.innerHTML = `<input class="fx-input fx-phone__search" data-size="sm" type="search" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="${uid}-l" aria-label="Mamlakatni qidiriş" placeholder="Mamlakat yoki kod">` +
      `<ul class="fx-listbox fx-phone__list" role="listbox" id="${uid}-l" aria-label="Mamlakatlar">${keys.map(k => `<li class="fx-option" role="option" id="${uid}-${k}" data-iso="${k}" aria-selected="false"><span aria-hidden="true">${fxphFlag(k)}</span>${FXPH[k][0]}<span class="fx-option__hint">+${FXPH[k][1]}</span></li>`).join('')}</ul>`;
    const q = pop.querySelector('.fx-phone__search'), opts = () => [...pop.querySelectorAll('.fx-option:not([hidden])')];
    let active = null;
    const setActive = o => { for (const x of pop.querySelectorAll('.fx-option')) x.toggleAttribute('data-active', x === o); active = o; if (o) { q.setAttribute('aria-activedescendant', o.id); o.scrollIntoView({ block: 'nearest' }); } else q.removeAttribute('aria-activedescendant'); };
    const norm = s => fxSlugLib.asciiLotin(s).replace(/[+\s]/g, '');
    const pick = k => { iso = k; root.dataset.country = k; paintBtn(); input.value = build(input.value.replace(/\D/g, '').slice(0, cap())); emit(); pop.hidePopover(); input.focus(); };
    q.addEventListener('input', () => { const s = norm(q.value); for (const o of pop.querySelectorAll('.fx-option')) o.hidden = !!s && !norm(o.textContent).includes(s); setActive(opts()[0] || null); });
    q.addEventListener('keydown', e => {
      const list = opts(), i = list.indexOf(active);
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(list[Math.min(list.length - 1, i + 1)] || list[0]); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(list[Math.max(0, i - 1)]); }
      else if (e.key === 'Home' && !q.value) { e.preventDefault(); setActive(list[0]); }
      else if (e.key === 'End' && !q.value) { e.preventDefault(); setActive(list.at(-1)); }
      else if (e.key === 'Enter') { e.preventDefault(); if (active) pick(active.dataset.iso); }
    });
    pop.addEventListener('click', e => { const o = e.target.closest('.fx-option'); if (o) pick(o.dataset.iso); });
    pop.addEventListener('toggle', e => {
      const open = e.newState === 'open'; btn.setAttribute('aria-expanded', String(open));
      if (!open) return;
      q.value = ''; for (const o of pop.querySelectorAll('.fx-option')) { o.hidden = false; o.setAttribute('aria-selected', String(o.dataset.iso === iso)); }
      setActive(pop.querySelector(`[data-iso="${iso}"]`)); q.focus();
    });
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
  }
  root.fxSetPhone = v => { input.value = v || ''; run(); };
  paintBtn();
  if (input.value) run(); else if (hid.value) root.fxSetPhone(hid.value);
}

// Pin tugmasi (fx-pin, data-fx-pin; Ustoz 21.10): bosilganda aria-pressed almashadi, yozuv yangilanadi va «fx-pin» hodisasi chiqadi
// (detail: { href, nom, on }) — ilova saqlaydi; saqlash xato boʻlsa ilova tugmaning aria-pressed'ini qaytaradi (event.detail.qaytar()).
function pin(root) {
  const label = () => { const on = root.getAttribute('aria-pressed') === 'true'; const t = on ? 'Pindan oliş' : 'Relsga pin qiliş'; root.setAttribute('aria-label', t); root.title = t; };
  label();
  root.addEventListener('click', () => {
    const on = root.getAttribute('aria-pressed') !== 'true'; root.setAttribute('aria-pressed', String(on)); label();
    root.dispatchEvent(new CustomEvent('fx-pin', { bubbles: true, detail: { href: root.dataset.href || location.pathname + location.search, nom: root.dataset.nom || document.title, on, qaytar: () => { root.setAttribute('aria-pressed', String(!on)); label(); } } }));
  });
}

// Mahsulot kartasi (marketplace, Ustoz 29.10): <article class="fx-product" data-fx-product data-id="…" data-price="129000">.
// [data-product-fav] — sevimli (aria-pressed, aria-label almashadi), hodisa «fx-product-fav» (detail {id, on}).
// [data-product-cart] — «Savatga»: hodisa «fx-product-cart» (detail {id, price, title}, bekor qilsa böladi — preventDefault),
//   bekor qilinmasa tugma «Savatda» holatiga ötadi (aria-pressed=true); yana bosilsa data-cart-href bölsa — savat sahifasiga.
// Saqlaş, savat soni va server — loyihaniki; xulq faqat holat va hodisa beradi.
function product(root) {
  const id = root.dataset.id || '';
  root.addEventListener('click', e => {
    const fav = e.target.closest('[data-product-fav]');
    if (fav && root.contains(fav)) {
      const on = fav.getAttribute('aria-pressed') !== 'true';
      fav.setAttribute('aria-pressed', String(on));
      const t = fav.dataset[on ? 'labelOn' : 'labelOff'];
      if (t) fav.setAttribute('aria-label', t);
      root.dispatchEvent(new CustomEvent('fx-product-fav', { bubbles: true, detail: { id, on } }));
      return;
    }
    const cart = e.target.closest('[data-product-cart]');
    if (!cart || !root.contains(cart)) return;
    if (cart.getAttribute('aria-pressed') === 'true') { if (cart.dataset.cartHref) location.assign(cart.dataset.cartHref); return; }
    const title = root.querySelector('.fx-product__title, [data-product-title]')?.textContent.trim() || '';
    const ok = root.dispatchEvent(new CustomEvent('fx-product-cart', { bubbles: true, cancelable: true, detail: { id, price: Number(root.dataset.price) || 0, title } }));
    if (!ok) return;
    cart.setAttribute('aria-pressed', 'true');
    const label = cart.querySelector('[data-cart-label]');
    if (label) { cart.dataset.cartAdd ??= label.textContent; label.textContent = cart.dataset.cartDone || 'Savatda'; }
  });
}

// QR kod (4.143): bogʻliqliksiz kodlovchi — bayt rejimi (UTF-8), xato tuzatish M (≈15 %), versiya 1–10 (213 baytgacha), 8 niqobdan
// eng past jarimalisi. Ulanish: <figure class="fx-qr" data-fx-qr data-value="https://…" [data-label="…"] [data-state="expired|loading"]>.
// Ichidagi .fx-qr__logo (ixtiyoriy) markazga qoʻyiladi (≤ 20 % en), eskirgan holatda .fx-qr__overlay ichidagi [data-qr-refresh] «fx-qr-refresh»
// hodisasini chiqaradi. data-value oʻzgarsa — qayta chiziladi. API: root.fxQr.matrix (boolean[][]), qr.encode(matn) → matritsa.
const QR_EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], QR_BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const qrRaw = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
const qrMul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
function qrEcc(data, deg) {
  const div = new Array(deg).fill(0); div[deg - 1] = 1; let root = 1;
  for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { div[j] = qrMul(div[j], root); if (j + 1 < deg) div[j] ^= div[j + 1]; } root = qrMul(root, 2); }
  const res = new Array(deg).fill(0);
  for (const b of data) { const f = b ^ res.shift(); res.push(0); div.forEach((c, i) => { res[i] ^= qrMul(c, f); }); }
  return res;
}
function fxQrEncode(text) {
  const bytes = [...new TextEncoder().encode(text)];
  let ver = 1;
  for (; ver <= 10; ver++) if (bytes.length * 8 + 12 + (ver >= 10 ? 8 : 0) <= (Math.floor(qrRaw(ver) / 8) - QR_EC[ver] * QR_BLOCKS[ver]) * 8) break;
  if (ver > 10) throw new Error('QR: matn juda uzun (213 baytgaça)');
  const total = Math.floor(qrRaw(ver) / 8), ecLen = QR_EC[ver], nb = QR_BLOCKS[ver], cap = total - ecLen * nb;
  const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  put(4, 4); put(bytes.length, ver >= 10 ? 16 : 8); for (const b of bytes) put(b, 8);
  put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0));
  for (let p = 0xec; data.length < cap; p ^= 0xec ^ 0x11) data.push(p);
  // bloklar va interlivlash
  const shortN = nb - total % nb, shortLen = Math.floor(total / nb), blocks = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k + shortLen - ecLen + (i < shortN ? 0 : 1)); k += d.length; const b = [...d, ...qrEcc(d, ecLen)]; if (i < shortN) b.splice(d.length, 0, 0); blocks.push(b); }
  const words = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - ecLen || j >= shortN) words.push(b[i]); });
  // matritsa
  const size = ver * 4 + 17, M = Array.from({ length: size }, () => new Array(size).fill(false)), F = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4); } };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  if (ver > 1) {
    const n = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2, pos = [6];
    for (let p = size - 7; pos.length < n; p -= step) pos.splice(1, 0, p);
    pos.forEach((a, i) => pos.forEach((b, j) => { if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  }
  const format = mask => {
    const d = mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412, bit = i => ((b >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  format(0);
  if (ver >= 7) { let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (ver << 12) | r; for (let i = 0; i < 18; i++) { const d = ((b >>> i) & 1) === 1, a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, d); set(c, a, d); } }
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - v : v;
      if (!F[y][x] && i < words.length * 8) { M[y][x] = ((words[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
    }
  }
  const MASK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
  const apply = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!F[y][x] && MASK[m](x, y)) M[y][x] = !M[y][x]; };
  const penalty = () => {
    let p = 0, dark = 0;
    const line = get => { let run = 1, prev = get(0); const seq = [prev]; for (let k = 1; k < size; k++) { const c = get(k); seq.push(c); if (c === prev) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else { run = 1; prev = c; } }
      const s = seq.map(Number).join(''); for (const pat of ['10111010000', '00001011101']) { let at = s.indexOf(pat); while (at >= 0) { p += 40; at = s.indexOf(pat, at + 1); } } };
    for (let k = 0; k < size; k++) { line(x => M[k][x]); line(y => M[y][k]); }
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
    for (const r of M) for (const c of r) if (c) dark++;
    return p + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
  };
  let best = 0, bestP = Infinity;
  for (let m = 0; m < 8; m++) { apply(m); format(m); const p = penalty(); if (p < bestP) { bestP = p; best = m; } apply(m); }
  apply(best); format(best);
  return M;
}
function qr(root) {
  const NS = 'http://www.w3.org/2000/svg';
  let code = root.querySelector('.fx-qr__code');
  if (!code) { code = Object.assign(document.createElement('div'), { className: 'fx-qr__code' }); root.prepend(code); }
  const draw = () => {
    const value = root.dataset.value || '';
    code.querySelector('svg')?.remove();
    let M; try { M = fxQrEncode(value); } catch (e) { root.dataset.state = 'error'; code.title = e.message; return; }
    const n = M.length, q = 4, svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${n + q * 2} ${n + q * 2}`); svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', root.dataset.label || `QR kod: ${value}`);
    let d = ''; M.forEach((row, y) => row.forEach((c, x) => { if (c) d += `M${x + q} ${y + q}h1v1h-1z`; }));
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', 'fx-qr__modules'); svg.append(p);
    code.prepend(svg); root.fxQr = { matrix: M, value };
  };
  root.addEventListener('click', e => { if (e.target.closest('[data-qr-refresh]')) root.dispatchEvent(new CustomEvent('fx-qr-refresh', { bubbles: true, detail: { value: root.dataset.value } })); });
  new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ['data-value'] });
  draw();
}
qr.encode = fxQrEncode;

// AI savolnoma (4.202): <div class="fx-questionnaire" data-fx-questionnaire> <form class="fx-questionnaire__form">
//   <fieldset class="fx-questionnaire__step" [data-optional]> <legend class="fx-questionnaire__q"> … <label class="fx-questionnaire__option">
//   <input type="radio|checkbox" name value> <span class="fx-questionnaire__key">1</span> <span class="fx-questionnaire__label"> … [data-other + input.fx-questionnaire__other]
//   </fieldset> … <div class="fx-questionnaire__actions"> [data-q="skip|back|next"] </div> </form> <dl class="fx-questionnaire__summary" hidden></dl> </div>
// Savollar bittadan: «Keyingi» javob boʻlmaguncha oʻchiq (data-optional boʻlmasa), 1–9 raqam tugmalari variantni tanlaydi/almashtiradi,
// Enter — keyingi, «Boshqa» tanlansa matn maydoniga fokus. Oxirida javoblar xulosasi. Hodisa: «fx-questionnaire-submit» (detail {answers}).
function questionnaire(root) {
  const form = root.querySelector('.fx-questionnaire__form'), steps = [...root.querySelectorAll('.fx-questionnaire__step')];
  if (!form || !steps.length) return;
  const btn = k => root.querySelector(`[data-q="${k}"]`), next = btn('next'), back = btn('back'), skip = btn('skip');
  const prog = root.querySelector('.fx-questionnaire__progress'), summary = root.querySelector('.fx-questionnaire__summary');
  let bar = root.querySelector('.fx-questionnaire__bar');
  if (!bar && steps.length > 1) { bar = document.createElement('div'); bar.className = 'fx-questionnaire__bar'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = steps.map(() => '<i></i>').join(''); form.before(bar); }
  const skipped = new Set(); let cur = 0;
  const inputs = s => [...s.querySelectorAll('.fx-questionnaire__option > input:is([type="radio"], [type="checkbox"])')];
  const answered = s => inputs(s).some(i => i.checked && (!i.closest('[data-other]') || i.closest('[data-other]').querySelector('.fx-questionnaire__other')?.value.trim()));
  const valueOf = s => inputs(s).filter(i => i.checked).map(i => { const o = i.closest('[data-other]'); return o ? (o.querySelector('.fx-questionnaire__other')?.value.trim() || '') : (i.closest('label').querySelector('.fx-questionnaire__label')?.textContent.trim() || i.value); }).filter(Boolean);
  const sync = () => {
    const s = steps[cur];
    if (next) { next.disabled = !answered(s) && !s.hasAttribute('data-optional'); next.textContent = cur === steps.length - 1 ? (next.dataset.last || 'Yuboriş') : (next.dataset.label || 'Keyingi'); }
    if (back) back.hidden = cur === 0;
    if (prog) prog.textContent = `${cur + 1} / ${steps.length}`;
    [...(bar?.children || [])].forEach((b, k) => { b.toggleAttribute('data-done', k < cur); b.toggleAttribute('data-current', k === cur); });
  };
  const show = (i, focus = true) => {
    cur = Math.max(0, Math.min(steps.length - 1, i));
    steps.forEach((s, k) => { s.hidden = k !== cur; });
    sync();
    if (focus) { const s = steps[cur], f = inputs(s).find(x => x.checked) || inputs(s)[0]; f?.focus(); }
  };
  const finish = () => {
    const answers = {};
    for (const s of steps) { const name = inputs(s)[0]?.name || ''; const v = skipped.has(s) ? null : valueOf(s); answers[name] = v && (inputs(s)[0]?.type === 'checkbox' ? v : v[0] ?? null); }
    if (summary) {
      summary.innerHTML = '';
      for (const s of steps) {
        const dt = document.createElement('dt'), dd = document.createElement('dd'), v = skipped.has(s) ? null : valueOf(s);
        dt.textContent = s.querySelector('.fx-questionnaire__q')?.textContent.trim() || '';
        dd.textContent = v && v.length ? v.join(', ') : 'Ötkazib yuborildi'; if (!v || !v.length) dd.dataset.skipped = '';
        summary.append(dt, dd);
      }
      summary.hidden = false; summary.setAttribute('tabindex', '-1');
    }
    root.dataset.state = 'done'; if (prog) prog.textContent = 'Javoblar yuborildi';
    [...(bar?.children || [])].forEach(b => { b.setAttribute('data-done', ''); b.removeAttribute('data-current'); });
    root.dispatchEvent(new CustomEvent('fx-questionnaire-submit', { bubbles: true, detail: { answers } }));
    summary?.focus();
  };
  const go = () => { if (next?.disabled) return; skipped.delete(steps[cur]); cur === steps.length - 1 ? finish() : show(cur + 1); };
  form.addEventListener('submit', e => { e.preventDefault(); go(); });
  next?.addEventListener('click', e => { e.preventDefault(); go(); });
  back?.addEventListener('click', () => show(cur - 1));
  skip?.addEventListener('click', () => { skipped.add(steps[cur]); cur === steps.length - 1 ? finish() : show(cur + 1); });
  form.addEventListener('change', e => { const o = e.target.closest('[data-other]'); if (o && e.target.checked && e.target.matches('.fx-questionnaire__option > input:is([type="radio"], [type="checkbox"])')) o.querySelector('.fx-questionnaire__other')?.focus(); sync(); });
  form.addEventListener('input', e => { if (e.target.matches('.fx-questionnaire__other')) { const i = e.target.closest('label').querySelector(':scope > input:is([type="radio"], [type="checkbox"])'); if (i && !i.checked) i.checked = true; sync(); } });
  // 1–9: joriy savolda shu raqamli variant (matn maydonida yozilayotganda emas)
  root.addEventListener('keydown', e => {
    if (e.target.matches('input[type="text"], input:not([type]), textarea') || e.ctrlKey || e.metaKey || e.altKey) { if (e.key === 'Enter' && e.target.matches('.fx-questionnaire__other')) { e.preventDefault(); go(); } return; }
    const n = /^[1-9]$/.test(e.key) ? +e.key : 0; if (!n || root.dataset.state === 'done') return;
    const i = inputs(steps[cur])[n - 1]; if (!i) return;
    e.preventDefault(); i.checked = i.type === 'checkbox' ? !i.checked : true; i.focus(); i.dispatchEvent(new Event('change', { bubbles: true }));
  });
  show(0, false);
}

// Tez chiqish (4-toʻlqin 4.165, GOV.UK «Exit this page»). Ulanish: <div class="fx-quickexit" data-fx-quickexit> ichida
// <a class="fx-quickexit__btn" href="https://neytral-sayt">. Manzil — data-url yoki tugma href. Faollashtirish: tugmani bosish yoki Shift'ni
// 5 soniya ichida ketma-ket 3 marta bosish (orada boshqa tugma bosilsa — hisob yangidan; katta harf yozish chiqarib yubormaydi).
// Chiqishda: bekor qilinadigan «fx-quickexit» hodisasi (detail.url) → sahifa darhol parda bilan yopiladi → location.replace(url)
// («Orqaga» tugmasi bu sahifaga qaytarmaydi). Shift hisobi ekran oʻquvchiga role=status orqali aytiladi.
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
function quickexit(root) {
  const btn = root.querySelector('.fx-quickexit__btn');
  const url = () => root.dataset.url || btn?.getAttribute('href') || 'https://www.google.com';
  let dots = root.querySelector('.fx-quickexit__dots'), status = root.querySelector('.fx-quickexit__status');
  if (!dots) { dots = document.createElement('span'); dots.className = 'fx-quickexit__dots'; dots.setAttribute('aria-hidden', 'true'); dots.innerHTML = '<i></i><i></i><i></i>'; (root.querySelector('.fx-quickexit__hint') || root).append(dots); }
  if (!status) { status = document.createElement('span'); status.className = 'fx-quickexit__status'; status.setAttribute('role', 'status'); root.append(status); }
  let n = 0, timer = 0;
  const paint = () => { [...dots.children].forEach((d, i) => d.toggleAttribute('data-on', i < n)); };
  const reset = () => { n = 0; clearTimeout(timer); paint(); };
  const exit = () => {
    const ev = new CustomEvent('fx-quickexit', { bubbles: true, cancelable: true, detail: { url: url() } });
    if (!root.dispatchEvent(ev)) { reset(); return; }
    const o = document.createElement('div'); o.className = 'fx-quickexit__overlay'; o.textContent = 'Sahifadan çiqilmoqda…';
    document.body.append(o); document.title = 'Yuklanmoqda';
    location.replace(url());
  };
  btn?.addEventListener('click', e => { e.preventDefault(); exit(); });
  fxUlanLib.tingla(root, document, 'keydown', e => {
    if (!root.isConnected) return;
    if (e.key !== 'Shift') { if (n) reset(); return; }
    if (e.repeat) return;
    n++; paint(); clearTimeout(timer);
    if (n >= 3) { status.textContent = 'Sahifadan çiqilmoqda'; n = 0; exit(); return; }
    status.textContent = `Shift ${n} marta bosildi — çiqiş uçun yana ${3 - n} marta`;
    timer = setTimeout(() => { reset(); status.textContent = 'Tez çiqiş bekor qilindi'; }, 5000);
  });
  root.fxQuickexit = { exit };
}

// Aylanuvçi iqtibos (Manbaa «Şior kartasi» naqşi otaga, Tojir 31.10 — ikkinçi loyiha so'radi):
// <figure class="fx-quote" data-variant="aside" data-fx-quote="tamoyil" [data-interval="12"] [data-order="seq"]>
//   <p class="fx-quote__nom">Tamoyilimiz</p> <blockquote>…</blockquote> <figcaption>…</figcaption>
//   <template data-quote-variants><div data-quote-item><blockquote>…</blockquote><figcaption>…</figcaption></div> …</template>
//   [<button data-quote-next>Keyingisi</button>] </figure>
// Server bittasini çizadi (CLS yöq), xulq darhol navbatdagisini qöyadi: aralaştirilgan navbat localStorage'da (fx-quote:<kalit>) —
// har oçilişda keyingisi, hammasi körilgaç qaytadan. data-interval (soniya, kamida 4) — joyida almaşadi, progress çizig'i bilan;
// fokusda, ekrandan çiqqanda, tab yaşirin bölsa va prefers-reduced-motion'da töxtaydi; [data-quote-pause] — pauza (WCAG 2.2.2).
// Matn faqat sahifadagi <template>dan klonlanadi — tarmoqdan yoki satrdan HTML olinmaydi. Hodisa: fx-quote-change (detail { index }).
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
function quote(root) {
  const tpl = root.querySelector('template[data-quote-variants]');
  const items = tpl ? [...tpl.content.querySelectorAll('[data-quote-item]')] : [];
  if (items.length < 2) return;
  const key = `fx-quote:${root.dataset.fxQuote || 'q'}`, n = items.length;
  const navbat = () => {
    let q = [];
    try { q = JSON.parse(localStorage.getItem(key) || '[]'); } catch { q = []; }
    if (!Array.isArray(q) || !q.length || q.some(i => !Number.isInteger(i) || i < 0 || i >= n)) {
      q = items.map((_, i) => i);
      if (root.dataset.order !== 'seq') for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
    }
    const i = q.shift();
    try { localStorage.setItem(key, JSON.stringify(q)); } catch { /* saqlab bölmadi — mayli */ }
    return i;
  };
  let joriy = -1;
  const qoy = i => {
    const src = items[i]; if (!src) return;
    const bq = src.querySelector('blockquote'), fc = src.querySelector('figcaption');
    const eskiBq = root.querySelector(':scope > blockquote'), eskiFc = root.querySelector(':scope > figcaption:not(.fx-quote__nom)');
    if (bq && eskiBq) eskiBq.replaceWith(bq.cloneNode(true));
    if (fc && eskiFc) eskiFc.replaceWith(fc.cloneNode(true));
    else if (fc && !eskiFc) root.querySelector(':scope > blockquote')?.after(fc.cloneNode(true));
    else if (!fc && eskiFc) eskiFc.remove();
    joriy = i;
    root.dispatchEvent(new CustomEvent('fx-quote-change', { bubbles: true, detail: { index: i } }));
  };
  qoy(navbat());
  const tinch = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // avto almaşiş (Ustoz 31.10: RedFox «Oldin va keyin» kabi): interval kamida 4 s (4,5 s ham bo'ladi), progress çizig'i (--_quote-dur),
  // pauza tugmasi [data-quote-pause] (WCAG 2.2.2), ekrandan çiqsa yoki tab yaşirin bölsa — töxtaydi; siçqonça ustida töxtamaydi, fokusda — töxtaydi
  const sek = Math.max(4, Number(root.dataset.interval) || 0), avto = !!root.dataset.interval && !tinch;
  const pauzaBtn = root.querySelector('[data-quote-pause]');
  let soat = null, toxta = false, pauza = false, fokus = false, korinadi = true;
  root.style.setProperty('--_quote-dur', `${sek * 1000}ms`);
  const chiziq = () => { root.removeAttribute('data-yuryapti'); void root.offsetWidth; if (avto && !toxta && !pauza) root.setAttribute('data-yuryapti', ''); };
  const keyingi = () => new Promise(res => {
    if (tinch) { qoy(navbat()); return res(); }
    root.dataset.state = 'out';
    setTimeout(() => { qoy(navbat()); delete root.dataset.state; res(); }, 200);
  });
  const ishga = () => {
    clearTimeout(soat); soat = null;
    const yur = avto && !toxta && !pauza && !fokus && korinadi && !document.hidden;
    root.toggleAttribute('data-toxtagan', !yur && avto);
    if (yur) soat = setTimeout(() => { keyingi(); chiziq(); ishga(); }, sek * 1000);
  };
  root.addEventListener('focusin', () => { fokus = true; ishga(); });
  root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) { fokus = false; chiziq(); ishga(); } });
  fxUlanLib.tingla(root, document, 'visibilitychange', () => { if (!document.hidden) chiziq(); ishga(); });
  if (typeof IntersectionObserver === 'function') new IntersectionObserver(([e]) => { korinadi = e.isIntersecting; if (korinadi) chiziq(); ishga(); }, { threshold: 0.3 }).observe(root);
  if (pauzaBtn) {
    pauzaBtn.hidden = !avto;
    pauzaBtn.addEventListener('click', () => {
      pauza = !pauza; pauzaBtn.setAttribute('aria-pressed', String(pauza));
      pauzaBtn.setAttribute('aria-label', pauza ? 'Avtomatik almaşişni davom ettiriş' : "Avtomatik almaşişni töxtatiş");
      chiziq(); ishga();
    });
  }
  // eski usul: «Keyingisi» — bosilsa avto almaşiş butunlay töxtaydi
  root.querySelector('[data-quote-next]')?.addEventListener('click', () => { toxta = true; chiziq(); ishga(); keyingi(); });
  chiziq(); ishga();
  root.fxQuote = { get index() { return joriy; } };
}

// Rels telefonda — «Yana» (Fox OS 21.10: 7 band 390 px'ga sigʻmay, CRM ekrandan chiqib ketardi).
// <nav class="fx-rail" data-fx-rail data-max="5"> — tor ekranda (≤ 840 px, pastki panel) koʻpi bilan data-max ta band koʻrinadi:
// boshidagi bandlar + data-pin bandlar (doim koʻrinadi, oʻz joyida — masalan oxirgi CRM) + «Yana». Qolganlari «Yana» varagʻida (popover).
// Joriy sahifa varaqdagi bandda boʻlsa — «Yana» tanlangan koʻrinadi. Keng ekranda hech narsa oʻzgarmaydi. JS boʻlmasa — panel yonga suriladi.
// data-more-label — tugma yozuvi (standart «Yana»).
const DOTS = '<svg viewBox="0 0 256 256" aria-hidden="true"><circle cx="60" cy="128" r="16"/><circle cx="128" cy="128" r="16"/><circle cx="196" cy="128" r="16"/></svg>';
let n = 0;
function rail(root) {
  // foydalanuvchi pinlari (.fx-rail__pins, Ustoz 21.10) — asosiy bandlar emas: telefonda «Yana» varagʻining «Pinlar» qismida
  const items = [...root.querySelectorAll('.fx-rail__item')].filter(i => !i.closest('.fx-rail__sheet, .fx-rail__foot, .fx-rail__pins'));
  const pinsBox = root.querySelector('.fx-rail__pins');
  const max = Math.max(3, Number(root.dataset.max) || 5);
  if (items.length <= max && !pinsBox) return;
  const pinned = items.filter(i => i.hasAttribute('data-pin'));
  const keep = new Set(items.length > max - (pinsBox ? 1 : 0) ? [...items.filter(i => !i.hasAttribute('data-pin')).slice(0, Math.max(1, max - 1 - pinned.length)), ...pinned] : items);
  const over = items.filter(i => !keep.has(i));

  const id = `${root.id || 'fx-rail'}-yana-${++n}`;
  const more = document.createElement('button');
  more.type = 'button'; more.className = 'fx-rail__item fx-rail__more'; more.hidden = true;
  more.setAttribute('popovertarget', id); more.setAttribute('aria-haspopup', 'menu');
  more.innerHTML = `<span class="fx-rail__icon">${DOTS}${DOTS}</span><span class="fx-rail__label">${root.dataset.moreLabel || 'Yana'}</span>`;
  // «Yana» — oxirgi koʻrinadigan erkin banddan keyin (pin qilingan bandlar oʻz joyida, masalan oxirida qoladi)
  const lastFree = items.filter(i => keep.has(i) && !i.hasAttribute('data-pin')).at(-1) || items.at(-1);
  lastFree.after(more);

  const sheet = document.createElement('div');
  sheet.className = 'fx-rail__sheet'; sheet.id = id; sheet.setAttribute('popover', '');
  sheet.setAttribute('aria-label', root.dataset.moreLabel || 'Yana');
  for (const i of over) { const c = i.cloneNode(true); c.removeAttribute('id'); c.removeAttribute('data-tip'); sheet.append(c); }
  // pinlar — varaq ochilganda joriy holatdan (ilova relsni qayta chizsa ham yangisi chiqadi)
  const pinsK = document.createElement('p'); pinsK.className = 'fx-rail__sheet-k'; pinsK.textContent = 'Pinlar';
  const pinSlot = document.createElement('div'); pinSlot.className = 'fx-rail__sheet-pins';
  if (pinsBox) sheet.append(pinsK, pinSlot);
  const pinItems = () => [...(root.querySelector('.fx-rail__pins')?.querySelectorAll(':scope > .fx-rail__item') || [])];
  const fillPins = () => { const l = pinItems(); pinsK.hidden = pinSlot.hidden = !l.length; pinSlot.replaceChildren(...l.map(i => { const c = i.cloneNode(true); c.removeAttribute('id'); c.removeAttribute('draggable'); return c; })); };
  sheet.addEventListener('toggle', e => { if (e.newState === 'open') fillPins(); });
  fillPins();
  sheet.addEventListener('click', e => { if (e.target.closest('.fx-rail__item')) sheet.hidePopover?.(); });
  root.append(sheet);

  const mq = matchMedia('(max-width: 839.98px)');
  const apply = () => {
    const on = mq.matches;
    for (const i of over) i.hidden = on;
    more.hidden = !on || (!over.length && !pinItems().length);
    if (on && over.some(i => i.hasAttribute('aria-current'))) more.setAttribute('aria-current', 'true'); else more.removeAttribute('aria-current');
    if (!on && sheet.matches(':popover-open')) sheet.hidePopover();
  };
  mq.addEventListener('change', apply);
  apply();
}

// Rels pinlari (data-fx-railpins, .fx-rail__pins; Ustoz 21.10): sudrab tartiblash (HTML drag & drop) va Alt + ↑/↓;
// har oʻzgarishda «fx-railpins-order» hodisasi (detail.hrefs — yangi tartib) — ilova saqlaydi (FoxOS: serverda, har a'zoniki).
function railpins(root) {
  const items = () => [...root.querySelectorAll(':scope > .fx-rail__item')];
  const emit = () => root.dispatchEvent(new CustomEvent('fx-railpins-order', { bubbles: true, detail: { hrefs: items().map(a => a.getAttribute('href')) } }));
  for (const a of items()) { a.draggable = true; if (!a.title) a.title = a.querySelector('.fx-rail__label')?.textContent.trim() || ''; }
  let drag = null;
  root.addEventListener('dragstart', e => { drag = e.target.closest('.fx-rail__item'); if (!drag) return; drag.setAttribute('data-dragging', ''); e.dataTransfer.effectAllowed = 'move'; });
  root.addEventListener('dragover', e => { if (!drag) return; e.preventDefault(); const t = e.target.closest('.fx-rail__item'); for (const x of items()) x.toggleAttribute('data-drop-before', x === t && t !== drag); });
  root.addEventListener('drop', e => { if (!drag) return; e.preventDefault(); const t = e.target.closest('.fx-rail__item'); if (t && t !== drag) root.insertBefore(drag, t); else if (!t) root.append(drag); emit(); });
  root.addEventListener('dragend', () => { drag?.removeAttribute('data-dragging'); for (const x of items()) x.removeAttribute('data-drop-before'); drag = null; });
  root.addEventListener('keydown', e => {
    const a = e.target.closest('.fx-rail__item'); if (!a || !e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault(); const sib = e.key === 'ArrowUp' ? a.previousElementSibling : a.nextElementSibling?.nextElementSibling;
    if (e.key === 'ArrowUp' && !sib) return; root.insertBefore(a, sib || null); a.focus(); emit();
  });
}

// Reyting: role="slider" (o'zgaruvchan) yoki role="img" (data-readonly). Bosish (yarim qadam — data-step="0.5": yulduzning chap yarmi),
// ← → ↑ ↓ qadam, Home 0, End maksimum. Ulanish: <div class="fx-rating" data-fx-rating data-max="5" data-value="3.5" aria-label="Baho"><span class="fx-rating__stars"></span><span class="fx-rating__fill"></span></div>.
// Forma: <fieldset class="fx-rating-field"><legend>…</legend><div class="fx-rating-field__radios">radio 0–5</div><div class="fx-rating" data-fx-rating data-clearable></div></fieldset>.
// Yurak va emoji (4.108): data-shape="heart" — yurak shakli; data-shape="emoji" — 5 ta yuz (1 — juda yomon … 5 — ajoyib), bittasi tanlanadi;
// aria-valuetext «4 / 5 — Yaxshi», yonidagi [data-fx-rating-word="<id>"] ga ham shu soʻz yoziladi.
const FXR_MOOD = ['Juda yomon', 'Yomon', 'Örtaça', 'Yaxşi', 'Ajoyib'];
function rating(root) {
  const emoji = root.dataset.shape === 'emoji';
  const max = emoji ? 5 : +root.dataset.max || 5, step = emoji ? 1 : +root.dataset.step || 1, ro = root.hasAttribute('data-readonly');
  root.style.setProperty('--_n', max);
  const faces = emoji ? (root.querySelector('.fx-rating__face') ? [...root.querySelectorAll('.fx-rating__face')] : FXR_MOOD.map((t, i) => { const f = document.createElement('span'); f.className = 'fx-rating__face'; f.dataset.v = i + 1; f.setAttribute('aria-hidden', 'true'); root.append(f); return f; })) : [];
  const wordEl = root.id ? document.querySelector(`[data-fx-rating-word="${root.id}"]`) : null;
  const word = v => `${String(v).replace('.', ',')} / ${max}` + (emoji && v ? ` — ${FXR_MOOD[v - 1]}` : '');
  const hoverFace = v => faces.forEach(f => f.toggleAttribute('data-hover', +f.dataset.v === v));
  // forma maydoni (Fox RX 30.10, portfolio bahosi): <fieldset class="fx-rating-field"> içida radiolar (JS'siz körinadi) + fx-rating;
  // JS bilan yulduzlar körinadi, tanlov mos radioga yoziladi (forma bitta name bilan yuboradi), 0 — baho yöq
  const maydon = root.closest('.fx-rating-field'); if (maydon) maydon.dataset.js = '';
  const radio = v => { if (!maydon) return; for (const r of maydon.querySelectorAll('input[type="radio"]')) r.checked = +r.value === v; };
  const set = (v, fire) => {
    v = Math.min(max, Math.max(0, Math.round(v / step) * step)); root.dataset.value = v; radio(v); root.style.setProperty('--fx-rating-value', v / max);
    faces.forEach(f => f.toggleAttribute('data-on', +f.dataset.v === v)); if (wordEl) wordEl.textContent = emoji ? (v ? FXR_MOOD[v - 1] : 'Baho berilmagan') : word(v);
    if (ro) root.setAttribute('aria-label', `${root.dataset.label || root.getAttribute('aria-label')?.split(':')[0] || 'Baho'}: ${word(v)}`); else { root.setAttribute('aria-valuenow', v); root.setAttribute('aria-valuetext', word(v)); }
    if (fire) root.dispatchEvent(new CustomEvent('fx-rating-change', { bubbles: true, detail: { value: v } }));
  };
  if (!root.dataset.label && root.getAttribute('aria-label')) root.dataset.label = root.getAttribute('aria-label').split(':')[0];
  if (ro) { root.setAttribute('role', 'img'); set(+root.dataset.value || 0); return; }
  root.setAttribute('role', 'slider'); root.tabIndex = 0; root.setAttribute('aria-valuemin', 0); root.setAttribute('aria-valuemax', max);
  const at = e => { const r = root.getBoundingClientRect(), x = Math.min(Math.max(e.clientX - r.left, 0), r.width); return Math.max(step, Math.ceil((x / r.width) * max / step) * step); };
  root.addEventListener('click', e => { const v = at(e); set(v === +root.dataset.value && root.hasAttribute('data-clearable') ? 0 : v, true); });
  root.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { root.toggleAttribute('data-hover', true); root.style.setProperty('--fx-rating-value', at(e) / max); hoverFace(at(e)); } });
  root.addEventListener('pointerleave', () => { root.removeAttribute('data-hover'); root.style.setProperty('--fx-rating-value', (+root.dataset.value || 0) / max); hoverFace(0); });
  root.addEventListener('keydown', e => {
    const v = +root.dataset.value || 0, d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[e.key];
    if (d) { e.preventDefault(); set(v + d, true); } else if (e.key === 'Home') { e.preventDefault(); set(0, true); } else if (e.key === 'End') { e.preventDefault(); set(max, true); }
  });
  set(+root.dataset.value || 0);
}

// Reaksiyalar paneli: tugma bosilsa aria-pressed almashadi, son ±1. Ulanish: <div class="fx-reactbar" role="group" data-fx-reactbar>
// ichida <button class="fx-reactbar__item" aria-pressed data-label="Yoqdi"><span class="fx-reactbar__emoji"> + <span class="fx-reactbar__count">.
// Hodisa: fx-reactbar-change {value, pressed, count}. aria-label: «Yoqdi, 5 kishi, siz ham bosgansiz».
function reactbar(root) {
  const label = b => { const c = +b.querySelector('.fx-reactbar__count')?.textContent || 0, on = b.getAttribute('aria-pressed') === 'true'; b.setAttribute('aria-label', `${b.dataset.label || b.textContent.trim()}, ${c} kishi${on ? ', siz ham bosgansiz' : ''}`); };
  root.querySelectorAll('.fx-reactbar__item').forEach(label);
  root.addEventListener('click', e => {
    const b = e.target.closest('.fx-reactbar__item'); if (!b || !root.contains(b) || b.disabled) return;
    const on = b.getAttribute('aria-pressed') !== 'true', cEl = b.querySelector('.fx-reactbar__count'), c = Math.max(0, (+cEl?.textContent || 0) + (on ? 1 : -1));
    b.setAttribute('aria-pressed', String(on)); if (cEl) cEl.textContent = c; label(b);
    root.dispatchEvent(new CustomEvent('fx-reactbar-change', { bubbles: true, detail: { value: b.dataset.value || b.dataset.label, pressed: on, count: c } }));
  });
}

// Fikrlash: data-state "thinking" → "done" ga oʻtganda <details> yopiladi va sarlavhadagi shimmer toʻxtaydi; foydalanuvchi oʻzi
// ochib/yopgan boʻlsa — tegilmaydi. Ulanish: <details class="fx-reasoning" data-fx-reasoning data-state="thinking" open>
// <summary> … <span class="fx-reasoning__label fx-shimmer-text">…</span></summary>.
function reasoning(root) {
  const label = root.querySelector('.fx-reasoning__label');
  let touched = false, auto = false, prev = root.dataset.state;
  root.addEventListener('toggle', () => { if (!auto) touched = true; auto = false; });
  const sync = () => {
    const thinking = root.dataset.state === 'thinking', changed = prev !== root.dataset.state;
    prev = root.dataset.state;
    label?.classList.toggle('fx-shimmer-text', thinking);
    if (!changed) return;
    if (!thinking && !touched && root.open) { auto = true; root.open = false; }
    if (thinking && !root.open) { auto = true; root.open = true; }
  };
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-state'] });
  sync();
}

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
function reltime(root) {
  const d = new Date(root.getAttribute('datetime')); if (isNaN(d) || FXR_SET.has(root)) return;
  if (root.hasAttribute('data-card')) fxrCard(root, d);
  if (!root.title && !root.hasAttribute('data-card')) root.title = `${d.getDate()} ${FXD_MONTHS[d.getMonth()].toLowerCase()} ${d.getFullYear()}, ${fxdPad(d.getHours())}:${fxdPad(d.getMinutes())}`;
  FXR_SET.add(root); fxrPaint(root, new Date());
  if (!fxrTimer && typeof setInterval === 'function') {
    fxrTimer = setInterval(() => { if (!document.hidden) fxrTick(); }, 30000); // swap-ok: bitta umumiy taymer
    document.addEventListener('visibilitychange', () => { if (!document.hidden) fxrTick(); }); // swap-ok: fxrTimer bilan bir marta, uzilgan element tick'da setdan oçadi
  }
}

// «Raqamni köriş» (marketplace, Tojir 31.10): raqam sahifada yozilmaydi — bosilganda serverdan olinadi (lid hisobi, spam himoyasi).
// Ulaniş: <div class="fx-reveal" data-fx-reveal data-src="/api/dokon/12/raqam"> <button class="fx-btn" data-reveal-btn>…Raqamni köriş</button> </div>
// Server javobi — JSON { tel: "+998 90 123 45 67", telegram?: "username" }. Faqat öz origin (yönaltiriş ham), 10 soniya kutiladi,
// usul — data-method (standart POST: bosiş — lid, keşlanmaydi). Sörovdan oldin «fx-reveal-request» (bekor qilsa böladi — CSRF sarlavhasi
// detail.headers ga qöşiladi), muvaffaqiyatda «fx-reveal-open» (detail { tel, telegram }). Raqam — tel: havola, Telegram — t.me havola.
const TEL = /^\+?[0-9][0-9 ()-]{4,22}$/, TG = /^[A-Za-z][A-Za-z0-9_]{4,31}$/;
function reveal(root) {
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

// Boy matn tahrirlagichi: `.fx-richtext__bar` tugmalari `data-cmd` (bold · italic · underline · strikeThrough · insertUnorderedList · insertOrderedList · formatBlock + data-value · link),
// maydon `.fx-richtext__body[contenteditable]`. Holat aria-pressed; fokus maydonda qoladi. Panelga ←→ yurish uchun bar'ga data-fx-toolbar qoʻshing.
// Oddiy execCommand (barcha brauzerlarda mavjud, kichik); joylashtirish — faqat oddiy matn. Hodisa `fx-richtext-change` (detail.html, detail.text); `input[type=hidden]` boʻlsa HTML shunga yoziladi.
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
function richtext(root) {
  const body = root.querySelector('.fx-richtext__body'), bar = root.querySelector('.fx-richtext__bar'); if (!body || !bar) return;
  const hid = root.querySelector('input[type="hidden"]'), count = root.querySelector('[data-count]');
  body.contentEditable = 'true'; body.setAttribute('role', 'textbox'); body.setAttribute('aria-multiline', 'true');
  if (!body.hasAttribute('aria-label') && !body.hasAttribute('aria-labelledby')) body.setAttribute('aria-label', 'Matn');
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch { /* eski brauzer */ }
  const STATE = ['bold', 'italic', 'underline', 'strikeThrough', 'insertUnorderedList', 'insertOrderedList'];
  const inBody = () => { const s = getSelection(); return s && s.rangeCount && body.contains(s.anchorNode); };
  const anchor = () => { const n = getSelection()?.anchorNode; return (n?.nodeType === 1 ? n : n?.parentElement)?.closest('a'); };
  const block = () => { const n = getSelection()?.anchorNode; return (n?.nodeType === 1 ? n : n?.parentElement)?.closest('h2,p,li,div'); };
  const sync = () => {
    if (inBody()) for (const b of bar.querySelectorAll('[data-cmd]')) {
      const c = b.dataset.cmd; let on = false;
      try { on = c === 'link' ? !!anchor() : c === 'formatBlock' ? block()?.tagName.toLowerCase() === b.dataset.value : STATE.includes(c) && document.queryCommandState(c); } catch { /* */ }
      b.setAttribute('aria-pressed', String(on));
    }
  };
  const changed = () => {
    if (hid) hid.value = body.innerHTML; if (count) count.textContent = String(body.innerText.trim().length);
    root.dispatchEvent(new CustomEvent('fx-richtext-change', { bubbles: true, detail: { html: body.innerHTML, text: body.innerText } }));
  };
  for (const b of bar.querySelectorAll('[data-cmd]')) { if (!b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', 'false'); b.type = 'button'; }
  bar.addEventListener('mousedown', e => { if (e.target.closest('[data-cmd]')) e.preventDefault(); });
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-cmd]'); if (!b) return;
    const c = b.dataset.cmd; if (!inBody()) body.focus();
    if (c === 'link') {
      const a = anchor();
      if (a) document.execCommand('unlink');
      else { const url = (root.dataset.url ?? prompt('Havola manzili (https://…)', 'https://') ?? '').trim(); if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(url)) document.execCommand('createLink', false, url); }
    } else if (c === 'formatBlock') document.execCommand('formatBlock', false, block()?.tagName.toLowerCase() === b.dataset.value ? 'p' : b.dataset.value);
    else document.execCommand(c, false, null);
    body.focus(); sync(); changed();
  });
  body.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData?.getData('text/plain') || ''); });
  body.addEventListener('input', () => { sync(); changed(); });
  fxUlanLib.tingla(root, document, 'selectionchange', sync);
  body.addEventListener('keyup', sync); body.addEventListener('mouseup', sync);
  root.fxRich = { html: () => body.innerHTML, set: h => { body.innerHTML = h; changed(); } };
  changed();
}

// Ripple (4.27): bosilgan nuqtadan toʻlqin. <button class="fx-btn" data-fx-ripple> — faqat expressive harakat rejimida
// (eng yaqin [data-fx-motion] = "expressive"), data-fx-ripple="always" boʻlsa calm/none'dan tashqari hamma rejimda.
// Sichqoncha/barmoq — bosilgan nuqtadan; Enter/Space — markazdan. Qoʻyib yuborilgach toʻlqin soʻnadi va oʻchiriladi.
// prefers-reduced-motion yoki data-fx-motion="none"/"calm" — hech narsa qilmaydi.
function ripple(root) {
  const allowed = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || root.matches(':disabled, [aria-disabled="true"]')) return false;
    const mode = root.closest('[data-fx-motion]')?.dataset.fxMotion || 'standard';
    if (mode === 'none' || mode === 'calm') return false;
    return mode === 'expressive' || root.dataset.fxRipple === 'always';
  };
  const spawn = (x, y) => {
    const r = root.getBoundingClientRect();
    const px = x ?? r.width / 2, py = y ?? r.height / 2;
    const d = 2 * Math.hypot(Math.max(px, r.width - px), Math.max(py, r.height - py));
    const w = document.createElement('span');
    w.className = 'fx-ripple__wave';
    w.setAttribute('aria-hidden', 'true');
    w.style.setProperty('--_x', `${Math.round(px)}px`);
    w.style.setProperty('--_y', `${Math.round(py)}px`);
    w.style.setProperty('--_d', `${Math.round(d)}px`);
    root.append(w);
    return w;
  };
  const release = w => {
    if (!w || w.dataset.out != null) return;
    w.dataset.out = '';
    // soʻnish tugagach oʻchiriladi; animationend kelmasa ham (yashirin tab) — zaxira taymer
    const done = () => w.remove();
    w.addEventListener('animationend', e => { if (e.animationName === 'fx-ripple-fade') done(); });
    setTimeout(done, 900);
  };
  let live = null;
  root.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !allowed()) return;
    const r = root.getBoundingClientRect();
    release(live);
    live = spawn(e.clientX - r.left, e.clientY - r.top);
  });
  for (const t of ['pointerup', 'pointerleave', 'pointercancel']) root.addEventListener(t, () => { release(live); live = null; });
  root.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && allowed()) release(spawn());
  });
}

// Saqlanmagan oʻzgarishlar qoʻriqchisi (4.113): <form data-fx-savebar> … <div class="fx-savebar" role="region" aria-label="Saqlanmagan oʻzgarishlar">
//   <span class="fx-savebar__text">Saqlanmagan oʻzgarishlar <span class="fx-savebar__count" data-savebar-count></span></span>
//   <div class="fx-savebar__actions"><button type="reset">Bekor qilish</button><button type="submit">Saqlash</button></div> </div> </form>
// Boshlangʻich qiymatlar eslab qolinadi; oʻzgargan maydon .fx-field (yoki .fx-settings__row) ga data-changed, formaga data-dirty, panelga data-open.
// Qiymat qaytsa — belgi oʻzi yoʻqoladi. «Bekor qilish» (type=reset) hammasini qaytaradi. Ctrl/⌘+S — saqlash. Sahifadan ketishda (beforeunload) ogohlantirish.
// Saqlash AJAX bilan boʻlsa: submit'da e.preventDefault(), muvaffaqiyatdan keyin form.fxSaved() — yangi qiymatlar «boshlangʻich» boʻladi.
// Fayl tanlash (input type=file) ham oʻzgarish (Fox RX 21.10: faqat rasm yuklanganda Saqlash chiqmas edi).
// Hodisa: «fx-dirty-change» (detail {dirty, count}).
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
function savebar(root) {
  const form = root.matches('form') ? root : root.querySelector('form'); if (!form || form.fxSaved) return;
  const bar = root.querySelector('.fx-savebar'), count = root.querySelector('[data-savebar-count]'), txt = bar?.querySelector('.fx-savebar__text');
  const txt0 = txt?.firstChild?.nodeType === 3 ? txt.firstChild.textContent : null;
  const ctrls = () => [...form.elements].filter(el => el.name || el.id).filter(el => !['submit', 'reset', 'button'].includes(el.type) && !bar?.contains(el));
  const read = el => el.type === 'file' ? [...el.files].map(f => f.name).join('\u0001') : el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.tagName === 'SELECT' && el.multiple ? [...el.selectedOptions].map(o => o.value).join('\u0001') : el.value;
  let base = new Map(); let dirty = false;
  const snap = () => { base = new Map(ctrls().map(el => [el, read(el)])); };
  const holder = el => el.closest('.fx-field, .fx-settings__row, .fx-check, .fx-choice') || el;
  const check = () => {
    const changed = ctrls().filter(el => base.has(el) ? base.get(el) !== read(el) : !!read(el));
    // Radio guruhi bitta oʻzgarish deb sanaladi
    const groups = new Set(changed.map(el => el.type === 'radio' ? 'r:' + el.name : el));
    for (const el of ctrls()) holder(el).toggleAttribute('data-changed', false);
    for (const el of changed) holder(el).toggleAttribute('data-changed', true);
    const was = dirty; dirty = groups.size > 0;
    form.toggleAttribute('data-dirty', dirty);
    if (bar) { bar.toggleAttribute('data-open', dirty || bar.dataset.state === 'saved'); if (dirty) delete bar.dataset.state; }
    if (count) count.textContent = dirty ? `· ${groups.size} ta` : '';
    if (txt0 != null && dirty) txt.firstChild.textContent = txt0;
    if (was !== dirty || dirty) form.dispatchEvent(new CustomEvent('fx-dirty-change', { bubbles: true, detail: { dirty, count: groups.size } }));
  };
  form.addEventListener('input', check); form.addEventListener('change', check);
  form.addEventListener('reset', () => setTimeout(check, 0));
  form.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (dirty) form.requestSubmit(); } });
  fxUlanLib.tingla(root, window, 'beforeunload', e => { if (dirty && form.isConnected) { e.preventDefault(); e.returnValue = ''; } });
  form.fxSaved = () => {
    snap(); dirty = false;
    if (bar && txt0 != null) { bar.dataset.state = 'saved'; txt.firstChild.textContent = 'Saqlandi '; setTimeout(() => { if (bar.dataset.state === 'saved') { delete bar.dataset.state; bar.removeAttribute('data-open'); } }, 1600); }
    check();
  };
  snap(); check();
}

// Aylanuvchi maydon: kontent davom etayotgan chetga data-fade-start / data-fade-end qoʻyadi (CSS shu bilan soʻnish chizadi).
// Ulanish: <div class="fx-scrollarea" data-fx-scrollarea [data-axis="x"] [data-drag]> (balandlik/kenglikni chegaralang). Aylantirsa boʻladigan boʻlsa tabindex=0 qoʻshiladi.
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
function scrollarea(root) {
  const x = root.dataset.axis === 'x';
  const sync = () => {
    const pos = x ? root.scrollLeft : root.scrollTop, size = x ? root.clientWidth : root.clientHeight, total = x ? root.scrollWidth : root.scrollHeight, can = total - size > 1;
    // 4 px chegara: scroll-snap va ichki chekinish (padding) birinchi elementni 1–2 px surib qoʻyadi — chap chet bekorga soʻnmasin (Manbaa topdi, 21.10)
    root.toggleAttribute('data-fade-start', can && pos > 4); root.toggleAttribute('data-fade-end', can && pos + size < total - 4);
    if (can && !root.hasAttribute('tabindex')) root.tabIndex = 0;
  };
  // data-drag (20.10, Manbaa'dan — «hamma joyga rels qoʻyavermasdan»): sichqoncha bilan ushlab surish; chiziq yashirin, chetda soʻnish qoladi.
  // 5 px dan keyin surish boshlanadi, surilgandan keyingi bosish (havola, karta) bekor boʻladi; barmoq va klaviatura — oʻzgarmagan.
  if (root.hasAttribute('data-drag')) {
    let x0 = 0, y0 = 0, s0 = 0, down = false, moved = false;
    root.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = true; moved = false; x0 = e.clientX; y0 = e.clientY; s0 = x ? root.scrollLeft : root.scrollTop; });
    root.addEventListener('pointermove', e => {
      if (!down) return; const d = x ? e.clientX - x0 : e.clientY - y0;
      if (!moved && Math.abs(d) > 5) { moved = true; root.setAttribute('data-dragging', ''); root.setPointerCapture(e.pointerId); }
      if (moved) { if (x) root.scrollLeft = s0 - d; else root.scrollTop = s0 - d; }
    });
    const end = () => { if (!down) return; down = false; setTimeout(() => root.removeAttribute('data-dragging'), 0); };
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
    root.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    root.addEventListener('dragstart', e => e.preventDefault());
  }
  root.addEventListener('scroll', sync, { passive: true });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(sync).observe(root);
  fxUlanLib.tingla(root, window, 'resize', sync); sync();
}

// Yopishqoq scroll hikoyasi (4.39): <section class="fx-scrollstory" data-fx-scrollstory> — .fx-scrollstory__step qadamlari va
// .fx-scrollstory__media ichidagi .fx-scrollstory__panel panellari tartib boʻyicha juftlanadi (yoki step[data-panel] = panel id).
// Koʻrinish markazidagi qadam faol boʻladi (IntersectionObserver, rootMargin bilan markaziy tasma) — scroll hodisasi tinglanmaydi.
// Faol qadamda data-active va aria-current="step"; panel almashganda «fx-scrollstory-change» (detail: {index}) chiqadi.
// Qadamni fokuslab (Tab, ichidagi havola) ham faollashtirsa boʻladi. Panellar bezak boʻlsa aria-hidden, aks holda faol boʻlmaganlari inert.
function scrollstory(root) {
  const steps = [...root.querySelectorAll('.fx-scrollstory__step')];
  const panels = [...root.querySelectorAll('.fx-scrollstory__panel')];
  if (!steps.length) return;
  const panelOf = (s, i) => (s.dataset.panel && root.querySelector(`#${CSS.escape(s.dataset.panel)}`)) || panels[i];
  let cur = -1;
  const activate = i => {
    if (i === cur || i < 0) return;
    cur = i;
    steps.forEach((s, k) => { s.toggleAttribute('data-active', k === i); if (k === i) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); });
    const on = panelOf(steps[i], i);
    for (const p of panels) { p.toggleAttribute('data-active', p === on); p.inert = p !== on; }
    root.dispatchEvent(new CustomEvent('fx-scrollstory-change', { bubbles: true, detail: { index: i } }));
  };
  activate(0);
  root.addEventListener('focusin', e => { const i = steps.findIndex(s => s.contains(e.target)); if (i >= 0) activate(i); });
  if (!('IntersectionObserver' in window)) return;
  const seen = new Set();
  const io = new IntersectionObserver(list => {
    for (const e of list) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }
    // markaziy tasmada bir nechta boʻlsa — eng pastdagisi (yangi kirgani)
    const vis = steps.filter(s => seen.has(s));
    if (vis.length) activate(steps.indexOf(vis[vis.length - 1]));
  }, { rootMargin: '-45% 0px -45% 0px' });
  for (const s of steps) io.observe(s);
}

// Qidiruv (4.111): mobil toʻliq ekran rejimi. Ulanish: <form class="fx-search" role="search" data-mode="fullscreen" data-fx-search>
//   <button class="fx-search__back" type="button" aria-label="Qidiruvni yopish"> … <input class="fx-search__input" aria-controls="panel-id"> </form>
//   <div class="fx-search__panel" id="panel-id" hidden> … oxirgi qidiruvlar / natijalar … </div>
// Maydon fokus olsa ildizga data-open qoʻyiladi va panel ochiladi (tor ekranda CSS uni butun ekranga yoyadi). Esc: matn boʻlsa tozalaydi,
// boʻsh boʻlsa yopadi; «←» yopadi, fokus maydonda qolmaydi; panel va maydondan tashqariga fokus/bosish ham yopadi.
// Hodisa: «fx-search-open» / «fx-search-close». Doira tanlagichi (.fx-search__scopes) — native radio, xulq kerak emas.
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
function search(root) {
  const input = root.querySelector('.fx-search__input'); if (!input) return;
  const panel = document.getElementById(input.getAttribute('aria-controls') || '') || (root.nextElementSibling?.matches('.fx-search__panel') ? root.nextElementSibling : null);
  const back = root.querySelector('.fx-search__back');
  // WU #1402: maydon — oddiy searchbox (type=search). Panel na listbox (↑↓, activedescendant yöq), na dialog (fokus maydonda qoladi) —
  // şuning uçun combobox/dialog rollari ham, searchbox'da ruxsatsiz aria-expanded ham qöyilmaydi; panel bilan bog'— aria-controls (global atribut).
  if (panel) { if (!panel.id) panel.id = 'fxs' + Math.random().toString(36).slice(2, 7); input.setAttribute('aria-controls', panel.id); }
  const isOpen = () => root.hasAttribute('data-open');
  const open = () => { if (isOpen()) return; root.setAttribute('data-open', ''); if (panel) panel.hidden = false; root.dispatchEvent(new CustomEvent('fx-search-open', { bubbles: true })); };
  const close = () => { if (!isOpen()) return; root.removeAttribute('data-open'); if (panel) panel.hidden = true; root.dispatchEvent(new CustomEvent('fx-search-close', { bubbles: true })); };
  input.addEventListener('focus', open);
  input.addEventListener('keydown', e => { if (e.key === 'Escape') { if (input.value) { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); } else { close(); input.blur(); } e.preventDefault(); } });
  back?.addEventListener('click', () => { input.value = ''; close(); input.blur(); });
  // Tashqariga chiqish: fokus maydon ham, panel ham emas joyga oʻtsa
  const inside = el => el && (root.contains(el) || panel?.contains(el));
  root.addEventListener('focusout', e => { if (!inside(e.relatedTarget)) setTimeout(() => { if (!inside(document.activeElement)) close(); }, 0); });
  panel?.addEventListener('focusout', e => { if (!inside(e.relatedTarget)) setTimeout(() => { if (!inside(document.activeElement)) close(); }, 0); });
  panel?.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); input.focus(); } });
  fxUlanLib.tingla(root, document, 'pointerdown', e => { if (isOpen() && !inside(e.target)) close(); });
  if (panel && document.activeElement !== input) panel.hidden = true;
}

// Qidiruv misollari (fx-search__hints, data-fx-searchhint; Fox MB 21.10): ichidagi [data-value] tugma bosilsa — qidiruv maydoni shu matn bilan
// toʻladi, input hodisasi chiqadi, fokus maydonga oʻtadi; data-submit boʻlsa — forma darhol yuboriladi. Maydon: data-for="<id>" yoki
// oldingi qoʻshni .fx-search ichidagi .fx-search__input.
function searchhint(root) {
  const field = () => (root.dataset.for && document.getElementById(root.dataset.for)) || root.previousElementSibling?.querySelector?.('.fx-search__input');
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-value]'); const inp = b && field(); if (!inp) return;
    inp.value = b.dataset.value; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus();
    if (root.hasAttribute('data-submit')) inp.form?.requestSubmit();
  });
}

// Segment — ikki bandli guruh switch kabi (Ustoz 30.11: «sviç'ga öxşab işlaşi kerak edi, ya'ni klik bosganda qayerga bosişidan
// qat'iy nazar 2 tasi örtasida yurişi kerak»): data-fx-segment bilan, faqat 2 ta band va data-multi'siz. Tanlangan bandni yoki
// guruhning böş joyini bosiş — ikkinçi bandni bosiş bilan teng (öşa bandning öz click işlovçisi işlaydi). 3+ bandda — oddiy segment.
// Ulaniş: <div class="fx-segment" role="group" data-fx-segment>…2 ta .fx-segment__item…</div>
function segment(root) {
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

// Sessiya tugashi ogohlantirishi (4.197, GOV.UK «Timeout warning»): <dialog class="fx-dialog fx-sessionwarn" data-fx-sessionwarn
// data-timeout="900" data-warn="120" role="alertdialog" closedby="none"> — sessiya muddati (soniya) va qolganda ogohlantirish chegarasi.
// Ogohlantirishgacha foydalanuvchi faolligi (klaviatura, bosish, scroll) taymerni qayta boshlaydi (data-activity="off" — faqat server
// vaqti). Oynada teskari sanoq (.fx-sessionwarn__time, koʻrinadigan — har soniya; ekran oʻquvchiga — faqat har daqiqada va 20 s qolganda),
// [data-sessionwarn="extend"] «Davom etish» (Esc ham shu) → hodisa «fx-sessionwarn-extend», taymer qayta; [data-sessionwarn="signout"]
// → «fx-sessionwarn-signout» (data-signout-url boʻlsa — oʻsha manzilga). 0 da → «fx-sessionwarn-expired», .fx-sessionwarn__expired koʻrinadi.
// Dasturiy: el.fxSession.reset(), el.fxSession.warn(soniya) — darhol ogohlantirish; [data-sessionwarn-open="id"] tugmasi — namuna uchun.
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
function sessionwarn(root) {
  if (root.fxSession) return;
  const total = +(root.dataset.timeout || 900), warnAt = Math.min(+(root.dataset.warn || 120), total);
  const $ = s => root.querySelector(s), timeEl = $('.fx-sessionwarn__time'), bar = $('.fx-sessionwarn__bar'), expired = $('.fx-sessionwarn__expired'), main = $('.fx-sessionwarn__main');
  let sr = $('.fx-sessionwarn__sr');
  if (!sr) { sr = document.createElement('span'); sr.className = 'fx-sr-only fx-sessionwarn__sr'; sr.setAttribute('aria-live', 'assertive'); root.append(sr); }
  let deadline = 0, idle = 0, tick = 0, warning = false, opener = null;
  const words = s => { const m = Math.floor(s / 60), r = s % 60; return [m && `${m} daqiqa`, (r || !m) && `${r} soniya`].filter(Boolean).join(' '); };
  const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const stop = () => { clearTimeout(idle); clearInterval(tick); };
  const paint = left => {
    if (timeEl) timeEl.textContent = clock(left);
    if (bar) bar.style.setProperty('--fx-sessionwarn-left', `${Math.max(0, left / warnAt) * 100}%`);
    root.dataset.state = left <= 0 ? 'expired' : left <= 30 ? 'urgent' : 'warning';
    if (left > 0 && (left % 60 === 0 || left === 20)) sr.textContent = `Sessiya ${words(left)}dan keyin tugaydi`;
  };
  const expire = () => {
    stop(); paint(0);
    if (main) main.hidden = true; if (expired) { expired.hidden = false; expired.tabIndex = -1; expired.focus(); }
    sr.textContent = 'Sessiya tugadi. Xavfsizlik uçun tizimdan çiqdingiz.';
    root.dispatchEvent(new CustomEvent('fx-sessionwarn-expired', { bubbles: true }));
  };
  const warn = (left = warnAt) => {
    if (!root.isConnected) { stop(); return; } // sahifa almaşgan — uzilgan dialog oçilmaydi (showModal xato beradi)
    stop(); warning = true; deadline = Date.now() + left * 1000;
    if (main) main.hidden = false; if (expired) expired.hidden = true;
    if (!root.open) { opener = document.activeElement; root.showModal?.(); }
    sr.textContent = ''; paint(left);
    tick = fxUlanLib.takror(root, () => { const l = Math.max(0, Math.round((deadline - Date.now()) / 1000)); if (l <= 0) expire(); else paint(l); }, 1000);
  };
  const close = () => { warning = false; if (root.open) root.close(); delete root.dataset.state; if (opener && opener.isConnected) opener.focus(); opener = null; };
  const reset = () => { stop(); warning = false; idle = setTimeout(() => warn(warnAt), (total - warnAt) * 1000); };
  const extend = () => { close(); reset(); sr.textContent = ''; root.dispatchEvent(new CustomEvent('fx-sessionwarn-extend', { bubbles: true })); };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-sessionwarn]'); if (!b) return;
    if (b.dataset.sessionwarn === 'extend') extend();
    else if (b.dataset.sessionwarn === 'signout') {
      stop(); const ev = new CustomEvent('fx-sessionwarn-signout', { bubbles: true, cancelable: true });
      if (root.dispatchEvent(ev) && root.dataset.signoutUrl) location.assign(root.dataset.signoutUrl); else close();
    }
  });
  root.addEventListener('cancel', e => { e.preventDefault(); if (root.dataset.state !== 'expired') extend(); });
  if (root.dataset.activity !== 'off') {
    let last = 0;
    const act = () => { const n = Date.now(); if (warning || n - last < 1000) return; last = n; reset(); };
    for (const t of ['keydown', 'pointerdown', 'scroll']) fxUlanLib.tingla(root, document, t, act, { passive: true, capture: true });
  }
  if (root.id) fxUlanLib.tingla(root, document, 'click', e => { if (e.target.closest(`[data-sessionwarn-open="${root.id}"]`)) warn(warnAt); });
  root.fxSession = { reset, warn, extend };
  reset();
}

// Ulashish: havolani nusxalash (status aria-live), odam roli (Olib tashlash tanlansa qator oʻchadi), umumiy kirish izohi.
// Ulanish: <div class="fx-share" data-fx-share> ichida .fx-share__url (input), .fx-share__copy, .fx-share__status, .fx-share__role (select, option "remove" — olib tashlash),
// .fx-share__access select (option data-hint — izoh matni) va .fx-share__hint. Hodisalar: fx-share-copy, fx-share-role {who, role}, fx-share-access {value}.
function share(root) {
  const url = root.querySelector('.fx-share__url'), copy = root.querySelector('.fx-share__copy'), status = root.querySelector('.fx-share__status');
  if (status) { status.setAttribute('role', 'status'); }
  let t = 0;
  copy?.addEventListener('click', async () => {
    let ok = false;
    try { await Promise.race([navigator.clipboard.writeText(url.value), new Promise((_, no) => setTimeout(no, 600))]); ok = true; } catch { try { url.select(); ok = document.execCommand('copy'); } catch { ok = false; } }
    if (status) { status.textContent = ok ? 'Havola nusxalandi' : 'Nusxalab bölmadi — havolani qölda belgilang'; clearTimeout(t); t = setTimeout(() => { status.textContent = ''; }, 2400); }
    root.dispatchEvent(new CustomEvent('fx-share-copy', { bubbles: true, detail: { ok } }));
  });
  root.addEventListener('change', e => {
    const s = e.target;
    if (s.matches('.fx-share__role')) {
      const li = s.closest('.fx-share__person'), who = li?.dataset.who || li?.querySelector('.fx-share__who b')?.textContent || '';
      if (s.value === 'remove') { const next = li.nextElementSibling?.querySelector('select') || li.previousElementSibling?.querySelector('select') || copy; li.remove(); next?.focus(); }
      root.dispatchEvent(new CustomEvent('fx-share-role', { bubbles: true, detail: { who, role: s.value } }));
    } else if (s.matches('.fx-share__access select, select.fx-share__level')) {
      const h = root.querySelector('.fx-share__hint'), o = s.selectedOptions[0]; if (h && o?.dataset.hint) h.textContent = o.dataset.hint;
      root.dispatchEvent(new CustomEvent('fx-share-access', { bubbles: true, detail: { value: s.value } }));
    }
  });
}

// Varaq: toʻxtash nuqtalari (4.153). <dialog class="fx-sheet" data-side="bottom" data-detents="half full" data-fx-sheet> ichida birinchi bola —
// <button class="fx-sheet__grip" type="button" aria-label="Varaq balandligi">. Ochilganda birinchi toʻxtash nuqtasida (data-detent).
// Tutqich yoki sarlavhani sudrash — barmoq ortidan siljiydi, qoʻyib yuborilsa eng yaqin nuqtaga yopishadi; eng pastdan yana ~25 % pastga
// (yoki tez silkitish) — yopiladi. Klaviatura (tutqichda): ↑ — kattaroq, ↓ — kichikroq (eng kichigidan pastda — yopish), Enter/Boʻsh joy — almashtirish.
// Tutqichda aria-valuetext emas, aria-label + holat matni («yarim ochiq»/«toʻliq ochiq»). Hodisa «fx-sheet-detent» {detent}.
function sheet(root) {
  if (!root.hasAttribute('data-detents')) return;
  const det = (root.dataset.detents || 'half full').split(/\s+/).filter(d => d === 'half' || d === 'full');
  const grip = root.querySelector('.fx-sheet__grip'), head = root.querySelector('.fx-sheet__head');
  const word = { half: 'yarim oçiq', full: 'töliq oçiq' };
  const set = d => {
    root.dataset.detent = d;
    if (grip) { grip.setAttribute('aria-label', `Varaq balandligi: ${word[d]}`); grip.setAttribute('aria-expanded', String(d === det.at(-1))); }
    root.dispatchEvent(new CustomEvent('fx-sheet-detent', { bubbles: true, detail: { detent: d } }));
  };
  const step = k => { const i = det.indexOf(root.dataset.detent) + k; if (i < 0) root.close(); else set(det[Math.min(i, det.length - 1)]); };
  new MutationObserver(() => { if (root.open && !root.dataset.detent) set(det[0]); if (!root.open) delete root.dataset.detent; }).observe(root, { attributes: true, attributeFilter: ['open'] });
  if (root.open) set(det[0]);
  grip?.addEventListener('click', () => { if (!moved) set(root.dataset.detent === det.at(-1) ? det[0] : det.at(-1)); });
  grip?.addEventListener('keydown', e => { if (e.key === 'ArrowUp') { e.preventDefault(); step(1); } else if (e.key === 'ArrowDown') { e.preventDefault(); step(-1); } });
  let y0 = 0, h0 = 0, t0 = 0, moved = false, drag = null;
  const down = e => {
    if (e.target.closest('button:not(.fx-sheet__grip), a, input, select, textarea')) return;
    drag = e.pointerId; y0 = e.clientY; t0 = performance.now(); h0 = root.getBoundingClientRect().height; moved = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = e => {
    if (drag !== e.pointerId) return;
    const dy = e.clientY - y0; if (Math.abs(dy) > 4) moved = true; if (!moved) return;
    root.dataset.dragging = '';
    const maxH = innerHeight * 0.92, h = Math.min(maxH, h0 - dy);
    if (h >= innerHeight * 0.3) { root.style.blockSize = `${h}px`; root.style.translate = '0 0'; }
    else { root.style.blockSize = `${innerHeight * 0.3}px`; root.style.translate = `0 ${innerHeight * 0.3 - h}px`; }
  };
  const up = e => {
    if (drag !== e.pointerId) return; drag = null;
    delete root.dataset.dragging;
    if (!moved) return;
    const h = h0 - (e.clientY - y0), v = (e.clientY - y0) / Math.max(performance.now() - t0, 1);
    root.style.blockSize = ''; root.style.translate = '';
    const H = { half: innerHeight * 0.5, full: innerHeight * 0.92 };
    if (h < H[det[0]] * 0.75 || v > 1.2) { root.close(); return; }
    set(det.reduce((a, b) => (Math.abs(H[b] - h) < Math.abs(H[a] - h) ? b : a)));
    setTimeout(() => { moved = false; }, 0);
  };
  for (const el of [grip, head].filter(Boolean)) { el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
}

// Karkas xulqi: [data-fx-shell-toggle] tugmasi yoki Ctrl/⌘+B — kengda menyu yigʻiladi/yoyiladi (tanlov localStorage'da,
// <html data-fx-nav-collapsed> — boʻyashdan oldin tiklash uchun), torda (< 840 px) yon menyu varaq boʻlib ochiladi (popover).
// Oʻng panel: .fx-shell__aside + [data-fx-shell-aside-toggle].
// Sudrab kenglik (0.219.0, opt-in data-resize — rels variantida yoʻq): menyu oʻng chetidagi tutqich (.fx-shell__resize, boʻlmasa xulq qoʻyadi)
// tortilsa eni barmoqqa 1:1 ergashadi; snap chegarasidan (160) tor qoʻyib yuborilsa — ikonka qatori (data-collapsed), aks holda min…max.
// Yorliqlar: data-resize (Cascade) — chegaradan pastda tepadan pastga ketma-ket soʻnadi; data-resize="scrub" — shaffofligi enga bogʻliq.
// Yigʻish tugmasi va Ctrl/⌘+B ham shu harakatni oʻynaydi. Tutqich — WAI-ARIA «Window Splitter»: ← → qadam (Shift — katta), Home — yigʻ,
// End — eng keng, Enter — yigʻ/och, ikki marta bosish — standart en. En va yigʻilish faqat aniq data-store="kalit" bilan saqlanadi (yoʻq yoki "none" — saqlanmaydi; Esc — sudrashni bekor);
// [data-fx-shell-reset] — standart enga qaytaradi. Harakat kamaytirilsa — darhol holat.
// Ulanish: <div class="fx-shell" data-fx-shell> … <aside class="fx-shell__side" popover="auto" id="…"> <nav class="fx-nav">.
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
function shell(root) {
  const side = root.querySelector('.fx-shell__side'), nav = side?.querySelector('.fx-nav');
  const narrow = () => matchMedia('(max-width: 839.98px)').matches;
  // data-resize: holat faqat aniq data-store kalitida (en — kalit, yigʻilish — kalit-yigilgan); atributsiz yoki "none" — hech narsa saqlanmaydi
  const resizable = root.hasAttribute('data-resize') && root.dataset.variant !== 'rail' && !!side && !!nav;
  const rkey = resizable && root.dataset.store && root.dataset.store !== 'none' ? root.dataset.store : '';
  const KEY = resizable ? rkey && rkey + '-yigilgan' : 'fx-nav-collapsed';
  const store = { get: () => { try { return !!KEY && localStorage.getItem(KEY) === '1'; } catch { return false; } }, set: v => { try { KEY && localStorage.setItem(KEY, v ? '1' : '0'); } catch {} } };
  const apply = on => {
    if (!root.isConnected) return; // uzilgan qobiq (sahifa almashgan) jonli hujjatga yozmaydi
    // rels variantida panel butunlay yashiriladi (S3), nav o'zi yig'ilmaydi
    if (root.dataset.variant !== 'rail') nav?.toggleAttribute('data-collapsed', on);
    root.toggleAttribute('data-collapsed', on);
    document.documentElement.toggleAttribute('data-fx-nav-collapsed', on);
    for (const b of root.querySelectorAll('[data-fx-shell-toggle]')) b.setAttribute('aria-expanded', String(!on));
    for (const a of nav?.querySelectorAll('.fx-nav__item') || []) { const l = a.querySelector('.fx-nav__label')?.textContent.trim(); if (l) { if (on) { a.setAttribute('aria-label', l); a.title = l; } else { a.removeAttribute('aria-label'); a.removeAttribute('title'); } } }
  };
  const rz = resizable ? resizer(root, side, nav, apply, store, narrow, rkey) : null;
  const toggle = () => { if (narrow()) side?.togglePopover?.(); else if (rz) rz.toggle(); else { const on = !root.hasAttribute('data-collapsed'); apply(on); store.set(on); } };
  root.addEventListener('click', e => { if (e.target.closest('[data-fx-shell-toggle]')) toggle(); });
  fxUlanLib.tingla(root, window, 'keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b' && !e.target.closest('input, textarea, [contenteditable]')) { e.preventDefault(); toggle(); } });
  // Oʻng panel (2.139): [data-fx-shell-aside-toggle] — .fx-shell__aside[hidden] almashadi, Esc torda yopadi
  const aside = root.querySelector('.fx-shell__aside');
  const asideSync = () => { for (const b of root.querySelectorAll('[data-fx-shell-aside-toggle]')) b.setAttribute('aria-expanded', String(!aside.hidden)); };
  if (aside) {
    root.addEventListener('click', e => { if (e.target.closest('[data-fx-shell-aside-toggle]')) { aside.hidden = !aside.hidden; asideSync(); } });
    aside.addEventListener('keydown', e => { if (e.key === 'Escape' && narrow() && !aside.hidden) { aside.hidden = true; asideSync(); } });
    asideSync();
  }
  apply(!narrow() && store.get());
  rz?.init();
}

function resizer(root, side, nav, apply, store, narrow, key) {
  const px = n => parseFloat(getComputedStyle(root).getPropertyValue(n)) || 0;
  const COLL = px('--fx-nav-width-collapsed') || 60, DEF = px('--fx-nav-width') || 256;
  let h = root.querySelector(':scope > .fx-shell__resize');
  if (!h) { h = document.createElement('div'); h.className = 'fx-shell__resize'; side.after(h); }
  const MIN = +h.dataset.min || 200, MAX = +h.dataset.max || 400, SNAP = +h.dataset.snap || 160, STEP = 16;
  side.id ||= 'fxsh-' + Math.random().toString(36).slice(2, 7);
  h.setAttribute('role', 'separator'); h.tabIndex = 0; h.setAttribute('aria-orientation', 'vertical'); h.setAttribute('aria-controls', side.id);
  if (!h.hasAttribute('aria-label')) h.setAttribute('aria-label', 'Yon menyu eni');
  h.setAttribute('aria-valuemin', String(COLL)); h.setAttribute('aria-valuemax', String(MAX));
  const scrub = root.dataset.resize === 'scrub';
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, rtl = () => getComputedStyle(root).direction === 'rtl';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let w = DEF; try { const s = key && +localStorage.getItem(key); if (s >= MIN && s <= MAX) w = s; } catch {}
  // Cascade qadami: tepadan pastga, koʻpi bilan 8 qadam (duration.stagger — «≤ 8 element»)
  [...side.querySelectorAll('.fx-nav__label, .fx-nav__title')].forEach((el, i) => el.style.setProperty('--_i', String(Math.min(i, 8))));
  // mo'ljal holati — bitta joyda: o'tish tugamagan bo'lsa ham keyingi amal shundan qaror qiladi
  let want = root.hasAttribute('data-collapsed');
  const setW = v => root.style.setProperty('--_shell-w', v + 'px');
  const squeeze = on => root.toggleAttribute('data-squeeze', on);
  const instant = fn => { root.setAttribute('data-resizing', ''); fn(); void nav.offsetWidth; root.removeAttribute('data-resizing'); };
  const sync = () => { h.setAttribute('aria-valuenow', String(want ? COLL : w)); h.setAttribute('aria-valuetext', want ? 'Yiğilgan' : w + ' px'); };
  const save = () => { try { key && localStorage.setItem(key, String(w)); } catch {} store.set(want); };
  // yigʻilish harakati tugagach (transitionend; kelmasa — 800 ms zaxira). cancel — tashlab ketish, flush — darhol yakunlash
  let pending = null;
  const cancel = () => pending?.(false), flush = () => pending?.(true);
  const after = fn => {
    cancel();
    const t = setTimeout(() => stop(true), 800);
    function te(e) { if ((e.target === nav || e.target === side || e.target === root) && /width|inline-size|grid-template-columns/.test(e.propertyName)) stop(true); }
    function stop(run) { clearTimeout(t); root.removeEventListener('transitionend', te); pending = null; if (run && root.isConnected) fn(); }
    root.addEventListener('transitionend', te); pending = stop;
  };
  const close = () => {
    cancel(); want = true; squeeze(true); sync(); save();
    const fin = () => instant(() => { apply(true); setW(w); });
    if (calm() || nav.getBoundingClientRect().width <= COLL + 1) return fin();
    setW(COLL); after(fin);
  };
  const open = (to = w) => {
    cancel(); want = false; w = clamp(to, MIN, MAX);
    if (root.hasAttribute('data-collapsed')) instant(() => { setW(COLL); apply(false); squeeze(true); });
    setW(w); squeeze(false); sync(); save();
  };
  const resize = v => open(v);
  const reset = () => { open(DEF); try { key && localStorage.removeItem(key); } catch {} };
  // sudrash — faqat boshlagan pointer; saqlash faqat pointerup'da, bekor/capture yoʻqolsa — oldingi holat
  let d = null;
  h.addEventListener('pointerdown', e => {
    if (e.button || narrow() || d) return;
    e.preventDefault(); flush(); try { h.setPointerCapture(e.pointerId); } catch {} h.focus({ preventScroll: true });
    const c = want, w0 = c ? COLL : nav.getBoundingClientRect().width;
    root.setAttribute('data-resizing', '');
    if (c) { setW(COLL); apply(false); squeeze(true); }
    d = { x: e.clientX, w0, cur: w0, c, moved: false, id: e.pointerId };
  });
  h.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    const v = clamp(d.w0 + (rtl() ? -1 : 1) * (e.clientX - d.x), COLL, MAX);
    if (!d.moved && Math.abs(e.clientX - d.x) < 3) return;
    d.moved = true; d.cur = v; setW(v);
    if (scrub) root.style.setProperty('--_p', String(clamp((v - COLL) / (MIN - COLL), 0, 1))); else squeeze(v < SNAP);
  });
  const end = (e, ok) => {
    if (!d || (e && e.pointerId !== d.id)) return;
    const { cur: v, moved, c, id } = d; d = null;
    try { if (h.hasPointerCapture(id)) h.releasePointerCapture(id); } catch {}
    root.style.removeProperty('--_p');
    if (!ok || !moved) { instant(() => { if (c) apply(true); setW(w); squeeze(c); }); root.removeAttribute('data-resizing'); return; }
    root.removeAttribute('data-resizing');
    if (v < SNAP) close(); else open(v);
  };
  h.addEventListener('pointerup', e => end(e, true));
  h.addEventListener('pointercancel', e => end(e, false));
  h.addEventListener('lostpointercapture', e => end(e, false));
  h.addEventListener('dblclick', () => reset());
  h.addEventListener('keydown', e => {
    if (d) { if (e.key === 'Escape') { e.preventDefault(); end(null, false); } return; }
    const s = e.shiftKey ? STEP * 4 : STEP, dec = rtl() ? 'ArrowRight' : 'ArrowLeft', inc = rtl() ? 'ArrowLeft' : 'ArrowRight';
    if (e.key === inc) resize(want ? w : w + s);
    else if (e.key === dec) { if (want) return e.preventDefault(); if (w <= MIN) close(); else resize(w - s); }
    else if (e.key === 'Home') { if (!want) close(); }
    else if (e.key === 'End') resize(MAX);
    else if (e.key === 'Enter') want ? open() : close();
    else return;
    e.preventDefault();
  });
  root.addEventListener('click', e => { if (e.target.closest('[data-fx-shell-reset]')) reset(); });
  return { toggle: () => { if (!d) want ? open() : close(); }, // sudrash paytida yigʻish tugmasi / Ctrl+B eʼtiborsiz — holat ikkiga boʻlinmaydi
    init: () => { want = root.hasAttribute('data-collapsed'); instant(() => { setW(w); squeeze(want); }); sync(); } };
}

// Klaviatura yorliqlari oynasi: «?» (Shift+/) ochadi — yozish maydonida, ochiq dialogda va Ctrl/⌘/Alt bilan emas;
// [data-fx-shortcuts-open="id"] tugmasi ham ochadi. Ichidagi qidiruv yorliqlarni nom bo'yicha filtrlaydi (o'zbekcha, katta-kichik harfsiz),
// bo'sh guruhlar yashirinadi. Esc — dialog o'zi. Ulanish: <dialog class="fx-shortcuts" data-fx-shortcuts>.
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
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
function shortcuts(root) {
  const search = root.querySelector('.fx-shortcuts__search'), empty = root.querySelector('.fx-shortcuts__empty');
  const norm = s => fxSlugLib.asciiLotin(s || '');
  const filter = () => {
    const q = norm(search?.value.trim() || '');
    for (const r of root.querySelectorAll('.fx-shortcuts__row')) r.hidden = q !== '' && !norm(r.textContent).includes(q);
    for (const g of root.querySelectorAll('.fx-shortcuts__group')) g.hidden = ![...g.querySelectorAll('.fx-shortcuts__row')].some(r => !r.hidden);
    if (empty) empty.hidden = [...root.querySelectorAll('.fx-shortcuts__row')].some(r => !r.hidden);
  };
  const open = () => { if (root.open) return; root.showModal(); if (search) search.value = ''; filter(); search?.focus(); };
  search?.addEventListener('input', filter);
  root.addEventListener('click', e => { if (e.target === root) root.close(); });
  fxUlanLib.tingla(root, window, 'keydown', e => {
    if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]') || document.querySelector('dialog[open]')) return;
    e.preventDefault(); open();
  });
  fxUlanLib.tingla(root, document, 'click', e => { if (root.id && e.target.closest(`[data-fx-shortcuts-open="${root.id}"]`)) open(); });
}

// Telefon menyusi xulqi: havola bosilsa varaq yopiladi, fonga (backdrop) bosilsa yopiladi, ekran kengayganda (> 840 px) yopiladi.
// Ochish/yopish va Esc — native <dialog> + commandfor/command (yoki popover) da.
// Ulanish: <dialog class="fx-site-drawer" id="…" data-fx-sitedrawer>.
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
function sitedrawer(root) {
  root.addEventListener('click', e => {
    if (e.target === root || e.target.closest('a[href]')) root.close?.();
  });
  fxUlanLib.tingla(root, matchMedia('(min-width: 840px)'), 'change', m => { if (m.matches && root.open) root.close(); });
}

// Sayt sarlavhasi xulqi (APG «Disclosure» navigatsiya): mega panel tugma bosilganda yoki sichqoncha ustiga kelganda ochiladi
// (hover faqat sichqonchali qurilmada, kichik kechikish bilan), bir vaqtda bitta panel. Esc yopadi va fokusni tugmaga qaytaradi,
// tashqariga bosish/fokus ketishi yopadi, ↓ panelga kiradi, ← → yuqori daraja bandlari orasida.
// Ulanish: <header class="fx-site-header" data-fx-siteheader> … <button class="fx-site-header__trigger" aria-expanded aria-controls="id"> + <div class="fx-site-header__mega" id hidden>.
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
function siteheader(root) {
  const triggers = () => [...root.querySelectorAll('.fx-site-header__trigger')];
  const panel = t => document.getElementById(t.getAttribute('aria-controls'));
  const hoverOk = matchMedia('(hover: hover) and (pointer: fine)');
  let timer;
  const set = (t, open) => { t.setAttribute('aria-expanded', String(open)); const p = panel(t); if (p) p.hidden = !open; };
  const closeAll = except => { for (const t of triggers()) if (t !== except) set(t, false); };
  const open = t => { clearTimeout(timer); closeAll(t); set(t, true); };
  const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
  for (const t of triggers()) {
    t.addEventListener('click', () => (t.getAttribute('aria-expanded') === 'true' ? set(t, false) : open(t)));
    const item = t.closest('.fx-site-header__item') || t.parentElement;
    item.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && hoverOk.matches) later(() => open(t), 80); });
    item.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && hoverOk.matches) later(() => set(t, false), 160); });
    set(t, false);
  }
  root.addEventListener('keydown', e => {
    const open_ = triggers().find(t => t.getAttribute('aria-expanded') === 'true');
    if (e.key === 'Escape' && open_) { e.preventDefault(); const inPanel = panel(open_)?.contains(document.activeElement); set(open_, false); if (inPanel || document.activeElement === open_) open_.focus(); return; }
    const cur = document.activeElement;
    if (e.key === 'ArrowDown' && cur?.classList.contains('fx-site-header__trigger')) {
      e.preventDefault(); open(cur); panel(cur)?.querySelector('a, button')?.focus(); return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const tops = [...root.querySelectorAll('.fx-site-header__list > li > :is(a, button)')], i = tops.indexOf(cur);
      if (i < 0) return;
      e.preventDefault();
      const rtl = getComputedStyle(root).direction === 'rtl', d = (e.key === 'ArrowRight') !== rtl ? 1 : -1;
      tops[(i + d + tops.length) % tops.length].focus();
    }
  });
  root.addEventListener('focusout', e => { if (!e.relatedTarget || root.contains(e.relatedTarget)) return; closeAll(); });
  fxUlanLib.tingla(root, document, 'pointerdown', e => { if (!root.contains(e.target)) closeAll(); });
  // Scroll xulqi (4.156): data-scroll="hide|shrink|float" — data-scrolled (tepadan ketdi) va data-hidden (hide: pastga scroll).
  // Fokus ichida yoki mega panel ochiq boʻlsa yashirinmaydi; kichik titrash (6px) e'tiborsiz. scroll hodisasi brauzerda kadrga bir marta keladi.
  if (!root.dataset.scroll) return;
  let lastY = scrollY;
  const onScroll = () => {
    const y = Math.max(0, scrollY), dy = y - lastY;
    root.toggleAttribute('data-scrolled', y > 8);
    if (root.dataset.scroll === 'hide' && Math.abs(dy) > 6) {
      const busy = root.contains(document.activeElement) || triggers().some(t => t.getAttribute('aria-expanded') === 'true');
      root.toggleAttribute('data-hidden', dy > 0 && y > root.offsetHeight && !busy);
    }
    if (Math.abs(dy) > 6) lastY = y;
  };
  fxUlanLib.tingla(root, window, 'scroll', onScroll, { passive: true });
  root.addEventListener('focusin', () => root.removeAttribute('data-hidden'));
  onScroll();
}

// Slider: to'lgan qism foizini --fx-slider-value ga yozadi (input va boshida). Ulanish: <input type="range" class="fx-slider" data-fx-slider>.
// Diapazon (ikki tutqich) / belgilar / pufak: <div class="fx-slider-range" data-fx-slider [data-bubble="always|focus"] [data-ticks] [data-unit="so'm"]>
// Tik: <input class="fx-slider" type="range" data-orientation="vertical" data-fx-slider>. Gistogramma: .fx-slider-range[data-histogram="3,8,12,…"].
// <div class="fx-slider-range__rail"><span class="fx-slider-range__fill"></span></div> <input class="fx-slider" type="range"> ×1–2 <ol class="fx-slider-range__marks"><li data-value="50">50</li>…
function slider(root) {
  if (!root.classList.contains('fx-slider-range')) {
    // Markazdan (4.94): data-origin="center" — toʻldirish nol (yoki data-zero) nuqtasidan qiymatgacha; aria-valuetext ishora bilan (+20 / −15).
    // Yonidagi <output for="id"> ham shu matnni oladi. Boshlangʻich qiymatga qaytish: ikki marta bosish yoki Delete.
    const center = root.dataset.origin === 'center', unit = root.dataset.unit ? (root.dataset.unit === '%' ? '%' : ' ' + root.dataset.unit) : '';
    const outs = center && root.id ? [...document.querySelectorAll(`output[for~="${root.id}"]`)] : [];
    const upd = () => {
      const min = +root.min || 0, max = +root.max || 100, f = v => ((v - min) / (max - min || 1)) * 100, v = +root.value;
      root.style.setProperty('--fx-slider-value', `${f(v)}%`);
      if (!center) return;
      const z = Math.min(max, Math.max(min, +(root.dataset.zero ?? 0))), a = f(z), b = f(v);
      root.style.setProperty('--fx-slider-zero', `${a}%`); root.style.setProperty('--fx-slider-lo', `${Math.min(a, b)}%`); root.style.setProperty('--fx-slider-hi', `${Math.max(a, b)}%`);
      const d = v - z, t = (d > 0 ? '+' : d < 0 ? '−' : '') + String(Math.abs(d)).replace('.', ',') + unit;
      root.setAttribute('aria-valuetext', t); for (const o of outs) o.textContent = t;
    };
    if (center) {
      const init = root.getAttribute('value') ?? root.dataset.zero ?? '0';
      const reset = () => { root.value = init; upd(); root.dispatchEvent(new Event('input', { bubbles: true })); root.dispatchEvent(new Event('change', { bubbles: true })); };
      root.addEventListener('dblclick', reset);
      root.addEventListener('keydown', e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); reset(); } });
    }
    if (root.dataset.orientation === 'vertical') root.setAttribute('aria-orientation', 'vertical');
    root.addEventListener('input', upd);
    upd();
    return;
  }
  const ins = [...root.querySelectorAll('input[type="range"]')].slice(0, 2); if (!ins.length) return;
  const min = +ins[0].min || 0, max = +ins[0].max || 100, step = +ins[0].step || 1, unit = root.dataset.unit ? ' ' + root.dataset.unit : '';
  const frac = v => (v - min) / (max - min || 1), fmt = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + unit;
  const bub = root.dataset.bubble && root.dataset.bubble !== 'off' ? ins.map(() => { const b = document.createElement('span'); b.className = 'fx-slider-range__bubble'; b.setAttribute('aria-hidden', 'true'); root.append(b); return b; }) : [];
  let marks = root.querySelector('.fx-slider-range__marks');
  if (!marks && root.hasAttribute('data-ticks') && (max - min) / step <= 40) {
    marks = document.createElement('ol'); marks.className = 'fx-slider-range__marks'; marks.setAttribute('aria-hidden', 'true');
    for (let v = min; v <= max; v += step) { const li = document.createElement('li'); li.dataset.value = v; marks.append(li); }
    root.append(marks);
  }
  for (const li of marks?.children || []) li.style.setProperty('--p', frac(+li.dataset.value));
  // Gistogramma (4.95): data-histogram="3,8,12" — har ustuncha oraliqning teng boʻlagi; balandlik eng kattasiga nisbatan
  // boʻsh atribut gistogramma emas: ''.split(',') → [''] → Number('') = 0 edi — butun en boʻylab 2 px chiziq chizilardi (Ustoz 21.10: «tepasiga defekt liniya»)
  const hv = (root.dataset.histogram || '').split(',').map(s => s.trim()).filter(Boolean).map(Number).filter(n => !isNaN(n));
  let hist = null;
  if (hv.length) {
    hist = document.createElement('div'); hist.className = 'fx-slider-range__histogram'; hist.setAttribute('aria-hidden', 'true');
    const top = Math.max(...hv) || 1;
    hist.innerHTML = hv.map(n => `<i style="--h:${(n / top).toFixed(3)}"></i>`).join('');
    root.prepend(hist);
  }
  const upd = ch => {
    if (ins.length === 2 && +ins[0].value > +ins[1].value) (ch === ins[0] ? ins[0] : ins[1]).value = (ch === ins[0] ? ins[1] : ins[0]).value;
    const v = ins.map(i => +i.value), lo = ins.length === 2 ? v[0] : min, hi = v[v.length - 1];
    root.style.setProperty('--fx-range-lo', frac(lo)); root.style.setProperty('--fx-range-hi', frac(hi));
    if (ins.length === 2) ins[0].toggleAttribute('data-top', v[0] > (min + max) / 2);
    ins.forEach((i, k) => { i.setAttribute('aria-valuetext', fmt(v[k])); if (bub[k]) { bub[k].textContent = fmt(v[k]); bub[k].style.setProperty('--p', frac(v[k])); } });
    for (const li of marks?.children || []) li.toggleAttribute('data-in', +li.dataset.value >= lo && +li.dataset.value <= hi);
    if (hist) [...hist.children].forEach((b, k) => { const c = min + (k + 0.5) * (max - min) / hv.length; b.toggleAttribute('data-in', c >= lo && c <= hi); });
    root.dispatchEvent(new CustomEvent('fx-range-change', { bubbles: true, detail: { values: v } }));
  };
  for (const i of ins) i.addEventListener('input', () => upd(i));
  upd();
}

// Tartiblanadigan roʻyxat. Ulanish: <ul class="fx-sortable" data-fx-sortable> ichida <li class="fx-sortable__item"> > button.fx-sortable__handle (ushlagich) + .fx-sortable__label.
// Klaviatura (ushlagichda): Space/Enter — olish/qoʻyish, ↑ ↓ — bir oʻrin, Home/End — chetga, Esc — bekor (asl tartib), fokus ketsa — qoʻyiladi.
// Sichqoncha/barmoq: ushlagichni sudrash. Har oʻzgarish aria-live (.fx-sortable__live) bilan e'lon qilinadi. Hodisa: fx-sortable-change {order:[matn…]}.
function sortable(root) {
  const items = () => [...root.querySelectorAll(':scope > .fx-sortable__item')];
  const name = li => li.querySelector('.fx-sortable__label')?.textContent.trim() || li.textContent.trim();
  let live = root.querySelector('.fx-sortable__live');
  if (!live) { live = document.createElement('div'); live.className = 'fx-sortable__live'; root.append(live); }
  live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
  const say = m => { live.textContent = m; };
  const pos = li => `${name(li)}, ${items().indexOf(li) + 1}-örin, ${items().length} tadan`;
  const handleOf = li => li.querySelector('.fx-sortable__handle');
  items().forEach(li => { const h = handleOf(li); if (h) { h.type = 'button'; h.setAttribute('aria-pressed', 'false'); if (!h.hasAttribute('aria-label')) h.setAttribute('aria-label', `Tartibni oʻzgartirish: ${name(li)}`); } });
  const emit = () => root.dispatchEvent(new CustomEvent('fx-sortable-change', { bubbles: true, detail: { order: items().map(name) } }));
  const place = (li, idx) => { const l = items(); idx = Math.max(0, Math.min(l.length - 1, idx)); const ref = l.filter(x => x !== li)[idx]; if (ref) root.insertBefore(li, ref); else root.insertBefore(li, live); };
  let grabbed = null, snapshot = null;
  const drop = (cancel) => {
    if (!grabbed) return; const li = grabbed, h = handleOf(li); grabbed = null;
    li.removeAttribute('data-grabbed'); h.setAttribute('aria-pressed', 'false');
    if (cancel && snapshot) { snapshot.forEach(x => root.insertBefore(x, live)); h.focus(); say(`Bekor qilindi. ${pos(li)}`); }
    else { say(`Qöyildi: ${pos(li)}`); if (snapshot.some((x, k) => x !== items()[k])) emit(); }
    snapshot = null;
  };
  root.addEventListener('keydown', e => {
    const h = e.target.closest('.fx-sortable__handle'); if (!h || !root.contains(h)) return; const li = h.closest('.fx-sortable__item');
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (grabbed) drop(false); else { grabbed = li; snapshot = items(); li.setAttribute('data-grabbed', ''); h.setAttribute('aria-pressed', 'true'); say(`Olindi: ${pos(li)}. Yuqori va pastki strelka bilan siljiting, Space bilan qöying, Esc bilan bekor qiling.`); } return; }
    if (!grabbed) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); drop(true); return; }
    const idx = items().indexOf(li), to = { ArrowUp: idx - 1, ArrowDown: idx + 1, Home: 0, End: items().length - 1 }[e.key];
    if (to === undefined) return; e.preventDefault();
    if (to >= 0 && to < items().length && to !== idx) { place(li, to); h.focus(); say(pos(li)); }
  });
  // fokus roʻyxatdan ketsa — qoʻyiladi (tugmani DOM'da siljitganda fokus qisqa muddat ketadi, shuning uchun keyinroq tekshiriladi)
  root.addEventListener('focusout', () => { if (grabbed) setTimeout(() => { if (grabbed && !root.contains(document.activeElement)) drop(false); }, 60); });
  root.addEventListener('pointerdown', e => {
    const h = e.target.closest('.fx-sortable__handle'); if (!h || !root.contains(h) || e.button > 0) return;
    const li = h.closest('.fx-sortable__item'), before = items(); li.setAttribute('data-grabbed', ''); say(`Olindi: ${pos(li)}`);
    const move = ev => {
      const t = items().find(x => x !== li && ev.clientY >= x.getBoundingClientRect().top && ev.clientY <= x.getBoundingClientRect().bottom); if (!t) return;
      const a = items().indexOf(li), b = items().indexOf(t); root.insertBefore(li, b < a ? t : t.nextSibling);
    };
    const up = () => {
      document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      li.removeAttribute('data-grabbed'); say(`Qöyildi: ${pos(li)}`); if (before.some((x, k) => x !== items()[k])) emit();
    };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); // swap-ok: sudraş vaqtida, up'da olinadi
    e.preventDefault();
  });
}

// Boʻlinadigan panellar xulqi (WAI-ARIA APG «Window Splitter»): ajratgich [role="separator"] tortilsa (pointer capture, sichqoncha va sensor)
// yoki ← → (ustma-ust boʻlsa ↑ ↓) bosilsa birinchi panel eni oʻzgaradi; Shift — katta qadam; Home/End — chegaralar;
// Enter — birinchi panelni yigʻadi/qaytaradi (ikki marta bosish ham shu). Qiymat — aria-valuenow (foiz), aria-valuemin/max chegara.
// Ixtiyoriy: data-fx-split-key="nom" — qiymat localStorage'da saqlanadi. Hodisa: fx-split-change {value}.
// Ulanish: <div class="fx-split" data-fx-split> pane, [role=separator][tabindex=0], pane.
function split(root) {
  const handle = root.querySelector(':scope > [role="separator"]'); if (!handle) return;
  const vertical = () => root.dataset.orientation === 'vertical';
  const min = () => +handle.getAttribute('aria-valuemin') || 10, max = () => +handle.getAttribute('aria-valuemax') || 90;
  const step = +handle.dataset.step || 5, key = root.dataset.fxSplitKey && 'fx-split:' + root.dataset.fxSplitKey;
  let last = +handle.getAttribute('aria-valuenow') || 50;
  const set = (v, quiet) => {
    v = Math.round(Math.min(max(), Math.max(min(), v)) * 10) / 10;
    root.style.setProperty('--_val', v); handle.setAttribute('aria-valuenow', String(v)); root.removeAttribute('data-collapsed');
    if (!quiet) { last = v; root.dispatchEvent(new CustomEvent('fx-split-change', { bubbles: true, detail: { value: v } })); try { key && localStorage.setItem(key, String(v)); } catch {} }
  };
  const collapse = on => {
    if (on) { root.style.setProperty('--_val', 0); handle.setAttribute('aria-valuenow', '0'); root.setAttribute('data-collapsed', ''); }
    else set(last);
  };
  handle.setAttribute('aria-orientation', vertical() ? 'horizontal' : 'vertical');
  handle.setAttribute('aria-valuemin', String(min())); handle.setAttribute('aria-valuemax', String(max()));
  let saved; try { saved = key && +localStorage.getItem(key); } catch {}
  set(saved || last, true); last = saved || last;
  const first = root.querySelector(':scope > .fx-split__pane'); if (first) { first.id ||= 'fxs-' + Math.random().toString(36).slice(2, 7); handle.setAttribute('aria-controls', first.id); }
  handle.addEventListener('pointerdown', e => {
    if (e.button) return; e.preventDefault(); handle.setPointerCapture(e.pointerId); root.setAttribute('data-dragging', ''); handle.focus();
  });
  handle.addEventListener('pointermove', e => {
    if (!handle.hasPointerCapture(e.pointerId)) return;
    const r = root.getBoundingClientRect();
    set(vertical() ? (e.clientY - r.top) / r.height * 100 : (getComputedStyle(root).direction === 'rtl' ? r.right - e.clientX : e.clientX - r.left) / r.width * 100);
  });
  const end = e => { if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId); root.removeAttribute('data-dragging'); };
  handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
  handle.addEventListener('dblclick', () => collapse(!root.hasAttribute('data-collapsed')));
  handle.addEventListener('keydown', e => {
    const rtl = getComputedStyle(root).direction === 'rtl', cur = +handle.getAttribute('aria-valuenow'), s = e.shiftKey ? step * 4 : step;
    const dec = vertical() ? 'ArrowUp' : (rtl ? 'ArrowRight' : 'ArrowLeft'), inc = vertical() ? 'ArrowDown' : (rtl ? 'ArrowLeft' : 'ArrowRight');
    if (e.key === dec) set(cur - s); else if (e.key === inc) set(cur + s);
    else if (e.key === 'Home') set(min()); else if (e.key === 'End') set(max());
    else if (e.key === 'Enter') collapse(!root.hasAttribute('data-collapsed'));
    else return;
    e.preventDefault();
  });
}

// Tanlanadigan KPI plitkalar (4.128, WAI-ARIA APG «Tabs»): <div class="fx-stat-row" data-selectable role="tablist" data-fx-stat aria-controls="<grafik id>">
// ichida <button class="fx-stat" role="tab" aria-selected data-series="Seriya nomi">. ← → (↑ ↓) Home End — fokus va tanlov (avtomatik faollashtirish),
// bitta Tab nuqtasi (roving tabindex). Tanlanganda bogʻlangan fx-chart'da faqat shu seriya qoladi (data-hidden), «fx-stat-select» {series, index}.
function stat(root) {
  const tabs = () => [...root.querySelectorAll(':scope > .fx-stat[role="tab"], :scope > * > .fx-stat[role="tab"]')];
  const chart = () => document.getElementById(root.getAttribute('aria-controls') || '');
  const select = (t, focus) => {
    const list = tabs();
    for (const x of list) { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; }
    const c = chart(), keep = t.dataset.series;
    if (c && keep) {
      const names = [...(c.querySelector('.fx-chart__data')?.tHead?.rows[0]?.cells || [])].slice(1).map(h => h.textContent.trim());
      c.dataset.hidden = names.filter(n => n !== keep).join(',');
      if (c.id && !t.hasAttribute('aria-controls')) t.setAttribute('aria-controls', c.id);
    }
    if (focus) t.focus();
    root.dispatchEvent(new CustomEvent('fx-stat-select', { bubbles: true, detail: { series: keep, index: list.indexOf(t) } }));
  };
  root.addEventListener('click', e => { const t = e.target.closest('.fx-stat[role="tab"]'); if (t && root.contains(t)) select(t); });
  root.addEventListener('keydown', e => {
    const list = tabs(), i = list.indexOf(document.activeElement); if (i < 0) return;
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); select(list[(to + list.length) % list.length], true);
  });
  const cur = tabs().find(t => t.getAttribute('aria-selected') === 'true') || tabs()[0];
  if (cur) select(cur);
}

// Bosiladigan qadamlar (4.141): <ol class="fx-steps" data-fx-steps data-clickable [="all"]> … .fx-steps__item[data-state="done"] / [aria-current="step"] …
// Oʻtilgan (va joriy) qadamlar tugmaga aylanadi — bosilsa shu qadamga qaytiladi (keyingilar yoʻqolmaydi: erishilgan eng uzoq qadamgacha bosish mumkin).
// data-clickable="all" — hamma qadam bosiladi (erkin tartibli forma). Kelajakdagi qadam — aria-disabled tugma. ← → (Home/End) — qadam tugmalari orasida.
// Har tugma aria-label: «2-qadam: Toʻlov, bajarildi». Hodisa «fx-steps-change» {index, label} (preventDefault — oʻtishni bekor qiladi). element.fxStep(i).
function steps(root) {
  if (root.fxStep || !root.hasAttribute('data-clickable')) return;
  const all = root.dataset.clickable === 'all';
  const items = [...root.querySelectorAll(':scope > .fx-steps__item')];
  const lbl = it => (it.querySelector('.fx-steps__label') || it).textContent.trim();
  let cur = items.findIndex(i => i.getAttribute('aria-current') === 'step'); if (cur < 0) cur = items.filter(i => i.dataset.state === 'done').length;
  let reached = Math.max(cur, ...items.map((i, k) => (i.dataset.state === 'done' ? k : -1)));
  const btns = items.map(it => {
    let b = it.querySelector(':scope > button');
    if (!b && !it.querySelector(':scope > a')) { b = document.createElement('button'); b.type = 'button'; b.append(...[...it.childNodes]); it.append(b); }
    return b;
  });
  const paint = () => items.forEach((it, k) => {
    const b = btns[k]; if (!b) return;
    const ok = all || k <= reached, st = it.dataset.state === 'done' ? 'bajarildi' : it.dataset.state === 'error' ? 'xato bor' : k === cur ? 'joriy' : ok ? 'körilgan' : 'hali oçilmagan';
    if (k === cur) it.setAttribute('aria-current', 'step'); else it.removeAttribute('aria-current');
    b.setAttribute('aria-label', `${k + 1}-qadam: ${lbl(it)}, ${st}`);
    if (ok) b.removeAttribute('aria-disabled'); else b.setAttribute('aria-disabled', 'true');
    if (k === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  const go = (k, focus) => {
    if (k === cur || k < 0 || k >= items.length || (!all && k > reached)) return;
    const ev = new CustomEvent('fx-steps-change', { bubbles: true, cancelable: true, detail: { index: k, label: lbl(items[k]), from: cur } });
    if (!root.dispatchEvent(ev)) return;
    cur = k; reached = Math.max(reached, k); paint(); if (focus) btns[k]?.focus();
  };
  root.addEventListener('click', e => { const b = e.target.closest('.fx-steps__item > button'); if (!b || b.getAttribute('aria-disabled') === 'true') return; go(btns.indexOf(b)); });
  root.addEventListener('keydown', e => {
    const b = e.target.closest?.('.fx-steps__item > button'); if (!b) return;
    const L = btns.filter(x => x && x.getAttribute('aria-disabled') !== 'true'), i = L.indexOf(b), v = root.dataset.orientation === 'vertical';
    const n = e.key === (v ? 'ArrowDown' : 'ArrowRight') ? i + 1 : e.key === (v ? 'ArrowUp' : 'ArrowLeft') ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? L.length - 1 : null;
    if (n == null || !L.length) return; e.preventDefault(); L[(n + L.length) % L.length].focus();
  });
  root.fxStep = k => go(k);
  root.fxDone = k => { const it = items[k]; if (!it) return; it.dataset.state = 'done'; reached = Math.max(reached, k + 1 < items.length ? k + 1 : k); paint(); };
  paint();
}

// Takliflar: tugma bosilsa fx-suggest {text} hodisasi chiqadi; data-target="#composer" boʻlsa matn shu composer'ga yoziladi
// (data-send boʻlsa darhol yuboriladi). Ulanish: <div class="fx-suggestions" data-fx-suggestions data-target="#chat-composer"> <button class="fx-suggestions__item">.
function suggestions(root) {
  root.addEventListener('click', e => {
    const b = e.target.closest('.fx-suggestions__item');
    if (!b || !root.contains(b)) return;
    const text = b.dataset.text || b.textContent.trim();
    if (!root.dispatchEvent(new CustomEvent('fx-suggest', { bubbles: true, cancelable: true, detail: { text } }))) return;
    const target = root.dataset.target && document.querySelector(root.dataset.target);
    target?.fxSetText?.(text, { send: root.hasAttribute('data-send') });
  });
}

// Almashtirgich xulqi: [data-fx-switcher] tugmasi popovertarget menyusidagi menuitemradio tanlansa — nom, ikkinchi qator va
// belgi tugmaga koʻchadi, aria-expanded yangilanadi, «fx-switch» hodisasi (detail.value) yuboriladi. ✓ va yopish — menu.js.
function switcher(root) {
  const menu = document.getElementById(root.getAttribute('popovertarget'));
  if (!menu) return;
  menu.addEventListener('toggle', e => root.setAttribute('aria-expanded', String(e.newState === 'open')));
  menu.addEventListener('click', e => {
    const it = e.target.closest('[role="menuitemradio"]');
    if (!it || it.getAttribute('aria-disabled') === 'true') return;
    const text = [...it.childNodes].filter(n => !n.classList?.contains('fx-switcher__logo')).map(n => n.textContent).join('').trim();
    const set = (sel, v) => { const el = root.querySelector(sel); if (el && v != null) el.textContent = v; };
    set('.fx-switcher__name', it.dataset.label ?? text);
    if (it.dataset.sub != null) set('.fx-switcher__sub', it.dataset.sub);
    const logo = it.querySelector('.fx-switcher__logo'), mine = root.querySelector('.fx-switcher__logo');
    if (logo && mine) { mine.innerHTML = logo.innerHTML; if (logo.dataset.color) mine.dataset.color = logo.dataset.color; else delete mine.dataset.color; }
    root.dispatchEvent(new CustomEvent('fx-switch', { bubbles: true, detail: { value: it.dataset.value ?? text } }));
  });
}

// Jadval xulqi: saralash (sarlavhadagi .fx-table__sort; raqam — data-value yoki matndagi son, matn — uz-Latn tartibida),
// qator tanlash («hammasi» belgisi qisman holat bilan; Shift+bosish — oraliq tanlash) va ommaviy amallar paneli (data-fx-table-bulk="<jadval id>"),
// kengaytiriladigan qator (.fx-table__expand → keyingi .fx-table__detail), ustun koʻrinishi (data-fx-table-cols="<jadval id>": checkbox value = th[data-col])
// va zichlik (data-fx-table-density="<jadval id>": radio value = compact | default | comfortable).
// Ulanish: <table class="fx-table" id="…" data-fx-table>.
function table(root) {
  // telefonda kartalar (4.134): data-stack bilan — katakka sarlavha matni data-label sifatida (qoʻlda berilgani saqlanadi)
  if (root.hasAttribute('data-stack') && root.tHead) {
    const hs = [...root.tHead.rows[0].cells].map(h => h.textContent.trim());
    for (const r of root.tBodies[0]?.rows || []) [...r.cells].forEach((c, i) => { if (!c.hasAttribute('data-label') && hs[i]) c.dataset.label = hs[i]; });
  }
  const body = root.tBodies[0];
  const coll = new Intl.Collator('uz', { numeric: true, sensitivity: 'base' });
  const val = (row, i) => { const c = row.cells[i]; return c?.dataset.value ?? c?.textContent.trim() ?? ''; };
  const isDetail = r => r.classList.contains('fx-table__detail');
  root.addEventListener('click', e => {
    const btn = e.target.closest('.fx-table__sort');
    if (!btn || !body) return;
    const th = btn.closest('th'), i = th.cellIndex;
    const dir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    for (const h of root.tHead.rows[0].cells) if (h.hasAttribute('aria-sort')) h.setAttribute('aria-sort', 'none');
    th.setAttribute('aria-sort', dir);
    const num = th.dataset.type === 'num';
    const rows = [...body.rows].filter(r => !isDetail(r));
    const detail = new Map();
    for (const r of rows) { const d = r.nextElementSibling; if (d && isDetail(d)) detail.set(r, d); }
    rows.sort((a, b) => {
      const x = val(a, i), y = val(b, i);
      const r = num ? (parseFloat(x.replace(/[^\d.,-]/g, '').replace(',', '.')) || 0) - (parseFloat(y.replace(/[^\d.,-]/g, '').replace(',', '.')) || 0) : coll.compare(x, y);
      return dir === 'ascending' ? r : -r;
    });
    for (const r of rows) { body.append(r); if (detail.get(r)) body.append(detail.get(r)); }
  });
  const all = root.querySelector('[data-select-all]');
  const boxes = () => [...(body?.querySelectorAll('.fx-table__check input[type="checkbox"]') || [])];
  const bulk = root.id ? document.querySelector(`[data-fx-table-bulk="${root.id}"]`) : null;
  const sync = () => {
    const list = boxes(), n = list.filter(b => b.checked).length;
    if (all) { all.checked = n > 0 && n === list.length; all.indeterminate = n > 0 && n < list.length; }
    if (bulk) { bulk.hidden = n === 0; const c = bulk.querySelector('[data-count]'); if (c) c.textContent = n; }
  };
  // Shift+bosish: oxirgi bosilgan belgi bilan hozirgisi orasidagi hamma qator hozirgi holatga keladi.
  // Belgi katakchasi <label> ichida boʻlsa, Shift birinchi (label) bosishda keladi — shuning uchun oldindan eslab qolamiz.
  let last = null, shift = false;
  root.addEventListener('click', e => { if (e.target.closest('.fx-table__check')) shift = e.shiftKey; }, true);
  root.addEventListener('click', e => {
    const box = e.target;
    if (!(box instanceof HTMLInputElement) || box === all || !box.closest('tbody .fx-table__check')) return;
    const list = boxes();
    if ((e.shiftKey || shift) && last && last !== box && list.includes(last)) {
      const a = list.indexOf(last), b = list.indexOf(box);
      for (let i = Math.min(a, b); i <= Math.max(a, b); i++) list[i].checked = box.checked;
      box.dispatchEvent(new Event('change', { bubbles: true }));
    }
    last = box; shift = false;
  });
  root.addEventListener('change', e => {
    if (e.target === all) for (const b of boxes()) b.checked = all.checked;
    sync();
  });
  // Kengaytiriladigan qator
  root.addEventListener('click', e => {
    const btn = e.target.closest('.fx-table__expand');
    if (!btn) return;
    const d = btn.closest('tr')?.nextElementSibling;
    if (!d || !isDetail(d)) return;
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    d.hidden = !open;
  });
  // Ustun koʻrinishi: checkbox value = th[data-col]; yashirin ustun barcha qatorda hidden, tafsilot qatori colspan'i yangilanadi
  const cols = root.id ? document.querySelector(`[data-fx-table-cols="${root.id}"]`) : null;
  if (cols) cols.addEventListener('change', e => {
    const cb = e.target;
    if (!(cb instanceof HTMLInputElement)) return;
    const th = [...root.tHead.rows[0].cells].find(h => h.dataset.col === cb.value);
    if (!th) return;
    const i = th.cellIndex;
    for (const r of root.rows) if (!isDetail(r) && r.cells[i]) r.cells[i].hidden = !cb.checked;
    const visible = [...root.tHead.rows[0].cells].filter(h => !h.hidden).length;
    for (const d of root.querySelectorAll('.fx-table__detail > td')) d.colSpan = visible;
  });
  // Zichlik
  const dens = root.id ? document.querySelector(`[data-fx-table-density="${root.id}"]`) : null;
  if (dens) dens.addEventListener('change', e => {
    if (e.target instanceof HTMLInputElement) e.target.value === 'default' ? root.removeAttribute('data-density') : root.setAttribute('data-density', e.target.value);
  });
  // Ustun enini oʻzgartirish (4.135): data-resizable — sarlavha chetidagi tutqich (role="separator", fokuslanadi): sichqoncha bilan sudrash,
  // ← → 16 px (Shift — 64), Home — eng tor, ikki marta bosish yoki Enter — avtomatik en. Birinchi teginishda jadval table-layout: fixed boʻladi
  // (hamma ustun hozirgi enida qotadi). Hodisa «fx-table-resize» {col, width}.
  if (root.hasAttribute('data-resizable') && root.tHead) {
    const MIN = 56, hs = [...root.tHead.rows[0].cells];
    let fixed = false;
    const freeze = () => { if (fixed) return; const w = hs.map(h => h.getBoundingClientRect().width); hs.forEach((h, i) => { h.style.inlineSize = `${Math.round(w[i])}px`; }); root.style.tableLayout = 'fixed'; root.style.inlineSize = `${Math.round(w.reduce((a, b) => a + b, 0))}px`; fixed = true; };
    const total = () => { root.style.inlineSize = `${Math.round(hs.reduce((a, h) => a + parseFloat(h.style.inlineSize || h.getBoundingClientRect().width), 0))}px`; };
    const setW = (h, px, grip) => { freeze(); const w = Math.max(MIN, Math.round(px)); h.style.inlineSize = `${w}px`; total(); grip.setAttribute('aria-valuenow', w); root.dispatchEvent(new CustomEvent('fx-table-resize', { bubbles: true, detail: { col: h.cellIndex, width: w } })); };
    hs.forEach((h, i) => {
      if (h.classList.contains('fx-table__check') || h.hasAttribute('data-no-resize') || i === hs.length - 1 && !h.textContent.trim()) return;
      const g = document.createElement('span'); g.className = 'fx-table__resize'; g.setAttribute('role', 'separator'); g.setAttribute('aria-orientation', 'vertical'); g.tabIndex = 0;
      g.setAttribute('aria-label', `Ustun eni: ${h.textContent.trim() || i + 1}`); g.setAttribute('aria-valuemin', MIN); g.setAttribute('aria-valuenow', Math.round(h.getBoundingClientRect().width));
      h.append(g);
      g.addEventListener('pointerdown', e => {
        if (e.button > 0) return; e.preventDefault(); freeze();
        const x0 = e.clientX, w0 = parseFloat(h.style.inlineSize); try { g.setPointerCapture(e.pointerId); } catch {}
        g.dataset.active = ''; root.dataset.resizing = '';
        const mv = ev => setW(h, w0 + (ev.clientX - x0) * (getComputedStyle(root).direction === 'rtl' ? -1 : 1), g);
        const up = () => { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); delete g.dataset.active; delete root.dataset.resizing; };
        g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
      });
      const auto = () => { root.style.tableLayout = ''; root.style.inlineSize = ''; hs.forEach(x => { x.style.inlineSize = ''; }); fixed = false; g.setAttribute('aria-valuenow', Math.round(h.getBoundingClientRect().width)); };
      g.addEventListener('dblclick', auto);
      g.addEventListener('click', e => e.stopPropagation());
      g.addEventListener('keydown', e => {
        const st = e.shiftKey ? 64 : 16, cur = parseFloat(h.style.inlineSize) || h.getBoundingClientRect().width;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); setW(h, cur + (e.key === 'ArrowRight' ? st : -st), g); }
        else if (e.key === 'Home') { e.preventDefault(); setW(h, MIN, g); }
        else if (e.key === 'Enter') { e.preventDefault(); auto(); }
      });
    });
  }
  sync();
}

// Tablar xulqi (WAI-ARIA APG «Tabs», avtomatik faollashtirish): bosilsa yoki ← → Home End bilan tanlanadi (tik tablarda ↑ ↓),
// paneli ko'rsatiladi, qolganlari hidden; roving tabindex — faqat tanlangan tab Tab bilan fokus oladi.
// Qo'shimcha: yopiladigan tab ([data-fx-tab-close] tugma yoki Delete) va siljitish tugmalari (.fx-tabs__wrap ichida).
// Ulanish: <div class="fx-tabs" role="tablist" data-fx-tabs> … role="tab" aria-controls="panel-id".
// Dangasa panel (Ustoz 24.10, Mister Fox): panelda data-src — faqat ochilganda yuklanadi. HTML parcha panelga qöyiladi (içidagi FoxUI xulqlari
// «fx-init» bilan jonlanadi), JSON — panelda «fx-tab-data» hodisasi (detail.data), loyiha özi çizadi. Yuklaş paytida panel aria-busy="true":
// içidagi skelet 300 ms dan keyin körinadi (fx-skeleton). Oldindan yuklaş — siçqonça ustiga kelganda yoki fokusda; siçqonçasiz qurilmada
// böş paytda qöşni tablar. Javob keşda — qayta bosilsa tarmoq yöq. Faqat öz sayt manzili. Xato — panelda «Qayta uriniş».
// URL: tablist'da data-url="tab" — ?tab=<data-tab yoki id>; orqaga tugmasi va ulaşilgan havola öşa tabni oçadi.
const TABS_KESH = new Map(), TABS_ZAXIRA = new WeakMap();
const tabsOl = src => {
  const url = new URL(src, location.href);
  if (url.origin !== location.origin) return Promise.reject(new Error('boşqa manzil'));
  if (!TABS_KESH.has(url.href)) TABS_KESH.set(url.href, fetch(url.href, { headers: { Accept: 'text/html, application/json' } }).then(async r => {
    if (!r.ok) throw new Error(String(r.status));
    // yönaltiriş (redirect) boşqa manzilga olib ketsa — panelga qöyilmaydi (Oqil 24.10)
    if (r.url && new URL(r.url).origin !== location.origin) throw new Error('boşqa manzil');
    return /json/.test(r.headers.get('content-type') || '') ? { json: await r.json() } : { html: await r.text() };
  }).catch(e => { TABS_KESH.delete(url.href); throw e; }));
  return TABS_KESH.get(url.href);
};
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
function tabs(root) {
  const wrap = root.closest('.fx-tabs__wrap');
  const list = () => [...root.querySelectorAll('[role="tab"]')];
  const vertical = root.dataset.orientation === 'vertical';
  const panelOf = t => t && document.getElementById(t.getAttribute('aria-controls'));
  const kutiladi = p => p?.dataset.src && !['loaded', 'loading'].includes(p.dataset.state) ? p.dataset.src : null;
  const yukla = async p => {
    const src = kutiladi(p); if (!src) return;
    if (!TABS_ZAXIRA.has(p)) TABS_ZAXIRA.set(p, [...p.childNodes].map(n => n.cloneNode(true)));
    p.dataset.state = 'loading'; p.setAttribute('aria-busy', 'true');
    try {
      const r = await tabsOl(src);
      if ('json' in r) p.dispatchEvent(new CustomEvent('fx-tab-data', { bubbles: true, detail: { data: r.json, src } }));
      else p.innerHTML = r.html;
      p.dataset.state = 'loaded'; p.setAttribute('aria-busy', 'false');
      p.dispatchEvent(new CustomEvent('fx-init', { bubbles: true }));
    } catch {
      p.dataset.state = 'error'; p.removeAttribute('aria-busy');
      const box = document.createElement('div'), msg = document.createElement('span'), b = document.createElement('button');
      box.className = 'fx-tabs__error'; box.setAttribute('role', 'alert');
      msg.textContent = root.dataset.errorText || 'Yuklab bölmadi.';
      b.type = 'button'; b.className = 'fx-btn'; b.dataset.variant = 'secondary'; b.dataset.size = 'sm'; b.textContent = 'Qayta uriniş';
      b.addEventListener('click', () => { p.replaceChildren(...TABS_ZAXIRA.get(p).map(n => n.cloneNode(true))); p.dataset.state = ''; yukla(p); });
      box.append(msg, b); p.replaceChildren(box);
    }
  };
  const oldin = t => { const src = kutiladi(panelOf(t)); if (src) tabsOl(src).catch(() => {}); };
  const sensor = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches && !navigator.connection?.saveData;
  const qoshni = tab => { const all = list(), i = all.indexOf(tab); (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => { oldin(all[i + 1]); oldin(all[i - 1]); }); };
  const param = root.dataset.url, nomi = t => t.dataset.tab || t.id;
  const urlga = (tab, replace) => {
    if (!param) return;
    const u = new URL(location.href); if (u.searchParams.get(param) === nomi(tab)) return;
    u.searchParams.set(param, nomi(tab)); history[replace ? 'replaceState' : 'pushState'](history.state, '', u);
  };
  if (vertical) root.setAttribute('aria-orientation', 'vertical');
  const select = (tab, focus) => {
    if (!tab) return;
    for (const t of list()) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = panelOf(t);
      if (panel) panel.hidden = !on;
    }
    yukla(panelOf(tab));
    if (sensor) qoshni(tab);
    if (focus) tab.focus();
    if (wrap && focus !== undefined) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const close = tab => {
    const all = list(), i = all.indexOf(tab), wasSelected = tab.getAttribute('aria-selected') === 'true';
    document.getElementById(tab.getAttribute('aria-controls'))?.remove();
    (tab.closest('.fx-tabs__item') || tab).remove();
    root.dispatchEvent(new CustomEvent('fx-tab-close', { bubbles: true, detail: { id: tab.id } }));
    const rest = list();
    if (wasSelected && rest.length) { select(rest[Math.min(i, rest.length - 1)], true); urlga(rest[Math.min(i, rest.length - 1)], true); }
  };
  root.addEventListener('click', e => {
    const x = e.target.closest('[data-fx-tab-close]');
    if (x && root.contains(x)) { const t = (x.closest('.fx-tabs__item') || root).querySelector('[role="tab"]'); if (t) close(t); return; }
    const t = e.target.closest('[role="tab"]'); if (t && root.contains(t)) { select(t); urlga(t); }
  });
  root.addEventListener('pointerover', e => { const t = e.pointerType === 'mouse' && e.target.closest('[role="tab"]'); if (t && root.contains(t)) oldin(t); });
  root.addEventListener('focusin', e => { const t = e.target.closest('[role="tab"]'); if (t && root.contains(t)) oldin(t); });
  root.addEventListener('keydown', e => {
    const all = list(), i = all.indexOf(document.activeElement);
    if (i < 0) return;
    if (e.key === 'Delete' && all[i].closest('.fx-tabs__item')?.querySelector('[data-fx-tab-close]')) { e.preventDefault(); close(all[i]); return; }
    const rtl = getComputedStyle(root).direction === 'rtl';
    const [nx, pv] = vertical ? ['ArrowDown', 'ArrowUp'] : [rtl ? 'ArrowLeft' : 'ArrowRight', rtl ? 'ArrowRight' : 'ArrowLeft'];
    const next = { [nx]: i + 1, [pv]: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const t = all[(next + all.length) % all.length]; select(t, true); urlga(t);
  });
  if (wrap) {
    const prev = wrap.querySelector('[data-dir="prev"]'), nextB = wrap.querySelector('[data-dir="next"]');
    const sync = () => {
      const max = root.scrollWidth - root.clientWidth, x = Math.abs(root.scrollLeft);
      if (prev) prev.hidden = x < 1;
      if (nextB) nextB.hidden = max - x < 1;
    };
    for (const [b, d] of [[prev, -1], [nextB, 1]]) b?.addEventListener('click', () => root.scrollBy({ left: d * root.clientWidth * 0.6 }));
    root.addEventListener('scroll', sync, { passive: true });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(sync).observe(root);
    sync();
  }
  const boshi = list().find(t => t.getAttribute('aria-selected') === 'true') || list()[0];
  const urlTab = () => { const v = param && new URLSearchParams(location.search).get(param); return v && list().find(t => nomi(t) === v); };
  if (param) fxUlanLib.tingla(root, window, 'popstate', () => { if (root.isConnected) select(urlTab() || boshi); });
  select(urlTab() || boshi);
}

// Teg kiritish: Enter/vergul — qo'shadi, bo'sh maydonda Backspace — oxirgisini olib tashlaydi, joylangan matn bo'linadi, takror yo'q,
// fokus ketganda yozilgan matn teg bo'ladi. Ulanish: <div class="fx-tags" data-fx-tags data-max="8"> chiplar <input class="fx-tags__input"> <input type="hidden">.
function tags(root) {
  const input = root.querySelector('.fx-tags__input'); if (!input) return;
  const hidden = root.querySelector('input[type="hidden"]'), max = +root.dataset.max || Infinity;
  const live = document.createElement('span'); live.className = 'fx-sr-only'; live.setAttribute('aria-live', 'polite'); root.append(live);
  const chips = () => [...root.querySelectorAll('.fx-chip')];
  const sync = () => { const v = chips().map(c => c.dataset.value); if (hidden) hidden.value = v.join(','); root.toggleAttribute('data-full', v.length >= max); root.dispatchEvent(new CustomEvent('fx-tags-change', { bubbles: true, detail: { values: v } })); };
  const make = t => { const c = document.createElement('span'); c.className = 'fx-chip'; c.dataset.type = 'tag'; c.dataset.value = t; c.append(t + ' ');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-chip__remove'; b.setAttribute('aria-label', 'Olib taşlaş: ' + t); b.textContent = '×'; c.append(b); return c; };
  const add = raw => { const t = raw.trim(); if (!t || chips().length >= max || chips().some(c => c.dataset.value.toLocaleLowerCase('uz') === t.toLocaleLowerCase('uz'))) return false;
    input.before(make(t)); live.textContent = 'Qöşildi: ' + t; sync(); return true; };
  const remove = c => { live.textContent = 'Olib taşlandi: ' + c.dataset.value; c.remove(); sync(); };
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); if (add(input.value)) input.value = ''; else if (e.key === ',') input.value = input.value.replace(/,/g, ''); }
    else if (e.key === 'Backspace' && !input.value) { const l = chips().at(-1); if (l) remove(l); }
  });
  input.addEventListener('paste', e => { const t = e.clipboardData?.getData('text'); if (!t || !/[,;\n\t]/.test(t)) return; e.preventDefault(); for (const p of t.split(/[,;\n\t]+/)) add(p); });
  input.addEventListener('blur', () => { if (add(input.value)) input.value = ''; });
  root.addEventListener('click', e => { const b = e.target.closest('.fx-chip__remove'); if (b) { remove(b.closest('.fx-chip')); input.focus(); } else if (e.target === root) input.focus(); });
  sync();
}

// Terminal oynasi (4.74): <div class="fx-terminal" data-fx-terminal> … <pre class="fx-terminal__body"><span class="fx-terminal__line" data-kind="cmd|out|ok|err|info">
// Koʻrinishga kirganda: buyruq qatorlari harfma-harf yoziladi (CSS clip-path + steps; matn DOM'da toʻliq turadi), natija qatorlari
// ketma-ket chiqadi, oxirida kursor miltillaydi. data-speed — ms/harf (standart 45). [data-terminal="replay"] tugmasi qayta ijro etadi.
// Harakat kamaytirilsa yoki data-fx-motion="none" — hammasi darhol koʻrinadi. Ekrandan chiqsa kursor toʻxtaydi (data-paused).
function terminal(root) {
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
function textfx(root) {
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

// Mavzu almashtirgich xulqi: Yorug' / Qorong'i / Tizim. <html data-fx-scheme="light|dark"> o'rnatiladi, «Tizim»da atribut olib tashlanadi
// (qurilma sozlamasi ishlaydi). Tanlov localStorage'da "data-fx-scheme" kaliti ostida (sayt almashtirgichi bilan bir xil), boshqa
// almashtirgichlar bilan sinxron. Bitta tugma (data-cycle, masalan rels pastida — admin qobiği): bosilsa yoruğ ↔ qoronği, aria-pressed = qoronği.
// almashtirgichlar bilan sinxron. data-reveal="circle" — yangi mavzu tugmadan aylana boʻlib ochiladi. Ulanish: <div class="fx-segment fx-theme-switcher" data-fx-themeswitch> <button data-value="light|dark|system" aria-pressed>.
// Switch (Ustoz 25.10, RS namunasi; Nozim, Olim): <button role="switch" aria-checked data-cycle data-variant="switch"> — kun/tun, aria-checked = qoronği.
// Bola loyiha uçun (Olim): data-attr — html atributi (standart data-fx-scheme; masalan data-theme), data-store — localStorage kaliti
// (standart = atribut nomi; "none" — öqimaydi ham, yozmaydi ham: saqlaş loyihada, cookie yoki API). Boşlanğiç holat SSR'dagi html atributidan;
// har almaşuvda root'dan «fx-themeswitch» hodisasi çiqadi (bubbles, detail.scheme) — loyiha şunga saqlaydi.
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
function themeswitch(root) {
  // data-attr faqat data-* (Oqil 25.10): on* nomi html'da JS bölib bajarilmasin; class — html klasslarini öçirib yuboradi
  const ATTR_OK = /^data-[a-z0-9-]+$/, attr = root.dataset.attr;
  if (attr && !ATTR_OK.test(attr)) console.warn(`foxui themeswitch: data-attr="${attr}" qabul qilinmaydi (faqat data-*), data-fx-scheme işlatiladi`);
  const KEY = attr && ATTR_OK.test(attr) ? attr : 'data-fx-scheme', STORE = root.dataset.store || KEY, html = document.documentElement;
  const get = () => { if (STORE === 'none') return null; try { return localStorage.getItem(STORE); } catch { return null; } };
  const current = () => html.getAttribute(KEY) || 'system';
  const dark = () => current() === 'dark' || (current() === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  const sync = () => { if (root.hasAttribute('data-cycle')) return root.setAttribute(root.getAttribute('role') === 'switch' ? 'aria-checked' : 'aria-pressed', String(dark()));
    for (const b of root.querySelectorAll('[data-value]')) b.setAttribute('aria-pressed', String(b.dataset.value === current())); };
  // qiymatlar: light | dark | system + şu almaştirgiç tugmalarida e'lon qilingan loyiha qiymati (masalan Talk «hybrid», Ustoz 19.11) —
  // e'lon qilinmagan qiymat (eski localStorage, boşqa sahifa) atributga yozilmaydi
  const VAL = new Set(['light', 'dark', 'system', ...[...root.querySelectorAll('[data-value]')].map(b => b.dataset.value).filter(x => /^[a-z][a-z0-9-]{0,23}$/.test(x || ''))]);
  const apply = v => {
    if (v !== 'system' && VAL.has(v)) html.setAttribute(KEY, v); else html.removeAttribute(KEY);
    if (STORE !== 'none') try { localStorage.setItem(STORE, v); } catch {}
    root.dispatchEvent(new CustomEvent('fx-themeswitch', { bubbles: true, detail: { scheme: v } }));
    document.dispatchEvent(new CustomEvent('fx-scheme', { detail: v }));
  };
  const saved = get();
  if (VAL.has(saved)) { if (saved === 'system') html.removeAttribute(KEY); else html.setAttribute(KEY, saved); }
  // Aylana ochilish (4.30, data-reveal="circle"): yangi mavzu bosilgan tugmadan aylana boʻlib yoyiladi (View Transitions + clip-path)
  const reveal = (v, b) => {
    const cs = getComputedStyle(html), knob = parseFloat(cs.getPropertyValue('--fx-knob-motion')) || 0;
    const ms = parseFloat(cs.getPropertyValue('--fx-duration-slower')) * knob;
    if (root.dataset.reveal !== 'circle' || !document.startViewTransition || !ms || matchMedia('(prefers-reduced-motion: reduce)').matches || v === current()) return apply(v);
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    html.setAttribute('data-fx-vt-reveal', '');
    const t = document.startViewTransition(() => apply(v));
    t.ready.then(() => html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] },
      { duration: ms, easing: cs.getPropertyValue('--fx-ease-emphasized').trim() || 'ease-out', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    t.finished.finally(() => html.removeAttribute('data-fx-vt-reveal'));
  };
  const jonli = () => root.removeAttribute('data-fx-still');
  root.addEventListener('click', e => {
    jonli();
    if (root.hasAttribute('data-cycle')) return reveal(dark() ? 'light' : 'dark', root);
    const b = e.target.closest('[data-value]'); if (b && root.contains(b)) reveal(b.dataset.value, b);
  });
  fxUlanLib.tingla(root, document, 'fx-scheme', () => { jonli(); sync(); });
  // birinçi holat animatsiyasiz (19.11): statik saytda SSR qoronğini bilmaydi — tutqiç sahifa oçilişida joyiga sakraydi,
  // surilmaydi; animatsiya birinçi bosiş yoki boşqa almaştirgiçdan kelgan almaşuvda qaytadi
  root.setAttribute('data-fx-still', ''); sync();
}

// Aylanuvchi raqam (4-toʻlqin 4.35): qiymat oʻzgarganda raqamlar barabandek aylanadi (stat, count, currency).
// <span class="fx-ticker" data-fx-ticker data-value="126400000" [data-decimals="1"] [data-locale="ru-RU"] [data-from="0"]>126 400 000</span>
// Yangi qiymat: el.dataset.value = 131200000 (yoki el.setAttribute). Birinchi aylanish — element koʻrinish maydoniga kirganda.
// Ekran oʻquvchi faqat yakuniy qiymatni oʻqiydi (lentalar aria-hidden); harakat kamaytirilsa — raqam darhol almashadi.
function ticker(root) {
  const dec = Math.max(0, Math.min(6, parseInt(root.dataset.decimals || '0', 10) || 0));
  // Standart — oʻzbekcha format (126 400 000,5) qoʻlda: brauzer ICU'siz boʻlsa ham bir xil; data-locale berilsa — Intl
  const loc = root.dataset.locale;
  let nf = null;
  if (loc) try { nf = new Intl.NumberFormat(loc, { minimumFractionDigits: dec, maximumFractionDigits: dec }); } catch {}
  const uz = v => { const [i, f] = Math.abs(v).toFixed(dec).split('.'); return (v < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + (f ? ',' + f : ''); };
  const parse = s => { const v = parseFloat(String(s ?? '').replace(/[\s  ]/g, '').replace('−', '-').replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let value = parse(root.dataset.value) ?? parse(root.textContent) ?? 0;
  const sr = document.createElement('span'); sr.className = 'fx-sr-only';
  const track = document.createElement('span'); track.className = 'fx-ticker__track'; track.setAttribute('aria-hidden', 'true');
  root.replaceChildren(sr, track);
  let cols = []; // oʻngdan chapga: { el, reel, digit }
  const make = ch => {
    if (!/\d/.test(ch)) { const el = document.createElement('span'); el.className = 'fx-ticker__sym'; el.textContent = ch; return { el, ch }; }
    const el = document.createElement('span'); el.className = 'fx-ticker__digit';
    const reel = document.createElement('span'); reel.className = 'fx-ticker__reel';
    for (let d = 0; d <= 9; d++) { const s = document.createElement('span'); s.textContent = d; reel.append(s); }
    el.append(reel); return { el, reel, digit: true };
  };
  const draw = (str, roll) => {
    const chars = [...str].reverse();
    const next = chars.map((ch, i) => { const c = cols[i], d = /\d/.test(ch); return c && (d ? c.digit : c.ch === ch) ? c : make(ch); });
    track.replaceChildren(...next.slice().reverse().map(c => c.el));
    const set = () => next.forEach((c, i) => { if (c.digit) { c.el.style.setProperty('--_i', i); c.reel.style.setProperty('--_d', chars[i]); } });
    // yangi ustun 0 dan boshlab aylanishi uchun: avval chiziladi, keyingi kadrda qiymat qoʻyiladi
    if (roll && !still.matches) { track.getBoundingClientRect(); requestAnimationFrame(set); } else set();
    cols = next;
  };
  const text = v => nf ? nf.format(v).replace('-', '−') : uz(v);
  const show = (v, roll) => { sr.textContent = text(v); draw(text(v), roll); };
  const from = parse(root.dataset.from);
  let started = false;
  const start = () => { if (started) return; started = true; if (from != null && !still.matches) { draw(text(from), false); requestAnimationFrame(() => show(value, true)); } else show(value, true); };
  sr.textContent = text(value);
  if (from != null && typeof IntersectionObserver !== 'undefined' && !still.matches) {
    draw(text(from), false);
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); start(); } });
    io.observe(root);
  } else { started = true; show(value, false); }
  new MutationObserver(() => {
    const v = parse(root.dataset.value);
    if (v == null || v === value) return;
    const up = v > value; value = v;
    if (root.hasAttribute('data-trend')) root.dataset.tone = up ? 'up' : 'down';
    if (!started) { sr.textContent = text(v); return; }
    show(v, true);
  }).observe(root, { attributes: true, attributeFilter: ['data-value'] });
}

// 3D egilish (4.53): <article class="fx-card" data-fx-tilt> — kursor kartaning qaysi qismida boʻlsa, oʻsha tomon pastga egiladi.
// data-max — eng katta burchak (gradus, standart 10). Hisob kirishda bir marta olingan oʻlcham bilan, har harakatda sinxron
// (rAF'siz — eng yengil: ikki CSS oʻzgaruvchi). Faqat sichqoncha (pointerType=mouse; asosiy koʻrsatkich coarse boʻlsa oʻchiq); harakat kamaytirilsa,
// data-fx-motion="calm"/"none" boʻlsa — egilmaydi. Chiqishda 0 ga qaytadi (CSS prujina).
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
function tilt(root) {
  const max = +root.dataset.max || 10;
  const off = () => matchMedia('(pointer: coarse)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches || /^(none|calm)$/.test(root.closest('[data-fx-motion]')?.dataset.fxMotion || '');
  let box = null;
  const reset = () => {
    box = null; delete root.dataset.tilting;
    for (const p of ['--fx-tilt-x', '--fx-tilt-y', '--fx-tilt-gx', '--fx-tilt-gy']) root.style.removeProperty(p);
  };
  root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !off()) { box = root.getBoundingClientRect(); root.dataset.tilting = ''; } });
  root.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || off()) return;
    if (!box) { box = root.getBoundingClientRect(); root.dataset.tilting = ''; }
    const px = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)), py = Math.min(1, Math.max(0, (e.clientY - box.top) / box.height));
    root.style.setProperty('--fx-tilt-x', `${((0.5 - py) * 2 * max).toFixed(2)}deg`);
    root.style.setProperty('--fx-tilt-y', `${((px - 0.5) * 2 * max).toFixed(2)}deg`);
    root.style.setProperty('--fx-tilt-gx', `${Math.round(px * 100)}%`);
    root.style.setProperty('--fx-tilt-gy', `${Math.round(py * 100)}%`);
  });
  root.addEventListener('pointerleave', reset);
  fxUlanLib.tingla(root, window, 'scroll', () => { box = null; }, { passive: true });
}

// Vaqt maydoni (#5, 24 soatli): soat va daqiqa (ixtiyoriy soniya) segmentlari — har biri spinbutton. ↑ ↓ qiymat (daqiqa data-step qadami bilan),
// PgUp/PgDn katta qadam, Home/End chegara, raqam yozilsa keyingi segmentga oʻtadi, ← → segmentlar, Backspace tozalaydi. Hamma segment toʻlsa
// yashirin input «HH:MM» (yoki «HH:MM:SS») boʻladi va «change» yuboriladi. Ulanish: <div class="fx-timefield" data-fx-timefield data-name="vaqt" data-value="09:30" data-step="5" [data-seconds] aria-label="Boshlanish vaqti"></div>
// Segmentlar xulq tomonidan chiziladi (bor boʻlsa shu ishlatiladi). «fx-time» — ildizdan (detail.value).
function timefield(root) {
  if (root.fxSetTime) return;
  const secs = root.hasAttribute('data-seconds'), step = Math.max(1, +root.dataset.step || 1);
  const parts = [{ k: 'h', label: 'Soat', max: 23, step: 1 }, { k: 'm', label: 'Daqiqa', max: 59, step }, ...(secs ? [{ k: 's', label: 'Soniya', max: 59, step }] : [])];
  let hid = root.querySelector('input[type="hidden"]');
  if (!root.querySelector('.fx-timefield__seg')) {
    root.setAttribute('role', 'group');
    root.innerHTML = parts.map((p, i) => (i ? '<span class="fx-timefield__sep" aria-hidden="true">:</span>' : '') +
      `<input class="fx-timefield__seg" role="spinbutton" inputmode="numeric" autocomplete="off" maxlength="2" data-part="${p.k}" aria-label="${p.label}" aria-valuemin="0" aria-valuemax="${p.max}" placeholder="––">`).join('');
  }
  if (!hid) { hid = document.createElement('input'); hid.type = 'hidden'; if (root.dataset.name) hid.name = root.dataset.name; root.append(hid); }
  const segs = [...root.querySelectorAll('.fx-timefield__seg')], P = Object.fromEntries(parts.map(p => [p.k, p]));
  const pad = n => String(n).padStart(2, '0');
  const get = s => (s.value === '' ? null : +s.value);
  const paint = (s, v) => { s.value = v == null ? '' : pad(v); if (v == null) { s.removeAttribute('aria-valuenow'); s.setAttribute('aria-valuetext', 'bosh'); } else { s.setAttribute('aria-valuenow', v); s.setAttribute('aria-valuetext', pad(v)); } };
  function commit() {
    const vals = segs.map(get), ok = vals.every(v => v != null), v = ok ? vals.map(pad).join(':') : '';
    if (hid.value === v) return; hid.value = v;
    hid.dispatchEvent(new Event('change', { bubbles: true }));
    root.dispatchEvent(new CustomEvent('fx-time', { bubbles: true, detail: { value: v } }));
  }
  const setSeg = (s, v) => { paint(s, v); commit(); };
  let buf = '';
  segs.forEach((s, i) => {
    const p = P[s.dataset.part]; s.setAttribute('aria-valuetext', 'bosh');
    s.addEventListener('focus', () => { buf = ''; s.select(); });
    s.addEventListener('keydown', e => {
      const k = e.key, cur = get(s); let n = null;
      if (k === 'ArrowUp' || k === 'ArrowDown') {
        const d = k === 'ArrowUp' ? 1 : -1, st = p.step, top = Math.floor(p.max / st) * st;
        if (cur == null) n = d > 0 ? 0 : top;
        else if (d > 0) { n = (Math.floor(cur / st) + 1) * st; if (n > p.max) n = 0; }
        else { n = cur % st ? Math.floor(cur / st) * st : cur - st; if (n < 0) n = top; }
      } else if (k === 'PageUp' || k === 'PageDown') { const d = k === 'PageUp' ? 1 : -1, big = p.k === 'h' ? 6 : 10; n = (((cur ?? 0) + d * big) % (p.max + 1) + p.max + 1) % (p.max + 1); }
      else if (k === 'Home') n = 0; else if (k === 'End') n = p.max;
      else if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); buf = ''; return setSeg(s, null); }
      else if (k === 'ArrowLeft' && i > 0) { e.preventDefault(); return segs[i - 1].focus(); }
      else if (k === 'ArrowRight' && i < segs.length - 1) { e.preventDefault(); return segs[i + 1].focus(); }
      else if (/^\d$/.test(k) && !e.ctrlKey && !e.metaKey) {
        e.preventDefault(); const t = buf + k, v = +t;
        if (v > p.max) { buf = ''; return digit(s, i, +k, true); }
        if (t.length === 2 || v * 10 > p.max) { buf = ''; return digit(s, i, v, true); }
        buf = t; return digit(s, i, v, false);
      } else if (k.length === 1 && !e.ctrlKey && !e.metaKey) { e.preventDefault(); return; } else return;
      e.preventDefault(); buf = ''; setSeg(s, n);
    });
    s.addEventListener('input', () => { // mobil klaviatura: key «Unidentified» boʻlsa
      const d = s.value.replace(/\D/g, '').slice(-2); if (!d) return setSeg(s, null);
      const v = Math.min(+d, p.max); setSeg(s, v); if (d.length === 2 || v * 10 > p.max) segs[i + 1]?.focus();
    });
    s.addEventListener('blur', () => { buf = ''; const v = get(s); if (v != null) paint(s, v); });
  });
  function digit(s, i, v, done) { setSeg(s, v); if (done) segs[i + 1]?.focus(); else s.select(); }
  root.fxSetTime = t => { const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(t || ''); segs.forEach((s, i) => paint(s, m ? Math.min(+m[i + 1] || 0, P[s.dataset.part].max) : null)); commit(); };
  // Siferblat va roʻyxat (4.103): data-variant="dial" — telefon uchun soat siferblati (tashqi halqa 12, 1…11, ichki 00, 13…23; keyin daqiqa 00…55),
  // data-variant="list" — kompyuter uchun roʻyxat (data-list-step daqiqa, standart 15; data-from / data-to). Maydon yonidagi soat tugmasi popover ochadi.
  // Roʻyxat — APG listbox (↑ ↓ Home End, Enter tanlaydi); siferblat — radio guruh (← → / ↑ ↓ bir qadam, Enter/Boʻshliq tanlaydi: soat → daqiqa → yopiladi).
  const variant = root.dataset.variant;
  if ((variant === 'dial' || variant === 'list') && !root.querySelector('.fx-timefield__toggle')) {
    const pid = (root.id || 'fxt' + Math.random().toString(36).slice(2, 7)) + '-pick';
    const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'fx-timefield__toggle'; tg.setAttribute('popovertarget', pid);
    tg.setAttribute('aria-label', variant === 'dial' ? 'Siferblatdan tanlaş' : 'Röyxatdan tanlaş'); tg.setAttribute('aria-haspopup', variant === 'dial' ? 'dialog' : 'listbox'); tg.setAttribute('aria-expanded', 'false');
    tg.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 6v4l2.5 1.5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const pop = document.createElement('div'); pop.className = 'fx-popover fx-timefield__panel'; pop.id = pid; pop.setAttribute('popover', ''); pop.dataset.variant = variant;
    root.append(tg, pop);
    const cur = () => segs.map(get);
    const apply = (h, m) => { paint(segs[0], h); if (segs[1]) paint(segs[1], m); if (segs[2] && get(segs[2]) == null) paint(segs[2], 0); commit(); };
    if (variant === 'list') {
      const ls = Math.max(1, +root.dataset.listStep || 15), toMin = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
      const a = toMin(root.dataset.from) ?? 0, b = toMin(root.dataset.to) ?? 24 * 60 - ls;
      pop.setAttribute('role', 'listbox'); pop.setAttribute('aria-label', 'Vaqtni tanlang'); pop.tabIndex = -1;
      const opts = []; for (let t = a; t <= b; t += ls) opts.push(`<div class="fx-timefield__opt" role="option" id="${pid}-${t}" data-min="${t}" aria-selected="false">${pad(Math.floor(t / 60))}:${pad(t % 60)}</div>`);
      pop.innerHTML = opts.join('');
      const O = () => [...pop.querySelectorAll('[role="option"]')];
      const act = o => { for (const x of O()) x.toggleAttribute('data-active', x === o); if (o) { pop.setAttribute('aria-activedescendant', o.id); o.scrollIntoView?.({ block: 'nearest' }); } };
      pop.addEventListener('toggle', e => {
        tg.setAttribute('aria-expanded', String(e.newState === 'open')); if (e.newState !== 'open') return;
        const [h, m] = cur(), v = h == null ? null : h * 60 + (m ?? 0);
        for (const o of O()) o.setAttribute('aria-selected', String(+o.dataset.min === v));
        act(O().find(o => +o.dataset.min === v) || O().find(o => v != null && +o.dataset.min >= v) || O()[0]); pop.focus();
      });
      const pickO = o => { if (!o) return; apply(Math.floor(+o.dataset.min / 60), +o.dataset.min % 60); pop.hidePopover(); segs[0].focus(); };
      pop.addEventListener('click', e => pickO(e.target.closest('[role="option"]')));
      pop.addEventListener('keydown', e => {
        const L = O(), i = L.findIndex(o => o.hasAttribute('data-active')), k = e.key;
        const n = k === 'ArrowDown' ? i + 1 : k === 'ArrowUp' ? i - 1 : k === 'Home' ? 0 : k === 'End' ? L.length - 1 : k === 'PageDown' ? i + 4 : k === 'PageUp' ? i - 4 : null;
        if (n != null) { e.preventDefault(); act(L[Math.max(0, Math.min(L.length - 1, n))]); }
        else if (k === 'Enter' || k === ' ') { e.preventDefault(); pickO(L[i]); }
      });
    } else {
      pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Vaqtni siferblatdan tanlang');
      pop.innerHTML = '<div class="fx-timefield__readout"><button type="button" class="fx-timefield__unit" data-unit="h" aria-pressed="true"></button><span aria-hidden="true">:</span><button type="button" class="fx-timefield__unit" data-unit="m" aria-pressed="false"></button></div><div class="fx-timefield__face" role="radiogroup"><span class="fx-timefield__hand" aria-hidden="true"></span></div>';
      const face = pop.querySelector('.fx-timefield__face'), hand = face.firstElementChild, U = [...pop.querySelectorAll('.fx-timefield__unit')];
      let mode = 'h', H = 9, M = 0;
      const items = () => mode === 'h' ? [12, ...Array.from({ length: 11 }, (_, i) => i + 1), 0, ...Array.from({ length: 11 }, (_, i) => i + 13)] : Array.from({ length: 12 }, (_, i) => i * 5);
      const draw = (focus) => {
        U[0].textContent = pad(H); U[1].textContent = pad(M); U.forEach(u => u.setAttribute('aria-pressed', String(u.dataset.unit === mode)));
        U[0].setAttribute('aria-label', `Soat: ${pad(H)}`); U[1].setAttribute('aria-label', `Daqiqa: ${pad(M)}`);
        face.setAttribute('aria-label', mode === 'h' ? 'Soat' : 'Daqiqa'); face.dataset.mode = mode;
        const val = mode === 'h' ? H : M - (M % 5);
        face.replaceChildren(hand, ...items().map((v, i) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-timefield__num'; b.setAttribute('role', 'radio'); b.dataset.v = v;
          b.style.setProperty('--_i', i % 12); if (mode === 'h' && i >= 12) b.dataset.inner = '';
          b.textContent = mode === 'm' ? pad(v) : v === 0 ? '00' : String(v); b.setAttribute('aria-label', mode === 'h' ? `${pad(v)} soat` : `${pad(v)} daqiqa`);
          b.setAttribute('aria-checked', String(v === val)); b.tabIndex = v === val ? 0 : -1; return b;
        }));
        const idx = items().indexOf(val); hand.style.setProperty('--_i', idx % 12); hand.toggleAttribute('data-inner', mode === 'h' && idx >= 12);
        if (focus) face.querySelector('[tabindex="0"]')?.focus();
      };
      pop.addEventListener('toggle', e => {
        tg.setAttribute('aria-expanded', String(e.newState === 'open')); if (e.newState !== 'open') return;
        const [h, m] = cur(); H = h ?? 9; M = m ?? 0; mode = 'h'; draw(true);
      });
      const choose = v => {
        if (mode === 'h') { H = v; apply(H, M); mode = 'm'; draw(true); }
        else { M = v; apply(H, M); pop.hidePopover(); segs[1]?.focus(); }
      };
      face.addEventListener('click', e => { const b = e.target.closest('.fx-timefield__num'); if (b) choose(+b.dataset.v); });
      pop.addEventListener('click', e => { const u = e.target.closest('.fx-timefield__unit'); if (u) { mode = u.dataset.unit; draw(true); } });
      face.addEventListener('keydown', e => {
        const b = e.target.closest('.fx-timefield__num'); if (!b) return;
        const L = items(), i = L.indexOf(+b.dataset.v), k = e.key;
        const d = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 0;
        if (d) { e.preventDefault(); const sorted = [...L].sort((x, y) => x - y), j = (sorted.indexOf(+b.dataset.v) + d + sorted.length) % sorted.length; if (mode === 'h') H = sorted[j]; else M = sorted[j]; apply(H, M); draw(true); }
        else if (k === 'Enter' || k === ' ') { e.preventDefault(); choose(+b.dataset.v); }
      });
    }
  }
  const init = root.dataset.value; if (init) { const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(init); if (m) { segs.forEach((s, i) => paint(s, Math.min(+m[i + 1] || 0, P[s.dataset.part].max))); hid.value = segs.map(get).map(pad).join(':'); } }
  else segs.forEach(s => { const v = get(s); paint(s, v); });
}

// Tooltip guruhi (4-toʻlqin 4.166; Radix skipDelayDuration, Fluent, React Aria): ikon-tugmalar qatorida bitta tooltip ochilgach, qoʻshni
// tugmaga oʻtilganda keyingisi kechikishsiz chiqadi; guruhdan chiqilgach data-skip (standart 300 ms) oʻtsa — yana odatdagi kechikish.
// Esc ochiq tooltipni yopadi (WCAG 1.4.13 — yopish mumkin), sichqoncha/fokus ketguncha qaytib chiqmaydi.
// Ulanish: <div class="fx-tip-group" data-fx-tip> ichida .fx-tip lar; yoki bitta <span class="fx-tip" data-fx-tip> (faqat Esc).
// CSS'siz holat: guruhda data-warm («isigan» — kechikishsiz), tooltipda data-dismissed.
function tip(root) {
  const ms = v => { v = String(v).trim(); return v.endsWith('ms') ? parseFloat(v) : v.endsWith('s') ? parseFloat(v) * 1000 : parseFloat(v) || 0; };
  const delay = () => ms(getComputedStyle(root).getPropertyValue('--fx-duration-delay-tip')) || 400;
  const skip = () => (root.dataset.skip ? +root.dataset.skip : 300);
  let warmT = 0, coolT = 0;
  const active = () => root.querySelector('.fx-tip:hover, .fx-tip:focus-within');
  const enter = t => {
    clearTimeout(coolT);
    if (root.hasAttribute('data-warm')) return;
    clearTimeout(warmT);
    warmT = setTimeout(() => { if (t.matches(':hover, :focus-within') || t.hasAttribute('data-pointer')) root.setAttribute('data-warm', ''); }, delay());
  };
  const leave = () => {
    clearTimeout(warmT); clearTimeout(coolT);
    coolT = setTimeout(() => { if (!active() && !root.querySelector('.fx-tip[data-pointer]')) root.removeAttribute('data-warm'); }, skip());
  };
  const tipOf = e => e.target.closest?.('.fx-tip');
  root.addEventListener('pointerover', e => { const t = tipOf(e); if (!t || t.contains(e.relatedTarget)) return; t.setAttribute('data-pointer', ''); enter(t); });
  root.addEventListener('pointerout', e => { const t = tipOf(e); if (!t || t.contains(e.relatedTarget)) return; t.removeAttribute('data-pointer'); t.removeAttribute('data-dismissed'); leave(); });
  root.addEventListener('focusin', e => { const t = tipOf(e); if (t) enter(t); });
  root.addEventListener('focusout', e => { const t = tipOf(e); if (!t || t.contains(e.relatedTarget)) return; t.removeAttribute('data-dismissed'); leave(); });
  root.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const t = tipOf(e) || active(); if (!t || t.hasAttribute('data-dismissed')) return;
    t.setAttribute('data-dismissed', ''); e.preventDefault(); e.stopPropagation(); // dialog ichida boʻlsa — avval faqat tooltip yopilsin
  });
}

// Telegram Mini App rejimi (Tojir 02.11, Task #799 — Tekinmart e'loni Telegram ičida). Ulaniş: <html data-fx-tma> (+ loyiha özi
// telegram-web-app.js ni ulaydi — FoxUI taşqi skript yuklamaydi). Telegram'dan taşqarida (WebApp yöq yoki initData böş) — heç narsa qilmaydi:
// şu sahifa saytda oddiy forma bölib qoladi.
// Telegram ičida:
//   • <html data-fx-tma-on>, data-fx-scheme = Telegram colorScheme (light | dark), themeChanged'da yangilanadi;
//   • ranglar: themeParams → FoxUI semantik tokenlari. data-fx-tma — neytral sirtlar va matn (bg, secondary_bg, section_bg, text, hint):
//     brend (libos) rangi qoladi; data-fx-tma="toliq" — tugma va havola ham Telegram rangida (button, button_text, link, destructive_text);
//   • safe-area: Telegram'ning --tg-safe-area-inset-* va --tg-content-safe-area-inset-* öziga qöyiladi (components/tma.css);
//   • <form data-fx-tma-main="E'lonni joylaş"> — Telegram'ning pastki tugmasi (MainButton) şu matn bilan; bosilsa form.requestSubmit();
//     forma yaroqsiz bölsa tugma nofaol; formaning öz submit tugmasi yaşirinadi. Yuborilganda — tugmada jarayon;
//   • data-fx-tma-back="/yöl" (istalgan element, birinçisi) — BackButton: yölga yoki (qiymat böş) history.back();
//   • haptic: hodisalar fx-tma-ok / fx-tma-xato (document'ga yoki istalgan elementdan, bubbles) — tebraniş va tugmadagi jarayon töxtaydi;
//     yoki window.fxTma.haptic('success' | 'error' | 'warning'). Forma brauzer tekşiruvidan ötmasa — xato tebranişi.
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
function tma(root) {
  const W = window.Telegram?.WebApp;
  if (!W || (!W.initData && (!W.platform || W.platform === 'unknown'))) return;
  const html = document.documentElement;
  html.setAttribute('data-fx-tma-on', '');
  try { W.ready(); W.expand?.(); } catch {}
  const toliq = (root.getAttribute('data-fx-tma') || html.getAttribute('data-fx-tma')) === 'toliq';
  const NEYTRAL = { bg_color: ['--fx-bg-page'], secondary_bg_color: ['--fx-bg-subtle', '--fx-bg-muted'], section_bg_color: ['--fx-bg-surface', '--fx-bg-field'],
    text_color: ['--fx-text-primary'], hint_color: ['--fx-text-tertiary'], subtitle_text_color: ['--fx-text-secondary'] };
  const BREND = { button_color: ['--fx-bg-brand-solid'], button_text_color: ['--fx-text-on-brand'], link_color: ['--fx-text-brand'], destructive_text_color: ['--fx-fg-error'] };
  const HEX = /^#[0-9a-f]{6}$/i;
  const mavzu = () => {
    html.setAttribute('data-fx-scheme', W.colorScheme === 'dark' ? 'dark' : 'light');
    const tp = W.themeParams || {};
    for (const [k, vars] of Object.entries({ ...NEYTRAL, ...(toliq ? BREND : {}) })) for (const v of vars) { if (HEX.test(tp[k] || '')) html.style.setProperty(v, tp[k]); else html.style.removeProperty(v); }
    try { if (HEX.test(tp.bg_color || '')) { W.setHeaderColor?.('bg_color'); W.setBackgroundColor?.('bg_color'); } } catch {}
  };
  mavzu(); W.onEvent?.('themeChanged', mavzu);
  // bitta harakatda bir marta (reportValidity har yaroqsiz maydonda «invalid» beradi)
  let oxirgi = 0;
  const haptic = t => { const n = Date.now(); if (t === 'error' && n - oxirgi < 400) return; oxirgi = n; try { W.HapticFeedback?.notificationOccurred(t); } catch {} };
  // pastki tugma — sahifadagi birinçi form[data-fx-tma-main]
  const form = document.querySelector('form[data-fx-tma-main]'), MB = W.MainButton;
  let qaytaOlch = () => {};
  if (form && MB) {
    MB.setText(form.getAttribute('data-fx-tma-main') || 'Yuboriş');
    // Holat — faqat özgarganda va kadrda bir marta (Tojir 14.11, Tekinmart Android: har harfda enable/disable → postEvent → Telegram
    // qayta çizadi, klaviatura qotib harf va probel yöqolardi). Bir xil holatda Telegram'ga heç narsa yuborilmaydi.
    let yaroqli = null, kadr = 0;
    const qoy = () => { kadr = 0; try { const v = form.checkValidity(); if (v === yaroqli) return; yaroqli = v; if (v) MB.enable(); else MB.disable(); } catch {} };
    const holat = () => { if (!kadr) kadr = requestAnimationFrame(qoy); };
    // javobdan keyin forma tozalangan (reset — input bermaydi) yoki maydon özgargan bölişi mumkin: holat qaytadan ölçanadi
    qaytaOlch = () => { yaroqli = null; holat(); };
    qoy(); MB.show();
    const bos = () => { if (!form.checkValidity()) { form.reportValidity(); haptic('error'); return; } form.requestSubmit(); };
    MB.onClick(bos);
    form.addEventListener('input', holat); form.addEventListener('change', holat);
    form.addEventListener('submit', e => { if (!e.defaultPrevented || form.hasAttribute('data-fx-tma-kutish')) MB.showProgress?.(false); }, true);
    form.addEventListener('invalid', () => haptic('error'), true);
  }
  const tugadi = t => () => { haptic(t); try { MB?.hideProgress?.(); } catch {} qaytaOlch(); };
  fxUlanLib.tingla(root, document, 'fx-tma-ok', tugadi('success')); fxUlanLib.tingla(root, document, 'fx-tma-xato', tugadi('error'));
  // orqaga
  const back = document.querySelector('[data-fx-tma-back]'), BB = W.BackButton;
  if (back && BB) { const yol = back.getAttribute('data-fx-tma-back'); BB.show(); BB.onClick(() => { if (yol && /^\/(?!\/)/.test(yol) && !yol.includes('\\')) location.assign(yol); else history.back(); }); }
  window.fxTma = { haptic, W };
}

// Toaster (2.82–2.86): toast hududi. Andoza — bitta toast (yangisi eskisini almashtiradi, WDS qoidasi); data-stack — ustma-ust yigʻiladi
// (ko‘pi bilan data-max, andoza 3), data-timer — qolgan vaqt chizigʻi, data-swipe — yon tomonga siljitib yopish. Hover/fokusda taymer toʻxtaydi.
// API: fxToast({ text, tone: success|warning|error|loading, action: { label, onClick }, duration }) → { dismiss(), update(opts) };
//      fxToast.promise(promise, { loading, success, error }); fxToast.dismiss(); duration 0 — oʻzi yopilmaydi.
// Ulanish: <div class="fx-toaster" data-fx-toaster data-stack data-timer data-swipe data-placement="bottom-end"></div> (boʻlmasa, birinchi chaqiruvda yaratiladi).
function toaster(root) {
  if (root._fxToaster) return root._fxToaster;
  const has = a => root.hasAttribute(a), stack = has('data-stack'), swipe = has('data-swipe'), timer = has('data-timer');
  const max = Number(root.dataset.max) || 3, base = Number(root.dataset.duration) || 5000;
  root.popover = 'manual';
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', root.getAttribute('aria-label') || 'Xabarlar');
  root.setAttribute('aria-live', 'polite');
  const live = () => [...root.children].filter(t => t.dataset.state !== 'leaving');
  const reindex = () => { live().forEach((t, i) => t.style.setProperty('--_i', i)); if (!live().length && root.matches(':popover-open')) root.hidePopover(); };
  const remove = (el, now) => {
    clearTimeout(el._t);
    if (el.dataset.state === 'leaving') return;
    el.dataset.state = 'leaving';
    reindex();
    const done = () => { el.remove(); reindex(); };
    now ? done() : (el.addEventListener('transitionend', done, { once: true }), setTimeout(done, 400));
  };
  const arm = (el, ms) => {
    clearTimeout(el._t);
    el._left = ms; el._at = Date.now();
    el.querySelector('.fx-toast__timer')?.remove();
    if (!ms) return;
    el._t = setTimeout(() => remove(el), ms);
    if (timer) { const bar = document.createElement('span'); bar.className = 'fx-toast__timer'; bar.style.setProperty('--_ms', ms + 'ms'); bar.setAttribute('aria-hidden', 'true'); el.append(bar); }
  };
  const pauseAll = () => { for (const el of live()) if (el._left && el._t) { clearTimeout(el._t); el._t = 0; el._left -= Date.now() - el._at; el.dataset.paused = ''; } };
  const resumeAll = () => { for (const el of live()) if (el._left && !el._t) { delete el.dataset.paused; el._at = Date.now(); el._t = setTimeout(() => remove(el), Math.max(el._left, 1000)); } };
  root.addEventListener('pointerenter', pauseAll);
  root.addEventListener('pointerleave', resumeAll);
  root.addEventListener('focusin', pauseAll);
  root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) resumeAll(); });

  const render = (el, o) => {
    delete el.dataset.tone;
    if (o.tone) el.dataset.tone = o.tone;
    el.setAttribute('role', o.tone === 'error' ? 'alert' : 'status');
    el.replaceChildren();
    const text = document.createElement('span'); text.className = 'fx-toast__text'; text.textContent = o.text ?? ''; el.append(text);
    if (o.action?.label) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-toast__action'; b.textContent = o.action.label;
      b.addEventListener('click', () => { o.action.onClick?.(); remove(el); });
      el.append(b);
    }
  };
  const duration = o => o.duration ?? (o.tone === 'loading' ? 0 : o.action ? Math.max(base, 8000) : base);

  function add(o) {
    o = typeof o === 'string' ? { text: o } : { ...o };
    if (!stack) for (const t of live()) remove(t, true);
    const el = document.createElement('div');
    el.className = 'fx-toast';
    render(el, o);
    root.prepend(el);
    if (stack) for (const t of live().slice(max)) remove(t);
    reindex();
    if (!root.matches(':popover-open')) root.showPopover();
    arm(el, duration(o));
    if (swipe) enableSwipe(el);
    return { el, dismiss: () => remove(el), update(n) { n = { ...o, ...(typeof n === 'string' ? { text: n } : n) }; o = n; render(el, n); arm(el, duration(n)); } };
  }
  function enableSwipe(el) {
    let x0 = null;
    el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; x0 = e.clientX; el.setPointerCapture(e.pointerId); el.dataset.dragging = ''; });
    el.addEventListener('pointermove', e => { if (x0 !== null) el.style.setProperty('--_dx', (e.clientX - x0) + 'px'); });
    const end = e => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null; delete el.dataset.dragging;
      if (Math.abs(dx) > el.offsetWidth * 0.35) { el.style.setProperty('--_dx', (dx > 0 ? 1 : -1) * el.offsetWidth + 'px'); remove(el); }
      else el.style.removeProperty('--_dx');
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  root.addEventListener('keydown', e => { if (e.key === 'Escape') for (const t of live()) remove(t); });
  return (root._fxToaster = { add, clear: () => live().forEach(t => remove(t)) });
}

function fxToasterRoot() {
  let r = document.querySelector('[data-fx-toaster]');
  if (!r) { r = document.createElement('div'); r.className = 'fx-toaster'; r.setAttribute('data-fx-toaster', ''); document.body.append(r); }
  if (!(r.dataset.fxReady || '').split(' ').includes('toaster')) r.dataset.fxReady = ((r.dataset.fxReady || '') + ' toaster').trim();   // har çaqiruvda qayta qöşilmasin
  return toaster(r);
}
if (typeof window !== 'undefined' && !window.fxToast) {
  const fn = o => fxToasterRoot().add(o);
  fn.dismiss = () => fxToasterRoot().clear();
  fn.promise = (p, m) => {
    const t = fn({ text: m.loading, tone: 'loading' }), pick = (v, x) => (typeof v === 'function' ? v(x) : v);
    Promise.resolve(p).then(v => t.update({ text: pick(m.success, v), tone: 'success' }), err => t.update({ text: pick(m.error, err), tone: 'error' }));
    return p;
  };
  window.fxToast = fn;
}

// Mundarija xulqi (scroll-spy): havolalar ko'rsatgan sarlavhalar IntersectionObserver bilan kuzatiladi; ekran tepasiga eng yaqin
// ko'rinayotgan bo'lim aria-current="location" oladi. Bo'limlar orasida (hech biri ko'rinmasa) oxirgi o'tilgani qoladi.
// Havola bosilsa — tekis siljish (reduced-motion bo'lsa darhol) va fokus sarlavhaga. Ulanish: <nav class="fx-toc" data-fx-toc> <a class="fx-toc__link" href="#id">.
function toc(root) {
  const links = [...root.querySelectorAll('a[href^="#"]')];
  const items = links.map(a => ({ a, h: document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))) })).filter(x => x.h);
  if (!items.length || typeof IntersectionObserver === 'undefined') return;
  const seen = new Set();
  const mark = a => { for (const x of items) { if (x.a === a) x.a.setAttribute('aria-current', 'location'); else x.a.removeAttribute('aria-current'); } };
  const io = new IntersectionObserver(entries => {
    for (const e of entries) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
    const top = items.find(x => seen.has(x.h));
    if (top) mark(top.a);
    else {
      // hech biri ko'rinmaydi: tepada qolgan oxirgi sarlavha
      const above = items.filter(x => x.h.getBoundingClientRect().top < 0).pop();
      if (above) mark(above.a);
    }
  }, { rootMargin: '0px 0px -65% 0px' });
  for (const x of items) io.observe(x.h);
  root.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), x = a && items.find(i => i.a === a);
    if (!x) return;
    e.preventDefault();
    x.h.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', a.getAttribute('href'));
    mark(a);
  });
}

// Toggle guruhi: data-mode="single" (standart) — bittasi bosiq, qayta bosilsa yechiladi (data-required bo'lsa yechilmaydi);
// data-mode="multi" — bir nechtasi. Strelkalar fokusni siljitadi (roving). Ulanish: <div class="fx-togglegroup" role="group" data-fx-togglegroup>.
function togglegroup(root) {
  const items = () => [...root.querySelectorAll('button.fx-togglegroup__item')]; if (!items().length) return;
  const multi = root.dataset.mode === 'multi';
  const rove = f => { for (const b of items()) b.tabIndex = b === f ? 0 : -1; };
  rove(items().find(b => b.getAttribute('aria-pressed') === 'true') || items()[0]);
  const emit = () => root.dispatchEvent(new CustomEvent('fx-togglegroup-change', { bubbles: true, detail: { values: items().filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.value || b.textContent.trim()) } }));
  root.addEventListener('click', e => {
    const b = e.target.closest('button.fx-togglegroup__item'); if (!b || b.disabled) return;
    const on = b.getAttribute('aria-pressed') === 'true';
    if (multi) b.setAttribute('aria-pressed', String(!on));
    else { if (on && root.hasAttribute('data-required')) return; for (const x of items()) x.setAttribute('aria-pressed', String(x === b && !on)); }
    rove(b); emit();
  });
  root.addEventListener('keydown', e => {
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], l = items().filter(b => !b.disabled), i = l.indexOf(document.activeElement);
    if (k && i >= 0) { e.preventDefault(); const n = l[(i + k + l.length) % l.length]; rove(n); n.focus(); }
  });
}

// Vositalar paneli (WAI-ARIA APG «Toolbar»): butun panel — bitta Tab nuqtasi (roving tabindex), ← → (tik panelda ↑ ↓) harakatlantiradi,
// Home/End — birinchi/oxirgi. Faqat faol (disabled/hidden emas) elementlar. Ulanish: <div class="fx-toolbar" role="toolbar" aria-label data-fx-toolbar>.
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
function toolbar(root) {
  const items = () => [...root.querySelectorAll('button, a[href], input, select, [tabindex]')].filter(el => !el.disabled && !el.hidden && !el.closest('[hidden]') && el.getAttribute('aria-disabled') !== 'true');
  const vertical = root.getAttribute('aria-orientation') === 'vertical';
  const setCurrent = el => { for (const x of items()) x.tabIndex = x === el ? 0 : -1; };
  setCurrent(items()[0]);
  root.addEventListener('focusin', e => { if (items().includes(e.target)) setCurrent(e.target); });
  root.addEventListener('keydown', e => {
    const list = items(), i = list.indexOf(document.activeElement);
    if (i < 0) return;
    const [prev, next] = vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
    let to = -1;
    if (e.key === next) to = (i + 1) % list.length;
    else if (e.key === prev) to = (i - 1 + list.length) % list.length;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = list.length - 1;
    if (to < 0) return;
    e.preventDefault(); setCurrent(list[to]); list[to].focus();
  });
  // tanlov paneli (4.158): data-variant="bubble" data-for="<maydon id>" — maydonda matn tanlansa tanlov ustida chiqadi; Alt+F10 — panelga fokus,
  // Esc — panel yashirinadi va fokus maydonga qaytadi
  const field = root.dataset.variant === 'bubble' && document.getElementById(root.dataset.for || '');
  if (field) {
    root.hidden = true;
    const range = () => { const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null; const r = s.getRangeAt(0); return field.contains(r.commonAncestorContainer) ? r : null; };
    const place = r => {
      const b = r.getBoundingClientRect(); root.hidden = false;
      const w = root.offsetWidth, h = root.offsetHeight, m = 8;
      root.style.setProperty('--_x', `${Math.min(Math.max(m, b.left + b.width / 2 - w / 2), innerWidth - w - m)}px`);
      root.style.setProperty('--_y', `${b.top - h - m > m ? b.top - h - m : b.bottom + m}px`);
    };
    fxUlanLib.tingla(root, document, 'selectionchange', () => { if (root.contains(document.activeElement)) return; const r = range(); if (r) place(r); else root.hidden = true; });
    field.addEventListener('keydown', e => { if (e.altKey && e.key === 'F10' && !root.hidden) { e.preventDefault(); const f = items()[0]; setCurrent(f); f?.focus(); } });
    root.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); root.hidden = true; field.focus(); } });
    root.addEventListener('mousedown', e => e.preventDefault()); // tanlov yoʻqolmasin
  }
}

// Tanishuv turi (product tour): qadamlar manbasi `.fx-tour__steps > li[data-target="#id yoki selektor"]` (h3 + p). Ildiz `.fx-tour[hidden]` + data-fx-tour.
// Boshlash: <button data-fx-tour-start="ildiz-id"> yoki root.fxTour.start(). Keyingi/Oldingi/Oʻtkazib yuborish; Esc yopadi, ← → qadam almashtiradi.
// Hodisa: `fx-tour-step` (detail.index), `fx-tour-end` (detail.completed). Nishon yoʻq boʻlsa qadam markazda ochiladi.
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
function tour(root) {
  const steps = [...root.querySelectorAll('.fx-tour__steps > li')];
  if (!steps.length) return;
  const spot = Object.assign(document.createElement('div'), { className: 'fx-tour__spot' }); spot.setAttribute('aria-hidden', 'true');
  const card = document.createElement('div'); card.className = 'fx-tour__card'; card.tabIndex = -1; card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'false');
  card.innerHTML = '<span class="fx-tour__count" aria-live="polite"></span><h3 class="fx-tour__title"></h3><p class="fx-tour__text"></p><div class="fx-tour__dots" aria-hidden="true"></div>' +
    '<div class="fx-tour__actions"><button type="button" class="fx-btn fx-tour__skip" data-variant="ghost" data-size="sm" data-act="skip">Ötkazib yuboriş</button>' +
    '<button type="button" class="fx-btn" data-variant="outline" data-size="sm" data-act="prev">Oldingi</button><button type="button" class="fx-btn" data-variant="primary" data-size="sm" data-act="next">Keyingi</button></div>';
  root.append(spot, card);
  const $ = s => card.querySelector(s), dots = $('.fx-tour__dots');
  steps.forEach(() => dots.append(Object.assign(document.createElement('span'), { className: 'fx-tour__dot' })));
  let i = 0, opener = null;
  const pad = 6;
  const place = () => {
    const st = steps[i], t = st.dataset.target ? document.querySelector(st.dataset.target) : null;
    const vw = innerWidth, vh = innerHeight;
    root.toggleAttribute('data-centered', !t);
    let r = t ? t.getBoundingClientRect() : { left: vw / 2, top: vh / 2, width: 0, height: 0, bottom: vh / 2, right: vw / 2 };
    if (t) { root.style.setProperty('--fx-tour-x', `${r.left - pad}px`); root.style.setProperty('--fx-tour-y', `${r.top - pad}px`); root.style.setProperty('--fx-tour-w', `${r.width + pad * 2}px`); root.style.setProperty('--fx-tour-h', `${r.height + pad * 2}px`); }
    else { root.style.setProperty('--fx-tour-x', `${vw / 2}px`); root.style.setProperty('--fx-tour-y', `${vh / 2}px`); root.style.setProperty('--fx-tour-w', '0px'); root.style.setProperty('--fx-tour-h', '0px'); }
    const cw = card.offsetWidth, ch = card.offsetHeight, gap = 14;
    let cx, cy;
    if (!t) { cx = (vw - cw) / 2; cy = (vh - ch) / 2; }
    else {
      cy = r.bottom + pad + gap; if (cy + ch > vh - 8) cy = r.top - pad - gap - ch; if (cy < 8) cy = Math.min(Math.max(8, vh - ch - 8), r.bottom + gap);
      cx = Math.min(Math.max(8, r.left), vw - cw - 8);
    }
    root.style.setProperty('--fx-tour-cx', `${cx}px`); root.style.setProperty('--fx-tour-cy', `${cy}px`);
  };
  const show = n => {
    i = Math.max(0, Math.min(steps.length - 1, n)); const st = steps[i];
    $('.fx-tour__count').textContent = `${i + 1} / ${steps.length}`;
    $('.fx-tour__title').textContent = st.querySelector('h3')?.textContent || ''; $('.fx-tour__text').textContent = st.querySelector('p')?.textContent || '';
    card.setAttribute('aria-label', $('.fx-tour__title').textContent);
    [...dots.children].forEach((d, k) => k === i ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current'));
    $('[data-act="prev"]').hidden = i === 0; $('[data-act="next"]').textContent = i === steps.length - 1 ? 'Tugatiş' : 'Keyingi'; $('[data-act="skip"]').hidden = i === steps.length - 1;
    const t = st.dataset.target ? document.querySelector(st.dataset.target) : null;
    t?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    place(); $('[data-act="next"]').focus({ preventScroll: true });
    root.dispatchEvent(new CustomEvent('fx-tour-step', { bubbles: true, detail: { index: i } }));
  };
  const end = completed => { root.hidden = true; removeEventListener('resize', place); removeEventListener('scroll', place, true); root.dispatchEvent(new CustomEvent('fx-tour-end', { bubbles: true, detail: { completed } })); opener?.focus?.(); opener = null; };
  const start = (from, at = 0) => { opener = from || document.activeElement; root.hidden = false; root.setAttribute('data-snap', ''); addEventListener('resize', place); addEventListener('scroll', place, true); show(at); requestAnimationFrame(() => requestAnimationFrame(() => root.removeAttribute('data-snap'))); }; // swap-ok: tur davomida, end'da olinadi
  card.addEventListener('click', e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a === 'next') (i === steps.length - 1 ? end(true) : show(i + 1)); else if (a === 'prev') show(i - 1); else if (a === 'skip') end(false); });
  root.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); end(false); } else if (e.key === 'ArrowRight' && e.target === card) show(i + 1); else if (e.key === 'ArrowLeft' && e.target === card) show(i - 1); });
  // Boshlash tugmasi yoki puls nuqta (beacon, 4.161): data-tour-step="2" — shu qadamdan; nuqta bosilgach «koʻrildi» (data-seen) boʻladi
  fxUlanLib.tingla(root, document, 'click', e => { const b = e.target.closest('[data-fx-tour-start]'); if (!b || b.dataset.fxTourStart !== root.id) return; if (b.classList.contains('fx-tour__beacon')) b.setAttribute('data-seen', ''); start(b, Math.max(0, (+b.dataset.tourStep || 1) - 1)); });
  root.fxTour = { start: (at = 0) => start(null, at), end: () => end(false) };
  root.hidden = true;
}

// Tracker (4.129): <div class="fx-tracker" data-fx-tracker> … <ol class="fx-tracker__bars" aria-label> <li class="fx-tracker__bar" data-status="ok|warn|down|none"
// aria-label="12-okt: ishladi, 100 %"> … Bitta Tab nuqtasi (roving tabindex), ← → Home End bilan kunlar boʻylab yuradi, maslahat (role=tooltip,
// aria-describedby) hover va fokusda chiqadi, Esc yopadi. Matn — aria-label (yoki data-tip), rang yolgʻiz belgi emas.
function tracker(root) {
  const box = root.querySelector('.fx-tracker__bars'); if (!box) return;
  const bars = [...box.querySelectorAll('.fx-tracker__bar')];
  const tip = Object.assign(document.createElement('div'), { className: 'fx-tracker__tip', hidden: true, id: `fx-trk-${Math.random().toString(36).slice(2, 8)}` });
  tip.setAttribute('role', 'tooltip'); box.append(tip);
  const text = b => b.dataset.tip || b.getAttribute('aria-label') || '';
  const show = b => {
    if (!b) { tip.hidden = true; return; }
    tip.textContent = text(b); tip.hidden = false;
    const bw = box.clientWidth, tw = tip.offsetWidth, x = b.offsetLeft + b.offsetWidth / 2;
    tip.style.insetInlineStart = `${Math.min(Math.max(x - tw / 2, 0), Math.max(bw - tw, 0))}px`;
    for (const x of bars) x.toggleAttribute('aria-describedby', false);
    b.setAttribute('aria-describedby', tip.id);
  };
  const go = (i, focus = true) => { const b = bars[(i + bars.length) % bars.length]; for (const x of bars) x.tabIndex = x === b ? 0 : -1; if (focus) b.focus(); show(b); };
  bars.forEach((b, i) => { b.tabIndex = i === bars.length - 1 ? 0 : -1; if (!b.hasAttribute('role')) b.setAttribute('role', 'img'); });
  box.addEventListener('pointerover', e => { const b = e.target.closest('.fx-tracker__bar'); if (b) show(b); });
  box.addEventListener('pointerleave', () => { if (!box.contains(document.activeElement)) show(null); });
  box.addEventListener('focusin', e => { const b = e.target.closest('.fx-tracker__bar'); if (b) show(b); });
  box.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget)) show(null); });
  box.addEventListener('keydown', e => {
    const i = bars.indexOf(document.activeElement); if (i < 0) return;
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: bars.length - 1 }[e.key];
    if (e.key === 'Escape') { show(null); return; }
    if (to === undefined) return;
    e.preventDefault(); go(Math.max(0, Math.min(bars.length - 1, to)));
  });
}

// Ikki roʻyxat oʻtkazgich: `.fx-transfer__pane[data-pane="source|target"]` ichida `.fx-transfer__list > li.fx-transfer__item > label.fx-check > input[type=checkbox][value]`,
// panel boshida `[data-all]` (hammasini belgilash), qidiruv `input[type=search]`, `[data-count]`. Oʻrtada `[data-move="right|left"]` tugmalari.
// Belgilangan (va qidiruvda koʻrinadigan) bandlar boshqa panelga koʻchadi. Hodisa `fx-transfer-change` (detail.target — tanlangan qiymatlar).
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
function transfer(root) {
  const panes = { source: root.querySelector('[data-pane="source"]'), target: root.querySelector('[data-pane="target"]') };
  if (!panes.source || !panes.target) return;
  const list = p => p.querySelector('.fx-transfer__list'), items = p => [...list(p).querySelectorAll('.fx-transfer__item')];
  const vis = p => items(p).filter(li => !li.hidden), checked = p => vis(p).filter(li => li.querySelector('input').checked);
  const norm = s => fxSlugLib.asciiLotin(s || '');
  for (const p of Object.values(panes)) {
    const empty = document.createElement('li'); empty.className = 'fx-transfer__empty'; empty.textContent = p.dataset.empty || 'Heç narsa yöq'; empty.hidden = true; list(p).append(empty);
    const q = p.querySelector('input[type="search"]'), all = p.querySelector('[data-all]');
    q?.addEventListener('input', () => { const s = norm(q.value.trim()); for (const li of items(p)) li.hidden = s !== '' && !norm(li.textContent).includes(s); refresh(); });
    all?.addEventListener('change', () => { for (const li of vis(p)) li.querySelector('input').checked = all.checked; refresh(); });
    list(p).addEventListener('change', refresh);
  }
  function refresh() {
    for (const [name, p] of Object.entries(panes)) {
      const v = vis(p), c = checked(p), all = p.querySelector('[data-all]'), cnt = p.querySelector('[data-count]');
      if (all) { all.checked = v.length > 0 && c.length === v.length; all.indeterminate = c.length > 0 && c.length < v.length; all.disabled = !v.length; }
      if (cnt) cnt.textContent = c.length ? `${c.length} / ${items(p).length} belgilandi` : `${items(p).length} ta`;
      list(p).querySelector('.fx-transfer__empty').hidden = v.length > 0;
      const mv = root.querySelector(`[data-move="${name === 'source' ? 'right' : 'left'}"]`); if (mv) mv.disabled = !c.length;
    }
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-move]'); if (!b || b.disabled) return;
    const from = panes[b.dataset.move === 'right' ? 'source' : 'target'], to = panes[b.dataset.move === 'right' ? 'target' : 'source'];
    const moved = checked(from); for (const li of moved) { li.querySelector('input').checked = false; list(to).querySelector('.fx-transfer__empty').before(li); }
    for (const p of Object.values(panes)) { const q = p.querySelector('input[type="search"]'); if (q) q.dispatchEvent(new Event('input')); }
    refresh();
    root.dispatchEvent(new CustomEvent('fx-transfer-change', { bubbles: true, detail: { target: items(panes.target).map(li => li.querySelector('input').value) } }));
    moved[0]?.querySelector('input').focus();
  });
  refresh();
}

// Daraxt: sudrab koʻchirish va qayta nomlash (4.136). Ulanish: <ul class="fx-tree" data-fx-tree data-dnd data-rename aria-label="…">.
// Sichqoncha: bandni (papka yoki fayl) sudrab papkaga tashlash — ichiga, faylga — undan keyin. Klaviatura muqobili: Ctrl+X — bandni «olish»,
// boshqa papkaga (yoki faylga) oʻtib Ctrl+V — koʻchirish, Esc — bekor. Holat yashirin jonli hududda soʻz bilan aytiladi.
// F2 (yoki ikki marta bosish, data-rename) — joyida qayta nomlash: Enter saqlaydi, Esc bekor qiladi; boʻsh nom qabul qilinmaydi.
// Hodisalar: «fx-tree-move» {item, from, to, position} va «fx-tree-rename» {item, old, name} — ikkalasi bekor qilinishi mumkin (preventDefault).
function tree(root) {
  if (root.fxTree) return;
  const dnd = root.hasAttribute('data-dnd'), ren = root.hasAttribute('data-rename');
  const live = document.createElement('span'); live.className = 'fx-sr-only'; live.setAttribute('aria-live', 'polite'); root.after(live);
  const say = t => { live.textContent = ''; live.textContent = t; };
  const items = () => [...root.querySelectorAll('.fx-tree__item')];
  const textNode = it => [...it.childNodes].reverse().find(n => n.nodeType === 3 && n.textContent.trim());
  const name = it => (textNode(it)?.textContent || it.textContent).trim();
  const li = it => it.closest('li');
  const isFolder = it => it.tagName === 'SUMMARY';
  const parentFolder = l => l.parentElement.closest('li')?.querySelector(':scope > details > summary') || null;
  if (dnd) for (const it of items()) { it.draggable = true; if (!it.hasAttribute('aria-describedby')) it.setAttribute('aria-keyshortcuts', 'Control+X Control+V F2'); }
  const canMove = (src, tgt) => src && tgt && src !== tgt && !li(src).contains(li(tgt));
  const move = (src, tgt, how) => {
    if (!canMove(src, tgt)) { say('Bu joyga köçirib bölmaydi'); return false; }
    const from = parentFolder(li(src)), into = how === 'into' && isFolder(tgt);
    const ev = new CustomEvent('fx-tree-move', { bubbles: true, cancelable: true, detail: { item: src, from, to: into ? tgt : parentFolder(li(tgt)), position: into ? 'into' : 'after' } });
    if (!root.dispatchEvent(ev)) return false;
    if (into) { const d = tgt.parentElement; let ul = d.querySelector(':scope > ul'); if (!ul) { ul = document.createElement('ul'); d.append(ul); } ul.append(li(src)); if (!d.open) { d.dataset.instant = ''; d.open = true; setTimeout(() => delete d.dataset.instant, 50); } }
    else li(tgt).after(li(src));
    src.focus();
    say(`«${name(src)}» ${into ? `«${name(tgt)}» papkasiga` : `«${name(tgt)}» dan keyin`} köçirildi`);
    return true;
  };
  // --- sichqoncha bilan sudrash
  let drag = null;
  const clearMarks = () => root.querySelectorAll('[data-drop]').forEach(x => x.removeAttribute('data-drop'));
  if (dnd) {
    root.addEventListener('dragstart', e => { const it = e.target.closest?.('.fx-tree__item'); if (!it) return; drag = it; it.dataset.dragging = ''; e.dataTransfer?.setData('text/plain', name(it)); if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'; });
    root.addEventListener('dragover', e => {
      const t = e.target.closest?.('.fx-tree__item'); if (!drag || !t) return;
      clearMarks(); if (!canMove(drag, t)) return;
      e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; t.dataset.drop = isFolder(t) ? 'into' : 'after';
    });
    root.addEventListener('dragleave', e => { const t = e.target.closest?.('.fx-tree__item'); if (t && !t.contains(e.relatedTarget)) t.removeAttribute('data-drop'); });
    root.addEventListener('drop', e => { const t = e.target.closest?.('.fx-tree__item'); if (!drag || !t) return; e.preventDefault(); const how = t.dataset.drop; clearMarks(); move(drag, t, how || 'after'); });
    root.addEventListener('dragend', () => { if (drag) delete drag.dataset.dragging; drag = null; clearMarks(); });
  }
  // --- klaviatura: Ctrl+X / Ctrl+V / Esc, F2
  let cut = null;
  const startRename = it => {
    if (!ren || it.querySelector('.fx-tree__rename')) return;
    const tn = textNode(it); if (!tn) return;
    const old = tn.textContent.trim(), inp = document.createElement('input');
    inp.className = 'fx-tree__rename'; inp.value = old; inp.setAttribute('aria-label', `Yangi nom: ${old}`); inp.size = Math.max(6, old.length + 2);
    tn.replaceWith(inp); it.dataset.renaming = ''; inp.focus(); inp.setSelectionRange(0, old.replace(/\.[^.]+$/, '').length || old.length);
    let done = false;
    const finish = save => {
      if (done) return; const v = inp.value.trim();
      if (save && !v) { inp.setAttribute('aria-invalid', 'true'); say('Nom böş bölişi mumkin emas'); inp.focus(); return; }
      done = true; const nn = document.createTextNode(save ? v : old);
      inp.replaceWith(nn); delete it.dataset.renaming; it.focus();
      if (save && v !== old) {
        const ev = new CustomEvent('fx-tree-rename', { bubbles: true, cancelable: true, detail: { item: it, old, name: v } });
        if (!root.dispatchEvent(ev)) { nn.textContent = old; say('Nom özgarmadi'); } else say(`Nom özgartirildi: ${v}`);
      }
    };
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); finish(false); } });
    inp.addEventListener('keyup', e => { e.stopPropagation(); if (e.key === ' ') e.preventDefault(); });
    inp.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
    inp.addEventListener('blur', () => finish(true));
  };
  root.addEventListener('keydown', e => {
    const it = e.target.closest?.('.fx-tree__item'); if (!it || e.target !== it) return;
    const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (k === 'f2' && ren) { e.preventDefault(); startRename(it); }
    else if (dnd && ctrl && k === 'x') { e.preventDefault(); if (cut) delete cut.dataset.cut; cut = it; it.dataset.cut = ''; say(`«${name(it)}» olindi. Papkaga öting va Ctrl+V bosing, bekor qiliş — Esc`); }
    else if (dnd && ctrl && k === 'v' && cut) { e.preventDefault(); const c = cut; if (move(c, it, isFolder(it) ? 'into' : 'after')) { delete c.dataset.cut; cut = null; } }
    else if (k === 'escape' && cut) { e.preventDefault(); delete cut.dataset.cut; say(`«${name(cut)}» köçiriş bekor qilindi`); cut = null; }
  });
  if (ren) root.addEventListener('dblclick', e => { const it = e.target.closest?.('.fx-tree__item'); if (it && !e.target.closest('.fx-tree__rename')) { e.preventDefault(); startRename(it); } });
  root.fxTree = { move: (a, b, how) => move(a, b, how || (isFolder(b) ? 'into' : 'after')), rename: startRename };
}

// Daraxtli tanlov (APG Combobox + Tree Popup): `input[role=combobox]` + `.fx-treeselect__popup > ul[role=tree] > li.fx-treeselect__node[role=treeitem][data-value]`.
// Tugun: <li role="treeitem" aria-expanded="true"><div class="fx-treeselect__row"><span class="fx-treeselect__twisty"></span>Nom</div><ul role="group">…</ul></li>.
// Fokus maydonda: ↓ ↑ koʻrinadigan tugunlar, → ochadi/ichkariga, ← yopadi/otaga, Enter tanlaydi, Esc yopadi; yozilsa filtr. data-leaf-only — papka tanlanmaydi.
// Hodisa `fx-treeselect-change` (detail.value, detail.path).
// Qidiruv yozuvdan mustaqil (Qaror 22.10 #4): «şahar» = «shahar» = «шаҳар» — foxui/slug asciiLotin.
// @lib-boshi slug
var fxSlugLib = fxSlugLib || (() => {
// Manzil (slug) va ASCII lotin — ota yordamchi (Qarorlar 22.10 #1, Mister Fox 22.10: 2+ loyiha ishlatadi → FoxUI'niki).
// URL, username, domen ASCII qoladi: yangi alifbo ş→sh, ç→ch, ñ→ng, ö→o, ğ→g, ü→u, ı→i; oʻzbek kirilligi lotinga;
// qolgan diakritika tushadi; apostrof va tutuq (ʻ ʼ ‘ ’ ' ` ´) tushadi; hammasi kichik harf.
// Eski «koʻcha» ham, yangi «köça» ham → «kocha» — mavjud havolalar oʻzgarmaydi. Turkcha ş→s yoʻq («şahar» → «shahar»).
// SQL egizagi — lib/slug.sql (fx_ascii_lotin, fx_slug); ikkalasi bir xil natija beradi (scripts/test-slug.mjs).
//
//   import { slug, asciiLotin } from 'foxui/slug';
//   slug('Köça — 2026')                        // 'kocha-2026'
//   asciiLotin('Oʻzbek', { apostrof: true })   // "o'zbek" (tovush tahlili uchun apostrof saqlanadi)

const YANGI = { ş: 'sh', ç: 'ch', ñ: 'ng', ö: 'o', ğ: 'g', ü: 'u', ı: 'i' };
const KIRILL = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh',
  ъ: "'", ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Kichik harfli ASCII lotin: «Köça» → «kocha», «Тошкент» → «toshkent». apostrof: true — oʻ/gʻ/tutuq «'» boʻlib qoladi. */
function asciiLotin(s, { apostrof = false } = {}) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[şçñöğüı]/g, (c) => YANGI[c])
    .replace(/[а-яёўқғҳ]/g, (c) => KIRILL[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, apostrof ? "'" : '');
}

/** URL manzili: faqat a–z, 0–9 va «-» (bazadagi ^[a-z0-9-]+$ shartiga mos), koʻpi bilan max belgi. */
function slug(s, { max = 100 } = {}) {
  return asciiLotin(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

return { asciiLotin, slug };
})();
// @lib-oxiri slug
function treeselect(root) {
  const input = root.querySelector('[role="combobox"]'), pop = root.querySelector('.fx-treeselect__popup'), tree = root.querySelector('[role="tree"]'), hid = root.querySelector('input[type="hidden"]');
  if (!input || !pop || !tree) return;
  const leafOnly = root.hasAttribute('data-leaf-only'), norm = s => fxSlugLib.asciiLotin(s);
  let n = 0, active = null, hits = [];
  const nodes = [...tree.querySelectorAll('[role="treeitem"]')];
  for (const li of nodes) { li.classList.add('fx-treeselect__node'); li.id ||= `${tree.id || 'ts'}-n${++n}`; if (!li.hasAttribute('aria-selected')) li.setAttribute('aria-selected', 'false'); li.querySelector(':scope > ul')?.classList.add('fx-treeselect__group'); }
  const row = li => li.querySelector(':scope > .fx-treeselect__row'), label = li => row(li).textContent.trim(), isBranch = li => li.hasAttribute('aria-expanded');
  const visible = () => nodes.filter(li => !li.hidden && !li.parentElement.closest('[aria-expanded="false"]'));
  const setActive = li => { active?.removeAttribute('data-active'); active = li; if (li) { li.setAttribute('data-active', ''); input.setAttribute('aria-activedescendant', li.id); row(li).scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant'); };
  const show = on => { pop.hidden = !on; input.setAttribute('aria-expanded', String(on)); if (!on) setActive(null); };
  const sel = () => nodes.find(l => l.getAttribute('aria-selected') === 'true');
  const pathOf = li => { const p = []; for (let x = li; x; x = x.parentElement.closest('[role="treeitem"]')) p.unshift(label(x)); return p; };
  const filter = () => {
    const q = norm(input.value.trim()); empty.hidden = true; hits = [];
    for (const li of nodes) li.hidden = false;
    if (q) {
      for (const li of nodes) { li.hidden = !norm(label(li)).includes(q); if (!li.hidden) hits.push(li); }
      for (const li of nodes) if (!li.hidden) for (let p = li.parentElement.closest('[role="treeitem"]'); p; p = p.parentElement.closest('[role="treeitem"]')) { p.hidden = false; p.setAttribute('aria-expanded', 'true'); }
      empty.hidden = nodes.some(l => !l.hidden);
    }
  };
  const empty = Object.assign(document.createElement('div'), { className: 'fx-treeselect__empty', textContent: root.dataset.emptyLabel || 'Heç narsa topilmadi', hidden: true }); pop.append(empty);
  const toggle = (li, on) => { if (isBranch(li)) li.setAttribute('aria-expanded', String(on)); };
  const pick = li => {
    if (!li) return; if (isBranch(li) && leafOnly) { toggle(li, li.getAttribute('aria-expanded') !== 'true'); return; }
    for (const x of nodes) x.setAttribute('aria-selected', String(x === li));
    input.value = label(li); if (hid) hid.value = li.dataset.value ?? label(li); input.dataset.chosen = input.value; show(false);
    root.dispatchEvent(new CustomEvent('fx-treeselect-change', { bubbles: true, detail: { value: li.dataset.value ?? label(li), path: pathOf(li) } }));
  };
  const open = () => { if (!pop.hidden) return; filter(); show(true); setActive(sel() || visible()[0]); };
  input.addEventListener('input', () => { filter(); show(true); setActive(hits[0] || visible()[0] || null); });
  input.addEventListener('click', open);
  input.addEventListener('keydown', e => {
    const v = visible(), i = v.indexOf(active);
    if (e.key === 'ArrowDown') { e.preventDefault(); if (pop.hidden) open(); else setActive(v[Math.min(v.length - 1, i + 1)]); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (!pop.hidden) setActive(v[Math.max(0, i - 1)]); }
    else if (e.key === 'ArrowRight' && !pop.hidden && active && isBranch(active)) { e.preventDefault(); if (active.getAttribute('aria-expanded') === 'false') toggle(active, true); else setActive(visible()[visible().indexOf(active) + 1]); }
    else if (e.key === 'ArrowLeft' && !pop.hidden && active) { if (isBranch(active) && active.getAttribute('aria-expanded') === 'true') { e.preventDefault(); toggle(active, false); } else { const p = active.parentElement.closest('[role="treeitem"]'); if (p) { e.preventDefault(); setActive(p); } } }
    else if (e.key === 'Home' && !pop.hidden) { e.preventDefault(); setActive(v[0]); } else if (e.key === 'End' && !pop.hidden) { e.preventDefault(); setActive(v.at(-1)); }
    else if (e.key === 'Enter' && !pop.hidden) { e.preventDefault(); pick(active); }
    else if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); input.value = input.dataset.chosen || ''; show(false); }
  });
  pop.addEventListener('mousedown', e => e.preventDefault());
  pop.addEventListener('click', e => {
    const r = e.target.closest('.fx-treeselect__row'); if (!r) return; const li = r.parentElement;
    if (e.target.closest('.fx-treeselect__twisty') && isBranch(li)) toggle(li, li.getAttribute('aria-expanded') !== 'true'); else pick(li);
  });
  input.addEventListener('blur', () => setTimeout(() => { if (!root.contains(document.activeElement)) { input.value = input.dataset.chosen || ''; show(false); } }, 0));
  const pre = sel(); if (pre) { input.value = input.dataset.chosen = label(pre); for (let p = pre.parentElement.closest('[role="treeitem"]'); p; p = p.parentElement.closest('[role="treeitem"]')) toggle(p, true); }
  input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-haspopup', 'tree'); if (tree.id) input.setAttribute('aria-controls', tree.id);
  show(false);
}

// Qisqartirish: matn kesilgan bo‘lsa to‘liq matnni title'ga qo‘yadi va «Ko‘proq» tugmasini ko‘rsatadi (data-overflow);
// tugma data-expanded + aria-expanded ni almashtiradi. Kenglik o‘zgarsa qayta o‘lchaydi.
// Ulanish: <div class="fx-truncate" data-fx-truncate data-lines="2"><p class="fx-truncate__text">…</p><button class="fx-truncate__toggle" aria-expanded="false">Ko‘proq</button></div>
// Fayl yo‘li: data-mode="middle" — title'ga start+end matni qo‘yiladi.
function truncate(root) {
  const text = root.querySelector('.fx-truncate__text, .fx-truncate__start');
  const btn = root.querySelector('.fx-truncate__toggle');
  if (!text) return;
  const full = () => root.dataset.mode === 'middle' ? root.textContent.trim().replace(/\s+/g, '') : text.textContent.trim();
  const measure = () => {
    if (root.hasAttribute('data-expanded')) return;
    const cut = text.scrollHeight > text.clientHeight + 1 || text.scrollWidth > text.clientWidth + 1;
    root.toggleAttribute('data-overflow', cut);
    if (cut && !btn) root.title = full(); else root.removeAttribute('title');
  };
  btn?.addEventListener('click', () => {
    const open = root.toggleAttribute('data-expanded');
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? (btn.dataset.less || 'Kamroq') : (btn.dataset.more || 'Köproq');
    if (open) root.setAttribute('data-overflow', ''); else measure();
  });
  if (btn && !btn.dataset.more) btn.dataset.more = btn.textContent.trim();
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(measure).observe(root);
  measure();
}

// Interfeys ölçami (80–150 %, 10 qadam): slayder nişonga data-fx-scale qöyadi (CSS zoom — components/uiscale.css), «Standart ölçam» 100 % ga qaytaradi.
// Ulaniş: <div class="fx-uiscale" data-fx-uiscale> içida <input type="range" min="80" max="150" step="10">, .fx-uiscale__value va .fx-uiscale__reset.
// Nişon: standart — <html>; data-target="<selektor>" — eng yaqin ota, bölmasa hujjatdagi birinçi mos element (selektor — loyiha markup'i, foydalanuvçi kiritmaydi).
// Saqlaş: localStorage (kalit data-store, standart «fx-scale»; data-store="none" — saqlanmaydi), try/catch içida. Qiymat faqat son: 80…150 ga qisiladi.
// Hodisa: fx-uiscale {value}. Tashqaridan: root.fxUiscale.set(110) / .get(). Miltillamasin: <head>'da kiçik skript saqlangan qiymatni <html>'ga qöyadi (pasportda).
function uiscale(root) {
  const inp = root.querySelector('input[type="range"]'); if (!inp) return;
  const out = root.querySelector('.fx-uiscale__value'), reset = root.querySelector('.fx-uiscale__reset'), doc = root.ownerDocument;
  const MIN = 80, MAX = 150, STEP = 10, key = root.dataset.store === 'none' ? '' : (root.dataset.store || 'fx-scale');
  let target = doc.documentElement;
  if (root.dataset.target) { try { target = root.closest(root.dataset.target) || doc.querySelector(root.dataset.target) || target; } catch {} }
  const norm = v => { v = Math.round(Number(v) / STEP) * STEP; return Number.isFinite(v) ? Math.min(MAX, Math.max(MIN, v)) : 100; };
  const get = () => norm(target.getAttribute('data-fx-scale') || 100);
  const set = (v, saqla = true) => {
    v = norm(v);
    if (v === 100) target.removeAttribute('data-fx-scale'); else target.setAttribute('data-fx-scale', String(v));
    inp.value = String(v); inp.setAttribute('aria-valuetext', `${v} %`);
    if (out) out.textContent = `${v} %`;
    if (reset) reset.disabled = v === 100;
    if (saqla && key) { try { if (v === 100) localStorage.removeItem(key); else localStorage.setItem(key, String(v)); } catch {} }
    return v;
  };
  const xabar = v => root.dispatchEvent(new CustomEvent('fx-uiscale', { bubbles: true, detail: { value: v } }));
  inp.min = String(MIN); inp.max = String(MAX); inp.step = String(STEP);
  let v0 = target.getAttribute('data-fx-scale');
  if (!v0 && key) { try { v0 = localStorage.getItem(key); } catch {} }
  set(v0 || 100, false);
  inp.addEventListener('input', () => xabar(set(inp.value)));
  reset?.addEventListener('click', () => xabar(set(100)));
  root.fxUiscale = { set: v => set(v), get };
}

// Rasm yuklaş galereyasi (Tojir 02.11, Task #799 — Tekinmart e'loni): 1–N rasm, birinçisi «Muqova», sudrab yoki ← → bilan tartib, har birida öçiriş.
// Ulaniş: <div class="fx-upload" data-fx-upload data-max="5" [data-name="rasmlar"]> içida <ul class="fx-upload__list"> va fx-dropzone (tanlaş, sudrab taşlaş,
// Ctrl+V — dropzone xulqi). Brauzerda siqiş: WebP (bölmasa JPEG), uzun tomoni ≤ data-px (1600), hajmi ≤ data-mb (2) — sifat, keyin ölçam pasayadi.
// Yuklaşning özi — loyihaniki (masalan R2 imzolangan URL). Hodisalar (bubbles):
//   fx-upload-file  {id, blob, nom, tartib}  — siqilgan rasm tayyor, loyiha yuklaydi va natijani el.fxUpload.holat(id, …) bilan qaytaradi:
//                   {progress: 0..1} | {xato: 'matn'} | {url: 'https://…'} (tayyor). Xatoda «Qayta uriniş» şu hodisani qayta yuboradi.
//   fx-upload-order {idlar, urllar}           — tartib özgardi yoki rasm öçirildi (birinçisi — muqova).
//   fx-upload-remove {id}
// data-name bölsa — yaşirin input[name] ga tayyor URL'lar JSON röyxati (tartibda) yoziladi: oddiy forma ham işlaydi.
// Telegram'dan taşqarida va JS'siz: dropzone'ning öz input'i qoladi (siqişsiz oddiy fayl maydoni).
function upload(root) {
  const input = root.querySelector('input[type="file"]'), list = root.querySelector('.fx-upload__list'), zone = root.querySelector('.fx-dropzone');
  if (!input || !list) return;
  const MAX = Math.max(1, +root.dataset.max || 5), PX = Math.max(320, +root.dataset.px || 1600), BAYT = Math.max(0.2, +root.dataset.mb || 2) * 1048576;
  let live = root.querySelector('.fx-upload__live');
  if (!live) { live = document.createElement('p'); live.className = 'fx-upload__live'; root.append(live); }
  live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
  const say = m => { live.textContent = m; };
  let yashirin = null;
  if (root.dataset.name) { yashirin = document.createElement('input'); yashirin.type = 'hidden'; yashirin.name = root.dataset.name; root.append(yashirin); input.removeAttribute('name'); }
  const R = new Map();   // id → {blob, nom, url, holat, li, kor}
  let n = 0;
  const tiles = () => [...list.querySelectorAll(':scope > .fx-upload__item')];
  const idlar = () => tiles().map(li => li.dataset.id);
  const urllar = () => idlar().map(id => R.get(id)?.url).filter(Boolean);
  const sync = () => {
    if (yashirin) yashirin.value = JSON.stringify(urllar());
    const k = tiles().length; root.toggleAttribute('data-full', k >= MAX);
    if (zone) zone.hidden = k >= MAX;
    const lim = root.querySelector('.fx-upload__count'); if (lim) lim.textContent = `${k} / ${MAX}`;
    tiles().forEach((li, i) => { const b = li.querySelector('.fx-upload__handle'); if (b) b.setAttribute('aria-label', `${i + 1}-rasm${i === 0 ? ', muqova' : ''}. Tartib: ← →`); });
  };
  const emit = (t, detail) => root.dispatchEvent(new CustomEvent(t, { bubbles: true, detail }));
  const tartibEmit = () => { sync(); emit('fx-upload-order', { idlar: idlar(), urllar: urllar() }); };
  const holatQoy = (id, h = {}) => {
    const r = R.get(id); if (!r) return; const li = r.li;
    if ('progress' in h) { r.holat = 'yukla'; li.dataset.state = 'yukla'; li.style.setProperty('--_p', String(Math.max(0, Math.min(1, +h.progress || 0)))); }
    if (h.xato) { r.holat = 'xato'; li.dataset.state = 'xato'; li.querySelector('.fx-upload__err').textContent = String(h.xato); say(`${idlar().indexOf(id) + 1}-rasm: ${h.xato}`); }
    if (h.url) { r.url = String(h.url); r.holat = 'tayyor'; li.dataset.state = 'tayyor'; li.style.removeProperty('--_p'); say(`${idlar().indexOf(id) + 1}-rasm yuklandi`); }
    sync();
  };
  const yubor = id => { const r = R.get(id); if (!r?.blob) return; holatQoy(id, { progress: 0 }); emit('fx-upload-file', { id, blob: r.blob, nom: r.nom, tartib: idlar().indexOf(id) }); };
  const ochir = id => { const r = R.get(id); if (!r) return; const i = idlar().indexOf(id); r.li.remove(); if (r.kor) URL.revokeObjectURL(r.kor); R.delete(id);
    emit('fx-upload-remove', { id }); tartibEmit(); say(`Rasm öçirildi. ${tiles().length} ta qoldi`);
    (tiles()[i] || tiles()[i - 1])?.querySelector('.fx-upload__handle')?.focus() || input.focus(); };
  const tile = (id, src, nom) => {
    const li = document.createElement('li'); li.className = 'fx-upload__item'; li.dataset.id = id; li.dataset.state = 'siq';
    li.innerHTML = '<img class="fx-upload__img" alt=""><span class="fx-upload__cover">Muqova</span>'
      + '<button type="button" class="fx-upload__handle"></button>'
      + '<button type="button" class="fx-upload__remove" aria-label="Rasmni öçiriş"><svg viewBox="0 0 256 256" aria-hidden="true"><path fill="currentColor" d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"/></svg></button>'
      + '<span class="fx-upload__bar" aria-hidden="true"></span><span class="fx-upload__err"></span>'
      + '<button type="button" class="fx-upload__retry">Qayta uriniş</button>';
    const img = li.querySelector('img'); img.src = src; img.alt = nom;
    list.append(li); return li;
  };
  async function qabul(files) {
    const joy = MAX - tiles().length, ol = files.filter(f => /^image\//.test(f.type)), oshgan = ol.length - Math.max(0, joy);
    for (const f of ol.slice(0, Math.max(0, joy))) {
      const id = `r${Date.now().toString(36)}${(n++).toString(36)}`, kor = URL.createObjectURL(f);
      const li = tile(id, kor, f.name); R.set(id, { nom: f.name, li, kor, holat: 'siq' }); sync();
      try { const blob = await upload.siq(f, { px: PX, bayt: BAYT }); const r = R.get(id); if (!r) continue; r.blob = blob; r.nom = f.name.replace(/\.[^.]+$/, '') + (blob.type === 'image/webp' ? '.webp' : '.jpg'); yubor(id); }
      catch { holatQoy(id, { xato: "Rasmni öqib bölmadi" }); }
    }
    if (oshgan > 0) say(`Eng köpi ${MAX} ta rasm — ${oshgan} tasi qöşilmadi`);
    tartibEmit();
  }
  input.addEventListener('change', () => { const f = [...(input.files || [])]; if (!f.length) return; qabul(f); try { input.value = ''; } catch {} });
  root.addEventListener('click', e => {
    const li = e.target.closest('.fx-upload__item'); if (!li) return;
    if (e.target.closest('.fx-upload__remove')) ochir(li.dataset.id);
    else if (e.target.closest('.fx-upload__retry')) yubor(li.dataset.id);
  });
  // tartib: ushlagiç (butun rasm ustidagi tugma) — ← → (↑ ↓) bir örin, Home/End — çetga; siçqonça/barmoq — sudraş
  const joyla = (li, to) => { const l = tiles(); to = Math.max(0, Math.min(l.length - 1, to)); const ref = l.filter(x => x !== li)[to]; list.insertBefore(li, ref || null); };
  root.addEventListener('keydown', e => {
    const h = e.target.closest('.fx-upload__handle'); if (!h) return; const li = h.closest('.fx-upload__item'), i = tiles().indexOf(li);
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); ochir(li.dataset.id); return; }
    const to = { ArrowLeft: i - 1, ArrowUp: i - 1, ArrowRight: i + 1, ArrowDown: i + 1, Home: 0, End: tiles().length - 1 }[e.key];
    if (to === undefined || to === i || to < 0 || to >= tiles().length) return;
    e.preventDefault(); joyla(li, to); h.focus(); tartibEmit(); say(`${to + 1}-örin${to === 0 ? ', muqova' : ''}`);
  });
  root.addEventListener('pointerdown', e => {
    const h = e.target.closest('.fx-upload__handle'); if (!h || e.button > 0) return;
    const li = h.closest('.fx-upload__item'), oldin = idlar(); let surildi = false; const x0 = e.clientX, y0 = e.clientY;
    const move = ev => {
      if (!surildi && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      if (!surildi) { surildi = true; li.setAttribute('data-grabbed', ''); }
      const t = tiles().find(x => { if (x === li) return false; const r = x.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; });
      if (t) { const a = tiles().indexOf(li), b = tiles().indexOf(t); list.insertBefore(li, b < a ? t : t.nextSibling); }
    };
    const up = () => {
      document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      li.removeAttribute('data-grabbed'); if (oldin.some((x, k) => x !== idlar()[k])) { tartibEmit(); say(`${idlar().indexOf(li.dataset.id) + 1}-örin`); }
    };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); // swap-ok: sudraş vaqtida, up'da olinadi
  });
  root.fxUpload = { holat: holatQoy, idlar, urllar, ochir };
  sync();
}
// Siqiş (alohida — loyiha özi ham çaqira oladi: FX.upload.siq(file, {px, bayt})): EXIF burilişi hisobga olinadi,
// uzun tomoni ≤ px; WebP 0.85 → 0.75 → 0.65, sığmasa ölçam 0.8 baravar kiçrayadi (6 urinişgaça). WebP yöq brauzerda — JPEG.
upload.olcham = (w, h, px) => { const k = Math.min(1, px / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; };
upload.siq = async (file, { px = 1600, bayt = 2 * 1048576 } = {}) => {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  let [w, h] = upload.olcham(bmp.width, bmp.height, px), blob = null;
  const chiz = (q, tur) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, w, h);
    return new Promise(res => c.toBlob(res, tur, q)); };
  for (let i = 0; i < 6; i++) {
    for (const q of [0.85, 0.75, 0.65]) {
      blob = await chiz(q, 'image/webp');
      if (blob && blob.type !== 'image/webp') blob = await chiz(q, 'image/jpeg');
      if (blob && blob.size <= bayt) { bmp.close?.(); return blob; }
    }
    [w, h] = [Math.round(w * 0.8), Math.round(h * 0.8)];
  }
  bmp.close?.(); return blob;
};

// Video dialog (4.83): <div class="fx-videodialog" data-fx-videodialog> <button class="fx-videodialog__cover" commandfor="vd1" command="show-modal">…
//   <dialog class="fx-videodialog__dialog" id="vd1"> … <iframe data-src="https://…/embed/…" title="…"> yoki <video preload="none" src="…">
// Ochilganda iframe manbasi yuklanadi (autoplay=1 bilan), yopilganda olib tashlanadi — ovoz fonda davom etmaydi; <video> — play/pause.
// Fon (backdrop) bosilsa yopiladi. commandfor'ni bilmaydigan brauzerda muqova oʻzi showModal() qiladi. Hodisa «fx-video-open» / «fx-video-close».
function videodialog(root) {
  const cover = root.querySelector('.fx-videodialog__cover'), dlg = root.querySelector('dialog');
  if (!cover || !dlg) return;
  const frame = dlg.querySelector('iframe[data-src]'), video = dlg.querySelector('video');
  const open = () => {
    if (frame && !frame.getAttribute('src')) { const u = new URL(frame.dataset.src, location.href); if (!u.searchParams.has('autoplay')) u.searchParams.set('autoplay', '1'); frame.src = u.href; }
    if (video && !matchMedia('(prefers-reduced-motion: reduce)').matches) video.play?.().catch(() => {});
    root.dispatchEvent(new CustomEvent('fx-video-open', { bubbles: true }));
  };
  const close = () => {
    if (frame) frame.removeAttribute('src');
    video?.pause?.();
    if (!document.activeElement || document.activeElement === document.body || dlg.contains(document.activeElement)) cover.focus();
    root.dispatchEvent(new CustomEvent('fx-video-close', { bubbles: true }));
  };
  new MutationObserver(() => dlg.open ? open() : close()).observe(dlg, { attributes: true, attributeFilter: ['open'] });
  cover.addEventListener('click', () => { if (!('commandForElement' in HTMLButtonElement.prototype) && !dlg.open) dlg.showModal(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
}

// Video pleyer: `.fx-videoplayer > video.fx-videoplayer__video` (+ ixtiyoriy <track kind="captions">). Boshqaruv (katta tugma, progress, ijro, ovoz, vaqt, CC, toʻliq ekran) JS bilan yaratiladi.
// Klaviatura (pleyer fokusda): Space/K ijro, ← → ±5 s, J L ±10 s, ↑ ↓ ovoz ±10 %, M ovozsiz, C taglavha, F toʻliq ekran, 0–9 joylashuv. Hodisa: `fx-videoplayer-play|pause|ended`.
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
function videoplayer(root) {
  const v = root.querySelector('video'); if (!v) return;
  v.controls = false; v.classList.add('fx-videoplayer__video');
  root.tabIndex = 0; root.setAttribute('role', 'group'); if (!root.hasAttribute('aria-label')) root.setAttribute('aria-label', 'Video pleyer');
  const mk = (tag, cls, attrs = {}) => { const e = document.createElement(tag); e.className = cls; for (const [k, x] of Object.entries(attrs)) e.setAttribute(k, x); return e; };
  const btn = (act, icon, label) => mk('button', 'fx-videoplayer__btn', { type: 'button', 'data-act': act, 'data-icon': icon, 'aria-label': label });
  const big = mk('button', 'fx-videoplayer__big', { type: 'button', 'aria-label': 'Ijro etiş' });
  const bar = mk('div', 'fx-videoplayer__bar'), row = mk('div', 'fx-videoplayer__row');
  const seek = mk('input', 'fx-slider fx-videoplayer__seek', { type: 'range', min: '0', max: '1000', step: '1', value: '0', 'aria-label': 'Joylaşuv' });
  const play = btn('play', 'play', 'Ijro etiş'), mute = btn('mute', 'volume', 'Ovozni öçiriş');
  const vol = mk('input', 'fx-slider fx-videoplayer__vol', { type: 'range', min: '0', max: '100', step: '1', value: '100', 'aria-label': 'Ovoz balandligi' });
  const time = mk('span', 'fx-videoplayer__time'), sp = mk('span', 'fx-videoplayer__spacer');
  const cc = btn('cc', 'cc', 'Taglavha'), fs = btn('fs', 'fs', 'Töliq ekran'); cc.setAttribute('aria-pressed', 'false'); fs.setAttribute('aria-pressed', 'false');
  row.append(play, mute, vol, time, sp, cc, fs); bar.append(seek, row); root.append(big, bar);
  const f = s => { if (!isFinite(s)) s = 0; s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const tracks = () => [...v.textTracks].filter(t => t.kind === 'captions' || t.kind === 'subtitles');
  const upd = () => {
    const d = v.duration || 0, p = d ? v.currentTime / d : 0;
    seek.value = Math.round(p * 1000); seek.style.setProperty('--fx-slider-value', `${p * 100}%`);
    seek.setAttribute('aria-valuetext', `${f(v.currentTime)} / ${f(d)}`); time.textContent = `${f(v.currentTime)} / ${f(d)}`;
  };
  const updVol = () => { const m = v.muted || v.volume === 0; mute.dataset.icon = m ? 'mute' : 'volume'; mute.setAttribute('aria-label', m ? 'Ovozni yoqiş' : 'Ovozni öçiriş'); vol.value = m ? 0 : Math.round(v.volume * 100); vol.style.setProperty('--fx-slider-value', `${vol.value}%`); };
  const updPlay = () => { const on = !v.paused && !v.ended; root.toggleAttribute('data-playing', on); play.dataset.icon = on ? 'pause' : 'play'; play.setAttribute('aria-label', on ? 'Pauza' : 'Ijro etiş'); big.setAttribute('aria-label', on ? 'Pauza' : 'Ijro etiş'); wake(); };
  let idle = 0;
  const wake = () => { root.removeAttribute('data-idle'); clearTimeout(idle); if (!v.paused) idle = setTimeout(() => { if (!root.matches(':focus-within') || !root.querySelector(':focus-visible')) root.setAttribute('data-idle', ''); }, 2500); };
  const toggle = () => v.paused || v.ended ? v.play().catch(() => {}) : v.pause();
  const jump = d => { v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + d)); };
  const setCC = on => { for (const t of tracks()) t.mode = on ? 'showing' : 'hidden'; cc.setAttribute('aria-pressed', String(on)); };
  const toggleFs = () => document.fullscreenElement === root ? document.exitFullscreen() : root.requestFullscreen?.();
  cc.hidden = !tracks().length; if (tracks().length) setCC([...tracks()].some(t => t.mode === 'showing'));
  v.textTracks.addEventListener?.('addtrack', () => { cc.hidden = !tracks().length; });
  fs.hidden = !root.requestFullscreen;
  for (const e of ['timeupdate', 'durationchange', 'loadedmetadata', 'seeked']) v.addEventListener(e, upd);
  v.addEventListener('volumechange', updVol); v.addEventListener('play', updPlay); v.addEventListener('pause', updPlay);
  v.addEventListener('play', () => root.dispatchEvent(new CustomEvent('fx-videoplayer-play', { bubbles: true })));
  v.addEventListener('pause', () => root.dispatchEvent(new CustomEvent('fx-videoplayer-pause', { bubbles: true })));
  v.addEventListener('ended', () => { updPlay(); root.dispatchEvent(new CustomEvent('fx-videoplayer-ended', { bubbles: true })); });
  v.addEventListener('click', toggle); big.addEventListener('click', toggle); play.addEventListener('click', toggle);
  mute.addEventListener('click', () => { v.muted = !(v.muted || v.volume === 0); if (!v.muted && v.volume === 0) v.volume = 0.5; });
  vol.addEventListener('input', () => { v.volume = vol.value / 100; v.muted = v.volume === 0; });
  seek.addEventListener('input', () => { if (v.duration) v.currentTime = (seek.value / 1000) * v.duration; });
  cc.addEventListener('click', () => setCC(cc.getAttribute('aria-pressed') !== 'true'));
  fs.addEventListener('click', toggleFs);
  fxUlanLib.tingla(root, document, 'fullscreenchange', () => { const on = document.fullscreenElement === root; fs.dataset.icon = on ? 'fsx' : 'fs'; fs.setAttribute('aria-pressed', String(on)); fs.setAttribute('aria-label', on ? 'Töliq ekrandan çiqiş' : 'Töliq ekran'); });
  root.addEventListener('pointermove', wake); root.addEventListener('focusin', wake);
  root.addEventListener('keydown', e => {
    if (e.target !== root && e.target !== v) return; if (e.ctrlKey || e.metaKey || e.altKey) return; let used = true; const k = e.key.toLowerCase();
    if (k === ' ' || k === 'k') toggle(); else if (k === 'arrowleft') jump(-5); else if (k === 'arrowright') jump(5); else if (k === 'j') jump(-10); else if (k === 'l') jump(10);
    else if (k === 'arrowup') { v.muted = false; v.volume = Math.min(1, v.volume + 0.1); } else if (k === 'arrowdown') v.volume = Math.max(0, v.volume - 0.1);
    else if (k === 'm') mute.click(); else if (k === 'c' && !cc.hidden) cc.click(); else if (k === 'f') toggleFs(); else if (/^[0-9]$/.test(k) && v.duration) v.currentTime = v.duration * (+k / 10); else used = false;
    if (used) { e.preventDefault(); wake(); }
  });
  root.fxPlayer = { video: v, toggle };
  upd(); updVol(); updPlay();
}

// View Transitions (4-toʻlqin 4.28–4.29): sahifalararo (MPA) va bir sahifa ichidagi oʻtishlar.
// 1) Sahifa oʻtishi: <html data-fx-vt="fade|axis|slide"> — har ikki sahifada. Xulq @view-transition { navigation: auto } ni yoqadi,
//    «orqaga» (tarix boʻyicha) oʻtishga "back" turini qoʻshadi (axis/slide teskari yoʻnaladi). Harakat kamaytirilsa — yoqilmaydi.
// 2) Umumiy element (container transform): <a data-fx-vt data-vt-name="bitim-12"> roʻyxatda va tafsilot sahifasida bir xil nom —
//    rasm/sarlavha «uchib» oʻtadi. Bir sahifa ichida: fxMorph(kartaEl, panelEl, () => panelni ochish).
// 3) Bir sahifa ichidagi oʻtish: fxTransition(() => DOM'ni yangilash, { type: 'forward' | 'back' }) — qoʻllanmasa darhol yangilaydi.
const fxvtOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches || getComputedStyle(document.documentElement).getPropertyValue('--fx-knob-motion').trim() === '0';
function fxTransition(update, opt = {}) {
  const run = () => { const r = update?.(); return r; };
  if (!document.startViewTransition || fxvtOff()) { const r = run(); return { finished: Promise.resolve(r), ready: Promise.resolve(), updateCallbackDone: Promise.resolve(r) }; }
  const types = opt.type ? [opt.type] : opt.types || [];
  try { return document.startViewTransition({ update: run, types }); } catch { return document.startViewTransition(run); } // types'siz eski brauzer
}
function fxMorph(from, to, update) {
  const name = from.dataset.vtName || `fx-morph-${Math.random().toString(36).slice(2, 8)}`;
  const set = (el, on) => { if (!el) return; el.style.viewTransitionName = on ? name : ''; el.style.viewTransitionClass = on ? 'fx-morph' : ''; };
  // nom bir vaqtda faqat bitta elementda boʻladi: oldin — kartada, keyin — panelda
  set(from, true);
  const t = fxTransition(() => { set(from, false); const r = update?.(); const target = typeof to === 'function' ? to() : to; set(target, true); return r; });
  t.finished.finally(() => { set(typeof to === 'function' ? to() : to, false); if (from.dataset.vtName) set(from, true); });
  return t;
}
if (typeof window !== 'undefined') Object.assign(window, { fxTransition, fxMorph });
function vt(root) {
  if (root === document.documentElement) {
    if (fxvtOff() || document.getElementById('fx-vt-nav')) return;
    const st = document.createElement('style'); st.id = 'fx-vt-nav'; st.textContent = '@view-transition { navigation: auto; }';
    document.head.append(st);
    // tarix boʻyicha orqaga — "back" turi (yangi sahifa tomonida)
    addEventListener('pagereveal', e => { // swap-ok: bir marta (#fx-vt-nav)
      const a = window.navigation?.activation;
      if (e.viewTransition && a?.navigationType === 'traverse' && a.from && a.entry && a.entry.index < a.from.index) e.viewTransition.types.add('back');
    });
    return;
  }
  // umumiy element: data-vt-name — nom; sahifada yagona boʻlishi shart
  const name = root.dataset.vtName;
  if (name) { root.style.viewTransitionName = name; root.style.viewTransitionClass = 'fx-morph'; }
}

// Suv belgisi (4.144): <div class="fx-watermark" data-fx-watermark data-text="Maxfiy · Aziz Karimov · 18.10.2026"> … hujjat … </div>
// Ichiga aria-hidden qatlam (.fx-watermark__layer) qoʻshiladi, matn yetarli marta takrorlanadi (oʻlcham oʻzgarsa qayta hisoblanadi).
// Qatlam oʻchirilsa yoki yashirilsa — qayta qoʻyiladi (MutationObserver). data-text oʻzgarsa yangilanadi. Ekran oʻquvchi uchun bitta
// koʻrinmas izoh: «Suv belgisi: …» (aria-hidden emas). element.fxWatermark(matn) — matnni almashtiradi.
function watermark(root) {
  if (root.fxWatermark) return;
  let layer = null, note = null, busy = false;
  const text = () => (root.dataset.text || 'Maxfiy').trim();
  const fill = () => {
    if (!layer) return;
    const r = root.getBoundingClientRect(), w = Math.max(r.width, 320), h = Math.max(r.height, 200);
    const n = Math.min(400, Math.max(6, Math.ceil((w * h) / (root.dataset.density === 'high' ? 9000 : root.dataset.density === 'low' ? 40000 : 20000))));
    const t = text();
    if (layer.childElementCount === n && layer.firstElementChild?.textContent === t) return;
    busy = true; layer.replaceChildren(...Array.from({ length: n }, () => Object.assign(document.createElement('span'), { textContent: t }))); busy = false;
  };
  const ensure = () => {
    busy = true;
    if (!layer || !layer.isConnected || layer.parentElement !== root) {
      layer = document.createElement('div'); layer.className = 'fx-watermark__layer'; layer.setAttribute('aria-hidden', 'true'); root.append(layer);
    }
    for (const a of ['style', 'hidden', 'class']) if (a === 'class' ? layer.className !== 'fx-watermark__layer' : layer.hasAttribute(a)) a === 'class' ? (layer.className = 'fx-watermark__layer') : layer.removeAttribute(a);
    if (!note || !note.isConnected) { note = document.createElement('span'); note.className = 'fx-sr-only'; root.prepend(note); }
    note.textContent = `Suv belgisi: ${text()}`;
    busy = false; fill();
  };
  new MutationObserver(ms => { if (!busy && ms.some(m => m.type === 'attributes' ? m.target === layer || m.attributeName === 'data-text' : [...m.removedNodes].some(x => x === layer || x === note))) ensure(); })
    .observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'hidden', 'class', 'data-text'] });
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => fill()).observe(root);
  root.fxWatermark = t => { root.dataset.text = t; ensure(); };
  ensure();
}

// Koʻp bosqichli forma: Qadamlar (fx-steps) + har qadam panel + Orqaga/Keyingi/Yuborish. "Keyingi" joriy panelni brauzer
// tekshiruvi (required, pattern, type) bilan tekshiradi; xato boʻlsa oʻsha maydonda toʻxtaydi va qadam «xato» belgisini oladi.
// Qadam almashganda fokus panel sarlavhasiga (.fx-wizard__title) ketadi. data-review paneli — javoblar xulosasi («Oʻzgartirish» bilan).
// Hodisa: "fx-wizard-step" (detail.index). Ulanish: <form class="fx-wizard" data-fx-wizard> <ol class="fx-steps"> <section class="fx-wizard__panel"> … <div class="fx-wizard__footer">
//   tugmalar: [data-wizard="prev|next|submit"], holat matni: [data-wizard-status]
function wizard(root) {
  const panels = [...root.querySelectorAll('.fx-wizard__panel')];
  if (!panels.length) return;
  const steps = [...root.querySelectorAll('.fx-steps__item')], last = panels.length - 1;
  const btn = k => root.querySelector(`[data-wizard="${k}"]`);
  const prev = btn('prev'), next = btn('next'), submit = btn('submit'), status = root.querySelector('[data-wizard-status]');
  const reviewIdx = panels.findIndex(p => p.hasAttribute('data-review'));
  const bad = new Set();
  let cur = Math.max(0, panels.findIndex(p => !p.hidden));
  const controls = i => [...panels[i].querySelectorAll('input,select,textarea')].filter(el => !el.disabled);
  const check = i => {
    const el = controls(i).find(c => !c.checkValidity());
    if (el) { bad.add(i); el.reportValidity(); return false; }
    bad.delete(i); return true;
  };
  const text = el => (el?.textContent || '').replace(/\s*\*\s*$/, '').trim();
  const review = () => {
    const dl = panels[reviewIdx].querySelector('dl'); if (!dl) return;
    const rows = [];
    panels.forEach((p, k) => {
      if (k === reviewIdx) return;
      for (const u of p.querySelectorAll('fieldset, .fx-field')) {
        if (u.matches('.fx-field') && u.closest('fieldset') && p.contains(u.closest('fieldset'))) continue;
        let label, val;
        if (u.matches('fieldset')) {
          label = text(u.querySelector('legend'));
          val = [...u.querySelectorAll('input:checked')].map(i => text(i.closest('label'))).join(', ');
        } else {
          label = text(u.querySelector('.fx-label'));
          const c = u.querySelector('input,select,textarea');
          if (!c) continue;
          val = c.type === 'password' ? (c.value ? '••••••••' : '') : c.type === 'checkbox' ? (c.checked ? 'Ha' : 'Yöq')
            : c.type === 'file' ? [...c.files].map(f => f.name).join(', ') : c.tagName === 'SELECT' ? [...c.selectedOptions].map(o => o.text).join(', ') : c.value;
        }
        if (label) rows.push([label, val || '—', k]);
      }
    });
    dl.replaceChildren(...rows.flatMap(([l, v, k]) => {
      const dt = document.createElement('dt'), dd = document.createElement('dd'), s = document.createElement('span'), b = document.createElement('button');
      dt.textContent = l; s.textContent = v;
      b.type = 'button'; b.className = 'fx-wizard__edit'; b.dataset.goto = k; b.textContent = 'Özgartiriş'; b.setAttribute('aria-label', `${l}: oʻzgartirish`);
      dd.append(s, b); return [dt, dd];
    }));
  };
  const show = (i, focus = true) => {
    cur = i;
    panels.forEach((p, k) => { p.hidden = k !== i; });
    steps.forEach((s, k) => {
      s.removeAttribute('aria-current'); s.removeAttribute('data-state');
      s.querySelector('[data-sr]')?.remove();
      const mark = word => { const sr = document.createElement('span'); sr.className = 'fx-sr-only'; sr.dataset.sr = ''; sr.textContent = `, ${word}`; s.append(sr); };
      if (k === i) s.setAttribute('aria-current', 'step');
      else if (bad.has(k)) { s.dataset.state = 'error'; mark('xato bor'); }
      else if (k < i) { s.dataset.state = 'done'; mark('bajarildi'); }
    });
    if (prev) prev.hidden = i === 0;
    if (next) next.hidden = i === last;
    if (submit) submit.hidden = i !== last;
    if (status) status.textContent = `${i + 1}-qadam / ${panels.length}`;
    if (i === reviewIdx) review();
    root.dispatchEvent(new CustomEvent('fx-wizard-step', { bubbles: true, detail: { index: i } }));
    if (focus) { const t = panels[i].querySelector('.fx-wizard__title') || panels[i]; if (!t.hasAttribute('tabindex')) t.tabIndex = -1; t.focus(); }
  };
  next?.addEventListener('click', () => { if (check(cur)) show(Math.min(cur + 1, last)); else show(cur, false); });
  prev?.addEventListener('click', () => show(Math.max(cur - 1, 0)));
  root.addEventListener('click', e => { const g = e.target.closest('[data-goto]'); if (g && root.contains(g)) show(+g.dataset.goto); });
  root.addEventListener('submit', e => {
    if (cur < last) { e.preventDefault(); next?.click(); return; }   // Enter oxirgi qadamdan oldin yubormaydi
    for (let k = 0; k <= last; k++) if (k !== reviewIdx && !check(k)) { e.preventDefault(); show(k, false); controls(k).find(c => !c.checkValidity())?.focus(); return; }
  });
  show(cur, false);
}

// Yozuv tanlovi xulqi (Qaror 22.10 #4): Yangi · Eski lotin · Кирилл. Sahifa matni yangi alifboda yoziladi; tanlov brauzerda
// saqlanadi (localStorage "fx-yozuv"), matn DOM'da brauzerda oʻgiriladi va «Yangi»ga qaytganda asli tiklanadi. Tegilmaydi:
// code, pre, kbd, samp, script, style, textarea, svg, input qiymati, [translate="no"], [data-yozuv-skip], [contenteditable];
// atributlardan faqat alt, title, aria-label, placeholder oʻgiriladi. Eski lotindagi blok (masalan, koʻchirilgan ensiklopediya
// matni) — data-yozuv-manba="eski": «Yangi»da yangi alifboga, «Кирилл»da kirillga oʻgiriladi. Keyin qoʻshilgan matn ham
// (MutationObserver) oʻgiriladi. <html lang> — kirillda uz-Cyrl. Hodisa: document'da "fx-yozuv" (detail — tanlov).
// Ulanish: <div class="fx-segment fx-yozuv" role="group" aria-label="Yozuv" data-fx-yozuv data-yozuv-skip>
//   <button class="fx-segment__item" data-value="yangi|eski|kirill" aria-pressed>. Oʻgirish yadrosi — lib/yozuv.mjs (build qoʻshadi).
// @lib-boshi yozuv
var fxYozuvLib = fxYozuvLib || (() => {
// Yozuv oʻgirish yadrosi (Qaror 22.10 #4): yangi alifbo (davlat alifbosi: ş ç ö ğ; tutuq — oddiy ' U+0027, Qaror 22.10 #11) ⇄ eski lotin ⇄ kirill.
// slug.mjs bilan bitta oila. Hamma loyiha shu yerdan oladi — oʻz nusxasi yozilmaydi (RX, Manbaa, NomLab, RS, FoxOS).
//
//   import { yangiga, eskiga, kirillga, ogir, ogirHtml } from 'foxui/yozuv';
//   yangiga("Oʻzbekiston — shahar")   // "Özbekiston — şahar"     (eski lotin → yangi; bir martalik koʻchirish uchun)
//   eskiga('Özbekiston — şahar')      // "Oʻzbekiston — shahar"   (yangi → eski lotin; oʻquvchi tugmasi)
//   kirillga('Özbekiston — şahar')    // "Ўзбекистон — шаҳар"     (yangi → kirill; oʻquvchi tugmasi)
//   ogirHtml(html, kirillga)          // HTML/markdown’da faqat matn: teg, atribut, code/pre, [translate=no] tegilmaydi
//   kirilldan('маъно Қуръон')         // "ma'no Qur'on"          (kirill → yangi, 1995 imlo; tutuq — ')
//
// Tutuq (Qaror 22.10 #11) — chiqishda har doim oddiy '. Ikki rejim (Oqil, 22.10):
//   yangiga(eski)                         — ESKI matn: ' ’ ʼ ‘ ` o/g dan keyin oʻ/gʻ deb oʻqiladi (O'zbekiston → Özbekiston).
//                                           Eski matnda oddiy ' bilan yozilgan «Bio'ni» → «Biöni» — tabiiy noaniqlik, qoldir bilan.
//   yangiga(yangi, { apostrof: 'tutuq' }) — matn ALLAQACHON yangi alifboda (tutuqni bir xillashtirish, qayta oʻtkazish, sayt qatlami):
//                                           ' ’ ʼ har doim tutuq (Bio'ni, Landing'da qoladi); eski oʻ/gʻ faqat ʻ ‘ bilan taniladi.
//   Yangi alifbodagi matnni standart rejimda qayta oʻtkazmang.
//
// Tegilmaydi (har uch yoʻnalishda): `kod` va ```blok```, URL, e-mail, @username, {{…}}, [[…]], raqamli yoki aralash
// soʻz (h1, 2xl), CamelCase (FoxUI, ChatGPT), fx-/data-/aria-/-- bilan boshlanadigan nom, brend va inglizcha soʻzlar
// (CHET roʻyxati + belgilar: w, ch’siz c, th, ph, ck, ee, oo, ea, ou). Kirilga yangi alifbodagi matn beriladi —
// eski matn avval yangiga() dan oʻtadi (yangi matnni yangiga() dan qayta oʻtkazmang: «Ishoq» → «Işoq» boʻladi).
//
// MAʼLUM CHEGARA — qoldir loyiha masʼuliyati (Oqil, 22.10): chet soʻz belgilar (w, ch’siz c, th, ph, ck, ee, oo, ea, ou, tech, sch+harf,
// -ship, -ed) va CHET roʻyxati bilan aniqlanadi; 20 ming soʻzli inglizcha lugʻatdagi sh/ch’li soʻzlarning ~45 % i (she, march, machine…)
// belgisiz — oʻgiriladi. Oʻzbekcha matnda kam uchraydi; loyihaning oʻz chet soʻzlari, brend va odam ismlari — { qoldir: [...] } bilan.
// Köln, française, Aşgabat kabi oʻzbek harflaridan iborat chet nomlar ham faqat qoldir bilan himoyalanadi.

const APOS = 'ʻ‘\'’`'; // oʻ/gʻ belgisi sifatida yoziladiganlar (ʼ U+02BC — tutuq, unga tegilmaydi)
const UNLI = 'aeiouöAEIOUÖ';

// Brendlar va inglizcha soʻzlar — oʻgirilmaydi (kichik harfda; oxiriga oʻzbekcha qoʻshimcha qoʻshilsa ham)
const CHET = new Set([
  'foxui', 'foxos', 'redfox', 'webfox', 'nomlab', 'manbaa', 'figma', 'telegram', 'google', 'apple', 'microsoft', 'stripe',
  'duolingo', 'tesla', 'spotify', 'airbnb', 'linear', 'uzum', 'github', 'gitlab', 'discord', 'notion', 'mobbin', 'dribbble',
  'hostinger', 'cloudflare', 'docker', 'supabase', 'postgres', 'vercel', 'shopify', 'chatgpt', 'chrome', 'chromium', 'safari',
  'firefox', 'shadcn', 'tailwind', 'astro', 'react', 'vue', 'svelte', 'node', 'npm', 'claude', 'anthropic', 'openai', 'gemini',
  'push', 'hash', 'flash', 'fresh', 'shell', 'shop', 'sheet', 'shift', 'share', 'shape', 'sharp', 'shortcut', 'shot', 'screenshot',
  'chip', 'chips', 'chevron', 'chart', 'chunk', 'child', 'chain', 'change', 'charset', 'checkbox', 'switch', 'touch',
  'search', 'dashboard', 'smash', 'dish', 'fish', 'english', 'publish', 'refresh', 'splash', 'branch', 'match', 'batch',
  'research', 'tech', 'technology', 'tashkent', 'cache', 'prefetch', 'check', 'dash', 'chosen', 'school', 'which', 'much', 'such', 'each',
  'ship', 'short', 'wish', 'crash', 'cash', 'sch', 'shopping', 'fashion', 'chance', 'chef', 'coach', 'champion', 'archive',
  'speech', 'punch', 'lunch', 'bench', 'reach', 'teach', 'finish', 'publisher', 'brush', 'achievement', 'anchor', 'attach',
  'sha', 'ssh', 'chmod', 'chown', 'schema', 'charge', 'attachment', 'changelog', 'channel', 'chapter', 'chart', 'launch', 'launcher', 'merchant', 'mesh', 'rich', 'schedule', 'shine',
  'shiny', 'shorts', 'shrink', 'snapshot', 'shimmer', 'chev', 'shortcuts', 'oklch', 'lch', 'html', 'fetch', 'patch', 'sketch', 'catch', 'stretch', 'chill', 'cherry', 'choose', 'shadow', 'show', 'showcase', 'chatbot',
]);
const QOSHIMCHA = /^(lar|ler|ni|ning|ga|ka|qa|da|dan|gacha|dek|i|si|imiz|ingiz|lari|larni|larga|larda|lardan|laring|dagi|cha|day|siz|li)+$/;
const CHET_BELGI = /w|c(?!h)|th|ph|ck|ee|oo|ea|ou|tech|sch(?![aio])\p{L}|sch$|ship$|\p{L}{5}ed$/iu; // -ship, -ed: membership, established (Oqil sinovi); chr, tch yoʻq — «kichraytirish», «raqobatchi» // sch+harf — scheme, schedule, school (Nozim) // tech — fintech, edtech, agrotech (RX, 22.10)
const CHET_BOSH = /^(research|tech|brand|shop(ping|s|ify)?$|fresh|chat(gpt|bot))/; // shop — faqat butun soʻz: «Shopur», «Shopen» oʻzbekcha // Brandability, Technologies, Shopping…
// Apostrofdan oldingi chet negiz: «portfolio'dagi», «logo'si», «video’lar» — oʻ emas (NomLab, 22.10)
const CHET_NEGIZ = /(logo|portfolio|video|foto|photo|radio|studio|demo|promo|audio|info|kino|metro|euro|pro|avto|auto|blog|bling|ing|hero|flag|tag|bug|log|plug|drag|hashtag|catalog|config)$/i;
const KOD_BOSH = /^(fx|data|aria|js|css|ld|ix|az|crm)$/i;

// Himoyalangan bolaklar: kod, URL, e-mail, @username, {{…}}, [[…]]
const HIMOYA = /```[\s\S]*?```|`[^`\n]*`|\b(?:https?:\/\/|www\.)[^\s<>"')\]]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?<![\w.])@[\w.]+|\{\{[\s\S]*?\}\}|\[\[[\s\S]*?\]\]|\b[\w-]+(?:\.[\w-]+)*\.(?:uz|com|ru|net|org|ai|io|dev|app|png|jpe?g|webp|svg|pdf|mjs|js|css|json|md|html)\b[^\s<>"')\]]*|\b(?:font(?:-family)?|font-[a-z-]+|color|background(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|padding(?:-[a-z-]+)?|border(?:-[a-z-]+)?|display|(?:min-|max-)?(?:width|height|inline-size|block-size)|grid(?:-[a-z-]+)?|flex(?:-[a-z-]+)?|gap|position|inset|top|left|right|bottom|transform|transition|animation|opacity|z-index|line-height|letter-spacing|text-[a-z-]+|content|cursor|outline|box-shadow|overflow)\s*:[^;"<>}]*;?/gi;
// Soʻz: harflar (+ ichidagi apostrof), defis bilan qismlar
const SOZ = /[\p{L}\p{M}\d_ʻʼ‘’'`]+(?:-[\p{L}\p{M}\d_ʻʼ‘’'`]+)*/gu;

function bolakla(s, fn, ibora) {
  let out = '', i = 0;
  for (const m of s.matchAll(ibora || HIMOYA)) {
    // [[havola|taxallus]] — havola tegilmaydi, taxallus koʻrinadigan matn (Obsidian, Manbaa [[m:ID|yozuv]] — Olim)
    const t = m[0], j = t.startsWith('[[') ? t.indexOf('|') : -1;
    out += fn(s.slice(i, m.index)) + (j > 0 ? t.slice(0, j + 1) + fn(t.slice(j + 1, -2)) + ']]' : t); i = m.index + t.length;
  }
  return out + fn(s.slice(i));
}

const yalang = q => q.replace(new RegExp(`[${APOS}ʼ]`, 'g'), '').toLowerCase();
// Qisqartma boshi: 2–4 harf, kamida 2 bosh harf, ʻ siz; qolgani — boʻsh yoki oʻzbekcha qoʻshimcha. Qaytaradi: qisqartma uzunligi yoki 0.
// AQSh, AQShda, AQSHdagi, MChJga, CRMdan (Guli qoidasi, Olim, Oqil 22.10): qisqartma oʻgirilmaydi, qoʻshimcha odatdagidek oʻgiriladi.
function qisqartma(x) {
  if (/[ʻ‘'’`öğÖĞ]/.test(x)) return 0; // ʻ yoki undan kelgan Ö/Ğ — oʻzbekcha (OʻIH ⇄ ÖIH, Olim)
  for (let k = Math.min(4, x.length); k >= 2; k--) {
    const p = x.slice(0, k), r = x.slice(k);
    if ((p.match(/\p{Lu}/gu) || []).length >= 2 && (r === '' || (r === r.toLowerCase() && QOSHIMCHA.test(r.replace(/[ʻ‘'’`]/g, '').replace(/[şçöğ]/g, c => ({ ş: 'sh', ç: 'ch', ö: 'o', ğ: 'g' }[c])))))) return k;
  }
  return 0;
}
// Belgiga tushadigan oʻzbekcha negizlar (Olim, Manbaa bazasi): «inshoot» (oo), «shved» (-ed)
const OZBEK_NEGIZ = /^(inshoot|shved|shveysar|shvetsiya|ideal|transch)/; // + ideallashtirilgan (ea), transchegaraviy (sch)
function chetmi(qism, qoldir) {
  // CamelCase — chet (FoxUI, ChatGPT); ʻ bor soʻz esa oʻzbekcha qisqartma (OʻzME → ÖzME, Olim)
  if (/\d|_/.test(qism) || (/\p{Ll}\p{Lu}/u.test(qism) && !/[ʻ‘öğÖĞ]/.test(qism))) return true; // h1, 2xl, md5; ÖzME — oʻzbekcha
  // qisqartma: 4 harfgacha, kamida 2 bosh harf (SSH, CRM, AQSH, AQSh, MChJ — Guli qoidasi bilan bir xil, Mister Fox) yoki unlisiz (HTTPS, HTML); uzunroq (SHAHAR) oʻgiriladi
  if (/^\p{Lu}{2,}$/u.test(qism) && !/[AEIOUÖ]/.test(qism)) return true; // unlisiz: HTTPS, HTML
  const y = yalang(qism);
  if (OZBEK_NEGIZ.test(y.replace(/[şçöğ]/g, c => ({ ş: 'sh', ç: 'ch', ö: 'o', ğ: 'g' }[c])))) return false; // inşoot (eskiga) ham
  const yb = qism.toLowerCase().replace(/[og][ʻ‘'’`]/g, '·').replace(/[ʻʼ‘’'`]/g, ''); // oʻ/gʻ — bitta harf, belgi hosil qilmaydi
  if (CHET_BELGI.test(yb) || CHET_BOSH.test(y) || qoldir?.has(y)) return true;
  if (qoldir) for (const q of qoldir) if (y.startsWith(q) && QOSHIMCHA.test(y.slice(q.length))) return true; // «Ergashevga», «Dilshodning»
  // bir harfli qoʻshimcha faqat apostrof bilan: «chip’i» — chet, «chunki» — oʻzbekcha (Nozim)
  for (const c of CHET) if (y === c || (y.startsWith(c) && ((QOSHIMCHA.test(y.slice(c.length)) && (y.length - c.length > 1 || qism.length > y.length)) || /^(s|es|d|ed|ing|er|ers)$/.test(y.slice(c.length))))) return true;
  return false;
}
// Soʻz kod boʻlagimi: oldida - . # \\ : = (--fx-…, .klass, #id), ortida ( yoki .harf yoki = (fn(), fayl.mjs, kalit=)
function sozlarda(s, fn, chet = chetmi, qoldir, sozga = x => x) {
  const ib = qoldir?.ibora;
  return bolakla(s, t => t.replace(SOZ, (soz, off, all) => {
    const old = all[off - 1], keyin = all[off + soz.length];
    const initsial = old === '.' && /\p{Lu}/u.test(all[off - 2] || '') && !/[\p{L}\d]/u.test(all[off - 3] || '') && /^\p{Lu}/u.test(soz); // B.Toʻxliyev (Olim)
    if (old && /[.#\\:=]/.test(old) && !initsial) return soz;
    if (old === '-' && /[\p{L}_-]/u.test(all[off - 2] || '')) return soz; // --fx-…, a-b; «-yilgacha» (oldida raqam, boʻshliq yoki boshi) — matn
    if (old === '/') { // yoʻl boʻlagi (/schema/foxui.json, ${x}/admin) — tegilmaydi; «brend/toʻq/yorugʻ», «oʻqish/yozish» — matn
      const bosh = all.lastIndexOf(' ', off) + 1, ox = all.indexOf(' ', off), bol = all.slice(bosh, ox < 0 ? undefined : ox);
      if (/^\.{0,2}\/|\$\{|\u0000|\.[a-z]{2,4}\b/.test(bol)) return soz;
    } // /schema/foxui.json — yoʻl boʻlagi («oʻqish/yozish» — yoʻq)
    if (keyin === '(' || keyin === '=' || (keyin === '.' && /\p{L}/u.test(all[off + soz.length + 1] || ''))) return soz;
    if (/^[sScC][hH]$/.test(soz) && keyin !== '.') return soz; // «sh», «ch» — harf haqida gap; «Sh. Rashidov» — ism bosh harfi, oʻgiriladi
    const q = soz.split('-');
    if (q.length > 1 && KOD_BOSH.test(q[0])) return soz; // fx-chip, data-state
    if (q.length > 1 && q.some(x => /^\d+$/.test(x)) && q.some(x => /^\p{Lu}{2,5}$/u.test(x))) return soz; // SHA-256, UTF-8, ISO-8601 — texnik nom
    return q.map(x => { const k = qisqartma(x); if (k) { const r = x.slice(k); return sozga(x.slice(0, k) + (r && !chet(r, qoldir?.soz) ? fn(r) : r)); } return sozga(chet(x, qoldir?.soz) ? x : fn(x)); }).join('-');
  }), ib);
}
// Yangi alifbodan oʻgirishda (eskiga, kirillga) chet soʻz: oʻzbek alifbosida yoʻq harf (Türkçe, Bremen’dagi é…) yoki yangi harf bilan
// birga sh/ch (Österreich — yangi alifboda sh/ch yozilmaydi). Köln, française, Aşgabat — ajratib boʻlmaydi: loyiha qoldir bilan beradi (Olim, 22.10)
const CHET_HARF = /[üäéèêëıñßåøæàáâãíìîïóòôõúùûœ]/i;
const chetY = (q, qoldir) => chetmi(q, qoldir) || CHET_HARF.test(q) || (/[şçöğ]/i.test(q) && /sh|ch/i.test(q));
const chetK = (q, qoldir) => chetY(q, qoldir) || (/^\p{Lu}{2,5}$/u.test(q) && !/[ÖĞŞÇ]/.test(q));

// qoldir — loyihaning oʻz brend/mijoz nomlari (masalan RX: mijoz nomlari), kichik harfda solishtiriladi
// Bir soʻzli nom — soʻz darajasida; koʻp soʻzli («Toshkent shahar hokimligi») — butun ibora mos kelsa tegilmaydi, boshqa joydagi «shahar» oʻgiriladi (RX, 22.10)
const QKESH = new WeakMap(); // bir xil qoldir massivi — regex bir marta quriladi
const kichik = q => {
  if (!q) return undefined;
  if (typeof q === 'object' && QKESH.has(q)) return QKESH.get(q);
  const r = kichik0(q); if (typeof q === 'object') QKESH.set(q, r); return r;
};
const kichik0 = q => {
  const all = [...q].map(String), kop = all.filter(x => /\s/.test(x.trim()));
  const esc = x => x.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return { soz: new Set(all.filter(x => !/\s/.test(x.trim())).map(yalang)),
    ibora: kop.length ? new RegExp(`${HIMOYA.source}|(?<![\\p{L}])(?:${kop.map(esc).join('|')})(?![\\p{L}])`, 'giu') : undefined };
};
const katta = s => s === s.toUpperCase() && s !== s.toLowerCase();
const harfKatta = (soz, i) => { const c = soz[i]; return c && c !== c.toLowerCase(); };

// ---------- eski lotin → yangi ----------
function yangiSoz(soz) {
  if (/[şçöğŞÇÖĞ]/.test(soz)) return soz; // allaqachon yangi
  const hammaKatta = katta(soz.replace(new RegExp(`[${APOS}ʼ]`, 'g'), '')) && soz.length > 1;
  return soz
    // ’ yoki ' dan keyin faqat qoʻshimcha va oʻzak 4+ harf — ajratgich («hero’da», «logo'lar»), oʻ emas; «tog’da» — ğ
    .replace(new RegExp(`([oOgG])([${APOS}])`, 'g'), (m, h, a, i, w) => ((a === '’' || a === "'") && (((h === 'o' || h === 'O') && !/^\p{L}/u.test(w.slice(i + 2))) || CHET_NEGIZ.test(w.slice(0, i + 1)) || (/^\p{Lu}{2,}$/u.test(w.slice(0, i + 1)) && /^\p{Ll}/u.test(w.slice(i + 2))) || ((h === 'o' || h === 'O') && i >= 3 && QOSHIMCHA.test(w.slice(i + 2).toLowerCase()))) ? m : { o: 'ö', O: 'Ö', g: 'ğ', G: 'Ğ' }[h]))
    .replace(/[sScC][hH]/g, d => { const b = d[0].toLowerCase() === 's' ? 'ş' : 'ç'; return d[0] === d[0].toUpperCase() || hammaKatta ? b.toUpperCase() : b; });
}
// tutuq — oddiy ' (Qaror 22.10 #11): soʻz ichida ikki harf orasidagi ʼ ’ ‘ ʻ ` → ' (maʼno → ma'no, CSS’da → CSS'da)
// o/g dan keyingi ʻ ‘ — oʻ/gʻ belgisi (oʻgirilmagan ism yoki chet soʻzda qoladi: Ulugʻbek), tutuq emas
const TUTUQ = x => x.replace(/(?<=\p{L})[ʼ’`](?=\p{L})|(?<=[^\P{L}oOgG])[ʻ‘](?=\p{L})/gu, "'");
// kirishda ʼ ham boshqa apostroflar kabi: oʻ/gʻ yoki tutuq ekanini yangiSoz bir xil qoida bilan hal qiladi (Oʼzbekiston → Özbekiston)
const yangiSozT = x => yangiSoz(x.replace(/(?<=\p{L})ʼ(?=\p{L})/gu, "'"));
// apostrof: 'tutuq' — matn allaqachon yangi alifboda (oʻ/gʻ faqat ʻ yoki ‘ bilan yozilgan qoldiq): ' ’ ʼ — har doim tutuq (Bio'ni, Landing'da)
const yangiSozQ = x => yangiSoz(x.replace(/(?<=\p{L})['’ʼ](?=\p{L})/gu, '\uE000')).replace(/\uE000/g, "'");
const yangiga = (s, { qoldir, apostrof } = {}) => sozlarda(String(s ?? ''), apostrof === 'tutuq' ? yangiSozQ : yangiSozT, chetmi, kichik(qoldir), TUTUQ);

// ---------- yangi → eski lotin ----------
function eskiSoz(soz) {
  const hammaKatta = soz.length > 1 && katta(soz);
  return soz.replace(/[öÖğĞşŞçÇ]/g, (c, i) => {
    const k = c !== c.toLowerCase(), b = { ö: 'o', ğ: 'g', ş: 's', ç: 'c' }[c.toLowerCase()];
    if (b === 'o' || b === 'g') return (k ? b.toUpperCase() : b) + 'ʻ';
    const ikkinchi = k && harfKatta(soz, i + 1) ? 'H' : 'h'; // ŞAHAR → SHAHAR, AQŞ → AQSh
    return (k ? b.toUpperCase() : b) + ikkinchi;
  });
}
// eskiga: ʻ faqat oʻ/gʻ belgisi; tutuq ʼ har doim ', ’ ‘ ` — o/g dan boshqa harfdan keyin ' (Qaror 22.10 #11)
const TUTUQ_ESKI = x => x.replace(/(?<=\p{L})ʼ(?=\p{L})|(?<=[^\P{L}oOgG])[’‘`](?=\p{L})/gu, "'");
const eskiga = (s, { qoldir } = {}) => sozlarda(String(s ?? ''), eskiSoz, chetY, kichik(qoldir), TUTUQ_ESKI);

// ---------- yangi → kirill ----------
const K = { a: 'а', b: 'б', d: 'д', f: 'ф', g: 'г', ğ: 'ғ', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', ö: 'ў',
  p: 'п', q: 'қ', r: 'р', s: 'с', ş: 'ш', t: 'т', u: 'у', v: 'в', x: 'х', y: 'й', z: 'з', ç: 'ч' };
const KIRILL_SOZ = { // butun soʻz istisnolari (yangi alifboda → kirill): ь va ц
  yanvar: 'январь', fevral: 'февраль', aprel: 'апрель', iyun: 'июнь', iyul: 'июль', sentyabr: 'сентябрь', oktyabr: 'октябрь',
  noyabr: 'ноябрь', dekabr: 'декабрь', funksiya: 'функция', aksiya: 'акция', seksiya: 'секция', litsenziya: 'лицензия',
  sirk: 'цирк', sement: 'цемент', sentr: 'центр', konsert: 'концерт', ofitsiant: 'официант', medal: 'медаль', model: 'модель',
  pochta: 'почта', kompyuter: 'компьютер', tekst: 'текст',
};
function kirillSoz(soz) {
  const asl = soz.toLowerCase(), hammaKatta = soz.length > 1 && katta(soz), bosh = harfKatta(soz, 0);
  let k = KIRILL_SOZ[asl];
  if (!k) {
    k = '';
    for (let i = 0; i < asl.length; i++) {
      const c = asl[i], n = asl[i + 1], p = asl[i - 1];
      if (c === 'y' && n && 'eoua'.includes(n)) { k += { e: 'е', o: 'ё', u: 'ю', a: 'я' }[n]; i++; continue; }
      if (c === 't' && asl.startsWith('tsiya', i)) { k += 'ция'; i += 4; continue; }
      if (c === 'e') { k += !p || UNLI.includes(p) ? 'э' : 'е'; continue; }
      if ('ʼ\'’'.includes(c) && p && n) { if (!(p === 's' && n === 'h')) k += 'ъ'; continue; } // Isʼhoq → Исҳоқ (с+ҳ kirillda adashmaydi)
      k += K[c] ?? c;
    }
  }
  if (hammaKatta) return k.toUpperCase();
  return bosh ? k[0].toUpperCase() + k.slice(1) : k;
}
const kirillga = (s, { qoldir } = {}) => sozlarda(String(s ?? ''), kirillSoz, chetK, kichik(qoldir));

// ---------- oʻzbek kirill → yangi alifbo (1995 imlo qoidasi; Mister Fox, OʻzME importi 22.10) ----------
// е — soʻz boshida, unlidan, ъ/ь dan keyin ye; ц — unlidan keyin ts, boshqa joyda s; ъ — е/ё/ю/я oldida tushadi (объект → obyekt),
// boshqa joyda tutuq ' (маъно → ma'no, Qaror #11); ь tushadi. Katta harf soʻz boʻyicha. Lotin, raqam, tinish belgisi tegilmaydi.
const KL = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p',
  р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ч: 'ç', ш: 'ş', щ: 'ş', ы: 'i', э: 'e', ё: 'yo', ю: 'yu', я: 'ya', ў: 'ö', қ: 'q',
  ғ: 'ğ', ҳ: 'h', ь: '' };
const K_UNLI = 'аеёиоуўэюяы';
function kirSoz(w) {
  const l = w.toLowerCase(), katta = i => w[i] !== l[i]; let o = '';
  for (let i = 0; i < l.length; i++) {
    const c = l[i], p = l[i - 1], n = l[i + 1];
    let r;
    if (c === 'е') r = !p || K_UNLI.includes(p) || p === 'ъ' || p === 'ь' ? 'ye' : 'e';
    else if (c === 'ц') r = p && K_UNLI.includes(p) ? 'ts' : 's';
    else if (c === 'ъ') r = n && 'еёюя'.includes(n) ? '' : "'"; // tutuq — oddiy ' (Qaror #11)
    else r = KL[c] ?? c;
    // katta-kichik harf harfma-harf (ЎзМЭ → ÖzME, ТошДУ → ToşDU); ikki harfli natijada ikkinchisi qoʻshni harfga qarab (Ёз → Yoz, ЁЗУВ → YOZUV)
    if (r && katta(i)) { const qoshni = i + 1 < l.length ? katta(i + 1) : i > 0 && katta(i - 1); r = r[0].toUpperCase() + (qoshni ? r.slice(1).toUpperCase() : r.slice(1)); }
    o += r;
  }
  return o;
}
/** Oʻzbek kirill → yangi alifbo. Kirill boʻlmagan matn oʻzgarmaydi. */
// apostrof faqat ikki kirill harfi orasida ъ (маъно / ма’но); soʻz ortidagi yopuvchi qoʻshtirnoq (‘Тошкент’) — tinish belgisi. Qator boʻlinishi oʻzgarmaydi.
const kirilldan = s => String(s ?? '').replace(/[\p{Script=Cyrillic}](?:[\p{Script=Cyrillic}]|['’ʼ](?=\p{Script=Cyrillic}))*/gu, w => kirSoz(w.replace(/['’ʼ]/g, 'ъ')));

/** yozuv: 'yangi' | 'eski' | 'kirill' — manba yangi alifboda */
const ogir = (s, yozuv, o) => (yozuv === 'eski' ? eskiga(s, o) : yozuv === 'kirill' ? kirillga(s, o) : String(s ?? ''));

// ---------- JSON: faqat koʻrinadigan kalitlar ----------
// Sahifaga JS orqali chiqadigan maʼlumot (data-* JSON, application/json, ld+json) — id, raqam, kalit nomi tegilmaydi (Oqil, Olim korsat(), 22.10)
const KORINADI = ['label', 'title', 'name', 'description', 'text', 'headline', 'alternateName', 'caption', 'summary', 'hint', 'placeholder',
  'alt', 'note', 'question', 'answer', '$description', 'nom', 'izoh', 'matn', 'sarlavha', 'tavsif', 'yorliq', 'savol', 'javob', 'manba_nom', 'eslatma'];
function ogirObj(v, fn, { kalitlar = KORINADI } = {}, k) {
  if (typeof v === 'string') return k !== undefined && kalitlar.includes(k) ? fn(v) : v;
  if (Array.isArray(v)) return v.map(x => ogirObj(x, fn, { kalitlar }, k)); // ichma-ich massiv kalit nomini saqlaydi
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([kk, x]) => [kk, ogirObj(x, fn, { kalitlar }, kk)]));
  return v;
}
const qayta = (s, fn, o, esc) => { try { const j = JSON.parse(esc ? s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&') : s); const r = JSON.stringify(ogirObj(j, fn, o)); return esc ? r.replace(/&/g, '&amp;').replace(/"/g, '&quot;') : r.replace(/<\//g, '<\\/'); } catch { return s; } };

// ---------- HTML/markdown: faqat matn tugunlari ----------
// <template> va <noscript> ichidagi matn ham koʻrinadi (JS nusxalaydi / JS’siz) — oʻgiriladi; textarea va input qiymati — foydalanuvchi yoki baza maʼlumoti, tegilmaydi
const TEGMA = new Set(['code', 'pre', 'kbd', 'samp', 'script', 'style', 'textarea', 'svg', 'math']);
const META = /^<meta\s[^>]*(?:name|property)=["'](?:description|og:title|og:description|twitter:title|twitter:description)["']/i;
// matndagi apostrof entity’lari («bo&#39;lim») — oʻ/gʻ ni koʻrish uchun belgiga ochiladi (matnda xavfsiz)
const ENT = { '#39': "'", '#x27': "'", apos: "'", rsquo: '’', lsquo: '‘', '#8217': '’', '#8216': '‘', '#699': 'ʻ', '#x2bb': 'ʻ' };
const ochEnt = s => s.replace(/&(#39|#x27|apos|rsquo|lsquo|#8217|#8216|#699|#x2bb);/gi, (m, k) => ENT[k.toLowerCase()] ?? m);
// koʻrinadigan matn atributlari (xulqlar data-label-*, data-unit kabi matnni sahifaga chiqaradi)
const ATR = /\s(alt|title|label|aria-label|aria-description|aria-valuetext|aria-roledescription|placeholder|data-tooltip|data-greeting|data-on|data-off|data-label[\w-]*|data-[\w-]*(?:label|matn|text|title|caption|hint|placeholder|empty|nom|unit))=("([^"]*)"|'([^']*)')/g;
/** HTML (yoki HTML aralash markdown) da faqat matnni oʻgiradi: teglar, atributlar (alt, title, aria-label, placeholder’dan tashqari),
 *  code/pre/kbd/samp/script/style, translate="no", data-yozuv-skip va data-yozuv-manba="eski" ichi tegilmaydi. */
function ogirHtml(html, fn, { json = false, kalitlar } = {}) {
  let out = '', i = 0; const stek = []; let jsonTeg = false;
  // teg oxiri — qoʻshtirnoq ichidagi > hisobga olinmaydi (onclick="… b => {…}" — avval teg shu yerda uzilib, JS matn deb oʻgirilardi;
  // 'kb-av-img' → 'kb-av-imğ', qochirish qoʻriqchisi topdi, 22.10). (?=(…))\2 — atomik, orqaga qaytish portlamaydi
  const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z][\w-]*)\b(?:(?=(=\s*"[^"]*"|=\s*'[^']*'|[^>]))\2)*>/g;
  const yopiq = () => stek.length > 0;
  for (const m of String(html ?? '').matchAll(re)) {
    const matn = html.slice(i, m.index);
    out += jsonTeg ? qayta(matn, fn, { kalitlar }) : yopiq() ? matn : fn(ochEnt(matn));
    jsonTeg = false;
    let teg = m[0];
    const nom = m[1]?.toLowerCase();
    if (nom && !teg.startsWith('</')) {
      // data-yozuv-manba="eski" — asl manba matni (masalan, koʻchirilgan ensiklopediya): serverda tegilmaydi, oʻquvchi tugmasi brauzerda oʻgiradi
      const skip = TEGMA.has(nom) || /\stranslate=["']?no\b/i.test(teg) || /\sdata-yozuv-(skip\b|manba=["']?eski)/i.test(teg);
      // textarea: qiymati — foydalanuvchiniki (tegilmaydi), lekin placeholder/title/aria-label koʻrinadi — oʻgiriladi (Manbaa, 22.10)
      if (!yopiq() && (!skip || nom === 'textarea')) teg = teg.replace(ATR, (a, n, _q, d, s) => ` ${n}=${d !== undefined ? `"${fn(ochEnt(d))}"` : `'${fn(ochEnt(s)).replace(/'/g, '&#39;')}'`}`);
      // json: true — <script type="application/(ld+)json"> va {…}/[…] qiymatli data-* atributlarda koʻrinadigan kalitlar
      if (json && !yopiq() && nom === 'script' && /\stype=["']?application\/(ld\+)?json/i.test(teg)) jsonTeg = true;
      if (json && !yopiq() && !skip) teg = teg.replace(/(\sdata-[\w-]+=)"([[{][^"]*)"/g, (a, n, v) => `${n}"${qayta(v, fn, { kalitlar }, true)}"`)
        .replace(/(\sdata-[\w-]+=)'([[{][^']*)'/g, (a, n, v) => `${n}'${qayta(v, fn, { kalitlar }).replace(/'/g, '&#39;')}'`);
      if (!yopiq() && nom === 'meta' && META.test(teg)) teg = teg.replace(/\scontent="([^"]*)"/i, (a, v) => ` content="${fn(ochEnt(v))}"`);
      if (!/\/>$/.test(teg) && !/^(br|hr|img|input|meta|link|wbr|source|col|area|base|embed|param|track)$/.test(nom)) {
        if (skip || yopiq()) stek.push(nom);
      }
    } else if (nom && stek.length && stek[stek.length - 1] === nom) stek.pop();
    out += teg; i = m.index + m[0].length;
  }
  const qolgan = String(html ?? '').slice(i);
  return out + (yopiq() ? qolgan : fn(ochEnt(qolgan)));
}

return { CHET, QOSHIMCHA, yangiga, eskiga, kirillga, kirilldan, ogir, KORINADI, ogirObj, ogirHtml };
})();
// @lib-oxiri yozuv
function yozuv(root) {
  const KEY = 'fx-yozuv', html = document.documentElement, L = fxYozuvLib;
  const S = (window.__fxYozuv ||= { joriy: 'yangi', asl: new WeakMap(), yoz: new WeakMap(), atr: new WeakMap(), obs: null, lang: html.getAttribute('lang') });
  const SKIP = 'code,pre,kbd,samp,script,style,textarea,svg,math,[translate="no"],[data-yozuv-skip],[contenteditable=""],[contenteditable="true"]';
  const ATRS = ['alt', 'title', 'aria-label', 'placeholder'];
  const hisob = (matn, el) => {
    const manba = el?.closest?.('[data-yozuv-manba]')?.dataset.yozuvManba;
    const m = S.joriy, s = manba === 'eski' ? (m === 'eski' ? matn : L.yangiga(matn)) : matn;
    return m === 'kirill' ? L.kirillga(s) : manba === 'eski' || m === 'yangi' ? s : L.eskiga(s);
  };
  const matnTugun = n => {
    const el = n.parentElement;
    if (!el || el.closest(SKIP) || !/\p{L}/u.test(n.data)) return;
    if (!S.asl.has(n) || S.yoz.get(n) !== n.data) S.asl.set(n, n.data); // tashqaridan oʻzgargan boʻlsa — yangi asl
    const v = hisob(S.asl.get(n), el);
    if (v !== n.data) n.data = v;
    S.yoz.set(n, n.data);
  };
  const atribut = el => {
    if (el.closest(SKIP)) return;
    let m = S.atr.get(el); if (!m) S.atr.set(el, (m = {}));
    for (const a of ATRS) {
      const cur = el.getAttribute(a); if (cur == null) continue;
      if (!m[a] || m[a][1] !== cur) m[a] = [cur, cur];
      const v = hisob(m[a][0], el);
      if (v !== cur) el.setAttribute(a, v);
      m[a][1] = v;
    }
  };
  const yur = node => {
    if (node.nodeType === 3) return matnTugun(node);
    if (node.nodeType !== 1) return;
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) matnTugun(n);
    for (const el of [node, ...node.querySelectorAll(ATRS.map(a => `[${a}]`).join(','))]) if (el.nodeType === 1 && ATRS.some(a => el.hasAttribute(a))) atribut(el);
  };
  const qol = v => {
    S.joriy = ['yangi', 'eski', 'kirill'].includes(v) ? v : 'yangi';
    html.dataset.fxYozuv = S.joriy;
    if (S.joriy === 'kirill') html.setAttribute('lang', 'uz-Cyrl'); else if (S.lang) html.setAttribute('lang', S.lang);
    const kerak = S.joriy !== 'yangi' || document.querySelector('[data-yozuv-manba]');
    if (kerak || S.obs) { yur(document.body); if (document.title) { S.sarlavha ??= document.title; document.title = hisob(S.sarlavha, null); } }
    // ClientRouter body'ni almaştiradi (05.11 #14): kuzatuvçi eski body'da qolmasin — joriy body'ga qayta ulanadi
    if (S.obs && S.obsBody !== document.body) { S.obs.disconnect(); S.obs = null; }
    if (kerak && !S.obs) {
      S.obsBody = document.body;
      S.obs = new MutationObserver(rs => { for (const r of rs) r.type === 'childList' ? r.addedNodes.forEach(yur) : r.type === 'characterData' ? matnTugun(r.target) : atribut(r.target); });
      S.obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRS }); // swap-ok: bitta kuzatuvçi (S.obs), body almaşsa qayta ulanadi
    }
    for (const sw of document.querySelectorAll('[data-fx-yozuv]')) for (const b of sw.querySelectorAll('[data-value]')) b.setAttribute('aria-pressed', String(b.dataset.value === S.joriy));
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-value]'); if (!b || !root.contains(b)) return;
    try { localStorage.setItem(KEY, b.dataset.value); } catch {}
    qol(b.dataset.value);
    document.dispatchEvent(new CustomEvent('fx-yozuv', { detail: S.joriy }));
  });
  let saved = null; try { saved = localStorage.getItem(KEY); } catch {}
  qol(saved || S.joriy);
  // sahifa almaşuvi (Astro ClientRouter): <html> atributlari va sarlavha yangi sahifadan keladi, almaşgiç transition:persist bölsa
  // init qayta yurmaydi — tanlangan yozuv yangi body va sarlavhaga bir marta (hujjatga bitta tinglovçi) qayta qöllanadi
  if (!S.swap) { S.swap = true; document.addEventListener('astro:after-swap', () => { S.sarlavha = null; S.lang = html.getAttribute('lang') || S.lang; qol(S.joriy); }); } // swap-ok: bir marta (S.swap)
}

const FX = { agentholat, apikeys, approval, assistant, attachment, audioplayer, auth, backtotop, banner, beam, bg, browserdialog, bulkbar, burst, calendar, canvas, captcha, cardstack, carousel, cart, cascader, chart, checkall, checklist, checkpoint, clock, colorpicker, combobox, command, commandfor, comments, compare, composer, consent, context, contextmenu, conversation, copy, countdown, coupon, currency, cursor, dateinput, datepicker, daterange, daystrip, dialog, drag, dropzone, effects, emoji, emojipicker, errsummary, fab, facets, field, filterbar, floatwin, footer, format, gradientpicker, gridlist, heatmap, helpful, hovercard, iconmotion, image, inbox, inlineedit, install, integrations, jsonfield, knob, landmarks, langswitch, legend, lens, letter, lightbox, magnet, markdown, marquee, mask, members, mention, menu, menubar, minichat, msgactions, multiselect, nav, notifprefs, notify, number, offline, orb, orbit, otp, overflow, particles, path, peek, phone, pin, product, qr, questionnaire, quickexit, quote, rail, railpins, rating, reactbar, reasoning, reltime, reveal, richtext, ripple, savebar, scrollarea, scrollstory, search, searchhint, segment, sessionwarn, share, sheet, shell, shortcuts, sitedrawer, siteheader, slider, sortable, split, stat, steps, suggestions, switcher, table, tabs, tags, terminal, textfx, themeswitch, ticker, tilt, timefield, tip, tma, toaster, toc, togglegroup, toolbar, tour, tracker, transfer, tree, treeselect, truncate, uiscale, upload, videodialog, videoplayer, vt, watermark, wizard, yozuv };
export function init(scope = document) { for (const [n, fn] of Object.entries(FX)) for (const el of scope.querySelectorAll(`[data-fx-${n}]:not([data-fx-ready~="${n}"])`)) { fn(el); el.dataset.fxReady = ((el.dataset.fxReady || '') + ' ' + n).trim(); } }
export { agentholat, apikeys, approval, assistant, attachment, audioplayer, auth, backtotop, banner, beam, bg, browserdialog, bulkbar, burst, calendar, canvas, captcha, cardstack, carousel, cart, cascader, chart, checkall, checklist, checkpoint, clock, colorpicker, combobox, command, commandfor, comments, compare, composer, consent, context, contextmenu, conversation, copy, countdown, coupon, currency, cursor, dateinput, datepicker, daterange, daystrip, dialog, drag, dropzone, effects, emoji, emojipicker, errsummary, fab, facets, field, filterbar, floatwin, footer, format, gradientpicker, gridlist, heatmap, helpful, hovercard, iconmotion, image, inbox, inlineedit, install, integrations, jsonfield, knob, landmarks, langswitch, legend, lens, letter, lightbox, magnet, markdown, marquee, mask, members, mention, menu, menubar, minichat, msgactions, multiselect, nav, notifprefs, notify, number, offline, orb, orbit, otp, overflow, particles, path, peek, phone, pin, product, qr, questionnaire, quickexit, quote, rail, railpins, rating, reactbar, reasoning, reltime, reveal, richtext, ripple, savebar, scrollarea, scrollstory, search, searchhint, segment, sessionwarn, share, sheet, shell, shortcuts, sitedrawer, siteheader, slider, sortable, split, stat, steps, suggestions, switcher, table, tabs, tags, terminal, textfx, themeswitch, ticker, tilt, timefield, tip, tma, toaster, toc, togglegroup, toolbar, tour, tracker, transfer, tree, treeselect, truncate, uiscale, upload, videodialog, videoplayer, vt, watermark, wizard, yozuv };
if (typeof document !== 'undefined') { document.addEventListener('fx-init', e => init(e.target)); document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', () => init()) : init(); }

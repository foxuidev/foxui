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
export function emoji(root) {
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

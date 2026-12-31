// Kartlar, el değerlendirme, Chen formülü
// Kart = 0..51 tamsayı. rank = c >> 2 (0='2' ... 12='A'), suit = c & 3 (♠ ♥ ♦ ♣)
(function (PG) {
  const RANKS = '23456789TJQKA';
  const RANK_LABEL = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const T = PG.T;
  const RANK_NAME = ['2', '3', '4', '5', '6', '7', '8', '9', '10', T('Vale', 'Jack'), T('Kız', 'Queen'), T('Papaz', 'King'), T('As', 'Ace')];
  const SUITS = ['♠', '♥', '♦', '♣'];
  const SUIT_CH = 'shdc';
  const CAT = T(['Yüksek Kart', 'Per', 'Döper', 'Üçlü', 'Kent', 'Renk', 'Ful', 'Kare', 'Sıralı Renk'],
    ['High Card', 'Pair', 'Two Pair', 'Three of a Kind', 'Straight', 'Flush', 'Full House', 'Four of a Kind', 'Straight Flush']);

  const make = (r, s) => (r << 2) | s;
  const parse = str => make(RANKS.indexOf(str[0].toUpperCase()), SUIT_CH.indexOf(str[1].toLowerCase()));
  const str = c => RANKS[c >> 2] + SUIT_CH[c & 3];
  const deck = () => { const d = []; for (let i = 0; i < 52; i++) d.push(i); return d; };

  function straightHigh(mask) {
    for (let h = 12; h >= 4; h--) { const m = 0x1f << (h - 4); if ((mask & m) === m) return h; }
    if ((mask & 0x100f) === 0x100f) return 3; // A-2-3-4-5
    return -1;
  }
  function topRanks(mask, n) {
    const out = [];
    for (let r = 12; r >= 0 && out.length < n; r--) if (mask & (1 << r)) out.push(r);
    return out;
  }
  function mk(cat, ks) { let s = cat; for (let i = 0; i < 5; i++) s = s * 16 + (ks[i] || 0); return s; }
  const catOf = score => Math.floor(score / 1048576);

  const rc = new Int8Array(13);
  // 5-7 kartın en iyi el skorunu döndürür (büyük = iyi)
  function evaluate(cards) {
    rc.fill(0);
    const sc = [0, 0, 0, 0], sm = [0, 0, 0, 0];
    let rm = 0;
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i], r = c >> 2, s = c & 3;
      rc[r]++; sc[s]++; sm[s] |= 1 << r; rm |= 1 << r;
    }
    let flushMask = 0;
    for (let s = 0; s < 4; s++) if (sc[s] >= 5) {
      const sf = straightHigh(sm[s]);
      if (sf >= 0) return mk(8, [sf]);
      flushMask = sm[s];
    }
    let q = -1, t1 = -1, t2 = -1, p1 = -1, p2 = -1;
    for (let r = 12; r >= 0; r--) {
      const n = rc[r];
      if (n === 4) q = r;
      else if (n === 3) { if (t1 < 0) t1 = r; else if (t2 < 0) t2 = r; }
      else if (n === 2) { if (p1 < 0) p1 = r; else if (p2 < 0) p2 = r; }
    }
    if (q >= 0) return mk(7, [q, topRanks(rm & ~(1 << q), 1)[0]]);
    if (t1 >= 0 && (t2 >= 0 || p1 >= 0)) return mk(6, [t1, Math.max(t2, p1)]);
    if (flushMask) return mk(5, topRanks(flushMask, 5));
    const st = straightHigh(rm);
    if (st >= 0) return mk(4, [st]);
    if (t1 >= 0) return mk(3, [t1, ...topRanks(rm & ~(1 << t1), 2)]);
    if (p2 >= 0) return mk(2, [p1, p2, topRanks(rm & ~(1 << p1) & ~(1 << p2), 1)[0]]);
    if (p1 >= 0) return mk(1, [p1, ...topRanks(rm & ~(1 << p1), 3)]);
    return mk(0, topRanks(rm, 5));
  }

  function kickers(score) {
    const k = []; let s = score;
    for (let i = 4; i >= 0; i--) { k[i] = s % 16; s = Math.floor(s / 16); }
    return k;
  }
  function describe(score) {
    const cat = catOf(score), k = kickers(score), N = RANK_NAME;
    const hi = T('yüksek', 'high');
    switch (cat) {
      case 8: return k[0] === 12 ? T('Royal Floş', 'Royal Flush') : `${CAT[8]} (${N[k[0]]} ${hi})`;
      case 7: return `${CAT[7]} (${N[k[0]]})`;
      case 6: return `${CAT[6]} (${N[k[0]]} / ${N[k[1]]})`;
      case 5: return `${CAT[5]} (${N[k[0]]} ${hi})`;
      case 4: return `${CAT[4]} (${N[k[0]]} ${hi})`;
      case 3: return `${CAT[3]} (${N[k[0]]})`;
      case 2: return `${CAT[2]} (${N[k[0]]} & ${N[k[1]]})`;
      case 1: return `${CAT[1]} (${N[k[0]]})`;
      default: return `${CAT[0]} (${N[k[0]]})`;
    }
  }
  // 7 karttan en iyi 5'li kombinasyon
  function best5(cards) {
    let best = -1, bc = null;
    const n = cards.length;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++)
      for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) {
        const h = [cards[a], cards[b], cards[c], cards[d], cards[e]];
        const s = evaluate(h);
        if (s > best) { best = s; bc = h; }
      }
    return { cards: bc, score: best };
  }

  function html(c, cls = '') {
    if (c == null || c < 0) return `<div class="card back ${cls}"></div>`;
    const r = c >> 2, s = c & 3;
    return `<div class="card suit${s} ${cls}"><span class="cr">${RANK_LABEL[r]}</span><span class="cs">${SUITS[s]}</span></div>`;
  }

  function handCode(c1, c2) {
    let r1 = c1 >> 2, r2 = c2 >> 2;
    if (r2 > r1) [r1, r2] = [r2, r1];
    if (r1 === r2) return RANKS[r1] + RANKS[r2];
    return RANKS[r1] + RANKS[r2] + ((c1 & 3) === (c2 & 3) ? 's' : 'o');
  }

  // Chen formülü — preflop el gücü için basit puanlama
  const chenVal = r => r === 12 ? 10 : r === 11 ? 8 : r === 10 ? 7 : r === 9 ? 6 : (r + 2) / 2;
  function chenBreakdown(c1, c2, withSteps = true) {
    let r1 = c1 >> 2, r2 = c2 >> 2;
    if (r2 > r1) [r1, r2] = [r2, r1];
    const steps = [];
    const v = chenVal(r1);
    let sc = v;
    if (withSteps) steps.push(T(`En yüksek kart ${RANK_LABEL[r1]}: ${v} puan`, `Highest card ${RANK_LABEL[r1]}: ${v} points`));
    if (r1 === r2) {
      sc = Math.max(5, v * 2);
      if (withSteps) steps.push(T(`Per: puan ikiye katlanır (en az 5) → ${sc}`, `Pair: points doubled (minimum 5) → ${sc}`));
      return { score: Math.ceil(sc), steps };
    }
    if ((c1 & 3) === (c2 & 3)) { sc += 2; if (withSteps) steps.push(T('Aynı renk (suited): +2', 'Suited: +2')); }
    const gap = r1 - r2 - 1;
    const pen = [0, 1, 2, 4][gap] ?? 5;
    if (pen) { sc -= pen; if (withSteps) steps.push(T(`Kartlar arası boşluk ${gap}: −${pen}`, `Gap of ${gap}: −${pen}`)); }
    else if (withSteps) steps.push(T('Ardışık kartlar: ceza yok', 'Connected cards: no penalty'));
    if (gap <= 1 && r1 < 10) { sc += 1; if (withSteps) steps.push(T('Q altı ardışık/tek boşluklu kartlar: +1 (kent potansiyeli)', 'Both below Q with 0–1 gap: +1 (straight potential)')); }
    const fin = Math.ceil(sc);
    if (withSteps && fin !== sc) steps.push(T(`Yukarı yuvarla → ${fin}`, `Round up → ${fin}`));
    return { score: fin, steps };
  }
  const chen = (c1, c2) => chenBreakdown(c1, c2, false).score;

  PG.cards = {
    RANKS, RANK_LABEL, RANK_NAME, SUITS, CAT, make, parse, str, deck,
    evaluate, catOf, describe, best5, html, handCode, chen, chenBreakdown,
  };
})(globalThis.PG = globalThis.PG || {});

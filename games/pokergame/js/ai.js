// Bot karakterleri ve karar mantığı
(function (PG) {
  const T = PG.T;
  const PERSONAS = {
    kaya: {
      id: 'kaya', name: T('Kaya', 'Rock'), avatar: '🪨', tag: T('Sıkı-Pasif', 'Tight-Passive'), loose: 0.15, aggr: 0.25, bluff: 0.03,
      desc: T('Az el oynar, nadiren saldırır. Bahis yapıyorsa genelde gerçekten güçlüdür.', 'Plays few hands and rarely attacks. If it bets, it usually has it.'),
      exploit: T('Blindlarını sık çal. O bahis yapınca marjinal ellerle çekil.', 'Steal its blinds often. When it bets, fold your marginal hands.'),
    },
    simsek: {
      id: 'simsek', name: T('Şimşek', 'Bolt'), avatar: '⚡', tag: T('Gevşek-Agresif', 'Loose-Aggressive'), loose: 0.85, aggr: 0.9, bluff: 0.35,
      desc: T('Çok el oynar, sürekli baskı kurar, sık blöf yapar.', 'Plays lots of hands, applies constant pressure, bluffs often.'),
      exploit: T('Ona karşı orta-güçlü ellerle daha geniş gör; güçlü ellerle bırak o bahis yapsın.', 'Call wider with medium-strength hands; with strong hands, let it do the betting.'),
    },
    tilki: {
      id: 'tilki', name: T('Tilki', 'Fox'), avatar: '🦊', tag: T('Sıkı-Agresif', 'Tight-Aggressive'), loose: 0.35, aggr: 0.75, bluff: 0.18,
      desc: T('Disiplinli ve saldırgan. Masanın en zorlu oyuncusu.', 'Disciplined and aggressive. The toughest player at the table.'),
      exploit: T('Pozisyon avantajını kullan, ona karşı gereksiz blöflerden kaçın.', 'Use your position and avoid needless bluffs against it.'),
    },
    marti: {
      id: 'marti', name: T('Martı', 'Gull'), avatar: '🐦', tag: T('Gevşek-Pasif', 'Loose-Passive'), loose: 0.85, aggr: 0.15, bluff: 0.03,
      desc: T('Her şeyi görür (call istasyonu), nadiren artırır.', 'Calls everything (a calling station), rarely raises.'),
      exploit: T('Asla blöf yapma. İyi ellerle büyük değer bahisleri yap.', 'Never bluff it. Make big value bets with good hands.'),
    },
    baykus: {
      id: 'baykus', name: T('Baykuş', 'Owl'), avatar: '🦉', tag: T('Dengeli', 'Balanced'), loose: 0.5, aggr: 0.5, bluff: 0.14,
      desc: T('Ne çok sıkı ne çok gevşek. Ortalama bir rakip.', 'Neither too tight nor too loose. An average opponent.'),
      exploit: T('Temel stratejini uygula: pozisyon, el seçimi ve pot oranı.', 'Stick to fundamentals: position, hand selection and pot odds.'),
    },
  };

  function mkRaise(g, p, to) {
    const maxTo = p.bet + p.stack;
    let amt = Math.round(to / 5) * 5;
    amt = Math.max(amt, g.currentBet + g.minRaise);
    return { type: 'raise', amount: Math.min(maxTo, amt) };
  }
  const passOrCall = (g, p) => (g.currentBet - p.bet > 0 ? { type: 'call' } : { type: 'check' });

  function preflop(g, p, P) {
    const ch = PG.cards.chen(p.hole[0], p.hole[1]);
    const pos = g.posName(p);
    const posBonus = g.n === 2 ? 3 : ({ BTN: 1.5, CO: 1, HJ: 0.3, UTG: 0, SB: 0.5, BB: 0.5 }[pos] || 0);
    const s = ch + posBonus + (P.loose - 0.5) * 4 + (Math.random() - 0.5) * 1.5;
    const toCall = g.currentBet - p.bet;
    const L = g.currentBet / g.bb;
    const r = Math.random();
    const aggressive = () => Math.random() < 0.5 + P.aggr * 0.5;

    if (g.raises === 0) {
      if (s >= 8.5 && aggressive()) return mkRaise(g, p, 3 * g.bb);
      if (s >= 8.5) return passOrCall(g, p);
      if (s >= 6.5 && P.loose > 0.6 && toCall > 0) return { type: 'call' };
      if (toCall === 0) return { type: 'check' };
      if (r < P.bluff * 0.25 && (pos === 'BTN' || pos === 'CO')) return mkRaise(g, p, 3 * g.bb);
      return { type: 'fold' };
    }
    if (L <= 7) {
      if (s >= 13 && g.raises < 4 && aggressive()) return mkRaise(g, p, g.currentBet * 3);
      if (s >= 9.5 + (L - 3) * 0.4) return { type: 'call' };
      if (r < P.bluff * 0.12 && g.raises < 2) return mkRaise(g, p, g.currentBet * 3);
      return { type: 'fold' };
    }
    if (s >= 15.5 && g.raises < 5) return mkRaise(g, p, g.currentBet * 2.5);
    const big = toCall > p.stack * 0.4;
    if (s >= (big ? 13.5 : 11.5)) return { type: 'call' };
    return { type: 'fold' };
  }

  function postflop(g, p, P) {
    const toCall = g.currentBet - p.bet;
    const pot = g.pot();
    const opps = g.players.filter(x => x !== p && !x.folded).length;
    const eq = PG.equity.equity(p.hole, g.board, Math.max(1, opps), 320).eq;
    const rs = eq * (opps + 1); // 1 = ortalama el
    const r = Math.random();

    if (toCall === 0) {
      const th = 1.55 - P.loose * 0.35 + (1 - P.aggr) * 0.3;
      if (rs > th && r < 0.4 + P.aggr * 0.6) return mkRaise(g, p, pot * (0.5 + Math.random() * 0.3));
      if (r < P.bluff * 0.35 && opps <= 2) return mkRaise(g, p, pot * 0.5);
      return { type: 'check' };
    }
    const potOdds = toCall / (pot + toCall);
    const adjEq = eq - 0.04 * g.raises + (P.loose - 0.5) * 0.08;
    const canRaise = g.raises < 3 || rs > 2.5;
    if (canRaise && adjEq > 0.62 + (1 - P.aggr) * 0.15 && r < 0.3 + P.aggr * 0.6) return mkRaise(g, p, g.currentBet * 2.8);
    if (adjEq >= potOdds) {
      if (toCall >= p.stack && adjEq < potOdds + 0.05 && P.loose < 0.7) return { type: 'fold' };
      return { type: 'call' };
    }
    if (canRaise && r < P.bluff * 0.12 && g.raises < 2) return mkRaise(g, p, g.currentBet * 2.8);
    return { type: 'fold' };
  }

  function decide(g, p) {
    const P = p.persona || PERSONAS.baykus;
    return g.street === 0 ? preflop(g, p, P) : postflop(g, p, P);
  }

  PG.ai = { PERSONAS, decide };
})(globalThis.PG = globalThis.PG || {});

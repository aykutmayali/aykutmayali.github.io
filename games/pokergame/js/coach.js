// Koç: anlık analiz, öneri ve el sonu karar değerlendirmesi
(function (PG) {
  const C = PG.cards, T = PG.T;
  const P = v => Math.round(v * 100) + '%';
  const TH6 = { UTG: 8, HJ: 7, CO: 6, BTN: 5, SB: 6, BB: 6 };
  const TH2 = { BTN: 3, BB: 5 };
  const threshold = (g, p) => (g.n === 2 ? TH2 : TH6)[g.posName(p)] ?? 7;

  function analyze(g, p) {
    const toCall = Math.max(0, g.currentBet - p.bet);
    const pot = g.pot();
    const opps = g.players.filter(x => x !== p && !x.folded).length;
    const eq = PG.equity.equity(p.hole, g.board, Math.max(1, opps), 1500).eq;
    const i = {
      street: g.street, toCall: Math.min(toCall, p.stack), pot, opps, eq, rs: eq * (opps + 1),
      potOdds: toCall > 0 ? Math.min(toCall, p.stack) / (pot + Math.min(toCall, p.stack)) : 0,
      pos: g.posName(p), raises: g.raises, bb: g.bb, stack: p.stack,
    };
    if (g.street === 0) {
      const cb = C.chenBreakdown(p.hole[0], p.hole[1]);
      i.chen = cb.score; i.chenSteps = cb.steps; i.th = threshold(g, p); i.code = C.handCode(p.hole[0], p.hole[1]);
    } else {
      const sc = C.evaluate(p.hole.concat(g.board));
      i.made = C.describe(sc); i.cat = C.catOf(sc);
      if (g.board.length < 5) { const o = PG.equity.outs(p.hole, g.board, 4); i.outs = o.length; i.outCards = o; }
    }
    i.advice = advise(i);
    return i;
  }

  function drawText(i) {
    if (!i.outs) return '';
    return i.street === 1
      ? T(` ${i.outs} out → river'a kadar ≈ ${Math.min(100, i.outs * 4)}%.`, ` ${i.outs} outs → ≈ ${Math.min(100, i.outs * 4)}% by the river.`)
      : T(` ${i.outs} out → river'da ≈ ${i.outs * 2}%.`, ` ${i.outs} outs → ≈ ${i.outs * 2}% on the river.`);
  }

  function advise(i) {
    if (i.street === 0) {
      if (i.raises === 0) {
        if (i.chen >= i.th) return { action: 'raise', cls: 'good', text: T(`${i.code} (Chen ${i.chen}) ${i.pos} için açılış eşiğinin (${i.th}) üzerinde. ~3BB artır.`, `${i.code} (Chen ${i.chen}) is above the ${i.pos} opening threshold (${i.th}). Raise ~3BB.`) };
        if (i.toCall === 0) return { action: 'check', cls: 'info', text: T('Eşik altında ama bedava: Pas ile flop\'u gör.', 'Below the threshold, but it\'s free: check and see the flop.') };
        return { action: 'fold', cls: 'warn', text: T(`${i.code} (Chen ${i.chen}) ${i.pos} için zayıf (eşik ${i.th}). Çekil.`, `${i.code} (Chen ${i.chen}) is too weak for ${i.pos} (threshold ${i.th}). Fold.`) };
      }
      if (i.chen >= 12) return { action: 'raise', cls: 'good', text: T(`Premium el (${i.code})! Yeniden artır (3-bet).`, `Premium hand (${i.code})! Re-raise (3-bet).`) };
      if (i.chen >= i.th + 2) return { action: 'call', cls: 'info', text: T('Artırmaya karşı oynanabilir el: Gör. Çok büyük bahislere dikkat.', 'Playable against a raise: call. Be careful with very large bets.') };
      if (i.pos === 'BB' && i.chen >= i.th && i.potOdds < 0.3) return { action: 'call', cls: 'info', text: T(`Big blind'dan iyi fiyatla savunma: Gör (gereken equity ${P(i.potOdds)}).`, `Defend the big blind at a good price: call (required equity ${P(i.potOdds)}).`) };
      return { action: 'fold', cls: 'warn', text: T(`Artırmaya karşı ${i.code} (Chen ${i.chen}) yeterince güçlü değil. Çekil.`, `${i.code} (Chen ${i.chen}) isn't strong enough against a raise. Fold.`) };
    }
    const d = drawText(i);
    if (i.toCall === 0) {
      if (i.rs >= 1.5) return { action: 'raise', cls: 'good', text: T(`Güçlü elin var (${i.made}). Değer bahsi yap: pot'un ~%60'ı.`, `You have a strong hand (${i.made}). Bet for value: ~60% of the pot.`) };
      if (i.outs >= 8) return { action: 'raise', cls: 'info', text: T('Güçlü draw: yarı-blöf bahsi düşünebilirsin.', 'Strong draw: consider a semi-bluff bet.') + d };
      return { action: 'check', cls: 'info', text: T('Bahis için yeterince güçlü değil. Pas.', 'Not strong enough to bet. Check.') + d };
    }
    if (i.eq >= i.potOdds + 0.15 && i.rs >= 1.5) return { action: 'raise', cls: 'good', text: T(`Equity ${P(i.eq)}, gereken ${P(i.potOdds)}. Artır ve değer al.`, `Equity ${P(i.eq)}, required ${P(i.potOdds)}. Raise for value.`) };
    if (i.eq >= i.potOdds) return { action: 'call', cls: 'good', text: T(`Equity ${P(i.eq)} ≥ gereken ${P(i.potOdds)}. Gör kârlı.`, `Equity ${P(i.eq)} ≥ required ${P(i.potOdds)}. Calling is profitable.`) + d };
    return { action: 'fold', cls: 'warn', text: T(`Equity ${P(i.eq)} < gereken ${P(i.potOdds)}. Pot oranı call'u desteklemiyor.`, `Equity ${P(i.eq)} < required ${P(i.potOdds)}. The pot odds don't justify a call.`) + d };
  }

  // El sonunda verilen kararı değerlendir. cls: good | ok | warn | bad | info
  function grade(i, type) {
    const g = (cls, tr, en) => ({ cls, text: T(tr, en) });
    if (i.street === 0) {
      if (i.raises === 0) {
        if (type === 'raise') return i.chen >= i.th - 1 ? g('good', `Doğru açılış (${i.code}).`, `Correct open (${i.code}).`) : g('warn', `Gevşek açılış: ${i.code} Chen ${i.chen}, ${i.pos} eşiği ${i.th}.`, `Loose open: ${i.code} Chen ${i.chen}, ${i.pos} threshold ${i.th}.`);
        if (type === 'call') return i.chen >= i.th ? g('warn', `Güçlü elle (${i.code}) limp: artırarak açmak daha iyi.`, `Limping a strong hand (${i.code}): raising is better.`) : g('warn', 'Limp (sadece görmek) genelde zayıftır: ya artır ya çekil.', 'Limping is usually weak: either raise or fold.');
        if (type === 'check') return g('ok', 'Big blind\'da bedava flop.', 'Free flop in the big blind.');
        if (type === 'fold') return i.chen >= i.th + 1 ? g('warn', `${i.code} ${i.pos}'dan açılabilirdi (Chen ${i.chen} ≥ ${i.th}).`, `${i.code} could be opened from ${i.pos} (Chen ${i.chen} ≥ ${i.th}).`) : g('good', `Disiplinli fold (${i.code}).`, `Disciplined fold (${i.code}).`);
      } else {
        if (type === 'fold') return i.chen >= 12 ? g('bad', `Premium eli (${i.code}) artırmaya karşı attın!`, `You folded a premium hand (${i.code}) to a raise!`) : g('good', 'Artırmaya karşı disiplinli fold.', 'Disciplined fold against a raise.');
        if (type === 'call') return i.chen >= i.th + 1 ? g('good', `Makul call (${i.code}).`, `Reasonable call (${i.code}).`) : g('warn', `Zayıf elle (${i.code}) artırmayı gördün.`, `You called a raise with a weak hand (${i.code}).`);
        if (type === 'raise') return i.chen >= 11 ? g('good', `Güçlü elle 3-bet (${i.code}).`, `3-bet with a strong hand (${i.code}).`) : g('info', 'Hafif 3-bet: blöf olarak işe yarayabilir ama riskli.', 'Light 3-bet: can work as a bluff, but it\'s risky.');
      }
      return { cls: 'ok', text: '' };
    }
    if (i.toCall > 0) {
      if (type === 'fold') return i.eq > i.potOdds + 0.1 ? g('warn', `Equity ${P(i.eq)} gereken ${P(i.potOdds)}'den yüksekti — call kârlı olabilirdi.`, `Equity ${P(i.eq)} was above the required ${P(i.potOdds)} — calling may have been profitable.`) : g('good', 'Pot oranına uygun fold.', 'Fold consistent with pot odds.');
      if (type === 'call') return i.eq < i.potOdds - 0.08 ? g('bad', `Equity ${P(i.eq)} < gereken ${P(i.potOdds)}: kârsız call.`, `Equity ${P(i.eq)} < required ${P(i.potOdds)}: unprofitable call.`) : g('good', 'Pot oranına uygun call.', 'Call consistent with pot odds.');
      if (type === 'raise') return i.rs >= 1.3 ? g('good', 'Güçlü elle artırma: değer.', 'Raise with a strong hand: value.') : (i.outs >= 8 ? g('good', 'Draw ile yarı-blöf: iki yoldan kazanma şansı.', 'Semi-bluff with a draw: two ways to win.') : g('info', 'Blöf artırması: rakip tipine göre değerlendir.', 'Bluff raise: judge it by the opponent type.'));
    } else {
      if (type === 'check') return i.rs >= 1.8 ? g('warn', `Çok güçlü elle (${i.made}) pas: değer kaçırmış olabilirsin.`, `Checked a very strong hand (${i.made}): you may have missed value.`) : { cls: 'ok', text: '' };
      if (type === 'raise') return i.rs >= 1.2 ? g('good', 'Değer bahsi.', 'Value bet.') : (i.outs >= 8 ? g('good', 'Yarı-blöf bahsi.', 'Semi-bluff bet.') : g('info', 'Blöf bahsi: call istasyonlarına karşı riskli.', 'Bluff bet: risky against calling stations.'));
    }
    return { cls: 'ok', text: '' };
  }

  PG.coach = { analyze, advise, grade, TH6 };
})(globalThis.PG = globalThis.PG || {});

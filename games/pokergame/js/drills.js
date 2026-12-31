// Yan oyunlar / antrenmanlar
(function (PG) {
  const U = PG.util, C = PG.cards, EQ = PG.equity, T = PG.T;

  function draw(n, dead = []) {
    const d = C.deck().filter(c => !dead.includes(c));
    for (let i = 0; i < n; i++) { const j = i + U.rand(d.length - i); const t = d[i]; d[i] = d[j]; d[j] = t; }
    return d.slice(0, n);
  }
  const cardsHTML = (cs, hl = null, cls = '') =>
    `<div class="cards ${cls}">${cs.map(c => C.html(c, hl ? (hl.includes(c) ? 'hl' : 'dim') : '')).join('')}</div>`;

  function numOptions(correct, spread = 3, min = 0, f = String) {
    const set = new Set([correct]); let g = 0;
    while (set.size < 4 && g++ < 200) {
      const v = correct + (U.rand(spread) + 1) * (Math.random() < 0.5 ? -1 : 1);
      if (v >= min) set.add(v);
    }
    return [...set].sort((a, b) => a - b).map(v => ({ label: f(v), value: String(v) }));
  }

  const CAT_TIPS = T([
    'Hiçbir kombinasyon yoksa en yüksek kartlar karşılaştırılır.',
    'İki aynı değerli kart. Eşitlikte yan kartlar (kicker) belirler.',
    'İki farklı per. Önce büyük per, sonra küçük per, sonra kicker.',
    'Üç aynı değerli kart. Elinde per + masada bir tane = "set", en gizli üçlüdür.',
    'Beş ardışık kart. As hem en yüksek (10-A) hem en düşük (A-5) olabilir.',
    'Aynı renkten beş kart. Kentten güçlüdür!',
    'Üçlü + per. Eşitlikte önce üçlünün değeri bakılır.',
    'Dört aynı değerli kart. Çok nadir.',
    'Aynı renkten ardışık beş kart. 10-J-Q-K-A ise Royal Floş.',
  ], [
    'With no combination, the highest cards are compared.',
    'Two cards of the same rank. Ties are decided by the side cards (kickers).',
    'Two different pairs. Higher pair first, then lower pair, then kicker.',
    'Three cards of the same rank. A pocket pair + one on the board = a "set", the most hidden trips.',
    'Five consecutive cards. The Ace can be high (10-A) or low (A-5).',
    'Five cards of the same suit. It beats a straight!',
    'Three of a kind + a pair. Ties are decided by the trips first.',
    'Four cards of the same rank. Very rare.',
    'Five consecutive cards of the same suit. 10-J-Q-K-A is a Royal Flush.',
  ]);

  // ---------- 1. El Adı
  const handname = {
    id: 'handname', icon: '🃏', name: T('El Adı', 'Name the Hand'), short: T('7 karttan eli tanı', 'read the hand from 7 cards'), rounds: 10,
    desc: T('7 karttan en iyi 5 kartlık eli bul. Isınma için ideal: hızlı ve refleks geliştirir.', 'Find the best 5-card hand from 7 cards. Ideal warm-up: fast and builds reflexes.'),
    gen() {
      const W = [1, 1.1, 1.2, 1.2, 1.2, 1.2, 1.2, 0.7, 0.25];
      let r = Math.random() * W.reduce((a, b) => a + b), target = 0;
      for (; target < 8; target++) { r -= W[target]; if (r < 0) break; }
      let cs, sc;
      for (let t = 0; t < 40000; t++) { cs = draw(7); sc = C.evaluate(cs); if (C.catOf(sc) === target) break; }
      const cat = C.catOf(sc), best = C.best5(cs);
      const others = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(x => x !== cat)
        .map(x => ({ x, k: Math.abs(x - cat) + Math.random() * 3 })).sort((a, b) => a.k - b.k).slice(0, 3).map(o => o.x);
      const opts = [cat, ...others].sort((a, b) => a - b);
      return {
        kind: 'choice',
        prompt: `<div class="lbl">${T('Elin', 'Your hand')}</div>${cardsHTML(cs.slice(0, 2))}<div class="lbl">${T('Masa', 'Board')}</div>${cardsHTML(cs.slice(2))}<p class="ask">${T('En iyi 5 kartlık elin hangisi?', 'What is your best 5-card hand?')}</p>`,
        options: opts.map(o => ({ label: C.CAT[o], value: String(o) })),
        answer: String(cat),
        explain: `<b>${C.describe(sc)}</b>${cardsHTML(cs, best.cards, 'sm')}<p class="muted">${CAT_TIPS[cat]}</p>`,
      };
    },
  };

  // ---------- 2. Kim Kazanır?
  const showdown = {
    id: 'showdown', icon: '⚔️', name: T('Kim Kazanır?', 'Who Wins?'), short: T('showdown okuma', 'reading showdowns'), rounds: 10,
    desc: T('Masada 3 oyuncu kartlarını açtı. Potu kim alır? Kicker ve bölüşüm durumlarını öğren.', 'Three players have turned over their cards. Who takes the pot? Learn kickers and split pots.'),
    gen() {
      let board, hands, scores, tries = 0;
      const wantClose = Math.random() < 0.7;
      do {
        const cs = draw(11);
        board = cs.slice(0, 5); hands = [cs.slice(5, 7), cs.slice(7, 9), cs.slice(9, 11)];
        scores = hands.map(h => C.evaluate(h.concat(board)));
        const s = [...scores].sort((a, b) => b - a);
        if (!wantClose || C.catOf(s[0]) === C.catOf(s[1])) break;
      } while (++tries < 80);
      const best = Math.max(...scores);
      const ws = scores.map((s, i) => (s === best ? i : -1)).filter(i => i >= 0);
      const L = ['A', 'B', 'C'], PL = T('Oyuncu', 'Player');
      return {
        kind: 'choice',
        prompt: `<div class="lbl">${T('Masa', 'Board')}</div>${cardsHTML(board)}<div class="sd-hands">${hands.map((h, i) => `<div><div class="lbl">${PL} ${L[i]}</div>${cardsHTML(h)}</div>`).join('')}</div><p class="ask">${T('Potu kim kazanır?', 'Who wins the pot?')}</p>`,
        options: [...L.map((l, i) => ({ label: `${PL} ${l}`, value: String(i) })), { label: T('Bölüşüm', 'Split pot'), value: 'split' }],
        answer: ws.length > 1 ? 'split' : String(ws[0]),
        explain: `<ul class="sd-list">${hands.map((h, i) => `<li class="${ws.includes(i) ? 'win' : ''}">${PL} ${L[i]}: <b>${C.describe(scores[i])}</b>${ws.includes(i) ? ' 🏆' : ''}</li>`).join('')}</ul>
          <p class="muted">${ws.length > 1
            ? T('Eller eşit: pot bölüşülür. Kicker da aynıysa kimse üstün değildir.', 'The hands are equal: the pot is split. If the kickers also match, nobody is ahead.')
            : T('Aynı kategoride eşitlik varsa sırayla yan kartlara (kicker) bakılır. En iyi 5 kart sayılır; 6. kart önemli değildir.', 'Within the same category, kickers decide in order. Only the best 5 cards count; a 6th card never matters.')}</p>`,
      };
    },
  };

  // ---------- 3. Out Avcısı
  const outsDrill = {
    id: 'outs', icon: '🎯', name: T('Out Avcısı', 'Outs Hunter'), short: T('draw\'ları say', 'count your draws'), rounds: 10,
    desc: T('Elini Kent ya da daha iyisine çevirecek kaç kart (out) var? 2–4 kuralını içselleştir.', 'How many cards (outs) turn your hand into a straight or better? Master the rule of 2 and 4.'),
    gen() {
      let hole, board, o, turn;
      for (let t = 0; t < 5000; t++) {
        turn = Math.random() < 0.35;
        const cs = draw(turn ? 6 : 5);
        hole = cs.slice(0, 2); board = cs.slice(2);
        if (C.catOf(C.evaluate(cs)) >= 4) continue;
        o = EQ.outs(hole, board, 4);
        if (o.length >= 2 && o.length <= 17) break;
      }
      const n = o.length;
      const real = turn ? n / 46 : 1 - ((47 - n) * (46 - n)) / (47 * 46);
      const rule = turn ? n * 2 : n * 4;
      const cur = C.describe(C.evaluate(hole.concat(board)));
      return {
        kind: 'choice',
        prompt: `<div class="lbl">${T('Elin', 'Your hand')}</div>${cardsHTML(hole)}<div class="lbl">${turn ? 'Turn' : 'Flop'}</div>${cardsHTML(board)}<p class="muted">${T('Şu anki elin', 'Current hand')}: ${cur}</p><p class="ask">${T('Elini <b>Kent veya daha iyisine</b> (Renk, Ful, Kare…) çevirecek kaç out var?', 'How many outs make you <b>a straight or better</b> (flush, full house, quads…)?')}</p>`,
        options: numOptions(n, 3, 1, v => `${v} out${PG.lang === 'en' && v !== 1 ? 's' : ''}`),
        answer: String(n),
        explain: `<b>${n} out${PG.lang === 'en' && n !== 1 ? 's' : ''}</b>${cardsHTML(o, null, 'sm wrap')}<p>${T(
          `${turn ? 'River\'da' : 'Turn + River\'da'} tamamlama ihtimali: 2–4 kuralıyla ≈ <b>%${rule}</b>, gerçek <b>%${Math.round(real * 100)}</b>.`,
          `Chance to hit ${turn ? 'on the river' : 'by the river (turn + river)'}: rule of 2 and 4 ≈ <b>${rule}%</b>, actual <b>${Math.round(real * 100)}%</b>.`)}</p><p class="muted">${T(
          'Yaygın draw\'lar: renk draw\'ı 9, açık uçlu kent 8, gutshot (iç kent) 4, set→ful 7 out.',
          'Common draws: flush draw 9, open-ended straight draw 8, gutshot 4, set→full house 7 outs.')}</p>`,
      };
    },
  };

  // ---------- 4. Pot Oranı
  const potodds = {
    id: 'potodds', icon: '🧮', name: T('Pot Oranı', 'Pot Odds'), short: T('call matematiği', 'the math of calling'), rounds: 10,
    desc: T('Pot ve bahis büyüklüğünden gereken equity\'yi hesapla; outs ile call/fold kararı ver.', 'Work out the required equity from pot and bet size; make call/fold decisions with outs.'),
    gen() {
      const pot = (U.rand(30) + 4) * 10;
      const pq = bet => `<div class="pot-q"><div>Pot<b>${pot}</b></div><div>${T('Rakip bahis', 'Opponent bets')}<b>${bet}</b></div></div>`;
      const pc = v => T(`%${v}`, `${v}%`);
      if (Math.random() < 0.5) {
        const fr = U.pick([0.25, 0.33, 0.5, 0.66, 0.75, 1, 1.5, 2]);
        const bet = Math.max(10, Math.round(pot * fr / 5) * 5);
        const need = Math.round(bet / (pot + 2 * bet) * 100);
        const set = new Set([need]);
        for (const v of [bet / (pot + bet), bet / pot, bet / (pot + 3 * bet), (bet / (pot + 2 * bet)) + 0.08, (bet / (pot + 2 * bet)) - 0.07, 0.5])
          { const x = Math.round(v * 100); if (x > 0 && x < 100 && set.size < 4) set.add(x); }
        while (set.size < 4) set.add(need + (U.rand(15) + 3) * (Math.random() < 0.5 ? -1 : 1));
        const ratio = ((pot + bet) / bet).toFixed(1).replace('.0', '');
        return {
          kind: 'choice',
          prompt: `${pq(bet)}<p class="ask">${T('Call için gereken <b>minimum equity</b> nedir?', 'What is the <b>minimum equity</b> needed to call?')}</p>`,
          options: [...set].filter(v => v > 0).sort((a, b) => a - b).map(v => ({ label: pc(v), value: String(v) })),
          answer: String(need),
          explain: T(
            `Ödeyeceğin: <b>${bet}</b>. Call sonrası toplam pot: ${pot} + ${bet} + ${bet} = <b>${pot + 2 * bet}</b>.<br>Gereken equity = ${bet} / ${pot + 2 * bet} = <b>%${need}</b>. <span class="muted">(Pot oranı: ${ratio} : 1)</span>`,
            `You pay <b>${bet}</b>. Total pot after your call: ${pot} + ${bet} + ${bet} = <b>${pot + 2 * bet}</b>.<br>Required equity = ${bet} / ${pot + 2 * bet} = <b>${need}%</b>. <span class="muted">(Pot odds: ${ratio} : 1)</span>`),
        };
      }
      let outs, turn, bet, eq, need;
      for (let t = 0; t < 200; t++) {
        outs = 2 + U.rand(14); turn = Math.random() < 0.5;
        bet = Math.max(10, Math.round(pot * U.pick([0.33, 0.5, 0.66, 0.75, 1]) / 5) * 5);
        eq = outs / (turn ? 46 : 47); need = bet / (pot + 2 * bet);
        if (Math.abs(eq - need) >= 0.03) break;
      }
      const st = turn ? 'Turn' : 'Flop';
      return {
        kind: 'choice',
        prompt: `<p>${T(`${st}tasın ve draw'ın var: <b>${outs} out</b>.`, `You're on the ${st.toLowerCase()} with a draw: <b>${outs} outs</b>.`)}</p>${pq(bet)}<p class="ask">${T('Sadece bir sonraki kartı düşünerek: Gör mü, Çekil mi?', 'Considering only the next card: call or fold?')}</p>`,
        options: [{ label: T('Gör (Call)', 'Call'), value: 'call' }, { label: T('Çekil (Fold)', 'Fold'), value: 'fold' }],
        answer: eq >= need ? 'call' : 'fold',
        explain: T(
          `Tek kartta equity ≈ ${outs} × 2 = %${outs * 2} (gerçek %${Math.round(eq * 100)}). Gereken: <b>%${Math.round(need * 100)}</b>. ${eq >= need ? 'Equity yeterli → <b>Gör</b>.' : 'Equity yetersiz → <b>Çekil</b>.'}<p class="muted">Not: İleride kazanabileceğin ek chipler (implied odds) sınırdaki call'ları kârlı yapabilir.</p>`,
          `One-card equity ≈ ${outs} × 2 = ${outs * 2}% (actual ${Math.round(eq * 100)}%). Required: <b>${Math.round(need * 100)}%</b>. ${eq >= need ? 'Enough equity → <b>Call</b>.' : 'Not enough equity → <b>Fold</b>.'}<p class="muted">Note: extra chips you can win later (implied odds) can make borderline calls profitable.</p>`),
      };
    },
  };

  // ---------- 5. Preflop Okulu
  const PF_TH = { UTG: 8, HJ: 7, CO: 6, BTN: 5, SB: 6 };
  function rangeGrid(th, hl) {
    let h = '<div class="rgrid">';
    for (let i = 12; i >= 0; i--) for (let j = 12; j >= 0; j--) {
      const hi = Math.max(i, j), lo = Math.min(i, j), suited = j < i, pair = i === j;
      const ch = C.chen(C.make(hi, 0), C.make(lo, suited ? 0 : 1));
      const code = C.RANKS[hi] + C.RANKS[lo] + (pair ? '' : suited ? 's' : 'o');
      h += `<i class="${ch >= th ? 'in' : ''} ${pair ? 'pp' : ''} ${code === hl ? 'me' : ''}" title="${code}: Chen ${ch}">${code}</i>`;
    }
    return h + '</div>';
  }
  const preflop = {
    id: 'preflop', icon: '🧭', name: T('Preflop Okulu', 'Preflop School'), short: T('pozisyona göre el seçimi', 'hand selection by position'), rounds: 10,
    desc: T('Pozisyonuna göre açılış (artır) mı, fold mu? Chen formülü ile 6 kişilik masa eşiklerini öğren.', 'Open-raise or fold depending on your position? Learn 6-max thresholds with the Chen formula.'),
    gen() {
      const pos = U.pick(Object.keys(PF_TH)), th = PF_TH[pos];
      const near = Math.random() < 0.65;
      let h, ch;
      for (let t = 0; t < 300; t++) { h = draw(2); ch = C.chen(h[0], h[1]); if (!near || Math.abs(ch - th) <= 2) break; }
      const bd = C.chenBreakdown(h[0], h[1]);
      const code = C.handCode(h[0], h[1]);
      return {
        kind: 'choice',
        prompt: `<div class="pos-badge">${pos}</div><p>${T('6 kişilik masa. Sana kadar herkes çekildi. Elin:', '6-max table. Everyone folds to you. Your hand:')}</p>${cardsHTML(h)}<p class="ask">${T('Açılış yapar mısın (artır), yoksa çekilir misin?', 'Do you open (raise) or fold?')}</p>`,
        options: [{ label: T('Artır (Aç)', 'Raise (open)'), value: 'raise' }, { label: T('Çekil', 'Fold'), value: 'fold' }],
        answer: ch >= th ? 'raise' : 'fold',
        explain: `<b>${code}</b> — ${T(`Chen puanı <b>${ch}</b>, ${pos} eşiği <b>${th}</b>.`, `Chen score <b>${ch}</b>, ${pos} threshold <b>${th}</b>.`)}<ul class="steps">${bd.steps.map(s => `<li>${s}</li>`).join('')}</ul><details><summary>${T(`${pos} açılış tablosu`, `${pos} opening chart`)}</summary>${rangeGrid(th, code)}</details>`,
      };
    },
  };

  // ---------- 6. Equity Tahmini
  function matchupTip(a, b) {
    const ra = [a[0] >> 2, a[1] >> 2].sort((x, y) => y - x), rb = [b[0] >> 2, b[1] >> 2].sort((x, y) => y - x);
    const pa = ra[0] === ra[1], pb = rb[0] === rb[1];
    if (pa && pb) return T('Per vs per: büyük per ~%80 favori.', 'Pair vs pair: the bigger pair is a ~80% favorite.');
    if (pa || pb) {
      const pr = pa ? ra[0] : rb[0], other = pa ? rb : ra;
      const over = other.filter(r => r > pr).length;
      if (over === 2) return T('Per vs iki üst kart: klasik "yazı-tura" — per ~%55 önde.', 'Pair vs two overcards: the classic "coin flip" — the pair is ~55% ahead.');
      if (over === 1) return T('Per vs bir üst kart: per ~%70 favori.', 'Pair vs one overcard: the pair is a ~70% favorite.');
      return T('Per vs iki alt kart: per ~%80+ favori.', 'Pair vs two undercards: the pair is an 80%+ favorite.');
    }
    if (ra.some(r => rb.includes(r))) return T('Ortak kart var (dominasyon): yüksek kicker\'lı el ~%70 favori.', 'Shared card (domination): the hand with the higher kicker is a ~70% favorite.');
    if (ra[1] > rb[0] || rb[1] > ra[0]) return T('İki yüksek kart vs iki düşük kart: yüksekler ~%60–65 önde.', 'Two high cards vs two low cards: the high cards are ~60–65% ahead.');
    return T('Karışık kartlar: fark genelde %55–60 civarı. Aynı renk (suited) olmak ~%2–3 ekler.', 'Mixed cards: the edge is usually around 55–60%. Being suited adds ~2–3%.');
  }
  const equityDrill = {
    id: 'equity', icon: '📊', name: T('Equity Tahmini', 'Equity Guess'), short: T('kazanma şansını hisset', 'feel your winning chances'), rounds: 8,
    desc: T('İki el karşı karşıya. Kazanma ihtimalini tahmin et; ±8 puan içinde doğru sayılır.', 'Two hands head to head. Guess the winning chance; within ±8 points counts as correct.'),
    gen() {
      const flop = Math.random() < 0.45;
      const cs = draw(flop ? 7 : 4);
      const a = cs.slice(0, 2), b = cs.slice(2, 4), board = flop ? cs.slice(4, 7) : [];
      const ans = Math.round(EQ.headsUp(a, b, board, 6000) * 100);
      return {
        kind: 'slider', answer: ans, tolerance: 8,
        prompt: `<div class="vs"><div><div class="lbl">${T('Sen', 'You')}</div>${cardsHTML(a)}</div><div class="vsx">VS</div><div><div class="lbl">${T('Rakip', 'Opponent')}</div>${cardsHTML(b)}</div></div>${flop ? `<div class="lbl">Flop</div>${cardsHTML(board)}` : `<p class="muted center">${T('Preflop — kartlar açık, all-in!', 'Preflop — cards face up, all-in!')}</p>`}<p class="ask">${T('Senin kazanma ihtimalin (equity) yüzde kaç?', 'What is your winning chance (equity) in percent?')}</p>`,
        explain: `${T(`Gerçek equity: <b>%${ans}</b>.`, `Actual equity: <b>${ans}%</b>.`)} <span class="muted">${flop
          ? T('Flopta: tipik renk draw\'ı ~%35, açık uçlu kent ~%32, ikisi birden %50+. Made hand genelde draw\'a karşı favoridir.', 'On the flop: a typical flush draw is ~35%, an open-ended straight draw ~32%, both together 50%+. A made hand is usually the favorite against a draw.')
          : matchupTip(a, b)}</span>`,
      };
    },
  };

  const list = [handname, showdown, outsDrill, potodds, preflop, equityDrill];
  const byId = Object.fromEntries(list.map(d => [d.id, d]));
  PG.drills = { list, byId, rangeGrid, cardsHTML, PF_TH };
})(globalThis.PG = globalThis.PG || {});

// Equity (kazanma payı) hesapları — Monte Carlo ve tam sayım
(function (PG) {
  const E = PG.cards.evaluate;

  function restDeck(dead) {
    const set = new Set(dead), rest = [];
    for (let i = 0; i < 52; i++) if (!set.has(i)) rest.push(i);
    return rest;
  }
  function partialShuffle(arr, k) {
    for (let i = 0; i < k; i++) {
      const j = i + Math.floor(Math.random() * (arr.length - i));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
  }

  // hole vs nOpp rastgele el, verilen board ile
  function equity(hole, board, nOpp, iters = 1500) {
    const rest = restDeck(hole.concat(board));
    const needBoard = 5 - board.length;
    const need = needBoard + nOpp * 2;
    let win = 0, tie = 0, eq = 0;
    const full = new Array(5), h7 = new Array(7), o7 = new Array(7);
    for (let i = 0; i < board.length; i++) full[i] = board[i];
    for (let it = 0; it < iters; it++) {
      partialShuffle(rest, need);
      for (let i = 0; i < needBoard; i++) full[board.length + i] = rest[i];
      h7[0] = hole[0]; h7[1] = hole[1];
      for (let i = 0; i < 5; i++) { h7[i + 2] = full[i]; o7[i + 2] = full[i]; }
      const hs = E(h7);
      let best = -1, cnt = 0;
      for (let o = 0; o < nOpp; o++) {
        o7[0] = rest[needBoard + o * 2]; o7[1] = rest[needBoard + o * 2 + 1];
        const s = E(o7);
        if (s > best) { best = s; cnt = 1; } else if (s === best) cnt++;
      }
      if (hs > best) { win++; eq += 1; }
      else if (hs === best) { tie++; eq += 1 / (cnt + 1); }
    }
    return { win: win / iters, tie: tie / iters, eq: eq / iters };
  }

  // İki bilinen el; flop/turn'de tam sayım, preflop'ta Monte Carlo
  function headsUp(a, b, board, iters = 5000) {
    const rest = restDeck(a.concat(b, board));
    const need = 5 - board.length;
    let eqA = 0, n = 0;
    const run = extra => {
      const full = board.concat(extra);
      const sa = E(a.concat(full)), sb = E(b.concat(full));
      eqA += sa > sb ? 1 : sa === sb ? 0.5 : 0; n++;
    };
    if (need === 0) run([]);
    else if (need === 1) for (const x of rest) run([x]);
    else if (need === 2) { for (let i = 0; i < rest.length; i++) for (let j = i + 1; j < rest.length; j++) run([rest[i], rest[j]]); }
    else for (let it = 0; it < iters; it++) { partialShuffle(rest, need); run(rest.slice(0, need)); }
    return eqA / n;
  }

  // Eli en az minCat kategorisine yükselten kartlar (oyuncunun kartları katkı yapmalı)
  function outs(hole, board, minCat = 4) {
    const cur = PG.cards.catOf(E(hole.concat(board)));
    if (cur >= minCat) return [];
    const rest = restDeck(hole.concat(board));
    const res = [];
    for (const x of rest) {
      const s = E(hole.concat(board, [x]));
      if (PG.cards.catOf(s) >= minCat && s > E(board.concat([x]))) res.push(x);
    }
    return res;
  }

  PG.equity = { equity, headsUp, outs };
})(globalThis.PG = globalThis.PG || {});

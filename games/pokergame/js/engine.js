// No-Limit Texas Hold'em oyun motoru (arayüzden bağımsız)
(function (PG) {
  const START = 2000;
  const STREET = ['Preflop', 'Flop', 'Turn', 'River'];
  const T = (a, b) => PG.T(a, b);

  class Game {
    constructor({ players, sb = 10, bb = 20, ui = {} }) {
      this.players = players;
      this.sb = sb; this.bb = bb; this.ui = ui;
      this.dealer = Math.floor(Math.random() * players.length);
      this.handNo = 0; this.aborted = false;
      this.board = []; this.history = []; this.street = 0;
      this.currentBet = 0; this.minRaise = bb; this.raises = 0; this.result = null;
      for (const p of players) {
        if (p.stack == null) p.stack = START;
        p.rebuys = 0; p.hole = []; p.bet = 0; p.total = 0; p.folded = false; p.allIn = false; p.last = '';
      }
    }
    get n() { return this.players.length; }
    next(i) { return (i + 1) % this.n; }
    pot() { return this.players.reduce((s, p) => s + p.total, 0); }
    alive() { return this.players.filter(p => !p.folded); }
    posName(p) {
      const rel = (this.players.indexOf(p) - this.dealer + this.n) % this.n;
      if (this.n === 2) return rel === 0 ? 'BTN' : 'BB';
      return ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO'][rel] || 'MP';
    }
    log(t, cls) { this.ui.log && this.ui.log(t, cls); }
    emit() { this.ui.update && this.ui.update(this); }
    async wait(ms) { if (ms > 0 && this.ui.sleep) await this.ui.sleep(ms); }

    put(p, amt) {
      amt = Math.max(0, Math.min(amt, p.stack));
      p.stack -= amt; p.bet += amt; p.total += amt;
      if (p.stack === 0) p.allIn = true;
    }
    post(p, amt, label) { this.put(p, amt); p.last = `${label} ${p.bet}`; }

    async playHand() {
      this.handNo++;
      for (const p of this.players) {
        if (p.stack <= 0) { p.stack = START; p.rebuys++; this.log(T(`${p.name} yeniden alım yaptı (${START}).`, `${p.name} rebought (${START}).`), 'muted'); }
        Object.assign(p, { hole: [], bet: 0, total: 0, folded: false, allIn: false, acted: false, last: '', startStack: p.stack, shown: false, score: 0, handName: '' });
      }
      this.dealer = this.next(this.dealer);
      this.deck = PG.util.shuffle(PG.cards.deck());
      this.board = []; this.street = 0; this.raises = 0; this.history = []; this.result = null; this.toAct = null;
      const sbI = this.n === 2 ? this.dealer : this.next(this.dealer);
      const bbI = this.next(sbI);
      this.sbI = sbI; this.bbI = bbI;
      this.log(T(`— El #${this.handNo} —`, `— Hand #${this.handNo} —`), 'head');
      this.post(this.players[sbI], this.sb, 'SB');
      this.post(this.players[bbI], this.bb, 'BB');
      for (let k = 0; k < 2; k++) for (const p of this.players) p.hole.push(this.deck.pop());
      this.currentBet = this.bb; this.minRaise = this.bb;
      this.ui.onNewHand && this.ui.onNewHand(this);
      this.emit();

      for (let st = 0; st < 4; st++) {
        if (this.aborted) return null;
        if (st > 0) {
          if (this.alive().length < 2) break;
          this.street = st; this.raises = 0;
          for (const p of this.players) { p.bet = 0; p.acted = false; if (!p.folded && !p.allIn) p.last = ''; }
          this.currentBet = 0; this.minRaise = this.bb;
          this.deck.pop(); // yakılan kart
          const cnt = st === 1 ? 3 : 1;
          for (let i = 0; i < cnt; i++) this.board.push(this.deck.pop());
          this.log(`${STREET[st]}: ${this.board.map(PG.cards.str).join(' ')}`, 'street');
          this.emit();
          if (this.ui.onStreet) await this.ui.onStreet(this);
        }
        if (this.alive().length < 2) break;
        if (this.canBet()) await this.bettingRound(st === 0 ? this.next(bbI) : this.next(this.dealer));
        if (this.aborted) return null;
      }
      return this.finish();
    }

    canBet() {
      const act = this.players.filter(p => !p.folded && !p.allIn);
      return act.length >= 2 || act.some(p => p.bet < this.currentBet);
    }
    needs(p) { return !p.folded && !p.allIn && (!p.acted || p.bet < this.currentBet); }

    async bettingRound(start) {
      for (const p of this.players) if (!p.folded && !p.allIn) p.acted = false;
      let i = start, guard = 0;
      while (guard++ < 2000) {
        if (this.aborted) return;
        if (this.alive().length <= 1) return;
        if (!this.players.some(p => this.needs(p))) return;
        const p = this.players[i];
        if (this.needs(p)) {
          this.toAct = p; this.emit();
          let a;
          if (p.isHuman) a = await this.ui.getHumanAction(this, p);
          else {
            await this.wait(this.ui.botDelay ? this.ui.botDelay(this, p) : 0);
            if (this.aborted) return;
            a = PG.ai.decide(this, p);
          }
          if (this.aborted) return;
          this.apply(p, a || { type: 'fold' });
          this.toAct = null; this.emit();
        }
        i = this.next(i);
      }
    }

    apply(p, a) {
      const toCall = this.currentBet - p.bet;
      const potBefore = this.pot();
      const raisesBefore = this.raises;
      let type = a.type, label = '';
      if (type === 'fold' && toCall <= 0) type = 'check';
      if (type === 'check' && toCall > 0) type = 'call';
      if (type === 'raise') {
        const maxTo = p.bet + p.stack;
        let to = Math.min(Math.floor(a.amount), maxTo);
        const minTo = this.currentBet + this.minRaise;
        if (to < minTo) to = Math.min(minTo, maxTo);
        if (to <= this.currentBet) type = 'call';
        else {
          const inc = to - this.currentBet;
          const wasBet = this.currentBet === 0;
          this.put(p, to - p.bet);
          if (inc >= this.minRaise) {
            this.minRaise = inc;
            for (const o of this.players) if (o !== p && !o.folded && !o.allIn) o.acted = false;
          }
          this.currentBet = to; this.raises++;
          label = p.allIn ? `All-in ${to}` : (wasBet ? T(`Bahis ${to}`, `Bet ${to}`) : T(`Artır ${to}`, `Raise ${to}`));
        }
      }
      if (type === 'fold') { p.folded = true; label = T('Çekil', 'Fold'); }
      else if (type === 'check') label = T('Pas', 'Check');
      else if (type === 'call') {
        const amt = Math.min(toCall, p.stack);
        this.put(p, amt);
        label = p.allIn ? `All-in ${p.bet}` : T(`Gör ${amt}`, `Call ${amt}`);
      }
      p.acted = true; p.last = label;
      this.history.push({
        pid: p.id, street: this.street, type, toCall, potBefore, raisesBefore,
        bet: p.bet, pos: this.posName(p), isHuman: !!p.isHuman, meta: a.meta || null,
      });
      this.log(`${p.name}: ${label}`, p.isHuman ? 'me' : '');
    }

    seatOrder(p) { return (this.players.indexOf(p) - this.dealer - 1 + this.n * 2) % this.n; }

    finish() {
      const C = PG.cards;
      const alive = this.alive();
      const pot = this.pot();
      const res = { pot, winners: [], showdown: false, pots: [] };
      if (alive.length === 1) {
        const w = alive[0];
        w.stack += pot;
        res.winners.push({ p: w, amount: pot, hand: null });
        this.log(T(`${w.name} potu aldı: ${pot}`, `${w.name} takes the pot: ${pot}`), 'win');
      } else {
        res.showdown = true;
        for (const p of alive) {
          p.score = C.evaluate(p.hole.concat(this.board));
          p.handName = C.describe(p.score);
          p.shown = true;
          this.log(T(`${p.name} gösterdi`, `${p.name} shows`) + ` ${p.hole.map(C.str).join(' ')} — ${p.handName}`, 'muted');
        }
        const levels = [...new Set(this.players.map(p => p.total).filter(t => t > 0))].sort((a, b) => a - b);
        let prev = 0, carry = 0;
        const won = new Map();
        const pay = (ws, amount) => {
          ws.sort((a, b) => this.seatOrder(a) - this.seatOrder(b));
          const share = Math.floor(amount / ws.length);
          let rem = amount - share * ws.length;
          for (const w of ws) {
            const amt = share + (rem > 0 ? 1 : 0);
            if (rem > 0) rem--;
            w.stack += amt; won.set(w, (won.get(w) || 0) + amt);
          }
        };
        for (const L of levels) {
          let amount = carry;
          for (const p of this.players) amount += Math.min(p.total, L) - Math.min(p.total, prev);
          prev = L;
          const elig = alive.filter(p => p.total >= L);
          if (!elig.length) { carry = amount; continue; }
          carry = 0;
          const best = Math.max(...elig.map(p => p.score));
          const ws = elig.filter(p => p.score === best);
          pay(ws, amount);
          res.pots.push({ amount, winners: ws.map(w => w.name) });
        }
        if (carry > 0) {
          const best = Math.max(...alive.map(p => p.score));
          pay(alive.filter(p => p.score === best), carry);
        }
        for (const [p, amt] of won) {
          res.winners.push({ p, amount: amt, hand: p.handName });
          this.log(T(`${p.name} kazandı: ${amt}`, `${p.name} wins ${amt}`) + ` (${p.handName})`, 'win');
        }
      }
      this.result = res; this.toAct = null;
      this.emit();
      return res;
    }
  }

  PG.Game = Game;
  PG.START_STACK = START;
})(globalThis.PG = globalThis.PG || {});

// Arayüz: yönlendirme ve ekranlar
(function (PG) {
  const U = PG.util, C = PG.cards, S = PG.store, T = PG.T;
  const playerName = () => { const n = S.state.settings.name; return !n || n === 'Oyuncu' || n === 'Player' ? T('Oyuncu', 'Player') : n; };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const P = v => Math.round(v * 100) + '%';
  const fmt = U.fmt;
  const view = () => $('#view');
  let current = null;

  // ---------------- Genel UI
  const UI = PG.ui = {};
  UI.toast = (html, cls = '') => {
    const t = document.createElement('div');
    t.className = 'toast ' + cls; t.innerHTML = html;
    $('#toasts').appendChild(t);
    setTimeout(() => t.classList.add('out'), 2800);
    setTimeout(() => t.remove(), 3300);
  };
  UI.onXP = (n, reason, newLevel) => {
    renderHeader();
    if (n >= 20) UI.toast(`+${n} XP · ${reason}`, 'xp');
    if (newLevel) UI.toast(`⬆️ ${T('Seviye', 'Level')} ${newLevel}! <b>${S.levelInfo().title}</b>`, 'lvl');
  };
  UI.celebrate = streak => {
    const el = document.createElement('div');
    el.className = 'celebrate';
    el.innerHTML = `<div class="cbox"><div class="big">🔥 ${streak}</div><h2>${T('Günlük rutin tamamlandı!', 'Daily routine complete!')}</h2><p>${T(`Seri: <b>${streak} gün</b>. Yarın görüşmek üzere.`, `Streak: <b>${streak} day${streak === 1 ? '' : 's'}</b>. See you tomorrow.`)}</p><button class="btn">${T('Harika', 'Awesome')}</button></div>`;
    for (let i = 0; i < 24; i++) {
      const s = document.createElement('span');
      s.className = 'conf'; s.textContent = U.pick(['♠', '♥', '♦', '♣']);
      s.style.left = Math.random() * 100 + '%'; s.style.animationDelay = Math.random() * 0.6 + 's';
      s.style.color = U.pick(['#e8b64c', '#e05561', '#4f8ff0', '#3fbf7f']);
      el.appendChild(s);
    }
    el.querySelector('button').onclick = () => el.remove();
    document.body.appendChild(el);
    renderHeader();
  };

  function renderHeader() {
    const L = S.levelInfo(), st = S.streak();
    $('#hdr').innerHTML = `<span class="chip" title="${T('Günlük seri', 'Daily streak')}">🔥 ${st}</span>
      <span class="chip lvl" title="${L.into}/${L.need} XP">${T('Sv', 'Lv')} ${L.level} · ${L.title}<i style="width:${Math.round(L.into / L.need * 100)}%"></i></span>
      <span class="lang-switch" role="group" aria-label="${T('Dil', 'Language')}"><button data-lang="tr" class="${PG.lang === 'tr' ? 'on' : ''}">TR</button><button data-lang="en" class="${PG.lang === 'en' ? 'on' : ''}">EN</button></span>`;
    $$('#hdr [data-lang]').forEach(b => b.onclick = () => { if (b.dataset.lang !== PG.lang) PG.setLang(b.dataset.lang); });
  }
  const cardsInText = html => html.replace(/\[\[([^\]]+)\]\]/g, (_, s) =>
    `<span class="cards inline">${s.trim().split(/\s+/).map(x => C.html(C.parse(x), 'sm')).join('')}</span>`);

  // ---------------- Yönlendirme
  const Views = {};
  function route() {
    if (current && current.cleanup) current.cleanup();
    current = null;
    const [name = 'home', arg] = location.hash.replace(/^#/, '').split('/');
    const nav = name === 'drill' ? 'drills' : name === 'lesson' ? 'academy' : name;
    $$('.nav a').forEach(a => a.classList.toggle('active', a.dataset.r === nav));
    const fn = Views[name] || Views.home;
    current = fn(arg) || current;
    window.scrollTo(0, 0);
    renderHeader();
  }

  // ---------------- Bugün
  Views.home = () => {
    const plan = PG.daily.plan(), d = plan.day, L = S.levelInfo(), st = S.streak();
    const doneCount = plan.tasks.filter(t => d.tasks[t.id]).length;
    const h = new Date().getHours();
    const greet = h < 5 ? T('İyi geceler', 'Good night') : h < 12 ? T('Günaydın', 'Good morning') : h < 18 ? T('İyi günler', 'Good afternoon') : h < 23 ? T('İyi akşamlar', 'Good evening') : T('İyi geceler', 'Good night');
    const tip = PG.lessons.tips[U.dayIndex() % PG.lessons.tips.length];
    const stt = S.state.stats;
    view().innerHTML = `
    <section class="hero">
      <div>
        <h1>${greet}, ${U.esc(playerName())}.</h1>
        <p class="muted">${d.done ? T('Bugünkü rutini tamamladın — harika iş! İstersen serbest oyna.', 'You finished today\'s routine — great work! Feel free to keep playing.') : T(`Bugünün rutini: <b>${doneCount}/4</b> tamamlandı · yaklaşık 20–25 dakika.`, `Today's routine: <b>${doneCount}/4</b> done · about 20–25 minutes.`)}</p>
      </div>
      <div class="streak-big"><div class="flame ${st ? 'on' : ''}">🔥</div><div><b>${st}</b><span>${T('günlük seri · en iyi', 'day streak · best')} ${S.bestStreak()}</span></div></div>
    </section>
    <div class="grid-home">
      <section class="panel">
        <h2>${T('Günün Planı', 'Today\'s Plan')}</h2>
        <ol class="plan">${plan.tasks.map(t => taskRow(t, d)).join('')}</ol>
      </section>
      <section class="panel side-col">
        <h2>${T('Seviye', 'Level')} ${L.level} · ${L.title}</h2>
        <div class="xpbar"><i style="width:${Math.round(L.into / L.need * 100)}%"></i></div>
        <p class="muted small">${L.into} / ${L.need} XP · ${T('Bugün', 'Today')} +${d.xp} XP</p>
        <div class="mini-stats">
          <div><b>${fmt(stt.hands)}</b><span>${T('el', 'hands')}</span></div>
          <div><b>${stt.hands ? P(stt.vpipHands / stt.hands) : '–'}</b><span>VPIP</span></div>
          <div><b>${stt.decisions ? P(stt.good / stt.decisions) : '–'}</b><span>${T('karar kalitesi', 'decision quality')}</span></div>
        </div>
        <h2>${T('Günün İpucu', 'Tip of the Day')}</h2>
        <p class="tip">💡 ${tip}</p>
      </section>
    </div>
    <section class="panel"><h2>${T('Son 16 Hafta', 'Last 16 Weeks')}</h2>${heatmap()}</section>`;
  };
  function taskRow(t, d) {
    const done = !!d.tasks[t.id];
    return `<li class="task ${done ? 'done' : ''}">
      <span class="check">${done ? '✓' : t.icon}</span>
      <div class="tt"><b>${t.title}</b><span>${t.sub}</span>${t.progress != null ? `<div class="bar"><i style="width:${t.progress * 100}%"></i></div>` : ''}</div>
      <a class="btn ${done ? 'ghost' : ''}" href="${t.route}">${done ? T('Tekrar', 'Again') : T('Başla', 'Start')}</a></li>`;
  }
  function heatmap() {
    const weeks = 16, today = new Date(), dow = (today.getDay() + 6) % 7;
    const start = U.addDays(today, -dow - (weeks - 1) * 7);
    let html = `<div class="heat"><div class="hdays">${T(['Pzt', '', 'Çar', '', 'Cum', '', 'Paz'], ['Mon', '', 'Wed', '', 'Fri', '', 'Sun']).map(x => `<span>${x}</span>`).join('')}</div>`;
    for (let w = 0; w < weeks; w++) {
      html += '<div class="hcol">';
      for (let r = 0; r < 7; r++) {
        const dt = U.addDays(start, w * 7 + r), k = U.dayKey(dt), rec = S.state.days[k];
        const lv = dt > today ? -1 : rec ? (rec.done ? 4 : Math.min(3, Object.values(rec.tasks).filter(Boolean).length)) : 0;
        html += `<i class="h${lv}" title="${k}${rec ? ` · ${rec.hands} ${T('el', 'hands')} · ${rec.xp} XP` : ''}"></i>`;
      }
      html += '</div>';
    }
    return html + `</div><div class="heat-legend">${T('Az', 'Less')} <i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i> ${T('Tam gün', 'Full day')}</div>`;
  }

  // ---------------- Masa kurulumu
  Views.play = () => {
    const personas = Object.values(PG.ai.PERSONAS);
    const d = S.day(), n = S.state.settings.dailyHands;
    view().innerHTML = `
    <section class="panel">
      <h2>${T('Masaya Otur', 'Take a Seat')}</h2>
      <p class="muted">${T('Bugünkü masa hedefi', 'Today\'s table goal')}: <b>${Math.min(d.hands, n)}/${n}</b> ${T('el', 'hands')}.</p>
      <div class="modes">
        <label class="mode"><input type="radio" name="mode" value="six" checked><div><b>${T('6 Kişilik Masa', '6-Max Table')}</b><span>${T('Beş farklı karakterle tam masa. Pozisyon ve çok oyunculu pot pratiği.', 'A full table with five distinct characters. Practice position and multiway pots.')}</span></div></label>
        <label class="mode"><input type="radio" name="mode" value="hu"><div><b>${T('Kafa Kafaya', 'Heads-Up')}</b><span>${T('Tek rakip. Daha çok el, daha çok karar, daha hızlı öğrenme.', 'One opponent. More hands, more decisions, faster learning.')}</span></div></label>
      </div>
      <div id="huPick" class="persona-pick hidden">${personas.map((p, i) => `<label class="persona"><input type="radio" name="opp" value="${p.id}" ${i === 0 ? 'checked' : ''}><div><b>${p.avatar} ${p.name}</b><em>${p.tag}</em></div></label>`).join('')}</div>
      <label class="toggle"><input type="checkbox" id="coachOn" ${S.state.settings.coach ? 'checked' : ''}> ${T('Koç modu — equity, pot oranı ve öneriler', 'Coach mode — equity, pot odds and advice')}</label>
      <div class="row"><button class="btn big" id="start">${T('Oyuna Başla', 'Start Playing')} ▶</button>
      <span class="muted small">${T('Blindlar 10/20 · Başlangıç 2.000 chip · Kısayollar: <kbd>F</kbd> çekil <kbd>C</kbd> pas/gör <kbd>R</kbd> artır <kbd>A</kbd> all-in <kbd>Boşluk</kbd> sonraki el', 'Blinds 10/20 · 2,000 starting chips · Shortcuts: <kbd>F</kbd> fold <kbd>C</kbd> check/call <kbd>R</kbd> raise <kbd>A</kbd> all-in <kbd>Space</kbd> next hand')}</span></div>
    </section>
    <section class="panel"><h2>${T('Rakiplerini Tanı', 'Know Your Opponents')}</h2>
      <div class="persona-list">${personas.map(p => `<div class="pcard"><div class="av">${p.avatar}</div><div><b>${p.name}</b> <em>${p.tag}</em><p>${p.desc}</p><p class="muted small">${T('Nasıl yenilir', 'How to beat it')}: ${p.exploit}</p></div></div>`).join('')}</div>
    </section>`;
    $$('input[name=mode]').forEach(r => r.onchange = () => $('#huPick').classList.toggle('hidden', $('input[name=mode]:checked').value !== 'hu'));
    $('#start').onclick = () => {
      S.state.settings.coach = $('#coachOn').checked; S.save();
      startTable($('input[name=mode]:checked').value, $('input[name=opp]:checked').value);
    };
  };

  // ---------------- Masa
  const SEATS6 = [[50, 86], [9, 62], [17, 15], [50, 6], [83, 15], [91, 62]];
  const SEATS2 = [[50, 86], [50, 6]];

  function startTable(mode, oppId) {
    const PS = PG.ai.PERSONAS;
    const human = { id: 'me', name: playerName(), isHuman: true, stack: PG.START_STACK };
    const bots = mode === 'hu' ? [PS[oppId]] : ['kaya', 'simsek', 'tilki', 'marti', 'baykus'].map(k => PS[k]);
    const players = [human, ...bots.map(b => ({ id: b.id, name: b.name, persona: b, isHuman: false, stack: PG.START_STACK }))];
    const narrow = window.innerWidth < 700;
    const seatPos = mode === 'hu' ? SEATS2 : narrow ? [[50, 88], [15, 66], [15, 30], [50, 8], [85, 30], [85, 66]] : SEATS6;
    const ctx = { pending: null, nextResolve: null, stopped: false, sessionNet: 0, hands: 0, coach: S.state.settings.coach, lastInfo: null, seatPos, keys: null, boardKey: '' };

    view().innerHTML = `
    <div class="table-top">
      <div id="session" class="muted"></div>
      <a class="btn ghost sm" href="#home">${T('Masadan Kalk', 'Leave Table')}</a>
    </div>
    <div class="table-wrap">
      <div class="table-main">
        <div class="felt ${mode}" id="felt">
          <div class="felt-inner"></div>
          <div class="center"><div class="board" id="board"></div><div class="pot" id="pot"></div></div>
          ${players.map((p, i) => `<div class="seat" id="seat${i}" style="left:${seatPos[i][0]}%;top:${seatPos[i][1]}%"></div>`).join('')}
          ${players.map((p, i) => { const [x, y] = seatPos[i]; return `<div class="betchip hidden" id="bet${i}" style="left:${x + (50 - x) * 0.42}%;top:${y + (48 - y) * 0.45}%"></div>`; }).join('')}
          <div class="banner hidden" id="banner"></div>
        </div>
        <div class="actions" id="actions"></div>
      </div>
      <aside class="side">
        <div class="panel coach" id="coach"></div>
        <div class="panel review" id="review"><h3>${T('El Değerlendirmesi', 'Hand Review')}</h3><p class="muted small">${T('El bittiğinde kararların burada değerlendirilir.', 'Your decisions are reviewed here when the hand ends.')}</p></div>
        <div class="panel log"><h3>${T('El Geçmişi', 'Hand History')}</h3><div id="log"></div></div>
      </aside>
    </div>`;

    const g = new PG.Game({
      players, ui: {
        update: () => renderTable(ctx),
        log: (t, cls) => addLog(t, cls),
        sleep: ms => U.sleep(ms),
        botDelay: () => (human.folded ? 160 : 650),
        onStreet: async () => { await U.sleep(human.folded ? 220 : 450); },
        getHumanAction: (gg, p) => askHuman(ctx, gg, p),
        onNewHand: () => { $('#banner').classList.add('hidden'); $('#actions').innerHTML = `<p class="muted small center">${T('Rakipler düşünüyor…', 'Opponents are thinking…')}</p>`; },
      },
    });
    ctx.g = g;

    const onKey = e => {
      if (e.target.matches('input[type=number]')) { if (e.key === 'Enter' && ctx.keys && ctx.keys.raise) ctx.keys.raise(); return; }
      const k = e.key.toLowerCase();
      if (ctx.keys) {
        if (k === 'f' && ctx.keys.fold) ctx.keys.fold();
        else if (k === 'c' && ctx.keys.call) ctx.keys.call();
        else if (k === 'r' && ctx.keys.raise) ctx.keys.raise();
        else if (k === 'a' && ctx.keys.allin) ctx.keys.allin();
      }
      if ((e.key === ' ' || e.key === 'Enter') && ctx.nextResolve) { e.preventDefault(); ctx.nextResolve(); }
    };
    document.addEventListener('keydown', onKey);
    current = {
      cleanup() {
        ctx.stopped = true; g.aborted = true;
        if (ctx.pending) ctx.pending({ type: 'fold' });
        if (ctx.nextResolve) ctx.nextResolve();
        document.removeEventListener('keydown', onKey);
        if (ctx.hands) { S.state.stats.sessions++; S.save(); }
      },
    };
    renderCoach(ctx, null);
    renderSession(ctx);
    loop(ctx);
  }

  async function loop(ctx) {
    const g = ctx.g, me = g.players[0];
    while (!ctx.stopped) {
      const rb = me.rebuys;
      const res = await g.playHand();
      if (!res || ctx.stopped) break;
      handDone(ctx, res, me.rebuys - rb);
      await new Promise(r => { ctx.nextResolve = r; });
      ctx.nextResolve = null;
    }
  }

  function addLog(t, cls = '') {
    const box = $('#log'); if (!box) return;
    const line = document.createElement('div');
    line.className = 'l ' + cls; line.textContent = t;
    box.appendChild(line);
    while (box.children.length > 80) box.firstChild.remove();
    box.scrollTop = box.scrollHeight;
  }

  function renderSession(ctx) {
    const el = $('#session'); if (!el) return;
    const d = S.day(), n = S.state.settings.dailyHands, net = ctx.sessionNet;
    el.innerHTML = `${T('El', 'Hands')} <b>${ctx.hands}</b> · ${T('Seans', 'Session')}: <b class="${net >= 0 ? 'pos' : 'neg'}">${net >= 0 ? '+' : ''}${fmt(net)}</b> · ${T('Bugünkü hedef', 'Today\'s goal')}: <b>${Math.min(d.hands, n)}/${n}</b>${d.hands >= n ? ' ✓' : ''}`;
  }

  function renderTable(ctx) {
    const g = ctx.g; if (!g || !$('#felt')) return;
    const bk = g.board.join(',');
    if (bk !== ctx.boardKey) {
      const prevLen = ctx.boardKey ? ctx.boardKey.split(',').length : 0;
      ctx.boardKey = bk;
      $('#board').innerHTML = [0, 1, 2, 3, 4].map(i => g.board[i] != null ? C.html(g.board[i], i >= prevLen ? 'deal' : '') : '<div class="card slot"></div>').join('');
    }
    $('#pot').innerHTML = g.pot() > 0 ? `Pot <b>${fmt(g.pot())}</b>` : '';
    const winners = g.result ? g.result.winners.map(w => w.p) : [];
    g.players.forEach((p, i) => {
      let cards = '';
      if (p.hole.length) {
        if (p.isHuman || p.shown) cards = p.hole.map(c => C.html(c, p.folded ? 'dim' : '')).join('');
        else if (!p.folded) cards = C.html(null) + C.html(null);
      }
      const el = $('#seat' + i);
      el.className = `seat ${g.toAct === p ? 'active' : ''} ${p.folded ? 'folded' : ''} ${p.isHuman ? 'me' : ''} ${winners.includes(p) ? 'winner' : ''}`;
      el.innerHTML = `
        <div class="seat-cards">${cards}</div>
        <div class="seat-box">
          <div class="seat-name">${p.persona ? p.persona.avatar + ' ' : ''}${U.esc(p.name)} <span class="pos">${g.handNo ? g.posName(p) : ''}</span></div>
          <div class="seat-stack">${fmt(p.stack)}</div>
          ${p.persona ? `<div class="seat-tag">${p.persona.tag}</div>` : ''}
        </div>
        ${p.last ? `<div class="seat-act">${p.last}</div>` : ''}
        ${p.shown && p.handName ? `<div class="seat-hand">${p.handName}</div>` : ''}
        ${i === g.dealer ? '<div class="dealer">D</div>' : ''}`;
      const b = $('#bet' + i);
      if (p.bet > 0 && !g.result) { b.classList.remove('hidden'); b.textContent = fmt(p.bet); } else b.classList.add('hidden');
    });
  }

  function askHuman(ctx, g, p) {
    return new Promise(resolve => {
      const info = PG.coach.analyze(g, p);
      ctx.lastInfo = info;
      renderCoach(ctx, info);
      const done = a => {
        ctx.pending = null; ctx.keys = null;
        $('#actions').innerHTML = '';
        resolve({ ...a, meta: info });
      };
      ctx.pending = a => { ctx.pending = null; ctx.keys = null; resolve(a); };
      renderActions(ctx, g, p, done);
    });
  }

  function renderActions(ctx, g, p, done) {
    const toCall = Math.max(0, g.currentBet - p.bet), maxTo = p.bet + p.stack, pot = g.pot();
    const minTo = Math.min(maxTo, g.currentBet + g.minRaise);
    const othersCanAct = g.players.some(x => x !== p && !x.folded && !x.allIn);
    const canRaise = maxTo > g.currentBet && othersCanAct;
    const callAmt = Math.min(toCall, p.stack);
    const isBet = g.currentBet === 0;
    const clampTo = v => U.clamp(Math.round(v / 5) * 5, minTo, maxTo);
    let def;
    if (g.street === 0) def = g.raises === 0 ? 3 * g.bb : g.currentBet * 3;
    else def = isBet ? pot * 0.6 : g.currentBet * 3;
    def = clampTo(def);
    const presets = g.street === 0 && g.raises === 0
      ? [['2.5BB', 2.5 * g.bb], ['3BB', 3 * g.bb], ['4BB', 4 * g.bb], ['Pot', g.currentBet + (pot + toCall)]]
      : [['⅓', 1 / 3], ['½', 0.5], ['¾', 0.75], ['Pot', 1]].map(([l, f]) => [l + (l === 'Pot' ? '' : ' Pot'), g.currentBet + f * (pot + toCall)]);
    const callLabel = toCall ? (callAmt >= p.stack ? `All-in ${fmt(callAmt)}` : `${T('Gör', 'Call')} ${fmt(callAmt)}`) : T('Pas', 'Check');
    $('#actions').innerHTML = `
      <div class="act-row">
        ${toCall ? `<button class="btn act fold" data-a="fold">${T('Çekil', 'Fold')} <kbd>F</kbd></button>` : ''}
        <button class="btn act call" data-a="call">${callLabel} <kbd>C</kbd></button>
        ${canRaise ? `<button class="btn act raise" data-a="raise">${isBet ? T('Bahis', 'Bet') : T('Artır', 'Raise')} <b id="rv">${fmt(def)}</b> <kbd>R</kbd></button>` : ''}
      </div>
      ${canRaise && maxTo > minTo ? `
      <div class="raise-row">
        <input type="range" id="rs" min="${minTo}" max="${maxTo}" step="5" value="${def}">
        <input type="number" id="rn" min="${minTo}" max="${maxTo}" step="5" value="${def}">
        <div class="presets">${presets.map(([l, v]) => `<button class="btn ghost sm" data-p="${clampTo(v)}">${l}</button>`).join('')}<button class="btn ghost sm" data-p="${maxTo}">All-in</button></div>
      </div>` : ''}`;
    let raiseTo = def;
    const setRaise = v => {
      raiseTo = U.clamp(Math.round(+v || minTo), minTo, maxTo);
      const rv = $('#rv'); if (rv) rv.textContent = raiseTo >= maxTo ? `All-in ${fmt(maxTo)}` : fmt(raiseTo);
      if ($('#rs')) $('#rs').value = raiseTo;
      if ($('#rn') && document.activeElement !== $('#rn')) $('#rn').value = raiseTo;
    };
    setRaise(def);
    if ($('#rs')) {
      $('#rs').oninput = e => setRaise(e.target.value);
      $('#rn').oninput = e => setRaise(e.target.value);
      $$('[data-p]').forEach(b => b.onclick = () => setRaise(b.dataset.p));
    }
    const act = {
      fold: toCall ? () => done({ type: 'fold' }) : null,
      call: () => done({ type: toCall ? 'call' : 'check' }),
      raise: canRaise ? () => done({ type: 'raise', amount: raiseTo }) : null,
      allin: canRaise ? () => done({ type: 'raise', amount: maxTo }) : (toCall ? () => done({ type: 'call' }) : null),
    };
    ctx.keys = act;
    $$('[data-a]').forEach(b => b.onclick = () => act[b.dataset.a] && act[b.dataset.a]());
  }

  function renderCoach(ctx, i) {
    const el = $('#coach'); if (!el) return;
    const head = `<div class="coach-head"><h3>🎓 ${T('Koç', 'Coach')}</h3><label class="toggle sm"><input type="checkbox" id="coachT" ${ctx.coach ? 'checked' : ''}> ${T('açık', 'on')}</label></div>`;
    let body;
    if (!ctx.coach) body = `<p class="muted small">${T('Koç kapalı. Kendi kararını ver; el sonunda değerlendirme yine yapılır.', 'Coach is off. Make your own call; the end-of-hand review still runs.')}</p>`;
    else if (!i) body = `<p class="muted small">${T('Sıra sana geldiğinde elinin gücünü, equity\'ni ve pot oranını burada göreceksin.', 'When it\'s your turn, you\'ll see your hand strength, equity and pot odds here.')}</p>`;
    else {
      const rows = [];
      rows.push([T('Pozisyon', 'Position'), i.pos]);
      if (i.street === 0) {
        rows.push([T('El', 'Hand'), `${i.code} · Chen <b>${i.chen}</b> (${T('eşik', 'threshold')} ${i.th})`]);
        rows.push([null, `${T('Chen hesabı', 'Chen calculation')}
          <ul class="steps">${i.chenSteps.map(s => `<li>${s}</li>`).join('')}<li><b>${T('Toplam', 'Total')}: ${i.chen}</b></li></ul>
          <details><summary>${T('Chen puan tablosu', 'Chen scoring table')}</summary><ul class="steps">${T(
            '<li>En yüksek kart: A=10, K=8, Q=7, J=6, 10–2 = değerinin yarısı</li><li>Per: puan ×2 (en az 5)</li><li>Aynı renk (suited): +2</li><li>Boşluk: 1 → −1, 2 → −2, 3 → −4, 4+ → −5</li><li>İki kart da Q altı, ardışık veya tek boşluklu (per değil): +1</li><li>Yarım puanlar yukarı yuvarlanır</li>',
            '<li>Highest card: A=10, K=8, Q=7, J=6, 10–2 = half its value</li><li>Pair: points ×2 (minimum 5)</li><li>Suited: +2</li><li>Gap: 1 → −1, 2 → −2, 3 → −4, 4+ → −5</li><li>Both below Q with 0–1 gap (not a pair): +1</li><li>Half points round up</li>')}</ul></details>`]);
      } else {
        rows.push([T('Elin', 'Your hand'), `<b>${i.made}</b>`]);
        if (i.outs) rows.push(['Outs', `${i.outs} out${PG.lang === 'en' && i.outs !== 1 ? 's' : ''} (${T('kent+', 'straight+')})`]);
      }
      rows.push(['Pot', fmt(i.pot)]);
      if (i.toCall) rows.push([T('Gereken equity', 'Required equity'), `<b>${P(i.potOdds)}</b> <span class="muted">(${T(`${fmt(i.toCall)} için`, `to call ${fmt(i.toCall)}`)})</span>`]);
      body = `
        <div class="eqmeter"><div class="eqfill" style="width:${Math.round(i.eq * 100)}%"></div>${i.toCall ? `<div class="eqneed" style="left:${Math.round(i.potOdds * 100)}%"></div>` : ''}<span>Equity ${P(i.eq)}</span></div>
        <p class="muted tiny">${T(`${i.opps} rakibin rastgele ellerine karşı tahmini. Gerçek rakipler bahis yaptıkça elleri daha güçlüdür.`, `Estimated against ${i.opps} opponent${i.opps === 1 ? '' : 's'} holding random hands. Real opponents who bet usually hold stronger hands.`)}</p>
        <div class="kvs">${rows.map(([k, v]) => k ? `<div><span>${k}</span><span>${v}</span></div>` : `<div class="chen">${v}</div>`).join('')}</div>
        <div class="advice ${i.advice.cls}">${i.advice.text}</div>`;
    }
    el.innerHTML = head + body;
    $('#coachT').onchange = e => { ctx.coach = e.target.checked; S.state.settings.coach = ctx.coach; S.save(); renderCoach(ctx, ctx.lastInfo); };
  }

  function handDone(ctx, res, rebuy) {
    const g = ctx.g, me = g.players[0], st = S.state.stats;
    const net = me.stack - me.startStack;
    ctx.sessionNet += net; ctx.hands++;
    const mine = g.history.filter(h => h.isHuman);
    const pre = mine.filter(h => h.street === 0);
    st.hands++; if (net > 0) st.won++; st.net += net; if (rebuy) st.rebuys += rebuy;
    if (pre.some(h => h.type === 'call' || h.type === 'raise')) st.vpipHands++;
    if (pre.some(h => h.type === 'raise')) st.pfrHands++;
    if (net > 0) st.biggestPot = Math.max(st.biggestPot, res.pot);
    if (res.showdown && !me.folded) { st.showdowns++; if (res.winners.some(w => w.p === me)) st.showdownsWon++; }
    const reviews = mine.filter(h => h.meta).map(h => ({ h, gr: PG.coach.grade(h.meta, h.type) }));
    let goods = 0;
    for (const r of reviews) {
      if (r.gr.cls === 'info') continue;
      st.decisions++;
      if (r.gr.cls === 'good' || r.gr.cls === 'ok') { st.good++; goods++; }
    }
    S.save();
    S.addXP(2 + (net > 0 ? 3 : 0) + goods, T('El', 'Hand'));
    PG.daily.onHandPlayed();

    // Banner
    const ws = res.winners.map(w => `<div><b>${U.esc(w.p.name)}</b> ${T(`${fmt(w.amount)} kazandı`, `wins ${fmt(w.amount)}`)}${w.hand ? ` — ${w.hand}` : ''}</div>`).join('');
    const ban = $('#banner');
    ban.innerHTML = `${ws}<div class="net ${net >= 0 ? 'pos' : 'neg'}">${T('Sen', 'You')}: ${net >= 0 ? '+' : ''}${fmt(net)}</div>`;
    ban.classList.remove('hidden');

    // Değerlendirme
    const STREETS = ['Preflop', 'Flop', 'Turn', 'River'];
    const TYPE = T({ fold: 'Çekil', check: 'Pas', call: 'Gör', raise: 'Artır' }, { fold: 'Fold', check: 'Check', call: 'Call', raise: 'Raise' });
    const ICON = { good: '✅', ok: '👌', warn: '⚠️', bad: '❌', info: '💭' };
    const shown = reviews.filter(r => r.gr.text);
    $('#review').innerHTML = `<h3>${T('El Değerlendirmesi', 'Hand Review')}</h3>${shown.length ? `<ul class="rv">${shown.map(r => `<li class="${r.gr.cls}"><span>${ICON[r.gr.cls]}</span><div><b>${STREETS[r.h.street]} · ${TYPE[r.h.type]}</b><p>${r.gr.text}</p></div></li>`).join('')}</ul>` : `<p class="muted small">${T('Bu elde değerlendirilecek önemli bir karar yoktu.', 'No key decisions to review this hand.')}</p>`}
      <p class="muted tiny">${T('Sonuca değil karara bak: doğru karar bazen kaybeder.', 'Judge the decision, not the result: good decisions sometimes lose.')}</p>`;

    renderTable(ctx); renderSession(ctx);
    ctx.lastInfo = null; renderCoach(ctx, null);
    $('#actions').innerHTML = `<div class="act-row"><button class="btn big" id="nextHand">${T('Sonraki El', 'Next Hand')} ▶ <kbd>${T('Boşluk', 'Space')}</kbd></button></div>`;
    $('#nextHand').onclick = () => ctx.nextResolve && ctx.nextResolve();
  }

  // ---------------- Antrenman
  Views.drills = () => {
    const today = PG.daily.plan();
    view().innerHTML = `
    <section class="panel"><h2>${T('Antrenman Salonu', 'Training Room')}</h2><p class="muted">${T('Kısa, odaklı tekrarlar. Her doğru cevap +10 XP. Bugünün becerisi işaretli.', 'Short, focused reps. Each correct answer is +10 XP. Today\'s skill is marked.')}</p>
      <div class="drill-grid">${PG.drills.list.map(d => {
        const r = S.state.drills[d.id];
        const tag = d.id === today.skillId ? `<span class="badge">${T('Bugün', 'Today')}</span>` : d.id === 'handname' ? `<span class="badge alt">${T('Isınma', 'Warm-up')}</span>` : '';
        return `<a class="dcard" href="#drill/${d.id}"><div class="di">${d.icon}</div><div><b>${d.name}</b> ${tag}<p>${d.desc}</p>
          <span class="muted small">${r ? T(`En iyi: ${r.best}/${d.rounds} · Doğruluk ${P(r.correct / r.total)} · ${r.plays} tur`, `Best: ${r.best}/${d.rounds} · Accuracy ${P(r.correct / r.total)} · ${r.plays} round${r.plays === 1 ? '' : 's'}`) : T('Henüz oynanmadı', 'Not played yet')}</span></div></a>`;
      }).join('')}</div>
    </section>`;
  };

  Views.drill = id => {
    const d = PG.drills.byId[id];
    if (!d) { location.hash = '#drills'; return; }
    const st = { i: 0, correct: 0, q: null, answered: false };
    const root = view();
    const onKey = e => {
      if (!st.q) return;
      if (!st.answered && st.q.kind === 'choice' && /^[1-9]$/.test(e.key)) {
        const b = $$('.answers [data-v]')[+e.key - 1]; if (b) b.click();
      } else if (!st.answered && st.q.kind === 'slider' && e.key === 'Enter') { $('#guess') && $('#guess').click(); }
      else if (st.answered && e.key === 'Enter') { $('#nx') && $('#nx').click(); }
    };
    document.addEventListener('keydown', onKey);

    const header = () => `<div class="drill-head"><a href="#drills" class="back">← ${T('Antrenman', 'Training')}</a><h2>${d.icon} ${d.name}</h2>
      <div class="prog"><i style="width:${st.i / d.rounds * 100}%"></i></div><span class="muted small">${Math.min(st.i + 1, d.rounds)}/${d.rounds} · ✓ ${st.correct}</span></div>`;

    function next() { if (st.i >= d.rounds) return finish(); st.q = d.gen(); st.answered = false; render(); }
    function render() {
      const q = st.q;
      const ans = q.kind === 'choice'
        ? q.options.map((o, k) => `<button class="btn opt" data-v="${o.value}"><kbd>${k + 1}</kbd> ${o.label}</button>`).join('')
        : `<div class="slider-q"><input type="range" id="sl" min="0" max="100" value="50"><output id="so">%50</output><button class="btn" id="guess">${T('Tahmin Et', 'Guess')} <kbd>Enter</kbd></button></div>`;
      root.innerHTML = `<section class="panel drill">${header()}<div class="q">${q.prompt}</div><div class="answers">${ans}</div><div id="fb"></div></section>`;
      if (q.kind === 'choice') $$('[data-v]').forEach(b => b.onclick = () => answer(b.dataset.v, b));
      else {
        $('#sl').oninput = e => { $('#so').textContent = '%' + e.target.value; };
        $('#guess').onclick = () => answer(+$('#sl').value);
      }
    }
    function answer(v, btn) {
      if (st.answered) return;
      st.answered = true;
      const q = st.q;
      const ok = q.kind === 'slider' ? Math.abs(v - q.answer) <= q.tolerance : v === q.answer;
      if (ok) st.correct++;
      st.i++;
      if (q.kind === 'choice') {
        $$('[data-v]').forEach(b => { b.disabled = true; if (b.dataset.v === q.answer) b.classList.add('right'); });
        if (!ok && btn) btn.classList.add('wrong');
      } else {
        $('#sl').disabled = true; $('#guess').disabled = true;
        $('#so').innerHTML = `${T(`Sen %${v} · Gerçek %${q.answer}`, `You ${v}% · Actual ${q.answer}%`)} <span class="${ok ? 'pos' : 'neg'}">(${v - q.answer >= 0 ? '+' : ''}${v - q.answer})</span>`;
      }
      $('#fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}"><b>${ok ? T('Doğru!', 'Correct!') : T('Yanlış', 'Wrong')}</b> ${q.explain}</div>
        <button class="btn" id="nx">${st.i >= d.rounds ? T('Sonuçları Gör', 'See Results') : T('Sonraki', 'Next')} <kbd>Enter</kbd></button>`;
      $('#nx').onclick = next;
      const prog = $('.prog i'); if (prog) prog.style.width = (st.i / d.rounds * 100) + '%';
    }
    function finish() {
      st.q = null;
      const rec = S.state.drills[id] || (S.state.drills[id] = { plays: 0, correct: 0, total: 0, best: 0 });
      const isBest = st.correct > rec.best;
      rec.plays++; rec.correct += st.correct; rec.total += d.rounds; rec.best = Math.max(rec.best, st.correct);
      S.save();
      S.addXP(st.correct * 10 + 5, d.name);
      PG.daily.onDrillFinished(id);
      const ratio = st.correct / d.rounds;
      const msg = ratio >= 0.9 ? T('Mükemmel! Bu konuda ustalaşıyorsun.', 'Excellent! You\'re mastering this.') : ratio >= 0.7 ? T('Çok iyi. Biraz daha tekrar ile oturacak.', 'Very good. A few more reps and it\'ll stick.') : ratio >= 0.5 ? T('Fena değil. İlgili dersi okumak işe yarayabilir.', 'Not bad. Reading the related lesson may help.') : T('Zorlandın — bu normal. Akademideki dersi oku ve tekrar dene.', 'That was tough — totally normal. Read the Academy lesson and try again.');
      root.innerHTML = `<section class="panel drill done">
        <div class="drill-head"><a href="#drills" class="back">← ${T('Antrenman', 'Training')}</a><h2>${d.icon} ${d.name}</h2></div>
        <div class="score-big">${st.correct}<span>/${d.rounds}</span></div>
        ${isBest ? `<p class="badge">${T('Yeni rekor!', 'New record!')} 🏅</p>` : ''}
        <p>${msg}</p><p class="muted">${T(`+${st.correct * 10 + 5} XP kazandın.`, `You earned +${st.correct * 10 + 5} XP.`)}</p>
        <div class="row center"><button class="btn" id="again">${T('Tekrar Oyna', 'Play Again')}</button><a class="btn ghost" href="#home">${T('Bugün\'e Dön', 'Back to Today')}</a></div>
      </section>`;
      $('#again').onclick = () => { st.i = 0; st.correct = 0; next(); };
    }
    next();
    return { cleanup() { document.removeEventListener('keydown', onKey); } };
  };

  // ---------------- Akademi
  Views.academy = () => {
    const today = PG.daily.plan().lessonId;
    view().innerHTML = `<section class="panel"><h2>${T('Akademi', 'Academy')}</h2><p class="muted">${T('Kısa dersler. Her ders bir kez +30 XP verir. Günün dersi rutine dahildir.', 'Short lessons. Each lesson gives +30 XP once. The lesson of the day is part of your routine.')}</p>
      <div class="lesson-list">${PG.lessons.list.map((l, i) => `<a class="lcard ${S.state.lessons[l.id] ? 'read' : ''}" href="#lesson/${l.id}">
        <span class="li">${l.icon}</span><div><b>${i + 1}. ${l.title}</b> ${l.id === today ? `<span class="badge">${T('Bugün', 'Today')}</span>` : ''}<span class="muted small">${l.mins} ${T('dk', 'min')}${S.state.lessons[l.id] ? T(' · okundu ✓', ' · read ✓') : ''}</span></div></a>`).join('')}</div></section>`;
  };
  Views.lesson = id => {
    const L = PG.lessons.list, idx = L.findIndex(l => l.id === id);
    if (idx < 0) { location.hash = '#academy'; return; }
    const l = L[idx], read = !!S.state.lessons[l.id];
    view().innerHTML = `<article class="panel lesson">
      <a href="#academy" class="back">← ${T('Akademi', 'Academy')}</a>
      <h1>${l.icon} ${l.title}</h1><p class="muted small">${T(`${l.mins} dakikalık okuma`, `${l.mins}-minute read`)}</p>
      <div class="lesson-body">${cardsInText(l.html)}</div>
      <div class="row lesson-foot">
        ${idx > 0 ? `<a class="btn ghost" href="#lesson/${L[idx - 1].id}">← ${T('Önceki', 'Previous')}</a>` : '<span></span>'}
        <button class="btn" id="readBtn">${read ? T('Okundu ✓', 'Read ✓') : T('Okudum ✓ (+30 XP)', 'Mark as read ✓ (+30 XP)')}</button>
        ${idx < L.length - 1 ? `<a class="btn ghost" href="#lesson/${L[idx + 1].id}">${T('Sonraki', 'Next')} →</a>` : '<span></span>'}
      </div></article>`;
    const calc = $('[data-chen-calc]');
    if (calc) {
      const C = PG.cards;
      const opts = sel => C.RANK_LABEL.map((r, n) => `<option value="${n}" ${n === sel ? 'selected' : ''}>${r}</option>`).reverse().join('');
      calc.innerHTML = `<h3>${T('Elini hesapla', 'Calculate your hand')}</h3>
        <div class="form row"><select data-c1 aria-label="${T('1. kart', 'Card 1')}">${opts(12)}</select><select data-c2 aria-label="${T('2. kart', 'Card 2')}">${opts(11)}</select>
        <label><input type="checkbox" data-s> ${T('Aynı renk (suited)', 'Suited')}</label></div><div data-out></div>`;
      const run = () => {
        const r1 = +$('[data-c1]', calc).value, r2 = +$('[data-c2]', calc).value, s = $('[data-s]', calc);
        s.disabled = r1 === r2;
        const b = C.chenBreakdown(C.make(r1, 0), C.make(r2, s.checked && r1 !== r2 ? 0 : 1));
        $('[data-out]', calc).innerHTML = `<ul class="steps">${b.steps.map(x => `<li>${x}</li>`).join('')}<li><b>${T('Toplam', 'Total')}: ${b.score}</b></li></ul>`;
      };
      calc.onchange = run;
      run();
    }
    const demo = $('[data-range-demo]');
    if (demo) {
      const TH = PG.drills.PF_TH;
      const draw = pos => {
        demo.innerHTML = `<div class="range-tabs">${Object.keys(TH).map(p => `<button class="btn sm ${p === pos ? '' : 'ghost'}" data-pos="${p}">${p}</button>`).join('')}</div>
          ${PG.drills.rangeGrid(TH[pos])}<p class="muted tiny">${T(`Yeşil: ${pos}'dan açılan eller (Chen ≥ ${TH[pos]}). Sağ üst: suited, sol alt: offsuit, köşegen: perler.`, `Green: hands opened from ${pos} (Chen ≥ ${TH[pos]}). Top right: suited, bottom left: offsuit, diagonal: pairs.`)}</p>`;
        $$('[data-pos]', demo).forEach(b => b.onclick = () => draw(b.dataset.pos));
      };
      draw('UTG');
    }
    $('#readBtn').onclick = () => {
      if (!S.state.lessons[l.id]) { S.state.lessons[l.id] = U.dayKey(); S.save(); S.addXP(30, T('Ders: ', 'Lesson: ') + l.title); }
      PG.daily.onLessonRead(l.id);
      $('#readBtn').textContent = T('Okundu ✓', 'Read ✓');
    };
  };

  // ---------------- Gelişim
  Views.stats = () => {
    const s = S.state.stats, set = S.state.settings;
    const tile = (v, l, sub = '') => `<div class="tile"><b>${v}</b><span>${l}</span>${sub ? `<em>${sub}</em>` : ''}</div>`;
    const vpip = s.hands ? s.vpipHands / s.hands : 0, pfr = s.hands ? s.pfrHands / s.hands : 0;
    const vpipNote = !s.hands ? '' : vpip > 0.35 ? T('çok gevşek', 'too loose') : vpip < 0.15 ? T('çok sıkı', 'too tight') : T('sağlıklı aralık', 'healthy range');
    const last14 = [];
    for (let i = 13; i >= 0; i--) { const dt = U.addDays(new Date(), -i); const rec = S.state.days[U.dayKey(dt)]; last14.push({ d: dt, xp: rec ? rec.xp : 0, done: rec && rec.done }); }
    const maxXP = Math.max(50, ...last14.map(x => x.xp));
    view().innerHTML = `
    <section class="panel"><h2>${T('Gelişim', 'Progress')}</h2>
      <div class="tiles">
        ${tile(fmt(s.hands), T('oynanan el', 'hands played'))}
        ${tile(s.hands ? P(s.won / s.hands) : '–', T('kazanılan el', 'hands won'))}
        ${tile(s.hands ? P(vpip) : '–', 'VPIP', vpipNote)}
        ${tile(s.hands ? P(pfr) : '–', 'PFR', T('VPIP\'e yakın olmalı', 'should be close to VPIP'))}
        ${tile((s.net >= 0 ? '+' : '') + fmt(s.net), T('net chip', 'net chips'), s.hands ? `${(s.net / s.hands / 20).toFixed(1)} ${T('BB/el', 'BB/hand')}` : '')}
        ${tile(s.decisions ? P(s.good / s.decisions) : '–', T('karar kalitesi', 'decision quality'), `${s.decisions} ${T('karar', 'decisions')}`)}
        ${tile(s.showdowns ? P(s.showdownsWon / s.showdowns) : '–', T('showdown kazanma', 'showdowns won'))}
        ${tile(fmt(s.biggestPot), T('en büyük pot', 'biggest pot'))}
      </div>
    </section>
    <section class="panel"><h2>${T('Son 14 Gün', 'Last 14 Days')} · XP</h2>
      <div class="bars">${last14.map(x => `<div class="barc" title="${U.dayKey(x.d)}: ${x.xp} XP"><i class="${x.done ? 'done' : ''}" style="height:${Math.round(x.xp / maxXP * 100)}%"></i><span>${x.d.getDate()}</span></div>`).join('')}</div>
      <p class="muted tiny">${T('Altın sütunlar: rutinin tamamlandığı günler.', 'Gold bars: days you completed the routine.')}</p>
    </section>
    <section class="panel"><h2>${T('Antrenman Karnesi', 'Training Report')}</h2>
      <table class="tbl wide"><tr>${T(['Antrenman', 'Tur', 'Doğruluk', 'En iyi'], ['Drill', 'Rounds', 'Accuracy', 'Best']).map(x => `<th>${x}</th>`).join('')}</tr>
      ${PG.drills.list.map(d => { const r = S.state.drills[d.id]; return `<tr><td>${d.icon} ${d.name}</td><td>${r ? r.plays : 0}</td><td>${r ? P(r.correct / r.total) : '–'}</td><td>${r ? `${r.best}/${d.rounds}` : '–'}</td></tr>`; }).join('')}
      </table>
    </section>
    <section class="panel"><h2>${T('Ayarlar', 'Settings')}</h2>
      <div class="form">
        <label>${T('Adın', 'Your name')} <input id="sName" value="${U.esc(playerName())}" maxlength="16"></label>
        <label>${T('Dil', 'Language')} <select id="sLang"><option value="tr" ${PG.lang === 'tr' ? 'selected' : ''}>Türkçe</option><option value="en" ${PG.lang === 'en' ? 'selected' : ''}>English</option></select></label>
        <label>${T('Günlük el hedefi', 'Daily hand goal')} <select id="sHands">${[10, 15, 20, 30, 50].map(n => `<option ${n === set.dailyHands ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>
      <div class="row">
        <button class="btn ghost sm" id="exp">${T('İlerlemeyi Dışa Aktar', 'Export Progress')}</button>
        <label class="btn ghost sm">${T('İçe Aktar', 'Import')}<input type="file" id="imp" accept="application/json" hidden></label>
        <button class="btn ghost sm danger" id="rst">${T('Tüm İlerlemeyi Sıfırla', 'Reset All Progress')}</button>
      </div>
      <p class="muted tiny">${T('İlerleme bu tarayıcıda saklanır (localStorage). Başka cihaza taşımak için dışa aktar.', 'Progress is stored in this browser (localStorage). Export it to move to another device.')}</p>
    </section>`;
    $('#sName').onchange = e => { set.name = e.target.value.trim() || T('Oyuncu', 'Player'); S.save(); UI.toast(T('Kaydedildi', 'Saved')); };
    $('#sLang').onchange = e => PG.setLang(e.target.value);
    $('#sHands').onchange = e => { set.dailyHands = +e.target.value; S.save(); UI.toast(T('Günlük hedef güncellendi', 'Daily goal updated')); };
    $('#exp').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(S.state, null, 2)], { type: 'application/json' }));
      a.download = `poker-atolyesi-${U.dayKey()}.json`; a.click();
    };
    $('#imp').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => { S.importJSON(JSON.parse(t)); UI.toast(T('İçe aktarıldı', 'Imported')); route(); }).catch(() => UI.toast(T('Dosya okunamadı', 'Could not read the file'), 'err'));
    };
    $('#rst').onclick = () => { if (confirm(T('Tüm ilerleme silinecek. Emin misin?', 'All progress will be deleted. Are you sure?'))) { S.reset(); route(); } };
  };

  // ---------------- Başlat
  S.load();
  document.documentElement.lang = PG.lang;
  const NAV = { home: T('Bugün', 'Today'), play: T('Masa', 'Table'), drills: T('Antrenman', 'Training'), academy: T('Akademi', 'Academy'), stats: T('Gelişim', 'Progress') };
  $$('.nav a').forEach(a => { a.textContent = NAV[a.dataset.r]; });
  document.title = T('Poker Atölyesi', 'Poker Workshop');
  $('.brand').innerHTML = `<span class="logo">♠</span> ${T('Poker Atölyesi', 'Poker Workshop')}`;
  window.addEventListener('hashchange', route);
  route();
})(globalThis.PG = globalThis.PG || {});

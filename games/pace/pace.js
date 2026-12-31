/* PACE-A style practice games. Vanilla JS, no dependencies; best scores stay in localStorage. */
(function () {
  var TR = document.documentElement.lang === 'tr';
  function T(en, tr) { return TR ? tr : en; }
  function $(id) { return document.getElementById(id); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // --- pure rules (self-checked below) ---
  // Where the marked face goes for each move. Faces: F B L R U D.
  var MOVES = {
    fwd:   { U: 'F', F: 'D', D: 'B', B: 'U' },
    back:  { F: 'U', D: 'F', B: 'D', U: 'B' },
    right: { U: 'R', R: 'D', D: 'L', L: 'U' },
    left:  { R: 'U', D: 'R', L: 'D', U: 'L' },
    spinR: { F: 'R', R: 'B', B: 'L', L: 'F' },
    spinL: { R: 'F', B: 'R', L: 'B', F: 'L' }
  };
  function moveFace(face, m) { return MOVES[m][face] || face; }
  // Keep the first number, then each number higher than the one shown just before it.
  function keptDigits(seq) { return seq.filter(function (n, i) { return i === 0 || n > seq[i - 1]; }).join(''); }

  Object.keys(MOVES).forEach(function (m) {
    'FBLRUD'.split('').forEach(function (f) {
      var x = f; for (var i = 0; i < 4; i++) x = moveFace(x, m);
      console.assert(x === f, 'four moves must return', m, f);
    });
  });
  console.assert(moveFace(moveFace('U', 'fwd'), 'back') === 'U' && moveFace(moveFace('F', 'spinR'), 'spinL') === 'F', 'inverse moves');
  console.assert(keptDigits([5, 7, 3, 4, 2]) === '574', 'digit rule');

  // --- runner: every timer, key and voice of a game dies in stop() ---
  var timers = [], keys = null, raf = 0, stage = $('stage'), current = null;
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function every(fn, ms) { timers.push(setInterval(fn, ms)); }
  function loop(fn) { var last = null; function f(t) { raf = requestAnimationFrame(f); var dt = last === null ? 0 : Math.min((t - last) / 1000, 0.1); last = t; fn(dt); } raf = requestAnimationFrame(f); }
  function stop() {
    timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); timers = [];
    cancelAnimationFrame(raf); keys = null;
    if (window.speechSynthesis) speechSynthesis.cancel();
  }
  document.addEventListener('keydown', function (e) {
    if (keys && !e.repeat && keys[e.key.toLowerCase()]) { e.preventDefault(); keys[e.key.toLowerCase()](); }
  });
  var canSpeak = 'speechSynthesis' in window;
  function say(text, lang) {
    if (!canSpeak) return;
    var u = new SpeechSynthesisUtterance(text);
    u.lang = lang || (TR ? 'tr-TR' : 'en-US');
    speechSynthesis.speak(u);
  }
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function add(tag, attrs, text) { return stage.appendChild(el(tag, attrs, text)); }
  function button(parent, label, fn, cls) {
    var b = parent.appendChild(el('button', { type: 'button', 'class': cls || 'btn btn-s' }, label));
    b.onclick = fn; return b;
  }
  function clear() { stage.textContent = ''; }
  function finish(id, pct, detail) {
    stop(); clear();
    pct = Math.max(0, Math.min(100, Math.round(pct)));
    var best = pct;
    try { best = Math.max(pct, +localStorage.getItem('pace-' + id) || 0); localStorage.setItem('pace-' + id, best); } catch (e) {}
    add('div', { 'class': 'big' }, pct + '%');
    add('p', {}, detail);
    add('p', { 'class': 'hint' }, T('Best: ', 'En iyi: ') + best + '%');
    button(add('div', { 'class': 'row' }), T('Play again', 'Tekrar oyna'), function () { start(current); }, 'btn btn-p');
  }
  // Fixed number of questions; ask(level, answer) calls answer(correct, explanation).
  function rounds(id, total, ask) {
    var i = 0, ok = 0;
    (function next() {
      stop(); clear();
      if (i === total) return finish(id, 100 * ok / total, ok + ' / ' + total + T(' correct', ' doğru'));
      add('p', { 'class': 'hint' }, T('Question ', 'Soru ') + (i + 1) + ' / ' + total);
      ask(i++, function (correct, info) {
        stop(); if (correct) ok++;
        clear();
        add('div', { 'class': 'big' }, correct ? '✓' : '✗');
        add('p', {}, info);
        button(add('div', { 'class': 'row' }), T('Next', 'Devam'), next, 'btn btn-p').focus();
      });
    })();
  }

  // --- 1. cube rotation ---
  var FACE = { F: T('Front', 'Ön'), B: T('Back', 'Arka'), L: T('Left', 'Sol'), R: T('Right', 'Sağ'), U: T('Top', 'Üst'), D: T('Bottom', 'Alt') };
  var SAY = { fwd: T('tip forward', 'öne devir'), back: T('tip back', 'arkaya devir'), right: T('tip right', 'sağa devir'), left: T('tip left', 'sola devir'), spinR: T('turn right', 'sağa döndür'), spinL: T('turn left', 'sola döndür') };
  function cube() {
    rounds('cube', 10, function (level, answer) {
      var start = pick(Object.keys(FACE)), face = start, n = 3 + Math.floor(level / 2), done = [];
      var p = add('div', { 'class': 'big' }, '● ' + FACE[start]);
      say(T('The mark is on: ', 'İşaret şurada: ') + FACE[start]);
      for (var i = 0; i < n; i++) (function (i) {
        var m = pick(Object.keys(MOVES)); face = moveFace(face, m); done.push(SAY[m]);
        later(function () { p.textContent = SAY[m]; say(SAY[m]); }, 2000 + i * 1800);
      })(i);
      later(function () {
        p.textContent = T('Where is the mark?', 'İşaret nerede?');
        var row = add('div', { 'class': 'row' });
        Object.keys(FACE).forEach(function (f) {
          button(row, FACE[f], function () { answer(f === face, FACE[start] + ' → ' + done.join(', ') + ' → ' + FACE[face]); });
        });
      }, 2000 + n * 1800);
    });
  }

  // --- 2. agility ---
  function agility() {
    var W = 360, H = 420, LINE = H / 2, R = 16, shapes = [], left = 60, spawn = 0, hit = 0, miss = 0, wrong = 0;
    var cv = add('canvas', { width: W, height: H }), c = cv.getContext('2d');
    var KINDS = [['arrowleft', '#ef4444', false, '← ' + T('red ●', 'kırmızı ●')], ['arrowright', '#22c55e', false, '→ ' + T('green ●', 'yeşil ●')],
                 ['arrowup', '#ef4444', true, '↑ ' + T('red ■', 'kırmızı ■')], ['arrowdown', '#22c55e', true, '↓ ' + T('green ■', 'yeşil ■')]];
    var row = add('div', { 'class': 'row' });
    keys = {};
    KINDS.forEach(function (k, i) {
      function press() {
        // only shapes touching the line count; one response per shape
        var s = shapes.find(function (s) { return !s.done && Math.abs(s.y - LINE) <= R; });
        if (!s) { wrong++; return; }
        s.done = true; if (s.k === i) hit++; else wrong++;
      }
      keys[k[0]] = press; button(row, k[3], press);
    });
    loop(function (dt) {
      left -= dt; spawn -= dt;
      if (left <= 0) return finish('agility', 100 * hit / Math.max(1, hit + miss + wrong), T('Hits ', 'İsabet ') + hit + T(', missed ', ', kaçan ') + miss + T(', wrong ', ', yanlış ') + wrong);
      if (spawn <= 0) {
        var dir = pick([1, -1]);
        shapes.push({ k: rnd(4), x: 30 + rnd(W - 60), y: dir > 0 ? -R : H + R, v: dir * (70 + rnd(110) + (60 - left)), turn: Math.random() < 0.2 });
        spawn = 0.7 + Math.random() * 0.8;
      }
      c.clearRect(0, 0, W, H);
      c.fillStyle = '#94a3b8'; c.fillRect(0, LINE - 1, W, 2); c.fillText(Math.ceil(left) + ' s', 8, 14);
      shapes = shapes.filter(function (s) {
        s.y += s.v * dt;
        // decoys turn back before touching the line
        if (s.turn && Math.abs(s.y - LINE) < R + 30) { s.v = -s.v; s.turn = false; s.decoy = true; }
        var past = (s.y - LINE) * Math.sign(s.v) > R;
        if (past && !s.done && !s.decoy && !s.counted) { s.counted = true; miss++; }
        var k = KINDS[s.k];
        c.fillStyle = s.done ? '#475569' : k[1];
        if (k[2]) c.fillRect(s.x - R, s.y - R, 2 * R, 2 * R);
        else { c.beginPath(); c.arc(s.x, s.y, R, 0, 7); c.fill(); }
        return s.y > -2 * R && s.y < H + 2 * R;
      });
    });
  }

  // --- 3. audio-visual memory ---
  var CITIES = ['Ankara', 'İzmir', 'Antalya', 'Trabzon', 'Adana', 'Konya', 'Berlin', 'Roma', 'Paris', 'Londra', 'Oslo', 'Dubai'];
  function memory() {
    rounds('memory', 8, function (level, answer) {
      var n = 4 + Math.min(2, Math.floor(level / 3)), lanes = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      var busy = lanes.slice(0, 2), use = shuffle(busy.concat(lanes.slice(2, n)));
      var cities = shuffle(CITIES.slice()).slice(0, n);
      var free = cities.filter(function (_, i) { return busy.indexOf(use[i]) < 0; });
      var grid = add('div', { 'class': 'cells', style: 'grid-template-columns:repeat(5,2.75rem)' });
      for (var i = 1; i <= 10; i++) grid.appendChild(el('span', busy.indexOf(i) < 0 ? {} : { 'class': 'occ' }, i));
      var p = add('p', {}, T('Listen: which corridor is each city sent to?', 'Dinleyin: her şehir hangi koridora yönlendiriliyor?'));
      cities.forEach(function (city, i) {
        var line = city + T(', corridor ', ', koridor ') + use[i];
        later(function () { if (!canSpeak) p.textContent = line; say(line); }, 1000 + i * 2400);
      });
      later(function () {
        grid.remove(); p.textContent = T('Select the cities whose corridor was free.', 'Koridoru boş olan şehirleri seçin.');
        var row = add('div', { 'class': 'row' }), chosen = [];
        shuffle(cities.slice()).forEach(function (city) {
          var b = button(row, city, function () {
            var at = chosen.indexOf(city);
            if (at < 0) chosen.push(city); else chosen.splice(at, 1);
            b.classList.toggle('sel', at < 0); b.setAttribute('aria-pressed', at < 0);
          });
          b.setAttribute('aria-pressed', 'false');
        });
        button(add('div', { 'class': 'row' }), T('Confirm', 'Onayla'), function () {
          answer(chosen.slice().sort().join() === free.slice().sort().join(), T('Free: ', 'Boş olanlar: ') + free.join(', '));
        }, 'btn btn-p');
      }, 1000 + n * 2400 + 500);
    });
  }

  // --- 4. digit span with a filter rule ---
  function digits() {
    rounds('digits', 8, function (level, answer) {
      var seq = [1 + rnd(9)];
      while (seq.length < 5 + level) { var d = 1 + rnd(9); if (d !== seq[seq.length - 1]) seq.push(d); }
      add('p', {}, T('Keep the first number, then each number higher than the one before it.', 'İlk sayıyı, sonra da kendinden öncekinden büyük olan her sayıyı aklınızda tutun.'));
      var p = add('div', { 'class': 'big' }, '…');
      seq.forEach(function (d, i) {
        later(function () { p.textContent = d; }, 1000 + i * 1200);
        later(function () { p.textContent = ' '; }, 1900 + i * 1200);
      });
      later(function () {
        p.remove();
        var form = add('form', {}), input = form.appendChild(el('input', { inputmode: 'numeric', autocomplete: 'off', 'aria-label': T('Your numbers', 'Sayılarınız') }));
        form.appendChild(el('button', { 'class': 'btn btn-p' }, T('Confirm', 'Onayla')));
        form.onsubmit = function (e) {
          e.preventDefault();
          var want = keptDigits(seq);
          answer(input.value.replace(/\D/g, '') === want, seq.join(' ') + ' → ' + want);
        };
        input.focus();
      }, 1000 + seq.length * 1200);
    });
  }

  // --- 5. multitasking: three instruments + letters ---
  var NATO = 'Alpha Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey Xray Yankee Zulu'.split(' ');
  function multi() {
    var T_END = 120, t = 0, in_ = 0, hdg = 90, alt = 5000, spd = 110, turn = 0, vs = 0, thr = 110, goal, next = 0;
    var run = [], expect = null, good = 0, bad = 0, lost = 0;
    function newGoal() { goal = { hdg: rnd(36) * 10, alt: 3000 + rnd(9) * 500, spd: 90 + rnd(9) * 5 }; }
    newGoal();
    var cv = add('canvas', { width: 480, height: 190 }), c = cv.getContext('2d');
    var p = add('p', {}, '');
    var row = add('div', { 'class': 'row' });
    keys = {};
    function bind(key, label, fn) { keys[key] = fn; button(row, label, fn); }
    bind('arrowleft', '← HDG', function () { turn = Math.max(-12, turn - 4); });
    bind('arrowright', 'HDG →', function () { turn = Math.min(12, turn + 4); });
    bind('arrowup', '↑ ' + T('push: descend', 'it: alçal'), function () { vs -= 25; });
    bind('arrowdown', '↓ ' + T('pull: climb', 'çek: tırman'), function () { vs += 25; });
    bind('-', '− ' + T('speed', 'hız'), function () { thr -= 5; });
    bind('+', '+ ' + T('speed', 'hız'), function () { thr += 5; });
    keys['='] = keys['+'];
    function respond(kind) { if (expect === kind) { good++; expect = null; } else bad++; }
    bind('v', 'V: ' + T('3 vowels', '3 sesli'), function () { respond('v'); });
    bind('c', 'C: ' + T('3 consonants', '3 sessiz'), function () { respond('c'); });
    every(function () {
      if (expect) lost++;
      expect = null;
      var letter = Math.random() < 0.5 ? pick(['A', 'E', 'I', 'O', 'U']) : pick('BCDFGHJKLMNPRSTVYZ'.split(''));
      var kind = 'AEIOU'.indexOf(letter) >= 0 ? 'v' : 'c';
      if (run.length && run[0] !== kind) run = [];
      run.push(kind);
      if (run.length === 3) { expect = kind; run = []; }
      say(NATO['ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(letter)], 'en-US');
      if (!canSpeak) p.textContent = letter;
    }, 2500);
    function gauge(x, label, value, want, ok) {
      c.strokeStyle = ok ? '#10b981' : '#334155'; c.lineWidth = 3; c.strokeRect(x, 20, 140, 120);
      c.fillStyle = '#94a3b8'; c.font = '14px sans-serif'; c.fillText(label, x + 70, 45);
      c.fillStyle = '#f1f5f9'; c.font = 'bold 34px sans-serif'; c.fillText(value, x + 70, 90);
      c.fillStyle = '#10b981'; c.font = '16px sans-serif'; c.fillText('● ' + want, x + 70, 122);
    }
    loop(function (dt) {
      t += dt; next += dt;
      if (next > 25) { newGoal(); next = 0; }
      hdg = (hdg + turn * dt + 360) % 360; turn *= Math.pow(0.5, dt);
      alt += vs * dt;
      // climbing bleeds speed, descending adds it
      spd += (thr - vs / 10 - spd) * dt * 0.6;
      var a = Math.abs(((hdg - goal.hdg + 540) % 360) - 180) <= 5, b = Math.abs(alt - goal.alt) <= 100, s = Math.abs(spd - goal.spd) <= 4;
      in_ += dt * (a + b + s) / 3;
      c.clearRect(0, 0, 480, 190); c.textAlign = 'center';
      gauge(10, 'HDG °', Math.round(hdg) % 360, goal.hdg, a);
      gauge(170, 'ALT ft', Math.round(alt), goal.alt, b);
      gauge(330, 'SPD kt', Math.round(spd), goal.spd, s);
      c.fillStyle = '#94a3b8'; c.font = '14px sans-serif';
      c.fillText('V/S ' + Math.round(vs) + ' · ' + Math.ceil(T_END - t) + ' s', 240, 170);
      if (t >= T_END) {
        var flight = 100 * in_ / t, heard = 100 * good / Math.max(1, good + bad + lost);
        finish('multi', (flight + heard) / 2, T('On target ', 'Hedefte ') + Math.round(flight) + T('% · letters: ', '% · harfler: ') + good + T(' right, ', ' doğru, ') + bad + T(' wrong, ', ' yanlış, ') + lost + T(' missed', ' kaçan'));
      }
    });
  }

  // --- 6. spatial orientation ---
  function orient() {
    var ARROW = ['▲', '▶', '▼', '◀'], DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], N = 7;
    rounds('orient', 10, function (level, answer) {
      var x = rnd(N), y = rnd(N), h = rnd(4), sx = x, sy = y, sh = h, cmds = [], n = 3 + Math.floor(level / 2);
      while (cmds.length < n) {
        var turn = pick([0, 1, 3]), nh = (h + turn) % 4, step = 1 + rnd(3);
        var nx = x + DX[nh] * step, ny = y + DY[nh] * step;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        x = nx; y = ny; h = nh;
        cmds.push((turn === 1 ? T('turn right, ', 'sağa dön, ') : turn === 3 ? T('turn left, ', 'sola dön, ') : '') + step + T(' forward', ' ileri'));
      }
      function grid(click) {
        var g = add('div', { 'class': 'cells', style: 'grid-template-columns:repeat(' + N + ',minmax(0,2.75rem))' });
        for (var i = 0; i < N * N; i++) (function (cx, cy) {
          var mark = cx === sx && cy === sy ? ARROW[sh] : '';
          if (click) button(g, mark, function () { click(cx, cy); }, ' ').setAttribute('aria-label', (cx + 1) + ',' + (cy + 1));
          else g.appendChild(el('span', {}, mark));
        })(i % N, Math.floor(i / N));
        return g;
      }
      var p = add('p', {}, T('Memorise the start and heading.', 'Başlangıç noktasını ve yönü aklınızda tutun.')), g = grid();
      cmds.forEach(function (cmd, i) {
        later(function () { g.remove(); p.className = 'big'; p.textContent = cmd; }, 2500 + i * 2200);
      });
      later(function () {
        p.className = ''; p.textContent = T('Where are you now? Click the cell.', 'Şimdi neredesiniz? Kareye tıklayın.');
        grid(function (cx, cy) {
          answer(cx === x && cy === y, cmds.join(' · ') + T(' → column ', ' → sütun ') + (x + 1) + T(', row ', ', satır ') + (y + 1));
        });
      }, 2500 + n * 2200);
    });
  }

  // --- 7. sustained attention ---
  function attention() {
    var SYM = ['◐', '◑', '◒', '◓', '◔', '◕'], targets = shuffle(SYM.slice()).slice(0, 2);
    var left = 90, hit = 0, miss = 0, wrong = 0, cells = [];
    var head = add('p', {}, ''), g = add('div', { 'class': 'cells', style: 'grid-template-columns:repeat(8,minmax(0,2.75rem))' });
    function score() { // count the board that is leaving
      cells.forEach(function (c) { var t = targets.indexOf(c.textContent) >= 0, s = c.classList.contains('sel'); if (t && s) hit++; else if (t) miss++; else if (s) wrong++; });
    }
    function board() {
      score(); g.textContent = ''; cells = [];
      for (var i = 0; i < 48; i++) {
        var b = button(g, Math.random() < 0.28 ? pick(targets) : pick(SYM), null, ' ');
        b.onclick = function () { this.classList.toggle('sel'); };
        cells.push(b);
      }
    }
    button(add('div', { 'class': 'row' }), T('Next board (Enter)', 'Sonraki tablo (Enter)'), board, 'btn btn-p');
    keys = { enter: board };
    function title() { head.textContent = T('Mark every ', 'Şunların tümünü işaretleyin: ') + targets.join(' ' + T('and', 've') + ' ') + ' · ' + left + ' s'; }
    board(); title();
    every(function () {
      left--; title();
      if (left > 0) return;
      // the unfinished board counts only what was touched
      cells.forEach(function (c) { if (c.classList.contains('sel')) { if (targets.indexOf(c.textContent) >= 0) hit++; else wrong++; } });
      finish('attention', 100 * hit / Math.max(1, hit + miss + wrong), T('Correct ', 'Doğru ') + hit + T(', missed ', ', atlanan ') + miss + T(', wrong ', ', yanlış ') + wrong);
    }, 1000);
  }

  var GAMES = [
    { id: 'cube', run: cube, name: T('Cube rotation', 'Küp döndürme'), skill: T('3D spatial perception', '3 boyutlu uzamsal algı'),
      how: T('A mark starts on one face of a cube. Follow the moves in your head and say which face it ends on. You see the cube from the front. Tip = roll it over an edge; turn = spin it like a turntable, the front face going right or left.', 'İşaret küpün bir yüzünde başlar. Hareketleri zihninizde takip edip işaretin hangi yüzde kaldığını söyleyin. Küpe önden bakıyorsunuz. Devir = küpü kenarı üzerinde yuvarlamak; döndür = döner tabla gibi çevirmek, ön yüz sağa veya sola gider.') },
    { id: 'agility', run: agility, name: T('Agility', 'Çeviklik'), skill: T('Reaction and hand-eye coordination', 'Tepki ve el-göz koordinasyonu'),
      how: T('60 seconds. When a shape touches the middle line, press its key: ← red circle, → green circle, ↑ red square, ↓ green square. Some shapes turn back: do not press for them.', '60 saniye. Şekil orta çizgiye değdiği anda tuşuna basın: ← kırmızı daire, → yeşil daire, ↑ kırmızı kare, ↓ yeşil kare. Bazı şekiller geri döner: onlar için basmayın.') },
    { id: 'memory', run: memory, name: T('Audio-visual memory', 'İşitsel-görsel hafıza'), skill: T('Memory', 'Hafıza'),
      how: T('Red corridors are occupied. You hear which corridor each city is sent to. Then pick the cities whose corridor was free. 8 questions.', 'Kırmızı koridorlar dolu. Her şehrin hangi koridora gittiğini dinlersiniz. Sonra koridoru boş olan şehirleri seçersiniz. 8 soru.') },
    { id: 'digits', run: digits, name: T('Filtered digit span', 'Kurallı sayı dizisi'), skill: T('Working memory', 'Çalışma belleği'),
      how: T('Digits appear one by one. Keep the first, then every digit higher than the one just before it. Type the kept digits in order. 8 questions, longer each time.', 'Rakamlar tek tek görünür. İlkini, sonra da bir öncekinden büyük olan her rakamı tutun. Tuttuklarınızı sırasıyla yazın. 8 soru, her seferinde daha uzun.') },
    { id: 'multi', run: multi, name: T('Multitasking cockpit', 'Çoklu görev kokpiti'), skill: T('Multitasking and coordination', 'Çoklu görev ve koordinasyon'),
      how: T('2 minutes. Hold heading (← →), altitude (↑ push = descend, ↓ pull = climb; the rate stays until you cancel it) and speed (+ −) on the green targets. At the same time listen to the phonetic alphabet: press V right after 3 vowels in a row, C after 3 consonants.', '2 dakika. Baş (← →), irtifa (↑ it = alçal, ↓ çek = tırman; dikey hız siz sıfırlayana kadar sürer) ve hızı (+ −) yeşil hedeflerde tutun. Aynı anda fonetik alfabeyi dinleyin: art arda 3 sesliden hemen sonra V, 3 sessizden sonra C tuşuna basın.') },
    { id: 'orient', run: orient, name: T('Spatial orientation', 'Yön bulma'), skill: T('Spatial orientation', 'Uzamsal yönelim'),
      how: T('Memorise where you start and which way you face. Follow the moves in your head, then click where you end up. 10 questions.', 'Nereden ve hangi yöne bakarak başladığınızı aklınızda tutun. Hareketleri zihninizde takip edip vardığınız kareye tıklayın. 10 soru.') },
    { id: 'attention', run: attention, name: T('Sustained attention', 'Sürekli dikkat'), skill: T('Attention', 'Dikkat'),
      how: T('90 seconds. Mark every one of the two target symbols on the board, then move to the next board.', '90 saniye. Tablodaki iki hedef simgenin tümünü işaretleyip sonraki tabloya geçin.') }
  ];

  function start(g) {
    stop(); clear(); current = g;
    $('menu').hidden = true; $('play').hidden = false; $('title').textContent = g.name;
    add('p', {}, g.how);
    button(add('div', { 'class': 'row' }), T('Start', 'Başla'), function () { clear(); this.blur(); g.run(); $('play').scrollIntoView(); }, 'btn btn-p').focus();
  }
  function menu() {
    stop(); $('play').hidden = true; var m = $('menu'); m.hidden = false; m.textContent = '';
    GAMES.forEach(function (g) {
      var best = null; try { best = localStorage.getItem('pace-' + g.id); } catch (e) {}
      var card = m.appendChild(el('div', { 'class': 'card' }));
      card.appendChild(el('h2', {}, g.name));
      card.appendChild(el('div', { 'class': 'hint' }, g.skill + (best ? ' · ' + T('best ', 'en iyi ') + best + '%' : '')));
      button(card, T('Open', 'Aç'), function () { start(g); }, 'btn btn-p').setAttribute('data-track', 'pace-' + g.id);
    });
  }
  $('back').onclick = menu;
  menu();
})();

// Kalıcı ilerleme (localStorage)
(function (PG) {
  const U = PG.util;
  const KEY = 'pokergame.v1';
  const T = PG.T;
  const TITLES = [[1, T('Çaylak', 'Rookie')], [3, T('Masa Meraklısı', 'Table Enthusiast')], [5, T('Kart Okuyucu', 'Card Reader')], [8, T('Pot Hesapçısı', 'Pot Calculator')],
    [12, T('Pozisyon Ustası', 'Position Master')], [16, T('Masa Kurdu', 'Table Wolf')], [20, T('Köpekbalığı', 'Shark')], [25, T('Efsane', 'Legend')]];

  const defaults = () => ({
    version: 1, xp: 0, days: {},
    stats: { hands: 0, won: 0, vpipHands: 0, pfrHands: 0, net: 0, biggestPot: 0, showdowns: 0, showdownsWon: 0, decisions: 0, good: 0, rebuys: 0, sessions: 0 },
    drills: {}, lessons: {},
    settings: { coach: true, dailyHands: 15, name: T('Oyuncu', 'Player') },
  });

  function merge(base, over) {
    for (const k of Object.keys(over || {})) {
      if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object') merge(base[k], over[k]);
      else base[k] = over[k];
    }
    return base;
  }

  let state = defaults();
  function load() {
    try { const raw = localStorage.getItem(KEY); state = raw ? merge(defaults(), JSON.parse(raw)) : defaults(); }
    catch (e) { state = defaults(); }
    return state;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* depolama yoksa sessiz geç */ } }
  function reset() { state = defaults(); save(); }
  function importJSON(obj) { state = merge(defaults(), obj); save(); }

  function day(key = U.dayKey()) {
    if (!state.days[key]) state.days[key] = { tasks: {}, hands: 0, xp: 0, done: false };
    return state.days[key];
  }

  function levelInfo(xp = state.xp) {
    let lvl = 1, need = 100, acc = 0;
    while (xp >= acc + need) { acc += need; lvl++; need = Math.round(100 * Math.pow(lvl, 1.35)); }
    let title = TITLES[0][1];
    for (const [l, t] of TITLES) if (lvl >= l) title = t;
    return { level: lvl, into: xp - acc, need, title };
  }

  function addXP(n, reason) {
    if (!n) return;
    const before = levelInfo().level;
    state.xp += n; day().xp += n; save();
    const after = levelInfo().level;
    PG.ui && PG.ui.onXP && PG.ui.onXP(n, reason, after > before ? after : null);
  }

  function streak() {
    let d = new Date();
    if (!(state.days[U.dayKey(d)] || {}).done) d = U.addDays(d, -1);
    let n = 0;
    while ((state.days[U.dayKey(d)] || {}).done) { n++; d = U.addDays(d, -1); }
    return n;
  }
  function bestStreak() {
    const keys = Object.keys(state.days).filter(k => state.days[k].done).sort();
    let best = 0, cur = 0, prev = null;
    for (const k of keys) {
      const d = new Date(k + 'T12:00:00');
      cur = prev && Math.round((d - prev) / 86400000) === 1 ? cur + 1 : 1;
      best = Math.max(best, cur); prev = d;
    }
    return best;
  }

  PG.store = { load, save, reset, importJSON, day, levelInfo, addXP, streak, bestStreak, get state() { return state; } };
})(globalThis.PG = globalThis.PG || {});

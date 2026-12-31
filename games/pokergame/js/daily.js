// Günlük rutin: her gün 4 adımlık plan, seri ve XP
(function (PG) {
  const U = PG.util;
  const T = PG.T;
  const SKILLS = ['outs', 'potodds', 'preflop', 'equity', 'showdown'];

  function lessonFor(d, idx) {
    if (d.lessonId && PG.lessons.byId[d.lessonId]) return PG.lessons.byId[d.lessonId];
    const L = PG.lessons.list;
    const unread = L.filter(l => !PG.store.state.lessons[l.id]);
    const l = unread.length ? unread[0] : L[idx % L.length];
    d.lessonId = l.id; PG.store.save();
    return l;
  }

  function plan(date = new Date()) {
    const S = PG.store, d = S.day(U.dayKey(date)), idx = U.dayIndex(date);
    if (!d.skillId) { d.skillId = SKILLS[idx % SKILLS.length]; S.save(); }
    const skill = PG.drills.byId[d.skillId];
    const lesson = lessonFor(d, idx);
    const n = S.state.settings.dailyHands;
    return {
      day: d, skillId: d.skillId, lessonId: lesson.id,
      tasks: [
        { id: 'warmup', icon: '🔥', title: T('Isınma', 'Warm-up'), sub: T('El Adı — 10 soruluk hızlı tur', 'Name the Hand — quick 10-question round'), route: '#drill/handname' },
        { id: 'skill', icon: skill.icon, title: T('Günün Becerisi', 'Skill of the Day'), sub: `${skill.name} — ${skill.short}`, route: '#drill/' + skill.id },
        { id: 'table', icon: '♠', title: T('Masa Seansı', 'Table Session'), sub: T(`${n} el oyna`, `Play ${n} hands`) + ` (${Math.min(d.hands, n)}/${n})`, route: '#play', progress: Math.min(1, d.hands / n) },
        { id: 'lesson', icon: '📖', title: T('Akademi', 'Academy'), sub: lesson.title, route: '#lesson/' + lesson.id },
      ],
    };
  }

  function complete(taskId) {
    const p = plan(), d = p.day;
    if (d.tasks[taskId]) return;
    d.tasks[taskId] = true;
    PG.store.save();
    const t = p.tasks.find(x => x.id === taskId);
    PG.ui && PG.ui.toast && PG.ui.toast(PG.T(`✓ <b>${t.title}</b> tamamlandı`, `✓ <b>${t.title}</b> completed`), 'ok');
    if (!d.done && p.tasks.every(x => d.tasks[x.id])) {
      d.done = true; PG.store.save();
      PG.store.addXP(100, T('Günlük rutin', 'Daily routine'));
      PG.ui && PG.ui.celebrate && PG.ui.celebrate(PG.store.streak());
    }
  }

  const onDrillFinished = id => {
    if (id === 'handname') complete('warmup');
    if (id === plan().skillId) complete('skill');
  };
  const onHandPlayed = () => {
    const d = PG.store.day(); d.hands++; PG.store.save();
    if (d.hands >= PG.store.state.settings.dailyHands) complete('table');
  };
  const onLessonRead = id => { if (id === plan().lessonId) complete('lesson'); };

  PG.daily = { plan, complete, onDrillFinished, onHandPlayed, onLessonRead };
})(globalThis.PG = globalThis.PG || {});

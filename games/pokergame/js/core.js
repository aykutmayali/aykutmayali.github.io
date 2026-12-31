// Poker Atölyesi — çekirdek yardımcılar
(function (PG) {
  const U = {};
  U.rand = n => Math.floor(Math.random() * n);
  U.pick = a => a[Math.floor(Math.random() * a.length)];
  U.shuffle = a => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  U.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  U.sleep = ms => new Promise(r => setTimeout(r, ms));
  U.pad = n => String(n).padStart(2, '0');
  U.dayKey = (d = new Date()) => `${d.getFullYear()}-${U.pad(d.getMonth() + 1)}-${U.pad(d.getDate())}`;
  U.addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  U.dayIndex = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  U.pct = v => Math.round(v * 100) + '%';
  // ---- Dil / Language
  PG.lang = (() => {
    try { const v = localStorage.getItem('pokergame.lang'); if (v === 'tr' || v === 'en') return v; } catch (e) { /* yok */ }
    const nav = globalThis.navigator && globalThis.navigator.language;
    return nav && !/^tr/i.test(nav) ? 'en' : 'tr';
  })();
  // T('türkçe', 'english') — aktif dile göre metin seçer
  PG.T = (tr, en) => (PG.lang === 'en' ? en : tr);
  PG.setLang = l => {
    try { localStorage.setItem('pokergame.lang', l); } catch (e) { /* yok */ }
    if (globalThis.location) globalThis.location.reload();
  };
  U.fmt = n => Number(n).toLocaleString(PG.lang === 'en' ? 'en-US' : 'tr-TR');
  U.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  PG.util = U;
})(globalThis.PG = globalThis.PG || {});

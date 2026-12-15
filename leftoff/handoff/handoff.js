/* ChatGPT handoff prompt generator (LeftOff free tool).
   Everything runs in the browser: no network calls, no libraries.
   The draft is kept in localStorage only. The core functions are also
   exported for Node so they can be tested with `node`. */
(function (root) {
  'use strict';

  var FIELDS = ['title', 'goal', 'decisions', 'rejected', 'done', 'unknown', 'questions', 'permissions', 'next'];
  var LIST_FIELDS = { decisions: 1, rejected: 1, done: 1, unknown: 1, questions: 1, permissions: 1 };
  var TARGETS = { chatgpt: 'ChatGPT', claude: 'Claude', gemini: 'Gemini', other: '' };

  var CHECKPOINT = {
    en: [
      "I'm going to continue this work in a new chat. Before I do, write a checkpoint of where we are. Don't summarize the conversation; record the state of the work.",
      '',
      'Reply with one code block (```) and nothing else. Use these headings, in this order:',
      '',
      'GOAL: what we are trying to achieve, in one or two sentences.',
      'DECISIONS: decisions we made, each with the reason.',
      'REJECTED APPROACHES: approaches we tried or considered and dropped, each with why.',
      'DONE: finished steps. For each one, give the evidence and where it can be checked (a link, file, commit, output or message). A step with no evidence goes under OUTCOME UNKNOWN instead.',
      'OUTCOME UNKNOWN: steps that were started but whose result is not confirmed, for example an email that may or may not have been sent, a payment, a post or a deploy. Say how to check each one.',
      'OPEN QUESTIONS: questions that are still unanswered.',
      'PERMISSIONS AND CONSTRAINTS: what I allowed you to do, and the limits I set (budget, tone, tools, things not to touch). Quote my words where you can.',
      'NEXT ACTION: the single, exact next step.',
      '',
      'Rules: use only what is in this conversation. Don\'t invent evidence. Write "none" under an empty heading. Keep it short enough to paste into a new chat.'
    ].join('\n'),
    tr: [
      'Bu işe yeni bir sohbette devam edeceğim. Önce nerede kaldığımızı bir kontrol noktası olarak yaz. Sohbeti özetleme; işin durumunu kaydet.',
      '',
      'Yanıt olarak yalnızca tek bir kod bloğu (```) yaz, başka bir şey yazma. Şu başlıkları bu sırayla kullan:',
      '',
      'AMAÇ: Neyi başarmaya çalıştığımız, bir iki cümleyle.',
      'KARARLAR: Aldığımız kararlar, her biri gerekçesiyle.',
      'VAZGEÇİLENLER: Denediğimiz ya da düşünüp bıraktığımız yaklaşımlar, her biri nedeniyle.',
      'TAMAMLANANLAR: Bitmiş adımlar. Her biri için kanıtı ve nerede doğrulanabileceğini yaz (bağlantı, dosya, commit, çıktı ya da mesaj). Kanıtı olmayan adımı buraya değil, SONUCU BELİRSİZ başlığına yaz.',
      'SONUCU BELİRSİZ: Başlanmış ama sonucu doğrulanmamış adımlar; örneğin gönderilmiş olabilecek bir e-posta, bir ödeme, bir paylaşım ya da bir deploy. Her birinin nasıl kontrol edileceğini yaz.',
      'AÇIK SORULAR: Henüz yanıtlanmamış sorular.',
      'İZİNLER VE KISITLAR: Sana neleri yapma izni verdiğim ve koyduğum sınırlar (bütçe, üslup, araçlar, dokunulmayacak şeyler). Mümkünse kendi sözlerimi alıntıla.',
      'SONRAKİ ADIM: Atılacak tek ve net sonraki adım.',
      '',
      'Kurallar: Yalnızca bu sohbette geçenleri kullan. Kanıt uydurma. Boş kalan başlığa "yok" yaz. Yeni bir sohbete yapıştırılabilecek kadar kısa tut.'
    ].join('\n')
  };

  var T = {
    en: {
      heads: {
        goal: 'Goal', decisions: 'Decisions (and why)', rejected: 'Rejected approaches',
        done: 'Done (with evidence)', unknown: 'Outcome unknown (verify before redoing)',
        questions: 'Open questions', permissions: 'Permissions and constraints', next: 'Next action'
      },
      none: 'None recorded.',
      checkpoint: 'Checkpoint',
      intro: "I'm continuing a task that I started in an earlier chat. Below is a checkpoint of where the work stopped. Read all of it before you do anything.",
      where: function (claude) {
        return claude ? 'The checkpoint is inside the <checkpoint> tags.' : '';
      },
      how: 'How to continue:',
      r: {
        state: 'Treat the checkpoint as the current state of the work, not as background.',
        done: 'Don\'t redo anything under "Done". Its evidence is listed; if you doubt a step, check the evidence instead of repeating the step.',
        unknown: 'Before anything else, verify each step under "Outcome unknown". If you can\'t check one yourself, ask me. Never repeat an action that may already have happened, such as sending, posting, paying or deploying.',
        perms: 'Stay within "Permissions and constraints". If a step needs anything beyond them, ask me before you do it.',
        permsNone: 'No permissions were recorded. Ask me before you send, post, pay, delete or change anything outside this chat.',
        rejected: 'Don\'t bring back a rejected approach unless I ask for it.',
        questions: 'If an open question blocks the next action, ask me first.',
        startU: 'Start by replying with: the goal in one line, what you will verify first, and the next action. Then verify, and continue with the next action.',
        start: 'Start by replying with: the goal in one line and the next action. Then continue with the next action.'
      }
    },
    tr: {
      heads: {
        goal: 'Amaç', decisions: 'Kararlar (ve gerekçeleri)', rejected: 'Vazgeçilen yaklaşımlar',
        done: 'Tamamlananlar (kanıtlarıyla)', unknown: 'Sonucu belirsiz (yeniden yapmadan önce doğrula)',
        questions: 'Açık sorular', permissions: 'İzinler ve kısıtlar', next: 'Sonraki adım'
      },
      none: 'Kayıt yok.',
      checkpoint: 'Kontrol noktası',
      intro: 'Önceki bir sohbette başladığım bir işe burada devam ediyorum. Aşağıda işin nerede durduğunu gösteren bir kontrol noktası var. Bir şey yapmadan önce tamamını oku.',
      where: function (claude) {
        return claude ? 'Kontrol noktası <checkpoint> etiketlerinin içinde.' : '';
      },
      how: 'Nasıl devam edeceksin:',
      r: {
        state: 'Kontrol noktasını arka plan bilgisi olarak değil, işin güncel durumu olarak kabul et.',
        done: '"Tamamlananlar" altındaki hiçbir adımı yeniden yapma. Kanıtları yazılı; bir adımdan şüphelenirsen adımı tekrarlamak yerine kanıtını kontrol et.',
        unknown: 'Her şeyden önce "Sonucu belirsiz" altındaki her adımı doğrula. Kendin kontrol edemiyorsan bana sor. Zaten olmuş olabilecek bir işlemi (gönderme, paylaşma, ödeme, deploy) asla tekrarlama.',
        perms: '"İzinler ve kısıtlar" içinde kal. Bir adım bunların dışına çıkıyorsa yapmadan önce bana sor.',
        permsNone: 'Kayıtlı bir izin yok. Bu sohbetin dışında bir şey göndermeden, paylaşmadan, ödemeden, silmeden ya da değiştirmeden önce bana sor.',
        rejected: 'Ben istemedikçe vazgeçilen bir yaklaşıma geri dönme.',
        questions: 'Bir açık soru sonraki adımı engelliyorsa önce bana sor.',
        startU: 'İlk yanıtında şunları yaz: tek satırda amaç, önce neyi doğrulayacağın ve sonraki adım. Sonra doğrula ve sonraki adımla devam et.',
        start: 'İlk yanıtında şunları yaz: tek satırda amaç ve sonraki adım. Sonra sonraki adımla devam et.'
      }
    }
  };

  function clean(s) { return String(s == null ? '' : s).replace(/\r\n?/g, '\n').trim(); }
  function isNone(s) { return /^(none|n\/a|yok|-+)\.?$/i.test(clean(s)); }

  // One item per line becomes "- item"; existing bullets and numbers are normalized.
  function bullets(s) {
    var out = [];
    clean(s).split('\n').forEach(function (line) {
      var l = line.trim();
      if (!l) return;
      var m = l.match(/^(?:[-*•–]|\d+[.)])\s+(.*)$/);
      if (m) out.push('- ' + m[1]);
      else if (/^\s{2,}/.test(line) && out.length) out.push('  ' + l); // keep indented continuation lines
      else out.push('- ' + l);
    });
    return out.join('\n');
  }

  function section(key, value, L) {
    var v = clean(value);
    if (!v || isNone(v)) v = L.none;
    else if (LIST_FIELDS[key]) v = bullets(v);
    return '### ' + L.heads[key] + '\n' + v;
  }

  function buildHandoff(data, lang) {
    data = data || {};
    var L = T[lang === 'tr' ? 'tr' : 'en'];
    var target = TARGETS.hasOwnProperty(data.target) ? data.target : 'chatgpt';
    var claude = target === 'claude';
    var has = function (k) { var v = clean(data[k]); return v && !isNone(v); };

    var rules = [L.r.state];
    if (has('done')) rules.push(L.r.done);
    if (has('unknown')) rules.push(L.r.unknown);
    rules.push(has('permissions') ? L.r.perms : L.r.permsNone);
    if (has('rejected')) rules.push(L.r.rejected);
    if (has('questions')) rules.push(L.r.questions);
    rules.push(has('unknown') ? L.r.startU : L.r.start);

    var head = [L.intro];
    var where = L.where(claude);
    if (where) head.push(where);

    var title = clean(data.title).replace(/\s+/g, ' ');
    var body = ['## ' + L.checkpoint + (title ? ': ' + title : '')];
    ['goal', 'decisions', 'rejected', 'done', 'unknown', 'questions', 'permissions', 'next'].forEach(function (k) {
      body.push(section(k, data[k], L));
    });
    var cp = body.join('\n\n');
    if (claude) cp = '<checkpoint>\n' + cp + '\n</checkpoint>';

    return head.join(' ') + '\n\n' + L.how + '\n' +
      rules.map(function (r, i) { return (i + 1) + '. ' + r; }).join('\n') +
      '\n\n' + cp + '\n';
  }

  // Heading aliases (lower-case, Turkish letters folded to ASCII). Longest first.
  var ALIASES = [
    ['permissions', ['permissions and constraints', 'permissions & constraints', 'constraints and permissions', 'izinler ve kisitlar', 'izinler ve kisitlamalar', 'permissions', 'constraints', 'izinler', 'kisitlar']],
    ['unknown', ['outcome unknown', 'unknown outcome', 'steps with unknown outcome', 'unverified', 'sonucu belirsiz', 'belirsiz']],
    ['rejected', ['rejected approaches', 'rejected', 'dropped approaches', 'vazgecilen yaklasimlar', 'vazgecilenler', 'reddedilenler']],
    ['decisions', ['decisions made', 'decisions', 'kararlar', 'alinan kararlar']],
    ['done', ['steps done', 'done', 'completed', 'verified steps', 'tamamlananlar', 'tamamlanan adimlar', 'yapilanlar']],
    ['questions', ['open questions', 'questions', 'acik sorular', 'sorular']],
    ['next', ['next action', 'next step', 'exact next action', 'sonraki adim', 'siradaki adim']],
    ['goal', ['goal', 'objective', 'amac', 'hedef']],
    ['title', ['task', 'task name', 'gorev']]
  ];
  var FLAT = [];
  ALIASES.forEach(function (a) { a[1].forEach(function (n) { FLAT.push([n, a[0]]); }); });
  FLAT.sort(function (x, y) { return y[0].length - x[0].length; });

  function fold(s) {
    return s.replace(/[İI]/g, 'i').replace(/ı/g, 'i').toLowerCase()
      .replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c')
      .replace(/̇/g, '');
  }

  function matchHeading(line) {
    // Strip markdown decoration: "## ", "**", "1. ", "- " before a heading.
    var raw = line.replace(/^\s*(?:#{1,6}\s*|[-*]\s+|\d+[.)]\s+)?(?:\*\*|__)?/, '');
    var f = fold(raw);
    for (var i = 0; i < FLAT.length; i++) {
      var n = FLAT[i][0];
      if (f.indexOf(n) !== 0) continue;
      var rest = raw.slice(n.length).replace(/^\s*(?:\([^)]*\))?\s*(?:\*\*|__)?\s*/, '');
      if (rest === '' || rest[0] === ':') {
        return { key: FLAT[i][1], rest: rest.replace(/^:\s*(?:\*\*|__)?\s*/, '') };
      }
    }
    return null;
  }

  // Turn a checkpoint the chat wrote back into fields. Unknown text is ignored.
  function parseCheckpoint(text) {
    var out = {}, cur = null, found = 0;
    clean(text).split('\n').forEach(function (line) {
      if (/^\s*(```|~~~)/.test(line) || /^\s*<\/?checkpoint>\s*$/i.test(line)) return;
      var h = matchHeading(line);
      if (h) {
        cur = h.key; found++;
        out[cur] = out[cur] ? out[cur] + '\n' : '';
        if (h.rest) out[cur] += h.rest;
        return;
      }
      if (cur) out[cur] += (out[cur] ? '\n' : '') + line;
    });
    Object.keys(out).forEach(function (k) {
      out[k] = clean(out[k]);
      if (isNone(out[k])) out[k] = '';
    });
    out._found = found;
    return out;
  }

  var core = {
    FIELDS: FIELDS, TARGETS: TARGETS, CHECKPOINT: CHECKPOINT,
    checkpointPrompt: function (lang) { return CHECKPOINT[lang === 'tr' ? 'tr' : 'en']; },
    buildHandoff: buildHandoff, parseCheckpoint: parseCheckpoint
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  if (typeof document === 'undefined') return;

  /* ---------- browser UI ---------- */
  var KEY = 'leftoff-handoff-draft-v1';
  var UI = {
    en: {
      copied: 'Copied', copyFail: 'Copy failed. Select the text and copy it by hand.',
      cleared: 'Cleared.', confirmClear: 'Clear all fields and the saved draft in this browser?',
      filled: function (n) { return 'Filled ' + n + ' field' + (n === 1 ? '' : 's') + ' from the checkpoint. Check them before you copy.'; },
      noHeads: 'No checkpoint headings found. Paste the code block the chat wrote, with headings like GOAL: and NEXT ACTION:.',
      need: 'Add at least the goal and the next action.',
      ready: function (c) { return c + ' characters. Paste it as the first message of the new chat.'; },
      downloaded: 'Downloaded.',
      tips: {
        chatgpt: 'Tip: in a ChatGPT project you can also add the .md file to the project files, so new chats in it can read it.',
        claude: 'Tip: in a Claude project you can also add the .md file to the project knowledge.',
        gemini: 'Tip: you can also attach the downloaded .md file instead of pasting.',
        other: 'Tip: if the AI accepts files, you can attach the downloaded .md file instead of pasting.'
      }
    },
    tr: {
      copied: 'Kopyalandı', copyFail: 'Kopyalanamadı. Metni seçip elle kopyala.',
      cleared: 'Temizlendi.', confirmClear: 'Tüm alanlar ve bu tarayıcıdaki kayıtlı taslak silinsin mi?',
      filled: function (n) { return 'Kontrol noktasından ' + n + ' alan dolduruldu. Kopyalamadan önce kontrol et.'; },
      noHeads: 'Kontrol noktası başlığı bulunamadı. Sohbetin yazdığı kod bloğunu, AMAÇ: ve SONRAKİ ADIM: gibi başlıklarıyla yapıştır.',
      need: 'En azından amacı ve sonraki adımı yaz.',
      ready: function (c) { return c + ' karakter. Yeni sohbetin ilk mesajı olarak yapıştır.'; },
      downloaded: 'İndirildi.',
      tips: {
        chatgpt: 'İpucu: ChatGPT’de bir proje içindeysen .md dosyasını proje dosyalarına da ekleyebilirsin; projedeki yeni sohbetler onu okuyabilir.',
        claude: 'İpucu: Claude’da bir proje içindeysen .md dosyasını proje bilgisine de ekleyebilirsin.',
        gemini: 'İpucu: Yapıştırmak yerine indirdiğin .md dosyasını da ekleyebilirsin.',
        other: 'İpucu: Yapay zekâ dosya kabul ediyorsa yapıştırmak yerine indirdiğin .md dosyasını ekleyebilirsin.'
      }
    }
  };

  function $(id) { return document.getElementById(id); }
  function uiLang() { return document.documentElement.lang === 'tr' ? 'tr' : 'en'; }
  function S() { return UI[uiLang()]; }
  function promptLang() { var r = document.querySelector('input[name="plang"]:checked'); return r && r.value === 'tr' ? 'tr' : 'en'; }

  function readForm() {
    var d = {};
    FIELDS.forEach(function (k) { var el = $('f-' + k); d[k] = el ? el.value : ''; });
    d.target = $('f-target').value;
    d.plang = promptLang();
    return d;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(readForm())); } catch (e) {}
  }

  function load() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!d) return;
    FIELDS.forEach(function (k) { if ($('f-' + k) && typeof d[k] === 'string') $('f-' + k).value = d[k]; });
    if (d.target && TARGETS.hasOwnProperty(d.target)) $('f-target').value = d.target;
    if (d.plang === 'tr' || d.plang === 'en') {
      var r = document.querySelector('input[name="plang"][value="' + d.plang + '"]');
      if (r) r.checked = true;
    }
  }

  function status(id, msg) { var el = $(id); if (el) el.textContent = msg || ''; }

  function render() {
    var d = readForm();
    var lang = d.plang;
    $('checkpoint-prompt').textContent = core.checkpointPrompt(lang);
    $('handoff-out').textContent = buildHandoff(d, lang);
    $('target-tip').textContent = S().tips[d.target] || '';
    var ok = clean(d.goal) && clean(d.next);
    status('out-status', ok ? S().ready($('handoff-out').textContent.length) : S().need);
  }

  function applyPlaceholders() {
    var l = uiLang();
    document.querySelectorAll('[data-ph-en]').forEach(function (el) {
      el.setAttribute('placeholder', el.getAttribute('data-ph-' + l) || el.getAttribute('data-ph-en'));
    });
  }

  function label(btn) { return btn.getAttribute('data-' + uiLang()) || btn.textContent; }

  function flash(btn, msg) {
    var orig = label(btn);
    btn.textContent = msg;
    clearTimeout(btn._t);
    btn._t = setTimeout(function () { btn.textContent = label(btn) || orig; }, 1600);
  }

  function copyText(text, btn, statusId) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      if (ok) flash(btn, S().copied); else status(statusId, S().copyFail);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { flash(btn, S().copied); }, fallback);
    } else fallback();
  }

  function download() {
    var d = readForm();
    var text = buildHandoff(d, d.plang);
    var slug = clean(d.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
    var name = 'handoff-' + (slug ? slug + '-' : '') + new Date().toISOString().slice(0, 10) + '.md';
    var url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
    var a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    status('out-status', S().downloaded);
  }

  function init() {
    load();
    applyPlaceholders();
    render();

    var timer;
    $('handoff-form').addEventListener('input', function (e) {
      if (e.target && e.target.id === 'f-paste') return;
      render(); clearTimeout(timer); timer = setTimeout(save, 300);
    });
    $('handoff-form').addEventListener('change', function () { render(); save(); });
    $('handoff-form').addEventListener('submit', function (e) { e.preventDefault(); });
    document.querySelectorAll('input[name="plang"]').forEach(function (r) {
      r.addEventListener('change', function () { render(); save(); });
    });

    $('copy-checkpoint').addEventListener('click', function () {
      copyText($('checkpoint-prompt').textContent, this, 'cp-status');
    });
    $('copy-handoff').addEventListener('click', function () {
      copyText($('handoff-out').textContent, this, 'out-status');
    });
    $('download-handoff').addEventListener('click', download);
    $('clear-handoff').addEventListener('click', function () {
      if (!window.confirm(S().confirmClear)) return;
      FIELDS.forEach(function (k) { $('f-' + k).value = ''; });
      $('f-paste').value = '';
      $('f-target').value = 'chatgpt';
      try { localStorage.removeItem(KEY); } catch (e) {}
      render();
      status('paste-status', '');
      status('out-status', S().cleared);
    });
    $('fill-from-paste').addEventListener('click', function () {
      var p = parseCheckpoint($('f-paste').value);
      var n = 0;
      FIELDS.forEach(function (k) {
        if (typeof p[k] === 'string' && p[k] !== '') { $('f-' + k).value = p[k]; n++; }
      });
      status('paste-status', p._found ? S().filled(n) : S().noHeads);
      render(); save();
    });

    // lang.js may swap the page language in place; keep placeholders and status text in step.
    new MutationObserver(function () { applyPlaceholders(); render(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(this);

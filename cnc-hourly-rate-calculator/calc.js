/* Machine Shop Hourly Rate Calculator — runs entirely in the browser.
   No libraries, no network calls. Inputs are kept in the URL hash (#calc=...)
   and in localStorage so a result can be bookmarked or shared.
   The pure maths (computeRates) is also exported for Node tests. */
(function (root) {
  'use strict';

  var MAX_MACHINES = 12;
  var STORE_KEY = 'cnc-hourly-rate-calculator:v1';
  var HASH_KEY = 'calc=';

  // Field order also defines the per-machine input grid.
  var FIELDS = [
    { k: 'p',   step: '1',     min: '0' },             // purchase price
    { k: 'r',   step: '1',     min: '0' },             // residual value
    { k: 'l',   step: '0.5',   min: '0' },             // life, years
    { k: 'h',   step: '1',     min: '0' },             // hours run per year
    { k: 'kw',  step: '0.1',   min: '0' },             // rated power kW
    { k: 'lf',  step: '1',     min: '0', max: '100' }, // load factor %
    { k: 'ep',  step: '0.001', min: '0' },             // energy price per kWh
    { k: 'mc',  step: '1',     min: '0' },             // maintenance + consumables / year
    { k: 'oc',  step: '0.01',  min: '0' },             // operator cost per hour
    { k: 'mpo', step: '0.1',   min: '0' }              // machines per operator
  ];
  var NUM_KEYS = FIELDS.map(function (f) { return f.k; });

  // Example values are placeholders (they reproduce the sample in the Excel version).
  var EXAMPLE_NAMES = {
    en: ['Example: VMC 3-axis', 'Example: CNC turn-mill'],
    tr: ['Örnek: 3 eksen dik işleme', 'Örnek: CNC torna-freze']
  };
  function exampleState(lang) {
    var names = EXAMPLE_NAMES[lang] || EXAMPLE_NAMES.en;
    return {
      cur: '$', oh: '30000', dh: '2000', mg: '30',
      m: [
        { n: names[0], p: '85000', r: '15000', l: '10', h: '2000', kw: '15', lf: '60', ep: '0.15', mc: '7000', oc: '30', mpo: '2', ex: 1 },
        { n: names[1], p: '135000', r: '20000', l: '10', h: '2000', kw: '20', lf: '60', ep: '0.15', mc: '9000', oc: '32', mpo: '2', ex: 1 }
      ]
    };
  }

  /* ---------- pure calculation ---------- */

  function num(v) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'string') { v = v.trim().replace(',', '.'); if (v === '') return null; }
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  function isBlankRow(m) {
    if (m.n && String(m.n).trim() !== '') return false;
    var keys = ['p', 'r', 'l', 'kw', 'lf', 'ep', 'mc', 'oc'];
    for (var i = 0; i < keys.length; i++) if (num(m[keys[i]]) !== null) return false;
    return true;
  }

  // shop: {oh, dh, mg}, machines: [{n,p,r,l,h,kw,lf,ep,mc,oc,mpo}]
  // Returns per-machine components (number or null when it cannot be computed).
  function computeRates(shop, machines) {
    var overhead = num(shop.oh); if (overhead === null) overhead = 0;
    var defHours = num(shop.dh);
    var margin = num(shop.mg); if (margin === null) margin = 0;

    var rows = machines.map(function (m) {
      var blank = isBlankRow(m);
      var hours = num(m.h);
      if (hours === null && defHours !== null) hours = defHours;
      var hoursOk = hours !== null && hours > 0;
      return { m: m, blank: blank, hours: hours, hoursOk: hoursOk };
    });

    var totalHours = 0;
    rows.forEach(function (r) { if (!r.blank && r.hoursOk) totalHours += r.hours; });
    var overheadPerHour = totalHours > 0 ? overhead / totalHours : (overhead === 0 ? 0 : null);

    var out = rows.map(function (r) {
      var m = r.m;
      if (r.blank) return { name: m.n || '', blank: true };
      var price = num(m.p) || 0, resid = num(m.r) || 0, life = num(m.l);
      var kw = num(m.kw) || 0, load = num(m.lf) || 0, eprice = num(m.ep) || 0;
      var maint = num(m.mc) || 0, opCost = num(m.oc) || 0;
      var mpo = num(m.mpo); if (mpo === null) mpo = 1;

      var dep;
      if (price - resid === 0) dep = 0;
      else dep = (r.hoursOk && life !== null && life > 0) ? (price - resid) / (life * r.hours) : null;
      var energy = kw * (load / 100) * eprice;
      var maintH = r.hoursOk ? maint / r.hours : (maint === 0 ? 0 : null);
      var operator = mpo > 0 ? opCost / mpo : (opCost === 0 ? 0 : null);
      var oh = r.hoursOk ? overheadPerHour : null;

      var parts = [dep, energy, maintH, operator, oh];
      var cost = parts.some(function (x) { return x === null; }) ? null
        : parts.reduce(function (a, b) { return a + b; }, 0);
      var sell = (cost !== null && margin < 100) ? cost / (1 - margin / 100) : null;

      return {
        name: m.n || '', blank: false, hours: r.hoursOk ? r.hours : null,
        dep: dep, energy: energy, maint: maintH, operator: operator, overhead: oh,
        cost: cost, sell: sell
      };
    });

    return { machines: out, totalHours: totalHours, overheadPerHour: overheadPerHour, margin: margin, marginOk: margin < 100 };
  }

  /* ---------- state encoding (hash + localStorage) ---------- */

  var NUM_RE = /^-?\d*[.,]?\d*(e[+-]?\d+)?$/i;
  function cleanNum(v) {
    if (v === null || v === undefined) return '';
    v = String(v).trim().slice(0, 20);
    return NUM_RE.test(v) ? v : '';
  }
  function sanitize(s) {
    if (!s || typeof s !== 'object') return null;
    var out = {
      cur: typeof s.cur === 'string' ? s.cur.slice(0, 8) : '$',
      oh: cleanNum(s.oh), dh: cleanNum(s.dh), mg: cleanNum(s.mg), m: []
    };
    var list = Array.isArray(s.m) ? s.m.slice(0, MAX_MACHINES) : [];
    list.forEach(function (m) {
      if (!m || typeof m !== 'object') return;
      var row = { n: typeof m.n === 'string' ? m.n.slice(0, 60) : '' };
      NUM_KEYS.forEach(function (k) { row[k] = cleanNum(m[k]); });
      if (m.ex) row.ex = 1;
      out.m.push(row);
    });
    if (!out.m.length) return null;
    return out;
  }
  function b64urlEncode(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function encodeState(s) { return b64urlEncode(JSON.stringify(s)); }
  function decodeState(str) {
    try { return sanitize(JSON.parse(b64urlDecode(str))); } catch (e) { return null; }
  }

  var api = { computeRates: computeRates, exampleState: exampleState, encodeState: encodeState,
              decodeState: decodeState, sanitize: sanitize, MAX_MACHINES: MAX_MACHINES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CncRateCalc = api;

  if (typeof document === 'undefined') return;

  /* ---------- UI ---------- */

  var T = {
    en: {
      machine: 'Machine', example: 'Example values', remove: 'Remove', removeAria: 'Remove machine',
      f_n: 'Machine name', f_p: 'Purchase price', f_r: 'Residual value', f_l: 'Life (years)',
      f_h: 'Hours run per year', f_kw: 'Rated power (kW)', f_lf: 'Average load (%)',
      f_ep: 'Energy price per kWh', f_mc: 'Maintenance + consumables per year',
      f_oc: 'Operator cost per hour', f_mpo: 'Machines per operator',
      h_mpo: 'One operator running two machines = 2.',
      h_h: 'Blank = the shop default.',
      c_machine: 'Machine', c_dep: 'Depreciation / h', c_energy: 'Energy / h', c_maint: 'Maint. + consum. / h',
      c_op: 'Operator / h', c_oh: 'Shop overhead / h', c_cost: 'Cost rate / h', c_sell: 'Sell rate / h',
      unnamed: 'Machine', added: 'Machine added.', removed: 'Machine removed.', reset: 'Example values restored.',
      copied: 'Results copied to the clipboard.', copyFail: 'Could not copy. Select the table and copy it by hand.',
      max: 'You can add up to 12 machines.',
      ohLine: 'Shop overhead per billable hour: {oh} ({total} ÷ {hours} billable hours a year across {n} machines).',
      ohNone: 'Enter hours run per year for at least one machine to spread the shop overhead.',
      marginBad: 'Target margin must be below 100% to work out a sell rate.',
      incomplete: 'A dash means a value is missing: check life (years), hours run per year and machines per operator.',
      cardCost: 'Cost rate', cardSell: 'Sell rate', perHour: '/ h', breakdown: 'Where the cost rate comes from',
      noMachines: 'Add a machine to see its rates.',
      txtTitle: 'Machine hour rates', txtMargin: 'Target margin', txtOverhead: 'Shop overhead per billable hour',
      txtLink: 'Open these inputs', txtNote: 'Made with the free Machine Shop Hourly Rate Calculator'
    },
    tr: {
      machine: 'Makine', example: 'Örnek değerler', remove: 'Kaldır', removeAria: 'Makineyi kaldır',
      f_n: 'Makine adı', f_p: 'Alış fiyatı', f_r: 'Kalıntı değer', f_l: 'Ömür (yıl)',
      f_h: 'Yıllık çalışma saati', f_kw: 'Anma gücü (kW)', f_lf: 'Ortalama yük (%)',
      f_ep: 'kWh başına enerji fiyatı', f_mc: 'Yıllık bakım + sarf',
      f_oc: 'Operatörün saatlik maliyeti', f_mpo: 'Operatör başına makine',
      h_mpo: 'Bir operatör iki makine çalıştırıyorsa 2.',
      h_h: 'Boş bırakılırsa atölye varsayılanı.',
      c_machine: 'Makine', c_dep: 'Amortisman / sa', c_energy: 'Enerji / sa', c_maint: 'Bakım + sarf / sa',
      c_op: 'Operatör / sa', c_oh: 'Genel gider / sa', c_cost: 'Maliyet ücreti / sa', c_sell: 'Satış ücreti / sa',
      unnamed: 'Makine', added: 'Makine eklendi.', removed: 'Makine kaldırıldı.', reset: 'Örnek değerlere dönüldü.',
      copied: 'Sonuçlar panoya kopyalandı.', copyFail: 'Kopyalanamadı. Tabloyu seçip elle kopyala.',
      max: 'En fazla 12 makine ekleyebilirsin.',
      ohLine: 'Faturalanabilir saat başına atölye genel gideri: {oh} ({total} ÷ {n} makinenin yılda toplam {hours} faturalanabilir saati).',
      ohNone: 'Genel gideri dağıtmak için en az bir makinenin yıllık çalışma saatini gir.',
      marginBad: 'Satış ücretini hesaplamak için hedef marj %100’ün altında olmalı.',
      incomplete: 'Tire, eksik bir değer olduğunu gösterir: ömür (yıl), yıllık çalışma saati ve operatör başına makineyi kontrol et.',
      cardCost: 'Maliyet ücreti', cardSell: 'Satış ücreti', perHour: '/ sa', breakdown: 'Maliyet ücretinin dağılımı',
      noMachines: 'Ücretleri görmek için bir makine ekle.',
      txtTitle: 'Makine saat ücretleri', txtMargin: 'Hedef marj', txtOverhead: 'Faturalanabilir saat başına genel gider',
      txtLink: 'Bu girdileri aç', txtNote: 'Ücretsiz Makine Atölyesi Saat Ücreti Hesaplayıcı ile hesaplandı'
    }
  };
  var PARTS = [
    { k: 'dep', c: 'c_dep', cls: 'seg-dep' }, { k: 'energy', c: 'c_energy', cls: 'seg-energy' },
    { k: 'maint', c: 'c_maint', cls: 'seg-maint' }, { k: 'operator', c: 'c_op', cls: 'seg-op' },
    { k: 'overhead', c: 'c_oh', cls: 'seg-oh' }
  ];

  var state, form, listEl, resultsEl, statusEl, addBtn, saveTimer;

  function lang() { return document.body.classList.contains('lang-tr') ? 'tr' : 'en'; }
  function t(key) { return (T[lang()] || T.en)[key] || T.en[key] || key; }
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (a) {
      if (attrs[a] === null || attrs[a] === undefined || attrs[a] === false) return;
      if (a === 'className') e.className = attrs[a]; else e.setAttribute(a, attrs[a]);
    });
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function nf() {
    return new Intl.NumberFormat(lang() === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function nf0() { return new Intl.NumberFormat(lang() === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: 0 }); }
  function cur() { return (state.cur || '').trim(); }
  function money(v, fmt) {
    if (v === null || v === undefined || !isFinite(v)) return '–';
    var s = (fmt || nf()).format(v), c = cur();
    if (!c) return s;
    return c.length === 1 ? (v < 0 ? '-' + c + s.replace('-', '') : c + s) : s + ' ' + c;
  }
  function displayName(m, i) {
    if (m.ex) {
      var j = EXAMPLE_NAMES.en.indexOf(m.n); if (j < 0) j = EXAMPLE_NAMES.tr.indexOf(m.n);
      if (j >= 0) return EXAMPLE_NAMES[lang()][j];
    }
    return (m.n && m.n.trim()) ? m.n.trim() : t('unnamed') + ' ' + (i + 1);
  }
  function announce(msg) { if (statusEl) { statusEl.textContent = ''; setTimeout(function () { statusEl.textContent = msg; }, 30); } }

  /* machine input cards */
  function renderMachines() {
    listEl.textContent = '';
    state.m.forEach(function (m, i) {
      var fs = el('fieldset', { className: 'mcard card', 'data-i': i });
      var lg = el('legend', { className: 'mlegend' });
      lg.appendChild(el('span', null, t('machine') + ' ' + (i + 1)));
      if (m.ex) lg.appendChild(el('span', { className: 'pill pill-soon' }, t('example')));
      fs.appendChild(lg);
      var grid = el('div', { className: 'fgrid' });
      var nameWrap = el('div', { className: 'fld fld-wide' });
      var nid = 'm' + i + '-n';
      nameWrap.appendChild(el('label', { 'for': nid }, t('f_n')));
      var nIn = el('input', { id: nid, type: 'text', maxlength: '60', autocomplete: 'off', 'data-k': 'n' });
      nIn.value = m.ex ? displayName(m, i) : (m.n || '');
      nameWrap.appendChild(nIn);
      grid.appendChild(nameWrap);
      FIELDS.forEach(function (f) {
        var id = 'm' + i + '-' + f.k, wrap = el('div', { className: 'fld' });
        var label = t('f_' + f.k);
        if (['p', 'r', 'ep', 'mc', 'oc'].indexOf(f.k) >= 0 && cur()) label += ' (' + cur() + ')';
        wrap.appendChild(el('label', { 'for': id }, label));
        var hint = f.k === 'mpo' ? t('h_mpo') : (f.k === 'h' ? t('h_h') : null);
        var inp = el('input', { id: id, type: 'number', inputmode: 'decimal', step: f.step, min: f.min, max: f.max || null,
          'data-k': f.k, 'aria-describedby': hint ? id + '-hint' : null });
        inp.value = m[f.k] || '';
        if (f.k === 'h') inp.placeholder = state.dh || '';
        if (f.k === 'mpo') inp.placeholder = '1';
        wrap.appendChild(inp);
        if (hint) wrap.appendChild(el('span', { id: id + '-hint', className: 'hint' }, hint));
        grid.appendChild(wrap);
      });
      fs.appendChild(grid);
      var rm = el('button', { type: 'button', className: 'btn btn-s btn-sm', 'data-remove': i,
        'aria-label': t('removeAria') + ' ' + (i + 1) }, t('remove'));
      if (state.m.length <= 1) rm.disabled = true;
      fs.appendChild(rm);
      listEl.appendChild(fs);
    });
    addBtn.disabled = state.m.length >= MAX_MACHINES;
  }

  /* results */
  function renderResults() {
    var res = computeRates(state, state.m);
    resultsEl.textContent = '';
    var shown = [];
    res.machines.forEach(function (r, i) { if (!r.blank) shown.push({ r: r, i: i }); });

    var p = el('p', { className: 'muted small' });
    if (res.overheadPerHour !== null && res.totalHours > 0) {
      p.textContent = t('ohLine').replace('{oh}', money(res.overheadPerHour))
        .replace('{total}', money(Number(state.oh) || 0, nf0()))
        .replace('{hours}', nf0().format(res.totalHours)).replace('{n}', String(shown.length));
    } else if (shown.length) p.textContent = t('ohNone');
    if (p.textContent) resultsEl.appendChild(p);
    if (!res.marginOk) resultsEl.appendChild(el('p', { className: 'warn small' }, t('marginBad')));

    if (!shown.length) { resultsEl.appendChild(el('p', { className: 'muted' }, t('noMachines'))); return; }

    // result table
    var scroller = el('div', { className: 'tscroll', tabindex: '0', role: 'region', 'aria-label': t('txtTitle') });
    var table = el('table', { className: 'rtable' });
    var thead = el('thead'), hr = el('tr');
    ['c_machine', 'c_dep', 'c_energy', 'c_maint', 'c_op', 'c_oh', 'c_cost', 'c_sell'].forEach(function (c, ci) {
      hr.appendChild(el('th', { scope: 'col', className: ci >= 6 ? 'hl' : null }, t(c)));
    });
    thead.appendChild(hr); table.appendChild(thead);
    var tbody = el('tbody'), anyMissing = false;
    shown.forEach(function (o) {
      var r = o.r, tr = el('tr');
      tr.appendChild(el('th', { scope: 'row' }, displayName(state.m[o.i], o.i)));
      PARTS.forEach(function (pt) { if (r[pt.k] === null) anyMissing = true; tr.appendChild(el('td', null, money(r[pt.k]))); });
      tr.appendChild(el('td', { className: 'hl' }, money(r.cost)));
      tr.appendChild(el('td', { className: 'hl strong' }, money(r.sell)));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody); scroller.appendChild(table); resultsEl.appendChild(scroller);
    if (anyMissing) resultsEl.appendChild(el('p', { className: 'warn small' }, t('incomplete')));

    // per-machine breakdown
    resultsEl.appendChild(el('h3', { className: 'bhead' }, t('breakdown')));
    var legend = el('ul', { className: 'blegend small muted', 'aria-hidden': 'true' });
    PARTS.forEach(function (pt) { var li = el('li'); li.appendChild(el('span', { className: 'sw ' + pt.cls })); li.appendChild(document.createTextNode(t(pt.c))); legend.appendChild(li); });
    resultsEl.appendChild(legend);
    var grid = el('div', { className: 'bgrid' });
    shown.forEach(function (o) {
      var r = o.r, card = el('div', { className: 'card bcard' });
      card.appendChild(el('h4', null, displayName(state.m[o.i], o.i)));
      var nums = el('div', { className: 'bnums' });
      var a = el('div'); a.appendChild(el('span', { className: 'muted small' }, t('cardCost'))); a.appendChild(el('strong', null, money(r.cost) + ' ' + t('perHour')));
      var b = el('div'); b.appendChild(el('span', { className: 'muted small' }, t('cardSell'))); b.appendChild(el('strong', { className: 'sell' }, money(r.sell) + ' ' + t('perHour')));
      nums.appendChild(a); nums.appendChild(b); card.appendChild(nums);
      if (r.cost !== null && r.cost > 0) {
        var bar = el('div', { className: 'bar', 'aria-hidden': 'true' });
        var pos = PARTS.reduce(function (s, pt) { return s + Math.max(0, r[pt.k]); }, 0);
        PARTS.forEach(function (pt) {
          var v = Math.max(0, r[pt.k]); if (!v || !pos) return;
          var seg = el('span', { className: 'seg ' + pt.cls }); seg.style.width = (v / pos * 100).toFixed(2) + '%'; bar.appendChild(seg);
        });
        card.appendChild(bar);
      }
      var ul = el('ul', { className: 'blist small' });
      PARTS.forEach(function (pt) {
        var li = el('li'); li.appendChild(el('span', { className: 'sw ' + pt.cls }));
        li.appendChild(el('span', { className: 'bl' }, t(pt.c)));
        var share = (r.cost && r[pt.k] !== null) ? ' · ' + Math.round(r[pt.k] / r.cost * 100) + '%' : '';
        li.appendChild(el('span', { className: 'bv' }, money(r[pt.k]) + share));
        ul.appendChild(li);
      });
      card.appendChild(ul);
      grid.appendChild(card);
    });
    resultsEl.appendChild(grid);
  }

  function shareUrl() {
    return location.href.split('#')[0] + '#' + HASH_KEY + encodeState(state);
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { history.replaceState(null, '', '#' + HASH_KEY + encodeState(state)); } catch (e) {}
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
    }, 250);
  }
  function update() { renderResults(); save(); }

  function syncShopInputs() {
    ['cur', 'oh', 'dh', 'mg'].forEach(function (k) {
      var inp = document.getElementById('shop-' + k); if (inp) inp.value = state[k] || '';
    });
  }

  function plainText() {
    var res = computeRates(state, state.m), f = nf(), lines = [];
    lines.push(t('txtTitle'));
    lines.push(t('txtMargin') + ': ' + (state.mg || '0') + '%');
    if (res.overheadPerHour !== null) lines.push(t('txtOverhead') + ': ' + money(res.overheadPerHour, f));
    lines.push('');
    res.machines.forEach(function (r, i) {
      if (r.blank) return;
      lines.push(displayName(state.m[i], i));
      PARTS.forEach(function (pt) { lines.push('  ' + t(pt.c) + ': ' + money(r[pt.k], f)); });
      lines.push('  ' + t('c_cost') + ': ' + money(r.cost, f));
      lines.push('  ' + t('c_sell') + ': ' + money(r.sell, f));
      lines.push('');
    });
    lines.push(t('txtLink') + ': ' + shareUrl());
    lines.push(t('txtNote'));
    return lines.join('\n');
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    var ta = el('textarea', { readonly: 'readonly', 'aria-hidden': 'true' });
    ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-1000px';
    document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta); return ok;
  }

  function loadInitial() {
    var h = location.hash, idx = h.indexOf(HASH_KEY);
    if (idx >= 0) { var s = decodeState(h.slice(idx + HASH_KEY.length)); if (s) return s; }
    try { var raw = localStorage.getItem(STORE_KEY); if (raw) { var ls = sanitize(JSON.parse(raw)); if (ls) return ls; } } catch (e) {}
    return exampleState(lang());
  }

  function init() {
    form = document.getElementById('calc-form');
    listEl = document.getElementById('machines');
    resultsEl = document.getElementById('results');
    statusEl = document.getElementById('calc-status');
    addBtn = document.getElementById('add-machine');
    if (!form || !listEl || !resultsEl || !addBtn) return;

    state = loadInitial();
    syncShopInputs(); renderMachines(); renderResults(); save();

    form.addEventListener('submit', function (e) { e.preventDefault(); });
    form.addEventListener('input', function (e) {
      var tgt = e.target;
      if (tgt.id && tgt.id.indexOf('shop-') === 0) {
        var k = tgt.id.slice(5); state[k] = k === 'cur' ? tgt.value.slice(0, 8) : tgt.value;
        if (k === 'cur' || k === 'dh') { // labels / placeholders depend on these
          listEl.querySelectorAll('input[data-k="h"]').forEach(function (inp) { inp.placeholder = state.dh || ''; });
          if (k === 'cur') relabelMoney();
        }
        update(); return;
      }
      var fs = tgt.closest && tgt.closest('fieldset[data-i]');
      if (!fs || !tgt.getAttribute('data-k')) return;
      var i = Number(fs.getAttribute('data-i')), m = state.m[i]; if (!m) return;
      m[tgt.getAttribute('data-k')] = tgt.value;
      if (m.ex) { delete m.ex; var pill = fs.querySelector('.pill'); if (pill) pill.remove(); }
      update();
    });
    listEl.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-remove]'); if (!b) return;
      if (state.m.length <= 1) return;
      state.m.splice(Number(b.getAttribute('data-remove')), 1);
      renderMachines(); update(); announce(t('removed'));
      var last = listEl.querySelector('fieldset:last-child input'); if (last) last.focus();
    });
    addBtn.addEventListener('click', function () {
      if (state.m.length >= MAX_MACHINES) { announce(t('max')); return; }
      state.m.push({ n: '', p: '', r: '', l: '', h: '', kw: '', lf: '', ep: '', mc: '', oc: '', mpo: '' });
      renderMachines(); update(); announce(t('added'));
      var nameIn = document.getElementById('m' + (state.m.length - 1) + '-n'); if (nameIn) nameIn.focus();
    });
    document.getElementById('reset-calc').addEventListener('click', function () {
      state = exampleState(lang()); syncShopInputs(); renderMachines(); update(); announce(t('reset'));
    });
    document.getElementById('copy-calc').addEventListener('click', function () {
      copyText(plainText()).then(function (ok) { announce(ok ? t('copied') : t('copyFail')); });
    });
    var jump = document.querySelector('a[href="#calculator"]');
    if (jump) jump.addEventListener('click', function (e) {
      var target = document.getElementById('calculator'); if (!target) return;
      e.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      var first = document.getElementById('shop-oh'); if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 400);
    });
    window.addEventListener('hashchange', function () {
      var h = location.hash, idx = h.indexOf(HASH_KEY);
      if (idx < 0) { save(); return; }
      var s = decodeState(h.slice(idx + HASH_KEY.length));
      if (s && JSON.stringify(s) !== JSON.stringify(state)) { state = s; syncShopInputs(); renderMachines(); renderResults(); }
    });
    // lang.js swaps body.lang-en / lang-tr on pages without a twin; re-render when it does.
    new MutationObserver(function () { renderMachines(); renderResults(); })
      .observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
  function relabelMoney() {
    state.m.forEach(function (m, i) {
      ['p', 'r', 'ep', 'mc', 'oc'].forEach(function (k) {
        var lab = listEl.querySelector('label[for="m' + i + '-' + k + '"]');
        if (lab) lab.textContent = t('f_' + k) + (cur() ? ' (' + cur() + ')' : '');
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(typeof window !== 'undefined' ? window : this);

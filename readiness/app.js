// AI Shopping Readiness Score: front end. No framework, no tracking. MIT.
import CONFIG from './config.js';

const $ = (s, r = document) => r.querySelector(s);
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  return el;
};
const SVGNS = 'http://www.w3.org/2000/svg';
const sv = (tag, attrs = {}) => { const el = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); return el; };

let spec = null;
let token = null;
let widgetId = null;
let current = null; // { result, baseline, shared }
const KEY = (host) => 'ars:baseline:' + host;
const LIVE = !/REPLACE-WITH/.test(CONFIG.API_BASE + CONFIG.TURNSTILE_SITEKEY);

// ---------- encoding for share links (result lives in the #fragment, never sent to a server) ----------
const b64u = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function pack(obj) {
  const slim = { ...obj }; delete slim.fetches; delete slim.bots; delete slim.timings_ms;
  const data = new TextEncoder().encode(JSON.stringify(slim));
  if (typeof CompressionStream === 'undefined') return 'j' + b64u(data);
  const out = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  return 'z' + b64u(out);
}
async function unpack(s) {
  const bytes = unb64u(s.slice(1));
  if (bytes.length > 20000) throw new Error('too large');
  const text = s[0] === 'z' ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(bytes);
  return sanitizeResult(JSON.parse(text));
}
// A shared or loaded result is untrusted: keep only known fields with sane types.
function sanitizeResult(r) {
  if (!r || typeof r !== 'object' || !Array.isArray(r.checks)) throw new Error('not a result');
  const ids = new Set(spec.checks.map((c) => c.id));
  const STAT = ['pass', 'partial', 'fail', 'unverified', 'na'];
  const str = (v, n = 200) => String(v ?? '').slice(0, n);
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const checks = r.checks.filter((c) => c && ids.has(c.id)).map((c) => ({ id: c.id, status: STAT.includes(c.status) ? c.status : 'unverified', points: Math.max(0, Math.min(num(c.points), spec.checks.find((d) => d.id === c.id).max)), max: spec.checks.find((d) => d.id === c.id).max, evidence: str(c.evidence) }));
  return recompute({ spec_version: str(r.spec_version, 20), run_at: str(r.run_at, 40), host: str(r.host, 253).toLowerCase(), platform: str(r.platform, 20), products_checked: Math.min(3, num(r.products_checked)), checks, notes: Array.isArray(r.notes) ? r.notes.slice(0, 10).map((n) => str(n, 300)) : [] });
}
// Recompute score, layers and fixes from per-check data so a shared link cannot claim a score its checks don't support.
function recompute(r) {
  let earned = 0, available = 0;
  for (const c of r.checks) if (c.status !== 'unverified' && c.status !== 'na') { earned += c.points; available += c.max; }
  const coverage = available / 100;
  r.score = coverage >= spec.min_coverage && available > 0 ? Math.round((100 * earned) / available) : null;
  const band = r.score == null ? { id: 'incomplete', label: 'Incomplete' } : spec.bands.find((b) => r.score >= b.min);
  r.band = band.id; r.band_label = band.label; r.coverage = coverage; r.earned = earned; r.available = available;
  r.layers = spec.layers.map((l) => {
    const cs = r.checks.filter((c) => spec.checks.find((d) => d.id === c.id).layer === l.id && c.status !== 'unverified' && c.status !== 'na');
    return { id: l.id, points: cs.reduce((a, c) => a + c.points, 0), available: cs.reduce((a, c) => a + c.max, 0), max: l.max };
  });
  const fx = {};
  for (const c of r.checks) {
    if (c.status !== 'fail' && c.status !== 'partial') continue;
    const d = spec.checks.find((x) => x.id === c.id);
    const rec = c.max - c.points; if (rec < 0.5) continue;
    (fx[d.fix] ||= { fix: d.fix, checks: [], recoverable: 0 }).checks.push(c.id);
    fx[d.fix].recoverable += rec;
  }
  const sev = spec.severity_by_recoverable_points;
  r.fixes = Object.values(fx).sort((a, b) => b.recoverable - a.recoverable).map((f) => ({ ...f, recoverable: Math.round(f.recoverable * 10) / 10, severity: f.recoverable >= sev.high ? 'high' : f.recoverable >= sev.medium ? 'medium' : 'low' }));
  return r;
}

// ---------- baseline storage (opt-in) ----------
function getBaseline(host) { try { const s = localStorage.getItem(KEY(host)); return s ? sanitizeResult(JSON.parse(s)) : null; } catch { return null; } }
function saveBaseline(r) { const slim = { ...r }; delete slim.fetches; delete slim.bots; localStorage.setItem(KEY(r.host), JSON.stringify(slim)); }

// ---------- rendering ----------
const fmtDate = (iso) => { try { return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return iso; } };
const shortDate = (iso) => { try { return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); } catch { return ''; } };
const pts = (n) => (Math.round(n * 10) / 10).toString();
const productLink = (id, checkIds) => {
  const p = spec.products[id];
  const u = new URL(p.url);
  for (const kv of spec.utm.split('&')) { const [k, v] = kv.split('='); u.searchParams.set(k, v); }
  u.searchParams.set('utm_content', checkIds.join('-'));
  return h('a', { href: u.toString(), target: '_blank', rel: 'noopener' }, p.name + (p.price ? ` (${p.price})` : ''));
};

function ring(score) {
  const r = 78, c = 2 * Math.PI * r;
  const s = sv('svg', { class: 'rt-ring', width: '190', height: '190', viewBox: '0 0 190 190', role: 'img', 'aria-label': score == null ? 'No score' : `Score ${score} out of 100` });
  s.append(sv('circle', { class: 'bg', cx: '95', cy: '95', r, fill: 'none', 'stroke-width': '14' }));
  const fg = sv('circle', { class: 'fg', cx: '95', cy: '95', r, fill: 'none', 'stroke-width': '14', 'stroke-linecap': 'round', transform: 'rotate(-90 95 95)', 'stroke-dasharray': String(c), 'stroke-dashoffset': String(c * (1 - (score ?? 0) / 100)) });
  s.append(fg);
  const t1 = sv('text', { x: '95', y: '100', 'text-anchor': 'middle', class: 'rt-num' }); t1.textContent = score == null ? '—' : String(score);
  const t2 = sv('text', { x: '95', y: '128', 'text-anchor': 'middle', class: 'rt-of' }); t2.textContent = 'out of 100';
  s.append(t1, t2);
  return s;
}

function compare(before, after) {
  if (!before || !after || before.host !== after.host) return null;
  if (String(before.spec_version).split('.')[0] !== String(after.spec_version).split('.')[0]) return { rulesChanged: true };
  if (new Date(before.run_at) >= new Date(after.run_at)) return null;
  const changes = [];
  for (const c of after.checks) {
    const b = before.checks.find((x) => x.id === c.id);
    if (!b) continue;
    const d = Math.round((c.points - b.points) * 10) / 10;
    if (b.status !== c.status || Math.abs(d) >= 0.5) changes.push({ id: c.id, from: b.status, to: c.status, d });
  }
  changes.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  return { before, after, delta: before.score != null && after.score != null ? after.score - before.score : null, changes };
}

function render() {
  const { result: r, baseline, shared } = current;
  const box = $('#rt-result');
  box.hidden = false;
  box.replaceChildren();
  if (shared) box.append(h('div', { class: 'rt-banner' }, 'Snapshot from a shared link. Anyone can edit a link, so this is not verified. ', h('a', { href: '#', onclick: (e) => { e.preventDefault(); $('#rt-store').value = r.host; $('#rt-store').focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); } }, 'Run it yourself'), '.'));
  box.append(h('div', { class: 'rt-head' },
    h('div', {}, h('p', { class: 'kicker' }, 'Result · spec ' + r.spec_version), h('h2', {}, 'AI Shopping Readiness Score')),
    h('p', { class: 'muted small' }, [r.host, r.platform === 'woocommerce' ? 'WooCommerce' : r.platform === 'shopify' ? 'Shopify' : 'Other platform', 'checked ' + fmtDate(r.run_at), `${r.products_checked} product page${r.products_checked === 1 ? '' : 's'}`].join(' · '))));

  const cmp = compare(baseline, r);
  const side = h('div', { class: 'rt-side' });
  const scoreCard = h('div', { class: 'card rt-score' }, ring(r.score), h('span', { class: 'rt-band b-' + r.band }, r.band_label),
    h('p', { class: 'small muted' }, `Coverage ${Math.round(r.coverage * 100)}%` + (r.checks.some((c) => c.status === 'unverified') ? ` · ${r.checks.filter((c) => c.status === 'unverified').length} not verified` : '')));
  if (cmp && cmp.rulesChanged) scoreCard.append(h('div', { class: 'rt-ba' }, h('div', { class: 'lbl' }, 'Before → after'), h('p', { class: 'small' }, 'The scoring rules changed since your saved result, so the totals are not comparable.')));
  else if (cmp) {
    const ba = h('div', { class: 'rt-ba', id: 'rt-ba' }, h('div', { class: 'lbl' }, 'Before → after'),
      h('div', { class: 'row2' }, h('span', { class: 'old' }, cmp.before.score ?? '—'), h('span', { class: 'muted small' }, shortDate(cmp.before.run_at)), h('span', { 'aria-hidden': 'true' }, '→'), h('span', { class: 'new' }, r.score ?? '—'),
        cmp.delta != null ? h('span', { class: 'rt-delta' + (cmp.delta < 0 ? ' neg' : '') }, (cmp.delta >= 0 ? '+' : '') + cmp.delta + ' points') : null));
    if (cmp.changes.length) ba.append(h('ul', {}, cmp.changes.slice(0, 6).map((c) => h('li', {}, `${c.id} ${spec.checks.find((d) => d.id === c.id).name}: ${c.from} → ${c.to} (${c.d >= 0 ? '+' : ''}${pts(c.d)})`))));
    else ba.append(h('p', { class: 'small muted' }, 'No check changed.'));
    scoreCard.append(ba);
  }
  const hasSaved = !!getBaseline(r.host);
  const shareBox = h('input', { class: 'rt-sharebox', readonly: true, hidden: true, 'aria-label': 'Share link' });
  scoreCard.append(h('div', { class: 'rt-actions' },
    h('button', { type: 'button', onclick: async () => { const url = new URL(location.href); url.hash = 'r=' + (await pack(r)) + (cmp && cmp.before ? '&b=' + (await pack(cmp.before)) : ''); shareBox.hidden = false; shareBox.value = url.toString(); shareBox.select(); try { await navigator.clipboard.writeText(url.toString()); status('Link copied. The result is inside the link; nothing is stored on our side.'); } catch { status('Copy the link below.'); } } }, 'Share link'),
    h('button', { type: 'button', onclick: () => download(r, cmp && cmp.before) }, 'Download JSON'),
    shared ? null : h('button', { type: 'button', id: 'rt-save', onclick: (e) => { saveBaseline(r); e.target.textContent = 'Saved as baseline'; status('Saved in this browser only. Run the check again after your fixes to see the before and after.'); } }, hasSaved && !cmp ? 'Replace baseline' : cmp ? 'Save as new baseline' : 'Save as baseline')),
    shareBox, h('p', { class: 'fine' }, 'Nothing is stored on our servers.'));
  side.append(scoreCard);
  side.append(h('div', { class: 'card' }, r.layers.map((l) => {
    const name = spec.layers.find((x) => x.id === l.id).name;
    const ratio = l.available ? l.points / l.available : 0;
    const bar = h('i', { class: ratio >= 0.75 ? '' : ratio >= 0.4 ? 'mid' : 'low' });
    bar.style.width = (l.available ? Math.max(3, ratio * 100) : 0) + '%';
    return h('div', { class: 'rt-layer' }, h('div', { class: 't' }, h('span', {}, `${l.id} · ${name}`), h('span', {}, l.available ? `${pts(l.points)}/${l.available}` + (l.available < l.max ? ` (of ${l.max})` : '') : 'not verified')), h('div', { class: 'rt-bar' }, bar));
  })));

  const main = h('div', { class: 'rt-fixes' });
  if (r.band === 'incomplete' && r.score == null) main.append(h('div', { class: 'rt-muted-box' }, h('strong', {}, r.band_label + '. '), 'We could not read enough of this store to give a fair score. See "Not verified" below for why. Nothing here counts against you.'));
  if (r.fixes.length) {
    main.append(h('h3', {}, 'Fix list ', h('span', { class: 'muted small' }, 'sorted by points you can recover')));
    const shownProducts = new Set();
    for (const f of r.fixes) {
      const fx = spec.fixes[f.fix];
      const ev = f.checks.map((id) => r.checks.find((c) => c.id === id)).filter(Boolean);
      const [primary, secondary] = fx.products;
      const canShow = (id) => shownProducts.has(id) || shownProducts.size < 3;
      const links = [];
      if (canShow(primary)) { shownProducts.add(primary); links.push(productLink(primary, f.checks)); }
      if (secondary && canShow(secondary) && shownProducts.has(secondary)) links.push(' · ', productLink(secondary, f.checks));
      main.append(h('div', { class: 'rt-fix ' + f.severity },
        h('div', { class: 'top' }, h('span', { class: 'rt-sev' }, f.severity.toUpperCase()), h('span', { class: 'ttl' }, fx.title), h('span', { class: 'pts' }, '+' + pts(f.recoverable) + ' pts')),
        h('p', {}, 'Seen: ' + ev.map((c) => `${c.evidence} (${c.id})`).join(' · ')),
        h('p', {}, fx.how),
        links.length ? h('p', { class: 'with' }, 'Fix with: ', ...links) : null));
    }
  } else if (r.score != null) {
    main.append(h('div', { class: 'rt-muted-box' }, h('span', { class: 'rt-good' }, 'Nothing major to fix. '), 'Every scored check passed. If you want a second opinion on your listing text, the ', productLink('teaser', ['ok']), ' is free.'));
  }
  const unv = r.checks.filter((c) => c.status === 'unverified');
  if (unv.length) main.append(h('div', { class: 'rt-muted-box' }, h('strong', {}, 'Not verified: '), 'left out of the score, not counted against you.', h('ul', {}, unv.map((c) => h('li', {}, `${c.id} ${spec.checks.find((d) => d.id === c.id).name}: ${c.evidence}`)))));
  const passed = r.checks.filter((c) => c.status === 'pass');
  if (passed.length) main.append(h('details', { class: 'rt-det' }, h('summary', {}, `Passed (${passed.length} checks)`), h('ul', {}, passed.map((c) => h('li', {}, `${c.id} ${spec.checks.find((d) => d.id === c.id).name}: ${c.evidence}`)))));
  if (current.bots && current.bots.length) {
    main.append(h('details', { class: 'rt-det' }, h('summary', {}, 'AI agents in your robots.txt'),
      h('table', { class: 'rt-table' }, h('tr', {}, h('th', {}, 'Agent'), h('th', {}, 'Role'), h('th', {}, 'Homepage'), h('th', {}, 'Product pages')),
        current.bots.map((b) => h('tr', {}, h('td', {}, b.token), h('td', {}, b.role === 'user' ? 'user-initiated' : b.role + (b.role === 'training' ? ' (not scored)' : '')), h('td', {}, b.home ? 'allowed' : 'blocked'), h('td', {}, b.products.length ? b.products.every(Boolean) ? 'allowed' : 'blocked on some' : '—'))))));
  }
  if (r.notes && r.notes.length) main.append(h('details', { class: 'rt-det', open: true }, h('summary', {}, 'Notes'), h('ul', {}, r.notes.map((n) => h('li', {}, n)))));
  main.append(h('p', { class: 'rt-disc' }, 'Scores only what is publicly visible on the pages you entered, right now. It does not predict whether any AI assistant will show, rank or recommend your store. Fixes made in a spreadsheet or CSV only count once your live store shows them, so re-run after you publish. ', h('a', { href: 'method.html' }, 'Method and weights'), ' · ', h('a', { href: 'terms.html' }, 'Terms & privacy')));
  if (r.score !== 100 && r.fixes.length > 0) {
    main.append(h('div', { class: 'rt-kit-cta' },
      h('p', {}, 'Fix these gaps with the AI Shopping Readiness Kit'),
      h('a', { href: '../ai-shopping-kit/' }, 'See the kit — from $19')));
  }
  box.append(h('div', { class: 'rt-grid' }, side, main));
  // Free Quick Check: one-click PDF download hosted on this site (no Gumroad $0 checkout).
  box.append(h('div', { class: 'rt-qc-cta', id: 'rt-quick-check' },
    h('div', { class: 'rt-qc-text' },
      h('p', { class: 'rt-qc-title' }, 'Check your listing text too'),
      h('p', { class: 'small muted' }, 'The free AI Shopping Quick Check is a 2-page, 12-point checklist for titles, attributes, variants, shipping and return details. No email, no checkout.')),
    h('div', { class: 'rt-qc-actions' },
      h('a', { class: 'rt-qc-btn', href: 'downloads/ai-shopping-readiness-quick-check.pdf', download: 'AI-Shopping-Readiness-Quick-Check-FREE.pdf', type: 'application/pdf' }, 'Get the free Quick Check (PDF)'),
      h('p', { class: 'fine' }, 'Want the full step-by-step fixes? ', h('a', { href: '../ai-shopping-kit/' }, 'AI Shopping Readiness Kit'), ' · ', h('a', { href: 'https://aykutmayali.gumroad.com/l/ai-shopping-quick-check', target: '_blank', rel: 'noopener' }, 'Quick Check on Gumroad')))));
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function download(r, before) {
  const slim = { ...r }; delete slim.fetches;
  const blob = new Blob([JSON.stringify({ tool: 'ai-shopping-readiness', result: slim, baseline: before || null }, null, 2)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `readiness-${r.host}-${r.run_at.slice(0, 10)}.json` });
  document.body.append(a); a.click(); a.remove();
}
const status = (msg, err) => { const s = $('#rt-status'); s.textContent = msg; s.className = 'small ' + (err ? 'rt-err' : 'muted'); };

const ERR = {
  rate_limited: 'Too many checks in the last minute. Please wait a minute and try again.',
  turnstile_failed: 'The bot check failed. Please try again.', turnstile_missing: 'Please complete the bot check first.',
  product_not_same_site: 'Product URLs must be on the same site as the store URL.', too_many_products: 'Up to three product URLs.',
  store_invalid_url: 'That store URL does not look right.', store_ip_not_allowed: 'Please use the store’s domain name, not an IP address.', store_host_not_public: 'That address is not a public website.',
  store_port_not_allowed: 'Only standard https addresses can be checked.', store_scheme_not_allowed: 'Only http or https addresses can be checked.',
};

async function onSubmit(e) {
  e.preventDefault();
  if (!LIVE) return status('The checker is not live yet.', true);
  const store = $('#rt-store').value.trim();
  const products = ['#rt-p1', '#rt-p2', '#rt-p3'].map((s) => $(s).value.trim()).filter(Boolean);
  if (!store) return status('Enter your store URL.', true);
  if (!$('#rt-own').checked) return status('Please confirm you own the store or have permission to check it.', true);
  if (!token) return status('Please complete the bot check first.', true);
  const btn = $('#rt-go');
  btn.disabled = true;
  const steps = ['Reading robots.txt…', 'Reading your homepage…', 'Reading product pages…', 'Scoring…'];
  let i = 0; status(steps[0]);
  const tick = setInterval(() => { i = Math.min(i + 1, steps.length - 1); status(steps[i]); }, 1500);
  try {
    const res = await fetch(CONFIG.API_BASE.replace(/\/$/, '') + '/v1/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ store_url: store, product_urls: products, turnstile_token: token }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(ERR[data.error] || (String(data.error || '').startsWith('product_') ? 'One of the product URLs does not look right.' : 'The check could not run (' + (data.error || res.status) + ').'));
    const result = data;
    const bots = result.bots;
    const baseline = getBaseline(result.host);
    current = { result: recompute(sanitizeResult(result)), baseline, shared: false, bots };
    history.replaceState(null, '', location.pathname);
    status(baseline ? 'Done. Compared with your saved baseline.' : 'Done. Save it as your baseline to compare after your fixes.');
    render();
  } catch (err) {
    status(err.message || 'The check could not run.', true);
  } finally {
    clearInterval(tick); btn.disabled = false; token = null;
    if (window.turnstile && widgetId != null) window.turnstile.reset(widgetId);
  }
}

async function fromFragment() {
  const hp = new URLSearchParams(location.hash.slice(1));
  if (!hp.get('r')) return;
  try {
    const result = await unpack(hp.get('r'));
    const baseline = hp.get('b') ? await unpack(hp.get('b')) : getBaseline(result.host);
    current = { result, baseline, shared: true, bots: null };
    render();
  } catch { status('That share link could not be read.', true); }
}

function initTurnstile() {
  if (!LIVE) { $('#rt-turnstile').append(h('p', { class: 'small muted' }, 'Not live yet: the checker has not been deployed.')); return; }
  const go = () => { widgetId = window.turnstile.render('#rt-turnstile', { sitekey: CONFIG.TURNSTILE_SITEKEY, theme: 'dark', callback: (t) => { token = t; }, 'expired-callback': () => { token = null; }, 'error-callback': () => { token = null; status('The bot check could not load. Refresh the page to try again.', true); } }); };
  if (window.turnstile) go(); else window.addEventListener('turnstile-ready', go, { once: true });
}

async function main() {
  spec = await (await fetch('./checks.json')).json();
  $('#rt-form').addEventListener('submit', onSubmit);
  $('#rt-load').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f || f.size > 200000) return;
    try {
      const j = JSON.parse(await f.text());
      const loaded = sanitizeResult(j.result || j);
      if (current && current.result.host === loaded.host && new Date(loaded.run_at) < new Date(current.result.run_at)) { current.baseline = loaded; render(); status('Loaded as the "before" for ' + loaded.host + '.'); }
      else { saveBaseline(loaded); status('Loaded and saved as the baseline for ' + loaded.host + '. Run a new check on that store to compare.'); }
    } catch { status('That file is not a saved result.', true); }
    e.target.value = '';
  });
  $('#rt-clear').addEventListener('click', () => { Object.keys(localStorage).filter((k) => k.startsWith('ars:baseline:')).forEach((k) => localStorage.removeItem(k)); status('Saved baselines cleared from this browser.'); });
  initTurnstile();
  await fromFragment();
}
main();

// @ts-nocheck
/* Financial Derivatives delta hedging tables: four-period dynamic hedging tables for short and long calls and puts
   and a short call-and-put book, in practice and cycle mode. Ported from the standalone HTML app; the scenario
   generator and grading are kept as they were, `mount` renders the app into a shadow root in the site's design
   (see ./hedging-style.ts). When the table is wider than the page it opens in a full-screen lightbox. Numbers follow
   the decimal separator chosen under Settings → Display; progress stays in this browser (localStorage). */
import { EXTRA_CSS } from '../../../lib/extra';
import { numPrefs } from '../../../lib/numfmt';
import { CSS } from './hedging-style';

/* ---------- core helpers (as ported) ---------- */
export function parseNum(raw) {
  let s = String(raw || '').trim().replace(/[−–]/g, '-').replace(/[€%\s  ']|thousand|days|years|shares|x$/gi, '');
  if (!s) return NaN;
  let neg = false; const m = s.match(/^\((.*)\)$/); if (m) { neg = true; s = m[1]; }
  const nc = (s.match(/,/g) || []).length, nd = (s.match(/\./g) || []).length;
  if (nc && nd) { if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, ''); }
  else if (nc) s = nc === 1 ? s.replace(',', '.') : s.replace(/,/g, '');
  else if (nd > 1) s = s.replace(/\./g, '');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  const x = parseFloat(s); return neg ? -Math.abs(x) : x;
}
export function isOk(ans, unit, x) {
  if (!isFinite(x)) return false;
  const TOL = 0.02; const tol = Math.max(TOL * Math.abs(ans), unit === 'pct' ? 0.05 : 0.011);
  const hit = y => Math.abs(y - ans) <= tol;
  if (hit(x)) return true;
  if (unit === 'pct' && Math.abs(x) <= 1.5 && hit(x * 100)) return true;
  return false;
}
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const r2 = x => Math.round(x * 100) / 100;
/** Decimal comma if the user chose it (Settings → Display). */
const comma = () => numPrefs().sep === 'comma';
const dec = s => (comma() ? String(s).replace(/(\d)\.(\d)/g, '$1,$2') : String(s));
function fmt(x, d) {
  if (d === undefined) d = 2;
  if (Math.abs(x) < 0.5 * Math.pow(10, -d)) x = 0;
  const s = Math.abs(x).toFixed(d).split('.');
  s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (x < 0 ? '−' : '') + s.join(comma() ? ',' : '.');
}
function fmtS(x) { return Number.isInteger(x) ? fmt(x, 0) : fmt(x, x * 2 === Math.round(x * 2) ? 1 : 2); }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function Ncdf(x) {
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const s = x < 0 ? -1 : 1, z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + p * z);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-z * z);
  return 0.5 * (1 + s * y);
}
function bs(S, X, r, sig, tau) {
  if (tau <= 1e-9) return { c: Math.max(S - X, 0), p: Math.max(X - S, 0), dc: S > X ? 1 : 0, dp: S < X ? -1 : 0 };
  const sq = sig * Math.sqrt(tau), d1 = (Math.log(S / X) + (r + sig * sig / 2) * tau) / sq, d2 = d1 - sq;
  const c = S * Ncdf(d1) - X * Math.exp(-r * tau) * Ncdf(d2);
  return { c, p: c - S + X * Math.exp(-r * tau), dc: Ncdf(d1), dp: Ncdf(d1) - 1 };
}

/* ---------- task types ---------- */
export const TYPES = {
  'tab.sput': { name: 'Short put', legs: [{ kind: 'p', sign: -1 }] },
  'tab.scall': { name: 'Short call', legs: [{ kind: 'c', sign: -1 }] },
  'tab.lput': { name: 'Long put', legs: [{ kind: 'p', sign: 1 }] },
  'tab.lcall': { name: 'Long call', legs: [{ kind: 'c', sign: 1 }] },
  'tab.mixed': { name: 'Short calls and puts', legs: [{ kind: 'c', sign: -1 }, { kind: 'p', sign: -1 }] }
};
const FIRMS = ['Novaris', 'Helvetia Pharma', 'Lusotel', 'Iberdrax', 'Nordvik Energy', 'Banco Atlântico', 'Sintra Motors', 'Tejo Logistics', 'Alfama Foods', 'Douro Wines', 'Porto Telecom', 'Baltic Steel', 'Rhein Chemie', 'Danube Retail', 'Aegean Shipping', 'Vasco Airlines', 'Minho Textiles', 'Atlas Mining', 'Corvo Software', 'Estoril Hotels', 'Geo Corp', 'Algarve Resorts', 'Lisbon Robotics', 'Azores Fisheries'];
const SELLERS = ['A financial institution', 'The derivatives desk of Banco Meridiano', 'A market maker', 'The trading desk of Bank Ventura', 'An investment bank', 'Commercial Bank Oriente'];
const BUYERS = ['A hedge fund', 'An asset manager', 'The proprietary desk of Bank Ventura', 'A family office', 'An insurance company'];

/* scenario: legs = [{kind:'c'|'p', n (signed contracts)}], rows = 4 */
export function genScenario(legs, wantMat) {
  const ROWS = 4;
  for (let att = 0; att < 3000; att++) {
    const unit = Math.random() < 0.75 ? 'week' : 'month';
    const ppy = unit === 'week' ? 52 : 12;
    const S0 = ri(4, 24) * 5;
    const X = Math.max(5, Math.round(S0 * rnd(0.9, 1.1) / (S0 >= 40 ? 1 : 0.5)) * (S0 >= 40 ? 1 : 0.5));
    const sig = ri(4, 12) * 0.05;
    const r = ri(4, 14) * 0.005;
    const atMat = wantMat === undefined ? Math.random() < 0.5 : wantMat;
    const T = atMat ? ROWS - 1 : ri(ROWS, unit === 'week' ? 10 : 6);
    const iP = Math.round(r / ppy * 1e6) / 1e6;
    const mu = rnd(-0.1, 0.2), dt = 1 / ppy, step = S0 >= 40 ? 1 : 0.5;
    const S = [S0];
    for (let t = 1; t < ROWS; t++) {
      const v = S[t - 1] * Math.exp((mu - sig * sig / 2) * dt + sig * Math.sqrt(dt) * gauss());
      S.push(Math.max(step, Math.round(v / step) * step));
    }
    const m = Math.random() < 0.7 ? 100 : 1;
    const legsN = legs.map(l => ({ kind: l.kind, n: l.sign * (m === 100 ? ri(1, 25) : ri(2, 20) * 100) }));
    if (legsN.length === 1 && m === 100 && Math.random() < 0.4) legsN[0].n = legs[0].sign;
    const rows = []; let ok = true;
    for (let t = 0; t < ROWS; t++) {
      const tau = (T - t) / ppy;
      const o = bs(S[t], X, r, sig, tau);
      const mat = tau <= 1e-9;
      const row = { t, S: S[t], mat, c: r2(o.c), p: r2(o.p), dc: mat ? o.dc : r2(o.dc), dp: mat ? o.dp : r2(o.dp) };
      if (!mat && (row.c < 0.05 && legsN.some(l => l.kind === 'c') || row.p < 0.05 && legsN.some(l => l.kind === 'p'))) ok = false;
      if (mat && S[t] === X) ok = false;
      rows.push(row);
    }
    if (!ok) continue;
    let posD = rows.map(rw => legsN.reduce((a, l) => a + l.n * m * (l.kind === 'c' ? rw.dc : rw.dp), 0));
    const held = posD.map(d => Math.round(-d * 1e6) / 1e6);
    if (held.some(h => Math.abs(h - Math.round(h)) > 1e-6)) continue;
    let changes = 0; for (let t = 1; t < ROWS; t++) if (held[t] !== held[t - 1]) changes++;
    if (changes < 2 || held[0] === 0) continue;
    if (Math.abs(S[ROWS - 1] - S0) < step && Math.random() < 0.7) continue;
    let B = 0; const sol = [];
    for (let t = 0; t < ROWS; t++) {
      const rw = rows[t];
      const bought = t === 0 ? held[0] : held[t] - held[t - 1];
      const valSh = rw.S * held[t];
      const cf = -rw.S * bought;
      const intr = t === 0 ? 0 : iP * B;
      B = B + cf + intr;
      const unh = legsN.reduce((a, l) => a + l.n * m * (l.kind === 'c' ? rw.c : rw.p), 0);
      sol.push({ held: held[t], bought, valSh, cf, intr, B, unh, hed: unh + valSh + B });
    }
    return { unit, ppy, S0, X, sig, r, T, iP, m, legs: legsN, rows, sol, firm: pick(FIRMS) };
  }
  return null;
}

export const COLS = [
  ['held', 'Nº shares held'],
  ['bought', 'Nº shares purchased (sold)'],
  ['valSh', 'Value of position in shares'],
  ['cf', 'Cash flow from trading shares'],
  ['intr', 'Interest'],
  ['B', 'Risk-free position (incl. interest)'],
  ['unh', 'Value of unhedged position'],
  ['hed', 'Value of hedged position']
];

/** A task of one type: the scenario and one graded part per cell to fill (the interest at t = 0 is given). */
export function makeTask(type) {
  let sc = null;
  for (let k = 0; k < 20 && !sc; k++) sc = genScenario(TYPES[type].legs);
  if (!sc) throw new Error('no scenario for ' + type);
  const parts = [];
  sc.rows.forEach((rw, t) => COLS.forEach(([k]) => {
    if (k === 'intr' && t === 0) return;
    parts.push({ id: `in_${t}_${k}`, t, k, ans: sc.sol[t][k], unit: 'num' });
  }));
  return { type, sc, parts };
}

/* ---------- text ---------- */
const rateTxt = iP => dec((iP * 100).toFixed(4).replace(/0+$/, '').replace(/\.$/, ''));
function legText(sc) {
  const per = sc.m === 100 ? ' (each option is on 100 shares)' : ' (each option is on 1 share)';
  const parts = sc.legs.map(l => {
    const n = Math.abs(l.n), w = l.kind === 'c' ? 'call' : 'put';
    return `${l.n < 0 ? 'a short' : 'a long'} position in ${fmt(n, 0)} European ${w}${n > 1 ? 's' : ''}`;
  });
  return parts.join(' and ') + per;
}
function posLine(sc) {
  const legs = sc.legs.map(l => { const n = Math.abs(l.n); return `${l.n < 0 ? 'Short' : 'Long'} ${fmt(n, 0)} ${l.kind === 'c' ? 'call' : 'put'}${n > 1 ? 's' : ''}`; }).join(' and ');
  return `${legs} on ${sc.firm} · ${sc.m === 100 ? '100 shares' : '1 share'} per option · rebalanced ${sc.unit === 'week' ? 'weekly' : 'monthly'}`;
}
function scenarioIntro(sc) {
  const allShort = sc.legs.every(l => l.n < 0);
  const who = allShort ? pick(SELLERS) : pick(BUYERS);
  const u = sc.unit, us = sc.unit + 's';
  const T = sc.T === 1 ? '1 ' + u : sc.T + ' ' + us;
  const iTxt = rateTxt(sc.iP) + ' %';
  const verb = pick(allShort ? ['holds', 'has just taken', 'has ended up with'] : ['holds', 'has just bought', 'has built']);
  const intro = `${who} ${verb} ${legText(sc)} on the stock of ${sc.firm}, with X = ${fmtS(sc.X)} and T = ${T}. It wants to delta-hedge the position on a ${u === 'week' ? 'weekly' : 'monthly'} basis over the life of the options, using ${sc.firm} shares as the hedging vehicle. The risk-free position earns (or pays) ${iTxt} per ${u}.`;
  const data = [
    ['Share price today, S(0)', fmtS(sc.S0)],
    ['Strike, X', fmtS(sc.X)],
    ['Time to maturity', T],
    ['Volatility, σ (annual)', Math.round(sc.sig * 100) + ' %'],
    ['Risk-free rate (annual)', dec((sc.r * 100).toFixed(1)) + ' %'],
    ['Interest per ' + u, iTxt]
  ];
  return { intro, data };
}
const HINT = 'Shares held: + long, − short. Purchased (sold): + bought, − sold. Cash flow: + cash received, − cash paid. Interest = rate per period × previous risk-free position. Values in €, short positions negative. Round to 2 decimals; comma or point both work. Enter moves to the next cell, ↑ and ↓ move within a column.';

/** Column widths in px at text size 1, as in the colgroup (hedging-style.ts): week, given, to fill. */
const W = { wk: 62, g: 80, f: 100 };

function tableHtml(task) {
  const sc = task.sc;
  const hasC = sc.legs.some(l => l.kind === 'c'), hasP = sc.legs.some(l => l.kind === 'p');
  const given = [['S', 'Share price S']];
  if (hasC) given.push(['c', 'Call value (B\u2011S)'], ['dc', 'δ call (B\u2011S)']);
  if (hasP) given.push(['p', 'Put value (B\u2011S)'], ['dp', 'δ put (B\u2011S)']);
  const L2 = {}; let li = 0;
  given.forEach(g => { L2[g[0]] = String.fromCharCode(65 + li++); });
  COLS.forEach(c => { L2[c[0]] = String.fromCharCode(65 + li++); });
  const legC = sc.legs.find(l => l.kind === 'c'), legP = sc.legs.find(l => l.kind === 'p');
  const lin = terms => terms.map((tm, i) => (tm[0] < 0 ? (i ? ' − ' : '−') : (i ? ' + ' : '')) + fmt(Math.abs(tm[0]), 0) + ' × ' + tm[1]).join('');
  const heldF = lin([legC && [-legC.n * sc.m, L2.dc], legP && [-legP.n * sc.m, L2.dp]].filter(Boolean));
  const unhF = lin([legC && [legC.n * sc.m, L2.c], legP && [legP.n * sc.m, L2.p]].filter(Boolean));
  const F = {
    held: '= ' + heldF,
    bought: `= ${L2.held}(t) − ${L2.held}(t−1)`,
    valSh: `= ${L2.S} × ${L2.held}`,
    cf: `= −${L2.S} × ${L2.bought}`,
    intr: `= ${rateTxt(sc.iP)}% × ${L2.B}(t−1)`,
    B: `= ${L2.B}(t−1) + ${L2.cf} + ${L2.intr}`,
    unh: '= ' + unhF,
    hed: `= ${L2.unh} + ${L2.valSh} + ${L2.B}`
  };
  const gl = i => (i === given.length - 1 ? ' class="gl"' : '');
  const unitName = sc.unit === 'week' ? 'Week' : 'Month';
  let h = `<table class="h"><colgroup><col class="cw">${'<col class="cg">'.repeat(given.length)}${'<col class="cf">'.repeat(COLS.length)}</colgroup><thead>`;
  h += `<tr class="grp"><th></th><th colspan="${given.length}" class="gl">Given</th><th colspan="${COLS.length}" class="gf"><span class="gfin">Complete the hedge<button type="button" class="ftog" data-act="formulas" aria-pressed="true"><span class="on-t">Hide formulas</span><span class="off-t">Show formulas</span></button></span></th></tr>`;
  h += `<tr class="nm"><th>${unitName}</th>` + given.map((g, i) => `<th${gl(i)}><span class="lt">${L2[g[0]]}</span>${g[1]}</th>`).join('') + COLS.map(c => `<th><span class="lt">${L2[c[0]]}</span>${c[1]}</th>`).join('') + '</tr>';
  h += '<tr class="fm"><th></th>' + given.map((_, i) => `<th${gl(i)}></th>`).join('') + COLS.map(c => `<th>${F[c[0]]}</th>`).join('') + '</tr>';
  h += '</thead><tbody>';
  sc.rows.forEach((rw, t) => {
    const cells = [`<td class="g${given.length === 1 ? ' gl' : ''}">${fmtS(rw.S)}</td>`];
    if (hasC) cells.push(`<td class="g">${fmt(rw.c)}</td>`, `<td class="g${!hasP ? ' gl' : ''}">${rw.mat ? fmt(rw.dc, 0) : fmt(rw.dc)}</td>`);
    if (hasP) cells.push(`<td class="g">${fmt(rw.p)}</td>`, `<td class="g gl">${rw.mat ? fmt(rw.dp, 0) : fmt(rw.dp)}</td>`);
    h += `<tr><th scope="row" class="wk">${t}${rw.mat ? '<small>maturity</small>' : ''}</th>${cells.join('')}`;
    COLS.forEach(([k, name]) => {
      if (k === 'intr' && t === 0) { h += '<td class="g0">0</td>'; return; }
      const id = `in_${t}_${k}`;
      h += `<td class="in" id="${id}_td"><input class="cellin" id="${id}" data-t="${t}" data-k="${k}" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="${unitName} ${t}, ${name}"><span class="sol" id="${id}_s"></span></td>`;
    });
    h += '</tr>';
  });
  h += '</tbody></table>';
  return { html: h, need: W.wk + given.length * W.g + COLS.length * W.f + 2, cols: 1 + given.length + COLS.length };
}

/* ---------- app ---------- */
const KEY = 'fd_hedging_v1';
const ICON = {
  expand: '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15"/></svg>',
  close: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  table: '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10M15 9.5v10"/></svg>'
};
const SHELL = `<div class="wrap"><nav class="tabs"><button type="button" data-act="practice">Practice</button><button type="button" data-act="cycle">All table types (${Object.keys(TYPES).length}×)</button></nav><main id="main"></main><dialog class="hdlg" id="dlg" aria-label="Hedging table"><div class="dlgin" id="dlgin"></div></dialog></div>`;

/** Renders the app into `root`; listeners sit on the shadow root, so dropping the root removes them. */
export function mount(root) {
  root.innerHTML = `<style>${EXTRA_CSS}${CSS}</style>` + SHELL;
  const $ = s => root.querySelector(s);
  const main = $('#main'), dlg = $('#dlg'), dlgin = $('#dlgin');
  const bench = document.createElement('section');
  bench.className = 'bench';

  let ST = { ema: {} };
  try { ST = JSON.parse(localStorage.getItem(KEY)) || ST; ST.ema = ST.ema || {}; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} };
  /* The formula row under the column names can be hidden; the choice is kept. */
  const showFormulas = () => {
    bench.classList.toggle('nof', !!ST.hideF);
    bench.querySelectorAll('.ftog').forEach(b => b.setAttribute('aria-pressed', String(!ST.hideF)));
  };
  const sess = { n: 0, done: 0, ok: 0 };
  let cur = null, lastType = null, cycle = null;

  function chooseType() {
    let cand = Object.keys(TYPES).filter(k => k !== lastType);
    const w = cand.map(k => 1 + 3 * (ST.ema[k] ?? 0.5));
    let x = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < cand.length; i++) { x -= w[i]; if (x <= 0) return cand[i]; }
    return cand[cand.length - 1];
  }
  function nextType() {
    if (!cycle) return chooseType();
    if (!cycle.bag.length) {
      cycle.round++; cycle.bag = shuffle(Object.keys(TYPES));
      if (cycle.bag[0] === lastType) cycle.bag.push(cycle.bag.shift());
      cycle.roundOk = 0; cycle.idx = 0;
    }
    cycle.idx++;
    return cycle.bag.shift();
  }

  const inputs = () => [...bench.querySelectorAll('input.cellin')];
  const filledCount = () => inputs().filter(el => el.value.trim()).length;

  function metaLeft() {
    const name = TYPES[cur.type].name;
    return cycle ? `Round ${cycle.round} · table ${cycle.idx} of ${Object.keys(TYPES).length} · ${name}` : `Task ${sess.n} · ${name}`;
  }
  function metaRight() {
    return cycle ? `${cycle.roundOk} fully correct this round` : `${sess.ok} / ${sess.done} tables fully correct`;
  }
  function renderMeta() {
    root.querySelectorAll('.tname').forEach(el => { el.textContent = metaLeft(); });
    const sc = $('.score'); if (sc) sc.textContent = metaRight();
    root.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('on', b.dataset.act === (cycle ? 'cycle' : 'practice')));
  }

  function newTask() {
    const type = nextType();
    lastType = type;
    const task = makeTask(type);
    const tb = tableHtml(task);
    cur = { ...task, need: tb.need, cols: tb.cols, done: false, revealed: false };
    sess.n++;
    const { intro, data } = scenarioIntro(cur.sc);
    const facts = `<div class="facts">${data.map(d => `<div><span>${d[0]}</span><b>${d[1]}</b></div>`).join('')}</div>`;
    const sc = cur.sc;
    main.innerHTML = `<div class="meta"><div class="tname"></div><div class="score"></div></div>`
      + `<div class="prompt"><p>${intro}</p></div>${facts}`
      + `<div class="prompt"><p>The share price, the Black-Scholes option values and deltas over the next ${sc.rows.length - 1} ${sc.unit}s are given below. Complete the hedging table${sc.rows[3].mat ? ' (the last row is the maturity date)' : ''}.</p></div>`
      + '<div id="slot"></div>';
    bench.innerHTML = `<header class="bhead"><div><div class="tname"></div><p class="pos">${posLine(sc)}</p></div><button type="button" class="x" data-act="close" aria-label="Close">${ICON.close}</button>${facts}</header>`
      + `<div class="bbody"><div class="tblwrap">${tb.html}</div>`
      + `<div class="opencard"><span class="ic">${ICON.table}</span><div><h4>The table opens full screen</h4><p>It has ${tb.cols} columns, more than this window fits side by side. <span id="prog"></span></p></div></div>`
      + `<p class="hint">${HINT}</p></div>`
      + `<footer class="bfoot"><div class="verdict" id="verdict"></div><div class="actions">`
      + `<button type="button" class="btn" data-act="open">Open table</button>`
      + `<button type="button" class="btn" data-act="check">Check</button>`
      + `<button type="button" class="btn ghost" data-act="show">Show solution</button>`
      + `<button type="button" class="btn ghost" data-act="next">Next table</button>`
      + `<button type="button" class="linkbtn" data-act="full">${ICON.expand}Full screen</button>`
      + '</div></footer>';
    if (!dlg.open) $('#slot').appendChild(bench);
    showFormulas(); renderMeta(); fit(); progress();
    if (dlg.open || !bench.classList.contains('narrow')) focusFirst();
    if (!dlg.open) try { window.scrollTo(0, 0); } catch (e) {}
  }
  function focusFirst() {
    const el = inputs().find(i => !i.value.trim()) || inputs()[0];
    if (el) el.focus({ preventScroll: !dlg.open });
  }
  function progress() {
    const p = bench.querySelector('#prog');
    if (p && cur) p.textContent = `${filledCount()} of ${cur.parts.length} cells filled.`;
  }

  /* Wide enough for every column at its minimum width? Otherwise the table opens in the lightbox. */
  function fit() {
    const slot = $('#slot'); if (!slot || !cur) return;
    const fs = parseFloat(getComputedStyle(root.host).getPropertyValue('--fs')) || 1;
    bench.classList.toggle('narrow', slot.clientWidth < cur.need * fs);
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => fit()) : null;
  ro?.observe(main);

  function openFull() {
    if (dlg.open) return;
    dlgin.appendChild(bench);
    bench.classList.add('indlg');
    dlg.showModal();
    focusFirst();
  }
  dlg.addEventListener('close', () => {
    bench.classList.remove('indlg');
    const slot = $('#slot'); if (slot) slot.appendChild(bench);
    fit(); progress();
    const open = bench.querySelector(bench.classList.contains('narrow') ? '[data-act=open]' : '[data-act=full]');
    if (open) open.focus({ preventScroll: true });
  });

  function setVerdict(cls, text) { const v = bench.querySelector('#verdict'); v.className = 'verdict' + (cls ? ' ' + cls : ''); v.textContent = text; }
  function solText(p) { return '→ ' + fmt(p.ans, Number.isInteger(p.ans) ? 0 : 2); }

  function check() {
    if (!cur) return;
    let filled = 0, okN = 0;
    cur.parts.forEach(p => {
      const el = bench.querySelector('#' + p.id), so = bench.querySelector('#' + p.id + '_s'), td = el.closest('td');
      const raw = el.value.trim();
      if (!raw) { td.classList.remove('right', 'wrong'); if (!cur.revealed) so.textContent = ''; return; }
      filled++;
      const ok = isOk(p.ans, p.unit, parseNum(raw));
      p.ok = ok; if (ok) okN++;
      td.classList.toggle('right', ok); td.classList.toggle('wrong', !ok);
      so.textContent = ok ? '' : solText(p);
    });
    if (filled < cur.parts.length) {
      setVerdict('', `${okN} of ${filled} filled cells correct · ${cur.parts.length - filled} still empty`);
      return;
    }
    const all = okN === cur.parts.length;
    setVerdict(all ? 'ok' : 'no', all ? 'All correct.' : `${okN} of ${cur.parts.length} correct. The solutions are shown in the red cells.`);
    if (!cur.done) finish(all);
    if (all) bench.querySelector('[data-act=next]').focus();
  }
  function finish(all) {
    cur.done = true;
    sess.done++; if (all) sess.ok++;
    ST.ema[cur.type] = 0.7 * (ST.ema[cur.type] ?? 0.5) + 0.3 * (all ? 0 : 1); save();
    if (cycle && all) cycle.roundOk++;
    renderMeta();
  }
  function reveal() {
    if (!cur) return;
    cur.revealed = true;
    cur.parts.forEach(p => { bench.querySelector('#' + p.id + '_s').textContent = solText(p); });
    if (!cur.done) {
      const okN = cur.parts.filter(p => isOk(p.ans, p.unit, parseNum(bench.querySelector('#' + p.id).value))).length;
      finish(okN === cur.parts.length);
    }
  }
  function setMode(c) {
    cycle = c ? { bag: [], idx: 0, round: 0, roundOk: 0 } : null;
    newTask();
  }

  root.addEventListener('click', e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'check') check();
    else if (act === 'show') reveal();
    else if (act === 'next') newTask();
    else if (act === 'open' || act === 'full') openFull();
    else if (act === 'close') dlg.close();
    else if (act === 'practice') { if (cycle) setMode(false); }
    else if (act === 'cycle') setMode(!cycle);
    else if (act === 'formulas') { ST.hideF = !ST.hideF; save(); showFormulas(); }
  });
  root.addEventListener('input', e => {
    const el = e.target; if (!el.classList?.contains('cellin')) return;
    el.closest('td').classList.remove('right', 'wrong');
  });
  root.addEventListener('keydown', e => {
    const el = e.target; if (!el.classList?.contains('cellin')) return;
    const ins = inputs(), i = ins.indexOf(el);
    if (e.key === 'Enter') { e.preventDefault(); if (i < ins.length - 1) ins[i + 1].focus(); else check(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const t = +el.dataset.t + (e.key === 'ArrowDown' ? 1 : -1);
      const to = bench.querySelector(`input.cellin[data-t="${t}"][data-k="${el.dataset.k}"]`);
      if (to) { e.preventDefault(); to.focus(); to.select(); }
    }
  });

  newTask();
  return () => { ro?.disconnect(); if (dlg.open) dlg.close(); };
}

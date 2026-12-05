// @ts-nocheck
/* Firm Valuation study guide: topics with explanation, formula, the professor's exam notes, a generated example
   question and common mistakes, plus a full valuation case in linked steps. Ported from the standalone HTML guide;
   the content and generators below are kept as they were, `mount` renders the guide into a shadow root in the
   site's design (see ./style.ts). Case progress stays in this browser (localStorage). */
import { EXTRA_CSS } from '../../../lib/extra';
import { CSS } from './style';

/* ---------- Helpers ---------- */
function parseNum(raw) {
  let s = String(raw || '').trim().replace(/[−–]/g, '-').replace(/[€%\s ']|thousand|days|years|x$/gi, '');
  if (!s) return NaN;
  let neg = false; const m = s.match(/^\((.*)\)$/); if (m) { neg = true; s = m[1]; }
  const nc = (s.match(/,/g) || []).length, nd = (s.match(/\./g) || []).length;
  if (nc && nd) { if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, ''); }
  else if (nc) s = nc === 1 ? s.replace(',', '.') : s.replace(/,/g, '');
  else if (nd > 1) s = s.replace(/\./g, '');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  const x = parseFloat(s); return neg ? -Math.abs(x) : x;
}
function isOk(ans, unit, x) {
  if (!isFinite(x)) return false;
  const TOL = 0.02; const tol = Math.max(TOL * Math.abs(ans), unit === 'pct' ? 0.05 : 0.011);
  const hit = y => Math.abs(y - ans) <= tol;
  if (hit(x)) return true;
  if (unit === 'pct' && Math.abs(x) <= 1.5 && hit(x * 100)) return true;
  return false;
}
const rnd = (a, b, s = 1) => { const n = Math.round((b - a) / s); return +(a + s * Math.floor(Math.random() * (n + 1))).toFixed(8); };
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nf = (x, d = 2) => isFinite(x) ? Number(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';
const tidy = (x, maxd = 4) => { for (let d = 0; d <= maxd; d++) { const k = Math.pow(10, d); if (Math.abs(x * k - Math.round(x * k)) < 1e-7) return nf(x, d); } return nf(x, maxd); };
const P = x => tidy(x * 100, 2) + '%';            // input shown as percent
const M = x => tidy(x, 2);                          // amount
const B = x => tidy(x, 4);                          // beta, factors
const S = x => nf(x, 4);                            // solution, 4 decimals
const SP = x => nf(x * 100, 4) + '%';              // solution in percent
const sg = x => (x > 0 ? '+' : x < 0 ? '−' : '') + M(Math.abs(x));
const r2 = x => Math.round(x * 100) / 100;
const fr = (n, d) => `<span class="frac"><span>${n}</span><span>${d}</span></span>`;
const FIRMS = ['Alvora', 'Brenstead', 'Calmar', 'Deltaro', 'Evora Tech', 'Ferrum', 'Galdera', 'Helix Foods', 'Iberline', 'Juno Logistics', 'Kestrel', 'Lusitano Energy', 'Marlow', 'Norvik', 'Ostara', 'Pellam', 'Quinta Retail', 'Rhenus Tools', 'Solano', 'Tavira Mobile', 'Valdora', 'Westcliff', 'Zephra', 'Orbis', 'Caldeira', 'Montejo'];
const COUNTRIES = ['Brazil', 'Mexico', 'India', 'South Africa', 'Indonesia', 'Colombia', 'Turkey', 'Peru'];
const firm = () => pick(FIRMS);
const num = (label, ans, suf = '') => ({ type: 'num', label, ans, unit: 'num', suf });
const pct = (label, dec) => ({ type: 'num', label, ans: dec * 100, unit: 'pct', suf: '%' });
const mc = (label, options, correct) => { const idx = shuffle(options.map((_, i) => i)); return { type: 'mc', label, options: idx.map(i => options[i]), correct: idx.indexOf(correct) }; };
const tbl = (head, rows, isNum) => `<div class="tscroll"><table class="data${isNum ? ' num' : ''}"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
const AF = (r, n) => (1 - Math.pow(1 + r, -n)) / r;
const ke = 'k<sub>e</sub>', kd = 'k<sub>d</sub>', rf = 'r<sub>f</sub>', bL = 'β<sub>L</sub>', bU = 'β<sub>U</sub>', bD = 'β<sub>d</sub>';

const RATING = [[0.2, 'D', 0.19], [0.65, 'C', 0.16], [0.8, 'CC', 0.1261], [1.25, 'CCC', 0.0885], [1.5, 'B−', 0.0509], [1.75, 'B', 0.0321], [2, 'B+', 0.0275], [2.25, 'BB', 0.0184], [2.5, 'BB+', 0.0138], [3, 'BBB', 0.0111], [4.25, 'A−', 0.0089], [5.5, 'A', 0.0078], [6.5, 'A+', 0.0070], [8.5, 'AA', 0.0055], [Infinity, 'AAA', 0.0040]];
const rateOf = c => RATING.find(r => c < r[0]);
const ratingTable = () => { let lo = '−∞'; const rows = RATING.map(r => { const row = [lo, r[0] === Infinity ? '∞' : nf(r[0], 2), r[1], nf(r[2] * 100, 2) + '%']; lo = nf(r[0], 2); return row; }); return `<details><summary>Rating table (Lecture 4 slide, January 2026)</summary>${tbl(['Coverage from', 'to below', 'Rating', 'Spread'], rows, 1)}</details>`; };

/* ---------- Topics ---------- */
const TOPICS = [
/* ===== Exam ===== */
{ id: 'rules', group: 'Exam', title: 'Exam rules & input format', short: 'Rounding, percent format, no carried-forward errors',
  when: 'Applies to every calculation question in the exam.',
  explain: `<p>Answers go into input fields and every step is graded on its own. Keep full precision in intermediate results and round only at the end.</p>`,
  formula: null,
  prof: ['Four decimals whenever you have to round. An exact value needs no decimals: 16, not 16.0000. The long form never hurts in an input field.', 'Percentages without the sign and in the scale of the example: 14.5678% is entered as 14.5678, not 0.1457.', 'No errors carried forward: a wrong intermediate result only costs that step.', 'Qualitative questions want a discussion, not a calculation.', 'Course weighting: online quizzes 15%, group project 35%, final exam 50%. You need at least 7.5 out of 20 in the final exam.'],
  errors: ['Entering a percentage as a decimal (0.1457 instead of 14.5678).', 'Rounding intermediate results too early and ending up outside the tolerance.', 'Answering a qualitative question with just a number instead of an argument.'],
  gens: [
    () => { const x = rnd(0.05, 0.4, 0.000001); const v = Math.round(x * 1e6) / 1e4; const s = v.toFixed(4);
      return { text: `<p>Your result for a return is ${x.toFixed(6)} as a decimal. What do you type into the input field?</p>`,
        parts: [mc('Input', [s, x.toFixed(4), v.toFixed(2) + '%', x.toFixed(6)], 0)],
        sol: `<p>Percent without the sign, in percent scale, four decimals: <b>${s}</b>.</p>` }; },
    () => ({ text: `<p>In part a) you get the WACC wrong. In part b) you correctly plug this wrong WACC into the valuation formula. What happens?</p>`,
      parts: [mc('Grading', ['Only part a) loses points', 'Parts a) and b) both lose points', 'The whole question scores zero', 'Part b) counts double'], 0)],
      sol: `<p>According to the exam notes there are <b>no errors carried forward</b>: a wrong intermediate result only costs that step.</p>` })
  ] },

/* ===== Cash flow models ===== */
{ id: 'gordon', group: 'Cash flow models', title: 'Gordon Growth Model (DDM)', short: 'Mature firm, dividend grows at a constant rate',
  when: 'Mature firm with a stable dividend policy. g must be below k<sub>e</sub> and must not exceed the long-term growth rate of the economy.',
  explain: `<p>The value of a share is the present value of all future dividends. If they grow at a constant rate g forever, this becomes a growing perpetuity. The numerator always holds <i>next</i> year's dividend.</p><p>Growth comes from what the firm retains and the return it earns on it.</p>`,
  formula: [`V<sub>0</sub> = ${fr('D<sub>1</sub>', ke + ' − g')} &nbsp;&nbsp; with D<sub>1</sub> = D<sub>0</sub> × (1 + g)`, `g = retention ratio × ROE = (1 − payout) × ROE`],
  prof: null,
  errors: ['Using D<sub>0</sub> instead of D<sub>1</sub> in the numerator.', 'Using g ≥ k<sub>e</sub>: the result becomes negative or infinite.', 'Mixing up payout and retention: g = (1 − payout) × ROE.', 'Mixing percent and decimal in the denominator (e.g. 9 − 0.03).'],
  gens: [() => { const F = firm(), D0 = rnd(1, 4, 0.05), pay = rnd(0.35, 0.7, 0.05), roe = rnd(0.08, 0.16, 0.01); const g = (1 - pay) * roe; const k = Math.round((g + rnd(0.03, 0.06, 0.0025)) * 400) / 400; const D1 = D0 * (1 + g), V = D1 / (k - g);
    return { text: `<p>${F} just paid a dividend of €${M(D0)} per share (D<sub>0</sub>). Its payout ratio stays at ${P(pay)}, its ROE is ${P(roe)}. The cost of equity is ${P(k)}.</p>`,
      parts: [pct('Sustainable growth g', g), num('Expected dividend D₁', D1, '€'), num('Value per share V₀', V, '€')],
      sol: `<p>g = (1 − ${P(pay)}) × ${P(roe)} = ${SP(g)}</p><p>D₁ = ${M(D0)} × (1 + ${SP(g)}) = ${S(D1)}</p><p>V₀ = ${S(D1)} / (${P(k)} − ${SP(g)}) = <b>€${S(V)}</b></p>` }; }] },

{ id: 'twostage', group: 'Cash flow models', title: 'Two-stage DDM', short: 'High growth, then an abrupt switch',
  when: 'A clear high-growth phase followed by an abrupt switch to stable growth (P&G example: 7% until 2015, then 3%).',
  explain: `<p>Compute the dividends of the high-growth phase one by one and discount them. At the end of the phase a terminal value with stable growth g<sub>l</sub> takes over. It sits at time n and is discounted n years.</p>`,
  formula: [`V<sub>0</sub> = Σ<sub>t=1..n</sub> ${fr('D<sub>0</sub>(1 + g<sub>s</sub>)<sup>t</sup>', '(1 + ' + ke + ')<sup>t</sup>')} + ${fr('D<sub>n</sub>(1 + g<sub>l</sub>)', '(' + ke + ' − g<sub>l</sub>)(1 + ' + ke + ')<sup>n</sup>')}`],
  prof: null,
  errors: ['Using D<sub>n</sub> instead of D<sub>n+1</sub> = D<sub>n</sub>(1 + g<sub>l</sub>) in the terminal value.', 'Discounting the terminal value n + 1 years instead of n.', 'Still using g<sub>s</sub> in the terminal value.', 'Rounding the dividends along the way (the P&G slide does, you shouldn\'t).'],
  gens: [() => { const F = firm(), D0 = rnd(1.5, 3, 0.05), gs = rnd(0.06, 0.12, 0.005), n = pick([3, 4, 5]), gl = rnd(0.02, 0.035, 0.005), k = rnd(0.08, 0.11, 0.005);
    let pv = 0, Dt = D0; const rows = []; for (let t = 1; t <= n; t++) { Dt = Dt * (1 + gs); const d = Dt / Math.pow(1 + k, t); pv += d; rows.push([`Year ${t}`, S(Dt), S(d)]); }
    const Dn1 = Dt * (1 + gl), TV = Dn1 / (k - gl), pvtv = TV / Math.pow(1 + k, n), V = pv + pvtv;
    return { text: `<p>${F} currently pays a dividend of €${M(D0)} (D<sub>0</sub>). It grows at ${P(gs)} for ${n} years and at ${P(gl)} forever after that. The cost of equity is ${P(k)}.</p>`,
      parts: [num(`PV of dividends, years 1–${n}`, pv, '€'), num(`Terminal value in year ${n}`, TV, '€'), num('Value per share V₀', V, '€')],
      sol: `${tbl(['', 'Dividend', 'PV'], rows, 1)}<p>Sum of PVs = ${S(pv)}</p><p>D<sub>${n + 1}</sub> = ${S(Dt)} × (1 + ${P(gl)}) = ${S(Dn1)}</p><p>TV<sub>${n}</sub> = ${S(Dn1)} / (${P(k)} − ${P(gl)}) = ${S(TV)}; discounted: ${S(TV)} / ${S(1 + k)}<sup>${n}</sup> = ${S(pvtv)}</p><p>V₀ = ${S(pv)} + ${S(pvtv)} = <b>€${S(V)}</b></p>` }; }] },

{ id: 'hmodel', group: 'Cash flow models', title: 'H-model', short: 'Growth declines linearly',
  when: 'Growth does not drop abruptly but declines linearly from g<sub>S</sub> to g<sub>L</sub> (e.g. over 12 years).',
  explain: `<p>The first term is a Gordon model with long-term growth. The second term adds the value of the extra growth during the transition. H is <i>half</i> of the transition period.</p><p>Slide example: D<sub>0</sub> = 3, g<sub>S</sub> = 10%, g<sub>L</sub> = 2% over 12 years, r = 11% → H = 6 → V<sub>0</sub> = 34 + 16 = 50. Lecture 2 Q2 (EBR): D<sub>0</sub> = 2, 8% → 3% over 10 years, r = 10% → 36.57.</p>`,
  formula: [`V<sub>0</sub> = ${fr('D<sub>0</sub>(1 + g<sub>L</sub>)', 'r − g<sub>L</sub>')} + ${fr('D<sub>0</sub> × H × (g<sub>S</sub> − g<sub>L</sub>)', 'r − g<sub>L</sub>')} &nbsp;&nbsp; H = ${fr('transition years', '2')}`],
  prof: null,
  errors: ['Setting H equal to the full transition period instead of half of it.', 'Using g<sub>S</sub> instead of g<sub>L</sub> in the first term.', 'Writing D<sub>0</sub>(1 + g) instead of D<sub>0</sub> in the second term.'],
  gens: [() => { const F = firm(), D0 = rnd(1, 4, 0.1), gs = rnd(0.08, 0.15, 0.005), gl = rnd(0.02, 0.04, 0.005), yrs = pick([6, 8, 10, 12, 14]), r = Math.round((gl + rnd(0.05, 0.09, 0.005)) * 1000) / 1000; const H = yrs / 2, a = D0 * (1 + gl) / (r - gl), b = D0 * H * (gs - gl) / (r - gl);
    return { text: `<p>${F} just paid a dividend of €${M(D0)}. Growth is currently ${P(gs)} and declines linearly over ${yrs} years to ${P(gl)}. The required return is ${P(r)}.</p>`,
      parts: [num('H', H, 'years'), num('Value from stable growth (1st term)', a, '€'), num('Value per share V₀', a + b, '€')],
      sol: `<p>H = ${yrs} / 2 = ${H}</p><p>1st term = ${M(D0)} × (1 + ${P(gl)}) / (${P(r)} − ${P(gl)}) = ${S(a)}</p><p>2nd term = ${M(D0)} × ${H} × (${P(gs)} − ${P(gl)}) / (${P(r)} − ${P(gl)}) = ${S(b)}</p><p>V₀ = <b>€${S(a + b)}</b></p>` }; }] },

{ id: 'fcff', group: 'Cash flow models', title: 'FCFF & working capital traps', short: 'Cash flow to all capital providers',
  when: 'Valuing the whole firm; capital-intensive firms, growth phases, high leverage that is expected to fall. Discount at the WACC.',
  explain: `<p>FCFF is the cash flow after taxes and reinvestment but before any payments to capital providers. For valuation, cash, marketable securities and interest-bearing liabilities do <i>not</i> belong in working capital.</p><p><b>Operating working capital from revenue shares:</b> OWC = inventory + trade receivables − trade payables. EcoBuild (Lecture 6 Q1): (8.5% + 19.5% − 20%) × 15,000 = 1,200. ΔOWC = OWC<sub>t</sub> − OWC<sub>t−1</sub>.</p><p><b>Shortcut with a constant reinvestment rate:</b> FCFF = EBIT(1 − t) × (1 − RR). ABV (Lecture 6 Q2): 250 × 1.05 × 0.6 × (1 − 1/3) = 105 → firm value 105 / (10% − 5%) = 2,100.</p><p>Tax rate: effective in the explicit forecast, marginal in the terminal value (Noname model solution). The marginal rate understates after-tax income in early years.</p>`,
  formula: [`FCFF = EBIT × (1 − t) + depreciation − CapEx − ΔWC<sub>non-cash</sub>`, `= NOPAT − ΔOWC − net CapEx &nbsp; = EBIT(1 − t) × (1 − RR)`, `ΔWC<sub>total</sub> = ΔCash + ΔWC<sub>non-cash</sub>`, `OWC = inventory + trade receivables − trade payables`],
  prof: ['Cash does not belong in working capital (Lecture 3, extra summary). If WC is given including cash and the cash effect is stated separately, you have to adjust it yourself.', 'Lafayette: total WC −40, cash −60 → Δnon-cash WC = +20. FCFF = 250 × 0.60 + 150 − 225 − 20 = 55. The unadjusted route is off by 80 – the most expensive single mistake in that question.', 'A positive “change in working capital” is an increase and therefore a cash outflow. The formula always has − ΔWC.', 'If a question gives both tax rates and limits the effective one to n years: effective in the explicit forecast, marginal in the terminal value.'],
  errors: ['Leaving cash in working capital (Lafayette: 80 difference).', 'Wrong sign on ΔWC: an increase is subtracted.', 'Taxing EBITDA instead of EBIT, or adding depreciation twice.', 'Still using the effective tax rate in the terminal value.', 'Forgetting that OWC nets trade payables against inventory and receivables.'],
  gens: [
    () => { const F = firm(), E = rnd(150, 600, 10), t = pick([0.25, 0.3, 0.35, 0.4]), DA = rnd(50, 200, 5), cap = DA + rnd(20, 150, 5); let dC = 0; while (dC === 0) dC = rnd(-80, 40, 5); const dN = rnd(-30, 50, 5), wc = dC + dN; const fcff = E * (1 - t) + DA - cap - dN, wrong = E * (1 - t) + DA - cap - wc;
      return { text: `<p>${F} (€m): EBIT ${M(E)}, tax rate ${P(t)}, depreciation ${M(DA)}, capital expenditure ${M(cap)}. Working capital on the balance sheet – including cash – changes by ${sg(wc)}. Of this, ${sg(dC)} is the change in cash.</p>`,
        parts: [num('Change in non-cash working capital', dN, '€m'), num('FCFF', fcff, '€m')],
        sol: `<p>ΔWC<sub>non-cash</sub> = ${sg(wc)} − (${sg(dC)}) = ${S(dN)}</p><p>FCFF = ${M(E)} × (1 − ${P(t)}) + ${M(DA)} − ${M(cap)} − (${sg(dN)}) = <b>${S(fcff)}</b></p><p>Using total WC would give ${S(wrong)} – a difference of ${S(Math.abs(fcff - wrong))}.</p>` }; },
    () => { const F = firm(), E = rnd(100, 600, 10), g = rnd(0.02, 0.05, 0.005), t = pick([0.25, 0.3, 0.35, 0.4]), RR = pick([0.2, 0.25, 0.3, 1 / 3, 0.4]), W = Math.round((g + rnd(0.04, 0.07, 0.005)) * 1000) / 1000, C = rnd(100, 800, 10), D = rnd(200, 1200, 10), sh = rnd(50, 300, 10);
      const f1 = E * (1 + g) * (1 - t) * (1 - RR), V = f1 / (W - g), eq = V + C - D; const rrs = RR === 1 / 3 ? '33.33%' : P(RR);
      return { text: `<p>${F} has EBIT of €${M(E)}m, expected to grow at ${P(g)} a year forever. Tax rate ${P(t)}, cost of capital ${P(W)}, reinvestment rate ${rrs}. The firm holds €${M(C)}m in cash and marketable securities and has €${M(D)}m of debt outstanding; ${M(sh)}m shares.</p>`,
        parts: [num('FCFF next year', f1, '€m'), num('Firm value', V, '€m'), num('Value of equity per share', eq / sh, '€')],
        sol: `<p>FCFF₁ = ${M(E)} × (1 + ${P(g)}) × (1 − ${P(t)}) × (1 − ${rrs}) = ${S(f1)}</p><p>Firm value = ${S(f1)} / (${P(W)} − ${P(g)}) = ${S(V)}</p><p>Equity = ${S(V)} + ${M(C)} − ${M(D)} = ${S(eq)}; per share <b>€${S(eq / sh)}</b></p>` }; },
    () => { const F = firm(), R0 = rnd(2000, 20000, 500), inv = rnd(0.05, 0.15, 0.005), rec = rnd(0.1, 0.2, 0.005), pay = rnd(0.08, 0.2, 0.005), gR = rnd(0.03, 0.1, 0.01), m = rnd(0.06, 0.14, 0.005), t = pick([0.25, 0.3]), nc = Math.round(R0 * rnd(0.01, 0.03, 0.005)); const w = inv + rec - pay; if (w <= 0.01) return null;
      const W0 = w * R0, R1 = R0 * (1 + gR), W1 = w * R1, dW = W1 - W0, E1 = R1 * m, nc1 = nc * (1 + gR), f1 = E1 * (1 - t) - nc1 - dW;
      return { text: `<p>${F} (€m): revenue this year ${M(R0)}. Inventory, trade receivables and trade payables are ${P(inv)}, ${P(rec)} and ${P(pay)} of revenue. Next year revenue grows ${P(gR)}, the EBIT margin is ${P(m)}, the tax rate ${P(t)}. Net CapEx this year was ${M(nc)} and grows in line with revenue.</p>`,
        parts: [num('Operating working capital today', W0, '€m'), num('ΔOWC next year', dW, '€m'), num('FCFF next year', f1, '€m')],
        sol: `<p>OWC share = ${P(inv)} + ${P(rec)} − ${P(pay)} = ${SP(w)}; OWC₀ = ${SP(w)} × ${M(R0)} = ${S(W0)}</p><p>Revenue₁ = ${S(R1)}; OWC₁ = ${S(W1)}; ΔOWC = ${S(dW)}</p><p>FCFF₁ = ${S(E1)} × (1 − ${P(t)}) − ${S(nc1)} − ${S(dW)} = <b>${S(f1)}</b></p>` }; }
  ] },

{ id: 'fcfe', group: 'Cash flow models', title: 'FCFE', short: 'Cash flow to equity holders',
  when: 'Leverage stays stable (high or low) and the focus is on the share. Also for firms with no or irregular dividends. Discount at k<sub>e</sub>.',
  explain: `<p>FCFE is what is left for equity holders after interest and net borrowing. Interest is deducted after tax because it is tax-deductible. New debt increases FCFE, repayments reduce it.</p>`,
  formula: [`FCFE ≈ FCFF − interest × (1 − t) + Δdebt`, `Equity value = ${fr('FCFE<sub>1</sub>', ke + ' − g')} &nbsp; or with an explicit forecast: Σ ${fr('FCFE<sub>t</sub>', '(1 + ' + ke + ')<sup>t</sup>')} + ${fr('TV', '(1 + ' + ke + ')<sup>n</sup>')}`],
  prof: null,
  errors: ['Deducting interest before tax.', 'Adding repayments as a positive amount (sign of Δdebt).', 'Discounting FCFE at the WACC.', 'Using this year\'s FCFE instead of FCFE<sub>1</sub> = FCFE × (1 + g) for equity value.'],
  gens: [() => { const F = firm(), ff = rnd(80, 400, 5), I = rnd(10, 60, 1), t = pick([0.25, 0.3]), dD = rnd(-40, 60, 5); const fe = ff - I * (1 - t) + dD; if (fe < 20) return null; const g = rnd(0.02, 0.04, 0.005), k = rnd(0.08, 0.12, 0.005), EV = fe * (1 + g) / (k - g);
    return { text: `<p>${F} (€m): FCFF ${M(ff)}, interest expense ${M(I)}, tax rate ${P(t)}. ${dD >= 0 ? `The firm takes on net new debt of ${M(dD)}.` : `The firm repays net debt of ${M(-dD)}.`} Leverage stays stable. FCFE grows at ${P(g)} a year from now on; the cost of equity is ${P(k)}.</p>`,
      parts: [num('FCFE this year', fe, '€m'), num('Equity value', EV, '€m')],
      sol: `<p>FCFE = ${M(ff)} − ${M(I)} × (1 − ${P(t)}) ${dD >= 0 ? '+ ' + M(dD) : '− ' + M(-dD)} = ${S(fe)}</p><p>Equity = ${S(fe)} × (1 + ${P(g)}) / (${P(k)} − ${P(g)}) = <b>${S(EV)}</b></p>` }; }] },

{ id: 'dcf', group: 'Cash flow models', title: 'DCF with terminal value & equity bridge', short: 'Explicit forecast + TV, then value per share',
  when: 'The standard route for any DCF: forecast 3–10 years explicitly, then a terminal value with g usually at 2–4%.',
  explain: `<p>The terminal value collects all cash flows after the forecast horizon into a perpetuity. It sits at the end of year n and is discounted like the year-n cash flow. From firm value you get to equity value by subtracting debt at market value and adding cash.</p>`,
  formula: [`TV<sub>n</sub> = ${fr('FCFF<sub>n+1</sub>', 'WACC − g')} = ${fr('FCFF<sub>n</sub>(1 + g)', 'WACC − g')}`, `V<sub>0</sub> = Σ<sub>t=1..n</sub> ${fr('FCFF<sub>t</sub>', '(1 + WACC)<sup>t</sup>')} + ${fr('TV<sub>n</sub>', '(1 + WACC)<sup>n</sup>')}`, `Equity = V<sub>0</sub> − debt (market value) + cash`],
  prof: null,
  errors: ['Discounting the TV n + 1 years.', 'Putting FCFF<sub>n</sub> instead of FCFF<sub>n+1</sub> into the TV.', 'g ≥ WACC, or a g far above economic growth.', 'Forgetting cash or subtracting debt at book value.'],
  gens: [() => { const F = firm(), f1 = rnd(80, 200, 5), f2 = Math.round(f1 * (1 + rnd(0.03, 0.1, 0.01))), f3 = Math.round(f2 * (1 + rnd(0.03, 0.1, 0.01))), g = rnd(0.02, 0.035, 0.005), W = rnd(0.07, 0.1, 0.0025), D = rnd(200, 900, 10), C = rnd(20, 200, 5), sh = rnd(50, 200, 5);
    const TV = f3 * (1 + g) / (W - g), pv = f1 / (1 + W) + f2 / Math.pow(1 + W, 2) + f3 / Math.pow(1 + W, 3), pvtv = TV / Math.pow(1 + W, 3), V = pv + pvtv, Eq = V - D + C;
    return { text: `<p>Forecast for ${F} (€m): FCFF year 1 = ${M(f1)}, year 2 = ${M(f2)}, year 3 = ${M(f3)}. After that FCFF grows at ${P(g)} forever. WACC ${P(W)}, market value of debt ${M(D)}, cash ${M(C)}, ${M(sh)}m shares.</p>`,
      parts: [num('Terminal value in year 3', TV, '€m'), num('Firm value today', V, '€m'), num('Value per share', Eq / sh, '€')],
      sol: `<p>TV₃ = ${M(f3)} × (1 + ${P(g)}) / (${P(W)} − ${P(g)}) = ${S(TV)}</p><p>PV of FCFF = ${S(pv)}; PV of TV = ${S(TV)} / ${S(1 + W)}³ = ${S(pvtv)}</p><p>Firm value = ${S(V)}</p><p>Equity = ${S(V)} − ${M(D)} + ${M(C)} = ${S(Eq)}; per share: <b>€${S(Eq / sh)}</b></p>` }; }] },

{ id: 'defertax', group: 'Cash flow models', title: 'Deferred taxes', short: 'Effective vs. marginal rate, PV of the liability',
  when: 'The firm pays an effective tax rate below the marginal rate during the explicit forecast. The difference builds up a deferred tax liability that is paid later (Noname, Lecture 2 Q3).',
  explain: `<p>As long as the effective rate is below the marginal rate, the deferred tax liability grows. The model solution (Noname) works in four steps:</p><ol><li>Sum of EBIT over the forecast years × (t<sub>marginal</sub> − t<sub>effective</sub>) = new deferral</li><li>plus the existing liability = total liability at the end of the forecast</li><li>divided by the payoff period = annual payment</li><li>annuity factor to the end of the forecast, then discount further to today</li></ol><p>The PV of the liability is subtracted on the way to ordinary equity.</p>`,
  formula: [`AF(r, N) = ${fr('1 − (1 + r)<sup>−N</sup>', 'r')}`, `PV today = payment × AF(r, N) / (1 + r)<sup>n</sup>`, `<span class="fnote">Alternatively in one step: payment × [AF(r, n + N) − AF(r, n)]</span>`],
  prof: ['The annuity factor discounts to one year before the first payment, not to today. If the annuity starts in year 6, AF(r, 10) gives the value at t = 5. Alternatively: AF(r, 15) − AF(r, 5).'],
  errors: ['Treating the annuity value as today\'s value and not discounting further.', 'Forgetting the existing liability.', 'Using t<sub>effective</sub> − t<sub>marginal</sub> (wrong sign).'],
  gens: [() => { const F = firm(), e0 = rnd(100, 300, 10), EB = [e0]; for (let i = 1; i < 5; i++) EB.push(Math.round(EB[i - 1] * (1 + rnd(0.03, 0.08, 0.01)))); const te = rnd(0.15, 0.22, 0.01), tm = rnd(0.25, 0.32, 0.01), ex = rnd(50, 200, 10), N = pick([5, 10]), r = rnd(0.07, 0.1, 0.005);
    const sum = EB.reduce((a, b) => a + b, 0), nd = sum * (tm - te), tot = nd + ex, pay = tot / N, pv5 = pay * AF(r, N), pv0 = pv5 / Math.pow(1 + r, 5);
    return { text: `<p>${F} pays an effective tax rate of ${P(te)} in years 1–5; the marginal rate is ${P(tm)}. EBIT in years 1–5 (€m): ${EB.map(M).join(', ')}. The existing deferred tax liability is ${M(ex)}. The total liability is paid off from year 6 in ${N} equal annual instalments. Discount rate ${P(r)}.</p>`,
      parts: [num('New deferral, years 1–5', nd, '€m'), num('Total liability at end of year 5', tot, '€m'), num('Annual payment', pay, '€m'), num('Present value today', pv0, '€m')],
      sol: `<p>New deferral = ${M(sum)} × (${P(tm)} − ${P(te)}) = ${S(nd)}</p><p>Total liability = ${S(nd)} + ${M(ex)} = ${S(tot)}</p><p>Payment = ${S(tot)} / ${N} = ${S(pay)}</p><p>Value at t = 5: ${S(pay)} × AF(${P(r)}, ${N}) = ${S(pay)} × ${S(AF(r, N))} = ${S(pv5)}</p><p>Today: ${S(pv5)} / ${S(1 + r)}⁵ = <b>${S(pv0)}</b></p>` }; }] },

{ id: 'rnd', group: 'Cash flow models', title: 'Capitalising R&D', short: 'Research as investment instead of expense',
  when: 'Firms with large research spending that is really an investment. Tested in the quiz, but only a side note on the slides (Lecture 2 slide 50, Lecture 3 slide 28).',
  explain: `<p>R&D is capitalised and amortised over a useful life. Earnings rise by current R&D and fall by the amortisation of the research asset. Amortisation comes from the spending of previous years.</p><p>Balance sheet: research asset on the asset side, offset in equity. No debt is created. Result: D/E falls, ROC falls because invested capital grows.</p><p>Growing R&D budgets → earnings rise. Constant → no effect. Falling → earnings fall.</p>`,
  formula: [`Adjusted earnings = reported earnings + current R&D − amortisation of research asset`, `<span class="fnote">Convention in the question below: straight-line over 3 years, amortisation starts the year after spending.</span>`],
  prof: ['SAP example (Damodaran): research asset €2,914m, amortisation €903m, current R&D €1,020m → operating income +€117m; book equity from €3,768m to €6,782m.', 'Quiz: adjusted earnings rise with growing R&D. Book value: assets and equity rise, no liability.'],
  errors: ['Booking the research asset as debt.', 'Amortising current R&D already in its first year.', 'Assuming constant R&D spending changes earnings.'],
  gens: [() => { const F = firm(), r3 = rnd(200, 600, 10), r2v = Math.round(r3 * (1 + rnd(-0.05, 0.15, 0.01))), r1 = Math.round(r2v * (1 + rnd(-0.05, 0.15, 0.01))), r0 = Math.round(r1 * (1 + rnd(-0.05, 0.15, 0.01))), rep = rnd(500, 2000, 10);
    const am = (r1 + r2v + r3) / 3, asset = r0 + r1 * 2 / 3 + r2v / 3, adj = rep + r0 - am;
    return { text: `<p>${F} capitalises R&D with straight-line amortisation over 3 years (starting the year after spending). R&D spending (€m): 3 years ago ${M(r3)}, 2 years ago ${M(r2v)}, last year ${M(r1)}, this year ${M(r0)}. Reported earnings are ${M(rep)}.</p>`,
      parts: [num('Amortisation of the research asset this year', am, '€m'), num('Value of the research asset', asset, '€m'), num('Adjusted earnings', adj, '€m'), mc('What happens to D/E?', ['falls', 'rises', 'stays the same'], 0)],
      sol: `<p>Amortisation = (${M(r1)} + ${M(r2v)} + ${M(r3)}) / 3 = ${S(am)}</p><p>Research asset = ${M(r0)} + ${M(r1)} × 2/3 + ${M(r2v)} × 1/3 = ${S(asset)}</p><p>Adjusted earnings = ${M(rep)} + ${M(r0)} − ${S(am)} = <b>${S(adj)}</b></p><p>D/E falls: equity rises, debt stays the same.</p>` }; }] },

/* ===== Growth ===== */
{ id: 'histgrowth', group: 'Growth', title: 'Historical growth', short: 'Arithmetic, geometric, regression',
  when: 'Starting point for growth assumptions. Use the regression when earnings are negative or very volatile.',
  explain: `<p>The arithmetic mean averages the individual annual rates. The geometric mean (CAGR) gives the actual average growth over the whole period. With volatility the arithmetic mean is higher.</p><p>With negative earnings growth rates are meaningless. Estimate EPS<sub>t</sub> = a + b·t instead and use g ≈ b / average EPS.</p>`,
  formula: [`ḡ<sub>arith</sub> = ${fr('1', 'n')} Σ g<sub>t</sub>`, `ḡ<sub>geom</sub> = (${fr('end value', 'start value')})<sup>1/n</sup> − 1 &nbsp; n = number of periods`, `σ = √[ Σ (r<sub>i</sub> − r̄)² / (n − 1) ]`, `Regression: EPS<sub>t</sub> = a + b·t &nbsp;→&nbsp; g ≈ ${fr('b', 'average EPS')}`],
  prof: null,
  errors: ['Using the number of values instead of the number of periods as n in the geometric mean.', 'Averaging rates arithmetically when the CAGR is asked for.', 'Computing growth rates from negative earnings.'],
  gens: [
    () => { const F = firm(), y0 = 2020, v = [rnd(80, 200, 1)]; for (let i = 1; i < 6; i++) v.push(Math.round(v[i - 1] * (1 + rnd(-0.02, 0.12, 0.001)) * 10) / 10); const gs = []; for (let i = 1; i < 6; i++) gs.push(v[i] / v[i - 1] - 1); const ar = gs.reduce((a, b) => a + b, 0) / 5, ge = Math.pow(v[5] / v[0], 1 / 5) - 1;
      return { text: `<p>Revenue of ${F} (€m):</p>${tbl(['Year', ...v.map((_, i) => y0 + i)], [['Revenue', ...v.map(x => tidy(x, 1))]], 1)}`,
        parts: [pct('Arithmetic mean of growth rates', ar), pct('Geometric mean (CAGR)', ge)],
        sol: `<p>Annual rates: ${gs.map(SP).join('; ')}</p><p>Arithmetic = sum / 5 = <b>${SP(ar)}</b></p><p>Geometric = (${tidy(v[5], 1)} / ${tidy(v[0], 1)})<sup>1/5</sup> − 1 = <b>${SP(ge)}</b></p>` }; },
    () => { const F = firm(), a = rnd(-1.5, -0.2, 0.1), b = rnd(0.2, 0.6, 0.05), e = []; for (let t = 1; t <= 5; t++) e.push(r2(a + b * t + rnd(-0.1, 0.1, 0.01))); const tm = 3, em = e.reduce((x, y) => x + y, 0) / 5; let sxy = 0, sxx = 0; e.forEach((y, i) => { sxy += (i + 1 - tm) * (y - em); sxx += (i + 1 - tm) * (i + 1 - tm); }); const bh = sxy / sxx; if (em < 0.2 || e[0] >= 0) return null;
      return { text: `<p>EPS of ${F} in years t = 1 to 5: ${e.map(x => M(x)).join('; ')}. Because some values are negative, growth is estimated with the regression EPS<sub>t</sub> = a + b·t.</p>`,
        parts: [num('Slope b', bh), num('Average EPS', em), pct('Growth g ≈ b / average EPS', bh / em)],
        sol: `<p>b = Σ(t − 3)(EPS − mean) / Σ(t − 3)² = ${S(sxy)} / ${S(sxx)} = ${S(bh)}</p><p>Average EPS = ${S(em)}</p><p>g ≈ ${S(bh)} / ${S(em)} = <b>${SP(bh / em)}</b></p><p>Note: the slide warns this may not be meaningful with negative earnings.</p>` }; }
  ] },

{ id: 'sustgrowth', group: 'Growth', title: 'Sustainable growth: retention × ROE', short: 'Growth on the equity side',
  when: 'Growth of net income and dividends (DDM, FCFE, P/BV, P/E). Assumes a constant retention ratio.',
  explain: `<p>What the firm retains, it invests at its ROE. That gives earnings growth. ROE refers to equity at the start of the year (previous year).</p>`,
  formula: [`g = retention ratio × ROE`, `retention ratio = 1 − ${fr('dividends', 'net income')} &nbsp;&nbsp; ROE = ${fr('NI<sub>t</sub>', 'BV<sub>equity, t−1</sub>')}`],
  prof: ['The professor said questions will come on this. Know sustainable growth both via ROE and via the reinvestment rate.', 'Notation trap: ROE = g / retention ratio. ROE = g/(1 − b) is only right if b is the payout ratio. In Question 4 (ABV Inc.) b is the reinvestment rate → ROE = g/b. Always check what b stands for.', 'Cross-check Softcom: retention 0.80, ROE 0.20 → g = 0.16. ROE = 0.16 / 0.80 = 0.20. g/(1 − b) would give 0.80.'],
  errors: ['Computing ROE = g/(1 − b) although b is the retention ratio.', 'Computing ROE with end-of-year equity.', 'Mixing up payout and retention.'],
  gens: [
    () => { const F = firm(), NI = rnd(15, 80, 1), b0 = rnd(0.4, 0.85, 0.05), Dv = Math.round(NI * (1 - b0)), b = 1 - Dv / NI, roe0 = rnd(0.08, 0.25, 0.01), BV = Math.round(NI / roe0), roe = NI / BV, g = b * roe;
      return { text: `<p>${F}: net income ${M(NI)}, dividends ${M(Dv)}, book equity at the start of the year ${M(BV)}, at the end of the year ${M(BV + NI - Dv)} (€m).</p>`,
        parts: [num('Retention ratio (as a decimal)', b), pct('ROE', roe), pct('Sustainable growth g', g)],
        sol: `<p>Retention = 1 − ${M(Dv)} / ${M(NI)} = ${S(b)}</p><p>ROE = ${M(NI)} / ${M(BV)} = ${SP(roe)} (start-of-year book value)</p><p>g = ${S(b)} × ${SP(roe)} = <b>${SP(g)}</b></p>` }; },
    () => { const F = firm(), b = rnd(0.3, 0.8, 0.05), roe = rnd(0.1, 0.25, 0.01), g = b * roe;
      return { text: `<p>In a question on ${F}, b denotes the <i>reinvestment rate</i>, i.e. the retained share: b = ${B(b)}. Expected growth is ${P(g)}.</p>`,
        parts: [mc('Which formula applies here?', ['ROE = g / b', 'ROE = g / (1 − b)', 'ROE = g × b'], 0), pct('ROE', roe)],
        sol: `<p>b is the retained share here, so ROE = g / b = ${P(g)} / ${B(b)} = <b>${SP(roe)}</b>.</p><p>g/(1 − b) only applies if b is the payout ratio.</p>` }; }
  ] },

{ id: 'retention', group: 'Growth', title: 'Retention & the value of growth', short: 'Does retaining more pay off? ROE vs. kₑ',
  when: 'A firm changes its retention (payout) ratio and you have to find the new share price (CaLi, Lecture 2 Q1).',
  explain: `<p>Retaining more raises growth but cuts the dividend. Value is only created if the retained money earns more than shareholders require.</p><ul><li>ROE > k<sub>e</sub>: price rises</li><li>ROE = k<sub>e</sub>: price stays the same</li><li>ROE < k<sub>e</sub>: price falls</li></ul><p>Steps: 1. Back out k<sub>e</sub> from the old price. 2. Next year's EPS still grows with the <i>old</i> retention ratio, because this year's dividend has already been paid: E<sub>1</sub> = EPS<sub>0</sub> × (1 + b<sub>old</sub> × ROE). 3. From then on the new ratio applies: g<sub>new</sub> = b<sub>new</sub> × ROE, D<sub>1</sub> = E<sub>1</sub> × (1 − b<sub>new</sub>).</p><p>CaLi: EPS 5, ROE 11%, price 47.95, retention 50% → 70%. k<sub>e</sub> = 11% = ROE, so the price stays at 47.95. With ROE 13% it rises to about 84; with 8% it falls to about 28.89.</p>`,
  formula: [`${ke} = ${fr('D<sub>1</sub>', 'P<sub>0</sub>')} + g`, `E<sub>1</sub> = EPS<sub>0</sub>(1 + b<sub>old</sub> × ROE) &nbsp; D<sub>1</sub> = E<sub>1</sub>(1 − b<sub>new</sub>) &nbsp; P<sub>new</sub> = ${fr('D<sub>1</sub>', ke + ' − b<sub>new</sub> × ROE')}`],
  prof: null,
  errors: ['Using the new retention ratio already for E<sub>1</sub>.', 'Assuming a k<sub>e</sub> instead of backing it out from the price.', 'Assuming more growth always raises the price.', 'Changing k<sub>e</sub> in parts b) and c) – the required return stays the same.'],
  gens: [() => { const F = firm(), E0 = rnd(2, 8, 0.25), roe = rnd(0.08, 0.16, 0.01), b0 = rnd(0.3, 0.6, 0.1), b1 = Math.round((b0 + rnd(0.1, 0.3, 0.1)) * 10) / 10, kT = Math.round((roe + rnd(-0.02, 0.02, 0.01)) * 100) / 100;
    if (b1 > 0.9 || kT - b1 * roe < 0.015 || kT - b0 * roe < 0.015) return null;
    const E1 = E0 * (1 + b0 * roe), P0 = r2(E1 * (1 - b0) / (kT - b0 * roe)), k = E1 * (1 - b0) / P0 + b0 * roe, Pn = E1 * (1 - b1) / (k - b1 * roe);
    const roe2 = Math.round((roe + pick([-0.03, -0.02, 0.02, 0.03])) * 100) / 100; if (roe2 < 0.04 || k - b1 * roe2 < 0.012) return null;
    const E1b = E0 * (1 + b0 * roe2), P2 = E1b * (1 - b1) / (k - b1 * roe2), dir = roe > kT + 1e-9 ? 0 : roe < kT - 1e-9 ? 1 : 2;
    return { text: `<p>${F} has an ROE of ${P(roe)}. It has just paid this year's dividend (retention ratio ${P(b0)}). It announces that from next year the retention ratio rises to ${P(b1)}. Before the announcement the share traded at €${M(P0)}; the last reported EPS was €${M(E0)}. The next dividend is due in one year. Markets are efficient.</p><p>For part c): assume the ROE is ${P(roe2)} and the required return stays the same.</p>`,
      parts: [pct('Implied cost of equity kₑ', k), num('Share price after the announcement', Pn, '€'), mc('After the announcement the price …', ['rises', 'falls', 'stays the same'], dir), num(`Share price if ROE = ${P(roe2)}`, P2, '€')],
      sol: `<p>E₁ = ${M(E0)} × (1 + ${P(b0)} × ${P(roe)}) = ${S(E1)}; old D₁ = ${S(E1)} × (1 − ${P(b0)}) = ${S(E1 * (1 - b0))}</p><p>k<sub>e</sub> = ${S(E1 * (1 - b0))} / ${M(P0)} + ${P(b0)} × ${P(roe)} = ${SP(k)}</p><p>New: g = ${P(b1)} × ${P(roe)} = ${SP(b1 * roe)}; D₁ = ${S(E1)} × (1 − ${P(b1)}) = ${S(E1 * (1 - b1))}; P = ${S(E1 * (1 - b1))} / (${SP(k)} − ${SP(b1 * roe)}) = <b>€${S(Pn)}</b></p><p>ROE ${dir === 0 ? '>' : dir === 1 ? '<' : '='} k<sub>e</sub> → the price ${['rises', 'falls', 'stays the same'][dir]}.</p><p>c) E₁ = ${M(E0)} × (1 + ${P(b0)} × ${P(roe2)}) = ${S(E1b)}; g = ${SP(b1 * roe2)}; P = ${S(E1b * (1 - b1))} / (${SP(k)} − ${SP(b1 * roe2)}) = <b>€${S(P2)}</b></p>` }; }] },

{ id: 'rrroc', group: 'Growth', title: 'Reinvestment rate × ROC', short: 'Growth in operating income',
  when: 'Growth in EBIT or FCFF. If the return on capital changes, a second term is added. With negative ROC, forecast revenue and margins instead.',
  explain: `<p>The firm reinvests part of its after-tax operating income and earns ROC on it. If ROC also rises, this affects existing capital as well – this second term is often larger than the first.</p><p>HipHop (Lecture 3 Q2): RR = (25 + 15) / 100 = 40%, ROC = 100 / 800 = 12.5% → g = 5%. If ROC rises to 15%: 40% × 15% + (15% − 12.5%) / 12.5% = 26%. Read carefully whether “increase by 2.5%” means percentage points or a relative increase.</p>`,
  formula: [`g = RR × ROC`, `RR = ${fr('net CapEx + ΔWC', 'EBIT(1 − t)')} &nbsp;&nbsp; ROC = ${fr('EBIT(1 − t)', 'BV<sub>equity,t−1</sub> + BV<sub>debt,t−1</sub> − cash<sub>t−1</sub>')}`, `g = RR × ROC<sub>t</sub> + ${fr('ROC<sub>t</sub> − ROC<sub>t−1</sub>', 'ROC<sub>t−1</sub>')}`],
  prof: ['Questions will come on this: know sustainable growth both via ROE and via the reinvestment rate.', 'For ROC always use previous-year values in the denominator and subtract cash. Both are regularly forgotten.', 'The formula for a changing ROC works the same way with ROE.'],
  errors: ['Using current-year book values in the ROC denominator.', 'Leaving cash in invested capital.', 'Using pre-tax EBIT in RR or ROC.', 'Forgetting the second term when ROC rises.'],
  gens: [() => { const F = firm(), E = rnd(100, 500, 10), t = pick([0.25, 0.3]), nc = rnd(10, 120, 5), dw = rnd(-10, 40, 5), BE = rnd(300, 1200, 10), BD = rnd(100, 800, 10), C = rnd(20, 200, 10); const nop = E * (1 - t); if (nc + dw <= 0 || nc + dw >= nop) return null; const RR = (nc + dw) / nop, ROC = nop / (BE + BD - C), g = RR * ROC; const R2 = Math.round((ROC + rnd(0.01, 0.03, 0.005)) * 1000) / 1000, g2 = RR * R2 + (R2 - ROC) / ROC;
    return { text: `<p>${F} (€m): EBIT ${M(E)}, tax rate ${P(t)}, net CapEx ${M(nc)}, Δworking capital ${sg(dw)}. Balance sheet last year: equity ${M(BE)}, debt ${M(BD)}, cash ${M(C)}. Balance sheet this year: equity ${M(BE + rnd(20, 80, 5))}, debt ${M(BD + rnd(0, 50, 5))}.</p><p>For part d) management expects ROC to rise to ${P(R2)}.</p>`,
      parts: [pct('Reinvestment rate', RR), pct('ROC', ROC), pct('Expected growth g', g), pct('Growth with rising ROC', g2)],
      sol: `<p>NOPAT = ${M(E)} × (1 − ${P(t)}) = ${S(nop)}</p><p>RR = (${M(nc)} + ${sg(dw)}) / ${S(nop)} = ${SP(RR)}</p><p>ROC = ${S(nop)} / (${M(BE)} + ${M(BD)} − ${M(C)}) = ${SP(ROC)} (previous-year values)</p><p>g = ${SP(RR)} × ${SP(ROC)} = <b>${SP(g)}</b></p><p>With rising ROC: ${SP(RR)} × ${P(R2)} + (${P(R2)} − ${SP(ROC)}) / ${SP(ROC)} = <b>${SP(g2)}</b></p>` }; }] },

{ id: 'revforecast', group: 'Growth', title: 'Revenue forecast: market share & margin path', short: 'Young firms, negative ROC',
  when: 'Young or loss-making firms where RR × ROC does not work. Growth comes from market size, market share and a target margin (Lecture 3 Q1 SoftTech, Q3 InVideo).',
  explain: `<p><b>Market share:</b> first estimate the total market in n years, then apply the target market share to get the firm's target revenue. From that follows the geometric growth rate (CAGR).</p><p><b>Margin path:</b> roll revenue forward year by year with the given rates. The operating margin moves from today's to the target margin; unless stated otherwise, linearly, i.e. in equal steps. Operating income = revenue × margin.</p><p>SoftTech: market 2bn × 1.06<sup>10</sup> = 3.58bn; 8% of that = 286.5m; CAGR = (286.5 / 25)<sup>1/10</sup> − 1 = 27.6%.</p><p>InVideo: margin from −10% to 8% in 5 years → +3.6 percentage points a year. Revenue year 5 = 887.25m, operating income year 5 = 70.98m.</p>`,
  formula: [`Target revenue<sub>n</sub> = market share × market<sub>0</sub>(1 + g<sub>market</sub>)<sup>n</sup> &nbsp; CAGR = (${fr('target revenue<sub>n</sub>', 'revenue<sub>0</sub>')})<sup>1/n</sup> − 1`, `margin<sub>t</sub> = margin<sub>0</sub> + (margin<sub>target</sub> − margin<sub>0</sub>) × ${fr('t', 'n')} &nbsp; operating income<sub>t</sub> = revenue<sub>t</sub> × margin<sub>t</sub>`],
  prof: null,
  errors: ['Applying the market share to today\'s market instead of the future market.', 'Averaging arithmetically instead of geometrically.', 'Letting the margin jump to the target immediately instead of step by step.', 'Getting the starting margin wrong (loss / revenue is negative).'],
  gens: [
    () => { const F = firm(), R0 = rnd(10, 80, 1), M0 = rnd(1000, 5000, 100), gm = rnd(0.03, 0.08, 0.005), n = pick([5, 8, 10]), s = rnd(0.03, 0.1, 0.005); const Mn = M0 * Math.pow(1 + gm, n), Rn = s * Mn, cagr = Math.pow(Rn / R0, 1 / n) - 1; if (Rn <= R0 * 1.2) return null;
      return { text: `<p>${F} reported revenue of €${M(R0)}m last year. The total market was €${M(M0)}m and grows at ${P(gm)} a year for the next ${n} years. In ${n} years ${F} is expected to hold ${P(s)} of the market.</p>`,
        parts: [num(`Market size in ${n} years`, Mn, '€m'), num(`Revenue of ${F} in ${n} years`, Rn, '€m'), pct('Compounded annual growth rate (CAGR)', cagr)],
        sol: `<p>Market<sub>${n}</sub> = ${M(M0)} × ${S(1 + gm)}<sup>${n}</sup> = ${S(Mn)}</p><p>Revenue<sub>${n}</sub> = ${P(s)} × ${S(Mn)} = ${S(Rn)}</p><p>CAGR = (${S(Rn)} / ${M(R0)})<sup>1/${n}</sup> − 1 = <b>${SP(cagr)}</b></p>` }; },
    () => { const F = firm(), R0 = rnd(50, 300, 10), m0 = -rnd(0.03, 0.15, 0.01), mT = rnd(0.05, 0.15, 0.01), gr = [rnd(0.6, 1.0, 0.05), rnd(0.4, 0.75, 0.05), rnd(0.25, 0.5, 0.05), rnd(0.15, 0.3, 0.05)]; gr.push(gr[3]);
      const Rs = [], Ms = [], OIs = []; let R = R0; for (let t = 1; t <= 5; t++) { R = R * (1 + gr[t - 1]); const m = m0 + (mT - m0) * t / 5; Rs.push(R); Ms.push(m); OIs.push(R * m); }
      return { text: `<p>${F} reported an operating loss of €${M(-R0 * m0)}m on revenue of €${M(R0)}m. Expected revenue growth: year 1 ${P(gr[0])}, year 2 ${P(gr[1])}, year 3 ${P(gr[2])}, years 4 and 5 ${P(gr[3])} each. The pre-tax operating margin improves linearly to ${P(mT)} by year 5.</p>`,
        parts: [num('Revenue in year 5', Rs[4], '€m'), pct('Operating margin in year 2', Ms[1]), num('Operating income in year 3', OIs[2], '€m'), num('Operating income in year 5', OIs[4], '€m')],
        sol: `<p>Margin today = ${M(R0 * m0)} / ${M(R0)} = ${P(m0)}; step = (${P(mT)} − (${P(m0)})) / 5 = ${SP((mT - m0) / 5)} per year</p>${tbl(['Year', 'Revenue', 'Margin', 'Operating income'], Rs.map((r, i) => [i + 1, S(r), SP(Ms[i]), S(OIs[i])]), 1)}` }; }
  ] },

/* ===== Discount rates ===== */
{ id: 'capm', group: 'Discount rates', title: 'Cost of equity: CAPM, APT, multi-factor, proxy', short: 'Calculations always use CAPM',
  when: 'CAPM for every calculation. The other three models only come up as definition and classification questions.',
  explain: `${tbl(['Model', 'Formula', 'Factors', 'Theory content'], [['CAPM', 'r<sub>f</sub> + β(R<sub>m</sub> − r<sub>f</sub>)', 'one: the market', 'fully specified'], ['APT', 'r<sub>f</sub> + Σ β<sub>j</sub>(R<sub>j</sub> − r<sub>f</sub>)', 'several, unnamed', 'says they exist, not which'], ['Multi-factor', 'r<sub>f</sub> + Σ β<sub>j</sub> × Y<sub>j</sub>', 'several, named (macro)', 'APT made operational'], ['Proxy', 'a + b·proxy₁ + c·proxy₂', 'firm characteristics', 'none, pure empirics']])}<p>APT claims several factors but does not name them; they come from a factor analysis. Multi-factor models are APT with named macro variables (inflation, GDP growth, term structure). Proxy models have no risk-free rate and no beta, but a regression constant. Fama-French 3 and 5 belong here.</p><p>Alternative beta estimate: relative volatility = σ of the stock / average σ of all stocks.</p>`,
  formula: [`${ke} = ${rf} + β × MRP`],
  prof: ['Assume MRP = 5.5 if nothing is given (consistent with Lecture 5). Explicitly given values take priority – 4% for Embraer, 6% for Savoy.', 'CAPM must be second nature: k<sub>e</sub> = r<sub>f</sub> + β × MRP.', 'APT, multi-factor and proxy models are never applied in any course exercise – calculations always use CAPM. Expect definition and classification questions.'],
  errors: ['Multiplying β by R<sub>m</sub> instead of the premium R<sub>m</sub> − r<sub>f</sub>.', 'Not using 5.5% when no MRP is given.', 'Using the unlevered instead of the levered beta in CAPM.', 'Classifying Fama-French as a multi-factor model (it is a proxy model).'],
  gens: [
    () => { const F = firm(), r = rnd(0.02, 0.045, 0.0025), b = rnd(0.6, 1.6, 0.01), giv = Math.random() < 0.5, m = giv ? rnd(0.04, 0.065, 0.005) : 0.055, rm = r + m; const useRm = Math.random() < 0.4;
      return { text: `<p>${F} has an equity beta of ${B(b)}. The risk-free rate is ${P(r)}. ${giv ? (useRm ? `The expected market return is ${P(rm)}.` : `The market risk premium is ${P(m)}.`) : 'No market risk premium is given.'}</p>`,
        parts: [pct('Cost of equity', r + b * m)],
        sol: `<p>${giv ? (useRm ? `MRP = ${P(rm)} − ${P(r)} = ${P(m)}` : `MRP = ${P(m)}`) : 'MRP not given → 5.5%'}</p><p>k<sub>e</sub> = ${P(r)} + ${B(b)} × ${P(m)} = <b>${SP(r + b * m)}</b></p>` }; },
    () => { const Q = pick([['No risk-free rate, no beta; the formula starts with a regression constant.', 3], ['Several factors from a factor analysis of historical returns, with no economic meaning.', 1], ['Several named macro variables such as inflation, GDP growth and the term structure.', 2], ['A single factor; the model is fully specified.', 0], ['Fama-French three-factor model (size, book-to-market).', 3], ['A theory without content: it says there are several factors but not which ones.', 1]]);
      const opts = ['CAPM', 'APT', 'Multi-factor model', 'Proxy model'];
      return { text: `<p>Which model fits this description?</p><p><i>${Q[0]}</i></p>`, parts: [mc('Model', opts, Q[1])], sol: `<p>Correct: <b>${opts[Q[1]]}</b>. See the table above.</p>` }; }
  ] },

{ id: 'impliederp', group: 'Discount rates', title: 'Market risk premium: historical vs. implied', short: 'Backing the ERP out of market prices',
  when: 'Historical ERP: easy, but depends on the period, the proxy (T-bill or T-bond) and the averaging. Implied ERP: forward-looking, from today\'s index level.',
  explain: `<p>For the implied ERP you solve the index valuation equation for the return r and subtract the risk-free rate. Cash flows include dividends <i>and</i> buybacks. Slide example S&P 500: r ≈ 8.39%, ERP = 8.39% − 4.02% = 4.37%.</p><p>If the index rises faster than earnings, P/E rises. With payout and g unchanged, (r − g) must have fallen, so the ERP falls.</p>`,
  formula: [`Index = Σ<sub>t</sub> ${fr('CF<sub>t</sub>', '(1 + r)<sup>t</sup>')} + ${fr('TV', '(1 + r)<sup>n</sup>')} &nbsp;→&nbsp; ERP = r − ${rf}`, `Single stage: r = ${fr('CF<sub>1</sub>', 'index')} + g`, `${fr('P', 'E')} = payout × ${fr('1 + g', 'r − g')}`],
  prof: ['Quiz: index +20%, earnings +8% → implied ERP fell. P/E rose by 11.1%, so (r − g) fell by about 10%. With a constant r<sub>f</sub> the ERP falls. The word “meltdown” in the question is the trap – the numbers describe a rising market.'],
  errors: ['Falling for keywords like “meltdown” instead of reading the numbers.', 'Forgetting buybacks in the cash flow.', 'Reporting the implied return r as the ERP without subtracting r<sub>f</sub>.'],
  gens: [
    () => { const Ix = rnd(3000, 6000, 10), y = rnd(0.03, 0.05, 0.001), g = rnd(0.03, 0.06, 0.005), r0 = rnd(0.02, 0.045, 0.0025); const CF0 = Ix * y, CF1 = CF0 * (1 + g), r = CF1 / Ix + g;
      return { text: `<p>A stock index stands at ${M(Ix)}. Last year's dividends and buybacks were ${P(y)} of the index level. They grow at ${P(g)} forever. The risk-free rate is ${P(r0)}.</p>`,
        parts: [num('Cash flow next year CF₁', CF1), pct('Implied return r', r), pct('Implied ERP', r - r0)],
        sol: `<p>CF₀ = ${M(Ix)} × ${P(y)} = ${S(CF0)}; CF₁ = ${S(CF0)} × (1 + ${P(g)}) = ${S(CF1)}</p><p>r = ${S(CF1)} / ${M(Ix)} + ${P(g)} = ${SP(r)}</p><p>ERP = ${SP(r)} − ${P(r0)} = <b>${SP(r - r0)}</b></p>` }; },
    () => { const X = rnd(0.05, 0.25, 0.01), Y = rnd(0, 0.15, 0.01); if (Math.abs(X - Y) < 0.02) return null; const dPE = (1 + X) / (1 + Y) - 1, dRG = (1 + Y) / (1 + X) - 1, trap = X > Y && Math.random() < 0.6;
      return { text: `<p>${trap ? 'A commentator speaks of a “meltdown” in the markets. ' : ''}Over the last year the index rose by ${P(X)} and earnings rose by ${P(Y)}. Payout and long-term growth g are unchanged, as is r<sub>f</sub>.</p>`,
        parts: [pct('Change in P/E', dPE), pct('Change in (r − g)', dRG), mc('The implied ERP has …', ['fallen', 'risen', 'stayed the same'], X > Y ? 0 : 1)],
        sol: `<p>P/E new / P/E old = ${S(1 + X)} / ${S(1 + Y)} → ${SP(dPE)}</p><p>Since P/E = payout × (1 + g)/(r − g): (r − g) changes by 1 / ${S(1 + dPE)} − 1 = ${SP(dRG)}</p><p>With r<sub>f</sub> and g constant, the ERP has <b>${X > Y ? 'fallen' : 'risen'}</b>.${trap ? ' “Meltdown” is the trap – the numbers describe a rising market.' : ''}</p>` }; }
  ] },

{ id: 'levbeta', group: 'Discount rates', title: 'Unlevering & relevering beta', short: 'Course formula with debt beta',
  when: 'Whenever the capital structure changes or a beta is taken from comparable firms. Equity beta = levered beta, firm beta = unlevered beta.',
  explain: `<p>Leverage amplifies business risk. Unlevering removes this effect, relevering applies the new capital structure. The course assumes β<sub>cash</sub> = 0 and β<sub>debt</sub> = 0 unless stated otherwise. Always use D/E at market values.</p><p>Amlet (Lecture 4 Q3): peers with D/E 1.2, β<sub>E</sub> 1.55, β<sub>D</sub> 0.56, tax 35% → unlever with the debt-beta term; Amlet's own debt is risk-free, so relever with Hamada at D/E 0.4.</p>`,
  formula: [`${bL} = ${bU}[1 + (1 − t)${fr('D', 'E')}] − ${bD}(1 − t)${fr('D', 'E')} &nbsp; (course formula)`, `with ${bD} = 0: ${bL} = ${bU}[1 + (1 − t)D/E] &nbsp; (Hamada)`, `no tax rate given: ${bL} = ${bU}(1 + D/E)`],
  prof: ['Tax rate given → include (1 − t). Debt beta given → add the second term. No tax rate mentioned → β<sub>L</sub> = β<sub>u</sub>(1 + D/E), as in the Novell question.', 'Use the same formula in both directions. Unlevering with one formula and relevering with another is the most common mistake.', 'Beta of cash = 0, beta of debt = 0 – in the exam too.'],
  errors: ['Unlevering with one formula and relevering with another.', 'Using D/V instead of D/E.', 'Using book values instead of market values for D/E.', 'Dropping (1 − t) although a tax rate is given.'],
  gens: [() => { const F = firm(), v = pick(['tax', 'notax', 'bd']), bl = rnd(0.8, 1.8, 0.01), de = rnd(0.1, 0.8, 0.01), de2 = rnd(0.2, 1.2, 0.05), t = v === 'notax' ? 0 : pick([0.25, 0.3, 0.35]), bd = v === 'bd' ? rnd(0.1, 0.3, 0.05) : 0;
    const k1 = (1 - t) * de, k2 = (1 - t) * de2, bu = (bl + bd * k1) / (1 + k1), bn = bu * (1 + k2) - bd * k2;
    return { text: `<p>The observed equity beta of ${F} is ${B(bl)} at a D/E of ${P(de)} (market values). ${v === 'notax' ? 'The question says nothing about taxes.' : `The tax rate is ${P(t)}.`}${v === 'bd' ? ` The debt beta is ${B(bd)}.` : ''} The firm plans to change its D/E to ${P(de2)}.</p>`,
      parts: [num('Unlevered beta', bu), num('New levered beta', bn)],
      sol: `<p>Formula: ${v === 'notax' ? 'β<sub>L</sub> = β<sub>u</sub>(1 + D/E)' : v === 'bd' ? 'course formula with debt beta' : 'Hamada'}</p><p>β<sub>u</sub> = (${B(bl)}${bd ? ' + ' + B(bd) + ' × ' + S(k1) : ''}) / (1 + ${S(k1)}) = ${S(bu)}</p><p>β<sub>L,new</sub> = ${S(bu)} × (1 + ${S(k2)})${bd ? ' − ' + B(bd) + ' × ' + S(k2) : ''} = <b>${S(bn)}</b></p>` }; }] },

{ id: 'bottomup', group: 'Discount rates', title: 'Bottom-up beta, segments & cash', short: 'Value-weighted β, cash with beta 0',
  when: 'Firms with several business segments, acquisitions (Novell), or when the regression beta is useless (large standard errors, structural break).',
  explain: `<ol><li>Identify the businesses the firm operates in.</li><li>For each business, unlever the average beta of listed comparable firms.</li><li>Estimate the value of each business, e.g. revenue × peer EV/Sales (better than revenue weights).</li><li>Take the value-weighted average of the unlevered betas – cash enters the weighting with beta 0.</li><li>Relever with the firm's market D/E.</li></ol><p>Slide example Vale: β<sub>u</sub> = 0.844, relevered 1.15, k<sub>e</sub> = 11.23%. Novell (Lecture 4 Q2): (2 × 1.5 + 1 × 1.3) / 3 = 1.4333; financed with 1bn debt and no tax given → 1.4333 × (1 + 0.5) = 2.15.</p>`,
  formula: [`${bU},firm = Σ w<sub>i</sub> × β<sub>U,i</sub> + w<sub>cash</sub> × 0`, `β<sub>operating</sub> = ${fr('β<sub>firm</sub>', '1 − cash / total assets')}`],
  prof: ['The unlevered beta is the value-weighted average of the business segments, and cash enters with beta 0 – it is not stripped out.', 'Savoy: 60% hotel (1.25), 25% forestry (0.80), 15% cash (0) → β<sub>u</sub> = 0.95. Dropping cash and renormalising to 100% gives 1.1176. Then Hamada with D/E = 1.5 → 1.9475.', 'Backwards, when a firm beta is given: β<sub>operating</sub> = β<sub>firm</sub> / (1 − cash/total assets).'],
  errors: ['Dropping cash and renormalising the weights to 100% (Savoy: 1.1176 instead of 0.95).', 'Weighting by revenue instead of value.', 'Relevering with the peers\' D/E instead of the firm\'s own.'],
  gens: [
    () => { const F = firm(), segs = shuffle([['Hotels', 0.9, 1.3], ['Forestry', 0.6, 0.9], ['Software', 1.0, 1.4], ['Chemicals', 0.8, 1.1], ['Logistics', 0.7, 1.0], ['Retail', 0.7, 1.0], ['Media', 0.9, 1.3]]).slice(0, pick([2, 3]));
      const rows = segs.map(s => ({ n: s[0], v: rnd(100, 900, 10), b: rnd(s[1], s[2], 0.05) })), C = rnd(30, 250, 10), tot = rows.reduce((a, r) => a + r.v, 0) + C, bu = rows.reduce((a, r) => a + r.v / tot * r.b, 0), wr = rows.reduce((a, r) => a + r.v * r.b, 0) / (tot - C), de = rnd(0.2, 1.5, 0.05), t = pick([0.25, 0.3, 0.35]), bl = bu * (1 + (1 - t) * de);
      return { text: `<p>${F} consists of the following parts (market values, €m):</p>${tbl(['Segment', 'Value', 'Unlevered β'], [...rows.map(r => [r.n, M(r.v), B(r.b)]), ['Cash', M(C), '–']], 1)}<p>D/E (market values) ${P(de)}, tax rate ${P(t)}.</p>`,
        parts: [num('Unlevered beta of the firm', bu), num('Levered beta', bl)],
        sol: `<p>Total value = ${M(tot)}</p><p>β<sub>u</sub> = ${rows.map(r => `${M(r.v)}/${M(tot)} × ${B(r.b)}`).join(' + ')} + ${M(C)}/${M(tot)} × 0 = ${S(bu)}</p><p>β<sub>L</sub> = ${S(bu)} × (1 + (1 − ${P(t)}) × ${P(de)}) = <b>${S(bl)}</b></p><p>Renormalising without cash would give ${S(wr)} – the typical mistake.</p>` }; },
    () => { const F = firm(), bf = rnd(0.6, 1.2, 0.01), cs = rnd(0.05, 0.3, 0.01), bo = bf / (1 - cs);
      return { text: `<p>The unlevered beta of ${F} (including cash) is ${B(bf)}. Cash makes up ${P(cs)} of total assets.</p>`, parts: [num('Beta of the operating assets', bo)], sol: `<p>β<sub>operating</sub> = ${B(bf)} / (1 − ${P(cs)}) = <b>${S(bo)}</b></p>` }; }
  ] },

{ id: 'costdebt', group: 'Discount rates', title: 'Cost of debt', short: 'YTM, rating, synthetic rating',
  when: 'The cost of debt is the current borrowing rate, not the historical coupon. It includes default risk and today\'s level of interest rates.',
  explain: `<p>The three estimation routes, in this order:</p><ol><li><b>Yield to maturity</b> on traded bonds. Limit: not every firm has liquid long-term bonds.</li><li><b>Rating + default spread</b> from the rating table; with several bonds use the median rating.</li><li><b>Synthetic rating</b> if there are neither bonds nor a rating: via the interest coverage ratio.</li></ol><p>Adjustments for country risk, currency and macro differences come on top. NewTel (Lecture 4 Q1): 2,500 / 600 = 4.17 → BBB, spread 1% → k<sub>d</sub> = 6% + 1% = 7%.</p>`,
  formula: [`Interest coverage = ${fr('EBIT', 'interest expense')}`, `${kd} = ${rf} + default spread &nbsp;&nbsp; after tax: ${kd} × (1 − t)`],
  prof: ['Order: YTM → rating and spread → synthetic rating.', 'Coverage above 3 is usually considered healthy.', 'After tax: pre-tax cost × (1 − T). Country risk and currency and macro differences come on top.'],
  errors: ['Using the coupon on existing bonds as the cost of debt.', 'Forgetting (1 − t) in the WACC, or applying it twice.', 'Using net income instead of EBIT for coverage.'],
  gens: [() => { const F = firm(), r = rnd(0.02, 0.045, 0.0025), E = rnd(50, 500, 5), c0 = rnd(0.9, 10, 0.01), I = Math.round(E / c0 * 10) / 10, c = E / I, row = rateOf(c); if (RATING.some(x => isFinite(x[0]) && Math.abs(c - x[0]) < 0.03)) return null; const t = pick([0.25, 0.3]), cp = rnd(0.02, 0.07, 0.0025), k = r + row[2];
    return { text: `<p>${F} has no rating. EBIT €${M(E)}m, interest expense €${M(I)}m. Its old bank loans carry a coupon of ${P(cp)}. Risk-free rate ${P(r)}, tax rate ${P(t)}.</p>${ratingTable()}`,
      parts: [num('Interest coverage ratio', c), pct('Pre-tax cost of debt', k), pct('After-tax cost of debt', k * (1 - t))],
      sol: `<p>Coverage = ${M(E)} / ${M(I)} = ${S(c)} → rating ${row[1]}, spread ${nf(row[2] * 100, 2)}%</p><p>k<sub>d</sub> = ${P(r)} + ${nf(row[2] * 100, 2)}% = ${SP(k)} (the old coupon is irrelevant)</p><p>After tax: ${SP(k)} × (1 − ${P(t)}) = <b>${SP(k * (1 - t))}</b></p>` }; }] },

{ id: 'mvdebt', group: 'Discount rates', title: 'Market value of debt', short: 'Book debt as a coupon bond',
  when: 'The market value of debt cannot be observed (bank loans) and is needed for WACC weights or the equity bridge.',
  explain: `<p>Market value is usually close to book value, except in distress. Practical route: treat all book debt as one coupon bond. Coupon = interest expense, maturity = weighted average maturity, discount at the current cost of debt.</p>`,
  formula: [`MV<sub>debt</sub> = ${fr('C', 'r')}[1 − ${fr('1', '(1 + r)<sup>T</sup>')}] + ${fr('F', '(1 + r)<sup>T</sup>')}`, `<span class="fnote">C = interest expense, T = weighted average maturity, r = current cost of debt, F = book value</span>`],
  prof: ['NewTel example: interest 600, 6 years, 7% → 9.523bn from a book value of 10bn.'],
  errors: ['Discounting at the coupon rate instead of the current cost of debt.', 'Using the longest maturity instead of the weighted average maturity.', 'Forgetting the face value F at the end.'],
  gens: [() => { const F = firm(), Fv = rnd(1000, 12000, 100), C = Math.round(Fv * rnd(0.03, 0.07, 0.0025)), T = pick([3, 4, 5, 6, 7, 8, 10]), r = rnd(0.04, 0.09, 0.0025), mv = C * AF(r, T) + Fv / Math.pow(1 + r, T);
    return { text: `<p>${F} has bank debt with a book value of €${M(Fv)}m. Annual interest expense is €${M(C)}m, the weighted average maturity ${T} years. The current cost of debt is ${P(r)}.</p>`,
      parts: [num('Market value of debt', mv, '€m')],
      sol: `<p>${M(C)} × [1 − 1/${S(1 + r)}<sup>${T}</sup>] / ${P(r)} = ${S(C * AF(r, T))}</p><p>${M(Fv)} / ${S(1 + r)}<sup>${T}</sup> = ${S(Fv / Math.pow(1 + r, T))}</p><p>MV = <b>${S(mv)}</b></p>` }; }] },

{ id: 'wacc', group: 'Discount rates', title: 'WACC & hybrid securities', short: 'Market weights, net cash, preferred stock',
  when: 'Discount rate for FCFF with a stable capital structure. If the structure changes a lot, use APV instead.',
  explain: `<p>Always use market-value weights, never book values. With net cash (cash > debt) net debt is negative: the equity weight is above 1 and the debt contribution is negative. That is not a mistake (Embraer Part C: WACC 7.92%).</p><p>Preferred stock: cost = dividend / price; value of a perpetual preferred = dividend / k<sub>pref</sub>. Split convertibles into a debt and an equity component at market values.</p>`,
  formula: [`WACC = ${fr('E', 'E + D')}${ke} + ${fr('D', 'E + D')}${kd}(1 − T)`, `with preferred stock: + ${fr('PS', 'V')} × k<sub>pref</sub>, &nbsp; k<sub>pref</sub> = ${fr('dividend', 'price')}`],
  prof: ['Always market-value weights, never book values. With net cash the equity weight exceeds 1 and the debt contribution is negative – see Embraer Part C.', 'Match currency and horizon, use long-term government bonds for r<sub>f</sub>, adjust beta for leverage and operating risk, include country risk premiums, run a sensitivity analysis (Lecture 4 part 2, slide 22).', 'Preferred stock: dividend yield as its cost; for a perpetuity the value is dividend / k<sub>pref</sub>.'],
  errors: ['Using book equity as the weight.', 'Plugging in pre-tax k<sub>d</sub>, or multiplying an after-tax rate by (1 − T) again.', 'Treating a weight above 1 with net cash as a calculation error.'],
  gens: [
    () => { const F = firm(), sh = rnd(50, 400, 5), px = rnd(8, 60, 0.5), E = sh * px, Dr = Math.round(rnd(0.15, 0.9, 0.05) * E), bk = Math.round(E * rnd(0.3, 0.8, 0.05)), k = rnd(0.07, 0.13, 0.0025), d = rnd(0.03, 0.07, 0.0025), t = pick([0.25, 0.3]), V = E + Dr, W = E / V * k + Dr / V * d * (1 - t);
      return { text: `<p>${F}: ${M(sh)}m shares at €${M(px)}, book equity €${M(bk)}m. Market value of debt €${M(Dr)}m. k<sub>e</sub> = ${P(k)}, pre-tax cost of debt ${P(d)}, tax rate ${P(t)}.</p>`,
        parts: [pct('Equity weight E / (E + D)', E / V), pct('WACC', W)],
        sol: `<p>E = ${M(sh)} × ${M(px)} = ${S(E)} (market value, not book value)</p><p>E/V = ${S(E)} / ${S(V)} = ${SP(E / V)}</p><p>WACC = ${SP(E / V)} × ${P(k)} + ${SP(Dr / V)} × ${P(d)} × (1 − ${P(t)}) = <b>${SP(W)}</b></p>` }; },
    () => { const F = firm(), E = rnd(3000, 15000, 10), D = rnd(500, 3000, 10), C = D + rnd(200, 2000, 10), k = rnd(0.06, 0.11, 0.0005), da = rnd(0.03, 0.06, 0.0001), ND = D - C, V = E + ND, W = E / V * k + ND / V * da;
      return { text: `<p>${F} (€m): market value of equity ${M(E)}, gross debt ${M(D)}, cash ${M(C)}. The firm works with net debt. k<sub>e</sub> = ${P(k)}, <i>after-tax</i> cost of debt ${P(da)}.</p>`,
        parts: [pct('Equity weight E / (E + net debt)', E / V), pct('WACC', W)],
        sol: `<p>Net debt = ${M(D)} − ${M(C)} = ${S(ND)}; V = ${M(E)} + (${S(ND)}) = ${S(V)}</p><p>E/V = ${SP(E / V)} (above 100% – that is correct), D/V = ${SP(ND / V)}</p><p>WACC = ${SP(E / V)} × ${P(k)} + (${SP(ND / V)}) × ${P(da)} = <b>${SP(W)}</b> (k<sub>d</sub> is already after tax)</p>` }; },
    () => { const F = firm(), E = rnd(1000, 5000, 50), D = rnd(300, 2000, 50), npf = rnd(5, 30, 1), ppf = rnd(40, 120, 1), dv = r2(ppf * rnd(0.04, 0.08, 0.0025)), PS = npf * ppf, kp = dv / ppf, k = rnd(0.08, 0.12, 0.0025), d = rnd(0.04, 0.07, 0.0025), t = pick([0.25, 0.3]), V = E + D + PS, W = E / V * k + D / V * d * (1 - t) + PS / V * kp;
      return { text: `<p>${F} (€m): market value of equity ${M(E)}, market value of debt ${M(D)}. In addition, ${M(npf)}m preferred shares at €${M(ppf)} with a dividend of €${M(dv)} each. k<sub>e</sub> = ${P(k)}, pre-tax k<sub>d</sub> ${P(d)}, tax rate ${P(t)}.</p>`,
        parts: [pct('Cost of preferred stock', kp), pct('WACC', W)],
        sol: `<p>k<sub>pref</sub> = ${M(dv)} / ${M(ppf)} = ${SP(kp)}; value = ${M(npf)} × ${M(ppf)} = ${S(PS)}</p><p>V = ${S(V)}</p><p>WACC = ${SP(E / V)} × ${P(k)} + ${SP(D / V)} × ${P(d)} × (1 − ${P(t)}) + ${SP(PS / V)} × ${SP(kp)} = <b>${SP(W)}</b></p>` }; }
  ] },

/* ===== Emerging markets ===== */
{ id: 'rfforeign', group: 'Emerging markets', title: 'Risk-free rate in a foreign currency', short: 'Local rate minus default spread',
  when: 'Valuation in the local currency of a country with default risk.',
  explain: `<p>The local government bond rate is never risk-free, because it contains the sovereign's default risk. Subtract the default spread. Measure the spread via the same sovereign's USD bond against the US Treasury of the same maturity, via CDS, or via the rating.</p><p>Default spread routes: sovereign bond spread (country has USD/EUR bonds), CDS spread (minus the US CDS), rating-based (average of countries with the same rating). Brazil, January 2024: bond 2.16%, net CDS 1.81%, rating Ba2 2.21%.</p>`,
  formula: [`Default spread = yield on USD sovereign bond − yield on US Treasury`, `Default spread (CDS) = CDS<sub>country</sub> − CDS<sub>US</sub>`, `${rf},local = local government bond rate − default spread`],
  prof: ['The local nominal rate itself is never the risk-free rate, because it contains default risk.', 'Quiz Mexico: 7.25 − (5.25 − 4.00) = 6.'],
  errors: ['Using the local government bond rate directly as r<sub>f</sub>.', 'Measuring the spread against the wrong benchmark (different maturity or currency).', 'Not subtracting the US CDS when using CDS spreads.'],
  gens: [() => { const L = pick(COUNTRIES), loc = rnd(0.05, 0.12, 0.0025), us = rnd(0.035, 0.045, 0.0025), usd = us + rnd(0.005, 0.04, 0.0025), useCds = Math.random() < 0.35; let sp, txt;
    if (useCds) { const cu = rnd(0.002, 0.006, 0.0005), cl = cu + rnd(0.008, 0.035, 0.0005); sp = cl - cu; txt = `The 10-year CDS on ${L} trades at ${P(cl)}, the CDS on the US at ${P(cu)}.`; }
    else { sp = usd - us; txt = `A 10-year USD bond issued by ${L} yields ${P(usd)}; the 10-year US Treasury yields ${P(us)}.`; }
    return { text: `<p>The 10-year local-currency government bond of ${L} yields ${P(loc)}. ${txt}</p>`,
      parts: [pct('Default spread', sp), pct('Risk-free rate in local currency', loc - sp)],
      sol: `<p>Default spread = ${useCds ? 'CDS country − CDS US' : 'USD bond − Treasury'} = ${SP(sp)}</p><p>r<sub>f</sub> = ${P(loc)} − ${SP(sp)} = <b>${SP(loc - sp)}</b></p>` }; }] },

{ id: 'crp', group: 'Emerging markets', title: 'Country risk premium (CRP)', short: 'Approaches 1, 2 and 3',
  when: 'For any firm with business in an emerging market. Which approach depends on which volatilities are given.',
  explain: `${tbl(['Approach', 'When', 'Calculation'], [['1', 'Only the default spread is known', 'Total ERP = US ERP + default spread'], ['2 (slide 17)', 'σ of the country\'s equity market and of its government bond given', 'CRP = spread × σ<sub>equity</sub> / σ<sub>bond</sub>'], ['3 (slide 18)', 'σ of the country market and of the US market given', 'Total ERP = US ERP × σ<sub>country</sub> / σ<sub>US</sub>']])}<p>Brazil example: approach 1 → 7.66%; approach 2 → CRP 3.24%, total 8.74%; approach 3 → total 9.17%, CRP 3.67%.</p>`,
  formula: [`Approach 2: CRP = default spread × ${fr('σ<sub>equity</sub>', 'σ<sub>bond</sub>')}`, `Approach 3: total ERP = US ERP × ${fr('σ<sub>country</sub>', 'σ<sub>US</sub>')} &nbsp; → &nbsp; CRP = total ERP − US ERP`],
  prof: ['If the stock index is described as “x times as volatile as the government bond”, that is the input for approach 2.', 'Don\'t mix them up: approach 2 scales the spread, approach 3 scales the premium.', 'Sigma will be given in the exam. US ERP not given → 5.5%.', 'Savoy: CRP = 3% × 3 = 9%.'],
  errors: ['Mixing up approaches 2 and 3.', 'Inverting the volatility ratio (σ<sub>bond</sub> / σ<sub>equity</sub>).', 'Reporting the total ERP as the CRP in approach 3.'],
  gens: [() => { const L = pick(COUNTRIES), ds = rnd(0.01, 0.04, 0.0025), x = rnd(1.3, 3, 0.1), giv = Math.random() < 0.5, us = giv ? rnd(0.045, 0.06, 0.005) : 0.055, sl = rnd(0.2, 0.36, 0.01), su = rnd(0.14, 0.2, 0.01), c2 = ds * x, t3 = us * sl / su;
    return { text: `<p>The default spread of ${L} is ${P(ds)}. The stock index of ${L} is ${tidy(x, 1)} times as volatile as the country's government bond. The volatility of the equity market is ${P(sl)}, that of the US market ${P(su)}. ${giv ? `The US ERP is ${P(us)}.` : 'No US ERP is given.'}</p>`,
      parts: [pct('CRP, approach 2', c2), pct('Total ERP, approach 2', us + c2), pct('CRP, approach 3', t3 - us), mc('What does approach 3 scale?', ['the US ERP', 'the default spread', 'the risk-free rate'], 0)],
      sol: `<p>${giv ? '' : 'US ERP not given → 5.5%. '}Approach 2: CRP = ${P(ds)} × ${tidy(x, 1)} = ${SP(c2)}; total = ${P(us)} + ${SP(c2)} = ${SP(us + c2)}</p><p>Approach 3: total = ${P(us)} × ${P(sl)} / ${P(su)} = ${SP(t3)}; CRP = ${SP(t3)} − ${P(us)} = <b>${SP(t3 - us)}</b></p>` }; }] },

{ id: 'emke', group: 'Emerging markets', title: 'Cost of equity in emerging markets', short: 'Integrated is the default, λ beats everything',
  when: 'Cost of equity of a firm with country risk. Without any instruction use the integrated approach; with λ use the lambda approach.',
  explain: `${tbl(['Method', 'Formula', 'When'], [['2: Integrated', 'r<sub>f</sub> + β × (US ERP + CRP)', 'default according to the professor'], ['3: Lambda', 'r<sub>f</sub> + β × US ERP + λ × CRP', 'λ given or computed earlier'], ['1: Additive', 'r<sub>f</sub> + CRP + β × US ERP', 'for reference only']])}<p>λ measures the firm's exposure to country risk; in the exam via its revenue share. Embraer: λ = 0.27 → k<sub>e</sub> = 3.8% + 0.88 × 4% + 0.27 × 3.66% = 8.31%.</p><p>In the Embraer exercise the integrated formula is called “additive”. What matters is the formula, not the label.</p>`,
  formula: [`${ke} = ${rf} + β × (US ERP + CRP) &nbsp; (default)`, `${ke} = ${rf} + β × US ERP + λ × CRP &nbsp; (if λ is given)`],
  prof: ['The professor\'s default is the integrated approach (method 2).', 'If λ is given, method 3 beats everything – as in the Embraer example, whose k<sub>e</sub> of 8.31% later goes into the WACC.', 'In the exam, estimate λ via revenue exposure, not by regression.', 'MRP not given → 5.5%. Savoy: integrated with β 1.9475, MRP 6%, CRP 9% → 34.2125.'],
  errors: ['Using the additive approach when nothing asks for it.', 'Ignoring λ when it is given.', 'Plugging in the default spread instead of the CRP.', 'Using the unlevered instead of the levered beta.'],
  gens: [() => { const F = firm(), L = pick(COUNTRIES), r = rnd(0.02, 0.05, 0.0025), b = rnd(0.6, 1.8, 0.01), giv = Math.random() < 0.6, us = giv ? rnd(0.04, 0.06, 0.005) : 0.055, crp = rnd(0.01, 0.09, 0.0025), hasL = Math.random() < 0.45, lam = rnd(0.2, 1.2, 0.01);
    const k = hasL ? r + b * us + lam * crp : r + b * (us + crp);
    return { text: `<p>${F} operates in ${L}. r<sub>f</sub> = ${P(r)}, levered beta ${B(b)}, CRP of ${L} ${P(crp)}. ${giv ? `The US ERP is ${P(us)}.` : 'No market risk premium is given.'}${hasL ? ` Its revenue exposure gives λ = ${B(lam)}.` : ''}</p>`,
      parts: [mc('Which method?', ['Integrated: r<sub>f</sub> + β × (US ERP + CRP)', 'Lambda: r<sub>f</sub> + β × US ERP + λ × CRP', 'Additive: r<sub>f</sub> + CRP + β × US ERP'], hasL ? 1 : 0), pct('Cost of equity', k)],
      sol: `<p>${hasL ? 'λ given → lambda approach' : 'No instruction → integrated approach'}${giv ? '' : '; MRP not given → 5.5%'}</p><p>k<sub>e</sub> = ${hasL ? `${P(r)} + ${B(b)} × ${P(us)} + ${B(lam)} × ${P(crp)}` : `${P(r)} + ${B(b)} × (${P(us)} + ${P(crp)})`} = <b>${SP(k)}</b></p>` }; }] },

{ id: 'fx', group: 'Emerging markets', title: 'Currency & inflation', short: 'USD cost of capital in local currency',
  when: 'Cash flows are in local currency and the cost of capital is in USD (or vice versa). Nominal cash flows need nominal rates, real cash flows need real rates.',
  explain: `<p>Convert the cost of capital with the inflation differential. Implicit assumption: the real risk-free rate is the same everywhere and the premium scales with inflation. Alternative: build it from scratch with the nominal local r<sub>f</sub>. Nominal rates are the default.</p><p>Embraer: 8.31% in USD, inflation Brazil 6%, US 2% → 12.56% in BRL. With a real r<sub>f</sub> of 1.5% the real k<sub>e</sub> is 6.01%.</p>`,
  formula: [`k<sub>local</sub> = (1 + k<sub>USD</sub>) × ${fr('1 + π<sub>local</sub>', '1 + π<sub>US</sub>')} − 1`],
  prof: null,
  errors: ['Simply adding the inflation difference (only an approximation).', 'Inverting the ratio.', 'Discounting nominal cash flows at real rates.'],
  gens: [() => { const L = pick(COUNTRIES), k = rnd(0.06, 0.12, 0.0025), pl = rnd(0.03, 0.12, 0.005), pu = rnd(0.015, 0.03, 0.005), back = Math.random() < 0.35;
    if (back) { const kl = Math.round((((1 + k) * (1 + pl) / (1 + pu)) - 1) * 10000) / 10000; const ku = (1 + kl) * (1 + pu) / (1 + pl) - 1;
      return { text: `<p>The cost of capital of a firm in ${L} is ${P(kl)} in local currency. Inflation in ${L} ${P(pl)}, US inflation ${P(pu)}.</p>`, parts: [pct('Cost of capital in USD', ku)], sol: `<p>k<sub>USD</sub> = (1 + ${P(kl)}) × (1 + ${P(pu)}) / (1 + ${P(pl)}) − 1 = <b>${SP(ku)}</b></p>` }; }
    const kl = (1 + k) * (1 + pl) / (1 + pu) - 1;
    return { text: `<p>The cost of capital of a firm in ${L} is ${P(k)} in USD. Inflation in ${L} ${P(pl)}, US inflation ${P(pu)}.</p>`, parts: [pct('Cost of capital in local currency', kl)], sol: `<p>k<sub>local</sub> = (1 + ${P(k)}) × (1 + ${P(pl)}) / (1 + ${P(pu)}) − 1 = <b>${SP(kl)}</b></p><p>Simple addition would give ${SP(k + pl - pu)} – only an approximation.</p>` }; }] },

/* ===== Equity bridge ===== */
{ id: 'cash', group: 'Equity bridge', title: 'Cash & cost of net debt', short: 'Cash separately, as negative debt, or consolidated',
  when: 'Whenever the firm holds material cash. Default: leave cash out and add it at the end.',
  explain: `${tbl(['Approach', 'Procedure'], [['Cash separately (simplest)', 'Cash flows without interest income, beta of operating assets only, add cash at the end'], ['Gross debt', 'Gross D/E for beta and weights; add cash, subtract gross debt'], ['Net debt', 'Net D/E for beta and WACC; subtract net debt, do not add cash again'], ['Consolidated', 'Interest income in the cash flows; firm beta = weighted average with β<sub>cash</sub> = 0']])}<p>Discounting cash at the cost of equity undervalues it: in the slide example €200m of cash would only be worth €90m. Whether cash creates value depends on ROC vs. cost of capital: equal → neutral, below → wasting asset, above → potential value creator.</p><p>The net debt approach reduces the tax shield, because debt becomes smaller.</p>`,
  formula: [`k<sub>net debt</sub> = ${fr(kd + ' × gross debt − ' + rf + ' × cash', 'gross debt − cash')}`, `β<sub>firm</sub> = β<sub>operating</sub> × ${fr('V<sub>operating</sub>', 'V<sub>total</sub>')} + 0 × ${fr('cash', 'V<sub>total</sub>')}`],
  prof: ['Ignoring the cost of net debt overstates firm value.', 'The formula breaks down when cash exceeds gross debt – then use the gross debt approach.', 'Beta of cash = 0.'],
  errors: ['Using the cost-of-net-debt formula when cash > gross debt.', 'Discounting cash at the cost of equity.', 'Adding cash again in the net debt approach (double counting).'],
  gens: [
    () => { const F = firm(), d = rnd(0.05, 0.09, 0.0025), r = rnd(0.02, 0.045, 0.0025), D = rnd(300, 1000, 10), C = rnd(50, Math.floor(D * 0.7 / 10) * 10, 10), k = (d * D - r * C) / (D - C);
      return { text: `<p>${F}: gross debt €${M(D)}m at ${P(d)}, cash €${M(C)}m invested at the risk-free rate of ${P(r)}.</p>`, parts: [pct('Cost of net debt', k)], sol: `<p>(${P(d)} × ${M(D)} − ${P(r)} × ${M(C)}) / (${M(D)} − ${M(C)}) = <b>${SP(k)}</b></p><p>Slide example: 7%, 5%, 400, 200 → 9%.</p>` }; },
    () => { const F = firm(), V = rnd(800, 2000, 50), C = rnd(100, 500, 50), b = rnd(0.8, 1.4, 0.05), r = rnd(0.03, 0.05, 0.0025), m = 0.055, ko = r + b * m, NI = Math.round(V * ko * 10) / 10, Vx = NI / ko, bf = b * Vx / (Vx + C), kf = r + bf * m, earn = NI + r * C, vc = earn / kf;
      return { text: `<p>${F} has operating assets that earn €${M(NI)}m a year in perpetuity (beta ${B(b)}), plus €${M(C)}m of cash invested at the risk-free rate of ${P(r)}. MRP 5.5%, no reinvestment.</p>`,
        parts: [num('Value of the operating assets', Vx, '€m'), num('Beta of the firm (consolidated)', bf), num('Firm value, consolidated', vc, '€m')],
        sol: `<p>k<sub>operating</sub> = ${P(r)} + ${B(b)} × 5.5% = ${SP(ko)} → V<sub>op</sub> = ${M(NI)} / ${SP(ko)} = ${S(Vx)}</p><p>β<sub>firm</sub> = ${B(b)} × ${S(Vx)} / ${S(Vx + C)} = ${S(bf)} → k<sub>e</sub> = ${SP(kf)}</p><p>Total earnings = ${M(NI)} + ${P(r)} × ${M(C)} = ${S(earn)}; value = ${S(earn)} / ${SP(kf)} = <b>${S(vc)}</b></p><p>Separately: ${S(Vx)} + ${M(C)} = ${S(Vx + C)}. Both routes give almost the same value as long as the beta is weighted correctly.</p>` }; }
  ] },

{ id: 'holdings', group: 'Equity bridge', title: 'Holdings & minority interest', short: 'Consolidated or not?',
  when: 'The firm holds stakes in other firms or has subsidiaries with outside shareholders. Very likely an exam question.',
  explain: `<p>The only question: is the subsidiary already in the numbers you are valuing?</p><p><b>Minority holdings → add.</b> The parent's stakes in other firms that are not consolidated. They are missing from the numbers.</p><p><b>Minority interest → subtract.</b> Outside shareholders' share of a consolidated subsidiary. It sits 100% in firm value although the parent owns only part of it.</p><p>Types: minority passive (dividends only, fair value), minority active (equity method), majority active (consolidated, minority interest in equity). EcoBuild (Lecture 6 Q1): add 25% × 960 for ForEverHome, subtract 10% × 1,680 for MadHouse.</p>`,
  formula: [`Minority interest (market) = minority interest (balance sheet) × sector P/BV`, `Equity of the holding = firm value − debt + cash; stake = equity × ownership share`],
  prof: ['Not the ownership percentage determines the direction, but consolidation. First check whether “consolidated” or “not consolidated” is stated – this note decides the sign.', 'Simca: parent owns 75% of LightEat, but “parent company financials (not consolidated)” → add. LightEat 600 − 300 + 100 = 400, 75% of it = 300; Simca 1,500 − 500 + 200 = 1,200; total 1,500 / 100 shares = 15.', 'Never use book value: estimate intrinsic value, or book value × sector P/BV.', 'If the holding already reports the parent\'s share as earnings (e.g. 30 at a 30% stake), do not multiply by the share again. If it reports 100, use 100 × 0.3.'],
  errors: ['Deciding the direction by the percentage instead of by consolidation.', 'Using book value instead of market value.', 'Forgetting the subsidiary\'s debt or cash.', 'Multiplying earnings that are already reported pro rata by the ownership share again.'],
  gens: [
    () => { const F = firm(), S2 = firm(), sv = rnd(300, 900, 10), sd = rnd(100, Math.floor(sv * 0.6 / 10) * 10, 10), sc = rnd(20, 200, 10), q = pick([0.3, 0.4, 0.51, 0.6, 0.75, 0.8]), pv = rnd(1000, 3000, 50), pd = rnd(200, 900, 10), pc = rnd(50, 300, 10), sh = rnd(50, 300, 10), se = sv - sd + sc, part = se * q, pe = pv - pd + pc;
      return { text: `<p>${F} owns ${P(q)} of ${S2}. The figures for ${F} are <b>parent company financials (not consolidated)</b>: firm value ${M(pv)}, debt ${M(pd)}, cash ${M(pc)}. ${S2}: firm value ${M(sv)}, debt ${M(sd)}, cash ${M(sc)} (€m). ${M(sh)}m shares.</p>`,
        parts: [mc(`The stake in ${S2} is …`, ['added', 'subtracted'], 0), num(`Parent's share of ${S2}'s equity`, part, '€m'), num('Value per share', (pe + part) / sh, '€')],
        sol: `<p>Not consolidated → add, regardless of how large the stake is.</p><p>Equity ${S2} = ${M(sv)} − ${M(sd)} + ${M(sc)} = ${S(se)}; × ${P(q)} = ${S(part)}</p><p>Equity parent = ${M(pv)} − ${M(pd)} + ${M(pc)} = ${S(pe)}</p><p>(${S(pe)} + ${S(part)}) / ${M(sh)} = <b>€${S((pe + part) / sh)}</b></p>` }; },
    () => { const F = firm(), fv = rnd(1500, 4000, 50), d = rnd(300, 1200, 10), c = rnd(50, 400, 10), mi = rnd(50, 300, 10), pb = rnd(1.2, 3, 0.1), sh = rnd(50, 300, 10), mim = mi * pb, eq = fv - d + c - mim;
      return { text: `<p>${F} publishes <b>consolidated financials</b>. A subsidiary in which ${F} holds ${P(rnd(0.55, 0.9, 0.05))} is fully consolidated. Firm value (from the consolidated figures) ${M(fv)}, debt ${M(d)}, cash ${M(c)}, minority interest on the balance sheet ${M(mi)} (€m). The P/BV of the subsidiary's sector is ${tidy(pb, 1)}. ${M(sh)}m shares.</p>`,
        parts: [mc('Minority interest is …', ['subtracted', 'added'], 0), num('Minority interest at market value', mim, '€m'), num('Value per share', eq / sh, '€')],
        sol: `<p>Consolidated → the subsidiary sits 100% in firm value, the outside share has to come out.</p><p>MI = ${M(mi)} × ${tidy(pb, 1)} = ${S(mim)}</p><p>Equity = ${M(fv)} − ${M(d)} + ${M(c)} − ${S(mim)} = ${S(eq)}; per share <b>€${S(eq / sh)}</b></p>` }; }
  ] },

{ id: 'options', group: 'Equity bridge', title: 'Employee options & share count', short: 'Four approaches compared',
  when: 'The firm has granted options to management or employees. Multiple-choice questions come up here.',
  explain: `${tbl(['Approach', 'Numerator', 'Denominator'], [['Without options', 'equity', 'shares'], ['Treasury stock', 'equity + options × strike', 'shares + options'], ['Option valuation', 'equity − option value', 'shares'], ['Diluted shares', 'equity', 'shares + options']])}<p><b>Diluted</b> counts all options as exercised but ignores the cash inflow – it overstates dilution and gives the lowest value. <b>Treasury stock</b> adds the exercise proceeds, is always above diluted, ignores time value. <b>Option valuation</b> (Damodaran) only subtracts and divides by the original share count; it captures time value but depends on model assumptions. Future grants go into the cash flows as an expense.</p>`,
  formula: [`Treasury stock: ${fr('equity + options × strike', 'shares + options')}`, `Option valuation: ${fr('equity − option value', 'shares')}`],
  prof: ['Revision example Question 4 (Lecture 4–6, Part 2) = ABV, Lecture 6 Q2: equity 1,850, 200m shares, 50m options, strike 6, option value 5 → without 9.25; treasury 8.60; option valuation 8.00; diluted 7.40.', 'Most common trap: with option valuation, do not divide by the diluted share count.', 'Counter-intuitive and often tested: with out-of-the-money options the value per share can rise under the treasury stock approach, because the exercise proceeds outweigh dilution. If they are ignored, they are treated as non-existent.', 'TechNova (Lecture 6) is marked as an exam question on the slide.'],
  errors: ['Dividing by shares + options under option valuation.', 'Forgetting the exercise proceeds under the treasury stock approach.', 'Assuming options always reduce value per share.'],
  gens: [() => { const F = firm(), E = rnd(800, 3000, 10), N = rnd(100, 400, 10), O = rnd(10, Math.floor(N * 0.3 / 5) * 5, 5), px = E / N, K = r2(px * rnd(0.5, 1.2, 0.05)), dil = E / (N + O), Ov = r2(rnd(0.1, 0.85, 0.05) * Math.min(dil, px)); if (Ov <= 0) return null; const a = E / N, ts = (E + O * K) / (N + O), ov = (E - O * Ov) / N;
    const q = pick([['Which approach always gives the lowest value?', ['Diluted shares', 'Treasury stock', 'Option valuation', 'Without options'], 0], ['Under which approach do you divide by the original share count even though options exist?', ['Option valuation', 'Treasury stock', 'Diluted shares', 'none'], 0], ['Which approach captures the time value of the options?', ['Option valuation', 'Treasury stock', 'Diluted shares', 'Without options'], 0]]);
    return { text: `<p>${F}: equity value €${M(E)}m, ${M(N)}m shares. Employees hold ${M(O)}m options with a strike of €${M(K)}. The value of one option (Black-Scholes) is €${M(Ov)}.</p>`,
      parts: [num('Value per share without options', a, '€'), num('Treasury stock', ts, '€'), num('Option valuation', ov, '€'), num('Diluted shares', dil, '€'), mc(q[0], q[1], q[2])],
      sol: `<p>Without: ${M(E)} / ${M(N)} = ${S(a)}</p><p>Treasury stock: (${M(E)} + ${M(O)} × ${M(K)}) / (${M(N)} + ${M(O)}) = ${S(ts)}${K > px ? ' – options out of the money, the value is even above “without options”' : ''}</p><p>Option valuation: (${M(E)} − ${M(O)} × ${M(Ov)}) / ${M(N)} = ${S(ov)}</p><p>Diluted: ${M(E)} / (${M(N)} + ${M(O)}) = ${S(dil)}</p><p>Question: <b>${q[1][q[2]]}</b></p>` }; }] },

{ id: 'otherassets', group: 'Equity bridge', title: 'Other assets, preferred stock, goodwill & control', short: 'What to add, what to subtract',
  when: 'Getting from the value of operating assets to ordinary equity. Marked as “important for the exam” on the slide.',
  explain: `<p><b>Add:</b> unutilised assets (vacant land, empty property) at market value, cash, non-consolidated holdings at fair value. <b>Subtract:</b> debt, minority interest, contingent liabilities (lawsuits), preferred stock (value = dividend / k<sub>pref</sub>; Noname: 25 / 14% = 178.57) and the PV of deferred tax liabilities. <b>Do not add:</b> assets that already generate cash flows (factories, operating property) – that would double count.</p><p>Intangibles are usually already in the cash flows. Goodwill is not an asset but a plug; if it comes from overpaying, it lowers ROC.</p><p>Contractual commitments (Netflix): discount at the pre-tax k<sub>d</sub> and treat as debt. Netflix then looks more levered and much more profitable (operating income $348m → $2,541m).</p>`,
  formula: [`Ordinary equity = V<sub>operating</sub> + cash + holdings (FV) + unutilised assets − debt − minority interest − contingent liabilities − preferred stock − PV deferred taxes`, `Goodwill = purchase price − fair value of identifiable net assets`, `Value of control = P(management is changed) × (V<sub>optimal</sub> − V<sub>status quo</sub>)`],
  prof: ['“Other assets” is marked as important for the exam on the slide.', 'Always fair value instead of book value. If P/B is given: book value × P/B = fair value.'],
  errors: ['Adding operating property on top.', 'Valuing unutilised assets at book value.', 'Forgetting contingent liabilities.', 'Forgetting to subtract preferred stock when ordinary equity is asked for.'],
  gens: [
    () => { const F = firm(), V = rnd(1500, 5000, 50), C = rnd(50, 400, 10), hb = rnd(50, 300, 10), pb = rnd(1.2, 2.5, 0.1), lm = rnd(20, 200, 10), lb = Math.round(lm * rnd(0.3, 0.7, 0.1)), cl = rnd(10, 150, 5), D = rnd(300, 1500, 10), fab = rnd(100, 600, 10), sh = rnd(50, 300, 10); const eq = V + C + hb * pb + lm - cl - D;
      return { text: `<p>${F} (€m): value of operating assets from the DCF ${M(V)}, cash ${M(C)}, debt ${M(D)}. A non-consolidated minority holding is on the balance sheet at ${M(hb)}; the sector P/BV is ${tidy(pb, 1)}. A vacant plot of land has a book value of ${M(lb)} and a market value of ${M(lm)}. An ongoing lawsuit is expected to cost ${M(cl)}. The production halls have a book value of ${M(fab)}. ${M(sh)}m shares.</p>`,
        parts: [num('Equity value', eq, '€m'), num('Value per share', eq / sh, '€')],
        sol: `<p>Equity = ${M(V)} + ${M(C)} + ${M(hb)} × ${tidy(pb, 1)} + ${M(lm)} − ${M(cl)} − ${M(D)} = <b>${S(eq)}</b></p><p>The production halls already generate cash flows and are in the DCF value. The land at market value.</p><p>Per share: <b>€${S(eq / sh)}</b></p>` }; },
    () => { const F = firm(), V = rnd(1000, 5000, 50), D = rnd(200, 1500, 10), dv = rnd(10, 60, 1), kp = rnd(0.08, 0.15, 0.005), dtl = rnd(50, 400, 10), pref = dv / kp, eq = V - D - pref - dtl;
      return { text: `<p>${F} (€m): firm value from the DCF ${M(V)}, market value of debt ${M(D)}. Its preferred stock pays a constant dividend of ${M(dv)} a year; similar preferred stock yields ${P(kp)}. The present value of the deferred tax liability is ${M(dtl)}.</p>`,
        parts: [num('Value of preferred stock', pref, '€m'), num('Value of ordinary equity', eq, '€m')],
        sol: `<p>Preferred = ${M(dv)} / ${P(kp)} = ${S(pref)}</p><p>Ordinary equity = ${M(V)} − ${M(D)} − ${S(pref)} − ${M(dtl)} = <b>${S(eq)}</b></p>` }; },
    () => { const F = firm(), T = firm(), pp = rnd(500, 3000, 10), na = Math.round(pp * rnd(0.5, 0.9, 0.05)), p = rnd(0.1, 0.6, 0.05), vs = rnd(500, 2000, 10), vo = vs + rnd(50, 500, 10);
      return { text: `<p>${F} buys ${T} for €${M(pp)}m. The fair value of ${T}'s identifiable net assets is €${M(na)}m.</p><p>For another firm, the value under current management is €${M(vs)}m and under optimal management €${M(vo)}m. You estimate the probability of changing management at ${P(p)}.</p>`,
        parts: [num('Goodwill', pp - na, '€m'), num('Value of control', p * (vo - vs), '€m')],
        sol: `<p>Goodwill = ${M(pp)} − ${M(na)} = <b>${S(pp - na)}</b></p><p>Value of control = ${P(p)} × (${M(vo)} − ${M(vs)}) = <b>${S(p * (vo - vs))}</b></p>` }; }
  ] },

/* ===== Multiples ===== */
{ id: 'pe', group: 'Multiples', title: 'P/E', short: 'Trailing vs. forward',
  when: 'Mature, profitable firms. Sensitive to accounting choices and to differences in leverage.',
  explain: `<p>The fundamental P/E follows from the Gordon model. Payout = D<sub>0</sub>/E<sub>0</sub>. With E<sub>0</sub> in the denominator you get the trailing P/E, with E<sub>1</sub> the forward P/E – then the factor (1 + g) drops out.</p>`,
  formula: [`Trailing: ${fr('P<sub>0</sub>', 'E<sub>0</sub>')} = payout × ${fr('1 + g', ke + ' − g')}`, `Forward: ${fr('P<sub>0</sub>', 'E<sub>1</sub>')} = ${fr('payout', ke + ' − g')}`],
  prof: ['The professor likes P/E, PEG, EV/EBITDA and P/BV. Lecture 7 requires at least three multiples.', 'If you leave (1 + g) in the forward P/E, you are too high by exactly that factor.'],
  errors: ['Leaving (1 + g) in the forward P/E.', 'Mixing up payout and retention.', 'Comparing firms with very different leverage on P/E.'],
  gens: [() => { const F = firm(), pay = rnd(0.3, 0.7, 0.05), g = rnd(0.02, 0.06, 0.005), k = Math.round((g + rnd(0.03, 0.07, 0.005)) * 1000) / 1000, eps = rnd(1, 8, 0.05), tr = pay * (1 + g) / (k - g), fw = pay / (k - g);
    return { text: `<p>${F}: last year's EPS €${M(eps)}, payout ratio ${P(pay)}, long-term growth ${P(g)}, k<sub>e</sub> = ${P(k)}.</p>`,
      parts: [num('Trailing P/E', tr), num('Forward P/E', fw), num('Justified price P₀', tr * eps, '€')],
      sol: `<p>Trailing = ${P(pay)} × (1 + ${P(g)}) / (${P(k)} − ${P(g)}) = ${S(tr)}</p><p>Forward = ${P(pay)} / (${P(k)} − ${P(g)}) = ${S(fw)}</p><p>P₀ = ${S(tr)} × ${M(eps)} = <b>€${S(tr * eps)}</b></p>` }; }] },

{ id: 'peg', group: 'Multiples', title: 'PEG', short: 'P/E relative to growth',
  when: 'Comparing firms with different growth. A PEG around 1 is considered fair. Short formula if P/E and g are given; long formula if payout, k<sub>e</sub> and n are given.',
  explain: `<p>The observed PEG divides P/E by g as a percentage number. The justified PEG follows from the two-stage DCF (Lecture 7 slide 31), which also gives the P/E. If the observed PEG is above the justified one, the stock is relatively expensive. For the comparison, use g as a percentage number both times.</p>`,
  formula: [`Observed: PEG = ${fr('P/E', 'g in %')}`, `PE = ${fr('payout (1 + g)', 'r − g')}[1 − ${fr('(1 + g)<sup>n</sup>', '(1 + r)<sup>n</sup>')}] &nbsp;&nbsp; PEG = ${fr('PE', 'g')}`],
  prof: ['Observed PEG: P/E ÷ g, with g as a percentage number. A P/E of 40 at 9% growth gives 4.4 – not 444.', 'If the observed PEG is above the justified PEG, the stock is relatively expensive.'],
  errors: ['Using g as a decimal (444 instead of 4.4).', 'Comparing observed and justified PEG with different conventions for g.', 'Forgetting the comparison at the end.'],
  gens: [() => { const F = firm(), pay = rnd(0.2, 0.6, 0.05), gp = rnd(5, 20, 0.5), g = gp / 100, r = Math.round((g + rnd(0.01, 0.05, 0.005)) * 1000) / 1000, n = pick([5, 8, 10]), pej = pay * (1 + g) / (r - g) * (1 - Math.pow((1 + g) / (1 + r), n)), pego = Math.round(pej * rnd(0.6, 1.5, 0.05) * 10) / 10; if (Math.abs(pego - pej) / pej < 0.04) return null; const po = pego / gp, pj = pej / gp;
    return { text: `<p>${F} trades at a P/E of ${tidy(pego, 1)}. Expected EPS growth ${tidy(gp, 1)}% for ${n} years, payout ratio ${P(pay)}, k<sub>e</sub> = ${P(r)}.</p>`,
      parts: [num('Observed PEG', po), num('Justified P/E (two-stage formula)', pej), num('Justified PEG', pj), mc('The stock is …', ['relatively expensive', 'relatively cheap'], po > pj ? 0 : 1)],
      sol: `<p>Observed: ${tidy(pego, 1)} / ${tidy(gp, 1)} = ${S(po)}</p><p>P/E = ${P(pay)} × (1 + ${tidy(gp, 1)}%) / (${P(r)} − ${tidy(gp, 1)}%) × [1 − (${S(1 + g)}/${S(1 + r)})<sup>${n}</sup>] = ${S(pej)}</p><p>Justified: ${S(pej)} / ${tidy(gp, 1)} = ${S(pj)}</p><p>${S(po)} ${po > pj ? '>' : '<'} ${S(pj)} → <b>relatively ${po > pj ? 'expensive' : 'cheap'}</b></p>` }; }] },

{ id: 'pbv', group: 'Multiples', title: 'P/BV', short: 'Justified P/BV, verdict, link to P/E',
  when: 'Asset-intensive industries and banks. Undervalues firms with many intangibles.',
  explain: `<p>From the Gordon model with g = ROE × (1 − payout) it follows that ROE × payout = ROE − g. Both versions are identical as long as g comes from the sustainable growth relationship. If g is given externally, use the first version.</p><p>It follows that P/BV > 1 exactly when ROE > k<sub>e</sub>.</p><p><b>Link to P/E:</b> P/B = ${fr('P', 'E')} × ${fr('E', 'B')} = P/E × ROE. A low P/E with a high P/B therefore means: high ROE, but the market expects little growth or sees high risk (Lecture 7 Q2).</p>`,
  formula: [`${fr('P', 'BV')} = ${fr('ROE × payout', ke + ' − g')} = ${fr('ROE − g', ke + ' − g')}`, `P/B = ROE × P/E`],
  prof: ['The result is the justified P/BV, not the verdict. The stock is only undervalued if the actual P/BV is below it – this comparison step is often forgotten.', 'P/BV > 1 exactly when ROE > k<sub>e</sub>; at ROE = k<sub>e</sub> P/BV is exactly 1.'],
  errors: ['Stopping at the justified P/BV without comparing it with the actual one.', 'Using the (ROE − g) version when g is given externally.', 'Getting the comparison the wrong way round.'],
  gens: [
    () => { const F = firm(), roe = rnd(0.06, 0.22, 0.01), pay = rnd(0.3, 0.8, 0.05), g = roe * (1 - pay), k = Math.round((g + rnd(0.02, 0.06, 0.0025)) * 400) / 400, pj = roe * pay / (k - g), pa = r2(pj * rnd(0.6, 1.5, 0.05)); if (Math.abs(pa - pj) / pj < 0.04) return null;
      return { text: `<p>${F}: ROE ${P(roe)}, payout ratio ${P(pay)}, k<sub>e</sub> = ${P(k)}. The stock trades at ${M(pa)} times book value.</p>`,
        parts: [pct('Sustainable growth g', g), num('Justified P/BV', pj), mc('The stock is …', ['undervalued', 'overvalued'], pa < pj ? 0 : 1)],
        sol: `<p>g = ${P(roe)} × (1 − ${P(pay)}) = ${SP(g)}</p><p>P/BV = ${P(roe)} × ${P(pay)} / (${P(k)} − ${SP(g)}) = ${S(pj)}</p><p>Actual ${M(pa)} ${pa < pj ? '<' : '>'} ${S(pj)} → <b>${pa < pj ? 'undervalued' : 'overvalued'}</b></p>` }; },
    () => { const F = firm(), roe = rnd(0.05, 0.3, 0.01), pe = rnd(6, 30, 0.5), pb = roe * pe;
      return { text: `<p>${F} has an ROE of ${P(roe)} and trades at a P/E of ${tidy(pe, 1)}.</p>`,
        parts: [num('P/B', pb), mc('Which firms have a low P/E but a high P/B?', ['High ROE, but low growth or high risk', 'Low ROE and high growth', 'Low ROE and low risk', 'High growth and low risk'], 0)],
        sol: `<p>P/B = ROE × P/E = ${P(roe)} × ${tidy(pe, 1)} = <b>${S(pb)}</b></p><p>A high P/B requires a high ROE; a low P/E means the market expects little growth or sees high risk.</p>` }; }
  ] },

{ id: 'evebitda', group: 'Multiples', title: 'EV/EBITDA & applying multiples', short: 'Comparing across capital structures',
  when: 'Comparing firms with different leverage or capital-intensive firms. There is no fundamental formula in the course – expect conceptual questions.',
  explain: `<p>Steps: choose suitable multiples (at least three), collect true peers with similar risk and growth, remove outliers, take the median or average, apply it to the target's metric.</p><p><b>Average or median?</b> Use what the question asks for (Kenneth Cole, Lecture 7 Q1: average). Without an instruction, the median is more robust to outliers.</p><p>A P/E multiple gives the share price directly (× EPS). EV/EBITDA gives enterprise value: add excess cash, subtract debt, divide by shares.</p><p>Drivers of all multiples (slide 40): lower risk, higher growth, higher profitability → higher multiple. EV/Sales and P/S when earnings are negative or very volatile.</p>`,
  formula: [`EV = market value of equity + market value of debt`, `Price<sub>P/E</sub> = P/E × EPS &nbsp;&nbsp; Price<sub>EV/EBITDA</sub> = ${fr('EV/EBITDA × EBITDA + cash − debt', 'shares')}`],
  prof: ['Capital-structure neutral, unlike P/E – that is why it is comparable across firms with different leverage.', 'Weakness: ignores depreciation and taxes.', 'The professor likes P/E, PEG, EV/EBITDA and P/BV.'],
  errors: ['Subtracting debt but forgetting cash on the way from EV to equity.', 'Taking the median when the question asks for the average (or vice versa).', 'Comparing P/E across firms with very different leverage.'],
  gens: [() => { const F = firm(), peers = shuffle(FIRMS.filter(x => x !== F)).slice(0, 5), pe = peers.map(() => rnd(10, 25, 0.1)), ev = peers.map(() => rnd(5, 14, 0.1)); if (Math.random() < 0.4) ev[pick([0, 1, 2, 3, 4])] = rnd(25, 35, 0.1);
    const useAvg = Math.random() < 0.5, lab = useAvg ? 'average' : 'median', stat = a => useAvg ? a.reduce((x, y) => x + y, 0) / a.length : a.slice().sort((x, y) => x - y)[2];
    const mPE = stat(pe), mEV = stat(ev), eps = rnd(0.8, 5, 0.05), EB = rnd(30, 400, 0.1), C = rnd(10, 300, 5), D = rnd(0, 300, 1), sh = rnd(10, 200, 1), p1 = mPE * eps, EVt = mEV * EB, p2 = (EVt + C - D) / sh;
    return { text: `<p>Peers of ${F}:</p>${tbl(['Peer', 'P/E', 'EV/EBITDA'], peers.map((p, i) => [p, tidy(pe[i], 1), tidy(ev[i], 1)]), 1)}<p>${F}: EPS €${M(eps)}, EBITDA €${tidy(EB, 1)}m, excess cash €${M(C)}m, debt €${M(D)}m, ${M(sh)}m shares. Use the <b>${lab}</b> multiples.</p>`,
      parts: [num('Share price from P/E', p1, '€'), num('Enterprise value from EV/EBITDA', EVt, '€m'), num('Share price from EV/EBITDA', p2, '€'), mc('Why EV/EBITDA rather than P/E for peers with different leverage?', ['It is capital-structure neutral', 'It accounts for depreciation', 'It accounts for taxes'], 0)],
      sol: `<p>${lab[0].toUpperCase() + lab.slice(1)} P/E = ${S(mPE)}; ${lab} EV/EBITDA = ${S(mEV)}${useAvg && ev.some(x => x > 20) ? ' (the outlier pushes the average up – here the question asks for it anyway)' : ''}</p><p>Price (P/E) = ${S(mPE)} × ${M(eps)} = <b>€${S(p1)}</b></p><p>EV = ${S(mEV)} × ${tidy(EB, 1)} = ${S(EVt)}; equity = ${S(EVt)} + ${M(C)} − ${M(D)} = ${S(EVt + C - D)}; per share <b>€${S(p2)}</b></p>` }; }] },

/* ===== Private firms & APV ===== */
{ id: 'private', group: 'Private firms & APV', title: 'Private firms: adjustments, total beta, illiquidity', short: 'Salary, beta order, IPO',
  when: 'Valuing a non-listed firm. Adjustments, discount and beta depend on who buys (Barrista, Lecture 8).',
  explain: `${tbl(['Transaction', 'Consequence'], [['Private to private', 'neither side diversified – total beta, illiquidity discount'], ['Private to public', 'buyer diversified – market beta, no discount for the buyer'], ['Private to IPO', 'diversified investors – market beta, no discount, higher value'], ['Private → VC → public', 'going public early raises value']])}<p><b>Normalise earnings:</b> subtract salaries the founders never paid themselves (Barrista: EBIT 10.5 − 1 salary = 9.5).</p><p><b>Beta order:</b> unlever the peers (with their D/E) → divide by ρ (total beta) → relever with the firm's own target D/E (from D/V: D/E = D/V / (1 − D/V)) → k<sub>e</sub> → WACC.</p><p>The illiquidity discount depends on asset liquidity, financial health, size and IPO prospects. Base: 25% for a profitable firm with $10m revenue.</p>`,
  formula: [`Total beta = ${fr(bU, 'ρ<sub>i,M</sub>')} = ${fr('σ<sub>i</sub>', 'σ<sub>M</sub>')}`, `D/E = ${fr('D/V', '1 − D/V')}`],
  prof: null,
  errors: ['Applying an illiquidity discount although a diversified buyer is buying.', 'Dividing by ρ² instead of ρ.', 'Dividing the levered instead of the unlevered beta by ρ.', 'Using total beta for an IPO valuation.', 'Forgetting to deduct the founders\' unpaid salary.'],
  gens: [
    () => { const F = firm(), bu = rnd(0.6, 1.3, 0.05), rho = rnd(0.3, 0.7, 0.05), r = rnd(0.025, 0.045, 0.0025), tb = bu / rho, k = r + tb * 0.055, V = rnd(20, 200, 1), dsc = rnd(0.15, 0.35, 0.01);
      return { text: `<p>${F} is a family business. The industry's unlevered beta is ${B(bu)}, its correlation with the market ${B(rho)}. The buyer is another private owner without a diversified portfolio. r<sub>f</sub> = ${P(r)}, no MRP given. The DCF value before the discount is €${M(V)}m; the illiquidity discount is ${P(dsc)}.</p>`,
        parts: [num('Total beta', tb), pct('Cost of equity', k), num('Value after discount', V * (1 - dsc), '€m'), mc('Does the discount also apply if a listed group buys the firm?', ['no', 'yes'], 0)],
        sol: `<p>Total beta = ${B(bu)} / ${B(rho)} = ${S(tb)}</p><p>k<sub>e</sub> = ${P(r)} + ${S(tb)} × 5.5% = ${SP(k)}</p><p>Value = ${M(V)} × (1 − ${P(dsc)}) = <b>${S(V * (1 - dsc))}</b></p><p>A listed buyer is diversified and can sell easily → no discount.</p>` }; },
    () => { const F = firm(), bl = rnd(0.9, 1.6, 0.0001), de = rnd(0.05, 0.5, 0.0005), rho = rnd(0.3, 0.7, 0.05), t = pick([0.25, 0.3, 0.36, 0.4]), dv = rnd(0.05, 0.3, 0.01), kdp = rnd(0.05, 0.1, 0.0025), r = rnd(0.02, 0.06, 0.0025), m = 0.055, E = rnd(5, 30, 0.5), sal = rnd(0.5, 2, 0.1);
      const bu = bl / (1 + (1 - t) * de), tb = bu / rho, deT = dv / (1 - dv), tbl2 = tb * (1 + (1 - t) * deT), k = r + tbl2 * m, W = (1 - dv) * k + dv * kdp * (1 - t), nop = (E - sal) * (1 - t);
      return { text: `<p>A listed company asks you to value ${F}, a private chain. EBIT was $${M(E)}m, but the founders never paid themselves a salary, which would have been $${M(sal)}m. Tax rate ${P(t)}. Comparable firms have an average beta of ${B(bl)}, an average D/E of ${P(de)} and a correlation with the market of ${B(rho)}. ${F} will keep a debt-to-value ratio of ${P(dv)} at a pre-tax cost of debt of ${P(kdp)}. r<sub>f</sub> = ${P(r)}, MRP 5.5%. The buyer of the shares is not diversified.</p>`,
        parts: [num('Adjusted after-tax operating income', nop, '$m'), num('Unlevered beta of the peers', bu), num('Levered total beta', tbl2), pct('Cost of equity', k), pct('WACC', W), mc('For an IPO valuation you would use …', ['the market beta (no division by ρ)', 'the total beta', 'the unlevered beta without relevering'], 0)],
        sol: `<p>Adjusted EBIT = ${M(E)} − ${M(sal)} = ${M(E - sal)}; × (1 − ${P(t)}) = ${S(nop)}</p><p>β<sub>u</sub> = ${B(bl)} / (1 + (1 − ${P(t)}) × ${P(de)}) = ${S(bu)}</p><p>Total β<sub>u</sub> = ${S(bu)} / ${B(rho)} = ${S(tb)}; target D/E = ${P(dv)} / ${P(1 - dv)} = ${SP(deT)}</p><p>Levered total β = ${S(tb)} × (1 + (1 − ${P(t)}) × ${SP(deT)}) = ${S(tbl2)}</p><p>k<sub>e</sub> = ${P(r)} + ${S(tbl2)} × 5.5% = ${SP(k)}</p><p>WACC = ${P(1 - dv)} × ${SP(k)} + ${P(dv)} × ${P(kdp)} × (1 − ${P(t)}) = <b>${SP(W)}</b></p><p>IPO: investors are diversified → market beta, the value is higher.</p>` }; }
  ] },

{ id: 'apv', group: 'Private firms & APV', title: 'APV', short: 'Unlevered value + tax shield − distress costs',
  when: 'The capital structure changes (LBO, recapitalisation). With a stable structure the WACC is enough.',
  explain: `<p>APV values the firm without debt first and then adds the financing effects separately. As debt rises, the WACC first falls because of the tax shield and rises after the optimal point because of distress costs.</p>${tbl(['Case', 'PV tax shield', 'Discount rate'], [['Perpetual, constant debt', 'τ × D', '–'], ['Fixed debt schedule', 'Σ τ × r<sub>D</sub> × D<sub>t−1</sub> / (1 + r<sub>D</sub>)<sup>t</sup>', 'r<sub>D</sub> (schedule certain)'], ['Constant leverage / coverage', 'τ × k × V<sub>U</sub>', 'r<sub>U</sub> (schedule uncertain)']])}`,
  formula: [`V<sub>L</sub> = V<sub>U</sub> + PV<sub>TS</sub> − PV<sub>DC</sub>`, `V<sub>U</sub> = ${fr('FCFF<sub>1</sub>', 'r<sub>U</sub> − g')} &nbsp; r<sub>U</sub> = ${rf} + ${bU} × MRP &nbsp; or pre-tax WACC`, `PV<sub>DC</sub> = P(default) × PV(bankruptcy costs)`],
  prof: null,
  errors: ['Discounting V<sub>U</sub> at the WACC instead of r<sub>U</sub>.', 'Subtracting the full bankruptcy costs instead of the expected ones.', 'Discounting the tax shield of a fixed schedule at r<sub>U</sub>.'],
  gens: [
    () => { const F = firm(), f1 = rnd(50, 300, 5), g = rnd(0.01, 0.03, 0.005), ru = rnd(0.08, 0.12, 0.005), D = rnd(200, 1500, 10), t = pick([0.25, 0.3]), p = rnd(0.02, 0.1, 0.01), BC = rnd(100, 600, 10), VU = f1 / (ru - g), TS = t * D, DC = p * BC;
      return { text: `<p>${F}: expected FCFF next year ${M(f1)}, growth ${P(g)}, unlevered cost of capital ${P(ru)}. The firm takes on permanent debt of ${M(D)}, tax rate ${P(t)}. Probability of default ${P(p)}, PV of bankruptcy costs ${M(BC)} (€m).</p>`,
        parts: [num('V_U', VU, '€m'), num('PV of tax shield', TS, '€m'), num('PV of distress costs', DC, '€m'), num('V_L', VU + TS - DC, '€m')],
        sol: `<p>V<sub>U</sub> = ${M(f1)} / (${P(ru)} − ${P(g)}) = ${S(VU)}</p><p>PV<sub>TS</sub> = ${P(t)} × ${M(D)} = ${S(TS)}</p><p>PV<sub>DC</sub> = ${P(p)} × ${M(BC)} = ${S(DC)}</p><p>V<sub>L</sub> = <b>${S(VU + TS - DC)}</b></p>` }; },
    () => { const F = firm(), D0 = rnd(400, 1200, 50), D1 = D0 - rnd(50, 200, 50), D2 = D1 - rnd(50, 200, 50), rd = rnd(0.04, 0.08, 0.0025), t = pick([0.25, 0.3]); if (D2 <= 0) return null; const Ds = [D0, D1, D2]; let pv = 0; const rows = Ds.map((d, i) => { const x = t * rd * d / Math.pow(1 + rd, i + 1); pv += x; return [`Year ${i + 1}`, M(d), S(t * rd * d), S(x)]; });
      return { text: `<p>After an LBO, ${F} has a fixed repayment schedule. Debt at the start of year 1: ${M(D0)}, year 2: ${M(D1)}, year 3: ${M(D2)}; debt-free after that. Cost of debt ${P(rd)}, tax rate ${P(t)}.</p>`,
        parts: [num('PV of the tax shield (years 1–3)', pv, '€m')],
        sol: `${tbl(['', 'D<sub>t−1</sub>', 'Tax shield', 'PV'], rows, 1)}<p>Schedule certain → discount at r<sub>D</sub>. Sum: <b>${S(pv)}</b></p>` }; }
  ] },

/* ===== Foundations ===== */
{ id: 'efficiency', group: 'Foundations & analysis', title: 'Market efficiency & event studies', short: 'Weak, semi-strong, strong',
  when: 'Concept questions on Lecture 1 and on whether valuing against the market price is worth it.',
  explain: `${tbl(['Form', 'Prices reflect', 'Consequence'], [['Weak', 'all historical price data', 'technical analysis earns no excess returns'], ['Semi-strong', 'all public information', 'fundamental analysis earns no lasting excess returns'], ['Strong', 'public and private information', 'even insiders cannot beat the market']])}<p>Evidence supports the semi-strong form best. The strong form fails because of insider profits. Anomalies: January effect, post-earnings announcement drift, weekend effect, overreaction. Tests: autocorrelation (weak), event studies (semi-strong), insider trading (strong).</p>`,
  formula: [`AR<sub>t</sub> = R<sub>t</sub> − E[R<sub>t</sub>] &nbsp;&nbsp; E[R] = ${rf} + β(R<sub>m</sub> − ${rf})`],
  prof: null,
  errors: ['Mixing up weak and semi-strong.', 'Reading a price run-up before an announcement as evidence of efficiency (it points to insider trading).', 'Computing AR from the return instead of the difference to the expected return.'],
  gens: [
    () => { const F = firm(), r = rnd(0.0001, 0.0004, 0.0001), b = rnd(0.6, 1.6, 0.05), rm = rnd(-0.02, 0.02, 0.001), R = rnd(-0.04, 0.08, 0.001), ER = r + b * (rm - r);
      return { text: `<p>On the day of a takeover announcement, ${F}'s share rises by ${P(R)}. The market returns ${P(rm)}, r<sub>f</sub> (daily) ${P(r)}, beta ${B(b)}.</p>`, parts: [pct('Expected return E[R]', ER), pct('Abnormal return', R - ER)], sol: `<p>E[R] = ${P(r)} + ${B(b)} × (${P(rm)} − ${P(r)}) = ${SP(ER)}</p><p>AR = ${P(R)} − ${SP(ER)} = <b>${SP(R - ER)}</b></p>` }; },
    () => { const Q = pick([['Technical analysis cannot earn excess returns after costs.', 0], ['Prices react within minutes to earnings announcements and do not drift afterwards.', 1], ['Even insiders cannot earn excess returns with private information.', 2], ['Prices rise noticeably before takeover announcements.', 3], ['Successive FTSE 100 returns show no autocorrelation.', 0]]); const opts = ['weak form', 'semi-strong form', 'strong form', 'evidence against the strong form'];
      return { text: `<p>Which form of market efficiency does this observation describe or concern?</p><p><i>${Q[0]}</i></p>`, parts: [mc('Form', opts, Q[1])], sol: `<p><b>${opts[Q[1]]}</b></p>` }; }
  ] },

{ id: 'whatif', group: 'Foundations & analysis', title: 'Sensitivity, scenarios & recommendation', short: 'Testing and framing the result',
  when: 'After every valuation, to show the uncertainty, and for the recommendation in the analyst report.',
  explain: `${tbl(['Method', 'What it does'], [['Sensitivity analysis', 'change one input, keep the rest fixed (e.g. g or WACC)'], ['Scenario analysis', 'whole futures: best, base, worst case'], ['Monte Carlo simulation', 'many draws from distributions, probability of outcomes']])}<p>Recommendations: strong buy, buy, hold, sell, strong sell – depending on how strongly the valuation says the stock will out- or underperform the market.</p><p>Netflix case: whether commitments count as debt shifts the valuation a lot. Small changes in margin, growth or sales-to-capital change the value considerably.</p>`,
  formula: null,
  prof: ['Qualitative questions want a discussion, not a calculation.'],
  errors: ['Mixing up scenario and sensitivity analysis.', 'Giving a recommendation without comparing with the current price.'],
  gens: [() => { const Q = pick([['You only vary long-term growth g between 1% and 4% and keep everything else fixed.', 0], ['You compute a best, a base and a worst case, each with its own assumptions for revenue, margin and WACC.', 1], ['You draw revenue growth and margin 10,000 times from distributions and look at the distribution of values.', 2]]); const opts = ['Sensitivity analysis', 'Scenario analysis', 'Monte Carlo simulation'];
    return { text: `<p>Which method is this?</p><p><i>${Q[0]}</i></p>`, parts: [mc('Method', opts, Q[1])], sol: `<p><b>${opts[Q[1]]}</b></p>` }; }] }
];

const GROUPS = [...new Set(TOPICS.map(t => t.group))];
function makeTask(t, avoid) { const n = t.gens.length; for (let att = 0; att < 3000; att++) { const gi = Math.floor(Math.random() * n); if (n > 1 && avoid != null && gi === avoid && att < 2000) continue; const r = t.gens[gi](); if (r) { r.gi = gi; return r; } } throw new Error('Generator ' + t.id); }
/* ---------- Full valuation case (one firm, linked steps) ---------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const SEGS = [['Industrial equipment', 0.8, 1.1, 0.9, 1.8], ['Software services', 1.0, 1.4, 2.0, 4.0], ['Logistics', 0.6, 0.9, 0.6, 1.2], ['Food processing', 0.5, 0.8, 0.8, 1.5], ['Chemicals', 0.8, 1.1, 0.9, 1.6], ['Retail', 0.7, 1.0, 0.4, 0.9], ['Healthcare services', 0.6, 0.9, 1.2, 2.4]];
const med = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
function dcfVal(c, r, gL) {
  let pv = 0; const pvs = []; for (let t = 1; t <= 3; t++) { const x = c.FCFF[t] / Math.pow(1 + r, t); pvs.push(x); pv += x; }
  const f4 = c.NOPAT[3] * (1 + gL) * (1 - gL / c.rocL), tv = f4 / (r - gL), pvtv = tv / Math.pow(1 + r, 3);
  return { pv, pvs, f4, tv, pvtv, V: pv + pvtv };
}
const pm = x => x >= 0 ? '+ ' + S(x) : '− ' + S(-x);
const perShare = (c, V) => (V + c.adj - c.OV) / c.N;

function buildCase() {
  const c = {};
  c.F = firm(); c.L = pick(COUNTRIES); c.H2 = pick(FIRMS.filter(x => x !== c.F));
  /* step 1: normalised earnings */
  c.R0 = rnd(800, 3000, 10); c.EBITr = Math.round(c.R0 * rnd(0.10, 0.18, 0.005)); c.sal = rnd(4, 15, 0.5); c.t = pick([0.25, 0.3, 0.34]); c.DA = Math.round(c.R0 * rnd(0.03, 0.06, 0.005));
  c.EBIT = c.EBITr - c.sal; c.EBITDA = c.EBIT + c.DA; c.NOPAT0 = c.EBIT * (1 - c.t); c.m = c.EBIT / c.R0;
  /* step 2: rf, country risk, lambda */
  c.rf = rnd(0.035, 0.045, 0.0025); c.ds = rnd(0.015, 0.035, 0.0025); c.yUSD = c.rf + c.ds; c.yLoc = rnd(0.08, 0.13, 0.0025); c.x = rnd(1.3, 2.5, 0.1);
  c.crp = c.ds * c.x; c.sF = rnd(0.2, 0.6, 0.05); c.sAvg = rnd(0.75, 0.9, 0.05); c.lam = c.sF / c.sAvg; c.rfLoc = c.yLoc - c.ds;
  c.erpGiv = Math.random() < 0.5; c.erp = c.erpGiv ? rnd(0.045, 0.06, 0.005) : 0.055;
  /* step 3: bottom-up beta */
  c.segs = shuffle(SEGS).slice(0, 2).map(s => ({ n: s[0], b: rnd(s[1], s[2], 0.05), evs: rnd(s[3], s[4], 0.1) }));
  c.segs[0].rev = Math.round(c.R0 * rnd(0.4, 0.75, 0.05)); c.segs[1].rev = c.R0 - c.segs[0].rev; c.segs.forEach(s => { s.v = s.rev * s.evs; });
  c.C = Math.round(c.R0 * rnd(0.04, 0.12, 0.01)); c.Vtot = c.segs[0].v + c.segs[1].v + c.C;
  c.bU = (c.segs[0].v * c.segs[0].b + c.segs[1].v * c.segs[1].b) / c.Vtot;
  c.dv = rnd(0.2, 0.4, 0.05); c.de = c.dv / (1 - c.dv); c.bL = c.bU * (1 + (1 - c.t) * c.de);
  /* step 4: cost of debt, market value of debt */
  c.I = Math.round(c.EBIT / rnd(2.5, 8, 0.01) * 10) / 10; c.cov = c.EBIT / c.I;
  if (RATING.some(x => isFinite(x[0]) && Math.abs(c.cov - x[0]) < 0.03)) return null;
  c.rat = rateOf(c.cov); c.spr = c.rat[2]; c.kd = c.rf + c.ds + c.spr; c.kdA = c.kd * (1 - c.t);
  c.FV = Math.round(c.I / rnd(0.04, 0.07, 0.0025)); c.T = pick([4, 5, 6, 7, 8]); c.MVD = c.I * AF(c.kd, c.T) + c.FV / Math.pow(1 + c.kd, c.T);
  /* step 5: ke, WACC, local currency */
  c.ke = c.rf + c.bL * c.erp + c.lam * c.crp; c.keI = c.rf + c.bL * (c.erp + c.crp);
  c.W = (1 - c.dv) * c.ke + c.dv * c.kdA;
  c.piL = rnd(0.04, 0.09, 0.005); c.piU = rnd(0.015, 0.03, 0.005); c.WL = (1 + c.W) * (1 + c.piL) / (1 + c.piU) - 1;
  /* step 6: FCFF forecast */
  c.g = [rnd(0.06, 0.14, 0.01), rnd(0.05, 0.11, 0.01), rnd(0.04, 0.08, 0.01)];
  c.inv = rnd(0.08, 0.15, 0.005); c.rec = rnd(0.1, 0.18, 0.005); c.pay = rnd(0.08, 0.16, 0.005); c.w = c.inv + c.rec - c.pay; if (c.w < 0.03) return null;
  c.ncp = rnd(0.015, 0.04, 0.0025);
  c.Rev = [c.R0]; c.NOPAT = [c.NOPAT0]; c.OWC = [c.w * c.R0]; c.dOWC = [0]; c.NC = [0]; c.FCFF = [0];
  for (let t = 1; t <= 3; t++) {
    const R = c.Rev[t - 1] * (1 + c.g[t - 1]), np = R * c.m * (1 - c.t), ow = c.w * R, dw = ow - c.OWC[t - 1], nc = c.ncp * R, f = np - nc - dw;
    if (f <= 0) return null; c.Rev.push(R); c.NOPAT.push(np); c.OWC.push(ow); c.dOWC.push(dw); c.NC.push(nc); c.FCFF.push(f);
  }
  /* step 7: terminal value, firm value */
  c.gL = rnd(0.02, 0.035, 0.005); c.rocL = rnd(0.1, 0.18, 0.01); if (c.W - c.gL < 0.02) return null;
  c.RRL = c.gL / c.rocL; c.dcf = dcfVal(c, c.W, c.gL); c.FCFF4 = c.dcf.f4; c.TV = c.dcf.tv; c.Vop = c.dcf.V;
  /* step 8: equity bridge, options */
  c.hq = pick([0.15, 0.2, 0.25, 0.3, 0.35]); c.hb = Math.round(c.R0 * rnd(0.02, 0.06, 0.005)); c.pbH = rnd(1.1, 2.2, 0.1); c.Hv = c.hb * c.pbH;
  c.mi = Math.round(c.R0 * rnd(0.01, 0.04, 0.005)); c.pbM = rnd(1.2, 2.5, 0.1); c.MI = c.mi * c.pbM;
  c.pd = rnd(2, 10, 0.5); c.kp = rnd(0.07, 0.11, 0.005); c.PS = c.pd / c.kp;
  c.adj = c.C + c.Hv - c.MVD - c.MI - c.PS; c.Eq = c.Vop + c.adj; if (c.Eq <= 0) return null;
  c.N = rnd(40, 200, 5); c.p0 = c.Eq / c.N; c.O = Math.max(1, Math.round(c.N * rnd(0.03, 0.1, 0.01)));
  c.K = r2(c.p0 * rnd(0.6, 1.1, 0.05)); c.Ov = r2(Math.max(c.p0 - c.K, 0) + c.p0 * rnd(0.1, 0.25, 0.01)); if (c.Ov <= 0 || c.Ov >= c.p0) return null;
  c.OV = c.O * c.Ov; c.ps = (c.Eq - c.OV) / c.N; c.psTS = (c.Eq + c.O * c.K) / (c.N + c.O);
  /* step 9: FCFE */
  c.D = [c.MVD]; c.intr = [0]; c.dD = [0]; c.FCFE = [0];
  for (let t = 1; t <= 3; t++) { const Dt = c.D[t - 1] * (1 + c.g[t - 1]), it = c.kd * c.D[t - 1], dd = Dt - c.D[t - 1], fe = c.FCFF[t] - it * (1 - c.t) + dd; if (fe <= 0) return null; c.D.push(Dt); c.intr.push(it); c.dD.push(dd); c.FCFE.push(fe); }
  c.int4 = c.kd * c.D[3]; c.FCFE4 = c.FCFF4 - c.int4 * (1 - c.t) + c.gL * c.D[3]; if (c.FCFE4 <= 0 || c.ke - c.gL < 0.02) return null;
  c.pvFE = []; c.pvE = 0; for (let t = 1; t <= 3; t++) { const x = c.FCFE[t] / Math.pow(1 + c.ke, t); c.pvFE.push(x); c.pvE += x; }
  c.TVE = c.FCFE4 / (c.ke - c.gL); c.pvTVE = c.TVE / Math.pow(1 + c.ke, 3); c.EqOp = c.pvE + c.pvTVE;
  c.EqE = c.EqOp + c.C + c.Hv - c.MI - c.PS; c.psE = (c.EqE - c.OV) / c.N; if (c.psE <= 0) return null;
  /* step 10: two-stage DDM */
  c.NI = (c.EBIT - c.I) * (1 - c.t); c.EPS = c.NI / c.N; c.DPS = r2(c.EPS * rnd(0.25, 0.6, 0.05)); if (c.DPS <= 0) return null; c.po = c.DPS / c.EPS;
  c.BV0 = Math.round(c.NI / rnd(0.08, 0.2, 0.01)); c.ROE = c.NI / c.BV0; c.gD = (1 - c.po) * c.ROE;
  c.Dv = [c.DPS]; c.pvDv = []; c.pvD = 0; for (let t = 1; t <= 3; t++) { const d = c.Dv[t - 1] * (1 + c.gD); c.Dv.push(d); const x = d / Math.pow(1 + c.ke, t); c.pvDv.push(x); c.pvD += x; }
  c.D4 = c.Dv[3] * (1 + c.gL); c.TVD = c.D4 / (c.ke - c.gL); c.pvTVD = c.TVD / Math.pow(1 + c.ke, 3); c.Vddm = c.pvD + c.pvTVD;
  /* step 11: multiples */
  c.peers = shuffle(FIRMS.filter(x => x !== c.F && x !== c.H2)).slice(0, 5);
  c.pe = c.peers.map(() => rnd(7, 16, 0.1)); c.ev = c.peers.map(() => rnd(5, 10, 0.1)); c.pb = c.peers.map(() => rnd(0.9, 2.2, 0.1));
  if (Math.random() < 0.5) c.ev[Math.floor(Math.random() * 5)] = rnd(20, 30, 0.1);
  c.mPE = med(c.pe); c.mEV = med(c.ev); c.mPB = med(c.pb);
  c.psPE = c.mPE * c.EPS; c.EVm = c.mEV * c.EBITDA; c.psEV = perShare(c, c.EVm); if (c.psEV <= 0) return null;
  c.BV1 = c.BV0 + c.NI - c.DPS * c.N; c.psPB = c.mPB * c.BV1 / c.N;
  /* step 12: APV for the LBO */
  c.rU = c.rf + c.bU * c.erp + c.lam * c.crp; if (c.rU - c.gL < 0.02) return null;
  c.apv = dcfVal(c, c.rU, c.gL); c.VU = c.apv.V;
  c.kdL = c.kd + rnd(0.01, 0.025, 0.0025); const L0 = Math.round(c.Vop * rnd(0.4, 0.6, 0.05) / 10) * 10;
  c.LD = [L0, L0 - Math.round(L0 * rnd(0.1, 0.2, 0.05) / 10) * 10]; c.LD.push(c.LD[1] - Math.round(L0 * rnd(0.1, 0.2, 0.05) / 10) * 10);
  c.tsRows = c.LD.map((d, i) => { const s = c.t * c.kdL * d; return { d, s, pv: s / Math.pow(1 + c.kdL, i + 1) }; });
  c.tsPerm = c.t * c.LD[2] / Math.pow(1 + c.kdL, 3); c.TS = c.tsRows.reduce((a, r) => a + r.pv, 0) + c.tsPerm;
  c.pDef = rnd(0.05, 0.15, 0.01); c.BC = Math.round(c.VU * rnd(0.15, 0.3, 0.05)); c.DC = c.pDef * c.BC; c.VL = c.VU + c.TS - c.DC; c.psA = perShare(c, c.VL); if (c.psA <= 0) return null;
  /* step 13: private, undiversified buyer */
  c.rho = rnd(0.4, 0.7, 0.05); c.bT = c.bU / c.rho; c.bTL = c.bT * (1 + (1 - c.t) * c.de); c.keT = c.rf + c.bTL * c.erp + c.lam * c.crp;
  c.WT = (1 - c.dv) * c.keT + c.dv * c.kdA; c.priv = dcfVal(c, c.WT, c.gL); c.psT0 = perShare(c, c.priv.V); if (c.psT0 <= 0) return null;
  c.disc = rnd(0.15, 0.3, 0.01); c.psT = c.psT0 * (1 - c.disc);
  /* step 14: sensitivity */
  c.sens = dcfVal(c, c.W, c.gL + 0.005); c.psS = perShare(c, c.sens.V);
  return c;
}
function makeCase(seed) {
  const orig = Math.random;
  try { for (let a = 0; a < 3000; a++) { Math.random = mulberry32(seed * 31 + a * 7919); const c = buildCase(); if (c) { c.seed = seed; return c; } } }
  finally { Math.random = orig; }
  throw new Error('Case ' + seed);
}

const CASE_STEPS = [
{ title: 'Normalise operating income', short: 'Founders\' salary, EBITDA, NOPAT, margin', links: ['private', 'fcff'],
  build: c => ({ carried: [],
    text: `<p>${c.F} reports revenue of $${M(c.R0)}m and EBIT of $${M(c.EBITr)}m for the year just ended (depreciation and amortisation $${M(c.DA)}m). The founders run the business but have never paid themselves a salary; market-rate salaries would cost $${M(c.sal)}m a year. Tax rate ${P(c.t)}.</p>`,
    parts: [num('Normalised EBIT', c.EBIT, '$m'), num('Normalised EBITDA', c.EBITDA, '$m'), num('Normalised NOPAT', c.NOPAT0, '$m'), pct('Normalised EBIT margin', c.m)],
    sol: `<p>EBIT = ${M(c.EBITr)} − ${M(c.sal)} = ${S(c.EBIT)}</p><p>EBITDA = ${S(c.EBIT)} + ${M(c.DA)} = ${S(c.EBITDA)}</p><p>NOPAT = ${S(c.EBIT)} × (1 − ${P(c.t)}) = ${S(c.NOPAT0)}</p><p>Margin = ${S(c.EBIT)} / ${M(c.R0)} = <b>${SP(c.m)}</b>. The forecast in step 6 uses this margin.</p>` }) },

{ title: 'Risk-free rate, country risk & λ', short: 'Default spread, local rf, CRP approach 2, λ from revenue', links: ['rfforeign', 'crp', 'emke'],
  build: c => ({ carried: [],
    text: `<p>You value ${c.F} in US dollars. The 10-year US Treasury yields ${P(c.rf)}. ${c.L} has a 10-year USD government bond yielding ${P(c.yUSD)} and a 10-year local-currency government bond yielding ${P(c.yLoc)}. The ${c.L} stock index is ${tidy(c.x, 1)} times as volatile as the ${c.L} government bond. ${c.erpGiv ? `The mature-market (US) ERP is ${P(c.erp)}.` : 'No market risk premium is given.'}</p><p>${c.F} is domiciled in ${c.L} but exports: it makes ${P(c.sF)} of its revenue in ${c.L}, while the average firm in ${c.L} makes ${P(c.sAvg)} of its revenue there. Estimate λ as the ratio of the two.</p>`,
    parts: [pct(`Default spread of ${c.L}`, c.ds), pct('Risk-free rate in local currency', c.rfLoc), pct('Country risk premium (approach 2)', c.crp), num('λ', c.lam)],
    sol: `<p>Default spread = ${P(c.yUSD)} − ${P(c.rf)} = ${SP(c.ds)}</p><p>Local r<sub>f</sub> = ${P(c.yLoc)} − ${SP(c.ds)} = ${SP(c.rfLoc)}. You only need it for a valuation built in local currency.</p><p>CRP = ${SP(c.ds)} × ${tidy(c.x, 1)} = ${SP(c.crp)}</p><p>λ = ${P(c.sF)} / ${P(c.sAvg)} = <b>${S(c.lam)}</b></p>${c.erpGiv ? '' : '<p>US ERP not given → 5.5% in all later steps.</p>'}` }) },

{ title: 'Bottom-up beta', short: 'Segment values, cash with β = 0, relevering', links: ['bottomup', 'levbeta'],
  build: c => { const [A, Z] = c.segs; return { carried: [['Tax rate (step 1)', P(c.t)]],
    text: `<p>${c.F} has two businesses. Value each one at revenue × peer EV/Sales. Cash enters the weighting with β = 0.</p>${tbl(['', 'Revenue ($m)', 'Peer EV/Sales', 'Peer unlevered β'], [[A.n, M(A.rev), tidy(A.evs, 1), B(A.b)], [Z.n, M(Z.rev), tidy(Z.evs, 1), B(Z.b)], ['Cash', M(c.C), '–', '0']], 1)}<p>The target debt-to-value ratio is ${P(c.dv)} at market values. All exit routes except the LBO keep it.</p>`,
    parts: [num(`Value of ${A.n}`, A.v, '$m'), num('Unlevered beta of the firm', c.bU), pct('Target D/E', c.de), num('Levered beta', c.bL)],
    sol: `<p>${A.n}: ${M(A.rev)} × ${tidy(A.evs, 1)} = ${S(A.v)}; ${Z.n}: ${M(Z.rev)} × ${tidy(Z.evs, 1)} = ${S(Z.v)}; total incl. cash = ${S(c.Vtot)}</p><p>β<sub>u</sub> = (${S(A.v)} × ${B(A.b)} + ${S(Z.v)} × ${B(Z.b)} + ${M(c.C)} × 0) / ${S(c.Vtot)} = ${S(c.bU)}</p><p>D/E = ${P(c.dv)} / ${P(1 - c.dv)} = ${SP(c.de)}</p><p>β<sub>L</sub> = ${S(c.bU)} × (1 + (1 − ${P(c.t)}) × ${SP(c.de)}) = <b>${S(c.bL)}</b></p>` }; } },

{ title: 'Cost of debt & market value of debt', short: 'Synthetic rating + country spread, debt as a coupon bond', links: ['costdebt', 'mvdebt'],
  build: c => ({ carried: [['Normalised EBIT (step 1)', S(c.EBIT)], ['US Treasury r<sub>f</sub> (step 2)', P(c.rf)], [`Default spread of ${c.L} (step 2)`, SP(c.ds)], ['Tax rate (step 1)', P(c.t)]],
    text: `<p>${c.F} has no rating. Interest expense was $${M(c.I)}m. Because ${c.F} is domiciled in ${c.L}, lenders charge the country default spread on top of the company spread: k<sub>d</sub> = r<sub>f</sub> + country default spread + company default spread. Use normalised EBIT for the coverage ratio.</p><p>The bank debt has a book value of $${M(c.FV)}m and a weighted average maturity of ${c.T} years. Treat the interest expense as the annual coupon.</p>${ratingTable()}`,
    parts: [num('Interest coverage ratio', c.cov), pct('Pre-tax cost of debt', c.kd), pct('After-tax cost of debt', c.kdA), num('Market value of debt', c.MVD, '$m')],
    sol: `<p>Coverage = ${S(c.EBIT)} / ${M(c.I)} = ${S(c.cov)} → ${c.rat[1]}, spread ${nf(c.spr * 100, 2)}%</p><p>k<sub>d</sub> = ${P(c.rf)} + ${SP(c.ds)} + ${nf(c.spr * 100, 2)}% = ${SP(c.kd)}</p><p>After tax: ${SP(c.kd)} × (1 − ${P(c.t)}) = ${SP(c.kdA)}</p><p>MV debt = ${M(c.I)} × AF(${SP(c.kd)}, ${c.T}) + ${M(c.FV)} / ${S(1 + c.kd)}<sup>${c.T}</sup> = ${S(c.I * AF(c.kd, c.T))} + ${S(c.FV / Math.pow(1 + c.kd, c.T))} = <b>${S(c.MVD)}</b></p>` }) },

{ title: 'Cost of equity & WACC', short: 'Lambda vs. integrated, WACC in USD and local currency', links: ['emke', 'wacc', 'fx'],
  build: c => ({ carried: [['r<sub>f</sub> (step 2)', P(c.rf)], ['US ERP', P(c.erp) + (c.erpGiv ? '' : ' (default)')], ['CRP (step 2)', SP(c.crp)], ['λ (step 2)', S(c.lam)], ['Levered beta (step 3)', S(c.bL)], ['D/V (step 3)', P(c.dv)], ['After-tax k<sub>d</sub> (step 4)', SP(c.kdA)]],
    text: `<p>Use the lambda approach for ${c.F}'s cost of equity, because λ is known. Weights come from the target capital structure.</p><p>The local management team forecasts in local currency and wants the WACC in ${c.L} terms. Expected inflation is ${P(c.piL)} in ${c.L} and ${P(c.piU)} in the US.</p>`,
    parts: [pct('Cost of equity (lambda approach)', c.ke), pct('Cost of equity, integrated approach (comparison only)', c.keI), pct('WACC in USD', c.W), pct(`WACC in ${c.L} currency`, c.WL)],
    sol: `<p>k<sub>e</sub> = ${P(c.rf)} + ${S(c.bL)} × ${P(c.erp)} + ${S(c.lam)} × ${SP(c.crp)} = ${SP(c.ke)}</p><p>Integrated: ${P(c.rf)} + ${S(c.bL)} × (${P(c.erp)} + ${SP(c.crp)}) = ${SP(c.keI)}. ${c.keI > c.ke ? `Higher, because β (${S(c.bL)}) is above λ (${S(c.lam)}): the integrated approach scales the CRP with β, the lambda approach with the revenue exposure.` : `Lower, because β (${S(c.bL)}) is below λ (${S(c.lam)}).`}</p><p>WACC = ${P(1 - c.dv)} × ${SP(c.ke)} + ${P(c.dv)} × ${SP(c.kdA)} = ${SP(c.W)}</p><p>Local: (1 + ${SP(c.W)}) × (1 + ${P(c.piL)}) / (1 + ${P(c.piU)}) − 1 = <b>${SP(c.WL)}</b>. All later steps stay in USD.</p>` }) },

{ title: 'FCFF forecast, years 1–3', short: 'Revenue, NOPAT, operating working capital, net CapEx', links: ['fcff', 'revforecast'],
  build: c => ({ carried: [['Revenue, year 0 (step 1)', M(c.R0)], ['Normalised EBIT margin (step 1)', SP(c.m)], ['Tax rate (step 1)', P(c.t)]],
    text: `<p>Revenue growth: year 1 ${P(c.g[0])}, year 2 ${P(c.g[1])}, year 3 ${P(c.g[2])}. The EBIT margin stays at its normalised level. Inventory, trade receivables and trade payables are ${P(c.inv)}, ${P(c.rec)} and ${P(c.pay)} of revenue (year 0 included). Net CapEx is ${P(c.ncp)} of each year's revenue.</p>`,
    parts: [num('Revenue in year 3', c.Rev[3], '$m'), num('ΔOWC in year 1', c.dOWC[1], '$m'), num('FCFF year 1', c.FCFF[1], '$m'), num('FCFF year 2', c.FCFF[2], '$m'), num('FCFF year 3', c.FCFF[3], '$m')],
    sol: `<p>OWC share = ${P(c.inv)} + ${P(c.rec)} − ${P(c.pay)} = ${SP(c.w)}; OWC₀ = ${S(c.OWC[0])}</p>${tbl(['Year', 'Revenue', 'NOPAT', 'Net CapEx', 'OWC', 'ΔOWC', 'FCFF'], [1, 2, 3].map(t => [t, S(c.Rev[t]), S(c.NOPAT[t]), S(c.NC[t]), S(c.OWC[t]), S(c.dOWC[t]), S(c.FCFF[t])]), 1)}<p>FCFF = NOPAT − net CapEx − ΔOWC</p>` }) },

{ title: 'Terminal value & value of operations', short: 'Stable growth via RR = g / ROC', links: ['rrroc', 'dcf'],
  build: c => ({ carried: [['FCFF years 1–3 (step 6)', [1, 2, 3].map(t => S(c.FCFF[t])).join('; ')], ['NOPAT year 3 (step 6)', S(c.NOPAT[3])], ['WACC (step 5)', SP(c.W)]],
    text: `<p>From year 4 ${c.F} grows at ${P(c.gL)} a year forever (USD). In stable growth it earns a return on capital of ${P(c.rocL)} on new investment, so the reinvestment rate follows from g = RR × ROC.</p>`,
    parts: [pct('Stable reinvestment rate', c.RRL), num('FCFF year 4', c.FCFF4, '$m'), num('Terminal value at the end of year 3', c.TV, '$m'), num('Value of operating assets today', c.Vop, '$m')],
    sol: `<p>RR = ${P(c.gL)} / ${P(c.rocL)} = ${SP(c.RRL)}</p><p>FCFF₄ = ${S(c.NOPAT[3])} × (1 + ${P(c.gL)}) × (1 − ${SP(c.RRL)}) = ${S(c.FCFF4)}</p><p>TV₃ = ${S(c.FCFF4)} / (${SP(c.W)} − ${P(c.gL)}) = ${S(c.TV)}</p><p>PV of FCFF 1–3 = ${c.dcf.pvs.map(S).join(' + ')} = ${S(c.dcf.pv)}; PV of TV = ${S(c.TV)} / ${S(1 + c.W)}³ = ${S(c.dcf.pvtv)}</p><p>Value of operations = <b>${S(c.Vop)}</b></p>` }) },

{ title: 'Equity bridge & value per share', short: 'Holdings, minority interest, preferred stock, options', links: ['holdings', 'otherassets', 'options'],
  build: c => ({ carried: [['Value of operating assets (step 7)', S(c.Vop)], ['Cash (step 3)', M(c.C)], ['Market value of debt (step 4)', S(c.MVD)]],
    text: `<p>${c.F} owns ${P(c.hq)} of ${c.H2}, which is <b>not consolidated</b>. The stake is on the balance sheet at $${M(c.hb)}m; the sector P/BV is ${tidy(c.pbH, 1)}. ${c.F} also fully consolidates a subsidiary with outside shareholders: minority interest on the balance sheet $${M(c.mi)}m, sector P/BV ${tidy(c.pbM, 1)}.</p><p>Preferred shares pay a fixed dividend of $${M(c.pd)}m a year; comparable preferred stock yields ${P(c.kp)}. ${c.F} has ${M(c.N)}m ordinary shares. Employees hold ${M(c.O)}m options with a strike of $${M(c.K)}; each is worth $${M(c.Ov)} (Black-Scholes).</p>`,
    parts: [mc(`The stake in ${c.H2} is …`, ['added', 'subtracted', 'ignored, because it is below 50%'], 0), num('Value of ordinary equity', c.Eq, '$m'), num('Value per share, option valuation approach', c.ps, '$'), num('Value per share, treasury stock approach', c.psTS, '$')],
    sol: `<p>Not consolidated → add at market value: ${M(c.hb)} × ${tidy(c.pbH, 1)} = ${S(c.Hv)}. Minority interest: ${M(c.mi)} × ${tidy(c.pbM, 1)} = ${S(c.MI)}. Preferred: ${M(c.pd)} / ${P(c.kp)} = ${S(c.PS)}</p><p>Equity = ${S(c.Vop)} + ${M(c.C)} + ${S(c.Hv)} − ${S(c.MVD)} − ${S(c.MI)} − ${S(c.PS)} = ${S(c.Eq)}</p><p>Option valuation: (${S(c.Eq)} − ${M(c.O)} × ${M(c.Ov)}) / ${M(c.N)} = <b>${S(c.ps)}</b></p><p>Treasury stock: (${S(c.Eq)} + ${M(c.O)} × ${M(c.K)}) / (${M(c.N)} + ${M(c.O)}) = ${S(c.psTS)}</p><p>Later steps use the option valuation approach. The non-operating items net to ${S(c.adj)}; the options are worth ${S(c.OV)} in total.</p>` }) },

{ title: 'Cross-check: FCFE', short: 'Debt grows with revenue, discount at kₑ', links: ['fcfe'],
  build: c => ({ carried: [['FCFF years 1–3 (step 6)', [1, 2, 3].map(t => S(c.FCFF[t])).join('; ')], ['FCFF year 4 (step 7)', S(c.FCFF4)], ['Revenue growth years 1–3 (step 6)', c.g.map(P).join('; ')], ['Market value of debt (step 4)', S(c.MVD)], ['Pre-tax k<sub>d</sub> (step 4)', SP(c.kd)], ['k<sub>e</sub> (step 5)', SP(c.ke)], ['Stable growth (step 7)', P(c.gL)], ['Cash + holdings − minority interest − preferred (steps 3, 8)', S(c.C + c.Hv - c.MI - c.PS)], ['Options in total; shares (step 8)', S(c.OV) + '; ' + M(c.N)]],
    text: `<p>Debt starts at its market value and grows at the revenue growth rate, so leverage stays roughly stable. Interest each year = pre-tax k<sub>d</sub> × debt at the start of the year. From year 4 FCFE grows at the stable rate: FCFE₄ = FCFF₄ − interest₄ × (1 − t) + g × debt at the end of year 3.</p><p>Discount FCFE at k<sub>e</sub>. FCFE comes from operations only, so add cash and holdings and subtract minority interest and preferred stock afterwards. Then treat the options as in step 8.</p>`,
    parts: [num('Net borrowing in year 1', c.dD[1], '$m'), num('FCFE year 1', c.FCFE[1], '$m'), num('FCFE year 4', c.FCFE4, '$m'), num('Equity value of operations (PV of FCFE)', c.EqOp, '$m'), num('Value per share, FCFE route', c.psE, '$')],
    sol: `${tbl(['Year', 'Debt at start', 'Interest × (1 − t)', 'Net borrowing', 'FCFE', 'PV at kₑ'], [1, 2, 3].map(t => [t, S(c.D[t - 1]), S(c.intr[t] * (1 - c.t)), S(c.dD[t]), S(c.FCFE[t]), S(c.pvFE[t - 1])]), 1)}<p>FCFE₄ = ${S(c.FCFF4)} − ${S(c.int4)} × (1 − ${P(c.t)}) + ${P(c.gL)} × ${S(c.D[3])} = ${S(c.FCFE4)}</p><p>TV₃ = ${S(c.FCFE4)} / (${SP(c.ke)} − ${P(c.gL)}) = ${S(c.TVE)}; PV = ${S(c.pvTVE)}</p><p>Equity of operations = ${S(c.pvE)} + ${S(c.pvTVE)} = ${S(c.EqOp)}</p><p>Per share = (${S(c.EqOp)} ${pm(c.C + c.Hv - c.MI - c.PS)} − ${S(c.OV)}) / ${M(c.N)} = <b>${S(c.psE)}</b></p><p>It differs from step 8 because the FCFE route sets its own debt path and discount rate. The two routes only agree when the leverage assumptions match exactly.</p>` }) },

{ title: 'Cross-check: two-stage DDM', short: 'EPS, payout, sustainable growth, dividends', links: ['twostage', 'sustgrowth'],
  build: c => ({ carried: [['Normalised EBIT (step 1)', S(c.EBIT)], ['Interest expense (step 4)', M(c.I)], ['Tax rate (step 1)', P(c.t)], ['Shares (step 8)', M(c.N)], ['k<sub>e</sub> (step 5)', SP(c.ke)], ['Stable growth (step 7)', P(c.gL)]],
    text: `<p>Net income = (normalised EBIT − interest expense) × (1 − t). Last year ${c.F} paid a dividend of $${M(c.DPS)} per share. Book equity at the start of the year was $${M(c.BV0)}m.</p><p>Dividends grow at the sustainable rate for 3 years, then at the stable rate forever.</p>`,
    parts: [num('EPS', c.EPS, '$'), pct('Payout ratio', c.po), pct('Sustainable growth, years 1–3', c.gD), num('Value per share (two-stage DDM)', c.Vddm, '$')],
    sol: `<p>NI = (${S(c.EBIT)} − ${M(c.I)}) × (1 − ${P(c.t)}) = ${S(c.NI)}; EPS = ${S(c.NI)} / ${M(c.N)} = ${S(c.EPS)}</p><p>Payout = ${M(c.DPS)} / ${S(c.EPS)} = ${SP(c.po)}; ROE = ${S(c.NI)} / ${M(c.BV0)} = ${SP(c.ROE)}</p><p>g = (1 − ${SP(c.po)}) × ${SP(c.ROE)} = ${SP(c.gD)}</p>${tbl(['Year', 'Dividend', 'PV at kₑ'], [1, 2, 3].map(t => [t, S(c.Dv[t]), S(c.pvDv[t - 1])]), 1)}<p>D₄ = ${S(c.Dv[3])} × (1 + ${P(c.gL)}) = ${S(c.D4)}; TV₃ = ${S(c.TVD)}; PV = ${S(c.pvTVD)}</p><p>V₀ = ${S(c.pvD)} + ${S(c.pvTVD)} = <b>${S(c.Vddm)}</b></p><p>The DDM only counts what is paid out. With a low payout it usually sits below the cash-flow values.</p>` }) },

{ title: 'Relative valuation: multiples', short: 'Median P/E, EV/EBITDA and P/BV of peers', links: ['pe', 'evebitda', 'pbv'],
  build: c => ({ carried: [['EPS (step 10)', S(c.EPS)], ['Normalised EBITDA (step 1)', S(c.EBITDA)], ['Cash + holdings − debt − minority interest − preferred (step 8)', S(c.adj)], ['Options in total; shares (step 8)', S(c.OV) + '; ' + M(c.N)], ['Net income; book equity at start of year (step 10)', S(c.NI) + '; ' + M(c.BV0)], ['Dividend per share (step 10)', M(c.DPS)]],
    text: `<p>Listed peers of ${c.F}:</p>${tbl(['Peer', 'P/E', 'EV/EBITDA', 'P/BV'], c.peers.map((p, i) => [p, tidy(c.pe[i], 1), tidy(c.ev[i], 1), tidy(c.pb[i], 1)]), 1)}<p>Use the <b>median</b> of each multiple. For EV/EBITDA, go from enterprise value to equity with the same bridge as in step 8, including the options. For P/BV, use book equity at the end of the year: start + net income − dividends.</p>`,
    parts: [num('Price per share from P/E', c.psPE, '$'), num('Enterprise value from EV/EBITDA', c.EVm, '$m'), num('Value per share from EV/EBITDA', c.psEV, '$'), num('Price per share from P/BV', c.psPB, '$'), mc('Why is EV/EBITDA better than P/E for peers with different leverage?', ['It is capital-structure neutral', 'It accounts for depreciation', 'It accounts for taxes'], 0)],
    sol: `<p>Medians: P/E ${S(c.mPE)}, EV/EBITDA ${S(c.mEV)}, P/BV ${S(c.mPB)}</p><p>P/E: ${S(c.mPE)} × ${S(c.EPS)} = <b>${S(c.psPE)}</b></p><p>EV = ${S(c.mEV)} × ${S(c.EBITDA)} = ${S(c.EVm)}; per share = (${S(c.EVm)} ${pm(c.adj)} − ${S(c.OV)}) / ${M(c.N)} = <b>${S(c.psEV)}</b></p><p>Book equity end = ${M(c.BV0)} + ${S(c.NI)} − ${M(c.DPS)} × ${M(c.N)} = ${S(c.BV1)}; per share ${S(c.BV1 / c.N)}; × ${S(c.mPB)} = <b>${S(c.psPB)}</b></p>` }) },

{ title: 'LBO: adjusted present value', short: 'Unlevered value, fixed debt schedule, distress costs', links: ['apv', 'levbeta'],
  build: c => ({ carried: [['Unlevered beta (step 3)', S(c.bU)], ['r<sub>f</sub>; US ERP', P(c.rf) + '; ' + P(c.erp)], ['λ; CRP (step 2)', S(c.lam) + '; ' + SP(c.crp)], ['FCFF years 1–3 (step 6)', [1, 2, 3].map(t => S(c.FCFF[t])).join('; ')], ['NOPAT year 3 (step 6)', S(c.NOPAT[3])], ['Stable growth; stable ROC (step 7)', P(c.gL) + '; ' + P(c.rocL)], ['Pre-tax k<sub>d</sub> (step 4)', SP(c.kd)], ['Tax rate', P(c.t)], ['Bridge items; options; shares (step 8)', S(c.adj) + '; ' + S(c.OV) + '; ' + M(c.N)]],
    text: `<p>A private equity fund would buy ${c.F} in an LBO. The capital structure changes a lot, so value it with APV. The unlevered cost of capital uses the lambda approach with the unlevered beta. Terminal value as in step 7.</p><p>Acquisition debt costs ${SP(c.kdL)} pre-tax (k<sub>d</sub> + ${SP(c.kdL - c.kd)}). Debt at the start of year 1: $${M(c.LD[0])}m, year 2: $${M(c.LD[1])}m, year 3: $${M(c.LD[2])}m. The year-3 amount then stays outstanding forever. Discount the tax shield at the cost of debt.</p><p>The probability of default is ${P(c.pDef)}; bankruptcy costs would be $${M(c.BC)}m in present value. The sellers repay the existing debt from the proceeds, so the step 8 bridge still applies.</p>`,
    parts: [pct('Unlevered cost of capital r<sub>U</sub>', c.rU), num('Unlevered firm value V<sub>U</sub>', c.VU, '$m'), num('PV of the tax shield', c.TS, '$m'), num('Levered firm value V<sub>L</sub>', c.VL, '$m'), num('Value per share to the sellers', c.psA, '$')],
    sol: `<p>r<sub>U</sub> = ${P(c.rf)} + ${S(c.bU)} × ${P(c.erp)} + ${S(c.lam)} × ${SP(c.crp)} = ${SP(c.rU)}</p><p>PV FCFF = ${S(c.apv.pv)}; TV₃ = ${S(c.apv.f4)} / (${SP(c.rU)} − ${P(c.gL)}) = ${S(c.apv.tv)}, PV ${S(c.apv.pvtv)} → V<sub>U</sub> = ${S(c.VU)}</p>${tbl(['Year', 'Debt at start', 'Tax shield', 'PV'], c.tsRows.map((r, i) => [i + 1, M(r.d), S(r.s), S(r.pv)]), 1)}<p>Permanent debt from year 4: ${P(c.t)} × ${M(c.LD[2])} / ${S(1 + c.kdL)}³ = ${S(c.tsPerm)}; PV tax shield = ${S(c.TS)}</p><p>Distress costs = ${P(c.pDef)} × ${M(c.BC)} = ${S(c.DC)}</p><p>V<sub>L</sub> = ${S(c.VU)} + ${S(c.TS)} − ${S(c.DC)} = ${S(c.VL)}; per share (${S(c.VL)} ${pm(c.adj)} − ${S(c.OV)}) / ${M(c.N)} = <b>${S(c.psA)}</b></p>` }) },

{ title: 'Sale to a private, undiversified buyer', short: 'Total beta, new WACC, illiquidity discount', links: ['private', 'emke'],
  build: c => ({ carried: [['Unlevered beta (step 3)', S(c.bU)], ['Target D/E; D/V (step 3)', SP(c.de) + '; ' + P(c.dv)], ['Tax rate', P(c.t)], ['r<sub>f</sub>; US ERP', P(c.rf) + '; ' + P(c.erp)], ['λ; CRP (step 2)', S(c.lam) + '; ' + SP(c.crp)], ['After-tax k<sub>d</sub> (step 4)', SP(c.kdA)], ['FCFF years 1–3; NOPAT year 3 (step 6)', [1, 2, 3].map(t => S(c.FCFF[t])).join('; ') + '; ' + S(c.NOPAT[3])], ['Stable growth; stable ROC (step 7)', P(c.gL) + '; ' + P(c.rocL)], ['Bridge items; options; shares (step 8)', S(c.adj) + '; ' + S(c.OV) + '; ' + M(c.N)]],
    text: `<p>A single private investor offers to buy ${c.F}. The buyer holds no diversified portfolio. The correlation of the industry with the market is ${B(c.rho)}. The buyer keeps the target capital structure. Apply an illiquidity discount of ${P(c.disc)} to the value per share.</p>`,
    parts: [num('Total unlevered beta', c.bT), num('Relevered total beta', c.bTL), pct('Cost of equity', c.keT), pct('WACC for the private buyer', c.WT), num('Value per share to the private buyer, after the discount', c.psT, '$'), mc('Which exit route gives the family the highest value, before synergies?', ['IPO or sale to a listed group (diversified investors)', 'Sale to the private investor', 'All routes give the same value'], 0)],
    sol: `<p>Total β<sub>u</sub> = ${S(c.bU)} / ${B(c.rho)} = ${S(c.bT)}; relevered: ${S(c.bT)} × (1 + (1 − ${P(c.t)}) × ${SP(c.de)}) = ${S(c.bTL)}</p><p>k<sub>e</sub> = ${P(c.rf)} + ${S(c.bTL)} × ${P(c.erp)} + ${S(c.lam)} × ${SP(c.crp)} = ${SP(c.keT)}</p><p>WACC = ${P(1 - c.dv)} × ${SP(c.keT)} + ${P(c.dv)} × ${SP(c.kdA)} = ${SP(c.WT)}</p><p>Value of operations = ${S(c.priv.pv)} + ${S(c.priv.pvtv)} = ${S(c.priv.V)}; per share ${S(c.psT0)}; after the discount ${S(c.psT0)} × (1 − ${P(c.disc)}) = <b>${S(c.psT)}</b></p><p>Diversified investors only price market risk and need no discount, so the IPO or a listed buyer pays more.</p>` }) },

{ title: 'Summary: football field & sensitivity', short: 'All values side by side, stable growth +0.5 pp', links: ['whatif'],
  build: c => ({ carried: [['DCF (FCFF), step 8', S(c.ps)], ['FCFE, step 9', S(c.psE)], ['Two-stage DDM, step 10', S(c.Vddm)], ['P/E, step 11', S(c.psPE)], ['EV/EBITDA, step 11', S(c.psEV)], ['P/BV, step 11', S(c.psPB)], ['APV (LBO), step 12', S(c.psA)], ['Private buyer after discount, step 13', S(c.psT)]],
    text: `<p>The table above shows the value per share of ${c.F} from every approach. The family asks how sensitive the DCF value is to the long-term growth assumption. Recompute the DCF value per share (FCFF route, option valuation) with stable growth of ${P(c.gL + 0.005)} instead of ${P(c.gL)}, holding everything else fixed (also ROC).</p>`,
    parts: [num('DCF value per share with higher stable growth', c.psS, '$'), pct('Change against the base case', c.psS / c.ps - 1), mc('What kind of analysis is this?', ['Sensitivity analysis', 'Scenario analysis', 'Monte Carlo simulation'], 0), mc('Which method fits the LBO, where debt is paid down on a fixed schedule?', ['APV', 'WACC with today\'s weights', 'FCFE at a constant kₑ'], 0)],
    sol: `<p>RR = ${P(c.gL + 0.005)} / ${P(c.rocL)}; FCFF₄ = ${S(c.sens.f4)}; TV₃ = ${S(c.sens.tv)}; PV TV = ${S(c.sens.pvtv)}</p><p>Value of operations = ${S(c.sens.pv)} + ${S(c.sens.pvtv)} = ${S(c.sens.V)}; per share = <b>${S(c.psS)}</b></p><p>Change = ${S(c.psS)} / ${S(c.ps)} − 1 = ${SP(c.psS / c.ps - 1)}</p><p>Higher growth needs more reinvestment, which partly offsets the gain.</p>` }) }
];


export { TOPICS, GROUPS, makeTask, makeCase, CASE_STEPS, parseNum, isOk };

const SHELL = `<div class="wrap"><nav class="tabs"><button type="button" id="btnMenu">Topics</button><button type="button" id="btnCase">Valuation case</button><button type="button" id="btnRules">Exam rules</button></nav><main id="view"></main></div>`;

/** Renders the guide into `root` and follows the URL hash (#t=topic, #case=seed&step=n). Returns the clean-up. */
export function mount(root: ShadowRoot): () => void {
root.innerHTML = `<style>${EXTRA_CSS}${CSS}</style>` + SHELL;
const view = root.getElementById('view');
let cur = null, task = null, sel = {}, score = { ok: 0, n: 0 };
let CASE = null;
const go = h => { if (location.hash === h) route(); else location.hash = h; };
root.getElementById('btnMenu').onclick = () => go('#');
root.getElementById('btnCase').onclick = () => go('#case');
root.getElementById('btnRules').onclick = () => go('#t=rules');
const topicTitle = id => { const t = TOPICS.find(x => x.id === id); return t ? t.title : id; };

/* ---------- Case progress (kept in the browser) ---------- */
const STORE = 'fv_case_progress_v1';
let ST = { cur: null, cases: {} };
try { const s = JSON.parse(localStorage.getItem(STORE)); if (s && s.cases) ST = s; } catch (e) {}
function saveStore() {
  try {
    const keys = Object.keys(ST.cases);
    if (keys.length > 10) keys.sort((a, b) => ST.cases[a].t - ST.cases[b].t).slice(0, keys.length - 10).forEach(k => delete ST.cases[k]);
    localStorage.setItem(STORE, JSON.stringify(ST));
  } catch (e) {}
}
const rec = seed => ST.cases[seed] || (ST.cases[seed] = { t: Date.now(), steps: {} });
function progress(seed) {
  const r = ST.cases[seed]; let done = 0, ok = 0, n = 0;
  if (r) Object.values(r.steps).forEach(s => { done++; ok += s.ok; n += s.n; });
  return { done, ok, n, all: done === CASE_STEPS.length };
}

function home() {
  cur = null;
  let h = `<p class="lead">${TOPICS.length} topics and one full valuation case. Each topic has an explanation, the formula, the professor's notes, an example question with new numbers at the click of a button, and common mistakes.</p><div class="menu">`;
  let caseNote = `${CASE_STEPS.length} linked steps: DCF, FCFE, DDM, multiples, APV and a private buyer, with country risk`;
  if (ST.cur && ST.cases[ST.cur]) { const p = progress(ST.cur); if (p.done) caseNote = p.all ? `Current case complete · ${p.ok} / ${p.n} correct` : `Current case: ${p.done} of ${CASE_STEPS.length} steps done · ${p.ok} / ${p.n} correct`; }
  h += `<h3>Full valuation case</h3><div class="list"><a class="item" href="#case"><span class="n">C</span><span>Value one firm, step by step<span class="d">${caseNote}</span></span></a></div>`;
  let i = 0;
  GROUPS.forEach(g => { h += `<h3>${g}</h3><div class="list">`; TOPICS.filter(t => t.group === g).forEach(t => { i++; h += `<a class="item" href="#t=${t.id}"><span class="n">${i}</span><span>${t.title}<span class="d">${t.short}</span></span></a>`; }); h += '</div>'; });
  view.innerHTML = h + '</div>';
  window.scrollTo(0, 0);
}

function topic(id) {
  const idx = TOPICS.findIndex(t => t.id === id); if (idx < 0) return home();
  const t = TOPICS[idx]; cur = t; score = { ok: 0, n: 0 };
  const prev = TOPICS[idx - 1], next = TOPICS[idx + 1];
  let h = `<button class="back" id="back">← Menu</button><div class="meta"><span class="t">${idx + 1} · ${t.title}</span><span class="g">${t.group}</span></div>`;
  h += `<h2>Explanation</h2>${t.explain}<p class="when"><b>When to use:</b> ${t.when}</p>`;
  if (t.formula) h += `<h2>Formula</h2><div class="fbox">${t.formula.map(f => `<div class="fline">${f}</div>`).join('')}</div>`;
  if (t.prof && t.prof.length) h += `<h2>Professor's exam notes</h2><div class="prof"><ul>${t.prof.map(p => `<li>${p}</li>`).join('')}</ul></div>`;
  h += `<h2>Example question</h2><div class="task" id="task"></div>`;
  h += `<h2>Common mistakes</h2><ol class="err">${t.errors.map(e => `<li>${e}</li>`).join('')}</ol>`;
  h += `<div class="pager"><button id="pv" ${prev ? '' : 'style="visibility:hidden"'}><small>previous</small>${prev ? '← ' + prev.title : ''}</button><button id="nx" ${next ? '' : 'style="visibility:hidden"'}><small>next</small>${next ? next.title + ' →' : ''}</button></div>`;
  view.innerHTML = h;
  root.getElementById('back').onclick = () => go('#');
  if (prev) root.getElementById('pv').onclick = () => go('#t=' + prev.id);
  if (next) root.getElementById('nx').onclick = () => go('#t=' + next.id);
  newTask(null);
  window.scrollTo(0, 0);
}

function newTask(avoid) {
  task = makeTask(cur, avoid);
  renderTask(root.getElementById('task'), [['skip', 'nw', 'New question', () => { newTask(task.gi); root.getElementById('task').scrollIntoView({ behavior: 'smooth', block: 'start' }); }]]);
}

/* extra: [[class, id, label, handler], ...] */
function renderTask(box, extra) {
  sel = {};
  const L = 'abcdefgh';
  let h = task.text + (task.parts.some(p => p.type === 'num') ? `<p class="hint">Enter percentages as numbers (14.5678, not 0.1457). Dot or comma both work. Answers within 2% count as correct.</p>` : '') + `<div class="parts">`;
  task.parts.forEach((p, i) => {
    if (p.type === 'num') h += `<div class="row"><span class="k">${L[i]})</span><span>${p.label}</span><span class="inp"><input class="ans" id="in${i}" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"><span class="unit">${p.suf || ''}</span></span><div class="fb" id="fb${i}"></div></div>`;
    else h += `<div class="row mcrow"><span class="k">${L[i]})</span><span>${p.label}</span><span></span><ul class="mc choice-list" id="mc${i}">${p.options.map((o, j) => `<li data-j="${j}"><i class="letter">${'abcd'[j]}</i><span>${o}</span></li>`).join('')}</ul><div class="fb" id="fb${i}"></div></div>`;
  });
  h += `</div><div class="btns"><button class="btn" id="chk">Check</button><button class="btn ghost" id="sol">Solution</button>${extra.map(x => `<button class="${x[0] === 'skip' ? 'skip' : 'btn ghost'}" id="${x[1]}">${x[2]}</button>`).join('')}<span class="score" id="sc"></span></div><div class="sol" id="solbox"><p><b>Solution</b></p>${task.sol}</div>`;
  box.innerHTML = h;
  task.parts.forEach((p, i) => {
    if (p.type === 'mc') root.querySelectorAll(`#mc${i} li`).forEach(li => li.onclick = () => { if (task.done) return; sel[i] = +li.dataset.j; root.querySelectorAll(`#mc${i} li`).forEach(x => x.classList.toggle('sel', x === li)); });
    else { const el = root.getElementById('in' + i); el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const nx = task.parts.findIndex((q, k) => k > i && q.type === 'num'); if (nx >= 0) root.getElementById('in' + nx).focus(); else check(); } }); }
  });
  root.getElementById('chk').onclick = () => check();
  root.getElementById('sol').onclick = () => root.getElementById('solbox').classList.toggle('show');
  extra.forEach(x => { root.getElementById(x[1]).onclick = x[3]; });
  updScore();
}

function check(replay) {
  let ok = 0;
  task.parts.forEach((p, i) => {
    const fb = root.getElementById('fb' + i);
    if (p.type === 'num') {
      const el = root.getElementById('in' + i), x = parseNum(el.value), good = isOk(p.ans, p.unit, x);
      el.classList.toggle('ok', good); el.classList.toggle('bad', !good);
      fb.className = 'fb ' + (good ? 'ok' : 'bad');
      fb.textContent = good ? 'correct' : (el.value.trim() === '' ? 'no input – ' : 'wrong – ') + 'answer: ' + nf(p.ans, 4) + (p.suf ? ' ' + p.suf : '');
      if (good) ok++;
    } else {
      const s = sel[i], good = s === p.correct;
      root.querySelectorAll(`#mc${i} li`).forEach(li => { const j = +li.dataset.j; li.classList.toggle('right', j === p.correct); li.classList.toggle('wrong', j === s && !good); li.classList.toggle('sel', j === s); });
      fb.className = 'fb ' + (good ? 'ok' : 'bad'); fb.innerHTML = good ? 'correct' : (s == null ? 'nothing selected – ' : 'wrong – ') + 'answer: ' + p.options[p.correct];
      if (good) ok++;
    }
  });
  if (task.isCase) {
    if (!replay) {
      const vals = task.parts.map((p, i) => p.type === 'num' ? root.getElementById('in' + i).value : (sel[i] != null ? p.options[sel[i]] : null));
      const r = rec(task.seed); r.steps[task.step] = { vals, ok, n: task.parts.length }; r.t = Date.now(); saveStore();
    }
    showStepStatus();
  } else if (!task.done) { score.ok += ok; score.n += task.parts.length; }
  task.done = true; updScore();
  if (ok < task.parts.length && !replay) root.getElementById('solbox').classList.add('show');
}
function updScore() {
  const el = root.getElementById('sc'); if (!el) return;
  if (task && task.isCase) { const p = progress(task.seed); el.textContent = `${p.done} of ${CASE_STEPS.length} steps done · ${p.ok} / ${p.n} correct`; return; }
  el.textContent = score.n ? `${score.ok} / ${score.n} correct` : '';
}

/* ---------- Full valuation case ---------- */
const newSeed = () => Math.floor(Math.random() * 1e9) + 1;
function getCase(seed) { if (!CASE || CASE.seed !== seed) CASE = makeCase(seed); return CASE; }
function setCurrent(seed) { if (ST.cur !== String(seed)) { ST.cur = String(seed); rec(seed); saveStore(); } }

function stepStatus(seed, i) {
  const r = ST.cases[seed], s = r && r.steps[i];
  if (!s) return `<span class="st">open</span>`;
  return `<span class="st done${s.ok === s.n ? ' full' : ''}">✓ ${s.ok} / ${s.n}</span>`;
}

/* values that make up the finished valuation: [label, step, part, key, unit] */
const KEYS = [['Cost of equity (λ approach)', 5, 0, 'ke', 'pct'], ['WACC (USD)', 5, 2, 'W', 'pct'], ['Value of operating assets', 7, 3, 'Vop', '$m'], ['Value of ordinary equity', 8, 1, 'Eq', '$m']];
const FIELD = [['DCF (FCFF)', 8, 2, 'ps'], ['FCFE', 9, 4, 'psE'], ['Two-stage DDM', 10, 3, 'Vddm'], ['P/E multiple', 11, 0, 'psPE'], ['EV/EBITDA multiple', 11, 2, 'psEV'], ['P/BV multiple', 11, 3, 'psPB'], ['APV (LBO)', 12, 4, 'psA'], ['Private buyer, after discount', 13, 4, 'psT']];
function yours(seed, step, part, ans, unit) {
  const r = ST.cases[seed], s = r && r.steps[step]; if (!s) return '–';
  const raw = s.vals[part], x = parseNum(raw); if (!isFinite(x)) return '<span class="bad">no answer</span>';
  const a = unit === 'pct' ? ans * 100 : ans, good = isOk(a, unit === 'pct' ? 'pct' : 'num', x);
  const shown = unit === 'pct' ? nf(Math.abs(x) <= 1.5 ? x * 100 : x, 4) + '%' : nf(x, 4);
  return `<span class="${good ? 'ok' : 'bad'}">${good ? '✓' : '✗'} ${shown}</span>`;
}
function resultBlock(seed, c) {
  const p = progress(seed), pctOk = p.n ? p.ok / p.n * 100 : 0;
  let h = `<h2>Your completed valuation</h2><p><b>Case complete.</b> You worked through all ${CASE_STEPS.length} steps: ${p.ok} of ${p.n} parts correct (${nf(pctOk, 1)}%). Green means your answer was within the 2% tolerance.</p>`;
  h += tbl(['Key result', 'Your answer', 'Correct'], KEYS.map(k => [k[0], yours(seed, k[1], k[2], c[k[3]], k[4]), k[4] === 'pct' ? SP(c[k[3]]) : S(c[k[3]])]), 1);
  const max = Math.max(...FIELD.map(f => c[f[3]]));
  h += `<p>Value per share of ${c.F} by approach ($):</p>` + tbl(['Approach', 'Your answer', 'Correct', ''], FIELD.map(f => [f[0], yours(seed, f[1], f[2], c[f[3]], '$'), S(c[f[3]]), `<span class="bar" style="width:${Math.max(2, Math.round(140 * c[f[3]] / max))}px"></span>`]), 1);
  const vals = FIELD.map(f => c[f[3]]);
  h += `<p>Range: ${S(Math.min(...vals))} to ${S(Math.max(...vals))} per share. The diversified exits (IPO or listed buyer, ${S(c.ps)}) and the LBO (${S(c.psA)}) pay far more than the private investor (${S(c.psT)}), whose total beta and illiquidity discount cut the value.</p>`;
  return h;
}

function caseHome(seed) {
  const c = getCase(seed), [A, Z] = c.segs; cur = null; setCurrent(seed); task = { isCase: true, seed };
  const p = progress(seed), firstOpen = CASE_STEPS.findIndex((_, i) => !(ST.cases[seed] && ST.cases[seed].steps[i + 1])) + 1;
  let h = `<button class="back" id="back">← Menu</button><div class="meta"><span class="t">Full valuation case · ${c.F}</span><span class="g" id="sc"></span></div>`;
  if (p.all) h += resultBlock(seed, c);
  h += `<h2>The case</h2><p>${c.F} is a family-owned group domiciled in ${c.L}. It runs two businesses, ${A.n.toLowerCase()} and ${Z.n.toLowerCase()}, with revenue of $${M(c.R0)}m. The family is weighing three exit routes: an IPO or a sale to a listed group, an LBO by a private equity fund, or a sale to a single private investor who is not diversified.</p><p>You value ${c.F} in US dollars in ${CASE_STEPS.length} linked steps. Every step lists the correct results of the earlier steps it needs, so a mistake only costs that step, as in the exam. Your answers are saved in this browser, and a step counts as done once you have checked it.</p>`;
  h += `<h2>Steps</h2><div class="menu"><div class="list">` + CASE_STEPS.map((s, i) => `<a class="item item3" href="#case=${seed}&step=${i + 1}"><span class="n">${i + 1}</span><span>${s.title}<span class="d">${s.short}</span></span>${stepStatus(seed, i + 1)}</a>`).join('') + `</div></div>`;
  h += `<div class="btns">${p.all ? '' : `<button class="btn" id="start">${p.done ? `Continue with step ${firstOpen}` : 'Start with step 1'}</button>`}<button class="skip" id="nc">Start a new case with new numbers</button></div>`;
  view.innerHTML = h;
  root.getElementById('back').onclick = () => go('#');
  if (!p.all) root.getElementById('start').onclick = () => go(`#case=${seed}&step=${firstOpen}`);
  root.getElementById('nc').onclick = () => go('#case=' + newSeed());
  updScore(); window.scrollTo(0, 0);
}

function showStepStatus() {
  const el = root.getElementById('stepst'); if (!el) return;
  const s = ST.cases[task.seed] && ST.cases[task.seed].steps[task.step], p = progress(task.seed);
  let h = s ? `Done · ${s.ok} / ${s.n} correct in your last check` : 'Open';
  const tk = root.getElementById('tick' + task.step); if (tk && s) { tk.textContent = '✓'; tk.classList.add('done'); }
  if (p.all) h += ` · <a href="#case=${task.seed}">Case complete – see your full valuation</a>`;
  el.innerHTML = h;
}

function caseStep(seed, n) {
  const c = getCase(seed), st = CASE_STEPS[n - 1]; if (!st) return caseHome(seed);
  cur = null; setCurrent(seed);
  const b = st.build(c), N = CASE_STEPS.length, prev = n > 1 ? CASE_STEPS[n - 2] : null, next = n < N ? CASE_STEPS[n] : null;
  let h = `<button class="back" id="back">← Case overview</button><div class="meta"><span class="t">Step ${n} of ${N} · ${st.title}</span><span class="g">${c.F}</span></div>`;
  h += `<div class="ticks">${CASE_STEPS.map((_, i) => { const s = ST.cases[seed] && ST.cases[seed].steps[i + 1]; return `<a id="tick${i + 1}" href="#case=${seed}&step=${i + 1}" class="${s ? 'done' : ''}${i + 1 === n ? ' here' : ''}" title="Step ${i + 1}">${s ? '✓' : i + 1}</a>`; }).join('')}</div>`;
  h += `<p class="revise"><span id="stepst"></span><br>Revise: ${st.links.map(id => `<a href="#t=${id}">${topicTitle(id)}</a>`).join(' · ')}</p>`;
  if (b.carried.length) h += `<h2>Carried from earlier steps</h2><p class="hint">Correct values. A mistake in an earlier step does not carry forward.</p><div class="tscroll"><table class="data num carry"><tr><th>Input</th><th>Value</th></tr>${b.carried.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table></div>`;
  h += `<h2>Task</h2><div class="task" id="task"></div>`;
  h += `<div class="pager"><button id="pv"><small>previous</small>← ${prev ? prev.title : 'Case overview'}</button><button id="nx"><small>next</small>${next ? next.title : 'Your completed valuation'} →</button></div>`;
  view.innerHTML = h;
  const toNext = () => go(next ? `#case=${seed}&step=${n + 1}` : '#case=' + seed);
  root.getElementById('back').onclick = () => go('#case=' + seed);
  root.getElementById('pv').onclick = () => go(prev ? `#case=${seed}&step=${n - 1}` : '#case=' + seed);
  root.getElementById('nx').onclick = toNext;
  task = { text: b.text, parts: b.parts, sol: b.sol, isCase: true, seed: String(seed), step: n };
  const draw = () => {
    renderTask(root.getElementById('task'), [['ghost', 'nxs', next ? 'Next step →' : 'See your valuation →', toNext], ['skip', 'again', 'Try this step again', () => { task.done = false; draw(); }]]);
    showStepStatus();
  };
  draw();
  const saved = ST.cases[seed] && ST.cases[seed].steps[n];
  if (saved) {
    task.parts.forEach((p, i) => {
      const v = saved.vals[i];
      if (p.type === 'num') root.getElementById('in' + i).value = v || '';
      else { const j = p.options.indexOf(v); if (j >= 0) sel[i] = j; }
    });
    check(true);
  }
  window.scrollTo(0, 0);
}

function route() {
  const h = location.hash;
  let m = h.match(/^#t=([\w-]+)/); if (m) return topic(m[1]);
  if (h === '#case') { location.replace('#case=' + (ST.cur || newSeed())); return; }
  m = h.match(/^#case=(\d+)(?:&step=(\d+))?/);
  if (m) return m[2] ? caseStep(+m[1], +m[2]) : caseHome(+m[1]);
  home();
}
const markTab = () => {
  const h = location.hash, on = h.startsWith('#case') ? 'btnCase' : h === '#t=rules' ? 'btnRules' : 'btnMenu';
  ['btnMenu', 'btnCase', 'btnRules'].forEach(id => root.getElementById(id).classList.toggle('on', id === on));
};
const onHash = () => { route(); markTab(); };
window.addEventListener('hashchange', onHash);
onHash();
return () => window.removeEventListener('hashchange', onHash);
}

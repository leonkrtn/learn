/* Treynor-Black with two or three analysed stocks (lecture 4, steps 1–13), the forecast-precision and
   benchmark-risk adjustments, and the value of active management. */
import { type Concept, type Model, type Task, FR, conceptTask, draw, f, g, grid, mc, num, overview, p, pc, pct, pg, pick, sample, tbl } from '../core';

type Stock = { name: string; a: number; b: number; se: number };
export type TB = {
  ERM: number; sM: number; st: Stock[];
  w0: number[]; w: number[]; aA: number; bA: number; vA: number; sA: number;
  wA0: number; wA: number; wM: number; wi: number[];
  bP: number; ERP: number; vP: number; sP: number; SRP: number; SRM: number; IR: number; M2: number;
};

const NAMES = ['Atlas', 'Boreal', 'Cygnus', 'Delta Foods', 'Eldor', 'Fjord Energy', 'Gaia Tech', 'Helix Pharma'];

export function solveTB(ERM: number, sM: number, st: Stock[]): TB {
  const w0 = st.map(s => s.a / (s.se * s.se)), sum = w0.reduce((x, y) => x + y, 0);
  const w = w0.map(x => x / sum);
  const aA = w.reduce((x, wi, i) => x + wi * st[i].a, 0), bA = w.reduce((x, wi, i) => x + wi * st[i].b, 0);
  const vA = w.reduce((x, wi, i) => x + wi * wi * st[i].se * st[i].se, 0), sA = Math.sqrt(vA);
  const wA0 = (aA / vA) / (ERM / (sM * sM)), wA = wA0 / (1 + (1 - bA) * wA0), wM = 1 - wA;
  const bP = wM + wA * bA, ERP = bP * ERM + wA * aA, vP = bP * bP * sM * sM + wA * wA * vA, sP = Math.sqrt(vP);
  const SRM = ERM / sM, SRP = ERP / sP;
  return { ERM, sM, st, w0, w, aA, bA, vA, sA, wA0, wA, wM, wi: w.map(x => x * wA), bP, ERP, vP, sP, SRP, SRM, IR: aA / sA, M2: (SRP - SRM) * sM };
}

export function makeTB(n = pick([2, 2, 3])): TB {
  return draw(() => {
    const names = sample(NAMES, n);
    const st = names.map(name => ({ name, a: grid(-0.02, 0.05, 0.005), b: grid(0.6, 1.6, 0.1), se: grid(0.15, 0.45, 0.05) }));
    return solveTB(grid(0.05, 0.09, 0.005), grid(0.15, 0.22, 0.01), st);
  }, t => t.st.every(s => s.a !== 0) && Math.abs(t.w0.reduce((x, y) => x + y, 0)) > 0.1 && t.w.every(x => Math.abs(x) < 4) &&
    1 + (1 - t.bA) * t.wA0 > 0.2 && t.wA > 0.02 && t.wA < 2.5 && t.aA > 0);
}

const stockTable = (t: TB) => tbl(['Stock', 'α', 'β', 'σ(e)'], t.st.map(s => [s.name, pg(s.a, 1), g(s.b, 2), pg(s.se, 0)]));
const mkt = (t: TB) => `The market index has a risk premium E(R<sub>M</sub>) = ${pg(t.ERM, 1)} and a standard deviation σ<sub>M</sub> = ${pg(t.sM, 0)}.`;

/* ---------- solution lines ---------- */
const s1 = (t: TB) => `<b>Step 1, alpha per unit of residual variance:</b> ${t.st.map((s, i) => `w<sub>${s.name}</sub><sup>0</sup> = ${FR(g(s.a, 3), g(s.se, 2) + '²')} = ${f(t.w0[i], 4)}`).join('; ')}.`;
const s2 = (t: TB) => `<b>Step 2, rescale to sum 1:</b> Σw<sup>0</sup> = ${f(t.w0.reduce((x, y) => x + y, 0), 4)}, so ${t.st.map((s, i) => `w<sub>${s.name}</sub> = ${f(t.w[i], 4)}`).join(', ')}.`;
const s3 = (t: TB) => `<b>Steps 3–5, active portfolio A:</b> α<sub>A</sub> = Σw<sub>i</sub>α<sub>i</sub> = ${pc(t.aA, 3)}; β<sub>A</sub> = Σw<sub>i</sub>β<sub>i</sub> = ${f(t.bA, 4)}; σ²(e<sub>A</sub>) = Σw<sub>i</sub>²σ²(e<sub>i</sub>) = ${f(t.vA, 5)}, σ(e<sub>A</sub>) = ${pc(t.sA, 3)}.`;
const s6 = (t: TB) => `<b>Step 6, initial weight:</b> w<sub>A</sub><sup>0</sup> = ${FR('α<sub>A</sub>/σ²(e<sub>A</sub>)', 'E(R<sub>M</sub>)/σ<sub>M</sub>²')} = ${FR(`${f(t.aA, 5)}/${f(t.vA, 5)}`, `${g(t.ERM, 3)}/${g(t.sM * t.sM, 4)}`)} = ${FR(f(t.aA / t.vA, 4), f(t.ERM / t.sM ** 2, 4))} = ${f(t.wA0, 4)}.`;
const s7 = (t: TB) => `<b>Step 7, beta adjustment:</b> w<sub>A</sub>* = ${FR('w<sub>A</sub><sup>0</sup>', '1 + (1 − β<sub>A</sub>)w<sub>A</sub><sup>0</sup>')} = ${FR(f(t.wA0, 4), `1 + (1 − ${f(t.bA, 4)}) × ${f(t.wA0, 4)}`)} = ${f(t.wA, 4)}; step 8: w<sub>M</sub> = 1 − w<sub>A</sub>* = ${f(t.wM, 4)}.`;
const s9 = (t: TB) => `<b>Step 9, weights of the stocks:</b> ${t.st.map((s, i) => `${s.name}: ${f(t.w[i], 4)} × ${f(t.wA, 4)} = ${f(t.wi[i], 4)}`).join('; ')}.`;
const s10 = (t: TB) => `<b>Steps 10–12, optimal portfolio:</b> β<sub>P</sub> = w<sub>M</sub> + w<sub>A</sub>*β<sub>A</sub> = ${f(t.wM, 4)} + ${f(t.wA, 4)} × ${f(t.bA, 4)} = ${f(t.bP, 4)}; E(R<sub>P</sub>) = β<sub>P</sub>E(R<sub>M</sub>) + w<sub>A</sub>*α<sub>A</sub> = ${f(t.bP, 4)} × ${pg(t.ERM, 1)} + ${f(t.wA, 4)} × ${pc(t.aA, 3)} = ${pc(t.ERP, 3)}; σ<sub>P</sub>² = β<sub>P</sub>²σ<sub>M</sub>² + w<sub>A</sub>*²σ²(e<sub>A</sub>) = ${f(t.vP, 5)}, σ<sub>P</sub> = ${pc(t.sP, 3)}.`;
const s13 = (t: TB) => `<b>Step 13, Sharpe ratio:</b> SR<sub>P</sub> = ${FR(pc(t.ERP, 3), pc(t.sP, 3))} = ${f(t.SRP, 4)}. Check: √(SR<sub>M</sub>² + IR<sub>A</sub>²) = √(${f(t.SRM, 4)}² + ${f(t.IR, 4)}²) = ${f(Math.sqrt(t.SRM ** 2 + t.IR ** 2), 4)}, with IR<sub>A</sub> = α<sub>A</sub>/σ(e<sub>A</sub>) = ${f(t.IR, 4)}.`;
const sM2 = (t: TB) => `<b>M²:</b> (SR<sub>P</sub> − SR<sub>M</sub>)·σ<sub>M</sub> = (${f(t.SRP, 4)} − ${f(t.SRM, 4)}) × ${pg(t.sM, 0)} = ${pc(t.M2, 3)}.`;

/* ---------- task types ---------- */
function active(): Task {
  const t = makeTB();
  return {
    text: p('Analysts cover the following stocks (single-index model, residuals uncorrelated):') + stockTable(t) + p('Build the active portfolio A of the Treynor-Black model.'),
    parts: [
      num(`Weight of ${t.st[0].name} within the active portfolio`, t.w[0], 'x', 3),
      pct('Alpha of the active portfolio α<sub>A</sub>', t.aA, 3),
      num('Beta of the active portfolio β<sub>A</sub>', t.bA, 'x', 3),
      pct('Residual standard deviation σ(e<sub>A</sub>)', t.sA, 2),
    ],
    sol: [s1(t), s2(t), s3(t), 'σ²(e<sub>A</sub>) = Σw<sub>i</sub>²σ²(e<sub>i</sub>) only because the residuals are uncorrelated in the single-index model.'],
  };
}

function weight(): Task {
  const t = makeTB(1);
  const s = t.st[0];
  return {
    text: p(`Your whole active position is one fund (the active portfolio) with α<sub>A</sub> = ${pg(s.a, 1)}, β<sub>A</sub> = ${g(s.b, 2)} and residual standard deviation σ(e<sub>A</sub>) = ${pg(s.se, 0)}. ${mkt(t)}`) +
      p('Combine it optimally with the passive index.'),
    parts: [
      num('Initial weight w<sub>A</sub><sup>0</sup>', t.wA0, 'x', 3),
      num('Adjusted optimal weight w<sub>A</sub>*', t.wA, 'x', 3),
      num('Weight of the index w<sub>M</sub>', t.wM, 'x', 3),
      num('Maximum Sharpe ratio of the combination', t.SRP, 'x', 3),
    ],
    sol: [s6(t), s7(t), `<b>Sharpe ratio:</b> SR<sub>P</sub> = √(SR<sub>M</sub>² + IR<sub>A</sub>²) = √(${f(t.SRM, 4)}² + ${f(t.IR, 4)}²) = ${f(t.SRP, 4)}, with SR<sub>M</sub> = ${FR(g(t.ERM, 3), g(t.sM, 2))} and IR<sub>A</sub> = ${FR(g(s.a, 3), g(s.se, 2))}.`],
  };
}

function perf(): Task {
  const t = makeTB();
  return {
    text: p('Treynor-Black: the stocks below form the active portfolio.') + stockTable(t) + p(`${mkt(t)} Find the optimal risky portfolio P and its performance.`),
    parts: [
      num('Optimal weight of the active portfolio w<sub>A</sub>*', t.wA, 'x', 3),
      num('Beta of the optimal portfolio β<sub>P</sub>', t.bP, 'x', 3),
      pct('Risk premium of the optimal portfolio E(R<sub>P</sub>)', t.ERP, 3),
      num('Sharpe ratio of the optimal portfolio', t.SRP, 'x', 3),
      pct('M² of the optimal portfolio', t.M2, 3),
    ],
    sol: [s1(t), s2(t), s3(t), s6(t), s7(t), s10(t), s13(t), sM2(t)],
  };
}

function stocks(): Task {
  const t = makeTB();
  return {
    text: p('Treynor-Black with the following analysed stocks:') + stockTable(t) + p(`${mkt(t)} What are the final positions?`),
    parts: [
      ...t.st.map((s, i) => num(`Weight of ${s.name} in the optimal risky portfolio`, t.wi[i], 'x', 3)),
      num('Weight of the passive index', t.wM, 'x', 3),
    ],
    sol: [s1(t), s2(t), s3(t), s6(t), s7(t), s9(t)],
  };
}

/** Kane-Kim-White: shrink alphas by the forecasts’ R², then the benchmark (tracking-error) risk of the position. */
function adjust(): Task {
  const t0 = makeTB(1), s = t0.st[0], r2 = pick([0.05, 0.1, 0.2, 0.25, 0.3, 0.5]);
  const t = solveTB(t0.ERM, t0.sM, [{ ...s, a: r2 * s.a }]);
  const te = (x: TB) => Math.abs(x.wA) * Math.sqrt((1 - x.bA) ** 2 * x.sM ** 2 + x.vA);
  return {
    text: p(`An analyst forecasts α = ${pg(s.a, 1)} for a stock with β = ${g(s.b, 2)} and σ(e) = ${pg(s.se, 0)}. Regressing realised abnormal returns on past forecasts gives R² = ${g(r2, 2)}. ${mkt(t0)}`),
    parts: [
      pct('Alpha adjusted for forecast precision', t.aA, 3),
      num('Optimal weight w<sub>A</sub>* with the unadjusted alpha', t0.wA, 'x', 3),
      num('Optimal weight w<sub>A</sub>* with the adjusted alpha', t.wA, 'x', 3),
      pct('Benchmark risk σ(T<sub>E</sub>) of the adjusted position', te(t), 3),
    ],
    sol: [
      `<b>Adjusted alpha:</b> α̃ = R²·α = ${g(r2, 2)} × ${pg(s.a, 1)} = ${pc(t.aA, 3)} (shrinks towards zero).`,
      `<b>Unadjusted:</b> w<sup>0</sup> = ${FR(`${g(s.a, 3)}/${g(s.se, 2)}²`, `${g(t0.ERM, 3)}/${g(t0.sM, 2)}²`)} = ${f(t0.wA0, 4)}, w* = ${FR(f(t0.wA0, 4), `1 + (1 − ${g(s.b, 2)}) × ${f(t0.wA0, 4)}`)} = ${f(t0.wA, 4)}.`,
      `<b>Adjusted:</b> w<sup>0</sup> = ${f(t.wA0, 4)}, w* = ${FR(f(t.wA0, 4), `1 + (1 − ${g(s.b, 2)}) × ${f(t.wA0, 4)}`)} = ${f(t.wA, 4)}: far less extreme.`,
      `<b>Benchmark risk:</b> T<sub>E</sub> = R<sub>P</sub> − R<sub>M</sub>, σ(T<sub>E</sub>) = w<sub>A</sub>·√((1 − β<sub>A</sub>)²σ<sub>M</sub>² + σ²(e<sub>A</sub>)) = ${f(t.wA, 4)} × √(${f((1 - s.b) ** 2 * t.sM ** 2, 5)} + ${f(t.vA, 4)}) = ${pc(te(t), 3)}.`,
    ],
  };
}

function fee(): Task {
  const n = pick([20, 50, 100, 200, 500]), a = grid(0.005, 0.03, 0.0025), se = grid(0.15, 0.4, 0.05), A = pick([2, 3, 4]), r2 = pick([1, 0.5, 0.2, 0.1, 0.05]);
  const ir = r2 * a / se, fe = n * ir * ir / (2 * A);
  return {
    text: p(`A fund’s analysts forecast an alpha of ${pg(a, 2)} per year on average for each of ${n} stocks, with residual standard deviation ${pg(se, 0)}. ${r2 < 1 ? `Past forecasts have an R² of ${g(r2, 2)}.` : 'The forecasts are perfectly precise.'} Investors are mean-variance with risk aversion A = ${A}.`),
    parts: [
      num('Information ratio per stock (after the precision adjustment)', ir, 'x', 4),
      pct('Maximum fee per year the investor would pay for active management', fe, 3),
      mc('Why can even a tiny IR per stock justify a sizeable fee?', 'The fee grows with the number of stocks N: economies of scale', ['The fee grows with A', 'IR is squared, so small values become large', 'Fees are charged on the active portfolio only']),
    ],
    sol: [
      `<b>IR per stock:</b> IR = R²·α/σ(e) = ${g(r2, 2)} × ${FR(g(a, 4), g(se, 2))} = ${f(ir, 5)}.`,
      `<b>Fee:</b> f = ${FR('1', '2A')}·ΣIR<sub>i</sub>² = ${FR(`${n} × ${f(ir, 5)}²`, `2 × ${A}`)} = ${pc(fe, 3)} (Kane, Marcus and Trippi).`,
      'The fee rises in proportion to N, falls with risk aversion and with poorer forecast precision.',
    ],
  };
}

const CONCEPTS: Concept[] = [
  { q: 'Which model does Treynor-Black assume?', a: 'The single-index model with uncorrelated residuals', w: ['The CAPM with zero alphas', 'A multi-factor APT', 'The consumption CAPM'], why: 'cov(e<sub>i</sub>, e<sub>j</sub>) = 0, so σ²(e<sub>A</sub>) = Σw<sub>i</sub>²σ²(e<sub>i</sub>).' },
  { q: 'How are the stocks weighted inside the active portfolio?', a: 'In proportion to α<sub>i</sub>/σ²(e<sub>i</sub>)', w: ['In proportion to α<sub>i</sub>/β<sub>i</sub>', 'Equally', 'In proportion to market value'], why: 'Each stock’s weight reflects its alpha per unit of residual variance, then rescaled to sum 1.' },
  { q: 'Why is w<sub>A</sub><sup>0</sup> adjusted to w<sub>A</sub>* = w<sub>A</sub><sup>0</sup>/[1 + (1 − β<sub>A</sub>)w<sub>A</sub><sup>0</sup>]?', a: 'Because the active portfolio also carries market risk through β<sub>A</sub>', w: ['To make weights sum to 1 within A', 'To correct for forecast errors', 'To cap leverage at 100%'], why: 'With β<sub>A</sub> ≠ 1 the active position changes the market exposure of the total portfolio.' },
  { q: 'What does the maximum Sharpe ratio of the TB portfolio equal?', a: '√(SR<sub>M</sub>² + IR<sub>A</sub>²)', w: ['SR<sub>M</sub> + IR<sub>A</sub>', 'IR<sub>A</sub> only', 'SR<sub>M</sub>·(1 + α<sub>A</sub>)'], why: 'The information ratio of the active portfolio adds to the squared Sharpe ratio of the market.' },
  { q: 'Why is TB rarely applied “off the shelf”?', a: 'It gives extreme long-short weights when alphas are not adjusted for forecast precision', w: ['It cannot handle more than two stocks', 'It ignores the market portfolio', 'It requires a full covariance matrix'], why: 'Analyst alphas are mostly noise (R² ≈ 0.001 in Kane, Kim and White); unadjusted they create wild weights.' },
  { q: 'Which remedies does the lecture propose for extreme TB weights?', a: 'Weight constraints, benchmark-risk limits and shrinking alphas by R²', w: ['Ignoring the market index', 'Using monthly instead of annual data', 'Setting all betas to one'], why: 'Restricting positions, managing tracking error and adjusting for analyst forecast errors.' },
  { q: 'What is benchmark risk?', a: 'The standard deviation of the tracking error T<sub>E</sub> = R<sub>P</sub> − R<sub>M</sub>', w: ['The beta of the active portfolio', 'The variance of the market', 'The residual SD of a single stock'], why: 'σ(T<sub>E</sub>) = w<sub>A</sub>√((1 − β<sub>A</sub>)²σ<sub>M</sub>² + σ²(e<sub>A</sub>)).' },
  { q: 'Limiting benchmark risk when the inputs are correct …', a: 'reduces efficiency', w: ['increases the Sharpe ratio', 'has no effect', 'makes alpha larger'], why: 'A constraint can only lower the optimum if the inputs are right; it helps when inputs are wrong.' },
  { q: 'What happens to TB as σ(e<sub>A</sub>) → 0?', a: 'It takes a massive position in A, like an APT arbitrage', w: ['It holds only the market', 'The weight in A goes to zero', 'The Sharpe ratio falls'], why: 'With no residual risk the alpha is riskless: TB converges to the APT limiting case.' },
];

export const TB_MODEL: Model = {
  id: 'tb',
  name: 'Treynor-Black',
  lecture: 'Lecture 4: Active portfolio management',
  overview: overview({
    idea: 'Combine a passive index with an active portfolio of stocks that analysts believe have alpha, using the single-index model. The active portfolio’s information ratio decides how much it adds.',
    steps: [
      'w<sub>i</sub><sup>0</sup> = α<sub>i</sub>/σ²(e<sub>i</sub>) for each stock; rescale: w<sub>i</sub> = w<sub>i</sub><sup>0</sup>/Σw<sub>j</sub><sup>0</sup>.',
      'Active portfolio: α<sub>A</sub> = Σw<sub>i</sub>α<sub>i</sub>, β<sub>A</sub> = Σw<sub>i</sub>β<sub>i</sub>, σ²(e<sub>A</sub>) = Σw<sub>i</sub>²σ²(e<sub>i</sub>).',
      `w<sub>A</sub><sup>0</sup> = ${FR('α<sub>A</sub>/σ²(e<sub>A</sub>)', 'E(R<sub>M</sub>)/σ<sub>M</sub>²')}, then w<sub>A</sub>* = ${FR('w<sub>A</sub><sup>0</sup>', '1 + (1 − β<sub>A</sub>)w<sub>A</sub><sup>0</sup>')}, w<sub>M</sub> = 1 − w<sub>A</sub>*, stock i: w<sub>i</sub>·w<sub>A</sub>*.`,
      'β<sub>P</sub> = w<sub>M</sub> + w<sub>A</sub>*β<sub>A</sub>; E(R<sub>P</sub>) = β<sub>P</sub>E(R<sub>M</sub>) + w<sub>A</sub>*α<sub>A</sub>; σ<sub>P</sub>² = β<sub>P</sub>²σ<sub>M</sub>² + (w<sub>A</sub>*)²σ²(e<sub>A</sub>).',
      'SR<sub>P</sub>² = SR<sub>M</sub>² + IR<sub>A</sub>², IR<sub>A</sub> = α<sub>A</sub>/σ(e<sub>A</sub>); M² = (SR<sub>P</sub> − SR<sub>M</sub>)σ<sub>M</sub>.',
    ],
    formulas: ['Forecast precision: α̃ = R²·α', 'Benchmark risk: σ(T<sub>E</sub>) = w<sub>A</sub>√((1 − β<sub>A</sub>)²σ<sub>M</sub>² + σ²(e<sub>A</sub>))', 'Value of active management: f = ΣIR<sub>i</sub>²/(2A)'],
    rule: 'TB is about security analysis; unadjusted alphas give wild weights, so shrink alphas or cap benchmark risk.',
    pitfalls: ['Dividing α by σ(e) instead of σ²(e) in step 1.', 'Forgetting the β<sub>A</sub> adjustment in step 7.', 'Summing σ(e) instead of w²σ²(e) for the active portfolio.'],
  }),
  types: [
    { key: 'tb.active', name: 'Steps 1–5: active portfolio', gen: active },
    { key: 'tb.weight', name: 'Steps 6–8: weight of the active portfolio', gen: weight },
    { key: 'tb.stocks', name: 'Step 9: final stock weights', gen: stocks },
    { key: 'tb.perf', name: 'Steps 10–13: performance and M²', gen: perf },
    { key: 'tb.adjust', name: 'Forecast precision and benchmark risk', gen: adjust },
    { key: 'tb.fee', name: 'Value of active management', gen: fee },
    { key: 'tb.concept', name: 'Concept questions', gen: () => conceptTask(CONCEPTS) },
  ],
};

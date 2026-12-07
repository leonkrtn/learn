/* The Galton method (Barroso and Saxena, 2021; lecture 5): regress past out-of-sample values on past ex-ante
   estimates and use the fitted line to correct today's estimates. */
import { type Concept, type Model, type Task, FR, conceptTask, draw, f, g, grid, mc, num, overview, p, pct, pg, pick, ri, tbl } from '../core';

/** The slopes and intercepts on the lecture's slide (monthly data). */
const SLIDE = { cov: [0.0, 0.36], corr: [0.13, 0.28], var: [0.01, 0.55], mean: [0.01, -0.16] } as const;

/** Galton-corrected variances and correlation of two stocks, and the minimum-variance weight before and after. */
function correct(): Task {
  const t = draw(() => {
    const slide = Math.random() < 0.5;
    const av = slide ? SLIDE.var[0] : grid(0.002, 0.012, 0.001), bv = slide ? SLIDE.var[1] : grid(0.4, 0.7, 0.05);
    const ac = slide ? SLIDE.corr[0] : grid(0.05, 0.2, 0.01), bc = slide ? SLIDE.corr[1] : grid(0.2, 0.5, 0.02);
    const v1 = grid(0.002, 0.03, 0.001), v2 = grid(0.002, 0.03, 0.001), r = grid(-0.2, 0.8, 0.05);
    const cv1 = av + bv * v1, cv2 = av + bv * v2, cr = ac + bc * r;
    const c = r * Math.sqrt(v1 * v2), cc = cr * Math.sqrt(cv1 * cv2);
    const gmv = (a: number, b: number, k: number) => (b - k) / (a + b - 2 * k);
    return { slide, av, bv, ac, bc, v1, v2, r, cv1, cv2, cr, c, cc, h: gmv(v1, v2, c), w: gmv(cv1, cv2, cc) };
  }, t => Math.abs(t.v1 - t.v2) > 0.004 && t.cv1 > 0 && t.cv2 > 0);
  return {
    text: p(`Two stocks have historical (in-sample) monthly variances of ${g(t.v1, 4)} (stock 1) and ${g(t.v2, 4)} (stock 2) and a historical correlation of ${g(t.r, 2)}.`) +
      p(`Past out-of-sample values regressed on past estimates gave${t.slide ? ' (the lecture’s table)' : ''}:`) +
      tbl(['Input', 'Intercept', 'Slope'], [['Variance', g(t.av, 4), g(t.bv, 2)], ['Correlation', g(t.ac, 2), g(t.bc, 2)]]),
    parts: [
      num('Galton-corrected variance of stock 1', t.cv1, 'x', 5),
      num('Galton-corrected variance of stock 2', t.cv2, 'x', 5),
      num('Galton-corrected correlation', t.cr, 'x', 4),
      num('Weight of stock 1 in the minimum-variance portfolio, historical inputs', t.h, 'x', 3),
      num('Weight of stock 1 in the minimum-variance portfolio, corrected inputs', t.w, 'x', 3),
    ],
    sol: [
      `<b>Correction:</b> forecast = intercept + slope × historical estimate. Variances: ${g(t.av, 4)} + ${g(t.bv, 2)} × ${g(t.v1, 4)} = ${f(t.cv1, 5)} and ${g(t.av, 4)} + ${g(t.bv, 2)} × ${g(t.v2, 4)} = ${f(t.cv2, 5)}.`,
      `<b>Correlation:</b> ${g(t.ac, 2)} + ${g(t.bc, 2)} × ${g(t.r, 2)} = ${f(t.cr, 4)}.`,
      `<b>Covariances:</b> historical ρσ<sub>1</sub>σ<sub>2</sub> = ${f(t.c, 6)}; corrected ${f(t.cr, 4)} × √(${f(t.cv1, 5)} × ${f(t.cv2, 5)}) = ${f(t.cc, 6)}.`,
      `<b>Minimum variance:</b> w<sub>1</sub> = ${FR('σ<sub>2</sub>² − cov', 'σ<sub>1</sub>² + σ<sub>2</sub>² − 2cov')}. Historical: ${FR(`${g(t.v2, 4)} − ${f(t.c, 6)}`, `${g(t.v1, 4)} + ${g(t.v2, 4)} − 2 × ${f(t.c, 6)}`)} = ${f(t.h, 4)}. Corrected: ${FR(`${f(t.cv2, 5)} − ${f(t.cc, 6)}`, `${f(t.cv1, 5)} + ${f(t.cv2, 5)} − 2 × ${f(t.cc, 6)}`)} = ${f(t.w, 4)}.`,
      'The corrected inputs regress towards the mean, so the weights are less extreme without any constraint.',
    ],
  };
}

/** Estimate the Galton line by OLS from a few past (estimate, realised) pairs, then correct a new estimate. */
function regress(): Task {
  const t = draw(() => {
    const kind = pick(['beta', 'volatility'] as const);
    const n = ri(4, 5), a0 = kind === 'beta' ? grid(0.3, 0.6, 0.05) : grid(0.05, 0.1, 0.01), b0 = grid(0.3, 0.7, 0.05);
    const xs = Array.from({ length: n }, () => (kind === 'beta' ? grid(0.4, 1.8, 0.1) : grid(0.1, 0.5, 0.02)));
    const noise = kind === 'beta' ? 0.15 : 0.04;
    const ys = xs.map(x => Number((a0 + b0 * x + (Math.random() - 0.5) * 2 * noise).toFixed(2)));
    const mx = xs.reduce((s, x) => s + x, 0) / n, my = ys.reduce((s, y) => s + y, 0) / n;
    const sxy = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0), sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
    const b = sxy / sxx, a = my - b * mx, x0 = kind === 'beta' ? grid(1.3, 2, 0.1) : grid(0.35, 0.6, 0.05);
    return { kind, n, xs, ys, mx, my, sxy, sxx, b, a, x0, fc: a + b * x0, fix: a / (1 - b) };
  }, t => new Set(t.xs).size === t.n && t.sxx > 0 && t.b > 0.1 && t.b < 0.9 && t.ys.every(y => y > 0));
  const lab = t.kind === 'beta' ? 'beta' : 'annual volatility';
  return {
    text: p(`For ${t.n} past windows you recorded the historical ${lab} estimate of a stock (in-sample) and the value realised in the following out-of-sample period:`) +
      tbl(['Window', 'Estimate x', 'Realised y'], t.xs.map((x, i) => [String(i + 1), g(x, 2), g(t.ys[i], 2)])) +
      p(`Today’s historical estimate is ${g(t.x0, 2)}. Fit the Galton line y = a + b·x by OLS.`),
    parts: [
      num('Slope b', t.b, 'x', 3),
      num('Intercept a', t.a, 'x', 3),
      num(`Galton-corrected forecast of the ${lab}`, t.fc, 'x', 3),
      num('Value that the correction leaves unchanged, a/(1 − b)', t.fix, 'x', 3),
      mc('What does a slope between 0 and 1 show?', 'Regression to the mean: extreme estimates are too extreme out of sample', ['The estimates are unbiased', 'Out-of-sample values are more extreme than the estimates', 'The estimates contain no information at all']),
    ],
    sol: [
      `<b>Means:</b> x̄ = ${f(t.mx, 4)}, ȳ = ${f(t.my, 4)}.`,
      `<b>Slope:</b> b = ${FR('Σ(x − x̄)(y − ȳ)', 'Σ(x − x̄)²')} = ${FR(f(t.sxy, 5), f(t.sxx, 5))} = ${f(t.b, 4)}.`,
      `<b>Intercept:</b> a = ȳ − b·x̄ = ${f(t.my, 4)} − ${f(t.b, 4)} × ${f(t.mx, 4)} = ${f(t.a, 4)}.`,
      `<b>Forecast:</b> a + b·x<sub>0</sub> = ${f(t.a, 4)} + ${f(t.b, 4)} × ${g(t.x0, 2)} = ${f(t.fc, 4)}: below today’s estimate because it is above ${f(t.fix, 3)}.`,
      `<b>Fixed point:</b> x = a + b·x ⇔ x = a/(1 − b) = ${f(t.fix, 4)}. Estimates above it are lowered, those below it raised.`,
    ],
  };
}

/** Correct all four inputs with the slide's table and read the signs. */
function table(): Task {
  const t = draw(() => {
    const mean = grid(0.005, 0.04, 0.0025), vv = grid(0.002, 0.03, 0.001), rho = grid(0.1, 0.9, 0.05);
    return { mean, vv, rho, cm: SLIDE.mean[0] + SLIDE.mean[1] * mean, cvv: SLIDE.var[0] + SLIDE.var[1] * vv, cr: SLIDE.corr[0] + SLIDE.corr[1] * rho };
  }, () => true);
  return {
    text: p('The lecture reports these regressions of out-of-sample values on past estimates (individual stocks, monthly):') +
      tbl(['Input', 'Intercept', 'Slope'], [['Mean return', g(SLIDE.mean[0], 2), g(SLIDE.mean[1], 2)], ['Variance', g(SLIDE.var[0], 2), g(SLIDE.var[1], 2)], ['Correlation', g(SLIDE.corr[0], 2), g(SLIDE.corr[1], 2)]]) +
      p(`A stock’s historical estimates: mean return ${pg(t.mean, 2)} per month, variance ${g(t.vv, 4)}, correlation with a second stock ${g(t.rho, 2)}.`),
    parts: [
      pct('Galton-corrected mean return per month', t.cm, 3),
      num('Galton-corrected variance', t.cvv, 'x', 5),
      num('Galton-corrected correlation', t.cr, 'x', 3),
      mc('Which input is the most predictable out of sample?', 'Variances (highest slope and R²)', ['Mean returns', 'Correlations', 'All are equally predictable']),
      mc('What does the negative slope for mean returns of single stocks mean?', 'A high past mean predicts a slightly lower future mean: past means are mostly noise', ['High past means predict higher future means', 'Mean returns are perfectly persistent', 'The regression is misspecified']),
    ],
    sol: [
      `<b>Mean:</b> ${g(SLIDE.mean[0], 2)} + (${g(SLIDE.mean[1], 2)}) × ${g(t.mean, 4)} = ${f(t.cm, 5)} = ${f(t.cm * 100, 3)}%.`,
      `<b>Variance:</b> ${g(SLIDE.var[0], 2)} + ${g(SLIDE.var[1], 2)} × ${g(t.vv, 4)} = ${f(t.cvv, 5)}.`,
      `<b>Correlation:</b> ${g(SLIDE.corr[0], 2)} + ${g(SLIDE.corr[1], 2)} × ${g(t.rho, 2)} = ${f(t.cr, 4)}.`,
      'Slopes differ from both 0 and 1; variances are the most predictable, mean returns of single stocks the least. The correction filters noisy mean estimates out but keeps information where there is some (e.g. characteristic-sorted portfolios).',
    ],
  };
}

/** Data needs of the method: historical window H, learning period L, evaluation window E. */
function timeline(): Task {
  const H = pick([36, 48, 60, 60]), E = pick([1, 6, 12, 12]), L = pick([60, 84, 108, 120]), y0 = ri(1950, 1975);
  const need = H + L + E, startY = y0 + Math.floor(need / 12), startM = (need % 12) + 1;
  return {
    text: p(`Monthly data start in January ${y0}. The Galton method uses a historical window H = ${H} months, out-of-sample windows of E = ${E} month${E > 1 ? 's' : ''} and a learning period L = ${L} months to estimate the correction.`),
    parts: [
      num('Months of data needed before the first Galton portfolio can be formed', need, 'n', 0),
      num('Calendar year of the first out-of-sample month', startY, 'n', 0),
      mc('Why does the method need the extra L months?', 'To collect past out-of-sample errors on which the correction is estimated', ['To estimate the covariance matrix more precisely', 'To compute the 1/N benchmark', 'To estimate transaction costs']),
    ],
    sol: [
      `<b>Data needed:</b> H + L + E = ${H} + ${L} + ${E} = ${need} months.`,
      `<b>Start:</b> ${need} months after January ${y0} is month ${startM} of ${startY}${startM === 1 ? ` (January ${startY})` : ''}. In the lecture: 60 + 108 + 12 = 180 months, data from 1952:01, out-of-sample results from 1967:01.`,
      'The usual out-of-sample test throws the errors away after each roll; Galton keeps them and learns from them.',
    ],
  };
}

const CONCEPTS: Concept[] = [
  { q: 'What problem does the Galton method address?', a: 'Optimisation inputs estimated from history have large, systematic out-of-sample errors', w: ['Transaction costs of rebalancing', 'Missing data in returns', 'The lack of a risk-free asset'], why: 'Jobson-Korkie and Michaud showed that estimation error makes mean-variance portfolios disappointing out of sample.' },
  { q: 'What is the “plug-in” approach the method criticises?', a: 'Using the historical sample estimate as the expected value for the next period', w: ['Using equal weights', 'Shrinking towards the market', 'Using implied volatilities'], why: 'Plug-in estimates regress strongly to the mean out of sample.' },
  { q: 'How does Galton correct an input?', a: 'Forecast = a + b × today’s estimate, with a and b from regressing past out-of-sample values on past estimates', w: ['It replaces all estimates by their cross-sectional mean', 'It multiplies estimates by τ = 0.01', 'It caps all weights at 10%'], why: 'The method learns from past out-of-sample errors instead of throwing them away.' },
  { q: 'Which statement about Galton out-of-sample results (top 50 stocks) is correct?', a: 'Highest Sharpe ratio and much lower turnover than other optimised portfolios', w: ['It loses to all optimised portfolios', 'Highest turnover of all methods', 'It needs short-sale constraints to work'], why: 'Galton reached a Sharpe ratio of 0.47 vs 0.37/0.38 for VW/EW, with sensible weights and the most accurate risk forecasts.' },
  { q: 'Why is the method named after Francis Galton?', a: 'He introduced regression towards the mean', w: ['He invented the efficient frontier', 'He proposed the CAPM', 'He first used the 1/N rule'], why: 'Extreme estimates tend to be followed by less extreme outcomes.' },
  { q: 'A slope of 1 and intercept 0 in the Galton regression would mean …', a: 'historical estimates are unbiased forecasts: no correction needed', w: ['the estimates contain no information', 'full shrinkage to the mean', 'the estimates should be ignored'], why: 'Then forecast = estimate. A slope of 0 would mean the estimates carry no information.' },
  { q: 'Which input is least predictable for individual stocks?', a: 'Mean returns', w: ['Variances', 'Covariances', 'Betas of portfolios'], why: 'The slide shows a slope of −0.16 for means and 0.55 for variances.' },
];

export const GALTON_MODEL: Model = {
  id: 'galton',
  name: 'Galton method',
  lecture: 'Lecture 5: Estimation error and portfolio construction',
  overview: overview({
    idea: 'Historical estimates regress towards the mean out of sample, and they do so systematically. Barroso and Saxena (2021) use past out-of-sample errors to correct today’s inputs.',
    steps: [
      'Estimate inputs on a rolling historical window H (e.g. 60 months): means, variances, correlations, betas.',
      'Record what was realised in the following out-of-sample window E (e.g. 12 months).',
      'Over a learning period L (e.g. 108 months), regress the realised values on the past estimates: y = a + b·x.',
      'Correct today’s estimate: x̂<sub>Galton</sub> = a + b·x̂<sub>historical</sub>; then optimise as usual with the corrected inputs.',
    ],
    formulas: ['OLS: b = Σ(x − x̄)(y − ȳ)/Σ(x − x̄)², a = ȳ − b·x̄', 'Fixed point: x = a/(1 − b); estimates above it are lowered', 'Two-asset minimum variance: w<sub>1</sub> = (σ<sub>2</sub>² − cov)/(σ<sub>1</sub>² + σ<sub>2</sub>² − 2cov)', 'Data needed: H + L + E months'],
    rule: '0 < b < 1 means regression to the mean. Variances are the most predictable, single-stock means the least.',
    pitfalls: ['Applying the correction to the volatility when the regression is on variances.', 'Confusing the Galton correction with shrinkage to a fixed target: here the data decide the amount.'],
  }),
  types: [
    { key: 'galton.correct', name: 'Correct variances and correlation', gen: correct },
    { key: 'galton.regress', name: 'Estimate the Galton line', gen: regress },
    { key: 'galton.table', name: 'The lecture’s table', gen: table },
    { key: 'galton.timeline', name: 'Windows H, L and E', gen: timeline },
    { key: 'galton.concept', name: 'Concept questions', gen: () => conceptTask(CONCEPTS) },
  ],
};

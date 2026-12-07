/* Parametric portfolio policies (Brandt, Santa-Clara and Valkanov, 2009; Barroso and Santa-Clara, 2015; lecture 5):
   weights as a function of characteristics, w_i = θ′x_i/N, CRRA utility to choose θ, market timing, dimension. */
import { type Concept, type Model, type Task, FR, conceptTask, draw, f, g, grid, mc, mcFixed, num, overview, p, pc, pct, pg, pick, ri, tbl } from '../core';

const CHARS = [['momentum', 'past 12-month return'], ['value', 'book-to-market'], ['carry', 'interest-rate differential'], ['size', 'log market cap']] as const;

function weights(): Task {
  const t = draw(() => {
    const n = ri(4, 5), [c1, c2] = [...CHARS].sort(() => Math.random() - 0.5);
    const raw = Array.from({ length: n }, () => grid(-0.2, 0.4, 0.02));
    const m = raw.reduce((s, x) => s + x, 0) / n, sd = Math.sqrt(raw.reduce((s, x) => s + (x - m) ** 2, 0) / n);
    const x1 = raw.map(x => (x - m) / sd), x2 = Array.from({ length: n - 1 }, () => grid(-1.5, 1.5, 0.1));
    x2.push(Number((-x2.reduce((s, x) => s + x, 0)).toFixed(1)) || 0); // standardised: mean zero
    const th = [grid(-3, 5, 0.5), grid(-3, 5, 0.5)], rf = grid(0.001, 0.004, 0.0005);
    const w = x1.map((x, i) => (th[0] * x + th[1] * x2[i]) / n), r = Array.from({ length: n }, () => grid(-0.06, 0.08, 0.005));
    const rp = rf + w.reduce((s, wi, i) => s + wi * r[i], 0), k = ri(0, n - 1);
    return { n, c1, c2, raw, m, sd, x1, x2, th, rf, w, r, rp, k };
  }, t => t.sd > 0.05 && Math.abs(t.x2[t.n - 1]) <= 2 && t.th[0] !== 0 && t.th[1] !== 0);
  const A = (i: number) => String.fromCharCode(65 + i);
  return {
    text: p(`A parametric portfolio policy invests in ${t.n} currencies on top of the risk-free rate: w<sub>i</sub> = θ′x<sub>i</sub>/N. The characteristics are ${t.c1[0]} (raw: ${t.c1[1]}) and ${t.c2[0]} (already standardised). The estimated parameters are θ<sub>${t.c1[0]}</sub> = ${g(t.th[0], 1)} and θ<sub>${t.c2[0]}</sub> = ${g(t.th[1], 1)}.`) +
      tbl(['Asset', `${t.c1[0]} (raw)`, `${t.c2[0]} (standardised)`, 'Return next month'], t.x1.map((_, i) => [A(i), g(t.raw[i], 2), g(t.x2[i], 1), pg(t.r[i], 1)])) +
      p(`Standardise the raw characteristic in the cross section (mean and standard deviation over the ${t.n} assets, dividing by N). The risk-free rate is ${pg(t.rf, 2)} per month.`),
    parts: [
      num(`Standardised ${t.c1[0]} of asset ${A(t.k)}`, t.x1[t.k], 'x', 3),
      num(`Weight of asset ${A(t.k)}`, t.w[t.k], 'x', 4),
      num('Sum of all weights', 0, 'x', 3),
      pct('Return of the policy portfolio next month', t.rp, 3),
    ],
    sol: [
      `<b>Cross-sectional mean and SD:</b> mean = ${f(t.m, 4)}, SD = √(Σ(c − mean)²/N) = ${f(t.sd, 4)}.`,
      `<b>Standardise:</b> x = (c − mean)/SD; asset ${A(t.k)}: (${g(t.raw[t.k], 2)} − ${f(t.m, 4)})/${f(t.sd, 4)} = ${f(t.x1[t.k], 4)}.`,
      `<b>Weights:</b> w<sub>i</sub> = (θ<sub>1</sub>x<sub>1,i</sub> + θ<sub>2</sub>x<sub>2,i</sub>)/N; asset ${A(t.k)}: (${g(t.th[0], 1)} × ${f(t.x1[t.k], 4)} + ${g(t.th[1], 1)} × ${g(t.x2[t.k], 1)})/${t.n} = ${f(t.w[t.k], 4)}. All: ${t.w.map((w, i) => `${A(i)} ${f(w, 4)}`).join(', ')}.`,
      `<b>Sum of weights:</b> ${f(t.w.reduce((s, x) => s + x, 0), 4)}. Standardised characteristics sum to zero, so the policy is a zero-investment long-short overlay; dividing by N keeps exposures stable as the number of assets changes.`,
      `<b>Return:</b> r<sub>p</sub> = r<sub>f</sub> + Σw<sub>i</sub>r<sub>i</sub> = ${pg(t.rf, 2)} + ${t.w.map((w, i) => `${f(w, 4)} × ${pg(t.r[i], 1)}`).join(' + ')} = ${pc(t.rp, 3)}.`,
    ],
  };
}

const crra = (r: number, gm: number) => (1 + r) ** (1 - gm) / (1 - gm);

function utility(): Task {
  const t = draw(() => {
    const gm = pick([3, 5, 5, 7]), T = 4;
    const r1 = Array.from({ length: T }, () => grid(-0.04, 0.06, 0.005)), r2 = Array.from({ length: T }, () => grid(-0.08, 0.1, 0.005));
    const u1 = r1.reduce((s, r) => s + crra(r, gm), 0) / T, u2 = r2.reduce((s, r) => s + crra(r, gm), 0) / T;
    const ce = (u: number) => ((1 - gm) * u) ** (1 / (1 - gm)) - 1;
    return { gm, T, r1, r2, u1, u2, ce1: ce(u1), ce2: ce(u2), m1: r1.reduce((s, r) => s + r, 0) / T, m2: r2.reduce((s, r) => s + r, 0) / T };
  }, t => Math.abs(t.ce1 - t.ce2) > 0.002 && (t.m2 > t.m1) !== (t.u2 > t.u1));
  const best = t.u1 > t.u2 ? 0 : 1;
  return {
    text: p(`Two candidate parameter vectors θ<sub>1</sub> and θ<sub>2</sub> produce these in-sample monthly policy returns. The investor has CRRA utility U(r) = (1 + r)<sup>1−γ</sup>/(1 − γ) with γ = ${t.gm} and picks the θ with the highest average utility.`) +
      tbl(['Month', 'θ₁', 'θ₂'], t.r1.map((r, i) => [String(i + 1), pg(r, 1), pg(t.r2[i], 1)])),
    parts: [
      num('Average utility of θ₁', t.u1, 'x', 5),
      num('Average utility of θ₂', t.u2, 'x', 5),
      pct('Certainty-equivalent return of θ₁ per month', t.ce1, 3),
      mcFixed('Which parameter vector does the optimisation choose?', ['θ₁', 'θ₂'], best),
    ],
    sol: [
      `<b>Utility per month:</b> U = (1 + r)<sup>${1 - t.gm}</sup>/(${1 - t.gm}). θ₁: ${t.r1.map(r => f(crra(r, t.gm), 5)).join(', ')}; average ${f(t.u1, 5)}.`,
      `θ₂: ${t.r2.map(r => f(crra(r, t.gm), 5)).join(', ')}; average ${f(t.u2, 5)}.`,
      `<b>Certainty equivalent:</b> (1 + CE)<sup>${1 - t.gm}</sup>/(${1 - t.gm}) = Ū ⇒ CE = ((1 − γ)Ū)<sup>1/(1−γ)</sup> − 1. θ₁: ${pc(t.ce1, 3)}, θ₂: ${pc(t.ce2, 3)}.`,
      `<b>Choice:</b> θ${best ? '₂' : '₁'} although θ${best ? '₁' : '₂'} has the higher mean return (${pc(t.m1, 3)} vs ${pc(t.m2, 3)}): CRRA utility penalises the volatility and the bad months.`,
    ],
  };
}

function timing(): Task {
  const t = draw(() => {
    const th0 = grid(0.3, 1, 0.1), th1 = grid(0.1, 0.8, 0.05), dy = grid(0.015, 0.05, 0.0025), mdy = grid(0.025, 0.035, 0.0025), sdy = grid(0.005, 0.012, 0.001);
    const z = (dy - mdy) / sdy, w = th0 + th1 * z, rf = grid(0.001, 0.004, 0.0005), rM = grid(-0.06, 0.07, 0.005);
    return { th0, th1, dy, mdy, sdy, z, w, rf, rM, rp: rf + w * (rM - rf) };
  }, t => Math.abs(t.z) > 0.2);
  return {
    text: p(`A market-timing policy sets the equity weight as w<sub>t</sub> = θ<sub>0</sub> + θ<sub>1</sub>z<sub>t</sub>, with the rest in T-bills, where z<sub>t</sub> is the standardised dividend yield. Estimated: θ<sub>0</sub> = ${g(t.th0, 2)}, θ<sub>1</sub> = ${g(t.th1, 2)}.`) +
      p(`Today the dividend yield is ${pg(t.dy, 2)}; its historical mean is ${pg(t.mdy, 2)} and its standard deviation ${pg(t.sdy, 1)}. Next month the market returns ${pg(t.rM, 1)} and T-bills ${pg(t.rf, 2)}.`),
    parts: [
      num('Standardised dividend yield z<sub>t</sub>', t.z, 'x', 3),
      num('Equity weight w<sub>t</sub>', t.w, 'x', 3),
      pct('Portfolio return next month', t.rp, 3),
    ],
    sol: [
      `<b>Instrument:</b> z = (${g(t.dy, 4)} − ${g(t.mdy, 4)})/${g(t.sdy, 3)} = ${f(t.z, 4)}.`,
      `<b>Weight:</b> w = ${g(t.th0, 2)} + ${g(t.th1, 2)} × ${f(t.z, 4)} = ${f(t.w, 4)}${t.w > 1 ? ' (levered)' : ''}.`,
      `<b>Return:</b> r<sub>f</sub> + w(r<sub>M</sub> − r<sub>f</sub>) = ${pg(t.rf, 2)} + ${f(t.w, 4)} × (${pg(t.rM, 1)} − ${pg(t.rf, 2)}) = ${pc(t.rp, 3)}.`,
    ],
  };
}

function dims(): Task {
  const n = pick([50, 100, 500, 1000, 3000]), K = ri(2, 5);
  const cov = n * (n - 1) / 2 + n, mk = cov + n;
  return {
    text: p(`You want to build a portfolio of ${n} stocks using ${K} characteristics.`),
    parts: [
      num('Number of variances and covariances a Markowitz optimisation needs', cov, 'n', 0),
      num('Number of inputs including the expected returns', mk, 'n', 0),
      num('Number of parameters in a parametric portfolio policy', K, 'n', 0),
      mc('Which is not an advantage of PPP named in the lecture?', 'It guarantees the in-sample optimum out of sample', ['It avoids estimation error of moments', 'It reduces dimensionality', 'It is computationally simple']),
    ],
    sol: [
      `<b>Covariance matrix:</b> n(n − 1)/2 + n = ${f(n * (n - 1) / 2, 0)} + ${n} = ${f(cov, 0)}.`,
      `<b>With means:</b> ${f(cov, 0)} + ${n} = ${f(mk, 0)}.`,
      `<b>PPP:</b> one θ per characteristic, ${K}, whatever the number of stocks.`,
      'Advantages: avoids estimation error, reduces dimensionality, robust, computationally simple. It is still estimated in sample and must be tested out of sample.',
    ],
  };
}

const CONCEPTS: Concept[] = [
  { q: 'What do parametric portfolio policies model directly?', a: 'The portfolio weights as a function of characteristics', w: ['The joint distribution of returns', 'The covariance matrix', 'Analysts’ alpha forecasts'], why: 'Brandt, Santa-Clara and Valkanov skip the estimation of moments and model w<sub>i,t</sub> = θ′x<sub>i,t</sub>/N<sub>t</sub>.' },
  { q: 'How is θ chosen?', a: 'By maximising the investor’s average utility of the policy returns in sample', w: ['By regressing returns on characteristics', 'By setting it to one for all characteristics', 'By matching market weights'], why: 'E.g. CRRA utility (1 + r<sub>p</sub>)<sup>1−γ</sup>/(1 − γ), then tested out of sample.' },
  { q: 'Why divide by N<sub>t</sub> in w<sub>i,t</sub> = θ′x<sub>i,t</sub>/N<sub>t</sub>?', a: 'To avoid time-varying exposures as the number of assets changes', w: ['To make the weights sum to one', 'To annualise the returns', 'To standardise the characteristics'], why: 'Without it, more assets would mechanically mean larger aggregate positions.' },
  { q: 'Which characteristics did Barroso and Santa-Clara (2015) combine in currencies?', a: 'Carry, value and momentum', w: ['Size, beta and leverage', 'Only carry', 'Dividend yield and term spread'], why: 'They show the combination holds out of sample, survives transaction costs and is not explained by known risk factors.' },
  { q: 'In market timing a PPP sets …', a: 'w<sub>t</sub> as a function of an instrument such as the dividend yield or interest rates', w: ['weights proportional to market caps', 'weights from the covariance matrix', 'equal weights every period'], why: 'In the cross section the instruments are characteristics; in timing they are state variables.' },
  { q: 'What did DeMiguel, Garlappi and Uppal (2009) find?', a: 'No optimised method systematically beats 1/N out of sample', w: ['Markowitz beats 1/N by a wide margin', '1/N is never optimal', 'Shrinkage always beats 1/N'], why: 'Estimation error outweighs the gains from optimal diversification; PPP is one answer that does beat 1/N.' },
  { q: 'Standardised characteristics with w<sub>i</sub> = θ′x<sub>i</sub>/N give weights that …', a: 'sum to zero: a long-short overlay on a benchmark or the risk-free asset', w: ['sum to one', 'are all positive', 'sum to θ'], why: 'Cross-sectionally standardised characteristics have mean zero.' },
];

export const PPP_MODEL: Model = {
  id: 'ppp',
  name: 'Parametric portfolio policies',
  lecture: 'Lecture 5: Estimation error and portfolio construction',
  overview: overview({
    idea: 'Instead of estimating expected returns and covariances, model the weights directly as a function of a few characteristics and choose the parameters that maximise the investor’s utility.',
    steps: [
      'Pick characteristics (size, value, momentum, carry …) and standardise them in the cross section each period.',
      `Weights: w<sub>i,t</sub> = ${FR('θ′x<sub>i,t</sub>', 'N<sub>t</sub>')}, on top of a benchmark or the risk-free asset.`,
      'Policy return: r<sub>p,t+1</sub> = r<sub>f,t+1</sub> + Σw<sub>i,t</sub>r<sub>i,t+1</sub>.',
      'Choose θ to maximise average utility, e.g. CRRA U = (1 + r<sub>p</sub>)<sup>1−γ</sup>/(1 − γ), in sample; test out of sample.',
    ],
    formulas: ['Standardise: x = (c − mean)/SD (cross section)', 'Market timing: w<sub>t</sub> = θ′z<sub>t</sub> with instruments z<sub>t</sub>', 'Dimensions: Markowitz n(n − 1)/2 + n (co)variances (+ n means); PPP only K'],
    rule: 'PPP estimates K numbers instead of thousands of moments: less estimation error, robust, simple.',
    pitfalls: ['Forgetting to divide by N.', 'Standardising with the time-series instead of the cross-section mean.', 'Choosing θ by mean return alone: utility penalises risk.'],
  }),
  types: [
    { key: 'ppp.weights', name: 'Weights and return of a policy', gen: weights },
    { key: 'ppp.utility', name: 'Choosing θ by CRRA utility', gen: utility },
    { key: 'ppp.timing', name: 'Market timing policy', gen: timing },
    { key: 'ppp.dims', name: 'Number of parameters', gen: dims },
    { key: 'ppp.concept', name: 'Concept questions', gen: () => conceptTask(CONCEPTS) },
  ],
};

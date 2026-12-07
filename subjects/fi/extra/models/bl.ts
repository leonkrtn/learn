/* Black-Litterman with two asset classes (bonds B, stocks S), as in lecture 4: prior from market weights, one view
   on the bond-minus-stock spread with P = (1, −1)′, posterior, and the tangency portfolio under Σ. */
import { type Concept, type Model, type Task, FR, conceptTask, draw, f, g, grid, info, mc, num, overview, p, pc, pct, pg, pick, tbl } from '../core';

export type BL = {
  sB: number; sS: number; rho: number; wB: number; wS: number; A: number; tau: number;
  vB: number; vS: number; c: number; vM: number; ERM: number; covB: number; covS: number; bB: number; bS: number;
  RB: number; RS: number; QE: number; vQE: number;
  /** View as stated: who outperforms whom by how much; Q on P = (1, −1)′ (bonds minus stocks). */
  stocksFirst: boolean; spread: number; Q: number; seGiven: boolean; se: number; vE: number;
  D: number; vD: number; k: number; RsB: number; RsS: number; RsP: number; share: number;
  /** Sum of the unnormalised tangency weights Σ⁻¹R*: must be positive for a meaningful portfolio. */
  zs: number; oB: number; oS: number; EP: number; sP: number; SRP: number; SRM: number;
};

/** Tangency weights for two assets with excess returns (m1, m2) and covariance matrix [[v1, c], [c, v2]]. */
export function tangency(m1: number, m2: number, v1: number, v2: number, c: number) {
  const z1 = v2 * m1 - c * m2, z2 = v1 * m2 - c * m1;
  return { z1, z2, w1: z1 / (z1 + z2), w2: z2 / (z1 + z2) };
}

export function makeBL(): BL {
  return draw(() => {
    const sB = grid(0.04, 0.1, 0.005), sS = grid(0.14, 0.24, 0.01), rho = grid(-0.1, 0.4, 0.05);
    const wB = grid(0.3, 0.6, 0.05), wS = 1 - wB, A = pick([2.5, 3, 3, 3, 3.5]), tau = pick([0.01, 0.01, 0.01, 0.025, 0.05]);
    const vB = sB * sB, vS = sS * sS, c = rho * sB * sS;
    const vM = wB * wB * vB + wS * wS * vS + 2 * wB * wS * c, ERM = A * vM;
    const covB = wB * vB + wS * c, covS = wB * c + wS * vS, bB = covB / vM, bS = covS / vM;
    const RB = bB * ERM, RS = bS * ERM, QE = RB - RS, vQE = tau * (vB + vS - 2 * c);
    const stocksFirst = Math.random() < 0.6;
    const spread = stocksFirst ? grid(-0.02, 0.03, 0.005) : grid(0.005, 0.03, 0.005);
    const Q = stocksFirst ? -spread : spread;
    const seGiven = Math.random() < 0.75, se = seGiven ? grid(0.01, 0.05, 0.005) : Math.sqrt(vQE), vE = se * se;
    const D = Q - QE, vD = vE + vQE, k = D / vD;
    const RsB = RB + k * tau * (vB - c), RsS = RS + k * tau * (c - vS), RsP = RsB - RsS, share = vQE / vD;
    const t = tangency(RsB, RsS, vB, vS, c), oB = t.w1, oS = t.w2;
    const EP = oB * RsB + oS * RsS, sP = Math.sqrt(oB * oB * vB + oS * oS * vS + 2 * oB * oS * c);
    return { sB, sS, rho, wB, wS, A, tau, vB, vS, c, vM, ERM, covB, covS, bB, bS, RB, RS, QE, vQE, stocksFirst, spread, Q, seGiven, se, vE, D, vD, k, RsB, RsS, RsP, share, zs: t.z1 + t.z2, oB, oS, EP, sP, SRP: EP / sP, SRM: ERM / Math.sqrt(vM) };
  }, m => Math.abs(m.D) > 0.01 && m.zs > 0 && Math.abs(m.oB) < 2.5 && Math.abs(m.oS) < 2.5 && m.RsB > -0.05 && m.RsS > -0.05);
}

/* ---------- presentation ---------- */
const covTable = (m: BL) => tbl(['Σ', 'Bonds', 'Stocks'], [['Bonds', g(m.vB, 6), g(m.c, 6)], ['Stocks', g(m.c, 6), g(m.vS, 6)]]);
const volLine = (m: BL) => `σ<sub>B</sub> = ${pg(m.sB, 1)}, σ<sub>S</sub> = ${pg(m.sS)}, correlation ρ = ${g(m.rho, 2)}`;
function sigmaData(m: BL, asMatrix: boolean) {
  return asMatrix ? p('Covariance matrix of annual excess returns (sample estimate):') + covTable(m) : p(`Annual excess-return volatilities and correlation: ${volLine(m)}.`);
}
const viewText = (m: BL) => m.stocksFirst
  ? `stocks will ${m.spread >= 0 ? 'outperform' : 'underperform'} bonds by ${pg(Math.abs(m.spread), 1)}`
  : `bonds will outperform stocks by ${pg(m.spread, 1)}`;
const confText = (m: BL) => m.seGiven ? `The standard deviation of the view is σ<sub>ε</sub> = ${pg(m.se, 1)}.` : 'The manager does not state a confidence for the view.';

/* ---------- solution lines ---------- */
const sCov = (m: BL) => `<b>Covariance:</b> cov(B, S) = ρ·σ<sub>B</sub>·σ<sub>S</sub> = ${g(m.rho, 2)} × ${g(m.sB, 3)} × ${g(m.sS, 2)} = ${f(m.c, 6)}; variances σ<sub>B</sub>² = ${f(m.vB, 6)}, σ<sub>S</sub>² = ${f(m.vS, 6)}.`;
const sVM = (m: BL) => `<b>Market variance:</b> σ<sub>M</sub>² = w′Σw = w<sub>B</sub>²σ<sub>B</sub>² + w<sub>S</sub>²σ<sub>S</sub>² + 2w<sub>B</sub>w<sub>S</sub>cov = ${g(m.wB, 2)}² × ${f(m.vB, 6)} + ${g(m.wS, 2)}² × ${f(m.vS, 6)} + 2 × ${g(m.wB, 2)} × ${g(m.wS, 2)} × ${f(m.c, 6)} = ${f(m.vM, 6)}.`;
const sERM = (m: BL) => `<b>Market risk premium:</b> E(R<sub>M</sub>) = Ā·σ<sub>M</sub>² = ${g(m.A)} × ${f(m.vM, 6)} = ${f(m.ERM, 6)} = ${pc(m.ERM, 3)}.`;
const sBeta = (m: BL) => `<b>Betas:</b> cov(R<sub>B</sub>, R<sub>M</sub>) = w<sub>B</sub>σ<sub>B</sub>² + w<sub>S</sub>cov = ${f(m.covB, 6)}, so β<sub>B</sub> = ${FR(f(m.covB, 6), f(m.vM, 6))} = ${f(m.bB, 4)}; cov(R<sub>S</sub>, R<sub>M</sub>) = w<sub>B</sub>cov + w<sub>S</sub>σ<sub>S</sub>² = ${f(m.covS, 6)}, so β<sub>S</sub> = ${f(m.bS, 4)}.`;
const sPrior = (m: BL) => `<b>Baseline (prior):</b> E<sub>b</sub>R<sub>B</sub> = β<sub>B</sub>·E(R<sub>M</sub>) = ${f(m.bB, 4)} × ${pc(m.ERM, 3)} = ${pc(m.RB, 3)}; E<sub>b</sub>R<sub>S</sub> = ${f(m.bS, 4)} × ${pc(m.ERM, 3)} = ${pc(m.RS, 3)}. (Shortcut: E<sub>b</sub>R = Ā·Σw.)`;
const sSF = (m: BL) => `<b>Uncertainty of the prior:</b> Σ<sub>F</sub> = τ·Σ with τ = ${g(m.tau, 3)}: var(E<sub>b</sub>R<sub>B</sub>) = ${f(m.tau * m.vB, 7)}, var(E<sub>b</sub>R<sub>S</sub>) = ${f(m.tau * m.vS, 7)}, cov = ${f(m.tau * m.c, 7)}.`;
const sQ = (m: BL) => `<b>View:</b> with P = (1, −1)′ the view is on R<sub>B</sub> − R<sub>S</sub>. “${viewText(m)}” means Q = ${pc(m.Q, 2)}.`;
const sQE = (m: BL) => `<b>Market view on the same spread:</b> Q<sup>E</sup> = R<sub>E</sub>P = E<sub>b</sub>R<sub>B</sub> − E<sub>b</sub>R<sub>S</sub> = ${pc(m.RB, 3)} − ${pc(m.RS, 3)} = ${pc(m.QE, 3)}.`;
const sVQE = (m: BL) => `<b>Its variance:</b> σ<sub>QE</sub>² = P′Σ<sub>F</sub>P = τ(σ<sub>B</sub>² + σ<sub>S</sub>² − 2cov) = ${g(m.tau, 3)} × (${f(m.vB, 6)} + ${f(m.vS, 6)} − 2 × ${f(m.c, 6)}) = ${f(m.vQE, 7)}.`;
const sVE = (m: BL) => m.seGiven
  ? `<b>Confidence in the view:</b> σ<sub>ε</sub>² = ${g(m.se, 3)}² = ${f(m.vE, 7)}.`
  : `<b>Confidence in the view:</b> none given, so σ<sub>ε</sub>² = σ<sub>QE</sub>² = ${f(m.vE, 7)}.`;
const sD = (m: BL) => `<b>Surprise:</b> D = Q − Q<sup>E</sup> = ${pc(m.Q, 2)} − (${pc(m.QE, 3)}) = ${pc(m.D, 3)}; σ<sub>D</sub>² = σ<sub>ε</sub>² + σ<sub>QE</sub>² = ${f(m.vE, 7)} + ${f(m.vQE, 7)} = ${f(m.vD, 7)} (cov(Q, Q<sup>E</sup>) = 0).`;
const sPost = (m: BL) => `<b>Posterior:</b> R* = R<sub>E</sub> + ${FR('D', 'σ<sub>D</sub>²')}Σ<sub>F</sub>P with ${FR('D', 'σ<sub>D</sub>²')} = ${FR(f(m.D, 5), f(m.vD, 7))} = ${f(m.k, 3)}. Bonds: ${pc(m.RB, 3)} + ${f(m.k, 3)} × τ(σ<sub>B</sub>² − cov) = ${pc(m.RB, 3)} + ${f(m.k, 3)} × ${f(m.tau * (m.vB - m.c), 7)} = ${pc(m.RsB, 3)}. Stocks: ${pc(m.RS, 3)} + ${f(m.k, 3)} × τ(cov − σ<sub>S</sub>²) = ${pc(m.RS, 3)} + ${f(m.k, 3)} × (${f(m.tau * (m.c - m.vS), 7)}) = ${pc(m.RsS, 3)}.`;
const sCheck = (m: BL) => `<b>Check:</b> R*P = ${pc(m.RsB, 3)} − ${pc(m.RsS, 3)} = ${pc(m.RsP, 3)} = Q<sup>E</sup> + ${FR('σ<sub>QE</sub>²', 'σ<sub>D</sub>²')}·D = ${pc(m.QE, 3)} + ${f(m.share, 4)} × ${pc(m.D, 3)}. It lies between Q<sup>E</sup> and Q, with weight ${f(m.share, 3)} on the view.`;
const sOpt = (m: BL) => {
  const t = tangency(m.RsB, m.RsS, m.vB, m.vS, m.c);
  return `<b>Optimal risky portfolio</b> (with Σ, not Σ<sub>F</sub>): Σ<sup>−1</sup>R* ∝ (σ<sub>S</sub>²R*<sub>B</sub> − cov·R*<sub>S</sub>, σ<sub>B</sub>²R*<sub>S</sub> − cov·R*<sub>B</sub>) = (${f(t.z1, 7)}, ${f(t.z2, 7)}); normalised to sum 1: w<sub>B</sub> = ${f(m.oB, 4)}, w<sub>S</sub> = ${f(m.oS, 4)} (market: ${g(m.wB, 2)} / ${g(m.wS, 2)}).`;
};
const sPerf = (m: BL) => `<b>Portfolio:</b> E(R<sub>P</sub>) = ${f(m.oB, 4)} × ${pc(m.RsB, 3)} + ${f(m.oS, 4)} × ${pc(m.RsS, 3)} = ${pc(m.EP, 3)}; σ<sub>P</sub> = √(w′Σw) = ${pc(m.sP, 3)}; Sharpe ratio = ${FR(pc(m.EP, 3), pc(m.sP, 3))} = ${f(m.SRP, 4)} (market under its own prior: ${f(m.SRM, 4)}).`;

/* ---------- task types ---------- */
function prior(): Task {
  const m = makeBL(), asMatrix = Math.random() < 0.5;
  return {
    text: p('A manager allocates between bonds (B) and stocks (S) with the Black-Litterman model.') + sigmaData(m, asMatrix) +
      p(`Market-value weights: w<sub>B</sub> = ${pg(m.wB, 0)}, w<sub>S</sub> = ${pg(m.wS, 0)}. Average risk aversion Ā = ${g(m.A)}. Derive the market-implied baseline.`),
    parts: [
      num('Variance of the market portfolio σ<sub>M</sub>² (decimal)', m.vM, 'x', 6),
      pct('Market risk premium E(R<sub>M</sub>)', m.ERM, 3),
      num('Beta of stocks β<sub>S</sub>', m.bS, 'x', 3),
      pct('Baseline risk premium of bonds E<sub>b</sub>R<sub>B</sub>', m.RB, 3),
      pct('Baseline risk premium of stocks E<sub>b</sub>R<sub>S</sub>', m.RS, 3),
    ],
    sol: [...(asMatrix ? [] : [sCov(m)]), sVM(m), sERM(m), sBeta(m), sPrior(m)],
  };
}

function view(): Task {
  const m = makeBL();
  return {
    text: p(`The baseline (market-implied) risk premiums are E<sub>b</sub>R<sub>B</sub> = ${pc(m.RB, 3)} and E<sub>b</sub>R<sub>S</sub> = ${pc(m.RS, 3)}.`) + p('Covariance matrix of excess returns:') + covTable(m) +
      p(`τ = ${g(m.tau, 3)}. The manager’s view: ${viewText(m)}. ${confText(m)} Use P = (1, −1)′, i.e. the view is on bonds minus stocks.`),
    parts: [
      pct('View Q (bonds minus stocks)', m.Q, 2),
      pct('Market-implied value of the same spread Q<sup>E</sup>', m.QE, 3),
      num('Variance of Q<sup>E</sup>, σ<sub>QE</sub>² (decimal)', m.vQE, 'x', 7),
      pct('Surprise D = Q − Q<sup>E</sup>', m.D, 3),
      num('Variance of the surprise σ<sub>D</sub>² (decimal)', m.vD, 'x', 7),
    ],
    sol: [sQ(m), sQE(m), sVQE(m), sVE(m), sD(m)],
    hint: 'Watch the sign: P = (1, −1)′ measures bonds minus stocks.',
  };
}

function posterior(): Task {
  const m = makeBL();
  return {
    text: p(`Baseline: E<sub>b</sub>R<sub>B</sub> = ${pc(m.RB, 3)}, E<sub>b</sub>R<sub>S</sub> = ${pc(m.RS, 3)}. τ = ${g(m.tau, 3)}.`) + covTable(m) +
      p(`View: ${viewText(m)}. ${confText(m)} P = (1, −1)′.`),
    parts: [
      pct('Posterior risk premium of bonds R*<sub>B</sub>', m.RsB, 3),
      pct('Posterior risk premium of stocks R*<sub>S</sub>', m.RsS, 3),
      pct('Posterior spread R*P (bonds minus stocks)', m.RsP, 3),
      num('Weight of the view in the posterior spread, σ<sub>QE</sub>²/σ<sub>D</sub>²', m.share, 'x', 3),
    ],
    sol: [sQ(m), sQE(m), sVQE(m), sVE(m), sD(m), sPost(m), sCheck(m)],
  };
}

function optimise(): Task {
  const m = makeBL();
  const tilt = m.oS > m.wS ? 'towards stocks' : 'towards bonds';
  return {
    text: p(`After the Black-Litterman update the posterior risk premiums are R*<sub>B</sub> = ${pc(m.RsB, 3)} and R*<sub>S</sub> = ${pc(m.RsS, 3)}. The market weights are ${pg(m.wB, 0)} bonds and ${pg(m.wS, 0)} stocks.`) + covTable(m) +
      p('Find the optimal risky (tangency) portfolio.'),
    parts: [
      num('Weight of bonds w<sub>B</sub>', m.oB, 'x', 3),
      num('Weight of stocks w<sub>S</sub>', m.oS, 'x', 3),
      pct('Expected excess return of the portfolio', m.EP, 3),
      num('Sharpe ratio of the portfolio', m.SRP, 'x', 3),
      mc('Compared with the market weights, the portfolio tilts …', tilt, [tilt === 'towards stocks' ? 'towards bonds' : 'towards stocks', 'nowhere: BL always returns the market weights', 'towards the asset with the lower variance, whatever the view']),
    ],
    sol: [sOpt(m), sPerf(m), `<b>Tilt:</b> stocks get ${f(m.oS, 3)} instead of ${g(m.wS, 2)}, so the portfolio tilts ${tilt}: the posterior moved the spread from Q<sup>E</sup> towards the view.`],
    hint: 'Use Σ for the optimisation, not Σ<sub>F</sub>.',
  };
}

function full(): Task {
  const m = makeBL(), asMatrix = Math.random() < 0.5;
  return {
    text: p('Black-Litterman from start to finish, bonds (B) and stocks (S).') + sigmaData(m, asMatrix) +
      info([['Market weights', `${pg(m.wB, 0)} B / ${pg(m.wS, 0)} S`], ['Risk aversion Ā', g(m.A)], ['τ', g(m.tau, 3)], ['View', viewText(m)], ['Confidence', m.seGiven ? `σ<sub>ε</sub> = ${pg(m.se, 1)}` : 'not stated']]),
    parts: [
      pct('Market risk premium E(R<sub>M</sub>)', m.ERM, 3),
      pct('Baseline premium of stocks E<sub>b</sub>R<sub>S</sub>', m.RS, 3),
      pct('Surprise D (bonds minus stocks)', m.D, 3),
      pct('Posterior premium of stocks R*<sub>S</sub>', m.RsS, 3),
      num('Optimal weight of stocks', m.oS, 'x', 3),
    ],
    sol: [...(asMatrix ? [] : [sCov(m)]), sVM(m), sERM(m), sBeta(m), sPrior(m), sSF(m), sQ(m), sQE(m), sVQE(m), sVE(m), sD(m), sPost(m), sCheck(m), sOpt(m)],
  };
}

/** How the posterior reacts to the confidence: the same view with a confident and a vague manager. */
function confidence(): Task {
  const m = makeBL();
  const lo = grid(0.005, 0.01, 0.005), hi = grid(0.06, 0.1, 0.01);
  const post = (se: number) => { const vD = se * se + m.vQE; return { share: m.vQE / vD, RsP: m.QE + m.vQE / vD * m.D }; };
  const a = post(lo), b = post(hi);
  return {
    text: p(`Baseline: Q<sup>E</sup> = ${pc(m.QE, 3)} for bonds minus stocks, with σ<sub>QE</sub>² = ${f(m.vQE, 7)}. The view is Q = ${pc(m.Q, 2)} (${viewText(m)}).`) +
      p(`Compare a confident manager (σ<sub>ε</sub> = ${pg(lo, 1)}) with a vague one (σ<sub>ε</sub> = ${pg(hi, 0)}).`),
    parts: [
      pct('Posterior spread R*P of the confident manager', a.RsP, 3),
      pct('Posterior spread R*P of the vague manager', b.RsP, 3),
      mc('Which manager’s weights stay closer to the market weights?', 'The vague one', ['The confident one', 'Both hold exactly the market weights', 'Neither: the weights depend only on τ']),
      mc('The confident manager’s view turns out wrong. What happens to M² of her portfolio?', 'It is large and negative', ['It is close to zero', 'It is large and positive', 'It is unaffected, M² depends only on Σ']),
    ],
    sol: [
      `<b>Confident:</b> σ<sub>D</sub>² = ${g(lo, 3)}² + ${f(m.vQE, 7)} = ${f(lo * lo + m.vQE, 7)}, weight on the view ${f(a.share, 4)}; R*P = ${pc(m.QE, 3)} + ${f(a.share, 4)} × ${pc(m.D, 3)} = ${pc(a.RsP, 3)}.`,
      `<b>Vague:</b> σ<sub>D</sub>² = ${g(hi, 2)}² + ${f(m.vQE, 7)} = ${f(hi * hi + m.vQE, 7)}, weight on the view ${f(b.share, 4)}; R*P = ${pc(b.RsP, 3)}, close to Q<sup>E</sup>.`,
      'Low confidence (large σ<sub>ε</sub>) keeps the posterior near the prior, so the weights stay near the market and M² is tiny (positive if the view is right, negative if wrong).',
      'High confidence tilts the weights strongly: M² is large in absolute value and can go either way. A wrong confident view gives a large negative M².',
    ],
  };
}

const CONCEPTS: Concept[] = [
  { q: 'What is the “prior” in the Black-Litterman model?', a: 'The market-implied expected returns that make the observed market weights optimal', w: ['The manager’s view on the spread', 'The historical sample mean of each asset', 'An equal expected return for all assets', 'The posterior after the first update'], why: 'BL reverse-engineers E<sub>b</sub>R = Ā·Σw from Σ and the market weights (CAPM equilibrium).' },
  { q: 'Which covariance matrix enters the final mean-variance optimisation?', a: 'Σ, the covariance matrix of returns', w: ['Σ<sub>F</sub> = τΣ', 'Σ<sub>F</sub> + σ<sub>ε</sub>²', 'The identity matrix'], why: 'Σ<sub>F</sub> measures the uncertainty of the expected-return estimates, not the risk of returns.' },
  { q: 'What does τ (usually 0.01) scale?', a: 'The uncertainty of the baseline expected returns: Σ<sub>F</sub> = τΣ', w: ['The risk aversion of the market', 'The size of the view', 'The weight of stocks in the market'], why: 'Σ<sub>F</sub> = τΣ is a proxy for the covariance matrix of the baseline estimates of expected returns, not of returns.' },
  { q: 'The manager does not specify σ<sub>ε</sub>². What does the lecture do?', a: 'Set σ<sub>ε</sub>² = σ<sub>QE</sub>² = P′Σ<sub>F</sub>P', w: ['Set σ<sub>ε</sub>² = 0', 'Ignore the view', 'Set σ<sub>ε</sub>² = σ<sub>M</sub>²'], why: 'Then view and prior get equal weight: the posterior spread is halfway between Q<sup>E</sup> and Q.' },
  { q: 'Where does the posterior spread R*P lie?', a: 'Between Q<sup>E</sup> and Q, with weight σ<sub>QE</sub>²/σ<sub>D</sub>² on the view', w: ['Always exactly at Q', 'Always exactly at Q<sup>E</sup>', 'Outside the interval, beyond Q'], why: 'R*P = Q<sup>E</sup> + (σ<sub>QE</sub>²/σ<sub>D</sub>²)·D, and the factor is between 0 and 1.' },
  { q: 'σ<sub>ε</sub> rises sharply. What happens to the optimal weights?', a: 'They move towards the market weights', w: ['They move further towards the view', 'They become extreme long-short positions', 'They do not change'], why: 'A large σ<sub>ε</sub> means low confidence: the posterior stays near the prior, whose optimum is the market portfolio.' },
  { q: 'What assumption does BL make about the view and the baseline?', a: 'cov(Q, Q<sup>E</sup>) = 0, so σ<sub>D</sub>² = σ<sub>ε</sub>² + σ<sub>QE</sub>²', w: ['The view is always correct', 'Bonds and stocks are uncorrelated', 'σ<sub>ε</sub> equals τ'], why: 'The variance of the surprise is the sum of the two variances only because they are assumed uncorrelated.' },
  { q: 'Why is BL called a generalisation of Treynor-Black?', a: 'It allows views on any linear combination P, e.g. relative performance', w: ['It needs no covariance matrix', 'It always produces higher Sharpe ratios', 'It ignores the market portfolio'], why: 'TB only takes alphas of individual securities; BL can express a view on a spread such as bonds minus stocks.' },
  { q: 'Which statement compares BL and TB correctly?', a: 'BL suits asset allocation; TB suits the management of security analysis', w: ['TB suits asset allocation; BL suits stock picking', 'Both always give the same portfolio', 'BL gives wilder weights than TB'], why: 'TB is known for “wild” weights when alphas are not adjusted for forecast precision; BL is anchored at the market.' },
  { q: 'In practice, what does the usefulness of BL depend on most?', a: 'How confidence in the views is estimated and how accurate the views are', w: ['The choice of τ = 0.01 exactly', 'The number of assets', 'Whether returns are monthly or annual'], why: 'Weights and performance are sensitive to the degree of confidence (σ<sub>ε</sub>) and to whether the views are right.' },
  { q: 'With no view (D = 0), the BL optimal portfolio is …', a: 'the market portfolio', w: ['the global minimum-variance portfolio', 'the 1/N portfolio', 'undefined'], why: 'The baseline E<sub>b</sub>R = ĀΣw makes the market weights the tangency portfolio.' },
];

export const BL_MODEL: Model = {
  id: 'bl',
  name: 'Black-Litterman',
  lecture: 'Lecture 4: Active portfolio management',
  overview: overview({
    idea: 'A Bayesian update: start from the market-implied expected returns (prior), add the manager’s view (the “experiment”), weight each by its precision, then optimise as usual.',
    steps: [
      '<b>Covariance matrix:</b> estimate Σ from historical returns (e.g. 5 years of monthly data).',
      `<b>Prior:</b> σ<sub>M</sub>² = w′Σw; E(R<sub>M</sub>) = Ā·σ<sub>M</sub>² (usually Ā = 3); β<sub>i</sub> = cov(R<sub>i</sub>, R<sub>M</sub>)/σ<sub>M</sub>²; E<sub>b</sub>R<sub>i</sub> = β<sub>i</sub>·E(R<sub>M</sub>). Uncertainty: Σ<sub>F</sub> = τΣ (usually τ = 0.01).`,
      `<b>View:</b> Q with P saying what it is about (P = (1, −1)′: bonds minus stocks); confidence σ<sub>ε</sub>² (given, not computed). The market’s answer to the same question: Q<sup>E</sup> = R<sub>E</sub>P with σ<sub>QE</sub>² = P′Σ<sub>F</sub>P = τ(σ<sub>B</sub>² + σ<sub>S</sub>² − 2cov). No σ<sub>ε</sub>² given: σ<sub>ε</sub>² = σ<sub>QE</sub>².`,
      `<b>Posterior:</b> D = Q − Q<sup>E</sup>; σ<sub>D</sub>² = σ<sub>ε</sub>² + σ<sub>QE</sub>²; R* = R<sub>E</sub> + (D/σ<sub>D</sub>²)·Σ<sub>F</sub>P. Check: R*P lies between Q<sup>E</sup> and Q, with weight σ<sub>QE</sub>²/σ<sub>D</sub>² on the view.`,
      '<b>Optimise:</b> mean-variance with R* and Σ (not Σ<sub>F</sub>): weights ∝ Σ<sup>−1</sup>R*, normalised to sum 1.',
    ],
    formulas: [
      `Two assets, P = (1, −1)′: R*<sub>B</sub> = E<sub>b</sub>R<sub>B</sub> + ${FR('D', 'σ<sub>D</sub>²')}·τ(σ<sub>B</sub>² − cov), R*<sub>S</sub> = E<sub>b</sub>R<sub>S</sub> + ${FR('D', 'σ<sub>D</sub>²')}·τ(cov − σ<sub>S</sub>²)`,
      `Tangency, two assets: w<sub>B</sub> = ${FR('σ<sub>S</sub>²R<sub>B</sub> − cov·R<sub>S</sub>', 'σ<sub>S</sub>²R<sub>B</sub> + σ<sub>B</sub>²R<sub>S</sub> − cov(R<sub>B</sub> + R<sub>S</sub>)')}`,
    ],
    rule: 'Little confidence (σ<sub>ε</sub> large): weights near the market, M² almost zero. Much confidence (σ<sub>ε</sub> small): weights tilt strongly, M² large, positive or negative depending on whether the view is right.',
    pitfalls: ['Sign of Q: with P = (1, −1)′ “stocks beat bonds by 2%” is Q = −2%.', 'Optimising with Σ<sub>F</sub> instead of Σ.', 'Forgetting σ<sub>ε</sub>² = σ<sub>QE</sub>² when no confidence is given.'],
  }),
  types: [
    { key: 'bl.prior', name: 'Step 2: market-implied prior', gen: prior },
    { key: 'bl.view', name: 'Step 3: view, Q<sup>E</sup> and the surprise', gen: view },
    { key: 'bl.post', name: 'Step 4: posterior premiums', gen: posterior },
    { key: 'bl.opt', name: 'Step 5: optimal portfolio', gen: optimise },
    { key: 'bl.full', name: 'Whole model in one go', gen: full },
    { key: 'bl.conf', name: 'Confidence and M²', gen: confidence },
    { key: 'bl.concept', name: 'Concept questions', gen: () => conceptTask(CONCEPTS) },
  ],
};

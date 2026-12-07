/* The CAPM and its extensions (lecture 1): implied risk aversion and fair returns, Black's zero-beta CAPM, the
   consumption CAPM with a stochastic discount factor, the ICAPM with hedging portfolios, the liquidity-adjusted SML,
   and which model relaxes which assumption. */
import { type Concept, type Model, type Task, FR, conceptTask, draw, eur, f, g, grid, mc, mcFixed, num, overview, p, pc, pct, pg, pick } from '../core';

function capm(): Task {
  const ERM = grid(0.05, 0.08, 0.0025), sM = grid(0.14, 0.2, 0.005), rf = grid(0.01, 0.04, 0.0025), b = grid(0.5, 1.6, 0.05);
  const A = ERM / (sM * sM), fair = rf + b * ERM, fc = fair + pick([-1, 1]) * grid(0.005, 0.03, 0.0025), IL = grid(0.005, 0.03, 0.0025);
  const a = fc - fair, under = a > 0;
  return {
    text: p(`Historically the market risk premium was E(R<sub>M</sub>) = ${pg(ERM, 2)} with σ<sub>M</sub> = ${pg(sM, 1)}. The current risk-free rate is ${pg(rf, 2)}. A stock has a beta of ${g(b, 2)}; an analyst forecasts its return at ${pg(fc, 2)}.`) +
      p(`An otherwise identical but illiquid stock carries an illiquidity premium of ${pg(IL, 2)}.`),
    parts: [
      num('Average risk aversion Ā implied by the market', A, 'x', 3),
      pct('Fair (CAPM) expected return of the stock', fair, 2),
      pct('Alpha of the stock', a, 2),
      mcFixed('The stock is …', ['underpriced (above the SML)', 'overpriced (below the SML)', 'correctly priced'], under ? 0 : 1),
      pct('Required return of the illiquid stock (liquidity-adjusted SML)', fair + IL, 2),
    ],
    sol: [
      `<b>Implied Ā:</b> E(R<sub>M</sub>) = Āσ<sub>M</sub>² ⇒ Ā = ${FR(g(ERM, 4), `${g(sM, 3)}²`)} = ${f(A, 3)}.`,
      `<b>SML:</b> E(r) = r<sub>f</sub> + β·E(R<sub>M</sub>) = ${pg(rf, 2)} + ${g(b, 2)} × ${pg(ERM, 2)} = ${pc(fair, 3)}: the opportunity cost of equity.`,
      `<b>Alpha:</b> ${pg(fc, 2)} − ${pc(fair, 3)} = ${pc(a, 3)}: the stock lies ${under ? 'above' : 'below'} the SML, so it is ${under ? 'underpriced (cheap)' : 'overpriced (expensive)'}.`,
      `<b>Liquidity:</b> E(r) = r<sub>f</sub> + βE(R<sub>M</sub>) + IL = ${pc(fair, 3)} + ${pg(IL, 2)} = ${pc(fair + IL, 3)}.`,
    ],
  };
}

function zeroBeta(): Task {
  const t = draw(() => {
    const rf = grid(0.01, 0.03, 0.0025), rz = rf + grid(0.01, 0.04, 0.0025), ERMx = grid(0.04, 0.07, 0.0025);
    const rM = rz + ERMx, b1 = grid(0.3, 0.8, 0.1), b2 = grid(1.2, 1.8, 0.1), b3 = grid(0.3, 0.8, 0.1);
    const r1 = rz + b1 * ERMx, r2 = rz + b2 * ERMx, fair = rz + b3 * ERMx, capm = rf + b3 * (rM - rf);
    return { rf, rz, rM, b1, b2, b3, r1, r2, fair, capm, alpha: fair - capm };
  }, t => t.b3 !== t.b1);
  return {
    text: p(`Investors cannot borrow, so assets are priced by Black’s zero-beta CAPM. Two correctly priced portfolios: P<sub>1</sub> with β = ${g(t.b1, 1)} and E(r) = ${pc(t.r1, 2)}, P<sub>2</sub> with β = ${g(t.b2, 1)} and E(r) = ${pc(t.r2, 2)}. The risk-free rate is ${pg(t.rf, 2)}.`),
    parts: [
      pct('Expected return of the zero-beta portfolio E(r<sub>Z</sub>)', t.rz, 2),
      pct('Expected return of the market E(r<sub>M</sub>)', t.rM, 2),
      pct(`Expected return of a stock with β = ${g(t.b3, 1)}`, t.fair, 2),
      pct('Its alpha measured with the standard CAPM (r<sub>f</sub> as intercept)', t.alpha, 2),
      mc('What does this explain?', 'Positive alphas of low-beta stocks and negative alphas of high-beta stocks', ['Why small stocks earn more', 'Why momentum works', 'Why the market has the highest Sharpe ratio']),
    ],
    sol: [
      `<b>Slope:</b> E(r<sub>M</sub>) − E(r<sub>Z</sub>) = ${FR('E(r<sub>2</sub>) − E(r<sub>1</sub>)', 'β<sub>2</sub> − β<sub>1</sub>')} = ${FR(pc(t.r2 - t.r1, 2), g(t.b2 - t.b1, 1))} = ${pc(t.rM - t.rz, 3)}.`,
      `<b>Intercept:</b> E(r<sub>Z</sub>) = E(r<sub>1</sub>) − β<sub>1</sub> × slope = ${pc(t.r1, 2)} − ${g(t.b1, 1)} × ${pc(t.rM - t.rz, 3)} = ${pc(t.rz, 3)} (above r<sub>f</sub>).`,
      `<b>Market:</b> E(r<sub>M</sub>) = ${pc(t.rz, 3)} + ${pc(t.rM - t.rz, 3)} = ${pc(t.rM, 3)}.`,
      `<b>Stock:</b> E(r) = E(r<sub>Z</sub>) + β[E(r<sub>M</sub>) − E(r<sub>Z</sub>)] = ${pc(t.rz, 3)} + ${g(t.b3, 1)} × ${pc(t.rM - t.rz, 3)} = ${pc(t.fair, 3)}.`,
      `<b>Standard CAPM:</b> r<sub>f</sub> + β(E(r<sub>M</sub>) − r<sub>f</sub>) = ${pg(t.rf, 2)} + ${g(t.b3, 1)} × ${pc(t.rM - t.rf, 3)} = ${pc(t.capm, 3)}, so α = ${pc(t.alpha, 3)}. The zero-beta SML is flatter: borrowing-constrained investors overpay for the embedded leverage of high-beta stocks.`,
    ],
  };
}

function ccapm(): Task {
  const t = draw(() => {
    const pi = grid(0.5, 0.8, 0.05), gu = grid(0.02, 0.05, 0.005), gd = grid(-0.04, 0, 0.005), gm = pick([2, 3, 4, 5]), d = grid(0.95, 0.99, 0.01);
    const mu = d * (1 + gu) ** -gm, md = d * (1 + gd) ** -gm, Em = pi * mu + (1 - pi) * md;
    const defensive = Math.random() < 0.35;
    const xu = defensive ? grid(95, 105, 1) : grid(110, 130, 1), xd = defensive ? grid(106, 118, 1) : grid(70, 95, 1);
    const P = pi * mu * xu + (1 - pi) * md * xd, Ex = pi * xu + (1 - pi) * xd, rf = 1 / Em - 1, Er = Ex / P - 1;
    const quote = Math.round(P * (1 + pick([-1, 1]) * grid(0.02, 0.06, 0.01)) * 100) / 100;
    return { pi, gu, gd, gm, d, mu, md, Em, defensive, xu, xd, P, Ex, rf, Er, quote };
  }, t => t.rf > -0.02 && t.rf < 0.12);
  const sell = t.quote > t.P;
  return {
    text: p(`A representative investor has CRRA utility with γ = ${t.gm} (u′(c) = c<sup>−γ</sup>) and time-discount factor β = ${g(t.d, 2)}. Next year consumption grows by ${pg(t.gu, 1)} in a boom (probability ${g(t.pi, 2)}) and by ${pg(t.gd, 1)} in a recession.`) +
      p(`An asset pays €${g(t.xu, 0)} in the boom and €${g(t.xd, 0)} in the recession. It trades today at €${g(t.quote, 2)}.`),
    parts: [
      num('Stochastic discount factor in the recession, m = β(c<sub>t+1</sub>/c<sub>t</sub>)<sup>−γ</sup>', t.md, 'x', 4),
      num('Equilibrium price of the asset (€)', t.P, 'eur', 2),
      pct('Risk-free rate implied by the model', t.rf, 2),
      pct('Risk premium of the asset E(r) − r<sub>f</sub>', t.Er - t.rf, 2),
      mcFixed('At the market price, the investor should …', ['sell some of the asset and consume more now', 'buy some of the asset to consume more in the future', 'do nothing'], sell ? 0 : 1),
    ],
    sol: [
      `<b>SDF:</b> boom m<sub>u</sub> = ${g(t.d, 2)} × ${g(1 + t.gu, 3)}<sup>−${t.gm}</sup> = ${f(t.mu, 4)}; recession m<sub>d</sub> = ${g(t.d, 2)} × ${g(1 + t.gd, 3)}<sup>−${t.gm}</sup> = ${f(t.md, 4)} (higher: consumption is scarce).`,
      `<b>Price:</b> p = E(m·x) = ${g(t.pi, 2)} × ${f(t.mu, 4)} × ${g(t.xu, 0)} + ${g(1 - t.pi, 2)} × ${f(t.md, 4)} × ${g(t.xd, 0)} = ${eur(t.P, 2)}.`,
      `<b>Risk-free rate:</b> 1/E(m) − 1 = 1/${f(t.Em, 4)} − 1 = ${pc(t.rf, 3)}.`,
      `<b>Expected return:</b> E(x)/p − 1 = ${f(t.Ex, 2)}/${f(t.P, 2)} − 1 = ${pc(t.Er, 3)}; premium ${pc(t.Er - t.rf, 3)}${t.defensive ? ': negative, because the asset pays more in the recession, when marginal utility is high (an insurance asset)' : ': positive, the asset pays less when consumption is scarce'}.`,
      `<b>Action:</b> p<sub>t</sub>u′(c<sub>t</sub>) ${sell ? '>' : '<'} βE(x<sub>t+1</sub>u′(c<sub>t+1</sub>)) because the quote ${eur(t.quote, 2)} is ${sell ? 'above' : 'below'} ${eur(t.P, 2)}: ${sell ? 'selling a unit gains more utility today than it costs tomorrow' : 'buying a unit costs less utility today than it adds tomorrow'}.`,
    ],
  };
}

function icapm(): Task {
  const ERM = grid(0.04, 0.07, 0.005), bM = grid(0.6, 1.4, 0.05), bh = grid(-0.8, 0.8, 0.1), ERh = grid(-0.02, 0.03, 0.005);
  const ica = bM * ERM + bh * ERh, ca = bM * ERM;
  const [sv, who] = pick([['inflation', 'a pensioner living on a fixed nominal income'], ['interest rates', 'an investor who will reinvest at future interest rates'], ['economic growth', 'a worker whose wage depends on the business cycle']] as const);
  return {
    text: p(`An ICAPM economy has the market and a hedging portfolio H for ${sv} risk. Premiums: E(R<sub>M</sub>) = ${pg(ERM, 1)}, E(R<sub>H</sub>) = ${pg(ERh, 1)}. A stock has β<sub>M</sub> = ${g(bM, 2)} and β<sub>H</sub> = ${g(bh, 1)}.`),
    parts: [
      pct('Risk premium of the stock in the ICAPM', ica, 2),
      pct('Risk premium the single-factor CAPM would give', ca, 2),
      pct('Its CAPM alpha if the ICAPM is true', ica - ca, 2),
      mc(`Who wants to hold more of the hedging portfolio than the market weight?`, who, ['Every investor equally', 'Nobody: the ICAPM says hold only the market', 'Only investors with a one-period horizon']),
    ],
    sol: [
      `<b>ICAPM:</b> E(R<sub>i</sub>) = β<sub>M</sub>E(R<sub>M</sub>) + β<sub>H</sub>E(R<sub>H</sub>) = ${g(bM, 2)} × ${pg(ERM, 1)} + ${g(bh, 1)} × ${pg(ERh, 1)} = ${pc(ica, 3)}.`,
      `<b>CAPM:</b> ${g(bM, 2)} × ${pg(ERM, 1)} = ${pc(ca, 3)}; the CAPM “alpha” ${pc(ica - ca, 3)} is just the omitted hedging premium β<sub>H</sub>E(R<sub>H</sub>).`,
      `<b>Hedging demand:</b> the hedge portfolio pays off when ${sv} move against investors who care about that state variable, e.g. ${who}. Multi-period investors care about changes in the opportunity set (Merton, 1973).`,
    ],
  };
}

const WHICH: Concept[] = [
  { q: 'Investors cannot borrow (or only at a higher rate). Which model fits?', a: 'Black’s zero-beta CAPM', w: ['ICAPM', 'Consumption CAPM', 'Liquidity-adjusted CAPM', 'APT'], why: 'Assets are priced off E(r<sub>Z</sub>) > r<sub>f</sub>; the SML is flatter.' },
  { q: 'Investors optimise over many periods and the investment opportunity set changes. Which model fits?', a: 'Merton’s ICAPM', w: ['Zero-beta CAPM', 'Single-index model', 'Standard CAPM', 'Liquidity-adjusted CAPM'], why: 'Hedging demands for state variables (r<sub>f</sub>, inflation, growth) create extra factors.' },
  { q: 'Investors care about consumption today versus tomorrow, not about wealth in one period. Which model fits?', a: 'Consumption CAPM', w: ['ICAPM', 'Zero-beta CAPM', 'APT', 'Treynor-Black'], why: 'p<sub>t</sub>u′(c<sub>t</sub>) = βE(x<sub>t+1</sub>u′(c<sub>t+1</sub>)): covariance with marginal utility of consumption is priced.' },
  { q: 'Some assets are hard to sell quickly at fair value. Which extension fits?', a: 'Liquidity-adjusted CAPM', w: ['Zero-beta CAPM', 'Consumption CAPM', 'ICAPM', 'Black-Litterman'], why: 'E(r<sub>i</sub>) = r<sub>f</sub> + β<sub>i</sub>E(R<sub>M</sub>) + IL<sub>i</sub>.' },
  { q: 'The market portfolio should include real estate, human capital and private firms. Which critique is this?', a: 'Roll’s critique', w: ['Jobson-Korkie critique', 'Michaud’s error maximisation', 'Hansen-Singleton critique', 'Lucas critique'], why: 'Roll (1977): the true market is unobservable, so tests only reject the efficiency of a proxy.' },
  { q: 'You do not want to assume mean-variance investors at all, only no arbitrage. Which model fits?', a: 'APT', w: ['CAPM', 'ICAPM', 'Consumption CAPM', 'Zero-beta CAPM'], why: 'The APT needs a factor model, diversification and no arbitrage.' },
  { q: 'Which model is hard to test because the key input is measured poorly and infrequently?', a: 'Consumption CAPM', w: ['APT', 'Zero-beta CAPM', 'Liquidity-adjusted CAPM'], why: 'Consumption data are coarse; Hansen and Singleton find little support.' },
  { q: 'In the CCAPM, which assets earn low risk premiums?', a: 'Assets that pay more in recessions', w: ['Assets with high consumption beta', 'Assets with high market beta', 'Illiquid assets'], why: 'Payoffs in states of high marginal utility are valuable, so investors accept lower returns.' },
  { q: 'What is m<sub>t+1</sub> = βu′(c<sub>t+1</sub>)/u′(c<sub>t</sub>)?', a: 'The stochastic discount factor, the same for all assets', w: ['The market beta of the asset', 'The risk-free rate', 'A different discount rate for each asset'], why: 'p<sub>t</sub> = E(m<sub>t+1</sub>x<sub>t+1</sub>) is the fundamental asset pricing equation; β here is time preference, not a CAPM beta.' },
  { q: 'Which CAPM assumption does the ICAPM drop?', a: 'The one-period horizon', w: ['Homogeneous expectations', 'No taxes', 'Mean-variance preferences within a period'], why: 'With many periods, changes in the opportunity set become a risk.' },
  { q: 'Empirically, multi-period optimisation …', a: 'fails to consistently beat one-period optimisation', w: ['always beats one-period optimisation', 'is impossible to implement', 'removes all estimation error'], why: 'Ang (2014): investors may in practice face a sequence of one-period worlds.' },
];

export const CAPM_MODEL: Model = {
  id: 'capm',
  name: 'CAPM variants',
  lecture: 'Lecture 1: The CAPM',
  overview: overview({
    idea: 'The CAPM rests on restrictive assumptions. Each extension relaxes one of them and changes what risk is priced.',
    steps: [
      '<b>CAPM:</b> E(r<sub>i</sub>) = r<sub>f</sub> + β<sub>i</sub>E(R<sub>M</sub>), with E(R<sub>M</sub>) = Āσ<sub>M</sub>². All investors hold the market.',
      '<b>Zero-beta CAPM</b> (Black, 1972; no borrowing): E(r<sub>i</sub>) = E(r<sub>Z</sub>) + β<sub>i</sub>[E(r<sub>M</sub>) − E(r<sub>Z</sub>)], E(r<sub>Z</sub>) > r<sub>f</sub>: low-beta stocks show positive CAPM alphas.',
      '<b>Consumption CAPM</b> (Rubinstein, Lucas, Breeden): p<sub>t</sub>u′(c<sub>t</sub>) = βE(x<sub>t+1</sub>u′(c<sub>t+1</sub>)) ⇔ p<sub>t</sub> = E(m<sub>t+1</sub>x<sub>t+1</sub>); E(R<sub>i</sub>) = β<sub>iC</sub>RP<sub>C</sub>.',
      '<b>ICAPM</b> (Merton, 1973; many periods): E(R<sub>i</sub>) = β<sub>iM</sub>E(R<sub>M</sub>) + Σβ<sub>ik</sub>E(R<sub>k</sub>) with hedging portfolios for state variables.',
      '<b>Liquidity:</b> E(r<sub>i</sub>) = r<sub>f</sub> + β<sub>i</sub>E(R<sub>M</sub>) + IL<sub>i</sub>. <b>Roll’s critique:</b> the true market is unobservable.',
    ],
    formulas: ['CRRA: u′(c) = c<sup>−γ</sup>, m = β(c<sub>t+1</sub>/c<sub>t</sub>)<sup>−γ</sup>', 'r<sub>f</sub> = 1/E(m) − 1', 'Zero-beta from two portfolios: slope = (r<sub>2</sub> − r<sub>1</sub>)/(β<sub>2</sub> − β<sub>1</sub>), E(r<sub>Z</sub>) = r<sub>1</sub> − β<sub>1</sub>·slope'],
    rule: 'Borrowing limits → zero-beta. Many periods → ICAPM. Consumption → CCAPM. Illiquidity → liquidity premium. No MV assumption → APT.',
    pitfalls: ['Confusing the CCAPM time-discount factor β with a CAPM beta.', 'Thinking an asset that pays off in recessions needs a high premium: it is insurance.'],
  }),
  types: [
    { key: 'capm.basic', name: 'Implied risk aversion, SML, alpha, liquidity', gen: capm },
    { key: 'capm.zero', name: 'Zero-beta CAPM', gen: zeroBeta },
    { key: 'capm.ccapm', name: 'Consumption CAPM with two states', gen: ccapm },
    { key: 'capm.icapm', name: 'ICAPM with a hedging portfolio', gen: icapm },
    { key: 'capm.which', name: 'Which model for which assumption?', gen: () => conceptTask(WHICH) },
  ],
};

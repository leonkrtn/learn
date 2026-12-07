/* Arbitrage pricing theory (lecture 2): factor surprises, multifactor SML, factor premiums from well-diversified
   portfolios, arbitrage with equal and different betas, zero-beta and tracking portfolios, residual risk with finite N,
   and the comparison with Treynor-Black. */
import { type Concept, type Model, type Task, FR, conceptTask, draw, f, g, grid, mcFixed, num, overview, p, pc, pct, pg, pick, tbl } from '../core';

const FACT = [['GDP growth', 'GDP'], ['interest rates', 'IR'], ['inflation', 'INF'], ['oil prices', 'OIL']] as const;

function surprise(): Task {
  const [f1, f2] = [...FACT].sort(() => Math.random() - 0.5);
  const Er = grid(0.06, 0.15, 0.005), b1 = grid(-1, 2, 0.1), b2 = grid(-1, 1.5, 0.1), E1 = grid(0.01, 0.05, 0.005), E2 = grid(0.01, 0.06, 0.005);
  const a1 = E1 + pick([-1, 1]) * grid(0.005, 0.02, 0.005), a2 = E2 + pick([-1, 1]) * grid(0.005, 0.02, 0.005), e = grid(-0.02, 0.02, 0.005);
  const s1 = a1 - E1, s2 = a2 - E2, cond = Er + b1 * s1 + b2 * s2, real = cond + e;
  return {
    text: p(`A stock has an expected return of ${pg(Er, 1)}. Returns follow a two-factor model with ${f1[0]} and ${f2[0]}: β<sub>${f1[1]}</sub> = ${g(b1, 1)}, β<sub>${f2[1]}</sub> = ${g(b2, 1)}.`) +
      p(`Expected ${f1[0]} was ${pg(E1, 1)} and turned out ${pg(a1, 1)}; expected ${f2[0]} was ${pg(E2, 1)} and turned out ${pg(a2, 1)}. The firm-specific surprise was ${pg(e, 1)}.`),
    parts: [
      pct(`Surprise in ${f1[0]}`, s1, 2),
      pct('Expected return conditional on the factor realisations', cond, 2),
      pct('Realised return', real, 2),
    ],
    sol: [
      `<b>Factor surprises:</b> ${f1[1]} = ${pg(a1, 1)} − ${pg(E1, 1)} = ${pc(s1, 2)}; ${f2[1]} = ${pg(a2, 1)} − ${pg(E2, 1)} = ${pc(s2, 2)}. Only the unexpected part moves returns.`,
      `<b>Conditional expectation:</b> E(r) + β<sub>${f1[1]}</sub>·${f1[1]} + β<sub>${f2[1]}</sub>·${f2[1]} = ${pg(Er, 1)} + ${g(b1, 1)} × ${pc(s1, 2)} + ${g(b2, 1)} × ${pc(s2, 2)} = ${pc(cond, 3)}.`,
      `<b>Realised:</b> add e: ${pc(cond, 3)} + ${pg(e, 1)} = ${pc(real, 3)}.`,
    ],
  };
}

/** Two well-diversified portfolios pin down the two factor premiums; a third is then priced and possibly arbitraged. */
function premia(): Task {
  const t = draw(() => {
    const rf = grid(0.01, 0.04, 0.005), RP1 = grid(0.02, 0.08, 0.005), RP2 = grid(-0.02, 0.05, 0.005);
    const A = [grid(0.5, 1.5, 0.1), grid(-0.5, 1.5, 0.1)], B = [grid(0.5, 1.5, 0.1), grid(-0.5, 1.5, 0.1)], C = [grid(0.3, 1.8, 0.1), grid(-0.5, 1.5, 0.1)];
    const ER = (b: number[]) => rf + b[0] * RP1 + b[1] * RP2;
    const alpha = pick([-1, 1]) * grid(0.005, 0.02, 0.005);
    return { rf, RP1, RP2, A, B, C, EA: ER(A), EB: ER(B), fair: ER(C), EC: ER(C) + alpha, alpha, det: A[0] * B[1] - A[1] * B[0] };
  }, t => Math.abs(t.det) > 0.3 && t.RP2 !== 0);
  const under = t.alpha > 0;
  return {
    text: p(`In a two-factor APT world with r<sub>f</sub> = ${pg(t.rf, 1)}, three well-diversified portfolios have these factor betas and expected returns:`) +
      tbl(['Portfolio', 'β₁', 'β₂', 'E(r)'], [['A', g(t.A[0], 1), g(t.A[1], 1), pg(t.EA, 2)], ['B', g(t.B[0], 1), g(t.B[1], 1), pg(t.EB, 2)], ['C', g(t.C[0], 1), g(t.C[1], 1), pg(t.EC, 2)]]) +
      p('A and B are correctly priced.'),
    parts: [
      pct('Risk premium of factor 1', t.RP1, 2),
      pct('Risk premium of factor 2', t.RP2, 2),
      pct('Fair expected return of C', t.fair, 2),
      mcFixed('What do you do with C?', ['Buy C and short a mimicking portfolio of A, B and T-bills', 'Short C and buy a mimicking portfolio of A, B and T-bills', 'Nothing: C is correctly priced'], under ? 0 : 1),
    ],
    sol: [
      `<b>Equations:</b> E(r) − r<sub>f</sub> = β<sub>1</sub>RP<sub>1</sub> + β<sub>2</sub>RP<sub>2</sub>. A: ${pc(t.EA - t.rf, 2)} = ${g(t.A[0], 1)}RP<sub>1</sub> + ${g(t.A[1], 1)}RP<sub>2</sub>; B: ${pc(t.EB - t.rf, 2)} = ${g(t.B[0], 1)}RP<sub>1</sub> + ${g(t.B[1], 1)}RP<sub>2</sub>.`,
      `<b>Solve</b> (e.g. Cramer’s rule, determinant ${f(t.det, 2)}): RP<sub>1</sub> = ${pc(t.RP1, 2)}, RP<sub>2</sub> = ${pc(t.RP2, 2)}.`,
      `<b>Fair return of C:</b> ${pg(t.rf, 1)} + ${g(t.C[0], 1)} × ${pc(t.RP1, 2)} + ${g(t.C[1], 1)} × ${pc(t.RP2, 2)} = ${pc(t.fair, 2)}.`,
      `<b>Alpha of C:</b> ${pg(t.EC, 2)} − ${pc(t.fair, 2)} = ${pc(t.alpha, 2)}: ${under ? 'underpriced, buy C and short the portfolio with the same betas' : 'overpriced, short C and buy the portfolio with the same betas'} for a riskless ${pc(Math.abs(t.alpha), 2)} per euro.`,
    ],
  };
}

/** One factor: A and C well diversified with different betas; mix A with T-bills to match C’s beta. */
function arb(): Task {
  const t = draw(() => {
    const rf = grid(0.02, 0.05, 0.005), bA = grid(0.8, 1.6, 0.1), bC = grid(0.3, bA - 0.1, 0.1), EA = grid(0.08, 0.16, 0.005), EC = grid(0.04, 0.12, 0.005);
    const w = bC / bA, ED = w * EA + (1 - w) * rf;
    return { rf, bA, bC, EA, EC, w, ED, gap: ED - EC };
  }, t => Math.abs(t.gap) > 0.003);
  const buyD = t.gap > 0;
  return {
    text: p(`One-factor world. Well-diversified portfolio A has β = ${g(t.bA, 1)} and E(r) = ${pg(t.EA, 1)}; well-diversified portfolio C has β = ${g(t.bC, 1)} and E(r) = ${pg(t.EC, 1)}. T-bills yield ${pg(t.rf, 1)}.`),
    parts: [
      num('Weight of A in a portfolio D (A plus T-bills) with the same beta as C', t.w, 'x', 3),
      pct('Expected return of D', t.ED, 2),
      pct('Riskless profit per €1 of the arbitrage', Math.abs(t.gap), 2),
      mcFixed('The arbitrage is …', ['Buy D, short C', 'Short D, buy C', 'There is none'], buyD ? 0 : 1),
    ],
    sol: [
      `<b>Match the beta:</b> w·β<sub>A</sub> = β<sub>C</sub> ⇒ w = ${g(t.bC, 1)}/${g(t.bA, 1)} = ${f(t.w, 4)}, ${f(1 - t.w, 4)} in T-bills.`,
      `<b>Expected return of D:</b> ${f(t.w, 4)} × ${pg(t.EA, 1)} + ${f(1 - t.w, 4)} × ${pg(t.rf, 1)} = ${pc(t.ED, 3)}.`,
      `<b>Arbitrage:</b> D and C have the same factor risk and no residual risk, so ${buyD ? 'buy D and short C' : 'short D and buy C'}: profit |${pc(t.ED, 3)} − ${pg(t.EC, 1)}| = ${pc(Math.abs(t.gap), 3)} per euro, with zero net investment.`,
    ],
  };
}

/** Single-index world: P has alpha; the zero-beta combination of P and M earns a constant, and TB does better with residual risk. */
function zeroBeta(): Task {
  const t = draw(() => {
    const a = grid(0.01, 0.05, 0.005), b = grid(0.3, 1.8, 0.1), ERM = grid(0.05, 0.09, 0.01), sM = grid(0.15, 0.25, 0.01), se = grid(0.02, 0.1, 0.01);
    const wP = 1 / (1 - b), wM = -b / (1 - b), Rz = a / (1 - b);
    const w0 = (a / (se * se)) / (ERM / (sM * sM)), wA = w0 / (1 + (1 - b) * w0), SRM = ERM / sM, IR = a / se;
    return { a, b, ERM, sM, se, wP, wM, Rz, w0, wA, SRM, IR, SR: Math.sqrt(SRM * SRM + IR * IR) };
  }, t => t.b !== 1 && Math.abs(1 - t.b) >= 0.2 && 1 + (1 - t.b) * t.w0 > 0.2);
  return {
    text: p(`Single-index world (excess returns). A well-diversified portfolio P has R<sub>P</sub> = α + βR<sub>M</sub> with α = ${pg(t.a, 1)} and β = ${g(t.b, 1)}.`) +
      p(`Then suppose P is not perfectly diversified: residual SD σ(e) = ${pg(t.se, 0)}. The market has E(R<sub>M</sub>) = ${pg(t.ERM, 0)} and σ<sub>M</sub> = ${pg(t.sM, 0)}.`),
    parts: [
      num('Weight of P in the zero-beta portfolio Z', t.wP, 'x', 3),
      num('Weight of the market in Z', t.wM, 'x', 3),
      pct('Riskless excess return of Z (well diversified)', t.Rz, 2),
      num('Sharpe ratio of the zero-beta APT position with σ(e) > 0 (= IR)', t.IR, 'x', 3),
      num('Maximum Sharpe ratio with Treynor-Black', t.SR, 'x', 3),
    ],
    sol: [
      `<b>Zero beta:</b> w<sub>P</sub>β + (1 − w<sub>P</sub>) × 1 = 0 ⇒ w<sub>P</sub> = ${FR('1', '1 − β')} = ${FR('1', `1 − ${g(t.b, 1)}`)} = ${f(t.wP, 4)}, w<sub>M</sub> = ${FR('−β', '1 − β')} = ${f(t.wM, 4)}.`,
      `<b>Return:</b> R<sub>Z</sub> = w<sub>P</sub>(α + βR<sub>M</sub>) + w<sub>M</sub>R<sub>M</sub> = ${FR('α', '1 − β')} = ${FR(pg(t.a, 1), g(1 - t.b, 1))} = ${pc(t.Rz, 3)}, whatever R<sub>M</sub> does: a money machine${t.Rz < 0 ? ' (negative: reverse the positions)' : ''}.`,
      `<b>With residual risk:</b> the zero-beta position earns α per unit of σ(e): SR = IR = ${FR(pg(t.a, 1), pg(t.se, 0))} = ${f(t.IR, 4)}.`,
      `<b>Treynor-Black:</b> w<sup>0</sup> = ${FR(`${g(t.a, 3)}/${g(t.se, 2)}²`, `${g(t.ERM, 2)}/${g(t.sM, 2)}²`)} = ${f(t.w0, 4)}, w* = ${f(t.wA, 4)}; SR = √(SR<sub>M</sub>² + IR²) = √(${f(t.SRM, 4)}² + ${f(t.IR, 4)}²) = ${f(t.SR, 4)}. TB beats the pure APT position because it accounts for incomplete diversification; as σ(e) → 0 both converge.`,
    ],
  };
}

function tracking(): Task {
  const a = grid(0.01, 0.06, 0.005), b = grid(0.5, 1.8, 0.1), rf = grid(0.01, 0.04, 0.005), rS = grid(-0.15, 0.25, 0.01);
  const ri_ = rf + a + b * (rS - rf), rT = rf + b * (rS - rf);
  return {
    text: p(`For a well-diversified portfolio i you estimate r<sub>i</sub> − r<sub>f</sub> = ${pg(a, 1)} + ${g(b, 1)}[r<sub>index</sub> − r<sub>f</sub>] + e<sub>i</sub>. T-bills yield ${pg(rf, 1)}. Build a tracking portfolio T from the index and T-bills.`) +
      p(`This year the index returns ${pg(rS, 0)}.`),
    parts: [
      num('Weight of the index in T', b, 'x', 2),
      num('Weight of T-bills in T', 1 - b, 'x', 2),
      pct('Return of portfolio i this year', ri_, 2),
      pct('Return of i minus T (long i, short T)', ri_ - rT, 2),
    ],
    sol: [
      `<b>Tracking portfolio:</b> β<sub>T</sub> = β<sub>i</sub> = ${g(b, 1)}: ${pc(b, 0)} in the index, ${pc(1 - b, 0)} in T-bills${b > 1 ? ' (borrowing)' : ''}.`,
      `<b>Returns:</b> r<sub>i</sub> = ${pg(rf, 1)} + ${pg(a, 1)} + ${g(b, 1)} × (${pg(rS, 0)} − ${pg(rf, 1)}) = ${pc(ri_, 2)}; r<sub>T</sub> = ${pg(rf, 1)} + ${g(b, 1)} × (${pg(rS, 0)} − ${pg(rf, 1)}) = ${pc(rT, 2)}.`,
      `<b>Arbitrage:</b> long i, short T earns α = ${pc(ri_ - rT, 2)} whatever the index does (e<sub>i</sub> ≈ 0 when well diversified). With α < 0 reverse the positions.`,
    ],
  };
}

function residual(): Task {
  const se = pick([0.3, 0.4, 0.5, 0.6, 1]), n = pick([60, 120, 240, 600, 1200]), ws = pick([[0.65, 0.2, 0.1, 0.05], [0.5, 0.3, 0.2], [0.4, 0.3, 0.2, 0.1]]);
  const G = n / ws.length, eq = se / Math.sqrt(n), gr = se * Math.sqrt(ws.reduce((s, w) => s + w * w, 0) / G);
  return {
    text: p(`Every stock has a residual standard deviation of ${pg(se, 0)} and residuals are uncorrelated. You hold ${n} stocks.`) +
      p(`Alternative: the stocks form ${f(G, 0)} groups of ${ws.length} with relative weights ${ws.map(w => g(w, 2)).join(', ')} within each group (groups equally weighted).`),
    parts: [
      pct('Residual SD of the equally weighted portfolio', eq, 2),
      pct('Residual SD of the grouped portfolio', gr, 2),
      mcFixed('What does this show about the APT assumption of full diversification?', ['Some residual risk survives in realistic portfolio sizes, more with unequal weights', 'Residual risk disappears with 40 stocks', 'Unequal weights diversify better'], 0),
    ],
    sol: [
      `<b>Equal weights:</b> σ(e<sub>P</sub>) = σ<sub>e</sub>/√N = ${pg(se, 0)}/√${n} = ${pc(eq, 3)}.`,
      `<b>Groups:</b> each stock has weight w<sub>k</sub>/G, so σ²(e<sub>P</sub>) = G × Σ(w<sub>k</sub>/G)²σ<sub>e</sub>² = ${FR('Σw<sub>k</sub>²', 'G')}σ<sub>e</sub>² = ${FR(f(ws.reduce((s, w) => s + w * w, 0), 4), f(G, 0))} × ${g(se, 2)}²; σ(e<sub>P</sub>) = ${pc(gr, 3)}.`,
    ],
  };
}

const CONCEPTS: Concept[] = [
  { q: 'Which three propositions is the APT built on?', a: 'A factor model, enough securities to diversify residual risk, and no arbitrage', w: ['Mean-variance investors, homogeneous expectations, one period', 'A market portfolio, a risk-free asset, and short-sale bans', 'Consumption smoothing, CRRA utility, complete markets'], why: 'Ross (1976): returns follow a factor model; residual risk diversifies; frictionless markets eliminate arbitrage.' },
  { q: 'How does APT equilibrium differ from CAPM equilibrium?', a: 'A few arbitrageurs trading large amounts are enough to restore it', w: ['It needs all investors to hold the market', 'It assumes mean-variance optimisers', 'It needs an observable true market portfolio'], why: 'Arbitrage is riskless and costless, so even a few investors take unlimited positions.' },
  { q: 'To which assets does the APT pricing relation apply?', a: 'Well-diversified portfolios; single stocks may be mispriced', w: ['Every single stock exactly', 'Only the market portfolio', 'Only risk-free assets'], why: 'A non-zero alpha of a well-diversified portfolio is an arbitrage; for single stocks residual risk blocks the arbitrage.' },
  { q: 'Any two well-diversified portfolios in a one-factor world are …', a: 'perfectly correlated', w: ['uncorrelated', 'negatively correlated', 'of equal variance'], why: 'σ<sub>P</sub> = β<sub>P</sub>σ<sub>F</sub> and cov = β<sub>P</sub>β<sub>Q</sub>σ<sub>F</sub>², so ρ = 1.' },
  { q: 'Which factors does the APT prescribe?', a: 'None: it is silent on which factors are priced', w: ['Market, size and value', 'Consumption growth', 'The market portfolio only'], why: 'Researchers choose macro factors (Chen-Roll-Ross) or characteristic factors (Fama-French).' },
  { q: 'What is the role of factor-mimicking (tracking) portfolios?', a: 'They have beta one on one factor and zero on the others, so factor risk can be traded', w: ['They remove all systematic risk', 'They replicate the market portfolio', 'They earn the risk-free rate'], why: 'Risk premiums are measured with diversified factor-tracking portfolios, not the macro variables themselves.' },
  { q: 'How does the ICAPM differ from the APT?', a: 'ICAPM factors come from risks investors want to hedge; APT is silent on the source', w: ['ICAPM has only one factor', 'APT needs consumption data', 'They are identical'], why: 'In Merton’s ICAPM, state variables such as interest rates or inflation define hedging portfolios.' },
  { q: 'In a single-factor world, APT is …', a: 'a limiting case of Treynor-Black with σ(e) → 0', w: ['more general than Treynor-Black', 'unrelated to Treynor-Black', 'the same as the CCAPM'], why: 'With residual risk TB gives a higher Sharpe ratio; without it both take a massive position in the alpha.' },
];

export const APT_MODEL: Model = {
  id: 'apt',
  name: 'APT',
  lecture: 'Lecture 2: APT and the efficient market hypothesis',
  overview: overview({
    idea: 'Returns are driven by a few systematic factors. Well-diversified portfolios with the same factor exposures must have the same expected return, or arbitrageurs step in.',
    steps: [
      'Factor model: r<sub>i</sub> = E(r<sub>i</sub>) + Σβ<sub>ik</sub>F<sub>k</sub> + e<sub>i</sub>, F<sub>k</sub> = surprises (actual − expected).',
      'Well-diversified portfolios: σ(e<sub>P</sub>) → 0, so r<sub>P</sub> = E(r<sub>P</sub>) + β<sub>P</sub>F.',
      'No arbitrage ⇒ multifactor SML: E(r<sub>i</sub>) = r<sub>f</sub> + Σβ<sub>ik</sub>RP<sub>k</sub>.',
      'Mispricing: build a portfolio with the same betas (index/factor portfolios + T-bills); buy the cheap one, short the expensive one.',
    ],
    formulas: ['Matching beta with A and T-bills: w = β<sub>C</sub>/β<sub>A</sub>', 'Zero-beta from P and M: w<sub>P</sub> = 1/(1 − β), w<sub>M</sub> = −β/(1 − β), R<sub>Z</sub> = α/(1 − β)', 'Residual SD: equal weights σ<sub>e</sub>/√N; groups √(Σw<sub>k</sub>²/G)·σ<sub>e</sub>', 'TB vs APT: SR<sub>TB</sub> = √(SR<sub>M</sub>² + IR²) ≥ SR<sub>APT</sub> = IR'],
    rule: 'Same factor risk, same price. Alpha on a well-diversified portfolio is a free lunch; on a single stock it is only a bet.',
    pitfalls: ['Using the actual factor value instead of the surprise.', 'Forgetting r<sub>f</sub> when matching betas with T-bills.', 'Applying APT pricing to single stocks.'],
  }),
  types: [
    { key: 'apt.surprise', name: 'Factor surprises', gen: surprise },
    { key: 'apt.premia', name: 'Two-factor premiums and mispricing', gen: premia },
    { key: 'apt.arb', name: 'Arbitrage with different betas', gen: arb },
    { key: 'apt.zero', name: 'Zero-beta portfolio and APT vs TB', gen: zeroBeta },
    { key: 'apt.track', name: 'Tracking portfolio', gen: tracking },
    { key: 'apt.resid', name: 'Residual risk with finite N', gen: residual },
    { key: 'apt.concept', name: 'Concept questions', gen: () => conceptTask(CONCEPTS) },
  ],
};


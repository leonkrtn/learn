/* SML, CML and CAL (lecture 1): positions on the CML, pricing on the SML, where a single stock sits relative to both
   lines, reward-to-risk ratios out of equilibrium, and portfolio betas. */
import { type Concept, type Model, type Task, FR, conceptTask, draw, f, g, grid, mc, mcFixed, num, overview, p, pc, pct, pg, pick } from '../core';

const market = () => ({ rf: grid(0.01, 0.04, 0.005), rM: grid(0.07, 0.12, 0.005), sM: grid(0.14, 0.22, 0.01) });

function cml(): Task {
  const m = market(), SR = (m.rM - m.rf) / m.sM, sT = grid(0.06, 0.3, 0.01), rT = grid(m.rf + 0.01, m.rM + 0.04, 0.005);
  const wT = sT / m.sM, rC = m.rf + SR * sT, wR = (rT - m.rf) / (m.rM - m.rf), sR = wR * m.sM;
  return {
    text: p(`The market portfolio has E(r<sub>M</sub>) = ${pg(m.rM, 1)} and σ<sub>M</sub> = ${pg(m.sM, 0)}; the risk-free rate is ${pg(m.rf, 1)}. The CAPM holds.`) +
      p(`Investor 1 accepts a standard deviation of ${pg(sT, 0)}. Investor 2 wants an expected return of ${pg(rT, 1)}.`),
    parts: [
      num('Slope of the CML', SR, 'x', 4),
      num('Investor 1: weight in the market portfolio', wT, 'x', 3),
      pct('Investor 1: expected return', rC, 2),
      pct('Investor 2: standard deviation of the efficient portfolio', sR, 2),
    ],
    sol: [
      `<b>CML:</b> E(r<sub>C</sub>) = r<sub>f</sub> + ${FR('E(r<sub>M</sub>) − r<sub>f</sub>', 'σ<sub>M</sub>')}σ<sub>C</sub>; slope = ${FR(pc(m.rM - m.rf, 1), pg(m.sM, 0))} = ${f(SR, 4)}, the market’s Sharpe ratio.`,
      `<b>Investor 1:</b> σ<sub>C</sub> = w·σ<sub>M</sub> ⇒ w = ${FR(pg(sT, 0), pg(m.sM, 0))} = ${f(wT, 4)}${wT > 1 ? ' (borrowing)' : ''}; E(r) = ${pg(m.rf, 1)} + ${f(SR, 4)} × ${pg(sT, 0)} = ${pc(rC, 3)}.`,
      `<b>Investor 2:</b> w = ${FR(`${pg(rT, 1)} − ${pg(m.rf, 1)}`, pc(m.rM - m.rf, 1))} = ${f(wR, 4)}, σ = w·σ<sub>M</sub> = ${pc(sR, 3)}.`,
    ],
  };
}

function sml(): Task {
  const m = market(), b = grid(0.4, 1.8, 0.05), fair = m.rf + b * (m.rM - m.rf), fc = fair + pick([-1, 0, 1, 1]) * grid(0.005, 0.03, 0.005);
  const a = fc - fair, state = Math.abs(a) < 1e-9 ? 2 : a > 0 ? 0 : 1;
  const b2 = grid(0.4, 1.8, 0.05), w = grid(0.2, 0.8, 0.1), bP = w * b + (1 - w) * b2;
  return {
    text: p(`r<sub>f</sub> = ${pg(m.rf, 1)}, E(r<sub>M</sub>) = ${pg(m.rM, 1)}. Stock X has β = ${g(b, 2)} and you expect it to return ${pg(fc, 3)}. Stock Y has β = ${g(b2, 2)}. You form a portfolio with ${pg(w, 0)} in X and the rest in Y.`),
    parts: [
      pct('Fair (SML) return of X', fair, 2),
      pct('Alpha of X', a, 2),
      mcFixed('Stock X is …', ['underpriced', 'overpriced', 'correctly priced'], state),
      num('Beta of the portfolio', bP, 'x', 3),
      pct('Fair (SML) return of the portfolio', m.rf + bP * (m.rM - m.rf), 2),
    ],
    sol: [
      `<b>SML:</b> E(r) = r<sub>f</sub> + β[E(r<sub>M</sub>) − r<sub>f</sub>] = ${pg(m.rf, 1)} + ${g(b, 2)} × ${pc(m.rM - m.rf, 1)} = ${pc(fair, 3)}.`,
      `<b>Alpha:</b> ${pg(fc, 3)} − ${pc(fair, 3)} = ${pc(a, 3)}: ${state === 0 ? 'above the SML, so too cheap (underpriced)' : state === 1 ? 'below the SML, so too expensive (overpriced)' : 'on the SML, correctly priced'}.`,
      `<b>Portfolio beta:</b> β<sub>P</sub> = Σw<sub>k</sub>β<sub>k</sub> = ${g(w, 1)} × ${g(b, 2)} + ${g(1 - w, 1)} × ${g(b2, 2)} = ${f(bP, 4)}; the SML holds for portfolios too: ${pg(m.rf, 1)} + ${f(bP, 4)} × ${pc(m.rM - m.rf, 1)} = ${pc(m.rf + bP * (m.rM - m.rf), 3)}.`,
    ],
  };
}

/** A correctly priced stock lies on the SML but below the CML: its idiosyncratic risk is not rewarded. */
function both(): Task {
  const t = draw(() => {
    const m = market(), b = grid(0.5, 1.6, 0.05), si = grid(0.2, 0.6, 0.01);
    const ri = m.rf + b * (m.rM - m.rf), rho = b * m.sM / si, SR = (m.rM - m.rf) / m.sM;
    return { ...m, b, si, ri, rho, SR, rCML: m.rf + SR * si, SRi: (ri - m.rf) / si, se: Math.sqrt(si * si - b * b * m.sM * m.sM) };
  }, t => t.rho < 0.95 && t.rho > 0.2);
  return {
    text: p(`The CAPM holds with r<sub>f</sub> = ${pg(t.rf, 1)}, E(r<sub>M</sub>) = ${pg(t.rM, 1)} and σ<sub>M</sub> = ${pg(t.sM, 0)}. A stock has β = ${g(t.b, 2)} and a standard deviation of ${pg(t.si, 0)}.`),
    parts: [
      pct('Expected return of the stock', t.ri, 2),
      num('Correlation of the stock with the market', t.rho, 'x', 3),
      pct('Expected return of an efficient (CML) portfolio with the same standard deviation', t.rCML, 2),
      num('Slope of the stock’s CAL (its Sharpe ratio)', t.SRi, 'x', 4),
      mc('Where does the stock plot?', 'On the SML, below the CML', ['On both lines', 'Above the SML, on the CML', 'Below both lines']),
    ],
    sol: [
      `<b>SML:</b> E(r) = ${pg(t.rf, 1)} + ${g(t.b, 2)} × ${pc(t.rM - t.rf, 1)} = ${pc(t.ri, 3)} (correctly priced).`,
      `<b>Correlation:</b> β = ρσ<sub>i</sub>/σ<sub>M</sub> ⇒ ρ = ${FR('βσ<sub>M</sub>', 'σ<sub>i</sub>')} = ${FR(`${g(t.b, 2)} × ${g(t.sM, 2)}`, g(t.si, 2))} = ${f(t.rho, 4)}.`,
      `<b>CML at the same risk:</b> ${pg(t.rf, 1)} + ${f(t.SR, 4)} × ${pg(t.si, 0)} = ${pc(t.rCML, 3)}, higher than the stock’s ${pc(t.ri, 3)}.`,
      `<b>CAL slope:</b> ${FR(pc(t.ri - t.rf, 3), pg(t.si, 0))} = ${f(t.SRi, 4)} = ρ × SR<sub>M</sub> = ${f(t.rho, 4)} × ${f(t.SR, 4)}. Only on the CML is ρ = 1.`,
      `The stock carries idiosyncratic risk σ(e) = ${pc(t.se, 2)}, which is not rewarded: it is on the SML (priced by β) but inefficient (below the CML).`,
    ],
  };
}

/** Reward-to-risk E(R_i)/cov(R_i, R_M) out of equilibrium: which stock to buy more of, and the equilibrium return. */
function r2r(): Task {
  const t = draw(() => {
    const ERM = grid(0.05, 0.08, 0.005), sM = grid(0.15, 0.2, 0.01), vM = sM * sM;
    const c1 = grid(0.01, 0.05, 0.0025), c2 = grid(0.01, 0.05, 0.0025), e1 = grid(0.03, 0.12, 0.005), e2 = grid(0.03, 0.12, 0.005);
    return { ERM, sM, vM, c1, c2, e1, e2, k1: e1 / c1, k2: e2 / c2, kM: ERM / vM, eq2: c2 / vM * ERM };
  }, t => Math.abs(t.k1 - t.k2) > 0.3 && t.c1 !== t.c2);
  const more = t.k1 > t.k2 ? 0 : 1;
  return {
    text: p(`Market: E(R<sub>M</sub>) = ${pg(t.ERM, 1)} (excess), σ<sub>M</sub> = ${pg(t.sM, 0)}. Two stocks: A with expected excess return ${pg(t.e1, 1)} and cov(R<sub>A</sub>, R<sub>M</sub>) = ${g(t.c1, 4)}; B with ${pg(t.e2, 1)} and cov(R<sub>B</sub>, R<sub>M</sub>) = ${g(t.c2, 4)}.`),
    parts: [
      num('Reward-to-risk ratio of A, E(R<sub>A</sub>)/cov(R<sub>A</sub>, R<sub>M</sub>)', t.k1, 'x', 3),
      num('Reward-to-risk ratio of the market, E(R<sub>M</sub>)/σ<sub>M</sub>²', t.kM, 'x', 3),
      mcFixed('What do all investors do in a CAPM world?', ['Buy more A, less B', 'Buy more B, less A', 'Nothing'], more),
      pct('Equilibrium expected excess return of B', t.eq2, 2),
    ],
    sol: [
      `<b>Ratios:</b> A: ${FR(g(t.e1, 3), g(t.c1, 4))} = ${f(t.k1, 3)}; B: ${FR(g(t.e2, 3), g(t.c2, 4))} = ${f(t.k2, 3)}; market: ${FR(g(t.ERM, 3), `${g(t.sM, 2)}²`)} = ${f(t.kM, 3)}.`,
      `<b>Disequilibrium:</b> ${more ? 'B' : 'A'} offers more return per unit of contribution to market risk, so everyone shifts towards it (all share the same beliefs). Prices adjust until all ratios equal the market’s.`,
      `<b>Equilibrium for B:</b> E(R<sub>B</sub>) = ${FR('cov(R<sub>B</sub>, R<sub>M</sub>)', 'σ<sub>M</sub>²')}E(R<sub>M</sub>) = β<sub>B</sub>E(R<sub>M</sub>) = ${f(t.c2 / t.vM, 4)} × ${pg(t.ERM, 1)} = ${pc(t.eq2, 3)}: the SML.`,
    ],
  };
}

const CONCEPTS: Concept[] = [
  { q: 'What does the CML show?', a: 'All combinations of the market portfolio and the risk-free asset: the efficient portfolios if the CAPM holds', w: ['Equilibrium returns of all securities against beta', 'The minimum-variance frontier of risky assets', 'Returns of single stocks against their standard deviation'], why: 'The CML lives in (σ, E(r)) space and contains efficient portfolios only.' },
  { q: 'What does the SML show?', a: 'Equilibrium expected returns of all securities and portfolios against beta, efficient or not', w: ['Only efficient portfolios', 'The CAL of a single stock', 'The efficient frontier'], why: 'Every correctly priced asset lies on the SML; alpha is the vertical distance to it.' },
  { q: 'A portfolio with β = 1 has a higher expected return than the market. Which is true?', a: 'It is underpriced (positive alpha)', w: ['It has a higher Sharpe ratio than the market', 'It has a lower Sharpe ratio than the market', 'It is overpriced'], why: 'Its return exceeds the fair SML return for β = 1; its Sharpe ratio depends on its σ, which is not given.' },
  { q: 'Three portfolios have the same β but different σ. On the SML they …', a: 'plot at the same point', w: ['plot at different points', 'cannot be shown', 'lie on the CML'], why: 'Same β, same required return; the extra σ is idiosyncratic and unpriced.' },
  { q: 'The slope of the CAL of a correctly priced asset P equals …', a: 'ρ<sub>PM</sub> × SR<sub>M</sub>', w: ['β<sub>P</sub> × SR<sub>M</sub>', 'SR<sub>M</sub>', 'E(R<sub>M</sub>)/σ<sub>M</sub>²'], why: 'E(r<sub>C</sub>) = r<sub>f</sub> + ρ<sub>PM</sub>(E(R<sub>M</sub>)/σ<sub>M</sub>)σ<sub>C</sub>; ρ = 1 gives the CML.' },
  { q: 'An overpriced stock lies …', a: 'below the SML', w: ['above the SML', 'on the CML', 'above the CML'], why: 'Its expected return is lower than its beta justifies: α < 0.' },
  { q: 'How do the CAPM and the single-index model differ?', a: 'The CAPM is an equilibrium with α = 0; the SIM is a covariance model that allows α ≠ 0', w: ['The CAPM requires uncorrelated residuals', 'The SIM implies all alphas are zero', 'They use different betas'], why: 'The beta is the same; the CAPM holds for any covariance matrix.' },
  { q: 'In a CAPM world, which portfolio has the highest Sharpe ratio?', a: 'The market portfolio', w: ['The minimum-variance portfolio', 'The highest-beta portfolio', 'Any well-diversified portfolio'], why: 'The market is the tangency portfolio, and the CML is the steepest CAL.' },
];

export const SMLCML_MODEL: Model = {
  id: 'smlcml',
  name: 'SML and CML',
  lecture: 'Lecture 1: The CAPM',
  overview: overview({
    idea: 'Two lines, two spaces: the CML prices efficient portfolios by total risk σ; the SML prices every asset by systematic risk β.',
    steps: [
      `<b>CML</b> (σ, E(r)): E(r<sub>C</sub>) = r<sub>f</sub> + ${FR('E(r<sub>M</sub>) − r<sub>f</sub>', 'σ<sub>M</sub>')}σ<sub>C</sub>. Only combinations of M and r<sub>f</sub> lie on it.`,
      '<b>SML</b> (β, E(r)): E(r<sub>i</sub>) = r<sub>f</sub> + β<sub>i</sub>[E(r<sub>M</sub>) − r<sub>f</sub>]. Every correctly priced asset or portfolio lies on it; α = vertical distance.',
      '<b>CAL</b> of any P: slope = SR<sub>P</sub> = ρ<sub>PM</sub>SR<sub>M</sub> if P is correctly priced; ρ = 1 only for the CML.',
      '<b>Equilibrium:</b> E(R<sub>i</sub>)/cov(R<sub>i</sub>, R<sub>M</sub>) is the same for all assets and equals E(R<sub>M</sub>)/σ<sub>M</sub>².',
    ],
    formulas: ['β = cov(R<sub>i</sub>, R<sub>M</sub>)/σ<sub>M</sub>² = ρσ<sub>i</sub>/σ<sub>M</sub>', 'Portfolio: β<sub>P</sub> = Σw<sub>k</sub>β<sub>k</sub>', 'Weight in M for a target σ: w = σ/σ<sub>M</sub>'],
    rule: 'Above the SML = cheap (α > 0), below = expensive. A single stock can be on the SML and still far below the CML.',
    pitfalls: ['Using σ in the SML or β in the CML.', 'Calling an asset inefficient “mispriced”: being below the CML is not mispricing.'],
  }),
  types: [
    { key: 'sc.cml', name: 'Positions on the CML', gen: cml },
    { key: 'sc.sml', name: 'Pricing on the SML', gen: sml },
    { key: 'sc.both', name: 'A stock on the SML, below the CML', gen: both },
    { key: 'sc.r2r', name: 'Reward-to-risk out of equilibrium', gen: r2r },
    { key: 'sc.concept', name: 'Concept questions', gen: () => conceptTask(CONCEPTS) },
  ],
};

/* Calculation questions of the catalogue: multiple choice with five options, as in part I of the exam
   ("Choose the closest number unless it cannot be determined"). Every family draws fresh numbers; the wrong options
   are the results of typical mistakes, and some draws leave out an input so that "It cannot be determined" is right.
   Numbers go through core's formatters, which follow the decimal-comma setting. */
import { FR, draw, f, g, grid, pc, pg, pick, ri, rnd, shuffle } from '../core';

export type CalcQ = {
  family: string;
  lecture: string;
  topic: string;
  /** Question (HTML). */
  q: string;
  opts: string[];
  correct: number;
  /** Worked solution, one step per entry (HTML). */
  why: string[];
};
export type Family = { key: string; lecture: string; name: string; gen: () => CalcQ };
/** A family with the subchapter (catalogue topic) its questions belong to, so starred subchapters bring it along. */
export type TopicFamily = Family & { topic: string };

export const CBD = 'It cannot be determined';
const CLOSEST = 'Choose the closest number unless it cannot be determined.';
const NUDGE = [0.5, 1.5, 0.75, 1.25, 2, 0.6, 1.4, -1];

/**
 * Four numeric options (the answer and three typical mistakes, topped up with scaled answers when the mistakes
 * coincide) in random order, then "It cannot be determined". With `unknown`, the inputs do not pin the answer down:
 * the four numbers are all mistakes and the last option is right.
 */
function numOpts(ans: number, wrong: number[], fmt: (x: number) => string, unknown = false): { opts: string[]; correct: number } {
  const right = fmt(ans);
  if (right === fmt(0)) throw new Error('numOpts: the answer rounds to zero');
  const seen = new Set([right]);
  const ws: string[] = [];
  const add = (x: number) => { const s = fmt(x); if (Number.isFinite(x) && !seen.has(s) && ws.length < (unknown ? 4 : 3)) { seen.add(s); ws.push(s); } };
  wrong.forEach(add);
  for (const k of NUDGE) add(ans * k);
  for (let k = 2; ws.length < (unknown ? 4 : 3) && k < 60; k++) add(ans + k * (Math.abs(ans) || 1));
  if (ws.length < (unknown ? 4 : 3)) throw new Error('numOpts: options collapse for ' + right);
  const nums = shuffle(unknown ? ws : [right, ...ws]);
  return { opts: [...nums, CBD], correct: unknown ? 4 : nums.indexOf(right) };
}
/** Text options: the right one first in `all`, shuffled except the pinned last option. */
function textOpts(all: string[], last?: string): { opts: string[]; correct: number } {
  const s = shuffle(all);
  return { opts: last ? [...s, last] : s, correct: s.indexOf(all[0]) };
}
const tbl = (head: string[], rows: string[][]) =>
  `<div class="tscroll"><table class="tbl"><thead><tr>${head.map((h, i) => `<th${i ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => (i ? `<td class="n">${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const p = (s: string) => `<p>${s}</p>`;
const sub = (a: string, b: string) => `${a}<sub>${b}</sub>`;
const sq = (s: string) => `${s}<sup>2</sup>`;
const sM = sub('σ', 'M'), ERM = 'E(' + sub('R', 'M') + ')', rf = sub('r', 'f');

/* ---------- lecture 1: the CAPM ---------- */

function beta(): CalcQ {
  const { b, sM_, se } = draw(() => ({ b: grid(0.5, 1.8, 0.05), sM_: grid(0.12, 0.22, 0.01), se: grid(0.05, 0.3, 0.01) }), x => x.se < 0.4);
  const v = b * b * sM_ * sM_ + se * se;
  const ans = Math.sqrt((v - se * se) / (sM_ * sM_));
  const o = numOpts(ans, [Math.sqrt(v) / sM_, (v - se * se) / (sM_ * sM_), (Math.sqrt(v) - se) / sM_, Math.sqrt(v - se * se) / sM_ / sM_], x => f(x, 2));
  return {
    family: 'beta', lecture: '1', topic: 'Single-index model', ...o,
    q: p(`A stock has a variance of ${g(v, 4)} and covaries positively with the market. The standard deviation of the market is ${g(sM_, 2)} and the residuals of the stock with respect to the market have a standard deviation of ${g(se, 2)}. What is the market beta of the stock? ${CLOSEST}`),
    why: [`Total variance = systematic + specific: ${sq('β')}${sq(sM)} = ${g(v, 4)} − ${g(se, 2)}<sup>2</sup> = ${f(v - se * se, 4)}.`,
      `β = √(${f(v - se * se, 4)} / ${g(sM_, 2)}<sup>2</sup>) = √${f((v - se * se) / sM_ / sM_, 4)} = ${f(ans, 2)}, positive because the stock covaries positively with the market.`],
  };
}

function capm(): CalcQ {
  const b = grid(0.4, 1.9, 0.05), r = grid(0.01, 0.05, 0.0025), mkt = grid(0.05, 0.12, 0.0025) + r;
  const giveRet = Math.random() < 0.5, rp = mkt - r, ans = r + b * rp;
  const o = numOpts(ans, [r + b * mkt, b * rp, r + rp, b * mkt], x => pc(x, 2));
  return {
    family: 'capm', lecture: '1', topic: 'Implementing and testing the CAPM', ...o,
    q: p(`A stock has a beta of ${g(b, 2)}. The risk-free rate is ${pg(r)} and the ${giveRet ? `expected return of the market is ${pg(mkt)}` : `market risk premium is ${pg(rp)}`}. What is the stock’s expected return (cost of equity) in a CAPM world? ${CLOSEST}`),
    why: [...(giveRet ? [`Market risk premium: ${pg(mkt)} − ${pg(r)} = ${pg(rp)}.`] : []),
      `SML: E(r) = ${rf} + β·${ERM} = ${pg(r)} + ${g(b, 2)} × ${pg(rp)} = ${pc(ans, 2)}.`],
  };
}

function alpha(): CalcQ {
  const b = grid(0.5, 1.8, 0.1), r = grid(0.01, 0.05, 0.005), rp = grid(0.04, 0.09, 0.005);
  const fair = r + b * rp, er = draw(() => fair + grid(-0.03, 0.03, 0.0025), x => Math.abs(x - fair) > 0.002);
  const ans = er - fair, dir = ans > 0 ? 'underpriced' : 'overpriced';
  const o = numOpts(ans, [er - b * rp, er - r - rp, -ans, er - b * (r + rp)], x => pc(x, 2));
  return {
    family: 'alpha', lecture: '1', topic: 'SML, alpha and mispricing', ...o,
    q: p(`A stock has a beta of ${g(b, 2)} and an expected return of ${pg(er)}. The risk-free rate is ${pg(r)} and the market risk premium is ${pg(rp)}. What is the stock’s alpha? ${CLOSEST}`),
    why: [`Fair return on the SML: ${pg(r)} + ${g(b, 2)} × ${pg(rp)} = ${pc(fair, 2)}.`,
      `α = ${pg(er)} − ${pc(fair, 2)} = ${pc(ans, 2)}: the stock lies ${ans > 0 ? 'above' : 'below'} the SML and is ${dir}.`],
  };
}

function riskAversion(): CalcQ {
  const sm = grid(0.12, 0.25, 0.005), r = grid(0.01, 0.04, 0.005), rp = grid(0.04, 0.09, 0.0025), giveRet = Math.random() < 0.5;
  const ans = rp / (sm * sm);
  const o = numOpts(ans, [rp / sm, (rp + r) / (sm * sm), sm * sm / rp, rp / (2 * sm * sm)], x => f(x, 2));
  return {
    family: 'riskav', lecture: '1', topic: 'Market risk premium', ...o,
    q: p(`The market portfolio has ${giveRet ? `an expected return of ${pg(r + rp)} (the risk-free rate is ${pg(r)})` : `a risk premium of ${pg(rp)}`} and a standard deviation of ${pg(sm, 1)}. What average coefficient of risk aversion is consistent with the CAPM? ${CLOSEST}`),
    why: [...(giveRet ? [`${ERM} = ${pg(r + rp)} − ${pg(r)} = ${pg(rp)}.`] : []),
      `In equilibrium ${ERM} = Ā${sq(sM)}, so Ā = ${g(rp, 4)} / ${g(sm, 3)}<sup>2</sup> = ${g(rp, 4)} / ${f(sm * sm, 4)} = ${f(ans, 2)}.`],
  };
}

function wellDiversified(): CalcQ {
  const r = grid(0.02, 0.06, 0.005), rp = grid(0.04, 0.09, 0.005), b = grid(0.4, 1.8, 0.05), sm = grid(0.14, 0.24, 0.01);
  const er = r + b * rp, unknown = Math.random() < 0.2, ans = b * sm;
  const o = numOpts(ans, [er / rp * sm, rp / sm, er / (rp + r) * sm, (er - r) / sm], x => pc(x, 2), unknown);
  return {
    family: 'wdvol', lecture: '1', topic: 'CAL, CML and SML', ...o,
    q: p(`In a CAPM world, a well-diversified portfolio with no specific risk has an expected return of ${pg(er)}. The risk-free rate is ${pg(r)} and the risk premium of the market is ${pg(rp)}.${unknown ? '' : ` The volatility of the market is ${pg(sm)}.`} What is the volatility of the portfolio? ${CLOSEST}`),
    why: unknown
      ? [`β = (${pg(er)} − ${pg(r)}) / ${pg(rp)} = ${f(b, 2)}, and with no specific risk σ = β${sM}.`, `The market’s volatility is not given, so σ cannot be determined.`]
      : [`β = (${pg(er)} − ${pg(r)}) / ${pg(rp)} = ${f(b, 2)}.`, `No specific risk: σ = β${sM} = ${f(b, 2)} × ${pg(sm)} = ${pc(ans, 2)}.`],
  };
}

function cal(): CalcQ {
  const r = grid(0.01, 0.06, 0.01), rp = grid(0.04, 0.09, 0.01), sm = grid(0.15, 0.25, 0.05), rho = grid(0.2, 0.9, 0.1);
  const unknown = Math.random() < 0.3, slope = rho * rp / sm;
  const ex = (k: number, x = 'σ') => `E(${sub('r', 'C')}) = ${pg(r)} + ${g(k, 4)}${sub(x, 'C')}`;
  const right = ex(slope);
  const wrongs = [...new Set([ex(rho), ex(rp / sm), ex(rho * rp), ex(rho, 'β'), ex(rho * rp / (sm * sm)), ex(2 * slope)].filter(s => s !== right))];
  const o = unknown ? { opts: [...shuffle(wrongs).slice(0, 4), CBD], correct: 4 } : textOpts([right, ...shuffle(wrongs).slice(0, 3)], CBD);
  return {
    family: 'cal', lecture: '1', topic: 'CAL, CML and SML', ...o,
    q: p(`The stock market has a risk premium of ${pg(rp)}${unknown ? '' : ` and a volatility of ${pg(sm)}`}, and the risk-free rate is ${pg(r)}. A stock has a correlation with the market of ${g(rho, 1)}. In a CAPM world, what is the expression of the CAL spanned by the stock?`),
    why: [`In a CAPM world the CAL of any stock has slope ρ × Sharpe ratio of the market: E(${sub('r', 'C')}) = ${rf} + ρ·(${ERM}/${sM})·${sub('σ', 'C')}.`,
      unknown ? `The market’s volatility (or Sharpe ratio) is not given, so the slope cannot be determined.`
        : `Slope = ${g(rho, 1)} × ${pg(rp)} / ${pg(sm)} = ${g(slope, 4)}, so ${right}.`],
  };
}

function rewardCov(): CalcQ {
  const names = shuffle([['BMW', 'MUV2'], ['AAPL', 'TSLA'], ['EDP', 'GALP'], ['SAP', 'SIE'], ['KO', 'PEP']])[0];
  const sm = grid(0.15, 0.25, 0.01);
  const s = draw(() => [0, 1].map(() => ({ rp: grid(0.04, 0.12, 0.01), vol: grid(0.1, 0.4, 0.02), rho: grid(0.2, 0.9, 0.1) })),
    ([a, b]) => { const ra = a.rp / (a.rho * a.vol * sm), rb = b.rp / (b.rho * b.vol * sm); return Math.abs(ra / rb - 1) > 0.15; });
  const ratio = s.map(x => x.rp / (x.rho * x.vol * sm));
  const hi = ratio[0] > ratio[1] ? 0 : 1, lo = 1 - hi;
  const [H, L] = [names[hi], names[lo]];
  const o = textOpts([`All investors will invest more in ${H} and less in ${L}.`, `Some investors will invest more in ${H} and less in ${L}.`,
    `Some investors will invest more in ${L} and less in ${H}.`, `All investors will invest more in ${L} and less in ${H}.`], 'None of the above.');
  return {
    family: 'rewardcov', lecture: '1', topic: 'CAPM assumptions and equilibrium', ...o,
    q: p(`In a CAPM world, the risk premiums of ${names[0]} and ${names[1]} are ${pg(s[0].rp)} and ${pg(s[1].rp)}, respectively. Their volatilities are ${pg(s[0].vol)} and ${pg(s[1].vol)}, and their correlations with the market are ${g(s[0].rho, 1)} and ${g(s[1].rho, 1)}. The volatility of the market is ${pg(sm)}. What should happen?`),
    why: [`Reward-to-risk = risk premium / cov(R<sub>i</sub>, R<sub>M</sub>), with cov = ρσ<sub>i</sub>${sM}.`,
      ...s.map((x, i) => `${names[i]}: ${pg(x.rp)} / (${g(x.rho, 1)} × ${pg(x.vol)} × ${pg(sm)}) = ${g(x.rp, 2)} / ${f(x.rho * x.vol * sm, 4)} = ${f(ratio[i], 2)}.`),
      `${H} offers more return per unit of market risk. All investors share the same beliefs, so all of them shift towards ${H} until the ratios are equal.`],
  };
}

function siCov(): CalcQ {
  const b1 = grid(0.5, 1.6, 0.1), b2 = grid(0.5, 1.6, 0.1), sm = grid(0.15, 0.25, 0.01);
  const ans = b1 * b2 * sm * sm;
  const o = numOpts(ans, [b1 * b2 * sm, (b1 + b2) * sm * sm, b1 * b2, b1 * b2 * sm * sm * 2], x => f(x, 4));
  return {
    family: 'sicov', lecture: '1', topic: 'Single-index model', ...o,
    q: p(`In the single-index model, stock A has a beta of ${g(b1, 2)} and stock B a beta of ${g(b2, 2)}. The standard deviation of the market is ${g(sm, 2)}. What is the covariance between the two stocks? ${CLOSEST}`),
    why: [`Residuals are uncorrelated, so only the market term is shared: cov(R<sub>A</sub>, R<sub>B</sub>) = β<sub>A</sub>β<sub>B</sub>${sq(sM)}.`,
      `= ${g(b1, 2)} × ${g(b2, 2)} × ${g(sm, 2)}<sup>2</sup> = ${f(ans, 4)}.`],
  };
}

/* ---------- lecture 2: APT and EMH ---------- */

function apt2(): CalcQ {
  const r = grid(0.01, 0.05, 0.005), b1 = grid(0.4, 1.6, 0.1), b2 = grid(-0.8, 1, 0.1), rp1 = grid(0.02, 0.07, 0.005), rp2 = grid(0.005, 0.04, 0.005);
  const ans = r + b1 * rp1 + b2 * rp2;
  const o = numOpts(ans, [b1 * rp1 + b2 * rp2, r + b1 * rp1 - b2 * rp2, r + rp1 + rp2, r + b1 * rp1 + Math.abs(b2) * rp2 + 0.0], x => pc(x, 2));
  return {
    family: 'apt2', lecture: '2', topic: 'Multifactor models and factor investing', ...o,
    q: p(`In a two-factor APT world, the risk premium for GDP risk is ${pg(rp1)} and that for interest-rate risk is ${pg(rp2)}. A well-diversified portfolio has a GDP beta of ${g(b1, 2)} and an interest-rate beta of ${g(b2, 2)}. The risk-free rate is ${pg(r)}. What is the portfolio’s expected return? ${CLOSEST}`),
    why: [`Two-factor SML: E(r) = ${rf} + β<sub>GDP</sub>RP<sub>GDP</sub> + β<sub>IR</sub>RP<sub>IR</sub>.`,
      `= ${pg(r)} + ${g(b1, 2)} × ${pg(rp1)} + (${g(b2, 2)}) × ${pg(rp2)} = ${pc(ans, 2)}.`],
  };
}

function aptCond(): CalcQ {
  const er = grid(0.06, 0.16, 0.005), bg = grid(0.5, 2, 0.1), bi = grid(-1, -0.1, 0.1);
  const eg = grid(0.01, 0.05, 0.005), ei = grid(0.02, 0.07, 0.005);
  const { ag, ai } = draw(() => ({ ag: eg + grid(-0.02, 0.02, 0.005), ai: ei + grid(-0.02, 0.02, 0.005) }), x => x.ag !== eg && x.ai !== ei);
  const ans = er + bg * (ag - eg) + bi * (ai - ei);
  const o = numOpts(ans, [er + bg * ag + bi * ai, er + bg * (ag - eg) - bi * (ai - ei), er, er + bg * (ag - eg)], x => pc(x, 2));
  return {
    family: 'aptcond', lecture: '2', topic: 'Factor models', ...o,
    q: p(`A stock has an expected return of ${pg(er)}. Its factor loadings are ${g(bg, 2)} on GDP growth and ${g(bi, 2)} on the interest rate. Expected GDP growth is ${pg(eg)} and the expected interest rate is ${pg(ei)}; the realised values are ${pg(ag)} and ${pg(ai)}. What is the stock’s expected return conditional on these realisations? ${CLOSEST}`),
    why: [`Factors enter as surprises: GDP = ${pg(ag)} − ${pg(eg)} = ${pc(ag - eg, 2)}, IR = ${pg(ai)} − ${pg(ei)} = ${pc(ai - ei, 2)}.`,
      `E(r | GDP, IR) = ${pg(er)} + ${g(bg, 2)} × ${pc(ag - eg, 2)} + (${g(bi, 2)}) × ${pc(ai - ei, 2)} = ${pc(ans, 2)}.`],
  };
}

function arbitrage(): CalcQ {
  const r = grid(0.01, 0.05, 0.005), bA = grid(0.8, 1.6, 0.1), bC = draw(() => grid(0.3, 1.2, 0.1), x => x < bA - 0.15);
  const eA = r + bA * grid(0.04, 0.08, 0.005), w = bC / bA, eD = w * eA + (1 - w) * r;
  const eC = draw(() => eD + grid(-0.02, 0.02, 0.0025), x => Math.abs(x - eD) > 0.002);
  const ans = Math.abs(eD - eC), cheap = eD > eC ? 'buy D (A mixed with T-bills) and short C' : 'short D (A mixed with T-bills) and buy C';
  const o = numOpts(ans, [Math.abs(eA - eC), Math.abs(w * eA - eC), Math.abs(eA * bC - eC), Math.abs(eD - eC) * bA], x => pc(x, 2));
  return {
    family: 'arb', lecture: '2', topic: 'Arbitrage and the APT SML', ...o,
    q: p(`In a one-factor world, well-diversified portfolio A has a beta of ${g(bA, 2)} and an expected return of ${pg(eA)}; well-diversified portfolio C has a beta of ${g(bC, 2)} and an expected return of ${pg(eC)}. The risk-free rate is ${pg(r)}. Using A and T-bills to replicate C’s beta, what riskless profit per dollar of the long-short position can be earned? ${CLOSEST}`),
    why: [`Portfolio D = w·A + (1 − w)·T-bills with β = ${g(bC, 2)}: w = ${g(bC, 2)} / ${g(bA, 2)} = ${f(w, 4)}.`,
      `E(${sub('r', 'D')}) = ${f(w, 4)} × ${pg(eA)} + ${f(1 - w, 4)} × ${pg(r)} = ${pc(eD, 2)}.`,
      `D and C have the same beta, so ${cheap}: a riskless ${pc(eD, 2)} − ${pg(eC)} = ${pc(eD - eC, 2)} per dollar (in absolute value ${pc(ans, 2)}).`],
  };
}

function tbSharpe(): CalcQ {
  const erm = grid(0.04, 0.09, 0.005), sm = grid(0.14, 0.24, 0.01), a = grid(0.005, 0.04, 0.0025), se = grid(0.02, 0.12, 0.005), bA = grid(0.4, 1.6, 0.1);
  const srm = erm / sm, ir = a / se, ans = Math.sqrt(srm * srm + ir * ir);
  const o = numOpts(ans, [srm + ir, ir, srm, Math.sqrt(srm * srm + a * a / (se * se) / bA)], x => f(x, 3));
  return {
    family: 'tbsr', lecture: '2', topic: 'APT, CAPM and Treynor-Black', ...o,
    q: p(`The market has a risk premium of ${pg(erm)} and a volatility of ${pg(sm)}. An active portfolio A has an alpha of ${pg(a)}, a residual standard deviation of ${pg(se)} and a beta of ${g(bA, 2)}. What is the maximum Sharpe ratio attainable by combining A optimally with the market (Treynor-Black)? ${CLOSEST}`),
    why: [`SR<sub>M</sub> = ${pg(erm)} / ${pg(sm)} = ${f(srm, 4)}; IR<sub>A</sub> = ${pg(a)} / ${pg(se)} = ${f(ir, 4)}.`,
      `SR<sub>P</sub> = √(${f(srm, 4)}<sup>2</sup> + ${f(ir, 4)}<sup>2</sup>) = ${f(ans, 3)}; beta does not enter.`],
  };
}

function diversify(): CalcQ {
  const n = pick([25, 50, 60, 100, 200, 400, 1000]), se = grid(0.3, 1, 0.05);
  const ans = se / Math.sqrt(n);
  const o = numOpts(ans, [se / n, se * se / n, se, se / Math.sqrt(n / 2)], x => pc(x, 2));
  return {
    family: 'divers', lecture: '2', topic: 'Well-diversified portfolios', ...o,
    q: p(`An equally weighted portfolio holds ${n} stocks whose residuals are uncorrelated, each with a residual standard deviation of ${pg(se, 0)}. What is the residual standard deviation of the portfolio? ${CLOSEST}`),
    why: [`${sq('σ')}(e<sub>P</sub>) = Σ(1/n)<sup>2</sup>${sq('σ')}(e) = ${sq('σ')}(e)/n = ${f(se * se, 4)} / ${n} = ${f(se * se / n, 6)}.`,
      `σ(e<sub>P</sub>) = ${pg(se, 0)} / √${n} = ${pc(ans, 2)}.`],
  };
}

/* ---------- lecture 3: performance evaluation ---------- */

function measures(): CalcQ {
  const { r, rP, sP, bP, rM, sMk } = draw(() => ({
    r: grid(0.01, 0.04, 0.005), rP: grid(0.06, 0.16, 0.005), sP: grid(0.12, 0.35, 0.01), bP: grid(0.6, 1.6, 0.1), rM: grid(0.06, 0.13, 0.005), sMk: grid(0.15, 0.3, 0.01),
  }), x => x.rP > x.r + 0.01 && x.rM > x.r + 0.02 && Math.abs(x.rP - (x.r + x.bP * (x.rM - x.r))) > 0.002);
  const T = (rP - r) / bP, S = (rP - r) / sP, M2 = (S - (rM - r) / sMk) * sMk, J = rP - (r + bP * (rM - r));
  const ask = pick(['T', 'S', 'M2', 'J'] as const);
  const cand: Record<string, string> = { T: pc(T, 2), Tx: f(T * 100, 2), S: f(S, 3), M2: pc(M2, 2), J: pc(J, 2) };
  const right = { T: cand.T, S: cand.S, M2: cand.M2, J: cand.J }[ask];
  const pool = [...new Set(Object.values(cand))].filter(x => x !== right);
  const val = { T, S, M2, J }[ask];
  for (const k of [1.5, 0.5, -1, 2, 0.75]) {
    const x = ask === 'S' ? f(val * k, 3) : pc(val * k, 2);
    if (pool.length < 4 && x !== right && !pool.includes(x)) pool.push(x);
  }
  if (pool.length < 4) throw new Error('measures: options collapse');
  const opts = shuffle([right, ...shuffle(pool).slice(0, 4)]);
  const name = { T: 'Treynor ratio', S: 'Sharpe ratio', M2: 'M<sup>2</sup> measure', J: 'Jensen’s alpha' }[ask];
  return {
    family: 'measures', lecture: '3', topic: 'Risk-adjusted performance measures', opts, correct: opts.indexOf(right),
    q: p('Consider the following information about a managed portfolio P and the market:') +
      tbl(['', 'Average return', 'Standard deviation', 'Beta'], [['P', pg(rP), pg(sP), g(bP, 2)], ['Market', pg(rM), pg(sMk), '1']]) +
      p(`Assume a risk-free rate of ${pg(r)}. What is the ${name} of portfolio P? Choose the closest number.`),
    why: {
      T: [`Treynor = (${sub('r', 'P')} − ${rf}) / β<sub>P</sub> = (${pg(rP)} − ${pg(r)}) / ${g(bP, 2)} = ${pc(T, 2)}: excess return per unit of beta, in percent.`],
      S: [`Sharpe = (${sub('r', 'P')} − ${rf}) / σ<sub>P</sub> = ${pc(rP - r, 2)} / ${pg(sP)} = ${f(S, 3)}: a pure number.`],
      M2: [`P* mixes P with T-bills to get the market’s volatility: ${sub('w', 'P')} = ${pg(sMk)} / ${pg(sP)} = ${f(sMk / sP, 4)}.`,
        `E(${sub('r', 'P*')}) = ${f(sMk / sP, 4)} × ${pg(rP)} + ${f(1 - sMk / sP, 4)} × ${pg(r)} = ${pc(rM + M2, 2)}.`,
        `M<sup>2</sup> = ${pc(rM + M2, 2)} − ${pg(rM)} = ${pc(M2, 2)}.`],
      J: [`CAPM return for β = ${g(bP, 2)}: ${pg(r)} + ${g(bP, 2)} × (${pg(rM)} − ${pg(r)}) = ${pc(r + bP * (rM - r), 2)}.`,
        `α = ${pg(rP)} − ${pc(r + bP * (rM - r), 2)} = ${pc(J, 2)}.`],
    }[ask],
  };
}

function residual(): CalcQ {
  const b = grid(0.5, 2, 0.1), sm = grid(0.12, 0.24, 0.01), se = grid(0.04, 0.3, 0.01);
  const s = Math.sqrt(b * b * sm * sm + se * se), ask = pick(['se', 'ir'] as const), a = grid(0.01, 0.05, 0.005);
  const ans = ask === 'se' ? se : a / se;
  const o = ask === 'se'
    ? numOpts(ans, [s - b * sm, Math.sqrt(s * s - b * sm * sm), s * s - b * b * sm * sm, Math.sqrt(s * s - sm * sm)], x => f(x, 4))
    : numOpts(ans, [a / s, a / b, a / (s - b * sm), a / (se * se)], x => f(x, 3));
  return {
    family: 'resid', lecture: '3', topic: 'Hedge funds and the information ratio', ...o,
    q: p(`The volatility of the market is ${pg(sm)}. The market regression of an active portfolio gives an alpha of ${pg(a)} and a beta of ${g(b, 2)}; the standard deviation of the portfolio is ${pc(s, 2)}. What is ${ask === 'se' ? 'the standard deviation of the residuals of the portfolio' : 'the information ratio of the portfolio'}? ${CLOSEST}`),
    why: [`${sq('σ')}(e) = ${sq('σ')} − ${sq('β')}${sq(sM)} = ${f(s, 4)}<sup>2</sup> − ${g(b, 2)}<sup>2</sup> × ${g(sm, 2)}<sup>2</sup> = ${f(se * se, 4)}, so σ(e) = ${f(se, 4)}.`,
      ...(ask === 'ir' ? [`IR = α / σ(e) = ${g(a, 3)} / ${f(se, 4)} = ${f(ans, 3)}.`] : [])],
  };
}

function hfWeight(): CalcQ {
  const { erm, sm, a, b, se } = draw(() => ({ erm: grid(0.04, 0.09, 0.005), sm: grid(0.14, 0.24, 0.01), a: grid(0.01, 0.05, 0.005), b: grid(0.5, 2, 0.1), se: grid(0.08, 0.3, 0.01) }),
    x => { const w0 = (x.a / x.se ** 2) / (x.erm / x.sm ** 2); return 1 + (1 - x.b) * w0 > 0.2; });
  const w0 = (a / (se * se)) / (erm / (sm * sm)), ans = w0 / (1 + (1 - b) * w0), s = Math.sqrt(b * b * sm * sm + se * se);
  const o = numOpts(ans, [w0, (a / (s * s)) / (erm / (sm * sm)), 1 - ans, w0 / (1 + b * w0)], x => f(x, 4));
  return {
    family: 'hfw', lecture: '3', topic: 'Hedge funds and the information ratio', ...o,
    q: p(`The market risk premium is ${pg(erm)} and its volatility ${pg(sm)}. The regression of an active fund on the market gives an alpha of ${pg(a)} and a beta of ${g(b, 2)}; the fund’s total standard deviation is ${pc(s, 2)}. How much weight should a mean-variance investor put in the fund, combining it with the market (Treynor-Black)? ${CLOSEST}`),
    why: [`${sq('σ')}(e) = ${f(s, 4)}<sup>2</sup> − ${g(b, 2)}<sup>2</sup> × ${g(sm, 2)}<sup>2</sup> = ${f(se * se, 4)}.`,
      `w<sup>0</sup> = (α/${sq('σ')}(e)) / (${ERM}/${sq(sM)}) = (${g(a, 3)}/${f(se * se, 4)}) / (${g(erm, 3)}/${f(sm * sm, 4)}) = ${f(w0, 4)}.`,
      `w* = w<sup>0</sup> / [1 + (1 − β)w<sup>0</sup>] = ${f(w0, 4)} / [1 + (${f(1 - b, 2)}) × ${f(w0, 4)}] = ${f(ans, 4)}.`],
  };
}

function tStat(): CalcQ {
  const lvl = pick([[1.96, '95% confidence (5% significance)'], [1.645, '90% confidence (10% significance)']] as const);
  const { a, se } = draw(() => ({ a: grid(0.001, 0.008, 0.0005), se: grid(0.01, 0.06, 0.0025) }), x => { const n = (lvl[0] * x.se / x.a) ** 2; return n > 6 && n < 1200; });
  const months = (lvl[0] * se / a) ** 2, ans = months / 12;
  const other = lvl[0] === 1.96 ? 1.645 : 1.96;
  const o = numOpts(ans, [months, lvl[0] * se / a / 12, (other * se / a) ** 2 / 12, (lvl[0] * a / se) ** 2], x => f(x, 1) + ' years');
  const good = Math.random() < 0.5;
  return {
    family: 'tstat', lecture: '3', topic: 'Realised versus expected returns', ...o,
    q: p(`A portfolio manager produces ${good ? 'an alpha' : 'a negative alpha'} of ${pg(a, 2)} per month with a residual standard deviation of ${pg(se, 2)} per month. Suppose the regression always picks these true values. How long would it take to reject the null hypothesis of no ${good ? 'skill' : 'skill or incompetence'} in a two-tailed test at ${lvl[1]}? ${CLOSEST}`),
    why: [`t(α̂) = (α/${sub('σ', 'e')})·√N must exceed ${lvl[0]}: N > (${lvl[0]} × ${pg(se, 2)} / ${pg(a, 2)})<sup>2</sup> = ${f(lvl[0] * se / a, 3)}<sup>2</sup> = ${f(months, 1)} months.`,
      `${f(months, 1)} / 12 = ${f(ans, 1)} years.`],
  };
}

function twrDwr(): CalcQ {
  const p0 = ri(40, 120), d = ri(1, 5);
  const P1 = Math.round(p0 * rnd(0.85, 1.25)), P2 = Math.round(P1 * rnd(0.85, 1.25));
  const r1 = (P1 - p0 + d) / p0, r2 = (P2 - P1 + d) / P1, twr = Math.sqrt((1 + r1) * (1 + r2)) - 1;
  // Dollar-weighted: −p0 at 0, −P1 + d at 1, 2(P2 + d) at 2.
  const npv = (x: number) => -p0 + (d - P1) / (1 + x) + 2 * (P2 + d) / (1 + x) ** 2;
  let lo = -0.9, hi = 2; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (npv(m) > 0) lo = m; else hi = m; }
  const dwr = (lo + hi) / 2, ask = pick(['twr', 'dwr'] as const), ans = ask === 'twr' ? twr : dwr;
  const o = numOpts(ans, [ask === 'twr' ? dwr : twr, (r1 + r2) / 2, r1, r2], x => pc(x, 2));
  return {
    family: 'twr', lecture: '3', topic: 'Time- and dollar-weighted returns', ...o,
    q: p(`You buy one share for ${p0}. After one year it pays a dividend of ${d} and you buy a second share for ${P1}. After two years each share pays a dividend of ${d} and you sell both for ${P2} each. What is the ${ask === 'twr' ? 'time-weighted (geometric average) return' : 'dollar-weighted return (IRR)'}? ${CLOSEST}`),
    why: ask === 'twr'
      ? [`r<sub>1</sub> = (${P1} − ${p0} + ${d}) / ${p0} = ${pc(r1, 2)}; r<sub>2</sub> = (${P2} − ${P1} + ${d}) / ${P1} = ${pc(r2, 2)}.`,
        `r<sub>G</sub> = [(1 + ${f(r1, 4)})(1 + ${f(r2, 4)})]<sup>1/2</sup> − 1 = ${pc(twr, 2)}.`]
      : [`Cash flows: −${p0} at 0, ${d} − ${P1} = ${d - P1} at 1, 2 × (${P2} + ${d}) = ${2 * (P2 + d)} at 2.`,
        `Solve 0 = −${p0} + ${FR(String(d - P1), '1 + r')} + ${FR(String(2 * (P2 + d)), '(1 + r)<sup>2</sup>')}: r = ${pc(dwr, 2)}.`],
  };
}

function attribution(): CalcQ {
  const cls = ['Equity', 'Bonds', 'Cash'];
  const wB = pick([[0.5, 0.3, 0.2], [0.6, 0.3, 0.1], [0.7, 0.2, 0.1], [0.4, 0.4, 0.2]]);
  const wP = draw(() => { const a = grid(0.1, 0.8, 0.1), b = grid(0.1, 0.6, 0.1); return [a, b, Number((1 - a - b).toFixed(10))]; }, w => w[2] >= 0.05 && w.some((x, i) => Math.abs(x - wB[i]) > 0.05));
  const rB = [grid(-0.12, 0.15, 0.01), grid(-0.02, 0.06, 0.005), grid(0.005, 0.03, 0.005)];
  const rP = rB.map(x => x + grid(-0.03, 0.03, 0.005));
  const alloc = wP.reduce((s, w, i) => s + (w - wB[i]) * rB[i], 0), sel = wP.reduce((s, w, i) => s + w * (rP[i] - rB[i]), 0);
  const ask = pick(['alloc', 'sel'] as const), ans = ask === 'alloc' ? alloc : sel;
  const wrongs = ask === 'alloc'
    ? [sel, alloc + sel, wP.reduce((s, w, i) => s + (w - wB[i]) * rP[i], 0), -alloc]
    : [alloc, alloc + sel, wB.reduce((s, w, i) => s + w * (rP[i] - rB[i]), 0), -sel];
  const o = numOpts(ans, wrongs, x => pc(x, 2));
  return {
    family: 'attrib', lecture: '3', topic: 'Performance attribution', ...o,
    q: p('Consider the following information about an actively managed portfolio P and its bogey portfolio:') +
      tbl(['', 'Weights of the bogey', 'Benchmark index returns', 'Weights of P', 'Returns of P in each asset class'], cls.map((c, i) => [c, g(wB[i], 2), pg(rB[i], 1), g(wP[i], 2), pg(rP[i], 1)])) +
      p(`What is the contribution of ${ask === 'alloc' ? 'asset allocation' : 'security selection'} to the performance of the portfolio? ${CLOSEST}`),
    why: ask === 'alloc'
      ? [`Asset allocation = Σ (w<sub>P</sub> − w<sub>B</sub>)·r<sub>B</sub>.`, cls.map((c, i) => `${c}: (${g(wP[i], 2)} − ${g(wB[i], 2)}) × ${pg(rB[i], 1)} = ${pc((wP[i] - wB[i]) * rB[i], 2)}`).join('; ') + '.', `Sum: ${pc(alloc, 2)}.`]
      : [`Security selection = Σ w<sub>P</sub>·(r<sub>P</sub> − r<sub>B</sub>).`, cls.map((c, i) => `${c}: ${g(wP[i], 2)} × (${pg(rP[i], 1)} − ${pg(rB[i], 1)}) = ${pc(wP[i] * (rP[i] - rB[i]), 2)}`).join('; ') + '.', `Sum: ${pc(sel, 2)}.`],
  };
}

/* ---------- lecture 4: active portfolio management ---------- */

function tbStocks(): CalcQ {
  const s = draw(() => [0, 1].map(() => ({ a: grid(-0.03, 0.04, 0.005), se: grid(0.04, 0.2, 0.01) })),
    ([x, y]) => x.a !== 0 && y.a !== 0 && Math.abs(x.a / x.se ** 2 + y.a / y.se ** 2) > 0.3);
  const w0 = s.map(x => x.a / (x.se * x.se)), sum = w0[0] + w0[1], w = w0.map(x => x / sum);
  const pair = (a: number, b: number) => `${pc(a, 1)} and ${pc(b, 1)}`;
  const s1 = s.map(x => x.a / x.se), sum1 = s1[0] + s1[1];
  const cands = [pair(w[1], w[0]), pair(s1[0] / sum1, s1[1] / sum1), pair(w0[0] / 100, w0[1] / 100), pair(-w[0], -w[1]), pair(Math.abs(w[0]) / (Math.abs(w[0]) + Math.abs(w[1])), Math.abs(w[1]) / (Math.abs(w[0]) + Math.abs(w[1]))),
    pair(1.5 * w[0], 1 - 1.5 * w[0]), pair(0.5 * w[0], 1 - 0.5 * w[0])];
  const right = pair(w[0], w[1]);
  const wrong = [...new Set(cands.filter(c => c !== right && !c.includes('–')))].slice(0, 3);
  if (wrong.length < 3) throw new Error('tbw: options collapse');
  const o = textOpts([right, ...wrong], 'None of the above');
  return {
    family: 'tbw', lecture: '4', topic: 'Treynor-Black: assumptions and steps', ...o,
    q: p('You performed security analysis on two stocks and arrived at the following estimates:') +
      tbl(['', 'Stock A', 'Stock B'], [['Alpha', pg(s[0].a, 1), pg(s[1].a, 1)], ['Standard deviation of residuals', pg(s[0].se), pg(s[1].se)]]) +
      p('Using the Treynor-Black model, what are the weights of stocks A and B in the active portfolio?'),
    why: [`w<sup>0</sup> = α/${sq('σ')}(e): A: ${g(s[0].a, 3)} / ${f(s[0].se ** 2, 4)} = ${f(w0[0], 4)}; B: ${g(s[1].a, 3)} / ${f(s[1].se ** 2, 4)} = ${f(w0[1], 4)}.`,
      `Scale to add up to one (sum ${f(sum, 4)}): A ${pc(w[0], 1)}, B ${pc(w[1], 1)}.`],
  };
}

function tbActive(): CalcQ {
  const { a, b, se, erm, sm } = draw(() => ({ a: grid(0.005, 0.04, 0.005), b: grid(0.5, 1.6, 0.1), se: grid(0.04, 0.2, 0.01), erm: grid(0.04, 0.09, 0.005), sm: grid(0.12, 0.24, 0.01) }),
    x => { const w0 = (x.a / x.se ** 2) / (x.erm / x.sm ** 2); return 1 + (1 - x.b) * w0 > 0.2 && w0 < 40; });
  const w0 = (a / (se * se)) / (erm / (sm * sm)), ans = w0 / (1 + (1 - b) * w0);
  const o = numOpts(ans, [w0, w0 / (1 + b * w0), 1 - ans, (a / se) / (erm / sm)], x => pc(x, 2));
  return {
    family: 'tba', lecture: '4', topic: 'Treynor-Black: assumptions and steps', ...o,
    q: p(`An active portfolio has an alpha of ${pg(a)}, a beta of ${g(b, 2)} and a residual standard deviation of ${pg(se)}. The market risk premium is ${pg(erm)} and its standard deviation ${pg(sm)}. What is the optimal weight of the active portfolio in the optimal risky portfolio (Treynor-Black)? ${CLOSEST}`),
    why: [`w<sup>0</sup> = (${g(a, 3)} / ${g(se, 2)}<sup>2</sup>) / (${g(erm, 3)} / ${g(sm, 2)}<sup>2</sup>) = ${f(a / se ** 2, 4)} / ${f(erm / sm ** 2, 4)} = ${f(w0, 4)}.`,
      `w* = ${f(w0, 4)} / [1 + (1 − ${g(b, 2)}) × ${f(w0, 4)}] = ${pc(ans, 2)}.`],
  };
}

function benchRisk(): CalcQ {
  const w = grid(0.1, 1, 0.05), b = grid(0.6, 1.5, 0.1), se = grid(0.03, 0.2, 0.01), sm = grid(0.12, 0.24, 0.01);
  const ans = w * Math.sqrt((1 - b) ** 2 * sm * sm + se * se);
  const o = numOpts(ans, [w * se, Math.sqrt((1 - b) ** 2 * sm * sm + se * se), w * Math.sqrt(b * b * sm * sm + se * se), w * w * ((1 - b) ** 2 * sm * sm + se * se)], x => pc(x, 2));
  return {
    family: 'te', lecture: '4', topic: 'Treynor-Black: problems and fixes', ...o,
    q: p(`A portfolio puts a weight of ${g(w, 2)} in an active portfolio with a beta of ${g(b, 2)} and a residual standard deviation of ${pg(se)}, and the rest in the market, whose volatility is ${pg(sm)}. What is the benchmark risk (standard deviation of the tracking error)? ${CLOSEST}`),
    why: [`σ(TE) = w<sub>A</sub>·√[(1 − β<sub>A</sub>)<sup>2</sup>${sq(sM)} + ${sq('σ')}(e<sub>A</sub>)].`,
      `= ${g(w, 2)} × √[(${f(1 - b, 2)})<sup>2</sup> × ${g(sm, 2)}<sup>2</sup> + ${g(se, 2)}<sup>2</sup>] = ${g(w, 2)} × √${f((1 - b) ** 2 * sm * sm + se * se, 5)} = ${pc(ans, 2)}.`],
  };
}

function fee(): CalcQ {
  const A = pick([2, 2.5, 3, 4, 5]), n = pick([20, 50, 100, 200, 500]), ir = grid(0.02, 0.15, 0.01);
  const ans = n * ir * ir / (2 * A);
  const o = numOpts(ans, [n * ir / (2 * A), n * ir * ir / A, ir * ir / (2 * A), n * ir * ir * A / 2], x => pc(x, 2));
  return {
    family: 'fee', lecture: '4', topic: 'The value of active management', ...o,
    q: p(`An active manager covers ${n} stocks, each with an information ratio of ${g(ir, 2)}. A mean-variance investor has a risk aversion coefficient of ${g(A, 1)}. According to Kane, Marcus and Trippi, what is the maximum fee the investor would pay for active management? ${CLOSEST}`),
    why: [`f = Σ IR<sub>i</sub><sup>2</sup> / (2A) = ${n} × ${g(ir, 2)}<sup>2</sup> / (2 × ${g(A, 1)}) = ${f(n * ir * ir, 4)} / ${g(2 * A, 1)} = ${pc(ans, 2)}.`],
  };
}

function blPrior(): CalcQ {
  const wS = grid(0.4, 0.8, 0.05), wB = 1 - wS, sS = grid(0.12, 0.22, 0.01), sB = grid(0.03, 0.08, 0.005), rho = grid(-0.2, 0.5, 0.1), A = pick([2, 2.5, 3, 3.5, 4]);
  const v = wS * wS * sS * sS + wB * wB * sB * sB + 2 * wS * wB * rho * sS * sB, ans = A * v;
  const o = numOpts(ans, [A * Math.sqrt(v), A * (wS * sS + wB * sB) ** 2, v, A * (wS * wS * sS * sS + wB * wB * sB * sB)], x => pc(x, 2));
  return {
    family: 'blprior', lecture: '4', topic: 'Black-Litterman: model', ...o,
    q: p(`The market consists of stocks (weight ${g(wS, 2)}, volatility ${pg(sS)}) and bonds (weight ${g(Number(wB.toFixed(2)), 2)}, volatility ${pg(sB, 1)}), with a correlation of ${g(rho, 1)}. With a standard risk aversion of ${g(A, 1)}, what market risk premium does the Black-Litterman baseline imply? ${CLOSEST}`),
    why: [`${sq(sM)} = w′Σw = ${g(wS, 2)}<sup>2</sup>·${g(sS, 2)}<sup>2</sup> + ${g(wB, 2)}<sup>2</sup>·${g(sB, 3)}<sup>2</sup> + 2·${g(wS, 2)}·${g(wB, 2)}·${g(rho, 1)}·${g(sS, 2)}·${g(sB, 3)} = ${f(v, 5)}.`,
      `${ERM} = Ā${sq(sM)} = ${g(A, 1)} × ${f(v, 5)} = ${pc(ans, 2)}.`],
  };
}

/* ---------- lecture 6: hedge funds ---------- */

function contracts(): CalcQ {
  const n = ri(3, 30), b = grid(0.6, 2.2, 0.1), S = pick([1200, 1344, 1500, 2000, 2500, 3000, 4000, 4500]), mult = pick([50, 250]);
  const M = Math.round(n * S * mult / b / 1e4) * 1e4, ans = M * b / (S * mult);
  const o = numOpts(ans, [M / (S * mult), M * b / S / 100, M / (S * mult * b), M * b / (S * (mult === 250 ? 50 : 250))], x => f(x, 1) + ' contracts');
  return {
    family: 'contracts', lecture: '6', topic: 'Portable alpha', ...o,
    q: p(`You manage a $${g(M / 1e6, 2)} million portfolio with a beta of ${g(b, 2)} with respect to the S&P 500. The index is at ${g(S, 0)} and the futures multiplier is $${mult}. How many futures contracts must you sell to hedge the market exposure? ${CLOSEST}`),
    why: [`Contracts = $M × β / (S<sub>0</sub> × multiplier) = ${g(M, 0)} × ${g(b, 2)} / (${g(S, 0)} × ${mult}) = ${f(M * b, 0)} / ${f(S * mult, 0)} = ${f(ans, 2)}.`],
  };
}

function portable(): CalcQ {
  const M = grid(1, 5, 0.1), a = grid(0.01, 0.12, 0.01), b = grid(0.5, 2, 0.1), r = grid(0.01, 0.06, 0.01);
  const ask = pick(['hedged', 'const'] as const);
  const ans = ask === 'hedged' ? M * (1 + a + r) : M * (1 + a + r - b * r);
  const o = numOpts(ans, ask === 'hedged' ? [M * (1 + a), M * (1 + a + r - b * r), M * (1 + r), M * (1 + a + b * r)] : [M * (1 + a + r), M * (1 + a), M * (1 + a - b * r), M * (1 + a + b * r)], x => '$' + f(x, 3) + ' million');
  return {
    family: 'portable', lecture: '6', topic: 'Portable alpha', ...o,
    q: p(`You manage a $${g(M, 1)} million portfolio with an alpha of ${pg(a)} and a beta of ${g(b, 2)} with respect to the S&P 500. The risk-free rate is ${pg(r)}. ${ask === 'hedged'
      ? 'You hedge the market exposure with S&P 500 futures (a pure play). What is the value of the hedged portfolio at t+1, apart from the specific risk term?'
      : `The value of the unhedged portfolio at t+1 can be written as constant + ${g(M * b, 2)}·r<sub>M</sub> + ${g(M, 1)}·e (in millions). What is the constant?`} ${CLOSEST}`),
    why: [`V<sub>t+1</sub> = M(1 + α + ${rf} + β(r<sub>M</sub> − ${rf}) + e) = ${g(M, 1)} × (1 + ${g(a, 2)} + ${g(r, 2)} − ${g(b, 2)} × ${g(r, 2)}) + ${g(M * b, 2)}r<sub>M</sub> + ${g(M, 1)}e = ${f(M * (1 + a + r - b * r), 3)} + ${g(M * b, 2)}r<sub>M</sub> + ${g(M, 1)}e.`,
      ...(ask === 'hedged' ? [`The short futures position pays M·β(${rf} − r<sub>M</sub>) = ${f(M * b * r, 3)} − ${g(M * b, 2)}r<sub>M</sub>.`, `Hedged: ${f(M * (1 + a + r - b * r), 3)} + ${f(M * b * r, 3)} = $${f(ans, 3)} million + ${g(M, 1)}e, i.e. M(1 + α + ${rf}).`] : [])],
  };
}

function fundOfFunds(): CalcQ {
  const fee_ = pick([0.2, 0.2, 0.15, 0.25]);
  const rs = draw(() => [0, 1, 2].map(() => grid(-0.3, 0.3, 0.05)), x => x.some(v => v > 0) && x.some(v => v < 0) && x.reduce((s, v) => s + v, 0) / 3 < 0.03);
  const each = 1, fees = rs.reduce((s, x) => s + fee_ * Math.max(0, x) * each, 0), agg = rs.reduce((s, x) => s + x, 0) / 3;
  const ans = fees * 1e6;
  const o = numOpts(ans, [Math.max(0, fee_ * agg * 3) * 1e6, fees * 1e6 / 3, rs.reduce((s, x) => s + fee_ * x, 0) * 1e6, Math.max(...rs) * 1e6], x => '$' + f(x, 0));
  return {
    family: 'fof', lecture: '6', topic: 'Fees, funds of funds and high-water marks', ...o,
    q: p(`A fund of funds invests $1 million in each of three hedge funds. Each charges an incentive fee of ${pg(fee_, 0)} of profits, with a hurdle rate of zero. Before fees, the three funds return ${rs.map(x => pg(x, 0)).join(', ')}. What incentive fees do the investors pay in total? ${CLOSEST}`),
    why: [`Fees are charged fund by fund on positive returns: ${rs.map(x => (x > 0 ? `${pg(fee_, 0)} × ${pg(x, 0)} × $1m = $${f(fee_ * x * 1e3, 0)}k` : `${pg(x, 0)}: no fee`)).join('; ')}.`,
      `Total $${f(fees * 1e3, 0)}k, although the aggregate return before fees is ${pc(agg, 2)}.`],
  };
}

/** Redraws when a draw gives an answer that cannot be told apart from its wrong options. */
function retry(gen: () => CalcQ): () => CalcQ {
  return () => {
    for (let i = 0; ; i++) {
      try { return gen(); } catch (e) { if (i > 200) throw e; }
    }
  };
}

const LIST: Family[] = [
  { key: 'beta', lecture: '1', name: 'Beta from total and residual risk', gen: beta },
  { key: 'capm', lecture: '1', name: 'CAPM expected return', gen: capm },
  { key: 'alpha', lecture: '1', name: 'Alpha against the SML', gen: alpha },
  { key: 'riskav', lecture: '1', name: 'Implied risk aversion', gen: riskAversion },
  { key: 'wdvol', lecture: '1', name: 'Volatility of a well-diversified portfolio', gen: wellDiversified },
  { key: 'cal', lecture: '1', name: 'CAL of a stock', gen: cal },
  { key: 'rewardcov', lecture: '1', name: 'Reward to covariance: who buys what', gen: rewardCov },
  { key: 'sicov', lecture: '1', name: 'Covariance in the single-index model', gen: siCov },
  { key: 'apt2', lecture: '2', name: 'Two-factor APT expected return', gen: apt2 },
  { key: 'aptcond', lecture: '2', name: 'Conditional return given factor surprises', gen: aptCond },
  { key: 'arb', lecture: '2', name: 'Arbitrage profit', gen: arbitrage },
  { key: 'tbsr', lecture: '2', name: 'Maximum Sharpe ratio (Treynor-Black)', gen: tbSharpe },
  { key: 'divers', lecture: '2', name: 'Residual risk of a diversified portfolio', gen: diversify },
  { key: 'measures', lecture: '3', name: 'Treynor, Sharpe, M² and Jensen’s alpha', gen: measures },
  { key: 'resid', lecture: '3', name: 'Residual risk and information ratio', gen: residual },
  { key: 'hfw', lecture: '3', name: 'Weight in a single active fund', gen: hfWeight },
  { key: 'tstat', lecture: '3', name: 'Time until alpha is significant', gen: tStat },
  { key: 'twr', lecture: '3', name: 'Time- and dollar-weighted returns', gen: twrDwr },
  { key: 'attrib', lecture: '3', name: 'Performance attribution', gen: attribution },
  { key: 'tbw', lecture: '4', name: 'Treynor-Black stock weights', gen: tbStocks },
  { key: 'tba', lecture: '4', name: 'Treynor-Black weight of the active portfolio', gen: tbActive },
  { key: 'te', lecture: '4', name: 'Benchmark risk', gen: benchRisk },
  { key: 'fee', lecture: '4', name: 'Value of active management', gen: fee },
  { key: 'blprior', lecture: '4', name: 'Black-Litterman implied market premium', gen: blPrior },
  { key: 'contracts', lecture: '6', name: 'Futures contracts to hedge', gen: contracts },
  { key: 'portable', lecture: '6', name: 'Portable alpha value', gen: portable },
  { key: 'fof', lecture: '6', name: 'Incentive fees in a fund of funds', gen: fundOfFunds },
];

export const FAMILIES: TopicFamily[] = LIST.map(x => {
  const gen = retry(x.gen);
  return { ...x, topic: gen().topic, gen };
});

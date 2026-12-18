/* Performance measures (lecture 3): Sharpe, Treynor, Jensen's alpha, information ratio, M², and which one to use
   when; residual risk, significance of alpha, time- versus dollar-weighted returns; performance attribution against
   a bogey portfolio (asset allocation versus security selection). */
import { type Concept, type Model, type Task, FR, conceptTask, draw, f, g, grid, mc, mcFixed, num, overview, p, pc, pct, pg, pick, ri, tbl } from '../core';

type Fund = { name: string; r: number; s: number; b: number; se: number; SR: number; TR: number; a: number; IR: number; M2: number };
type Mkt = { rf: number; rM: number; sM: number };

function fund(name: string, m: Mkt, r: number, s: number, b: number): Fund {
  const se = Math.sqrt(s * s - b * b * m.sM * m.sM), SR = (r - m.rf) / s, SRM = (m.rM - m.rf) / m.sM;
  const a = r - (m.rf + b * (m.rM - m.rf));
  return { name, r, s, b, se, SR, TR: (r - m.rf) / b, a, IR: a / se, M2: (SR - SRM) * m.sM };
}
const mkt = (): Mkt => ({ rf: grid(0.01, 0.04, 0.005), rM: grid(0.07, 0.12, 0.005), sM: grid(0.15, 0.22, 0.01) });
const drawFund = (m: Mkt, name: string) => draw(() => fund(name, m, grid(0.06, 0.18, 0.005), grid(0.12, 0.4, 0.01), grid(0.5, 1.6, 0.05)), x => Number.isFinite(x.se) && x.se > 0.03);
const mktLine = (m: Mkt) => `The market index returned ${pg(m.rM, 1)} on average with a standard deviation of ${pg(m.sM, 0)}; the risk-free rate was ${pg(m.rf, 1)}.`;

const sSR = (x: Fund, m: Mkt) => `<b>Sharpe:</b> ${FR('r<sub>P</sub> − r<sub>f</sub>', 'σ<sub>P</sub>')} = ${FR(`${pg(x.r, 1)} − ${pg(m.rf, 1)}`, pg(x.s, 0))} = ${f(x.SR, 4)} (market ${f((m.rM - m.rf) / m.sM, 4)}).`;
const sTR = (x: Fund, m: Mkt) => `<b>Treynor:</b> ${FR('r<sub>P</sub> − r<sub>f</sub>', 'β<sub>P</sub>')} = ${FR(pc(x.r - m.rf, 1), g(x.b, 2))} = ${pc(x.TR, 3)} (market ${pc(m.rM - m.rf, 1)}).`;
const sA = (x: Fund, m: Mkt) => `<b>Jensen’s alpha:</b> r<sub>P</sub> − [r<sub>f</sub> + β<sub>P</sub>(r<sub>M</sub> − r<sub>f</sub>)] = ${pg(x.r, 1)} − [${pg(m.rf, 1)} + ${g(x.b, 2)} × ${pc(m.rM - m.rf, 1)}] = ${pc(x.a, 3)}.`;
const sSe = (x: Fund, m: Mkt) => `<b>Residual SD:</b> σ(e) = √(σ<sub>P</sub>² − β<sub>P</sub>²σ<sub>M</sub>²) = √(${g(x.s, 2)}² − ${g(x.b, 2)}² × ${g(m.sM, 2)}²) = ${pc(x.se, 3)}.`;
const sIR = (x: Fund) => `<b>Information ratio:</b> α/σ(e) = ${FR(pc(x.a, 3), pc(x.se, 3))} = ${f(x.IR, 4)}.`;
const sM2 = (x: Fund, m: Mkt) => {
  const w = m.sM / x.s, rStar = w * x.r + (1 - w) * m.rf;
  return `<b>M²:</b> P* = ${f(w, 4)} in P (= σ<sub>M</sub>/σ<sub>P</sub>) and ${f(1 - w, 4)} in T-bills has the market’s risk; E(r<sub>P*</sub>) = ${f(w, 4)} × ${pg(x.r, 1)} + ${f(1 - w, 4)} × ${pg(m.rf, 1)} = ${pc(rStar, 3)}; M² = ${pc(rStar, 3)} − ${pg(m.rM, 1)} = ${pc(x.M2, 3)} = (SR<sub>P</sub> − SR<sub>M</sub>)σ<sub>M</sub>.`;
};

function ratios(): Task {
  const m = mkt(), x = drawFund(m, 'P');
  return {
    text: p(`Portfolio P earned an average return of ${pg(x.r, 1)} with a standard deviation of ${pg(x.s, 0)} and a beta of ${g(x.b, 2)}. ${mktLine(m)}`),
    parts: [
      num('Sharpe ratio of P', x.SR, 'x', 3),
      pct('Treynor measure of P', x.TR, 2),
      pct('Jensen’s alpha of P', x.a, 2),
      num('Information ratio of P', x.IR, 'x', 3),
      pct('M² of P', x.M2, 2),
    ],
    sol: [sSR(x, m), sTR(x, m), sA(x, m), sSe(x, m), sIR(x), sM2(x, m)],
  };
}

function m2(): Task {
  const m = mkt(), x = drawFund(m, 'P'), w = m.sM / x.s, rStar = w * x.r + (1 - w) * m.rf;
  const verdict = x.M2 > 0 ? 'outperformed the market after adjusting for total risk' : 'underperformed the market after adjusting for total risk';
  return {
    text: p(`Managed portfolio: expected return ${pg(x.r, 1)}, standard deviation ${pg(x.s, 0)}. Market portfolio: expected return ${pg(m.rM, 1)}, standard deviation ${pg(m.sM, 0)}. T-bill return ${pg(m.rf, 1)}.`),
    parts: [
      num('Weight of the managed portfolio in the adjusted portfolio P*', w, 'x', 3),
      pct('Expected return of P*', rStar, 2),
      pct('M²', x.M2, 2),
      mc('The managed portfolio …', verdict, [x.M2 > 0 ? 'underperformed the market after adjusting for total risk' : 'outperformed the market after adjusting for total risk', 'cannot be compared without its beta', 'has the same Sharpe ratio as the market']),
    ],
    sol: [
      `<b>Match the risk:</b> σ<sub>P*</sub> = w·σ<sub>P</sub> = σ<sub>M</sub> ⇒ w = ${FR(pg(m.sM, 0), pg(x.s, 0))} = ${f(w, 4)}, the rest ${f(1 - w, 4)} in T-bills${w > 1 ? ' (borrowing)' : ''}.`,
      `<b>Return of P*:</b> ${f(w, 4)} × ${pg(x.r, 1)} + ${f(1 - w, 4)} × ${pg(m.rf, 1)} = ${pc(rStar, 3)}.`,
      `<b>M²:</b> E(r<sub>P*</sub>) − E(r<sub>M</sub>) = ${pc(rStar, 3)} − ${pg(m.rM, 1)} = ${pc(x.M2, 3)}. Same ranking as the Sharpe ratio, but in percentage points of return.`,
    ],
  };
}

const ROLES = [
  { role: 'Your client puts the whole risky portfolio into one fund.', m: 'Sharpe ratio (or M²)', key: 'SR' as const, why: 'P is the total risky portfolio, so total risk matters: the Sharpe ratio is the slope of the CAL; M² ranks the same.' },
  { role: 'The fund will be one of many sub-portfolios in a large, diversified pension portfolio.', m: 'Treynor measure', key: 'TR' as const, why: 'Non-systematic risk diversifies away across many funds, so only beta matters: reward per unit of beta.' },
  { role: 'The fund will be the single active portfolio, mixed optimally with a passive index fund.', m: 'Information ratio', key: 'IR' as const, why: 'In Treynor-Black the gain from adding an active portfolio to the index is SR<sub>P</sub>² = SR<sub>M</sub>² + IR², so IR decides.' },
];

/** Two funds with conflicting rankings: which one to pick depends on how it is used. */
function choose(): Task {
  const m = mkt();
  const [A, B] = draw(() => [drawFund(m, 'Fund A'), drawFund(m, 'Fund B')], ([a, b]) => {
    const w = (k: 'SR' | 'TR' | 'IR') => (a[k] > b[k] ? 0 : 1);
    return Math.abs(a.SR - b.SR) > 0.03 && Math.abs(a.TR - b.TR) > 0.005 && Math.abs(a.IR - b.IR) > 0.05 && new Set([w('SR'), w('TR'), w('IR')]).size === 2 && a.IR > 0 && b.IR > 0;
  });
  const role = pick(ROLES), win = (A[role.key] > B[role.key]) ? 0 : 1;
  return {
    text: p(mktLine(m)) + tbl(['', 'Average return', 'Standard deviation', 'Beta', 'Residual SD'], [A, B].map(x => [x.name, pg(x.r, 1), pg(x.s, 0), g(x.b, 2), pc(x.se, 2)])) + p(role.role),
    parts: [
      mc('Which measure is the right one here?', role.m, ROLES.filter(r => r !== role).map(r => r.m).concat(['Jensen’s alpha alone', 'Average return'])),
      num('Fund A: value of that measure (as a decimal)', A[role.key], 'x', role.key === 'TR' ? 4 : 3),
      num('Fund B: value of that measure (as a decimal)', B[role.key], 'x', role.key === 'TR' ? 4 : 3),
      mcFixed('Which fund do you pick?', ['Fund A', 'Fund B'], win),
    ],
    sol: [
      `<b>Measure:</b> ${role.m}. ${role.why}`,
      ...(role.key === 'SR' ? [sSR(A, m), sSR(B, m)] : role.key === 'TR' ? [sTR(A, m), sTR(B, m)] : [sA(A, m), sIR(A), sA(B, m), sIR(B)]),
      `<b>Pick:</b> Fund ${win ? 'B' : 'A'}. The other measures rank differently here: Sharpe A ${f(A.SR, 3)} vs B ${f(B.SR, 3)}, Treynor A ${pc(A.TR, 2)} vs B ${pc(B.TR, 2)}, IR A ${f(A.IR, 3)} vs B ${f(B.IR, 3)}. The right fund depends on its role.`,
    ],
  };
}

function resid(): Task {
  const m = mkt(), x = drawFund(m, 'P'), R2 = (x.b * m.sM / x.s) ** 2;
  return {
    text: p(`The volatility of the market is ${pg(m.sM, 0)}. A regression of a portfolio’s returns on the market gives α = ${pc(x.a, 2)} and β = ${g(x.b, 2)}. The portfolio’s standard deviation is ${pg(x.s, 0)}.`),
    parts: [
      pct('Systematic risk (standard deviation) β·σ<sub>M</sub>', x.b * m.sM, 2),
      pct('Residual standard deviation σ(e)', x.se, 2),
      num('R² of the regression', R2, 'x', 3),
      num('Information ratio', (Math.round(x.a * 10000) / 10000) / x.se, 'x', 3),
    ],
    sol: [
      `<b>Systematic:</b> β·σ<sub>M</sub> = ${g(x.b, 2)} × ${pg(m.sM, 0)} = ${pc(x.b * m.sM, 3)}.`,
      `<b>Residual:</b> σ² = β²σ<sub>M</sub>² + σ²(e) ⇒ σ(e) = √(${g(x.s, 2)}² − ${f(x.b * m.sM, 4)}²) = ${pc(x.se, 3)}.`,
      `<b>R²:</b> β²σ<sub>M</sub>²/σ² = ${f((x.b * m.sM) ** 2, 5)}/${f(x.s * x.s, 5)} = ${f(R2, 4)}.`,
      `<b>IR:</b> α/σ(e) = ${pc(Math.round(x.a * 10000) / 10000, 2)}/${pc(x.se, 3)} = ${f((Math.round(x.a * 10000) / 10000) / x.se, 4)}.`,
    ],
  };
}

function tstat(): Task {
  const a = pick([-1, 1]) * grid(0.001, 0.006, 0.0005), se = grid(0.01, 0.04, 0.0025);
  const [t, lvl] = pick([[1.96, '5%'], [1.645, '10%'], [2.576, '1%']] as [number, string][]);
  const N = (t * se / a) ** 2, months = Math.ceil(N);
  return {
    text: p(`A manager has a true alpha of ${pg(a, 2)} per month and a residual standard deviation of ${pg(se, 2)} per month. Suppose each regression recovers these true values. How long until the alpha is significant in a two-tailed test at the ${lvl} level?`),
    parts: [
      num('t-statistic after 5 years of monthly data (absolute value)', Math.abs(a / se * Math.sqrt(60)), 'x', 3),
      num('Minimum number of months', months, 'n', 0),
      num('In years', months / 12, 'x', 1),
    ],
    sol: [
      `<b>t-statistic:</b> t = ${FR('α̂', 'σ̂(e)')}·√N; after 60 months |t| = ${FR(pg(Math.abs(a), 2), pg(se, 2))} × √60 = ${f(Math.abs(a / se) * Math.sqrt(60), 4)}.`,
      `<b>Months:</b> |α|√N/σ(e) > ${g(t, 3)} ⇒ N > (${g(t, 3)} × ${g(se, 4)}/${g(Math.abs(a), 4)})² = ${f(N, 2)}, so ${months} months (${f(months / 12, 1)} years). Skill takes decades to prove.`,
    ],
  };
}

function dwr(): Task {
  const t = draw(() => {
    const P0 = grid(40, 120, 1), d = grid(1, 4, 0.5), P1 = P0 * (1 + grid(-0.1, 0.2, 0.01)), P2 = P1 * (1 + grid(-0.1, 0.2, 0.01));
    const p1 = Math.round(P1 * 100) / 100, p2 = Math.round(P2 * 100) / 100;
    const r1 = (p1 - P0 + d) / P0, r2 = (p2 - p1 + d) / p1, tw = Math.sqrt((1 + r1) * (1 + r2)) - 1;
    // CFs: −P0 at 0; at 1: dividend d minus purchase of a second share; at 2: 2 dividends + sale of 2 shares.
    const c0 = -P0, c1 = d - p1, c2 = 2 * (d + p2);
    const disc = c1 * c1 - 4 * c0 * c2, x = (-c1 - Math.sqrt(disc)) / (2 * c0); // x = 1 + IRR, positive root
    return { P0, d, p1, p2, r1, r2, tw, c0, c1, c2, irr: x - 1 };
  }, t => t.irr > -0.5 && t.irr < 1 && Math.abs(t.irr - t.tw) > 0.002);
  return {
    text: p(`You buy one share at €${g(t.P0, 2)}. A year later it pays a dividend of €${g(t.d, 2)} and you buy a second share at €${g(t.p1, 2)}. At the end of year 2 each share pays €${g(t.d, 2)} and you sell both at €${g(t.p2, 2)}.`),
    parts: [
      pct('Time-weighted (geometric) average return', t.tw, 2),
      pct('Dollar-weighted return (IRR)', t.irr, 2),
      mcFixed('Why do they differ?', ['More money was invested in the year with the ' + (t.r2 > t.r1 ? 'higher' : 'lower') + ' return', 'The IRR ignores dividends', 'The geometric mean overstates returns'], 0),
    ],
    sol: [
      `<b>Yearly returns:</b> r<sub>1</sub> = (${g(t.p1, 2)} − ${g(t.P0, 2)} + ${g(t.d, 2)})/${g(t.P0, 2)} = ${pc(t.r1, 3)}; r<sub>2</sub> = (${g(t.p2, 2)} − ${g(t.p1, 2)} + ${g(t.d, 2)})/${g(t.p1, 2)} = ${pc(t.r2, 3)}.`,
      `<b>Time-weighted:</b> [(1 + r<sub>1</sub>)(1 + r<sub>2</sub>)]<sup>1/2</sup> − 1 = ${pc(t.tw, 3)}.`,
      `<b>Cash flows:</b> t = 0: ${f(t.c0, 2)}; t = 1: ${g(t.d, 2)} − ${g(t.p1, 2)} = ${f(t.c1, 2)}; t = 2: 2 × (${g(t.d, 2)} + ${g(t.p2, 2)}) = ${f(t.c2, 2)}. IRR solves 0 = ${f(t.c0, 2)} + ${FR(f(t.c1, 2), '1 + r')} + ${FR(f(t.c2, 2), '(1 + r)²')}: r = ${pc(t.irr, 3)}.`,
      `Two shares were held in year 2 (return ${pc(t.r2, 2)}), so year 2 gets more weight in the IRR.`,
    ],
  };
}

/** Performance attribution: a bogey (index per asset class at the fund's neutral weights) against the managed
    portfolio P. r_P − r_B = Σ(w_P − w_B)·r_B (asset allocation) + Σ w_P·(r_P − r_B) (security selection). */
export type Attrib = {
  cls: string[]; wB: number[]; rB: number[]; wP: number[]; rP: number[];
  retB: number; retP: number; ex: number; allocI: number[]; selI: number[]; alloc: number; sel: number; ask: number;
};
const CLASSES: [name: string, lo: number, hi: number, step: number, sel: number][] = [
  ['Equity', -0.15, 0.2, 0.01, 0.03], ['Bonds', -0.02, 0.06, 0.005, 0.015], ['Cash', 0.005, 0.04, 0.005, 0.0025],
];
const W_B = [[0.6, 0.3, 0.1], [0.5, 0.3, 0.2], [0.7, 0.2, 0.1], [0.5, 0.4, 0.1], [0.4, 0.4, 0.2], [0.55, 0.35, 0.1], [0.65, 0.25, 0.1]];
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

export function makeAttrib(): Attrib {
  return draw(() => {
    const cls = CLASSES.map(c => c[0]), wB = pick(W_B);
    const e = grid(0.1, 0.8, 0.05), b = grid(0.1, Math.min(0.8, 0.95 - e), 0.05), wP = [e, b, Number((1 - e - b).toFixed(10))];
    const rB = CLASSES.map(([, lo, hi, st]) => grid(lo, hi, st));
    const rP = CLASSES.map(([, , , st, sel], i) => Number((rB[i] + grid(-sel, sel, Math.max(st / 2, 0.0025))).toFixed(10)));
    const allocI = wP.map((w, i) => (w - wB[i]) * rB[i]), selI = wP.map((w, i) => w * (rP[i] - rB[i]));
    const retB = sum(wB.map((w, i) => w * rB[i])), retP = sum(wP.map((w, i) => w * rP[i]));
    return { cls, wB, rB, wP, rP, retB, retP, ex: retP - retB, allocI, selI, alloc: sum(allocI), sel: sum(selI), ask: ri(0, 1) };
  }, x => x.wP[2] >= 0.05 && x.wP.some((w, i) => Math.abs(w - x.wB[i]) > 0.04) &&
    Math.abs(x.alloc) > 0.001 && Math.abs(x.sel) > 0.001 && Math.abs(x.ex) > 0.001 && Math.abs(Math.abs(x.alloc) - Math.abs(x.sel)) > 0.001 &&
    Math.abs(x.allocI[x.ask]) > 0.0005 && Math.abs(x.rB[0]) > 0.005);
}

function attrib(): Task {
  const x = makeAttrib(), c = x.ask, name = x.cls[c];
  const sumOf = (terms: string[], v: number) => `${terms.join(' + ')} = ${pg(v, 3)}`;
  const bigger = Math.abs(x.alloc) > Math.abs(x.sel) ? 0 : 1;
  return {
    text: p('Consider an actively managed portfolio P and its bogey: a passive index for each asset class, held at the fund’s neutral weights. Returns are for the last year.') +
      tbl(['Asset class', 'Bogey weight', 'Index return', 'Weight in P', 'Return of P in the class'],
        x.cls.map((n, i) => [n, g(x.wB[i], 3), pg(x.rB[i], 3), g(x.wP[i], 3), pg(x.rP[i], 3)])),
    parts: [
      pct('Return of the bogey', x.retB, 3),
      pct('Return of portfolio P', x.retP, 3),
      pct('Excess return of P over the bogey', x.ex, 3),
      pct('Contribution of asset allocation', x.alloc, 3),
      pct('Contribution of security selection', x.sel, 3),
      pct(`Contribution of the ${name.toLowerCase()} allocation decision alone`, x.allocI[c], 3),
      mcFixed('Which decision explains more of the excess return (in absolute size)?', ['Asset allocation', 'Security selection'], bigger),
    ],
    sol: [
      `<b>Bogey:</b> r<sub>B</sub> = Σ w<sub>B,i</sub>·r<sub>B,i</sub> = ${sumOf(x.wB.map((w, i) => `${g(w, 3)} × ${pg(x.rB[i], 3)}`), x.retB)}.`,
      `<b>Portfolio:</b> r<sub>P</sub> = Σ w<sub>P,i</sub>·r<sub>P,i</sub> = ${sumOf(x.wP.map((w, i) => `${g(w, 3)} × ${pg(x.rP[i], 3)}`), x.retP)}.`,
      `<b>Excess return:</b> r<sub>P</sub> − r<sub>B</sub> = ${pg(x.retP, 3)} − ${pg(x.retB, 3)} = ${pg(x.ex, 3)}.`,
      `<b>Asset allocation:</b> Σ (w<sub>P,i</sub> − w<sub>B,i</sub>)·r<sub>B,i</sub>: ` +
        x.cls.map((n, i) => `${n} (${g(x.wP[i], 3)} − ${g(x.wB[i], 3)}) × ${pg(x.rB[i], 3)} = ${pg(x.allocI[i], 3)}`).join('; ') + `. Sum: ${pg(x.alloc, 3)}.`,
      `<b>Security selection:</b> Σ w<sub>P,i</sub>·(r<sub>P,i</sub> − r<sub>B,i</sub>): ` +
        x.cls.map((n, i) => `${n} ${g(x.wP[i], 3)} × (${pg(x.rP[i], 3)} − ${pg(x.rB[i], 3)}) = ${pg(x.selI[i], 3)}`).join('; ') + `. Sum: ${pg(x.sel, 3)}.`,
      `<b>Check:</b> ${pg(x.alloc, 3)} + ${x.sel < 0 ? `(${pg(x.sel, 3)})` : pg(x.sel, 3)} = ${pg(x.alloc + x.sel, 3)} = r<sub>P</sub> − r<sub>B</sub>.`,
      `<b>${name}:</b> the allocation decision alone contributes (${g(x.wP[c], 3)} − ${g(x.wB[c], 3)}) × ${pg(x.rB[c], 3)} = ${pg(x.allocI[c], 3)}: ` +
        (x.wP[c] > x.wB[c] ? 'overweighting' : 'underweighting') + ` a class whose index ${x.rB[c] >= 0 ? 'rose' : 'fell'} ${x.allocI[c] > 0 ? 'added to' : 'cost'} performance.`,
      `<b>Larger effect:</b> |allocation| = ${pg(Math.abs(x.alloc), 3)}, |selection| = ${pg(Math.abs(x.sel), 3)}, so ${bigger === 0 ? 'asset allocation' : 'security selection'} explains more.`,
    ],
    hint: 'Allocation: active weight times the index return. Selection: the portfolio’s weight times its return above the index.',
  };
}

const CONCEPTS: Concept[] = [
  { q: 'P is your entire risky portfolio. Which measure fits?', a: 'Sharpe ratio', w: ['Treynor measure', 'Information ratio', 'Jensen’s alpha'], why: 'Total risk matters: Sharpe is the slope of the CAL of the total risky portfolio.' },
  { q: 'P is one of many sub-portfolios. Which measure fits?', a: 'Treynor measure', w: ['Sharpe ratio', 'Information ratio', 'M²'], why: 'Non-systematic risk is diversified away across sub-portfolios; reward per unit of beta counts.' },
  { q: 'P is your single active portfolio, combined with a passive index. Which measure fits?', a: 'Information ratio', w: ['Treynor measure', 'Sharpe ratio', 'Average return'], why: 'Treynor-Black: SR<sub>P</sub>² = SR<sub>M</sub>² + IR<sub>A</sub>².' },
  { q: 'What does M² add to the Sharpe ratio?', a: 'The same ranking, expressed as a return difference in percentage points', w: ['A different ranking based on beta', 'An adjustment for fees', 'Robustness to manipulation'], why: 'M² = (SR<sub>P</sub> − SR<sub>M</sub>)σ<sub>M</sub>: P is levered or de-levered to the market’s risk.' },
  { q: 'Which measure is robust to performance manipulation?', a: 'Morningstar risk-adjusted return (MRAR)', w: ['Sharpe ratio', 'Treynor measure', 'Average return'], why: 'Ingersoll et al. show MRAR is a manipulation-proof measure; a manager raising leverage after bad months can inflate the Sharpe ratio.' },
  { q: 'Gibbons, Ross and Shanken: α > 0 for a test asset means …', a: 'adding it with a positive weight to the factors raises the maximum Sharpe ratio', w: ['it is overpriced', 'it is redundant (spanned)', 'its beta is above one'], why: 'α = 0 means the asset is spanned by the factors and adds nothing.' },
  { q: 'Why is a long track record needed to judge a manager?', a: 'Alpha is small relative to residual risk, so t = α√N/σ(e) grows slowly', w: ['Betas change every month', 'Returns are always normally distributed', 'Fees are only charged yearly'], why: 'With α = 0.2% and σ(e) = 2% per month you need 385 months for significance at 5%.' },
  { q: 'The dollar-weighted return is below the time-weighted return. Why?', a: 'More money was invested in periods with lower returns', w: ['The fund charged fees', 'Dividends were reinvested', 'The time-weighted return ignores risk'], why: 'The IRR weights periods by the capital invested: poor investor timing (the performance gap).' },
  { q: 'Which measure ignores non-systematic risk entirely?', a: 'Treynor measure', w: ['Sharpe ratio', 'M²', 'Information ratio'], why: 'Treynor divides by beta, so idiosyncratic risk does not count.' },
  { q: 'Two funds have equal Sharpe ratios but different betas. Their M² is …', a: 'equal', w: ['higher for the higher-beta fund', 'higher for the lower-beta fund', 'undefined'], why: 'M² depends only on the Sharpe ratio and σ<sub>M</sub>.' },
  { q: 'What is a bogey portfolio in performance attribution?', a: 'A passive benchmark: an index for each asset class, held at the fund’s neutral weights', w: ['The managed portfolio being evaluated', 'The market portfolio of the CAPM', 'The tracking portfolio of style analysis', 'The minimum-variance portfolio'], why: 'Its return is what the fund would have earned with neutral weights and no security selection.' },
  { q: 'How are the weights of the bogey chosen?', a: 'From the fund’s neutral (expected) asset allocation, based on market expectations', w: ['Equal weights across the asset classes', 'The weights with the highest Sharpe ratio ex post', 'The manager’s actual weights at the end of the period'], why: 'Within each class the bogey holds an index without discretion (e.g. the S&P 500 for stocks).' },
  { q: 'The asset-allocation contribution of one asset class is …', a: '(w<sub>P</sub> − w<sub>B</sub>)·r<sub>B</sub>', w: ['w<sub>P</sub>·(r<sub>P</sub> − r<sub>B</sub>)', '(w<sub>P</sub> − w<sub>B</sub>)·r<sub>P</sub>', 'w<sub>B</sub>·(r<sub>P</sub> − r<sub>B</sub>)'], why: 'The active weight times the index return of the class; selection is w<sub>P</sub>(r<sub>P</sub> − r<sub>B</sub>).' },
  { q: 'The security-selection contribution of one asset class is …', a: 'w<sub>P</sub>·(r<sub>P</sub> − r<sub>B</sub>)', w: ['(w<sub>P</sub> − w<sub>B</sub>)·r<sub>B</sub>', 'w<sub>B</sub>·r<sub>P</sub>', '(w<sub>P</sub> − w<sub>B</sub>)·(r<sub>P</sub> − r<sub>B</sub>)'], why: 'The portfolio’s weight in the class times its return above the class index; with allocation it adds up to r<sub>P</sub> − r<sub>B</sub>.' },
  { q: 'A manager holds more equity than the bogey in a year the equity index falls. The equity allocation effect is …', a: 'negative', w: ['positive', 'zero', 'impossible to tell without the fund’s own equity return'], why: '(w<sub>P</sub> − w<sub>B</sub>) > 0 times r<sub>B</sub> < 0: overweighting a falling market costs performance, whatever the stocks picked.' },
];

export const MEASURES_MODEL: Model = {
  id: 'measures',
  name: 'Performance measures',
  lecture: 'Lecture 3: Portfolio performance evaluation',
  overview: overview({
    idea: 'Risk-adjusted performance: which risk counts depends on the role the portfolio plays in the investor’s total wealth.',
    steps: [
      `Sharpe: ${FR('r<sub>P</sub> − r<sub>f</sub>', 'σ<sub>P</sub>')}. Use when P is the <b>entire risky portfolio</b> (total risk counts).`,
      `Treynor: ${FR('r<sub>P</sub> − r<sub>f</sub>', 'β<sub>P</sub>')}. Use when P is <b>one of many sub-portfolios</b> (only beta counts).`,
      'Jensen’s α: r<sub>P</sub> − [r<sub>f</sub> + β<sub>P</sub>(r<sub>M</sub> − r<sub>f</sub>)]: return above the SML.',
      `Information ratio: ${FR('α<sub>P</sub>', 'σ(e<sub>P</sub>)')}. Use when P is <b>the active portfolio mixed with an index</b> (Treynor-Black).`,
      'M²: lever P with T-bills to σ<sub>M</sub>, w = σ<sub>M</sub>/σ<sub>P</sub>; M² = E(r<sub>P*</sub>) − E(r<sub>M</sub>) = (SR<sub>P</sub> − SR<sub>M</sub>)σ<sub>M</sub>. Same ranking as Sharpe.',
    ],
    formulas: ['σ(e) = √(σ<sub>P</sub>² − β²σ<sub>M</sub>²), R² = β²σ<sub>M</sub>²/σ<sub>P</sub>²', 'Significance: N > (t·σ(e)/α)²', 'Dollar-weighted = IRR of the cash flows; time-weighted = geometric mean',
      'Attribution against the bogey: r<sub>P</sub> − r<sub>B</sub> = Σ(w<sub>P,i</sub> − w<sub>B,i</sub>)r<sub>B,i</sub> (asset allocation) + Σ w<sub>P,i</sub>(r<sub>P,i</sub> − r<sub>B,i</sub>) (security selection)'],
    rule: 'Whole wealth → Sharpe/M². One of many → Treynor. Active add-on to an index → IR. Manipulation-proof → MRAR.',
    pitfalls: ['Using the Sharpe ratio for a fund that is a small part of a diversified portfolio.', 'Computing M² as a ratio instead of a return difference.', 'Dividing α by total σ instead of σ(e) for the IR.', 'Attribution: multiplying the active weight by the portfolio’s return instead of the index return.'],
  }),
  types: [
    { key: 'pm.ratios', name: 'All ratios for one portfolio', gen: ratios },
    { key: 'pm.m2', name: 'M² step by step', gen: m2 },
    { key: 'pm.choose', name: 'Which measure, which fund?', gen: choose },
    { key: 'pm.resid', name: 'Residual risk and R²', gen: resid },
    { key: 'pm.tstat', name: 'How long to prove alpha', gen: tstat },
    { key: 'pm.dwr', name: 'Time- vs dollar-weighted returns', gen: dwr },
    { key: 'pm.attrib', name: 'Performance attribution (bogey)', gen: attrib },
    { key: 'pm.concept', name: 'When to use which (concepts)', gen: () => conceptTask(CONCEPTS) },
  ],
};

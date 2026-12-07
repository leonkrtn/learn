/* Portable alpha and pure play with index futures (lecture 6): hedge ratio, hedged and unhedged values, transferring
   alpha to another asset class, rounding of contracts, and futures parity F0 = S0(1 + rf). */
import { type Concept, type Model, type Task, FR, conceptTask, draw, eur, f, g, grid, info, mcFixed, num, overview, p, pc, pct, pg, pick } from '../core';

const IDX: [name: string, lo: number, hi: number, step: number, mult: number][] = [
  ['S&P 500', 4000, 6000, 10, 250], ['S&P 500', 4000, 6000, 10, 50], ['Euro Stoxx 50', 3800, 5200, 10, 10], ['DAX', 15000, 20000, 50, 25], ['FTSE 100', 7000, 8500, 10, 10], ['Nikkei 225', 30000, 40000, 100, 5],
];

type PA = { V: number; beta: number; alpha: number; rf: number; S0: number; m: number; idx: string; N: number; rM: number; S1: number; F0: number; unh: number; fut: number; hed: number };

export function makePA(): PA {
  return draw(() => {
    const [idx, lo, hi, st, m] = pick(IDX);
    const S0 = grid(lo, hi, st), beta = grid(0.6, 1.5, 0.05), alpha = grid(0.01, 0.04, 0.0025), rf = grid(0.005, 0.04, 0.0025);
    const V = grid(5, 80, 0.5) * 1e6, N = V * beta / (S0 * m), rM = grid(-0.2, 0.2, 0.01), S1 = S0 * (1 + rM), F0 = S0 * (1 + rf);
    const unh = V * (1 + alpha + rf + beta * (rM - rf)), fut = N * m * (F0 - S1), hed = unh + fut;
    return { V, beta, alpha, rf, S0, m, idx, N, rM, S1, F0, unh, fut, hed };
  }, x => x.N > 3 && x.N < 2000 && Math.abs(x.rM - x.rf) > 0.01);
}

const setup = (x: PA) => info([
  ['Portfolio value', eur(x.V)], ['Beta of the portfolio', g(x.beta, 2)], ['Alpha (per year)', pg(x.alpha, 2)], ['Risk-free rate (per year)', pg(x.rf, 2)],
  [`${x.idx} today`, g(x.S0, 0)], ['Contract multiplier', '€' + x.m + ' per index point'],
]);
const sN = (x: PA) => `<b>Hedge ratio:</b> N = ${FR('V·β', 'S<sub>0</sub> × multiplier')} = ${FR(`${f(x.V, 0)} × ${g(x.beta, 2)}`, `${g(x.S0, 0)} × ${x.m}`)} = ${f(x.N, 2)} contracts, sold short.`;
const sF0 = (x: PA) => `<b>Futures price:</b> F<sub>0</sub> = S<sub>0</sub>(1 + r<sub>f</sub>) = ${g(x.S0, 0)} × ${g(1 + x.rf, 4)} = ${f(x.F0, 2)}.`;
const sUnh = (x: PA) => `<b>Unhedged value:</b> V(1 + α + r<sub>f</sub> + β(r<sub>M</sub> − r<sub>f</sub>)) = ${f(x.V, 0)} × (1 + ${g(x.alpha, 4)} + ${g(x.rf, 4)} + ${g(x.beta, 2)} × (${g(x.rM, 2)} − ${g(x.rf, 4)})) = ${eur(x.unh)}.`;
const sFut = (x: PA) => `<b>Futures:</b> the index ends at S<sub>1</sub> = ${g(x.S0, 0)} × ${g(1 + x.rM, 2)} = ${f(x.S1, 2)}; the short position gains N × multiplier × (F<sub>0</sub> − S<sub>1</sub>) = ${f(x.N, 2)} × ${x.m} × (${f(x.F0, 2)} − ${f(x.S1, 2)}) = ${eur(x.fut)}.`;
const sHed = (x: PA) => `<b>Hedged value:</b> ${eur(x.unh)} + (${eur(x.fut)}) = ${eur(x.hed)} = V(1 + α + r<sub>f</sub>), a return of ${pc(x.hed / x.V - 1, 2)} = α + r<sub>f</sub> whatever the market does (plus the residual e).`;

function pure(): Task {
  const x = makePA();
  return {
    text: p(`You manage a stock portfolio that you believe has positive alpha, but you expect the market to fall. You want a pure play on the alpha and hedge with one-year ${x.idx} futures.`) + setup(x) +
      p(`Assume the residual e is zero and futures are priced by parity. Over the year the index ${x.rM >= 0 ? 'rises' : 'falls'} by ${pg(Math.abs(x.rM), 0)}.`),
    parts: [
      num('Number of futures contracts to sell (unrounded)', x.N, 'n', 2),
      num('Value of the unhedged portfolio after one year (€)', x.unh, 'eur', 0),
      num('Profit or loss of the futures position (€, loss negative)', x.fut, 'eur', 0),
      num('Value of the hedged position after one year (€)', x.hed, 'eur', 0),
      pct('Return of the hedged position', x.hed / x.V - 1, 2),
    ],
    sol: [sN(x), sF0(x), sUnh(x), sFut(x), sHed(x)],
  };
}

function transfer(): Task {
  const x = makePA();
  const [idx2, lo, hi, st, m2] = pick(IDX.filter(i => i[0] !== x.idx));
  const S2 = grid(lo, hi, st), b2 = pick([1, 1, 0.8, 1.2]), r2 = grid(-0.15, 0.2, 0.01);
  const N2 = x.V * b2 / (S2 * m2), longPnl = N2 * m2 * (S2 * (1 + r2) - S2 * (1 + x.rf));
  const total = x.hed + longPnl, ret = total / x.V - 1;
  return {
    text: p(`Your stock pickers find alpha in ${x.idx} stocks, but your client wants exposure to the ${idx2} instead, with a beta of ${g(b2, 1)} to that index. Port the alpha with futures on both indices (one-year contracts, priced by parity).`) + setup(x) +
      info([[`${idx2} today`, g(S2, 0)], [`${idx2} multiplier`, '€' + m2 + ' per index point']]) +
      p(`Over the year the ${x.idx} changes by ${pg(x.rM, 0)} and the ${idx2} by ${pg(r2, 0)}. Residuals are zero.`),
    parts: [
      num(`${x.idx} contracts to sell`, x.N, 'n', 2),
      num(`${idx2} contracts to buy`, N2, 'n', 2),
      num('Value of the whole position after one year (€)', total, 'eur', 0),
      pct('Return of the whole position', ret, 2),
    ],
    sol: [
      sN(x),
      `<b>New exposure:</b> N<sub>2</sub> = ${FR(`V × β<sub>target</sub>`, `S<sub>0</sub> × multiplier`)} = ${FR(`${f(x.V, 0)} × ${g(b2, 1)}`, `${g(S2, 0)} × ${m2}`)} = ${f(N2, 2)} contracts, bought.`,
      `<b>Hedged alpha position:</b> ${eur(x.hed)} (= V(1 + α + r<sub>f</sub>)).`,
      `<b>Long ${idx2} futures:</b> N<sub>2</sub> × multiplier × (S<sub>1</sub> − F<sub>0</sub>) = V·β<sub>target</sub>(r − r<sub>f</sub>) = ${f(x.V, 0)} × ${g(b2, 1)} × (${g(r2, 2)} − ${g(x.rf, 4)}) = ${eur(longPnl)}.`,
      `<b>Total:</b> ${eur(x.hed)} + (${eur(longPnl)}) = ${eur(total)}, return α + r<sub>f</sub> + β<sub>target</sub>(r<sub>${idx2}</sub> − r<sub>f</sub>) = ${pc(ret, 2)}. The alpha has moved to the ${idx2}.`,
    ],
  };
}

function rounded(): Task {
  const x = makePA();
  const Nr = Math.round(x.N), resB = x.beta - Nr * x.S0 * x.m / x.V;
  const exp = x.V * (1 + x.alpha + x.rf + resB * (x.rM - x.rf));
  return {
    text: p(`You hedge the market risk of your portfolio with ${x.idx} futures, but contracts trade only in whole numbers.`) + setup(x) +
      p(`You sell the nearest whole number of contracts. The index then ${x.rM >= 0 ? 'rises' : 'falls'} by ${pg(Math.abs(x.rM), 0)}; residuals are zero.`),
    parts: [
      num('Contracts sold (whole number)', Nr, 'n', 0),
      num('Remaining beta of the hedged position', resB, 'x', 4),
      num('Value of the hedged position after one year (€)', exp, 'eur', 0),
    ],
    sol: [
      sN(x) + ` Rounded: ${Nr}.`,
      `<b>Remaining beta:</b> β − ${FR('N × S<sub>0</sub> × multiplier', 'V')} = ${g(x.beta, 2)} − ${FR(`${Nr} × ${g(x.S0, 0)} × ${x.m}`, f(x.V, 0))} = ${f(resB, 4)}.`,
      `<b>Value:</b> V(1 + α + r<sub>f</sub> + β<sub>rem</sub>(r<sub>M</sub> − r<sub>f</sub>)) = ${f(x.V, 0)} × (1 + ${g(x.alpha, 4)} + ${g(x.rf, 4)} + ${f(resB, 4)} × (${g(x.rM, 2)} − ${g(x.rf, 4)})) = ${eur(exp)}.`,
    ],
  };
}

function parity(): Task {
  const [idx, lo, hi, st, m] = pick(IDX), S0 = grid(lo, hi, st), rf = grid(0.01, 0.05, 0.0025);
  const F = S0 * (1 + rf), dev = pick([-1, 1]) * grid(0.002, 0.012, 0.001), Fm = Math.round(F * (1 + dev));
  const gap = Fm - F, high = gap > 0;
  return {
    text: p(`The ${idx} stands at ${g(S0, 0)}. The one-year risk-free rate is ${pg(rf, 2)} and the index pays no dividends. A one-year futures contract (multiplier €${m}) trades at ${g(Fm, 0)}.`),
    parts: [
      num('Parity futures price F<sub>0</sub>', F, 'x', 2),
      num('Riskless profit per contract at maturity (€)', Math.abs(gap) * m, 'eur', 0),
      mcFixed('Which strategy earns it?', ['Borrow, buy the index, sell the futures', 'Short the index, lend the proceeds, buy the futures', 'No arbitrage: the price is fair'], high ? 0 : 1),
    ],
    sol: [
      `<b>Parity:</b> F<sub>0</sub> = S<sub>0</sub>(1 + r<sub>f</sub>) = ${g(S0, 0)} × ${g(1 + rf, 4)} = ${f(F, 2)}.`,
      `<b>Mispricing:</b> ${g(Fm, 0)} − ${f(F, 2)} = ${f(gap, 2)} points × €${m} = ${eur(Math.abs(gap) * m)} per contract.`,
      high ? '<b>Futures too expensive:</b> borrow S<sub>0</sub>, buy the index, sell the futures; at maturity deliver the index for F and repay S<sub>0</sub>(1 + r<sub>f</sub>).'
        : '<b>Futures too cheap:</b> short the index, lend the proceeds at r<sub>f</sub>, buy the futures; at maturity buy the index back at F and close the short.',
    ],
  };
}

const CONCEPTS: Concept[] = [
  { q: 'What are the steps of a portable alpha strategy?', a: 'Invest where you find alpha, hedge its systematic risk, then buy the exposure you want with passive products', w: ['Buy the index, sell alpha stocks, invest the rest risk-free', 'Lever the alpha portfolio until its beta is one', 'Diversify across many hedge funds'], why: 'Alpha is transferred from the sector where it is found to the asset class you finally want exposure to.' },
  { q: 'What does a pure play return after hedging with index futures?', a: 'α + r<sub>f</sub> + e', w: ['α only', 'r<sub>M</sub> + α', 'r<sub>f</sub> only'], why: 'The short futures remove β(r<sub>M</sub> − r<sub>f</sub>); you keep the risk-free return on the capital, alpha and the residual.' },
  { q: 'Why are the hedged proceeds independent of the market return?', a: 'The short futures gain exactly what the portfolio loses through its beta', w: ['Futures pay the risk-free rate', 'The portfolio has no beta', 'Alpha offsets market moves'], why: 'N × multiplier × S<sub>0</sub> = V·β, so the futures P&L equals −Vβ(r<sub>M</sub> − r<sub>f</sub>).' },
  { q: 'Which risk remains in a pure play even with a perfect hedge?', a: 'Firm-specific (residual) risk e', w: ['Market risk', 'Interest rate risk on the futures', 'No risk at all'], why: 'Hedging removes systematic risk only; the pure play is a bet on alpha and carries the residual.' },
  { q: 'F<sub>0</sub> > S<sub>0</sub>(1 + r<sub>f</sub>). What is the arbitrage?', a: 'Borrow at r<sub>f</sub>, buy the index, sell the futures', w: ['Short the index, lend, buy the futures', 'Buy both the index and the futures', 'None, futures can trade at any price'], why: 'You lock in F<sub>0</sub> − S<sub>0</sub>(1 + r<sub>f</sub>) at time 0 without risk.' },
  { q: 'A long-short (market-neutral) hedge fund wants equity market exposure for a client. The cheapest way is …', a: 'to buy index futures on top of the market-neutral book', w: ['to sell all short positions', 'to buy individual large caps', 'to raise leverage of the long book'], why: 'Passive exposure through futures or ETFs is cheap; the fund keeps its alpha engine untouched.' },
];

export const PA_MODEL: Model = {
  id: 'pa',
  name: 'Portable alpha',
  lecture: 'Lecture 6: Hedge funds',
  overview: overview({
    idea: 'Separate alpha from beta: keep the alpha you find, hedge away its market exposure with futures, and add exposure to whatever asset class you want.',
    steps: [
      'Invest wherever you find alpha: r<sub>P</sub> = α + r<sub>f</sub> + β(r<sub>M</sub> − r<sub>f</sub>) + e.',
      `Hedge its systematic risk: sell N = ${FR('V·β', 'S<sub>0</sub> × multiplier')} index futures.`,
      'Result (pure play): V(1 + α + r<sub>f</sub>) + V·e, beta zero.',
      'Port the alpha: buy futures on the target index, N = V·β<sub>target</sub>/(S<sub>0</sub> × multiplier). Return α + r<sub>f</sub> + β<sub>target</sub>(r<sub>target</sub> − r<sub>f</sub>).',
    ],
    formulas: ['Futures parity (no dividends): F<sub>0</sub> = S<sub>0</sub>(1 + r<sub>f</sub>)', 'Short futures P&L: N × multiplier × (F<sub>0</sub> − S<sub>1</sub>) = −Vβ(r<sub>M</sub> − r<sub>f</sub>) for an exact hedge'],
    rule: 'Hedging removes β(r<sub>M</sub> − r<sub>f</sub>), never r<sub>f</sub> and never alpha.',
    pitfalls: ['Forgetting β in the hedge ratio.', 'Thinking the hedged position earns only α: it also earns r<sub>f</sub>.', 'Sign of the futures P&L: the short gains when the index falls.'],
  }),
  types: [
    { key: 'pa.pure', name: 'Pure play: hedge and values', gen: pure },
    { key: 'pa.transfer', name: 'Transferring alpha to another index', gen: transfer },
    { key: 'pa.round', name: 'Whole contracts and remaining beta', gen: rounded },
    { key: 'pa.parity', name: 'Futures parity and arbitrage', gen: parity },
    { key: 'pa.concept', name: 'Concept questions', gen: () => conceptTask(CONCEPTS) },
  ],
};

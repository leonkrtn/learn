/* Financial Derivatives exam prep: generated exam groups in the style of the sample exam (Católica, 2011). Each case is
   one group: a scenario and numbered questions that build on each other (forward prices from a position's value, a
   tree, then values, deltas and a hedge), with sub-answers that are numbers or choices. Every number is computed from
   the case's own inputs; solutions show the working with those numbers. Areas follow the exam: forwards, futures and
   swaps; option prices, parity and strategies; binomial trees; structured products and hedging. */
import { chance, pick, rint, roundTo, rstep, shuffle } from '../../../lib/engine/gen-helpers';
import { numPrefs } from '../../../lib/numfmt';
import { bs, binom, fwdBookDraw, divNodeDraw, strikeNear } from '../generators';
import { greeks } from '../greeks';

export type Unit = 'eur' | 'n' | 'pct' | 'm' | 'msh';
export type NumSub = { k: 'num'; label: string; ans: number; unit: Unit; d?: number };
export type McSub = { k: 'mc'; label?: string; opts: string[]; correct: number };
export type Sub = NumSub | McSub;
export type CaseQ = { text: string; subs: Sub[]; sol: string; fig?: string };
export type Case = { fam: string; title: string; intro: string; qs: CaseQ[] };
export type AreaId = 'fwd' | 'opt' | 'tree' | 'struct';
export type Family = { id: string; area: AreaId; name: string; gen: () => Case };

export const AREAS: { id: AreaId; name: string }[] = [
  { id: 'fwd', name: 'Forwards, futures and swaps' },
  { id: 'opt', name: 'Option prices, parity and strategies' },
  { id: 'tree', name: 'Binomial trees' },
  { id: 'struct', name: 'Structured products, Greeks and hedging' },
];

// ---------------------------------------------------------------------------------------------------------------
// Formatting (decimal comma when the user chose it under Settings → Display)
// ---------------------------------------------------------------------------------------------------------------

const comma = () => { try { return numPrefs().sep === 'comma'; } catch { return false; } };
/** A number with d decimals, thousands spaced, a real minus sign. */
export function F(x: number, d = 2): string {
  if (!Number.isFinite(x)) return String(x);
  if (Math.abs(x) < 0.5 * 10 ** -d) x = 0;
  const [i, f] = Math.abs(x).toFixed(d).split('.');
  return (x < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (f ? (comma() ? ',' : '.') + f : '');
}
/** Up to d decimals, trailing zeros dropped (for inputs such as 0.5 or 12). */
export const Fs = (x: number, d = 2) => { const s = F(x, d); return s.includes(',') || s.includes('.') ? s.replace(/[.,]?0+$/, '') : s; };
export const E = (x: number, d = 2) => (x < 0 ? '−€' : '€') + F(Math.abs(x), d);
export const Pc = (x: number, d = 2) => F(x * 100, d) + '%';
const M = (x: number, d = 2) => E(x, d) + 'm';
const mo = (m: number) => (m === 12 ? '1 year' : m % 12 === 0 ? m / 12 + ' years' : m === 1 ? '1 month' : m + ' months');
const per = (n: number, unit: 'week' | 'month') => (n === 1 ? '1 ' + unit : n + ' ' + unit + 's');
const p = (s: string) => '<p>' + s + '</p>';
const ol = (a: string[]) => '<ol>' + a.map(x => '<li>' + x + '</li>').join('') + '</ol>';
const ex = (x: string) => 'e<sup>' + x + '</sup>';
function table(head: string[], rows: string[][]): string {
  return '<div class="tscroll"><table class="tbl"><thead><tr>' + head.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map(r => '<tr>' + r.map((c, i) => (i ? '<td class="n">' : '<th>') + c + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</tbody></table></div>';
}
const num = (label: string, ans: number, unit: Unit, d?: number): NumSub => ({ k: 'num', label, ans, unit, d });
/** A choice with the right option first in `opts`; the options are shuffled. */
function mc(opts: string[], label?: string): McSub {
  const order = shuffle(opts.map((_, i) => i));
  return { k: 'mc', label, opts: order.map(i => opts[i]), correct: order.indexOf(0) };
}

// ---------------------------------------------------------------------------------------------------------------
// Figures: payoff lines and trees
// ---------------------------------------------------------------------------------------------------------------

/** Piecewise-linear payoff plot from 0 to xmax with labelled kinks. */
export function plot(f: (x: number) => number, kinks: number[], xmax: number, xl = 'S<tspan dy="4" font-size="10">T</tspan>'): string {
  const W = 600, H = 260, L = 64, R = 20, T = 18, B = 34;
  const xs = [0, ...kinks.filter(k => k > 0 && k < xmax), xmax], ys = xs.map(f);
  const lo = Math.min(0, ...ys), hi = Math.max(0, ...ys), span = hi - lo || 1;
  const X = (x: number) => Math.round(L + (x / xmax) * (W - L - R)), Y = (y: number) => Math.round(T + ((hi - y) / span) * (H - T - B));
  const pts = xs.map((x, i) => X(x) + ',' + Y(ys[i])).join(' ');
  // Labels that would overlap a neighbour's are dropped; a zero crossing only gets its share price.
  let lastX = -1e9, lastY = -1e9;
  const lab = xs.slice(1, -1).map((x, i) => {
    const y = ys[i + 1], zero = Math.abs(y) < 1e-9, showX = X(x) - lastX >= 44, showY = !zero && (X(x) - lastY >= 56);
    if (showX) lastX = X(x);
    if (showY) lastY = X(x);
    return `<circle cx="${X(x)}" cy="${Y(y)}" r="3.5"/>` +
      (showY ? `<text x="${X(x)}" y="${Y(y) + (y >= (hi + lo) / 2 ? -9 : 17)}" text-anchor="middle" font-size="12" fill="#111">${F(y)}</text>` : '') +
      `<line x1="${X(x)}" y1="${Y(0)}" x2="${X(x)}" y2="${Y(y)}" stroke="#d6d6d6" stroke-dasharray="3 3"/>` +
      (showX ? `<text x="${X(x)}" y="${H - 14}" text-anchor="middle" font-size="12" fill="#5f5f5f">${Fs(x)}</text>` : '');
  }).join('');
  return `<svg class="plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="Payoff diagram">` +
    `<line x1="${L}" y1="${Y(0)}" x2="${W - R}" y2="${Y(0)}" stroke="#111"/><line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="#111"/>` +
    `<text x="${W - R}" y="${Y(0) - 6}" text-anchor="end" font-size="12" fill="#5f5f5f">${xl}</text>` +
    `<text x="${L - 6}" y="${Y(ys[0]) + 4}" text-anchor="end" font-size="12" fill="#111">${F(ys[0])}</text>` +
    `<polyline points="${pts}" fill="none" stroke-width="2.2"/>${lab}</svg>`;
}

/** A tree as columns of node boxes (each node: lines of text). */
export function treeFig(cols: string[][][], heads: string[]): string {
  return `<div class="tree" style="grid-template-columns: repeat(${cols.length}, minmax(0, 1fr))">` +
    heads.map(h => `<div class="th">${h}</div>`).join('') +
    cols.map(c => `<div class="col">${c.map(n => `<div class="node">${n.join('<br>')}</div>`).join('')}</div>`).join('') + '</div>';
}

// ---------------------------------------------------------------------------------------------------------------
// Forwards, futures and swaps
// ---------------------------------------------------------------------------------------------------------------

/** Group I of the sample exam: a book of forwards, the implied carry yield, its value, its payoff line and the hedge. */
function caseBook(): Case {
  const m = fwdBookDraw(), A = m.A, big = m.vg === 1, money = (x: number) => (big ? E(x, 0) : E(x));
  const idx = A.name === 'a stock index', T1 = mo(m.m1), T2 = mo(m.m2), e1 = Math.exp(m.r * m.T1);
  const intro = p(`A trader deals in forward contracts on ${A.name}. Each contract is on one ${A.unit}. The trader currently holds:`) +
    '<ul>' + [
      `${m.n1} long positions for delivery in ${T1} with a delivery price of ${money(m.K1)}, opened ${mo(m.age1)} ago. The current market value of this position is ${money(m.V1)}.`,
      `${m.n2} long positions for delivery in ${T2} with a delivery price of ${money(m.K2)}, opened ${mo(m.age2)} ago.`,
      m.same ? `${m.n3} short positions for delivery in ${T2}, opened on the same day as the previous ones.` : `${m.n3} short positions for delivery in ${T2} with a delivery price of ${money(m.K3)}.`,
    ].map(x => '<li>' + x + '</li>').join('') + '</ul>' +
    p(`${idx ? 'The index stands at' : `The spot price of ${A.name} is`} ${money(m.S)}. The ${A.yName} is constant; the risk-free rate is ${Pc(m.r)} a year with continuous compounding.`);
  const et = Math.exp(-m.y * m.tau), er = Math.exp(-m.r * m.tau);
  const qs: CaseQ[] = [
    { text: `What has been happening to the forward price for delivery in ${T1} since the first position was opened?`,
      subs: [mc([m.F1 > m.K1 ? 'It has risen' : 'It has fallen', m.F1 > m.K1 ? 'It has fallen' : 'It has risen', 'It has not changed', 'It cannot be told from the data'])],
      sol: p(`The contracts locked in ${money(m.K1)}; a contract for the same date would lock in ${F(m.F1, 4)} today (next question), so the price has ${m.F1 > m.K1 ? 'risen' : 'fallen'}. ${m.V1 > 0 ? 'The long position has a positive value, which says the same.' : 'The long position has a negative value, which says the same.'}`) },
    { text: `What is currently the forward price for delivery in ${T1}?`, subs: [num('Forward price', m.F1, 'eur', 4)],
      sol: p(`V = n(F − K)${ex('−rT')}, so F = K + V${ex('rT')}/n = ${F(m.K1)} + ${F(m.V1)} × ${F(e1, 6)}/${m.n1} = <b>${F(m.F1, 4)}</b>.`) },
    { text: `What is the ${A.yName}?`, subs: [num(A.yName[0].toUpperCase() + A.yName.slice(1), m.y * 100, 'pct')],
      sol: p(`F = S${ex('(r − y)T')} gives y = r − ln(F/S)/T = ${F(m.r, 4)} − ln(${F(m.F1, 4)}/${F(m.S)})/${F(m.T1, 4)} = ${F(m.r, 4)} − (${F(Math.log(m.F1 / m.S), 6)})/${F(m.T1, 4)} = <b>${Pc(m.y)}</b>.`) },
    { text: `What is currently the forward price for delivery in ${T2}?`, subs: [num('Forward price', m.F2, 'eur', 4)],
      sol: p(`F = ${F(m.S)} × ${ex(`(${F(m.r, 4)} − ${F(m.y, 4)}) × ${F(m.T2, 4)}`)} = ${F(m.S)} × ${F(Math.exp((m.r - m.y) * m.T2), 6)} = <b>${F(m.F2, 4)}</b>.`) },
    { text: 'What should be the current market value of the trader’s overall position?', subs: [num('Value', m.V, 'eur')],
      sol: p(`Long ${T2}: ${m.n2} × (${F(m.F2, 4)} − ${F(m.K2)}) × ${F(m.dT2, 6)} = ${F(m.VB, 4)}. Short ${T2}${m.same ? ' (same day as the long ones, so the same delivery price ' + F(m.K3) + ')' : ''}: −${m.n3} × (${F(m.F2, 4)} − ${F(m.K3)}) × ${F(m.dT2, 6)} = ${F(m.VC, 4)}. Total ${F(m.V1)} + ${F(m.VB, 4)} + ${F(m.VC, 4)} = <b>${F(m.V, 4)}</b>.`) },
    { text: `Plot the value of the overall position in ${T1} as a function of the spot price then. Give the numbers that characterise the plot.`,
      subs: [num('Slope', m.a, 'n', 4), num('Value if the spot price were zero', m.b, 'eur'), num('Spot price at which the position is worth zero', m.be, 'eur')],
      sol: p(`In ${T1} the first contracts pay ${m.n1}(S − ${F(m.K1)}). The others are worth (${m.n2}(F − ${F(m.K2)}) − ${m.n3}(F − ${F(m.K3)}))${ex('−rτ')} with τ = ${F(m.tau, 4)} and F = S${ex('(r − y)τ')}, so F${ex('−rτ')} = S${ex('−yτ')} = ${F(et, 6)} S.`) +
        p(`Slope ${m.n1} + (${m.n2} − ${m.n3}) × ${F(et, 6)} = <b>${F(m.a, 4)}</b>; intercept −${m.n1} × ${F(m.K1)} − (${m.n2} × ${F(m.K2)} − ${m.n3} × ${F(m.K3)}) × ${F(er, 6)} = <b>${F(m.b, 2)}</b>; zero at S = ${F(-m.b, 2)}/${F(m.a, 4)} = <b>${F(m.be)}</b>.`),
      fig: plot(x => m.a * x + m.b, [m.be], Math.max(m.be * 1.6, m.S * 1.4), 'S in ' + T1) },
    { text: 'What additional positions should the trader take today in forward contracts to eliminate the exposure to the price of the asset?',
      subs: [num(`Contracts for ${T1} (negative = short)`, m.h1, 'n', 0), num(`Contracts for ${T2} (negative = short)`, m.h2, 'n', 0)],
      sol: p(`Offset the net position at each date: ${m.n1} long for ${T1} → <b>${m.h1}</b>; ${m.n2} long − ${m.n3} short = ${m.net} for ${T2} → <b>${m.h2}</b>. New contracts cost nothing today.`) },
    { text: 'What annual rate of return should the trader expect on the overall position over the next months, after taking these additional positions?',
      subs: [num('Return (continuous, a year)', m.r * 100, 'pct')],
      sol: p(`The hedged book no longer depends on the price of the asset: it is riskless and earns the risk-free rate, <b>${Pc(m.r)}</b>.`) },
  ];
  return { fam: 'fwd.book', title: 'Forward book: implied yield, value and hedge', intro, qs };
}

/** Cash-and-carry arbitrage against a dealer's quote, then a hedge with futures (minimum variance or beta). */
function caseCarry(): Case {
  for (;;) {
    const kind = pick(['gold', 'index', 'fx'] as const), r = rstep(0.02, 0.06, 0.005), m = pick([3, 4, 6, 9, 12]), T = m / 12;
    const S = kind === 'gold' ? rstep(1500, 2400, 10) : kind === 'index' ? rstep(2500, 5000, 50) : rstep(0.8, 1.6, 0.0005);
    const c = kind === 'gold' ? rstep(0.002, 0.012, 0.001) : kind === 'index' ? rstep(0.01, 0.045, 0.0025) : rstep(0.0, 0.08, 0.0025);
    const carry = kind === 'gold' ? r + c : r - c, Fair = S * Math.exp(carry * T);
    const dir = chance(0.5) ? 1 : -1, g = kind === 'fx' ? 0.0001 : 1, Fq = roundTo(Fair * (1 + dir * rstep(0.008, 0.03, 0.001)), g);
    const gain = Math.abs(Fq - Fair), d = kind === 'fx' ? 4 : 2;
    if (gain < 3 * g) continue;
    const what = kind === 'gold' ? 'an ounce of gold' : kind === 'index' ? 'one unit of a stock index (€1 per point)' : 'one US dollar (price in euros)';
    const cTxt = kind === 'gold' ? `Storage costs ${Pc(c)} of the gold price a year (continuous).` : kind === 'index' ? `The index has a dividend yield of ${Pc(c)} (continuous).` : `The US dollar risk-free rate is ${Pc(c)}.`;
    const formula = kind === 'gold' ? `S${ex('(r + u)T')}` : kind === 'index' ? `S${ex('(r − q)T')}` : `S${ex('(r − r<sub>f</sub>)T')}`;
    const high = Fq > Fair;
    const strat = high
      ? ['Borrow, buy the asset spot, hold it (paying storage or receiving income) and sell it forward at the quote', 'Sell the asset short, invest the proceeds and buy it forward at the quote', 'Buy forward at the quote and buy the asset spot', 'There is no arbitrage: forward quotes may differ from spot prices']
      : ['Sell the asset short, invest the proceeds and buy it forward at the quote', 'Borrow, buy the asset spot, hold it and sell it forward at the quote', 'Sell forward at the quote and sell the asset short', 'There is no arbitrage: forward quotes may differ from spot prices'];
    // Hedge part
    const beta = chance(0.5);
    let hedgeIntro: string, hq: CaseQ[];
    if (beta) {
      const V = pick([5, 10, 20, 40, 50]) * 1e6, b = rstep(0.6, 1.6, 0.05), bT = pick([0, 0.5, b > 1 ? 0.8 : 1.2]), Fx = rstep(3000, 5000, 50), mult = pick([10, 25, 50]);
      const n = (bT - b) * V / (Fx * mult);
      hedgeIntro = p(`A fund manager holds a share portfolio worth ${M(V / 1e6, 0)} with a beta of ${Fs(b)}. Index futures trade at ${F(Fx, 0)} points; one contract is on €${mult} per point.`);
      hq = [
        { text: `How many index futures should the manager trade to bring the portfolio’s beta to ${Fs(bT)} (positive = buy, negative = sell)?`, subs: [num('Futures contracts', n, 'n', 1)],
          sol: p(`n = (β* − β)V/(F × multiplier) = (${Fs(bT)} − ${Fs(b)}) × ${F(V, 0)}/(${F(Fx, 0)} × ${mult}) = <b>${F(n, 1)}</b>.`) },
        { text: 'Which statement about this hedge is right?', subs: [mc([bT === 0 ? 'The hedged portfolio should earn about the risk-free rate, plus or minus the stock-specific return' : 'The portfolio keeps part of its market risk and its stock-specific risk', 'The hedge also removes the stock-specific risk of the portfolio', 'The hedge needs no rebalancing however prices move', 'The futures position costs the value of the portfolio today'])],
          sol: p('Index futures only remove market (beta) risk; the risk of the particular shares remains, and the hedge has to be adjusted as the portfolio value and beta change. Futures cost nothing to enter apart from margin.') },
      ];
    } else {
      const Q = pick([200, 500, 1000, 2000]) * 1000, size = pick([5000, 10000, 25000, 50000]), sS = rstep(0.02, 0.07, 0.005), sF = rstep(0.02, 0.08, 0.005), rho = rstep(0.6, 0.97, 0.01);
      const h = rho * sS / sF, n = h * Q / size;
      hedgeIntro = p(`A company will need ${F(Q, 0)} units of a related commodity in three months and hedges with futures on a similar commodity (one contract on ${F(size, 0)} units). Over three months the standard deviation of the change in the spot price is ${Fs(sS, 3)}, that of the futures price ${Fs(sF, 3)}, and their correlation ${Fs(rho)}.`);
      hq = [
        { text: 'What is the minimum-variance hedge ratio, and how many contracts should the company buy?', subs: [num('Hedge ratio', h, 'n', 4), num('Contracts (before rounding)', n, 'n', 1)],
          sol: p(`h* = ρσ<sub>S</sub>/σ<sub>F</sub> = ${Fs(rho)} × ${Fs(sS, 3)}/${Fs(sF, 3)} = <b>${F(h, 4)}</b>; contracts = h* × ${F(Q, 0)}/${F(size, 0)} = <b>${F(n, 1)}</b> (long, since it will buy).`) },
        { text: 'Why does this hedge not lock in the price exactly?', subs: [mc(['Basis risk: the commodity hedged and the futures’ underlying are not the same and their prices are not perfectly correlated', 'Because futures are marked to market every day, which changes the final price', 'Because the company should have sold futures instead', 'Because the hedge ratio is above one'])],
          sol: p(`With a correlation of ${Fs(rho)} the hedge removes ${Pc(rho * rho, 0)} of the variance; the rest is basis risk.`) },
      ];
    }
    const intro = p(`The spot price of ${what} is ${kind === 'fx' ? '€' + F(S, 4) : E(S, kind === 'index' ? 0 : 2)}. ${cTxt} The risk-free rate in euros is ${Pc(r)} a year with continuous compounding. A dealer quotes a ${mo(m)} forward price of ${kind === 'fx' ? '€' + F(Fq, 4) : E(Fq, kind === 'index' ? 0 : 2)}.`) + hedgeIntro;
    const qs: CaseQ[] = [
      { text: `What is the fair ${mo(m)} forward price?`, subs: [num('Forward price', Fair, 'eur', d)],
        sol: p(`F = ${formula} = ${F(S, d)} × ${ex(`${F(carry, 4)} × ${F(T, 4)}`)} = ${F(S, d)} × ${F(Math.exp(carry * T), 6)} = <b>${F(Fair, d)}</b>.`) },
      { text: 'Is there an arbitrage opportunity? How would you exploit it?', subs: [mc(strat)],
        sol: p(`The quote is ${high ? 'above' : 'below'} the fair price, so ${high ? 'the forward is too expensive: sell it and carry the asset (cash and carry)' : 'the forward is too cheap: buy it and short the asset (reverse cash and carry)'}.${kind !== 'gold' ? ` Buy or sell ${F(Math.exp(-c * T), 4)} units today, so that the income received or paid grows them to one unit at maturity.` : ''}`) },
      { text: 'What riskless profit does the strategy earn per unit at maturity?', subs: [num('Profit at maturity', gain, 'eur', d)],
        sol: p(`|${F(Fq, d)} − ${F(Fair, d)}| = <b>${F(gain, d)}</b> per unit: the forward price locked in against the cost of carrying the asset.`) },
      ...hq,
    ];
    return { fam: 'fwd.carry', title: 'Forward pricing, arbitrage and hedging with futures', intro, qs };
  }
}

/** Interest rate swap: value of an existing swap from zero rates, the par swap rate and a forward rate. */
function caseSwap(): Case {
  const n = rint(3, 5), z0 = rstep(0.015, 0.04, 0.0025), z = Array.from({ length: n }, (_, i) => z0 + i * rstep(0.001, 0.004, 0.0005));
  const L = pick([10, 20, 50, 100]), c = roundTo(rstep(0.01, 0.06, 0.0025), 0.0025), Pd = z.map((x, i) => Math.exp(-x * (i + 1)));
  const sumP = Pd.reduce((a, b) => a + b, 0), Bfix = c * L * sumP + L * Pd[n - 1], Vpay = L - Bfix, swr = (1 - Pd[n - 1]) / sumP, f12 = 2 * z[1] - z[0];
  const pay = chance(0.5);
  const intro = p(`Continuously compounded zero rates are ${z.map((x, i) => `${Pc(x)} for ${i + 1} year${i ? 's' : ''}`).join(', ')}.`) +
    p(`Some time ago a company entered an interest rate swap with a notional of ${M(L, 0)}: it ${pay ? 'pays' : 'receives'} a fixed rate of ${Pc(c)} a year and ${pay ? 'receives' : 'pays'} the 12-month floating rate, with annual payments. ${n} payments remain; the floating rate has just been reset. Amounts in € million.`);
  const qs: CaseQ[] = [
    { text: 'What are the discount factors for the payment dates?', subs: Pd.map((x, i) => num(`${i + 1} year${i ? 's' : ''}`, x, 'n', 4)),
      sol: p(Pd.map((x, i) => `${ex(`−${F(z[i], 4)} × ${i + 1}`)} = ${F(x, 6)}`).join('; ') + '.') },
    { text: 'What is the value of the fixed-rate leg (as a bond)?', subs: [num('Fixed leg', Bfix, 'm')],
      sol: p(`Coupons ${F(c * L, 4)} each year plus ${F(L, 0)} at the end: ${F(c * L, 4)} × ${F(sumP, 6)} + ${F(L, 0)} × ${F(Pd[n - 1], 6)} = <b>${F(Bfix, 4)}</b>.`) },
    { text: 'What is the value of the floating-rate leg?', subs: [num('Floating leg', L, 'm')],
      sol: p(`Right after a reset a floating-rate bond is worth par: <b>${F(L, 0)}</b>.`) },
    { text: 'What is the value of the swap for the company?', subs: [num('Value of the swap', pay ? Vpay : -Vpay, 'm')],
      sol: p(`${pay ? 'Paying fixed and receiving floating: B<sub>float</sub> − B<sub>fix</sub>' : 'Receiving fixed and paying floating: B<sub>fix</sub> − B<sub>float</sub>'} = ${pay ? `${F(L, 0)} − ${F(Bfix, 4)}` : `${F(Bfix, 4)} − ${F(L, 0)}`} = <b>${F(pay ? Vpay : -Vpay, 4)}</b>.`) },
    { text: `What fixed rate would make a new ${n}-year swap worth zero today?`, subs: [num('Swap rate (annual payments)', swr * 100, 'pct')],
      sol: p(`c* = (1 − P<sub>${n}</sub>)/ΣP<sub>i</sub> = (1 − ${F(Pd[n - 1], 6)})/${F(sumP, 6)} = <b>${Pc(swr)}</b>.`) },
    { text: 'Since the swap was agreed, interest rates for its remaining life have …', subs: [mc([swr > c ? `risen: the swap rate is now above ${Pc(c)}` : `fallen: the swap rate is now below ${Pc(c)}`, swr > c ? `fallen: the swap rate is now below ${Pc(c)}` : `risen: the swap rate is now above ${Pc(c)}`, 'not changed, since the swap value is not zero', 'it cannot be told without the old zero rates'])],
      sol: p(`Today's swap rate ${Pc(swr)} is ${swr > c ? 'above' : 'below'} the fixed rate of ${Pc(c)}, so rates have ${swr > c ? 'risen' : 'fallen'}; the fixed-rate payer ${swr > c ? 'gains' : 'loses'}.`) },
    { text: 'What is the continuously compounded forward rate for the second year?', subs: [num('Forward rate', f12 * 100, 'pct')],
      sol: p(`f<sub>1,2</sub> = (2 × ${F(z[1], 4)} − ${F(z[0], 4)})/1 = <b>${Pc(f12)}</b>.`) },
  ];
  return { fam: 'fwd.swap', title: 'Interest rate swap: value, swap rate and forward rate', intro, qs };
}

// ---------------------------------------------------------------------------------------------------------------
// Option prices, parity and strategies
// ---------------------------------------------------------------------------------------------------------------

type Leg = { kind: 'c' | 'p'; X: number; q: number };
const legPay = (l: Leg, s: number) => l.q * (l.kind === 'c' ? Math.max(s - l.X, 0) : Math.max(l.X - s, 0));
const legsPay = (ls: Leg[], s: number) => ls.reduce((a, l) => a + legPay(l, s), 0);
/** First zero of a piecewise-linear function, scanning the segments between the points (and beyond the last). */
function rootOf(f: (x: number) => number, pts: number[]): number {
  const xs = [...pts, pts[pts.length - 1] * 4 + 10];
  for (let i = 0; i + 1 < xs.length; i++) { const a = f(xs[i]), b = f(xs[i + 1]); if (a === 0) return xs[i]; if (a * b < 0) return xs[i] + (xs[i + 1] - xs[i]) * (-a) / (b - a); }
  return NaN;
}
const legText = (l: Leg) => `${Math.abs(l.q)} ${l.q > 0 ? 'long' : 'short'} ${l.kind === 'c' ? 'call' : 'put'}${Math.abs(l.q) > 1 ? 's' : ''} (X = ${Fs(l.X)})`;

/** Group II: the table of option prices, intrinsic and time values and lower limits, the arbitrage and a portfolio payoff. */
function caseTable(): Case {
  for (;;) {
    const S = rstep(8, 60, 1), step = S < 20 ? pick([2, 3]) : S < 40 ? pick([4, 5]) : pick([5, 10]), X = [S - step, S, S + step];
    const r = rstep(0.02, 0.06, 0.005), T = 0.25, sig = rstep(0.2, 0.45, 0.05), PV = X.map(x => x * Math.exp(-r * T));
    const c = X.map(x => +bs(S, x, T, r, sig).c.toFixed(3)), pr = X.map((x, i) => +(c[i] - S + PV[i]).toFixed(3));
    if (Math.min(...c, ...pr) < 0.03) continue;
    // Given cells: one price per strike, plus both prices at the strike with the faulty pair.
    const bad = rint(0, 2), shift = +(rstep(0.06, 0.25, 0.01) * (chance(0.5) ? 1 : -1) * Math.max(1, step / 3)).toFixed(3);
    const pBad = +(pr[bad] + shift).toFixed(3);
    if (pBad < Math.max(PV[bad] - S, 0) + 0.02) continue;
    const givenC = X.map((_, i) => i === bad || i !== (bad + 1) % 3), givenP = X.map((_, i) => i === bad || i === (bad + 1) % 3);
    const P = pr.map((v, i) => (i === bad ? pBad : v));
    // Blanks filled by parity from the given price.
    const cF = X.map((_, i) => (givenC[i] ? c[i] : P[i] + S - PV[i])), pF = X.map((_, i) => (givenP[i] ? P[i] : c[i] - S + PV[i]));
    const intrC = X.map(x => Math.max(S - x, 0)), intrP = X.map(x => Math.max(x - S, 0));
    const lowC = PV.map(v => Math.max(S - v, 0)), lowP = PV.map(v => Math.max(v - S, 0));
    const fair = P[bad] + S - PV[bad], callCheap = c[bad] < fair, gain = Math.abs(fair - c[bad]);
    // A portfolio of options at the two lower strikes, net long so that it carries a downside risk.
    const legs: Leg[] = [
      { kind: 'p', X: X[0], q: -rint(4, 12) }, { kind: 'c', X: X[0], q: rint(8, 20) }, { kind: 'c', X: X[1], q: -rint(2, 14) }, { kind: 'p', X: X[1], q: rint(1, 8) },
    ];
    // Slopes: below X0 both puts pay (short puts gain as S rises); between the strikes the X0 puts have expired
    // worthless and the X0 calls pay; above X1 the X1 puts are gone and the short X1 calls pay.
    const f = (s: number) => legsPay(legs, s), s0 = -legs[0].q - legs[3].q, s1 = legs[1].q - legs[3].q, s2 = legs[1].q + legs[2].q;
    const pay0 = f(0);
    if (s0 <= 0 || s1 <= 0 || s2 <= 0 || pay0 >= 0 || f(X[1]) <= 0) continue;
    const be = rootOf(f, [0, X[0], X[1]]);
    const head = ['Strike', 'Call price', 'Call intrinsic', 'Call time value', 'Call lower limit', 'Put price', 'Put intrinsic', 'Put time value', 'Put lower limit'];
    const rows = X.map((x, i) => [Fs(x), givenC[i] ? F(c[i], 3) : '', '', '', '', givenP[i] ? F(P[i], 3) : '', '', '', '']);
    const intro = p(`Information on European options on the shares of a company that pays no dividends over the next 3 months; each option is on one share and matures in 3 months:`) + table(head, rows) +
      p(`One share trades at ${E(S, 0)}; the risk-free rate is ${Pc(r)} a year with continuous compounding.`) +
      p(`A trader holds this portfolio of 3-month European options: ${legs.map(legText).join('; ')}.`);
    const fill = X.map((x, i) => [Fs(x), F(cF[i], 3), F(intrC[i], 2), F(cF[i] - intrC[i], 3), F(lowC[i], 3), F(pF[i], 3), F(intrP[i], 2), F(pF[i] - intrP[i], 3), F(lowP[i], 3)]);
    const blankC = X.findIndex((_, i) => !givenC[i]), blankP = X.findIndex((_, i) => !givenP[i]);
    const qs: CaseQ[] = [
      { text: 'Fill in the blank cells of the table. Give in particular:',
        subs: [num(`Call price, X = ${Fs(X[blankC])}`, cF[blankC], 'eur', 3), num(`Put price, X = ${Fs(X[blankP])}`, pF[blankP], 'eur', 3), num(`Call lower limit, X = ${Fs(X[1])}`, lowC[1], 'eur', 3), num(`Put lower limit, X = ${Fs(X[2])}`, lowP[2], 'eur', 3), num(`Put time value, X = ${Fs(X[2])}`, pF[2] - intrP[2], 'eur', 3)],
        sol: p(`Missing prices from put-call parity, c = p + S − X${ex('−rT')}: call at ${Fs(X[blankC])}: ${F(P[blankC], 3)} + ${F(S, 0)} − ${F(PV[blankC], 4)} = ${F(cF[blankC], 3)}; put at ${Fs(X[blankP])}: ${F(c[blankP], 3)} − ${F(S, 0)} + ${F(PV[blankP], 4)} = ${F(pF[blankP], 3)}. Intrinsic value max(S − X, 0) or max(X − S, 0); time value = price − intrinsic value; lower limits max(S − X${ex('−rT')}, 0) and max(X${ex('−rT')} − S, 0).`) + table(head, fill) },
      { text: 'Do you see any arbitrage opportunity? Which one exactly?', subs: [mc([`The call and the put with X = ${Fs(X[bad])} are inconsistent with put-call parity`, ...X.filter((_, i) => i !== bad).map(x => `The call and the put with X = ${Fs(x)} are inconsistent with put-call parity`), 'No: every price respects its lower limit'])],
        sol: p(`At X = ${Fs(X[bad])} both prices are given. Parity requires c = p + S − X${ex('−rT')} = ${F(P[bad], 3)} + ${F(S, 0)} − ${F(PV[bad], 4)} = ${F(fair, 4)}, but the call trades at ${F(c[bad], 3)}. Every price is above its lower limit, so the limits alone do not show it.`) },
      { text: 'How would you set up a strategy to profit from it, and what does it earn today per option?',
        subs: [mc(callCheap ? ['Buy the call, sell the put, sell the share short and invest the present value of the strike', 'Sell the call, buy the put, buy the share and borrow the present value of the strike', 'Buy the call and the put', 'Sell the call and buy the share'] : ['Sell the call, buy the put, buy the share and borrow the present value of the strike', 'Buy the call, sell the put, sell the share short and invest the present value of the strike', 'Buy the call and the put', 'Buy the call and sell the share short']),
          num('Riskless profit today', gain, 'eur', 3)],
        sol: p(`The call is ${callCheap ? 'cheap' : 'expensive'} relative to the synthetic call (put + share − bond). ${callCheap ? `Buy call −${F(c[bad], 3)}, sell put +${F(P[bad], 3)}, short share +${F(S, 0)}, deposit PV(X) −${F(PV[bad], 4)}` : `Sell call +${F(c[bad], 3)}, buy put −${F(P[bad], 3)}, buy share −${F(S, 0)}, borrow PV(X) +${F(PV[bad], 4)}`}: today <b>${F(gain, 3)}</b>, at maturity zero in every state.`) },
      { text: 'Plot the payoff of the trader’s portfolio at maturity as a function of the share price, ignoring the initial cash flows. Give the numbers that characterise the plot.',
        subs: [num('Payoff if S<sub>T</sub> = 0', pay0, 'eur'), num(`Payoff at S<sub>T</sub> = ${Fs(X[0])}`, f(X[0]), 'eur'), num(`Payoff at S<sub>T</sub> = ${Fs(X[1])}`, f(X[1]), 'eur'), num(`Slope between ${Fs(X[0])} and ${Fs(X[1])}`, s1, 'n', 0), num(`Slope above ${Fs(X[1])}`, s2, 'n', 0)],
        sol: p(`Below ${Fs(X[0])} both puts pay: the ${-legs[0].q} short puts give slope +${-legs[0].q}, the ${legs[3].q} long puts −${legs[3].q}, so slope ${s0}, and the payoff at zero is ${-legs[0].q} × (−${Fs(X[0])}) + ${legs[3].q} × ${Fs(X[1])} = ${F(pay0)}. Between the strikes the ${Fs(X[0])} puts expire worthless and the ${legs[1].q} calls pay: slope ${legs[1].q} − ${legs[3].q} = ${s1}. Above ${Fs(X[1])} the long puts are gone and the ${-legs[2].q} short calls pay out: slope ${legs[1].q} − ${-legs[2].q} = ${s2}. Payoffs at the kinks ${F(f(X[0]))} and ${F(f(X[1]))}.`),
        fig: plot(f, [be, X[0], X[1]], X[2] + step) },
      { text: 'What downside risk is the trader exposed to?', subs: [mc([`A loss if the share price ends below ${F(be)}; at most ${F(-pay0)} if it falls to zero`, 'Unlimited losses if the share price rises', 'None: the payoff is never negative', `A loss only if the share price ends exactly at ${Fs(X[1])}`])],
        sol: p(`The payoff rises with the share price everywhere and is ${F(pay0)} at S<sub>T</sub> = 0, so the trader loses if the price ends below ${F(be)}.`) },
    ];
    return { fam: 'opt.table', title: 'Option table, parity arbitrage and a portfolio of options', intro, qs };
  }
}

const STRATS: { name: string; view: string; legs: (a: number, b: number, c: number) => Leg[] }[] = [
  { name: 'bull spread with calls', view: 'a moderate rise', legs: (a, b) => [{ kind: 'c', X: a, q: 1 }, { kind: 'c', X: b, q: -1 }] },
  { name: 'bear spread with puts', view: 'a moderate fall', legs: (a, b) => [{ kind: 'p', X: b, q: 1 }, { kind: 'p', X: a, q: -1 }] },
  { name: 'long straddle', view: 'a large move in either direction', legs: (a, b) => [{ kind: 'c', X: b, q: 1 }, { kind: 'p', X: b, q: 1 }] },
  { name: 'long strangle', view: 'a large move in either direction', legs: (a, b, c) => [{ kind: 'p', X: a, q: 1 }, { kind: 'c', X: c, q: 1 }] },
  { name: 'butterfly spread with calls', view: 'little movement', legs: (a, b, c) => [{ kind: 'c', X: a, q: 1 }, { kind: 'c', X: b, q: -2 }, { kind: 'c', X: c, q: 1 }] },
  { name: 'strap', view: 'a large move, more likely up', legs: (a, b) => [{ kind: 'c', X: b, q: 2 }, { kind: 'p', X: b, q: 1 }] },
  { name: 'strip', view: 'a large move, more likely down', legs: (a, b) => [{ kind: 'c', X: b, q: 1 }, { kind: 'p', X: b, q: 2 }] },
];
const VIEWS = ['a moderate rise', 'a moderate fall', 'a large move in either direction', 'little movement'];

/** A trading strategy from quoted prices: cost, profit at a price, maximum profit and loss, break-evens. */
function caseStrategy(): Case {
  for (;;) {
    const st = pick(STRATS), S = rstep(20, 100, 2), step = S < 50 ? 5 : 10, b = Math.round(S / step) * step, a = b - step, c = b + step;
    const r = rstep(0.02, 0.05, 0.005), sig = rstep(0.2, 0.4, 0.05), T = 0.25, legs = st.legs(a, b, c);
    const prem = (l: Leg) => { const o = bs(S, l.X, T, r, sig); return +(l.kind === 'c' ? o.c : o.p).toFixed(2); };
    if (legs.some(l => prem(l) < 0.1)) continue;
    const cost = legs.reduce((x, l) => x + l.q * prem(l), 0), f = (s: number) => legsPay(legs, s) - cost;
    const ks = [...new Set(legs.map(l => l.X))].sort((x, y) => x - y), grid = [0, ...ks, ks[ks.length - 1] + 1];
    const slopeHi = legs.reduce((x, l) => x + (l.kind === 'c' ? l.q : 0), 0);
    const vals = [0, ...ks].map(f), maxP = slopeHi > 0 ? Infinity : Math.max(...vals), maxL = Math.min(...vals);
    const bes: number[] = [];
    const pts = [0, ...ks, ks[ks.length - 1] + 12 * step];
    for (let i = 0; i + 1 < pts.length; i++) { const y0 = f(pts[i]), y1 = f(pts[i + 1]); if (y0 === 0) bes.push(pts[i]); else if (y0 * y1 < 0) bes.push(pts[i] + (pts[i + 1] - pts[i]) * (-y0) / (y1 - y0)); }
    if (!bes.length) continue;
    const sT = rint(a - step, c + step);
    const intro = p(`A share trades at ${E(S, 0)}. European options on it maturing in 3 months trade at the prices below (each on one share). An investor sets up a <b>${st.name}</b>: ${legs.map(legText).join('; ')}. Ignore interest on the premiums.`) +
      table(['Strike', 'Call', 'Put'], [a, b, c].map(x => [Fs(x), F(+bs(S, x, T, r, sig).c.toFixed(2)), F(+bs(S, x, T, r, sig).p.toFixed(2))]));
    const qs: CaseQ[] = [
      { text: 'What does the position cost today (paid +, received −)?', subs: [num('Net cost', cost, 'eur')],
        sol: p(legs.map(l => `${l.q > 0 ? '+' : '−'}${Math.abs(l.q)} × ${F(prem(l))}`).join(' ') + ` = <b>${F(cost)}</b>.`) },
      { text: `What is the profit at maturity if the share price ends at ${E(sT, 0)}?`, subs: [num('Profit', f(sT), 'eur')],
        sol: p(`Payoff ${legs.map(l => `${l.q > 0 ? '+' : '−'}${Math.abs(l.q)} × ${F(legPay({ ...l, q: 1 }, sT))}`).join(' ')} = ${F(legsPay(legs, sT))}; minus the cost ${F(cost)}: <b>${F(f(sT))}</b>.`) },
      { text: 'Plot the profit at maturity. What are the maximum loss and the break-even share prices?',
        subs: [num('Maximum loss (as a negative profit)', maxL, 'eur'), num('Lowest break-even price', bes[0], 'eur'), ...(bes.length > 1 ? [num('Highest break-even price', bes[bes.length - 1], 'eur')] : [])],
        sol: p(`The profit line only changes slope at the strikes; checking 0 and every strike gives the lowest value <b>${F(maxL)}</b>. Break-even where the profit is zero: <b>${bes.map(x => F(x)).join('</b> and <b>')}</b>. Maximum profit: ${Number.isFinite(maxP) ? F(maxP) : 'unlimited'}.`),
        fig: plot(f, [...bes, ...ks], c + 2 * step) },
      { text: 'Which expectation does this position suit?', subs: [mc([st.view, ...VIEWS.filter(v => v !== st.view && !(st.view.startsWith('a large move') && v.startsWith('a large move'))).slice(0, 3)])],
        sol: p(`A ${st.name} pays most with ${st.view}.`) },
    ];
    return { fam: 'opt.strategy', title: 'Trading strategy from option prices', intro, qs };
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Binomial trees
// ---------------------------------------------------------------------------------------------------------------

/** Group III: two-step tree with the dividend subtracted at the node, American and European calls, deltas and the
 *  replicating portfolio. */
function caseDivTree(): Case {
  const m = divNodeDraw(), T = mo(2 * m.dtm), st = mo(m.dtm), atm = m.X === m.S;
  const intro = p(`The shares of a company trade at ${E(m.S, 0)} and have a historical volatility of ${Pc(m.sig, 0)} (standard deviation of annual returns, continuous compounding). The company announced a dividend of ${E(m.D)} per share in ${st}. The risk-free rate is ${Pc(m.r, 0)} a year with continuous compounding.`);
  const sp = (x: number) => F(x);
  const priceFig = treeFig([[[sp(m.S)]], [[`${sp(m.S1[0])} → ${sp(m.Sx[0])}`], [`${sp(m.S1[1])} → ${sp(m.Sx[1])}`]], [[sp(m.S2[0][0])], [sp(m.S2[0][1])], [sp(m.S2[1][0])], [sp(m.S2[1][1])]]], ['today', `${st} (cum → ex)`, T]);
  const callFig = (am: boolean) => treeFig([
    [[`value ${F(am ? m.A0 : m.E0)}`, `Δ ${F(am ? m.dA0 : m.dE0, 3)}`]],
    [0, 1].map(i => [`value ${F(am ? m.A1[i] : m.E1[i])}${am && m.ex[i] ? ' (exercise)' : ''}`, `Δ ${F(am ? m.dA1[i] : m.dE1[i], 3)}`]),
    m.C2.flat().map(v => [F(v)]),
  ], ['today', st, T]);
  const exOpts = ['Only at the up node, just before the dividend', 'Only at the down node, just before the dividend', 'At both nodes', 'At neither node'];
  const exIdx = m.ex[0] && m.ex[1] ? 2 : m.ex[0] ? 0 : m.ex[1] ? 1 : 3;
  const disc = m.disc;
  const qs: CaseQ[] = [
    { text: `Draw a binomial tree for the share price over the next ${T}, with ${st} increments. Write the share price at each node.`,
      subs: [num('Up node, before the dividend', m.S1[0], 'eur'), num('Up, dividend, down', m.S2[0][1], 'eur'), num('Down, dividend, up', m.S2[1][0], 'eur'), num('Down, dividend, down', m.S2[1][1], 'eur')],
      sol: p(`u = ${ex(`σ√Δt`)} = ${ex(`${F(m.sig, 2)} × √${Fs(m.dt, 4)}`)} = ${F(m.u, 4)}, d = 1/u = ${F(m.d, 4)}. Move first, then subtract the dividend at the node: ${sp(m.S1[0])} − ${F(m.D)} = ${sp(m.Sx[0])} and ${sp(m.S1[1])} − ${F(m.D)} = ${sp(m.Sx[1])}. Then ×u and ×d again; the tree no longer recombines (${sp(m.S2[0][1])} ≠ ${sp(m.S2[1][0])}).`), fig: priceFig },
    { text: `Draw the binomial tree of ${atm ? 'an at-the-money' : `a`} American call on one share${atm ? '' : ` with strike ${E(m.X, 0)}`}, maturing in ${T}. Write the value and the delta of the option at each node.`,
      subs: [num('Value at the up node', m.A1[0], 'eur'), mc(exOpts, 'Where is the call exercised early?'), num('Value today', m.A0, 'eur'), num('Delta today', m.dA0, 'n', 3)],
      sol: p(`π = (${ex('rΔt')} − d)/(u − d) = (${F(m.g, 4)} − ${F(m.d, 4)})/(${F(m.u, 4)} − ${F(m.d, 4)}) = ${F(m.pi, 4)}. At each node the value alive is ${ex('−rΔt')}[π V<sub>up</sub> + (1 − π)V<sub>down</sub>]; just before the dividend the call can be exercised for S<sub>cum</sub> − X.`) +
        p(`Up node: alive ${F(disc, 4)} × [${F(m.pi, 4)} × ${F(m.C2[0][0])} + ${F(1 - m.pi, 4)} × ${F(m.C2[0][1])}] = ${F(m.E1[0])}; exercise ${F(m.exV[0])} → ${m.ex[0] ? 'exercise' : 'keep alive'}. Down node: alive ${F(m.E1[1])}; exercise ${F(m.exV[1])} → ${m.ex[1] ? 'exercise' : 'keep alive'}. Today: ${F(disc, 4)} × [${F(m.pi, 4)} × ${F(m.A1[0])} + ${F(1 - m.pi, 4)} × ${F(m.A1[1])}] = <b>${F(m.A0)}</b>; Δ = (${F(m.A1[0])} − ${F(m.A1[1])})/(${sp(m.S1[0])} − ${sp(m.S1[1])}) = <b>${F(m.dA0, 3)}</b> (cum-dividend prices: the shareholder receives the dividend).`), fig: callFig(true) },
    { text: `Draw the binomial tree of the European call with the same strike and maturity, with value and delta at each node.`,
      subs: [num('Value at the up node', m.E1[0], 'eur'), num('Delta at the up node', m.dE1[0], 'n', 3), num('Value today', m.E0, 'eur'), num('Delta today', m.dE0, 'n', 3)],
      sol: p(`Same tree without early exercise: up node ${F(m.E1[0])}, Δ = (${F(m.C2[0][0])} − ${F(m.C2[0][1])})/(${sp(m.S2[0][0])} − ${sp(m.S2[0][1])}) = ${F(m.dE1[0], 3)}; today ${F(disc, 4)} × [${F(m.pi, 4)} × ${F(m.E1[0])} + ${F(1 - m.pi, 4)} × ${F(m.E1[1])}] = <b>${F(m.E0)}</b>, Δ = ${F(m.dE0, 3)}. ${m.A0 > m.E0 + 1e-9 ? `The early-exercise right is worth ${F(m.A0 - m.E0)}.` : 'Early exercise adds nothing here.'}`), fig: callFig(false) },
    { text: 'Suppose the market price of the American call exceeded the price computed above. Would that be an arbitrage opportunity?',
      subs: [mc(['No: the computed value is only as good as the model behind it, so the gap is not a riskless profit', 'Yes: sell the call and buy the share for a riskless profit', 'Yes, because American calls must trade at their intrinsic value', 'No, because American calls on dividend-paying shares are never exercised early'])],
      sol: p('An arbitrage needs a profit that is riskless whatever happens. Here the gap depends on the binomial model (two steps, this volatility) being right.') },
    { text: 'You believe the binomial model prices the American call correctly. Which strategy exploits the deviation, and how is it set up today (per call)?',
      subs: [mc(['Sell the call and buy the synthetic call: buy delta shares and borrow', 'Buy the call and sell delta shares short', 'Sell the call and the share', 'Buy the call and invest at the risk-free rate']), num('Shares to buy', m.dA0, 'n', 3), num('Amount to borrow', m.B, 'eur')],
      sol: p(`Synthetic call: Δ = ${F(m.dA0, 3)} shares costing ${F(m.dA0 * m.S)}, financed partly by borrowing B = ΔS − C = ${F(m.dA0 * m.S)} − ${F(m.A0)} = <b>${F(m.B)}</b>. In ${st} the synthetic call is worth Δ × S<sub>cum</sub> − B${ex('rΔt')}: ${F(m.dA0 * m.S1[0] - m.B / disc)} at the up node and ${F(m.dA0 * m.S1[1] - m.B / disc)} at the down node, the same as the real call, so you keep the premium above the model price (and adjust the hedge at each step).`) },
  ];
  return { fam: 'tree.div', title: 'Binomial tree with a dividend: American and European calls', intro, qs };
}

/** American and European puts in a two-step tree, early exercise, delta, replication and parity. */
function casePutTree(): Case {
  for (;;) {
    const S = rstep(30, 120, 5), X = strikeNear(S, 1, 1.15), sig = rstep(0.2, 0.45, 0.05), r = rstep(0.03, 0.08, 0.01), dtm = pick([3, 6]), dt = dtm / 12;
    const u = Math.exp(sig * Math.sqrt(dt)), d = 1 / u, g = Math.exp(r * dt), o = { S, X, n: 2, u, d, growth: g, disc: 1 / g, put: true };
    const eu = binom(o), am = binom({ ...o, american: true });
    if (!am.ex[1][1] && chance(0.8)) continue;
    if (eu.V[0][0] < 0.3 || am.ex[0][0]) continue;
    const pi = eu.pi, D0 = am.delta[0][0], lend = am.V[0][0] - D0 * S, PVX = X * Math.exp(-r * 2 * dt), cPar = eu.V[0][0] + S - PVX;
    const T = mo(2 * dtm), st = mo(dtm), disc = 1 / g;
    const intro = p(`A share that pays no dividends trades at ${E(S, 0)}; its volatility is ${Pc(sig, 0)} a year. The risk-free rate is ${Pc(r, 0)} a year with continuous compounding. Consider puts on one share with strike ${E(X, 0)} maturing in ${T}, valued with a two-step binomial tree (${st} steps, u = ${ex('σ√Δt')}, d = 1/u).`);
    const fig = (t: typeof eu) => treeFig([0, 1, 2].map(i => t.S[i].map((s, j) => [F(s), `put ${F(t.V[i][j])}${t.ex[i]?.[j] && i < 2 ? ' (exercise)' : ''}`])), ['today', st, T]);
    const exOpts = ['Only at the down node', 'Only at the up node', 'At both nodes', 'Never before maturity'];
    const exIdx = am.ex[1][0] && am.ex[1][1] ? 2 : am.ex[1][1] ? 0 : am.ex[1][0] ? 1 : 3;
    const qs: CaseQ[] = [
      { text: 'Compute the parameters of the tree and the share price at each node.', subs: [num('u', u, 'n', 4), num('Risk-neutral probability of an up move', pi, 'n', 4), num('Share price after two down moves', eu.S[2][2], 'eur')],
        sol: p(`u = ${ex(`${F(sig)} × √${Fs(dt, 4)}`)} = ${F(u, 4)}, d = ${F(d, 4)}, π = (${F(g, 4)} − ${F(d, 4)})/(${F(u, 4)} − ${F(d, 4)}) = ${F(pi, 4)}. Prices: ${eu.S.map(a => a.map(x => F(x)).join(', ')).join(' | ')}.`), fig: fig(eu) },
      { text: 'What is the value of the European put?', subs: [num('European put', eu.V[0][0], 'eur')],
        sol: p(`Payoffs ${eu.V[2].map(x => F(x)).join(', ')}. Up node ${F(eu.V[1][0])}, down node ${F(eu.V[1][1])}, today ${F(disc, 4)} × [${F(pi, 4)} × ${F(eu.V[1][0])} + ${F(1 - pi, 4)} × ${F(eu.V[1][1])}] = <b>${F(eu.V[0][0])}</b>.`) },
      { text: 'What is the value of the American put, and where is it exercised early?', subs: [num('American put', am.V[0][0], 'eur'), mc(exOpts, 'Early exercise')],
        sol: p(`At each node compare X − S with the value alive: down node ${F(X - eu.S[1][1])} vs ${F(eu.V[1][1])}${am.ex[1][1] ? ' → exercise' : ''}; up node ${F(Math.max(X - eu.S[1][0], 0))} vs ${F(eu.V[1][0])}${am.ex[1][0] ? ' → exercise' : ''}. Today ${F(disc, 4)} × [${F(pi, 4)} × ${F(am.V[1][0])} + ${F(1 - pi, 4)} × ${F(am.V[1][1])}] = <b>${F(am.V[0][0])}</b>.`), fig: fig(am) },
      { text: 'How would you replicate the American put today with shares and the risk-free asset?', subs: [num('Delta (shares, negative = short)', D0, 'n', 4), num('Amount invested at the risk-free rate', lend, 'eur')],
        sol: p(`Δ = (${F(am.V[1][0])} − ${F(am.V[1][1])})/(${F(eu.S[1][0])} − ${F(eu.S[1][1])}) = <b>${F(D0, 4)}</b>: sell ${F(-D0, 4)} shares short for ${F(-D0 * S)} and invest P − ΔS = ${F(am.V[0][0])} + ${F(-D0 * S)} = <b>${F(lend)}</b>.`) },
      { text: 'What is the value of the European call with the same strike and maturity?', subs: [num('European call', cPar, 'eur')],
        sol: p(`Put-call parity: c = p + S − X${ex('−rT')} = ${F(eu.V[0][0])} + ${F(S, 0)} − ${F(PVX, 4)} = <b>${F(cPar)}</b>. (The American put cannot be used here: parity holds only for European options.)`) },
      { text: 'Why can it pay to exercise an American put on a share without dividends early?', subs: [mc(['Exercising deep in the money collects the strike now and earns interest on it, which can be worth more than the remaining option value', 'Because the put loses its time value at maturity', 'Because the share price can never fall below zero, so the put is always exercised immediately', 'It never pays, just as for calls'])],
        sol: p('Deep in the money the put has little left to gain (the share cannot fall below zero) while the strike received earlier earns interest.') },
    ];
    return { fam: 'tree.put', title: 'American and European puts in a binomial tree', intro, qs };
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Structured products, Greeks and hedging
// ---------------------------------------------------------------------------------------------------------------

type ProdKind = 'shortStraddle' | 'longStraddle' | 'calls' | 'shortPuts';

/** Group IV: a structured product valued with a two-step tree, the issuer's position and its delta at each node, the
 *  signs of gamma and theta, and a delta hedge along a path. */
export type StructIn = { kind: ProdKind; weekly: boolean; S0: number; sig: number; r: number; mar: number; units: number; A: number; path: string };

/** The structured product in the tree: k for the margin, the bank's position and delta at each node, and the delta
 *  hedge along `path` ("uu", "ud", …). Amounts per unit in euros; the bank's position in € million. */
export function structBinModel(o: StructIn) {
  const { kind, weekly, S0, sig, r, mar, units, A, path } = o;
  const unit: 'week' | 'month' = weekly ? 'week' : 'month', dt = weekly ? 1 / 52 : 1 / 12, Nn = 1000, T = 2 * dt;
  const u = Math.exp(sig * Math.sqrt(dt)), d = 1 / u, g = Math.exp(r * dt);
  const base = { S: S0, X: S0, n: 2, u, d, growth: g, disc: 1 / g };
  const ct = binom(base), pt = binom({ ...base, put: true });
  const sc = kind === 'shortStraddle' ? -1 : kind === 'longStraddle' || kind === 'calls' ? 1 : 0;
  const sp = kind === 'shortStraddle' || kind === 'shortPuts' ? -1 : kind === 'longStraddle' ? 1 : 0;
  const mult = Nn / S0, PVA = A * Math.exp(-r * T), opt0 = sc * ct.V[0][0] + sp * pt.V[0][0];
  const k = ((1 - mar) * Nn - PVA) / (mult * opt0);
  const unitV = (i: number, j: number) => A * Math.exp(-r * (T - i * dt)) + k * mult * (sc * ct.V[i][j] + sp * pt.V[i][j]);
  const optD = (i: number, j: number) => sc * ct.delta[i][j] + sp * pt.delta[i][j];
  const Pi = (i: number, j: number) => -units * unitV(i, j), dPi = (i: number, j: number) => -units * k * mult * optD(i, j);
  const bankLong = sc + sp < 0; // investors short options → bank long options
  const js = [0, path[0] === 'u' ? 0 : 1, (path[0] === 'u' ? 0 : 1) + (path[1] === 'u' ? 0 : 1)];
  const Sp = js.map((j, i) => ct.S[i][j]);
  const sh0 = -dPi(0, 0), B0 = -sh0 * Sp[0], sh1 = -dPi(1, js[1]), B1 = B0 * g - (sh1 - sh0) * Sp[1];
  const H1 = Pi(1, js[1]) + sh1 * Sp[1] + B1, H2 = Pi(2, js[2]) + sh1 * Sp[2] + B1 * g;
  return { ...o, unit, dt, Nn, T, u, d, g, ct, pt, sc, sp, mult, PVA, opt0, k, unitV, optD, Pi, dPi, bankLong, js, Sp, sh0, B0, sh1, B1, H1, H2 };
}

export function structBinDraw() {
  for (;;) {
    const kind = pick(['shortStraddle', 'shortStraddle', 'longStraddle', 'calls', 'shortPuts'] as ProdKind[]), weekly = chance(0.6);
    const x = kind === 'shortStraddle' || kind === 'shortPuts' ? pick([0.03, 0.04, 0.05, 0.06]) : -pick([0.03, 0.05, 0.08, 0.1]);
    const m = structBinModel({
      kind, weekly, S0: pick([10, 20, 25, 40, 50]), sig: rstep(weekly ? 0.35 : 0.2, weekly ? 0.6 : 0.4, 0.05), r: rstep(0.02, 0.05, 0.01),
      mar: pick([0.02, 0.03, 0.05]), units: pick([0.5, 1, 2]), A: 1000 * (1 + x), path: pick(['uu', 'uu', 'ud', 'du', 'dd']),
    });
    if (m.k > 0.15 && m.k < 8) return m;
  }
}

function caseStructBin(): Case {
  const m = structBinDraw(), st = per(1, m.unit), T = per(2, m.unit), Nn = m.Nn, mlt = Fs(m.mult);
  const payTxt = m.kind === 'shortStraddle' ? `€${F(m.A, 0)} − €${Nn} × k × R if R > 0; €${F(m.A, 0)} − €${Nn} × k × (−R) if R < 0`
    : m.kind === 'longStraddle' ? `€${F(m.A, 0)} + €${Nn} × k × R if R > 0; €${F(m.A, 0)} + €${Nn} × k × (−R) if R < 0`
      : m.kind === 'calls' ? `€${F(m.A, 0)} + €${Nn} × k × max(R, 0)` : `€${F(m.A, 0)} − €${Nn} × k × max(−R, 0)`;
  const intro = p(`Bank DELTA sells a short-term structured product to retail investors and keeps the resulting position in its books until maturity.`) +
    table(['Item', ''], [['Maturity', T], ['Selling price per unit', `€${Nn}`], ['Units sold', `${Fs(m.units)} million`], ['Payoff at maturity per unit', payTxt]]) +
    p(`R is the return on a share over the life of the product; the company pays no dividend. The share trades at ${E(m.S0, 0)}, its annual volatility (continuous compounding) is ${Pc(m.sig, 0)} and the risk-free rate is ${Pc(m.r, 0)} (continuous).`);
  const blk = (sC: number, sP: number, mm: string) => `Deposit of PV(${F(m.A, 0)}); ${sC ? `${sC > 0 ? 'long' : 'short'} ${mm}k ${T} at-the-money calls` : ''}${sC && sP ? '; ' : ''}${sP ? `${sP > 0 ? 'long' : 'short'} ${mm}k ${T} at-the-money puts` : ''}`;
  const right = blk(m.sc, m.sp, mlt), wrongM = String(Nn);
  const bOpts = m.sc && m.sp
    ? [right, ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([a, b]) => !(a === m.sc && b === m.sp)).map(([a, b]) => blk(a, b, mlt)), ...[[m.sc, m.sp], [-m.sc, -m.sp], [m.sc, -m.sp]].map(([a, b]) => blk(a, b, wrongM))]
    : (() => { const kc = m.sc ? 'c' : 'p', sgn = m.sc || m.sp; const mk = (kk: string, s: number, mm: string) => kk === 'c' ? blk(s, 0, mm) : blk(0, s, mm);
      return [right, mk(kc, -sgn, mlt), mk(kc === 'c' ? 'p' : 'c', sgn, mlt), mk(kc === 'c' ? 'p' : 'c', -sgn, mlt), mk(kc, sgn, wrongM), mk(kc, -sgn, wrongM)]; })();
  const ct = m.ct, pt = m.pt, PVfac = Math.exp(-m.r * m.T), A = m.A;
  const sTree = treeFig([0, 1, 2].map(i => ct.S[i].map(s => [F(s)])), ['today', st, T]);
  const cTxt = (i: number, j: number) => [`S ${F(ct.S[i][j])}`, `c ${F(ct.V[i][j], 3)}`, ...(i < 2 ? [`δc ${F(ct.delta[i][j], 3)}`] : [])];
  const nodeTxt = (i: number, j: number) => [`S ${F(ct.S[i][j])}`, `Π ${F(m.Pi(i, j))}m`, ...(i < 2 ? [`δ ${F(m.dPi(i, j))}m`] : [])];
  const payoff = (s: number) => A + m.k * m.mult * (m.sc * Math.max(s - m.S0, 0) + m.sp * Math.max(m.S0 - s, 0));
  const slopeUp = m.k * m.mult * m.sc, slopeDn = -m.k * m.mult * m.sp;
  const gam = m.bankLong ? 0 : 1, gOpts = ['a positive gamma', 'a negative gamma', 'a gamma equal to zero', 'you cannot tell the sign of the gamma'];
  // Theta of the bank's position: liability (deposit) plus the options, with Black-Scholes at t = 0.
  const gk = greeks(m.S0, m.S0, m.T, m.r, m.sig), thOpt = m.sc * gk.thC + m.sp * gk.thP;
  const thBank = -m.units * (m.r * m.PVA + m.k * m.mult * thOpt);
  const tOpts = ['a positive theta', 'a negative theta', 'a theta equal to zero', 'it is impossible to tell the sign of the theta'];
  const pathName = m.path.split('').map(c => (c === 'u' ? 'rises' : 'falls')).join(', then ');
  const qs: CaseQ[] = [
    { text: 'Characterise one unit of the structured product in terms of its building blocks.', subs: [mc(bOpts)],
      sol: p(`With R = S<sub>T</sub>/${F(m.S0, 0)} − 1, €${Nn} × k × R = ${mlt}k × (S<sub>T</sub> − ${F(m.S0, 0)}): each €${Nn} × k of return exposure is ${mlt}k options on one share. ${m.sc ? `The investor is ${m.sc > 0 ? 'long' : 'short'} ${mlt}k calls` : ''}${m.sc && m.sp ? ' and ' : ''}${m.sp ? `${m.sc ? '' : 'The investor is '}${m.sp > 0 ? 'long' : 'short'} ${mlt}k puts` : ''}, all struck at ${F(m.S0, 0)}, plus a deposit paying ${F(A, 0)}.`) },
    { text: `Draw a ${T} binomial tree with ${m.unit}ly increments for the share price.`, subs: [num('Up node', ct.S[1][0], 'eur'), num('Down node', ct.S[1][1], 'eur'), num('Two up moves', ct.S[2][0], 'eur'), num('Two down moves', ct.S[2][2], 'eur')],
      sol: p(`u = ${ex(`${F(m.sig)} × √(1/${m.weekly ? 52 : 12})`)} = ${F(m.u, 4)}, d = 1/u = ${F(m.d, 4)}, π = (${F(m.g, 6)} − ${F(m.d, 4)})/(${F(m.u, 4)} − ${F(m.d, 4)}) = ${F(ct.pi, 4)}.`), fig: sTree },
    { text: `Using the tree, determine the value of k that gives the bank a profit margin of ${Pc(m.mar, 0)} at issue (theoretical cost ${Pc(1 - m.mar, 0)} of the selling price).`,
      subs: [num('At-the-money call today', ct.V[0][0], 'eur', 3), num('At-the-money put today', pt.V[0][0], 'eur', 3), num('k', m.k, 'n', 3)],
      sol: p(`Call: ${F(1 / m.g, 6)} × π × c<sub>u</sub> with c<sub>u</sub> = ${F(ct.V[1][0], 3)} → <b>${F(ct.V[0][0], 3)}</b>, δ = ${F(ct.delta[0][0], 3)}. Put by parity p = c − S + X${ex('−rT')} = ${F(ct.V[0][0], 3)} − ${F(m.S0, 0)} + ${F(m.S0 * PVfac, 4)} = <b>${F(pt.V[0][0], 3)}</b>.`) +
        p(`PV(${F(A, 0)}) = ${F(A, 0)} × ${F(PVfac, 6)} = ${F(m.PVA, 2)}. Cost = PV + ${mlt}k × (${m.sc ? (m.sc > 0 ? '+' : '−') + 'c' : ''}${m.sp ? (m.sp > 0 ? ' + ' : ' − ') + 'p' : ''}) = ${F(m.PVA)} ${m.opt0 < 0 ? '−' : '+'} ${mlt}k × ${F(Math.abs(m.opt0), 4)} = ${F((1 - m.mar) * Nn, 0)}, so k = <b>${F(m.k, 3)}</b>.`), fig: treeFig([0, 1, 2].map(i => ct.S[i].map((_, j) => cTxt(i, j))), ['today', st, T]) },
    { text: 'Plot the payoff of one unit at maturity as a function of the share price. Give the numbers that characterise it.',
      subs: [num(`Payoff at S<sub>T</sub> = ${F(m.S0, 0)}`, A, 'eur'), num(`Slope above ${F(m.S0, 0)}`, slopeUp, 'n'), num(`Slope below ${F(m.S0, 0)}`, slopeDn, 'n')],
      sol: p(`At S<sub>T</sub> = ${F(m.S0, 0)} the product pays ${F(A, 0)}. Each euro of share price above the strike changes the payoff by ${F(slopeUp)}, below it by ${F(slopeDn)} per euro of S<sub>T</sub>.`),
      fig: plot(payoff, [m.S0], m.S0 * 1.6) },
    { text: `Show how the bank’s position from issuing the product evolves in the tree: at each node the value of the position and its delta (€ million and million shares).`,
      subs: [num('Value today', m.Pi(0, 0), 'm'), num('Delta today', m.dPi(0, 0), 'msh', 3), num('Value at the up node', m.Pi(1, 0), 'm'), num('Delta at the up node', m.dPi(1, 0), 'msh', 3)],
      sol: p(`The bank owes the payoff on ${Fs(m.units)} million units: Π = −${Fs(m.units)}m × [${F(A, 0)}${ex('−r(T − t)')} ${m.sc ? (m.sc > 0 ? '+ ' : '− ') + mlt + 'k c' : ''}${m.sp ? (m.sp > 0 ? ' + ' : ' − ') + mlt + 'k p' : ''}], δ<sub>Π</sub> = −${Fs(m.units)}m × ${mlt}k × (${m.sc ? (m.sc > 0 ? '' : '−') + 'δ<sub>c</sub>' : ''}${m.sp ? (m.sp > 0 ? ' + ' : ' − ') + 'δ<sub>p</sub>' : ''}) with δ<sub>p</sub> = δ<sub>c</sub> − 1. Today Π = <b>${F(m.Pi(0, 0))}</b> (minus the theoretical value), δ = <b>${F(m.dPi(0, 0), 3)}</b>.${m.sc && m.sp ? ' With calls and puts together the delta is a small difference of two large numbers: round the tree’s prices and deltas to four decimals, or the result moves noticeably.' : ''}`),
      fig: treeFig([0, 1, 2].map(i => ct.S[i].map((_, j) => nodeTxt(i, j))), ['today', st, T]) },
    { text: 'The position of the bank resulting from the issue has …', subs: [mc([gOpts[gam], ...gOpts.filter((_, i) => i !== gam)])],
      sol: p(`The investors are ${m.bankLong ? 'short' : 'long'} the options, so the bank is ${m.bankLong ? 'long' : 'short'} them: ${m.bankLong ? 'positive' : 'negative'} gamma (the deposit has no gamma).`) },
    { text: 'The position of the bank resulting from the issue has …', subs: [mc([tOpts[thBank > 0 ? 0 : 1], ...tOpts.filter((_, i) => i !== (thBank > 0 ? 0 : 1))])],
      sol: p(`Two parts: the bank owes the deposit, whose value grows towards ${F(A, 0)} as time passes (theta −${Fs(m.units)}m × r × PV = ${F(-m.units * m.r * m.PVA)}m a year); and it is ${m.bankLong ? 'long' : 'short'} options, whose time decay ${m.bankLong ? 'costs' : 'earns'} it ${F(Math.abs(m.units * m.k * m.mult * thOpt))}m a year (Black-Scholes). Total ${F(thBank)}m a year: <b>${thBank > 0 ? 'positive' : 'negative'}</b>.`) },
    { text: `The bank delta-hedges with shares. What should happen to the value of the delta-hedged position during the first ${m.unit} if the share price does not change?`, subs: [mc([m.bankLong ? 'It should go down' : 'It should go up', m.bankLong ? 'It should go up' : 'It should go down', 'It should remain unchanged', 'It is impossible to tell how it would change'])],
      sol: p(`A delta-hedged position gains from large moves when gamma is positive and pays for it with time decay when the price stays put (and the reverse with negative gamma). The bank has ${m.bankLong ? 'positive' : 'negative'} gamma, so a quiet ${m.unit} ${m.bankLong ? 'costs' : 'earns'} it money.`) },
    { text: `And if the share price makes a big move during the first ${m.unit}?`, subs: [mc([m.bankLong ? 'It should go up' : 'It should go down', m.bankLong ? 'It should go down' : 'It should go up', 'It should remain unchanged', 'It is impossible to tell how it would change'])],
      sol: p(`With ${m.bankLong ? 'positive' : 'negative'} gamma the hedged position is ${m.bankLong ? 'convex: it gains' : 'concave: it loses'} on a big move in either direction.`) },
    { text: `Simulate the delta hedge: the bank holds −δ shares, readjusts every ${m.unit}, and the share ${pathName} along the tree. Cash goes to or comes from the risk-free account.`,
      subs: [num('Shares held at the start (million)', m.sh0, 'msh', 3), num('Risk-free account at the start', m.B0, 'm'), num(`Shares held after ${st} (million)`, m.sh1, 'msh', 3), num(`Risk-free account after rebalancing at ${st}`, m.B1, 'm'), num(`Value of the hedged position at ${T}`, m.H2, 'm')],
      sol: p(`Start: hold −δ = ${F(m.sh0, 3)}m shares at ${F(m.Sp[0])}; the account is ${F(m.B0)}m. After ${st} (S = ${F(m.Sp[1])}): the account grew to ${F(m.B0 * m.g)}m; the new position is ${F(m.sh1, 3)}m shares, trading ${F(m.sh1 - m.sh0, 3)}m shares for ${F(-(m.sh1 - m.sh0) * m.Sp[1])}m, account ${F(m.B1)}m; hedged value ${F(m.Pi(1, m.js[1]))} + ${F(m.sh1, 3)} × ${F(m.Sp[1])} + ${F(m.B1)} = ${F(m.H1)}m.`) +
        p(`At ${T} (S = ${F(m.Sp[2])}): unhedged ${F(m.Pi(2, m.js[2]))}m, shares ${F(m.sh1 * m.Sp[2])}m, account ${F(m.B1 * m.g)}m → hedged <b>${F(m.H2)}m</b>, against ${F(m.Pi(0, 0))}m at the start.`) +
        table(['', 'Today', st, T], [['Share price', ...m.Sp.map(x => F(x))], ['Delta of position (m)', ...[0, 1].map(i => F(m.dPi(i, m.js[i]), 3)), '—'], ['Shares held (m)', F(m.sh0, 3), F(m.sh1, 3), F(m.sh1, 3)], ['Risk-free account (m)', F(m.B0), F(m.B1), F(m.B1 * m.g)], ['Unhedged value (m)', ...[0, 1, 2].map(i => F(m.Pi(i, m.js[i])))], ['Hedged value (m)', F(m.Pi(0, 0)), F(m.H1), F(m.H2)]]) },
  ];
  return { fam: 'struct.bin', title: 'Structured product in a binomial tree, Greeks and the delta hedge', intro, qs };
}

/** Capital-protected product with Black-Scholes: participation, the issuer's delta, gamma and a one-day estimate. */
function caseStructBS(): Case {
  for (;;) {
    const S = rstep(20, 80, 1), sig = rstep(0.2, 0.4, 0.05), r = rstep(0.02, 0.05, 0.005), Tm = pick([6, 12, 18, 24]), T = Tm / 12, mar = pick([0.02, 0.03, 0.04]);
    const price = 1000, G = pick([900, 950, 1000]), X = chance(0.6) ? S : roundTo(S * 1.1, 1), units = pick([10000, 50000, 100000]);
    const g = greeks(S, X, T, r, sig), PVG = G * Math.exp(-r * T), n0 = price / S, alpha = ((1 - mar) * price - PVG) / (n0 * g.c);
    if (!(alpha > 0.1 && alpha < 2.5)) continue;
    const nOpt = alpha * n0 * units, dB = -nOpt * g.Nd1, gB = -nOpt * g.gamma, thB = -units * (r * PVG) - nOpt * g.thC;
    const dS = +(S * rstep(0.01, 0.04, 0.005) * (chance(0.5) ? 1 : -1)).toFixed(2), dt = 1 / 365;
    const tay = dB * dS + 0.5 * gB * dS * dS + thB * dt, hedged = 0.5 * gB * dS * dS + thB * dt;
    const sT = roundTo(S * rstep(0.7, 1.5, 0.05), 1), pay = G + alpha * n0 * Math.max(sT - X, 0);
    const intro = p(`A bank issues ${F(units, 0)} units of a ${mo(Tm)} capital-protected note at €${price} each. At maturity each unit pays €${G} plus α × (€${price}/S<sub>0</sub>) × max(S<sub>T</sub> − ${F(X, 0)}, 0), where S is the price of a share that trades at S<sub>0</sub> = ${E(S, 0)}, pays no dividends and has a volatility of ${Pc(sig, 0)}. The risk-free rate is ${Pc(r)} (continuous). The bank wants a margin of ${Pc(mar, 0)} of the selling price and uses Black-Scholes.`);
    const qs: CaseQ[] = [
      { text: 'Characterise one unit in terms of building blocks.', subs: [mc([`A zero-coupon deposit paying €${G} plus ${Fs(n0, 2)}α long calls with strike ${F(X, 0)}`, `A zero-coupon deposit paying €${G} plus ${Fs(n0, 2)}α short calls with strike ${F(X, 0)}`, `A zero-coupon deposit paying €${G} plus ${Fs(n0, 2)}α long puts with strike ${F(X, 0)}`, `${Fs(n0, 2)} shares plus α puts`])],
        sol: p(`α × €${price}/S<sub>0</sub> × max(S<sub>T</sub> − X, 0) is α × ${Fs(n0, 2)} calls on one share each.`) },
      { text: 'What is the Black-Scholes price of one call on one share?', subs: [num('d1', g.d1, 'n', 4), num('Call price', g.c, 'eur', 3)],
        sol: p(`d1 = [ln(${F(S, 0)}/${F(X, 0)}) + (${F(r, 4)} + ${F(sig, 2)}²/2) × ${Fs(T, 3)}]/(${F(sig, 2)}√${Fs(T, 3)}) = <b>${F(g.d1, 4)}</b>, d2 = ${F(g.d2, 4)}; N(d1) = ${F(g.Nd1, 4)}, N(d2) = ${F(g.Nd2, 4)}. c = ${F(S, 0)} × ${F(g.Nd1, 4)} − ${F(X, 0)}${ex(`−${F(r, 4)} × ${Fs(T, 3)}`)} × ${F(g.Nd2, 4)} = <b>${F(g.c, 3)}</b>.`) },
      { text: 'Which α gives the bank its margin?', subs: [num('α', alpha, 'n', 4)],
        sol: p(`Cost = PV(${G}) + α × ${Fs(n0, 3)} × c = ${F(PVG)} + α × ${F(n0 * g.c, 4)} = ${F((1 - mar) * price, 0)} → α = (${F((1 - mar) * price, 0)} − ${F(PVG)})/${F(n0 * g.c, 4)} = <b>${F(alpha, 4)}</b>.`) },
      { text: `What does one unit pay if the share ends at ${E(sT, 0)}?`, subs: [num('Payoff', pay, 'eur')],
        sol: p(`${G} + ${F(alpha, 4)} × ${Fs(n0, 3)} × max(${F(sT, 0)} − ${F(X, 0)}, 0) = <b>${F(pay)}</b>.`) },
      { text: 'What are the delta and the gamma of the bank’s position, and how many shares does it buy to delta-hedge?', subs: [num('Delta of the position (shares)', dB, 'n', 0), num('Gamma of the position', gB, 'n', 2), num('Shares to buy', -dB, 'n', 0)],
        sol: p(`The bank is short ${F(nOpt, 0)} calls (α × ${Fs(n0, 3)} × ${F(units, 0)}). Delta −${F(nOpt, 0)} × N(d1) = <b>${F(dB, 0)}</b>; gamma −${F(nOpt, 0)} × N′(d1)/(Sσ√T) = −${F(nOpt, 0)} × ${F(g.gamma, 5)} = <b>${F(gB, 2)}</b>; buy <b>${F(-dB, 0)}</b> shares.`) },
      { text: `Over the next day the share price moves by ${dS > 0 ? '+' : '−'}${E(Math.abs(dS))}. Estimate the change in value of the unhedged position and of the delta-hedged position with delta, gamma and theta.`,
        subs: [num('Unhedged change', tay, 'eur', 0), num('Delta-hedged change', hedged, 'eur', 0)],
        sol: p(`Theta of the position: deposit −r × PV × units = ${F(-units * r * PVG, 0)}, options −${F(nOpt, 0)} × θ<sub>c</sub> (${F(g.thC, 4)}) = ${F(-nOpt * g.thC, 0)}; total ${F(thB, 0)} a year, ${F(thB * dt, 0)} a day.`) +
          p(`ΔΠ ≈ δΔS + ½ΓΔS² + θΔt = ${F(dB, 0)} × ${F(dS)} + ½ × ${F(gB, 2)} × ${F(dS * dS, 4)} + ${F(thB * dt, 0)} = <b>${F(tay, 0)}</b>. Hedged, the delta term drops: <b>${F(hedged, 0)}</b> (negative gamma: big moves hurt).`) },
    ];
    return { fam: 'struct.bs', title: 'Capital-protected note with Black-Scholes: α, Greeks and a one-day estimate', intro, qs };
  }
}

/** A book of options with given Greeks: portfolio Greeks, a delta-gamma hedge and a Taylor estimate. */
function caseGreeks(): Case {
  for (;;) {
    const S = rstep(30, 100, 1), sig = rstep(0.2, 0.4, 0.05), r = rstep(0.02, 0.05, 0.005);
    const rows = Array.from({ length: 3 }, () => {
      const put = chance(0.4), X = strikeNear(S, 0.85, 1.15), Tm = pick([1, 2, 3, 6]), g = greeks(S, X, Tm / 12, r, sig), n = rint(1, 20) * 100 * (chance(0.6) ? -1 : 1);
      return { put, X, Tm, n, price: put ? g.p : g.c, delta: put ? g.dP : g.dC, gamma: g.gamma, theta: (put ? g.thP : g.thC) / 365 };
    });
    const hX = strikeNear(S, 0.95, 1.05), hT = 3, hg = greeks(S, hX, hT / 12, r, sig), h = { delta: hg.dC, gamma: hg.gamma, theta: hg.thC / 365, price: hg.c };
    const D = rows.reduce((a, x) => a + x.n * x.delta, 0), Gm = rows.reduce((a, x) => a + x.n * x.gamma, 0), Th = rows.reduce((a, x) => a + x.n * x.theta, 0);
    if (Math.abs(Gm) < 1) continue;
    const nH = -Gm / h.gamma, nS = -(D + nH * h.delta), ThH = Th + nH * h.theta, dS = +(S * rstep(0.01, 0.03, 0.005) * (chance(0.5) ? 1 : -1)).toFixed(2);
    const est = D * dS + 0.5 * Gm * dS * dS + Th;
    const intro = p(`A trader’s book contains these European options on a share that trades at ${E(S, 0)} (each option on one share; theta per day):`) +
      table(['Position', 'Strike', 'Maturity', 'Price', 'Delta', 'Gamma', 'Theta'], rows.map(x => [`${x.n > 0 ? 'long' : 'short'} ${F(Math.abs(x.n), 0)} ${x.put ? 'puts' : 'calls'}`, F(x.X, 0), mo(x.Tm), F(x.price, 3), F(x.delta, 4), F(x.gamma, 4), F(x.theta, 4)])) +
      p(`A traded ${mo(hT)} call with strike ${E(hX, 0)} costs ${E(h.price, 3)} and has delta ${F(h.delta, 4)}, gamma ${F(h.gamma, 4)} and theta ${F(h.theta, 4)} per day.`);
    const qs: CaseQ[] = [
      { text: 'What are the delta, gamma and theta (per day) of the book?', subs: [num('Delta', D, 'n', 1), num('Gamma', Gm, 'n', 2), num('Theta per day', Th, 'eur', 2)],
        sol: p(`Sum of position × Greek: delta ${rows.map(x => `${F(x.n, 0)} × ${F(x.delta, 4)}`).join(' + ')} = <b>${F(D, 1)}</b>; gamma ${rows.map(x => `${F(x.n, 0)} × ${F(x.gamma, 4)}`).join(' + ')} = <b>${F(Gm, 2)}</b>; theta = <b>${F(Th, 2)}</b>.`) },
      { text: `Estimate the change in the value of the book over one day if the share price moves by ${dS > 0 ? '+' : '−'}${E(Math.abs(dS))}.`, subs: [num('Change in value', est, 'eur')],
        sol: p(`ΔΠ ≈ δΔS + ½ΓΔS² + θ = ${F(D, 1)} × ${F(dS)} + ½ × ${F(Gm, 2)} × ${F(dS * dS, 4)} + ${F(Th, 2)} = <b>${F(est)}</b>.`) },
      { text: 'Make the book delta- and gamma-neutral with the traded call and the shares. What do you trade (positive = buy)?', subs: [num('Traded calls', nH, 'n', 1), num('Shares', nS, 'n', 1)],
        sol: p(`Gamma first, since shares have none: n = −Γ/Γ<sub>call</sub> = −${F(Gm, 2)}/${F(h.gamma, 4)} = <b>${F(nH, 1)}</b>. The new delta ${F(D, 1)} + ${F(nH, 1)} × ${F(h.delta, 4)} = ${F(D + nH * h.delta, 1)} is offset with <b>${F(nS, 1)}</b> shares.`) },
      { text: 'After the delta-gamma hedge, what happens to the book’s value over a day on which the share price does not move?', subs: [mc([ThH > 0 ? `It rises by about ${E(ThH)}` : `It falls by about ${E(-ThH)}`, ThH > 0 ? `It falls by about ${E(ThH)}` : `It rises by about ${E(-ThH)}`, 'Nothing: a hedged book has no time decay', 'It cannot be told without the volatility'])],
        sol: p(`Delta and gamma are zero, so only theta is left: ${F(Th, 2)} + ${F(nH, 1)} × ${F(h.theta, 4)} = <b>${F(ThH, 2)}</b> a day.`) },
      { text: 'Why is gamma hedged with options and not with shares?', subs: [mc(['Shares have a constant delta of one and no gamma, so only options change the book’s gamma', 'Shares are more expensive to trade than options', 'Options have no delta', 'Because gamma only matters for puts'])],
        sol: p('A share’s value is linear in its price, so its gamma is zero; options are curved.') },
    ];
    return { fam: 'greeks.book', title: 'Option book: Greeks, delta-gamma hedge and a one-day estimate', intro, qs };
  }
}

export const FAMILIES: Family[] = [
  { id: 'fwd.book', area: 'fwd', name: 'Forward book: implied yield, value and hedge', gen: caseBook },
  { id: 'fwd.carry', area: 'fwd', name: 'Forward pricing, arbitrage and futures hedging', gen: caseCarry },
  { id: 'fwd.swap', area: 'fwd', name: 'Interest rate swap', gen: caseSwap },
  { id: 'opt.table', area: 'opt', name: 'Option table, parity arbitrage and portfolio payoff', gen: caseTable },
  { id: 'opt.strategy', area: 'opt', name: 'Trading strategy from option prices', gen: caseStrategy },
  { id: 'tree.div', area: 'tree', name: 'Dividend tree: American and European calls', gen: caseDivTree },
  { id: 'tree.put', area: 'tree', name: 'American and European puts', gen: casePutTree },
  { id: 'struct.bin', area: 'struct', name: 'Structured product in a tree and the delta hedge', gen: caseStructBin },
  { id: 'struct.bs', area: 'struct', name: 'Capital-protected note with Black-Scholes', gen: caseStructBS },
  { id: 'greeks.book', area: 'struct', name: 'Option book: Greeks and hedging', gen: caseGreeks },
];

/** One group per area, like the real exam (Groups I to IV). */
export function mockExam(): Case[] {
  return AREAS.map(a => pick(FAMILIES.filter(f => f.area === a.id)).gen());
}


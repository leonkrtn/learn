// Financial Derivatives, topic 7: the Greeks and hedging (problem set 2). Delta, gamma and theta of Black-Scholes
// options, portfolio Greeks, delta and delta-gamma hedges, the 24-hour Taylor approximation, dynamic delta hedging
// with rebalancing, and the risk profile of delta-hedged positions. Theta is quoted per day (annual theta / 365)
// unless a question says "annual".
import { C, N, P, Q, calc, chance, chooseParts, fmtNum, p_, pick, rint, roundTo, rstep, table, tn, tq, withCalc } from '@/lib/engine/gen-helpers';
import type { Part, Question } from '@/lib/engine/types';
import { CONT, NOTE_PCT, Phi, bs, bsSteps, e2, e4, f2, f4, mText, strikeNear } from './generators';

type Calc = ReturnType<typeof calc>;
const pp = (x: number, d = 2) => P(x, d);
const rr = (k: Calc, md: string, key?: string, v?: number) => (key ? k.r(md, key, v) : k.s(md));
/** A number for the question text with up to d decimals. */
const nf = (x: number, d = 4) => fmtNum(x, d);
/** Rounds to d decimals, as the tables show it. */
const rd = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;
/** Rounds to four significant digits (for very small option values and deltas). */
const sig4 = (x: number) => (x === 0 ? 0 : +x.toPrecision(4));
const nsig = (x: number) => fmtNum(x, 10);
const buySell = (x: number, what: string) => `${x >= 0 ? 'buy' : 'sell'} ${nf(Math.abs(x), 2)} ${what}`;

/** Standard normal density. */
export const phi = (x: number) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);

/** Black-Scholes price, delta, gamma and annual theta of a call and a put on a share without income. */
export function greeks(S: number, X: number, T: number, r: number, sig: number) {
  const b = bs(S, X, T, r, sig), sT = Math.sqrt(T), n1 = phi(b.d1);
  const decay = S * n1 * sig / (2 * sT), gamma = n1 / (S * sig * sT);
  return { ...b, n1, sT, decay, gamma, dC: b.Nd1, dP: b.Nd1 - 1, thC: -decay - r * b.PVX * b.Nd2, thP: -decay + r * b.PVX * (1 - b.Nd2) };
}

/** Black-Scholes value, delta, gamma and theta of one option worked out step by step. */
export function greekSteps(k: Calc, o: { S: number; X: number; T: number; r: number; sig: number; put?: boolean; daily?: boolean; keys?: { price?: string; delta?: string; gamma?: string; theta?: string } }) {
  const { S, X, T, r, sig } = o, key = o.keys || {}, g = greeks(S, X, T, r, sig), daily = o.daily !== false;
  bsSteps(k, { S, X, T, r, sig, keys: o.put ? { p: key.price } : { c: key.price }, only: o.put ? 'p' : 'c' });
  k.s(`**Normal density at d1:** $N'(d_1) = \\frac{e^{-d_1^2/2}}{\\sqrt{2\\pi}} = \\frac{e^{-${tn(g.d1 * g.d1 / 2, 6)}}}{2.5066} = ${tn(g.n1, 6)}$.`);
  rr(k, o.put ? `**Delta of the put:** $\\Delta_p = N(d_1) - 1 = ${tn(g.Nd1, 6)} - 1 = ${tn(g.dP, 6)}$.` : `**Delta of the call:** $\\Delta_c = N(d_1) = ${tn(g.Nd1, 6)}$.`, key.delta, o.put ? g.dP : g.dC);
  rr(k, `**Gamma** (the same for a call and a put): $\\Gamma = \\frac{N'(d_1)}{S\\sigma\\sqrt{T}} = \\frac{${tn(g.n1, 6)}}{${tn(S, 4)} \\times ${tn(sig * g.sT, 6)}} = \\frac{${tn(g.n1, 6)}}{${tn(S * sig * g.sT, 6)}} = ${tn(g.gamma, 6)}$.`, key.gamma, g.gamma);
  k.s(`**Time decay term:** $\\frac{S N'(d_1)\\sigma}{2\\sqrt{T}} = \\frac{${tn(S, 4)} \\times ${tn(g.n1, 6)} \\times ${tn(sig, 4)}}{2 \\times ${tn(g.sT, 6)}} = ${tn(g.decay, 6)}$.`);
  const th = o.put ? g.thP : g.thC, carry = o.put ? r * g.PVX * (1 - g.Nd2) : r * g.PVX * g.Nd2;
  const thMd = o.put
    ? `**Annual theta of the put:** $\\Theta_p = -\\frac{SN'(d_1)\\sigma}{2\\sqrt T} + rXe^{-rT}N(-d_2) = -${tn(g.decay, 6)} + ${tn(r, 4)} \\times ${tn(g.PVX, 4)} \\times ${tn(1 - g.Nd2, 6)} = -${tn(g.decay, 6)} + ${tn(carry, 6)} = ${tn(th, 6)}$.`
    : `**Annual theta of the call:** $\\Theta_c = -\\frac{SN'(d_1)\\sigma}{2\\sqrt T} - rXe^{-rT}N(d_2) = -${tn(g.decay, 6)} - ${tn(r, 4)} \\times ${tn(g.PVX, 4)} \\times ${tn(g.Nd2, 6)} = -${tn(g.decay, 6)} - ${tn(carry, 6)} = ${tn(th, 6)}$.`;
  if (daily) { k.s(thMd); rr(k, `**Theta per day:** $\\Theta / 365 = ${tn(th, 6)} / 365 = ${tn(th / 365, 6)}$.`, key.theta, th / 365); }
  else rr(k, thMd, key.theta, th);
  return g;
}

/** A Σ n·x sum as a formula body: "n1 × x1 + n2 × x2 = result". */
const sumMd = (ns: number[], xs: number[]) => {
  const total = ns.reduce((s, n, i) => s + n * xs[i], 0);
  return `${ns.map((n, i) => `${tq(n, 0)} \\times ${tq(xs[i], 6)}`).join(' + ')} = ${ns.map((n, i) => tq(n * xs[i], 4)).join(' + ')} = ${tn(total, 4)}`;
};
const dot = (ns: number[], xs: number[]) => ns.reduce((s, n, i) => s + n * xs[i], 0);

// =====================================================================
// LECTURE 7 — Greeks of a single option
// =====================================================================

/** Delta, gamma and theta of a Black-Scholes call or put, and the delta of the opposite option. */
export function L7_greeks(): Question {
  const put = chance(0.45), S = rstep(10, 120, 0.5), X = strikeNear(S, 0.85, 1.15), sig = rstep(0.15, 0.6, 0.05), r = rstep(0.01, 0.08, 0.005);
  const T = pick([1, 2, 3, 4, 6, 9]) / 12, g = greeks(S, X, T, r, sig), k = put ? 'put' : 'call';
  const html = p_(`A share that pays no dividends trades at ${e2(S)} and has a volatility of ${pp(sig, 0)}. The risk-free rate is ${pp(r)}. ${CONT} Consider a European ${k} with strike ${e2(X)} maturing in ${mText(T)}. Quote theta per day (annual theta divided by 365).`);
  const parts = chooseParts([
    { part: N(`What is the Black-Scholes value of the ${k}?`, put ? g.p : g.c, 'eur', { key: 'price' }), w: 0.5 },
    { part: N(`What is the delta of the ${k}?`, put ? g.dP : g.dC, 'n', { key: 'delta', abs: 0.003 }), must: true },
    { part: N(`What is its gamma?`, g.gamma, 'n', { key: 'gamma', abs: 0.0003 }), must: true },
    { part: N(`What is its theta per day?`, (put ? g.thP : g.thC) / 365, 'n', { key: 'theta', abs: 0.0001 }), w: 0.8 },
    { part: N(`What is the delta of a European ${put ? 'call' : 'put'} with the same strike and maturity?`, put ? g.dC : g.dP, 'n', { key: 'other', abs: 0.003 }), w: 0.4 },
  ], 3, 5);
  const sol = p_(`d1 = ${f4(g.d1)}, d2 = ${f4(g.d2)}, N(d1) = ${f4(g.Nd1)}, N'(d1) = ${f4(g.n1)}. ${put ? `Put: p = ${e2(g.p)}, Δ = N(d1) − 1 = ${f4(g.dP)}` : `Call: c = ${e2(g.c)}, Δ = N(d1) = ${f4(g.dC)}`}; Γ = N'(d1)/(Sσ√T) = ${f4(g.gamma)}.`) +
    p_(`Theta: −SN'(d1)σ/(2√T) ${put ? '+ rXe<sup>−rT</sup>N(−d2)' : '− rXe<sup>−rT</sup>N(d2)'} = ${f4(put ? g.thP : g.thC)} a year, ${nf((put ? g.thP : g.thC) / 365, 5)} a day. The ${put ? 'call' : 'put'} has delta ${f4(put ? g.dC : g.dP)}: Δ<sub>c</sub> − Δ<sub>p</sub> = 1.`);
  const kk = calc();
  greekSteps(kk, { S, X, T, r, sig, put, keys: { price: 'price', delta: 'delta', gamma: 'gamma', theta: 'theta' } });
  kk.r(put ? `**Delta of the call:** put-call parity gives $\\Delta_c = \\Delta_p + 1 = ${tq(g.dP, 6)} + 1 = ${tn(g.dC, 6)}$.` : `**Delta of the put:** put-call parity gives $\\Delta_p = \\Delta_c - 1 = ${tn(g.dC, 6)} - 1 = ${tn(g.dP, 6)}$.`, 'other', put ? g.dC : g.dP);
  return { ...withCalc(Q('L7.greeks', 7, html, parts), kk.steps), solution: sol };
}

// =====================================================================
// Portfolio Greeks and the delta hedge
// =====================================================================

type Row = { name: string; n: number; price: number; delta: number; gamma: number; theta: number };
const rowTable = (rows: Row[], withN = true) => table(['Option', ...(withN ? ['Position'] : []), 'Price', 'Delta', 'Gamma', 'Theta per day'],
  rows.map(o => [o.name, ...(withN ? [(o.n > 0 ? `${nf(o.n, 0)} long` : `${nf(-o.n, 0)} short`)] : []), nf(o.price, 4), nf(o.delta, 4), nf(o.gamma, 4), nf(o.theta, 4)]));

export function bookDraw() {
  for (;;) {
    const S = rstep(10, 80, 0.5), sig = rstep(0.2, 0.5, 0.05), r = rstep(0.02, 0.06, 0.005), g5 = S >= 40 ? 5 : S >= 20 ? 1 : 0.5;
    const X1 = roundTo(S * rstep(0.8, 0.92, 0.01), g5), X2 = roundTo(S, g5), T1 = 3 / 12, T2 = 1 / 12;
    if (X1 >= X2) continue;
    const mk = (name: string, X: number, T: number, put: boolean, n: number): Row => {
      const g = greeks(S, X, T, r, sig);
      return { name, n, price: rd(put ? g.p : g.c, 3), delta: rd(put ? g.dP : g.dC, 3), gamma: rd(g.gamma, 4), theta: rd((put ? g.thP : g.thC) / 365, 4) };
    };
    const rows = [
      mk(`Call (X = ${f2(X1)}, 3 months)`, X1, T1, false, rstep(100, 300, 10)),
      mk(`Call (X = ${f2(X2)}, 1 month)`, X2, T2, false, -rstep(50, 200, 10)),
      mk(`Put (X = ${f2(X1)}, 3 months)`, X1, T1, true, -rstep(50, 200, 10)),
    ];
    if (rows.some(o => o.price < 0.005 || o.gamma < 0.0005)) continue;
    const hedge = mk(`Put (X = ${f2(X2)}, 1 month)`, X2, T2, true, 0);
    const ns = rows.map(o => o.n), V = dot(ns, rows.map(o => o.price)), D = dot(ns, rows.map(o => o.delta)), G = dot(ns, rows.map(o => o.gamma)), Th = dot(ns, rows.map(o => o.theta));
    if (Math.abs(G) < 1 || Math.abs(D) < 2) continue;
    return { S, sig, r, X1, X2, rows, hedge, ns, V, D, G, Th };
  }
}

/** Value, delta, gamma and theta of a book of options, and the shares that make it delta-neutral. */
export function L7_portfolio(): Question {
  const d = bookDraw();
  const html = p_(`A trader holds the following European options on a share that trades at ${e2(d.S)}; each option is on one share. Prices and Greeks per option:`) + rowTable(d.rows) +
    p_('Give the portfolio’s value, its Greeks, and the trade in shares that makes it delta-neutral (negative = sell).');
  const parts = chooseParts([
    { part: N('What is the market value of the portfolio (negative if it is a liability)?', d.V, 'eur', { key: 'V', abs: 0.05 }), w: 0.7 },
    { part: N('What is the delta of the portfolio?', d.D, 'n', { key: 'D', abs: 0.05 }), must: true },
    { part: N('What is its gamma?', d.G, 'n', { key: 'G', abs: 0.05 }), must: true },
    { part: N('What is its theta per day?', d.Th, 'n', { key: 'Th', abs: 0.01 }), w: 0.6 },
    { part: N('How many shares must the trader buy to make the portfolio delta-neutral (negative = sell)?', -d.D, 'n', { key: 'h', abs: 0.05 }), must: true },
  ], 4, 5);
  const sol = p_(`Portfolio Greeks are position-weighted sums: value Σn·price = ${e2(d.V)}, Δ = Σn·Δ = ${f2(d.D)}, Γ = Σn·Γ = ${f2(d.G)}, Θ = Σn·Θ = ${f2(d.Th)} a day.`) +
    p_(`Shares have delta 1 and no gamma, so ${buySell(-d.D, 'shares')} to bring delta to zero; gamma stays ${f2(d.G)}.`);
  const kk = calc(), ns = d.ns;
  kk.r(`**Value:** $\\sum n_i V_i = ${sumMd(ns, d.rows.map(o => o.price))}$.`, 'V', d.V);
  kk.r(`**Delta:** $\\sum n_i \\Delta_i = ${sumMd(ns, d.rows.map(o => o.delta))}$.`, 'D', d.D);
  kk.r(`**Gamma:** $\\sum n_i \\Gamma_i = ${sumMd(ns, d.rows.map(o => o.gamma))}$.`, 'G', d.G);
  kk.r(`**Theta per day:** $\\sum n_i \\Theta_i = ${sumMd(ns, d.rows.map(o => o.theta))}$.`, 'Th', d.Th);
  kk.r(`**Delta hedge:** a share has delta 1, so hold $-\\Delta = -(${tn(d.D, 4)}) = ${tn(-d.D, 4)}$ shares: ${buySell(-d.D, 'shares')}.`, 'h', -d.D);
  return { ...withCalc(Q('L7.portfolio', 7, html, parts), kk.steps), solution: sol };
}

// =====================================================================
// 24-hour change: Δ, Γ and Θ (Taylor approximation)
// =====================================================================

/** Change in value of a portfolio over one day from its delta, gamma and theta, unhedged and delta-hedged. */
export function L7_taylor(): Question {
  for (;;) {
    const S = rstep(10, 100, 0.5), D = rstep(-600, 600, 5), longG = chance(0.5), G = (longG ? 1 : -1) * rstep(5, 80, 0.5);
    const Th = (longG ? -1 : 1) * rstep(2, 60, 0.5), dS = (chance(0.5) ? 1 : -1) * rstep(0.25, Math.max(0.5, S * 0.04), 0.25), V0 = rstep(200, 5000, 10) * (chance(0.7) ? 1 : -1);
    if (Math.abs(D) < 20) continue;
    const un = D * dS + 0.5 * G * dS * dS + Th, he = 0.5 * G * dS * dS + Th, be = Math.sqrt(-2 * Th / G);
    if (Math.abs(he) < 0.3 || !Number.isFinite(be)) continue;
    const html = p_(`A trader’s book of options on a share that trades at ${e2(S)} is worth ${e2(V0)}. Its delta is ${f2(D)}, its gamma ${f2(G)} and its theta ${f2(Th)} per day. Over the next 24 hours the share price moves by ${dS > 0 ? '+' : '−'}${e2(Math.abs(dS))}; volatility and rates stay unchanged.`) +
      p_('Use ΔV ≈ Δ·ΔS + ½Γ·ΔS² + Θ·Δt with Δt = 1 day.');
    const parts = chooseParts([
      { part: N('What is the approximate change in value of the (unhedged) book?', un, 'eur', { key: 'un', abs: 0.05 }), must: true },
      { part: N('What is the approximate value of the book after 24 hours?', V0 + un, 'eur', { key: 'V1', abs: 0.05 }), w: 0.4 },
      { part: N('How many shares must the trader buy today to make the book delta-neutral (negative = sell)?', -D, 'n', { key: 'h' }), w: 0.6 },
      { part: N('What is the approximate change in value of the delta-hedged book over the 24 hours?', he, 'eur', { key: 'he', abs: 0.05 }), must: true },
      { part: N('By how much (in euros, either direction) must the share move for the delta-hedged book to break even over the day?', be, 'eur', { key: 'be' }), w: 0.5 },
      { part: C('What happens to the delta-hedged book if the share barely moves?', ['It loses a little: positive gamma comes with negative theta', 'It gains a little: negative gamma comes with positive theta'], longG ? 0 : 1, 'still'), w: 0.5 },
    ], 3, 5);
    const sol = p_(`ΔV ≈ ${f2(D)} × ${f2(dS)} + ½ × ${f2(G)} × ${f2(dS)}² + ${f2(Th)} = ${e2(un)}. Hedging with ${buySell(-D, 'shares')} removes the delta term: ½ × ${f2(G)} × ${f4(dS * dS)} + ${f2(Th)} = ${e2(he)}.`) +
      p_(`The hedged book breaks even where ½Γ·ΔS² = −Θ, |ΔS| = √(2 × ${f2(-Th)} / ${f2(G)}) = ${e2(be)}. ${longG ? 'Long gamma: larger moves earn money, a quiet day costs theta.' : 'Short gamma: a quiet day earns theta, larger moves lose money.'}`);
    const kk = calc();
    kk.s(`**Delta term:** $\\Delta \\cdot \\Delta S = ${tn(D, 4)} \\times ${tq(dS, 4)} = ${tn(D * dS, 4)}$.`);
    kk.s(`**Gamma term:** $\\frac{1}{2}\\Gamma \\Delta S^2 = 0.5 \\times ${tn(G, 4)} \\times ${tq(dS, 4)}^2 = 0.5 \\times ${tn(G, 4)} \\times ${tn(dS * dS, 4)} = ${tn(0.5 * G * dS * dS, 4)}$.`);
    kk.r(`**Change, unhedged:** $\\Delta V \\approx ${tn(D * dS, 4)} + ${tq(0.5 * G * dS * dS, 4)} + ${tq(Th, 4)} = ${tn(un, 4)}$.`, 'un', un);
    kk.r(`**Value after a day:** $${tn(V0, 2)} + ${tq(un, 4)} = ${tn(V0 + un, 4)}$.`, 'V1', V0 + un);
    kk.r(`**Delta hedge:** shares have delta 1, so hold $-\\Delta = ${tn(-D, 4)}$ shares (${buySell(-D, 'shares')}).`, 'h', -D);
    kk.r(`**Change, delta-hedged:** the delta term cancels: $\\Delta V \\approx \\frac{1}{2}\\Gamma\\Delta S^2 + \\Theta = ${tn(0.5 * G * dS * dS, 4)} + ${tq(Th, 4)} = ${tn(he, 4)}$.`, 'he', he);
    kk.r(`**Break-even move:** $\\frac{1}{2}\\Gamma\\Delta S^2 + \\Theta = 0 \\Rightarrow |\\Delta S| = \\sqrt{\\frac{-2\\Theta}{\\Gamma}} = \\sqrt{\\frac{${tn(-2 * Th, 4)}}{${tn(G, 4)}}} = \\sqrt{${tn(-2 * Th / G, 6)}} = ${tn(be, 4)}$.`, 'be', be);
    kk.r(longG ? `**No move:** only theta remains, ${tn(Th, 4)} < 0: the long-gamma book loses a little on a quiet day.` : `**No move:** only theta remains, ${tn(Th, 4)} > 0: the short-gamma book earns a little on a quiet day.`, 'still');
    return { ...withCalc(Q('L7.taylor', 7, html, parts), kk.steps), solution: sol };
  }
}

// =====================================================================
// Delta-gamma hedge with shares and a traded option
// =====================================================================

/** Gamma-neutral with a traded option, then delta-neutral with shares; theta of the result. */
export function L7_gammaHedge(): Question {
  for (;;) {
    const S = rstep(10, 100, 0.5), sig = rstep(0.2, 0.5, 0.05), r = rstep(0.02, 0.06, 0.005), put = chance(0.5), X = strikeNear(S, 0.95, 1.05), T = pick([1, 2, 3]) / 12;
    const g = greeks(S, X, T, r, sig), o = { price: rd(put ? g.p : g.c, 3), delta: rd(put ? g.dP : g.dC, 3), gamma: rd(g.gamma, 4), theta: rd((put ? g.thP : g.thC) / 365, 4) };
    const D = rstep(-800, 800, 5), G = (chance(0.6) ? -1 : 1) * rstep(10, 150, 0.5), Th = -Math.sign(G) * rstep(5, 80, 0.5);
    if (o.gamma < 0.001 || Math.abs(D) < 20) continue;
    const w = -G / o.gamma, D2 = D + w * o.delta, h = -D2, Th2 = Th + w * o.theta, dS = (chance(0.5) ? 1 : -1) * rstep(0.25, Math.max(0.5, S * 0.03), 0.25);
    const k = put ? 'put' : 'call';
    const html = p_(`A portfolio of options on a share (price ${e2(S)}) has a delta of ${f2(D)}, a gamma of ${f2(G)} and a theta of ${f2(Th)} per day. A traded European ${k} on the share with strike ${e2(X)} and ${mText(T)} to maturity costs ${e2(o.price)} and has delta ${nf(o.delta, 3)}, gamma ${nf(o.gamma, 4)} and theta ${nf(o.theta, 4)} per day.`) +
      p_(`The trader makes the portfolio gamma-neutral with the ${k}s and then delta-neutral with shares (negative numbers = sell).`);
    const parts = chooseParts([
      { part: N(`How many ${k}s must the trader buy?`, w, 'n', { key: 'w' }), must: true },
      { part: N(`What is the delta of the portfolio after adding the ${k}s?`, D2, 'n', { key: 'D2', abs: 0.05 }), w: 0.6 },
      { part: N('How many shares must the trader then buy?', h, 'n', { key: 'h', abs: 0.05 }), must: true },
      { part: N('What is the theta per day of the delta- and gamma-neutral portfolio?', Th2, 'n', { key: 'Th2', abs: 0.01 }), w: 0.7 },
      { part: N(`Approximately how much does the hedged portfolio gain or lose over 24 hours if the share moves by ${dS > 0 ? '+' : '−'}${e2(Math.abs(dS))}?`, Th2, 'eur', { key: 'chg', abs: 0.01 }), w: 0.5 },
    ], 3, 5);
    const sol = p_(`Shares have no gamma, so gamma is neutralised first: w = −Γ<sub>P</sub>/Γ<sub>${k}</sub> = −(${f2(G)})/${nf(o.gamma, 4)} = ${f2(w)} ${k}s. They add w·Δ = ${f2(w * o.delta)} to delta, giving ${f2(D2)}; ${buySell(h, 'shares')}.`) +
      p_(`With Δ = Γ = 0 only theta is left: Θ = ${f2(Th)} + ${f2(w)} × ${nf(o.theta, 4)} = ${f2(Th2)} per day, whatever the share does over the day (to second order).`);
    const kk = calc();
    kk.r(`**Gamma-neutral:** $\\Gamma_P + w\\Gamma_O = 0 \\Rightarrow w = -\\frac{\\Gamma_P}{\\Gamma_O} = -\\frac{${tn(G, 4)}}{${tn(o.gamma, 6)}} = ${tn(w, 4)}$ ${k}s (${w >= 0 ? 'buy' : 'sell'}).`, 'w', w);
    kk.r(`**New delta:** $\\Delta_P + w\\Delta_O = ${tn(D, 4)} + ${tq(w, 4)} \\times ${tq(o.delta, 4)} = ${tn(D, 4)} + ${tq(w * o.delta, 4)} = ${tn(D2, 4)}$.`, 'D2', D2);
    kk.r(`**Delta-neutral with shares:** hold $-${tq(D2, 4)} = ${tn(h, 4)}$ shares (${buySell(h, 'shares')}); shares do not change gamma.`, 'h', h);
    kk.r(`**Theta of the hedged portfolio:** $\\Theta_P + w\\Theta_O = ${tn(Th, 4)} + ${tq(w, 4)} \\times ${tq(o.theta, 6)} = ${tn(Th, 4)} + ${tq(w * o.theta, 4)} = ${tn(Th2, 4)}$ per day (shares have no theta).`, 'Th2', Th2);
    kk.r(`**24-hour change:** with $\\Delta = \\Gamma = 0$, $\\Delta V \\approx \\Theta \\cdot 1 = ${tn(Th2, 4)}$, whatever the move of ${tn(dS, 2)}.`, 'chg', Th2);
    return { ...withCalc(Q('L7.gammaHedge', 7, html, parts), kk.steps), solution: sol };
  }
}

// =====================================================================
// Dynamic delta hedging with rebalancing (table B of problem set 2)
// =====================================================================

export type HedgeLeg = { name: string; n: number; V: number[]; D: number[] };
export type HedgeIn = { S: number[]; dt: number; r: number; legs: HedgeLeg[]; veh: { name: string; V: number[]; D: number[] } };

/** Rebalanced delta hedge. Today the premium of the options is booked in a risk-free account, which also pays for the
 *  hedge trades and earns interest; the hedge is set at every date before the last, where the options pay off. */
export function runHedge(o: HedgeIn) {
  const K = o.S.length - 1, g = Math.exp(o.r * o.dt);
  const P = o.S.map((_, t) => o.legs.reduce((s, l) => s + l.n * l.V[t], 0));
  const D = o.S.map((_, t) => t < K ? o.legs.reduce((s, l) => s + l.n * l.D[t], 0) : 0);
  const h: number[] = [], trade: number[] = [], cf: number[] = [], cash: number[] = [], int: number[] = [], hedged: number[] = [], unhedged: number[] = [];
  for (let t = 0; t <= K; t++) {
    int[t] = t ? cash[t - 1] * (g - 1) : 0;
    h[t] = t < K ? -D[t] / o.veh.D[t] : h[t - 1];
    trade[t] = h[t] - (t ? h[t - 1] : 0);
    cf[t] = -trade[t] * o.veh.V[t];
    cash[t] = (t ? cash[t - 1] + int[t] : -P[0]) + cf[t];
    hedged[t] = P[t] + h[t] * o.veh.V[t] + cash[t];
    unhedged[t] = P[t] - P[0] * g ** t;
  }
  return { K, g, P, D, h, trade, cf, cash, int, hedged, unhedged };
}

/** The steps of a rebalanced hedge, date by date. Result keys: h0, trade1 …, cash0 …, unh, hed, plus `int${K}` and `hK`. */
export function hedgeSteps(k: Calc, o: HedgeIn, res: ReturnType<typeof runHedge>, dateName: (t: number) => string, units: string) {
  const { K, g } = res, isShare = o.veh.D.every(x => x === 1), ns = o.legs.map(l => l.n);
  k.s(`**Growth factor of the risk-free account per period:** $e^{r\\Delta t} = e^{${tn(o.r, 4)} \\times ${tn(o.dt, 6)}} = ${tn(g, 6)}$.`);
  for (let t = 0; t <= K; t++) {
    const when = dateName(t), V = o.legs.map(l => l.V[t]);
    if (t < K) {
      if (t === 0) k.s(`**${when}, value of the options:** $\\sum n_i V_i = ${sumMd(ns, V)}$; the premium $${tn(-res.P[0], 4)}$ goes into the risk-free account.`);
      else k.s(`**${when}, interest:** $${tn(res.cash[t - 1], 4)} \\times (${tn(g, 6)} - 1) = ${tn(res.int[t], 4)}$.`);
      k.s(`**${when}, delta of the options:** $\\sum n_i \\Delta_i = ${sumMd(ns, o.legs.map(l => l.D[t]))}$.`);
      rr(k, isShare ? `**${when}, shares held:** $-\\Delta = ${tn(res.h[t], 4)}$ ${units}.` : `**${when}, hedge position:** $-\\frac{\\Delta}{\\Delta_{${o.veh.name}}} = -\\frac{${tn(res.D[t], 4)}}{${tn(o.veh.D[t], 6)}} = ${tn(res.h[t], 4)}$ ${units}.`, 'h' + t, res.h[t]);
      if (t > 0) rr(k, `**${when}, trade:** $${tn(res.h[t], 4)} - ${tq(res.h[t - 1], 4)} = ${tn(res.trade[t], 4)}$ (${res.trade[t] >= 0 ? 'buy' : 'sell'}).`, 'trade' + t, res.trade[t]);
      rr(k, `**${when}, risk-free account:** $${t === 0 ? tn(-res.P[0], 4) : `${tn(res.cash[t - 1], 4)} + ${tq(res.int[t], 4)}`} - ${tq(res.trade[t], 4)} \\times ${tn(o.veh.V[t], 6)} = ${tn(res.cash[t], 4)}$.`, 'cash' + t, res.cash[t]);
    } else {
      rr(k, `**${when}, interest:** $${tn(res.cash[t - 1], 4)} \\times (${tn(g, 6)} - 1) = ${tn(res.int[t], 4)}$, so the account holds $${tn(res.cash[t - 1], 4)} + ${tq(res.int[t], 4)} = ${tn(res.cash[t], 4)}$.`, 'cash' + t, res.cash[t]);
      k.s(`**${when}, the options pay off:** $\\sum n_i \\times \\text{payoff}_i = ${sumMd(ns, V)}$.`);
      k.s(`**${when}, hedge position:** $${tn(res.h[t], 4)} \\times ${tn(o.veh.V[t], 6)} = ${tn(res.h[t] * o.veh.V[t], 4)}$.`);
      k.r(`**${when}, unhedged position:** options plus the premium grown at $r$: $${tn(res.P[t], 4)} - ${tq(res.P[0], 4)} \\times ${tn(g, 6)}^{${K}} = ${tn(res.P[t], 4)} - ${tq(res.P[0] * g ** K, 4)} = ${tn(res.unhedged[t], 4)}$.`, 'unh', res.unhedged[t]);
      k.r(`**${when}, hedged position:** options + hedge + risk-free account $= ${tn(res.P[t], 4)} + ${tq(res.h[t] * o.veh.V[t], 4)} + ${tq(res.cash[t], 4)} = ${tn(res.hedged[t], 4)}$.`, 'hed', res.hedged[t]);
    }
  }
}

/** Solution table B of a rebalanced hedge. */
const hedgeTable = (o: HedgeIn, res: ReturnType<typeof runHedge>, dateName: (t: number) => string) =>
  table(['Date', 'Share', 'Hedge held', 'Bought (sold)', 'Cash flow', 'Interest', 'Risk-free account', 'Unhedged', 'Hedged'],
    o.S.map((s, t) => [dateName(t), f2(s), nf(res.h[t], 2), nf(res.trade[t], 2), nf(res.cf[t], 2), nf(res.int[t], 2), nf(res.cash[t], 2), nf(res.unhedged[t], 2), nf(res.hedged[t], 2)]));

const HEDGE_RULE = 'Today the premium (the value of the options in the table) is booked in a risk-free account, which also pays for the hedge trades (a negative balance is a loan) and earns interest at the risk-free rate with continuous compounding. Rebalance at every date before maturity; both the unhedged position (options plus premium account) and the hedged position (options, hedge and account) are worth zero today.';

/** Weekly or monthly delta hedging of written calls or puts along a given share price path. */
export function L7_rebalance(): Question {
  for (;;) {
    const weekly = chance(0.5), K = weekly ? pick([3, 4]) : pick([2, 3]), dt = weekly ? 1 / 52 : 1 / 12, T = K * dt;
    const S0 = rstep(10, 80, 0.5), X = strikeNear(S0, 0.95, 1.08), sig = rstep(0.2, 0.5, 0.05), r = rstep(0.02, 0.06, 0.005);
    const put = chance(0.4), size = pick([1, 100]), n = size === 1 ? pick([1000, 2000, 5000, 10000]) : pick([10, 20, 25, 50, 100]);
    const S = [S0];
    for (let t = 1; t <= K; t++) S.push(roundTo(S[t - 1] * Math.exp(sig * Math.sqrt(dt) * rstep(-1.6, 1.6, 0.1)), 0.05));
    const V = S.map((s, t) => t < K ? rd(put ? bs(s, X, T - t * dt, r, sig).p : bs(s, X, T - t * dt, r, sig).c, 3) : Math.max(put ? X - s : s - X, 0));
    const Dl = S.map((s, t) => t < K ? rd(bs(s, X, T - t * dt, r, sig).Nd1 - (put ? 1 : 0), 3) : 0);
    if (V[0] < 0.05) continue;
    const k = put ? 'put' : 'call', unit = weekly ? 'Week' : 'Month', dn = (t: number) => `${unit} ${t}`;
    const o: HedgeIn = { S, dt, r, legs: [{ name: k, n: -n * size, V, D: Dl }], veh: { name: 'S', V: S, D: S.map(() => 1) } };
    const res = runHedge(o);
    const html = p_(`A bank has written ${nf(n, 0)} European ${k}s on a share${size > 1 ? `, each on ${size} shares` : ''}, with strike ${e2(X)} and ${K} ${weekly ? 'weeks' : 'months'} to maturity. It delta-hedges with shares, rebalancing ${weekly ? 'weekly' : 'monthly'}. The risk-free rate is ${pp(r)}. ${HEDGE_RULE}`) +
      p_(`Share price, ${k} value and delta per share (Black-Scholes) at each date:`) +
      table([unit, 'Share price', `${k[0].toUpperCase() + k.slice(1)} value`, 'Delta'], S.map((s, t) => [String(t), f2(s), t < K ? nf(V[t], 3) : `${nf(V[t], 3)} (payoff)`, t < K ? nf(Dl[t], 3) : '—']));
    const parts = chooseParts([
      { part: N(`How many shares does the bank hold after hedging in ${dn(0).toLowerCase()} (negative = short)?`, res.h[0], 'n', { key: 'h0', abs: 0.5 }), must: true },
      { part: N(`How many shares does it buy in ${dn(1).toLowerCase()} (negative = sell)?`, res.trade[1], 'n', { key: 'trade1', abs: 0.5 }), w: 0.8 },
      { part: N(`What is the balance of the risk-free account after rebalancing in ${dn(1).toLowerCase()}?`, res.cash[1], 'eur', { key: 'cash1', abs: 0.5 }), w: 0.5 },
      { part: N(`What is the value of the unhedged position at maturity (${dn(K).toLowerCase()})?`, res.unhedged[K], 'eur', { key: 'unh', abs: 0.5 }), w: 0.8 },
      { part: N('What is the value of the hedged position at maturity?', res.hedged[K], 'eur', { key: 'hed', abs: 0.5 }), must: true },
    ], 3, 5);
    const sol = hedgeTable(o, res, dn) +
      p_(`Shares held = −(position delta) = ${nf(n * size, 0)} × delta ${put ? '(negative: the bank shorts shares against written puts)' : ''}. At maturity the unhedged position is worth ${e2(res.unhedged[K])}, the hedged one ${e2(res.hedged[K])}: the hedge ${Math.abs(res.hedged[K]) < Math.abs(res.unhedged[K]) ? 'removes most of the risk; what is left comes from rebalancing only at discrete dates (gamma) and from rounding' : 'did not help on this path; with discrete rebalancing a large move between dates leaves a gamma loss'}.`);
    const kk = calc();
    hedgeSteps(kk, o, res, dn, 'shares');
    return { ...withCalc(Q('L7.rebalance', 7, html, parts), kk.steps), solution: sol };
  }
}

// =====================================================================
// Risk profile of delta-hedged portfolios (problem set 2, exercise 4)
// =====================================================================

type ExLeg = { k: 'c' | 'p'; m: 'at-the-money' | 'out-of-the-money' | 'deep in-the-money' | 'deep out-of-the-money'; q: number };
const EX_TEMPLATES: { legs: ExLeg[]; fut?: boolean }[] = [
  { legs: [{ k: 'p', m: 'at-the-money', q: 1 }] },
  { legs: [{ k: 'c', m: 'at-the-money', q: -1 }], fut: true },
  { legs: [{ k: 'c', m: 'at-the-money', q: -1 }, { k: 'p', m: 'out-of-the-money', q: -1 }] },
  { legs: [{ k: 'c', m: 'at-the-money', q: 1 }, { k: 'p', m: 'deep in-the-money', q: -1 }] },
  { legs: [{ k: 'c', m: 'out-of-the-money', q: 1 }, { k: 'p', m: 'out-of-the-money', q: 1 }] },
  { legs: [{ k: 'c', m: 'deep out-of-the-money', q: 1 }, { k: 'p', m: 'at-the-money', q: -1 }] },
  { legs: [{ k: 'c', m: 'deep in-the-money', q: 1 }, { k: 'c', m: 'at-the-money', q: -1 }], fut: true },
  { legs: [{ k: 'p', m: 'at-the-money', q: -1 }] },
];
const MONEY: Record<ExLeg['m'], [number, number]> = { 'at-the-money': [1, 1], 'out-of-the-money': [1.1, 0.9], 'deep in-the-money': [0.7, 1.3], 'deep out-of-the-money': [1.3, 0.7] };

/** Delta-hedged positions: hedge, gamma, shape of the 24-hour profit and loss, and its value for one move. */
export function L7_exposure(): Question {
  for (;;) {
    const tpl = pick(EX_TEMPLATES), S = rstep(20, 100, 1), sig = rstep(0.2, 0.45, 0.05), r = rstep(0.02, 0.05, 0.005), T = pick([2, 3, 6]) / 12, n = 100;
    const fut = tpl.fut ?? chance(0.3);
    const legs = tpl.legs.map(l => {
      const X = Math.round(S * MONEY[l.m][l.k === 'c' ? 0 : 1]), g = greeks(S, X, T, r, sig), put = l.k === 'p';
      return { ...l, X, q: l.q * n, delta: rd(put ? g.dP : g.dC, 4), gamma: rd(g.gamma, 4), theta: rd((put ? g.thP : g.thC) / 365, 4) };
    });
    const qs = legs.map(l => l.q), D = dot(qs, legs.map(l => l.delta)), G = dot(qs, legs.map(l => l.gamma)), Th = dot(qs, legs.map(l => l.theta));
    if (Math.abs(G) < 0.3) continue;
    const dS = (chance(0.5) ? 1 : -1) * rstep(1, Math.max(2, S * 0.05), 0.5), chg = 0.5 * G * dS * dS + Th;
    const veh = fut ? 'futures contracts on the share (each on one share; take their delta as 1 and their gamma as 0)' : 'shares';
    const legText = (l: typeof legs[number]) => `${l.q > 0 ? 'long' : 'short'} ${Math.abs(l.q)} ${l.m} ${l.k === 'c' ? 'calls' : 'puts'} (X = ${f2(l.X)})`;
    const html = p_(`A share trades at ${e2(S)}. A trader holds ${legs.map(legText).join(' and ')}, all European with ${mText(T)} to maturity, and delta-hedges the position with ${veh}. Greeks per option:`) +
      table(['Option', 'Delta', 'Gamma', 'Theta per day'], legs.map(l => [`${l.k === 'c' ? 'Call' : 'Put'} X = ${f2(l.X)}`, nf(l.delta, 4), nf(l.gamma, 4), nf(l.theta, 4)]));
    const shapes = ['Convex (U-shaped): the hedged position gains from a large move in either direction and loses a little if the share barely moves', 'Concave (∩-shaped): the hedged position loses from a large move in either direction and gains a little if the share barely moves', 'Flat: the delta hedge removes all risk over the day'];
    const parts = chooseParts([
      { part: N(`How many ${fut ? 'futures contracts' : 'shares'} must the trader buy to delta-hedge (negative = sell)?`, -D, 'n', { key: 'h', abs: 0.05 }), must: true },
      { part: N('What is the gamma of the hedged position?', G, 'n', { key: 'G', abs: 0.02 }), w: 0.8 },
      { part: C('What does the change in value of the hedged position over 24 hours look like as a function of the change in the share price?', shapes, G > 0 ? 0 : 1, 'shape'), must: true },
      { part: N('What is the theta per day of the hedged position?', Th, 'n', { key: 'Th', abs: 0.01 }), w: 0.4 },
      { part: N(`Approximately how much does the hedged position gain or lose over 24 hours if the share moves by ${dS > 0 ? '+' : '−'}${e2(Math.abs(dS))}?`, chg, 'eur', { key: 'chg', abs: 0.05 }), w: 0.6 },
    ], 3, 5);
    const sol = p_(`Delta of the options: ${legs.map(l => `${l.q} × ${nf(l.delta, 4)}`).join(' + ')} = ${f2(D)}; hedge: ${buySell(-D, fut ? 'futures' : 'shares')}. ${fut ? 'Futures' : 'Shares'} have no gamma, so the hedged position keeps Γ = ${f2(G)} and Θ = ${f2(Th)} a day.`) +
      p_(`Over a day ΔV ≈ ½Γ·ΔS² + Θ: ${G > 0 ? 'a parabola opening upwards (long gamma, paid for with negative theta)' : 'a parabola opening downwards (short gamma, which earns theta)'}. For ΔS = ${f2(dS)}: ${e2(chg)}.`);
    const kk = calc();
    kk.r(`**Delta hedge:** delta of the options $= ${sumMd(qs, legs.map(l => l.delta))}$, so ${fut ? 'futures' : 'shares'} (delta 1): $-\\Delta = ${tn(-D, 4)}$.`, 'h', -D);
    kk.r(`**Gamma of the hedged position:** ${fut ? 'futures' : 'shares'} add none: $\\sum q_i\\Gamma_i = ${sumMd(qs, legs.map(l => l.gamma))}$.`, 'G', G);
    kk.r(G > 0 ? `**Shape:** $\\Delta V \\approx \\frac{1}{2}\\Gamma\\Delta S^2 + \\Theta$ with $\\Gamma = ${tn(G, 4)} > 0$: a U-shaped (convex) profile, gains from large moves either way.` : `**Shape:** $\\Delta V \\approx \\frac{1}{2}\\Gamma\\Delta S^2 + \\Theta$ with $\\Gamma = ${tn(G, 4)} < 0$: an ∩-shaped (concave) profile, losses from large moves either way.`, 'shape');
    kk.r(`**Theta of the hedged position:** $\\sum q_i\\Theta_i = ${sumMd(qs, legs.map(l => l.theta))}$ per day.`, 'Th', Th);
    kk.r(`**Change for a move of ${tn(dS, 2)}:** $\\frac{1}{2} \\times ${tn(G, 4)} \\times ${tq(dS, 2)}^2 + ${tq(Th, 4)} = ${tn(0.5 * G * dS * dS, 4)} + ${tq(Th, 4)} = ${tn(chg, 4)}$.`, 'chg', chg);
    return { ...withCalc(Q('L7.exposure', 7, html, parts), kk.steps), solution: sol };
  }
}

// =====================================================================
// PROBLEM SET 2 (2020) — exercise by exercise
// =====================================================================

/** Exercise 1: options table with blanks (Nokia), the portfolio and its hedges. */
export function ex1Draw() {
  for (;;) {
    const S = rstep(10, 60, 0.5), sig = rstep(0.2, 0.45, 0.05), r = rstep(0.02, 0.06, 0.005), g5 = S >= 40 ? 2 : S >= 20 ? 1 : 0.5;
    const X1 = roundTo(S * rstep(0.75, 0.85, 0.01), g5), X2 = roundTo(S, g5), T1 = 3 / 12, T2 = 1 / 12;
    const a = greeks(S, X1, T1, r, sig), b = greeks(S, X2, T2, r, sig);
    // As shown in the table (prices 3 decimals, deltas 3, gammas 4, thetas per day 4).
    const c1 = rd(a.c, 3), dc1 = rd(a.dC, 3), gc1 = rd(a.gamma, 4), gc2 = rd(b.gamma, 4), thc2 = rd(b.thC / 365, 4);
    const p1 = rd(a.p, 3), dp1 = rd(a.dP, 3), thp1 = rd(a.thP / 365, 4), p2 = rd(b.p, 3), dp2 = rd(b.dP, 3), thp2 = rd(b.thP / 365, 4);
    if (p1 < 0.005 || thp1 > -0.00005) continue;
    const PV1 = X1 * Math.exp(-r * T1), PV2 = X2 * Math.exp(-r * T2);
    const c2 = p2 + S - PV2, dc2 = dp2 + 1, gp1 = gc1, gp2 = gc2, thc1 = thp1 - r * PV1 / 365;
    const n1 = rstep(100, 300, 10), n2 = -rstep(60, 200, 2), n3 = -rstep(40, 150, 5);
    const ns = [n1, n2, n3], price = [c1, c2, p1], delta = [dc1, dc2, dp1], gamma = [gc1, gc2, gp1], theta = [thc1, thc2, thp1];
    const V = dot(ns, price), D = dot(ns, delta), G = dot(ns, gamma), Th = dot(ns, theta);
    const dS = -rstep(0.25, Math.max(0.5, S * 0.03), 0.25), heD = 0.5 * G * dS * dS + Th;
    const w = -G / gp2, hDG = -(D + w * dp2), heDG = Th + w * thp2;
    if (Math.abs(G) < 2 || Math.abs(w) < 1) continue;
    return { S, sig, r, X1, X2, T1, T2, PV1, PV2, c1, dc1, gc1, gc2, thc2, p1, dp1, thp1, p2, dp2, thp2, c2, dc2, gp1, gp2, thc1, ns, price, delta, gamma, theta, V, D, G, Th, dS, heD, w, hDG, heDG };
  }
}
const ex1Intro = (d: ReturnType<typeof ex1Draw>) => p_(`European options on the shares of a company (one option on one share) trade on an exchange. The share trades at ${e2(d.S)} and pays no dividends over the next 3 months; its volatility is ${pp(d.sig, 0)} and the risk-free rate is ${pp(d.r)}. ${CONT} Theta is per day.`);
const ex1Table = (d: ReturnType<typeof ex1Draw>, filled: boolean) => {
  const q = '?', v = (x: number, dd: number) => nf(x, dd);
  return table(['', `Call X = ${f2(d.X1)}, 3 months`, `Call X = ${f2(d.X2)}, 1 month`, `Put X = ${f2(d.X1)}, 3 months`, `Put X = ${f2(d.X2)}, 1 month`], [
    ['Price', v(d.c1, 3), filled ? v(d.c2, 4) : q, v(d.p1, 3), v(d.p2, 3)],
    ['Delta', v(d.dc1, 3), filled ? v(d.dc2, 3) : q, v(d.dp1, 3), v(d.dp2, 3)],
    ['Gamma', v(d.gc1, 4), v(d.gc2, 4), filled ? v(d.gp1, 4) : q, filled ? v(d.gp2, 4) : q],
    ['Theta per day', filled ? v(d.thc1, 5) : q, v(d.thc2, 4), v(d.thp1, 4), v(d.thp2, 4)],
  ]);
};

/** Exercise 1.1: fill in the table from put-call parity. */
export function PS7_ex1a(): Question {
  const d = ex1Draw();
  const html = ex1Intro(d) + ex1Table(d, false) + p_('Fill in the missing values using the relations between calls and puts with the same strike and maturity.');
  const parts: Part[] = [
    N(`Price of the call (X = ${f2(d.X2)}, 1 month)?`, d.c2, 'eur', { key: 'c2' }),
    N(`Delta of the call (X = ${f2(d.X2)}, 1 month)?`, d.dc2, 'n', { key: 'dc2', abs: 0.002 }),
    N(`Gamma of the put (X = ${f2(d.X1)}, 3 months)?`, d.gp1, 'n', { key: 'gp1', abs: 0.0002 }),
    N(`Gamma of the put (X = ${f2(d.X2)}, 1 month)?`, d.gp2, 'n', { key: 'gp2', abs: 0.0002 }),
    N(`Theta per day of the call (X = ${f2(d.X1)}, 3 months)?`, d.thc1, 'n', { key: 'thc1', abs: 0.0001 }),
  ];
  const sol = p_(`Parity c − p = S − Xe<sup>−rT</sup> gives c = ${nf(d.p2, 3)} + ${f2(d.S)} − ${f4(d.PV2)} = ${e2(d.c2)}. Differentiating parity in S: Δ<sub>c</sub> − Δ<sub>p</sub> = 1, so Δ<sub>c</sub> = ${nf(d.dp2, 3)} + 1 = ${nf(d.dc2, 3)}; a second time: Γ<sub>c</sub> = Γ<sub>p</sub>.`) +
    p_(`In time: Θ<sub>c</sub> − Θ<sub>p</sub> = −rXe<sup>−rT</sup> a year, so per day Θ<sub>c</sub> = ${nf(d.thp1, 4)} − ${f4(d.r)} × ${f4(d.PV1)}/365 = ${nf(d.thc1, 5)}.`) + ex1Table(d, true);
  const kk = calc();
  kk.s(`**Present value of the strike ${f2(d.X2)}:** $Xe^{-rT} = ${tn(d.X2)} \\times e^{-${tn(d.r, 4)} \\times ${tn(d.T2, 6)}} = ${tn(d.PV2, 4)}$.`);
  kk.r(`**Call price by parity:** $c = p + S - Xe^{-rT} = ${tn(d.p2, 4)} + ${tn(d.S)} - ${tn(d.PV2, 4)} = ${tn(d.c2, 4)}$.`, 'c2', d.c2);
  kk.r(`**Call delta:** $\\Delta_c = \\Delta_p + 1 = ${tq(d.dp2, 4)} + 1 = ${tn(d.dc2, 4)}$.`, 'dc2', d.dc2);
  kk.r(`**Put gamma (X = ${f2(d.X1)}):** equal to the call gamma, $\\Gamma_p = \\Gamma_c = ${tn(d.gc1, 6)}$.`, 'gp1', d.gp1);
  kk.r(`**Put gamma (X = ${f2(d.X2)}):** $\\Gamma_p = \\Gamma_c = ${tn(d.gc2, 6)}$.`, 'gp2', d.gp2);
  kk.s(`**Present value of the strike ${f2(d.X1)}:** $Xe^{-rT} = ${tn(d.X1)} \\times e^{-${tn(d.r, 4)} \\times 0.25} = ${tn(d.PV1, 4)}$.`);
  kk.r(`**Call theta per day:** $\\Theta_c = \\Theta_p - \\frac{rXe^{-rT}}{365} = ${tn(d.thp1, 6)} - \\frac{${tn(d.r, 4)} \\times ${tn(d.PV1, 4)}}{365} = ${tn(d.thp1, 6)} - ${tn(d.r * d.PV1 / 365, 6)} = ${tn(d.thc1, 6)}$.`, 'thc1', d.thc1);
  return { ...withCalc(Q('PS7.ex1a', 7, html, parts), kk.steps), solution: sol };
}

/** Exercise 1.2–1.6: value and Greeks of the portfolio, delta hedge with shares, delta-gamma hedge with puts. */
export function PS7_ex1b(): Question {
  const d = ex1Draw(), [n1, n2, n3] = d.ns;
  const html = ex1Intro(d) + ex1Table(d, true) +
    p_(`An investor holds ${n1} long calls (X = ${f2(d.X1)}, 3 months), ${-n2} short calls (X = ${f2(d.X2)}, 1 month) and ${-n3} short puts (X = ${f2(d.X1)}, 3 months). Over the next 24 hours the share falls by ${e2(-d.dS)}. Negative numbers of shares or options mean selling.`);
  const parts = chooseParts([
    { part: N('What is the market value of the portfolio?', d.V, 'eur', { key: 'V', abs: 0.05 }), w: 0.7 },
    { part: N('What is its delta?', d.D, 'n', { key: 'D', abs: 0.05 }), must: true },
    { part: N('What is its gamma?', d.G, 'n', { key: 'G', abs: 0.02 }), must: true },
    { part: N('How many shares make it delta-neutral?', -d.D, 'n', { key: 'h', abs: 0.05 }), w: 0.7 },
    { part: N('Approximately how much does the delta-hedged portfolio gain or lose over the 24 hours?', d.heD, 'eur', { key: 'heD', abs: 0.02 }), must: true },
    { part: N(`How many puts (X = ${f2(d.X2)}, 1 month) make the portfolio gamma-neutral?`, d.w, 'n', { key: 'w' }), must: true },
    { part: N('How many shares then make it delta-neutral as well?', d.hDG, 'n', { key: 'hDG', abs: 0.05 }), w: 0.8 },
    { part: N('Approximately how much does the delta- and gamma-hedged portfolio gain or lose over the 24 hours?', d.heDG, 'eur', { key: 'heDG', abs: 0.02 }), w: 0.8 },
  ], 6, 8);
  const sol = p_(`Value Σn·price = ${e2(d.V)}; Δ = ${f2(d.D)}; Γ = ${f2(d.G)}; Θ = ${f2(d.Th)} a day. Delta hedge: ${buySell(-d.D, 'shares')}; over the day ΔV ≈ ½Γ(ΔS)² + Θ = ½ × ${f2(d.G)} × ${f4(d.dS * d.dS)} + ${f2(d.Th)} = ${e2(d.heD)}.`) +
    p_(`Delta-gamma hedge: w = −Γ/Γ<sub>put</sub> = ${f2(d.w)} puts, then ${buySell(d.hDG, 'shares')}; only theta is left: ${f2(d.Th)} + ${f2(d.w)} × ${nf(d.thp2, 4)} = ${e2(d.heDG)}.`);
  const kk = calc(), ns = d.ns;
  kk.r(`**Value:** $${sumMd(ns, d.price)}$.`, 'V', d.V);
  kk.r(`**Delta:** $${sumMd(ns, d.delta)}$.`, 'D', d.D);
  kk.r(`**Gamma:** $${sumMd(ns, d.gamma)}$.`, 'G', d.G);
  kk.s(`**Theta per day:** $${sumMd(ns, d.theta)}$.`);
  kk.r(`**Delta hedge:** hold $-\\Delta = ${tn(-d.D, 4)}$ shares.`, 'h', -d.D);
  kk.r(`**24 hours, delta-hedged:** $\\Delta V \\approx \\frac{1}{2}\\Gamma\\Delta S^2 + \\Theta = 0.5 \\times ${tn(d.G, 4)} \\times ${tq(d.dS, 2)}^2 + ${tq(d.Th, 4)} = ${tn(0.5 * d.G * d.dS * d.dS, 4)} + ${tq(d.Th, 4)} = ${tn(d.heD, 4)}$.`, 'heD', d.heD);
  kk.r(`**Gamma-neutral with puts:** $w = -\\frac{\\Gamma}{\\Gamma_{put}} = -\\frac{${tn(d.G, 4)}}{${tn(d.gp2, 6)}} = ${tn(d.w, 4)}$.`, 'w', d.w);
  kk.r(`**Shares:** $-(\\Delta + w\\Delta_{put}) = -(${tn(d.D, 4)} + ${tq(d.w, 4)} \\times ${tq(d.dp2, 4)}) = -(${tn(d.D, 4)} + ${tq(d.w * d.dp2, 4)}) = ${tn(d.hDG, 4)}$.`, 'hDG', d.hDG);
  kk.r(`**24 hours, delta- and gamma-hedged:** only theta is left: $\\Theta + w\\Theta_{put} = ${tn(d.Th, 4)} + ${tq(d.w, 4)} \\times ${tq(d.thp2, 6)} = ${tn(d.heDG, 4)}$.`, 'heDG', d.heDG);
  return { ...withCalc(Q('PS7.ex1b', 7, html, parts), kk.steps), solution: sol };
}

/** Exercise 2: the GEO share, weekly data. */
export function ex2Draw() {
  for (;;) {
    const S0 = rstep(8, 30, 0.5), X = roundTo(S0 * rstep(1.04, 1.12, 0.01), 0.5), mu = rstep(0.1, 0.3, 0.05), sig = rstep(0.3, 0.5, 0.05), r = rstep(0.02, 0.08, 0.01);
    const K = 3, dt = 1 / 52, T = K * dt, S = [S0];
    for (let t = 1; t <= K; t++) S.push(roundTo(S[t - 1] * Math.exp(sig * Math.sqrt(dt) * rstep(-1.6, 1.6, 0.1)), 0.25));
    const G = S.map((s, t) => t < K ? greeks(s, X, T - t * dt, r, sig) : null);
    const row = (t: number) => { const g = G[t]!; return { dc: rd(g.dC, 3), dp: rd(g.dP, 3), gc: rd(g.gamma, 3), gp: rd(g.gamma, 3), thc: rd(g.thC / 365, 4), thp: rd(g.thP / 365, 4), c: rd(g.c, 3), p: rd(g.p, 3) }; };
    const A = [0, 1, 2].map(row);
    if (A[0].c < 0.02 || A.some(a => a.gc < 0.01)) continue;
    const sq = sig * Math.sqrt(T), d2mu = (Math.log(S0 / X) + (mu - sig * sig / 2) * T) / sq, pReal = Phi(d2mu);
    const eps = [0, 1, 2].map(() => rstep(-1.8, 1.8, 0.01)), drift = (mu - sig * sig / 2) * dt, vol = sig * Math.sqrt(dt), sim = [S0];
    for (const e of eps) sim.push(sim[sim.length - 1] * Math.exp(drift + vol * e));
    const nc = rstep(10, 40, 1), np = rstep(5, 30, 1);
    return { S0, X, mu, sig, r, K, dt, T, S, A, d2mu, pReal, sq, eps, drift, vol, sim, nc, np };
  }
}
const ex2Intro = (d: ReturnType<typeof ex2Draw>) => p_(`The share price of a company follows dS = ${f2(d.mu)} S dt + ${f2(d.sig)} S dz, where dz is a Wiener process. European options on the share (each on 100 shares) have strike ${e2(d.X)} and mature in 3 weeks; the share trades at ${e2(d.S0)}. The risk-free rate is ${pp(d.r)}. ${CONT} Use weeks/52; theta is per day.`);

/** Exercise 2.1, 2.2 and 2.5: probability of exercise, the missing Greeks of table A, and a simulated path. */
export function PS7_ex2a(): Question {
  const d = ex2Draw(), A = d.A, sim = d.sim;
  const html = ex2Intro(d) + p_('Table A (per share):') +
    table(['Week', 'S', 'Call delta', 'Put delta', 'Call gamma', 'Put gamma', 'Call theta', 'Put theta'], [
      ['0', f2(d.S[0]), nf(A[0].dc, 3), '?', nf(A[0].gc, 3), '?', '?', nf(A[0].thp, 4)],
      ['1', f2(d.S[1]), nf(A[1].dc, 3), nf(A[1].dp, 3), nf(A[1].gc, 3), nf(A[1].gp, 3), nf(A[1].thc, 4), nf(A[1].thp, 4)],
      ['2', f2(d.S[2]), '?', nf(A[2].dp, 3), '?', nf(A[2].gp, 3), nf(A[2].thc, 4), nf(A[2].thp, 4)],
    ]) + p_(`For a simulated path use weekly steps S<sub>t+1</sub> = S<sub>t</sub> exp[(μ − σ²/2)Δt + σ√Δt ε] with the standard normal draws ε = ${d.eps.map(e => nf(e, 2)).join(', ')}. ${NOTE_PCT}`);
  const thc0 = A[0].thp - d.r * d.X * Math.exp(-d.r * d.T) / 365;
  const parts = chooseParts([
    { part: N('What is the (real-world) probability that the call is exercised at maturity?', d.pReal * 100, 'pct', { key: 'pReal' }), must: true },
    { part: N('Put delta in week 0?', A[0].dc - 1, 'n', { key: 'dp0', abs: 0.002 }), must: true },
    { part: N('Put gamma in week 0?', A[0].gc, 'n', { key: 'gp0', abs: 0.002 }), w: 0.5 },
    { part: N('Call theta per day in week 0?', thc0, 'n', { key: 'thc0', abs: 0.0002 }), w: 0.7 },
    { part: N('Call delta in week 2?', A[2].dp + 1, 'n', { key: 'dc2', abs: 0.002 }), w: 0.8 },
    { part: N('Simulated path: share price after week 1?', sim[1], 'eur', { key: 's1' }), w: 0.7 },
    { part: N('Simulated path: share price after week 3?', sim[3], 'eur', { key: 's3' }), must: true },
  ], 5, 6);
  const sol = p_(`ln S<sub>T</sub> is normal with mean ln S<sub>0</sub> + (μ − σ²/2)T: d2 = [ln(${f2(d.S0)}/${f2(d.X)}) + (${f2(d.mu)} − ${f4(d.sig * d.sig / 2)}) × ${f4(d.T)}]/${f4(d.sq)} = ${f4(d.d2mu)}, P(S<sub>T</sub> > X) = ${pp(d.pReal)}.`) +
    p_(`Table A: Δ<sub>p</sub> = Δ<sub>c</sub> − 1, Γ<sub>p</sub> = Γ<sub>c</sub>, Θ<sub>c</sub> = Θ<sub>p</sub> − rXe<sup>−r(T−t)</sup>/365. Week 0: Δ<sub>p</sub> = ${nf(A[0].dc - 1, 3)}, Γ<sub>p</sub> = ${nf(A[0].gc, 3)}, Θ<sub>c</sub> = ${nf(thc0, 4)}; week 2: Δ<sub>c</sub> = ${nf(A[2].dp + 1, 3)}, Γ<sub>c</sub> = ${nf(A[2].gp, 3)}.`) +
    p_(`Simulated path: ${sim.map(s => f2(s)).join(' → ')}.`);
  const kk = calc(), PVX = d.X * Math.exp(-d.r * d.T);
  kk.s(`**Time and volatility:** $T = 3/52 = ${tn(d.T, 6)}$, $\\sigma\\sqrt T = ${tn(d.sig, 4)} \\times ${tn(Math.sqrt(d.T), 6)} = ${tn(d.sq, 6)}$.`);
  kk.r(`**Real-world probability:** $d_2 = \\frac{\\ln(S/X) + (\\mu - \\sigma^2/2)T}{\\sigma\\sqrt T} = \\frac{${tn(Math.log(d.S0 / d.X), 6)} + (${tn(d.mu, 4)} - ${tn(d.sig * d.sig / 2, 6)}) \\times ${tn(d.T, 6)}}{${tn(d.sq, 6)}} = ${tn(d.d2mu, 4)}$, so $N(${tn(d.d2mu, 4)}) = ${tn(d.pReal, 6)}$, i.e. ${tn(d.pReal * 100, 2)}%.`, 'pReal', d.pReal * 100);
  kk.r(`**Week 0, put delta:** $\\Delta_p = \\Delta_c - 1 = ${tn(A[0].dc, 4)} - 1 = ${tn(A[0].dc - 1, 4)}$.`, 'dp0', A[0].dc - 1);
  kk.r(`**Week 0, put gamma:** $\\Gamma_p = \\Gamma_c = ${tn(A[0].gc, 4)}$.`, 'gp0', A[0].gc);
  kk.r(`**Week 0, call theta:** $\\Theta_c = \\Theta_p - \\frac{rXe^{-rT}}{365} = ${tn(A[0].thp, 6)} - \\frac{${tn(d.r, 4)} \\times ${tn(PVX, 4)}}{365} = ${tn(A[0].thp, 6)} - ${tn(d.r * PVX / 365, 6)} = ${tn(thc0, 6)}$.`, 'thc0', thc0);
  kk.r(`**Week 2, call delta:** $\\Delta_c = \\Delta_p + 1 = ${tq(A[2].dp, 4)} + 1 = ${tn(A[2].dp + 1, 4)}$ (and $\\Gamma_c = \\Gamma_p = ${tn(A[2].gp, 4)}$).`, 'dc2', A[2].dp + 1);
  kk.s(`**Simulation, weekly drift and volatility:** $(\\mu - \\sigma^2/2)\\Delta t = (${tn(d.mu, 4)} - ${tn(d.sig * d.sig / 2, 6)}) / 52 = ${tn(d.drift, 6)}$ and $\\sigma\\sqrt{\\Delta t} = ${tn(d.sig, 4)} / \\sqrt{52} = ${tn(d.vol, 6)}$.`);
  for (let t = 1; t <= 3; t++) {
    const e = d.eps[t - 1], md = `**Simulated week ${t}:** $S_${t} = ${tn(sim[t - 1], 4)} \\times e^{${tn(d.drift, 6)} + ${tn(d.vol, 6)} \\times ${tq(e, 2)}} = ${tn(sim[t - 1], 4)} \\times e^{${tn(d.drift + d.vol * e, 6)}} = ${tn(sim[t], 4)}$.`;
    if (t === 1) kk.r(md, 's1', sim[1]); else if (t === 3) kk.r(md, 's3', sim[3]); else kk.s(md);
  }
  return { ...withCalc(Q('PS7.ex2a', 7, html, parts), kk.steps), solution: sol };
}

/** Exercise 2.3–2.4: weekly delta hedging of written calls and puts (table B). */
export function PS7_ex2b(): Question {
  const d = ex2Draw(), A = d.A, K = d.K;
  const cV = d.S.map((s, t) => t < K ? A[t].c : Math.max(s - d.X, 0)), pV = d.S.map((s, t) => t < K ? A[t].p : Math.max(d.X - s, 0));
  const o: HedgeIn = { S: d.S, dt: d.dt, r: d.r, legs: [
    { name: 'call', n: -d.nc * 100, V: cV, D: d.S.map((_, t) => t < K ? A[t].dc : 0) },
    { name: 'put', n: -d.np * 100, V: pV, D: d.S.map((_, t) => t < K ? A[t].dp : 0) },
  ], veh: { name: 'S', V: d.S, D: d.S.map(() => 1) } };
  const res = runHedge(o), dn = (t: number) => `Week ${t}`;
  const html = ex2Intro(d) + p_(`A bank is short ${d.np} puts and ${d.nc} calls and delta-hedges the position weekly with shares. ${HEDGE_RULE} Share prices, option values and deltas per share:`) +
    table(['Week', 'S', 'Call value', 'Call delta', 'Put value', 'Put delta'], d.S.map((s, t) => [String(t), f2(s), nf(cV[t], 3), t < K ? nf(A[t].dc, 3) : '—', nf(pV[t], 3), t < K ? nf(A[t].dp, 3) : '—']));
  const parts = chooseParts([
    { part: N('How many shares does the bank hold after hedging in week 0 (negative = short)?', res.h[0], 'n', { key: 'h0', abs: 0.5 }), must: true },
    { part: N('How many shares does it buy in week 1 (negative = sell)?', res.trade[1], 'n', { key: 'trade1', abs: 0.5 }), w: 0.7 },
    { part: N('How many shares does it buy in week 2 (negative = sell)?', res.trade[2], 'n', { key: 'trade2', abs: 0.5 }), w: 0.6 },
    { part: N('What is the balance of the risk-free account after rebalancing in week 1?', res.cash[1], 'eur', { key: 'cash1', abs: 0.5 }), w: 0.5 },
    { part: N('What is the value of the unhedged position in week 3?', res.unhedged[K], 'eur', { key: 'unh', abs: 0.5 }), must: true },
    { part: N('What is the value of the hedged position in week 3?', res.hedged[K], 'eur', { key: 'hed', abs: 0.5 }), must: true },
  ], 4, 5);
  const sol = hedgeTable(o, res, dn) + p_(`Position delta = −100 × (${d.nc} × Δ<sub>c</sub> + ${d.np} × Δ<sub>p</sub>); shares held = −(position delta). The hedge ${Math.abs(res.hedged[K]) < Math.abs(res.unhedged[K]) ? 'cuts the result from ' + e2(res.unhedged[K]) + ' to ' + e2(res.hedged[K]) : 'does not help on this path'}; the remainder comes from weekly (not continuous) rebalancing with a short-gamma position.`);
  const kk = calc();
  hedgeSteps(kk, o, res, dn, 'shares');
  return { ...withCalc(Q('PS7.ex2b', 7, html, parts), kk.steps), solution: sol };
}

/** Exercise 3: written calls hedged with puts or with shares, 24 hours later; then delta and gamma. */
export function PS7_ex3(): Question {
  for (;;) {
    const S = rstep(30, 90, 1), sig = rstep(0.3, 0.6, 0.05), r = rstep(0.02, 0.06, 0.005), Nc = pick([500, 1000, 2000]);
    const Xc = Math.round(S * rstep(1.05, 1.12, 0.01)), Xp = Math.round(S * rstep(0.88, 0.95, 0.01)), dc = rint(45, 70), dp = rint(25, 40);
    const Tc = dc / 365, Tp = dp / 365, gc = greeks(S, Xc, Tc, r, sig), gp = greeks(S, Xp, Tp, r, sig);
    const c0 = rd(gc.c, 2), Dc = rd(gc.dC, 2), Gc = rd(gc.gamma, 3), p0 = rd(gp.p, 2), Dp = rd(gp.dP, 2), Gp = rd(gp.gamma, 3);
    if (p0 < 0.05 || Dp > -0.03 || Gp < 0.005) continue;
    const grid = [-2, -1, 0, 1, 2].map(x => S + x), c1 = grid.map(s => rd(bs(s, Xc, Tc - 1 / 365, r, sig).c, 2)), p1 = grid.map(s => rd(bs(s, Xp, Tp - 1 / 365, r, sig).p, 2));
    const nP = Nc * Dc / Dp, nS = Nc * Dc, w = Nc * Gc / Gp, nS2 = Nc * Dc - w * Dp;
    const ch = grid.map((s, i) => { const un = -Nc * (c1[i] - c0); return { un, puts: un + nP * (p1[i] - p0), shares: un + nS * (s - S), dg: un + w * (p1[i] - p0) + nS2 * (s - S) }; });
    const worst = (k: 'puts' | 'shares') => Math.max(...ch.map(x => Math.abs(x[k])));
    if (Math.abs(worst('puts') - worst('shares')) < 3) continue;
    const i = pick([0, 1, 3, 4]), s = grid[i], best = worst('shares') < worst('puts') ? 1 : 0;
    const html = p_(`A financial institution has sold ${nf(Nc, 0)} European calls (each on one share) with strike ${e2(Xc)} and ${dc} days to maturity. It hedges with the shares and with European puts with strike ${e2(Xp)} and ${dp} days to maturity. The share trades at ${e2(S)}, its volatility is ${pp(sig, 0)} and the risk-free rate is ${pp(r)}. ${CONT}`) +
      p_(`Call: price ${e2(c0)}, delta ${nf(Dc, 2)}, gamma ${nf(Gc, 3)}. Put: price ${e2(p0)}, delta ${nf(Dp, 2)}, gamma ${nf(Gp, 3)}. Option values 24 hours later:`) +
      table(['Share price', 'Call', 'Put'], grid.map((g, j) => [f2(g), nf(c1[j], 2), nf(p1[j], 2)])) +
      p_('Negative numbers mean selling. Ignore interest over the day; give changes in value against today.');
    const parts = chooseParts([
      { part: N('How many puts delta-hedge the calls (negative = sell)?', nP, 'n', { key: 'nP' }), must: true },
      { part: N('How many shares delta-hedge the calls instead?', nS, 'n', { key: 'nS' }), w: 0.7 },
      { part: N(`Share at ${e2(s)} after 24 hours: change in value of the unhedged position?`, ch[i].un, 'eur', { key: 'un', abs: 0.5 }), w: 0.5 },
      { part: N(`Share at ${e2(s)} after 24 hours: change in value of the position hedged with puts?`, ch[i].puts, 'eur', { key: 'puts', abs: 0.5 }), must: true },
      { part: N(`Share at ${e2(s)} after 24 hours: change in value of the position hedged with shares?`, ch[i].shares, 'eur', { key: 'shares', abs: 0.5 }), must: true },
      { part: C('Over the whole table, which delta hedge performs better, and why?', ['With puts: they add gamma of the same sign as the calls', 'With shares: shares add no gamma, whereas short puts add more negative gamma to the short calls'], best, 'best'), w: 0.6 },
      { part: N('For a delta- and gamma-neutral hedge, how many puts must the institution hold?', w, 'n', { key: 'w' }), must: true },
      { part: N('… and how many shares?', nS2, 'n', { key: 'nS2' }), w: 0.8 },
      { part: N(`Share at ${e2(s)}: change in value of the delta- and gamma-hedged position?`, ch[i].dg, 'eur', { key: 'dg', abs: 0.5 }), w: 0.7 },
    ], 6, 8);
    const sol = p_(`Position delta −${nf(Nc, 0)} × ${nf(Dc, 2)} = ${nf(-Nc * Dc, 1)}. Puts: ${nf(Nc, 0)} × ${nf(Dc, 2)}/(${nf(Dp, 2)}) = ${f2(nP)} (sell). Shares: buy ${f2(nS)}. Delta-gamma: w = ${nf(Nc, 0)} × ${nf(Gc, 3)}/${nf(Gp, 3)} = ${f2(w)} long puts, then shares ${nf(Nc, 0)} × ${nf(Dc, 2)} − ${f2(w)} × (${nf(Dp, 2)}) = ${f2(nS2)}.`) +
      table(['Share', 'Unhedged', 'Hedge with puts', 'Hedge with shares', 'Delta-gamma hedge'], grid.map((g, j) => [f2(g), nf(ch[j].un, 2), nf(ch[j].puts, 2), nf(ch[j].shares, 2), nf(ch[j].dg, 2)])) +
      p_(`Short calls have negative gamma. Selling puts adds more negative gamma, so the put hedge loses more on large moves; shares add none. The delta-gamma hedge flattens the profile further; what remains is mostly theta and higher-order terms.`);
    const kk = calc();
    kk.s(`**Delta of the position:** $-${tn(Nc, 0)} \\times ${tn(Dc, 2)} = ${tn(-Nc * Dc, 4)}$.`);
    kk.r(`**Hedge with puts:** $n_p\\Delta_p = ${tn(Nc * Dc, 4)} \\Rightarrow n_p = \\frac{${tn(Nc * Dc, 4)}}{${tq(Dp, 2)}} = ${tn(nP, 4)}$ (sell).`, 'nP', nP);
    kk.r(`**Hedge with shares:** buy $${tn(Nc, 0)} \\times ${tn(Dc, 2)} = ${tn(nS, 4)}$ shares.`, 'nS', nS);
    kk.r(`**Unhedged at ${tn(s)}:** $-${tn(Nc, 0)} \\times (${tn(c1[i])} - ${tn(c0)}) = ${tn(ch[i].un, 4)}$.`, 'un', ch[i].un);
    kk.r(`**Hedged with puts at ${tn(s)}:** $${tn(ch[i].un, 4)} + ${tq(nP, 4)} \\times (${tn(p1[i])} - ${tn(p0)}) = ${tn(ch[i].un, 4)} + ${tq(nP * (p1[i] - p0), 4)} = ${tn(ch[i].puts, 4)}$.`, 'puts', ch[i].puts);
    kk.r(`**Hedged with shares at ${tn(s)}:** $${tn(ch[i].un, 4)} + ${tn(nS, 4)} \\times (${tn(s)} - ${tn(S)}) = ${tn(ch[i].un, 4)} + ${tq(nS * (s - S), 4)} = ${tn(ch[i].shares, 4)}$.`, 'shares', ch[i].shares);
    kk.r(`**Comparison:** the largest absolute change over the table is ${tn(worst('puts'), 2)} with puts and ${tn(worst('shares'), 2)} with shares, so the hedge with ${best ? 'shares' : 'puts'} performs better; the short puts add gamma $${tq(nP, 2)} \\times ${tn(Gp, 3)} = ${tn(nP * Gp, 2)}$ to the calls’ $-${tn(Nc, 0)} \\times ${tn(Gc, 3)} = ${tn(-Nc * Gc, 2)}$.`, 'best');
    kk.r(`**Gamma-neutral:** $w\\Gamma_p = ${tn(Nc, 0)}\\Gamma_c \\Rightarrow w = \\frac{${tn(Nc, 0)} \\times ${tn(Gc, 3)}}{${tn(Gp, 3)}} = ${tn(w, 4)}$ long puts.`, 'w', w);
    kk.r(`**Delta-neutral as well:** shares $= ${tn(Nc * Dc, 4)} - w\\Delta_p = ${tn(Nc * Dc, 4)} - ${tn(w, 4)} \\times ${tq(Dp, 2)} = ${tn(nS2, 4)}$.`, 'nS2', nS2);
    kk.r(`**Delta-gamma hedged at ${tn(s)}:** $${tn(ch[i].un, 4)} + ${tn(w, 4)} \\times (${tn(p1[i])} - ${tn(p0)}) + ${tn(nS2, 4)} \\times (${tn(s)} - ${tn(S)}) = ${tn(ch[i].dg, 4)}$.`, 'dg', ch[i].dg);
    return { ...withCalc(Q('PS7.ex3', 7, html, parts), kk.steps), solution: sol };
  }
}

/** Exercise 5: calls, forwards, puts and shares; delta of a synthetic forward, monthly hedge. */
export function PS7_ex5(): Question {
  for (;;) {
    const S0 = rstep(20, 50, 1), X = S0, K = roundTo(S0 * rstep(0.75, 0.92, 0.01), 0.5), r = rstep(0.02, 0.06, 0.005), sig = rstep(0.25, 0.45, 0.05), T = 2 / 12;
    const no = rstep(40, 100, 5), nf_ = rstep(40, 120, 5), ns = rstep(500, 3000, 100);
    const S1 = roundTo(S0 * rstep(0.82, 1.15, 0.01), 0.5), S2 = roundTo(S1 * rstep(0.82, 1.15, 0.01), 0.5);
    const p0 = Math.round(100 * bs(S0, X, T, r, sig).p), d0 = Math.round(100 * (bs(S0, X, T, r, sig).Nd1 - 1)), p1 = Math.round(100 * bs(S1, X, T / 2, r, sig).p), d1 = Math.round(100 * (bs(S1, X, T / 2, r, sig).Nd1 - 1));
    const p2 = 100 * Math.max(X - S2, 0), d2 = S2 < X ? -100 : 0;
    if (p0 < 20 || S2 === X) continue;
    const PVX = X * Math.exp(-r * T), PVK = K * Math.exp(-r * T), c0 = p0 + 100 * (S0 - PVX), dc0 = d0 + 100, f0 = 100 * (S0 - PVK);
    const V0 = no * c0 + nf_ * f0 - no * p0 - ns * S0, D0 = no * dc0 + nf_ * 100 - no * d0 - ns, h = -D0;
    const c2 = 100 * Math.max(S2 - X, 0), f2_ = 100 * (S2 - K), V2 = no * c2 + nf_ * f2_ - no * p2 - ns * S2, g2 = Math.exp(r * T), H2 = V2 + h * S2 - h * S0 * g2;
    if (Math.abs(D0) < 50) continue;
    const html = p_(`A trading desk has these positions in a share: ${no} long European calls (X = ${e2(X)}, 2 months), ${nf_} long forward contracts with delivery price ${e2(K)} maturing in 2 months, ${no} short European puts (X = ${e2(X)}, 2 months) and ${nf(ns, 0)} short shares. Options and forwards are on 100 shares each. The share trades at ${e2(S0)} and pays no dividends; the risk-free rate is ${pp(r)}. ${CONT}`) +
      p_('The desk delta-hedges the whole position with shares, rebalancing monthly; share trades are financed at the risk-free rate. Data per contract (100 shares):') +
      table(['Month', 'Share price', 'Value of one put', 'Delta of one put'], [['0', e2(S0), e2(p0), nf(d0, 0)], ['1', e2(S1), e2(p1), nf(d1, 0)], ['2', e2(S2), e2(p2), nf(d2, 0)]]);
    const parts = chooseParts([
      { part: N('What is the value of one call at month 0?', c0, 'eur', { key: 'c0' }), must: true },
      { part: N('What is the delta of one call at month 0?', dc0, 'n', { key: 'dc0', abs: 0.5 }), w: 0.8 },
      { part: N('What is the value of one long forward contract at month 0?', f0, 'eur', { key: 'f0' }), must: true },
      { part: N('What is the delta of one long forward contract?', 100, 'n', { key: 'df', abs: 0.5 }), w: 0.5 },
      { part: N('What is the value of the overall (unhedged) position at month 0?', V0, 'eur', { key: 'V0', abs: 1 }), w: 0.7 },
      { part: N('What is its delta?', D0, 'n', { key: 'D0', abs: 0.5 }), must: true },
      { part: N('What is its gamma?', 0, 'n', { key: 'G0', abs: 0.01 }), w: 0.6 },
      { part: N('How many shares must the desk buy at month 0 to delta-hedge (negative = sell)?', h, 'n', { key: 'h', abs: 0.5 }), w: 0.8 },
      { part: N('What is the value of the unhedged position at the end of month 2?', V2, 'eur', { key: 'V2', abs: 1 }), w: 0.8 },
      { part: N('What is the value of the hedged position at the end of month 2 (position, shares bought and the loan that paid for them)?', H2, 'eur', { key: 'H2', abs: 1 }), w: 0.8 },
      { part: C('Would gamma-hedging have improved the hedge?', ['Yes: the position has a large negative gamma', 'No: long calls and short puts with the same strike form a synthetic forward, so the gamma is already zero and the delta never changes', 'Yes: the forwards have a positive gamma'], 1, 'gam'), w: 0.6 },
    ], 7, 9);
    const sol = p_(`Parity per contract: c = p + 100(S − Xe<sup>−rT</sup>) = ${f2(p0)} + 100 × (${f2(S0)} − ${f4(PVX)}) = ${e2(c0)}; Δ<sub>c</sub> = Δ<sub>p</sub> + 100 = ${dc0}. Forward: 100(S − Ke<sup>−rT</sup>) = ${e2(f0)}, delta 100.`) +
      p_(`Position: value ${e2(V0)}, delta ${no} × ${dc0} + ${nf_} × 100 − ${no} × (${nf(d0, 0)}) − ${nf(ns, 0)} = ${nf(D0, 0)}, gamma 0. ${buySell(h, 'shares')}. Long call + short put = forward, so the delta stays ${nf(D0, 0)} at month 1 (call delta ${nf(d1 + 100, 0)} − put delta ${nf(d1, 0)} = 100): no rebalancing.`) +
      p_(`Month 2: unhedged ${e2(V2)}; hedged ${e2(V2)} + ${f2(h)} × ${f2(S2)} − ${f2(h)} × ${f2(S0)} × e<sup>${f4(r * T)}</sup> = ${e2(H2)} = V<sub>0</sub>e<sup>rT</sup>: the hedge is perfect.`);
    const kk = calc();
    kk.s(`**Present value of the strike:** $Xe^{-rT} = ${tn(X)} \\times e^{-${tn(r, 4)} \\times ${tn(T, 6)}} = ${tn(PVX, 4)}$.`);
    kk.r(`**Call by parity (per contract):** $c = p + 100(S - Xe^{-rT}) = ${tn(p0)} + 100 \\times (${tn(S0)} - ${tn(PVX, 4)}) = ${tn(c0, 4)}$.`, 'c0', c0);
    kk.r(`**Call delta:** $\\Delta_c = \\Delta_p + 100 = ${tq(d0, 0)} + 100 = ${tn(dc0, 0)}$.`, 'dc0', dc0);
    kk.r(`**Forward value:** $100(S - Ke^{-rT}) = 100 \\times (${tn(S0)} - ${tn(K)} \\times ${tn(Math.exp(-r * T), 6)}) = 100 \\times (${tn(S0)} - ${tn(PVK, 4)}) = ${tn(f0, 4)}$.`, 'f0', f0);
    kk.r(`**Forward delta:** the value $100(S - Ke^{-rT})$ moves one-for-one with 100 shares: $\\Delta_f = 100$.`, 'df', 100);
    kk.r(`**Overall value:** $${no} \\times ${tn(c0, 4)} + ${nf_} \\times ${tn(f0, 4)} - ${no} \\times ${tn(p0)} - ${tn(ns, 0)} \\times ${tn(S0)} = ${tn(V0, 4)}$.`, 'V0', V0);
    kk.r(`**Overall delta:** $${no} \\times ${tn(dc0, 0)} + ${nf_} \\times 100 - ${no} \\times ${tq(d0, 0)} - ${tn(ns, 0)} = ${tn(D0, 0)}$.`, 'D0', D0);
    kk.r(`**Overall gamma:** the long call and the short put have the same gamma and cancel; forwards and shares have none: $\\Gamma = 0$.`, 'G0', 0);
    kk.r(`**Delta hedge:** $-\\Delta = ${tn(h, 0)}$ shares (${h >= 0 ? 'buy' : 'sell'}). At month 1 the delta is unchanged (call delta minus put delta is still 100), so there is no trade.`, 'h', h);
    kk.r(`**Unhedged at month 2:** calls $100\\max(${tn(S2)} - ${tn(X)}, 0) = ${tn(c2)}$, forwards $100(${tn(S2)} - ${tn(K)}) = ${tn(f2_)}$, puts ${tn(p2)}: $${no} \\times ${tn(c2)} + ${nf_} \\times ${tn(f2_)} - ${no} \\times ${tn(p2)} - ${tn(ns, 0)} \\times ${tn(S2)} = ${tn(V2, 4)}$.`, 'V2', V2);
    kk.r(`**Hedged at month 2:** shares worth $${tn(h, 0)} \\times ${tn(S2)} = ${tn(h * S2, 4)}$, financing grown at $r$: $${tq(-h * S0, 4)} \\times e^{${tn(r * T, 6)}} = ${tn(-h * S0 * g2, 4)}$; total $${tn(V2, 4)} + ${tq(h * S2, 4)} + ${tq(-h * S0 * g2, 4)} = ${tn(H2, 4)}$.`, 'H2', H2);
    kk.r(`**Gamma hedging:** the gamma is already zero, so it would change nothing; the delta hedge is exact.`, 'gam');
    return { ...withCalc(Q('PS7.ex5', 7, html, parts), kk.steps), solution: sol };
  }
}

/** Exercise 6 C–D: delta-hedging the puts inside a guaranteed product, with shares or with calls, as the share falls. */
export function PS7_ex6(): Question {
  for (;;) {
    const S0 = rstep(3, 10, 0.5), X = roundTo(S0 * rstep(1.2, 1.6, 0.05), 0.5), sig = rstep(0.4, 0.8, 0.05), r = rstep(0.02, 0.05, 0.005), T = 2 / 12, dt = 1 / 12;
    const G = 900, price = 1000, mar = pick([0.03, 0.05]), units = pick([2000, 5000, 10000]), calls = chance(0.5);
    const b0 = bs(S0, X, T, r, sig), alpha = (price * (1 - mar) - G * Math.exp(-r * T)) / b0.p;
    if (!(alpha > 0) || alpha > 500) continue;
    const S = [S0, roundTo(S0 * (1 - rstep(0.05, 0.15, 0.01)), 0.05)];
    S.push(roundTo(S[1] * (1 - rstep(0.05, 0.15, 0.01)), 0.05));
    const B = [bs(S[0], X, T, r, sig), bs(S[1], X, T - dt, r, sig)];
    const pV = [sig4(B[0].p), sig4(B[1].p), Math.max(X - S[2], 0)], pD = [sig4(B[0].Nd1 - 1), sig4(B[1].Nd1 - 1), 0];
    const cV = [sig4(B[0].c), sig4(B[1].c), Math.max(S[2] - X, 0)], cD = [sig4(B[0].Nd1), sig4(B[1].Nd1), 0];
    if (cD[1] < 1e-4) continue;
    const nPut = units * alpha;
    const o: HedgeIn = { S, dt, r, legs: [{ name: 'put', n: -nPut, V: pV, D: pD }], veh: calls ? { name: 'c', V: cV, D: cD } : { name: 'S', V: S, D: [1, 1, 1] } };
    const res = runHedge(o), dn = (t: number) => `Month ${t}`, what = calls ? 'calls' : 'shares';
    const html = p_(`A share trades at ${e2(S0)}, pays no dividends and has a volatility of ${pp(sig, 0)}; the risk-free rate is ${pp(r)}. ${CONT} A bank sells ${nf(units, 0)} units of a product at €${price} each that pays after two months €${G} plus α × max(${f2(X)} − S<sub>2 months</sub>, 0); α gives the bank a margin of ${pp(mar, 0)}.`) +
      p_(`The bank delta-hedges the puts embedded in the units with ${calls ? `European calls with strike ${e2(X)} maturing with the product` : 'the shares'}, rebalancing monthly. ${HEDGE_RULE} The share falls in both months. Black-Scholes values and deltas per share:`) +
      table(['Month', 'Share price', 'Put value', 'Put delta', 'Call value', 'Call delta'], S.map((s, t) => [String(t), f2(s), nsig(pV[t]), t < 2 ? nsig(pD[t]) : '—', nsig(cV[t]), t < 2 ? nsig(cD[t]) : '—']));
    const parts = chooseParts([
      { part: N('What is α?', alpha, 'n', { key: 'alpha' }), w: 0.6 },
      { part: N('How many puts (on one share each) has the bank sold through the units?', nPut, 'n', { key: 'nPut' }), w: 0.5 },
      { part: N(`What hedge position in ${what} does the bank take at month 0 (negative = short)?`, res.h[0], 'n', { key: 'h0' }), must: true },
      { part: N(`… and at month 1, after rebalancing?`, res.h[1], 'n', { key: 'h1' }), must: true },
      { part: N('What is the value of the unhedged position (short puts plus premium account) at month 2?', res.unhedged[2], 'eur', { key: 'unh', abs: 1 }), w: 0.8 },
      { part: N('What is the value of the hedged position at month 2?', res.hedged[2], 'eur', { key: 'hed', abs: 1 }), must: true },
    ], 4, 6);
    const sol = p_(`α = [${price}(1 − ${pp(mar, 0)}) − ${G}e<sup>−rT</sup>]/p = ${f2(alpha)}, so the bank is short ${f2(nPut)} puts with strike ${f2(X)}. Its delta, −${f2(nPut)} × Δ<sub>p</sub>, is positive: it loses when the share rises and gains when it falls.`) +
      hedgeTable(o, res, dn) +
      p_(calls ? `Hedging with calls means selling −Δ/Δ<sub>c</sub> calls. As the share falls far below ${f2(X)}, the call delta collapses and the number of calls explodes: an impractical hedge whose gamma does not match the puts’.` : `Hedging with shares means shorting ${f2(-res.h[0])} shares; as the share falls the put delta approaches −1 and the bank shorts more. The hedged result is close to zero; the remainder is the gamma loss from monthly rebalancing.`);
    const kk = calc();
    kk.s(`**Present value of the guarantee:** $${G} \\times e^{-${tn(r, 4)} \\times ${tn(T, 6)}} = ${tn(G * Math.exp(-r * T), 4)}$.`);
    kk.r(`**α:** $\\alpha = \\frac{${price} \\times (1 - ${tn(mar, 2)}) - ${tn(G * Math.exp(-r * T), 4)}}{${tn(b0.p, 6)}} = \\frac{${tn(price * (1 - mar) - G * Math.exp(-r * T), 4)}}{${tn(b0.p, 6)}} = ${tn(alpha, 4)}$ (put value from Black-Scholes).`, 'alpha', alpha);
    kk.r(`**Puts sold:** $${tn(units, 0)} \\times ${tn(alpha, 4)} = ${tn(nPut, 4)}$.`, 'nPut', nPut);
    hedgeSteps(kk, o, res, dn, what);
    return { ...withCalc(Q('PS7.ex6', 7, html, parts), kk.steps), solution: sol };
  }
}

/** Exercise 7: table with blanks, an arbitrage from parity, a strangle and its value a day later. */
export function PS7_ex7(): Question {
  for (;;) {
    const S = rstep(4, 60, 0.5), X1 = S, X2 = roundTo(S * rstep(1.25, 1.5, 0.05), 0.5), sig = rstep(0.3, 0.5, 0.05), r = rstep(0.02, 0.06, 0.005), T = 0.25;
    const a = greeks(S, X1, T, r, sig), b = greeks(S, X2, T, r, sig), PV1 = X1 * Math.exp(-r * T), PV2 = X2 * Math.exp(-r * T);
    const c1 = rd(a.c, 3), dc1 = rd(a.dC, 3), gc1 = rd(a.gamma, 4), thc1 = rd(a.thC, 3), thc2 = rd(b.thC, 3), p2 = rd(b.p, 3), dp2 = rd(b.dP, 3), gp2 = rd(b.gamma, 4), thp2 = rd(b.thP, 3);
    const p1 = c1 - S + PV1, dp1 = dc1 - 1, gp1 = gc1, thp1 = thc1 + r * PV1, c2 = p2 + S - PV2, dc2 = dp2 + 1, gc2 = gp2;
    if (c2 < 0.003 || gc2 < 0.0005) continue;
    const quote = roundTo(p1 * rstep(0.7, 1.3, 0.01), 0.01), dev = quote - p1, arb = Math.abs(dev) < 0.005 ? 0 : dev < 0 ? 1 : 2;
    if (arb === 0) continue;
    const cost = p1 + c2, fv = cost * Math.exp(r * T), lo = X1 - fv, hi = X2 + fv;
    const S1 = roundTo(S * rstep(1.08, 1.25, 0.01), 0.5), dS = S1 - S, Dst = dp1 + dc2, Gst = gp1 + gc2, Thst = thp1 + thc2, V1 = cost + Dst * dS + 0.5 * Gst * dS * dS + Thst / 365;
    const html = p_(`European options on a share, all maturing in 3 months, each on one share. The share trades at ${e2(S)} and pays no dividends; the risk-free rate is ${pp(r)}. ${CONT} Theta is annual.`) +
      table(['X', 'Call price', 'Call delta', 'Call gamma', 'Call theta', 'Put price', 'Put delta', 'Put gamma', 'Put theta'], [
        [f2(X1), nf(c1, 3), nf(dc1, 3), nf(gc1, 4), nf(thc1, 3), '?', '?', '?', '?'],
        [f2(X2), '?', '?', '?', nf(thc2, 3), nf(p2, 3), nf(dp2, 3), nf(gp2, 4), nf(thp2, 3)],
      ]) + p_(`A strangle is built from the put with X = ${f2(X1)} and the call with X = ${f2(X2)}, at their theoretical values.`);
    const opts = ['No: it equals the parity value', `Yes, the put is too cheap: buy the put and the share, sell the call (X = ${f2(X1)}) and borrow PV(X)`, `Yes, the put is too expensive: sell the put, short the share, buy the call (X = ${f2(X1)}) and invest PV(X)`];
    const parts = chooseParts([
      { part: N(`Price of the put with X = ${f2(X1)}?`, p1, 'eur', { key: 'p1' }), must: true },
      { part: N(`Delta of the put with X = ${f2(X1)}?`, dp1, 'n', { key: 'dp1', abs: 0.002 }), w: 0.6 },
      { part: N(`Annual theta of the put with X = ${f2(X1)}?`, thp1, 'n', { key: 'thp1', abs: 0.002 }), w: 0.5 },
      { part: N(`Price of the call with X = ${f2(X2)}?`, c2, 'eur', { key: 'c2' }), must: true },
      { part: N(`Gamma of the call with X = ${f2(X2)}?`, gc2, 'n', { key: 'gc2', abs: 0.0002 }), w: 0.4 },
      { part: C(`The put with X = ${f2(X1)} trades at ${e2(quote)}. Is there an arbitrage?`, opts, arb, 'arb'), w: 0.7 },
      { part: N('What does the strangle cost?', cost, 'eur', { key: 'cost' }), must: true },
      { part: N('Below which share price at maturity does the strangle make money (lower break-even, cost carried to maturity)?', lo, 'eur', { key: 'lo' }), w: 0.6 },
      { part: N(`A day later the share is at ${e2(S1)}. What is the approximate value of the strangle?`, V1, 'eur', { key: 'V1' }), must: true },
    ], 6, 8);
    const sol = p_(`Parity: p = c − S + Xe<sup>−rT</sup> = ${nf(c1, 3)} − ${f2(S)} + ${f4(PV1)} = ${e4(p1)}; Δ<sub>p</sub> = Δ<sub>c</sub> − 1 = ${nf(dp1, 3)}; Γ<sub>p</sub> = Γ<sub>c</sub> = ${nf(gp1, 4)}; Θ<sub>p</sub> = Θ<sub>c</sub> + rXe<sup>−rT</sup> = ${nf(thp1, 4)}. Call X = ${f2(X2)}: c = ${nf(p2, 3)} + ${f2(S)} − ${f4(PV2)} = ${e4(c2)}, Δ = ${nf(dc2, 3)}, Γ = ${nf(gc2, 4)}.`) +
      p_(`At ${e2(quote)} the put is ${dev < 0 ? 'below' : 'above'} its parity value: ${opts[arb].replace(/^Yes, /, '')}; profit ${e4(Math.abs(dev))} per put.`) +
      p_(`Strangle: long put ${f2(X1)} + long call ${f2(X2)}, cost ${e4(cost)}; at maturity it pays max(${f2(X1)} − S, 0) + max(S − ${f2(X2)}, 0) − ${f4(fv)}: profit below ${f2(lo)} or above ${f2(hi)}, maximum loss ${f4(fv)} between the strikes. A day later: Δ = ${f4(Dst)}, Γ = ${f4(Gst)}, Θ = ${f4(Thst)} a year, so V ≈ ${f4(cost)} + ${f4(Dst)} × ${f2(dS)} + ½ × ${f4(Gst)} × ${f2(dS)}² + ${f4(Thst)}/365 = ${e4(V1)}.`);
    const kk = calc();
    kk.s(`**Present values of the strikes:** $${tn(X1)} \\times e^{-${tn(r, 4)} \\times 0.25} = ${tn(PV1, 4)}$ and $${tn(X2)} \\times e^{-${tn(r, 4)} \\times 0.25} = ${tn(PV2, 4)}$.`);
    kk.r(`**Put price (X = ${f2(X1)}):** $p = c - S + Xe^{-rT} = ${tn(c1, 4)} - ${tn(S)} + ${tn(PV1, 4)} = ${tn(p1, 4)}$.`, 'p1', p1);
    kk.r(`**Put delta:** $\\Delta_p = \\Delta_c - 1 = ${tn(dc1, 4)} - 1 = ${tn(dp1, 4)}$ (and $\\Gamma_p = \\Gamma_c = ${tn(gc1, 6)}$).`, 'dp1', dp1);
    kk.r(`**Put theta (annual):** $\\Theta_p = \\Theta_c + rXe^{-rT} = ${tn(thc1, 4)} + ${tn(r, 4)} \\times ${tn(PV1, 4)} = ${tn(thc1, 4)} + ${tn(r * PV1, 4)} = ${tn(thp1, 4)}$.`, 'thp1', thp1);
    kk.r(`**Call price (X = ${f2(X2)}):** $c = p + S - Xe^{-rT} = ${tn(p2, 4)} + ${tn(S)} - ${tn(PV2, 4)} = ${tn(c2, 4)}$ (and $\\Delta_c = ${tq(dp2, 4)} + 1 = ${tn(dc2, 4)}$).`, 'c2', c2);
    kk.r(`**Call gamma:** $\\Gamma_c = \\Gamma_p = ${tn(gp2, 6)}$.`, 'gc2', gc2);
    kk.r(`**Arbitrage check:** the quote ${tn(quote)} against the parity value ${tn(p1, 4)}: ${arb === 1 ? `the put is too cheap by ${tn(-dev, 4)}; buy it with the share, sell the call and borrow PV(X)` : `the put is too expensive by ${tn(dev, 4)}; sell it, short the share, buy the call and invest PV(X)`}.`, 'arb');
    kk.r(`**Strangle cost:** $p(${tn(X1)}) + c(${tn(X2)}) = ${tn(p1, 4)} + ${tn(c2, 4)} = ${tn(cost, 4)}$.`, 'cost', cost);
    kk.r(`**Lower break-even:** cost at maturity $${tn(cost, 4)} \\times e^{${tn(r, 4)} \\times 0.25} = ${tn(fv, 4)}$, so $X_1 - ${tn(fv, 4)} = ${tn(X1)} - ${tn(fv, 4)} = ${tn(lo, 4)}$ (upper: $${tn(X2)} + ${tn(fv, 4)} = ${tn(hi, 4)}$).`, 'lo', lo);
    kk.s(`**Greeks of the strangle:** $\\Delta = ${tq(dp1, 4)} + ${tn(dc2, 4)} = ${tn(Dst, 4)}$, $\\Gamma = ${tn(gp1, 6)} + ${tn(gc2, 6)} = ${tn(Gst, 6)}$, $\\Theta = ${tn(thp1, 4)} + ${tq(thc2, 4)} = ${tn(Thst, 4)}$ a year.`);
    kk.r(`**Value a day later:** $V \\approx V_0 + \\Delta\\,\\Delta S + \\frac{1}{2}\\Gamma\\,\\Delta S^2 + \\Theta/365 = ${tn(cost, 4)} + ${tn(Dst, 4)} \\times ${tn(dS, 2)} + 0.5 \\times ${tn(Gst, 6)} \\times ${tn(dS, 2)}^2 + ${tq(Thst / 365, 6)} = ${tn(cost, 4)} + ${tq(Dst * dS, 4)} + ${tn(0.5 * Gst * dS * dS, 4)} + ${tq(Thst / 365, 6)} = ${tn(V1, 4)}$.`, 'V1', V1);
    return { ...withCalc(Q('PS7.ex7', 7, html, parts), kk.steps), solution: sol };
  }
}


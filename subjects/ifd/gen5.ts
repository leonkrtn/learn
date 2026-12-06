// Investment and Financing Decisions, lecture 5 — Real options: book ahead or wait, the timing option (invest now or
// in a year, valued with Black-Scholes), the option to abandon, and a price guarantee as a put. Rates compound annually
// (per period), so the strike is discounted with (1 + r)^T as in the course.
import { C, N, P, Q, calc, chance, chooseParts, co, fmtNum, p_, pick, poss, roundTo, rstep, tn, tp, tq, withCalc } from '@/lib/engine/gen-helpers';
import type { Part, Question } from '@/lib/engine/types';
import { Phi, bs } from '@/subjects/fd/generators';
import { cur, inMillions } from './generators';

const pp = (x: number, d = 2) => P(x, d);
const f2 = (x: number) => fmtNum(x, 2);
const NOTE_PROB = 'Probabilities may be entered in percent (78.75) or as decimals (0.7875).';
type Calc = ReturnType<typeof calc>;

/** Black-Scholes in the course’s form: S and the present value of the strike, d1 = ln(S/PV(K))/(σ√T) + σ√T/2. */
export function bsPV(S: number, PVK: number, sig: number, T: number) {
  const sq = sig * Math.sqrt(T), d1 = Math.log(S / PVK) / sq + sq / 2, d2 = d1 - sq;
  const c = S * Phi(d1) - PVK * Phi(d2);
  return { sq, d1, d2, Nd1: Phi(d1), Nd2: Phi(d2), c, p: c - S + PVK };
}

/** Steps for d1, d2, N(d) and the call value; `putKey` adds the put from put-call parity. */
export function bsPVSteps(k: Calc, S: number, PVK: number, sig: number, T: number, o: { callKey?: string; putKey?: string; sName?: string } = {}) {
  const b = bsPV(S, PVK, sig, T), ln = Math.log(S / PVK), sN = o.sName ?? 'S';
  k.s(`**Volatility over the life:** $\\sigma\\sqrt{T} = ${tn(sig, 2)} \\times \\sqrt{${tn(T, 2)}} = ${tn(b.sq, 6)}$.`);
  k.s(`**d1:** $d_1 = \\frac{\\ln(${sN}/PV(K))}{\\sigma\\sqrt{T}} + \\frac{\\sigma\\sqrt{T}}{2} = \\frac{\\ln(${tn(S, 4)}/${tn(PVK, 4)})}{${tn(b.sq, 6)}} + \\frac{${tn(b.sq, 6)}}{2} = \\frac{${tn(ln, 6)}}{${tn(b.sq, 6)}} + ${tn(b.sq / 2, 6)} = ${tn(ln / b.sq, 6)} + ${tn(b.sq / 2, 6)} = ${tn(b.d1, 4)}$.`);
  k.s(`**d2:** $d_2 = d_1 - \\sigma\\sqrt{T} = ${tn(b.d1, 4)} - ${tn(b.sq, 6)} = ${tn(b.d2, 4)}$.`);
  k.s(`**Normal probabilities:** $N(d_1) = N(${tn(b.d1, 4)}) = ${tn(b.Nd1, 6)}$ and $N(d_2) = N(${tn(b.d2, 4)}) = ${tn(b.Nd2, 6)}$.`);
  const callMd = `**Call value:** $C = ${sN} \\, N(d_1) - PV(K) \\, N(d_2) = ${tn(S, 4)} \\times ${tn(b.Nd1, 6)} - ${tn(PVK, 4)} \\times ${tn(b.Nd2, 6)} = ${tn(S * b.Nd1, 4)} - ${tn(PVK * b.Nd2, 4)} = ${tn(b.c, 4)}$.`;
  if (o.callKey) k.r(callMd, o.callKey, b.c); else k.s(callMd);
  if (o.putKey) k.r(`**Put value (put-call parity):** $P = C - ${sN} + PV(K) = ${tn(b.c, 4)} - ${tn(S, 4)} + ${tn(PVK, 4)} = ${tn(b.p, 4)}$.`, o.putKey, b.p);
  return b;
}

// =====================================================================
// Book ahead or wait (heli-skiing)
// =====================================================================

const TRIPS = [
  { now: 'early July', when: 'the first week of January', act: 'go heli-skiing', what: 'a week of heli-skiing', risks: 'bad weather preventing helicopters from flying, insufficient snow, or falling ill', period: 'semester', act2: 'ski' },
  { now: 'early February', when: 'the first week of August', act: 'go on a sailing trip in the Greek islands', what: 'a week of sailing', risks: 'storms keeping the boats in port, a damaged boat, or falling ill', period: 'semester', act2: 'sail' },
  { now: 'early October', when: 'the first week of January', act: 'go on a safari', what: 'a week on safari', risks: 'flooded roads closing the park, a cancelled flight, or falling ill', period: 'quarter', act2: 'go' },
];

export function skiDraw() {
  for (;;) {
    const c = cur(), t = pick(TRIPS);
    const A = rstep(1500, 4000, 100), L = roundTo(A * rstep(1.15, 1.6, 0.05), 100), V = roundTo(L * rstep(1.3, 2.4, 0.05), 500);
    const q = rstep(0.1, 0.45, 0.05), p = 1 - q, r = t.period === 'quarter' ? rstep(0.01, 0.03, 0.005) : rstep(0.02, 0.06, 0.005);
    const book = p * V / (1 + r) - A, wait = p * (V - L) / (1 + r), pStar = A * (1 + r) / L;
    if (V <= L || pStar < 0.4 || pStar > 0.97 || Math.abs(p - pStar) < 0.02) continue;
    if (Math.abs(book - wait) < 0.03 * Math.abs(wait)) continue;
    return { c, t, A, L, V, q, p, r, book, wait, pStar, bookBetter: book > wait };
  }
}

/** Book ahead (pay now, no refund) or wait and book only if conditions are good: values, decision, indifference probability. */
export function L5_ski(): Question {
  const d = skiDraw(), { c, t } = d;
  const html = p_(`It is ${t.now}, and you have been offered a deal to ${t.act}. If you book now for ${t.when} and pay in advance, the cost will be ${c.one(d.A, 0)}. However, there is no refund if you are unable to ${t.act2} for any reason, such as ${t.risks}. You estimate the probability of being unable to ${t.act2} at ${P(d.q, 0)}.`) +
    p_(`Alternatively, you can wait until the last minute and book only if conditions are perfect and you are healthy. In that case, the cost of the vacation will be ${c.one(d.L, 0)}.`) +
    p_(`You estimate that the pleasure you derive from ${t.what} is worth ${c.one(d.V, 0)} (meaning you would not pay more than that to go). Assume your cost of capital is ${pp(d.r, 1)} per ${t.period}. ${NOTE_PROB}`);
  const parts = chooseParts([
    { part: N('What is the value today (NPV) of booking ahead?', d.book, c.u, { key: 'book' }), w: 0.45 },
    { part: N('What is the value today of waiting?', d.wait, c.u, { key: 'wait' }), w: 0.45 },
    { part: C('Should you book ahead or wait?', ['Book ahead', 'Wait'], d.bookBetter ? 0 : 1, 'dec'), must: true },
    { part: N('At what probability of favorable conditions would you be indifferent between the two options?', d.pStar * 100, 'pct', { key: 'pStar' }), must: true },
  ], 2, 4);
  const k = calc(), dr = 1 + d.r, R = `1 + ${tp(d.r)}`;
  k.s(`**Probability of going:** $p = 1 - ${tn(d.q, 2)} = ${tn(d.p, 2)}$. Both options pay off only in ${t.when}, one ${t.period} from now, so they are discounted with $1 + r = ${R}$.`);
  k.r(`**Book ahead:** pay $A = ${tn(d.A, 0)}$ today for sure; the pleasure comes only with probability $p$. $NPV = \\frac{p \\, V}{1 + r} - A = \\frac{${tn(d.p, 2)} \\times ${tn(d.V, 0)}}{${R}} - ${tn(d.A, 0)} = \\frac{${tn(d.p * d.V, 2)}}{${R}} - ${tn(d.A, 0)} = ${tn(d.p * d.V / dr, 2)} - ${tn(d.A, 0)} = ${tn(d.book, 2)}$.`, 'book', d.book);
  k.r(`**Wait:** you pay the higher price only if you can go, so you never pay for a trip you cannot take. $\\frac{p \\, (V - L)}{1 + r} = \\frac{${tn(d.p, 2)} \\times (${tn(d.V, 0)} - ${tn(d.L, 0)})}{${R}} = \\frac{${tn(d.p * (d.V - d.L), 2)}}{${R}} = ${tn(d.wait, 2)}$.`, 'wait', d.wait);
  k.r(`**Decision:** ${d.bookBetter ? `booking ahead is worth more, $${tn(d.book, 2)} > ${tn(d.wait, 2)}$: book ahead` : `waiting is worth more, $${tn(d.wait, 2)} > ${tq(d.book, 2)}$: wait`}.`, 'dec');
  k.r(`**Indifference:** set the two values equal and solve for $p$: $\\frac{p \\, V}{1 + r} - A = \\frac{p \\, (V - L)}{1 + r} \\Rightarrow \\frac{p \\, L}{1 + r} = A \\Rightarrow p^* = \\frac{A (1 + r)}{L} = \\frac{${tn(d.A, 0)} \\times ${R}}{${tn(d.L, 0)}} = \\frac{${tn(d.A * dr, 2)}}{${tn(d.L, 0)}} = ${tn(d.pStar, 4)} = ${tp(d.pStar, 2)}$. Above it book ahead, below it wait.`, 'pStar', d.pStar * 100);
  const sol = p_(`Book ahead: ${f2(d.p)} × ${f2(d.V)} / ${fmtNum(dr, 3)} − ${f2(d.A)} = ${c.one(d.book)}. Wait: ${f2(d.p)} × (${f2(d.V)} − ${f2(d.L)}) / ${fmtNum(dr, 3)} = ${c.one(d.wait)}. ${d.bookBetter ? 'Book ahead' : 'Wait'}. Indifferent at p* = ${f2(d.A)} × ${fmtNum(dr, 3)} / ${f2(d.L)} = ${fmtNum(d.pStar, 4)}.`);
  return { ...withCalc(Q('L5.ski', 5, html, parts), k.steps), solution: sol };
}

// =====================================================================
// Timing option: enter now or in one year
// =====================================================================

const MARKETS = ['wearable fitness technology', 'home battery storage', 'plant-based snacks', 'smart home security', 'e-bike sharing', 'telehealth services'];

export function timingDraw() {
  for (;;) {
    const c = cur(), name = co(['Innovations', 'Group', 'Holdings', 'Technologies']), market = pick(MARKETS);
    const I = rstep(20, 120, 5), V = roundTo(I * rstep(0.9, 1.3, 0.01), 1), sig = rstep(0.2, 0.45, 0.05), delta = rstep(0.05, 0.2, 0.01), rf = rstep(0.02, 0.06, 0.005);
    const npv = V - I, Sx = V * (1 - delta), PVK = I / (1 + rf), b = bsPV(Sx, PVK, sig, 1);
    const choice = npv > b.c ? 0 : 1;
    if (Math.abs(npv - b.c) < Math.max(0.12 * b.c, 0.3)) continue;
    // Both answers about equally often.
    if (choice !== (chance(0.5) ? 0 : 1)) continue;
    return { c, name, market, I, V, sig, delta, rf, npv, Sx, PVK, b, choice };
  }
}

const TIMING_OPTS = ['Enter the market now (at t = 0)', 'Postpone the entry decision to t = 1', 'Reject the opportunity altogether'];

export const timingText = (d: ReturnType<typeof timingDraw>) => p_(`You are a financial analyst at ${d.name}, a multinational corporation exploring opportunities in the ${d.market} market. The time to launch is either today or exactly a year from now; beyond these two windows the opportunity will no longer exist.`) +
  p_(`The estimated cost of entering the market is ${d.c.mil(d.I, 0)}. The current value of an operating company in this market is ${d.c.mil(d.V, 0)}. The value of such companies is volatile, with an estimated volatility of ${pp(d.sig, 0)} per year, and ${P(d.delta, 0)} of the current value is attributable to the free cash flows expected in the first year. The one-year risk-free rate is ${pp(d.rf, 1)}. ${inMillions(d.c)}`);

/** Invest now (NPV) or keep the option to invest in one year (a European call on the value without the first-year FCF). */
export function L5_timing(): Question {
  const d = timingDraw(), { c } = d;
  const parts = chooseParts([
    { part: N('What is the NPV of entering the market today?', d.npv, c.m, { key: 'npv' }), w: 0.5 },
    { part: N('What is the value of the option to wait, i.e. of entering in one year?', d.b.c, c.m, { key: 'call' }), w: 0.6 },
    { part: C('Should the company enter this market, and if so, when?', TIMING_OPTS, d.choice, 'dec'), must: true },
  ], 2, 3);
  const k = calc();
  k.r(`**Invest today:** $NPV = V - I = ${tn(d.V, 2)} - ${tn(d.I, 2)} = ${tn(d.npv, 2)}$ (${c.um}).`, 'npv', d.npv);
  k.s(`**Waiting is a call option:** in one year the company may pay $K = ${tn(d.I, 2)}$ to get the business. Waiting gives up the first-year free cash flows, so the underlying is the value without them: $S_x = V - PV(FCF_1) = ${tn(d.V, 2)} - ${tn(d.delta, 2)} \\times ${tn(d.V, 2)} = ${tn(d.V, 2)} - ${tn(d.delta * d.V, 4)} = ${tn(d.Sx, 4)}$.`);
  k.s(`**Present value of the cost:** $PV(K) = \\frac{K}{1 + r_f} = \\frac{${tn(d.I, 2)}}{1 + ${tp(d.rf)}} = ${tn(d.PVK, 4)}$.`);
  bsPVSteps(k, d.Sx, d.PVK, d.sig, 1, { callKey: 'call', sName: 'S_x' });
  const best = d.choice === 0
    ? `entering today is worth $${tq(d.npv, 4)}$, more than the option to wait, $${tn(d.b.c, 4)}$: enter now.`
    : `the option to wait is worth $${tn(d.b.c, 4)}$, more than entering today, $${tq(d.npv, 4)}$: postpone the decision to $t = 1$.`;
  k.r(`**Decision:** ${best} Rejecting is never best, because the option to wait is worth more than zero.`, 'dec');
  const sol = p_(`NPV today = ${f2(d.V)} − ${f2(d.I)} = ${c.mil(d.npv)}. Option to wait: S<sub>x</sub> = ${f2(d.V)} × (1 − ${P(d.delta, 0)}) = ${f2(d.Sx)}, PV(K) = ${f2(d.I)}/${fmtNum(1 + d.rf, 3)} = ${fmtNum(d.PVK, 4)}, d<sub>1</sub> = ${fmtNum(d.b.d1, 4)}, d<sub>2</sub> = ${fmtNum(d.b.d2, 4)}, C = ${c.mil(d.b.c)}. ${TIMING_OPTS[d.choice]}.`);
  return { ...withCalc(Q('L5.timing', 5, timingText(d), parts), k.steps), solution: sol };
}

// =====================================================================
// Option to abandon: keep the business or sell it
// =====================================================================

const SHOPS = [
  { kind: 'wholesale building supply business', what: 'plumbing materials', place: 'store' },
  { kind: 'regional bakery chain', what: 'bread for supermarkets', place: 'bakery' },
  { kind: 'print shop', what: 'packaging for local producers', place: 'shop' },
  { kind: 'car wash business', what: 'fleet cleaning', place: 'business' },
];

export function abandonDraw() {
  for (;;) {
    const c = cur(), shop = pick(SHOPS), name = co(['Supply Co.', 'Ltd.', '& Sons', 'Works']);
    const R = rstep(500, 2000, 10) * 1000, cost = roundTo(R * rstep(0.85, 0.97, 0.01), 10000);
    const up = rstep(0.02, 0.15, 0.01), dn = rstep(0.01, 0.08, 0.01), p = chance(0.75) ? 0.5 : rstep(0.3, 0.7, 0.1), r = rstep(0.06, 0.12, 0.01);
    const cfU = R * (1 + up) - cost, cfD = R * (1 - dn) - cost;
    const S = roundTo(rstep(0.35, 0.85, 0.05) * Math.max(cfU, 0.05 * R) / r, 10000);
    if (S <= 0) continue;
    const keepU = cfU / r, keepD = cfD / r, sell1 = S / (1 + r);
    const vU = Math.max(keepU, sell1), vD = Math.max(keepD, sell1), wait = p * vU + (1 - p) * vD, value = Math.max(S, wait);
    const noOpt = p * keepU + (1 - p) * keepD;
    // Clear choices in each branch and today.
    if (Math.abs(keepU - sell1) < 0.04 * sell1 || Math.abs(keepD - sell1) < 0.04 * sell1 || Math.abs(wait - S) < 0.03 * S) continue;
    return { c, shop, name, R, cost, up, dn, p, r, cfU, cfD, S, keepU, keepD, sell1, vU, vD, wait, value, noOpt, sellNow: S > wait };
  }
}

const m6 = (x: number) => x / 1e6;

/** Value of a business with the option to sell it: continue as a perpetuity or sell once next year’s revenue is known. */
export function L5_abandon(): Question {
  const d = abandonDraw(), { c, shop } = d, M = (x: number) => tn(m6(x), 4);
  const prob = d.p === 0.5 ? 'with equal probability' : `with probabilities ${P(d.p, 0)} and ${P(1 - d.p, 0)}`;
  const html = p_(`You own a ${shop.kind}, ${d.name}, which specializes in ${shop.what}. The ${shop.place} currently generates annual revenues of ${c.one(d.R, 0)}. Next year, revenues will either increase by ${P(d.up, 0)} or decrease by ${P(d.dn, 0)}, ${prob}, and then remain at that level indefinitely as long as you continue operating the ${shop.place}.`) +
    p_(`You own the ${shop.place} outright. Operating costs are fixed at ${c.one(d.cost, 0)} per year. If you choose to shut down, there are no additional costs, and you can sell the business at any time for ${c.one(d.S, 0)}. Assume a fixed cost of capital of ${P(d.r, 0)}. ${inMillions(d.c)}`);
  const parts = chooseParts([
    { part: N(`What is the business worth today if revenues rise (best decision in that case)?`, m6(d.vU), c.m, { key: 'vU' }), w: 0.4 },
    { part: N(`What is the business worth today if revenues fall (best decision in that case)?`, m6(d.vD), c.m, { key: 'vD' }), w: 0.4 },
    { part: N('What is the business worth to you today?', m6(d.value), c.m, { key: 'value' }), must: true },
    { part: N('What is the option to sell the business worth (compared with running it forever)?', m6(d.value - d.noOpt), c.m, { key: 'opt' }), w: 0.3 },
  ], 1, 3);
  const k = calc(), U = d.R * (1 + d.up), D = d.R * (1 - d.dn);
  k.s(`**Cash flow if revenues rise:** $${M(d.R)} \\times (1 + ${tn(d.up, 2)}) - ${M(d.cost)} = ${M(U)} - ${M(d.cost)} = ${M(d.cfU)}$ (${c.um}) a year forever.`);
  k.s(`**Cash flow if revenues fall:** $${M(d.R)} \\times (1 - ${tn(d.dn, 2)}) - ${M(d.cost)} = ${M(D)} - ${M(d.cost)} = ${tq(m6(d.cfD), 4)}$ (${c.um}) a year forever.`);
  k.s(`**Selling next year,** once the new revenue level is known: $\\frac{S}{1 + r} = \\frac{${M(d.S)}}{${tn(1 + d.r, 2)}} = ${M(d.sell1)}$ today.`);
  const branch = (lab: string, keep: number, v: number, key: string) =>
    k.r(`**${lab}:** keep running, a perpetuity worth $\\frac{CF}{r} = \\frac{${tq(m6(keep * d.r), 4)}}{${tn(d.r, 2)}} = ${tq(m6(keep), 4)}$, or sell for $${M(d.sell1)}$. ${keep > d.sell1 ? 'Keep running' : 'Sell'}: $${M(v)}$.`, key, m6(v));
  branch('Revenues rise', d.keepU, d.vU, 'vU');
  branch('Revenues fall', d.keepD, d.vD, 'vD');
  k.s(`**Keep the business for now:** $${tn(d.p, 2)} \\times ${M(d.vU)} + ${tn(1 - d.p, 2)} \\times ${M(d.vD)} = ${tn(m6(d.p * d.vU), 4)} + ${tn(m6((1 - d.p) * d.vD), 4)} = ${M(d.wait)}$.`);
  k.r(`**Value today:** the better of keeping it for now and selling today: $\\max(${M(d.wait)}, ${M(d.S)}) = ${M(d.value)}$ (${c.um}); ${d.sellNow ? 'sell today' : 'keep it and decide next year'}.`, 'value', m6(d.value));
  k.r(`**Value of the option to sell:** without it you would run the business forever, worth $${tn(d.p, 2)} \\times ${tq(m6(d.keepU), 4)} + ${tn(1 - d.p, 2)} \\times ${tq(m6(d.keepD), 4)} = ${tq(m6(d.noOpt), 4)}$. Option $= ${M(d.value)} - ${tq(m6(d.noOpt), 4)} = ${tn(m6(d.value - d.noOpt), 4)}$ (${c.um}).`, 'opt', m6(d.value - d.noOpt));
  const sol = p_(`Rise: CF = ${c.one(d.cfU, 0)}, perpetuity ${c.mil(m6(d.keepU), 3)} vs selling next year ${c.mil(m6(d.sell1), 3)} → ${c.mil(m6(d.vU), 3)}. Fall: CF = ${c.one(d.cfD, 0)}, perpetuity ${c.mil(m6(d.keepD), 3)} → ${c.mil(m6(d.vD), 3)}. Expected ${c.mil(m6(d.wait), 3)} against ${c.mil(m6(d.S), 3)} today: value ${c.mil(m6(d.value), 3)}.`);
  return { ...withCalc(Q('L5.abandon', 5, html, parts), k.steps), solution: sol };
}

// =====================================================================
// Price guarantee: shares plus a put
// =====================================================================

export function guaranteeDraw() {
  const c = cur(), target = co(['Solutions', 'Labs', 'Robotics', 'Bio']), buyer = co(['Dynamics', 'Group', 'Industries', 'Holdings']);
  const n = pick([0.5, 1, 1, 1.5, 2, 2.5, 4]), S = rstep(10, 80, 1), K = roundTo(S * pick([1, 1, 1, 0.9, 1.1]), 1), sig = rstep(0.2, 0.5, 0.05), r = rstep(0.02, 0.07, 0.0001);
  const PVK = K / (1 + r), b = bsPV(S, PVK, sig, 1);
  return { c, target, buyer, n, S, K, sig, r, PVK, b, value: n * (S + b.p) };
}

/** Shares with a guaranteed buy-back price in one year: n × (S + put). */
export function L5_guarantee(): Question {
  const d = guaranteeDraw(), { c } = d;
  const nTxt = d.n === 1 ? '1 million shares' : `${fmtNum(d.n, 1)} million shares`;
  const html = p_(`You own a small startup, ${d.target}. A large, publicly traded firm, ${d.buyer}, has just made an offer to acquire your company. Under the terms of the offer, you would receive ${nTxt} of ${d.buyer}. Currently, ${poss(d.buyer)} stock trades at ${c.one(d.S, 0)} per share. You can sell the shares you receive on the open market at any time.`) +
    p_(`Additionally, as part of the deal, ${d.buyer} guarantees that at the end of one year, you can sell the shares back to them for ${c.one(d.K, 0)} per share, should you choose to do so. Assume that the current one-year risk-free rate is ${pp(d.r, 2)} (with annual compounding), the volatility of ${d.buyer} stock is ${pp(d.sig, 0)}, and that it does not pay dividends. ${inMillions(c)}`);
  const parts = chooseParts([
    { part: N('What is the guarantee worth per share?', d.b.p, c.u, { key: 'put' }), w: 0.5 },
    { part: N('What is the value of the offer?', d.value, c.m, { key: 'value' }), must: true },
  ], 1, 2);
  const k = calc();
  k.s(`**The guarantee is a put:** a one-year European put on each share with strike $K = ${tn(d.K, 2)}$. Value it with Black-Scholes and put-call parity.`);
  k.s(`**Present value of the strike:** $PV(K) = \\frac{K}{1 + r} = \\frac{${tn(d.K, 2)}}{1 + ${tp(d.r)}} = ${tn(d.PVK, 4)}$.`);
  bsPVSteps(k, d.S, d.PVK, d.sig, 1, { putKey: 'put' });
  k.r(`**Value of the offer:** shares plus puts, $n \\times (S + P) = ${tn(d.n, 1)} \\times (${tn(d.S, 2)} + ${tn(d.b.p, 4)}) = ${tn(d.n, 1)} \\times ${tn(d.S + d.b.p, 4)} = ${tn(d.value, 4)}$ (${c.um}).`, 'value', d.value);
  const sol = p_(`PV(K) = ${f2(d.K)}/${fmtNum(1 + d.r, 4)} = ${fmtNum(d.PVK, 4)}; d<sub>1</sub> = ${fmtNum(d.b.d1, 4)}, d<sub>2</sub> = ${fmtNum(d.b.d2, 4)}; call ${fmtNum(d.b.c, 4)}, put = C − S + PV(K) = ${fmtNum(d.b.p, 4)}. Offer = ${fmtNum(d.n, 1)}m × (${f2(d.S)} + ${fmtNum(d.b.p, 4)}) = ${c.mil(d.value)}.`);
  return { ...withCalc(Q('L5.guarantee', 5, html, parts), k.steps), solution: sol };
}

// =====================================================================
// Lecture examples: invest now or wait (two price states), a perpetual option to invest, abandonment as a
// Black-Scholes put, and the dealership valued with continuous rates
// =====================================================================

/** Continuous-time Black-Scholes steps (r and the volatility per year, T in years). */
function bsContSteps(k: Calc, S: number, K: number, r: number, sig: number, T: number, o: { sName?: string; callKey?: string; putKey?: string; d1Key?: string } = {}) {
  const b = bs(S, K, T, r, sig), sq = sig * Math.sqrt(T), sN = o.sName ?? 'S', ln = Math.log(S / K);
  k.s(`**Volatility over the life:** $\\sigma\\sqrt{T} = ${tn(sig, 4)} \\times \\sqrt{${tn(T, 4)}} = ${tn(sq, 6)}$.`);
  const d1Md = `**d1:** $d_1 = \\frac{\\ln(${sN}/K) + (r + \\sigma^2/2)T}{\\sigma\\sqrt{T}} = \\frac{\\ln(${tn(S, 4)}/${tn(K, 4)}) + (${tn(r, 4)} + ${tn(sig * sig / 2, 6)}) \\times ${tn(T, 4)}}{${tn(sq, 6)}} = \\frac{${tq(ln, 6)} + ${tn((r + sig * sig / 2) * T, 6)}}{${tn(sq, 6)}} = ${tn(b.d1, 4)}$.`;
  if (o.d1Key) k.r(d1Md, o.d1Key, b.d1); else k.s(d1Md);
  k.s(`**d2:** $d_2 = d_1 - \\sigma\\sqrt{T} = ${tn(b.d1, 4)} - ${tn(sq, 6)} = ${tn(b.d2, 4)}$; discount factor $e^{-rT} = e^{-${tn(r * T, 6)}} = ${tn(Math.exp(-r * T), 6)}$, so $K e^{-rT} = ${tn(b.PVX, 4)}$.`);
  if (o.callKey) k.r(`**Call value:** $C = ${sN} \\, N(d_1) - K e^{-rT} N(d_2) = ${tn(S, 4)} \\times ${tn(b.Nd1, 6)} - ${tn(b.PVX, 4)} \\times ${tn(b.Nd2, 6)} = ${tn(S * b.Nd1, 4)} - ${tn(b.PVX * b.Nd2, 4)} = ${tn(b.c, 4)}$.`, o.callKey, b.c);
  if (o.putKey) k.r(`**Put value:** $P = K e^{-rT} N(-d_2) - ${sN} \\, N(-d_1) = ${tn(b.PVX, 4)} \\times ${tn(Phi(-b.d2), 6)} - ${tn(S, 4)} \\times ${tn(Phi(-b.d1), 6)} = ${tn(b.PVX * Phi(-b.d2), 4)} - ${tn(S * Phi(-b.d1), 4)} = ${tn(b.p, 4)}$.`, o.putKey, b.p);
  return b;
}

const PRODUCTS = [['tablet', 'tablets'], ['e-scooter', 'e-scooters'], ['solar panel', 'solar panels'], ['coffee machine', 'coffee machines'], ['drone', 'drones']];

export function tabletDraw() {
  for (;;) {
    const c = cur(), [one, many] = pick(PRODUCTS), r = pick([0.08, 0.1, 0.1, 0.12]), P0 = rstep(100, 400, 10), u = pick([0.3, 0.4, 0.5, 0.6]), q = chance(0.6) ? 0.5 : rstep(0.3, 0.7, 0.1);
    const Pu = P0 * (1 + u), Pd = P0 * (1 - u), I = roundTo(P0 / r * rstep(0.7, 1.3, 0.05), 100), EP = q * Pu + (1 - q) * Pd;
    if (Pd / r >= I || Pu / r <= I) continue;
    const now = EP / r - I, wait = q * (Pu / r - I) / (1 + r), flex = Math.max(now, wait) - Math.max(now, 0);
    if (Math.abs(now - wait) < 0.05 * Math.abs(wait)) continue;
    return { c, one, many, r, P0, u, q, Pu, Pd, I, EP, now, wait, flex, waitBetter: wait > now };
  }
}

/** Invest now in a perpetual stream at an uncertain price, or wait a year and invest only if the price rises. */
export function L5_tablet(): Question {
  const d = tabletDraw(), { c } = d;
  const prob = d.q === 0.5 ? 'with equal probabilities' : `with probabilities ${P(d.q, 0)} and ${P(1 - d.q, 0)}`;
  const html = p_(`A firm considers building a ${d.one} factory. The factory can be built instantly for ${c.one(d.I, 0)} and will produce one ${d.one} per year forever, with zero operating costs; the first one is sold one year after the investment, and the investment cannot be reversed.`) +
    p_(`The current price of a ${d.one} is ${c.one(d.P0, 0)}. Next year it will either rise to ${c.one(d.Pu, 0)} or fall to ${c.one(d.Pd, 0)}, ${prob}, and then stay there forever. The discount rate is ${pp(d.r, 0)}. The firm can invest today or wait one year and decide then.`);
  const parts: Part[] = [
    N('What is the NPV of investing today?', d.now, c.u, { key: 'now' }),
    N('What is the opportunity worth today if the firm waits one year and invests only when it pays?', d.wait, c.u, { key: 'wait' }),
    C('What should the firm do?', ['Invest today', 'Wait one year'], d.waitBetter ? 1 : 0, 'dec'),
    N('How much does the flexibility to wait add to the value of the opportunity (compared with a now-or-never decision)?', d.flex, c.u, { key: 'flex' }),
  ];
  const k = calc(), vU = d.Pu / d.r, vD = d.Pd / d.r;
  k.r(`**Invest today:** the expected price from year 1 on is $${tn(d.q, 2)} \\times ${tn(d.Pu, 0)} + ${tn(1 - d.q, 2)} \\times ${tn(d.Pd, 0)} = ${tn(d.EP, 2)}$, a perpetuity: $NPV = \\frac{${tn(d.EP, 2)}}{${tn(d.r, 2)}} - ${tn(d.I, 0)} = ${tn(d.EP / d.r, 2)} - ${tn(d.I, 0)} = ${tn(d.now, 2)}$.`, 'now', d.now);
  k.s(`**Decision in one year:** if the price rises, the factory is worth $\\frac{${tn(d.Pu, 0)}}{${tn(d.r, 2)}} = ${tn(vU, 2)}$ then, more than ${tn(d.I, 0)}: invest. If it falls, it is worth $\\frac{${tn(d.Pd, 0)}}{${tn(d.r, 2)}} = ${tn(vD, 2)}$, less than the cost: do not invest.`);
  k.r(`**Value of waiting:** $\\frac{${tn(d.q, 2)} \\times (${tn(vU, 2)} - ${tn(d.I, 0)})}{${tn(1 + d.r, 2)}} = \\frac{${tn(d.q * (vU - d.I), 2)}}{${tn(1 + d.r, 2)}} = ${tn(d.wait, 2)}$.`, 'wait', d.wait);
  k.r(`**Decision:** ${d.waitBetter ? `waiting, ${tn(d.wait, 2)}, beats investing today, ${tn(d.now, 2)}: wait.` : `investing today, ${tn(d.now, 2)}, beats waiting, ${tn(d.wait, 2)}: invest now.`}`, 'dec');
  k.r(`**Value of flexibility:** the best choice is worth $${tn(Math.max(d.now, d.wait), 2)}$; a now-or-never decision is worth $\\max(${tq(d.now, 2)}, 0) = ${tn(Math.max(d.now, 0), 2)}$. Difference: $${tn(d.flex, 2)}$.`, 'flex', d.flex);
  const sol = p_(`Now: ${f2(d.EP)}/${f2(d.r)} − ${f2(d.I)} = ${c.one(d.now)}. Wait: invest only after a rise, ${f2(d.q)} × (${f2(vU)} − ${f2(d.I)}) / ${f2(1 + d.r)} = ${c.one(d.wait)}. ${d.waitBetter ? 'Wait' : 'Invest now'}; flexibility adds ${c.one(d.flex)}.`);
  return { ...withCalc(Q('L5.tablet', 5, html, parts), k.steps), solution: sol };
}

export function perpDraw() {
  for (;;) {
    const c = cur(), r = rstep(0.03, 0.08, 0.005), delta = rstep(0.02, 0.08, 0.005), sig = rstep(0.15, 0.45, 0.05), K = rstep(50, 500, 10);
    const S = roundTo(K * rstep(0.8, 2, 0.05), 1), a = sig * sig / 2, b = r - delta - a, beta = (-b + Math.sqrt(b * b + 4 * a * r)) / (2 * a);
    if (beta < 1.1) continue;
    const Sstar = beta / (beta - 1) * K, now = S >= Sstar;
    if (Math.abs(S - Sstar) < 0.05 * Sstar) continue;
    const C = now ? S - K : (Sstar - K) * (S / Sstar) ** beta;
    return { c, r, delta, sig, K, S, a, b, beta, Sstar, now, C, name: co(['Energy', 'Mining', 'Resources', 'Developments']) };
  }
}

/** Perpetual option to invest (McDonald and Siegel): the root β, the investment threshold and the value of the option. */
export function L5_perpetual(): Question {
  const d = perpDraw(), { c } = d;
  const html = p_(`${d.name} holds a perpetual right to invest ${c.mil(d.K, 0)} in a project that is worth ${c.mil(d.S, 0)} today. The project value has a volatility of ${pp(d.sig, 0)} per year, the risk-free rate is ${pp(d.r, 1)}, and the project’s payout (dividend) yield, the cash flow lost while waiting, is ${pp(d.delta, 1)}. Treat the right as a perpetual American call (McDonald and Siegel): C = (S̄ − K)(S/S̄)<sup>β</sup> while S &lt; S̄, where β &gt; 1 solves ½σ²β(β − 1) + (r − δ)β − r = 0 and S̄ is the investment threshold. ${inMillions(c)}`);
  const parts: Part[] = [
    N('What is β?', d.beta, 'n', { key: 'beta' }),
    N('Above which project value should the firm invest (the threshold)?', d.Sstar, c.m, { key: 'Sstar' }),
    N('What is the right to invest worth today?', d.C, c.m, { key: 'C' }),
    C('What should the firm do today?', ['Invest now', 'Wait'], d.now ? 0 : 1, 'dec'),
  ];
  const k = calc(), disc = d.b * d.b + 4 * d.a * d.r;
  k.s(`**Quadratic:** $\\tfrac{1}{2}\\sigma^2 \\beta^2 + (r - \\delta - \\tfrac{1}{2}\\sigma^2)\\beta - r = 0$ with $\\tfrac{1}{2}\\sigma^2 = \\tfrac{1}{2} \\times ${tn(d.sig, 2)}^2 = ${tn(d.a, 6)}$ and $r - \\delta - \\tfrac{1}{2}\\sigma^2 = ${tn(d.r, 4)} - ${tn(d.delta, 4)} - ${tn(d.a, 6)} = ${tq(d.b, 6)}$.`);
  k.r(`**Positive root:** $\\beta = \\frac{-(${tq(d.b, 6)}) + \\sqrt{${tq(d.b, 6)}^2 + 4 \\times ${tn(d.a, 6)} \\times ${tn(d.r, 4)}}}{2 \\times ${tn(d.a, 6)}} = \\frac{${tn(-d.b, 6)} + \\sqrt{${tn(disc, 8)}}}{${tn(2 * d.a, 6)}} = \\frac{${tn(-d.b, 6)} + ${tn(Math.sqrt(disc), 6)}}{${tn(2 * d.a, 6)}} = ${tn(d.beta, 4)}$.`, 'beta', d.beta);
  k.r(`**Threshold:** $\\bar{S} = \\frac{\\beta}{\\beta - 1} K = \\frac{${tn(d.beta, 4)}}{${tn(d.beta - 1, 4)}} \\times ${tn(d.K, 0)} = ${tn(d.beta / (d.beta - 1), 4)} \\times ${tn(d.K, 0)} = ${tn(d.Sstar, 4)}$ (${c.um}), above the break-even ${tn(d.K, 0)} of the NPV rule.`, 'Sstar', d.Sstar);
  k.r(d.now
    ? `**Value:** $S = ${tn(d.S, 0)}$ is above the threshold, so investing now is optimal and the right is worth $S - K = ${tn(d.S, 0)} - ${tn(d.K, 0)} = ${tn(d.C, 4)}$ (${c.um}).`
    : `**Value:** $S = ${tn(d.S, 0)}$ is below the threshold. $C = (\\bar{S} - K)\\left(\\frac{S}{\\bar{S}}\\right)^{\\beta} = (${tn(d.Sstar, 4)} - ${tn(d.K, 0)}) \\times \\left(\\frac{${tn(d.S, 0)}}{${tn(d.Sstar, 4)}}\\right)^{${tn(d.beta, 4)}} = ${tn(d.Sstar - d.K, 4)} \\times ${tn((d.S / d.Sstar) ** d.beta, 6)} = ${tn(d.C, 4)}$ (${c.um}), compared with an NPV today of $${tq(d.S - d.K, 0)}$.`, 'C', d.C);
  k.r(`**Decision:** ${d.now ? 'the project value exceeds the threshold: invest now.' : 'the project value is below the threshold: wait, even if the NPV today is positive.'}`, 'dec');
  const sol = p_(`β = ${fmtNum(d.beta, 4)}; threshold β/(β − 1) × K = ${c.mil(d.Sstar)}. ${d.now ? `S is above it: invest now, value S − K = ${c.mil(d.C)}.` : `S is below it: wait; value (S̄ − K)(S/S̄)<sup>β</sup> = ${c.mil(d.C)}.`}`);
  return { ...withCalc(Q('L5.perpetual', 5, html, parts), k.steps), solution: sol };
}

export function abandonPutDraw() {
  for (;;) {
    const c = cur(), V = rstep(20, 200, 5), L = roundTo(V * rstep(0.8, 1.15, 0.05), 1), r = rstep(0.01, 0.05, 0.005), mo = pick([6, 8, 9, 12, 18, 24]), sig = rstep(0.2, 0.5, 0.01);
    const I = roundTo(V * rstep(0.98, 1.12, 0.01), 0.5), T = mo / 12, b = bs(V, L, T, r, sig);
    if (Math.abs(V - I + b.p) < 0.02 * V) continue;
    return { c, V, L, r, mo, T, sig, I, b, npv: V - I, npvOpt: V - I + b.p, name: co(['Foods', 'Retail', 'Stores', 'Group']) };
  }
}

/** Option to abandon a project for its liquidation value, valued as a Black-Scholes put. */
export function L5_abandonPut(): Question {
  const d = abandonPutDraw(), { c } = d;
  const html = p_(`${d.name} can start a project that costs ${c.mil(d.I, 1)} and is worth ${c.mil(d.V, 0)} today. A clause lets the firm abandon the project in ${d.mo} months and receive its liquidation value of ${c.mil(d.L, 0)}. The volatility of the project’s value is ${pp(d.sig, 0)} per year and the risk-free rate is ${pp(d.r, 1)} per year, continuously compounded. ${inMillions(c)}`);
  const parts: Part[] = [
    N('What is d₁?', d.b.d1, 'n', { abs: 0.01, key: 'd1' }),
    N('What is the option to abandon worth?', d.b.p, c.m, { key: 'put' }),
    N('What is the NPV of the project without the option to abandon?', d.npv, c.m, { abs: 0.05, key: 'npv' }),
    N('What is the NPV of the project including the option?', d.npvOpt, c.m, { key: 'npvOpt' }),
    C('Should the firm start the project?', ['Yes', 'No'], d.npvOpt > 0 ? 0 : 1, 'dec'),
  ];
  const k = calc();
  k.s(`**The option to abandon is a put:** the firm can give up the project, worth $V = ${tn(d.V, 0)}$, for $L = ${tn(d.L, 0)}$ in $T = \\frac{${d.mo}}{12} = ${tn(d.T, 4)}$ years: $P = L e^{-rT} N(-d_2) - V N(-d_1)$.`);
  bsContSteps(k, d.V, d.L, d.r, d.sig, d.T, { sName: 'V', putKey: 'put', d1Key: 'd1' });
  k.r(`**NPV without the option:** $V - I = ${tn(d.V, 0)} - ${tn(d.I, 1)} = ${tq(d.npv, 2)}$ (${c.um}).`, 'npv', d.npv);
  k.r(`**NPV with the option:** $${tq(d.npv, 2)} + ${tn(d.b.p, 4)} = ${tn(d.npvOpt, 4)}$ (${c.um}).`, 'npvOpt', d.npvOpt);
  k.r(`**Decision:** ${d.npvOpt > 0 ? 'positive with the option: start the project.' : 'negative even with the option: do not start it.'}`, 'dec');
  const sol = p_(`Put with V = ${f2(d.V)}, L = ${f2(d.L)}, T = ${fmtNum(d.T, 4)}: d<sub>1</sub> = ${fmtNum(d.b.d1, 4)}, d<sub>2</sub> = ${fmtNum(d.b.d2, 4)}, P = ${c.mil(d.b.p)}. NPV ${c.mil(d.npv)} without, ${c.mil(d.npvOpt)} with the option.`);
  return { ...withCalc(Q('L5.abandonPut', 5, html, parts), k.steps), solution: sol };
}

export function dealerDraw() {
  for (;;) {
    const K = rstep(2000, 8000, 250), g = rstep(0.01, 0.03, 0.005), rk = rstep(0.1, 0.14, 0.01), rf = rstep(0.03, 0.06, 0.005), sig = rstep(0.2, 0.5, 0.05);
    const V = K * rstep(1.05, 1.3, 0.05), fcf = roundTo(V * (rk - g), 10), V0 = fcf / (rk - g), npv = V0 - K;
    const Sx = V0 - fcf * Math.exp(-rk), b = bs(Sx, K, 1, rf, sig), wait = b.c > npv;
    if (npv <= 0 || Math.abs(b.c - npv) < 0.05 * npv) continue;
    if (wait !== chance(0.5)) continue;
    return { K, g, rk, rf, sig, fcf, V0, npv, Sx, b, wait, brand: pick(['electric car', 'e-bike', 'furniture', 'outdoor equipment']) };
  }
}

/** Open now or in one year: the value of waiting as a call on the project without the first year's FCF (continuous rates). */
export function L5_dealer(): Question {
  const d = dealerDraw(), e = (x: number) => '€' + fmtNum(x * 1000, 0);
  const html = p_(`You have negotiated a deal to open a dealership of a ${d.brand} brand in your hometown. You must open it either immediately or in exactly one year; otherwise the right lapses. Opening costs ${e(d.K)} in either case.`) +
    p_(`Opened today, the dealership is expected to generate free cash flows of ${e(d.fcf)} in the first year, growing at ${pp(d.g, 1)} a year thereafter, with a volatility of ${pp(d.sig, 0)}. The cost of capital is ${pp(d.rk, 0)} and the risk-free rate ${pp(d.rf, 1)}, both continuously compounded. Value the dealership today with the growing perpetuity FCF₁/(r − g). Express amounts in € thousands (e.g. 600 for €600,000).`);
  const parts: Part[] = [
    N('What is the dealership worth if opened today?', d.V0, 'k', { key: 'V0' }),
    N('What is the NPV of opening today?', d.npv, 'k', { key: 'npv' }),
    N('What is the value of the underlying for the option to wait (the dealership without the first year’s FCF)?', d.Sx, 'k', { key: 'Sx' }),
    N('What is the option to open in one year worth?', d.b.c, 'k', { key: 'call' }),
    C('What should you do?', ['Open today', 'Wait one year'], d.wait ? 1 : 0, 'dec'),
  ];
  const k = calc(), PV1 = d.fcf * Math.exp(-d.rk);
  k.r(`**Value today:** $V = \\frac{FCF_1}{r - g} = \\frac{${tn(d.fcf, 0)}}{${tn(d.rk, 2)} - ${tn(d.g, 3)}} = ${tn(d.V0, 2)}$ (€ thousands).`, 'V0', d.V0);
  k.r(`**NPV today:** $${tn(d.V0, 2)} - ${tn(d.K, 0)} = ${tn(d.npv, 2)}$.`, 'npv', d.npv);
  k.r(`**Underlying without the first FCF:** waiting loses the first year’s cash flow, $PV(FCF_1) = ${tn(d.fcf, 0)} \\, e^{-${tn(d.rk, 2)}} = ${tn(PV1, 4)}$, so $S_x = ${tn(d.V0, 2)} - ${tn(PV1, 4)} = ${tn(d.Sx, 4)}$.`, 'Sx', d.Sx);
  bsContSteps(k, d.Sx, d.K, d.rf, d.sig, 1, { sName: 'S_x', callKey: 'call' });
  k.r(`**Decision:** ${d.wait ? `the option to wait, ${tn(d.b.c, 2)}, is worth more than opening today, ${tn(d.npv, 2)}: wait one year.` : `opening today, ${tn(d.npv, 2)}, is worth more than the option to wait, ${tn(d.b.c, 2)}: open today.`}`, 'dec');
  const sol = p_(`V = ${fmtNum(d.fcf, 0)}/(${pp(d.rk, 0)} − ${pp(d.g, 1)}) = ${fmtNum(d.V0, 2)}, NPV = ${fmtNum(d.npv, 2)}. S<sub>x</sub> = V − FCF₁e<sup>−r</sup> = ${fmtNum(d.Sx, 2)}; d<sub>1</sub> = ${fmtNum(d.b.d1, 4)}, d<sub>2</sub> = ${fmtNum(d.b.d2, 4)}, C = ${fmtNum(d.b.c, 2)} (€ thousands). ${d.wait ? 'Wait' : 'Open today'}.`);
  return { ...withCalc(Q('L5.dealer', 5, html, parts), k.steps), solution: sol };
}

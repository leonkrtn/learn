// Investment and Financing Decisions, lecture 5 — Real options: book ahead or wait, the timing option (invest now or
// in a year, valued with Black-Scholes), the option to abandon, and a price guarantee as a put. Rates compound annually
// (per period), so the strike is discounted with (1 + r)^T as in the course.
import { C, N, P, Q, calc, chance, chooseParts, co, fmtNum, p_, pick, poss, roundTo, rstep, tn, tp, tq, withCalc } from '@/lib/engine/gen-helpers';
import type { Question } from '@/lib/engine/types';
import { Phi } from '@/subjects/fd/generators';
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

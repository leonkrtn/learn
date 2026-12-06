// Investment and Financing Decisions: procedural generators for equity financing, debt financing, incentives and
// information, and capital budgeting. Inputs are drawn fresh each time; every solution is computed from the same inputs.
import { C, N, P, Q, calc, chance, co, fmtNum, p_, pick, rint, roundTo, rstep, table, tn, tp, tq, withCalc } from '@/lib/engine/gen-helpers';
import type { Part, Question, Unit } from '@/lib/engine/types';

const pp = (x: number, d = 2) => P(x, d);
const f2 = (x: number) => fmtNum(x, 2);
/** A rate for a formula: decimal and percent. */
const dp = (x: number, d = 6) => `${tn(x, d)} = ${tp(x, 2)}`;
const NOTE_PCT = 'Returns and rates may be entered in percent (15.6) or as decimals (0.156).';

/** Currency of a question: symbol and the units for amounts in millions and in single units. */
type Cur = { s: string; m: Unit; u: Unit; um: string; u1: string; mil: (x: number, d?: number) => string; one: (x: number, d?: number) => string };
export function cur(): Cur {
  const s = pick(['€', '$']);
  return {
    s, m: s === '€' ? 'm' : 'musd', u: s === '€' ? 'eur' : 'usd', um: s === '€' ? '€ million' : 'USD million', u1: s === '€' ? '€' : 'USD',
    mil: (x, d = 2) => (x < 0 ? '−' : '') + s + fmtNum(Math.abs(x), d) + ' million',
    one: (x, d = 2) => (x < 0 ? '−' : '') + s + fmtNum(Math.abs(x), d),
  };
}
export const inMillions = (c: Cur) => `Express amounts in millions (e.g. 10 for ${c.s}10 million).`;

/** Smallest face value F with E[min(F, V)] = target (bisection; E is increasing in F). */
export function solveFace(V: number[], p: number[], target: number): number {
  const ev = (F: number) => V.reduce((s, v, i) => s + p[i] * Math.min(F, v), 0);
  let lo = 0, hi = Math.max(...V);
  if (ev(hi) < target - 1e-9) return NaN;
  for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; if (ev(mid) < target) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

// =====================================================================
// LECTURE 1 — Equity financing
// =====================================================================

export function ipoDraw() {
  for (;;) {
    const c = cur(), name = co(), n0 = rint(5, 30), nNew = rint(2, 12), P0 = rstep(10, 40, 1), s = pick([0.07, 0.07, 0.05, 0.06]);
    const P1 = roundTo(P0 * rstep(1.1, 2.6, 0.05), 1);
    if (P1 <= P0) continue;
    const raised = nNew * P0 * (1 - s), mv = (n0 + nNew) * P1, pre = mv - raised, price = pre / n0, newSh = raised / price;
    return { c, name, n0, nNew, P0, s, P1, raised, mv, pre, price, newSh, under: nNew * (P1 - P0), direct: nNew * P0 * s, total: pre - n0 * P1 };
  }
}

/** IPO: proceeds, market value, perfect-market benchmark and the cost of underpricing and the spread. */
export function L1_ipo(): Question {
  const d = ipoDraw(), { c } = d;
  const html = p_(`${d.name} has ${d.n0} million shares outstanding and is about to issue ${d.nNew} million new shares in an IPO. The IPO price has been set at ${c.one(d.P0, 0)} per share, and the underwriting spread is ${P(d.s, 0)}. The IPO is a big success with investors, and the share price rises to ${c.one(d.P1, 0)} on the first day of trading. ${inMillions(c)}`);
  const parts: Part[] = [
    N('How much money did the firm ultimately receive from its IPO?', d.raised, c.m, { key: 'raised' }),
    N('What is the market value of the firm after the first day of trading?', d.mv, c.m, { key: 'mv' }),
    N('Suppose the firm could have sold shares directly at their fair value (the first-day value) in a perfect market, raising the same amount. What would the share price have been?', d.price, c.u, { key: 'price' }),
    N('… and how many new shares (in millions) would it have issued?', d.newSh, 'msh', { key: 'newSh' }),
    N('What is the total cost to the original shareholders due to market imperfections?', d.total, c.m, { key: 'total' }),
    N('… of which underpricing:', d.under, c.m, { key: 'under' }),
    N('… and direct costs (underwriting spread):', d.direct, c.m, { key: 'direct' }),
  ];
  const k = calc(), gross = d.nNew * d.P0, own = d.n0 * d.P1;
  k.r(`**Proceeds:** the firm gets the offer price minus the spread. $${d.nNew} \\times ${tn(d.P0, 0)} \\times (1 - ${tn(d.s, 2)}) = ${tn(gross, 2)} \\times ${tn(1 - d.s, 2)} = ${tn(d.raised, 4)}$ (${c.um}).`, 'raised', d.raised);
  k.r(`**Market value after day one:** all shares at the first-day price. $(${d.n0} + ${d.nNew}) \\times ${tn(d.P1, 0)} = ${d.n0 + d.nNew} \\times ${tn(d.P1, 0)} = ${tn(d.mv, 2)}$ (${c.um}).`, 'mv', d.mv);
  k.s(`**Perfect-market benchmark:** the original shareholders would own the firm minus the cash raised, $${tn(d.mv, 2)} - ${tn(d.raised, 4)} = ${tn(d.pre, 4)}$ (${c.um}).`);
  k.r(`**Fair share price:** that value is spread over the ${d.n0} million original shares, $\\frac{${tn(d.pre, 4)}}{${d.n0}} = ${tn(d.price, 4)}$ (${c.u1} per share).`, 'price', d.price);
  k.r(`**New shares needed:** $\\frac{${tn(d.raised, 4)}}{${tn(d.price, 4)}} = ${tn(d.newSh, 4)}$ million shares.`, 'newSh', d.newSh);
  k.r(`**Underpricing:** the new shares were sold at ${c.u1}${tn(d.P0, 0)} but are worth ${c.u1}${tn(d.P1, 0)}. $${d.nNew} \\times (${tn(d.P1, 0)} - ${tn(d.P0, 0)}) = ${tn(d.under, 4)}$ (${c.um}).`, 'under', d.under);
  k.r(`**Underwriting spread:** $${d.nNew} \\times ${tn(d.P0, 0)} \\times ${tn(d.s, 2)} = ${tn(d.direct, 4)}$ (${c.um}).`, 'direct', d.direct);
  k.r(`**Total cost:** the original shares are worth $${d.n0} \\times ${tn(d.P1, 0)} = ${tn(own, 2)}$ (${c.um}) instead of ${tn(d.pre, 4)}. $${tn(d.pre, 4)} - ${tn(own, 2)} = ${tn(d.total, 4)}$, which equals underpricing plus spread, $${tn(d.under, 4)} + ${tn(d.direct, 4)}$.`, 'total', d.total);
  const sol = p_(`Proceeds: ${d.nNew}m × ${c.one(d.P0, 0)} × (1 − ${P(d.s, 0)}) = ${c.mil(d.raised)}. Market value: (${d.n0} + ${d.nNew})m × ${c.one(d.P1, 0)} = ${c.mil(d.mv)}.`) +
    p_(`In a perfect market the original shareholders would own the firm minus the cash raised: ${c.mil(d.mv)} − ${c.mil(d.raised)} = ${c.mil(d.pre)}, or ${c.one(d.price)} per share, and ${c.mil(d.raised)} / ${c.one(d.price)} = ${f2(d.newSh)}m new shares.`) +
    p_(`Actual value of their shares: ${d.n0}m × ${c.one(d.P1, 0)} = ${c.mil(d.n0 * d.P1)}, so the cost is ${c.mil(d.total)}: underpricing ${d.nNew}m × (${c.one(d.P1, 0)} − ${c.one(d.P0, 0)}) = ${c.mil(d.under)} plus the spread ${c.mil(d.direct)}.`);
  return { ...withCalc(Q('L1.ipo', 1, html, parts), k.steps), solution: sol };
}

export function rightsDraw() {
  for (;;) {
    const c = cur(), name = co(), n = rint(5, 30), P0 = rstep(20, 80, 1), k = pick([2, 3, 4, 5, 5, 10]);
    const X = roundTo(P0 * rstep(0.5, 0.85, 0.05), k);
    if (X <= 0 || X >= P0) continue;
    const raised = n / k * X, post = (n * P0 + raised) / (n + n / k), X2 = X / k, post2 = (n * P0 + raised) / (2 * n);
    return { c, name, n, P0, k, X, raised, post, X2, post2, right: (post - X) / k, hold: pick([10, 100, 200, 500]) };
  }
}

/** Rights issue: proceeds and price; a cheaper one-for-one plan raises the same and leaves shareholders as well off. */
export function L1_rights(): Question {
  const d = rightsDraw(), { c } = d;
  const html = p_(`${d.name} has ${d.n} million shares outstanding at a price of ${c.one(d.P0, 0)} per share. It announces a rights issue: every shareholder receives one right per share, and ${d.k} rights buy one new share at ${c.one(d.X, 0)}. Assume all rights are exercised. ${inMillions(c)}`) +
    p_(`Alternatively, each right could buy one new share at ${c.one(d.X2)}.`);
  const parts: Part[] = [
    N('How much money does the original plan raise?', d.raised, c.m, { key: 'raised' }),
    N('What is the share price after the rights issue?', d.post, c.u, { key: 'post' }),
    N(`What is one right worth under the original plan? (Someone who does not want to buy new shares could sell the rights on ${d.hold} shares for ${d.hold} times this amount.)`, d.right, c.u, { key: 'right' }),
    N('How much does the alternative plan raise?', d.raised, c.m, { key: 'raised2' }),
    N('What is the share price after the alternative rights issue?', d.post2, c.u, { key: 'post2' }),
    C('Which plan makes the shareholders better off?', ['The original plan', 'The alternative plan', 'Shareholders are indifferent'], 2, 'better'),
  ];
  const k = calc(), newSh = d.n / d.k, val = d.n * d.P0, w1 = (d.k + 1) * d.post - d.X, w2 = 2 * d.k * d.post2 - d.k * d.X2;
  k.s(`**New shares (original plan):** ${d.k} rights buy one share, so $\\frac{${d.n}}{${d.k}} = ${tn(newSh, 4)}$ million new shares.`);
  k.r(`**Money raised:** $${tn(newSh, 4)} \\times ${tn(d.X, 0)} = ${tn(d.raised, 4)}$ (${c.um}).`, 'raised', d.raised);
  k.r(`**Share price after the issue:** total value (old equity plus cash raised) over all shares. $\\frac{${d.n} \\times ${tn(d.P0, 0)} + ${tn(d.raised, 4)}}{${d.n} + ${tn(newSh, 4)}} = \\frac{${tn(val + d.raised, 4)}}{${tn(d.n + newSh, 4)}} = ${tn(d.post, 4)}$ (${c.u1} per share).`, 'post', d.post);
  k.r(`**Value of one right:** a new share costs ${c.u1}${tn(d.X, 0)} but is worth ${c.u1}${tn(d.post, 4)} after the issue, a gain of $${tn(d.post, 4)} - ${tn(d.X, 0)} = ${tn(d.post - d.X, 4)}$ per new share. It takes ${d.k} rights to get one, so one right is worth $\\frac{${tn(d.post - d.X, 4)}}{${d.k}} = ${tn(d.right, 4)}$ (${c.u1}); the rights on ${d.hold} shares sell for $${d.hold} \\times ${tn(d.right, 4)} = ${tn(d.hold * d.right, 4)}$. Check: the old share loses $${tn(d.P0, 0)} - ${tn(d.post, 4)} = ${tn(d.P0 - d.post, 4)}$, exactly the value of its right.`, 'right', d.right);
  k.s(`**Alternative plan:** each right buys one share at ${c.u1}${tn(d.X2, 4)}, so ${d.n} million new shares are issued.`);
  k.r(`**Money raised:** $${d.n} \\times ${tn(d.X2, 4)} = ${tn(d.n * d.X2, 4)}$ (${c.um}), the same as before.`, 'raised2', d.raised);
  k.r(`**Share price after the issue:** $\\frac{${d.n} \\times ${tn(d.P0, 0)} + ${tn(d.raised, 4)}}{${d.n} + ${d.n}} = \\frac{${tn(val + d.raised, 4)}}{${2 * d.n}} = ${tn(d.post2, 4)}$ (${c.u1} per share).`, 'post2', d.post2);
  k.r(`**Comparison:** take a holder of ${d.k} shares who exercises all rights. Original plan: $${d.k + 1} \\times ${tn(d.post, 4)} - ${tn(d.X, 0)} = ${tn(w1, 4)}$. Alternative plan: $${2 * d.k} \\times ${tn(d.post2, 4)} - ${d.k} \\times ${tn(d.X2, 4)} = ${tn(w2, 4)}$. Both equal $${d.k} \\times ${tn(d.P0, 0)} = ${tn(d.k * d.P0, 2)}$, so the shareholders are indifferent.`, 'better');
  const sol = p_(`Original plan: ${d.n}m / ${d.k} = ${f2(d.n / d.k)}m new shares × ${c.one(d.X, 0)} = ${c.mil(d.raised)}. Price: (${d.n}m × ${c.one(d.P0, 0)} + ${c.mil(d.raised)}) / ${f2(d.n + d.n / d.k)}m = ${c.one(d.post)}.`) +
    p_(`Alternative: ${d.n}m × ${c.one(d.X2)} = ${c.mil(d.raised)}; price (${c.mil(d.n * d.P0)} + ${c.mil(d.raised)}) / ${2 * d.n}m = ${c.one(d.post2)}. Every shareholder gets the same rights in proportion to their holding and the same amount is raised, so the subscription price only splits value between old and new shares: shareholders are indifferent (as long as they exercise or sell their rights).`);
  return { ...withCalc(Q('L1.rights', 1, html, parts), k.steps), solution: sol };
}

export function winnersDraw() {
  for (;;) {
    const p1 = pick([0.1, 0.15, 0.2]), p3 = pick([0.1, 0.15, 0.2]), p2 = +(1 - p1 - p3).toFixed(2);
    const r1 = rstep(0.4, 1, 0.05), r2 = rstep(0.05, 0.2, 0.01), r3 = -rstep(0.1, 0.3, 0.05);
    const a1 = pick([0.1, 0.2]), a2 = pick([0.3, 0.4, 0.5]), a3 = 1;
    const avg = p1 * r1 + p2 * r2 + p3 * r3, rat = p1 * a1 * r1 + p2 * a2 * r2 + p3 * a3 * r3;
    const xmin = -(p1 * a1 * r1 + p3 * a3 * r3) / (p2 * a2);
    if (xmin <= 0.005 || Math.abs(rat) < 0.002) continue;
    return { p: [p1, p2, p3], r: [r1, r2, r3], a: [a1, a2, a3], avg, rat, xmin, broker: co(['Brokers', 'Securities', 'Capital Markets', 'Partners']) };
  }
}

/** Winner's curse: average underpricing, the return under rationing and the break-even return for the uninformed. */
export function L1_winners(): Question {
  const d = winnersDraw(), [p1, p2, p3] = d.p, [r1, r2, r3] = d.r, [a1, a2] = d.a;
  const html = p_(`${d.broker} promises to include its clients in all IPOs it manages. ${P(p1, 0)} of these IPOs have a very strong debut and rise by ${pp(r1, 0)} on the first day, ${P(p2, 0)} rise by ${pp(r2, 0)}, and ${P(p3, 0)} have a disappointing debut and fall by ${pp(-r3, 0)}. ${NOTE_PCT}`);
  const parts: Part[] = [
    N('What is the average first-day return (the average underpricing)?', d.avg * 100, 'pct', { key: 'avg' }),
    N(`Because of oversubscription, a bidder receives ${P(a1, 0)} of the shares bid for in a very strong debut, ${P(a2, 0)} in a moderate one and 100% when the IPO disappoints. Bidding the same amount in every IPO, with a zero return on the amount not allocated, what is the expected one-day return of this strategy?`, d.rat * 100, 'pct', { abs: 0.02, key: 'rat' }),
    N('Suppose the broker can set the price only in the moderate cases. What is the minimum first-day return uninformed investors must get in those cases for investing in every IPO to break even?', d.xmin * 100, 'pct', { abs: 0.02, key: 'xmin' }),
  ];
  const k = calc(), [a3] = [d.a[2]];
  k.r(`**Average underpricing:** $\\sum p_i r_i = ${tn(p1, 2)} \\times ${tn(r1, 2)} + ${tn(p2, 2)} \\times ${tn(r2, 2)} + ${tn(p3, 2)} \\times ${tq(r3, 2)} = ${tn(p1 * r1, 4)} + ${tn(p2 * r2, 4)} + ${tq(p3 * r3, 4)} = ${tn(d.avg, 6)}$, i.e. $${tp(d.avg, 2)}$.`, 'avg', d.avg * 100);
  k.r(`**Return with rationing:** weight every outcome by the allocation. $${tn(p1, 2)} \\times ${tn(a1, 2)} \\times ${tn(r1, 2)} + ${tn(p2, 2)} \\times ${tn(a2, 2)} \\times ${tn(r2, 2)} + ${tn(p3, 2)} \\times ${tn(a3, 2)} \\times ${tq(r3, 2)} = ${tn(p1 * a1 * r1, 5)} + ${tn(p2 * a2 * r2, 5)} + ${tq(p3 * a3 * r3, 5)} = ${tn(d.rat, 6)}$, i.e. $${tp(d.rat, 3)}$.`, 'rat', d.rat * 100);
  k.r(`**Break-even return:** set the expected return to zero with unknown $x$ in the moderate case. $${tn(p1 * a1, 4)} \\times ${tn(r1, 2)} + ${tn(p2 * a2, 4)} \\, x + ${tn(p3 * a3, 4)} \\times ${tq(r3, 2)} = 0$, so $x = \\frac{-(${tn(p1 * a1 * r1, 5)} + ${tq(p3 * a3 * r3, 5)})}{${tn(p2 * a2, 4)}} = \\frac{${tn(-(p1 * a1 * r1 + p3 * a3 * r3), 5)}}{${tn(p2 * a2, 4)}} = ${tn(d.xmin, 6)}$, i.e. $${tp(d.xmin, 3)}$.`, 'xmin', d.xmin * 100);
  const sol = p_(`Average: ${f2(p1)} × ${pp(r1, 0)} + ${f2(p2)} × ${pp(r2, 0)} + ${f2(p3)} × (${pp(r3, 0)}) = ${pp(d.avg)}.`) +
    p_(`With rationing, the return per unit bid weights each outcome by the allocation: ${f2(p1)} × ${f2(a1)} × ${pp(r1, 0)} + ${f2(p2)} × ${f2(a2)} × ${pp(r2, 0)} + ${f2(p3)} × 1 × (${pp(r3, 0)}) = ${pp(d.rat, 3)}. Uninformed investors get most of the bad IPOs and little of the good ones: the winner’s curse.`) +
    p_(`Break-even: ${f2(p1 * a1)} × ${pp(r1, 0)} + ${f2(p2 * a2)} × x + ${f2(p3)} × (${pp(r3, 0)}) = 0 gives x = ${pp(d.xmin, 3)}.`);
  return { ...withCalc(Q('L1.winners', 1, html, parts), k.steps), solution: sol };
}

export function auctionDraw() {
  for (;;) {
    const c = cur(), name = co(), bank = co(['Capital', 'Securities', 'Financial Group', 'Partners']);
    const top = rstep(12, 40, 1), step = pick([1, 1, 0.5]), prices = [0, 1, 2, 3, 4].map(i => top - i * step);
    const bids = prices.map(() => rstep(100, 800, 50));
    const j = rint(1, 3), above = bids.slice(0, j).reduce((a, b) => a + b, 0), f = pick([0.25, 0.4, 0.5, 0.6, 0.75]);
    const Q = above + bids[j] * f;
    if (Math.abs(Q / 50 - Math.round(Q / 50)) > 1e-9) continue;
    const s = pick([0.03, 0.03, 0.04, 0.05, 0.07]), pc = prices[j];
    const gross = Q * pc / 1000, net = gross * (1 - s), held = pick([1000, 2000, 5000, 10000]);
    return { c, name, bank, prices, bids, j, above, f, Q, s, pc, gross, net, held, got: held * f };
  }
}

/** Auction IPO with a uniform price: clearing price, net proceeds and the allocation at the clearing price. */
export function L1_auction(): Question {
  const d = auctionDraw(), { c } = d;
  const e = (x: number) => fmtNum(x * 1000, 0);
  const html = p_(`${d.name} is selling ${e(d.Q)} shares in an auction IPO with a uniform price: all shares are sold at the highest price at which the bids cover the whole issue. At the end of the bidding period, its investment bank, ${d.bank}, has received the following bids.`) +
    table(['Price per share', 'Shares bid'], d.prices.map((p, i) => [c.one(p), e(d.bids[i])])) +
    p_(`The bank charges a spread of ${P(d.s, 0)} on the gross proceeds. ${inMillions(c)}`);
  const parts: Part[] = [
    N('At what price are the shares sold?', d.pc, c.u, { key: 'pc' }),
    N('What are the gross proceeds?', d.gross, c.m, { key: 'gross' }),
    N(`What are the net proceeds for ${d.name}?`, d.net, c.m, { key: 'net' }),
    N(`An investor bid for ${fmtNum(d.held, 0)} shares at ${c.one(d.pc)}. How many shares does the investor receive?`, d.got, 'n', { key: 'got' }),
  ];
  const k = calc(), cum = d.prices.map((_, i) => d.bids.slice(0, i + 1).reduce((a, b) => a + b, 0));
  k.s(`**Cumulative demand:** add the bids from the highest price down. ${d.prices.slice(0, d.j + 1).map((p, i) => `At ${c.u1}${tn(p, 2)} or more: $${tn(cum[i] * 1000, 0)}$ shares`).join('; ')}.`);
  k.r(`**Clearing price:** at ${c.u1}${tn(d.prices[d.j - 1], 2)} only $${tn(d.above * 1000, 0)}$ shares are demanded, fewer than the $${tn(d.Q * 1000, 0)}$ offered; at ${c.u1}${tn(d.pc, 2)} the demand of $${tn(cum[d.j] * 1000, 0)}$ covers the issue. Every share is sold at ${c.u1}${tn(d.pc, 2)}, also to those who bid more.`, 'pc', d.pc);
  k.r(`**Gross proceeds:** $${tn(d.Q * 1000, 0)} \\times ${tn(d.pc, 2)} = ${tn(d.gross * 1e6, 0)}$, i.e. $${tn(d.gross, 4)}$ (${c.um}).`, 'gross', d.gross);
  k.r(`**Net proceeds:** after the ${P(d.s, 0)} spread, $${tn(d.gross, 4)} \\times (1 - ${tn(d.s, 2)}) = ${tn(d.net, 4)}$ (${c.um}).`, 'net', d.net);
  k.s(`**Rationing at the clearing price:** bidders above ${c.u1}${tn(d.pc, 2)} get all they bid for, $${tn(d.above * 1000, 0)}$ shares. The rest, $${tn(d.Q * 1000, 0)} - ${tn(d.above * 1000, 0)} = ${tn((d.Q - d.above) * 1000, 0)}$, is shared among the $${tn(d.bids[d.j] * 1000, 0)}$ shares bid at ${c.u1}${tn(d.pc, 2)}: a fill of $\\frac{${tn((d.Q - d.above) * 1000, 0)}}{${tn(d.bids[d.j] * 1000, 0)}} = ${tn(d.f, 2)}$.`);
  k.r(`**Shares received:** $${tn(d.held, 0)} \\times ${tn(d.f, 2)} = ${tn(d.got, 0)}$ shares.`, 'got', d.got);
  const sol = p_(`Demand reaches ${e(d.Q)} shares only at ${c.one(d.pc)}, so all shares sell at that price: gross ${c.mil(d.gross, 4)}, net ${c.mil(d.gross, 4)} × (1 − ${P(d.s, 0)}) = ${c.mil(d.net, 4)}. Bids at the clearing price are filled ${P(d.f, 0)}: ${fmtNum(d.got, 0)} of ${fmtNum(d.held, 0)} shares.`);
  return { ...withCalc(Q('L1.auction', 1, html, parts), k.steps), solution: sol };
}

export function mechDraw() {
  for (;;) {
    const c = cur(), name = co(['Networks', 'Technologies', 'Systems', 'Software']), n = rint(10, 50), price = rstep(8, 40, 0.5), newSh = rstep(1, 12, 0.5), s = pick([0.07, 0.07, 0.06, 0.05]);
    const gross = newSh * price, net = gross * (1 - s), V0 = n * price + s * gross;
    if (newSh > n * 0.6) continue;
    return { c, name, n, price, newSh, s, gross, net, V0, post: V0 + net };
  }
}

/** IPO mechanics: offer price and number of new shares that raise a target amount net of the spread. */
export function L1_mechanics(): Question {
  const d = mechDraw(), { c } = d;
  const html = p_(`${d.name} wants to go public. Its underwriter values the company’s ${d.n} million pre-IPO shares at ${c.mil(d.V0, 4)}. ${d.name} wants to raise an additional ${c.mil(d.net, 4)} through the IPO, net of costs. The underwriting fees are ${P(d.s, 0)} of the gross proceeds, and the new shares are sold at their fair value after the IPO. ${inMillions(c)}`);
  const parts: Part[] = [
    N('What gross proceeds must the IPO raise?', d.gross, c.m, { key: 'gross' }),
    N('What is the value of the company after the IPO?', d.post, c.m, { key: 'post' }),
    N('What should the offer price per share be?', d.price, c.u, { key: 'price' }),
    N('How many new shares (in millions) should be issued?', d.newSh, 'msh', { key: 'newSh' }),
  ];
  const k = calc();
  k.r(`**Gross proceeds:** the net amount is what is left after the fee. $\\text{Gross} = \\frac{\\text{Net}}{1 - s} = \\frac{${tn(d.net, 4)}}{1 - ${tn(d.s, 2)}} = ${tn(d.gross, 4)}$ (${c.um}).`, 'gross', d.gross);
  k.r(`**Value after the IPO:** the company gains the net proceeds, $n' P' = ${tn(d.V0, 4)} + ${tn(d.net, 4)} = ${tn(d.post, 4)}$ (${c.um}).`, 'post', d.post);
  k.s(`**Investors pay fair value:** $(n' - n) P' = ${tn(d.gross, 4)}$. Subtracting this from $n' P'$ leaves the old shares: $n P' = ${tn(d.post, 4)} - ${tn(d.gross, 4)} = ${tn(d.post - d.gross, 4)}$.`);
  k.r(`**Offer price:** $P' = \\frac{${tn(d.post - d.gross, 4)}}{${d.n}} = ${tn(d.price, 4)}$ (${c.u1} per share). The fee lowers it below the pre-IPO value per share, $\\frac{${tn(d.V0, 4)}}{${d.n}} = ${tn(d.V0 / d.n, 4)}$.`, 'price', d.price);
  k.r(`**New shares:** $n' - n = \\frac{${tn(d.gross, 4)}}{${tn(d.price, 4)}} = ${tn(d.newSh, 4)}$ million.`, 'newSh', d.newSh);
  const sol = p_(`Gross = ${c.mil(d.net, 4)} / (1 − ${P(d.s, 0)}) = ${c.mil(d.gross, 4)}. Value after the IPO ${c.mil(d.V0, 4)} + ${c.mil(d.net, 4)} = ${c.mil(d.post, 4)}; the old shares keep ${c.mil(d.post - d.gross, 4)}, so P′ = ${c.one(d.price)} and ${f2(d.newSh)} million new shares.`);
  return { ...withCalc(Q('L1.mechanics', 1, html, parts), k.steps), solution: sol };
}

// =====================================================================
// LECTURE 2 — Debt financing
// =====================================================================

/** Default spreads by rating, matched to the nearest value (Lecture 2, slide 22; reconstructed). */
export const RATINGS: [string, number][] = [
  ['AAA', 0.006], ['AA', 0.008], ['A+', 0.01], ['A', 0.0115], ['A-', 0.013], ['BBB', 0.016], ['BB+', 0.02], ['BB', 0.025],
  ['B+', 0.035], ['B', 0.05], ['B-', 0.07], ['CCC', 0.1], ['CC', 0.14], ['C', 0.17], ['D', 0.2],
];
export const RATING_NAMES = RATINGS.map(r => r[0]);
export const ratingOf = (s: number) => RATINGS.reduce((b, r, i) => Math.abs(r[1] - s) < Math.abs(RATINGS[b][1] - s) ? i : b, 0);
/** True when the spread is clearly closer to one rating than to its neighbours. */
export function clearRating(s: number): boolean {
  const d = RATINGS.map(r => Math.abs(r[1] - s)).sort((a, b) => a - b);
  return d[1] - d[0] > 0.002;
}
export const ratingTable = () => p_('Typical default spreads by credit rating (match the nearest):') +
  table(['Rating', ...RATINGS.slice(0, 8).map(r => r[0])], [['Spread', ...RATINGS.slice(0, 8).map(r => pp(r[1]))]]) +
  table(['Rating', ...RATINGS.slice(8).map(r => r[0])], [['Spread', ...RATINGS.slice(8).map(r => pp(r[1]))]]);

export function ardenDraw() {
  for (;;) {
    const c = cur(), name = co(['Medical Technologies', 'Robotics', 'Diagnostics', 'Biosystems', 'Devices']);
    const I = rstep(40, 100, 5), H = roundTo(I * rstep(1.4, 1.9, 0.05), 1), L = roundTo(I * rstep(0.7, 0.98, 0.02), 1);
    const p = pick([0.5, 0.5, 0.6, 0.4]), rf = rstep(0.02, 0.06, 0.01);
    const F = (I * (1 + rf) - (1 - p) * L) / p;
    if (!(F > L + 1 && F < H - 5)) continue;
    const y = F / I - 1, s = y - rf;
    if (!clearRating(s) || s > 0.155) continue;
    const E = p * (H - F) / (1 + rf);
    // Second, subordinated investment financed with junior debt maturing at the same time.
    const I2 = rstep(5, 20, 1), dH = roundTo(I2 * rstep(1.3, 2.5, 0.1), 1), dL = roundTo(I2 * rstep(0.3, 0.9, 0.1), 1);
    const H2 = H + dH, L2 = L + dL, need = I2 * (1 + rf);
    const lowSur = Math.max(0, L2 - F), highSur = H2 - F;
    let F2 = need;
    if (F2 > lowSur) F2 = (need - (1 - p) * lowSur) / p;
    if (!(F2 > 0 && F2 < highSur - 1) || (F2 > lowSur && F2 < lowSur + 0.5)) continue;
    const B1 = (p * F + (1 - p) * Math.min(F, L2)) / (1 + rf), y1 = F / B1 - 1, s1 = y1 - rf;
    if (!clearRating(s1) || ratingOf(s1) === ratingOf(s)) continue;
    const E2 = (p * Math.max(0, H2 - F - F2) + (1 - p) * Math.max(0, L2 - F - F2)) / (1 + rf);
    return { c, name, I, H, L, p, rf, F, y, s, E, I2, dH, dL, F2, B1, y1, s1, E2 };
  }
}

const prob = (p: number) => p === 0.5 ? 'Both scenarios are equally likely' : `The high-demand scenario has a probability of ${P(p, 0)}`;
const ardenText = (d: ReturnType<typeof ardenDraw>) => p_(`${d.name} is a newly established company planning to develop a new product. The project requires an initial investment of ${d.c.mil(d.I, 0)} and generates a single cash flow in one year: ${d.c.mil(d.H, 0)} if demand is high and ${d.c.mil(d.L, 0)} if it is low. ${prob(d.p)}, and the outcome is uncorrelated with the market. The company finances the entire investment with one-year zero-coupon bonds. The risk-free rate is ${pp(d.rf, 0)}, there are no bankruptcy costs and no other assets or liabilities. ${inMillions(d.c)}`);

/** Steps for the face value of the first bond (key `key`). */
export function faceSteps(k: ReturnType<typeof calc>, d: ReturnType<typeof ardenDraw>, key: string) {
  const { c } = d, req = d.I * (1 + d.rf), low = (1 - d.p) * d.L;
  k.s(`**Required payoff:** with zero beta the bonds are priced at the risk-free rate, so investors must expect $${tn(d.I, 2)} \\times (1 + ${tn(d.rf, 2)}) = ${tn(req, 4)}$ (${c.um}) next year.`);
  k.r(`**Face value:** bondholders get $F$ if demand is high and the whole low cash flow if it is low, $${tn(d.p, 2)} F + ${tn(1 - d.p, 2)} \\times ${tn(d.L, 2)} = ${tn(req, 4)}$. So $F = \\frac{${tn(req, 4)} - ${tn(low, 4)}}{${tn(d.p, 2)}} = \\frac{${tn(req - low, 4)}}{${tn(d.p, 2)}} = ${tn(d.F, 4)}$ (${c.um}).`, key, d.F);
}
/** Steps for the equity value after the first investment (key `key`). */
export function equitySteps(k: ReturnType<typeof calc>, d: ReturnType<typeof ardenDraw>, key: string) {
  k.r(`**Equity value:** shareholders get what is left after the debt in the high state and nothing in the low state. $\\frac{${tn(d.p, 2)} \\times (${tn(d.H, 2)} - ${tn(d.F, 4)})}{1 + ${tn(d.rf, 2)}} = \\frac{${tn(d.p * (d.H - d.F), 4)}}{${tn(1 + d.rf, 2)}} = ${tn(d.E, 4)}$ (${d.c.um}).`, key, d.E);
}

/** Risky zero-coupon debt: face value, yield, default spread, rating and equity value. */
export function L2_riskyDebt(): Question {
  const d = ardenDraw(), { c } = d;
  const parts: Part[] = [
    N('What is the total face value of the debt?', d.F, c.m, { key: 'F' }),
    N('What is the yield to maturity of the bonds?', d.y * 100, 'pct', { key: 'y' }),
    N('What is the default spread?', d.s * 100, 'pct', { key: 's' }),
    C('Which credit rating is most consistent with the default spread?', RATING_NAMES, ratingOf(d.s), 'rating'),
    N('What is the market value of the equity right after the investment?', d.E, c.m, { key: 'E' }),
  ];
  const k = calc(), ri = ratingOf(d.s);
  faceSteps(k, d, 'F');
  k.r(`**Yield to maturity:** the bonds cost ${tn(d.I, 2)} today and promise ${tn(d.F, 4)}. $\\frac{${tn(d.F, 4)}}{${tn(d.I, 2)}} - 1 = ${tn(d.F / d.I, 6)} - 1 = ${tn(d.y, 6)}$, i.e. $${tp(d.y, 2)}$.`, 'y', d.y * 100);
  k.r(`**Default spread:** yield minus the risk-free rate. $${tn(d.y, 6)} - ${tn(d.rf, 2)} = ${tn(d.s, 6)}$, i.e. $${tp(d.s, 2)}$.`, 's', d.s * 100);
  k.r(`**Rating:** the spread of ${tn(d.s * 100, 2)}% is closest to the spread of ${RATING_NAMES[ri]} (${tn(RATINGS[ri][1] * 100, 2)}%) in the table, so the rating is ${RATING_NAMES[ri]}.`, 'rating');
  equitySteps(k, d, 'E');
  const sol = p_(`The cash flows have a beta of zero, so the bonds are priced at the risk-free rate: ${c.mil(d.I, 0)} = [${f2(d.p)} × F + ${f2(1 - d.p)} × ${f2(d.L)}] / ${f2(1 + d.rf)}, so F = ${c.mil(d.F)} (bondholders take the whole ${c.mil(d.L, 0)} in the low state).`) +
    p_(`Yield: F/B<sub>0</sub> − 1 = ${f2(d.F)}/${f2(d.I)} − 1 = ${pp(d.y)}; spread ${pp(d.y)} − ${pp(d.rf, 0)} = ${pp(d.s)}, closest to ${RATING_NAMES[ratingOf(d.s)]}. Equity: ${f2(d.p)} × (${f2(d.H)} − ${f2(d.F)}) / ${f2(1 + d.rf)} = ${c.mil(d.E)}.`);
  return { ...withCalc(Q('L2.riskyDebt', 2, ardenText(d) + ratingTable(), parts), k.steps), solution: sol };
}

/** A second project financed with subordinated debt: junior face value, value and rating of the senior bonds, equity. */
export function L2_seniority(): Question {
  const d = ardenDraw(), { c } = d;
  const html = ardenText(d) + p_(`Right after financing the project, but before any cash flow is realised, the company finds an additional investment of ${c.mil(d.I2, 0)} that raises the cash flows by ${c.mil(d.dH, 0)} if demand is high and by ${c.mil(d.dL, 0)} if it is low. It is financed entirely with new one-year zero-coupon bonds that mature with the existing bonds but are subordinated to them.`) + ratingTable();
  const parts: Part[] = [
    N('What is the face value of the original debt?', d.F, c.m, { key: 'F' }),
    N('What is the market value of the equity right after the first investment?', d.E, c.m, { key: 'E' }),
    N('What is the face value of the newly issued (junior) debt?', d.F2, c.m, { key: 'F2' }),
    N('What is the value of the original (senior) bonds after the second investment?', d.B1, c.m, { key: 'B1' }),
    C('Which credit rating fits the original bonds now?', RATING_NAMES, ratingOf(d.s1), 'rating'),
    N('What is the new market value of the equity?', d.E2, c.m, { key: 'E2' }),
  ];
  const L2 = d.L + d.dL, H2 = d.H + d.dH;
  const k = calc(), need = d.I2 * (1 + d.rf), lowSur = Math.max(0, L2 - d.F), highSur = H2 - d.F, r1 = ratingOf(d.s1);
  faceSteps(k, d, 'F');
  equitySteps(k, d, 'E');
  k.s(`**New cash flows:** the investment adds ${tn(d.dH, 2)} in the high state and ${tn(d.dL, 2)} in the low state. High: $${tn(d.H, 2)} + ${tn(d.dH, 2)} = ${tn(H2, 2)}$. Low: $${tn(d.L, 2)} + ${tn(d.dL, 2)} = ${tn(L2, 2)}$ (${d.c.um}).`);
  k.s(`**Left for the junior bondholders:** after the senior debt of ${tn(d.F, 4)}. High: $${tn(H2, 2)} - ${tn(d.F, 4)} = ${tn(highSur, 4)}$. Low: $\\max(${tn(L2, 2)} - ${tn(d.F, 4)}, 0) = ${tn(lowSur, 4)}$.`);
  k.s(`**Required payoff:** $${tn(d.I2, 2)} \\times (1 + ${tn(d.rf, 2)}) = ${tn(need, 4)}$ (${d.c.um}).`);
  k.r(need > lowSur ? `**Junior face value:** the junior bonds default in the low state, so $${tn(d.p, 2)} F_2 + ${tn(1 - d.p, 2)} \\times ${tn(lowSur, 4)} = ${tn(need, 4)}$ and $F_2 = \\frac{${tn(need, 4)} - ${tn((1 - d.p) * lowSur, 4)}}{${tn(d.p, 2)}} = ${tn(d.F2, 4)}$ (${d.c.um}).`
    : `**Junior face value:** even the low state leaves ${tn(lowSur, 4)}, which covers the required payoff of ${tn(need, 4)}, so the junior bonds are risk-free and $F_2 = ${tn(d.F2, 4)}$ (${d.c.um}).`, 'F2', d.F2);
  k.s(`**Senior payoff in the low state:** $\\min(F, ${tn(L2, 2)}) = \\min(${tn(d.F, 4)}, ${tn(L2, 2)}) = ${tn(Math.min(d.F, L2), 4)}$.`);
  k.r(`**Value of the senior bonds:** $\\frac{${tn(d.p, 2)} \\times ${tn(d.F, 4)} + ${tn(1 - d.p, 2)} \\times ${tn(Math.min(d.F, L2), 4)}}{${tn(1 + d.rf, 2)}} = \\frac{${tn(d.p * d.F + (1 - d.p) * Math.min(d.F, L2), 4)}}{${tn(1 + d.rf, 2)}} = ${tn(d.B1, 4)}$ (${d.c.um}).`, 'B1', d.B1);
  k.s(`**New yield and spread:** $\\frac{${tn(d.F, 4)}}{${tn(d.B1, 4)}} - 1 = ${tn(d.y1, 6)}$, and $${tn(d.y1, 6)} - ${tn(d.rf, 2)} = ${tn(d.s1, 6)}$, i.e. $${tp(d.s1, 2)}$.`);
  k.r(`**Rating:** the spread of ${tn(d.s1 * 100, 2)}% is closest to ${RATING_NAMES[r1]} (${tn(RATINGS[r1][1] * 100, 2)}%).`, 'rating');
  k.r(`**New equity value:** equity gets what is left after both bonds. High: $\\max(${tn(H2, 2)} - ${tn(d.F, 4)} - ${tn(d.F2, 4)}, 0) = ${tn(Math.max(0, H2 - d.F - d.F2), 4)}$. Low: $\\max(${tn(L2, 2)} - ${tn(d.F, 4)} - ${tn(d.F2, 4)}, 0) = ${tn(Math.max(0, L2 - d.F - d.F2), 4)}$. So $\\frac{${tn(d.p, 2)} \\times ${tn(Math.max(0, H2 - d.F - d.F2), 4)} + ${tn(1 - d.p, 2)} \\times ${tn(Math.max(0, L2 - d.F - d.F2), 4)}}{${tn(1 + d.rf, 2)}} = ${tn(d.E2, 4)}$ (${d.c.um}).`, 'E2', d.E2);
  const sol = p_(`Original debt: ${c.mil(d.I, 0)} × ${f2(1 + d.rf)} = ${f2(d.p)}F + ${f2(1 - d.p)} × ${f2(d.L)} gives F = ${c.mil(d.F)}; equity ${c.mil(d.E)}.`) +
    p_(`After the second project the low state pays ${f2(L2)}. ${L2 >= d.F ? 'That covers the senior bonds in full, so they become risk-free' : `Senior bondholders now receive ${f2(L2)} instead of ${f2(d.L)}`}: their value rises to [${f2(d.p)} × ${f2(d.F)} + ${f2(1 - d.p)} × ${f2(Math.min(d.F, L2))}] / ${f2(1 + d.rf)} = ${c.mil(d.B1)}, a yield of ${pp(d.y1)} and a spread of ${pp(d.s1)} (${RATING_NAMES[ratingOf(d.s1)]} instead of ${RATING_NAMES[ratingOf(d.s)]}).`) +
    p_(`Junior bondholders are paid only after the senior debt: in the low state they get ${f2(Math.max(0, L2 - d.F))}. Their face value F<sub>2</sub> solves ${c.mil(d.I2, 0)} × ${f2(1 + d.rf)} = expected payoff, so F<sub>2</sub> = ${c.mil(d.F2)}. Equity: [${f2(d.p)} × (${f2(H2)} − ${f2(d.F)} − ${f2(d.F2)})${L2 > d.F + d.F2 ? ` + ${f2(1 - d.p)} × (${f2(L2 - d.F - d.F2)})` : ''}] / ${f2(1 + d.rf)} = ${c.mil(d.E2)}. Part of the second project’s value went to the senior bondholders.`);
  return { ...withCalc(Q('L2.seniority', 2, html, parts), k.steps), solution: sol };
}

export function bpDraw() {
  for (;;) {
    const c = cur(), name = co(['Robotics', 'Systems', 'Technologies', 'Instruments']);
    const A = rstep(100, 300, 10), n = rint(20, 60);
    const probs = pick([[0.3, 0.6, 0.1], [0.2, 0.6, 0.2], [0.25, 0.6, 0.15], [0.3, 0.5, 0.2], [0.4, 0.5, 0.1]]);
    const cf = [roundTo(A * rstep(1.8, 3, 0.1), 10), roundTo(A * rstep(0.7, 1.2, 0.1), 10), 0];
    const Ecf = probs.reduce((s, p, i) => s + p * cf[i], 0);
    const I = roundTo(Ecf * rstep(0.8, 0.95, 0.01), 5), npv = Ecf - I;
    if (npv <= 1) continue;
    const V = cf.map(x => A + x);
    const F = solveFace(V, probs, I);
    if (!(F > V[2] + 2 && F < V[1] - 2)) continue;
    const K = roundTo(V[2] * rstep(0.55, 0.95, 0.05), 10);
    if (K >= V[2] || K <= 0) continue;
    // Convertible: bondholders take max(min(K, V), q·V) with q = x/(n + x); solve E[payoff] = I for q.
    const pay = (q: number) => V.map(v => Math.max(Math.min(K, v), q * v));
    const ev = (q: number) => pay(q).reduce((s, x, i) => s + probs[i] * x, 0);
    if (ev(0) >= I || ev(0.999) < I) continue;
    let lo = 0, hi = 0.999;
    for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (ev(m) < I) lo = m; else hi = m; }
    const q = (lo + hi) / 2, x = q * n / (1 - q);
    const conv = V.map(v => q * v > K + 1e-9);
    if (V.some(v => Math.abs(q * v - K) < 1)) continue;
    return { c, name, A, n, probs, cf, I, npv, V, F, K, q, x, conv };
  }
}

const SCEN = ['Good', 'Mediocre', 'Bad'];
const bpText = (d: ReturnType<typeof bpDraw>) => p_(`${d.name} is an all-equity firm. Its existing assets will generate a certain cash flow of ${d.c.mil(d.A, 0)} next year and nothing thereafter. It has ${d.n} million shares outstanding. The discount rate is zero for all cash flows and there are no taxes. The firm can invest ${d.c.mil(d.I, 0)} today in a project with a single uncertain cash flow next year:`) +
  table(['Scenario', 'Cash flow (t = 1)', 'Probability'], SCEN.map((s, i) => [s, f2(d.cf[i]), P(d.probs[i], 0)])) + p_(`Amounts in millions except where per share or per bond. ${inMillions(d.c)}`);

/** Straight debt: price before, project NPV, face value, bond price, payoffs per share, price after. */
export function L2_straight(): Question {
  const d = bpDraw(), { c } = d;
  const pay = d.V.map(v => Math.max(0, v - d.F) / d.n), price = pay.reduce((s, x, i) => s + d.probs[i] * x, 0);
  const html = bpText(d) + p_(`The firm finances the project by issuing straight debt maturing next year.`);
  const parts: Part[] = [
    N('What is the share price before the investment opportunity appears?', d.A / d.n, c.u, { key: 'pre' }),
    N('What is the stand-alone NPV of the project?', d.npv, c.m, { key: 'npv' }),
    N(`What total face value must the firm promise to raise ${c.mil(d.I, 0)}?`, d.F, c.m, { key: 'F' }),
    N(`What is the price of a single bond with a face value of ${c.s}100?`, d.I / d.F * 100, c.u, { key: 'bond' }),
    ...SCEN.map((s, i) => N(`Payoff per share next year, ${s.toLowerCase()} scenario:`, pay[i], c.u, { key: 'pay' + i })),
    N('What is the share price after the debt issue is announced, taking the investment into account?', price, c.u, { key: 'price' }),
  ];
  const k = calc(), ecf = d.probs.reduce((a, p, i) => a + p * d.cf[i], 0);
  k.r(`**Price before:** the existing assets are shared by ${d.n} million shares. $\\frac{${tn(d.A, 2)}}{${d.n}} = ${tn(d.A / d.n, 4)}$ (${c.u1} per share).`, 'pre', d.A / d.n);
  k.r(`**Expected project cash flow:** $${d.probs.map((p, i) => `${tn(p, 2)} \\times ${tn(d.cf[i], 2)}`).join(' + ')} = ${tn(ecf, 4)}$. **NPV** (discount rate zero): $${tn(ecf, 4)} - ${tn(d.I, 2)} = ${tn(d.npv, 4)}$ (${c.um}).`, 'npv', d.npv);
  k.s(`**Firm value next year:** the existing assets plus the project cash flow, $${d.V.map((v, i) => `${tn(d.A, 2)} + ${tn(d.cf[i], 2)} = ${tn(v, 2)}`).join('$, $')}$ (${SCEN.map(x => x.toLowerCase()).join(', ')}).`);
  k.r(`**Face value:** the bonds are paid in full in the ${SCEN[0].toLowerCase()} and ${SCEN[1].toLowerCase()} scenarios and receive the whole firm value of ${tn(d.V[2], 2)} in the ${SCEN[2].toLowerCase()} one. Fair pricing (discount rate zero) gives $${tn(d.probs[0] + d.probs[1], 2)} F + ${tn(d.probs[2], 2)} \\times ${tn(d.V[2], 2)} = ${tn(d.I, 2)}$, so $F = \\frac{${tn(d.I, 2)} - ${tn(d.probs[2] * d.V[2], 4)}}{${tn(d.probs[0] + d.probs[1], 2)}} = ${tn(d.F, 4)}$ (${c.um}).`, 'F', d.F);
  k.r(`**Bond price:** the bonds raise ${tn(d.I, 2)} for a total face value of ${tn(d.F, 4)}, so a bond with face value ${c.u1}100 costs $\\frac{${tn(d.I, 2)}}{${tn(d.F, 4)}} \\times 100 = ${tn(d.I / d.F * 100, 4)}$ (${c.u1}).`, 'bond', d.I / d.F * 100);
  SCEN.forEach((x, i) => k.r(`**Payoff per share, ${x.toLowerCase()}:** shareholders get what is left after the debt. $\\frac{\\max(${tn(d.V[i], 2)} - ${tn(d.F, 4)}, 0)}{${d.n}} = \\frac{${tn(Math.max(0, d.V[i] - d.F), 4)}}{${d.n}} = ${tn(pay[i], 4)}$ (${c.u1} per share).`, 'pay' + i, pay[i]));
  k.r(`**Share price after the announcement:** the expected payoff per share. $${d.probs.map((p, i) => `${tn(p, 2)} \\times ${tn(pay[i], 4)}`).join(' + ')} = ${tn(price, 4)}$ (${c.u1} per share).`, 'price', price);
  const sol = p_(`Before: ${c.mil(d.A, 0)} / ${d.n}m = ${c.one(d.A / d.n, 3)}. NPV = ${d.probs.map((p, i) => `${f2(p)} × ${f2(d.cf[i])}`).join(' + ')} − ${f2(d.I)} = ${c.mil(d.npv)}.`) +
    p_(`Firm value next year is ${d.V.map(f2).join(' / ')}. Debt pays F in the good and mediocre scenarios and all ${f2(d.V[2])} in the bad one: ${f2(1 - d.probs[2])}F + ${f2(d.probs[2])} × ${f2(d.V[2])} = ${f2(d.I)}, so F = ${c.mil(d.F)} and a ${c.s}100 bond costs ${c.one(d.I / d.F * 100)}.`) +
    p_(`Per share: ${pay.map(x => c.one(x, 3)).join(' / ')}; expected value ${c.one(price, 3)} = (${f2(d.A)} + ${f2(d.npv)}) / ${d.n}: with fairly priced debt the shareholders get the whole NPV.`);
  return { ...withCalc(Q('L2.straight', 2, html, parts), k.steps), solution: sol };
}

/** Convertible debt: conversion shares, bond price and conversion ratio, payoffs, price; and how it compares. */
export function L2_convertible(): Question {
  const d = bpDraw(), { c } = d;
  const pay = d.V.map((v, i) => d.conv[i] ? v * (1 - d.q) / d.n : (v - Math.min(d.K, v)) / d.n);
  const own = d.conv.map(cv => cv ? d.n / (d.n + d.x) : 1);
  const price = pay.reduce((s, x, i) => s + d.probs[i] * x, 0);
  const html = bpText(d) + p_(`The firm finances the project with a convertible bond with a principal of ${c.mil(d.K, 0)}. At maturity, bondholders can take the principal or convert into x new shares.`);
  const convWhere = (dd: typeof d) => SCEN.filter((_, i) => dd.conv[i]).map(s => s.toLowerCase()).join(' and ');
  const parts: Part[] = [
    N(`What is the minimum number of shares x (in millions) the bonds must convert into to raise ${c.mil(d.I, 0)}?`, d.x, 'msh', { key: 'x' }),
    N(`What is the price of a single convertible bond with a face value of ${c.s}100?`, d.I / d.K * 100, c.u, { key: 'bond' }),
    N('… and its conversion ratio (shares per bond)?', d.x / (d.K / 100), 'n', { key: 'ratio' }),
    ...SCEN.map((s, i) => N(`Payoff per share next year, ${s.toLowerCase()} scenario:`, pay[i], c.u, { key: 'pay' + i })),
    N('What share of the firm do the initial shareholders hold in the good scenario?', own[0] * 100, 'pct', { key: 'own' }),
    N('What is the share price after the issue is announced, taking the investment into account?', price, c.u, { key: 'price' }),
    C('Which security makes the shareholders better off?', ['Straight debt', 'Convertible debt', 'They are equally well off with either'], 2, 'better'),
    C('How would bankruptcy costs change the share price?', ['Not at all, with either security', 'With either security', 'Only with straight debt', 'Only with convertible debt'], 2, 'bk'),
  ];
  const k = calc(), nonconv = d.V.map((v, i) => d.conv[i] ? 0 : d.probs[i] * Math.min(d.K, v)), convSum = d.V.reduce((a, v, i) => a + (d.conv[i] ? d.probs[i] * v : 0), 0);
  const nonTerms = d.V.map((v, i) => d.conv[i] ? '' : `${tn(d.probs[i], 2)} \\times ${tn(Math.min(d.K, v), 2)}`).filter(Boolean), convTerms = d.V.map((v, i) => d.conv[i] ? `${tn(d.probs[i], 2)} \\times ${tn(v, 2)}` : '').filter(Boolean);
  k.s(`**Conversion decision:** bondholders convert when their share $q = \\frac{x}{${d.n} + x}$ of the firm is worth more than the principal ${tn(d.K, 2)}. This happens in the ${convWhere(d)} scenario${d.conv.filter(Boolean).length > 1 ? 's' : ''}; elsewhere they take $\\min(${tn(d.K, 2)}, V)$.`);
  k.s(`**Fraction q:** fair pricing (discount rate zero) requires the expected payoff to equal ${tn(d.I, 2)}. $q \\times (${convTerms.join(' + ')})${nonTerms.length ? ' + ' + nonTerms.join(' + ') : ''} = ${tn(d.I, 2)}$, so $q = \\frac{${tn(d.I, 2)}${nonTerms.length ? ` - ${tn(nonconv.reduce((a, b) => a + b, 0), 4)}` : ''}}{${tn(convSum, 4)}} = ${tn(d.q, 6)}$.`);
  k.r(`**Number of shares:** $q = \\frac{x}{${d.n} + x}$ gives $x = \\frac{q \\times ${d.n}}{1 - q} = \\frac{${tn(d.q, 6)} \\times ${d.n}}{${tn(1 - d.q, 6)}} = ${tn(d.x, 4)}$ million shares.`, 'x', d.x);
  k.r(`**Bond price:** a bond with face value ${c.u1}100 costs $\\frac{${tn(d.I, 2)}}{${tn(d.K, 2)}} \\times 100 = ${tn(d.I / d.K * 100, 4)}$ (${c.u1}).`, 'bond', d.I / d.K * 100);
  k.r(`**Conversion ratio:** the principal of ${tn(d.K, 2)} million is ${tn(d.K / 100, 4)} million bonds of ${c.u1}100, so $\\frac{${tn(d.x, 4)}}{${tn(d.K / 100, 4)}} = ${tn(d.x / (d.K / 100), 4)}$ shares per bond.`, 'ratio', d.x / (d.K / 100));
  SCEN.forEach((x, i) => k.r(d.conv[i]
    ? `**Payoff per share, ${x.toLowerCase()}:** bondholders convert and take $q$ of the firm. $\\frac{${tn(d.V[i], 2)} \\times (1 - ${tn(d.q, 6)})}{${d.n}} = \\frac{${tn(d.V[i] * (1 - d.q), 4)}}{${d.n}} = ${tn(pay[i], 4)}$ (${c.u1} per share).`
    : `**Payoff per share, ${x.toLowerCase()}:** bondholders take the principal or the whole firm, whichever is less. $\\frac{${tn(d.V[i], 2)} - \\min(${tn(d.K, 2)}, ${tn(d.V[i], 2)})}{${d.n}} = \\frac{${tn(d.V[i] - Math.min(d.K, d.V[i]), 4)}}{${d.n}} = ${tn(pay[i], 4)}$ (${c.u1} per share).`, 'pay' + i, pay[i]));
  k.r(d.conv[0]
    ? `**Initial shareholders' stake, good scenario:** bondholders convert, so the shareholders keep $\\frac{${d.n}}{${d.n} + ${tn(d.x, 4)}} = \\frac{${d.n}}{${tn(d.n + d.x, 4)}} = ${tn(own[0], 6)}$, i.e. $${tp(own[0], 2)}$.`
    : `**Initial shareholders' stake, good scenario:** bondholders do not convert here, so the shareholders keep $100\\%$.`, 'own', own[0] * 100);
  k.r(`**Share price after the announcement:** $${d.probs.map((p, i) => `${tn(p, 2)} \\times ${tn(pay[i], 4)}`).join(' + ')} = ${tn(price, 4)}$ (${c.u1} per share).`, 'price', price);
  k.r(`**Comparison:** both securities are fairly priced in a perfect market, so the shareholders get the whole NPV either way: $\\frac{${tn(d.A, 2)} + ${tn(d.npv, 4)}}{${d.n}} = ${tn((d.A + d.npv) / d.n, 4)}$ per share, equal to the ${tn(price, 4)} above. They are equally well off.`, 'better');
  k.r(`**Bankruptcy:** in the ${SCEN[2].toLowerCase()} scenario the firm is worth ${tn(d.V[2], 2)}. Straight debt (face value ${tn(d.F, 4)}) has ${tn(d.V[2], 2)} < ${tn(d.F, 4)} and defaults. The convertible's principal ${tn(d.K, 2)} is at most ${tn(d.V[2], 2)}, so it is always repaid and never defaults. Bankruptcy costs would lower the price only with straight debt.`, 'bk');
  const sol = p_(`Bondholders convert where x/(${d.n} + x) of the firm is worth more than ${f2(d.K)}: here in the ${convWhere(d)} scenario${d.conv.filter(Boolean).length > 1 ? 's' : ''}. With q = x/(${d.n} + x), fair pricing requires ${d.V.map((v, i) => d.conv[i] ? `${f2(d.probs[i])} × q × ${f2(v)}` : `${f2(d.probs[i])} × ${f2(Math.min(d.K, v))}`).join(' + ')} = ${f2(d.I)}, so q = ${fmtNum(d.q, 4)} and x = q·${d.n}/(1 − q) = ${f2(d.x)}m shares.`) +
    p_(`A ${c.s}100 bond costs ${f2(d.I)}/${f2(d.K)} × 100 = ${c.one(d.I / d.K * 100)} and converts into ${f2(d.x)}m / ${f2(d.K / 100)}m bonds = ${f2(d.x / (d.K / 100))} shares. Payoffs per share: ${pay.map(x => c.one(x, 3)).join(' / ')}; expected ${c.one(price, 3)}, the same as with straight debt because both are fairly priced and markets are perfect.`) +
    p_(`The straight debt defaults in the bad scenario (${f2(d.V[2])} < ${f2(d.F)}), the convertible never does (${f2(d.K)} ≤ ${f2(d.V[2])}). Bankruptcy costs would lower the price only with straight debt.`);
  return { ...withCalc(Q('L2.convertible', 2, html, parts), k.steps), solution: sol };
}

// =====================================================================
// LECTURE 3 — Financing choices: incentives and information
// =====================================================================

export function effortDraw() {
  for (;;) {
    const c = cur(), three = chance(0.6);
    let V: number[], ph: number[], pl: number[], I: number;
    if (three) {
      I = rstep(50, 150, 10);
      V = [roundTo(I * rstep(1.15, 1.5, 0.05), 5), roundTo(I * rstep(0.5, 0.85, 0.05), 5), 0];
      const a = rstep(0.5, 0.8, 0.05), m = +(1 - a).toFixed(2), z = rstep(0.05, 0.2, 0.05);
      ph = [a, m, 0]; pl = [+(a - z).toFixed(2), m, z];
    } else {
      I = rstep(40, 100, 5);
      V = [roundTo(I * rstep(2, 3.2, 0.1), 1), roundTo(I * rstep(0.3, 0.6, 0.05), 1)];
      const a = pick([0.75, 0.7, 0.8, 0.6]), b = pick([0.25, 0.3, 0.4]);
      ph = [a, +(1 - a).toFixed(2)]; pl = [b, +(1 - b).toFixed(2)];
    }
    const Eh = V.reduce((s, v, i) => s + ph[i] * v, 0), El = V.reduce((s, v, i) => s + pl[i] * v, 0);
    if (Eh <= I * 1.02 || El >= Eh) continue;
    const alpha = I / Eh, kE = (1 - alpha) * (Eh - El);
    const F = solveFace(V, ph, I);
    if (!(F > V[1] + 1 && F < V[0] - 1)) continue;
    const kD = V.reduce((s, v, i) => s + (ph[i] - pl[i]) * Math.max(0, v - F), 0);
    if (kD <= kE + 0.05) continue;
    return { c, three, I, V, ph, pl, Eh, El, alpha, kE, F, kD };
  }
}

export const effortText = (d: ReturnType<typeof effortDraw>) => {
  const { c } = d;
  const amt = (v: number) => v ? c.mil(v, 0) : 'nothing';
  const out = (p: number[]) => d.V.map((v, i) => p[i] ? `${amt(v)} with probability ${P(p[i], 0)}` : '').filter(Boolean).join(', ');
  return p_(`An entrepreneur has an idea for a start-up that requires an investment of ${c.mil(d.I, 0)} today. Later it will be worth ${d.V.map(amt).join(', ').replace(/, ([^,]*)$/, ' or $1')}, depending on the entrepreneur’s effort. With high effort: ${out(d.ph)}. With low effort: ${out(d.pl)}. Effort costs the entrepreneur the monetary equivalent κ. Investors can neither observe nor control effort. The discount rate is zero. ${inMillions(c)}`);
};

/** Moral hazard: the largest effort cost for which high effort is chosen, with own cash, outside equity and debt. */
export function L3_effort(): Question {
  const d = effortDraw(), { c } = d;
  const html = effortText(d) + p_('If the entrepreneur needs outside money, investors believe she will choose high effort.');
  const parts: Part[] = [
    N('With her own cash, up to which κ does the entrepreneur choose high effort?', d.Eh - d.El, c.m, { key: 'own' }),
    N('With outside equity: what fraction α of the firm must investors receive?', d.alpha * 100, 'pct', { key: 'alpha' }),
    N('… and up to which κ does she still choose high effort?', d.kE, c.m, { key: 'kE' }),
    N('With debt instead: what face value must she promise?', d.F, c.m, { key: 'F' }),
    N('… and up to which κ does she still choose high effort?', d.kD, c.m, { key: 'kD' }),
  ];
  const k = calc(), tms = (p: number[]) => d.V.map((v, i) => `${tn(p[i], 2)} \\times ${tn(v, 2)}`).join(' + ');
  k.s(`**Expected value with high effort:** $${tms(d.ph)} = ${tn(d.Eh, 4)}$ (${c.um}).`);
  k.s(`**Expected value with low effort:** $${tms(d.pl)} = ${tn(d.El, 4)}$ (${c.um}).`);
  k.r(`**Own cash:** she gets the whole gain from effort, so high effort is chosen if $\\kappa \\le ${tn(d.Eh, 4)} - ${tn(d.El, 4)} = ${tn(d.Eh - d.El, 4)}$ (${c.um}).`, 'own', d.Eh - d.El);
  k.r(`**Equity stake:** investors break even if $\\alpha \\times ${tn(d.Eh, 4)} = ${tn(d.I, 2)}$, so $\\alpha = \\frac{${tn(d.I, 2)}}{${tn(d.Eh, 4)}} = ${tn(d.alpha, 6)}$, i.e. $${tp(d.alpha, 2)}$.`, 'alpha', d.alpha * 100);
  k.r(`**Equity, maximum κ:** she keeps $1 - \\alpha$ of the gain from effort. $\\kappa \\le (1 - ${tn(d.alpha, 6)}) \\times ${tn(d.Eh - d.El, 4)} = ${tn(1 - d.alpha, 6)} \\times ${tn(d.Eh - d.El, 4)} = ${tn(d.kE, 4)}$ (${c.um}).`, 'kE', d.kE);
  k.r(`**Face value:** the debt is repaid in full where the project is worth at least $F$ and takes everything in the worse states. With high effort investors expect $${tn(d.ph[0], 2)} F + ${tn(d.ph[1], 2)} \\times ${tn(d.V[1], 2)} = ${tn(d.I, 2)}$, so $F =\\frac{${tn(d.I, 2)} - ${tn(d.ph[1] * d.V[1], 4)}}{${tn(d.ph[0], 2)}} = ${tn(d.F, 4)}$ (${c.um}).`, 'F', d.F);
  k.r(`**Debt, maximum κ:** she keeps everything above $F$, and only the best state exceeds it. $\\kappa \\le (${tn(d.ph[0], 2)} - ${tn(d.pl[0], 2)}) \\times (${tn(d.V[0], 2)} - ${tn(d.F, 4)}) = ${tn(d.ph[0] - d.pl[0], 2)} \\times ${tn(d.V[0] - d.F, 4)} = ${tn(d.kD, 4)}$ (${c.um}).`, 'kD', d.kD);
  const sol = p_(`Expected values: ${c.mil(d.Eh)} with high effort and ${c.mil(d.El)} with low effort. With her own money she gains the whole difference, so κ ≤ ${f2(d.Eh - d.El)}.`) +
    p_(`Equity: investors break even if α × ${f2(d.Eh)} = ${f2(d.I)}, so α = ${fmtNum(d.alpha, 4)}. She keeps 1 − α of the gain from effort: κ ≤ ${fmtNum(1 - d.alpha, 4)} × ${f2(d.Eh - d.El)} = ${f2(d.kE)}.`) +
    p_(`Debt: E<sub>high</sub>[min(F, V)] = ${f2(d.I)} gives F = ${c.mil(d.F)}. She keeps everything above F: κ ≤ Σ(p<sub>high</sub> − p<sub>low</sub>) × max(V − F, 0) = ${f2(d.kD)}. Debt leaves her the full upside, so it sustains high effort for higher effort costs than equity.`);
  return { ...withCalc(Q('L3.effort', 3, html, parts), k.steps), solution: sol };
}

export function lemonsDraw() {
  for (;;) {
    const c = cur(), I = rstep(40, 100, 5), H = roundTo(I * rstep(1.3, 1.8, 0.05), 1), L = roundTo(I * rstep(0.4, 0.8, 0.05), 1);
    const pg = pick([0.7, 0.75, 0.8, 0.85]), pb = pick([0.3, 0.4, 0.5]), q = pick([0.5, 0.5, 0.4, 0.6]);
    const Eg = pg * H + (1 - pg) * L, Eb = pb * H + (1 - pb) * L, avg = q * Eg + (1 - q) * Eb;
    if (Eb < I - 1e-9 || avg <= I) continue;
    const alpha = I / avg, pbar = q * pg + (1 - q) * pb, F = (I - (1 - pbar) * L) / pbar;
    if (!(F > L + 1 && F < H - 1)) continue;
    const ue = alpha * Eg - I, ud = pg * F + (1 - pg) * L - I;
    if (ud >= ue - 0.05) continue;
    return { c, I, H, L, pg, pb, q, Eg, Eb, alpha, F, ue, ud, keepE: (1 - alpha) * Eg, keepD: pg * (H - F) };
  }
}

export const lemonsText = (d: ReturnType<typeof lemonsDraw>) => p_(`Entrepreneurs need ${d.c.mil(d.I, 0)} for a project worth ${d.c.mil(d.H, 0)} if it succeeds and ${d.c.mil(d.L, 0)} if it fails. A good type succeeds with probability ${P(d.pg, 0)}, a bad type with ${P(d.pb, 0)}. ${d.q === 0.5 ? 'Half of the entrepreneurs are good types' : `${P(d.q, 0)} of the entrepreneurs are good types`}; each knows her type, investors do not. The discount rate is zero. ${inMillions(d.c)}`);

/** Adverse selection: pooled prices of equity and debt, the underpricing good types suffer, and their preference. */
export function L3_lemons(): Question {
  const d = lemonsDraw(), { c } = d;
  const parts: Part[] = [
    N('If every type issues equity, what fraction of the firm must new investors receive?', d.alpha * 100, 'pct', { key: 'alpha' }),
    N('If every type issues debt, what face value must be promised?', d.F, c.m, { key: 'F' }),
    N('By how much is a good type’s equity underpriced?', d.ue, c.m, { key: 'ue' }),
    N('By how much is a good type’s debt underpriced?', d.ud, c.m, { key: 'ud' }),
    N('What is the good type’s stake worth when she issues debt?', d.keepD, c.m, { key: 'keepD' }),
    C('Which security does a good type prefer?', ['Debt', 'Equity', 'She is indifferent'], 0, 'pref'),
  ];
  const k = calc(), pbar = d.q * d.pg + (1 - d.q) * d.pb, avg = d.q * d.Eg + (1 - d.q) * d.Eb;
  k.s(`**Expected values:** good type $${tn(d.pg, 2)} \\times ${tn(d.H, 2)} + ${tn(1 - d.pg, 2)} \\times ${tn(d.L, 2)} = ${tn(d.Eg, 4)}$, bad type $${tn(d.pb, 2)} \\times ${tn(d.H, 2)} + ${tn(1 - d.pb, 2)} \\times ${tn(d.L, 2)} = ${tn(d.Eb, 4)}$ (${c.um}).`);
  k.s(`**Pooled value:** investors cannot tell the types apart, so they use the average. $${tn(d.q, 2)} \\times ${tn(d.Eg, 4)} + ${tn(1 - d.q, 2)} \\times ${tn(d.Eb, 4)} = ${tn(avg, 4)}$ (${c.um}).`);
  k.r(`**Equity stake:** $\\alpha \\times ${tn(avg, 4)} = ${tn(d.I, 2)}$, so $\\alpha = \\frac{${tn(d.I, 2)}}{${tn(avg, 4)}} = ${tn(d.alpha, 6)}$, i.e. $${tp(d.alpha, 2)}$.`, 'alpha', d.alpha * 100);
  k.s(`**Average success probability:** $${tn(d.q, 2)} \\times ${tn(d.pg, 2)} + ${tn(1 - d.q, 2)} \\times ${tn(d.pb, 2)} = ${tn(pbar, 4)}$.`);
  k.r(`**Face value:** debt pays $F$ on success and the whole low value on failure. $${tn(pbar, 4)} F + ${tn(1 - pbar, 4)} \\times ${tn(d.L, 2)} = ${tn(d.I, 2)}$, so $F = \\frac{${tn(d.I, 2)} - ${tn((1 - pbar) * d.L, 4)}}{${tn(pbar, 4)}} = ${tn(d.F, 4)}$ (${c.um}).`, 'F', d.F);
  k.r(`**Equity underpricing for a good type:** the stake sold is worth $${tn(d.alpha, 6)} \\times ${tn(d.Eg, 4)} = ${tn(d.alpha * d.Eg, 4)}$ but brings in only ${tn(d.I, 2)}. Underpricing $${tn(d.alpha * d.Eg, 4)} - ${tn(d.I, 2)} = ${tn(d.ue, 4)}$ (${c.um}).`, 'ue', d.ue);
  k.r(`**Debt underpricing for a good type:** the bonds are worth $${tn(d.pg, 2)} \\times ${tn(d.F, 4)} + ${tn(1 - d.pg, 2)} \\times ${tn(d.L, 2)} = ${tn(d.ud + d.I, 4)}$ but bring in ${tn(d.I, 2)}. Underpricing $${tn(d.ud + d.I, 4)} - ${tn(d.I, 2)} = ${tn(d.ud, 4)}$ (${c.um}).`, 'ud', d.ud);
  k.r(`**Stake with debt:** she keeps the project value above $F$ if it succeeds. $${tn(d.pg, 2)} \\times (${tn(d.H, 2)} - ${tn(d.F, 4)}) = ${tn(d.pg, 2)} \\times ${tn(d.H - d.F, 4)} = ${tn(d.keepD, 4)}$ (${c.um}).`, 'keepD', d.keepD);
  k.r(`**Preference:** debt is underpriced by ${tn(d.ud, 4)}, equity by ${tn(d.ue, 4)}. Debt is less underpriced, so a good type prefers debt.`, 'pref');
  const sol = p_(`Expected values: good ${f2(d.Eg)}, bad ${f2(d.Eb)}; pooled ${f2(d.q * d.Eg + (1 - d.q) * d.Eb)}. Equity: α × pooled value = ${f2(d.I)}, α = ${fmtNum(d.alpha, 4)}. Debt: the average success probability is ${fmtNum(d.q * d.pg + (1 - d.q) * d.pb, 3)}, so F = (${f2(d.I)} − ${fmtNum(1 - d.q * d.pg - (1 - d.q) * d.pb, 3)} × ${f2(d.L)}) / ${fmtNum(d.q * d.pg + (1 - d.q) * d.pb, 3)} = ${c.mil(d.F)}.`) +
    p_(`For a good type, the equity sold is worth ${fmtNum(d.alpha, 4)} × ${f2(d.Eg)} = ${f2(d.alpha * d.Eg)}, ${c.mil(d.ue)} more than she receives; the debt is worth ${f2(d.pg)} × ${f2(d.F)} + ${f2(1 - d.pg)} × ${f2(d.L)} = ${f2(d.ud + d.I)}, only ${c.mil(d.ud)} more. She keeps ${c.mil(d.keepD)} with debt and ${c.mil(d.keepE)} with equity. Debt is less information-sensitive, so good types prefer it; bad types imitate them (pooling on debt), the pecking order.`);
  return { ...withCalc(Q('L3.lemons', 3, lemonsText(d), parts), k.steps), solution: sol };
}

// =====================================================================
// LECTURE 4 — Capital budgeting
// =====================================================================

const pv = (cfs: number[], r: number) => cfs.reduce((s, x, t) => s + x / (1 + r) ** t, 0);

export function npvDraw() {
  const c = cur(), T = rint(2, 4), r = rstep(0.06, 0.14, 0.01), I = rstep(1000, 5000, 100);
  const cf = Array.from({ length: T }, () => roundTo(I * rstep(0.25, 0.6, 0.05), 10));
  const study = roundTo(I * rstep(0.05, 0.2, 0.05), 10), machine = roundTo(I * rstep(0.1, 0.3, 0.05), 10);
  const cann = roundTo(cf[0] * rstep(0.05, 0.2, 0.05), 10), hq = roundTo(cf[0] * rstep(0.05, 0.15, 0.05), 10);
  const flows = [-I - machine, ...cf.map(x => x - cann)];
  const html = p_(`A firm considers a project that requires equipment costing ${c.one(I, 0)} today and is expected to bring cash flows of ${cf.map(x => c.one(x, 0)).join(', ')} in years 1 to ${T}. The discount rate is ${pp(r, 0)}. Further facts:`) +
    '<ul><li>' + [
      `A feasibility study for the project, completed last month, cost ${c.one(study, 0)}.`,
      `The project uses a currently unused machine the firm could sell today for ${c.one(machine, 0)}.`,
      `The new product will reduce the cash flows of an existing product by ${c.one(cann, 0)} a year.`,
      `Headquarters allocates ${c.one(hq, 0)} a year of its electricity costs to the project; total HQ costs do not change.`,
    ].join('</li><li>') + '</li></ul>';
  return { c, T, r, I, cf, study, machine, cann, hq, flows, html, npv: pv(flows, r), wrong: pv([-I - study, ...cf.map(x => x - hq)], r), pv };
}

export const npvSolution = (d: ReturnType<typeof npvDraw>) => p_(`Only cash flows that differ with and without the project count. The study is sunk and the allocated HQ costs do not change total costs: both are irrelevant. The machine’s resale value is an opportunity cost at t = 0 and the lost sales of the existing product are a negative externality every year.`) +
  p_(`Cash flows: ${d.flows.map(x => d.c.one(x, 0)).join(', ')}. NPV at ${pp(d.r, 0)} = ${d.c.one(d.npv)}. (Including the sunk study and the HQ allocation instead would give ${d.c.one(d.wrong)}.)`);

/** Steps of the incremental NPV; the NPV step has the key `key`. */
export function npvSteps(k: ReturnType<typeof calc>, d: ReturnType<typeof npvDraw>, key = 'npv') {
  const { c } = d;
  k.r(`**Cash flow at t = 0:** the equipment and the opportunity cost of the unused machine (what it could be sold for) count; the feasibility study is sunk. $-${tn(d.I, 0)} - ${tn(d.machine, 0)} = ${tn(d.flows[0], 0)}$ (${c.u1}).`, 'cf0', d.flows[0]);
  k.r(`**Cash flow in year 1:** the project's cash flow minus the lost cash flow of the existing product; the allocated HQ cost does not change total costs and is left out. $${tn(d.cf[0], 0)} - ${tn(d.cann, 0)} = ${tn(d.flows[1], 0)}$ (${c.u1}).`, 'cf1', d.flows[1]);
  if (d.T > 1) k.s(`**Later years:** ${d.cf.slice(1).map((x, i) => `year ${i + 2}: $${tn(x, 0)} - ${tn(d.cann, 0)} = ${tn(d.flows[i + 2], 0)}$`).join('; ')} (${c.u1}).`);
  k.r(`**NPV at ${tn(d.r * 100, 0)}%:** $${d.flows.map((x, t) => t === 0 ? tn(x, 0) : `\\frac{${tn(x, 0)}}{${tn(1 + d.r, 2)}^{${t}}}`).join(' + ')}$. The discounted flows add up to $${d.flows.map((x, t) => tn(x / (1 + d.r) ** t, 4)).join(' + ')} = ${tn(d.npv, 4)}$ (${c.u1}).`, key, d.npv);
  k.r(`**Decision:** the NPV is ${tn(d.npv, 2)}, which is ${d.npv > 0 ? 'positive, so the firm should undertake the project' : 'not positive, so the firm should not undertake the project'}.`, 'dec');
}

/** NPV with only incremental cash flows: sunk and allocated costs out, opportunity costs and cannibalisation in. */
export function L4_npv(): Question {
  const d = npvDraw(), { c } = d;
  const parts: Part[] = [
    N('What is the incremental cash flow at t = 0?', d.flows[0], c.u, { key: 'cf0' }),
    N('What is the incremental cash flow in year 1?', d.flows[1], c.u, { key: 'cf1' }),
    N('What is the NPV of the project?', d.npv, c.u, { abs: 1, key: 'npv' }),
    C('Should the firm undertake the project?', ['Yes', 'No'], d.npv > 0 ? 0 : 1, 'dec'),
  ];
  const k = calc();
  npvSteps(k, d);
  return { ...withCalc(Q('L4.npv', 4, d.html, parts), k.steps), solution: npvSolution(d) };
}

export function fsDraw() {
  for (;;) {
    const k = 1000, rnd = (x: number) => roundTo(x, 500);
    const rev = rnd(rstep(200, 600, 10) * k), cogs = rnd(rev * rstep(0.6, 0.72, 0.01)), opex = rnd(rev * rstep(0.2, 0.28, 0.01));
    const ebitda = rev - cogs - opex, dep = rnd(rstep(1, 5, 0.5) * k), ebit = ebitda - dep;
    const int = rnd(rstep(0.5, 2, 0.5) * k), tax = pick([0.2, 0.25, 0.3]), ti = ebit - int;
    if (ebit <= 2000 || ti <= 0) continue;
    const taxes = roundTo(ti * tax, 50), ni = ti - taxes;
    if (Math.abs(taxes / ti - tax) > 1e-9) continue;
    const div = rnd(ni * rstep(0.2, 0.6, 0.05));
    const s = rev / 370000;
    const b25 = { cash: rnd(3500 * s), inv: rnd(27500 * s), ar: rnd(27000 * s), ap: rnd(30000 * s), std: rnd(1500 * s), loans: rnd(5000 * s), bld: rnd(16000 * s), comp: rnd(5500 * s), pic: rnd(30000 * s) };
    const capex = rnd(dep + rstep(0, 6, 0.5) * k);
    const bld26 = b25.bld + rnd(capex * 0.6) - rnd(dep * 0.6), comp26 = b25.comp + (capex - rnd(capex * 0.6)) - (dep - rnd(dep * 0.6));
    const b26 = { inv: rnd(b25.inv * rstep(0.9, 1.15, 0.01)), ar: rnd(b25.ar * rstep(0.85, 1.15, 0.01)), ap: rnd(b25.ap * rstep(0.8, 1.1, 0.01)), std: rnd(b25.std * rstep(0.8, 1.5, 0.1)), loans: rnd(b25.loans * rstep(0.8, 2, 0.1)), bld: bld26, comp: comp26 };
    const nca25 = b25.bld + b25.comp, nca26 = bld26 + comp26;
    const tot25 = b25.cash + b25.inv + b25.ar + nca25;
    const re25fix = tot25 - (b25.ap + b25.std + b25.loans + b25.pic);
    if (re25fix <= 0) continue;
    const re26 = re25fix + ni - div;
    const tot26 = b26.ap + b26.std + b26.loans + b25.pic + re26;
    const cash26 = tot26 - (b26.inv + b26.ar + nca26);
    if (cash26 <= 500 || bld26 <= 0 || comp26 <= 0) continue;
    const nwc25 = b25.cash + b25.inv + b25.ar - b25.ap, nwc26 = cash26 + b26.inv + b26.ar - b26.ap;
    const fcf = ebitda - tax * ebit - capex - (nwc26 - nwc25);
    return { rev, cogs, opex, ebitda, dep, ebit, int, ti, taxes, ni, div, tax, capex, b25: { ...b25, re: re25fix, nca: nca25, tot: tot25 }, b26: { ...b26, cash: cash26, re: re26, nca: nca26, tot: tot26 }, nwc25, nwc26, fcf };
  }
}

export function fsTables(d: ReturnType<typeof fsDraw>): string {
  const e = (x: number) => fmtNum(x, 0);
  const a = d.b25, b = d.b26;
  return table(['Balance sheet (€)', '2025', '2026'], [
    ['Cash and cash equivalents', e(a.cash), e(b.cash)], ['Inventory', e(a.inv), e(b.inv)], ['Accounts receivable', e(a.ar), e(b.ar)],
    ['Buildings', e(a.bld), e(b.bld)], ['Computer equipment', e(a.comp), e(b.comp)], ['<b>Total assets</b>', e(a.tot), e(b.tot)],
    ['Accounts payable', e(a.ap), e(b.ap)], ['Short-term debt', e(a.std), e(b.std)], ['Loans', e(a.loans), e(b.loans)],
    ['Paid-in capital', e(a.pic), e(a.pic)], ['Retained earnings', e(a.re), e(b.re)], ['<b>Total liabilities and equity</b>', e(a.tot), e(b.tot)],
  ]) + table(['Income statement 2026 (€)', ''], [
    ['Revenue', e(d.rev)], ['Cost of goods sold', e(d.cogs)], ['Other operating expenses', e(d.opex)], ['EBITDA', e(d.ebitda)], ['Depreciation', e(d.dep)],
    ['EBIT', e(d.ebit)], ['Interest expense', e(d.int)], ['Taxable income', e(d.ti)], ['Taxes', e(d.taxes)], ['Net income', e(d.ni)],
  ]);
}

/** Free cash flow from a balance sheet and an income statement. */
export function L4_fcf(): Question {
  const d = fsDraw();
  const html = p_(`Consider the financial statements of ${co()}. In 2026 the company pays ${fmtNum(d.capex, 0)} € for new buildings and computers and ${fmtNum(d.div, 0)} € in dividends. Treat all cash as operating cash. Amounts in €.`) + fsTables(d);
  const parts: Part[] = [
    N('What is the net working capital at the end of 2025?', d.nwc25, 'eur', { key: 'nwc25' }),
    N('What is the change in net working capital in 2026?', d.nwc26 - d.nwc25, 'eur', { key: 'dnwc' }),
    N('What is the tax rate?', d.tax * 100, 'pct', { key: 'tax' }),
    N('What are the unlevered taxes (τ × EBIT)?', d.tax * d.ebit, 'eur', { key: 'utax' }),
    N('What is the free cash flow for 2026?', d.fcf, 'eur', { abs: 1, key: 'fcf' }),
  ];
  const k = calc(), e = (x: number) => tn(x, 0), dn = d.nwc26 - d.nwc25;
  k.r(`**NWC 2025:** cash + inventory + receivables − payables. $${e(d.b25.cash)} + ${e(d.b25.inv)} + ${e(d.b25.ar)} - ${e(d.b25.ap)} = ${e(d.nwc25)}$ (€). All cash is treated as operating cash.`, 'nwc25', d.nwc25);
  k.s(`**NWC 2026:** $${e(d.b26.cash)} + ${e(d.b26.inv)} + ${e(d.b26.ar)} - ${e(d.b26.ap)} = ${e(d.nwc26)}$ (€).`);
  k.r(`**Change in NWC:** $${e(d.nwc26)} - ${e(d.nwc25)} = ${tn(dn, 0)}$ (€).`, 'dnwc', dn);
  k.r(`**Tax rate:** taxes over taxable income. $\\frac{${e(d.taxes)}}{${e(d.ti)}} = ${tn(d.tax, 4)}$, i.e. $${tp(d.tax, 2)}$.`, 'tax', d.tax * 100);
  k.r(`**Unlevered taxes:** the tax rate applied to EBIT (interest is a financing flow and is left out). $${tn(d.tax, 4)} \\times ${e(d.ebit)} = ${tn(d.tax * d.ebit, 2)}$ (€).`, 'utax', d.tax * d.ebit);
  k.s(`**CapEx:** the question gives ${e(d.capex)} € for new buildings and computers.`);
  k.r(`**Free cash flow:** $\\text{EBITDA} - \\tau \\times \\text{EBIT} - \\text{CapEx} - \\Delta\\text{NWC} = ${e(d.ebitda)} - ${tn(d.tax * d.ebit, 2)} - ${e(d.capex)} - ${tq(dn, 0)} = ${tn(d.fcf, 2)}$ (€). Dividends are a financing flow and do not enter.`, 'fcf', d.fcf);
  const sol = p_(`NWC = cash + inventory + receivables − payables: ${fmtNum(d.nwc25, 0)} in 2025 and ${fmtNum(d.nwc26, 0)} in 2026, ΔNWC = ${fmtNum(d.nwc26 - d.nwc25, 0)}. Tax rate ${fmtNum(d.taxes, 0)}/${fmtNum(d.ti, 0)} = ${P(d.tax, 0)}; unlevered taxes ${P(d.tax, 0)} × ${fmtNum(d.ebit, 0)} = ${fmtNum(d.tax * d.ebit, 0)} (interest is a financing flow and is left out).`) +
    p_(`CapEx = change in non-current assets + depreciation = ${fmtNum(d.b26.nca - d.b25.nca, 0)} + ${fmtNum(d.dep, 0)} = ${fmtNum(d.capex, 0)}. FCF = EBITDA − τ·EBIT − CapEx − ΔNWC = ${fmtNum(d.ebitda, 0)} − ${fmtNum(d.tax * d.ebit, 0)} − ${fmtNum(d.capex, 0)} − ${fmtNum(d.nwc26 - d.nwc25, 0)} = ${fmtNum(d.fcf, 0)} €. Dividends are a financing flow and do not enter.`);
  return { ...withCalc(Q('L4.fcf', 4, html, parts), k.steps), solution: sol };
}

/** Last-year free cash flow with after-tax salvage and NWC recovery, or a continuation value as a growing perpetuity. */
export function L4_terminal(): Question {
  const c = cur(), tau = pick([0.2, 0.25, 0.3]), r = rstep(0.07, 0.12, 0.01);
  if (chance(0.5)) {
    const ebit = rstep(2, 10, 0.5), dep = rstep(1, 4, 0.5), sale = rstep(2, 8, 0.5), book = rstep(0, 6, 0.5), nwc = rstep(1, 5, 0.5), T = rint(3, 6);
    const salv = sale - tau * (sale - book), fcf = ebit * (1 - tau) + dep + salv + nwc;
    const html = p_(`In the last year (year ${T}) of a project, EBIT is ${c.mil(ebit)} and depreciation ${c.mil(dep)}. The equipment, with a book value of ${c.mil(book)}, is sold for ${c.mil(sale)}, and the ${c.mil(nwc)} of net working capital is fully recovered. The tax rate is ${P(tau, 0)}. ${inMillions(c)}`);
    const parts: Part[] = [
      N('What is the after-tax salvage value of the equipment?', salv, c.m, { key: 'salv' }),
      N(`What is the free cash flow in year ${T}?`, fcf, c.m, { key: 'fcf' }),
      N(`What is its present value at a discount rate of ${pp(r, 0)}?`, fcf / (1 + r) ** T, c.m, { key: 'pv' }),
    ];
    const k = calc();
    k.r(`**After-tax salvage:** only the gain over book value is taxed (a loss gives a tax credit). $${tn(sale, 2)} - ${tn(tau, 2)} \\times (${tn(sale, 2)} - ${tn(book, 2)}) = ${tn(sale, 2)} - ${tn(tau, 2)} \\times ${tq(sale - book, 2)} = ${tn(salv, 4)}$ (${c.um}).`, 'salv', salv);
    k.r(`**Free cash flow in year ${T}:** $\\text{EBIT} \\times (1 - \\tau) + \\text{depreciation} + \\text{salvage} + \\text{NWC recovered} = ${tn(ebit, 2)} \\times ${tn(1 - tau, 2)} + ${tn(dep, 2)} + ${tn(salv, 4)} + ${tn(nwc, 2)} = ${tn(ebit * (1 - tau), 4)} + ${tn(dep, 2)} + ${tn(salv, 4)} + ${tn(nwc, 2)} = ${tn(fcf, 4)}$ (${c.um}).`, 'fcf', fcf);
    k.r(`**Present value:** $\\frac{${tn(fcf, 4)}}{(1 + ${tn(r, 2)})^{${T}}} = \\frac{${tn(fcf, 4)}}{${tn((1 + r) ** T, 6)}} = ${tn(fcf / (1 + r) ** T, 4)}$ (${c.um}).`, 'pv', fcf / (1 + r) ** T);
    const sol = p_(`Gains over book value are taxed (losses give a tax credit): ${f2(sale)} − ${P(tau, 0)} × (${f2(sale)} − ${f2(book)}) = ${f2(salv)}. FCF = EBIT(1 − τ) + depreciation + after-tax salvage + NWC recovered = ${f2(ebit * (1 - tau))} + ${f2(dep)} + ${f2(salv)} + ${f2(nwc)} = ${c.mil(fcf)}. PV = ${f2(fcf)} / ${f2(1 + r)}<sup>${T}</sup> = ${c.mil(fcf / (1 + r) ** T)}.`);
    return { ...withCalc(Q('L4.terminal', 4, html, parts), k.steps), solution: sol };
  }
  const T = rint(3, 5), g = rstep(0.01, 0.04, 0.005), fcfT = rstep(5, 30, 0.5), tv = fcfT * (1 + g) / (r - g);
  const html = p_(`A project’s free cash flow in year ${T}, the last year of the explicit forecast, is ${c.mil(fcfT)}. Afterwards it is expected to grow at ${pp(g, 1)} a year forever. The discount rate is ${pp(r, 0)}. ${inMillions(c)}`);
  const parts: Part[] = [
    N(`What is the continuation (terminal) value at the end of year ${T}?`, tv, c.m, { key: 'tv' }),
    N('What is its present value today?', tv / (1 + r) ** T, c.m, { key: 'pv' }),
  ];
  const k = calc();
  k.r(`**Continuation value:** the cash flow of year ${T + 1} is $${tn(fcfT, 2)} \\times (1 + ${tn(g, 3)}) = ${tn(fcfT * (1 + g), 4)}$, and $TV_{${T}} = \\frac{CF_{${T + 1}}}{r - g} = \\frac{${tn(fcfT * (1 + g), 4)}}{${tn(r, 2)} - ${tn(g, 3)}} = \\frac{${tn(fcfT * (1 + g), 4)}}{${tn(r - g, 3)}} = ${tn(tv, 4)}$ (${c.um}).`, 'tv', tv);
  k.r(`**Present value:** the value sits at the end of year ${T}. $\\frac{${tn(tv, 4)}}{(1 + ${tn(r, 2)})^{${T}}} = \\frac{${tn(tv, 4)}}{${tn((1 + r) ** T, 6)}} = ${tn(tv / (1 + r) ** T, 4)}$ (${c.um}).`, 'pv', tv / (1 + r) ** T);
  const sol = p_(`TV<sub>${T}</sub> = FCF<sub>${T + 1}</sub>/(r − g) = ${f2(fcfT)} × ${fmtNum(1 + g, 3)} / (${pp(r, 0)} − ${pp(g, 1)}) = ${c.mil(tv)}. It is a cash flow at year ${T}: PV = ${f2(tv)} / ${f2(1 + r)}<sup>${T}</sup> = ${c.mil(tv / (1 + r) ** T)}.`);
  return { ...withCalc(Q('L4.terminal', 4, html, parts), k.steps), solution: sol };
}

export function apvDraw() {
  const c = cur(), T = rint(4, 6), C0 = rstep(8, 20, 1), rU = rstep(0.08, 0.14, 0.01), rD = rstep(0.04, 0.08, 0.005), tau = pick([0.25, 0.3, 0.3]);
  const m = rint(2, T - 1), inst = rstep(5, 15, 1), D0 = inst * m, I = D0;
  const debt = Array.from({ length: m + 1 }, (_, t) => D0 - inst * t);
  const dts = debt.slice(0, m).map(Dt => tau * rD * Dt);
  const pvDts = dts.reduce((s, x, t) => s + x / (1 + rD) ** (t + 1), 0);
  const npvU = -I + Array.from({ length: T }, (_, t) => C0 / (1 + rU) ** (t + 1)).reduce((a, b) => a + b, 0);
  return { c, T, C0, rU, rD, tau, m, inst, D0, I, dts, pvDts, npvU, apv: npvU + pvDts };
}

/** APV with a predetermined debt schedule: unlevered NPV plus the PV of the interest tax shields at r_D. */
export function L4_apv(): Question {
  const d = apvDraw(), { c } = d;
  const html = p_(`A firm considers a project that generates free cash flows of ${c.mil(d.C0, 0)} a year for ${d.T} years. The capital expenditure of ${c.mil(d.I, 0)} is financed with a loan of the same amount, repaid in ${d.m} equal instalments of ${c.mil(d.inst, 0)} at the end of years 1 to ${d.m}. The new debt does not otherwise change the firm’s capital structure and lenders require ${pp(d.rD, 1)}. The project’s cost of capital is ${pp(d.rU, 0)} and the tax rate ${P(d.tau, 0)}. ${inMillions(c)}`);
  const parts: Part[] = [
    N('What is the value of the project if it were all-equity financed (the PV of its free cash flows)?', d.npvU + d.I, c.m, { key: 'VU' }),
    N('What is the NPV of the project if it were all-equity financed?', d.npvU, c.m, { key: 'npvU' }),
    N('What is the interest tax shield in year 1?', d.dts[0], c.m, { key: 'ts1' }),
    N('What is the present value of all interest tax shields?', d.pvDts, c.m, { key: 'pvDts' }),
    N('What is the APV (NPV including the financing side effect)?', d.apv, c.m, { key: 'apv' }),
  ];
  const k = calc(), pvf = Array.from({ length: d.T }, (_, t) => d.C0 / (1 + d.rU) ** (t + 1)), sumPv = pvf.reduce((a, b) => a + b, 0);
  pvf.forEach((x, t) => k.s(`**Year ${t + 1}:** $\\frac{${tn(d.C0, 2)}}{(1 + ${tn(d.rU, 2)})^{${t + 1}}} = \\frac{${tn(d.C0, 2)}}{${tn((1 + d.rU) ** (t + 1), 6)}} = ${tn(x, 4)}$.`));
  k.r(`**All-equity value:** the free cash flows discounted at the cost of capital ${tn(d.rU, 2)} (values above, ${c.um}). $V^U = ${pvf.map(x => tn(x, 4)).join(' + ')} = ${tn(sumPv, 4)}$.`, 'VU', sumPv);
  k.r(`**All-equity NPV:** $V^U - I_0 = ${tn(sumPv, 4)} - ${tn(d.I, 2)} = ${tn(d.npvU, 4)}$ (${c.um}).`, 'npvU', d.npvU);
  d.dts.forEach((x, t) => {
    const Dt = d.D0 - d.inst * t, txt = `**Tax shield in year ${t + 1}:** debt outstanding at the start of the year is ${tn(Dt, 2)}. $\\tau \\times r_D \\times D = ${tn(d.tau, 2)} \\times ${tn(d.rD, 3)} \\times ${tn(Dt, 2)} = ${tn(x, 4)}$ (${c.um}).`;
    if (t === 0) k.r(txt, 'ts1', x); else k.s(txt);
  });
  k.r(`**PV of the tax shields:** they are as certain as the debt, so they are discounted at $r_D = ${tn(d.rD, 3)}$. $${d.dts.map((x, t) => `\\frac{${tn(x, 4)}}{${tn((1 + d.rD) ** (t + 1), 6)}}`).join(' + ')} = ${d.dts.map((x, t) => tn(x / (1 + d.rD) ** (t + 1), 4)).join(' + ')} = ${tn(d.pvDts, 4)}$ (${c.um}).`, 'pvDts', d.pvDts);
  k.r(`**APV:** $${tq(d.npvU, 4)} + ${tn(d.pvDts, 4)} = ${tn(d.apv, 4)}$ (${c.um}).`, 'apv', d.apv);
  const sol = p_(`Unlevered: V<sup>U</sup> = ${f2(d.C0)} × annuity factor (${pp(d.rU, 0)}, ${d.T} years) = ${c.mil(sumPv)}, NPV = ${f2(sumPv)} − ${f2(d.I)} = ${c.mil(d.npvU)}.`) +
    p_(`Debt outstanding at the start of each year: ${Array.from({ length: d.m }, (_, t) => f2(d.D0 - d.inst * t)).join(', ')}. Tax shields τ·r<sub>D</sub>·D<sub>t−1</sub>: ${d.dts.map(x => fmtNum(x, 3)).join(', ')}. The schedule is fixed, so they are as risky as the debt and are discounted at r<sub>D</sub>: PV = ${c.mil(d.pvDts, 3)}. APV = ${f2(d.npvU)} + ${fmtNum(d.pvDts, 3)} = ${c.mil(d.apv)}.`);
  return { ...withCalc(Q('L4.apv', 4, html, parts), k.steps), solution: sol };
}

export function waccDraw() {
  for (;;) {
    const c = cur(), name = co(['Airlines', 'Logistics', 'Energy', 'Retail']);
    const rU = rstep(0.08, 0.15, 0.005), dv = pick([0.2, 0.25, 0.3, 0.4, 0.5]), rD = rstep(0.04, rU - 0.02, 0.005), tau = pick([0.25, 0.3]);
    const rE = rU + dv / (1 - dv) * (rU - rD), wacc = (1 - dv) * rE + dv * rD * (1 - tau);
    const g = chance(0.3) ? rstep(0.01, 0.03, 0.005) : 0, fcf = rstep(5, 50, 0.1);
    if (wacc - g < 0.03) continue;
    const VL = fcf / (wacc - g), VU = fcf / (rU - g);
    return { c, name, rU, dv, rD, tau, rE, wacc, g, fcf, VL, VU };
  }
}

/** Steps for the cost of equity, the WACC and the levered value; `sc` is 100 for answers in percent. */
export function waccSteps(k: ReturnType<typeof calc>, d: ReturnType<typeof waccDraw>, sc = 100, kw = 'wacc', kv = 'VL') {
  const { c } = d, de = d.dv / (1 - d.dv), gt = d.g ? ` - ${tn(d.g, 3)}` : '';
  k.s(`**Debt-to-equity:** $\\frac{D}{E} = \\frac{D/V}{1 - D/V} = \\frac{${tn(d.dv, 2)}}{${tn(1 - d.dv, 2)}} = ${tn(de, 6)}$.`);
  k.r(`**Cost of equity:** $r_E = r_U + \\frac{D}{E}(r_U - r_D) = ${tn(d.rU, 3)} + ${tn(de, 6)} \\times (${tn(d.rU, 3)} - ${tn(d.rD, 3)}) = ${tn(d.rU, 3)} + ${tn(de, 6)} \\times ${tn(d.rU - d.rD, 3)} = ${dp(d.rE)}$.`, 'rE', d.rE * sc);
  k.r(`**WACC:** $\\frac{E}{V} r_E + \\frac{D}{V} r_D (1 - \\tau) = ${tn(1 - d.dv, 2)} \\times ${tn(d.rE, 6)} + ${tn(d.dv, 2)} \\times ${tn(d.rD, 3)} \\times (1 - ${tn(d.tau, 2)}) = ${tn((1 - d.dv) * d.rE, 6)} + ${tn(d.dv * d.rD * (1 - d.tau), 6)} = ${dp(d.wacc)}$.`, kw, d.wacc * sc);
  k.r(`**Levered value:** $V^L = \\frac{FCF}{\\text{WACC}${d.g ? ' - g' : ''}} = \\frac{${tn(d.fcf, 1)}}{${tn(d.wacc, 6)}${gt}} = \\frac{${tn(d.fcf, 1)}}{${tn(d.wacc - d.g, 6)}} = ${tn(d.VL, 4)}$ (${c.um}).`, kv, d.VL);
}

/** WACC with a constant leverage ratio, value of a perpetuity, and the APV cross-check. */
export function L4_wacc(): Question {
  const d = waccDraw(), { c } = d;
  const html = p_(`${d.name} is an all-equity company with a cost of capital of ${pp(d.rU, 1)}. Management decides to lever up to a debt-to-value ratio of ${P(d.dv, 0)} by borrowing today and using the proceeds to repurchase shares, and to keep that ratio constant. At this leverage, debtholders expect ${pp(d.rD, 1)}. The tax rate is ${P(d.tau, 0)}. The company expects free cash flows of ${c.mil(d.fcf, 1)} next year${d.g ? `, growing at ${pp(d.g, 1)} a year forever` : ' and every year forever'}. ${inMillions(c)} ${NOTE_PCT}`);
  const parts: Part[] = [
    N('What is the cost of equity after the recapitalisation?', d.rE * 100, 'pct', { key: 'rE' }),
    N('What is the WACC?', d.wacc * 100, 'pct', { key: 'wacc' }),
    N('What is the value of the levered company?', d.VL, c.m, { key: 'VL' }),
    N('How much does management borrow (and use to repurchase shares)?', d.dv * d.VL, c.m, { key: 'D' }),
    N('What are the remaining shares worth after the repurchase?', (1 - d.dv) * d.VL, c.m, { key: 'E' }),
    N('What would the company be worth unlevered?', d.VU, c.m, { key: 'VU' }),
    N('What is the present value of the interest tax shields?', d.VL - d.VU, c.m, { key: 'pvts' }),
  ];
  const k = calc();
  waccSteps(k, d);
  const gt = d.g ? ` - ${tn(d.g, 3)}` : '', D = d.dv * d.VL, ts = d.tau * d.rD * d.dv, fac = ts / (d.rU - d.g);
  k.r(`**Debt raised:** the target ratio times the levered value. $D = \\frac{D}{V} \\times V^L = ${tn(d.dv, 2)} \\times ${tn(d.VL, 4)} = ${tn(D, 4)}$ (${c.um}). The cash is used to repurchase shares.`, 'D', D);
  k.r(`**Remaining equity:** $E = V^L - D = ${tn(d.VL, 4)} - ${tn(D, 4)} = ${tn(d.VL - D, 4)}$ (${c.um}).`, 'E', d.VL - D);
  k.r(`**Unlevered value:** discount at the all-equity cost of capital. $V^U = \\frac{${tn(d.fcf, 1)}}{${tn(d.rU, 3)}${gt}} = \\frac{${tn(d.fcf, 1)}}{${tn(d.rU - d.g, 3)}} = ${tn(d.VU, 4)}$ (${c.um}).`, 'VU', d.VU);
  k.s(`**Yearly tax shield:** with a constant ratio the debt is always $\\frac{D}{V} V^L$, so the shield is $\\tau \\, r_D \\, \\frac{D}{V} V^L = ${tn(d.tau, 2)} \\times ${tn(d.rD, 3)} \\times ${tn(d.dv, 2)} \\times V^L = ${tn(ts, 6)} \\, V^L$${d.g ? `, growing at ${tn(d.g, 3)} a year with the firm` : ''}.`);
  k.s(`**APV check:** the shields carry the risk of the free cash flows, so they are discounted at $r_U$. $PV(DTS) = \\frac{${tn(ts, 6)} \\, V^L}{${tn(d.rU, 3)}${gt}} = ${tn(fac, 6)} \\, V^L$, and $V^L = V^U + ${tn(fac, 6)} \\, V^L$ gives $V^L = \\frac{${tn(d.VU, 4)}}{1 - ${tn(fac, 6)}} = \\frac{${tn(d.VU, 4)}}{${tn(1 - fac, 6)}} = ${tn(d.VU / (1 - fac), 4)}$, the same as with the WACC.`);
  k.r(`**PV of the tax shields:** $${tn(fac, 6)} \\times ${tn(d.VL, 4)} = V^L - V^U = ${tn(d.VL, 4)} - ${tn(d.VU, 4)} = ${tn(d.VL - d.VU, 4)}$ (${c.um}).`, 'pvts', d.VL - d.VU);
  const sol = p_(`r<sub>E</sub> = r<sub>U</sub> + D/E (r<sub>U</sub> − r<sub>D</sub>) = ${pp(d.rU, 1)} + ${fmtNum(d.dv / (1 - d.dv), 3)} × (${pp(d.rU, 1)} − ${pp(d.rD, 1)}) = ${pp(d.rE)}. WACC = E/V·r<sub>E</sub> + D/V·r<sub>D</sub>(1 − τ) = ${pp(d.wacc)} (equivalently r<sub>U</sub> − D/V·τ·r<sub>D</sub>).`) +
    p_(`V<sup>L</sup> = ${f2(d.fcf)} / (${pp(d.wacc)}${d.g ? ` − ${pp(d.g, 1)}` : ''}) = ${c.mil(d.VL)}. Management borrows ${P(d.dv, 0)} × ${f2(d.VL)} = ${c.mil(D)} and repurchases shares; the remaining shares are worth ${c.mil(d.VL - D)}.`) +
    p_(`V<sup>U</sup> =${f2(d.fcf)} / (${pp(d.rU, 1)}${d.g ? ` − ${pp(d.g, 1)}` : ''}) = ${c.mil(d.VU)}. The difference, ${c.mil(d.VL - d.VU)}, is the PV of the tax shields; with a constant leverage ratio they carry the risk of the operations and are discounted at r<sub>U</sub>, so APV gives the same value.`);
  return { ...withCalc(Q('L4.wacc', 4, html, parts), k.steps), solution: sol };
}

export function betaDraw() {
  const rf = rstep(0.02, 0.05, 0.005), mrp = rstep(0.04, 0.07, 0.005), bE = rstep(0.8, 2, 0.05), de = pick([0.25, 0.4, 0.5, 0.6, 1]), bD = pick([0, 0, 0.1, 0.2]);
  const bU = (bE + de * bD) / (1 + de), de2 = pick([0.25, 0.5, 0.6, 0.8].filter(x => x !== de)), bE2 = bU + de2 * (bU - bD), tau = pick([0.25, 0.3]);
  const rU = rf + bU * mrp, rE2 = rf + bE2 * mrp, rD2 = rf + bD * mrp, w = de2 / (1 + de2), wacc = (1 - w) * rE2 + w * rD2 * (1 - tau);
  return { rf, mrp, bE, de, bD, bU, de2, bE2, rU, rE2, rD2, wacc, tau, twin: co() };
}

/** Twin-firm beta: unlever the comparable, relever at the project’s capital structure, CAPM costs and WACC. */
export function L4_beta(): Question {
  const d = betaDraw();
  const html = p_(`A firm wants to value a project in a new line of business. ${d.twin}, a pure player in that business, has an equity beta of ${f2(d.bE)} and a debt-to-equity ratio of ${f2(d.de)}; its debt beta is ${f2(d.bD)}. The project will be financed with a debt-to-equity ratio of ${f2(d.de2)} and debt with a beta of ${f2(d.bD)}. The risk-free rate is ${pp(d.rf, 1)}, the market risk premium ${pp(d.mrp, 1)} and the tax rate ${P(d.tau, 0)}. ${NOTE_PCT}`);
  const parts: Part[] = [
    N('What is the unlevered (asset) beta of the business?', d.bU, 'n', { key: 'bU' }),
    N('What is the project’s cost of capital if it were all-equity financed?', d.rU * 100, 'pct', { key: 'rU' }),
    N('What is the project’s equity beta at its own capital structure?', d.bE2, 'n', { key: 'bE2' }),
    N('What is the project’s cost of equity?', d.rE2 * 100, 'pct', { key: 'rE2' }),
    N('What is the project’s WACC?', d.wacc * 100, 'pct', { key: 'wacc' }),
  ];
  const k = calc(), wE = 1 / (1 + d.de2), wD = d.de2 / (1 + d.de2);
  k.r(`**Unlevered beta of the twin:** $\\beta_U = \\frac{\\beta_E + \\frac{D}{E}\\beta_D}{1 + \\frac{D}{E}} = \\frac{${tn(d.bE, 2)} + ${tn(d.de, 2)} \\times ${tn(d.bD, 2)}}{1 + ${tn(d.de, 2)}} = \\frac{${tn(d.bE + d.de * d.bD, 4)}}{${tn(1 + d.de, 2)}} = ${tn(d.bU, 4)}$.`, 'bU', d.bU);
  k.r(`**All-equity cost of capital (CAPM):** $r_U = r_f + \\beta_U \\times \\text{MRP} = ${tn(d.rf, 3)} + ${tn(d.bU, 4)} \\times ${tn(d.mrp, 3)} = ${tn(d.rf, 3)} + ${tn(d.bU * d.mrp, 6)} = ${dp(d.rU)}$.`, 'rU', d.rU * 100);
  k.r(`**Relevered equity beta:** $\\beta_E' = \\beta_U + \\frac{D'}{E'}(\\beta_U - \\beta_D) = ${tn(d.bU, 4)} + ${tn(d.de2, 2)} \\times (${tn(d.bU, 4)} - ${tn(d.bD, 2)}) = ${tn(d.bU, 4)} + ${tn(d.de2, 2)} \\times ${tn(d.bU - d.bD, 4)} = ${tn(d.bE2, 4)}$.`, 'bE2', d.bE2);
  k.r(`**Cost of equity:** $r_E' = ${tn(d.rf, 3)} + ${tn(d.bE2, 4)} \\times ${tn(d.mrp, 3)} = ${tn(d.rf, 3)} + ${tn(d.bE2 * d.mrp, 6)} = ${dp(d.rE2)}$.`, 'rE2', d.rE2 * 100);
  k.s(`**Cost of debt:** $r_D' = ${tn(d.rf, 3)} + ${tn(d.bD, 2)} \\times ${tn(d.mrp, 3)} = ${dp(d.rD2)}$.`);
  k.r(`**WACC:** the weights are $E/V = \\frac{1}{1 + ${tn(d.de2, 2)}} = ${tn(wE, 6)}$ and $D/V = \\frac{${tn(d.de2, 2)}}{1 + ${tn(d.de2, 2)}} = ${tn(wD, 6)}$. $${tn(wE, 6)} \\times ${tn(d.rE2, 6)} + ${tn(wD, 6)} \\times ${tn(d.rD2, 6)} \\times (1 - ${tn(d.tau, 2)}) = ${tn(wE * d.rE2, 6)} + ${tn(wD * d.rD2 * (1 - d.tau), 6)} = ${dp(d.wacc)}$.`, 'wacc', d.wacc * 100);
  const sol = p_(`β<sub>U</sub> = E/V·β<sub>E</sub> + D/V·β<sub>D</sub> = (${f2(d.bE)} + ${f2(d.de)} × ${f2(d.bD)}) / (1 + ${f2(d.de)}) = ${fmtNum(d.bU, 4)}; r<sub>U</sub> = ${pp(d.rf, 1)} + ${fmtNum(d.bU, 4)} × ${pp(d.mrp, 1)} = ${pp(d.rU)}. Use the twin’s business risk, not the firm’s own beta.`) +
    p_(`β<sub>E′</sub> = β<sub>U</sub> + D′/E′ (β<sub>U</sub> − β<sub>D′</sub>) = ${fmtNum(d.bE2, 4)}, r<sub>E′</sub> = ${pp(d.rE2)}, r<sub>D′</sub> = ${pp(d.rD2)}. WACC = ${fmtNum(1 / (1 + d.de2), 4)} × ${pp(d.rE2)} + ${fmtNum(d.de2 / (1 + d.de2), 4)} × ${pp(d.rD2)} × (1 − ${P(d.tau, 0)}) = ${pp(d.wacc)}.`);
  return { ...withCalc(Q('L4.beta', 4, html, parts), k.steps), solution: sol };
}


/** Free cash flow when part of the cash is excess cash, which is not operating working capital. */
export function L4_fcfCash(): Question {
  let d: ReturnType<typeof fsDraw>, x25 = 0, x26 = 0;
  for (;;) {
    d = fsDraw();
    x25 = roundTo(d.b25.cash * rstep(0.3, 0.8, 0.05), 100); x26 = roundTo(d.b26.cash * rstep(0.3, 0.8, 0.05), 100);
    if (x25 > 0 && x26 > 0 && x25 < d.b25.cash - 200 && x26 < d.b26.cash - 200 && x25 !== x26) break;
  }
  const n25 = d.nwc25 - x25, n26 = d.nwc26 - x26, dn = n26 - n25, fcf = d.ebitda - d.tax * d.ebit - d.capex - dn;
  const html = p_(`Consider the financial statements of ${co()}. Its excess cash, beyond what operations need, amounts to ${fmtNum(x25, 0)} € at the end of 2025 and is expected to be ${fmtNum(x26, 0)} € at the end of 2026. In 2026 the company pays ${fmtNum(d.capex, 0)} € for new buildings and computers and ${fmtNum(d.div, 0)} € in dividends. Amounts in €.`) + fsTables(d);
  const parts: Part[] = [
    N('What is the net working capital at the end of 2025?', n25, 'eur', { key: 'nwc25' }),
    N('What is the change in net working capital in 2026?', dn, 'eur', { key: 'dnwc' }),
    N('What are the unlevered taxes (τ × EBIT)?', d.tax * d.ebit, 'eur', { key: 'utax' }),
    N('What is the free cash flow for 2026?', fcf, 'eur', { abs: 1, key: 'fcf' }),
  ];
  const k = calc(), e = (x: number) => tn(x, 0);
  k.r(`**NWC 2025:** only the cash operations need counts: operating cash $${e(d.b25.cash)} - ${e(x25)} = ${e(d.b25.cash - x25)}$, so NWC $= ${e(d.b25.cash - x25)} + ${e(d.b25.inv)} + ${e(d.b25.ar)} - ${e(d.b25.ap)} = ${e(n25)}$ (€).`, 'nwc25', n25);
  k.s(`**NWC 2026:** operating cash $${e(d.b26.cash)} - ${e(x26)} = ${e(d.b26.cash - x26)}$, NWC $= ${e(d.b26.cash - x26)} + ${e(d.b26.inv)} + ${e(d.b26.ar)} - ${e(d.b26.ap)} = ${e(n26)}$ (€).`);
  k.r(`**Change in NWC:** $${e(n26)} - ${e(n25)} = ${tn(dn, 0)}$ (€). The change in excess cash, $${tn(x26 - x25, 0)}$, is a financial investment and stays out of the FCF.`, 'dnwc', dn);
  k.s(`**Tax rate:** taxes over taxable income, $\\frac{${e(d.taxes)}}{${e(d.ti)}} = ${tn(d.tax, 4)}$.`);
  k.r(`**Unlevered taxes:** $${tn(d.tax, 4)} \\times ${e(d.ebit)} = ${tn(d.tax * d.ebit, 2)}$ (€). Interest is a financing flow and is left out.`, 'utax', d.tax * d.ebit);
  k.r(`**Free cash flow:** $\\text{EBITDA} - \\tau \\times \\text{EBIT} - \\text{CapEx} - \\Delta\\text{NWC} = ${e(d.ebitda)} - ${tn(d.tax * d.ebit, 2)} - ${e(d.capex)} - ${tq(dn, 0)} = ${tn(fcf, 2)}$ (€). Dividends are a financing flow and do not enter.`, 'fcf', fcf);
  const sol = p_(`Excess cash is not working capital: NWC = (cash − excess cash) + inventory + receivables − payables = ${fmtNum(n25, 0)} in 2025 and ${fmtNum(n26, 0)} in 2026, ΔNWC = ${fmtNum(dn, 0)}. FCF = ${fmtNum(d.ebitda, 0)} − ${fmtNum(d.tax * d.ebit, 0)} − ${fmtNum(d.capex, 0)} − ${fmtNum(dn, 0)} = ${fmtNum(fcf, 0)} €.`);
  return { ...withCalc(Q('L4.fcfCash', 4, html, parts), k.steps), solution: sol };
}

export function upgradeDraw() {
  for (;;) {
    const R = rstep(500, 3000, 100), c0 = rstep(0.75, 0.9, 0.01), c1 = +(c0 - rstep(0.05, 0.2, 0.01)).toFixed(2), T = pick([5, 8, 10, 10]);
    const inv = roundTo(R * rstep(0.15, 0.3, 0.01), 10), ar = roundTo(R * rstep(0.08, 0.15, 0.01), 10), ap = roundTo(R * rstep(0.06, 0.14, 0.01), 10);
    const q = pick([0.1, 0.15, 0.2, 0.25]), S0 = roundTo(R * rstep(0.1, 0.3, 0.05), 10), S1 = S0 + roundTo(R * rstep(0.05, 0.25, 0.05), 10);
    const I = roundTo(R * rstep(0.3, 0.9, 0.05), 10), tau = pick([0.25, 0.3, 0.3, 0.35]), r = rstep(0.06, 0.12, 0.01);
    if (ap >= inv || c1 <= 0.4) continue;
    const rel = q * (inv - ap), dE = R * (c0 - c1), cfY = dE * (1 - tau) + tau * I / T, sal = (S1 - S0) * (1 - tau);
    const cf0 = -I + rel, cfT = cfY + sal - rel, af = (1 - (1 + r) ** -T) / r, npv = cf0 + cfY * af + (sal - rel) / (1 + r) ** T;
    if (Math.abs(npv) < 0.03 * I) continue;
    return { R, c0, c1, T, inv, ar, ap, q, S0, S1, I, tau, r, rel, dE, cfY, sal, cf0, cfT, af, npv, name: co(['Paper', 'Mills', 'Manufacturing', 'Industries']) };
  }
}

/** Incremental NPV of upgrading a plant: lower costs, a one-time release of working capital, a higher scrap value. */
export function L4_upgrade(): Question {
  const d = upgradeDraw(), e = (x: number) => fmtNum(x, 0);
  const html = p_(`${d.name} is considering an upgrade of one of its plants. The plant will operate for another ${d.T} years and then close. It brings revenues of ${e(d.R)} per year with costs of ${P(d.c0, 0)} of sales (excluding depreciation); sales and costs stay constant and there is no inflation. The plant holds inventory of ${e(d.inv)}, accounts receivable of ${e(d.ar)} and accounts payable of ${e(d.ap)}, which also stay constant and are recovered when the plant closes. The plant is fully depreciated and can be sold in year ${d.T} for ${e(d.S0)} before tax.`) +
    p_('The upgrade would') + '<ul><li>' + [
      `cut costs to ${P(d.c1, 0)} of sales;`,
      `immediately and permanently reduce inventory and accounts payable by ${P(d.q, 0)};`,
      `raise the scrap value in year ${d.T} to ${e(d.S1)};`,
      `require an investment of ${e(d.I)} today, depreciated straight-line to zero over the ${d.T} years.`,
    ].join('</li><li>') + '</li></ul>' +
    p_(`The firm can use any tax losses against its other profits. The tax rate is ${P(d.tau, 0)} and the discount rate ${pp(d.r, 0)}.`);
  const parts: Part[] = [
    N('What is the incremental cash flow today (t = 0)?', d.cf0, 'n', { key: 'cf0' }),
    N(`What is the incremental cash flow in each of years 1 to ${d.T - 1}?`, d.cfY, 'n', { key: 'cfY' }),
    N(`What is the incremental cash flow in year ${d.T}?`, d.cfT, 'n', { key: 'cfT' }),
    N('What is the NPV of the upgrade?', d.npv, 'n', { key: 'npv' }),
    C('Should the firm upgrade the plant?', ['Yes', 'No'], d.npv > 0 ? 0 : 1, 'dec'),
  ];
  const k = calc(), dep = d.I / d.T;
  k.s(`**Working capital released today:** inventory falls by $${tn(d.q, 2)} \\times ${tn(d.inv, 0)} = ${tn(d.q * d.inv, 2)}$ (cash in) and payables by $${tn(d.q, 2)} \\times ${tn(d.ap, 0)} = ${tn(d.q * d.ap, 2)}$ (cash out): net $${tn(d.rel, 2)}$. Receivables do not change. Because the plant closes in year ${d.T}, that much less working capital is recovered then.`);
  k.r(`**Cash flow today:** $-${tn(d.I, 0)} + ${tn(d.rel, 2)} = ${tn(d.cf0, 2)}$.`, 'cf0', d.cf0);
  k.s(`**Yearly savings:** costs fall from ${P(d.c0, 0)} to ${P(d.c1, 0)} of sales, $${tn(d.R, 0)} \\times (${tn(d.c0, 2)} - ${tn(d.c1, 2)}) = ${tn(d.dE, 2)}$ more EBITDA.`);
  k.r(`**Yearly cash flow:** after-tax savings plus the depreciation tax shield, $${tn(d.dE, 2)} \\times (1 - ${tn(d.tau, 2)}) + ${tn(d.tau, 2)} \\times \\frac{${tn(d.I, 0)}}{${d.T}} = ${tn(d.dE * (1 - d.tau), 2)} + ${tn(d.tau * dep, 2)} = ${tn(d.cfY, 2)}$.`, 'cfY', d.cfY);
  k.s(`**Extra scrap value:** the plant is fully depreciated, so the whole sale price is taxed: $(${tn(d.S1, 0)} - ${tn(d.S0, 0)}) \\times (1 - ${tn(d.tau, 2)}) = ${tn(d.sal, 2)}$.`);
  k.r(`**Cash flow in year ${d.T}:** $${tn(d.cfY, 2)} + ${tn(d.sal, 2)} - ${tn(d.rel, 2)} = ${tn(d.cfT, 2)}$.`, 'cfT', d.cfT);
  k.r(`**NPV:** annuity factor $\\frac{1 - ${tn(1 + d.r, 2)}^{-${d.T}}}{${tn(d.r, 2)}} = ${tn(d.af, 6)}$. $${tn(d.cf0, 2)} + ${tn(d.cfY, 2)} \\times ${tn(d.af, 6)} + \\frac{${tq(d.sal - d.rel, 2)}}{${tn(1 + d.r, 2)}^{${d.T}}} = ${tn(d.cf0, 2)} + ${tn(d.cfY * d.af, 2)} + ${tq((d.sal - d.rel) / (1 + d.r) ** d.T, 4)} = ${tn(d.npv, 2)}$.`, 'npv', d.npv);
  k.r(`**Decision:** the NPV is ${d.npv > 0 ? 'positive: upgrade' : 'negative: do not upgrade'}.`, 'dec');
  const sol = p_(`t = 0: −${e(d.I)} + ${f2(d.rel)} released working capital = ${f2(d.cf0)}. Years 1–${d.T}: ${f2(d.dE)} × (1 − ${P(d.tau, 0)}) + ${P(d.tau, 0)} × ${f2(dep)} = ${f2(d.cfY)}; year ${d.T} adds ${f2(d.sal)} after-tax scrap and loses the ${f2(d.rel)} of working capital: ${f2(d.cfT)}. NPV at ${pp(d.r, 0)} = ${f2(d.npv)}.`);
  return { ...withCalc(Q('L4.upgrade', 4, html, parts), k.steps), solution: sol };
}

export function abbottDraw() {
  for (;;) {
    const c = cur(), name = co(), n = rint(5, 30), P0 = rstep(10, 60, 1), F = rstep(50, 300, 10), rf = rstep(0.03, 0.07, 0.005);
    const cr = +(rf + rstep(-0.01, 0.05, 0.005)).toFixed(4), M = rint(2, 6), tau = pick([0.25, 0.3, 0.35, 0.4]), dep = rstep(5, 30, 1);
    const D = Array.from({ length: M }, (_, i) => (cr * F + (i === M - 1 ? F : 0)) / (1 + rf) ** (i + 1)).reduce((a, b) => a + b, 0);
    const E = n * P0, V = D + E, wt = rstep(0.08, 0.14, 0.0025), ebit = Math.round(wt * V / (1 - tau));
    const fcf = ebit * (1 - tau), wacc = fcf / V, wD = D / V, rE = (wacc - wD * rf * (1 - tau)) / (E / V), rU = wacc + wD * tau * rf;
    if (cr <= 0.01 || Math.abs(cr - rf) < 1e-9 || wD < 0.1 || wD > 0.6 || rE <= rU) continue;
    const VU = fcf / rU, ts = tau * rf * D, pvts = ts / rU;
    return { c, name, n, P0, F, rf, cr, M, tau, dep, D, E, V, ebit, fcf, wacc, wD, rE, rU, VU, ts, pvts };
  }
}

/** WACC and APV with risk-free coupon debt at market value and a constant debt-to-equity ratio. */
export function L4_abbott(): Question {
  const d = abbottDraw(), { c } = d;
  const html = p_(`${d.name} has ${d.n} million shares outstanding at ${c.one(d.P0, 0)} per share. Its long-term debt is risk free, matures in ${d.M} years, pays annual coupons at a rate of ${pp(d.cr, 1)} on a face value of ${c.mil(d.F, 0)}, and the next coupon is due in exactly one year. Riskless interest rates are ${pp(d.rf, 1)} for all maturities. EBIT is ${c.mil(d.ebit, 0)} a year forever; capital expenditures equal depreciation at ${c.mil(d.dep, 0)} a year, and net working capital does not change. The tax rate is ${P(d.tau, 0)}, and the firm keeps its debt-to-equity ratio constant by issuing or buying back perpetual debt that yields ${pp(d.rf, 1)}. ${inMillions(c)} ${NOTE_PCT}`);
  const parts: Part[] = [
    N('What is the market value of the debt?', d.D, c.m, { key: 'D' }),
    N('What is the WACC?', d.wacc * 100, 'pct', { key: 'wacc' }),
    N('What is the return on equity?', d.rE * 100, 'pct', { key: 'rE' }),
    N('What is the unlevered cost of capital (return on assets)?', d.rU * 100, 'pct', { key: 'rU' }),
    N('What is the value of the firm if it were unlevered?', d.VU, c.m, { key: 'VU' }),
    N('What is the present value of the interest tax shields?', d.pvts, c.m, { key: 'pvts' }),
    N('What is the value of the firm under the APV approach?', d.VU + d.pvts, c.m, { key: 'apv' }),
  ];
  const k = calc(), cpn = d.cr * d.F;
  const terms = Array.from({ length: d.M }, (_, i) => `\\frac{${tn(cpn + (i === d.M - 1 ? d.F : 0), 2)}}{${tn(1 + d.rf, 3)}^{${i + 1}}}`).join(' + ');
  k.r(`**Debt at market value:** coupons of $${tn(d.cr, 3)} \\times ${tn(d.F, 0)} = ${tn(cpn, 2)}$ and the face value, discounted at the risk-free rate: $${terms} = ${tn(d.D, 4)}$ (${c.um}).`, 'D', d.D);
  k.s(`**Equity and firm value:** $E = ${d.n} \\times ${tn(d.P0, 0)} = ${tn(d.E, 0)}$, $V = E + D = ${tn(d.E, 0)} + ${tn(d.D, 4)} = ${tn(d.V, 4)}$, so $D/V = ${tn(d.wD, 6)}$.`);
  k.s(`**Free cash flow:** CapEx equals depreciation and NWC is constant, so $FCF = EBIT(1 - \\tau) = ${tn(d.ebit, 0)} \\times (1 - ${tn(d.tau, 2)}) = ${tn(d.fcf, 2)}$ a year forever.`);
  k.r(`**WACC:** with constant leverage the firm is a perpetuity at the WACC, $V = \\frac{FCF}{WACC}$, so $WACC = \\frac{${tn(d.fcf, 2)}}{${tn(d.V, 4)}} = ${dp(d.wacc)}$.`, 'wacc', d.wacc * 100);
  k.r(`**Return on equity:** the interest expense is $r_D \\times D$ at market value, not the coupon (the part above $${tn(d.rf, 3)} \\times D$ repays the premium). From $WACC = \\frac{E}{V} r_E + \\frac{D}{V} r_D (1 - \\tau)$: $r_E = \\frac{${tn(d.wacc, 6)} - ${tn(d.wD, 6)} \\times ${tn(d.rf, 3)} \\times (1 - ${tn(d.tau, 2)})}{${tn(1 - d.wD, 6)}} = \\frac{${tn(d.wacc - d.wD * d.rf * (1 - d.tau), 6)}}{${tn(1 - d.wD, 6)}} = ${dp(d.rE)}$.`, 'rE', d.rE * 100);
  k.r(`**Unlevered cost of capital:** the pre-tax WACC, $r_U = \\frac{E}{V} r_E + \\frac{D}{V} r_D = ${tn(1 - d.wD, 6)} \\times ${tn(d.rE, 6)} + ${tn(d.wD, 6)} \\times ${tn(d.rf, 3)} = ${dp(d.rU)}$.`, 'rU', d.rU * 100);
  k.r(`**Unlevered value:** $V^U = \\frac{FCF}{r_U} = \\frac{${tn(d.fcf, 2)}}{${tn(d.rU, 6)}} = ${tn(d.VU, 4)}$ (${c.um}).`, 'VU', d.VU);
  k.r(`**Tax shields:** $\\tau \\, r_D \\, D = ${tn(d.tau, 2)} \\times ${tn(d.rf, 3)} \\times ${tn(d.D, 4)} = ${tn(d.ts, 4)}$ a year. With a constant debt-to-equity ratio they are as risky as the firm and are discounted at $r_U$: $\\frac{${tn(d.ts, 4)}}{${tn(d.rU, 6)}} = ${tn(d.pvts, 4)}$ (${c.um}).`, 'pvts', d.pvts);
  k.r(`**APV:** $V^L = V^U + PV(DTS) = ${tn(d.VU, 4)} + ${tn(d.pvts, 4)} = ${tn(d.VU + d.pvts, 4)}$ (${c.um}), the same as $E + D$.`, 'apv', d.VU + d.pvts);
  const sol = p_(`D = PV of the bond at ${pp(d.rf, 1)} = ${c.mil(d.D)}; E = ${c.mil(d.E, 0)}; V = ${c.mil(d.V)}. FCF = ${f2(d.ebit)} × (1 − ${P(d.tau, 0)}) = ${f2(d.fcf)}, WACC = FCF/V = ${pp(d.wacc)}. r<sub>E</sub> = (WACC − D/V·r<sub>D</sub>(1 − τ))/(E/V) = ${pp(d.rE)}; r<sub>U</sub> = ${pp(d.rU)}.`) +
    p_(`APV: V<sup>U</sup> = ${f2(d.fcf)}/${pp(d.rU)} = ${c.mil(d.VU)}; PV(DTS) = ${P(d.tau, 0)} × ${pp(d.rf, 1)} × ${f2(d.D)} / ${pp(d.rU)} = ${c.mil(d.pvts)}; V<sup>L</sup> = ${c.mil(d.VU + d.pvts)}.`);
  return { ...withCalc(Q('L4.abbott', 4, html, parts), k.steps), solution: sol };
}

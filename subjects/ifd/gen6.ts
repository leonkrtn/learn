// Investment and Financing Decisions, lecture 6 — Mergers and acquisitions: the maximum price a bidder can pay for the
// target's equity (synergies from a higher growth rate, Vespo/Airsub), the free-rider problem in tender offers
// (Raidstorm/Tarcom: tender price, a large shareholder, a toehold), and paying with stock (exchange ratio).
import { N, P, Q, calc, chooseParts, co, fmtNum, p_, pick, poss, rint, roundTo, rstep, tn, tp, tq, withCalc } from '@/lib/engine/gen-helpers';
import type { Question } from '@/lib/engine/types';
import { cur, inMillions } from './generators';

const pp = (x: number, d = 2) => P(x, d);
const f2 = (x: number) => fmtNum(x, 2);
const dp = (x: number) => `${tn(x, 6)} = ${tp(x, 2)}`;
const NOTE_PCT = 'Returns and rates may be entered in percent (11.5) or as decimals (0.115).';

// =====================================================================
// Maximum price for the target
// =====================================================================

export function maxPriceDraw() {
  for (;;) {
    const c = cur(), bidder = co(['Aerospace', 'Industries', 'Group', 'Holdings']), target = co(['Motors', 'Mobility', 'Systems', 'Brands']);
    const rf = rstep(0.02, 0.05, 0.005), mrp = rstep(0.05, 0.07, 0.005), mkt = +(rf + mrp).toFixed(4), bB = rstep(0.9, 1.5, 0.05), bA = rstep(0.8, 1.4, 0.05);
    const fB = rstep(20, 120, 5), fA = rstep(50, 200, 5), g = rstep(0.01, 0.03, 0.005), g2 = +(g + rstep(0.005, 0.015, 0.005)).toFixed(4);
    const rB = rf + bB * mrp, rA = rf + bA * mrp;
    if (Math.min(rA, rB) - g2 < 0.03) continue;
    const VB = fB / (rB - g), VA = fA / (rA - g), VB2 = fB / (rB - g2), VA2 = fA / (rA - g2), VAB = VA2 + VB2, syn = VAB - VA - VB;
    const DB = roundTo(VB * rstep(0.1, 0.35, 0.05), 10), DA = roundTo(VA * rstep(0.1, 0.35, 0.05), 10), nB = rint(5, 40), nA = rint(10, 60);
    const X = VAB - VA - DB, perB = X / nB, PB = (VB - DB) / nB, EA = VA - DA, PA = EA / nA, x = X / PA;
    return { c, bidder, target, rf, mrp, mkt, bB, bA, fB, fA, g, g2, rB, rA, VB, VA, VB2, VA2, VAB, syn, DB, DA, nB, nA, X, perB, PB, EA, PA, x };
  }
}

export const maxPriceText = (d: ReturnType<typeof maxPriceDraw>) =>
  p_(`${d.target} has free cash flows of ${d.c.mil(d.fB, 0)} expected next year, growing at ${pp(d.g, 1)} a year thereafter. Unlevered firms in its industry have betas of about ${f2(d.bB)}. Its debt is ${d.c.mil(d.DB, 0)} and it has ${d.nB} million shares outstanding.`) +
  p_(`${d.bidder} considers acquiring ${d.target}. Its asset beta is ${f2(d.bA)}, its expected free cash flow next year (without the acquisition) is ${d.c.mil(d.fA, 0)} with a perpetual growth rate of ${pp(d.g, 1)}, its debt is ${d.c.mil(d.DA, 0)} and it has ${d.nA} million shares outstanding.`) +
  p_(`Management believes the combination will raise the growth rate of both firms’ free cash flows to ${pp(d.g2, 1)}. The risk-free rate is ${pp(d.rf, 1)} and the expected market return ${pp(d.mkt, 1)}. Value each firm’s free cash flows at its own unlevered cost of capital. ${inMillions(d.c)} ${NOTE_PCT}`);

/** Maximum price per share and maximum number of the bidder's shares for a target, with synergies from higher growth. */
export function L6_maxPrice(): Question {
  const d = maxPriceDraw(), { c } = d;
  const parts = chooseParts([
    { part: N(`What is the cost of capital of ${d.target}’s free cash flows?`, d.rB * 100, 'pct', { key: 'rB' }), w: 0.5 },
    { part: N(`What is ${d.target} worth as a stand-alone firm (enterprise value)?`, d.VB, c.m, { key: 'VB' }), w: 0.5 },
    { part: N('What is the combined firm worth?', d.VAB, c.m, { key: 'VAB' }), w: 0.5 },
    { part: N('What are the synergies, the increase in total value?', d.syn, c.m, { key: 'syn' }), w: 0.5 },
    { part: N(`What is the maximum price per share ${d.bidder} would pay for ${d.target}?`, d.perB, c.u, { key: 'perB' }), must: true },
    { part: N(`What is the maximum number of its own shares (in millions) ${d.bidder} would offer for all of ${d.target}’s shares?`, d.x, 'msh', { key: 'x' }), w: 0.6 },
  ], 3, 5);
  const k = calc();
  k.r(`**Target’s cost of capital (CAPM):** $r_B = r_f + \\beta_B (E[R_M] - r_f) = ${tn(d.rf, 3)} + ${tn(d.bB, 2)} \\times (${tn(d.mkt, 3)} - ${tn(d.rf, 3)}) = ${dp(d.rB)}$.`, 'rB', d.rB * 100);
  k.s(`**Bidder’s cost of capital:** $r_A = ${tn(d.rf, 3)} + ${tn(d.bA, 2)} \\times ${tn(d.mrp, 3)} = ${dp(d.rA)}$.`);
  k.r(`**Stand-alone values:** growing perpetuities. $V_B = \\frac{${tn(d.fB, 0)}}{${tn(d.rB, 4)} - ${tn(d.g, 3)}} = ${tn(d.VB, 4)}$ and $V_A = \\frac{${tn(d.fA, 0)}}{${tn(d.rA, 4)} - ${tn(d.g, 3)}} = ${tn(d.VA, 4)}$ (${c.um}).`, 'VB', d.VB);
  k.r(`**Combined value:** both streams grow at ${pp(d.g2, 1)}: $V_{AB} = \\frac{${tn(d.fA, 0)}}{${tn(d.rA, 4)} - ${tn(d.g2, 3)}} + \\frac{${tn(d.fB, 0)}}{${tn(d.rB, 4)} - ${tn(d.g2, 3)}} = ${tn(d.VA2, 4)} + ${tn(d.VB2, 4)} = ${tn(d.VAB, 4)}$ (${c.um}).`, 'VAB', d.VAB);
  k.r(`**Synergies:** $\\Delta V = V_{AB} - V_A - V_B = ${tn(d.VAB, 4)} - ${tn(d.VA, 4)} - ${tn(d.VB, 4)} = ${tn(d.syn, 4)}$ (${c.um}).`, 'syn', d.syn);
  k.r(`**Maximum price for the equity:** the bid has a non-negative NPV as long as $X \\le V_{AB} - V_A - D_B = ${tn(d.VAB, 4)} - ${tn(d.VA, 4)} - ${tn(d.DB, 0)} = ${tn(d.X, 4)}$ (${c.um}), i.e. $\\frac{${tn(d.X, 4)}}{${d.nB}} = ${tn(d.perB, 4)}$ per share, against a stand-alone value of $\\frac{${tn(d.VB, 4)} - ${tn(d.DB, 0)}}{${d.nB}} = ${tn(d.PB, 4)}$.`, 'perB', d.perB);
  k.r(`**Paying with shares:** ${d.bidder}’s equity is worth $${tn(d.VA, 4)} - ${tn(d.DA, 0)} = ${tn(d.EA, 4)}$, i.e. $\\frac{${tn(d.EA, 4)}}{${d.nA}} = ${tn(d.PA, 4)}$ per share. At most $\\frac{${tn(d.X, 4)}}{${tn(d.PA, 4)}} = ${tn(d.x, 4)}$ million shares; then its old shareholders keep exactly $${tn(d.EA, 4)}$ of the combined equity.`, 'x', d.x);
  const sol = p_(`r<sub>B</sub> = ${pp(d.rB)}, r<sub>A</sub> = ${pp(d.rA)}. Stand-alone V<sub>B</sub> = ${c.mil(d.VB)}, V<sub>A</sub> = ${c.mil(d.VA)}; combined at ${pp(d.g2, 1)} growth ${c.mil(d.VAB)}. Maximum X = V<sub>AB</sub> − V<sub>A</sub> − D<sub>B</sub> = ${c.mil(d.X)}, ${c.one(d.perB)} per share, or ${f2(d.x)} million shares at ${c.one(d.PA)}.`);
  return { ...withCalc(Q('L6.maxPrice', 6, maxPriceText(d), parts), k.steps), solution: sol };
}

// =====================================================================
// Free-rider problem
// =====================================================================

export function riderDraw() {
  for (;;) {
    const c = cur(), bidder = co(['Capital', 'Holdings', 'Partners', 'Group']), target = co(['Communications', 'Systems', 'Retail', 'Foods']);
    const N0 = rint(5, 40), P0 = rstep(10, 50, 1), u = rstep(0.15, 0.5, 0.05), C0 = rstep(2, 15, 1), h = rstep(0.505, 0.6, 0.005);
    const Pt = P0 * (1 + u), Pmin = (h * P0 - (h - 0.5) * Pt) / 0.5, gainLarge = 0.5 * N0 * (Pt - Pmin) - C0, toe = C0 / (P0 * u);
    if (toe > 0.45 * N0 || Pmin <= 0) continue;
    return { c, bidder, target, N0, P0, MV: N0 * P0, u, C0, h, Pt, Pmin, gainLarge, toe };
  }
}

/** Tender offer with dispersed shareholders, with a large shareholder, and with a toehold. */
export function L6_freeRider(): Question {
  const d = riderDraw(), { c } = d;
  const html = p_(`${d.bidder} considers a tender offer for ${d.target}, which has a market value of ${c.mil(d.MV, 0)} and a share price of ${c.one(d.P0, 0)}. Analysts expect ${poss(d.target)} value to rise by ${P(d.u, 0)} under ${poss(d.bidder)} control. Mounting the takeover costs ${c.mil(d.C0, 0)}. To gain control the bidder needs 50% of the shares; the offer is conditional on that. ${inMillions(c)}`);
  const parts = chooseParts([
    { part: N('How many shares (in millions) does the target have?', d.N0, 'msh', { key: 'N' }), w: 0.3 },
    { part: N('With fully dispersed ownership, what price per share must the bidder offer to convince a small, rational shareholder to tender?', d.Pt, c.u, { key: 'Pt' }), must: true },
    { part: N('What is the bidder’s net gain from a successful bid at that price?', -d.C0, c.m, { key: 'gain' }), w: 0.5 },
    { part: N(`Suppose one shareholder holds ${P(d.h, 1)} of the shares and the bidder buys exactly 50% of all shares from that shareholder, who keeps the rest of the stake. What is the lowest price per share that shareholder accepts?`, d.Pmin, c.u, { key: 'Pmin' }), w: 0.6 },
    { part: N('Back with fully dispersed ownership: how many shares (in millions) must the bidder own before the offer (a toehold) for the bid to break even?', d.toe, 'msh', { key: 'toe' }), w: 0.6 },
  ], 3, 4);
  const k = calc();
  k.r(`**Shares outstanding:** $\\frac{${tn(d.MV, 0)}}{${tn(d.P0, 0)}} = ${tn(d.N0, 0)}$ million.`, 'N', d.N0);
  k.r(`**Tender price:** a small shareholder cannot change the outcome. If the bid succeeds, a share kept is worth $${tn(d.P0, 0)} \\times (1 + ${tn(d.u, 2)}) = ${tn(d.Pt, 4)}$; if it fails, ${tn(d.P0, 0)} either way. Tendering is only worth it at $P \\ge ${tn(d.Pt, 4)}$.`, 'Pt', d.Pt);
  k.r(`**Bidder’s gain:** it pays the full post-takeover value for every share it buys, so it captures nothing and only bears the cost: $0.5 \\times ${tn(d.N0, 0)} \\times (${tn(d.Pt, 4)} - ${tn(d.Pt, 4)}) - ${tn(d.C0, 0)} = ${tn(-d.C0, 0)}$ (${c.um}). The bid is not made: the free-rider problem.`, 'gain', -d.C0);
  k.r(`**Large shareholder:** with ${P(d.h, 1)} of the shares the holder is pivotal. Selling 50% at $P$ and keeping $${tn(d.h - 0.5, 3)}$ worth ${tn(d.Pt, 4)} each must beat keeping $${tn(d.h, 3)}$ at ${tn(d.P0, 0)}: $0.5 P + ${tn(d.h - 0.5, 3)} \\times ${tn(d.Pt, 4)} \\ge ${tn(d.h, 3)} \\times ${tn(d.P0, 0)}$, so $P \\ge \\frac{${tn(d.h * d.P0, 4)} - ${tn((d.h - 0.5) * d.Pt, 4)}}{0.5} = ${tn(d.Pmin, 4)}$. The bidder then gains $0.5 \\times ${tn(d.N0, 0)} \\times (${tn(d.Pt, 4)} - ${tn(d.Pmin, 4)}) - ${tn(d.C0, 0)} = ${tq(d.gainLarge, 4)}$ (${c.um}).`, 'Pmin', d.Pmin);
  k.r(`**Toehold:** the shares bought in the offer still earn nothing, but each share already held gains $${tn(d.P0, 0)} \\times ${tn(d.u, 2)} = ${tn(d.P0 * d.u, 2)}$. Break even when $t \\times ${tn(d.P0 * d.u, 2)} = ${tn(d.C0, 0)}$: $t = ${tn(d.toe, 4)}$ million shares, $${tp(d.toe / d.N0, 2)}$ of the target.`, 'toe', d.toe);
  const sol = p_(`Small shareholders free-ride: they tender only at ${c.one(d.P0, 0)} × ${f2(1 + d.u)} = ${c.one(d.Pt)}, so the bidder gains nothing and loses the ${c.mil(d.C0, 0)} cost. A ${P(d.h, 1)} holder is pivotal and accepts ${c.one(d.Pmin)}; a toehold of ${c.mil(d.C0, 0)} / ${c.one(d.P0 * d.u)} = ${f2(d.toe)} million shares makes the bid break even.`);
  return { ...withCalc(Q('L6.freeRider', 6, html, parts), k.steps), solution: sol };
}

// =====================================================================
// Paying with stock
// =====================================================================

export function swapDraw() {
  for (;;) {
    const c = cur(), bidder = co(['Group', 'Holdings', 'Industries']), target = co(['Labs', 'Technologies', 'Brands', 'Systems']);
    const nA = rint(20, 100), PA = rstep(20, 80, 1), nT = rint(5, 30), PT = rstep(10, 60, 1), prem = pick([0.2, 0.25, 0.3, 0.35, 0.4, 0.5]);
    const S = roundTo(nT * PT * rstep(0.15, 0.6, 0.05), 5);
    const ratio = PT * (1 + prem) / PA, newSh = ratio * nT, Ppost = (nA * PA + nT * PT + S) / (nA + newSh), gainStock = nA * (Ppost - PA);
    const maxRatio = (PT + S / nT) / PA, gainCash = S - prem * nT * PT;
    if (Math.abs(ratio - maxRatio) < 0.03 * maxRatio || Math.abs(gainStock) < 1) continue;
    return { c, bidder, target, nA, PA, nT, PT, prem, S, ratio, newSh, Ppost, gainStock, maxRatio, gainCash };
  }
}

/** Stock-swap merger: exchange ratio, shares issued, post-merger price, gains to the bidder and the maximum exchange ratio. */
export function L6_exchange(): Question {
  const d = swapDraw(), { c } = d;
  const html = p_(`${d.bidder} (${d.nA} million shares at ${c.one(d.PA, 0)}) plans to acquire ${d.target} (${d.nT} million shares at ${c.one(d.PT, 0)}). The merger is expected to create synergies worth ${c.mil(d.S, 0)}. ${d.bidder} offers a premium of ${P(d.prem, 0)} over ${poss(d.target)} share price, paid in its own shares at their current price (a stock swap). ${inMillions(c)}`);
  const parts = chooseParts([
    { part: N('What is the exchange ratio (bidder shares per target share)?', d.ratio, 'n', { key: 'ratio' }), must: true },
    { part: N('How many new shares (in millions) does the bidder issue?', d.newSh, 'msh', { key: 'newSh' }), w: 0.6 },
    { part: N('What is the bidder’s share price after the merger?', d.Ppost, c.u, { key: 'Ppost' }), w: 0.6 },
    { part: N('What do the bidder’s original shareholders gain (total)?', d.gainStock, c.m, { key: 'gainStock' }), w: 0.5 },
    { part: N('What is the highest exchange ratio at which the bidder’s shareholders do not lose?', d.maxRatio, 'n', { key: 'maxRatio' }), w: 0.6 },
    { part: N('If the same premium were paid in cash instead, what would the bidder’s shareholders gain?', d.gainCash, c.m, { key: 'gainCash' }), w: 0.4 },
  ], 3, 5);
  const k = calc(), offer = d.PT * (1 + d.prem);
  k.r(`**Exchange ratio:** the offer per target share, $${tn(d.PT, 0)} \\times (1 + ${tn(d.prem, 2)}) = ${tn(offer, 2)}$, over the bidder’s price: $\\frac{${tn(offer, 2)}}{${tn(d.PA, 0)}} = ${tn(d.ratio, 4)}$.`, 'ratio', d.ratio);
  k.r(`**New shares:** $${tn(d.ratio, 4)} \\times ${d.nT} = ${tn(d.newSh, 4)}$ million.`, 'newSh', d.newSh);
  k.r(`**Post-merger price:** both firms plus synergies over all shares, $\\frac{${d.nA} \\times ${tn(d.PA, 0)} + ${d.nT} \\times ${tn(d.PT, 0)} + ${tn(d.S, 0)}}{${d.nA} + ${tn(d.newSh, 4)}} = \\frac{${tn(d.nA * d.PA + d.nT * d.PT + d.S, 2)}}{${tn(d.nA + d.newSh, 4)}} = ${tn(d.Ppost, 4)}$.`, 'Ppost', d.Ppost);
  k.r(`**Gain to the bidder’s shareholders:** $${d.nA} \\times (${tn(d.Ppost, 4)} - ${tn(d.PA, 0)}) = ${tq(d.gainStock, 4)}$ (${c.um}).`, 'gainStock', d.gainStock);
  k.r(`**Highest exchange ratio:** the price must not fall below ${tn(d.PA, 0)}, so the target’s holders may get at most their value plus all synergies: $\\frac{${tn(d.PT, 0)} + ${tn(d.S, 0)}/${d.nT}}{${tn(d.PA, 0)}} = \\frac{${tn(d.PT + d.S / d.nT, 4)}}{${tn(d.PA, 0)}} = ${tn(d.maxRatio, 4)}$.`, 'maxRatio', d.maxRatio);
  k.r(`**Paying cash instead:** the bidder keeps all synergies and pays the premium, $${tn(d.S, 0)} - ${tn(d.prem, 2)} \\times ${d.nT} \\times ${tn(d.PT, 0)} = ${tq(d.gainCash, 4)}$ (${c.um}). With stock the target’s holders share in the synergies (and in any overvaluation of the bidder).`, 'gainCash', d.gainCash);
  const sol = p_(`Ratio ${c.one(offer)} / ${c.one(d.PA, 0)} = ${fmtNum(d.ratio, 4)}; ${f2(d.newSh)} million new shares; post-merger price ${c.one(d.Ppost)}; bidder gain ${c.mil(d.gainStock)}. Maximum ratio (P<sub>T</sub> + S/n<sub>T</sub>)/P<sub>A</sub> = ${fmtNum(d.maxRatio, 4)}. In cash: S − premium = ${c.mil(d.gainCash)}.`);
  return { ...withCalc(Q('L6.exchange', 6, html, parts), k.steps), solution: sol };
}


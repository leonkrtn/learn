/* Exercise sheets with their own models (Investment and Financing Decisions): the M&A practice exercises
   (Intergalactic Merger, In the Eye of the Storm, When Raptors Unite), the sample exam problems (SkyHaven Airways,
   EcoVale startups), the sample exam short questions (AlphaSteel, Medigenix) and the sample quiz (true or false,
   money left on the table, the price of a right, Ilex Ltd's free cash flows). Each model is a pure function of its
   inputs, so tests/extra.test.ts checks it against the numbers of the original sheets. */
import { chance, co, pick, rint, roundTo, rstep, shuffle } from '@/lib/engine/gen-helpers';
import type { Case, CaseQ } from '@/lib/extra-cases';
import { solveFace } from '../generators';
import { F, Fs, PROB_NOTE, Pc, Pf, b, cur, inMil, mc, mcFixed, num, p, q, sum, table, tf, ul } from './kit';

// ---------------------------------------------------------------------------------------------------------------
// M&A practice exercises
// ---------------------------------------------------------------------------------------------------------------

/** All-equity merger with cost savings forever: maximum cash price and shares, and a split of the synergies. */
export function synergyModel(i: { nA: number; PA: number; nB: number; PB: number; save: number; r: number; share: number }) {
  const VA = i.nA * i.PA, VB = i.nB * i.PB, S = i.save / i.r;
  const maxCash = i.PB + S / i.nB, maxX = i.nA * (VB + S) / VA, postMax = (VA + VB + S) / (i.nA + maxX);
  const cash = i.PB + i.share * S / i.nB, x = i.nA * (VB + i.share * S) / (VA + (1 - i.share) * S), post = (VA + VB + S) / (i.nA + x);
  return { VA, VB, S, maxCash, maxX, postMax, cash, x, post };
}

/** 1. Intergalactic Merger. */
export function caseSynergy(): Case {
  const c = cur(pick(['€', '$'])), A = co(['Transports', 'Logistics', 'Shipping']), B = co(['Freight', 'Cargo', 'Carriers']);
  const nA = rint(8, 40), PA = rstep(5, 40, 0.5), nB = rint(2, Math.max(3, Math.floor(nA / 2))), PB = rstep(3, 30, 0.5), r = rstep(0.08, 0.12, 0.01);
  const save = roundTo(nB * PB * r * rstep(0.1, 0.4, 0.05), 0.1) || 0.1, share = pick([0.4, 0.5, 0.6, 0.7]);
  const m = synergyModel({ nA, PA, nB, PB, save, r, share });
  const intro = p(`${A} plans to bid for ${B}. Both companies are all-equity financed. ${A} estimates that the acquisition brings economies of scale that cut expenses by ${c.mil(save, 1)} a year indefinitely, starting next year; the relevant discount rate is ${Pc(r)}. Before any announcement, ${A}’s ${nA} million shares traded at ${c.one(PA)} each and ${B}’s ${nB} million shares at ${c.one(PB)} each. ${inMil(c)}`);
  return {
    fam: 'ma.synergy', title: 'Intergalactic merger: cash or stock', intro, qs: [
      q(`What is the maximum price ${A} would be willing to offer per share of ${B} in a cash bid?`, [num('Maximum cash price per share', m.maxCash, c.u)],
        p(`Synergies: a perpetuity of ${F(save, 1)} at ${Pc(r)}: S = ${F(save, 1)} / ${Fs(r)} = ${F(m.S)}. ${A} can pay up to the target’s value plus all synergies: ${F(PB)} + ${F(m.S)} / ${nB} = ${b(F(m.maxCash))}.`)),
      q(`In a stock bid, what is the maximum number of new shares ${A} would issue for all of ${B}’s shares? What would the merged company’s share price be immediately after the merger?`,
        [num('Maximum new shares', m.maxX, 'msh'), num('Share price after the merger', m.postMax, c.u)],
        p(`${B}’s holders may get at most V<sub>B</sub> + S = ${F(m.VB)} + ${F(m.S)} = ${F(m.VB + m.S)} of the merged firm worth ${F(m.VA)} + ${F(m.VB)} + ${F(m.S)} = ${F(m.VA + m.VB + m.S)}: x/(${nA} + x) × ${F(m.VA + m.VB + m.S)} = ${F(m.VB + m.S)}, so x = ${nA} × ${F(m.VB + m.S)} / ${F(m.VA)} = ${b(F(m.maxX, 3))} million.`) +
        p(`Price: ${F(m.VA + m.VB + m.S)} / (${nA} + ${F(m.maxX, 3)}) = ${b(F(m.postMax))}, the same as before: ${A}’s shareholders gain nothing.`)),
      q(`Suppose bargaining gives ${Pc(share)} of the synergies to ${B}’s shareholders. What is the cash price per share, how many new shares would be issued in a stock bid, and at what price would the merged company trade?`,
        [num('Cash price per share', m.cash, c.u), num('New shares', m.x, 'msh'), num('Share price after the merger', m.post, c.u)],
        p(`Cash: ${F(PB)} + ${Fs(share)} × ${F(m.S)} / ${nB} = ${b(F(m.cash))}.`) +
        p(`Stock: x/(${nA} + x) × ${F(m.VA + m.VB + m.S)} = ${F(m.VB)} + ${Fs(share)} × ${F(m.S)} = ${F(m.VB + share * m.S)}, so x = ${nA} × ${F(m.VB + share * m.S)} / (${F(m.VA)} + ${Fs(1 - share)} × ${F(m.S)}) = ${b(F(m.x, 3))} million. Price ${F(m.VA + m.VB + m.S)} / ${F(nA + m.x, 3)} = ${b(F(m.post))}.`)),
    ],
  };
}

/** Stock merger with debt and growing free cash flows: price after the merger, premium, share of synergies, cash equivalent. */
export function stormModel(i: { fA: number; gA: number; DA: number; nA: number; fB: number; gB: number; DB: number; nB: number; syn: number; k: number; rf: number; mrp: number; bU: number }) {
  const rU = i.rf + i.bU * i.mrp, VA = i.fA / (rU - i.gA), VB = i.fB / (rU - i.gB), S = i.syn * (VA + VB);
  const PA = (VA - i.DA) / i.nA, PB = (VB - i.DB) / i.nB, E = VA + VB + S - i.DA - i.DB, P = E / (i.nA + i.k * i.nB);
  const offer = i.k * P, prem = offer - PB;
  return { rU, VA, VB, S, PA, PB, E, P, offer, prem, premPct: prem / PB, share: i.nB * prem / S };
}

/** 2. In the Eye of the Storm. */
export function caseStorm(): Case {
  for (;;) {
    const A = co(['Airlines', 'Air', 'Aviation']), B = co(['Air', 'Airways', 'Jet']), c = cur(pick(['$', '€']));
    const rf = rstep(0.03, 0.05, 0.005), mrp = rstep(0.05, 0.07, 0.005), bU = rstep(1, 1.8, 0.05), rU = rf + bU * mrp;
    const gA = rstep(0.01, 0.03, 0.005), gB = rstep(0.01, 0.035, 0.005);
    if (rU - Math.max(gA, gB) < 0.05) continue;
    const fA = rstep(200, 600, 10), fB = rstep(100, 400, 10), nA = rint(50, 150), nB = rint(20, 60), syn = rstep(0.04, 0.1, 0.01), k = pick([1.5, 2, 2.5, 3]);
    const DA = roundTo(fA / (rU - gA) * rstep(0.1, 0.3, 0.05), 50), DB = roundTo(fB / (rU - gB) * rstep(0.1, 0.3, 0.05), 50);
    const m = stormModel({ fA, gA, DA, nA, fB, gB, DB, nB, syn, k, rf, mrp, bU });
    if (m.share <= 0.05 || m.share >= 0.95) continue;
    const intro = p(`${A} is evaluating a merger with its long-time rival ${B}.`) + ul([
      `${A} projects a free cash flow of ${c.mil(fA, 0)} next year, growing at ${Pc(gA)} a year indefinitely. Its debt has a market value of ${c.mil(DA, 0)} and it has ${nA} million shares outstanding.`,
      `${B} expects next year’s free cash flow to be ${c.mil(fB, 0)}, growing at ${Pc(gB)} a year indefinitely. Its debt is ${c.mil(DB, 0)} and it has ${nB} million shares outstanding.`,
    ]) + p(`The merger is expected to create synergies equal to ${Pc(syn)} of the two airlines’ combined pre-bid asset values. ${A} offers to issue and exchange ${Fs(k)} of its shares for every share of ${B}. The risk-free rate is ${Pc(rf)}, the market risk premium ${Pc(mrp)}, the unlevered beta of the industry ${Fs(bU)}, and there are no corporate taxes. ${inMil(c)} ${PROB_NOTE}`);
    return {
      fam: 'ma.storm', title: 'In the eye of the storm: a stock merger', intro, qs: [
        q(`What will ${A}’s share price be after the merger?`, [num('Asset value of ' + A, m.VA, c.m), num('Asset value of ' + B, m.VB, c.m), num('Share price after the merger', m.P, c.u)],
          p(`Without taxes the assets’ cost of capital is r<sub>U</sub> = ${Pc(rf)} + ${Fs(bU)} × ${Pc(mrp)} = ${Pf(rU)}. V<sub>A</sub> = ${F(fA, 0)} / (${Fs(rU, 4)} − ${Fs(gA, 3)}) = ${b(F(m.VA))}; V<sub>B</sub> = ${F(fB, 0)} / (${Fs(rU, 4)} − ${Fs(gB, 3)}) = ${b(F(m.VB))}.`) +
          p(`Synergies ${Fs(syn)} × ${F(m.VA + m.VB)} = ${F(m.S)}. Equity after the merger: ${F(m.VA)} + ${F(m.VB)} + ${F(m.S)} − ${F(DA, 0)} − ${F(DB, 0)} = ${F(m.E)}, over ${nA} + ${Fs(k)} × ${nB} = ${F(nA + k * nB, 0)} million shares: ${b(F(m.P))}.`)),
        q(`What is the acquisition premium per ${B} share implied by the deal? What proportion of the synergies does ${A} offer to ${B}’s shareholders?`,
          [num('Premium per share', m.prem, c.u), num('Premium in percent', m.premPct * 100, 'pct'), num('Share of the synergies', m.share * 100, 'pct')],
          p(`Before the bid a ${B} share is worth (${F(m.VB)} − ${F(DB, 0)}) / ${nB} = ${F(m.PB)}. The offer is worth ${Fs(k)} × ${F(m.P)} = ${F(m.offer)}: premium ${b(F(m.prem))}, or ${b(Pf(m.premPct))}.`) +
          p(`${B}’s holders gain ${nB} × ${F(m.prem)} = ${F(nB * m.prem)} of the ${F(m.S)} synergies: ${b(Pf(m.share))}.`)),
        q(`What cash price per share would make ${B}’s shareholders indifferent between the two offers?`, [num('Equivalent cash offer', m.offer, c.u)],
          p(`The value of what the stock offer gives them: ${Fs(k)} × ${F(m.P)} = ${b(F(m.offer))} per share. (A cash offer at this price would leave ${A}’s shareholders a different gain, since they would then keep the rest of the synergies alone.)`)),
      ],
    };
  }
}

/** Maximum exchange ratio and cash price when the bidder keeps no synergies. */
export function raptorModel(i: { PA: number; PB: number; VB: number; S: number }) {
  const nB = i.VB / i.PB, maxCash = i.PB + i.S / nB, ratio = maxCash / i.PA;
  return { nB, maxCash, ratio };
}

/** 3. When Raptors Unite. */
export function caseRaptor(): Case {
  const c = cur(pick(['€', '$'])), A = co(['Surveillance', 'Security', 'Defence']), B = co(['Watch', 'Systems', 'Sensors']);
  const PA = rstep(20, 80, 1), PB = rstep(10, Math.max(12, PA - 5), 1), nB = rint(5, 40), VB = nB * PB, S = roundTo(VB * rstep(0.1, 0.5, 0.05), 5) || 5;
  const m = raptorModel({ PA, PB, VB, S }), cash = roundTo(PB + (m.maxCash - PB) * rstep(0.3, 0.8, 0.05), 0.5), npvA = S - (cash - PB) * m.nB;
  const intro = p(`${A} has announced plans to acquire ${B}. ${A} trades at ${c.one(PA, 0)} per share and ${B} at ${c.one(PB, 0)} per share. The pre-merger value of ${B} is ${c.mil(VB, 0)} and the projected synergies are ${c.mil(S, 0)}. ${inMil(c)}`);
  return {
    fam: 'ma.raptor', title: 'When raptors unite: the maximum offer', intro, qs: [
      q(`What is the maximum exchange ratio ${A} could offer in a stock swap?`, [num('Maximum exchange ratio', m.ratio, 'n', 4)],
        p(`${B} has ${F(VB, 0)} / ${F(PB, 0)} = ${F(m.nB, 0)} million shares. Its holders may receive at most its value plus all synergies, ${F(PB, 0)} + ${F(S, 0)} / ${F(m.nB, 0)} = ${F(m.maxCash)} per share, paid in ${A} shares at ${F(PA, 0)}: ${F(m.maxCash)} / ${F(PA, 0)} = ${b(F(m.ratio, 4))} (equivalently (${F(PB, 0)}/${F(PA, 0)}) × (1 + ${F(S, 0)}/${F(VB, 0)})).`)),
      q(`What is the maximum price per share ${A} would be willing to pay in a cash offer?`, [num('Maximum cash price', m.maxCash, c.u)],
        p(`${F(PB, 0)} + ${F(S, 0)} / ${F(m.nB, 0)} = ${b(F(m.maxCash))}: at that price ${A}’s shareholders keep none of the synergies.`)),
      q(`${A} offers ${c.one(cash)} per share in cash instead. What is the NPV of the acquisition for ${A}’s shareholders?`, [num('NPV for the bidder', npvA, c.m)],
        p(`Premium ${F(cash)} − ${F(PB, 0)} = ${F(cash - PB)} on ${F(m.nB, 0)} million shares, ${F((cash - PB) * m.nB)}; ${A} keeps ${F(S, 0)} − ${F((cash - PB) * m.nB)} = ${b(F(npvA))} of the synergies.`)),
    ],
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Sample exam problems
// ---------------------------------------------------------------------------------------------------------------

/** SkyHaven: FCF of a division from its balance sheet, NPV of buying it, APV with a loan schedule, constant leverage. */
export function skyModel(i: { inv: number; ar: number; ppe: number; ap: number; ebit: number; g: number; capexPct: number; depPct: number; tau: number; price: number; loss: number; lossYears: number; rf: number; mrp: number; bU: number; loan: number; repay: number[]; dv: number }) {
  const nwc0 = i.inv + i.ar - i.ap, ebit1 = i.ebit * (1 + i.g), capex = i.capexPct * i.ppe, dep = i.depPct * i.ppe, dNwc = i.g * nwc0;
  const fcf = ebit1 * (1 - i.tau) + dep - capex - dNwc;
  const rU = i.rf + i.bU * i.mrp, V = fcf / (rU - i.g), lossAt = i.loss * (1 - i.tau);
  const pvLoss = (r: number) => sum(Array.from({ length: i.lossYears }, (_, t) => lossAt / (1 + r) ** (t + 1)));
  const npv = V - i.price - pvLoss(rU);
  const debt: number[] = [i.loan];
  i.repay.forEach(x => debt.push(debt[debt.length - 1] - x));
  const ts = i.repay.map((_, t) => i.tau * i.rf * debt[t]), pvts = sum(ts.map((x, t) => x / (1 + i.rf) ** (t + 1)));
  const wacc = rU - i.dv * i.tau * i.rf, VL = fcf / (wacc - i.g), VLnet = VL - pvLoss(wacc);
  return { nwc0, ebit1, capex, dep, dNwc, fcf, rU, V, lossAt, pvLossU: pvLoss(rU), npv, debt, ts, pvts, apv: npv + pvts, wacc, VL, pvLossW: pvLoss(wacc), npvL: VLnet - i.price, D0: i.dv * VLnet };
}

/** Sample exam problem 1: SkyHaven Airways buys a cargo division. */
export function caseSky(): Case {
  for (;;) {
    const name = co(['Airways', 'Airlines']), seller = co(['Air', 'Aviation']), fee = rint(2, 6);
    const inv = rint(8, 25), ar = rint(10, 30), ppe = rint(50, 120), ap = rint(5, Math.min(inv + ar - 5, 20)), ebit = rint(30, 80);
    const g = pick([0.02, 0.03, 0.04, 0.05]), depPct = pick([0.05, 0.06, 0.08]), capexPct = +(depPct + g).toFixed(4), tau = pick([0.25, 0.3, 0.35]);
    const rf = rstep(0.03, 0.05, 0.005), mrp = rstep(0.04, 0.06, 0.005), bU = rstep(0.9, 1.4, 0.05), loss = rint(10, 30), lossYears = pick([2, 2, 3]);
    const loan = roundTo(rstep(150, 350, 10), 10), inst = roundTo(loan * rstep(0.1, 0.25, 0.05), 10), dv = pick([0.4, 0.5, 0.5, 0.6]);
    const repay = [inst, inst, loan - 2 * inst];
    const base = skyModel({ inv, ar, ppe, ap, ebit, g, capexPct, depPct, tau, price: 0, loss, lossYears, rf, mrp, bU, loan, repay, dv });
    if (base.rU - g < 0.03 || base.fcf <= 0) continue;
    const price = roundTo(base.V * rstep(0.8, 1.02, 0.01), 1);
    const m = skyModel({ inv, ar, ppe, ap, ebit, g, capexPct, depPct, tau, price, loss, lossYears, rf, mrp, bU, loan, repay, dv });
    if (Math.abs(m.npv) < 2 || loan > m.VL) continue;
    const intro = p(`It is 1 January. As CEO of ${name}, a passenger airline, you have long considered expanding into cargo. You paid consultants $${fee} million to identify opportunities, and they found an excellent candidate: the cargo division of ${seller}. Its balance sheet items at the end of last year (in $ million):`) +
      table(['Item', '$m'], [['Inventory', F(inv, 0)], ['Accounts receivable', F(ar, 0)], ['Net PPE', F(ppe, 0)], ['Accounts payable', F(ap, 0)]]) +
      p(`The division’s EBIT last year was $${ebit} million, expected to grow at ${Pc(g)} a year indefinitely; net working capital and net PPE grow at the same rate. New asset purchases and depreciation are ${Pc(capexPct)} and ${Pc(depPct)} of the opening net PPE each year. The tax rate is ${Pc(tau)}. Amounts in millions of dollars. ${PROB_NOTE}`);
    const lossTxt = `${lossYears === 2 ? 'two' : 'three'} years`;
    return {
      fam: 'exam.sky', title: `${name}: acquiring a cargo division`, intro, qs: [
        q('Calculate the free cash flow the cargo division is expected to generate this year.', [num('Free cash flow', m.fcf, '$m')],
          p(`EBIT ${ebit} × ${F(1 + g, 2)} = ${F(m.ebit1)}, after tax ${F(m.ebit1 * (1 - tau))}. Depreciation ${Fs(depPct)} × ${ppe} = ${F(m.dep)}; new assets ${Fs(capexPct)} × ${ppe} = ${F(m.capex)}. NWC = ${inv} + ${ar} − ${ap} = ${F(m.nwc0, 0)} grows by ${Pc(g)}: ΔNWC = ${F(m.dNwc)}.`) +
          p(`FCF = ${F(m.ebit1 * (1 - tau))} + ${F(m.dep)} − ${F(m.capex)} − ${F(m.dNwc)} = ${b(F(m.fcf))}.`)),
        q(`The consultants have been paid. You consider offering $${price} million for the division. Advisors warn that frequent flyers would see the deal as a deprioritisation of passenger service, cutting the EBIT of your existing business by $${loss} million a year for the next ${lossTxt}. The risk-free rate is ${Pc(rf)}, the market risk premium ${Pc(mrp)} and the airline industry’s unlevered beta ${Fs(bU)}. Should you make the offer? What is its NPV?`,
          [num('NPV (all-equity)', m.npv, '$m'), mcFixed(['Make the offer', 'Do not make the offer'], m.npv > 0 ? 0 : 1)],
          p(`r<sub>U</sub> = ${Pc(rf)} + ${Fs(bU)} × ${Pc(mrp)} = ${Pf(m.rU)}. Division: ${F(m.fcf)} / (${Fs(m.rU, 4)} − ${Fs(g)}) = ${F(m.V)}.`) +
          p(`Lost EBIT after tax ${loss} × ${Fs(1 - tau)} = ${F(m.lossAt)} a year for ${lossYears} years, PV ${F(m.pvLossU)}. The $${fee} million fee is sunk. NPV = ${F(m.V)} − ${price} − ${F(m.pvLossU)} = ${b(F(m.npv))}: ${m.npv > 0 ? 'make the offer' : 'do not make it'}.`)),
        q(`The CFO proposes funding part of the deal with a $${loan} million loan taken out today: $${inst} million is repaid at the end of each of the first two years and the rest at the end of the third, with interest paid as it accrues. The debt is risk free and does not affect the existing debt. What is the value of the acquisition with this funding?`,
          [num('PV of the interest tax shields', m.pvts, '$m'), num('APV', m.apv, '$m')],
          p(`Debt outstanding during years 1–3: ${m.debt.slice(0, 3).map(x => F(x, 0)).join(', ')}. Tax shields τ × r<sub>f</sub> × D: ${m.ts.map(x => F(x, 3)).join(', ')}, discounted at ${Pc(rf)} (predetermined debt): ${b(F(m.pvts))}. APV = ${F(m.npv)} + ${F(m.pvts)} = ${b(F(m.apv))}.`)),
        q(`What would the incremental NPV be if ${name} instead financed the deal with debt at ${Pc(dv)} of value, kept constant indefinitely (risk-free debt, existing debt unaffected)? How much debt should it raise today?`,
          [num('WACC', m.wacc * 100, 'pct', 3), num('Incremental NPV', m.npvL, '$m'), num('Debt raised today', m.D0, '$m')],
          p(`WACC = r<sub>U</sub> − d × τ × r<sub>D</sub> = ${Fs(m.rU, 4)} − ${Fs(dv)} × ${Fs(tau)} × ${Fs(rf, 3)} = ${b(Pf(m.wacc, 3))}. Division ${F(m.fcf)} / (${Fs(m.wacc, 5)} − ${Fs(g)}) = ${F(m.VL)}; lost EBIT at the WACC ${F(m.pvLossW)}. Value of the deal’s cash flows ${F(m.VL - m.pvLossW)}.`) +
          p(`NPV = ${F(m.VL - m.pvLossW)} − ${price} = ${b(F(m.npvL))}. Debt: ${Fs(dv)} × ${F(m.VL - m.pvLossW)} = ${b(F(m.D0))}.`)),
      ],
    };
  }
}

/** Startups with two types (EcoVale): NPVs, stakes after pooled equity or debt, the choice of security. */
export function startupModel(i: { p: number; GH: number; GL: number; FH: number; FL: number; I: number; q: number }) {
  const EG = i.p * i.GH + (1 - i.p) * i.GL, EF = i.p * i.FH + (1 - i.p) * i.FL, pooled = i.q * EG + (1 - i.q) * EF, alpha = i.I / pooled;
  const face = solveFace([i.GH, i.GL, i.FH, i.FL], [i.q * i.p, i.q * (1 - i.p), (1 - i.q) * i.p, (1 - i.q) * (1 - i.p)], i.I);
  const keep = (H: number, L: number) => i.p * Math.max(0, H - face) + (1 - i.p) * Math.max(0, L - face);
  return { EG, EF, npvG: EG - i.I, npvF: EF - i.I, pooled, alpha, eqG: (1 - alpha) * EG, eqF: (1 - alpha) * EF, face, dG: keep(i.GH, i.GL), dF: keep(i.FH, i.FL) };
}

/** Sample exam problem 2: green and flashy startups. */
export function caseStartup(): Case {
  for (;;) {
    const pS = pick([0.5, 0.6, 0.7]), I = rstep(8, 25, 0.1), GH = rstep(30, 70, 1), FH = rstep(15, GH - 8, 1), GL = rstep(6, 20, 1), FL = rstep(3, GL - 2, 1), qG = pick([0.2, 0.3, 0.4, 0.5]);
    const m = startupModel({ p: pS, GH, GL, FH, FL, I, q: qG });
    if (m.npvF <= 1 || !(m.face > FL && m.face < FH - 1) || m.dG <= m.eqG + 0.3 || m.dF >= m.eqF || Math.abs(m.face - GL) < 0.3) continue;
    const market = pick(['plant-based meat', 'vertical farming', 'oat milk', 'insect protein']), region = pick(['EcoVale', 'Greenmoor', 'Leafton']);
    const intro = p(`A new market for ${market} is opening in ${region}, attracting two types of startups: “green” startups focus on quality and sustainability, “flashy” startups aim for quick profits with lower standards. Both types reach a successful state next year with probability ${Pc(pS)}; then green startups are worth $${F(GH, 0)} million and flashy ones $${F(FH, 0)} million. With the remaining ${Pc(1 - pS)}, green startups end up worth $${F(GL, 0)} million and flashy ones $${F(FL, 0)} million.`) +
      p(`Each startup requires an initial investment of $${F(I, 1)} million. The discount rate is zero, there are no taxes or bankruptcy costs, and everyone has a one-year horizon. Amounts in millions of dollars.`);
    const mid = p(`Entrepreneurs have no capital and seek outside financing. They know their own type; outsiders do not and assign a ${Pc(qG)} probability to a startup being green.`);
    return {
      fam: 'exam.startup', title: `${region}: green and flashy startups`, intro, qs: [
        q('What is the NPV of launching a green startup, and of launching a flashy startup?', [num('NPV, green', m.npvG, '$m'), num('NPV, flashy', m.npvF, '$m')],
          p(`Green ${Fs(pS)} × ${F(GH, 0)} + ${Fs(1 - pS)} × ${F(GL, 0)} − ${F(I, 1)} = ${F(m.EG)} − ${F(I, 1)} = ${b(F(m.npvG))}. Flashy ${F(m.EF)} − ${F(I, 1)} = ${b(F(m.npvF))}.`)),
        q(mid + p('Debt is temporarily banned, so entrepreneurs issue equity, and investors infer nothing from the choice. What is the value of a green entrepreneur’s stake after raising equity, and of a flashy entrepreneur’s? Compare with the NPVs.'),
          [num('Green stake', m.eqG, '$m'), num('Flashy stake', m.eqF, '$m'), mc(['Green entrepreneurs get less than their NPV and flashy ones more', 'Both get exactly their NPV', 'Green entrepreneurs get more than their NPV and flashy ones less', 'Both get less than their NPV'])],
          p(`Investors value a startup at the average ${Fs(qG)} × ${F(m.EG)} + ${Fs(1 - qG)} × ${F(m.EF)} = ${F(m.pooled)} and ask α = ${F(I, 1)} / ${F(m.pooled)} = ${F(m.alpha, 4)}. Green keeps ${F(1 - m.alpha, 4)} × ${F(m.EG)} = ${b(F(m.eqG))} (< ${F(m.npvG)}), flashy ${F(1 - m.alpha, 4)} × ${F(m.EF)} = ${b(F(m.eqF))} (> ${F(m.npvF)}): green equity is underpriced.`)),
        q('Now equity is banned instead and entrepreneurs issue debt, again with investors inferring nothing. What face value must be promised, and what are the green and the flashy entrepreneurs’ stakes worth?',
          [num('Face value', m.face, '$m'), num('Green stake', m.dG, '$m'), num('Flashy stake', m.dF, '$m')],
          p(`The debt is repaid when a startup succeeds and takes everything when it fails: ${Fs(pS)} × F + ${Fs(1 - pS)} × (${Fs(qG)} × min(F, ${F(GL, 0)}) + ${Fs(1 - qG)} × ${F(FL, 0)}) = ${F(I, 1)}, so F = ${b(F(m.face))}.`) +
          p(`Green: ${Fs(pS)} × (${F(GH, 0)} − ${F(m.face)})${GL > m.face ? ` + ${Fs(1 - pS)} × (${F(GL, 0)} − ${F(m.face)})` : ''} = ${b(F(m.dG))}; flashy: ${Fs(pS)} × (${F(FH, 0)} − ${F(m.face)}) = ${b(F(m.dF))}. Debt is less mispriced, so both stakes are closer to the NPVs.`)),
        q('All bans are lifted. Which source of funding will green entrepreneurs choose, and which will flashy entrepreneurs choose?',
          [mc(['Both issue debt: green ones because debt is less underpriced, flashy ones to avoid revealing their type', 'Green ones issue debt and flashy ones issue equity, and both keep the pooled prices', 'Both issue equity', 'Green ones issue equity and flashy ones issue debt'])],
          p(`Green entrepreneurs prefer debt (${F(m.dG)} > ${F(m.eqG)}). Anyone issuing equity would then be recognised as flashy and get only the fair price, i.e. the NPV ${F(m.npvF)}, less than the ${F(m.dF)} from pooled debt. So flashy entrepreneurs issue debt too: the pecking order.`)),
      ],
    };
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Sample exam short questions
// ---------------------------------------------------------------------------------------------------------------

/** An m-for-n rights issue: price after the issue and the value of the rights. */
export function rightsMnModel(i: { N: number; P0: number; m: number; n: number; X: number; hold: number }) {
  const post = (i.n * i.P0 + i.m * i.X) / (i.n + i.m), right = i.P0 - post;
  return { post, right, sale: i.hold * right, raised: i.N * i.m / i.n * i.X, newSh: i.N * i.m / i.n };
}

/** Short question 1: AlphaSteel's 3-for-7 rights issue. */
export function caseRightsMn(): Case {
  for (;;) {
    const name = co(['Steel', 'Metals', 'Mining']), c = cur(pick(['€', '$'])), [m, n] = pick([[1, 4], [1, 5], [2, 5], [3, 7], [1, 3], [3, 10], [2, 7]]);
    const N = rint(5, 40), P0 = rstep(20, 90, 1), X = roundTo(P0 * rstep(0.6, 0.9, 0.05), 1), hold = pick([100, 200, 300, 500, 700, 1000]);
    if (X >= P0) continue;
    const r = rightsMnModel({ N, P0, m, n, X, hold });
    const intro = p(`${name} has ${N} million shares outstanding, trading at ${c.one(P0, 0)} per share. It announces a ${m}-for-${n} rights issue: ${m} new share${m > 1 ? 's' : ''} for every ${n} shares currently held, at a subscription price of ${c.one(X, 0)}. There are no market frictions, and all shareholders either exercise or sell their rights. ${inMil(c)}`);
    return {
      fam: 'short.rights', title: `${name}: a ${m}-for-${n} rights issue`, intro, qs: [
        q('How much does the rights issue raise?', [num('Money raised', r.raised, c.m)],
          p(`${N} × ${m}/${n} = ${F(r.newSh, 3)} million new shares × ${F(X, 0)} = ${b(F(r.raised))}.`)),
        q('Calculate the share price after the rights issue has taken place.', [num('Share price after', r.post, c.u)],
          p(`For every ${n} old shares worth ${F(P0, 0)} each, ${m} new one${m > 1 ? 's' : ''} at ${F(X, 0)}: (${n} × ${F(P0, 0)} + ${m} × ${F(X, 0)}) / ${n + m} = ${F(n * P0 + m * X, 0)} / ${n + m} = ${b(F(r.post))}.`)),
        q(`A shareholder owns ${hold} shares before the rights issue. How much can they sell all their rights for if they decide not to subscribe?`, [num('Value of one right', r.right, c.u), num('Proceeds from selling the rights', r.sale, c.u)],
          p(`A right is worth what the share loses: ${F(P0, 0)} − ${F(r.post)} = ${b(F(r.right))} (check: ${n} rights buy ${m} share${m > 1 ? 's' : ''} worth ${F(r.post)} at ${F(X, 0)}: ${m} × (${F(r.post)} − ${F(X, 0)}) / ${n} = ${F(m * (r.post - X) / n)}). ${hold} rights sell for ${b(F(r.sale))}, which keeps the shareholder’s wealth at ${hold} × ${F(P0, 0)}.`)),
      ],
    };
  }
}

/** Invest now in a perpetuity or wait a year for three scenarios; the indifference probability of the extreme scenarios. */
export function waitModel(i: { I: number; C0: number; C: [number, number, number]; p: [number, number, number]; r: number }) {
  const now = i.C0 / i.r - i.I, val = i.C.map(x => Math.max(0, x / i.r - i.I));
  const wait = sum(val.map((v, k) => i.p[k] * v)) / (1 + i.r);
  // Optimistic and pessimistic each with probability q, moderate 1 − 2q: wait(q) = [q(v0 + v2) + (1 − 2q) v1] / (1 + r) = now.
  const qStar = ((1 + i.r) * now - val[1]) / (val[0] + val[2] - 2 * val[1]);
  return { now, val, wait, qStar };
}

/** Short question 2: Medigenix, invest now or wait one year. */
export function caseWait(): Case {
  for (;;) {
    const name = co(['Pharma', 'Biotech', 'Therapeutics']), c = cur(pick(['€', '$'])), r = pick([0.04, 0.05, 0.06]), I = roundTo(rstep(50, 200, 10), 10);
    const C0 = roundTo(I * r * rstep(1.05, 1.4, 0.05), 0.5), C1 = C0, dlt = roundTo(C0 * rstep(0.2, 0.5, 0.05), 0.5);
    const C: [number, number, number] = [C1 + dlt, C1, C1 - dlt], pO = pick([0.2, 0.25, 0.3]), pP = pick([0.2, 0.25, 0.3]);
    const pr: [number, number, number] = [pO, +(1 - pO - pP).toFixed(2), pP];
    const m = waitModel({ I, C0, C, p: pr, r });
    if (C[2] / r >= I || Math.abs(m.wait - m.now) < 0.04 * m.now || !(m.qStar > 0.005 && m.qStar < 0.45) || m.now <= 0) continue;
    const intro = p(`${name} holds a patent for a new drug and is deciding whether to invest in production facilities now or wait one year to learn more about market conditions. The facilities cost ${c.mil(I, 0)} either way.`) + ul([
      `If ${name} invests today, the annual cash flows are expected to be ${c.mil(C0, 1)} indefinitely, starting next year.`,
      `If it waits one year, the cash flows from year 2 onwards depend on competitors’ activity: optimistic ${c.mil(C[0], 1)} indefinitely (probability ${Pc(pr[0])}), moderate ${c.mil(C[1], 1)} (probability ${Pc(pr[1])}), pessimistic ${c.mil(C[2], 1)} (probability ${Pc(pr[2])}).`,
    ]) + p(`If ${name} does not launch within the year, the opportunity expires. Shareholders are risk neutral and the risk-free rate is ${Pc(r)}. ${inMil(c)} ${PROB_NOTE}`);
    const vt = (k: number) => `${F(C[k], 1)} / ${Fs(r)} − ${F(I, 0)} = ${F(C[k] / r - I)}${C[k] / r - I < 0 ? ', so do not invest (0)' : ''}`;
    return {
      fam: 'short.wait', title: `${name}: invest now or wait a year`, intro, qs: [
        q(`Should ${name} invest today or wait to invest next year?`, [num('NPV of investing today', m.now, c.m), num('Value of waiting (today)', m.wait, c.m), mcFixed(['Invest today', 'Wait one year'], m.now >= m.wait ? 0 : 1)],
          p(`Today: ${F(C0, 1)} / ${Fs(r)} − ${F(I, 0)} = ${b(F(m.now))}. In one year, per scenario: ${[0, 1, 2].map(vt).join('; ')}.`) +
          p(`Waiting today: (${pr.map((x, k) => `${Fs(x)} × ${F(m.val[k])}`).join(' + ')}) / ${F(1 + r, 2)} = ${b(F(m.wait))}. ${m.now >= m.wait ? 'Invest today' : 'Wait'}.`)),
        q('Suppose instead the optimistic and pessimistic scenarios are equally likely, with the moderate scenario taking the remaining probability. What probability of the pessimistic scenario makes the company indifferent between investing today and waiting?', [num('Probability of the pessimistic scenario', m.qStar * 100, 'pct')],
          p(`With probability q for each extreme: [q × ${F(m.val[0])} + (1 − 2q) × ${F(m.val[1])} + q × ${F(m.val[2])}] / ${F(1 + r, 2)} = ${F(m.now)}. So q = (${F(1 + r, 2)} × ${F(m.now)} − ${F(m.val[1])}) / (${F(m.val[0])} + ${F(m.val[2])} − 2 × ${F(m.val[1])}) = ${b(Pf(m.qStar))}. Above it waiting is worth more: the option protects against the pessimistic case.`)),
      ],
    };
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Sample quiz
// ---------------------------------------------------------------------------------------------------------------

/** True-or-false statements of the online quiz, each followed by a variant: [statement, true?, why]. */
export const TF: [string, boolean, string][] = [
  ['Callable bonds protect the issuing firm from a drop in interest rates.', true, 'If rates fall, the firm can call the bonds at the call price and refinance more cheaply.'],
  ['Callable bonds protect the bondholders from a drop in interest rates.', false, 'The call option belongs to the issuer: when rates fall the bonds are called away just when they would be worth more.'],
  ['New shareholders are the ones who lose the most from the underpricing of an IPO.', false, 'New shareholders buy below the first-day value and gain; the original shareholders bear the cost.'],
  ['The original shareholders bear the cost of IPO underpricing.', true, 'Their shares are diluted by new shares sold below value.'],
  ['The NPV method leads to the same investment decisions whether it is applied to discounted cash flows or to discounted profits.', false, 'Profits include non-cash items (depreciation) and ignore timing (capital expenditure, working capital); only cash flows give the right NPV.'],
  ['The NPV of a project should be computed from its free cash flows, not from its accounting profits.', true, 'Value comes from cash: depreciation is not paid out, capital expenditure and working capital are.'],
  ['In the presence of information asymmetry, the NPV of financial transactions may deviate from zero.', true, 'Securities are priced at the pooled value, so good types sell below and bad types above their true value.'],
  ['In the presence of information asymmetry, every financial transaction still has an NPV of zero for the issuer.', false, 'Mispricing makes the financing itself a positive- or negative-NPV transaction.'],
  ['Deciding to continue or drop a project based on the return on the initial investment, rather than on the recoverable or remaining value, is an example of the sunk cost fallacy.', true, 'The initial investment is spent either way; only future cash flows against what can still be recovered matter.'],
  ['When deciding whether to continue a project, the money already invested in it should be compared with its future cash flows.', false, 'The money already spent is sunk; compare future cash flows with what could be recovered now.'],
  ['The APV method values the tax shields from debt separately, whereas the WACC method incorporates these effects directly into the discount rate.', true, 'APV = unlevered value + PV(tax shields); the WACC lowers the discount rate by the after-tax cost of debt.'],
  ['The APV method incorporates the tax shields from debt into the discount rate, whereas the WACC method values them separately.', false, 'It is the other way round.'],
  ['Compared with external equity financing, the fixed payments resulting from debt financing demotivate entrepreneurs from exerting high effort.', false, 'With debt the entrepreneur keeps everything above the face value, so she gains more from effort than with an equity stake.'],
  ['Debt financing can give an entrepreneur stronger effort incentives than outside equity.', true, 'She keeps the whole upside above the fixed payment.'],
  ['The winner’s curse implies that investors who win the bid in an IPO are likely to have overpaid.', true, 'You get large allocations mainly in the IPOs informed investors avoid, the overpriced ones.'],
  ['The winner’s curse implies that uninformed IPO investors earn the average first-day return.', false, 'They are rationed in the good IPOs and filled in the bad ones, so they earn less than the average.'],
];

/** Money left on the table: shares sold times the gap between the first-day close and the offer price. */
export const moneyLeft = (shares: number, offer: number, close: number) => shares * (close - offer);

/** The quiz: true or false, money left on the table, the price of a right. */
export function caseQuiz(): Case {
  const c = cur('$'), items = shuffle(Array.from({ length: TF.length / 2 }, (_, k) => TF[2 * k + (chance(0.5) ? 0 : 1)])).slice(0, 7);
  const firm = pick(['Bumble', 'Arcadia', 'Lumen', 'Northwind', 'Quillo']), sh = rint(20, 80), offer = rstep(15, 50, 1), open = roundTo(offer * rstep(1.2, 1.8, 0.01), 0.01), close = roundTo(open * rstep(0.9, 1.1, 0.01), 0.01);
  const ml = moneyLeft(sh, offer, close);
  const nR = pick([4, 5, 10]), NR = rint(4, 20), PR = rstep(20, 60, 1), XR = roundTo(PR * rstep(0.6, 0.85, 0.05), 1), rr = rightsMnModel({ N: NR, P0: PR, m: 1, n: nR, X: XR, hold: 1 });
  const qs: CaseQ[] = items.map(([s, t, why]) => q(`True or false: ${s}`, [tf(t)], p(`${b(t ? 'True' : 'False')}. ${why}`)));
  qs.splice(3, 0, q(`Using the data below, compute the money left on the table in the IPO of ${firm}.` + table(['', firm], [['Shares offered (million)', F(sh, 0)], ['Offer price', c.one(offer)], ['First-day opening price', c.one(open)], ['First-day closing price', c.one(close)]]),
    [num('Money left on the table', ml, '$m')], p(`Shares sold × (first-day close − offer price) = ${sh} × (${F(close)} − ${F(offer)}) = ${b(F(ml))} million. The opening price is not used: the close is the market’s value at the end of the first day.`)));
  qs.push(q(`${co()} currently has ${NR} million shares outstanding at a price of $${F(PR, 0)} per share and has announced a rights issue: every shareholder receives one right per share, and ${nR} rights buy one new share at $${F(XR, 0)}. Assuming all rights are exercised, what is the price of a right?`,
    [num('Price of a right', rr.right, '$')], p(`Price after the issue (${nR} × ${F(PR, 0)} + ${F(XR, 0)}) / ${nR + 1} = ${F(rr.post)}; a right is worth ${F(PR, 0)} − ${F(rr.post)} = ${b(F(rr.right))}, i.e. (${F(rr.post)} − ${F(XR, 0)}) / ${nR}.`)));
  return { fam: 'quiz.tf', title: 'Online quiz: a selection of questions', intro: p('Questions in the style of last year’s online quiz. Amounts in millions of dollars where the question says so.'), qs };
}

/** Ilex: free cash flows of a four-year project with sales growth, NWC tied to next year's sales and a resale value. */
export function ilexModel(i: { I: number; S1: number; g: number; cogs: number; sga: number; T: number; resale: number; nwc: number; tau: number; rent: number; r: number }) {
  const S = Array.from({ length: i.T + 1 }, (_, t) => (t === 0 ? 0 : i.S1 * (1 + i.g) ** (t - 1)));
  const NWC = Array.from({ length: i.T + 1 }, (_, t) => (t < i.T ? i.nwc * S[t + 1] : 0));
  const dep = i.I / i.T, ebit = S.map((s, t) => (t === 0 ? 0 : s * (1 - i.cogs) - i.sga - dep));
  const fcf = S.map((_, t) => t === 0 ? -i.I - NWC[0] : ebit[t] * (1 - i.tau) + dep - (NWC[t] - NWC[t - 1]) + (t === i.T ? i.resale * (1 - i.tau) : 0));
  const cfNpv = fcf.map((x, t) => (t === 0 ? x : x - i.rent));
  const npv = sum(cfNpv.map((x, t) => x / (1 + i.r) ** t));
  return { S, NWC, dep, ebit, fcf, cfNpv, npv };
}

/** The quiz's free cash flow exercise: Ilex Ltd's healthy snacks line. */
export function caseIlex(): Case {
  for (;;) {
    const I = roundTo(rstep(200, 600, 10), 10), T = pick([3, 4, 4, 5]), S1 = roundTo(I * rstep(1.5, 2.5, 0.05), 10), g = pick([0.02, 0.03, 0.04]);
    const cogs = pick([0.6, 0.65, 0.7]), sga = roundTo(S1 * rstep(0.08, 0.14, 0.01), 5), resale = roundTo(I * rstep(0.1, 0.25, 0.01), 5), nwc = pick([0.08, 0.1, 0.12]), tau = pick([0.25, 0.3, 0.35]);
    const rent = rint(2, 6), rOwn = pick([0.09, 0.1, 0.11]), rInd = +(rOwn + pick([0.02, 0.03, 0.04])).toFixed(2);
    const m = ilexModel({ I, S1, g, cogs, sga, T, resale, nwc, tau, rent, r: rInd });
    if (m.ebit.slice(1).some(x => x <= 0) || Math.abs(m.npv) < 1 || Math.abs(m.npv) > 0.25 * I) continue;
    const firm = co(['Ltd', 'Pharma', 'Health']), t2 = Math.min(2, T - 1);
    const intro = p(`${firm}, a pharmaceutical firm, plans to expand into food and drinks with a healthy snacks line. The project costs $${F(I, 0)}m to set up today. It is expected to generate extra sales of $${F(S1, 0)}m in one year, growing at ${Pc(g)} a year. Manufacturing costs (COGS) are ${Pc(cogs)} of sales, and other operating expenses (SG&A) are $${F(sga, 0)}m every year until the end of the project.`) +
      p(`${firm} expects to use the line for ${T} years; at the end (t = ${T}) it can resell it for $${F(resale, 0)}m. The set-up cost is depreciated straight-line to zero over the ${T} years. Net working capital is ${Pc(nwc)} of next year’s sales. The corporate tax rate is ${Pc(tau)}. Amounts in millions of dollars.`);
    const ebitTxt = (t: number) => `EBIT = ${F(m.S[t])} × ${Fs(1 - cogs)} − ${F(sga, 0)} − ${F(m.dep)} = ${F(m.ebit[t])}`;
    const fcfTxt = (t: number) => `${ebitTxt(t)}; FCF = ${F(m.ebit[t])} × ${Fs(1 - tau)} + ${F(m.dep)} − (${F(m.NWC[t])} − ${F(m.NWC[t - 1])})${t === T ? ` + ${F(resale, 0)} × ${Fs(1 - tau)}` : ''} = ${b(F(m.fcf[t]))}`;
    return {
      fam: 'quiz.ilex', title: `${firm}: free cash flows of a new product line`, intro, qs: [
        q('What is the free cash flow of the project at time 0?', [num('FCF at t = 0', m.fcf[0], '$m')],
          p(`Set-up cost plus the working capital needed for next year’s sales: −${F(I, 0)} − ${Fs(nwc)} × ${F(S1, 0)} = ${b(F(m.fcf[0]))}.`)),
        q(`What is the free cash flow expected ${t2 === 1 ? 'one year' : 'two years'} from now (t = ${t2})?`, [num(`FCF at t = ${t2}`, m.fcf[t2], '$m')],
          p(`Sales ${F(m.S[t2])}; NWC rises from ${F(m.NWC[t2 - 1])} to ${Fs(nwc)} × ${F(m.S[t2 + 1])} = ${F(m.NWC[t2])}. ${fcfTxt(t2)}.`)),
        q('What is the free cash flow at the end of the last year of operations?', [num(`FCF at t = ${T}`, m.fcf[T], '$m')],
          p(`Sales ${F(m.S[T])}; all working capital (${F(m.NWC[T - 1])}) is recovered, and the line is sold for ${F(resale, 0)}, fully taxable since its book value is zero. ${fcfTxt(T)}.`)),
        q(`${firm} will also use a currently unused warehouse; similar warehouses earn an after-tax rent of $${rent}m a year, with the same systematic risk as the product line. The unlevered cost of capital of ${firm}’s current operations is ${Pc(rOwn)}; for competitors in healthy snacks it is ${Pc(rInd)}. Calculate the NPV of the project.`,
          [num('NPV', m.npv, '$m')],
          p(`The lost rent is an opportunity cost of ${rent} in years 1 to ${T}. Discount at the snacks industry’s ${Pc(rInd)}, the risk of the project, not ${firm}’s own ${Pc(rOwn)}. Cash flows: ${m.cfNpv.map(x => F(x)).join(', ')}.`) +
          p(`NPV = ${m.cfNpv.map((x, t) => (t ? `${F(x)} / ${F(1 + rInd, 2)}${t > 1 ? `<sup>${t}</sup>` : ''}` : F(x))).join(' + ')} = ${b(F(m.npv))}.`)),
        q('Which of these should be left out of the project’s cash flows?', [mc(['The interest on any debt used to finance the project', 'The working capital tied up in inventory', 'The after-tax rent the warehouse could earn', 'The resale value of the line at the end'])],
          p('Financing costs are captured in the discount rate (or in APV), not in the free cash flows; working capital, opportunity costs and the resale value are all incremental cash flows.')),
      ],
    };
  }
}

/* Exercise sheets on capital budgeting and real options (Investment and Financing Decisions): Problem Set 4 (FCF with
   excess cash, The Office, Abbott Industries) and the real-options practice exercises (To Book or Not to Book,
   Strategic Entry Decision, Flowline Supply Co., Evaluating an Acquisition Offer). Numbers come from the lecture
   generators' draws (../generators.ts, ../gen5.ts); the cases follow the sheets' wording and order. */
import { chance, co, roundTo, rstep } from '@/lib/engine/gen-helpers';
import type { Case } from '@/lib/extra-cases';
import * as G from '../generators';
import * as G5 from '../gen5';
import { F, Fs, PROB_NOTE, Pc, Pf, b, cur, inMil, mc, mcFixed, num, p, q, table, ul } from './kit';

// ---------------------------------------------------------------------------------------------------------------
// Problem Set 4
// ---------------------------------------------------------------------------------------------------------------

/** 1. FCF calculation: free cash flow from the statements, with excess cash taken out of working capital. */
export function caseFcfCash(): Case {
  let d: ReturnType<typeof G.fsDraw>, x25 = 0, x26 = 0;
  for (;;) {
    d = G.fsDraw();
    x25 = roundTo(d.b25.cash * rstep(0.3, 0.8, 0.05), 100); x26 = roundTo(d.b26.cash * rstep(0.3, 0.8, 0.05), 100);
    if (x25 > 0 && x26 > 0 && x25 < d.b25.cash - 200 && x26 < d.b26.cash - 200 && x25 !== x26) break;
  }
  const name = co(), e = (x: number) => F(x, 0), a = d.b25, z = d.b26;
  const n25 = d.nwc25 - x25, n26 = d.nwc26 - x26, dn = n26 - n25, ut = d.tax * d.ebit, fcf = d.ebitda - ut - d.capex - dn;
  const intro = p(`${name}’s financial statements are below. Its excess cash amounted to €${e(x25)} on 31 December 2025 and is expected to be as high as €${e(x26)} on 31 December 2026. In 2026 it pays €${e(d.capex)} for new buildings and computers and €${e(d.div)} in dividends. Amounts in euros.`) +
    table(['Balance sheet (€)', '2025', '2026 (pro forma)'], [
      ['Cash and cash equivalents', e(a.cash), e(z.cash)], ['Inventory', e(a.inv), e(z.inv)], ['Accounts receivable', e(a.ar), e(z.ar)],
      ['Buildings', e(a.bld), e(z.bld)], ['Computer equipment', e(a.comp), e(z.comp)], ['<b>Total assets</b>', e(a.tot), e(z.tot)],
      ['Accounts payable', e(a.ap), e(z.ap)], ['Short-term debt', e(a.std), e(z.std)], ['Loans', e(a.loans), e(z.loans)],
      ['Paid-in capital', e(a.pic), e(a.pic)], ['Retained earnings', e(a.re), e(z.re)], ['<b>Total liabilities and equity</b>', e(a.tot), e(z.tot)],
    ]) + table(['Income statement 2026 (€)', ''], [
      ['Revenue', e(d.rev)], ['Cost of goods sold', e(d.cogs)], ['Other operating expenses', e(d.opex)], ['EBITDA', e(d.ebitda)], ['Depreciation', e(d.dep)],
      ['EBIT', e(d.ebit)], ['Interest expense', e(d.int)], ['Taxable income', e(d.ti)], ['Taxes', e(d.taxes)], ['Net income', e(d.ni)],
    ]);
  return {
    fam: 'ps4.fcf', title: `${name}: free cash flow with excess cash`, intro, qs: [
      q('What is the operating net working capital at the end of 2025 and at the end of 2026?', [num('NWC 2025', n25, '€', 0), num('NWC 2026', n26, '€', 0)],
        p(`Operating cash (cash minus excess cash) + inventory + receivables − payables. 2025: (${e(a.cash)} − ${e(x25)}) + ${e(a.inv)} + ${e(a.ar)} − ${e(a.ap)} = ${b(e(n25))}. 2026: (${e(z.cash)} − ${e(x26)}) + ${e(z.inv)} + ${e(z.ar)} − ${e(z.ap)} = ${b(e(n26))}. Debt is financing, not working capital.`)),
      q('What is the change in net working capital in 2026?', [num('Change in NWC', dn, '€', 0)], p(`${e(n26)} − ${e(n25)} = ${b(e(dn))}.`)),
      q('What are the unlevered taxes, the tax the firm would pay without debt?', [num('τ × EBIT', ut, '€', 0)],
        p(`Tax rate ${e(d.taxes)} / ${e(d.ti)} = ${Pc(d.tax)}; τ × EBIT = ${Fs(d.tax)} × ${e(d.ebit)} = ${b(e(ut))}. Interest is left out: its tax shield belongs to the financing side.`)),
      q('What is the expected free cash flow for 2026?', [num('Free cash flow', fcf, '€', 0)],
        p(`FCF = EBITDA − τ × EBIT − CapEx − ΔNWC = ${e(d.ebitda)} − ${e(ut)} − ${e(d.capex)} − ${dn < 0 ? '(' + e(dn) + ')' : e(dn)} = ${b(e(fcf))}. Dividends are a payout to shareholders, not part of the free cash flow.`)),
    ],
  };
}

/** 2. The Office: incremental NPV of upgrading a plant. */
export function caseUpgrade(): Case {
  const d = G.upgradeDraw(), e = (x: number) => F(x, 0), dep = d.I / d.T;
  const intro = p(`${d.name} is contemplating upgrading one of its plants. The plant will operate for another ${d.T} years and then close. It brings revenues of ${e(d.R)} per year, and costs are ${Pc(d.c0)} of sales excluding depreciation; without the upgrade sales and costs stay constant, and there is no inflation. The plant holds inventory of ${e(d.inv)}, accounts receivable of ${e(d.ar)} and accounts payable of ${e(d.ap)}, which also stay constant. The plant is fully depreciated and can be sold in year ${d.T} for ${e(d.S0)} before tax.`) +
    p('The upgrade would:') + ul([
      `reduce costs to ${Pc(d.c1)} of sales;`,
      `bring immediate, one-time reductions of inventory and accounts payable by ${Pc(d.q)} (lower purchase costs, better inventory management);`,
      `raise the scrap value in year ${d.T} to ${e(d.S1)};`,
      `require an investment of ${e(d.I)} today, depreciated straight-line over the ${d.T} years.`,
    ]) + p(`The company can use any losses to offset profits elsewhere. The tax rate is ${Pc(d.tau)} and the discount rate ${Pc(d.r)}.`);
  return {
    fam: 'ps4.office', title: 'The Office: upgrading a plant', intro, qs: [
      q('What is the incremental cash flow today (t = 0)?', [num('Cash flow at t = 0', d.cf0, 'n')],
        p(`Investment −${e(d.I)} plus the working capital released: inventory and payables both fall by ${Pc(d.q)}, so NWC falls by ${Fs(d.q)} × (${e(d.inv)} − ${e(d.ap)}) = ${F(d.rel)}. Receivables do not change. Total ${b(F(d.cf0))}.`)),
      q(`What is the incremental cash flow in each of years 1 to ${d.T - 1}?`, [num('Yearly cash flow', d.cfY, 'n')],
        p(`Cost savings ${e(d.R)} × (${Fs(d.c0)} − ${Fs(d.c1)}) = ${F(d.dE)} after tax, plus the depreciation tax shield: ${F(d.dE)} × (1 − ${Fs(d.tau)}) + ${Fs(d.tau)} × ${F(dep)} = ${b(F(d.cfY))}.`)),
      q(`What is the incremental cash flow in year ${d.T}?`, [num(`Cash flow in year ${d.T}`, d.cfT, 'n')],
        p(`The yearly ${F(d.cfY)}, plus the extra scrap value after tax (${e(d.S1)} − ${e(d.S0)}) × (1 − ${Fs(d.tau)}) = ${F(d.sal)}, minus the ${F(d.rel)} of working capital that is no longer recovered at closure: ${b(F(d.cfT))}.`)),
      q('What is the NPV of the upgrade? Should the company go ahead?', [num('NPV', d.npv, 'n'), mcFixed(['Yes, upgrade', 'No, do not upgrade'], d.npv > 0 ? 0 : 1)],
        p(`${F(d.cf0)} + ${F(d.cfY)} × annuity factor ${F(d.af, 4)} + (${F(d.sal)} − ${F(d.rel)}) / ${F(1 + d.r, 2)}<sup>${d.T}</sup> = ${b(F(d.npv))}: ${d.npv > 0 ? 'upgrade' : 'do not upgrade'}.`)),
    ],
  };
}

/** 3. Abbott Industries: WACC, return on equity and APV with risk-free coupon debt at market value. */
export function caseAbbott(): Case {
  const d = G.abbottDraw(), c = cur(d.c.s), cpn = d.cr * d.F;
  const intro = p(`${d.name} has ${d.n} million shares outstanding at ${c.one(d.P0, 0)} per share. It also has long-term debt outstanding: risk free, ${d.M} years from maturity, annual coupons at a rate of ${Pc(d.cr)} on a face value of ${c.mil(d.F, 0)}, the next coupon due in exactly one year. Riskless rates are constant at ${Pc(d.rf)} for all maturities. EBIT is ${c.mil(d.ebit, 0)} and expected to stay constant; capital expenditures equal depreciation at ${c.mil(d.dep, 0)} a year and net working capital does not change. The tax rate is ${Pc(d.tau)}, and the firm keeps its debt-to-equity ratio constant by issuing or buying back perpetual debt that yields ${Pc(d.rf)}. ${inMil(c)} ${PROB_NOTE}`);
  return {
    fam: 'ps4.abbott', title: `${d.name}: WACC, return on equity and APV`, intro, qs: [
      q(`Estimate ${d.name}’s WACC.`, [num('Market value of the debt', d.D, c.m), num('WACC', d.wacc * 100, 'pct', 3)],
        p(`Debt at market value: coupons of ${F(cpn)} for ${d.M} years and the face value at the end, discounted at ${Pc(d.rf)}: D = ${b(F(d.D))}. Equity ${d.n} × ${F(d.P0, 0)} = ${F(d.E, 0)}, V = ${F(d.V)}.`) +
        p(`FCF = EBIT × (1 − τ) = ${F(d.ebit, 0)} × ${Fs(1 - d.tau)} = ${F(d.fcf)} a year forever. With constant leverage V = FCF / WACC, so WACC = ${F(d.fcf)} / ${F(d.V)} = ${b(Pf(d.wacc, 3))}.`)),
      q(`What is ${d.name}’s return on equity?`, [num('Return on equity', d.rE * 100, 'pct', 3)],
        p(`WACC = E/V × r<sub>E</sub> + D/V × r<sub>D</sub> × (1 − τ). The tax shield comes from the market rate on the market value (not the full coupon): r<sub>E</sub> = (${F(d.wacc, 5)} − ${F(d.wD, 4)} × ${Fs(d.rf)} × ${Fs(1 - d.tau)}) / ${F(1 - d.wD, 4)} = ${b(Pf(d.rE, 3))}.`)),
      q(`What is the value of ${d.name} under the APV approach?`, [num('Unlevered cost of capital', d.rU * 100, 'pct', 3), num('Unlevered value', d.VU, c.m), num('PV of the tax shields', d.pvts, c.m), num('APV', d.VU + d.pvts, c.m)],
        p(`With a constant ratio the tax shields are as risky as the assets: r<sub>U</sub> = WACC + D/V × τ × r<sub>D</sub> = ${F(d.wacc, 5)} + ${F(d.wD, 4)} × ${Fs(d.tau)} × ${Fs(d.rf)} = ${b(Pf(d.rU, 3))}. V<sup>U</sup> = ${F(d.fcf)} / ${F(d.rU, 5)} = ${b(F(d.VU))}.`) +
        p(`Tax shield τ × r<sub>D</sub> × D = ${F(d.ts, 4)} a year, discounted at r<sub>U</sub>: ${b(F(d.pvts))}. APV = ${b(F(d.VU + d.pvts))}, the same as D + E = ${F(d.V)}.`)),
    ],
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Practice exercises: real options
// ---------------------------------------------------------------------------------------------------------------

/** 1. To Book or Not to Book? */
export function caseSki(): Case {
  const d = G5.skiDraw(), c = cur(d.c.s), t = d.t, R = F(1 + d.r, 3);
  const intro = p(`It is ${t.now}, and you have been offered a deal to ${t.act}. If you book now for ${t.when} and pay in advance, the cost is ${c.one(d.A, 0)}, with no refund if you are unable to ${t.act2} for any reason, such as ${t.risks}. You estimate the probability of being unable to ${t.act2} at ${Pc(d.q)}.`) +
    p(`Alternatively, you can wait until the last minute and book only if conditions are perfect and you are healthy. Then the trip costs ${c.one(d.L, 0)}. The pleasure you derive from ${t.what} is worth ${c.one(d.V, 0)} (you would not pay more than that to go). Your cost of capital is ${Pc(d.r)} per ${t.period}. ${PROB_NOTE}`);
  return {
    fam: 'ro.ski', title: 'To book or not to book?', intro, qs: [
      q('Should you book ahead or wait?', [num('Value of booking ahead', d.book, c.u), num('Value of waiting', d.wait, c.u), mcFixed(['Book ahead', 'Wait'], d.bookBetter ? 0 : 1)],
        p(`Book ahead: pay ${F(d.A, 0)} now, enjoy ${F(d.V, 0)} with probability ${Fs(d.p)}: ${Fs(d.p)} × ${F(d.V, 0)} / ${R} − ${F(d.A, 0)} = ${b(F(d.book))}.`) +
        p(`Wait: pay ${F(d.L, 0)} only when you can go: ${Fs(d.p)} × (${F(d.V, 0)} − ${F(d.L, 0)}) / ${R} = ${b(F(d.wait))}. ${d.bookBetter ? 'Book ahead' : 'Wait'}.`)),
      q('For what range of probabilities of favourable conditions is it optimal to book ahead? Give the lowest such probability.', [num('Lowest probability', d.pStar * 100, 'pct')],
        p(`Booking ahead is better when p × ${F(d.V, 0)} / ${R} − ${F(d.A, 0)} ≥ p × (${F(d.V, 0)} − ${F(d.L, 0)}) / ${R}, i.e. p × ${F(d.L, 0)} / ${R} ≥ ${F(d.A, 0)}: p ≥ ${F(d.A, 0)} × ${R} / ${F(d.L, 0)} = ${b(Pf(d.pStar))}. Book ahead for probabilities from ${Pf(d.pStar)} to 100%.`)),
    ],
  };
}

const ENTRY = ['Enter now (today)', 'Wait and decide in one year', 'Never enter'];

/** 2. Strategic Entry Decision: enter now or keep the option to enter in a year; then a lower current value. */
export function caseEntry(): Case {
  for (;;) {
    const d = G5.timingDraw(), c = cur(d.c.s), V2 = roundTo(d.V * rstep(0.85, 0.95, 0.01), 1);
    const npv2 = V2 - d.I, b2 = G5.bsPV(V2 * (1 - d.delta), d.PVK, d.sig, 1), ch2 = npv2 > b2.c ? 0 : 1;
    if (V2 >= d.V || (ch2 === d.choice && chance(0.6)) || Math.abs(npv2 - b2.c) < Math.max(0.1 * b2.c, 0.3)) continue;
    const step = (V: number, bb: typeof b2, npv: number, ch: number) =>
      p(`NPV today ${F(V, 0)} − ${F(d.I, 0)} = ${F(npv)}. Waiting forgoes the first year’s free cash flow, so the underlying is ${F(V, 0)} × (1 − ${Fs(d.delta)}) = ${F(V * (1 - d.delta))}; strike ${F(d.I, 0)}, PV(K) = ${F(d.I, 0)} / ${F(1 + d.rf, 3)} = ${F(d.PVK, 4)}.`) +
      p(`d<sub>1</sub> = ln(${F(V * (1 - d.delta))} / ${F(d.PVK, 4)}) / ${Fs(d.sig)} + ${Fs(d.sig)}/2 = ${F(bb.d1, 4)}, d<sub>2</sub> = ${F(bb.d2, 4)}, N(d<sub>1</sub>) = ${F(bb.Nd1, 4)}, N(d<sub>2</sub>) = ${F(bb.Nd2, 4)}. Call = ${F(V * (1 - d.delta))} × ${F(bb.Nd1, 4)} − ${F(d.PVK, 4)} × ${F(bb.Nd2, 4)} = ${b(F(bb.c))}.`) +
      p(`${ch === 0 ? `Entering now (${F(npv)}) beats the option to wait (${F(bb.c)}): ${b('enter now')}.` : `The option to wait (${F(bb.c)}) is worth more than entering now (${F(npv)}): ${b('wait a year')}.`}`);
    const intro = p(`You are a financial analyst at ${d.name}, exploring the ${d.market} market. The time to launch is either today or exactly a year from now; beyond these two windows the opportunity will no longer exist. The cost of entering the market is ${c.mil(d.I, 0)}. The current value of an operating company in this market is ${c.mil(d.V, 0)}; such values are volatile, with an estimated volatility of ${Pc(d.sig)} per year, and ${Pc(d.delta)} of the current value is attributable to the free cash flows expected in the first year. The one-year risk-free rate is ${Pc(d.rf)}. ${inMil(c)}`);
    return {
      fam: 'ro.entry', title: 'Strategic entry decision: now or in a year', intro, qs: [
        q(`Should ${d.name} enter this market, and if so, when?`, [num('NPV of entering today', d.npv, c.m), num('Value of the option to enter in a year', d.b.c, c.m), mcFixed(ENTRY, d.choice)], step(d.V, d.b, d.npv, d.choice)),
        q(`How would the recommendation change if the current value of an operating company were ${c.mil(V2, 0)} instead?`, [num('NPV of entering today', npv2, c.m), num('Value of the option to enter in a year', b2.c, c.m), mcFixed(ENTRY, ch2)], step(V2, b2, npv2, ch2)),
      ],
    };
  }
}

/** The business with the option to sell it (Flowline): value if revenues rise or fall, and today. */
export function abandonModel(i: { R: number; cost: number; up: number; dn: number; p: number; r: number; S: number }) {
  const cfU = i.R * (1 + i.up) - i.cost, cfD = i.R * (1 - i.dn) - i.cost, keepU = cfU / i.r, keepD = cfD / i.r, sell1 = i.S / (1 + i.r);
  const vU = Math.max(keepU, sell1), vD = Math.max(keepD, sell1), wait = i.p * vU + (1 - i.p) * vD;
  return { cfU, cfD, keepU, keepD, sell1, vU, vD, wait, value: Math.max(i.S, wait), sellNow: i.S > wait };
}

/** 3. Flowline Supply Co.: the option to abandon, then other growth rates. */
export function caseAbandon(): Case {
  for (;;) {
    const d = G5.abandonDraw(), c = cur(d.c.s), up2 = rstep(0.01, Math.max(0.02, d.up - 0.02), 0.01), dn2 = rstep(0.01, Math.max(0.02, d.dn), 0.01);
    const m2 = abandonModel({ ...d, up: up2, dn: dn2 });
    if (up2 === d.up && dn2 === d.dn) continue;
    if (Math.abs(m2.keepU - m2.sell1) < 0.04 * m2.sell1 || Math.abs(m2.keepD - m2.sell1) < 0.04 * m2.sell1 || Math.abs(m2.wait - d.S) < 0.03 * d.S) continue;
    const k = (x: number) => x / 1000, t = (x: number) => F(x, 0);
    const prob = d.p === 0.5 ? 'with equal probability' : `with probabilities ${Pc(d.p)} and ${Pc(1 - d.p)}`;
    const work = (up: number, dn: number, m: ReturnType<typeof abandonModel>) =>
      p(`Revenues rise: cash flow ${t(d.R)} × ${F(1 + up, 2)} − ${t(d.cost)} = ${t(m.cfU)} a year, worth ${t(m.cfU)} / ${Fs(d.r)} = ${t(m.keepU)} as a perpetuity, against ${t(d.S)} / ${F(1 + d.r, 2)} = ${t(m.sell1)} from selling next year: ${m.keepU > m.sell1 ? 'keep running' : 'sell'}, ${t(m.vU)}.`) +
      p(`Revenues fall: ${t(d.R)} × ${F(1 - dn, 2)} − ${t(d.cost)} = ${t(m.cfD)} a year, worth ${t(m.keepD)}: ${m.keepD > m.sell1 ? 'keep running' : 'sell'}, ${t(m.vD)}.`) +
      p(`Keeping the business today is worth ${Fs(d.p)} × ${t(m.vU)} + ${Fs(1 - d.p)} × ${t(m.vD)} = ${t(m.wait)}, against ${t(d.S)} from selling now: ${m.sellNow ? 'sell now' : 'keep it'}. Worth ${b(c.one(m.value, 0))}.`);
    const intro = p(`You own a ${d.shop.kind}, ${d.name}, which specialises in ${d.shop.what}. The ${d.shop.place} currently generates annual revenues of ${c.one(d.R, 0)}. Next year revenues will either increase by ${Pc(d.up)} or decrease by ${Pc(d.dn)}, ${prob}, and then remain at that level indefinitely as long as you keep operating. You own the ${d.shop.place} outright. Operating costs are fixed at ${c.one(d.cost, 0)} per year. If you shut down there are no additional costs, and you can sell the business for ${c.one(d.S, 0)}. The cost of capital is ${Pc(d.r)}. Amounts in thousands (enter 950 for ${c.s}950,000).`);
    return {
      fam: 'ro.abandon', title: `${d.name}: the option to sell the business`, intro, qs: [
        q('What is the business worth to you today?', [num('Value if revenues rise', k(d.vU), c.k), num('Value if revenues fall', k(d.vD), c.k), num('Value today', k(d.value), c.k)], work(d.up, d.dn, d)),
        q(`How would your answer change if revenues were expected to either increase by ${Pc(up2)} or decrease by ${Pc(dn2)} next year?`, [num('Value today', k(m2.value), c.k), mcFixed(['Keep running the business', 'Sell it now'], m2.sellNow ? 1 : 0, 'Best decision today')], work(up2, dn2, m2)),
      ],
    };
  }
}

/** 4. Evaluating an Acquisition Offer: shares plus a guaranteed buy-back price, a put. */
export function caseGuarantee(): Case {
  const d = G5.guaranteeDraw(), c = cur(d.c.s), nTxt = d.n === 1 ? '1 million shares' : `${Fs(d.n, 1)} million shares`;
  const intro = p(`You own a small clean-energy start-up, ${d.target}. A large, publicly traded firm, ${d.buyer}, has just offered to acquire your company: you would receive ${nTxt} of ${d.buyer}, whose stock trades at ${c.one(d.S, 0)}. You can sell the shares on the open market at any time. As part of the deal, ${d.buyer} guarantees that at the end of one year you can sell the shares back to them for ${c.one(d.K, 0)} per share, should you choose to.`) +
    p(`The one-year risk-free rate is ${Pc(d.r)}, the volatility of ${d.buyer}’s stock is ${Pc(d.sig)}, and it pays no dividends. ${inMil(c)}`);
  return {
    fam: 'ro.offer', title: 'Evaluating an acquisition offer', intro, qs: [
      q('What is the buy-back guarantee worth per share?', [num('Value of the guarantee per share', d.b.p, c.u, 3)],
        p(`The guarantee is a one-year European put with strike ${F(d.K, 0)}. PV(K) = ${F(d.K, 0)} / ${F(1 + d.r, 4)} = ${F(d.PVK, 4)}; d<sub>1</sub> = ln(${F(d.S, 0)} / ${F(d.PVK, 4)}) / ${Fs(d.sig)} + ${Fs(d.sig)}/2 = ${F(d.b.d1, 4)}, d<sub>2</sub> = ${F(d.b.d2, 4)}; N(d<sub>1</sub>) = ${F(d.b.Nd1, 4)}, N(d<sub>2</sub>) = ${F(d.b.Nd2, 4)}.`) +
        p(`Call ${F(d.S, 0)} × ${F(d.b.Nd1, 4)} − ${F(d.PVK, 4)} × ${F(d.b.Nd2, 4)} = ${F(d.b.c, 4)}; put by parity ${F(d.b.c, 4)} − ${F(d.S, 0)} + ${F(d.PVK, 4)} = ${b(F(d.b.p, 3))}.`)),
      q('What is the value of the offer?', [num('Value of the offer', d.value, c.m)],
        p(`Shares plus puts: ${Fs(d.n, 1)} × (${F(d.S, 0)} + ${F(d.b.p, 4)}) = ${b(F(d.value))} million.`)),
    ],
  };
}

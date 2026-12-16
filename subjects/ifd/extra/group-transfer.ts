/* Group work, transfer: the assignments' methods on fresh numbers, as an exam could ask them for a new mini case.
   Comparables and r_A, APV with a fixed debt schedule and a technology option (Dixon); test market and option to
   expand with Black-Scholes (real options). Every answer is computed from the case's own draw (./group-models.ts). */
import type { Case, CaseQ } from '@/lib/extra-cases';
import { pick, rstep, shuffle } from '@/lib/engine/gen-helpers';
import { callPV, dixonPerDollar, marketModel, rankStrategies, roundModel, shieldModel, type Market, type Round } from './group-models';
import { F, Fs, PROB_NOTE, Pc, b, mc, mcFixed, num, p, q, table } from './kit';

// ---------------------------------------------------------------------------------------------------------------
// Dixon methods: comparables, APV with a fixed schedule, technology option, price
// ---------------------------------------------------------------------------------------------------------------

export function transferApvDraw() {
  for (;;) {
    const rf = rstep(0.03, 0.08, 0.005), mrp = rstep(0.05, 0.07, 0.005), tax = pick([0.25, 0.3, 0.35, 0.4]);
    const f = [0, 1].map(() => ({ be: rstep(0.9, 1.6, 0.05), ev: rstep(0.6, 0.9, 0.01) }));
    const ba = f.map(x => x.be * x.ev), avg = (ba[0] + ba[1]) / 2, rA = rf + avg * mrp;
    const de = (1 - f[0].ev) / f[0].ev, hamada = f[0].be / (1 + (1 - tax) * de);
    const price = rstep(8, 20, 0.5), npv = -rstep(0.5, 3, 0.1), lam = rstep(2, 8, 0.1);
    const B = rstep(4, 12, 1), rd = rstep(0.06, 0.11, 0.0025), n = pick([4, 5, 6, 8]), life = pick([5, 8, 10]);
    const sh = shieldModel(B, rd, n, tax), apv = npv + sh.pv;
    if (lam <= -npv + 0.3 || apv > -0.1 || rd > rA - 0.01) continue;
    const pd = dixonPerDollar(rA, tax, life);
    return { rf, mrp, tax, f, ba, avg, rA, de, hamada, price, npv, lam, B, rd, n, life, sh, apv, beq: -npv / lam, beD: -apv / lam, pd, maxPrice: price + npv / pd.perDollar };
  }
}

export function transferApv(): Case {
  const d = transferApvDraw();
  const intro = p(`A chemical company considers buying a single-product plant for $${F(d.price, 1)} million. Two pure-play competitors are listed:`) +
    table(['Comparable', 'Equity beta', 'Equity / total capital (book)'], d.f.map((x, i) => [`Firm ${i + 1}`, F(x.be), Pc(x.ev)])) +
    p(`Their debt is very safe (beta 0). The risk-free rate is ${Pc(d.rf)}, the market risk premium ${Pc(d.mrp)}, the tax rate ${Pc(d.tax)}. At the unlevered cost of capital the plant’s
      free cash flows give an NPV of −$${F(-d.npv, 1)} million. A new technology, decided on after a pilot one year from now, would add an NPV of $${F(d.lam, 1)} million if it works.
      The purchase can be financed with a $${F(d.B, 0)} million loan at ${Pc(d.rd)} (the market rate), repaid in ${d.n} equal annual instalments; interest is paid on the balance
      at the start of each year. The plant is depreciated straight-line over ${d.life} years. Amounts in $ million. ${PROB_NOTE}`);
  const tsRows = d.sh.ts.map((x, i) => [String(i + 1), F(d.B - (d.B / d.n) * i, 2), F(x, 4)]);
  const qs: CaseQ[] = [
    q('Unlever both comparables (debt beta 0) and estimate the unlevered cost of capital from their average.', [num('Asset beta, firm 1', d.ba[0], 'n', 3), num('Asset beta, firm 2', d.ba[1], 'n', 3), num('r_A', d.rA * 100, 'pct')],
      p(`β_A = β_E · E/V: ${F(d.f[0].be)} × ${F(d.f[0].ev)} = ${F(d.ba[0], 3)} and ${F(d.f[1].be)} × ${F(d.f[1].ev)} = ${F(d.ba[1], 3)}; average ${F(d.avg, 3)}.
        r_A = ${Pc(d.rf)} + ${F(d.avg, 3)} × ${Pc(d.mrp)} = ${b(Pc(d.rA, 2))}.`)),
    q('Unlever firm 1 with the Hamada formula β_A = β_E / (1 + (1 − t)·D/E) instead.', [num('D/E of firm 1', d.de, 'n', 3), num('Asset beta (Hamada)', d.hamada, 'n', 3), mc(['Higher than the simple formula', 'Lower than the simple formula', 'The same'], 'Compared with β_E · E/V the result is')],
      p(`D/E = ${F(1 - d.f[0].ev)} / ${F(d.f[0].ev)} = ${F(d.de, 3)}; β_A = ${F(d.f[0].be)} / (1 + ${F(1 - d.tax)} × ${F(d.de, 3)}) = ${b(F(d.hamada, 3))}, higher than ${F(d.ba[0], 3)},
        because with taxes the effective leverage is only (1 − t)·D/E.`)),
    q('All-equity financing: the technology is an option worth p × its NPV. Above which probability of success should the company buy?', [num('Break-even probability', d.beq * 100, 'pct')],
      p(`−${F(-d.npv, 1)} + p × ${F(d.lam, 1)} = 0 ⇒ p = ${b(Pc(d.beq, 2))}.`)),
    q('Value the loan’s interest tax shields as in the assignment.', [num('Tax shield in year 1', d.sh.ts[0], '$m', 3), num('PV of all tax shields', d.sh.pv, '$m', 3), mc([
      `At ${Pc(d.rd)}, because the repayment schedule is fixed`, `At r_A, because the debt follows the plant’s value`, `At the risk-free rate, because the shields are certain`, 'At the tax rate'], 'Discount rate used')],
      p(`Shield = t × r_D × balance. Year 1: ${Pc(d.tax)} × ${Pc(d.rd)} × ${F(d.B, 0)} = ${F(d.sh.ts[0], 3)}. Discounted at the cost of debt, because the schedule is fixed: PV = ${b(F(d.sh.pv, 3))}.`) +
      table(['Year', 'Balance at start', 'Tax shield'], tsRows)),
    q('APV and break-even probability with the loan:', [num('APV without the technology', d.apv, '$m', 3), num('Break-even probability', d.beD * 100, 'pct')],
      p(`APV = −${F(-d.npv, 1)} + ${F(d.sh.pv, 3)} = ${b(F(d.apv, 3))}; p* = ${F(-d.apv, 3)} / ${F(d.lam, 1)} = ${b(Pc(d.beD, 2))}.`)),
    q(`By how much does the all-equity NPV rise for each $1 less paid for the plant, and at which price is the NPV without the technology zero?`, [num('NPV gained per $1', d.pd.perDollar, 'n', 3), num('Maximum price', d.maxPrice, '$m', 2)],
      p(`A lower price also lowers depreciation: 1 − t/${d.life} × annuity factor(${Pc(d.rA, 2)}, ${d.life}) = 1 − ${F(d.tax / d.life, 4)} × ${F(d.pd.annuity, 3)} = ${b(F(d.pd.perDollar, 3))}.
        Maximum price = ${F(d.price, 1)} − ${F(-d.npv, 1)} / ${F(d.pd.perDollar, 3)} = ${b(F(d.maxPrice, 2))}.`)),
  ];
  return { fam: 'transfer.apv', title: 'Transfer: comparables, APV and a technology option', intro, qs };
}

// ---------------------------------------------------------------------------------------------------------------
// Real options: test market
// ---------------------------------------------------------------------------------------------------------------

const PLACES = ['Spain', 'Italy', 'Poland', 'Brazil', 'Japan', 'Canada', 'Mexico', 'Sweden'];
const label = (first: Market[], deferred: Market[]) =>
  `Enter ${first.map(m => m.name).join(' and ')} now` + (deferred.length ? `, ${deferred.map(m => m.name).join(' and ')} in year 1 only after a success` : '');

export function testMarketDraw() {
  for (;;) {
    const pr = pick([0.4, 0.5, 0.6]), r = pick([0.04, 0.05, 0.06, 0.08, 0.1]);
    const names = shuffle(PLACES).slice(0, 3);
    const ms: Market[] = names.map(name => {
      const I = rstep(20, 120, 5);
      return { name, I, up: Math.round(I * rstep(1.3, 2.4, 0.05) / 5) * 5, down: Math.round(I * rstep(0.3, 0.95, 0.05) / 5) * 5 };
    });
    const mm = ms.map(m => marketModel(m, r, pr));
    if (mm.some(x => x.succ <= 0 || x.fail >= 0 || Math.abs(x.wait) < 0.3)) continue;
    const rank = rankStrategies(ms, r, pr);
    if (rank[0].first.length !== 1 || rank[0].value - rank[1].value < 0.5) continue;
    const order = mm.map((x, i) => i).sort((i, j) => mm[i].wait - mm[j].wait);
    if (mm[order[0]].wait > 0 && ms[order[0]] !== rank[0].first[0]) continue;
    return { pr, r, ms, mm, rank, all: rank.find(s => s.deferred.length === 0)!.value };
  }
}

export function testMarket(): Case {
  const d = testMarketDraw(), best = d.rank[0];
  const intro = p(`A firm can launch a new product in three markets. The product either succeeds in all of them or fails in all of them; the probability of success is ${Pc(d.pr)}.
    Only selling the product reveals the outcome, one year after the first market is entered. Each investment is paid at entry; the values below are reached one year after entry.
    The discount rate is ${Pc(d.r)}. Amounts in dollars.`) +
    table(['Market', 'Investment', 'Value after 1 year if success', 'if failure'], d.ms.map(m => [m.name, F(m.I, 0), F(m.up, 0), F(m.down, 0)]));
  const others = d.rank.slice(1).filter(s => s.first.length === 1 || s.deferred.length === 0).slice(0, 3);
  const pick4 = [best, ...others].slice(0, 4);
  const qs: CaseQ[] = [
    q('NPV of entering each market now:', d.ms.map((m, i) => num(m.name, d.mm[i].now, 'n')),
      p(d.ms.map((m, i) => `${m.name}: (${Fs(d.pr)} × ${F(m.up, 0)} + ${Fs(1 - d.pr)} × ${F(m.down, 0)}) / ${Fs(1 + d.r)} − ${F(m.I, 0)} = ${b(F(d.mm[i].now))}`).join('<br>'))),
    q('NPV at entry in year 1 after a success, and value of waiting (enter in year 1 only after a success, minus the NPV now):', d.ms.flatMap((m, i) => [num(`${m.name} after success`, d.mm[i].succ, 'n'), num(`${m.name}, value of waiting`, d.mm[i].wait, 'n')]),
      p(d.ms.map((m, i) => `${m.name}: ${F(m.up, 0)} / ${Fs(1 + d.r)} − ${F(m.I, 0)} = ${F(d.mm[i].succ)}; waiting ${Fs(d.pr)} × ${F(d.mm[i].succ)} / ${Fs(1 + d.r)} − ${F(d.mm[i].now)} = ${b(F(d.mm[i].wait))}`).join('<br>'))),
    q('Which strategy is optimal, and what is it worth today?', [mc(pick4.map(s => label(s.first, s.deferred))), num('Value of the optimal strategy', best.value, 'n'), num('Value of entering all three now', d.all, 'n')],
      p(`Enter now the market with the lowest value of waiting, ${b(best.first[0].name)}, and defer the others. Value = sum of all NPVs now + values of waiting of the deferred markets = ${b(F(best.value))},
        against ${F(d.all)} for entering all three now.`) +
      table(['Strategy', 'Value'], d.rank.map(s => [label(s.first, s.deferred), F(s.value)]))),
    q(`Why is ${best.first[0].name} the right test market?`, [mc([
      'Its value of waiting is the lowest, so deferring it gives up the least; deferring the others protects against their losses after a failure',
      'It has the highest NPV now',
      'It has the highest value after a success',
      'It needs the largest investment, so it gives the most information',
    ])], p(`Every market reveals the same information, so it should come from the market where learning costs the least. Values of waiting: ${d.ms.map((m, i) => `${m.name} ${F(d.mm[i].wait)}`).join(', ')}.`)),
  ];
  return { fam: 'transfer.market', title: 'Transfer: choose the test market', intro, qs };
}

// ---------------------------------------------------------------------------------------------------------------
// Real options: option to expand
// ---------------------------------------------------------------------------------------------------------------

export function expandDraw() {
  for (;;) {
    const r = pick([0.12, 0.14, 0.15, 0.16]), g = pick([0.02, 0.03]), rf = pick([0.03, 0.04, 0.05]), sig = rstep(0.3, 0.6, 0.05), t = pick([2, 3, 4, 5]);
    const c1 = rstep(6, 16, 1), c2 = rstep(14, 36, 2);
    const cf = (c: number): [number, number, number] => [c, Math.round(c * 1.2), Math.round(c * 1.5)];
    const R1: Round = { year: 0, X: rstep(80, 200, 5), cf: cf(c1) }, R2: Round = { year: t, X: rstep(150, 400, 10), cf: cf(c2) };
    const m1 = roundModel(R1, r, g, rf), m2 = roundModel(R2, r, g, rf);
    if (m1.npvAt >= -2 || m2.npvq < 0.35 || m2.npvq > 1.1) continue;
    const v = sig * Math.sqrt(t), call = callPV(m2.S, m2.PVX, v), value = m1.npvAt + call.c;
    if (call.c < 3 || Math.abs(value) < 1) continue;
    return { r, g, rf, sig, t, R1, R2, m1, m2, v, call, value };
  }
}

export function expandCase(): Case {
  const d = expandDraw();
  const intro = p(`A division proposes a first plant now and an expansion in year ${d.t}. Each plant’s inflows are given for its first three years and then grow at ${Pc(d.g)} a year forever.
    Inflows are discounted at ${Pc(d.r)}; the risk-free rate is ${Pc(d.rf)} and the volatility of the expansion’s value is ${Pc(d.sig)}. The first plant has to be decided now;
    the expansion can be decided in year ${d.t}. Amounts in $ million.`) +
    table(['Plant', 'Year', 'Investment', 'Inflows in its years 1, 2, 3'], [['First', '0', F(d.R1.X, 0), d.R1.cf.join(', ')], ['Expansion', String(d.t), F(d.R2.X, 0), d.R2.cf.join(', ')]]);
  const disc = (m: ReturnType<typeof roundModel>, R: Round) => `TV = ${R.cf[2]} × ${Fs(1 + d.g)} / (${Fs(d.r)} − ${Fs(d.g)}) = ${F(m.tv)}; PV = ${R.cf[0]}/${Fs(1 + d.r)} + ${R.cf[1]}/${Fs(1 + d.r)}² + (${R.cf[2]} + ${F(m.tv)})/${Fs(1 + d.r)}³ = ${F(m.atDate)}`;
  const qs: CaseQ[] = [
    q('First plant: value of its inflows and NPV.', [num('PV of inflows', d.m1.atDate, '$m', 1), num('NPV', d.m1.npvAt, '$m', 1)],
      p(`${disc(d.m1, d.R1)}; NPV = ${F(d.m1.atDate)} − ${F(d.R1.X, 0)} = ${b(F(d.m1.npvAt))}.`)),
    q('Expansion as a call: inputs.', [num(`Value of its inflows in year ${d.t}`, d.m2.atDate, '$m', 1), num('S (today)', d.m2.S, '$m', 1), num('PV(X)', d.m2.PVX, '$m', 1), num('NPVq', d.m2.npvq, 'n', 3)],
      p(`${disc(d.m2, d.R2)} in year ${d.t}. S = ${F(d.m2.atDate)} / ${Fs(1 + d.r)}^${d.t} = ${F(d.m2.S)}; PV(X) = ${F(d.R2.X, 0)} / ${Fs(1 + d.rf)}^${d.t} = ${F(d.m2.PVX)}; NPVq = ${b(F(d.m2.npvq, 3))}.`)),
    q('Static view: NPV today of committing to the expansion now (everything at the hurdle rate).', [num('Static NPV of the expansion', d.m2.staticNpv, '$m', 1)],
      p(`(${F(d.m2.atDate)} − ${F(d.R2.X, 0)}) / ${Fs(1 + d.r)}^${d.t} = ${b(F(d.m2.staticNpv))}.`)),
    q('Black-Scholes value of the option to expand.', [num('σ√t', d.v, 'n', 3), num('d₁', d.call.d1, 'n', 3), num('Call value', d.call.c, '$m', 1)],
      p(`σ√t = ${Fs(d.sig)} × √${d.t} = ${F(d.v, 3)}; d₁ = ln(NPVq)/(σ√t) + σ√t/2 = ${F(d.call.d1, 3)}, d₂ = ${F(d.call.d2, 3)}; N(d₁) = ${F(d.call.Nd1, 4)}, N(d₂) = ${F(d.call.Nd2, 4)}.
        Call = S·N(d₁) − PV(X)·N(d₂) = ${b(F(d.call.c))}.`)),
    q('Value of the whole proposal and decision on the first plant.', [num('First plant + option', d.value, '$m', 1), mcFixed(['Build the first plant now', 'Do not build the first plant'], d.value > 0 ? 0 : 1)],
      p(`${F(d.m1.npvAt)} + ${F(d.call.c)} = ${b(F(d.value))}: ${d.value > 0 ? 'the option to expand more than offsets the negative NPV of the first plant' : 'even with the option to expand, the proposal destroys value'}.`)),
  ];
  return { fam: 'transfer.expand', title: 'Transfer: value an option to expand', intro, qs };
}

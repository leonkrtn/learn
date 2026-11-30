// Firm Valuation — lecture 8: valuation of private firms, leverage and APV. New numbers on every call; answers and
// worked steps come from the same inputs.
import { C, N, P, Q, calc, chance, chooseParts, co, fmtNum, p_, pick, rint, roundTo, rstep, table, tn, tp, withCalc, type Item } from '@/lib/engine/gen-helpers';
import type { Question } from '@/lib/engine/types';
import { EUR, USD, inM, sum } from './util';

const f2 = (x: number) => fmtNum(x, 2);
const pcs = (x: number, d = 2) => P(x, d);

// =====================================================================
// Private firms: illiquidity discount
// =====================================================================

/** Illiquidity discounts on equity value by annual revenues ($ million), for profitable and loss-making firms. */
export const ILLIQ: { rev: number; prof: number; loss: number }[] = [
  { rev: 5, prof: 0.26, loss: 0.34 }, { rev: 10, prof: 0.25, loss: 0.33 }, { rev: 25, prof: 0.23, loss: 0.315 },
  { rev: 50, prof: 0.22, loss: 0.305 }, { rev: 100, prof: 0.205, loss: 0.29 }, { rev: 500, prof: 0.175, loss: 0.265 },
  { rev: 1000, prof: 0.16, loss: 0.255 },
];

export function L8_illiquid(): Question {
  for (let att = 0; att < 3000; att++) {
    const M = USD.M, name = co(['Bakeries', 'Tools', 'Logistics', 'Clinics', 'Software', 'Printing']);
    const row = pick(ILLIQ), prof = chance(0.6), d = prof ? row.prof : row.loss, rev = row.rev;
    const wacc = rstep(0.08, 0.14, 0.0025), g = rstep(0.01, 0.04, 0.0025);
    if (wacc - g < 0.05) continue;
    const fcff = roundTo(rev * rstep(0.04, 0.12, 0.005), 0.01), V = fcff / (wacc - g);
    const debt = roundTo(V * rstep(0.05, 0.35, 0.01), 0.1), cash = roundTo(V * rstep(0.01, 0.1, 0.01), 0.1), E = V + cash - debt;
    if (fcff <= 0 || debt <= 0 || cash <= 0 || E < 0.3 * V) continue;
    const Ep = E * (1 - d), loss = E * d;
    const body = p_(`${name} is a private company with annual revenues of $${fmtNum(rev)} million. It was ${prof ? 'profitable' : 'loss-making'} last year${prof ? '' : ', but you expect it to turn around'}. You expect free cash flow to the firm of ${M(fcff)} next year, growing at ${pcs(g)} a year forever, and use a cost of capital of ${pcs(wacc)}. It has debt of ${M(debt, 1)} and cash of ${M(cash, 1)}. Its owner wants to sell all of the equity.`) +
      p_('A study of restricted stock gives these illiquidity discounts on the value of equity:') +
      table(['Revenues ($ million)', 'Profitable firm', 'Loss-making firm'], ILLIQ.map(r => [fmtNum(r.rev), P(r.prof, 1), P(r.loss, 1)]));
    const who = ['A sale to another private owner', 'A sale to a listed company or through an IPO', 'Both sales carry it', 'Neither sale carries it'];
    const items: Item[] = [
      { part: N('What is the value of the operating assets?', V, 'musd', { key: 'v' }), w: 0.5 },
      { part: N('What is the value of the equity before any illiquidity discount?', E, 'musd', { key: 'e' }), w: 0.6 },
      { part: N('Which illiquidity discount applies to this firm?', d * 100, 'pct', { key: 'd' }), w: 0.5 },
      { part: N('What is the equity worth in a sale to an undiversified private buyer?', Ep, 'musd', { key: 'ep' }), must: true },
      { part: N('How much value does the owner lose to illiquidity in that sale?', loss, 'musd', { key: 'loss' }), w: 0.4 },
      { part: C('Which sale would NOT carry the illiquidity discount?', who, 1, 'who'), w: 0.4 },
    ];
    const c = calc();
    c.r(`**Operating assets:** $V = \\frac{FCFF_1}{WACC - g} = \\frac{${tn(fcff)}}{${tp(wacc)} - ${tp(g)}} = ${tn(V)}$ (\\$ million).`, 'v', V);
    c.r(`**Equity before the discount:** $V + \\text{cash} - \\text{debt} = ${tn(V)} + ${tn(cash)} - ${tn(debt)} = ${tn(E)}$ (\\$ million).`, 'e', E);
    c.r(`**Discount:** revenues of \\$${fmtNum(rev)} million and ${prof ? 'profitable' : 'loss-making'}, so the table gives $d = ${tp(d)}$.`, 'd', d * 100);
    c.r(`**Private buyer:** $E \\times (1 - d) = ${tn(E)} \\times (1 - ${tp(d)}) = ${tn(Ep)}$ (\\$ million).`, 'ep', Ep);
    c.r(`**Value lost:** $E \\times d = ${tn(E)} \\times ${tp(d)} = ${tn(loss)}$ (\\$ million).`, 'loss', loss);
    c.r(`**No discount:** a listed acquirer and IPO investors are diversified and can sell their shares, so they pay the full $${tn(E)}$ (\\$ million). Only the private-to-private sale carries the discount.`, 'who');
    return withCalc(Q('L8.illiquid', 8, body, chooseParts(items, 3, 5)), c.steps);
  }
  throw new Error('L8_illiquid: no valid draw');
}

// =====================================================================
// Private firms: beta for an undiversified owner
// =====================================================================

export function L8_beta(): Question {
  for (let att = 0; att < 3000; att++) {
    const cur = pick([USD, EUR]), M = cur.M, name = co();
    const si = rstep(0.25, 0.6, 0.01), sm = rstep(0.12, 0.22, 0.01), givenCov = chance(0.5);
    let rho = rstep(0.3, 0.8, 0.05), cov = rho * si * sm;
    if (givenCov) { cov = roundTo(cov * rstep(0.9, 1.1, 0.01), 0.0001); rho = cov / (si * sm); }
    if (rho < 0.25 || rho > 0.85) continue;
    const bu = cov / (sm * sm), bt = bu / rho;
    if (bu < 0.5 || bu > 1.8 || bt > 4) continue;
    const rf = rstep(0.02, 0.045, 0.0025), mrp = rstep(0.045, 0.065, 0.0025), g = rstep(0.01, 0.03, 0.0025);
    const kd = rf + bu * mrp, ku = rf + bt * mrp;
    if (kd - g < 0.03) continue;
    const cf = rstep(2, 80, 0.5), vd = cf / (kd - g), vu = cf / (ku - g), gap = 1 - vu / vd;
    const body = p_(`${name} is a private firm without debt. Its owner has almost all of their wealth invested in it. Returns of listed firms in its industry have a standard deviation of ${pcs(si, 0)}, the market's standard deviation is ${pcs(sm, 0)}, and ${givenCov ? `the covariance between industry and market returns is ${fmtNum(cov, 4)}` : `the correlation between industry and market returns is ${f2(rho)}`}.`) +
      p_(`The risk-free rate is ${pcs(rf)} and the market risk premium ${pcs(mrp)}. Next year's free cash flow is ${M(cf, 1)}, growing at ${pcs(g)} a year forever.`);
    const items: Item[] = [
      ...(givenCov ? [{ part: N('What is the correlation between industry and market returns?', rho, 'n', { key: 'rho' }), w: 0.5 }] : []),
      { part: N('What market (unlevered) beta would a diversified investor use?', bu, 'n', { key: 'bu' }), w: 0.6 },
      { part: N('What beta should the undiversified owner use?', bt, 'n', { key: 'bt' }), must: true },
      { part: N('What cost of equity would a diversified buyer require?', kd * 100, 'pct', { key: 'kd' }), w: 0.4 },
      { part: N('What cost of equity does the owner require?', ku * 100, 'pct', { key: 'ku' }), w: 0.6 },
      { part: N('What is the firm worth to a diversified buyer?', vd, cur.mUnit, { key: 'vd' }), w: 0.4 },
      { part: N('What is the firm worth to the owner?', vu, cur.mUnit, { key: 'vu' }), w: 0.5 },
      { part: N('By how much is the owner’s value below the diversified buyer’s value?', gap * 100, 'pct', { key: 'gap' }), w: 0.3 },
    ];
    const c = calc();
    const covMd = fmtNum(cov, 4);
    if (givenCov) c.r(`**Correlation:** $\\rho_{i,m} = \\frac{Cov(i,m)}{\\sigma_i \\sigma_m} = \\frac{${covMd}}{${tn(si)} \\times ${tn(sm)}} = ${tn(rho)}$.`, 'rho', rho);
    c.r(givenCov
      ? `**Market beta:** $\\beta_U = \\frac{Cov(i,m)}{\\sigma_m^2} = \\frac{${covMd}}{${tn(sm)}^2} = ${tn(bu)}$.`
      : `**Market beta:** $\\beta_U = \\frac{Cov(i,m)}{\\sigma_m^2} = \\rho_{i,m} \\frac{\\sigma_i}{\\sigma_m} = ${tn(rho)} \\times \\frac{${tp(si)}}{${tp(sm)}} = ${tn(bu)}$.`, 'bu', bu);
    c.r(`**Total beta:** $\\beta_{adjusted} = \\frac{\\beta_U}{\\rho_{i,m}} = \\frac{${tn(bu)}}{${tn(rho)}} = \\frac{\\sigma_i}{\\sigma_m} = \\frac{${tp(si)}}{${tp(sm)}} = ${tn(bt)}$.`, 'bt', bt);
    c.r(`**Diversified buyer:** $k = ${tp(rf)} + ${tn(bu)} \\times ${tp(mrp)} = ${tp(kd)}$.`, 'kd', kd * 100);
    c.r(`**Owner:** $k = ${tp(rf)} + ${tn(bt)} \\times ${tp(mrp)} = ${tp(ku)}$.`, 'ku', ku * 100);
    c.r(`**Value to a diversified buyer:** $\\frac{${tn(cf)}}{${tp(kd)} - ${tp(g)}} = ${tn(vd)}$ ${inM(cur)}.`, 'vd', vd);
    c.r(`**Value to the owner:** $\\frac{${tn(cf)}}{${tp(ku)} - ${tp(g)}} = ${tn(vu)}$ ${inM(cur)}.`, 'vu', vu);
    c.r(`**Gap:** $1 - \\frac{${tn(vu)}}{${tn(vd)}} = ${tp(gap)}$.`, 'gap', gap * 100);
    return withCalc(Q('L8.beta', 8, body, chooseParts(items, 3, 5)), c.steps);
  }
  throw new Error('L8_beta: no valid draw');
}

// =====================================================================
// Leveraged buyouts: ROE and D/E
// =====================================================================

export function L8_lbo(): Question {
  for (let att = 0; att < 3000; att++) {
    const cur = pick([USD, EUR]), M = cur.M, name = co();
    const A = rstep(100, 2000, 10), ebit = roundTo(A * rstep(0.08, 0.18, 0.005), 0.1), t = pick([0.2, 0.25, 0.3]);
    const w = rstep(0.5, 0.85, 0.05), rd = rstep(0.04, 0.1, 0.0025), drop = rstep(0.2, 0.5, 0.05);
    const D = A * w, E = A - D, de = D / E, int = rd * D, ni = (ebit - int) * (1 - t), roe = ni / E;
    const roeU = ebit * (1 - t) / A, kdAT = rd * (1 - t);
    const ebit2 = ebit * (1 - drop), roe2 = (ebit2 - int) * (1 - t) / E, roeU2 = ebit2 * (1 - t) / A;
    if (ebit - int <= 0 || Math.abs(roeU - kdAT) < 0.005) continue;
    const boost = roe > roeU;
    const body = p_(`A private-equity fund buys ${name} for ${M(A, 0)}, equal to the book value of its assets, in a leveraged buyout. It finances ${pcs(w, 0)} of the price with debt at an interest rate of ${pcs(rd)} and the rest with equity. ${name} earns EBIT of ${M(ebit, 1)} a year and pays tax at ${pcs(t, 0)}. Ignore debt repayments.`);
    const items: Item[] = [
      { part: N('What is the debt-to-equity ratio after the buyout?', de, 'x', { key: 'de' }), w: 0.4 },
      { part: N('What is the annual net income?', ni, cur.mUnit, { key: 'ni' }), w: 0.5 },
      { part: N('What is the return on equity with the LBO financing?', roe * 100, 'pct', { key: 'roe' }), must: true },
      { part: N('What would the return on equity be if the fund paid entirely with equity?', roeU * 100, 'pct', { key: 'roeU' }), w: 0.5 },
      { part: C('Does the debt raise the return on equity?', ['Yes: the after-tax return on assets is above the after-tax cost of debt', 'No: the after-tax return on assets is below the after-tax cost of debt'], boost ? 0 : 1, 'boost'), w: 0.4 },
      { part: N(`If EBIT falls by ${pcs(drop, 0)}, what is the return on equity with the LBO financing? (Enter a loss as a negative number.)`, roe2 * 100, 'pct', { key: 'roe2' }), w: 0.5 },
      { part: N(`And what would it be with all-equity financing after the same fall?`, roeU2 * 100, 'pct', { key: 'roeU2' }), w: 0.3 },
    ];
    const c = calc();
    c.r(`**Leverage:** $D = ${tp(w)} \\times ${tn(A)} = ${tn(D)}$, $E = ${tn(A)} - ${tn(D)} = ${tn(E)}$; $\\frac{D}{E} = \\frac{${tn(D)}}{${tn(E)}} = ${tn(de)}$.`, 'de', de);
    c.r(`**Net income:** interest $= ${tp(rd)} \\times ${tn(D)} = ${tn(int)}$; $NI = (${tn(ebit)} - ${tn(int)}) \\times (1 - ${tn(t)}) = ${tn(ni)}$ ${inM(cur)}.`, 'ni', ni);
    c.r(`**ROE (LBO):** $\\frac{NI}{E} = \\frac{${tn(ni)}}{${tn(E)}} = ${tp(roe)}$.`, 'roe', roe * 100);
    c.r(`**ROE (all equity):** $\\frac{EBIT (1 - t)}{A} = \\frac{${tn(ebit)} \\times (1 - ${tn(t)})}{${tn(A)}} = ${tp(roeU)}$.`, 'roeU', roeU * 100);
    c.r(`**Leverage effect:** after-tax return on assets $${tp(roeU)}$ against an after-tax cost of debt of $${tp(rd)} \\times (1 - ${tn(t)}) = ${tp(kdAT)}$. ${boost ? 'The assets earn more than the debt costs, so debt raises ROE' : 'The debt costs more than the assets earn, so debt lowers ROE'}: $ROE = ROA + (ROA - r_D(1 - t)) \\frac{D}{E} = ${tp(roeU)} + (${tp(roeU)} - ${tp(kdAT)}) \\times ${tn(de)} = ${tp(roe)}$.`, 'boost');
    c.r(`**After the fall:** EBIT $= ${tn(ebit)} \\times (1 - ${tn(drop)}) = ${tn(ebit2)}$; $ROE = \\frac{(${tn(ebit2)} - ${tn(int)}) \\times (1 - ${tn(t)})}{${tn(E)}} = ${tp(roe2)}$.`, 'roe2', roe2 * 100);
    c.r(`**All equity after the fall:** $\\frac{${tn(ebit2)} \\times (1 - ${tn(t)})}{${tn(A)}} = ${tp(roeU2)}$. Leverage magnifies the swing in ROE: that is the extra risk.`, 'roeU2', roeU2 * 100);
    return withCalc(Q('L8.lbo', 8, body, chooseParts(items, 3, 5)), c.steps);
  }
  throw new Error('L8_lbo: no valid draw');
}

// =====================================================================
// Distress costs and the optimal amount of debt (APV view)
// =====================================================================

const LEVELS = [0, 0.2, 0.4, 0.6, 0.8];

export function L8_distress(): Question {
  for (let att = 0; att < 3000; att++) {
    const cur = pick([USD, EUR]), M = cur.M, name = co();
    const ru = rstep(0.08, 0.12, 0.0025), g = rstep(0.01, 0.03, 0.0025), fcff = rstep(20, 400, 1), vu = fcff / (ru - g);
    const t = pick([0.21, 0.25, 0.3]), bc = rstep(0.15, 0.4, 0.01), pvbc = bc * vu;
    const debts = LEVELS.map(w => roundTo(vu * w, 5));
    const pis = [0, rstep(0.005, 0.02, 0.0025), rstep(0.03, 0.08, 0.005), rstep(0.1, 0.25, 0.01), rstep(0.3, 0.6, 0.01)];
    const vls = debts.map((d, i) => vu + t * d - pis[i] * pvbc);
    const best = vls.indexOf(Math.max(...vls));
    const second = Math.max(...vls.filter((_, i) => i !== best));
    if (best < 1 || best > 3 || vls[best] - second < 0.002 * vu) continue;
    const j = rint(1, 4), Dj = debts[j], ts = t * Dj, dc = pis[j] * pvbc, vl = vls[j];
    const body = p_(`${name} expects free cash flow to the firm of ${M(fcff, 0)} next year, growing at ${pcs(g)} a year forever. Its unlevered cost of capital is ${pcs(ru)} and the tax rate ${pcs(t, 0)}. If it went bankrupt, the costs of bankruptcy (legal fees, asset write-downs, lost customers) would amount to ${pcs(bc, 0)} of its unlevered value. It considers keeping a constant, permanent amount of debt; the probability of default rises with the debt:`) +
      table(['Debt', 'Probability of default'], debts.map((d, i) => [M(d, 0), P(pis[i], 2)]));
    const items: Item[] = [
      { part: N('What is the value of the unlevered firm?', vu, cur.mUnit, { key: 'vu' }), w: 0.5 },
      { part: N('What is the present value of the bankruptcy costs if the firm defaults?', pvbc, cur.mUnit, { key: 'pvbc' }), w: 0.3 },
      { part: N(`With debt of ${M(Dj, 0)}, what is the present value of the tax shield?`, ts, cur.mUnit, { key: 'ts' }), w: 0.5 },
      { part: N(`With debt of ${M(Dj, 0)}, what is the present value of the expected distress costs?`, dc, cur.mUnit, { key: 'dc' }), w: 0.6 },
      { part: N(`With debt of ${M(Dj, 0)}, what is the value of the levered firm?`, vl, cur.mUnit, { key: 'vl' }), must: true },
      { part: C('Which amount of debt maximises the value of the firm?', debts.map(d => M(d, 0)), best, 'opt'), w: 0.7 },
      { part: N('What is the value of the firm at that amount of debt?', vls[best], cur.mUnit, { key: 'vopt' }), w: 0.4 },
    ];
    const c = calc();
    const row = (i: number) => `$${tn(vu)} + ${tn(t)} \\times ${tn(debts[i])} - ${tp(pis[i])} \\times ${tn(pvbc)} = ${tn(vls[i])}$`;
    c.r(`**Unlevered value:** $V_U = \\frac{${tn(fcff)}}{${tp(ru)} - ${tp(g)}} = ${tn(vu)}$ ${inM(cur)}.`, 'vu', vu);
    c.r(`**Bankruptcy costs:** $PV_{BC} = ${tp(bc)} \\times ${tn(vu)} = ${tn(pvbc)}$ ${inM(cur)}.`, 'pvbc', pvbc);
    c.r(`**Tax shield:** permanent debt, so $PV_{TS} = \\tau_c \\times D = ${tn(t)} \\times ${tn(Dj)} = ${tn(ts)}$ ${inM(cur)}.`, 'ts', ts);
    c.r(`**Distress costs:** $PV_{DC} = \\pi_{default} \\times PV_{BC} = ${tp(pis[j])} \\times ${tn(pvbc)} = ${tn(dc)}$ ${inM(cur)}.`, 'dc', dc);
    c.r(`**Levered value:** $V_L = V_U + PV_{TS} - PV_{DC} = ${tn(vu)} + ${tn(ts)} - ${tn(dc)} = ${tn(vl)}$ ${inM(cur)}.`, 'vl', vl);
    c.r(`**Every level:** ${debts.map((d, i) => `$D = ${tn(d, 0)}$: ${row(i)}`).join('; ')}. The highest value is at $D = ${tn(debts[best], 0)}$: beyond it, the expected distress costs grow faster than the tax shield.`, 'opt');
    c.r(`**Value at the optimum:** ${row(best)} ${inM(cur)}.`, 'vopt', vls[best]);
    return withCalc(Q('L8.distress', 8, body, chooseParts(items, 3, 5)), c.steps);
  }
  throw new Error('L8_distress: no valid draw');
}

// =====================================================================
// APV in four steps: unlevered value, tax shields (three debt policies), distress costs
// =====================================================================

export function L8_apv(force?: 'perp' | 'sched' | 'cover'): Question {
  for (let att = 0; att < 3000; att++) {
    const cur = pick([USD, EUR]), M = cur.M, name = co();
    const viaWacc = chance(0.5);
    let ru: number, rd: number, w = 0, re = 0, bu = 0, rf = 0, mrp = 0;
    if (viaWacc) { w = rstep(0.2, 0.5, 0.05); re = rstep(0.09, 0.15, 0.0025); rd = rstep(0.035, 0.07, 0.0025); ru = (1 - w) * re + w * rd; }
    else { bu = rstep(0.6, 1.4, 0.05); rf = rstep(0.02, 0.045, 0.0025); mrp = rstep(0.045, 0.065, 0.0025); ru = rf + bu * mrp; rd = rf + rstep(0.01, 0.03, 0.0025); }
    const g = rstep(0.01, 0.03, 0.0025);
    if (ru - g < 0.04 || ru <= rd) continue;
    const fcff = rstep(20, 600, 1), vu = fcff / (ru - g), t = pick([0.21, 0.25, 0.3]);
    const policy = force ?? pick(['perp', 'sched', 'cover'] as const);
    const c = calc();
    let debt: number, ts: number, debtText: string;
    const tsSteps: string[] = [];
    if (policy === 'perp') {
      debt = roundTo(vu * rstep(0.15, 0.4, 0.01), 5); ts = t * debt;
      debtText = `It keeps a constant amount of debt of ${M(debt, 0)} forever.`;
      tsSteps.push(`**Tax shield:** perpetual debt at a constant level, so $PV_{TS} = \\tau_c \\times D = ${tn(t)} \\times ${tn(debt)} = ${tn(ts)}$ ${inM(cur)}.`);
    } else if (policy === 'sched') {
      debt = roundTo(vu * rstep(0.1, 0.35, 0.01), 5);
      const T = rint(3, 5), bal = Array.from({ length: T }, (_, i) => debt * (1 - i / T));
      const tsy = bal.map(b => t * rd * b), pvs = tsy.map((x, i) => x / Math.pow(1 + rd, i + 1));
      ts = sum(pvs);
      debtText = `It has just borrowed ${M(debt, 0)} and repays it in ${T} equal annual instalments; interest is paid each year on the balance at the start of the year. The repayment schedule is known with certainty.`;
      tsSteps.push(`**Tax shields by year:** $TS_t = \\tau_c \\times r_D \\times D_{t-1}$: ${bal.map((b, i) => `year ${i + 1}: $${tn(t)} \\times ${tp(rd)} \\times ${tn(b)} = ${tn(tsy[i])}$`).join('; ')}.`);
      tsSteps.push(`**PV of the tax shields:** the schedule is certain, so discount at $r_D$: $${tsy.map((x, i) => `\\frac{${tn(x)}}{(1 + ${tp(rd)})^{${i + 1}}}`).join(' + ')} = ${tn(ts)}$ ${inM(cur)}.`);
    } else {
      const k = rstep(0.1, 0.4, 0.05);
      ts = t * k * vu; debt = roundTo(k * fcff / rd, 1);
      debtText = `It sets its interest payments at ${pcs(k, 0)} of each year's free cash flow (a constant interest coverage ratio), so its debt, now ${M(debt, 0)}, moves with the firm.`;
      tsSteps.push(`**Tax shield:** constant interest coverage, $PV_{TS} = \\tau_c \\times k \\times V_U = ${tn(t)} \\times ${tn(k)} \\times ${tn(vu)} = ${tn(ts)}$ ${inM(cur)}.`);
    }
    const distress = chance(0.65), pi = rstep(0.01, 0.08, 0.005), bcost = roundTo(vu * rstep(0.1, 0.3, 0.01), 1), dc = distress ? pi * bcost : 0;
    const vl = vu + ts - dc, eq = vl - debt;
    if (eq <= 0) continue;
    const rate = viaWacc
      ? `At its target leverage of ${pcs(w, 0)} debt to value, its shareholders require ${pcs(re)} and its lenders ${pcs(rd)}.`
      : `Its unlevered beta is ${f2(bu)}, the risk-free rate ${pcs(rf)} and the market risk premium ${pcs(mrp)}. It borrows at ${pcs(rd)}.`;
    const body = p_(`You value ${name} with the APV method. Next year's free cash flow to the firm is ${M(fcff, 0)}, growing at ${pcs(g)} a year forever. ${rate} The corporate tax rate is ${pcs(t, 0)}.`) +
      p_(debtText + ' ' + (distress ? `The probability of default is ${pcs(pi, 1)}, and bankruptcy would cost ${M(bcost, 0)} in present value.` : 'Ignore distress costs.'));
    const items: Item[] = [
      { part: N(viaWacc ? 'What is the unlevered cost of capital (pre-tax WACC)?' : 'What is the unlevered cost of capital?', ru * 100, 'pct', { key: 'ru' }), w: 0.6 },
      { part: N('What is the value of the unlevered firm?', vu, cur.mUnit, { key: 'vu' }), must: true },
      { part: N('What is the present value of the tax shield?', ts, cur.mUnit, { key: 'ts' }), must: true },
      ...(distress ? [{ part: N('What is the present value of the expected distress costs?', dc, cur.mUnit, { key: 'dc' }), w: 0.6 }] : []),
      { part: N('What is the value of the levered firm (APV)?', vl, cur.mUnit, { key: 'vl' }), w: 0.7 },
      { part: N('What is the value of the equity?', eq, cur.mUnit, { key: 'eq' }), w: 0.5 },
    ];
    c.r(viaWacc
      ? `**Unlevered cost of capital:** $r_{pre-tax} = \\frac{E}{E + D} r_E + \\frac{D}{E + D} r_D = ${tn(1 - w)} \\times ${tp(re)} + ${tn(w)} \\times ${tp(rd)} = ${tp(ru)}$.`
      : `**Unlevered cost of capital:** $r_{E,u} = r_f + \\beta_u \\times MRP = ${tp(rf)} + ${tn(bu)} \\times ${tp(mrp)} = ${tp(ru)}$.`, 'ru', ru * 100);
    c.r(`**Unlevered value:** $V_U = \\frac{FCFF_1}{r_U - g} = \\frac{${tn(fcff)}}{${tp(ru)} - ${tp(g)}} = ${tn(vu)}$ ${inM(cur)}.`, 'vu', vu);
    tsSteps.forEach((s, i) => i === tsSteps.length - 1 ? c.r(s, 'ts', ts) : c.s(s));
    if (distress) c.r(`**Distress costs:** $PV_{DC} = \\pi_{default} \\times PV_{BC} = ${tp(pi)} \\times ${tn(bcost)} = ${tn(dc)}$ ${inM(cur)}.`, 'dc', dc);
    c.r(`**APV:** $V_L = V_U + PV_{TS}${distress ? ' - PV_{DC}' : ''} = ${tn(vu)} + ${tn(ts)}${distress ? ` - ${tn(dc)}` : ''} = ${tn(vl)}$ ${inM(cur)}.`, 'vl', vl);
    c.r(`**Equity:** $V_L - D = ${tn(vl)} - ${tn(debt)} = ${tn(eq)}$ ${inM(cur)}.`, 'eq', eq);
    return withCalc(Q('L8.apv', 8, body, chooseParts(items, 3, 5)), c.steps);
  }
  throw new Error('L8_apv: no valid draw');
}

// =====================================================================
// Optimal leverage: levered beta, cost of equity, WACC across debt ratios
// =====================================================================

export function L8_optimal(): Question {
  for (let att = 0; att < 3000; att++) {
    const cur = pick([USD, EUR]), M = cur.M, name = co();
    const bu = rstep(0.7, 1.3, 0.05), rf = rstep(0.02, 0.045, 0.0025), mrp = rstep(0.045, 0.065, 0.0025), t = pick([0.21, 0.25, 0.3]);
    const spreads = [0, rstep(0.008, 0.015, 0.001), rstep(0.015, 0.03, 0.001), rstep(0.035, 0.06, 0.0025), rstep(0.07, 0.11, 0.005)];
    const kds = spreads.map(s => rf + s);
    const des = LEVELS.map(w => w / (1 - w)), bls = des.map(de => bu * (1 + (1 - t) * de)), kes = bls.map(b => rf + b * mrp);
    const waccs = LEVELS.map((w, i) => (1 - w) * kes[i] + w * kds[i] * (1 - t));
    const best = waccs.indexOf(Math.min(...waccs)), second = Math.min(...waccs.filter((_, i) => i !== best));
    const g = rstep(0.01, 0.03, 0.0025), fcff = rstep(20, 500, 1);
    if (best < 1 || best > 3 || second - waccs[best] < 0.0005 || waccs[best] - g < 0.03) continue;
    const vbest = fcff / (waccs[best] - g), j = rint(1, 4), w = LEVELS[j];
    const body = p_(`${name} has an unlevered beta of ${f2(bu)}. The risk-free rate is ${pcs(rf)}, the market risk premium ${pcs(mrp)} and the tax rate ${pcs(t, 0)}. Next year's free cash flow to the firm is ${M(fcff, 0)}, growing at ${pcs(g)} a year forever. Its pre-tax cost of debt depends on how much it borrows:`) +
      table(['Debt to value', 'Pre-tax cost of debt'], LEVELS.map((x, i) => [P(x, 0), i === 0 ? '–' : P(kds[i], 2)])) +
      p_('Relever the beta with β<sub>L</sub> = β<sub>U</sub> × (1 + (1 − t) × D/E).');
    const items: Item[] = [
      { part: N(`At ${pcs(w, 0)} debt to value, what is the debt-to-equity ratio?`, des[j], 'n', { key: 'de' }), w: 0.3 },
      { part: N(`At ${pcs(w, 0)} debt to value, what is the levered beta?`, bls[j], 'n', { key: 'bl' }), w: 0.5 },
      { part: N(`At ${pcs(w, 0)} debt to value, what is the cost of equity?`, kes[j] * 100, 'pct', { key: 'ke' }), w: 0.5 },
      { part: N(`At ${pcs(w, 0)} debt to value, what is the WACC?`, waccs[j] * 100, 'pct', { key: 'wacc' }), must: true },
      { part: C('Which debt ratio minimises the WACC and so maximises firm value?', LEVELS.map(x => P(x, 0)), best, 'opt'), w: 0.7 },
      { part: N('What is the value of the firm at that debt ratio?', vbest, cur.mUnit, { key: 'v' }), w: 0.4 },
    ];
    const c = calc();
    const waccMd = (i: number) => i === 0 ? `$${tp(kes[0])}$` : `$${tn(1 - LEVELS[i])} \\times ${tp(kes[i])} + ${tn(LEVELS[i])} \\times ${tp(kds[i])} \\times (1 - ${tn(t)}) = ${tp(waccs[i])}$`;
    c.r(`**D/E:** $\\frac{${tn(w)}}{1 - ${tn(w)}} = ${tn(des[j])}$.`, 'de', des[j]);
    c.r(`**Levered beta:** $\\beta_L = ${tn(bu)} \\times (1 + (1 - ${tn(t)}) \\times ${tn(des[j])}) = ${tn(bls[j])}$.`, 'bl', bls[j]);
    c.r(`**Cost of equity:** $${tp(rf)} + ${tn(bls[j])} \\times ${tp(mrp)} = ${tp(kes[j])}$.`, 'ke', kes[j] * 100);
    c.r(`**WACC:** $\\frac{E}{V} k_e + \\frac{D}{V} k_d (1 - t) = ${waccMd(j).slice(1)}`, 'wacc', waccs[j] * 100);
    c.r(`**Every ratio:** ${LEVELS.map((x, i) => `${P(x, 0)} ($\\beta_L = ${tn(bls[i])}$, $k_e = ${tp(kes[i])}$): ${waccMd(i)}`).join('; ')}. The lowest WACC is at ${P(LEVELS[best], 0)} debt to value: below it, cheap after-tax debt replaces equity; above it, the rising cost of debt and of equity outweighs the tax benefit.`, 'opt');
    c.r(`**Firm value:** $\\frac{${tn(fcff)}}{${tp(waccs[best])} - ${tp(g)}} = ${tn(vbest)}$ ${inM(cur)}.`, 'v', vbest);
    return withCalc(Q('L8.optimal', 8, body, chooseParts(items, 3, 5)), c.steps);
  }
  throw new Error('L8_optimal: no valid draw');
}

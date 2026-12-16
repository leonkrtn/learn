/* Exercise sheets on financing (Investment and Financing Decisions): equity financing (PE-DebtEquity-A: AquaVibe,
   MacKenzie, A Broker's Promise), debt financing and incentives (Practice exercises week 2: A Tale of Two Bonds, Debt
   today equity tomorrow, To Toil or not to Toil) and Problem Set 3 (High Stakes in Hospitality, the MSc as an NPV
   project). The numbers come from the lecture generators' draws (../generators.ts, ../ps.ts), so the models are the
   ones the practice questions use; the cases follow the sheets' wording and order. */
import { pick, rint, roundTo, rstep } from '@/lib/engine/gen-helpers';
import type { Case } from '@/lib/extra-cases';
import * as G from '../generators';
import { hotelDraw } from '../ps';
import { F, Fs, PROB_NOTE, Pc, Pf, b, cur, inMil, mc, mcFixed, num, p, q, sum, table, ul } from './kit';

// ---------------------------------------------------------------------------------------------------------------
// PE-DebtEquity-A
// ---------------------------------------------------------------------------------------------------------------

/** 1. AquaVibe: proceeds, market value, the perfect-market benchmark and the cost of the IPO. */
export function caseIpo(): Case {
  const d = G.ipoDraw(), c = cur(d.c.s);
  const intro = p(`${d.name} has ${d.n0} million shares outstanding and is about to issue ${d.nNew} million new shares in an IPO. The IPO price has been set at ${c.one(d.P0, 0)} per share, and the underwriting spread is ${Pc(d.s)}. The IPO is a big success with investors, and the share price rises to ${c.one(d.P1, 0)} on the first day of trading. ${inMil(c)}`);
  return {
    fam: 'eq.ipo', title: `${d.name}: the cost of an IPO`, intro, qs: [
      q(`How much did ${d.name} raise from the IPO?`, [num('Proceeds', d.raised, c.m)],
        p(`The firm receives the offer price net of the spread: ${d.nNew} × ${F(d.P0, 0)} × (1 − ${Fs(d.s)}) = ${b(F(d.raised))}. The first-day gain goes to the investors who bought the shares.`)),
      q(`What is the market value of ${d.name} after the IPO?`, [num('Market value', d.mv, c.m)],
        p(`All ${d.n0 + d.nNew} million shares at the first-day price: ${d.n0 + d.nNew} × ${F(d.P1, 0)} = ${b(F(d.mv))}.`)),
      q(`Assume the post-IPO value is the fair market value. Had ${d.name} issued shares directly to investors at their fair value, in a perfect market with no spread and no underpricing, raising the same amount as in (a), what would the share price and the number of new shares have been?`,
        [num('Share price', d.price, c.u), num('New shares', d.newSh, 'msh')],
        p(`The original shareholders would own the firm minus the cash raised: ${F(d.mv)} − ${F(d.raised)} = ${F(d.pre)}, spread over ${d.n0} million shares: ${b(F(d.price))} per share. New shares: ${F(d.raised)} / ${F(d.price)} = ${b(F(d.newSh))} million.`)),
      q('What is the total cost to the original shareholders due to market imperfections? Break it down into underpricing and direct costs.',
        [num('Total cost', d.total, c.m), num('Underpricing', d.under, c.m), num('Direct cost (spread)', d.direct, c.m)],
        p(`Their ${d.n0} million shares are worth ${d.n0} × ${F(d.P1, 0)} = ${F(d.n0 * d.P1)} instead of ${F(d.pre)}: a cost of ${b(F(d.total))}.`) +
        p(`Underpricing: ${d.nNew} × (${F(d.P1, 0)} − ${F(d.P0, 0)}) = ${b(F(d.under))}. Spread: ${d.nNew} × ${F(d.P0, 0)} × ${Fs(d.s)} = ${b(F(d.direct))}. Together ${F(d.under + d.direct)}, the total.`)),
    ],
  };
}

/** 2. MacKenzie: a rights issue and a cheaper one-for-one plan that raises the same. */
export function caseRights(): Case {
  const d = G.rightsDraw(), c = cur(d.c.s), newSh = d.n / d.k;
  const intro = p(`${d.name} currently has ${d.n} million shares outstanding at a price of ${c.one(d.P0, 0)} per share. It would like to raise money and has announced a rights issue: every shareholder receives one right per share, and ${d.k} rights buy one new share at ${c.one(d.X, 0)}. ${inMil(c)}`);
  return {
    fam: 'eq.rights', title: `${d.name}: rights issue`, intro, qs: [
      q(`Assuming the rights issue succeeds, how much money will ${d.name} raise?`, [num('Money raised', d.raised, c.m)],
        p(`${d.n} / ${d.k} = ${F(newSh)} million new shares × ${F(d.X, 0)} = ${b(F(d.raised))}.`)),
      q('What will the share price be after the rights issue (all rights exercised)?', [num('Share price', d.post, c.u)],
        p(`(${d.n} × ${F(d.P0, 0)} + ${F(d.raised)}) / (${d.n} + ${F(newSh)}) = ${F(d.n * d.P0 + d.raised)} / ${F(d.n + newSh)} = ${b(F(d.post))}.`)),
      q(`Suppose instead each right buys one share at ${c.one(d.X2)}. How much will this plan raise?`, [num('Money raised', d.raised, c.m)],
        p(`${d.n} million new shares × ${F(d.X2)} = ${b(F(d.raised))}, the same as before.`)),
      q('What will the share price be after this rights issue?', [num('Share price', d.post2, c.u)],
        p(`(${F(d.n * d.P0)} + ${F(d.raised)}) / ${2 * d.n} = ${b(F(d.post2))}.`)),
      q('Which plan makes the shareholders better off?', [mc(['Neither: shareholders are equally well off', 'The first plan, because the share price stays higher', 'The second plan, because it gives more shares', 'The first plan, because fewer new shares dilute ownership'])],
        p(`A holder of ${d.k} shares who exercises: ${d.k + 1} × ${F(d.post)} − ${F(d.X, 0)} = ${F((d.k + 1) * d.post - d.X)} under the first plan and ${2 * d.k} × ${F(d.post2)} − ${d.k} × ${F(d.X2)} = ${F(2 * d.k * d.post2 - d.k * d.X2)} under the second, both ${d.k} × ${F(d.P0, 0)}. Every shareholder gets rights in proportion, so the price only splits value between old and new shares.`)),
    ],
  };
}

/** 3. A Broker's Promise: average underpricing, rationing and the break-even return for uninformed investors. */
export function caseWinners(): Case {
  const d = G.winnersDraw(), [p1, p2, p3] = d.p, [r1, r2, r3] = d.r, [a1, a2, a3] = d.a;
  const name = pick(['Sterling Horizon', 'Northgate', 'Bluewater', 'Ironbridge']) + ' ' + d.broker;
  const intro = p(`${name} have promised to include their clients in all IPOs they are involved in. ${Pc(p1)} of the time the IPO is “very successful” and appreciates by ${Pc(r1)} on the first day, ${Pc(p2)} of the time it is “successful” and appreciates by ${Pc(r2)}, and ${Pc(p3)} of the time it “fails” and drops by ${Pc(-r3)}. ${PROB_NOTE}`);
  const xs = p1 * a1 * r1 + p3 * a3 * r3;
  return {
    fam: 'eq.winners', title: `${name}: underpricing and the winner’s curse`, intro, qs: [
      q('By how much does the average IPO appreciate on the first day, i.e. what is the average underpricing?', [num('Average first-day return', d.avg * 100, 'pct')],
        p(`${Fs(p1)} × ${Pc(r1)} + ${Fs(p2)} × ${Pc(r2)} + ${Fs(p3)} × (−${Pc(-r3)}) = ${b(Pf(d.avg))}.`)),
      q(`Because of oversubscription a bidder receives ${Pc(a1)} of the shares bid for when the IPO is very successful, ${Pc(a2)} when it is successful and 100% when it fails. Bidding the same amount in every IPO, with a zero one-day return on the amount not invested, what is the expected one-day return?`,
        [num('Expected return', d.rat * 100, 'pct', 3)],
        p(`Weight each outcome by the allocation: ${Fs(p1)} × ${Fs(a1)} × ${Pc(r1)} + ${Fs(p2)} × ${Fs(a2)} × ${Pc(r2)} + ${Fs(p3)} × 1 × (−${Pc(-r3)}) = ${b(Pf(d.rat, 3))}. Uninformed bidders get all of the failures and little of the hits: the winner’s curse.`)),
      q('Suppose the broker can set the IPO price only in the “successful” cases. What minimum first-day return must uninformed investors get in those cases for investing in IPOs still to make sense?', [num('Minimum return', d.xmin * 100, 'pct', 3)],
        p(`Expected return zero: ${F(p1 * a1, 4)} × ${Pc(r1)} + ${F(p2 * a2, 4)} x + ${F(p3 * a3, 2)} × (−${Pc(-r3)}) = 0, so x = ${F(-xs, 5)} / ${F(p2 * a2, 4)} = ${b(Pf(d.xmin, 3))}.`)),
    ],
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Practice exercises week 2
// ---------------------------------------------------------------------------------------------------------------

/** Rating options around the right one: the right rating first, neighbours after. */
function ratingOpts(s: number): string[] {
  const i = G.ratingOf(s), n = G.RATING_NAMES;
  return [n[i], ...[i - 2, i - 1, i + 1, i + 2].filter(j => j >= 0 && j < n.length).map(j => n[j])].slice(0, 4);
}
const ratingTable = () => p('Default spreads by rating (Lecture 2, slide 22):') +
  table(['Rating', ...G.RATINGS.slice(0, 8).map(r => r[0])], [['Spread', ...G.RATINGS.slice(0, 8).map(r => Pc(r[1]))]]) +
  table(['Rating', ...G.RATINGS.slice(8).map(r => r[0])], [['Spread', ...G.RATINGS.slice(8).map(r => Pc(r[1]))]]);

/** 1. A Tale of Two Bonds: risky zero-coupon debt, its rating, equity; then subordinated debt for a second project. */
export function caseArden(): Case {
  const d = G.ardenDraw(), c = cur(d.c.s), pr = d.p === 0.5 ? 'Both scenarios are equally likely' : `High demand has a probability of ${Pc(d.p)}`;
  const H2 = d.H + d.dH, L2 = d.L + d.dL, need = d.I2 * (1 + d.rf), lowSur = Math.max(0, L2 - d.F);
  const intro = p(`${d.name} is a newly established company planning to commercialise an innovative product. The project requires an initial investment of ${c.mil(d.I, 0)} and generates cash flows in one year depending on market adoption: ${c.mil(d.H, 0)} if demand is high and ${c.mil(d.L, 0)} if it is low. ${pr}, and the outcome is uncorrelated with the market. The company finances the entire investment with one-year zero-coupon bonds. The risk-free rate is ${Pc(d.rf)}, there are no bankruptcy costs and no other assets or liabilities. ${inMil(c)}`) + ratingTable();
  const juniorSol = d.F2 <= lowSur + 1e-9
    ? `Even in the low state ${F(L2)} − ${F(d.F)} = ${F(lowSur)} is left for the new bonds, enough to repay them, so they are riskless: face value ${F(d.I2)} × ${Fs(1 + d.rf)} = ${b(F(d.F2))}.`
    : `In the low state only ${F(L2)} − ${F(d.F)} = ${F(lowSur)} is left for the junior bonds. Fair pricing: ${Fs(d.p)} × F₂ + ${Fs(1 - d.p)} × ${F(lowSur)} = ${F(d.I2)} × ${Fs(1 + d.rf)} = ${F(need)}, so F₂ = ${b(F(d.F2))}.`;
  return {
    fam: 'debt.arden', title: `${d.name}: a tale of two bonds`, intro, qs: [
      q('Determine the face value of the debt the company must issue to finance the project.', [num('Face value', d.F, c.m)],
        p(`With zero beta the bonds are priced at the risk-free rate. Bondholders get F if demand is high and all ${F(d.L, 0)} if it is low: ${Fs(d.p)} F + ${Fs(1 - d.p)} × ${F(d.L, 0)} = ${F(d.I, 0)} × ${Fs(1 + d.rf)}, so F = ${b(F(d.F))}.`)),
      q('Which credit rating is most consistent with the bond’s default spread?', [mc(ratingOpts(d.s))],
        p(`Yield ${F(d.F)} / ${F(d.I, 0)} − 1 = ${Pf(d.y)}; spread over the risk-free rate ${Pf(d.s)}, closest to ${b(G.RATING_NAMES[G.ratingOf(d.s)])}.`)),
      q('Calculate the market value of the equity immediately after the investment is undertaken.', [num('Equity value', d.E, c.m)],
        p(`Shareholders get ${F(d.H, 0)} − ${F(d.F)} in the high state and nothing in the low one: ${Fs(d.p)} × ${F(d.H - d.F)} / ${Fs(1 + d.rf)} = ${b(F(d.E))}.`)),
      q(`Before any cash flows are realised, the company can invest ${c.mil(d.I2, 0)} more to expand its network, raising the cash flows by ${c.mil(d.dH, 0)} (high demand) and ${c.mil(d.dL, 0)} (low demand). It finances this with new one-year zero-coupon bonds that mature with the existing ones but are subordinated to them. What is the total face value of the new debt?`,
        [num('Face value of the new bonds', d.F2, c.m)], p(`Cash flows become ${F(H2, 0)} and ${F(L2, 0)}; the senior bonds take ${F(d.F)} first. ${juniorSol}`)),
      q('Recalculate the market value of the original bonds and identify their new credit rating.', [num('Value of the original bonds', d.B1, c.m), mc(ratingOpts(d.s1), 'New rating')],
        p(`The senior bonds now get ${F(Math.min(d.F, L2))} in the low state: (${Fs(d.p)} × ${F(d.F)} + ${Fs(1 - d.p)} × ${F(Math.min(d.F, L2))}) / ${Fs(1 + d.rf)} = ${b(F(d.B1))}. Yield ${F(d.F)} / ${F(d.B1)} − 1 = ${Pf(d.y1)}, spread ${Pf(d.s1)}: ${b(G.RATING_NAMES[G.ratingOf(d.s1)])}. The extra cash flow in the low state makes the old bonds safer.`)),
      q('Calculate the new market value of the equity.', [num('Equity value', d.E2, c.m)],
        p(`Equity keeps what is left after both bonds: (${Fs(d.p)} × ${F(Math.max(0, H2 - d.F - d.F2))} + ${Fs(1 - d.p)} × ${F(Math.max(0, L2 - d.F - d.F2))}) / ${Fs(1 + d.rf)} = ${b(F(d.E2))}, against ${F(d.E)} before.`)),
    ],
  };
}

const SCEN = ['good', 'mediocre', 'bad'];

/** 2. Debt today, equity tomorrow? Straight and convertible debt, payoffs per share and bankruptcy costs. */
export function caseBluePeak(): Case {
  const d = G.bpDraw(), c = cur(d.c.s);
  const ecf = sum(d.probs.map((x, i) => x * d.cf[i]));
  const payS = d.V.map(v => Math.max(0, v - d.F) / d.n), priceS = sum(d.probs.map((x, i) => x * payS[i]));
  const payC = d.V.map((v, i) => d.conv[i] ? v * (1 - d.q) / d.n : (v - Math.min(d.K, v)) / d.n), priceC = sum(d.probs.map((x, i) => x * payC[i]));
  const own = d.conv.map(cv => cv ? d.n / (d.n + d.x) : 1);
  const convWhere = SCEN.filter((_, i) => d.conv[i]).join(' and ');
  const intro = p(`${d.name} is currently an all-equity firm. Its existing assets will generate a certain cash flow of ${c.mil(d.A, 0)} next year and nothing thereafter, and it has ${d.n} million shares outstanding. The discount rate is zero for all cash flows and there are no taxes. The firm considers a new project with an initial outlay of ${c.mil(d.I, 0)} today and a single uncertain cash flow next year:`) +
    table(['Scenario', 'Cash flow (t = 1)', 'Probability'], SCEN.map((s, i) => [s[0].toUpperCase() + s.slice(1), F(d.cf[i], 0), Pc(d.probs[i])])) +
    p(`It raises the ${c.mil(d.I, 0)} by issuing debt. ${inMil(c)} Prices per share and per bond in ${c.s}.`);
  return {
    fam: 'debt.bluepeak', title: `${d.name}: debt today, equity tomorrow?`, intro, qs: [
      q('Estimate the share price before the investment opportunity shows up, and the stand-alone NPV of the project.', [num('Share price before', d.A / d.n, c.u), num('NPV of the project', d.npv, c.m)],
        p(`${F(d.A, 0)} / ${d.n} = ${b(F(d.A / d.n))} per share. Expected project cash flow ${d.probs.map((x, i) => `${Fs(x)} × ${F(d.cf[i], 0)}`).join(' + ')} = ${F(ecf)}, NPV ${F(ecf)} − ${F(d.I, 0)} = ${b(F(d.npv))}.`)),
      q('Straight debt maturing next year: what (minimum) principal must the firm promise for the debtholders to subscribe, and what is the price of one bond with a face value of 100?', [num('Principal', d.F, c.m), num('Price of a 100 bond', d.I / d.F * 100, c.u)],
        p(`Firm value next year: ${d.V.map(v => F(v, 0)).join(', ')}. The debt is paid in full except in the bad scenario, where it takes ${F(d.V[2], 0)}: ${Fs(d.probs[0] + d.probs[1])} F + ${Fs(d.probs[2])} × ${F(d.V[2], 0)} = ${F(d.I, 0)}, so F = ${b(F(d.F))}. One bond: ${F(d.I, 0)} / ${F(d.F)} × 100 = ${b(F(d.I / d.F * 100))}.`)),
      q('With straight debt, what are the payoffs per share next year in each scenario, and the share price after the announcement?', [...SCEN.map((s, i) => num(`Payoff per share, ${s}`, payS[i], c.u)), num('Share price after', priceS, c.u)],
        p(`max(V − ${F(d.F)}, 0) / ${d.n}: ${payS.map(x => b(F(x, 3))).join(', ')}. Price: ${d.probs.map((x, i) => `${Fs(x)} × ${F(payS[i], 3)}`).join(' + ')} = ${b(F(priceS, 3))} = (${F(d.A, 0)} + ${F(d.npv)}) / ${d.n}: shareholders get the whole NPV.`)),
      q(`Instead, the firm issues a convertible bond with a principal of ${c.mil(d.K, 0)}: at maturity bondholders take the principal or convert into x new shares. What (minimum) x raises ${c.mil(d.I, 0)}? What are the price and the conversion ratio k of one convertible with a face value of 100?`,
        [num('Shares x', d.x, 'msh'), num('Price of a 100 bond', d.I / d.K * 100, c.u), num('Conversion ratio k (shares per bond)', d.x / (d.K / 100), 'n')],
        p(`Bondholders convert where their fraction q = x/(${d.n} + x) of the firm is worth more than ${F(d.K, 0)}: in the ${convWhere} scenario${d.conv.filter(Boolean).length > 1 ? 's' : ''}. Fair pricing: ${d.V.map((v, i) => d.conv[i] ? `${Fs(d.probs[i])} × q × ${F(v, 0)}` : `${Fs(d.probs[i])} × ${F(Math.min(d.K, v), 0)}`).join(' + ')} = ${F(d.I, 0)}, so q = ${F(d.q, 4)} and x = q × ${d.n} / (1 − q) = ${b(F(d.x))} million.`) +
        p(`A 100 bond costs ${F(d.I, 0)} / ${F(d.K, 0)} × 100 = ${b(F(d.I / d.K * 100))}; the issue is ${F(d.K / 100, 4)} million bonds, so k = ${F(d.x)} / ${F(d.K / 100, 4)} = ${b(F(d.x / (d.K / 100)))} shares per bond.`)),
      q('With the convertible, what are the payoffs per share and the proportion of the shares the initial shareholders hold in each scenario? What is the share price after the announcement?',
        [...SCEN.map((s, i) => num(`Payoff per share, ${s}`, payC[i], c.u)), ...SCEN.map((s, i) => num(`Initial shareholders’ proportion, ${s}`, own[i] * 100, 'pct')), num('Share price after', priceC, c.u)],
        p(`Where bondholders convert, the old shareholders keep ${d.n}/(${d.n} + ${F(d.x)}) = ${Pf(own.find(x => x < 1) ?? 1)} of the firm; elsewhere they keep 100% and pay the principal. Payoffs per share: ${payC.map(x => b(F(x, 3))).join(', ')}. Price ${b(F(priceC, 3))}, the same as with straight debt.`)),
      q('Which of the two debt securities makes the shareholders better off?', [mc(['Neither: both are fairly priced, so the shareholders get the whole NPV either way', 'Straight debt, because it does not dilute the shareholders', 'The convertible, because it pays a lower principal', 'Straight debt, because its principal is fixed'])],
        p(`Both share prices equal (${F(d.A, 0)} + ${F(d.npv)}) / ${d.n} = ${F((d.A + d.npv) / d.n, 3)}. In a perfect market the choice of security does not change value.`)),
      q('Bankruptcy costs are introduced. What happens to the figures computed for the two securities?', [mc(['Only the straight debt defaults (in the bad scenario), so it needs a higher principal and the share price falls; the convertible never defaults and its figures are unchanged', 'Both securities default in the bad scenario, so both share prices fall', 'Nothing changes for either security', 'Only the convertible is affected, because conversion dilutes the shareholders'])],
        p(`In the bad scenario the firm is worth ${F(d.V[2], 0)} < ${F(d.F)}: the straight debt defaults, and expected bankruptcy costs are borne by the shareholders through a higher principal. The convertible’s principal ${F(d.K, 0)} ≤ ${F(d.V[2], 0)} is always paid.`)),
    ],
  };
}

/** 3. To Toil or not to Toil: the largest effort cost for high effort with own cash, outside equity and debt. */
export function caseEffort(): Case {
  const d = G.effortDraw(), c = cur(d.c.s);
  const amt = (v: number) => v ? c.mil(v, 0) : c.s + '0';
  const out = (pr: number[]) => d.V.map((v, i) => pr[i] ? `${amt(v)} with ${Pc(pr[i])} probability` : '').filter(Boolean).join(' and ');
  const intro = p(`Consider an entrepreneur with an idea for a start-up that requires an investment of ${c.mil(d.I, 0)} at t = 0. At t = 2 the start-up will be worth ${d.V.map(amt).join(', ').replace(/, ([^,]*)$/, ' or $1')}. The probabilities depend on the effort the entrepreneur chooses at t = 1: with high effort ${out(d.ph)}; with low effort ${out(d.pl)}. Effort costs the entrepreneur the monetary equivalent κ. Investors can neither observe nor control effort. The discount rate is zero. ${inMil(c)}`);
  const tms = (pr: number[]) => d.V.map((v, i) => `${Fs(pr[i])} × ${F(v, 0)}`).join(' + ');
  return {
    fam: 'inc.effort', title: 'To toil or not to toil: effort and the financing choice', intro, qs: [
      q(`For which values of κ would the entrepreneur choose high effort if she had the ${c.mil(d.I, 0)} in cash?`, [num('Largest κ', d.Eh - d.El, c.m)],
        p(`Expected value with high effort ${tms(d.ph)} = ${F(d.Eh)}, with low effort ${tms(d.pl)} = ${F(d.El)}. She keeps the whole difference: high effort if κ ≤ ${b(F(d.Eh - d.El))}.`)),
      q('She has no funds and raises outside equity; investors believe she will choose high effort. What share α must investors receive, and what is the maximum κ for which she still exerts high effort?', [num('Investors’ share α', d.alpha * 100, 'pct'), num('Largest κ', d.kE, c.m)],
        p(`α × ${F(d.Eh)} = ${F(d.I, 0)} gives α = ${b(Pf(d.alpha))}. She keeps 1 − α of the gain from effort: κ ≤ ${F(1 - d.alpha, 4)} × ${F(d.Eh - d.El)} = ${b(F(d.kE))}.`)),
      q('She finances the start-up with debt instead. What face value must she promise, and what is the maximum κ for which she exerts high effort?', [num('Face value', d.F, c.m), num('Largest κ', d.kD, c.m)],
        p(`Investors expect ${F(d.I, 0)} under high effort: ${Fs(d.ph[0])} F + ${Fs(d.ph[1])} × ${F(d.V[1], 0)} = ${F(d.I, 0)}, so F = ${b(F(d.F))}. She keeps everything above F, which only the best outcome exceeds: κ ≤ (${Fs(d.ph[0])} − ${Fs(d.pl[0])}) × (${F(d.V[0], 0)} − ${F(d.F)}) = ${b(F(d.kD))}.`)),
      q('Which financing gives the stronger incentive to work hard?', [mc(['Debt: she keeps the whole upside above the face value', 'Outside equity: investors share the risk', 'Both give the same incentive', 'Neither: with outside money she always chooses low effort'])],
        p(`Debt sustains high effort up to κ = ${F(d.kD)}, equity only up to ${F(d.kE)}. Fixed debt payments leave her the full gain at the top, which is where effort pays off.`)),
    ],
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Problem Set 3
// ---------------------------------------------------------------------------------------------------------------

/** 1. High Stakes in Hospitality: pooled equity, riskless debt and signalling. */
export function caseHotel(): Case {
  const d = hotelDraw(), c = cur(d.c.s), city = pick(['Springfield', 'Riverton', 'Lakeside', 'Fairview']);
  const prior = d.q === 0.5 ? 'assign an equal probability to each type' : `believe the hotel is a “star” with probability ${Pc(d.q)}`;
  const intro = p(`An entrepreneur builds the first boutique hotel in an emerging neighbourhood of ${city} and funds it entirely with his own equity. Depending on his relations with travel agencies the hotel is either a rising “star” or just another “common” hotel. A star generates ${c.mil(d.H, 0)} with probability ${Pc(d.pS)} or ${c.mil(d.L, 0)} with probability ${Pc(1 - d.pS)}; a common hotel ${c.mil(d.H, 0)} with probability ${Pc(d.pC)} or ${c.mil(d.L, 0)} with probability ${Pc(1 - d.pC)}. The entrepreneur knows his type; outside investors do not and ${prior}. The discount rate is zero and the hotel generates a single cash flow at the end of the period. ${inMil(c)}`) +
    p(`He can launch an advertising campaign costing ${c.mil(d.K, 0)} that raises the probability of the high cash flow by ${Fs(d.up * 100)} percentage points for either type (star ${Pc(d.pS + d.up)}, common ${Pc(d.pC + d.up)}).`);
  const RET = ['less than the full NPV', 'exactly the full NPV', 'more than the full NPV'];
  return {
    fam: 'ps3.hotel', title: 'High stakes in hospitality: star or common hotel', intro, qs: [
      q('What is the market value of the hotel’s equity? What is its true value if it is a “star” hotel, and if it is a “common” hotel?', [num('Market value', d.V0, c.m), num('True value, star', d.VS, c.m), num('True value, common', d.VC, c.m)],
        p(`Star ${F(d.L, 0)} + ${Fs(d.pS)} × ${F(d.H - d.L, 0)} = ${b(F(d.VS))}; common ${b(F(d.VC))}. Investors price the average: ${Fs(d.q)} × ${F(d.VS)} + ${Fs(1 - d.q)} × ${F(d.VC)} = ${b(F(d.V0))}.`)),
      q('He funds the campaign by issuing outside equity, and investors infer nothing from the choice. What is the true value of a “star” entrepreneur’s stake after raising the equity, and of a “common” one? How much of the campaign’s NPV does each keep?',
        [num('Star entrepreneur’s stake', d.eqS, c.m), num('Common entrepreneur’s stake', d.eqC, c.m), mcFixed(RET, 0, 'The star entrepreneur keeps …'), mcFixed(RET, 2, 'The common entrepreneur keeps …')],
        p(`The campaign adds ${Fs(d.up)} × ${F(d.H - d.L, 0)} = ${F(d.up * (d.H - d.L))} for ${F(d.K, 0)}: NPV ${F(d.npv)} for either type. Investors value the hotel after the campaign at the pooled ${F(d.pooled)} and ask α = ${F(d.K, 0)} / ${F(d.pooled)} = ${F(d.alpha, 4)}.`) +
        p(`Star: (1 − α) × ${F(d.VS1)} = ${b(F(d.eqS))}, a gain of ${F(d.eqS - d.VS)} < ${F(d.npv)} (his shares are underpriced). Common: (1 − α) × ${F(d.VC1)} = ${b(F(d.eqC))}, a gain of ${F(d.eqC - d.VC)} > ${F(d.npv)}.`)),
      q('He funds the campaign with new debt instead; investors still infer nothing. What is the true value of a star hotel’s equity after raising the debt, and of a common hotel’s?', [num('Star hotel’s equity', d.dS, c.m), num('Common hotel’s equity', d.dC, c.m)],
        p(`The low cash flow ${F(d.L, 0)} covers the ${F(d.K, 0)} debt, so it is riskless and fairly priced for both types: star ${F(d.VS1)} − ${F(d.K, 0)} = ${b(F(d.dS))}, common ${F(d.VC1)} − ${F(d.K, 0)} = ${b(F(d.dC))}. Both keep exactly the NPV.`)),
      q('Now investors are sophisticated. What do they infer from an equity issue, and from a debt issue? What fraction of the equity would you ask from an entrepreneur who issues equity?',
        [mc(['Equity issuers are common hotels; debt reveals nothing, since both types are happy to issue it', 'Equity issuers are star hotels; debt issuers are common hotels', 'Nothing can be inferred from either choice', 'Debt issuers are common hotels; equity reveals nothing']), num('Fraction of the equity', d.sep * 100, 'pct')],
        p(`A star would never sell underpriced equity when fairly priced debt is available, so only a common hotel issues equity. Price it as a common hotel: ${F(d.K, 0)} / ${F(d.VC1)} = ${b(Pf(d.sep))}.`)),
    ],
  };
}

/** Growing annuity: n payments, the first C one period from now, growing at g, discounted at r. */
export const growingAnnuity = (C: number, r: number, g: number, n: number) => C / (r - g) * (1 - ((1 + g) / (1 + r)) ** n);

/** The MSc as an NPV project: inputs and results. */
export function mscModel(i: { age: number; D: number; r: number; S1: number; g1: number; S2: number; g2: number; tuition: number; books: number }) {
  const n1 = 65 - i.age, n2 = n1 - i.D;
  const pvJob = growingAnnuity(i.S1, i.r, i.g1, n1), pvMsc = growingAnnuity(i.S2, i.r, i.g2, n2) / (1 + i.r) ** i.D;
  return { n1, n2, pvJob, pvMsc, npv: pvMsc - pvJob - i.tuition - i.books };
}

/** 2. Is pursuing an MSc a positive NPV project? */
export function caseMsc(): Case {
  for (;;) {
    const age = rint(23, 28), D = pick([1, 2, 2]), r = rstep(0.06, 0.09, 0.01), S1 = rstep(25, 40, 1) * 1000, g1 = rstep(0.02, 0.04, 0.001);
    const S2 = roundTo(S1 * rstep(1.2, 1.6, 0.05), 1000), g2 = +(g1 + rstep(0.005, 0.025, 0.001)).toFixed(4);
    const tuition = rstep(10, 30, 1) * 1000, books = rstep(1, 3, 0.5) * 1000, party = rstep(1, 3, 0.5) * 1000;
    if (g2 >= r - 0.005) continue;
    const m = mscModel({ age, D, r, S1, g1, S2, g2, tuition, books }), e = (x: number) => '€' + F(x, 0), k = (x: number) => x / 1000;
    const intro = p(`Suppose you are a few months back and deciding whether to join the programme. Assume a starting age of ${age}, a programme duration of ${D === 1 ? 'one year' : 'two years'} and a discount rate of ${Pc(r)}.`) + ul([
      `Had you stayed in your job, you would be paid ${e(S1)} after tax at the end of the first year, growing at ${Pc(g1, 1)} a year until you retire at 65.`,
      `Tuition is ${e(tuition)} and books cost ${e(books)}, both paid immediately. You plan a great graduation party costing ${e(party)}, worth every penny.`,
      `Your starting salary after the master’s is ${e(S2)}, paid one year after you finish, growing at ${Pc(g2, 1)} a year until you retire at 65.`,
    ]) + p('Amounts in thousands of euros (enter 30 for €30,000).');
    return {
      fam: 'ps3.msc', title: 'Is pursuing an MSc a positive-NPV project?', intro, qs: [
        q('What is the present value of the salaries you give up by leaving your job?', [num('PV of the job salaries', k(m.pvJob), '€k')],
          p(`${m.n1} salaries (age ${age} to 65), a growing annuity: ${e(S1)} / (${Pc(r)} − ${Pc(g1, 1)}) × [1 − (${F(1 + g1, 3)} / ${F(1 + r, 2)})<sup>${m.n1}</sup>] = ${b(e(m.pvJob))}.`)),
        q('What is the present value today of the salaries after the MSc?', [num('PV of the MSc salaries', k(m.pvMsc), '€k')],
          p(`${m.n2} salaries from year ${D + 1}, valued at year ${D} and discounted ${D} year${D > 1 ? 's' : ''}: ${e(S2)} / (${Pc(r)} − ${Pc(g2, 1)}) × [1 − (${F(1 + g2, 3)} / ${F(1 + r, 2)})<sup>${m.n2}</sup>] / ${F(1 + r, 2)}<sup>${D}</sup> = ${b(e(m.pvMsc))}.`)),
        q('What is the NPV of pursuing the MSc?', [num('NPV', k(m.npv), '€k')],
          p(`${e(m.pvMsc)} − ${e(m.pvJob)} − ${e(tuition)} − ${e(books)} = ${b(e(m.npv))}. The party is left out: it is consumption, worth what it costs, not a cost of the degree.`)),
        q('How do living costs in the city of the programme affect the calculation?', [mc(['Only the difference to the living costs you would have while working counts', 'All living costs during the programme must be subtracted', 'They never matter, because you have to live somewhere', 'They are a sunk cost'])],
          p('Incremental cash flows only: you would pay rent and food in your job too, so only extra costs (or savings) caused by studying count.')),
        q('Suppose the salary increase is less risky than the salary level itself: the gap between the two careers is about the same whatever happens. How would that affect the calculation?', [mc(['Discount the salary difference at a lower rate, which raises the NPV', 'Discount both salary streams at a higher rate', 'Nothing changes: risk does not affect the NPV', 'Leave out the salaries after the MSc'])],
          p('What the decision adds is the difference between the two streams. If that difference is less risky, its discount rate is lower and its present value higher.')),
        q('You take a loan for the tuition at the risk-free rate of 4%; the bank knows you will never default. How does the loan affect the calculation?', [mc(['Not at all: a fairly priced loan has an NPV of zero and only changes the timing of payments', 'It raises the NPV because you pay the tuition later', 'It lowers the NPV by the interest paid', 'You must discount everything at 4% instead'])],
          p('The loan is a zero-NPV financing transaction: the present value of the repayments at the risk-free rate equals the amount borrowed.')),
      ],
    };
  }
}

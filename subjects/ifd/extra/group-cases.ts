/* Group work (Investment and Financing Decisions, Group 41): what the group did in its two assignments, as question
   sets per part. Dixon Corp.: The Collinsville Plant (Q1 to Q4) and the Real Options Exercises (problem 3, sequential
   market entry, and problem 2, option to expand). Questions ask for the method, the assumptions, the reasoning and the
   key results of the reports; numbers that follow from the case's inputs are computed by ./group-models.ts, the
   others are the reports' figures. Choice options are shuffled on every render. */
import type { Case, CaseQ } from '@/lib/extra-cases';
import { DIXON, MARKETS, ROUNDS, callPV, dixonExpected, dixonPerDollar, expandModel, marketModel, roundModel, strategyValue } from './group-models';
import { dixonConcepts, roConcepts } from './group-concepts';
import { expandCase, testMarket, transferApv } from './group-transfer';
import { F, b, mc, num, p, q, table, tf, ul } from './kit';

export type Section = { id: string; name: string; gen: () => Case };

const D = 'Dixon Corp.: The Collinsville Plant';
const R = 'Real Options Exercises';
const MIL = 'Amounts in $ million: enter −1.875 for −$1,875 thousand (decimal comma or point).';

const DIXON_INTRO = p(`Dixon Corporation (sulfuric acid, aluminum sulfate, sulfur dioxide) considers buying American Chemical’s
  sodium chlorate plant in Collinsville for $12 million on 31 December 1979. Sodium chlorate is sold to pulp and paper
  mills; power (about 7,000 KWH per ton) is 55–60% of manufacturing cost. A laminate technology still in development could
  cut power use and eliminate graphite. The plan is to finance the purchase with an $8 million bond.`) +
  p(`Given in the assignment: no salvage value, graphite costs +5% and power costs +12% per year after 1984, straight-line
  depreciation over 10 years, tax rate 48%, market risk premium 6%. ${MIL}`);

// ---------------------------------------------------------------------------------------------------------------
// Dixon Q1: comparables and the discount rate
// ---------------------------------------------------------------------------------------------------------------

function dixonQ1(): Case {
  const betas: [string, number, number, string][] = [
    ['Brunswick Chemical', 1.10, 0.830, 'Yes'], ['Southern Chemicals', 1.20, 0.755, 'Yes'], ['Pennwalt', 1.33, 0.680, 'Cross-check'],
    ['Kerr-McGee', 1.06, 0.798, 'Cross-check'], ['Intl. Minerals & Chemicals', 0.81, 0.594, 'Cross-check'], ['Georgia-Pacific', 1.50, 0.666, 'Cross-check'],
    ['American Chemical', 1.20, 0.588, 'No'], ['Universal Paper', 1.52, 0.688, 'No'],
  ];
  const tbl = table(['Firm', 'Equity beta', 'E/V', 'Asset beta', 'Used'], betas.map(([n, be, ev, u]) => [n, F(be), F(ev * 100, 1) + '%', F(be * ev), u]));
  const qs: CaseQ[] = [
    q('Which firms did we use to estimate the discount rate of the Collinsville plant?', [mc([
      'The two pure plays Brunswick Chemical and Southern Chemicals; the four diversified chlorate producers only as a cross-check',
      'Dixon itself, because Dixon makes the investment',
      'All eight firms of Exhibits 1 to 5, equally weighted',
      'American Chemical and Universal Paper, the seller of the plant and its largest customer',
    ])], p(`Twin-firm method: the plant only produces sodium chlorate, so the comparables are the sodium chlorate producers of
      Exhibits 4 and 5, above all the ${b('pure plays Brunswick Chemical and Southern Chemicals')}, whose only business is sodium chlorate.
      Pennwalt, Kerr-McGee, IMC and Georgia-Pacific make chlorate too, but it is a small part of businesses dominated by chemicals,
      oil, fertilizers or paper, so we used them only as a cross-check. American Chemical, Universal Paper and Dixon were not used.`) + tbl),
    q('Why is Dixon’s own equity beta of 1.06 not the right benchmark, although Dixon makes the investment?', [mc([
      'It measures the risk of Dixon’s existing products (sulfuric acid, aluminum sulfate, sulfur dioxide), not of a sodium chlorate plant',
      'Dixon has too much debt for its beta to be unlevered',
      'It was estimated over only two years of trading',
      'The acquirer’s beta always understates the risk of an acquisition',
    ])], p(`The discount rate has to reflect the risk of the ${b('project’s')} cash flows. Dixon’s beta reflects its current business.
      (Only two years of trading is the weakness of the pure plays’ betas, not of Dixon’s.)`)),
    q('How did we turn the comparables’ equity betas into asset betas?', [mc([
      'β_A = β_E · E/V with a beta of zero for debt and preferred stock, book values, E/V averaged over the years in which the beta was estimated',
      'Hamada with market values of debt, as the main estimate',
      'β_A = β_E · V/E',
      'We did not unlever, since the pure plays have no debt',
    ])], p(`β_A = β_E·E/V + β_D·(D+P)/V with β_D = 0. E/V is the share of common stock in total capitalization, averaged over the
      beta estimation years (1977–1978 for the pure plays, which only traded then). ${b('Book values')}, because the case gives no
      market values of debt.`)),
    q('Unlever Brunswick Chemical as we did: equity beta 1.10, common stock 83.0% of capitalization.', [num('Asset beta', 1.10 * 0.83, 'n', 2)],
      p(`β_A = 1.10 × 0.830 = ${b(F(1.10 * 0.83))}. Southern Chemicals: 1.20 × 0.755 = ${F(1.2 * 0.755)}. Both round to 0.91, the asset beta we used.`)),
    q('Why was a debt beta of zero reasonable for these firms?', [mc([
      'The pure plays covered their interest 22 to 53 times in 1977–1978 and the diversified producers are rated A or AA',
      'Debt betas are zero by definition under the CAPM',
      'The firms had no debt at all',
      'Preferred stock absorbs all the risk of the debt',
    ])], p('The debt is very safe, so its beta is close to zero. With a small positive debt beta the asset betas would be slightly higher, but the effect is small.')),
    q('Which discount rate r_A did we get, and from which inputs?', [num('Risk-free rate used', 9.5, 'pct'), num('Asset beta used', 0.91, 'n', 2), num('r_A', 14.96, 'pct')],
      p(`r_A = 9.5% + 0.91 × 6% = ${b('14.96%')}. The long-term Treasury yield of 9.5% matches the ten-year life of the project. The result is
      close to the 15% return on investment the case mentions for a new plant. The average of all six producers was 0.84.`)),
    q('What did the Hamada formula β_A = β_E / (1 + (1 − t)(D+P)/E) give instead, and why did we not use it as the main estimate?', [mc([
      'β_A 1.01 and r_A 15.56%; we kept the simple formula on the pure plays, whose risk comes entirely from sodium chlorate',
      'β_A 0.71 and r_A 13.3%; Hamada ignores taxes',
      'The same 0.91, so the choice does not matter',
      'β_A 1.20 and r_A 16.7%; Hamada is only valid for all-equity firms',
    ])], p(`Hamada assumes a fixed amount of debt and includes taxes, so less of the equity beta is attributed to leverage: β_A 1.01,
      r_A 15.56%. Across all methods r_A lies between ${b('14.5% and 15.6%')}. In Q2 the NPV is −$2.15 million with the Hamada rate.`)),
    q('Why does an asset beta close to 1 make economic sense for a sodium chlorate plant?', [mc([
      'Demand depends on pulp production, which is cyclical: sales fell 12% in the 1975 recession',
      'Sodium chlorate prices are regulated by the TVA',
      'The plant is financed with debt',
      'Power costs are fixed by long-term contract',
    ])], p('Demand for sodium chlorate follows pulp production, which moves with the business cycle (Exhibit 3).')),
    q('True or false: the pure plays’ betas are the most precise estimates in the sample.', [tf(false)],
      p(`${b('False')}. They are based on only two years of trading, so they are less precise. We still preferred them because they are the only firms whose risk comes entirely from sodium chlorate.`)),
  ];
  return { fam: 'dixon.q1', title: 'Q1: Comparable firms and the discount rate', intro: DIXON_INTRO, qs };
}

// ---------------------------------------------------------------------------------------------------------------
// Dixon Q2: free cash flows and NPV without the laminate
// ---------------------------------------------------------------------------------------------------------------

const FCF: [string, string, string, string, string, string, string, string][] = [
  ['1979', '', '', '', '', '(10,600)', '(1,400)', '(12,000)'],
  ['1980', '13,280', '833', '433', '1,060', '(485)', '205', '1,213'],
  ['1981', '16,800', '2,218', '1,153', '1,110', '(525)', '(317)', '1,422'],
  ['1982', '19,760', '3,035', '1,578', '1,160', '(560)', '(266)', '1,912'],
  ['1983', '21,356', '3,134', '1,630', '1,210', '(600)', '(144)', '2,096'],
  ['1984', '23,028', '3,026', '1,574', '1,270', '(600)', '(150)', '2,093'],
  ['1985', '24,870', '2,947', '1,533', '1,337', '(600)', '(166)', '2,104'],
  ['1986', '26,860', '2,817', '1,465', '1,397', '(600)', '(179)', '2,083'],
  ['1987', '29,009', '2,618', '1,361', '1,457', '(600)', '(193)', '2,025'],
  ['1988', '31,329', '2,335', '1,214', '1,517', '(600)', '(209)', '1,923'],
  ['1989', '33,836', '(1,321)', '(687)', '4,852', '(600)', '2,820', '6,385'],
];
export const FCF_TABLE = table(['Year ($000)', 'Sales', 'EBIT', 'NOPAT', 'Dep. & write-off', 'Capex', 'ΔNWC', 'FCF'], FCF);

function dixonQ2(): Case {
  const qs: CaseQ[] = [
    q('Which valuation approach did we use, and how did we define the cash flows?', [mc([
      'APV: unlevered FCF = EBIT(1 − t) + D − CAPEX − ΔNWC discounted at r_A; the side effects of the bond added separately in Q4',
      'WACC: FCF discounted at a weighted cost of capital that includes the bond',
      'Flow to equity: cash flows after interest discounted at the cost of equity',
      'Payback period and IRR only',
    ])], p(`Adjusted present value. The unlevered free cash flows are discounted at r_A = 14.96%; financing comes in Q4. Cash flows at year-end:
      the plant is bought on ${b('31 December 1979 (t = 0)')} and operated from 1980 to 1989 (t = 1 to 10).`)),
    q('Where did the figures for 1980–1984 come from, and what happens to volume after 1984?', [mc([
      'Dixon’s pro forma statements (Exhibit 8); volume stays at 38,000 tons, 95% of the 40,000-ton capacity',
      'Our own forecast; volume grows 8–10% a year with demand',
      'Exhibit 8; volume stays at the 32,000 tons of 1980',
      'American Chemical’s history; volume rises to the full 40,000 tons',
    ])], p(`EBIT for 1980–1984 equals the operating profit of Exhibit 8. Demand grows 8–10% a year, so the plant sells close to capacity,
      but it cannot produce more than 40,000 tons: we kept ${b('38,000 tons')}.`)),
    q('Why is 1980 weak?', [mc([
      'Overcapacity: Union Chemicals and Louisiana Paper add 75,000 tons in 1980, so Dixon sells only 32,000 tons at almost the 1979 price',
      'The plant is shut for the laminate installation',
      'Power prices double in 1980',
      'The purchase price is paid in 1980',
    ])], p('The operating margin falls to 6.3% in 1980 (sales $13.3 million against $15.9 million in 1979).')),
    q('Which growth rates did we use from 1985 on?', [num('Selling price', 8, 'pct'), num('Power costs', 12, 'pct'), num('Graphite costs', 5, 'pct')],
      p(`Price +8% (our assumption), power +12% and graphite +5% (given). Salt, labor, maintenance, other fixed costs, selling and R&D keep growing
      at their 1980–1984 rates from Exhibit 8.`)),
    q('What did we assume about capital expenditures and why?', [mc([
      '$600k a year until 1989 (top of the $475k–600k range), because they go mainly to maintenance and pollution control, which the plant needs until the end',
      'No capital expenditures after 1984, because the plant is written off in 1989',
      'Capital expenditures equal to depreciation',
      '$2.25 million in 1980 for the laminate',
    ])], p(`For 1980–1984 capex was backed out as the change in net PP&E plus depreciation ($485k to $600k). Capex is depreciated straight-line over ten
      years from the following year; the remaining book value in 1989 is written off because there is no salvage value.`)),
    q('Net working capital: what share of sales did we use, and how much was released in 1980?', [num('NWC as % of sales', 9, 'pct'), num('NWC released in 1980', 0.205, '$m', 3)],
      p(`NWC = 10% receivables + 4.5% inventories − 5.5% payables = ${b('9% of sales')}, recovered at book value at the end of 1989. In 1980 sales fall
      below 1979, so $205k of the working capital bought with the plant is released.`)),
    q('How is the $12.0 million purchase price split?', [num('Plant (fixed assets)', 10.6, '$m', 1), num('Working capital', 1.4, '$m', 1)],
      p('$10.6 million of plant plus $1.4 million of net working capital, both at t = 0 (1979).')),
    q('In 1989 the FCF jumps to $6.4 million. The remaining book value of $3,275k is written off at 48%. How large is the tax saving, and what else adds to the jump?', [num('Tax saving from the write-off', 3.275 * 0.48, '$m', 3), mc([
      'The recovery of net working capital ($2.8 million)', 'A salvage value of the plant', 'The laminate savings', 'The repayment of the bond'])],
      p(`3,275 × 48% = ${b('$1.57 million')} of taxes saved, plus the recovery of $2.82 million of NWC. Dixon is profitable as a whole, so the 1989
      loss (EBIT −$1.32 million) still saves taxes at 48%.`) + FCF_TABLE),
    q('Results of Q2: NPV, IRR and present value of the FCFs 1980–1989.', [num('NPV', DIXON.npv / 1000, '$m', 3), num('IRR', 11.45, 'pct'), num('PV of FCF 1980–1989', 10.1, '$m', 1)],
      p(`NPV = ${b('−$1.875 million')}, IRR 11.45% < r_A. The FCFs are worth only $10.1 million, so Dixon would pay $1.9 million more than the plant is worth.`)),
    q('What is the main reason for the negative NPV?', [mc([
      'Power costs rise faster than the selling price: from 47.5% of sales in 1980 to 61.4% in 1989; the margin falls to 5.8%',
      'The discount rate is too high because Dixon’s beta was used',
      'Working capital is never recovered',
      'The bond interest is too high',
    ])], p('Power is already 55–60% of manufacturing cost and grows at 12% against 8% for the price. This is exactly what the laminate addresses.')),
    q('What did the sensitivity analysis show?', [mc([
      'The choice of comparables barely matters (−$1.68m with all six producers, −$2.15m with Hamada); power cost growth matters a lot (−$1.15m at 10%, −$2.64m at 14%)',
      'The NPV turns positive with the Hamada betas',
      'The NPV is insensitive to power cost growth',
      'The NPV turns positive with all six producers',
    ])], p('The conclusion does not depend on the discount rate, but the base case is very sensitive to power costs after 1984.')),
  ];
  return { fam: 'dixon.q2', title: 'Q2: Collinsville without the laminate', intro: DIXON_INTRO, qs };
}

// ---------------------------------------------------------------------------------------------------------------
// Dixon Q3: the laminate
// ---------------------------------------------------------------------------------------------------------------

function dixonQ3(): Case {
  const pvI = 2.25 / (1 + DIXON.rA);
  const tbl = table(['Laminate ($000)', 'Present value'], [['After-tax graphite savings', '2,135'], ['After-tax power savings', '4,648'], ['Depreciation tax shield', '476'],
    ['Investment', '(1,957)'], ['NPV of laminate', '5,301'], ['NPV with 15% lower power needs', '4,637'], ['NPV with 20% lower power needs', '5,965']]);
  const qs: CaseQ[] = [
    q('When is the laminate paid, how much does it cost, and when do the savings start?', [num('Investment', 2.25, '$m'), mc([
      'Paid in December 1980, savings from 1981', 'Paid with the plant in December 1979, savings from 1980', 'Paid in 1985, savings from 1986', 'Paid over ten years with the bond'])],
      p('$2.25 million in December 1980 (t = 1), savings from 1981. Depreciated over ten years, so $225k is still undepreciated in 1989 and written off.')),
    q('Which savings did we include?', [mc([
      'Graphite eliminated completely and power needs cut by 17.5%, the midpoint of the expected 15–20%',
      'Power cut by 30%, as with metal electrodes',
      'Graphite cut by 17.5%, power unchanged',
      'Higher volume, because the plant can produce more',
    ])], p('Only cash flows that change with the laminate: after-tax graphite and power savings, the depreciation tax shield and the investment. Volume and price as in the base case.')),
    q('At which rate did we discount the savings, and why is that conservative?', [mc([
      'At r_A, because the savings depend on the same plant output; they are arguably less risky (independent of the chlorate price), so a lower rate would make the laminate even more valuable',
      'At the risk-free rate, because the savings are certain',
      'At 11.25%, the bond rate',
      'At Dixon’s cost of equity, because Dixon pays for it',
    ])], p('Using r_A = 14.96% understates the value if the savings are less risky than the plant’s profits.')),
    q('True or false: we assumed that the laminate reduces net working capital, because lower power and graphite bills reduce payables.', [tf(false)],
      p(`${b('False')}. Volume and price are unchanged, so we assumed NWC does not change. The slightly lower payables were ignored.`)),
    q(`What is the present value today of the $2.25 million investment at r_A = 14.96%, and the NPV of the laminate if it works?`, [num('PV of the investment', pvI, '$m', 3), num('NPV of the laminate', DIXON.lam / 1000, '$m', 3)],
      p(`2.25 / 1.1496 = ${b(F(pvI, 3))}. NPV = 2.135 (graphite) + 4.648 (power) + 0.476 (depreciation tax shield) − 1.957 = ${b('$5.301 million')}.`) + tbl),
    q('Where does most of the laminate’s value come from?', [mc([
      'The power savings, which grow over time because power costs rise 12% a year',
      'The graphite savings',
      'The depreciation tax shield',
      'Higher sales prices',
    ])], p('Pre-tax savings grow from $2.1 million (1981) to $4.9 million (1989), of which power $1.4 million and $3.6 million. The investment is recovered within the first two years.')),
    q('How sensitive is the laminate’s NPV to the power saving?', [num('NPV at 15% lower power needs', DIXON.lam15 / 1000, '$m', 3), num('NPV at 20% lower power needs', DIXON.lam20 / 1000, '$m', 3)],
      p('Even at the low end of the range the laminate adds $4.64 million, more than enough to make the project positive.')),
    q('Why did we treat the laminate as a real option worth p × $5.30 million?', [mc([
      'Development was only 40% complete; Dixon decides in December 1980 after the pilot results (pilot March 1980): uncertain outcome, irreversible investment, ability to wait',
      'Because the laminate can be sold to competitors',
      'Because the bond lenders require it',
      'Because its NPV is negative',
    ])], p('Dixon does not commit now. Its value today is the probability of success times $5.30 million, and it cannot be negative.')),
  ];
  return { fam: 'dixon.q3', title: 'Q3: The laminate technology', intro: DIXON_INTRO, qs };
}

// ---------------------------------------------------------------------------------------------------------------
// Dixon Q4: recommendation and financing
// ---------------------------------------------------------------------------------------------------------------

function dixonQ4(): Case {
  const be = -DIXON.npv / DIXON.lam, apv = DIXON.npv + DIXON.pvts, beB = -apv / DIXON.lam, pd = dixonPerDollar();
  const ts1 = 8 * 0.1125 * DIXON.tax, maxPrice = 12 + DIXON.npv / 1000 / pd.perDollar, bePriceB = 12 + apv / 1000 / pd.perDollar;
  const tbl = table(['$000', '(a) All-equity', '(b) Bond'], [['NPV without laminate', '(1,875)', '(1,875)'], ['PV of interest tax shields', '–', '1,392'],
    ['NPV / APV without laminate', '(1,875)', '(483)'], ['NPV of laminate (if successful)', '5,301', '5,301'], ['Value if laminate succeeds', '3,426', '4,818'], ['Break-even probability', '35.4%', '9.1%']]);
  const qs: CaseQ[] = [
    q('(a) All-equity: the expected NPV is −1,875 + p × 5,301 ($000). Above which probability of success is it positive, and what is it at p = 50%?', [num('Break-even probability', be * 100, 'pct'), num('Expected NPV at p = 50%', dixonExpected(0.5, false) / 1000, '$m', 3)],
      p(`p* = 1,875 / 5,301 = ${b(F(be * 100, 1) + '%')}. At 50%: −1.875 + 0.5 × 5.301 = ${F(dixonExpected(0.5, false) / 1000, 3)}; at 30% it is still negative (${F(dixonExpected(0.3, false) / 1000, 3)}).`)),
    q('(b) How did we treat the $8 million bond at 11.25%?', [mc([
      'As a loan at market rates without a subsidy (A-rated bonds yield 10.75%, Dixon is unrated); its side effect is the interest tax shield',
      'As a subsidized loan, worth the difference to the A-rated yield',
      'As equity, because it is secured by the plant',
      'We ignored it, since financing never adds value',
    ])], p(`The bond is retired at $1 million a year over 8 years. We attributed the whole bond to the project, because it is secured by the plant and
      sized on it. Costs of financial distress should be small: Dixon had only $1 million of debt against $14.7 million of equity.`)),
    q('What is the interest tax shield in the first year (whole $8 million outstanding)?', [num('Tax shield, first year', ts1, '$m', 3)],
      p(`8 × 11.25% × 48% = ${b('$0.432 million')}, the largest annual shield. Dixon paid $3.8 million of taxes in 1979, so it can use the shields in full.`)),
    q('At which rate did we discount the tax shields, and what is their present value?', [mc([
      'At 11.25%, the cost of debt, because the repayment schedule is fixed and known today',
      'At r_A, because the debt is rebalanced to the plant’s value',
      'At the risk-free rate of 9.5%',
      'At 48%, the tax rate',
    ]), num('PV of the tax shields', DIXON.pvts / 1000, '$m', 3)],
      p(`Fixed schedule, so the shields are as risky as the debt: PV = ${b('$1.392 million')}. At r_A instead they would be worth $1.27 million (APV −$0.61 million,
      break-even 11.5%); the conclusion does not change.`)),
    q('Why did we use APV rather than WACC?', [mc([
      'The debt is repaid on a fixed schedule, so the project’s leverage changes every year and a constant WACC would not fit',
      'WACC cannot handle taxes',
      'APV always gives a higher value',
      'The case asks for the flow-to-equity method',
    ])], p('APV values the unlevered project and adds the financing side effects separately, which suits a known debt schedule.')),
    q('(b) APV without the laminate and break-even probability with the bond:', [num('APV', apv / 1000, '$m', 3), num('Break-even probability', beB * 100, 'pct')],
      p(`APV = −1.875 + 1.392 = ${b(F(apv / 1000, 3))}. p* = 483 / 5,301 = ${b(F(beB * 100, 1) + '%')}. If the laminate works, the investment is worth $4.818 million.`) + tbl),
    q(`Each $1 less paid raises the NPV by less than $1, because a lower price also lowers the depreciation tax shield (10 years straight line, 48%, at r_A). How much, and what is the highest price at which the NPV without the laminate is zero?`,
      [num('NPV gained per $1 less paid', pd.perDollar, 'n', 2), num('Maximum price (all-equity)', maxPrice, '$m', 2)],
      p(`1 − 0.48 × 0.1 × annuity factor (14.96%, 10 years) = 1 − 0.048 × ${F(pd.annuity, 3)} = ${b(F(pd.perDollar, 2))}. Closing the gap of $1.875 million needs a
      price cut of about $2.47 million: maximum price ${b('about $9.53 million')}, less than the PV of the FCFs of $10.1 million.`)),
    q('What did we recommend under all-equity financing?', [mc([
      'Do not proceed at $12 million unless the chance of the laminate working is above 35%; pay at most about $9.5 million or make part of the price depend on the laminate',
      'Proceed at $12 million, because the laminate makes the NPV positive',
      'Never buy the plant, because the base case NPV is negative',
      'Buy the plant and skip the laminate',
    ])], p('Development was only 40% complete, so a probability above 35% is not certain.')),
    q('And with the planned bond financing?', [mc([
      'Go ahead: it only needs a 9% chance that the laminate works; break-even price about $11.36 million',
      'Do not proceed, because the APV is still negative',
      'Go ahead only if the laminate is certain to work',
      'Replace the bond by equity to save the interest',
    ]), num('Break-even price with the bond', bePriceB, '$m', 2)],
      p(`Break-even price = 12,000 − 483 / 0.76 ≈ ${b('$11.36 million')}. A 9% chance is plausible: metal electrodes already achieve similar savings,
      development was 40% complete, the pilot was three months after the purchase.`)),
    q('Which arguments and risks did we name at the end?', [mc([
      'American must sell the plant to meet its antitrust commitment, which gives Dixon bargaining power; the main risks are faster power cost growth and a failure of the laminate',
      'American can wait for a better offer; the main risk is the interest rate',
      'Dixon must buy to avoid a hostile takeover; the main risk is the tax rate',
      'The plant has a large salvage value that protects Dixon',
    ])], p('A failure of the laminate would leave Dixon with a plant that is slightly overpriced; faster power cost growth hits the base case hardest.')),
  ];
  return { fam: 'dixon.q4', title: 'Q4: Recommendation and financing', intro: DIXON_INTRO, qs };
}

// ---------------------------------------------------------------------------------------------------------------
// Real options, problem 3: sequential market entry
// ---------------------------------------------------------------------------------------------------------------

const mkTable = (ms: typeof MARKETS) => table(['Market', 'Investment', 'Value in 1 year if success', 'if failure'], ms.map(m => [m.name, '$' + F(m.I), '$' + F(m.up), '$' + F(m.down)]));
const RO_P3_INTRO = (ms: typeof MARKETS) => p(`A new product can be launched in several markets. The product either succeeds or fails in all markets together, each with
  probability 50%. The values below are reached one year after entering a market; the discount rate is 5%. Amounts in dollars.`) + mkTable(ms);

function roSeqAB(): Case {
  const [A, B] = MARKETS, a = marketModel(A), bm = marketModel(B);
  const ab = strategyValue([A], [B]), ba = strategyValue([B], [A]), both = a.now + bm.now, a0b2 = a.now + 0.5 * bm.succ / 1.05 ** 2;
  const qs: CaseQ[] = [
    q('Which key assumption about the information did we make?', [mc([
      'Success is revealed only by selling the product: one year after the first market is entered; waiting without entering gives no information',
      'Success is revealed after one year whether or not a market is entered',
      'Each market succeeds or fails independently',
      'Investments are paid one year after entry',
    ])], p('Each investment is paid at entry, and the values one year after entry are discounted back to the entry date.')),
    q('(a) NPVs of entering immediately:', [num('Market A', a.now, '$'), num('Market B', bm.now, '$'), num('Both now', both, '$')],
      p(`A: 0.5 × (160 + 80) = 120 → 120 / 1.05 = 114.29 → NPV ${b(F(a.now))}. B: 82.50 → 78.57 → NPV ${b(F(bm.now))}. Both now: ${b(F(both))}.`)),
    q('NPVs at entry in year 1, once the outcome is known:', [num('A after success', a.succ, '$'), num('B after success', bm.succ, '$'), num('A after failure', a.fail, '$'), num('B after failure', bm.fail, '$')],
      p(`A: 160/1.05 − 100 = ${F(a.succ)}, 80/1.05 − 100 = ${F(a.fail)}. B: 140/1.05 − 55 = ${F(bm.succ)}, 25/1.05 − 55 = ${F(bm.fail)}. After a failure neither market is entered.`)),
    q('(b) How many entry combinations did we list, and how did we eliminate most of them?', [num('Combinations', 16, 'n', 0), mc([
      'Delaying the first entry never pays (no information arrives); year 2 is worse than year 1; entering later regardless of the outcome is worse than now; never is worse than entering only after success',
      'We computed all 16 and picked the highest without any argument',
      'Only strategies entering both markets now are feasible',
      'We eliminated every strategy with a negative NPV in the failure state',
    ])], p('Each market now, in one year, in two years or never: 4 × 4 = 16. Three strategies remain: both now; A now and B in year 1 if success; B now and A in year 1 if success.')),
    q('Values of the two remaining sequential strategies (the deferred market entered in year 1 only after success):', [num('A now, B later', ab, '$'), num('B now, A later', ba, '$')],
      p(`A now, B later: 14.29 + 0.5 × 78.33 / 1.05 = ${b(F(ab))}. B now, A later: 23.57 + 0.5 × 52.38 / 1.05 = ${b(F(ba))}. Both now: ${F(both)}.`)),
    q('Which strategy is optimal, and why is it not B first, although B has the higher NPV?', [mc([
      'A now, B later: the first market must be accepted in both states, the deferred one only after success; B has the higher value of waiting (13.73 vs 10.66), so keep the option on B open',
      'B now, A later: always enter the market with the highest NPV first',
      'Both now: both NPVs are positive',
      'Wait one year with both markets',
    ]), num('Value of waiting, market B', bm.wait, '$')],
      p(`Value of waiting = value of entering in year 1 only after success − NPV now: B ${F(bm.later)} − ${F(bm.now)} = ${b(F(bm.wait))}, A ${F(a.later)} − ${F(a.now)} = ${F(a.wait)}.
      The optimal strategy is worth ${F(ab)}, ${b(F(ab - both))} more than entering both now.`)),
    q('In our table, “A now, B in year 2 if success” is worth more than “both now”. What is it worth, and why was it still eliminated?', [num('A now, B in year 2', a0b2, '$'), mc([
      'The outcome is already known after one year, so waiting a second year only postpones B’s payoff',
      'Year 2 is beyond the product’s life',
      'Its value is negative',
      'B can no longer be entered after year 1',
    ])], p(`14.29 + 0.5 × 78.33 / 1.05² = ${b(F(a0b2))} < ${F(ab)} with B in year 1.`)),
  ];
  return { fam: 'ro.seq', title: 'Problem 3 (a, b): Sequential entry into markets A and B', intro: RO_P3_INTRO(MARKETS.slice(0, 2)), qs };
}

function roSeqC(): Case {
  const [A, B, C] = MARKETS, a = marketModel(A), bm = marketModel(B), c = marketModel(C);
  const best = strategyValue([C], [A, B]), next = strategyValue([A], [B, C]), all = strategyValue([A, B, C], []);
  const qs: CaseQ[] = [
    q('(c) Which general rule did we state for choosing the test market?', [mc([
      'Enter now only the market with the lowest value of waiting (plus markets where waiting has no value); defer the rest and enter them only if their NPV is then positive',
      'Enter now the market with the highest NPV',
      'Enter now every market with a positive NPV',
      'Enter now the market with the largest investment',
    ])], p('All markets reveal the same information, so obtain it where it costs the least. The best test market usually loses the least after a failure, which need not be the market with the highest NPV.')),
    q('True or false: if at least one market is entered now, a strategy is worth the sum of all markets’ NPVs plus the value of waiting of the deferred markets.', [tf(true)],
      p(`${b('True')}. E.g. C now, A and B later: ${F(a.now)} + ${F(bm.now)} + ${F(c.now)} + ${F(a.wait)} + ${F(bm.wait)} = ${F(best)}.`)),
    q('(d) Market C (investment 40, worth 55 or 40):', [num('NPV now', c.now, '$'), num('NPV after success', c.succ, '$'), num('NPV after failure', c.fail, '$'), num('Value of waiting', c.wait, '$')],
      p(`Now: 47.5/1.05 − 40 = ${F(c.now)}. Success: 55/1.05 − 40 = ${F(c.succ)}. Failure: 40/1.05 − 40 = ${F(c.fail)}. Waiting: 0.5 × ${F(c.succ)} / 1.05 − ${F(c.now)} = ${b(F(c.wait))}, against ${F(a.wait)} for A and ${F(bm.wait)} for B.`)),
    q('Values of the strategies with three markets:', [num('C now, A and B later', best, '$'), num('A now, B and C later', next, '$'), num('All three now', all, '$')],
      p(`The rule picks C as the test market: ${b(F(best))}, the highest of the seven strategies that enter at least one market now.`) +
      table(['Strategy (deferred markets in year 1 only if success)', 'Value'], [['A, B and C now', F(all)], ['A and B now, C later', F(strategyValue([A, B], [C]))], ['A and C now, B later', F(strategyValue([A, C], [B]))],
        ['B and C now, A later', F(strategyValue([B, C], [A]))], ['A now, B and C later', F(next)], ['B now, A and C later', F(strategyValue([B], [A, C]))], ['C now, A and B later', F(best)]])),
    q('Why is C the best test market although it is the least valuable market on its own?', [mc([
      'It needs a small investment and loses very little if the product fails',
      'It has the highest NPV after success',
      'It is entered last',
      'Its value does not depend on success',
    ])], p(`After a failure C loses only ${F(-c.fail)}, against ${F(-a.fail)} for A and ${F(-bm.fail)} for B.`)),
  ];
  return { fam: 'ro.seqc', title: 'Problem 3 (c, d): The rule and market C', intro: RO_P3_INTRO(MARKETS), qs };
}

// ---------------------------------------------------------------------------------------------------------------
// Real options, problem 2: option to expand
// ---------------------------------------------------------------------------------------------------------------

const RO_P2_INTRO = p(`A division wants to launch a product in three rounds. Round 1 costs $145 million now and brings inflows of 10, 12 and 15 in years 1–3;
  round 2 costs $250 million in year 3 (inflows 20, 24, 30 in its first three years); round 3 costs $450 million in year 6 (inflows 40, 48, 60).
  The hurdle rate is 15% (the core business uses 10%, the president suggested 8%), the risk-free rate 5%, the volatility between 40% and 60%.
  The license may be withdrawn if the launch does not start within the year. Amounts in $ million.`) +
  table(['Round', 'Year', 'Investment', 'Inflows in its years 1, 2, 3'], ROUNDS.map((r, i) => [String(i + 1), String(r.year), F(r.X, 0), r.cf.join(', ')]));

function roExpand(): Case {
  const r1 = roundModel(ROUNDS[0]), r2 = roundModel(ROUNDS[1]), e = expandModel(0.5);
  const tbl = table(['σ', '40%', '45%', '50%', '55%', '60%'], [
    ['σ√t', ...[0.4, 0.45, 0.5, 0.55, 0.6].map(s => F(expandModel(s).v, 3))],
    ['Call on round 2', ...[0.4, 0.45, 0.5, 0.55, 0.6].map(s => F(expandModel(s).call.c, 1))],
    ['Rounds 1 and 2', ...[0.4, 0.45, 0.5, 0.55, 0.6].map(s => F(expandModel(s).value, 1))],
  ]);
  const qs: CaseQ[] = [
    q('How did we value the rounds?', [mc([
      'Inflows at 15% with a perpetuity growing at 3% after their third year; later rounds as Black-Scholes European calls with S = PV today of the inflows, X = investment, PV(X) at the risk-free 5%',
      'All rounds at their NPV at 15%',
      'Binomial tree on the firm’s share price',
      'Inflows at the risk-free rate, investments at 15%',
    ])], p('PV(X) = X / 1.05^t, because the investment is a fixed amount (as in the pricing table in the case’s appendix).')),
    q('Why was round 1 valued at its NPV and not as an option?', [mc([
      'The license may be withdrawn if the launch does not start within the year, so round 1 has to be decided now',
      'Round 1 has a positive NPV',
      'Round 1 has no uncertainty',
      'Its inflows are certain',
    ])], p('There is no flexibility to wait on round 1.')),
    q('Round 1: value of its inflows and NPV.', [num('PV of inflows', r1.atDate, '$m', 1), num('NPV of round 1', r1.npvAt, '$m', 1)],
      p(`Terminal value at year 3: 15 × 1.03 / (0.15 − 0.03) = ${F(r1.tv)}. PV = 10/1.15 + 12/1.15² + (15 + ${F(r1.tv)})/1.15³ = ${b(F(r1.atDate, 1))}; NPV = ${F(r1.atDate, 1)} − 145 = ${b(F(r1.npvAt, 1))}.`)),
    q('Round 2 as a call: inputs.', [num('Inflows at year 3', r2.atDate, '$m', 1), num('S (today)', r2.S, '$m', 1), num('PV(X)', r2.PVX, '$m', 1), num('NPVq = S / PV(X)', r2.npvq, 'n', 3)],
      p(`Inflows worth ${F(r2.atDate, 1)} at year 3 → S = ${F(r2.atDate, 1)} / 1.15³ = ${b(F(r2.S, 1))}. PV(X) = 250 / 1.05³ = ${b(F(r2.PVX, 1))}. NPVq = ${b(F(r2.npvq, 3))}.`)),
    q('What did the analyst’s static DCF (committing to both rounds today, everything at 15%) give?', [num('Static NPV of rounds 1 + 2', r1.npvAt + r2.staticNpv, '$m', 1)],
      p(`−32.7 for round 1 and (224.6 − 250) / 1.15³ = ${F(r2.staticNpv, 1)} for round 2: ${b(F(r1.npvAt + r2.staticNpv, 1))}.`)),
    q('At σ = 50%: cumulative volatility, call on round 2 and value of rounds 1 and 2.', [num('σ√t', e.v, 'n', 3), num('Call on round 2', e.call.c, '$m', 1), num('Rounds 1 + 2', e.value, '$m', 1)],
      p(`σ√t = 0.5 × √3 = ${F(e.v, 3)}. With NPVq ${F(r2.npvq, 3)} the call is ${F(e.call.c / r2.S * 100, 1)}% of S: ${b(F(e.call.c, 1))}. Rounds 1 + 2 = −32.7 + ${F(e.call.c, 1)} = ${b(F(e.value, 1))}.
      The value is zero at a volatility of about 50.6%.`) + tbl),
    q('Two comparisons for round 2: against committing today (S − PV(X)) and against the static DCF. What did we find at σ = 50%?', [num('Committing today, S − PV(X)', r2.S - r2.PVX, '$m', 1), num('Value of flexibility', e.flex, '$m', 1), mc([
      'Part of the gain over the static DCF comes only from discounting the fixed investment at the risk-free rate instead of 15%',
      'Both comparisons give the same number',
      'The flexibility is worth less than the static DCF',
      'The gain comes from lowering the hurdle rate to 8%',
    ])], p(`Flexibility = ${F(e.call.c, 1)} − (${F(r2.S - r2.PVX, 1)}) = ${b(F(e.flex, 1))} (90 to 111 over σ 40–60%). Gain against the static DCF: ${F(e.gain, 1)} (39 to 59).
      No lower hurdle rate is needed to show that the expansion has value.`)),
    q('Our recommendation on rounds 1 and 2 alone:', [mc([
      'Do not invest on this basis: the value is negative for three of five volatilities and about zero at 50%, a bet on the upper half of the range',
      'Invest, because the call on round 2 is worth more than the NPV of round 1',
      'Invest only if the hurdle rate is lowered to 8%',
      'Never invest, since the static NPV is negative',
    ])], p('The decision depends on the additional option in year 6 (part b).')),
    q('True or false: we adjusted the Black-Scholes value for dividends, because the inflows of round 1 leave the project before year 3.', [tf(false)],
      p(`${b('False')}. The underlying of round 2 is its own inflows, and none of them leaves before the investment date, so no dividend adjustment.`)),
  ];
  return { fam: 'ro.expand', title: 'Problem 2 (a): Rounds 1 and 2 as an option to expand', intro: RO_P2_INTRO, qs };
}

function roRound3(): Case {
  const r1 = roundModel(ROUNDS[0]), r2 = roundModel(ROUNDS[1]), r3 = roundModel(ROUNDS[2]), e = expandModel(0.5);
  const v3 = 0.5 * Math.sqrt(6), c3 = callPV(r3.S, r3.PVX, v3).c, prog = r1.npvAt + e.call.c + c3;
  const qs: CaseQ[] = [
    q('Round 3 ($450 million in year 6): inputs as a call.', [num('Inflows at year 6', r3.atDate, '$m', 1), num('S (today)', r3.S, '$m', 1), num('PV(X)', r3.PVX, '$m', 1), num('NPVq', r3.npvq, 'n', 3)],
      p(`NPV at year 6 = ${F(r3.atDate, 1)} − 450 = ${F(r3.npvAt, 1)}. S = ${F(r3.atDate, 1)} / 1.15⁶ = ${F(r3.S, 1)}; PV(X) = 450 / 1.05⁶ = ${F(r3.PVX, 1)}.`)),
    q('(i) Round 3 independent of round 2: cumulative volatility, call value and value of the program at σ = 50%.', [num('σ√t', v3, 'n', 3), num('Call on round 3', c3, '$m', 1), num('Program', prog, '$m', 1)],
      p(`σ√t = 0.5 × √6 = ${F(v3, 3)}; call ${b(F(c3, 1))} (${F(c3 / r3.S * 100, 1)}% of S). Program = −32.7 + 32.1 + 61.2 = ${b(F(prog, 1))}.`)),
    q('Why is round 3 the most valuable of the options?', [mc([
      'It has the longest time to expiry and its NPV at the investment date is close to zero',
      'It has the largest investment',
      'It has the highest NPVq',
      'It is valued at a lower discount rate',
    ])], p(`NPVq ${F(r3.npvq, 3)} is lower than round 2’s ${F(r2.npvq, 3)}, but six years of volatility outweigh that.`)),
    q('(ii) If round 2 is a prerequisite for round 3, how did we value it?', [mc([
      'As a compound call (an option on an option), with round 3’s value perfectly correlated with round 2’s (1.315 ×), by numerical integration over the lognormal value of round 2 in year 3, equivalent to Geske',
      'By adding the two Black-Scholes calls as in (i)',
      'As a single call with twelve years to expiry',
      'With a binomial tree on market A and B',
    ]), num('Ratio of round 3 to round 2 value (S₃ / S₂)', r3.S / r2.S, 'n', 3)],
      p(`By investing $250 in year 3 the firm gets round 2’s inflows plus the right to invest $450 three years later. Ratio ${F(r3.S, 1)} / ${F(r2.S, 1)} = ${b(F(r3.S / r2.S, 3))}.
      In year 3 the call on round 3 is valued with Black-Scholes, and round 2 is undertaken if its inflows plus that call are worth more than $250.`)),
    q('(ii) Results:', [num('Round 2 + option on round 3', 83.7, '$m', 1), num('Program', 51.0, '$m', 1), num('Value the option on round 3 adds', 51.6, '$m', 1)],
      p(`Program = −32.7 + 83.7 = ${b('51.0')}. The option on round 3 adds 51.6 instead of 61.2, because it is only available in states where round 2 is undertaken.`)),
    q('How does the option on round 3 change the decision on round 2 in year 3?', [num('Critical value of round 2 inflows in year 3', 196.1, '$m', 1), mc([
      'Invest in round 2 from $196.1 million instead of $250 million, accepting an NPV down to −$53.9 million; the risk-neutral probability of investing rises from 19.2% to 27.6%',
      'Round 2 now needs inflows above $300 million',
      'Round 2 is always undertaken',
      'Nothing changes',
    ])], p('Round 2 also keeps round 3 alive, so the threshold falls below the investment.')),
    q('True or false: a correlation below one between rounds 2 and 3 would increase the value of the compound option.', [tf(false)],
      p(`${b('False')}. High values of round 3 would then not always coincide with the states in which round 2 is undertaken, so the value falls.`)),
    q('Our final recommendation to the committee:', [mc([
      'Invest in round 1 today, approving only the $145 million; decide on rounds 2 and 3 in years 3 and 6 (round 2 if its inflows exceed about $196 million); case (ii) is more realistic',
      'Approve all three rounds today',
      'Reject the program because round 1 has a negative NPV',
      'Wait one year before round 1',
    ])], p('Each round adds capacity for the same product, so round 2 being a prerequisite is the more realistic case, and even then the program is worth $51.0 million.')),
  ];
  return { fam: 'ro.round3', title: 'Problem 2 (b): Adding round 3', intro: RO_P2_INTRO, qs };
}

export const GROUPS: { id: string; name: string; sections: Section[] }[] = [
  { id: 'dixon', name: D, sections: [
    { id: 'dixon.q1', name: 'Q1: Comparables and discount rate', gen: dixonQ1 },
    { id: 'dixon.q2', name: 'Q2: Cash flows and NPV without laminate', gen: dixonQ2 },
    { id: 'dixon.q3', name: 'Q3: The laminate', gen: dixonQ3 },
    { id: 'dixon.q4', name: 'Q4: Recommendation and financing', gen: dixonQ4 },
  ] },
  { id: 'ro', name: R, sections: [
    { id: 'ro.seq', name: 'Problem 3 (a, b): markets A and B', gen: roSeqAB },
    { id: 'ro.seqc', name: 'Problem 3 (c, d): rule and market C', gen: roSeqC },
    { id: 'ro.expand', name: 'Problem 2 (a): rounds 1 and 2', gen: roExpand },
    { id: 'ro.round3', name: 'Problem 2 (b): round 3', gen: roRound3 },
  ] },
  { id: 'more', name: 'Concepts and transfer', sections: [
    { id: 'concepts.dixon', name: 'Dixon: concepts and what-ifs', gen: dixonConcepts },
    { id: 'concepts.ro', name: 'Real options: concepts and what-ifs', gen: roConcepts },
    { id: 'transfer.apv', name: 'Transfer: comparables, APV, technology option', gen: transferApv },
    { id: 'transfer.market', name: 'Transfer: choose the test market', gen: testMarket },
    { id: 'transfer.expand', name: 'Transfer: option to expand', gen: expandCase },
  ] },
];
export const SECTIONS: Section[] = GROUPS.flatMap(g => g.sections);

/** n questions drawn from every section except the transfer cases (whose questions need their own case text), each
    with its section's name in front. */
export function mixed(n = 10): Case {
  const all = SECTIONS.filter(s => !s.id.startsWith('transfer.')).flatMap(s => { const c = s.gen(); return c.qs.map(x => ({ ...x, text: `<span class="from">${c.title}</span>${x.text}` })); });
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return { fam: 'mixed', title: 'Mixed questions from both assignments', intro: p(MIL + ' Market amounts in problem 3 are in dollars.'), qs: all.slice(0, n) };
}

/** The summary to read before the exam: what the group did, per question, with the key numbers. */
export const SUMMARY = `<h3>${D}</h3>` +
  p(`${b('Task.')} Should Dixon buy American Chemical’s Collinsville sodium chlorate plant for $12 million (31 Dec 1979)? Q1 discount rate from comparables, Q2 FCF and NPV without the laminate,
    Q3 value of the laminate technology, Q4 recommendation (a) all-equity, (b) with the $8 million bond.`) +
  p(`${b('Method.')} APV: FCF = EBIT(1 − t) + D − CAPEX − ΔNWC at r_A, financing side effects added separately. t = 0 is 31 Dec 1979, operations 1980–1989, tax 48%.`) +
  ul([
    `${b('Q1.')} Pure plays Brunswick and Southern Chemicals (only sodium chlorate); unlevered with β_A = β_E·E/V, debt beta 0, book values, E/V 1977–78 → β_A 0.91 for both. Dixon’s 1.06 not used (other products).
      r_A = 9.5% + 0.91 × 6% = ${b('14.96%')} (≈ the case’s 15%). Hamada: 1.01 → 15.56%. Range 14.5–15.6%.`,
    `${b('Q2.')} 1980–84 from Exhibit 8 (1980 weak: overcapacity, 32,000 t, margin 6.3%); then 38,000 t, price +8%, power +12%, graphite +5%, capex $600k, NWC 9% of sales.
      Price $12.0m = $10.6m plant + $1.4m NWC. 1989: NWC recovery $2.82m and write-off of $3,275k (tax saving $1.57m).
      ${b('NPV −$1.875m')}, IRR 11.45%, PV of FCFs $10.1m. Cause: power rises from 47.5% to 61.4% of sales. Very sensitive to power growth (10%: −1.15m, 14%: −2.64m).`,
    `${b('Q3.')} $2.25m in Dec 1980, graphite eliminated, power −17.5% (midpoint), at r_A (conservative), NWC unchanged. PVs: graphite 2.135, power 4.648, tax shield 0.476, investment −1.957 →
      ${b('NPV $5.301m')} (15%: 4.637, 20%: 5.965). Development only 40% complete → a real option worth p × 5.301.`,
    `${b('Q4.')} (a) −1.875 + p × 5.301 > 0 if ${b('p > 35.4%')}. (b) Bond at market rate (no subsidy), tax shields 48% of interest at 11.25% (fixed schedule): PV $1.392m, ${b('APV −$0.483m')}, break-even p 9.1%.
      APV not WACC because leverage changes every year. Recommendation: all-equity only at ≤ $9.5m (each $1 off adds $0.76) or a price tied to the laminate; with the bond go ahead
      (break-even price ≈ $11.36m). American must sell (antitrust) → bargaining power. Risks: power costs, laminate failure.`,
  ]) + FCF_TABLE +
  `<h3>${R}</h3>` +
  p(`${b('Problem 3: sequential markets.')} A: 100 → 160/80, B: 55 → 140/25, C: 40 → 55/40, success 50% everywhere, 5%. Assumption: only entering a market reveals success.`) +
  ul([
    `(a) NPV now A 14.29, B 23.57, both ${b('37.86')}.`,
    `(b) 16 combinations, eliminated by argument; three remain. ${b('A now, B in year 1 only after success: 51.59')} (optimal), B now/A later 48.51. Value of waiting A 10.66, B 13.73: keep the option on B.`,
    `(c) Enter now only the market with the lowest value of waiting; defer the rest. Value = sum of NPVs + value of waiting of the deferred markets.`,
    `(d) C: NPV 5.24, waiting 0.66 → ${b('C now, A and B later: 67.48')} (A now, B and C later 57.48; all now 43.10). C is the cheap test market that loses little after failure.`,
  ]) +
  p(`${b('Problem 2: option to expand.')} Inflows at 15% with a 3% growing perpetuity after year 3; later rounds as Black-Scholes calls, S = PV of inflows today, PV(X) at 5%; round 1 at NPV (license).`) +
  ul([
    `Round 1: inflows 112.3, ${b('NPV −32.7')}. Round 2: S 147.7, PV(X) 216.0, NPVq 0.684; static DCF of rounds 1 + 2: −49.4.`,
    `(a) Call on round 2: 22.0–42.3 for σ 40–60% (32.1 at 50%); rounds 1 + 2: −10.7 to 9.6, zero at σ ≈ 50.6% → ${b('not enough on their own')}. Flexibility 90–111, gain vs static DCF 39–59; no lower hurdle rate needed.`,
    `(b) Round 3: S 194.2, PV(X) 335.8, NPVq 0.578. (i) independent: call 61.2, ${b('program 60.6')}. (ii) round 2 prerequisite: compound option (Geske-equivalent integration, round 3 = 1.315 × round 2):
      round 2 + option 83.7, ${b('program 51.0')}; critical round-2 value 196.1 instead of 250, probability of round 2 from 19.2% to 27.6%.`,
    `Recommendation: ${b('invest in round 1 today')}, approve only $145m, decide on rounds 2 and 3 in years 3 and 6.`,
  ]);

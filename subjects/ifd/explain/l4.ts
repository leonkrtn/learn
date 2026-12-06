import { ex, type ExplainMap } from '@/lib/explain';

export const L4: ExplainMap = {
  'L4.npv': ex`
@task
A project needs equipment and brings yearly cash flows. A list of further facts includes a completed study, an unused machine, lost sales of an existing product and allocated overhead. You are asked for the incremental cash flows at $t = 0$ and in year 1, the NPV and the decision (or, in multiple choice, which items are relevant).

@idea
Only **incremental** cash flows count: those that differ between taking and not taking the project.

- **Sunk costs** (a study already paid) are irrelevant: they are spent either way.
- **Allocated overhead** that does not change total costs is irrelevant.
- **Opportunity costs** count: using a machine you could sell gives up its sale price at $t = 0$.
- **Externalities** count: lost sales of an existing product reduce the project's cash flows every year.
- **Financing flows** (interest, dividends) are left out; they are in the discount rate.

@steps
1. Cross out sunk costs, unchanged allocations and financing flows.
2. $CF_0 = -$equipment $-$ opportunity cost of assets used.
3. $CF_t =$ project cash flow $-$ lost cash flow of other products.
4. NPV $= \sum CF_t/(1+r)^t$; accept if positive.

@example
Equipment €2,000 today; cash flows €1,200 in each of years 1–3; $r = 10\%$. A study cost €300 last month; the project uses a machine that could be sold for €400; the existing product loses €100 a year; HQ allocates €50 a year of unchanged costs.

@solution
1. Study and HQ allocation are irrelevant.
2. $CF_0 = -2{,}000 - 400 = -€2{,}400$.
3. $CF_{1,2,3} = 1{,}200 - 100 = €1{,}100$.
4. NPV $= -2{,}400 + 1{,}100 \times 2.4869 = €335.54$ → accept.

@answer
$CF_0$ = −€2,400, $CF_1$ = €1,100, NPV = €335.54: undertake the project.

@pitfalls
- Including the sunk study or the allocated overhead.
- Ignoring the machine because the firm already owns it.
- Forgetting the cannibalised sales in every year.
`,

  'L4.fcf': ex`
@task
From two balance sheets and an income statement you are asked for net working capital, its change, the tax rate, the unlevered taxes, and the free cash flow.

@idea
Free cash flow is the cash the operations generate if the firm were **all-equity financed**:

$$FCF = EBITDA - \tau \cdot EBIT - CapEx - \Delta NWC$$

- Taxes are computed on **EBIT** (as if no interest), not on taxable income.
- NWC $=$ cash $+$ inventory $+$ receivables $-$ payables (here cash counts as operating). An increase uses cash.
- CapEx $=$ change in non-current assets $+$ depreciation (if not given).
- Interest and dividends are financing flows and do not enter.

@steps
1. NWC per year; $\Delta NWC = NWC_{2026} - NWC_{2025}$.
2. Tax rate $=$ taxes $/$ taxable income.
3. Unlevered taxes $= \tau \times EBIT$.
4. CapEx $= \Delta$ non-current assets $+$ depreciation (or as given).
5. $FCF = EBITDA - \tau EBIT - CapEx - \Delta NWC$.

@example
EBITDA €60,000, depreciation €10,000, EBIT €50,000, interest €5,000, taxes €11,250 on €45,000. NWC items 2025 / 2026: cash 5,000 / 6,000, inventory 20,000 / 22,000, receivables 15,000 / 16,000, payables 18,000 / 19,000. Non-current assets 40,000 → 45,000.

@solution
1. $NWC_{2025} = 5{,}000 + 20{,}000 + 15{,}000 - 18{,}000 = 22{,}000$; $NWC_{2026} = 25{,}000$; $\Delta NWC = 3{,}000$.
2. $\tau = 11{,}250/45{,}000 = 25\%$.
3. Unlevered taxes $= 0.25 \times 50{,}000 = 12{,}500$.
4. CapEx $= 5{,}000 + 10{,}000 = 15{,}000$.
5. $FCF = 60{,}000 - 12{,}500 - 15{,}000 - 3{,}000 = €29{,}500$.

@answer
FCF = €29,500 (ΔNWC €3,000, tax rate 25%, unlevered taxes €12,500).

@pitfalls
- Using the taxes actually paid (after interest) instead of $\tau \times EBIT$.
- Subtracting interest or dividends.
- Forgetting cash in NWC when told to treat it as operating, or forgetting to subtract payables.
- Taking CapEx as only the change in non-current assets (add back depreciation).
`,

  'L4.terminal': ex`
@task
Either the last year of a project with an asset sale and recovery of working capital (after-tax salvage, final FCF and its PV), or a continuation value as a growing perpetuity at the end of the forecast (and its PV).

@idea
- **Salvage**: only the gain over book value is taxed (a loss gives a tax credit): after-tax salvage $= \text{sale} - \tau(\text{sale} - \text{book})$.
- **NWC recovery**: working capital tied up during the project comes back at the end as a cash inflow.
- Final $FCF = EBIT(1-\tau) + \text{depreciation} + \text{after-tax salvage} + \text{NWC recovered}$.
- **Continuation value**: $TV_T = \frac{FCF_{T+1}}{r - g} = \frac{FCF_T(1+g)}{r-g}$, a value at year $T$, discounted $T$ years.

@steps
1. After-tax salvage $= S - \tau(S - B)$.
2. Final FCF = $EBIT(1-\tau) + D$ + after-tax salvage + NWC.
3. PV $= FCF_T/(1+r)^T$.
4. Continuation value: $TV_T = FCF_T(1+g)/(r - g)$; PV $= TV_T/(1+r)^T$.

@example
(a) Year 5: EBIT €6m, depreciation €2m; equipment with book value €3m sold for €5m; NWC of €4m recovered; $\tau = 25\%$, $r = 10\%$. (b) FCF in year 4 is €10m, growth 2% forever, $r = 9\%$.

@solution
1. (a) Salvage $= 5 - 0.25 \times (5 - 3) = €4.5$m.
2. (a) $FCF_5 = 6 \times 0.75 + 2 + 4.5 + 4 = €15$m.
3. (a) PV $= 15/1.1^5 = €9.31$m.
4. (b) $TV_4 = 10 \times 1.02/0.07 = €145.71$m; PV $= 145.71/1.09^4 = €103.23$m.

@answer
(a) After-tax salvage €4.5m, final FCF €15m, PV €9.31m. (b) Continuation value €145.71m, PV €103.23m.

@pitfalls
- Taxing the full sale price instead of the gain over book value.
- Forgetting the NWC recovery or the depreciation add-back.
- Using $FCF_T$ instead of $FCF_T(1+g)$, or discounting the TV $T+1$ years.
`,

  'L4.apv': ex`
@task
A project with constant free cash flows is financed by a loan repaid in equal instalments. You are asked for the all-equity value $V^U$, the all-equity NPV, the interest tax shield in year 1, the PV of all tax shields and the APV.

@idea
**APV** separates the project from its financing:

$$V^L = V^U + PV(DTS), \qquad NPV^L = V^L - I_0 = NPV_{unlevered} + PV(DTS)$$

$V^U$ discounts the FCF at $r_U$. Each year's shield is $\tau \, r_D \, D_{t-1}$, based on the debt outstanding at the **start** of the year. With a **predetermined** schedule the shields are as safe as the debt, so they are discounted at $r_D$.

@steps
1. $V^U = \sum FCF/(1+r_U)^t$ (an annuity if constant); $NPV_U = V^U - I_0$.
2. Debt at the start of each year: $D_0$, $D_0 -$ instalment, …
3. Shield$_t = \tau \times r_D \times D_{t-1}$.
4. PV of shields at $r_D$.
5. APV $= NPV_U +$ PV(shields).

@example
FCF €12m a year for 5 years; investment €40m financed by a loan of the same amount, repaid in 4 equal instalments of €10m. $r_U = 12\%$, $r_D = 6\%$, $\tau = 30\%$.

@solution
1. $V^U = \frac{12}{0.12}\left[1 - \frac{1}{1.12^5}\right] = 12 \times 3.6048 = €43.26$m; $NPV_U = 43.26 - 40 = €3.26$m.
2. Debt at the start of years 1–4: 40, 30, 20, 10.
3. Shields: $0.3 \times 0.06 \times 40 = 0.72$, then $0.54$, $0.36$, $0.18$.
4. PV $= \frac{0.72}{1.06} + \frac{0.54}{1.06^2} + \frac{0.36}{1.06^3} + \frac{0.18}{1.06^4} = 0.6792 + 0.4806 + 0.3023 + 0.1426 = €1.60$m.
5. APV $= (43.26 + 1.60) - 40 = €4.86$m.

@answer
$V^U$ €43.26m, unlevered NPV €3.26m, year-1 shield €0.72m, PV of shields €1.60m, APV €4.86m.

@pitfalls
- Computing the shield on the debt at the end of the year.
- Discounting the shields at $r_U$ when the schedule is fixed.
- Taking the shield as $\tau \times$ instalment (principal is not deductible).
`,

  'L4.wacc': ex`
@task
An all-equity firm levers up to a constant debt-to-value ratio by borrowing and repurchasing shares. You are asked for the new cost of equity, the WACC, the levered value of a perpetuity of free cash flows, the amount borrowed, the value of the remaining shares, the unlevered value and the PV of the tax shields.

@idea
With a constant leverage ratio, MM II gives the equity cost and the after-tax WACC captures the tax shield:

$$r_E = r_U + \frac{D}{E}(r_U - r_D), \qquad WACC = \frac{E}{V}r_E + \frac{D}{V}r_D(1-\tau) = r_U - \frac{D}{V}\tau r_D$$

$V^L = FCF/(WACC - g)$. To reach the target the firm borrows $D = \frac{D}{V} V^L$ today and buys back shares; the shares left are worth $V^L - D$.

**APV gives the same value.** The debt is always $\frac{D}{V}V^L$, so the yearly shield is $\tau r_D \frac{D}{V} V^L$. It moves with firm value, so it carries the risk of the FCF and is discounted at $r_U$:

$$V^L = V^U + \frac{\tau r_D \frac{D}{V} V^L}{r_U - g} \quad\Rightarrow\quad V^L = \frac{V^U}{1 - \tau r_D \frac{D}{V}/(r_U - g)}$$

@steps
1. $D/E = \frac{D/V}{1 - D/V}$; $r_E = r_U + \frac{D}{E}(r_U - r_D)$.
2. WACC $= \frac{E}{V} r_E + \frac{D}{V} r_D (1 - \tau)$.
3. $V^L = FCF_1/(WACC - g)$.
4. Debt raised $D = \frac{D}{V} V^L$; remaining equity $E = V^L - D$.
5. $V^U = FCF_1/(r_U - g)$.
6. PV(shields) $= V^L - V^U$ (check: $\frac{\tau r_D \frac{D}{V}}{r_U - g} V^L$).

@example
Carioca Airlines is all-equity with $r_U = 13\%$. It levers up to a constant D/V of 40%; debtholders expect 7.5%; $\tau = 30\%$; FCF €24.2m a year forever.

@solution
1. $D/E = 0.4/0.6 = 2/3$; $r_E = 0.13 + \frac{2}{3} \times (0.13 - 0.075) = 16.67\%$.
2. WACC $= 0.6 \times 16.67\% + 0.4 \times 7.5\% \times 0.7 = 10\% + 2.1\% = 12.1\%$ ($= 13\% - 0.4 \times 0.3 \times 7.5\%$).
3. $V^L = 24.2/0.121 = €200$m.
4. Borrow $0.4 \times 200 = €80$m and repurchase shares; the remaining shares are worth €120m.
5. $V^U = 24.2/0.13 = €186.15$m.
6. PV(shields) $= 200 - 186.15 = €13.85$m. Check: shield $= 0.3 \times 0.075 \times 0.4 \times V^L = 0.009 V^L$, PV $= 0.009 V^L/0.13 = 0.06923 V^L$, and $V^L = 186.15/(1 - 0.06923) = €200$m.

@answer
Cost of equity 16.67%, WACC 12.1%, levered value €200m, borrow €80m, remaining shares €120m, unlevered value €186.15m, tax shields €13.85m.

@pitfalls
- Using D/V in MM II instead of D/E.
- Forgetting $(1 - \tau)$ on the cost of debt in the WACC.
- Discounting the FCF at $r_E$.
- Computing the debt from $V^U$ instead of $V^L$.
- In the APV check, discounting the shields at $r_D$: with a constant ratio they are as risky as the FCF.
`,

  'L4.beta': ex`
@task
A firm values a project in a new business using a pure-play twin. You get the twin's equity beta, D/E and debt beta, the project's D/E, $r_f$, MRP and the tax rate. You are asked for the asset beta, the all-equity cost of capital, the project's equity beta and cost of equity, and its WACC.

@idea
A project must be discounted at a rate for **its own** risk, not the firm's. The twin's asset beta measures that business risk:

$$\beta_U = \frac{E}{V}\beta_E + \frac{D}{V}\beta_D = \frac{\beta_E + (D/E)\beta_D}{1 + D/E}$$

Relever at the project's structure, $\beta_E' = \beta_U + \frac{D'}{E'}(\beta_U - \beta_D)$, use the CAPM for each cost, and combine in a WACC with $(1-\tau)$ on debt.

@steps
1. $\beta_U$ from the twin; $r_U = r_f + \beta_U \times MRP$.
2. $\beta_E' = \beta_U + \frac{D'}{E'}(\beta_U - \beta_D)$; $r_E' = r_f + \beta_E' \times MRP$.
3. $r_D = r_f + \beta_D \times MRP$.
4. WACC $= \frac{1}{1 + D'/E'} r_E' + \frac{D'/E'}{1 + D'/E'} r_D (1 - \tau)$.

@example
Twin: equity beta 1.4, D/E 0.5, debt beta 0.1. Project: D/E 0.25, same debt beta. $r_f = 3\%$, MRP 6%, $\tau = 25\%$.

@solution
1. $\beta_U = (1.4 + 0.5 \times 0.1)/1.5 = 0.9667$; $r_U = 3\% + 0.9667 \times 6\% = 8.8\%$.
2. $\beta_E' = 0.9667 + 0.25 \times (0.9667 - 0.1) = 1.1833$; $r_E' = 10.1\%$.
3. $r_D = 3\% + 0.1 \times 6\% = 3.6\%$.
4. WACC $= 0.8 \times 10.1\% + 0.2 \times 3.6\% \times 0.75 = 8.62\%$.

@answer
Asset beta 0.967, unlevered cost 8.8%, project equity beta 1.18, cost of equity 10.1%, WACC 8.62%.

@pitfalls
- Using the firm's own equity beta for a project in a different business.
- Ignoring the debt beta when unlevering.
- Using the twin's D/E when relevering.
`,

  'L4.concept': ex`
@task
Concept questions on capital budgeting: true/false, find the false (or true) statement, or the best short answer.

@idea
- Accept projects with a positive PV of **incremental** cash flows.
- Sunk costs are irrelevant; opportunity costs, extra advertising and externalities (lost or extra sales of other products) count; allocated overhead counts only if total costs change; spending the profits (a sports car) is consumption, not a cost.
- Free cash flow is the all-equity cash flow: taxes on EBIT, no interest, no dividends; depreciation matters only through its tax effect; an **increase** in NWC is an outflow.
- Discount at a rate for the **project's** systematic risk, not the firm's average or its cost of equity; high diversifiable volatility does not mean high beta; higher operating leverage **raises** beta.
- Predetermined debt schedule → shields at $r_D$ (APV is the natural tool); constant leverage ratio → shields at $r_U$ (WACC works, and APV solved for $V^L$ gives the same value).
- Levering up to a target D/V: borrow $\frac{D}{V} V^L$, not $\frac{D}{V} V^U$, and repurchase shares.

@steps
1. Classify the item or claim: relevance, FCF construction, discount rate or financing side effects.
2. Check against the rules above.
3. Watch for "always" and reversed directions.
4. Pick the odd one out among four options.

@example
True or false? "A completed market study should be included as a cost when deciding whether to launch the product."

@solution
1. The study is already paid.
2. Its cost is the same whether or not the product is launched.
3. It is a sunk cost.

@answer
False. Sunk costs are irrelevant to the decision.

@pitfalls
- "Overhead allocations are always incremental": false.
- "Interest must be deducted in FCF": false.
- "A decrease in NWC is an outflow": false.
- "WACC is more flexible than APV with a fixed debt schedule": false.
`,

  'PS4.msc': ex`
@task
You compare staying in your job with an MSc: salaries grow until retirement in both cases, the MSc costs tuition and books and delays the new salary. You are asked for the PV of the salaries given up, the PV of salaries after the MSc, the NPV of studying, and whether items such as living costs, taxes, a fairly priced loan or a party affect the calculation.

@idea
Treat each salary stream as a **growing annuity**:

$$PV = \frac{C}{r - g}\left[1 - \left(\frac{1+g}{1+r}\right)^n\right]$$

The first payment $C$ is one year after the stream starts. The MSc salaries start one year after graduation, so value them at the end of the programme and discount $D$ more years. Then

$$NPV = PV_{MSc} - PV_{job} - \text{tuition} - \text{books}$$

Only incremental, after-tax cash flows count: sunk application costs, consumption worth its price (the party) and a zero-NPV loan do not change the NPV; living costs matter only if they differ.

@steps
1. Job: $n_1 = 65 -$ age salaries starting at $S_1$, growing at $g_1$.
2. MSc: $n_2 = n_1 - D$ salaries starting at $S_2$ one year after graduation; PV at year $D$, then divide by $(1+r)^D$.
3. NPV $=$ step 2 $-$ step 1 $-$ costs paid today.
4. For each listed item, ask: does it change the cash flows between the two options?

@example
Age 25, one-year MSc, $r = 7\%$. Job: €30,000 growing 3% for 40 years. After the MSc: €40,000 growing 4% for 39 years. Tuition €20,000, books €2,000, party €2,000.

@solution
1. $PV_{job} = \frac{30{,}000}{0.04}\left[1 - (1.03/1.07)^{40}\right] = €586{,}620$.
2. $PV_{MSc} = \frac{40{,}000}{0.03}\left[1 - (1.04/1.07)^{39}\right] / 1.07 = €835{,}062$.
3. NPV $= 835{,}062 - 586{,}620 - 20{,}000 - 2{,}000 = €226{,}442$ (226.44 in thousands).
4. The party is consumption worth its cost; a risk-free student loan is zero-NPV; application costs are sunk.

@answer
NPV of the MSc ≈ €226.4 thousand.

@pitfalls
- Forgetting to discount the MSc stream back over the study period.
- Using the wrong number of payments ($n_2 = n_1 - D$).
- Subtracting the party or a fairly priced loan as a cost.
- Using pre-tax salaries.
`,
  'L4.fcfCash': ex`
@task
You get a balance sheet for two years and an income statement, the capital expenditure, and the firm's **excess cash** at both dates. You are asked for net working capital, its change, the unlevered taxes and the free cash flow.

@idea
Excess cash is cash the business does not need to operate; it is a financial asset, like a deposit. It is therefore **not part of net working capital**, and changes in it are not part of the free cash flow:

$$NWC = (\text{cash} - \text{excess cash}) + \text{inventory} + \text{receivables} - \text{payables}$$

$$FCF = EBITDA - \tau \times EBIT - CapEx - \Delta NWC$$

Interest and dividends are financing flows and stay out.

@steps
1. Operating cash $=$ cash $-$ excess cash, for both years.
2. NWC for both years; $\Delta NWC = NWC_{2026} - NWC_{2025}$.
3. Tax rate $=$ taxes $/$ taxable income; unlevered taxes $= \tau \times EBIT$.
4. $FCF = EBITDA - \tau EBIT - CapEx - \Delta NWC$.

@example
2025: cash 3,500 € of which 2,000 € excess, inventory 27,500 €, receivables 27,000 €, payables 30,000 €. 2026: cash 4,000 € of which 2,500 € excess, inventory 29,000 €, receivables 28,000 €, payables 31,000 €. EBITDA 40,000 €, EBIT 36,000 €, tax rate 25%, CapEx 6,000 €.

@solution
1. Operating cash: $3{,}500 - 2{,}000 = 1{,}500$ and $4{,}000 - 2{,}500 = 1{,}500$.
2. $NWC_{2025} = 1{,}500 + 27{,}500 + 27{,}000 - 30{,}000 = 26{,}000$; $NWC_{2026} = 1{,}500 + 29{,}000 + 28{,}000 - 31{,}000 = 27{,}500$; $\Delta NWC = 1{,}500$.
3. Unlevered taxes $= 0.25 \times 36{,}000 = 9{,}000$.
4. $FCF = 40{,}000 - 9{,}000 - 6{,}000 - 1{,}500 = 23{,}500$ €.

@answer
Free cash flow 23,500 €; the 500 € increase in excess cash is not deducted.

@pitfalls
- Counting all cash as working capital, so that the build-up of excess cash lowers the FCF.
- Deducting interest or dividends.
- Taxing EBIT minus interest instead of EBIT.
`,

  'L4.upgrade': ex`
@task
A firm can upgrade a plant that will close in $T$ years. The upgrade cuts costs, reduces inventory and payables once and for all, raises the scrap value, and costs an investment that is depreciated straight-line to zero. You are asked for the incremental cash flows today, in the middle years and in the last year, the NPV and whether to upgrade.

@idea
Only the **differences** between upgrading and not upgrading count.

- **Today:** the investment, plus the working capital released: inventory falls (cash in), payables fall (cash out). Receivables do not change.
- **Every year:** the after-tax cost savings plus the depreciation tax shield, $\Delta EBITDA(1 - \tau) + \tau \times I/T$. Tax losses can be used elsewhere, so the shield always counts.
- **Last year:** the after-tax extra scrap value (the plant is fully depreciated, so the whole price is taxed) and, because working capital is recovered at closure, the amount released today is **not** recovered then.

$$NPV = CF_0 + CF \times \frac{1 - (1+r)^{-T}}{r} + \frac{(S_1 - S_0)(1 - \tau) - \text{released NWC}}{(1+r)^T}$$

@steps
1. Released NWC $= q \times (\text{inventory} - \text{payables})$; $CF_0 = -I +$ released NWC.
2. $\Delta EBITDA =$ revenue $\times$ (old cost ratio $-$ new cost ratio).
3. Yearly $CF = \Delta EBITDA (1 - \tau) + \tau I/T$.
4. Last year: $CF + (S_1 - S_0)(1 - \tau) -$ released NWC.
5. Discount: annuity for the yearly flows plus the extra last-year items.

@example
Revenue 1,000 a year for 10 more years; costs fall from 80% to 65% of sales; inventory 250, receivables 100, payables 100, inventory and payables cut by 20%; scrap value rises from 200 to 400; investment 600; tax 30%; discount rate 8%.

@solution
1. Released NWC $= 0.2 \times (250 - 100) = 30$; $CF_0 = -600 + 30 = -570$.
2. $\Delta EBITDA = 1{,}000 \times (0.80 - 0.65) = 150$.
3. Yearly $CF = 150 \times 0.7 + 0.3 \times 60 = 105 + 18 = 123$.
4. Year 10: $123 + 200 \times 0.7 - 30 = 123 + 140 - 30 = 233$.
5. Annuity factor $= 6.7101$; $NPV = -570 + 123 \times 6.7101 + \frac{110}{1.08^{10}} = -570 + 825.34 + 50.95 = 306.29$.

@answer
NPV ≈ 306.29 > 0: upgrade.

@pitfalls
- Counting the whole EBITDA of the plant instead of the savings.
- Forgetting that the working capital released today is missing at closure.
- Treating the receivables as reduced.
- Taxing only the gain over a book value: the plant is fully depreciated, so all of the extra scrap value is taxed.
- Leaving out the depreciation tax shield of the investment.
`,

  'L4.abbott': ex`
@task
A firm has shares at a market price and risk-free coupon debt with a few years to maturity. EBIT is constant forever, CapEx equals depreciation and NWC does not change; the firm keeps its debt-to-equity ratio constant. You are asked for the market value of the debt, the WACC, the return on equity, the unlevered cost of capital, and the APV with its parts.

@idea
- **Debt at market value:** discount coupons and face value at the risk-free rate. If the coupon exceeds that rate, the bond trades above par.
- **WACC from market values:** $FCF = EBIT(1-\tau)$ is a level perpetuity and the leverage ratio is constant, so $V = E + D = FCF/WACC$.
- **Return on equity:** from $WACC = \frac{E}{V} r_E + \frac{D}{V} r_D (1 - \tau)$. The interest expense is $r_D \times D$ at market value, not the coupon: the part of the coupon above it pays back the premium over par.
- **APV:** $r_U = \frac{E}{V} r_E + \frac{D}{V} r_D$. With a constant leverage ratio the tax shields are as risky as the firm and are discounted at $r_U$:

$$V^L = \frac{FCF}{r_U} + \frac{\tau \, r_D \, D}{r_U}$$

which equals $E + D$.

@steps
1. $D = \sum$ coupon$/(1+r_f)^t +$ face$/(1+r_f)^M$; $E = n \times P$; $V = D + E$.
2. $FCF = EBIT(1 - \tau)$; $WACC = FCF/V$.
3. $r_E = [WACC - \frac{D}{V} r_f (1 - \tau)]/\frac{E}{V}$.
4. $r_U = \frac{E}{V} r_E + \frac{D}{V} r_f$.
5. $V^U = FCF/r_U$; $PV(DTS) = \tau r_f D/r_U$; $V^L = V^U + PV(DTS)$.

@example
10 million shares at 40 €; debt with face value 100 million €, 10% annual coupon, 4 years to maturity; risk-free rate 6%; EBIT 106 million € a year; tax 40%.

@solution
1. $D = \frac{10}{1.06} + \frac{10}{1.06^2} + \frac{10}{1.06^3} + \frac{110}{1.06^4} = 9.43 + 8.90 + 8.40 + 87.13 = 113.86$; $E = 400$; $V = 513.86$.
2. $FCF = 106 \times 0.6 = 63.6$; $WACC = 63.6/513.86 = 12.38\%$.
3. $D/V = 0.2216$; $r_E = \frac{0.12377 - 0.2216 \times 0.06 \times 0.6}{0.7784} = 14.88\%$.
4. $r_U = 0.12377 + 0.2216 \times 0.4 \times 0.06 = 12.91\%$.
5. $V^U = 63.6/0.12909 = 492.69$; $PV(DTS) = 0.4 \times 0.06 \times 113.86/0.12909 = 21.17$; $V^L = 513.86$ million €.

@answer
WACC 12.38%, return on equity 14.88%, APV 513.86 million € (= E + D).

@pitfalls
- Using the face value of the debt instead of its market value.
- Taking the full coupon as interest expense for the tax shield.
- Discounting the tax shields at $r_D$ although the firm keeps a constant leverage ratio; that breaks the match between WACC and APV.
- Computing $r_E$ with M&M II at book weights.
`,
};

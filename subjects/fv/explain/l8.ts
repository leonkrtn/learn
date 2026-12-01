import { ex, type ExplainMap } from '@/lib/explain';

export const L8: ExplainMap = {
  'L8.illiquid': ex`
@task
A private firm's revenues, whether it was profitable, its next FCFF, growth, cost of capital, debt and cash, and a table of illiquidity discounts by revenue and profitability. You are asked for the value of the operating assets and of the equity, the discount that applies, what an undiversified private buyer pays, the value lost, and which sale carries no discount.

@idea
Value the firm as if it were liquid, then apply the illiquidity discount to the **equity**:

$$V = \frac{FCFF_1}{WACC - g}, \qquad E = V + \text{cash} - \text{debt}, \qquad E_{private} = E \times (1 - d).$$

The discount is larger for small and loss-making firms. It applies only when the buyer is a private, undiversified owner; a listed acquirer or IPO investors can sell their shares and pay the full value.

@steps
1. Operating assets: $FCFF_1 / (WACC - g)$.
2. Equity: add cash, subtract debt.
3. Read the discount from the table (revenue row, profitable or loss-making column).
4. Private sale: $E(1 - d)$; value lost: $E \times d$.

@example
Revenues \$100 million, profitable. FCFF next year \$6 million, growing 3% forever, cost of capital 10%. Debt \$15 million, cash \$5 million. The table gives 20.5% for a profitable firm with \$100 million of revenues.

@solution
1. $V = \frac{6}{10\% - 3\%} = 85.71$.
2. $E = 85.71 + 5 - 15 = 75.71$.
3. $d = 20.5\%$.
4. $E_{private} = 75.71 \times (1 - 20.5\%) = 60.19$; value lost $75.71 \times 20.5\% = 15.52$.

@answer
The equity is worth \$75.71 million to a listed buyer or in an IPO and \$60.19 million in a sale to a private buyer.

@pitfalls
- Applying the discount to firm value instead of equity value.
- Taking the profitable column for a loss-making firm (or the other way round).
- Applying the discount to a sale to a listed company or an IPO.
`,

  'L8.beta': ex`
@task
An all-equity private firm whose owner is not diversified: the standard deviations of industry and market returns and their correlation or covariance, the risk-free rate, the market premium and a growing free cash flow. You are asked for the market beta, the beta for the owner, both costs of equity, the two values and the gap between them.

@idea
A diversified investor prices only market risk; an owner with everything in one firm bears total risk. Scale the market beta by the correlation:

$$\beta_U = \frac{Cov(i,m)}{\sigma_m^2} = \rho_{i,m}\frac{\sigma_i}{\sigma_m}, \qquad \beta_{adjusted} = \frac{\beta_U}{\rho_{i,m}} = \frac{\sigma_i}{\sigma_m}.$$

With a covariance given, the correlation is $\rho_{i,m} = \frac{Cov(i,m)}{\sigma_i\sigma_m}$.

@steps
1. Correlation from the covariance, if needed.
2. Market beta $\rho\,\sigma_i/\sigma_m$ (or $Cov/\sigma_m^2$).
3. Total beta $\beta_U/\rho = \sigma_i/\sigma_m$.
4. Costs of equity $r_f + \beta \times MRP$ with each beta.
5. Values $\frac{CF_1}{k - g}$ and the gap $1 - V_{owner}/V_{diversified}$.

@example
$\sigma_i$ = 40%, $\sigma_m$ = 16%, correlation 0.50, risk-free rate 3%, market premium 5.5%. Next year's free cash flow €10 million, growing 2% forever.

@solution
1. $\beta_U = 0.50 \times \frac{40\%}{16\%} = 1.25$.
2. $\beta_{adjusted} = \frac{1.25}{0.50} = \frac{40\%}{16\%} = 2.50$.
3. Diversified: $3\% + 1.25 \times 5.5\% = 9.875\%$; owner: $3\% + 2.50 \times 5.5\% = 16.75\%$.
4. Values: $\frac{10}{9.875\% - 2\%} = 126.98$ and $\frac{10}{16.75\% - 2\%} = 67.80$.
5. Gap: $1 - \frac{67.80}{126.98} = 46.61\%$.

@answer
Total beta 2.50, cost of equity 16.75% for the owner, value €67.80 million against €126.98 million for a diversified buyer (46.61% lower).

@pitfalls
- Multiplying by the correlation instead of dividing: the owner's beta must be higher.
- Using $\sigma_i$ and $\sigma_m$ as percentages in one place and decimals in another.
- Using the total beta for a diversified buyer or an IPO.
`,

  'L8.lbo': ex`
@task
A leveraged buyout: the purchase price (equal to the assets), the share financed with debt, the interest rate, EBIT and the tax rate. You are asked for D/E, net income, the return on equity with and without the debt, whether the debt raises ROE, and the ROE after a fall in EBIT.

@idea
$$ROE = \frac{NI}{E} = \frac{(EBIT - r_D D)(1 - t)}{E}, \qquad \frac{D}{E}.$$

With $ROA = EBIT(1 - t)/A$ (the ROE of an all-equity buyer):

$$ROE = ROA + (ROA - r_D(1 - t))\frac{D}{E}.$$

Debt raises ROE only while ROA beats the after-tax cost of debt, and it magnifies swings in operating income: that is the extra risk.

@steps
1. $D = \text{debt share} \times \text{price}$, $E = A - D$, $D/E$.
2. Interest $r_D D$; $NI = (EBIT - \text{interest})(1 - t)$; $ROE = NI/E$.
3. All-equity ROE: $EBIT(1 - t)/A$.
4. Compare ROA with $r_D(1 - t)$.
5. After a fall in EBIT, repeat 2 and 3 with the new EBIT; interest stays the same.

@example
Price €500 million, 80% debt at 6%, EBIT €60 million, tax 25%. Then EBIT falls by 30%.

@solution
1. $D = 400$, $E = 100$, $D/E = 4.00$.
2. Interest $= 6\% \times 400 = 24$; $NI = (60 - 24) \times 0.75 = 27$; $ROE = 27\%$.
3. All equity: $\frac{60 \times 0.75}{500} = 9\%$.
4. $9\% > 6\% \times 0.75 = 4.5\%$: $9\% + (9\% - 4.5\%) \times 4 = 27\%$.
5. EBIT 42: $ROE = \frac{(42 - 24) \times 0.75}{100} = 13.5\%$, against $\frac{42 \times 0.75}{500} = 6.3\%$ all equity.

@answer
D/E 4.00 and ROE 27% (9% without debt). After a 30% fall in EBIT, ROE drops to 13.5% (6.3% without debt).

@pitfalls
- Dividing net income by total assets instead of equity.
- Forgetting the tax rate when comparing ROA with the cost of debt.
- Cutting interest when EBIT falls: interest depends on the debt, not on EBIT.
`,

  'L8.distress': ex`
@task
A firm's FCFF, growth and unlevered cost of capital, the tax rate, the bankruptcy cost as a share of unlevered value, and a table of permanent debt levels with their probabilities of default. You are asked for the unlevered value, the bankruptcy costs, the tax shield, the expected distress costs and the levered value at one debt level, and which debt level maximises value.

@idea
$$V_L = V_U + PV_{TS} - PV_{DC}, \qquad PV_{TS} = \tau_c D, \qquad PV_{DC} = \pi_{default} \times PV_{BC}.$$

The tax shield grows in step with the debt, the expected distress costs grow faster as default becomes likely. Firm value peaks where an extra unit of debt adds as much tax shield as expected distress cost.

@steps
1. $V_U = FCFF_1/(r_U - g)$.
2. $PV_{BC}$ = bankruptcy cost share × $V_U$.
3. For a debt level: $\tau_c D$ and $\pi \times PV_{BC}$; then $V_L$.
4. Repeat for every level and pick the highest $V_L$.

@example
FCFF €100 million, growing 2%, unlevered cost of capital 10%, tax 25%, bankruptcy costs 30% of unlevered value. Debt €0, €250, €500, €750 and €1,000 million with default probabilities 0%, 1%, 5%, 15% and 40%.

@solution
1. $V_U = \frac{100}{10\% - 2\%} = 1{,}250$.
2. $PV_{BC} = 30\% \times 1{,}250 = 375$.
3. At €500 million: $PV_{TS} = 0.25 \times 500 = 125$, $PV_{DC} = 5\% \times 375 = 18.75$, $V_L = 1{,}250 + 125 - 18.75 = 1{,}356.25$.
4. The other levels give 1,250, 1,308.75, 1,381.25 (€750 million) and 1,350, so €750 million is optimal.

@answer
At €500 million of debt the firm is worth €1,356.25 million; the optimum is €750 million of debt, with a value of €1,381.25 million.

@pitfalls
- Subtracting the full bankruptcy cost instead of probability × cost.
- Adding distress costs instead of subtracting them.
- Picking the highest debt level because the tax shield is largest there.
`,

  'L8.apv': ex`
@task
A firm valued with the APV method: next year's FCFF and growth, either the costs of equity and debt at a target leverage or the unlevered beta, the tax rate, a debt policy (constant perpetual debt, a loan repaid in equal instalments, or a constant interest coverage) and possibly a probability of default with a bankruptcy cost. You are asked for the unlevered cost of capital, the unlevered value, the PV of the tax shield, the PV of distress costs, the APV and the equity.

@idea
$$V_L = V_U + PV_{TS} - PV_{DC}.$$

- Unlevered cost of capital: the pre-tax WACC $r_U = \frac{E}{E+D}r_E + \frac{D}{E+D}r_D$, or $r_f + \beta_u \times MRP$.
- $V_U = \frac{FCFF_1}{r_U - g}$.
- Tax shield: perpetual constant debt $\tau_c D$; a known schedule $\sum_t \frac{\tau_c r_D D_{t-1}}{(1 + r_D)^t}$; interest equal to $k$ × FCF each year $\tau_c\,k\,V_U$.
- $PV_{DC} = \pi_{default} \times PV_{BC}$.

@steps
1. $r_U$.
2. $V_U$.
3. $PV_{TS}$ for the debt policy given.
4. $PV_{DC}$ if a default probability is given.
5. $V_L$; equity $= V_L - D$.

@example
Target 30% debt to value, cost of equity 12%, cost of debt 5%. FCFF \$50 million next year, growing 2%. Tax 25%. Constant debt of \$200 million forever; probability of default 4%, bankruptcy cost \$150 million in present value.

@solution
1. $r_U = 0.70 \times 12\% + 0.30 \times 5\% = 9.90\%$.
2. $V_U = \frac{50}{9.90\% - 2\%} = 632.91$.
3. $PV_{TS} = 0.25 \times 200 = 50$.
4. $PV_{DC} = 4\% \times 150 = 6$.
5. $V_L = 632.91 + 50 - 6 = 676.91$; equity $= 676.91 - 200 = 476.91$.

@answer
APV \$676.91 million, equity \$476.91 million. (A \$300 million loan repaid in three equal instalments at 5% would give tax shields of 3.75, 2.50 and 1.25, worth \$6.92 million; interest of 20% of FCF each year would give $0.25 \times 0.20 \times 632.91 = 31.65$.)

@pitfalls
- Using the after-tax cost of debt in the pre-tax WACC.
- Valuing a loan that is repaid with $\tau_c D$, as if it were permanent.
- Charging interest on the original amount every year instead of on the balance at the start of the year.
- Forgetting to subtract debt to get to equity.
`,

  'L8.optimal': ex`
@task
An unlevered beta, the risk-free rate, the market premium, the tax rate, FCFF and growth, and a table of debt-to-value ratios with their pre-tax costs of debt. You are asked for D/E, the levered beta, the cost of equity and the WACC at one ratio, which ratio minimises the WACC, and the firm value there.

@idea
For each debt ratio $w = D/V$:

$$\frac{D}{E} = \frac{w}{1 - w}, \quad \beta_L = \beta_U\left(1 + (1 - \tau)\frac{D}{E}\right), \quad k_e = r_f + \beta_L \times MRP,$$
$$WACC = (1 - w)k_e + w\,k_d(1 - \tau).$$

The WACC first falls (cheap after-tax debt replaces equity), then rises (the costs of debt and equity climb with default risk). The lowest WACC gives the highest value $FCFF_1/(WACC - g)$.

@steps
1. D/E from the debt ratio.
2. Levered beta and cost of equity.
3. WACC with that ratio's cost of debt.
4. Repeat for every ratio; pick the lowest WACC.
5. Value at the optimum.

@example
$\beta_U$ = 1.00, risk-free rate 3%, market premium 5%, tax 25%. Pre-tax cost of debt 4% at 20%, 4.5% at 40%, 7.5% at 60% and 11% at 80% debt to value. FCFF \$80 million, growing 2%.

@solution
1. At 40%: $D/E = 0.40/0.60 = 0.67$.
2. $\beta_L = 1.00 \times (1 + 0.75 \times 0.67) = 1.50$; $k_e = 3\% + 1.50 \times 5\% = 10.50\%$.
3. $WACC = 0.60 \times 10.50\% + 0.40 \times 4.5\% \times 0.75 = 7.65\%$.
4. The other ratios: 8.00% (0%), 7.75% (20%), 8.83% (60%), 11.20% (80%). The minimum is at 40%.
5. $V = \frac{80}{7.65\% - 2\%} = 1{,}415.93$.

@answer
At 40% debt to value the WACC is 7.65%, the lowest in the table, and the firm is worth \$1,415.93 million.

@pitfalls
- Using D/V in the beta formula instead of D/E.
- Forgetting the $(1 - \tau)$ on the cost of debt in the WACC.
- Keeping the same cost of debt for every ratio.
`,

  'L8.concept': ex`
@task
Concept questions on lecture 8: true or false, the odd statement out of four, or the answer that fits best. They cover the challenges of valuing private firms, illiquidity discounts, transaction types, the beta of an undiversified owner, LBOs, distress costs, APV and optimal leverage.

@idea
- Private firms: same DCF logic, but no market prices, little history, illiquidity and undiversified owners.
- Illiquidity discount: on equity, about 25% for a profitable \$10 million firm; smaller for liquid assets, healthy, large firms and firms likely to go public; applied only when a private, undiversified buyer is on the other side.
- Undiversified owner: $\beta_{adjusted} = \beta_U/\rho_{i,m} = \sigma_i/\sigma_m$.
- LBO: high debt raises ROE while ROA exceeds $r_D(1 - t)$ and adds risk.
- Distress: direct plus (often larger) indirect costs; $PV_{DC} = \pi_{default} \times PV_{BC}$.
- APV: $V_L = V_U + PV_{TS} - PV_{DC}$; suits changing capital structures. WACC assumes a stable one.
- Optimal leverage: WACC falls, then rises; value peaks at the minimum WACC.

@steps
1. Identify the topic: private firm, transaction, LBO, distress, APV or leverage.
2. Ask who is diversified and whether the stake can be sold.
3. Check signs and words such as "always", "never", "whatever".

@example
In which transaction is an illiquidity discount applied: a sale to a listed company, an IPO, a private-to-private sale, or a sale to diversified VC investors planning an early IPO?

@solution
1. A listed buyer, IPO investors and VC funds planning an IPO are diversified or gain liquidity.
2. In a private-to-private sale neither party is diversified and the stake stays illiquid.

@answer
The private-to-private sale.

@pitfalls
- Giving the undiversified owner a lower beta than the market.
- Treating debt as always good for value or always good for ROE.
- Adding distress costs in the APV.
`,
};

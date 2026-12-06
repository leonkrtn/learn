'use client';

import { Lab, LinePlot, fx, pct, range } from '@/components/lab';
import TheoryQuiz from '@/components/TheoryQuiz';

export default function L4() {
  return (
    <div className="theory">
      <p>Capital budgeting asks one question: is the project worth more than it costs? Answering it needs the right cash flows, the incremental free cash flows the project would generate if all-equity financed, and the right discount rate, the return on investments with the same systematic risk. Financing enters only afterwards, through APV or the WACC.</p>

      <h2 id="cf">Which cash flows</h2>
      <ol className="steps">
        <li><div><b>Incremental:</b> cash flow with the project minus without it. Leave out sunk costs (a completed study) and allocations that do not change total costs; include opportunity costs (an unused machine’s resale value) and externalities (cannibalised sales).</div></li>
        <li><div><b>Cash, not profit:</b> FCF = EBITDA − τ·EBIT − CapEx − ΔNWC + other. Taxes are on EBIT, as if all-equity financed; interest and dividends are financing flows.</div></li>
        <li><div><b>Working capital:</b> NWC = operating cash + inventory + receivables − payables. An increase is an outflow; NWC is recovered at the end.</div></li>
        <li><div><b>End of the project:</b> after-tax salvage value of the equipment plus NWC recovered, or a continuation value FCF<sub>T+1</sub>/(r − g).</div></li>
      </ol>
      <h3>Which items count: the slide examples</h3>
      <ol className="steps">
        <li><div><b>Higher sales of an existing product: yes.</b> A positive externality; it only happens if the project is undertaken.</div></li>
        <li><div><b>A feasibility study just completed: no.</b> A sunk cost, paid whatever you decide.</div></li>
        <li><div><b>Extra advertising for the new product: yes.</b> A cost incremental to the project.</div></li>
        <li><div><b>Headquarters’ electricity allocated to the project: no</b> if it is incurred anyway; <b>yes</b> for the extra electricity the project consumes.</div></li>
        <li><div><b>A currently unused machine the project will use: yes.</b> An opportunity cost: the income given up by not renting it out or selling it.</div></li>
        <li><div><b>The sports car you buy with the profits: no.</b> That is consumption, how you spend the wealth the positive-NPV project creates.</div></li>
      </ol>

      <p>Zero One (2026 statements): NWC 3,500 + 27,500 + 27,000 − 30,000 = 28,000 in 2025 and 34,500 in 2026, ΔNWC = 6,500. τ = 3,000/12,000 = 25%, so unlevered taxes 0.25 × 12,500 = 3,125. CapEx = (26,000 − 21,500) + 2,000 = 6,500. FCF = 14,500 − 3,125 − 6,500 − 6,500 = −1,625.</p>
      <p><b>Excess cash.</b> Cash beyond what the business needs is a financial asset, not working capital: NWC = (cash − excess cash) + inventory + receivables − payables, and changes in excess cash stay out of the FCF. In problem set 4 excess cash rises from 2,000 to 2,500, so ΔNWC is 500 lower, 6,000, and the FCF 500 higher, −1,125.</p>

      <h2 id="upgrade">Incremental cash flows of an upgrade</h2>
      <ol className="steps">
        <li><div><b>Today:</b> the investment, plus working capital released by a one-time cut in inventory (cash in) and payables (cash out).</div></li>
        <li><div><b>Every year:</b> after-tax cost savings plus the depreciation tax shield, ΔEBITDA(1 − τ) + τ × I/T. With other profits in the firm, tax losses can always be used.</div></li>
        <li><div><b>Last year:</b> the after-tax extra scrap value (fully depreciated: the whole price is taxed), minus the working capital released today, which is then not recovered.</div></li>
      </ol>
      <p>The Office: revenue 1,000, costs 80% → 65%, inventory 250 and payables 100 cut by 20%, scrap 200 → 400, investment 600 over 10 years, τ = 30%, r = 8%. Today −600 + 30 = −570; years 1–10: 150 × 0.7 + 0.3 × 60 = 123; year 10 also + 200 × 0.7 − 30 = 110. NPV = −570 + 123 × 6.7101 + 110/1.08<sup>10</sup> = 306.29: upgrade.</p>


      <h2 id="rate">Which discount rate</h2>
      <p>The opportunity cost of capital comes from the CAPM: E[R] = r<sub>f</sub> + β(E[R<sub>M</sub>] − r<sub>f</sub>). The beta must be the project’s, not the firm’s: take twin firms in the project’s business, unlever their equity beta (β<sub>U</sub> = E/V β<sub>E</sub> + D/V β<sub>D</sub>) and relever it at the project’s capital structure. Cyclical businesses and high operating leverage mean high betas; volatile but diversifiable cash flows do not.</p>

      <h2 id="apv">APV and WACC</h2>
      <p>APV: value the project unlevered at r<sub>U</sub>, then add the PV of the tax shields τ r<sub>D</sub> D<sub>t−1</sub> and other financing effects. Discount the shields at r<sub>D</sub> if the debt schedule is fixed, at r<sub>U</sub> if debt keeps a constant leverage ratio. WACC: with a constant leverage ratio, discount the FCF at E/V r<sub>E</sub> + D/V r<sub>D</sub>(1 − τ). Both give the same value.</p>
      <div className="eqline">V<sup>L</sup> = V<sup>U</sup> + PV(DTS)</div>

      <h3>APV exercise (slide 49): a fixed debt schedule</h3>
      <p>A project costs $40m and earns $12m a year for five years, r<sub>U</sub> = 12%. It is financed with a $40m loan at 6%, repaid $10m a year; τ = 30%.</p>
      <ol className="steps">
        <li><div><b>All-equity value:</b> an annuity, V<sup>U</sup> = 12/0.12 × [1 − 1/1.12<sup>5</sup>] = $43.26m.</div></li>
        <li><div><b>Tax shields:</b> on the debt outstanding at the start of each year, τ × 6% × D<sub>t−1</sub>. Year 1: 0.3 × 0.06 × 40 = 0.72; then 0.54, 0.36 and 0.18.</div></li>
        <li><div><b>Their PV:</b> the debt levels are predetermined, so discount at 6%: 0.72/1.06 + 0.54/1.06<sup>2</sup> + 0.36/1.06<sup>3</sup> + 0.18/1.06<sup>4</sup> = $1.60m.</div></li>
        <li><div><b>NPV:</b> NPV<sup>L</sup> = V<sup>L</sup> − I<sub>0</sub> = (43.26 + 1.60) − 40 = $4.86m.</div></li>
      </ol>
      <table className="data">
        <thead><tr><th>Year</th><th>Debt at start</th><th>Interest</th><th>Tax shield</th><th>PV at 6%</th></tr></thead>
        <tbody>
          <tr><th>1</th><td>40</td><td>2.40</td><td>0.72</td><td>0.68</td></tr>
          <tr><th>2</th><td>30</td><td>1.80</td><td>0.54</td><td>0.48</td></tr>
          <tr><th>3</th><td>20</td><td>1.20</td><td>0.36</td><td>0.30</td></tr>
          <tr><th>4</th><td>10</td><td>0.60</td><td>0.18</td><td>0.14</td></tr>
          <tr><th>Total</th><td></td><td></td><td></td><td>1.60</td></tr>
        </tbody>
      </table>

      <h3>WACC exercise (slide 53): Carioca Airlines</h3>
      <p>Carioca is all-equity with r<sub>U</sub> = 13% and expects a perpetual FCF of $24.2m. It moves to a constant 40% debt-to-value ratio; debt costs 7.5% and τ = 30%.</p>
      <ol className="steps">
        <li><div><b>Cost of equity (MM II):</b> D′/E′ = 0.4V′/0.6V′ = 2/3, so r<sub>E′</sub> = 0.13 + 2/3 × (0.13 − 0.075) = 16.67%.</div></li>
        <li><div><b>WACC:</b> 0.6 × 16.67% + 0.4 × 7.5% × (1 − 0.3) = 10% + 2.1% = 12.1%.</div></li>
        <li><div><b>Firm value:</b> a perpetuity, V<sup>L</sup> = 24.2/0.121 = $200m.</div></li>
        <li><div><b>The recapitalisation:</b> borrow 40% × 200 = $80m today and use it to repurchase shares; the remaining shares are worth $120m.</div></li>
      </ol>

      <h3>Reconciliation with APV</h3>
      <ol className="steps">
        <li><div><b>All-equity value:</b> V<sup>U</sup> = 24.2/0.13 = $186.15m.</div></li>
        <li><div><b>Tax shields:</b> debt is always 40% of V<sup>L</sup>, so the yearly shield is 0.3 × 0.075 × 0.4 × V<sup>L</sup>.</div></li>
        <li><div><b>Their PV:</b> with a constant ratio the shields move with firm value and carry the risk of the FCF, so discount at r<sub>U</sub>: PV(DTS) = 0.3 × 0.075 × 0.4 × V<sup>L</sup>/0.13 = 0.06923 V<sup>L</sup>.</div></li>
        <li><div><b>Solve:</b> V<sup>L</sup> = 186.15 + 0.06923 V<sup>L</sup>, so V<sup>L</sup> = 186.15/0.93077 = $200m, exactly the WACC value; PV(DTS) = $13.85m.</div></li>
      </ol>

      <Lab title="WACC and cost of equity as leverage rises" hint="Constant leverage ratio, debt priced at a fixed rate"
        controls={[
          { key: 'rU', label: 'Unlevered cost of capital', min: 0.06, max: 0.16, step: 0.005, value: 0.13, fmt: v => pct(v, 1) },
          { key: 'rD', label: 'Cost of debt', min: 0.02, max: 0.1, step: 0.005, value: 0.075, fmt: v => pct(v, 1) },
          { key: 'tau', label: 'Tax rate', min: 0, max: 0.4, step: 0.01, value: 0.3, fmt: v => pct(v, 0) },
          { key: 'C', label: 'Perpetual FCF', min: 5, max: 50, step: 0.1, value: 24.2, fmt: v => fx(v, 1) },
        ]}
        caption="r_E = r_U + D/E (r_U − r_D) rises with leverage; the WACC falls only through the tax shield, r_U − D/V τ r_D.">
        {v => {
          const xs = range(0, 0.7, 140), rE = (w: number) => v.rU + w / (1 - w) * (v.rU - v.rD), wacc = (w: number) => v.rU - w * v.tau * v.rD;
          return {
            plot: <LinePlot x={[0, 0.7]} y={[0, Math.max(0.3, rE(0.7))]} xLabel="Debt-to-value ratio" yLabel="Rate" fmtX={t => pct(t, 0)} fmtY={t => pct(t, 0)}
              series={[{ label: 'cost of equity', pts: xs.map(w => [w, rE(w)]), style: 'dash' }, { label: 'WACC', pts: xs.map(w => [w, wacc(w)]), style: 'strong' }, { label: 'r_U', pts: xs.map(w => [w, v.rU]), style: 'soft' }]} />,
            readout: [['WACC at 40%', pct(wacc(0.4), 2)], ['Value at 40%', fx(v.C / wacc(0.4), 2)], ['Unlevered value', fx(v.C / v.rU, 2)]],
          };
        }}
      </Lab>

      <h2 id="abbott">WACC and APV from market values</h2>
      <p>When the firm’s shares and debt trade, value them at market prices: risk-free coupon debt is worth its coupons and face value discounted at r<sub>f</sub>. With a level perpetual FCF = EBIT(1 − τ) (CapEx = depreciation, no change in NWC) and a constant debt-to-equity ratio, V = E + D = FCF/WACC, so WACC = FCF/V. The interest expense that creates the tax shield is r<sub>f</sub> × D at market value, not the coupon. Then r<sub>E</sub> = (WACC − D/V·r<sub>D</sub>(1 − τ))/(E/V), r<sub>U</sub> = E/V·r<sub>E</sub> + D/V·r<sub>D</sub>, and APV = FCF/r<sub>U</sub> + τr<sub>D</sub>D/r<sub>U</sub> gives back E + D.</p>
      <p>Abbott: 10m shares at $40, 10% coupon on $100m, 4 years, r<sub>f</sub> = 6%, EBIT 106, τ = 40%. D = 113.86, V = 513.86, FCF = 63.6, WACC = 12.38%, r<sub>E</sub> = 14.88%, r<sub>U</sub> = 12.91%, V<sup>U</sup> = 492.69, PV(DTS) = 21.17, APV = 513.86.</p>

      <h2>Where marks get lost</h2>
      <div className="pitfall"><b>Taxes on EBIT</b>Unlevered taxes are τ × EBIT; the interest tax saving belongs to the financing side (APV or WACC), never to the FCF.</div>
      <div className="pitfall"><b>Sign of ΔNWC</b>Subtract increases, add decreases, and recover the NWC at the end of the project.</div>
      <div className="pitfall"><b>The firm’s beta</b>A project in a new business is discounted with the twin firms’ unlevered beta, relevered at the project’s capital structure.</div>
      <div className="pitfall"><b>Rate for the tax shield</b>r<sub>D</sub> for a fixed schedule, r<sub>U</sub> for a constant leverage ratio.</div>
      <div className="pitfall"><b>Debt at the start of the year</b>Year t’s interest, and so its tax shield, comes from the debt outstanding at the start of the year, before that year’s repayment.</div>
      <div className="pitfall"><b>How much to borrow</b>A target D/V applies to the levered value: Carioca borrows 40% × 200 = 80, not 40% × 186.15.</div>
      <div className="pitfall"><b>Excess cash is not working capital</b>Subtract it from cash before computing NWC.</div>
      <div className="pitfall"><b>Working capital released today</b>If the plant closes later, that much less working capital is recovered at the end.</div>
      <div className="pitfall"><b>Coupon is not interest expense</b>For debt above par, the tax shield uses r<sub>D</sub> × market value of debt.</div>
      <div className="pitfall"><b>Consumption is not a cost</b>What the owners do with the profits (the sports car) does not enter the project’s cash flows.</div>

      <h2>Check yourself</h2>
      <TheoryQuiz topic="4" />
    </div>
  );
}

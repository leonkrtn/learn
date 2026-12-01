'use client';

import { Frac } from '@/components/Frac';
import { Lab, LinePlot, fx, pct, range } from '@/components/lab';
import TheoryQuiz from '@/components/TheoryQuiz';

export default function L8() {
  return (
    <div className="theory">
      <p>Private firms are valued like public ones: estimate cash flows, choose a discount rate that matches them, take the present value. Three things make it harder: there are no market prices for the firm’s debt or equity, the financial history is short and patchy, and stakes are illiquid and often held by owners who are not diversified. The second half of the lecture asks how much debt a firm should carry and values its effects separately with the adjusted present value (APV).</p>

      <h2 id="private">Private firms: illiquidity and transactions</h2>
      <p>A private stake is hard to sell, so a private buyer pays less: an <b>illiquidity discount</b> on the value of equity. It is smaller when the firm’s assets are liquid, the firm is financially healthy and large, and an IPO is a realistic exit. The lecture’s chart starts from a base discount of about 25% for a profitable firm with $10 million of revenues; it falls to about 16% at $1 billion and is 8 to 10 percentage points higher for loss-making firms.</p>
      <ol className="steps">
        <li><div><b>Private to private:</b> neither party is diversified and the assets are illiquid. Use the total beta and apply an illiquidity discount.</div></li>
        <li><div><b>Private to public:</b> the private seller is not diversified, the public buyer is. The buyer can sell its holdings readily, so it applies no illiquidity discount; private firms are often valued lower than comparable public ones.</div></li>
        <li><div><b>Private to IPO:</b> the new investors are diversified and the shares become liquid. Use the market beta and no illiquidity discount.</div></li>
        <li><div><b>Private to VC to public:</b> the value depends on how early the firm can go public; liquidity and exit options raise it.</div></li>
      </ol>

      <h2 id="beta">Beta for an undiversified owner</h2>
      <p>A diversified investor is paid only for market risk. An owner with most of their wealth in one firm bears its total risk, so the market beta understates the risk they carry. Scale it up by the correlation with the market:</p>
      <div className="eqline">β<sub>adjusted</sub> = <Frac n={<>β<sub>unlevered</sub></>} d={<>ρ<sub>i,m</sub></>} /> = <Frac n={<>Cov(i, m) / σ<sub>m</sub><sup>2</sup></>} d={<>ρ<sub>i,m</sub></>} /> = <Frac n={<>σ<sub>i</sub></>} d={<>σ<sub>m</sub></>} /></div>
      <p>The lecture writes the middle term as Cov(i, m)/σ<sub>m</sub><sup>2</sup>, which is the market beta itself; divided by the correlation it gives the ratio of standard deviations. With σ<sub>i</sub> = 40%, σ<sub>m</sub> = 16% and ρ = 0.5, the market beta is 1.25 and the total beta 2.5.</p>

      <h2 id="lbo">Leveraged buyouts</h2>
      <p>An LBO finances an acquisition mostly with debt secured by the target’s assets and cash flows. The aim is a high return on equity; the price is more risk.</p>
      <div className="eqline">ROE = <Frac n="Net income" d="Equity" /><span className="up">,</span>&nbsp;&nbsp; D/E = <Frac n="Debt" d="Equity" /><span className="up">,</span>&nbsp;&nbsp; ROE = ROA + (ROA − r<sub>D</sub>(1 − t)) × <Frac n="D" d="E" /></div>
      <p>Here ROA is the after-tax return on assets, EBIT(1 − t)/assets. Debt raises ROE only while ROA exceeds the after-tax cost of debt, and it magnifies every swing in operating income.</p>

      <h2 id="distress">Costs of financial distress</h2>
      <p><b>Direct costs</b> are legal fees and administrative expenses in bankruptcy or restructuring. <b>Indirect costs</b> (lost revenue, customers leaving over time, supplier problems) can exceed them. The probability of distress rises with liabilities and with the volatility of cash flows; the size of the costs varies a lot across industries. Distress costs tend to be high in bad times, so their beta has the opposite sign to the firm’s.</p>
      <div className="eqline">PV<sub>distress</sub> = π<sub>default</sub> × PV<sub>BC</sub></div>

      <h2 id="apv">APV in four steps</h2>
      <div className="eqline">V<sub>L</sub> = V<sub>U</sub> + PV<sub>TS</sub> − PV<sub>DC</sub></div>
      <ol className="steps">
        <li><div><b>Unlevered value</b> from free cash flows: V<sub>U</sub> = Σ FCFF<sub>t</sub> / (1 + r<sub>U</sub>)<sup>t</sup>, or FCFF<sub>1</sub>/(r<sub>U</sub> − g) in steady growth.</div></li>
        <li><div><b>Unlevered cost of capital</b>, either as the pre-tax WACC at the target leverage, r<sub>pre-tax</sub> = <Frac n="E" d="E + D" /> r<sub>E</sub> + <Frac n="D" d="E + D" /> r<sub>D</sub>, or from the unlevered beta, r<sub>E,u</sub> = r<sub>f</sub> + β<sub>u</sub> × MRP.</div></li>
        <li><div><b>Present value of the tax shield</b>, which depends on the debt policy (below).</div></li>
        <li><div><b>Present value of distress costs</b>, π<sub>default</sub> × PV<sub>BC</sub>.</div></li>
      </ol>
      <div className="tablewrap"><table className="data">
        <thead><tr><th>Debt policy</th><th>PV of the tax shield</th><th>Discount rate</th></tr></thead>
        <tbody>
          <tr><th>Known schedule over T years</th><td>Σ τ<sub>c</sub> r<sub>D</sub> D<sub>t−1</sub> / (1 + r<sub>D</sub>)<sup>t</sup></td><td>r<sub>D</sub></td></tr>
          <tr><th>Perpetual debt at a constant level</th><td>τ<sub>c</sub> × D</td><td>r<sub>D</sub></td></tr>
          <tr><th>Constant interest coverage (interest = k × FCF)</th><td>τ<sub>c</sub> × k × V<sub>U</sub></td><td>r<sub>U</sub></td></tr>
        </tbody>
      </table></div>
      <p>Discount the tax shields at r<sub>D</sub> when the debt schedule is known with certainty, and at r<sub>U</sub> when it is uncertain but follows a fixed leverage ratio, because the debt then moves with the firm’s value.</p>
      <p><b>APV vs WACC:</b> APV values the unlevered firm and the financing side effects separately, so it handles changing or risky capital structures, such as an LBO paying down its debt. The WACC folds debt and equity into one rate and assumes a stable capital structure.</p>

      <h2 id="optimal">Optimal leverage</h2>
      <p>As leverage rises, the WACC first falls because after-tax debt is cheap and adds tax shields, then rises as the costs of debt and equity climb with the risk of default. Firm value peaks where the two effects balance. Relever the beta for each debt ratio:</p>
      <div className="eqline">β<sub>levered</sub> = β<sub>unlevered</sub> × (1 + (1 − τ) × <Frac n="D" d="E" />)</div>

      <Lab title="Tax shield against distress costs" hint="Perpetual debt D, value as a multiple of the unlevered value"
        controls={[
          { key: 't', label: 'Tax rate', min: 0.1, max: 0.35, step: 0.01, value: 0.25, fmt: v => pct(v, 0) },
          { key: 'b', label: 'Bankruptcy cost (share of V_U)', min: 0.05, max: 0.5, step: 0.01, value: 0.3, fmt: v => pct(v, 0) },
          { key: 's', label: 'Default sensitivity', min: 0.3, max: 4, step: 0.1, value: 1.2, fmt: v => fx(v, 1) },
        ]}
        caption="Probability of default = sensitivity × (D/V_U)², capped at 100%. The dashed line is the value with tax shields only (V_U + τD); the gap to the solid line is the PV of expected distress costs. Higher bankruptcy costs or a faster-rising default risk move the optimum to less debt.">
        {v => {
          const xs = range(0, 1, 100);
          const pi = (d: number) => Math.min(1, v.s * d * d);
          const vl = (d: number) => 1 + v.t * d - pi(d) * v.b;
          const best = xs.reduce((a, d) => (vl(d) > vl(a) ? d : a), 0);
          const ys = xs.map(vl);
          return {
            plot: <LinePlot x={[0, 1]} y={[Math.min(0.8, ...ys), 1 + v.t * 1.05]} xLabel="Debt / unlevered value" yLabel="V_L / V_U" fmtX={x => pct(x, 0)} fmtY={y => fx(y, 2)}
              series={[{ label: 'V_U + τD', pts: xs.map(d => [d, 1 + v.t * d]), style: 'dash' }, { label: 'V_L', pts: xs.map(d => [d, vl(d)]), style: 'strong' }]}
              marker={[{ x: best, y: vl(best), label: pct(best, 0) }]} />,
            readout: [['Optimal D / V_U', pct(best, 0)], ['Default probability there', pct(pi(best), 1)], ['PV tax shield', pct(v.t * best, 1) + ' of V_U'], ['PV distress costs', pct(pi(best) * v.b, 1) + ' of V_U'], ['Gain over all equity', pct(vl(best) - 1, 1)]],
          };
        }}
      </Lab>

      <h2>Worked example: APV</h2>
      <p>At a target of 30% debt to value, shareholders require 12% and lenders 5%. FCFF next year is $50m, growing 2% forever; the tax rate is 25%. The firm keeps $200m of debt forever; the probability of default is 4% and bankruptcy would cost $150m.</p>
      <ol className="steps">
        <li><div>r<sub>U</sub> = 0.70 × 12% + 0.30 × 5% = 9.90%; V<sub>U</sub> = 50 / (0.099 − 0.02) = $632.91m.</div></li>
        <li><div>PV<sub>TS</sub> = 0.25 × 200 = $50m; PV<sub>DC</sub> = 0.04 × 150 = $6m.</div></li>
        <li><div>V<sub>L</sub> = 632.91 + 50 − 6 = $676.91m; equity = 676.91 − 200 = $476.91m.</div></li>
      </ol>
      <p>If the $200m were instead a $300m loan repaid in three equal instalments at 5%, the tax shields would be 3.75, 2.50 and 1.25, worth $6.92m at 5%.</p>

      <h2>Worked example: optimal debt ratio</h2>
      <p>β<sub>U</sub> = 1.0, r<sub>f</sub> = 3%, MRP 5%, tax 25%; pre-tax cost of debt 4% at 20% debt to value, 4.5% at 40%, 7.5% at 60%, 11% at 80%.</p>
      <ol className="steps">
        <li><div>At 40%: D/E = 0.67, β<sub>L</sub> = 1 × (1 + 0.75 × 0.67) = 1.50, k<sub>e</sub> = 10.50%, WACC = 0.6 × 10.5% + 0.4 × 4.5% × 0.75 = 7.65%.</div></li>
        <li><div>The other ratios give 8.00% (0%), 7.75% (20%), 8.83% (60%) and 11.20% (80%), so 40% is optimal.</div></li>
      </ol>

      <h2>Where marks get lost</h2>
      <div className="pitfall"><b>Wrong buyer, wrong discount</b>Only undiversified private buyers apply the illiquidity discount and the total beta; a listed acquirer or IPO investors use the market beta.</div>
      <div className="pitfall"><b>Total beta upside down</b>Divide the market beta by the correlation; multiplying makes the owner’s beta smaller, not larger.</div>
      <div className="pitfall"><b>Distress costs with the wrong sign</b>Subtract PV<sub>DC</sub> in the APV, and multiply the bankruptcy cost by the probability of default.</div>
      <div className="pitfall"><b>Tax shield of a loan</b>A loan repaid over T years is not worth τD: discount each year’s τ r<sub>D</sub> D<sub>t−1</sub> at r<sub>D</sub>.</div>
      <div className="pitfall"><b>Pre-tax WACC</b>The unlevered cost of capital weights r<sub>E</sub> and r<sub>D</sub> without the (1 − t) on debt.</div>

      <h2>Check yourself</h2>
      <TheoryQuiz topic="8" />
    </div>
  );
}

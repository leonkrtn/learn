'use client';

import { Lab, LinePlot, fx, pct, range } from '@/components/lab';
import TheoryQuiz from '@/components/TheoryQuiz';

export default function L6() {
  return (
    <div className="theory">
      <p>An acquisition is an investment like any other: the bidder pays a price for the target’s equity and gets a share of a combined firm. It creates value for the bidder only if what it pays above the target’s value, the premium, is smaller than the value the combination creates, the synergies. Two further questions follow: how to pay (cash or stock), and whether the target’s shareholders will sell at all.</p>

      <h2 id="motives">Why merge</h2>
      <ol className="steps">
        <li><div><b>Synergies:</b> cost savings, economies of scale and scope, vertical integration, expertise, market power, tax benefits, higher growth. They are the only lasting source of value.</div></li>
        <li><div><b>Not good reasons:</b> diversification (shareholders can diversify on their own), earnings-per-share bootstrapping, managers’ wish to run a larger firm.</div></li>
        <li><div><b>Types:</b> horizontal (same industry), vertical (along the supply chain), conglomerate (unrelated businesses).</div></li>
      </ol>

      <h2 id="price">The maximum price</h2>
      <p>With stand-alone values V<sub>A</sub> and V<sub>B</sub> and synergies ΔV, the merged firm is worth V<sub>AB</sub> = V<sub>A</sub> + V<sub>B</sub> + ΔV. Paying X for the target’s equity E<sub>B</sub> costs the premium X − E<sub>B</sub>, so</p>
      <div className="eqline">NPV = ΔV − (X − E<sub>B</sub>) ≥ 0 &nbsp;⇔&nbsp; X ≤ V<sub>AB</sub> − V<sub>A</sub> − D<sub>B</sub></div>
      <ol className="steps">
        <li><div><b>Discount rates:</b> each firm’s free cash flows at its unlevered cost of capital, r = r<sub>f</sub> + β<sub>U</sub>(E[R<sub>M</sub>] − r<sub>f</sub>).</div></li>
        <li><div><b>Values:</b> growing perpetuities FCF<sub>1</sub>/(r − g), stand-alone with the old growth, combined with the new one.</div></li>
        <li><div><b>Price:</b> X<sub>max</sub> = V<sub>AB</sub> − V<sub>A</sub> − D<sub>B</sub>, per share divided by the target’s shares; in stock at most X<sub>max</sub>/P<sub>A</sub> of the bidder’s shares, with P<sub>A</sub> = (V<sub>A</sub> − D<sub>A</sub>)/n<sub>A</sub>.</div></li>
      </ol>
      <p>Vespo and Airsub: r<sub>f</sub> = 4%, E[R<sub>M</sub>] = 10%. Vespo: β<sub>U</sub> 1.25, FCF $70m, g 2%, debt $100m, 15m shares: r = 11.5%, V<sub>B</sub> = 736.84. Airsub: β<sub>U</sub> 1.15, FCF $95m, g 2%, debt $200m, 30m shares: r = 10.9%, V<sub>A</sub> = 1,067.42. Together both grow at 3%: V<sub>AB</sub> = 95/0.079 + 70/0.085 = 2,026.06, synergies 221.80. X<sub>max</sub> = 2,026.06 − 1,067.42 − 100 = 858.65, $57.24 per share against $42.46 stand-alone. In stock: P<sub>A</sub> = 867.42/30 = $28.91, at most 29.70m Airsub shares.</p>

      <Lab title="Synergies from growth and the maximum price" hint="Vespo and Airsub: FCF 70 and 95, r 11.5% and 10.9%, debt of the target 100, 15m shares"
        controls={[
          { key: 'g', label: 'Growth rate after the merger', min: 0.02, max: 0.05, step: 0.001, value: 0.03, fmt: v => pct(v, 1) },
        ]}
        caption="Solid: maximum price per Vespo share; dashed: its stand-alone value. The gap is the most Airsub can pay as a premium, the synergies per share. Small changes in long-run growth move the price a lot.">
        {v => {
          const VA = 95 / (0.109 - 0.02), VB = 70 / (0.115 - 0.02), maxP = (g: number) => (95 / (0.109 - g) + 70 / (0.115 - g) - VA - 100) / 15;
          const xs = range(0.02, 0.05, 60), alone = (VB - 100) / 15;
          return {
            plot: <LinePlot x={[0.02, 0.05]} y={[0, Math.max(120, maxP(0.05))]} xLabel="Growth rate after the merger" yLabel="$ per share" fmtX={t => pct(t, 1)} fmtY={t => fx(t, 0)}
              series={[{ label: 'maximum price', pts: xs.map(g => [g, maxP(g)]), style: 'strong' }, { label: 'stand-alone', pts: xs.map(g => [g, alone]), style: 'dash' }]} />,
            readout: [['Maximum price per share', fx(maxP(v.g), 2)], ['Stand-alone value per share', fx(alone, 2)], ['Synergies ($m)', fx(95 / (0.109 - v.g) + 70 / (0.115 - v.g) - VA - VB, 2)]],
          };
        }}
      </Lab>

      <h2 id="payment">Cash or stock</h2>
      <p>In a cash deal the target’s shareholders receive the price, premium included; the bidder keeps all synergies and gains ΔV − premium. In a stock swap the bidder issues new shares; the exchange ratio is the offer price per target share over the bidder’s share price. The target’s holders then own part of the combined firm and share the synergies (and any over- or undervaluation of the bidder’s shares). The bidder’s holders do not lose while the ratio ≤ (P<sub>T</sub> + ΔV/n<sub>T</sub>)/P<sub>A</sub>.</p>
      <ol className="steps">
        <li><div><b>Information:</b> premiums are larger in stock deals; a bidder that thinks its shares are overvalued prefers to pay with them.</div></li>
        <li><div><b>Taxes:</b> cash triggers an immediate tax for the target’s holders, stock lets them defer it.</div></li>
        <li><div><b>Accounting:</b> no difference; a price above the fair value of the identifiable assets is goodwill, subject to impairment.</div></li>
      </ol>

      <h2 id="freerider">The free-rider problem</h2>
      <p>With dispersed ownership, no small shareholder can change whether a tender offer succeeds. If it succeeds, a share kept is worth the post-takeover value, so each holder tenders only at that price. The bidder then gains nothing on the shares it buys and still bears the cost of the bid: value-creating takeovers fail (Grossman and Hart).</p>
      <p>Raidstorm and Tarcom: market value £200m, price £20, so 10m shares; value +35% under Raidstorm; cost £5m. A small holder tenders only at 20 × 1.35 = £27, at which Raidstorm loses £5m.</p>
      <ol className="steps">
        <li><div><b>Large shareholder:</b> a holder of 51.6% is pivotal. Selling 50% at p and keeping 1.6% worth £27 beats keeping 51.6% at £20 when 0.5p + 0.016 × 27 ≥ 0.516 × 20, i.e. p ≥ £19.78.</div></li>
        <li><div><b>Toehold:</b> shares bought before the bid gain £20 × 35% = £7 each. The bid breaks even with 5/7 = 0.714m shares, 7.14% of Tarcom.</div></li>
      </ol>

      <h2 id="evidence">Who gains</h2>
      <p>Target shareholders earn large premiums; the bidder’s shareholders earn about zero on average, partly because competition among bidders and takeover defences hand most of the surplus to the target. Employees are the stakeholders most harmed, through restructuring, but their losses explain only a fraction of the gains. Overall, mergers seem to create value rather than merely transfer it.</p>

      <h2>Where marks get lost</h2>
      <div className="pitfall"><b>The target’s debt</b>The bidder buys equity: subtract the target’s debt from V<sub>AB</sub> − V<sub>A</sub>.</div>
      <div className="pitfall"><b>Two discount rates</b>Value each firm’s cash flows at its own unlevered cost of capital, also in the combined firm.</div>
      <div className="pitfall"><b>The ratio’s direction</b>Exchange ratio = target price with premium / bidder price: bidder shares per target share.</div>
      <div className="pitfall"><b>Free-riders hold out</b>Small shareholders tender at the post-takeover value, not at the current price.</div>
      <div className="pitfall"><b>Diversification</b>is not a source of value for shareholders.</div>

      <h2>Check yourself</h2>
      <TheoryQuiz topic="6" />
    </div>
  );
}

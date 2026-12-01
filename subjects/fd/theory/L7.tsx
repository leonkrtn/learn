'use client';

import { Lab, LinePlot, fx, range } from '@/components/lab';
import TheoryQuiz from '@/components/TheoryQuiz';
import { bs } from '../generators';
import { greeks } from '../greeks';

export default function L7() {
  return (
    <div className="theory">
      <p>An options desk rarely leaves its exposure open. The Greeks measure how an option’s value reacts to the share price (delta, gamma) and to the passage of time (theta). They add up over a portfolio, they tell you which hedge removes which risk, and together they give a one-day profit-and-loss forecast.</p>

      <h2 id="greeks">Delta, gamma and theta</h2>
      <div className="eqline">Δ<sub>c</sub> = N(d1), &nbsp; Δ<sub>p</sub> = N(d1) − 1, &nbsp; Γ = N′(d1)/(Sσ√T)<br />Θ<sub>c</sub> = −SN′(d1)σ/(2√T) − rXe<sup>−rT</sup>N(d2), &nbsp; Θ<sub>p</sub> = −SN′(d1)σ/(2√T) + rXe<sup>−rT</sup>N(−d2)</div>
      <ol className="steps">
        <li><div><b>Delta</b> is the slope of the value in S: the number of shares that moves like one option. A share has delta 1, a forward on one share too.</div></li>
        <li><div><b>Gamma</b> is the change of delta per €1 in S. It is the same for a call and a put with the same strike and maturity, largest at the money and close to maturity, and zero for shares, forwards and futures.</div></li>
        <li><div><b>Theta</b> is the change in value as time passes (per year; divide by 365 for a day). Long options usually lose value over time: positive gamma comes with negative theta.</div></li>
        <li><div>Put-call parity c − p = S − Xe<sup>−rT</sup> holds at every S and t, so Δ<sub>c</sub> − Δ<sub>p</sub> = 1, Γ<sub>c</sub> = Γ<sub>p</sub> and Θ<sub>c</sub> − Θ<sub>p</sub> = −rXe<sup>−rT</sup>. Use these to fill in tables with blanks.</div></li>
      </ol>

      <h2 id="taylor">Portfolio Greeks and the one-day change</h2>
      <p>The value and every Greek of a portfolio are position-weighted sums, Σn<sub>i</sub>x<sub>i</sub>, with n<sub>i</sub> negative for short positions. Over a short period</p>
      <div className="eqline">ΔV ≈ Δ·ΔS + ½Γ·ΔS² + Θ·Δt</div>
      <p>A <b>delta hedge</b> (−Δ shares) removes the first term and leaves ½Γ·ΔS² + Θ: a parabola in ΔS. With positive gamma the hedged position gains from large moves either way and loses theta on a quiet day; it breaks even at |ΔS| = √(−2Θ/Γ). With negative gamma the reverse holds.</p>
      <p>A <b>delta-gamma hedge</b> needs a traded option, because shares have no gamma: buy w = −Γ<sub>P</sub>/Γ<sub>O</sub> options, then hold −(Δ<sub>P</sub> + wΔ<sub>O</sub>) shares. What is left over a day is theta, Θ<sub>P</sub> + wΘ<sub>O</sub>.</p>
      <p>Worked example (problem set 2, exercise 1): 200 long calls (Δ 0.95, Γ 0.034), 124 short calls (Δ 0.54, Γ 0.23), 90 short puts (Δ −0.05, Γ 0.034) give Δ = 127.54 and Γ = −24.78. Sell 127.54 shares; if the share falls by €0.50, the hedged book changes by about ½ × (−24.78) × 0.25 + 0.98 = −€2.12. Buying 24.78/0.23 = 107.74 puts (Δ −0.46) and selling 77.98 shares makes it delta- and gamma-neutral.</p>

      <Lab title="One day of a delta-hedged option" hint="Change in value over 24 hours against the move in the share"
        controls={[
          { key: 'q', label: 'Position (−1 short, +1 long)', min: -1, max: 1, step: 2, value: 1, fmt: v => v > 0 ? 'long call' : 'short call' },
          { key: 'S', label: 'Share price', min: 20, max: 80, step: 1, value: 50, fmt: v => fx(v, 0) },
          { key: 'X', label: 'Strike', min: 20, max: 80, step: 1, value: 50, fmt: v => fx(v, 0) },
          { key: 's', label: 'Volatility', min: 0.1, max: 0.8, step: 0.05, value: 0.3, fmt: v => fx(v * 100, 0) + '%' },
          { key: 'm', label: 'Months to maturity', min: 1, max: 12, step: 1, value: 3, fmt: v => fx(v, 0) },
        ]}
        caption="The blue curve revalues the call with Black-Scholes a day later and adds the share hedge; the dashed curve is ½Γ·ΔS² + Θ. Move the strike away from the share price or lengthen the maturity: gamma falls and the parabola flattens. A short position turns it upside down.">
        {v => {
          const T = v.m / 12, r = 0.04, g = greeks(v.S, v.X, T, r, v.s), lim = Math.max(1, v.S * 0.12), xs = range(-lim, lim, 120);
          const exact = (d: number) => v.q * (bs(v.S + d, v.X, T - 1 / 365, r, v.s).c - g.c - g.dC * d);
          const approx = (d: number) => v.q * (0.5 * g.gamma * d * d + g.thC / 365);
          const ys = xs.map(exact).concat(xs.map(approx)), lo = Math.min(...ys), hi = Math.max(...ys), pad = (hi - lo) * 0.1 || 0.1;
          const be = Math.sqrt(-2 * (g.thC / 365) / g.gamma);
          return {
            plot: <LinePlot x={[-lim, lim]} y={[lo - pad, hi + pad]} xLabel="Change in the share price" yLabel="Change in value" fmtX={t => fx(t, 1)} fmtY={t => fx(t, 2)}
              series={[{ label: 'Black-Scholes', pts: xs.map(x => [x, exact(x)] as [number, number]), style: 'strong' }, { label: 'Taylor', pts: xs.map(x => [x, approx(x)] as [number, number]), style: 'dash' }]} />,
            readout: [['Delta (hedge)', fx(g.dC * v.q, 3)], ['Gamma', fx(g.gamma * v.q, 4)], ['Theta per day', fx(g.thC / 365 * v.q, 4)], ['Break-even move', '±' + fx(be, 2)]],
          };
        }}
      </Lab>

      <h2 id="rebalance">Dynamic delta hedging</h2>
      <ol className="steps">
        <li><div>Today: book the premium in a risk-free account, buy −Δ<sub>position</sub> shares and pay for them from the account.</div></li>
        <li><div>At each rebalancing date: add interest (account × (e<sup>rΔt</sup> − 1)), compute the new delta, trade the difference and settle it through the account.</div></li>
        <li><div>At maturity: the options pay off; hedged position = payoffs + shares × S<sub>T</sub> + account; unhedged = payoffs + premium × e<sup>rT</sup>.</div></li>
      </ol>
      <p>With continuous rebalancing the hedged result would be close to zero whatever the path. Rebalancing weekly or monthly leaves the gamma risk between dates: a writer of options (short gamma) loses on large moves and gains theta on quiet ones. A position whose gamma is zero, such as a long call and a short put with the same strike (a synthetic forward), has a constant delta and needs no rebalancing.</p>

      <h2 id="profiles">Risk profiles of delta-hedged positions</h2>
      <p>After the delta hedge only the sign of gamma decides the shape. Long at-the-money options (a long put plus long shares, a long straddle or strangle) are U-shaped. Short options hedged with shares or futures (a written call plus a long future, short calls and short puts) are ∩-shaped. Deep in- or out-of-the-money options have little gamma, so a long at-the-money call with a short deep-in-the-money put is still U-shaped.</p>

      <h2>Where marks get lost</h2>
      <div className="pitfall"><b>Put delta</b>Δ<sub>p</sub> = N(d1) − 1, not −N(d1); the put gamma equals the call gamma.</div>
      <div className="pitfall"><b>Order of the hedges</b>Neutralise gamma first with options, then delta with shares; the options change delta too.</div>
      <div className="pitfall"><b>Signs</b>Short calls have negative delta and gamma, short puts positive delta and negative gamma. Hedging written calls by selling puts adds gamma risk.</div>
      <div className="pitfall"><b>Theta units</b>Annual theta divided by 365 for a one-day change; do not mix the two in one sum.</div>
      <div className="pitfall"><b>Interest in table B</b>The account that finances the hedge earns or pays interest every period.</div>

      <h2>Check yourself</h2>
      <TheoryQuiz topic="7" />
    </div>
  );
}

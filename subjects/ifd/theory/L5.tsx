'use client';

import { Lab, LinePlot, fx, pct, range } from '@/components/lab';
import TheoryQuiz from '@/components/TheoryQuiz';
import { bsPV } from '../gen5';

export default function L5() {
  return (
    <div className="theory">
      <p>The NPV rule compares investing today with never investing. Real decisions usually have more choices: you can wait and invest only if things go well, abandon a project that goes badly, or ask for a guarantee. These choices are options, rights without obligations, and they have value because they let you act after new information arrives. Exercising one, for example by investing today, gives it up.</p>

      <h2 id="ski">Book ahead or wait</h2>
      <ol className="steps">
        <li><div><b>Book ahead:</b> pay A today for sure; the trip, worth V, happens with probability p one period later: pV/(1 + r) − A.</div></li>
        <li><div><b>Wait:</b> pay the higher price L only if you can go: p(V − L)/(1 + r).</div></li>
        <li><div><b>Indifference:</b> setting both equal gives pL/(1 + r) = A, so p* = A(1 + r)/L. Book ahead only if p &gt; p*.</div></li>
      </ol>
      <p>Quiz: €3,000 now with no refund or €4,000 later, the trip is worth €7,000, 30% chance of being unable to ski, 5% per semester. Book: 0.7 × 7,000/1.05 − 3,000 = €1,666.67. Wait: 0.7 × 3,000/1.05 = €2,000, so wait. Indifferent at p* = 3,000 × 1.05/4,000 = 0.7875.</p>

      <h2 id="timing">The timing option</h2>
      <p>If a project can be started today or in one year, waiting is a European call: in a year you pay K = I for a business then worth V<sub>1</sub>, but only if V<sub>1</sub> &gt; I. Waiting costs the free cash flows of the first year, which act like a dividend, so the underlying is S<sub>x</sub> = V − PV(FCF<sub>1</sub>).</p>
      <div className="eqline">d<sub>1</sub> = ln(S<sub>x</sub>/PV(K))/(σ√T) + σ√T/2,&nbsp; d<sub>2</sub> = d<sub>1</sub> − σ√T,&nbsp; C = S<sub>x</sub>N(d<sub>1</sub>) − PV(K)N(d<sub>2</sub>)</div>
      <ol className="steps">
        <li><div><b>Invest today:</b> NPV = V − I.</div></li>
        <li><div><b>Wait:</b> C with S<sub>x</sub> and PV(K) = I/(1 + r<sub>f</sub>).</div></li>
        <li><div><b>Decide:</b> invest now if V − I &gt; C, otherwise wait. Rejecting is never best, since C &gt; 0.</div></li>
      </ol>
      <p>Quiz (Zenith): I = 35, V = 40, σ = 25%, 15% of V from first-year cash flows, r<sub>f</sub> = 4%. S<sub>x</sub> = 34, PV(K) = 33.65, d<sub>1</sub> = 0.166, d<sub>2</sub> = −0.084, C = 3.54 &lt; 5: enter now. With V = 36: S<sub>x</sub> = 30.6, C = 1.90 &gt; 1: postpone.</p>

      <Lab title="Invest now or wait" hint="Cost 35, risk-free rate 4%, one year"
        controls={[
          { key: 'sig', label: 'Volatility', min: 0.05, max: 0.6, step: 0.01, value: 0.25, fmt: v => pct(v, 0) },
          { key: 'delta', label: 'First-year FCF share of V', min: 0, max: 0.3, step: 0.01, value: 0.15, fmt: v => pct(v, 0) },
        ]}
        caption="Solid: value of waiting (the call); dashed: NPV of investing today. Invest now where the dashed line is above. More volatility pushes the switch point to the right, larger lost cash flows to the left.">
        {v => {
          const I = 35, PVK = I / 1.04, xs = range(20, 60, 160);
          const call = (V: number) => bsPV(V * (1 - v.delta), PVK, v.sig, 1).c;
          const cross = xs.find(V => V - I > call(V));
          return {
            plot: <LinePlot x={[20, 60]} y={[0, 25]} xLabel="Value of the business V" yLabel="Value" fmtX={t => fx(t, 0)} fmtY={t => fx(t, 0)}
              series={[{ label: 'wait (call)', pts: xs.map(V => [V, call(V)]), style: 'strong' }, { label: 'invest now', pts: xs.map(V => [V, Math.max(V - I, 0)]), style: 'dash' }]} />,
            readout: [['Wait at V = 40', fx(call(40), 2)], ['Now at V = 40', fx(5, 2)], ['Invest now from V ≈', cross ? fx(cross, 1) : 'never']],
          };
        }}
      </Lab>

      <h2 id="abandon">The option to abandon</h2>
      <p>The right to sell or shut down a business is a put on it. Once next year’s revenue is known, you compare running it forever, (R − C)/r, with selling then, S/(1 + r), and today you can also sell at once for S: value = max(S, Σ p<sub>s</sub> max(CF<sub>s</sub>/r, S/(1 + r))).</p>
      <p>Quiz (Flowline): revenues 950,000 rise 10% or fall 3%, costs 900,000, sale price 750,000, r = 10%. Rise: 145,000/0.1 = 1.45m, keep. Fall: 21,500/0.1 = 0.215m &lt; 0.75/1.1 = 0.68m, sell. Value 0.5 × 1.45 + 0.5 × 0.68 = 1.07m. With +3%/−2% the expected value 0.73m is below 0.75m: sell today, 0.75m.</p>

      <h2 id="guarantee">A guarantee is a put</h2>
      <p>Shares with the right to sell them back at K in one year are worth n(S + P), with P = C − S + PV(K). Quiz (AltAir): 1m shares at $25, K = 25, r = 6.18% annual, σ = 30%: PV(K) = 23.54, d<sub>1</sub> = 0.350, d<sub>2</sub> = 0.050, C = 3.68, P = 2.22, offer $27.22m.</p>

      <h2>Where marks get lost</h2>
      <div className="pitfall"><b>Positive NPV is not enough</b>Invest now only if the NPV today beats the value of waiting.</div>
      <div className="pitfall"><b>Lost cash flows</b>The timing option is written on V minus the PV of the cash flows you give up by waiting, not on V.</div>
      <div className="pitfall"><b>PV(K) in d<sub>1</sub></b>The course’s form uses ln(S/PV(K)) with PV(K) = K/(1 + r) and annual compounding.</div>
      <div className="pitfall"><b>Pay only if you go</b>When waiting, the late price is paid only in the good states; the advance payment is certain and not discounted.</div>
      <div className="pitfall"><b>Never reject</b>An option to wait is worth more than zero, so “reject” is never better than postponing.</div>

      <h2>Check yourself</h2>
      <TheoryQuiz topic="5" />
    </div>
  );
}

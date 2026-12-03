import { ex, type ExplainMap } from '@/lib/explain';

export const L5: ExplainMap = {
  'L5.ski': ex`
@task
You can book a trip now at a lower price $A$, paid in advance with no refund, or wait and book at a higher price $L$ only if conditions are good and you are healthy. The trip is worth $V$ to you and happens with probability $p$. You are asked for the value of each choice, which one to take, and the probability at which you are indifferent.

@idea
Waiting is an **option**: you pay only in the states in which you can go. Booking ahead gives that option up in exchange for a lower price.

- Book ahead: you pay $A$ today for sure, the pleasure $V$ comes one period later with probability $p$.
- Wait: you pay $L$ and enjoy $V$ one period later, both only with probability $p$.

$$\text{Book} = \frac{p\,V}{1+r} - A \qquad \text{Wait} = \frac{p\,(V-L)}{1+r} \qquad p^* = \frac{A(1+r)}{L}$$

@steps
1. $p = 1 -$ probability of being unable to go.
2. Value of booking ahead: $pV/(1+r) - A$.
3. Value of waiting: $p(V-L)/(1+r)$.
4. Take the larger one.
5. Set both equal: $pL/(1+r) = A$, so $p^* = A(1+r)/L$. Above $p^*$ book ahead, below it wait.

@example
Booking now for January costs €3,000 with no refund; waiting costs €4,000. The trip is worth €7,000; the probability of being unable to ski is 30%; the cost of capital is 5% per semester.

@solution
1. $p = 1 - 0.3 = 0.7$.
2. Book: $\frac{0.7 \times 7{,}000}{1.05} - 3{,}000 = 4{,}666.67 - 3{,}000 = €1{,}666.67$.
3. Wait: $\frac{0.7 \times (7{,}000 - 4{,}000)}{1.05} = \frac{2{,}100}{1.05} = €2{,}000$.
4. €2,000 > €1,666.67: wait.
5. $p^* = \frac{3{,}000 \times 1.05}{4{,}000} = 0.7875$.

@answer
Wait; indifferent at a probability of favorable conditions of 0.7875 (78.75%).

@pitfalls
- Discounting the advance payment: it is paid today.
- Charging the late price in every state: you pay it only if you go.
- Forgetting to discount the pleasure, which comes one period later.
- Giving the probability of being unable to go instead of the probability of favorable conditions.
`,

  'L5.timing': ex`
@task
A firm can enter a market today or in exactly one year. You know the cost of entry $I$, the value $V$ of an operating business, its volatility $\sigma$, the share of $V$ that comes from the first year's free cash flows, and the risk-free rate. You are asked whether to enter now, postpone, or reject, and possibly for the NPV today and the value of waiting.

@idea
Entering today is worth $V - I$. Waiting is a **European call**: in one year the firm may pay $K = I$ to get the business. Waiting costs the first year's free cash flows, which work like a dividend, so the underlying is

$$S_x = V - PV(FCF_1), \qquad PV(K) = \frac{I}{1+r_f}$$

$$d_1 = \frac{\ln(S_x/PV(K))}{\sigma\sqrt{T}} + \frac{\sigma\sqrt{T}}{2}, \quad d_2 = d_1 - \sigma\sqrt{T}, \quad C = S_x N(d_1) - PV(K) N(d_2)$$

Enter now only if $V - I > C$. Rejecting is never best: the call is worth more than zero.

@steps
1. NPV today $= V - I$.
2. $S_x = V \times (1 -$ share of first-year FCF$)$.
3. $PV(K) = I/(1+r_f)$.
4. $d_1$, $d_2$, $N(d_1)$, $N(d_2)$ and $C$.
5. Compare $V - I$ with $C$.

@example
Cost of entry €35 million, value €40 million, volatility 25%, 15% of the value from first-year cash flows, risk-free rate 4%.

@solution
1. NPV today $= 40 - 35 = €5$ million.
2. $S_x = 40 \times 0.85 = 34$.
3. $PV(K) = 35/1.04 = 33.6538$.
4. $d_1 = \frac{\ln(34/33.6538)}{0.25} + 0.125 = 0.0409 + 0.125 = 0.1659$, $d_2 = -0.0841$; $N(d_1) = 0.5659$, $N(d_2) = 0.4665$; $C = 34 \times 0.5659 - 33.6538 \times 0.4665 = 19.2404 - 15.6995 = €3.54$ million.
5. $5 > 3.54$: enter now. With a value of €36 million: NPV today 1, $S_x = 30.6$, $C = €1.90$ million $> 1$: postpone.

@answer
Enter the market now (€5 million against €3.54 million); with a value of €36 million, postpone to $t = 1$.

@pitfalls
- Using $V$ instead of $S_x$: waiting gives up the first-year cash flows.
- Using $K$ instead of $PV(K)$ in $d_1$.
- Rejecting when the NPV today is small or negative: the option to wait still has value.
- Taking a positive NPV today as enough to invest now.
`,

  'L5.abandon': ex`
@task
You own a business with fixed costs. Next year revenues rise or fall and then stay at that level forever. You can sell the business at any time for a fixed price $S$. You are asked what the business is worth today, possibly in each branch, and what the option to sell is worth.

@idea
The right to sell is an **abandonment option**, a put on the business. Once next year's revenue level is known you choose the better of

- running it forever: a perpetuity $\dfrac{R - C}{r}$ in today's money,
- selling then: $\dfrac{S}{1+r}$ today.

Today you can also sell at once for $S$:

$$\text{Value} = \max\Big(S,\ \sum_s p_s \max\big(\tfrac{CF_s}{r}, \tfrac{S}{1+r}\big)\Big)$$

The option is worth the value minus what running forever would give.

@steps
1. Cash flow in each branch: new revenue $-$ fixed costs.
2. Running on: $CF_s/r$; selling next year: $S/(1+r)$; take the larger per branch.
3. Expected value over the branches.
4. Compare with selling today, $S$.
5. Option value: step 4 minus $\sum p_s\,CF_s/r$.

@example
Revenues 950,000 rise by 10% or fall by 3% with equal probability; costs 900,000 a year; the business sells for 750,000 at any time; cost of capital 10%. Amounts in millions.

@solution
1. Rise: $1{,}045{,}000 - 900{,}000 = 145{,}000$; fall: $921{,}500 - 900{,}000 = 21{,}500$.
2. Rise: $0.145/0.1 = 1.45 > 0.75/1.1 = 0.6818$, keep. Fall: $0.0215/0.1 = 0.215 < 0.6818$, sell.
3. $0.5 \times 1.45 + 0.5 \times 0.6818 = 1.0659$.
4. $1.0659 > 0.75$: keep it for now.
5. Running forever: $0.5 \times 1.45 + 0.5 \times 0.215 = 0.8325$; option $= 1.0659 - 0.8325 = 0.2334$.

@answer
1.07 million. With +3% or −2%: $0.5 \times 0.785 + 0.5 \times 0.6818 = 0.7334 < 0.75$, so sell today: 0.75 million.

@pitfalls
- Forgetting the choice in each branch and valuing both as perpetuities.
- Forgetting to discount the sale next year.
- Not comparing with selling today.
- Mixing units: answers are in millions.
`,

  'L5.guarantee': ex`
@task
An acquirer pays you in its own shares and guarantees that you can sell them back at a fixed price $K$ in one year. You know the share price, the risk-free rate (annual compounding), the volatility and that there are no dividends. You are asked for the value of the offer, possibly per share for the guarantee.

@idea
The guarantee is a **European put** on each share with strike $K$ and one year to maturity. Price the call with Black-Scholes and get the put from put-call parity:

$$PV(K) = \frac{K}{1+r}, \quad C = S N(d_1) - PV(K) N(d_2), \quad P = C - S + PV(K)$$

$$\text{Offer} = n\,(S + P)$$

@steps
1. $PV(K) = K/(1+r)$.
2. $\sigma\sqrt{T}$, $d_1 = \ln(S/PV(K))/(\sigma\sqrt T) + \sigma\sqrt T/2$, $d_2 = d_1 - \sigma\sqrt T$.
3. $N(d_1)$, $N(d_2)$, call value.
4. Put $= C - S + PV(K)$.
5. Offer $= n \times (S + P)$.

@example
1 million shares at \$25, guaranteed buy-back at \$25 in one year, risk-free rate 6.18% (annual compounding), volatility 30%, no dividends.

@solution
1. $PV(K) = 25/1.0618 = 23.5449$.
2. $d_1 = \frac{\ln(25/23.5449)}{0.3} + 0.15 = 0.1999 + 0.15 = 0.3499$, $d_2 = 0.0499$.
3. $N(d_1) = 0.6368$, $N(d_2) = 0.5199$; $C = 25 \times 0.6368 - 23.5449 \times 0.5199 = 15.9197 - 12.2408 = 3.6788$.
4. $P = 3.6788 - 25 + 23.5449 = 2.2238$.
5. Offer $= 1 \times (25 + 2.2238) = 27.22$ (\$ million).

@answer
The offer is worth \$27.22 million: \$25 million in shares plus \$2.22 million for the guarantee.

@pitfalls
- Ignoring the guarantee because the strike equals today's price: an at-the-money put is still worth something.
- Discounting the strike continuously when the rate has annual compounding.
- Reporting the call instead of the put.
- Forgetting to multiply by the number of shares.
`,

  'L5.concept': ex`
@task
Concept questions on real options: true/false, find the false (or true) statement, or the best short answer.

@idea
- A real option is a right, not an obligation, to decide after new information arrives; its value is never negative.
- Investing today kills the option to wait: invest now only if the NPV today exceeds the value of waiting, not merely if the NPV is positive.
- The option to wait is a call (strike = investment cost) on the project's value without the cash flows lost while waiting.
- Higher volatility makes waiting more valuable; larger cash flows lost while waiting favour investing now.
- The option to abandon, and a guaranteed sale price, are puts.
- Paying in advance without a refund gives up the option to decide later.

@steps
1. Identify the option: wait (call), expand (call), abandon or guarantee (put).
2. Ask which way the claim moves its value: volatility, lost cash flows, time.
3. Watch for "always" and for "reject" when waiting is worth more.

@example
True or false? "A project with a positive NPV should always be undertaken immediately."

@solution
1. Investing now gives up the option to wait.
2. If that option is worth more than the NPV today, waiting is better.

@answer
False: invest now only if the NPV today exceeds the value of waiting.

@pitfalls
- Treating a positive NPV as enough to invest now.
- Calling the abandonment option a call.
- Thinking more uncertainty makes waiting less attractive.
`,
};

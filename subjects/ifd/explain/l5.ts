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
- With a perpetual option to invest (McDonald–Siegel), invest only once the project value reaches $\bar S = \frac{\beta}{\beta - 1}K > K$; higher volatility or interest rates raise the threshold, a higher payout yield lowers it.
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
  'L5.tablet': ex`
@task
A factory can be built today for a fixed cost and then sells one unit a year forever. The price moves once, next year, up or down, and then stays. You are asked for the NPV of investing today, the value of waiting a year and investing only if it pays, what to do, and what the flexibility is worth.

@idea
Investing today locks in the **expected** price; waiting lets the firm invest **only in the good state**. A perpetuity that starts one year after investing is worth $P/r$ at the investment date.

$$NPV_{now} = \frac{E[P]}{r} - I \qquad V_{wait} = \frac{q \,(P_u/r - I)}{1 + r}$$

(assuming the down price does not justify investing: $P_d/r < I$). The flexibility is worth the best choice minus the value of a now-or-never decision, $\max(NPV_{now}, 0)$.

@steps
1. $E[P] = qP_u + (1-q)P_d$; $NPV_{now} = E[P]/r - I$.
2. In one year: invest if $P/r > I$, i.e. only in the up state.
3. $V_{wait} = q(P_u/r - I)/(1 + r)$.
4. Take the larger; flexibility $= \max(NPV_{now}, V_{wait}) - \max(NPV_{now}, 0)$.

@example
Cost 1,600 €; current price 200 €, next year 300 € or 100 € with equal probability; discount rate 10%.

@solution
1. $E[P] = 200$; $NPV_{now} = 200/0.1 - 1{,}600 = 2{,}000 - 1{,}600 = 400$ €.
2. Up: $300/0.1 = 3{,}000 > 1{,}600$, invest; down: $100/0.1 = 1{,}000 < 1{,}600$, do not.
3. $V_{wait} = 0.5 \times (3{,}000 - 1{,}600)/1.1 = 700/1.1 = 636.36$ €.
4. Wait; flexibility $= 636.36 - 400 = 236.36$ €.

@answer
Wait one year: the opportunity is worth 636.36 € against an NPV today of 400 €.

@pitfalls
- Investing because the NPV today is positive.
- Counting the down state when waiting: the firm will not invest there.
- Forgetting to discount the value of waiting by one year.
- Starting the perpetuity at the investment date: the first unit is sold a year later.
`,

  'L5.perpetual': ex`
@task
A firm holds a perpetual right to invest $K$ in a project worth $S$, with volatility $\sigma$, a payout yield $\delta$ (the cash flow lost while waiting) and a risk-free rate $r$. You are asked for $\beta$, the investment threshold, the value of the right and whether to invest now.

@idea
The right to invest is a **perpetual American call** (McDonald and Siegel). It is exercised when the project value reaches a threshold $\bar S$:

$$\tfrac{1}{2}\sigma^2\beta(\beta - 1) + (r - \delta)\beta - r = 0, \quad \beta > 1$$

$$\bar S = \frac{\beta}{\beta - 1}K \qquad C = (\bar S - K)\left(\frac{S}{\bar S}\right)^{\beta} \text{ for } S < \bar S$$

Since $\frac{\beta}{\beta-1} > 1$, the threshold lies **above** the cost: the firm waits even when the NPV is positive. $(S/\bar S)^\beta$ acts as a discount factor for investing at the threshold. Above the threshold, invest now: $C = S - K$.

@steps
1. Write the quadratic as $a\beta^2 + b\beta - r = 0$ with $a = \sigma^2/2$, $b = r - \delta - \sigma^2/2$.
2. $\beta = \frac{-b + \sqrt{b^2 + 4ar}}{2a}$.
3. $\bar S = \frac{\beta}{\beta - 1}K$.
4. If $S < \bar S$: wait, $C = (\bar S - K)(S/\bar S)^\beta$; otherwise invest, $C = S - K$.

@example
$K = 100$, $S = 120$ (million €), $\sigma = 20\%$, $r = 5\%$, $\delta = 4\%$.

@solution
1. $a = 0.02$, $b = 0.05 - 0.04 - 0.02 = -0.01$.
2. $\beta = \frac{0.01 + \sqrt{0.0001 + 0.004}}{0.04} = \frac{0.01 + 0.06403}{0.04} = 1.8508$.
3. $\bar S = \frac{1.8508}{0.8508} \times 100 = 2.1754 \times 100 = 217.54$.
4. $120 < 217.54$: wait. $C = (217.54 - 100) \times (120/217.54)^{1.8508} = 117.54 \times 0.33254 = 39.09$ million €, more than the NPV of 20 today.

@answer
Wait; the right is worth 39.09 million €; invest once the project is worth 217.54 million €.

@pitfalls
- Investing as soon as $S > K$.
- Taking the negative root of the quadratic.
- Using $\frac{\beta - 1}{\beta}$ instead of $\frac{\beta}{\beta - 1}$.
- Getting the comparative statics backwards: higher $\sigma$ or $r$ raise $\bar S$, a higher $\delta$ lowers it.
`,

  'L5.abandonPut': ex`
@task
A firm can start a project and has the right to abandon it at a fixed date for a liquidation value. You know the project value, its volatility and a continuously compounded risk-free rate. You are asked for $d_1$, the value of the option to abandon, the NPV with and without it, and whether to start.

@idea
Abandoning means giving up the project, worth $V$, for the liquidation value $L$: a **European put** on the project with strike $L$.

$$d_1 = \frac{\ln(V/L) + (r + \sigma^2/2)T}{\sigma\sqrt T}, \quad d_2 = d_1 - \sigma\sqrt T, \quad P = L e^{-rT} N(-d_2) - V N(-d_1)$$

The option adds to the static NPV: $NPV = V - I + P$. It has value even when $V = L$.

@steps
1. $T$ in years (months/12); $\sigma\sqrt T$.
2. $d_1$, $d_2$, $N(-d_1)$, $N(-d_2)$.
3. $P = L e^{-rT}N(-d_2) - V N(-d_1)$.
4. NPV without the option $= V - I$; with it $= V - I + P$.

@example
$V = L = 60$ (million €), abandonment possible in 8 months, $\sigma = 35.23\%$, $r = 1.5\%$; starting the project costs 64.

@solution
1. $T = 0.6667$, $\sigma\sqrt T = 0.3523 \times 0.8165 = 0.28765$.
2. $d_1 = \frac{0 + (0.015 + 0.06206) \times 0.6667}{0.28765} = 0.1786$, $d_2 = -0.1091$; $N(-d_1) = 0.4291$, $N(-d_2) = 0.5434$.
3. $P = 60 e^{-0.01} \times 0.5434 - 60 \times 0.4291 = 32.28 - 25.75 = 6.53$.
4. Without the option $60 - 64 = -4$; with it $-4 + 6.53 = 2.53 > 0$: start the project.

@answer
The option to abandon is worth 6.53 million €; it turns the NPV from −4 to +2.53.

@pitfalls
- Valuing a call instead of a put.
- Using N(d₁) and N(d₂) in the put formula instead of N(−d₁) and N(−d₂).
- Entering T in months.
- Concluding that the option is worthless because $V = L$.
`,

  'L5.dealer': ex`
@task
You may open a business either now or in exactly one year at the same cost. The free cash flows grow forever, the cost of capital and the risk-free rate are continuously compounded, and you know the volatility. You are asked for the value and NPV of opening today, the underlying for the option to wait, the value of that option and what to do.

@idea
- Opened today, the business is a growing perpetuity, $V = FCF_1/(r - g)$, and $NPV = V - K$.
- Waiting gives up the first year's free cash flow, which works like a dividend. The underlying of the call is $S_x = V - FCF_1 e^{-r}$.
- The option to open in one year is a European call with strike $K$, valued with Black-Scholes at the continuously compounded risk-free rate:

$$C = S_x N(d_1) - K e^{-r_f T} N(d_2), \quad d_1 = \frac{\ln(S_x/K) + (r_f + \sigma^2/2)T}{\sigma\sqrt T}$$

Open now only if $V - K > C$.

@steps
1. $V = FCF_1/(r - g)$; $NPV = V - K$.
2. $S_x = V - FCF_1 e^{-r}$ (discounted at the cost of capital).
3. $d_1$, $d_2$, $N(d_1)$, $N(d_2)$, $K e^{-r_f}$.
4. $C$; compare with the NPV.

@example
Opening costs 5,000,000 €; first-year FCF 600,000 € growing at 2%; volatility 40%; cost of capital 12% and risk-free rate 5%, both continuously compounded.

@solution
1. $V = 600{,}000/(0.12 - 0.02) = 6{,}000{,}000$ €; NPV $= 1{,}000{,}000$ €.
2. $S_x = 6{,}000{,}000 - 600{,}000 e^{-0.12} = 6{,}000{,}000 - 532{,}152 = 5{,}467{,}848$ €.
3. $d_1 = \frac{\ln(5{,}467{,}848/5{,}000{,}000) + 0.13}{0.4} = 0.5486$, $d_2 = 0.1486$; $N(d_1) = 0.7084$, $N(d_2) = 0.5591$; $K e^{-0.05} = 4{,}756{,}147$ €.
4. $C = 5{,}467{,}848 \times 0.7084 - 4{,}756{,}147 \times 0.5591 = 1{,}214{,}208$ € $> 1{,}000{,}000$ €: wait. With a volatility of 25%, $C = 940{,}937$ € and opening today is better.

@answer
Wait one year: the option is worth 1,214,208 € against an NPV today of 1,000,000 €.

@pitfalls
- Using $V$ instead of $S_x$ as the underlying.
- Discounting the lost cash flow at the risk-free rate; it carries the project's risk.
- Using annual compounding when the rates are continuous.
- Opening now just because the NPV is positive.
`,
};

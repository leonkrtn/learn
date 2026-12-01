import { ex, type ExplainMap } from '@/lib/explain';

export const L2: ExplainMap = {
  'L2.strategy': ex`
@task
A position built from European calls and puts (spread, straddle, strangle, butterfly or their inverted forms) with given premiums. You are asked for the initial cash flow, its value at maturity, the net payoff at given share prices, the break-even price(s), the largest and worst net payoff, and what the position bets on.

@idea
Treat each leg separately and add up:

- Payoff of a long call $\max(S_T - X, 0)$, of a long put $\max(X - S_T, 0)$; a short leg has the opposite sign.
- Initial cash flow: $-$premium for every option bought, $+$premium for every option sold.
- **Net payoff** $=$ payoff at maturity $+$ initial cash flow carried forward, $CF_0 \, e^{rT}$.

The net payoff is piecewise linear with kinks at the strikes, so break-evens and extremes are found at or between the strikes.

@steps
1. $CF_0 = -\sum(\text{bought premiums}) + \sum(\text{sold premiums})$; at maturity $CF_0 e^{rT}$.
2. For a given $S_T$: add the leg payoffs, then add $CF_0 e^{rT}$.
3. Break-even: solve net payoff $= 0$ on the linear piece where the sign changes.
4. Largest/worst payoff: check the flat pieces (below the lowest and above the highest strike, and at the strikes).
5. Name the view: bull/bear spread (moderate rise/fall), straddle/strangle (big move), inverted ones and butterflies (stability).

@example
Share €50. Buy a call with strike €45 (€6.00) and sell a call with strike €55 (€2.00), 3 months, $r = 4\%$.

@solution
1. $CF_0 = -6.00 + 2.00 = -4.00$; at maturity $-4.00 e^{0.01} = -4.0402$.
2. At $S_T = 40$: payoff 0, net $-4.04$. At $S_T = 52$: payoff 7, net $2.96$.
3. Break-even: $S_T - 45 - 4.0402 = 0 \Rightarrow S_T = 49.04$.
4. Above 55 the payoff is capped at 10: best net $5.96$; worst $-4.04$.
5. A bull spread with calls: a bet on a moderate rise.

@answer
Initial cash flow −€4.00; break-even €49.04; net payoff between −€4.04 and €5.96.

@pitfalls
- Forgetting to carry the premium forward with $e^{rT}$.
- Signs: buying an option is an outflow; a short call loses when the share rises.
- Giving only one break-even for a straddle, strangle or butterfly (they have two).
`,

  'L2.butterfly': ex`
@task
Calls and puts with three strikes are quoted with bid and ask. You are asked what a butterfly costs with calls and with puts, which is cheaper, and the net payoff of the cheaper one below the lowest strike and at the middle strike.

@idea
A butterfly buys one option at $X_1$ and one at $X_3$ and sells two at the middle strike $X_2$. You **buy at the ask and sell at the bid**:

$$\text{cost} = \text{ask}(X_1) + \text{ask}(X_3) - 2\,\text{bid}(X_2)$$

Calls and puts give the same payoff (zero outside the outer strikes, a peak of $X_2 - X_1$ at the middle), so choose the cheaper one. Net payoff $=$ payoff $-$ cost $\times e^{rT}$.

@steps
1. Cost with calls and with puts from the formula.
2. Pick the cheaper.
3. Below $X_1$ (and above $X_3$): net payoff $= -\text{cost} \cdot e^{rT}$.
4. At $X_2$: net payoff $= (X_2 - X_1) - \text{cost} \cdot e^{rT}$.

@example
Strikes 45/50/55, 3 months, $r = 4\%$. Calls bid/ask: 6.10/6.30, 3.00/3.10, 1.20/1.30. Puts: 0.60/0.70, 2.40/2.50, 5.60/5.80.

@solution
1. Calls: $6.30 + 1.30 - 2 \times 3.00 = 1.60$; puts: $0.70 + 5.80 - 2 \times 2.40 = 1.70$.
2. Calls are cheaper.
3. Below 45: $-1.60e^{0.01} = -1.62$.
4. At 50: $5 - 1.62 = 3.38$.

@answer
The call butterfly costs €1.60 (puts €1.70); net payoff −€1.62 outside the wings and €3.38 at the middle strike.

@pitfalls
- Using mid prices or selling at the ask.
- Selling only one middle option.
- Forgetting to compound the cost to maturity.
`,

  'L2.portfolio': ex`
@task
A trader holds several long and short calls and puts. You are asked for the portfolio's current value, its payoff at maturity for several share prices, and how much the payoff changes per €1 above the highest strike.

@idea
Value and payoff are both additive over the legs, with long legs counted positive and short legs negative:

- Value today $= \sum q_i \times \text{premium}_i$.
- Payoff $= \sum q_i \times$ (option payoff at $S_T$).

Above the highest strike all calls are in the money and all puts are worthless, so the slope is (number of long calls) $-$ (number of short calls).

@steps
1. Value $= \sum$ (quantity × premium), short positions negative.
2. For each $S_T$: compute every leg's payoff, multiply by its quantity, add.
3. Slope above the highest strike $=$ net number of calls.

@example
2 long calls with strike €40 (€5.00), 3 short calls with strike €50 (€1.50), 1 long put with strike €50 (€6.20). Share €45.

@solution
1. Value $= 2 \times 5.00 - 3 \times 1.50 + 6.20 = €11.70$.
2. $S_T = 30$: calls 0, put 20 → 20. $S_T = 45$: $2 \times 5 + 0 + 5 = 15$. $S_T = 60$: $2 \times 20 - 3 \times 10 + 0 = 10$.
3. Slope above 50: $2 - 3 = -1$.

@answer
Value €11.70; payoffs 20, 15 and 10; the payoff falls by €1 for each €1 above €50.

@pitfalls
- Treating short options as positive value.
- Forgetting the put pays nothing above its strike.
- Counting the put in the slope above the highest strike.
`,

  'L2.identify': ex`
@task
A list of legs (buy or sell calls and puts with given strikes). You pick the name of the strategy.

@idea
Recognise the pattern by the option type, the direction and the strikes:

| Position | Name | View |
|---|---|---|
| Buy call low, sell call high | Bull spread (calls) | Moderate rise |
| Buy put low, sell put high | Bull spread (puts) | Moderate rise |
| Sell call low, buy call high | Bear spread (calls) | Moderate fall |
| Sell put low, buy put high | Bear spread (puts) | Moderate fall |
| Buy call + buy put, same strike | Straddle | Big move |
| Sell call + sell put, same strike | Inverted straddle | Stability, unlimited risk |
| Buy put low + buy call high | Strangle | Big move, cheaper |
| Sell put low + sell call high | Inverted strangle | Stability |
| Buy 1 low, sell 2 middle, buy 1 high | Butterfly | Stability, limited risk |

@steps
1. Same option type for all legs → spread or butterfly; calls and puts mixed → straddle or strangle.
2. Three strikes with 1/−2/1 → butterfly.
3. Two strikes: who buys the lower strike? Buying the lower = bull, selling the lower = bear.
4. Call and put: same strike → straddle, different → strangle; selling both → inverted.

@example
Buy 1 put with strike €45 and buy 1 call with strike €55.

@solution
1. A put and a call → straddle or strangle.
2. Different strikes → strangle.
3. Both bought → not inverted.

@answer
A strangle: a bet on high volatility, cheaper than a straddle.

@pitfalls
- Calling a put spread "bear" just because it uses puts; bull or bear depends on which strike is bought.
- Mixing up straddle (same strike) and strangle (different strikes).
`,

  'L2.diagram': ex`
@task
A net payoff diagram of an option position with letters on the axes. Either you say which letter marks the strike, the break-even, the cost (premium carried to maturity) or the largest gain or loss, and which position it is, or you are given the legs and premiums and compute the value behind each letter.

@idea
The net payoff at maturity is the payoff plus the initial cash flow carried forward, $CF_0 e^{rT}$. Plotted against the share price at maturity $S_T$ (the horizontal axis; today's $S_0$ only enters through the premiums), it is a broken line:

- It **bends only at strikes**: there an option starts or stops paying.
- Where every option expires worthless the payoff is 0, so the line sits at the **premium carried to maturity**: below the axis if you paid, above it if you received.
- A **break-even** is where the line crosses the horizontal axis.
- Flat parts and peaks give the **largest gain or loss**; a part that keeps sloping means the gain or loss is unlimited.

| Position | Flat part | Break-even |
|---|---|---|
| Long call | $-c \, e^{rT}$ below $X$ | $X + c \, e^{rT}$ |
| Short call | $+c \, e^{rT}$ below $X$ | $X + c \, e^{rT}$ |
| Long put | $-p \, e^{rT}$ above $X$ | $X - p \, e^{rT}$ |
| Short put | $+p \, e^{rT}$ above $X$ | $X - p \, e^{rT}$ |

@steps
1. Read the axes: horizontal $S_T$, vertical net payoff.
2. Points under a bend of the line are strikes; points where the line crosses the horizontal axis are break-evens.
3. Points on the vertical axis mark heights: the flat part where all options expire worthless is the premium carried to maturity; the top and bottom levels are the largest gain and loss.
4. Name the shape (rising to the right: long call, bull spread; V: straddle; flat bottom between two bends: strangle; peak in the middle: butterfly …).
5. With numbers: $CF_0 e^{rT}$ for the flat part, then solve for the zero crossing on the sloped piece.

@example
Long call with strike €50 and premium €3.00, 3 months, $r = 4\%$. The diagram marks A under the bend, B where the line crosses the horizontal axis and C on the vertical axis at the height of the flat part.

@solution
1. A sits under the only bend, so A is the strike: €50.
2. C is the flat part where the call expires worthless: $-3.00 \times e^{0.04 \times 0.25} = -3.00 \times 1.0101 = -3.03$, the cost carried to maturity.
3. B is the break-even: $S_T - 50 - 3.03 = 0 \Rightarrow S_T = 53.03$.
4. Flat on the left, rising without limit on the right: a long call.

@answer
A = strike €50, B = break-even €53.03, C = cost carried to maturity −€3.03.

@pitfalls
- Taking a point on the horizontal axis for a cost: costs and gains are heights, read on the vertical axis.
- Using the premium paid today as the flat part; the diagram carries it to maturity with $e^{rT}$.
- Looking for today's share price in the diagram: the horizontal axis is the price at maturity.
- Bull and bear spreads look the same with calls or puts; only the premiums tell them apart.
`,

  'L2.points': ex`
@task
The key points of a net payoff diagram without the plot. Either a position with premiums is given and you find the height of the flat part, where the line meets the vertical axis, its slope, the break-evens and the extremes; or a single option's diagram is described (flat part, kink, crossing) and you work back to the strike and the premium.

@idea
The net payoff is a straight line between strikes:

- Height where all options expire worthless: $CF_0 e^{rT}$.
- At $S_T = 0$: put payoffs $X$ per long put, calls pay nothing, plus $CF_0 e^{rT}$.
- Slope above the highest strike: $+1$ per long call, $-1$ per short call. Below the lowest strike: $-1$ per long put, $+1$ per short put.
- For a single option the gap between break-even and strike is the premium carried to maturity, $|BE - X| = c \, e^{rT}$ (or $p \, e^{rT}$).

@steps
1. $CF_0 = -$premiums bought $+$ premiums sold; carried: $CF_0 e^{rT}$.
2. Heights: add the leg payoffs at that share price to $CF_0 e^{rT}$.
3. Slopes: count the options in the money on that side.
4. Break-even: set the line on the piece with the sign change to zero.
5. Backwards for one option: premium at maturity $= |BE - X|$, strike $= BE \mp$ that amount, premium today $=$ amount $\times e^{-rT}$.

@example
The net payoff diagram of a long put is flat at −€3.05 for share prices above the strike and crosses the horizontal axis at €46.95. The put matures in 6 months; $r = 5\%$.

@solution
1. Above the strike the put expires worthless, so the flat part is the premium carried to maturity: $p \, e^{rT} = 3.05$.
2. A put's line reaches zero below the strike: $BE = X - 3.05$, so $X = 46.95 + 3.05 = 50.00$.
3. Premium today: $3.05 \times e^{-0.05 \times 0.5} = 3.05 \times 0.9753 = 2.97$.
4. At $S_T = 40$: $\max(50 - 40, 0) - 3.05 = 6.95$.

@answer
Strike €50.00, premium today €2.97; net payoff €6.95 at a share price of €40.

@pitfalls
- Mixing the premium today with the premium carried to maturity (the gap in the diagram).
- Wrong side: a call's flat part is below the strike, a put's above it.
- Forgetting that a short option's flat part is positive (premium received) and its loss is on the sloped side.
- Slope sign for puts: a long put loses value as $S_T$ rises, slope $-1$.
`,

  'L2.concept': ex`
@task
Concept questions on option trading strategies: true/false, find the false (or true) statement, or the best short answer.

@idea
- Bull spread with calls: buy low strike, sell high → **outflow** at the start. Bull spread with puts: buy low, sell high → **inflow**.
- Bear spread with calls: sell low, buy high → inflow. Bear spread with puts: buy the **higher** put, sell the lower.
- Straddle/strangle bet on **big moves**; the strangle is cheaper. Inverted versions bet on stability with **unlimited** risk and start with an inflow.
- Butterfly: 1 / −2 / 1 at three strikes, bet on stability with **limited** risk; a reverse butterfly bets on a big move.
- Payoff diagrams with the premium use its **future value**. Scaling the position does not move the strikes.

@steps
1. Identify the strategy and write down its legs.
2. Determine the sign of the initial cash flow (expensive option bought → outflow).
3. Check the claimed view and risk.
4. Pick the odd one out among four options.

@example
True or false? "A straddle profits when the share price stays close to the strike."

@solution
1. A straddle buys a call and a put with the same strike.
2. At the strike both expire worthless and the premiums are lost.
3. It profits only if the share moves far in either direction.

@answer
False. A straddle bets on a big move; staying near the strike is its worst case.

@pitfalls
- "A bull spread with calls starts with an inflow": false.
- "A butterfly has unlimited losses": false.
- "An inverted strangle starts with an outflow": false.
- "n butterflies change the peak strike": false.
`,

  'PS2.ex2c': ex`
@task
A butterfly spread with calls set up from bid-ask quotes. You value it before maturity — one and two months before — with Black-Scholes, including the initial cost carried forward, and describe how the curve changes.

@idea
Before maturity each call is worth its Black-Scholes value with the time left τ. The position (net of what it cost) is

$$V = c(X_1) - 2c(X_2) + c(X_3) - \text{cost}\cdot e^{r(T-\tau)}$$

With much time left the three calls largely offset each other and the curve is flat; as maturity approaches it sharpens towards the tent-shaped payoff with its peak at $X_2$.

@steps
1. Cost: asks of $X_1$ and $X_3$ minus twice the bid of $X_2$.
2. For each date and share price: $d_1$, $d_2$ and $c$ for the three strikes, with τ = time left.
3. Combine $c_1 - 2c_2 + c_3$ and subtract the cost grown at $r$ for the time elapsed.

@example
$S = 50$, strikes 45, 50, 55, asks 6.40 and 1.10, bid 2.90 at 50; 3 months, $r = 5\%$, $\sigma = 30\%$. Value at $S = 50$ one and two months before maturity.

@solution
1. Cost $6.40 + 1.10 - 2 \times 2.90 = 1.70$.
2. One month before: $c(45) = 5.3881$, $c(50) = 1.8293$, $c(55) = 0.3412$; combination 2.0707; cost carried $1.70e^{0.05 \times 2/12} = 1.7142$; value 0.3564.
3. Two months before: $c(45) = 5.9243$, $c(50) = 2.6444$, $c(55) = 0.8973$; combination 1.5328; cost carried 1.7071; value −0.1744.

@answer
€0.36 one month and −€0.17 two months before maturity: the curve rises towards the payoff peak as maturity approaches.

@pitfalls
- Using the maturity payoff instead of option values before maturity.
- Carrying the cost forward over the full life instead of the time elapsed.
- Forgetting the factor 2 on the middle strike.
`,

  'PS2.ex5ab': ex`
@task
A fund holds long index calls (strike above the index) and long index puts (strike below). You give the current intrinsic value, the payoff for several index levels at maturity and the type of bet.

@idea
Intrinsic value $= n_c\max(S - X_c, 0) + n_p\max(X_p - S, 0)$; with the index between the strikes it is zero. The payoff is zero between the strikes and rises with slope $n_c$ above $X_c$ and $n_p$ below $X_p$: a **long strangle**, a bet on volatility. If $n_c > n_p$ the fund gains more from a rise than from a fall of the same size.

@steps
1. Intrinsic value at today's index.
2. Payoff at each index level: only one leg pays outside the strikes.
3. Compare $n_c$ and $n_p$ for the tilt.

@example
1,000 calls with $X = 3{,}800$, 500 puts with $X = 3{,}600$, index 3,700. Payoff at 3,400, 3,700 and 4,000.

@solution
1. $1{,}000 \times 0 + 500 \times 0 = 0$.
2. At 3,400: $500 \times 200 = 100{,}000$; at 3,700: 0; at 4,000: $1{,}000 \times 200 = 200{,}000$.
3. $n_c > n_p$: tilted towards a rise.

@answer
Intrinsic value 0; payoffs 100,000, 0 and 200,000 index points; a long strangle tilted towards a rise.

@pitfalls
- Calling a zero intrinsic value a zero option value (the options still have time value).
- Mixing up which leg pays above and below the strikes.
- Calling it a straddle (that needs the same strike).
`,
};

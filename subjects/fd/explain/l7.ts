import { ex, type ExplainMap } from '@/lib/explain';

export const L7: ExplainMap = {
  'L7.greeks': ex`
@task
A share without dividends, its volatility, the risk-free rate, and a European call or put. You are asked for the option's value, delta, gamma and theta per day, and sometimes the delta of the opposite option.

@idea
The Greeks are the sensitivities of the Black-Scholes value:

$$\Delta_c = N(d_1), \qquad \Delta_p = N(d_1) - 1, \qquad \Gamma = \frac{N'(d_1)}{S\sigma\sqrt T}$$
$$\Theta_c = -\frac{SN'(d_1)\sigma}{2\sqrt T} - rXe^{-rT}N(d_2), \qquad \Theta_p = -\frac{SN'(d_1)\sigma}{2\sqrt T} + rXe^{-rT}N(-d_2)$$

with $N'(x) = e^{-x^2/2}/\sqrt{2\pi}$. Theta is per year; divide by 365 for a day. Calls and puts with the same strike and maturity share the same gamma, and $\Delta_c - \Delta_p = 1$ (from put-call parity).

@steps
1. $d_1$, $d_2$, $N(d_1)$, $N(d_2)$ as for the Black-Scholes price.
2. Density $N'(d_1)$.
3. Delta: $N(d_1)$ for a call, $N(d_1) - 1$ for a put.
4. Gamma: $N'(d_1)/(S\sigma\sqrt T)$.
5. Theta: time-decay term $SN'(d_1)\sigma/(2\sqrt T)$, then the interest term; divide by 365.

@example
Put: share €50, strike €52, $\sigma = 30\%$, $r = 4\%$, 6 months.

@solution
1. $d_1 = 0.0155$, $d_2 = -0.1967$, $N(d_1) = 0.5062$, $N(d_2) = 0.4220$; $p = €4.77$.
2. $N'(0.0155) = 0.3989$.
3. $\Delta_p = 0.5062 - 1 = -0.4938$.
4. $\Gamma = 0.3989/(50 \times 0.3 \times 0.7071) = 0.0376$.
5. Decay term $50 \times 0.3989 \times 0.3/(2 \times 0.7071) = 4.2309$; interest term $0.04 \times 50.97 \times 0.578 = 1.1783$; $\Theta_p = -4.2309 + 1.1783 = -3.0526$ a year, $-0.0084$ a day.

@answer
Put €4.77, delta −0.4938, gamma 0.0376, theta −0.0084 per day; the call with the same strike has delta 0.5062.

@pitfalls
- Using $N(d_1)$ as the put delta, or $-N(d_1)$.
- Forgetting to divide theta by 365 when a daily value is asked.
- Giving the put a different gamma from the call.
- Using $\sigma$ instead of $\sigma\sqrt T$ in the gamma denominator.
`,

  'L7.portfolio': ex`
@task
A table of options with positions (long or short), prices and Greeks per option. You are asked for the portfolio's value, delta, gamma and theta, and for the trade in shares that makes it delta-neutral.

@idea
Value and Greeks are linear in the positions: each is the position-weighted sum $\sum_i n_i x_i$, with $n_i > 0$ for long and $n_i < 0$ for short positions. A share has delta 1 and gamma 0, so holding $-\Delta_P$ shares sets the delta to zero and leaves gamma unchanged.

@steps
1. Give each position a sign.
2. Value $= \sum n_i V_i$; delta $= \sum n_i \Delta_i$; gamma and theta the same way.
3. Shares to buy $= -\Delta_P$ (negative = sell).

@example
200 long calls (price 4.26, Δ 0.95, Γ 0.034, Θ −0.0037), 124 short calls (0.73, 0.54, 0.23, −0.0127), 90 short puts (0.066, −0.05, 0.034, −0.0015).

@solution
1. Positions $+200$, $-124$, $-90$.
2. Value $= 200 \times 4.26 - 124 \times 0.73 - 90 \times 0.066 =$ €755.54.
3. $\Delta = 200 \times 0.95 - 124 \times 0.54 - 90 \times (-0.05) = 127.54$.
4. $\Gamma = 200 \times 0.034 - 124 \times 0.23 - 90 \times 0.034 = -24.78$.
5. $\Theta = -0.74 + 1.5748 + 0.135 = 0.97$ a day.
6. Sell 127.54 shares.

@answer
Value €755.54, delta 127.54, gamma −24.78, theta 0.97 per day; sell 127.54 shares.

@pitfalls
- Forgetting the minus sign of short positions — a short put has positive delta.
- Thinking the share trade also neutralises gamma.
- Mixing daily and annual theta in one sum.
`,

  'L7.taylor': ex`
@task
A book with known delta, gamma and theta, and a move of the share over one day. You are asked for the approximate change in value with and without a delta hedge, the hedge itself, and the break-even move.

@idea
A second-order Taylor expansion of the value in $S$ and $t$:

$$\Delta V \approx \Delta\cdot\Delta S + \tfrac{1}{2}\Gamma\cdot\Delta S^2 + \Theta\cdot\Delta t$$

with $\Delta t = 1$ day when $\Theta$ is per day. A delta hedge removes the first term, leaving $\tfrac12\Gamma\Delta S^2 + \Theta$: positive gamma gains from moves in either direction, and pays for it with negative theta. The hedged book breaks even when $|\Delta S| = \sqrt{-2\Theta/\Gamma}$.

@steps
1. Delta term $\Delta \cdot \Delta S$.
2. Gamma term $\tfrac12\Gamma\Delta S^2$ (always the sign of $\Gamma$).
3. Unhedged change: sum of the delta term, the gamma term and theta.
4. Hedge: $-\Delta$ shares; hedged change: gamma term + theta.
5. Break-even: $\sqrt{-2\Theta/\Gamma}$.

@example
Delta 150, gamma −40, theta +12 per day; the share falls by €1.50.

@solution
1. $150 \times (-1.5) = -225$.
2. $0.5 \times (-40) \times 2.25 = -45$.
3. $-225 - 45 + 12 = -258$.
4. Sell 150 shares; hedged: $-45 + 12 = -33$.
5. $\sqrt{2 \times 12/40} = 0.77$.

@answer
Unhedged −€258, delta-hedged −€33 (sell 150 shares); the hedged book breaks even for moves of €0.77.

@pitfalls
- Squaring the move but dropping the ½.
- Expecting a delta-neutral book to have no risk: gamma and theta remain.
- Using annual theta for a one-day change.
`,

  'L7.gammaHedge': ex`
@task
A portfolio's delta, gamma and theta, and a traded option with its Greeks. You make the portfolio gamma-neutral with the option and delta-neutral with shares, then state the remaining theta.

@idea
Shares change delta but not gamma, so gamma comes first. Add $w$ options so that $\Gamma_P + w\Gamma_O = 0$:

$$w = -\frac{\Gamma_P}{\Gamma_O}$$

This changes the delta to $\Delta_P + w\Delta_O$; then hold $-(\Delta_P + w\Delta_O)$ shares. With $\Delta = \Gamma = 0$ the one-day change is just the theta of the hedged book, $\Theta_P + w\Theta_O$.

@steps
1. $w = -\Gamma_P/\Gamma_O$ (negative = sell options).
2. New delta $\Delta_P + w\Delta_O$.
3. Shares $= -(\Delta_P + w\Delta_O)$.
4. Theta $\Theta_P + w\Theta_O$ = approximate change over a day.

@example
$\Delta_P = 300$, $\Gamma_P = -60$, $\Theta_P = 20$ a day. A call has $\Delta = 0.5$, $\Gamma = 0.05$, $\Theta = -0.02$ a day.

@solution
1. $w = 60/0.05 = 1{,}200$ calls (buy).
2. New delta $300 + 1{,}200 \times 0.5 = 900$.
3. Sell 900 shares.
4. Theta $20 + 1{,}200 \times (-0.02) = -4$ a day.

@answer
Buy 1,200 calls and sell 900 shares; the hedged book loses about €4 a day, whatever the share does.

@pitfalls
- Hedging delta first with shares and forgetting that the options then change it again.
- Using $\Delta_P/\Delta_O$ instead of $\Gamma_P/\Gamma_O$.
- Forgetting that the new options also carry theta.
`,

  'L7.rebalance': ex`
@task
A bank has written options and delta-hedges them with shares, rebalancing at given dates along a given path of the share price. You are asked for the holdings and trades (table B), the risk-free account and the value of the hedged and unhedged positions at maturity.

@idea
At each rebalancing date hold $-\Delta_{position}$ shares (written calls: positive; written puts: negative). Every trade is paid from (or into) a risk-free account that started with the premium received and earns $e^{r\Delta t}$ per period. At maturity:

- **unhedged** = option payoffs + premium grown at $r$;
- **hedged** = option payoffs + shares held × price + risk-free account.

Both are zero today. With continuous rebalancing the hedged result would be (almost) zero; with discrete rebalancing a short-gamma position loses when the share moves a lot between dates.

@steps
1. Date 0: premium $-\sum n_iV_i$ into the account; shares $h_0 = -\sum n_i\Delta_i$; account $= \text{premium} - h_0S_0$.
2. Each later date: interest = account × $(e^{r\Delta t} - 1)$; new holding; trade = new − old; account = old + interest − trade × price.
3. Maturity: interest; options pay off; hedged = payoffs + $h \cdot S_T$ + account; unhedged = payoffs + premium × $e^{rT}$.

@example
Written: 10 calls on 100 shares, $X = 50$, monthly, $r = 4\%$. Month 0: $S = 50$, call 2.603, delta 0.546. Month 1: $S = 53$, call 3.79, delta 0.775. Month 2: $S = 49$.

@solution
1. Premium €2,603 in; buy 546 shares for €27,300; account −€24,697.
2. Month 1: interest $-24{,}697 \times 0.003339 = -82.46$; hold 775, buy 229 for €12,137; account −€36,916.46.
3. Month 2: interest −€123.26, account −€37,039.72; calls expire worthless.
4. Hedged: $0 + 775 \times 49 - 37{,}039.72 =$ €935.28. Unhedged: $0 + 2{,}603 \times 1.003339^2 =$ €2,620.41.

@answer
Hedged +€935.28, unhedged +€2,620.41 (the share ended below the strike, so the unhedged writer kept the premium).

@pitfalls
- Forgetting the interest on the account between dates.
- Taking the sign of the hedge wrong for written puts (they need short shares).
- Rebalancing at maturity instead of letting the options pay off.
`,

  'L7.exposure': ex`
@task
A portfolio of options that is delta-hedged with shares (or futures). You are asked for the hedge, the gamma that remains, the shape of the 24-hour profit and loss as a function of the move in the share, and its size for one move.

@idea
After the delta hedge, $\Delta V \approx \tfrac12\Gamma\Delta S^2 + \Theta$: a parabola in $\Delta S$.

- $\Gamma > 0$ (net long options, especially at the money): **U-shaped**, gains from big moves either way, a small loss (theta) if nothing happens.
- $\Gamma < 0$ (net short options): **∩-shaped**, losses on big moves, a small gain if nothing happens.

Shares and futures have no gamma, so they only shift the hedge, not the shape. At-the-money options have the largest gamma; deep in- or out-of-the-money options very little.

@steps
1. Hedge: $-\sum q_i\Delta_i$ shares or futures.
2. Gamma: $\sum q_i\Gamma_i$; its sign decides the shape.
3. Theta: $\sum q_i\Theta_i$.
4. Change for a move: $\tfrac12\Gamma\Delta S^2 + \Theta$.

@example
Long 100 at-the-money puts ($S = X = 50$, 3 months, $\sigma = 30\%$, $r = 4\%$): $\Delta = -0.4437$, $\Gamma = 0.0527$, $\Theta = -0.0135$ a day. The share moves by €2.

@solution
1. Buy $100 \times 0.4437 = 44.37$ shares.
2. $\Gamma = 5.27 > 0$: U-shaped.
3. $\Theta = -1.35$ a day.
4. $0.5 \times 5.27 \times 4 - 1.35 = 9.19$.

@answer
Buy 44.37 shares; convex profile; a €2 move earns about €9.19, no move costs €1.35.

@pitfalls
- Thinking a delta-hedged position has no exposure.
- Giving shares or futures a gamma.
- Judging the shape by the deltas instead of the gammas.
`,

  'L7.concept': ex`
@task
Concept questions on the Greeks and hedging: true/false, find the false (or true) statement, or the best short answer.

@idea
- $\Delta_c = N(d_1)$, $\Delta_p = N(d_1) - 1$; same gamma for calls and puts.
- $\Delta V \approx \Delta\,\Delta S + \tfrac12\Gamma\Delta S^2 + \Theta\,\Delta t$.
- Shares, forwards and futures have delta 1 and gamma 0: gamma can only be hedged with options.
- Long options: $\Gamma > 0$, $\Theta < 0$; short options the reverse.
- Delta changes with $S$ and time, so a delta hedge must be rebalanced; discrete rebalancing leaves gamma risk.
- Long call + short put (same strike) = synthetic forward: delta 1, gamma 0.

@steps
1. Identify the Greek or the hedge in the statement.
2. Check the sign (long/short, call/put).
3. Check whether shares can do what is claimed (they cannot change gamma).
4. Pick the odd one out.

@example
True or false? "Buying shares makes a portfolio gamma-neutral."

@solution
1. A share's value is linear in $S$, so its gamma is zero.
2. Adding shares changes delta only.

@answer
False. Only options can change the gamma of a portfolio.

@pitfalls
- "A delta-neutral portfolio cannot lose money": false, gamma and theta remain.
- "The put gamma is minus the call gamma": false, they are equal.
- "Long options have positive theta": false, usually negative.
`,

  'PS7.ex1a': ex`
@task
A table of call and put prices and Greeks with blanks. You fill them in from the relations between a call and a put with the same strike and maturity.

@idea
Put-call parity $c - p = S - Xe^{-rT}$ holds at every $S$ and $t$, so it can be differentiated:

- in $S$: $\Delta_c - \Delta_p = 1$;
- again in $S$: $\Gamma_c = \Gamma_p$;
- in time: $\Theta_c - \Theta_p = -rXe^{-rT}$ a year, i.e. $-rXe^{-rT}/365$ a day.

@steps
1. Missing price: $c = p + S - Xe^{-rT}$ (or $p = c - S + Xe^{-rT}$).
2. Missing delta: $\Delta_c = \Delta_p + 1$.
3. Missing gamma: copy from the other option.
4. Missing theta: $\Theta_c = \Theta_p - rXe^{-rT}/365$.

@example
$S = 20$, $r = 5\%$. Put $X = 20$, 1 month: price 0.65, delta −0.46; call $X = 20$, 1 month: gamma 0.23. Put $X = 16$, 3 months: theta −0.0015 a day; call $X = 16$, 3 months: gamma 0.034.

@solution
1. $c = 0.65 + 20 - 20e^{-0.05/12} = 0.65 + 20 - 19.9168 = 0.7332$.
2. $\Delta_c = -0.46 + 1 = 0.54$.
3. Put gammas: 0.034 and 0.23.
4. $\Theta_c = -0.0015 - 0.05 \times 15.8012/365 = -0.0015 - 0.0022 = -0.0037$.

@answer
Call price €0.73, call delta 0.54, put gammas 0.034 and 0.23, call theta −0.0037 per day.

@pitfalls
- $\Delta_p = -\Delta_c$ instead of $\Delta_c - 1$.
- Forgetting to discount the strike in parity.
- Using the annual interest term for a daily theta.
`,

  'PS7.ex1b': ex`
@task
A portfolio of long and short calls and puts with a full table of Greeks. You compute its value, delta and gamma, the delta hedge with shares and its one-day result, then a delta-gamma hedge with a traded put and its one-day result.

@idea
Portfolio Greeks are position-weighted sums. A delta hedge with shares leaves $\tfrac12\Gamma\Delta S^2 + \Theta$ over a day. To neutralise gamma, add $w = -\Gamma/\Gamma_{put}$ puts, then restore delta with $-(\Delta + w\Delta_{put})$ shares; only theta remains: $\Theta + w\Theta_{put}$.

@steps
1. Value, $\Delta$, $\Gamma$, $\Theta$ as $\sum n_i x_i$.
2. Delta hedge: $-\Delta$ shares; change $\tfrac12\Gamma\Delta S^2 + \Theta$.
3. Gamma hedge: $w = -\Gamma/\Gamma_{put}$.
4. Shares: $-(\Delta + w\Delta_{put})$.
5. Change: $\Theta + w\Theta_{put}$.

@example
Table as in the exercise ($S = 20$): 200 long calls (4.26; 0.95; 0.034; −0.0037), 124 short calls (0.7332; 0.54; 0.23; −0.0127), 90 short puts (0.066; −0.05; 0.034; −0.0015). Hedge put: delta −0.46, gamma 0.23, theta −0.0099. The share falls by €0.50.

@solution
1. Value €755.15; $\Delta = 127.54$; $\Gamma = -24.78$; $\Theta = 0.977$ a day.
2. Sell 127.54 shares; change $0.5 \times (-24.78) \times 0.25 + 0.977 = -2.12$.
3. $w = 24.78/0.23 = 107.74$ puts (buy).
4. Shares $-(127.54 + 107.74 \times (-0.46)) = -77.98$ (sell).
5. $0.977 + 107.74 \times (-0.0099) = -0.09$.

@answer
Delta hedge: sell 127.54 shares, −€2.12 over the day. Delta-gamma hedge: buy 107.74 puts and sell 77.98 shares, −€0.09.

@pitfalls
- Forgetting that the puts change delta before the share trade.
- Signs of short positions.
- Leaving out theta from the one-day change.
`,

  'PS7.ex2a': ex`
@task
The share follows $dS = \mu S\,dt + \sigma S\,dz$. You are asked for the real-world probability that a call is exercised, missing entries of a table of Greeks, and a share price path simulated from given normal draws.

@idea
- Real-world exercise probability: $N(d_2)$ with $\mu$ in place of $r$.
- Table: $\Delta_p = \Delta_c - 1$, $\Gamma_p = \Gamma_c$, $\Theta_c = \Theta_p - rXe^{-r\tau}/365$ (τ = time left).
- Simulation (exact for geometric Brownian motion): $S_{t+1} = S_t\exp[(\mu - \sigma^2/2)\Delta t + \sigma\sqrt{\Delta t}\,\varepsilon]$.

@steps
1. $T$ = weeks/52; $d_2^\mu = [\ln(S/X) + (\mu - \sigma^2/2)T]/(\sigma\sqrt T)$; probability $N(d_2^\mu)$.
2. Fill the table with the parity relations.
3. Weekly drift $(\mu - \sigma^2/2)/52$ and volatility $\sigma/\sqrt{52}$; apply them with each $\varepsilon$.

@example
$\mu = 0.2$, $\sigma = 0.4$, $S = 11$, $X = 12$, 3 weeks, $r = 6\%$. Week 0: call delta 0.206, put theta −0.006 a day. Draws 0.5, −1.0, 0.2.

@solution
1. $\sigma\sqrt T = 0.0961$; $d_2^\mu = (\ln(11/12) + 0.12 \times 0.0577)/0.0961 = -0.8336$; probability 20.23%.
2. $\Delta_p = 0.206 - 1 = -0.794$; $\Theta_c = -0.006 - 0.06 \times 11.9585/365 = -0.0080$.
3. Drift 0.002308, volatility 0.05547: $S_1 = 11e^{0.002308 + 0.027735} = 11.34$; $S_2 = 10.75$; $S_3 = 10.89$.

@answer
Probability 20.23%; put delta −0.794, call theta −0.0080 a day; simulated path 11.34, 10.75, 10.89.

@pitfalls
- Using $r$ for the real-world probability.
- Forgetting the $-\sigma^2/2$ drift correction in the simulation.
- Scaling the draw by $\sigma$ instead of $\sigma\sqrt{\Delta t}$.
`,

  'PS7.ex3': ex`
@task
An institution has written calls. You compare a delta hedge with puts and one with shares, using option values 24 hours later, and then build a delta- and gamma-neutral hedge from puts and shares.

@idea
- Delta hedge with puts: $n_p\Delta_p = N\Delta_c$, so $n_p = N\Delta_c/\Delta_p < 0$: **sell** puts. Short puts add negative gamma to the already short-gamma calls, so the hedge worsens for large moves.
- Delta hedge with shares: buy $N\Delta_c$ shares; gamma unchanged.
- Delta-gamma: long $w = N\Gamma_c/\Gamma_p$ puts, then shares $N\Delta_c - w\Delta_p$.
- Change of a position: $-N(c_1 - c_0)$ + hedge $\times$ (its price change).

@steps
1. $n_p = N\Delta_c/\Delta_p$; $n_s = N\Delta_c$.
2. For a row of the table: unhedged change $-N(c_1 - c_0)$; add $n_p(p_1 - p_0)$ or $n_s(S_1 - S_0)$.
3. $w = N\Gamma_c/\Gamma_p$; shares $N\Delta_c - w\Delta_p$; change with all three terms.

@example
1,000 calls sold: $c = 1.21$, $\Delta = 0.29$, $\Gamma = 0.049$. Put: $p = 0.45$, $\Delta = -0.15$, $\Gamma = 0.042$. $S = 60$; a day later at 58: call 0.70, put 0.82.

@solution
1. $n_p = 1{,}000 \times 0.29/(-0.15) = -1{,}933.33$ (sell); $n_s = 290$.
2. Unhedged $-1{,}000 \times (0.70 - 1.21) = 510$; with puts $510 - 1{,}933.33 \times 0.37 = -205.33$; with shares $510 + 290 \times (-2) = -70$.
3. $w = 1{,}000 \times 0.049/0.042 = 1{,}166.67$; shares $290 + 1{,}166.67 \times 0.15 = 465$; change $510 + 1{,}166.67 \times 0.37 - 465 \times 2 = 11.67$.

@answer
Sell 1,933.33 puts or buy 290 shares; at 58 the put hedge loses €205.33, the share hedge €70, the delta-gamma hedge gains €11.67.

@pitfalls
- Buying puts for a delta hedge of short calls (that doubles the risk).
- Forgetting that the puts in the delta-gamma hedge also carry delta.
- Comparing values instead of changes in value.
`,

  'PS7.ex5': ex`
@task
A desk holds long calls, long forwards, short puts (calls and puts with the same strike) and short shares, all on 100-share contracts. You find the call and forward values and deltas, the position's value, delta and gamma, the hedge, and the result after two months.

@idea
- Per contract: $c = p + 100(S - Xe^{-rT})$ and $\Delta_c = \Delta_p + 100$.
- Long forward: $f = 100(S - Ke^{-rT})$, delta 100, gamma 0.
- Long call + short put with the same strike is a synthetic forward: its delta is always 100, its gamma 0. With forwards and shares, the whole position is linear in $S$: gamma 0, constant delta, so the delta hedge never needs rebalancing and is exact.

@steps
1. Call value and delta by parity.
2. Forward value; delta 100.
3. Position value and delta (shares count −1 each).
4. Hedge: $-\Delta$ shares, financed at $r$.
5. Month 2: payoffs; hedged = unhedged + shares × $S_2$ − cost × $e^{rT}$ = $V_0e^{rT}$.

@example
70 calls and 70 puts ($X = 30$), 80 forwards ($K = 25$), 1,200 short shares; $S = 30$, $r = 5\%$, 2 months; put 200 (delta −45); after two months $S = 22.5$, put 750.

@solution
1. $c = 200 + 100 \times (30 - 29.751) = 224.90$; $\Delta_c = 55$.
2. $f = 100 \times (30 - 24.7925) = 520.75$.
3. $V_0 = 70 \times 224.90 + 80 \times 520.75 - 70 \times 200 - 1{,}200 \times 30 = 7{,}402.47$; $\Delta = 70 \times 55 + 8{,}000 + 70 \times 45 - 1{,}200 = 13{,}800$; $\Gamma = 0$.
4. Sell 13,800 shares.
5. Unhedged: $80 \times 100 \times (22.5 - 25) - 70 \times 750 - 1{,}200 \times 22.5 = -99{,}500$. Hedged: $-99{,}500 - 13{,}800 \times 22.5 + 13{,}800 \times 30 \times 1.008368 = 7{,}464.42 = 7{,}402.47e^{rT}$.

@answer
Call €224.90 (delta 55), forward €520.75 (delta 100), position €7,402.47 with delta 13,800 and gamma 0; sell 13,800 shares; month 2: unhedged −€99,500, hedged €7,464.42. Gamma hedging would not help.

@pitfalls
- Giving the forward a delta of $e^{-rT}$ or 1 instead of 100 per contract.
- Adding the gammas of the long calls and short puts instead of cancelling them.
- Forgetting the interest on the money used for the hedge.
`,

  'PS7.ex6': ex`
@task
A bank has sold guaranteed units that contain α puts each. It delta-hedges the puts with shares or with calls while the share falls for two months. You find α, the hedge positions and the values of the hedged and unhedged positions.

@idea
The bank is short $n = \text{units} \times \alpha$ puts; their delta $-n\Delta_p$ is positive. The hedge holds $-(-n\Delta_p)/\Delta_{vehicle}$ units of the vehicle: short shares ($\Delta = 1$) or short calls ($\Delta_c$). With calls far out of the money, $\Delta_c$ is tiny, so the number of calls explodes as the share falls — and their gamma does not match the puts'. The premium account and the hedge trades earn interest as in table B.

@steps
1. $\alpha = [\text{price}(1 - m) - Ge^{-rT}]/p$.
2. Puts sold: $n$ = units × α.
3. Each month: hedge $= n\Delta_p/\Delta_{vehicle}$ (negative = short); trades through the account.
4. Month 2: puts pay $\max(X - S, 0)$; hedged = payoff + hedge value + account.

@example
$S = 5$, $X = 10$, $\sigma = 60\%$, $r = 4\%$, 2 months, margin 5%, 5,000 units; hedge with shares; $S$: 5 → 4.5 → 4. Put values 4.935, 5.467; deltas −0.9963, −1.

@solution
1. $\alpha = (950 - 894.02)/4.9348 = 11.34$.
2. $n = 56{,}719.1$ puts.
3. Month 0: short 56,509.24 shares; month 1: short 56,719.10.
4. Month 2: puts −€340,314.60; unhedged −€58,533.55; hedged −€26.29.

@answer
α = 11.34; short 56,509 then 56,719 shares; hedged result about −€26 against −€58,534 unhedged.

@pitfalls
- Buying shares instead of shorting them (short puts have positive delta).
- Forgetting to multiply by α and the number of units.
- Ignoring that a call hedge needs $\Delta_p/\Delta_c$ calls per put, which explodes for tiny $\Delta_c$.
`,

  'PS7.ex7': ex`
@task
A table of call and put prices and Greeks with blanks. You fill them in, test a quoted put price against parity, price a strangle from the table and estimate its value a day later after a jump in the share.

@idea
- Parity relations: $p = c - S + Xe^{-rT}$, $\Delta_p = \Delta_c - 1$, $\Gamma_p = \Gamma_c$, $\Theta_p = \Theta_c + rXe^{-rT}$ (annual).
- A quote below the parity value: buy the put, buy the share, sell the call, borrow PV(X); above: the reverse.
- Strangle = long put (lower strike) + long call (higher strike); break-evens $X_1 - \text{cost}\cdot e^{rT}$ and $X_2 + \text{cost}\cdot e^{rT}$.
- A day later: $V \approx V_0 + \Delta\,\Delta S + \tfrac12\Gamma\Delta S^2 + \Theta/365$, with the strangle's Greeks the sums of its legs'.

@steps
1. Fill the blanks with parity.
2. Compare the quote with the parity price.
3. Cost and break-evens of the strangle.
4. Greeks of the strangle; Taylor approximation.

@example
$S = 5$, $r = 5\%$, 3 months. Call $X = 5$: 0.372, Δ 0.558, Γ 0.451, Θ −0.73. Put $X = 7$: 1.943, Δ −0.962, Γ 0.094; call $X = 7$: Θ −0.196. Put $X = 5$ quoted at 0.25. A day later $S = 6$.

@solution
1. $p(5) = 0.372 - 5 + 4.9379 = 0.3099$; $\Delta_p = -0.442$; $\Theta_p = -0.73 + 0.2469 = -0.4831$. $c(7) = 1.943 + 5 - 6.9130 = 0.0300$, $\Delta_c = 0.038$.
2. 0.25 < 0.3099: buy the put and the share, sell the call, borrow PV(X): €0.06 per put.
3. Cost $0.3099 + 0.0300 = 0.3398$; carried 0.3441; break-evens 4.66 and 7.34.
4. $\Delta = -0.404$, $\Gamma = 0.545$, $\Theta = -0.6791$; $V \approx 0.3398 - 0.404 + 0.2725 - 0.0019 = 0.2065$.

@answer
Put €0.31, arbitrage €0.06 per put, strangle €0.34, worth about €0.21 a day later at €6.

@pitfalls
- $\Theta_p = \Theta_c - rXe^{-rT}$ (wrong sign).
- Mixing annual and daily theta in the one-day value.
- Building the strangle with the in-the-money options.
`,
};

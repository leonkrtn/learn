import { ex, type ExplainMap } from '@/lib/explain';

export const L6: ExplainMap = {
  'L6.maxPrice': ex`
@task
A bidder considers acquiring a target. You know both firms' free cash flows next year and their growth rate, their asset betas, debt and shares, the risk-free rate and the expected market return. The merger is expected to raise the growth rate of both firms. You are asked for the target's cost of capital and stand-alone value, the combined value, the synergies, the maximum price per share and the maximum number of the bidder's shares to offer.

@idea
The takeover is a positive-NPV project for the bidder as long as the premium does not exceed the synergies:

$$V_{AB} = V_A + V_B + \Delta V \qquad NPV = \Delta V - (X - E_B) \ge 0 \;\Rightarrow\; X \le V_{AB} - V_A - D_B$$

Each firm's free cash flows are a growing perpetuity discounted at its unlevered cost of capital from the CAPM, $r = r_f + \beta_U(E[R_M] - r_f)$. Paid in stock, the bidder can hand over shares worth at most $X$ at its stand-alone price $P_A = (V_A - D_A)/n_A$.

@steps
1. $r_B$ and $r_A$ from the CAPM with the asset betas.
2. Stand-alone: $V_B = FCF_B/(r_B - g)$, $V_A = FCF_A/(r_A - g)$.
3. Combined: $V_{AB} = FCF_A/(r_A - g') + FCF_B/(r_B - g')$; synergies $\Delta V = V_{AB} - V_A - V_B$.
4. $X_{max} = V_{AB} - V_A - D_B$; per share $X_{max}/n_B$.
5. Shares: $X_{max}/P_A$ with $P_A = (V_A - D_A)/n_A$.

@example
Target: FCF 70 million € next year, growth 2%, asset beta 1.25, debt 100 million €, 15 million shares. Bidder: FCF 95 million €, growth 2%, asset beta 1.15, debt 200 million €, 30 million shares. After the merger both grow at 3%. Risk-free rate 4%, expected market return 10%.

@solution
1. $r_B = 0.04 + 1.25 \times 0.06 = 11.5\%$, $r_A = 0.04 + 1.15 \times 0.06 = 10.9\%$.
2. $V_B = 70/0.095 = 736.84$, $V_A = 95/0.089 = 1{,}067.42$.
3. $V_{AB} = 95/0.079 + 70/0.085 = 1{,}202.53 + 823.53 = 2{,}026.06$; $\Delta V = 221.80$.
4. $X_{max} = 2{,}026.06 - 1{,}067.42 - 100 = 858.65$, i.e. $858.65/15 = 57.24$ € per share (stand-alone 42.46 €).
5. $P_A = (1{,}067.42 - 200)/30 = 28.91$ €; at most $858.65/28.91 = 29.70$ million shares.

@answer
At most 57.24 € per share, or 29.70 million of the bidder's shares.

@pitfalls
- Forgetting to subtract the target's debt: $X$ buys the equity.
- Valuing the combined firm with the old growth rate, or adding only the target's gain from higher growth.
- Using equity betas or one discount rate for both firms.
- Valuing the bidder's shares at a post-merger price when computing the maximum number to offer.
`,

  'L6.freeRider': ex`
@task
A bidder wants control of a target whose value would rise under its management; mounting the bid costs a fixed amount and the offer is conditional on getting 50% of the shares. You are asked for the tender price small shareholders accept, the bidder's gain at that price, the price a large shareholder accepts, and the toehold that lets the bid break even.

@idea
A small shareholder cannot change the outcome. If the bid succeeds, a share kept is worth $P(1 + g)$; if it fails, $P$ either way. So they tender only at $P(1 + g)$: the **free-rider problem**. The bidder then pays the full post-takeover value, gains nothing on the shares it buys and loses the cost of the bid, so the bid is not made.

- A **large shareholder** holding $h > 50\%$ is pivotal. Selling 50% at $p$ and keeping $h - 0.5$ worth $P(1+g)$ must beat keeping $h$ at $P$:

$$p_{min} = \frac{hP - (h - 0.5)P(1+g)}{0.5}$$

- A **toehold** of $t$ shares gains $P g$ each: the bid breaks even when $t \times P g = \text{cost}$.

@steps
1. Shares $=$ market value $/$ price.
2. Tender price $= P(1 + g)$; bidder's gain $= -$cost.
3. With a large shareholder: $p_{min}$ from the condition above.
4. Toehold $t = \text{cost}/(P g)$ shares.

@example
Market value 200 million €, share price 20 €, value rises by 35% under the bidder, cost of the bid 5 million €; a large shareholder holds 51.6%.

@solution
1. $200/20 = 10$ million shares.
2. Tender price $= 20 \times 1.35 = 27$ €; the bidder gains $0 - 5 = -5$ million €.
3. $p_{min} = \frac{0.516 \times 20 - 0.016 \times 27}{0.5} = \frac{10.32 - 0.432}{0.5} = 19.78$ €.
4. $t = 5/(20 \times 0.35) = 0.714$ million shares, 7.14% of the target.

@answer
Small shareholders want 27 €; a 51.6% holder accepts 19.78 €; a toehold of 0.714 million shares makes the bid break even.

@pitfalls
- Assuming small shareholders tender at the current price.
- Thinking the bidder profits on the shares it buys at the tender price.
- Ignoring that the large shareholder also gains on the shares kept.
- Dividing the cost by the post-takeover price instead of by the gain per share.
`,

  'L6.exchange': ex`
@task
A bidder pays for a target with its own shares (a stock swap), offering a premium over the target's price. You know both share prices and share counts and the synergies. You are asked for the exchange ratio, the new shares, the post-merger price, the bidder's gain, the highest acceptable exchange ratio and the gain if the premium were paid in cash.

@idea
$$\text{exchange ratio} = \frac{P_T(1 + \text{premium})}{P_A} \qquad P_{post} = \frac{n_A P_A + n_T P_T + S}{n_A + \text{ratio} \times n_T}$$

The bidder's shareholders gain $n_A(P_{post} - P_A)$. They do not lose as long as $P_{post} \ge P_A$:

$$\text{ratio} \le \frac{P_T + S/n_T}{P_A}$$

In cash the bidder keeps all synergies and pays the premium: gain $= S - \text{premium} \times n_T P_T$. With stock the target's holders own part of the combined firm and share in the synergies.

@steps
1. Ratio; new shares $=$ ratio $\times n_T$.
2. $P_{post}$ from total value over all shares.
3. Gain $= n_A(P_{post} - P_A)$.
4. Maximum ratio $= (P_T + S/n_T)/P_A$.
5. Cash: $S - \text{premium} \times n_T P_T$.

@example
Bidder: 50 million shares at 40 €. Target: 10 million shares at 25 €. Synergies 60 million €; premium 20% paid in stock.

@solution
1. Ratio $= 25 \times 1.2/40 = 0.75$; new shares $= 7.5$ million.
2. $P_{post} = \frac{2{,}000 + 250 + 60}{57.5} = 40.17$ €.
3. Gain $= 50 \times (40.17 - 40) = 8.70$ million €.
4. Maximum ratio $= (25 + 6)/40 = 0.775$.
5. Cash: $60 - 0.2 \times 250 = 10$ million €.

@answer
Ratio 0.75; post-merger price 40.17 €; the bidder's holders gain 8.70 million € (10 million € if paid in cash).

@pitfalls
- Inverting the ratio (bidder price over target price).
- Forgetting the synergies in the post-merger value.
- Treating the stock deal like a cash deal: with stock the target's holders share in the synergies.
`,

  'L6.concept': ex`
@task
Concept questions on mergers and acquisitions: true/false, find the false (or true) statement, or the best short answer.

@idea
- A takeover creates value for the bidder only if the premium does not exceed the synergies; the maximum price for the equity is $V_{AB} - V_A - D_B$.
- Good reasons: synergies (cost savings, scale, growth, market power). Diversification is not one: shareholders can diversify themselves.
- Cash or stock: stock lets target holders share the synergies and any overvaluation of the bidder and defer taxes; premiums tend to be larger with stock; accounting is the same either way.
- Free-rider problem: small shareholders tender only at the post-takeover value, so value-creating bids can fail. A large pivotal shareholder or a toehold helps.
- On average target shareholders gain a lot, acquirers about nothing; employees often lose.

@steps
1. Ask who gains: bidder, target holders, other stakeholders.
2. For pricing claims, compare the premium with the synergies.
3. For tender offers, ask whether a single shareholder can change the outcome.

@example
True or false? "In a tender offer with fully dispersed ownership, small shareholders tender at the current market price because they cannot change the outcome."

@solution
1. Exactly because they cannot change the outcome, they compare the offer with the value of keeping the share if the bid succeeds.
2. That value is the post-takeover value, so they hold out for it.

@answer
False: they tender only at the post-takeover value (the free-rider problem).

@pitfalls
- Counting diversification as a source of value.
- Forgetting the target's debt in the maximum price.
- Thinking a toehold makes the free-rider problem worse.
`,
};

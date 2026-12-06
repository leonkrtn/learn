// Official IFD flashcards: definitions, formulas and results from the six lectures.
// Seeded into Supabase by `npm run seed:sql`. Fronts and backs may contain simple HTML.

export type SeedCard = { key: string; front: string; back: string };

export const DECK_NAME = 'IFD core concepts';

export const CARDS: SeedCard[] = [
  // Lecture 1
  { key: 'l1-proceeds', front: 'IPO proceeds to the firm', back: 'New shares × offer price × (1 − underwriting spread).' },
  { key: 'l1-cost', front: 'Total cost of an IPO to the original shareholders', back: 'Underpricing, new shares × (first-day price − offer price), plus direct costs, the underwriting spread. Equivalently: value they would own in a perfect market (post-IPO value − proceeds) minus the actual value of their shares.' },
  { key: 'l1-perfect', front: 'IPO in a perfect market: price and number of new shares', back: 'Price = (post-IPO value − amount raised) / old shares; new shares = amount raised / that price.' },
  { key: 'l1-rights', front: 'Share price after a rights issue (all rights exercised)', back: '(old shares × old price + amount raised) / (old shares + new shares).' },
  { key: 'l1-rights-ind', front: 'Does the subscription price of a rights issue matter to shareholders?', back: 'No. Rights go to all shareholders pro rata, so a lower price only shifts value between their old and new shares (provided they exercise or sell the rights).' },
  { key: 'l1-curse', front: 'Winner’s curse in IPOs', back: 'Uninformed bidders are rationed in the good IPOs and get full allocations in the bad ones, so their expected return = Σ p·allocation·return is far below the average first-day return.' },
  { key: 'l1-under', front: 'Why are IPOs underpriced on average?', back: 'Among other reasons, to keep uninformed investors participating despite the winner’s curse: they must break even on the shares they actually receive.' },
  { key: 'l1-auction', front: 'Uniform-price auction IPO', back: 'Add the bids from the highest price down; the clearing price is the highest price at which demand covers the issue. Everyone pays it; bids above are filled in full, bids at it are rationed. Net proceeds = shares × clearing price × (1 − spread).' },
  { key: 'l1-mech', front: 'IPO mechanics: price and new shares for a target net amount', back: 'Gross = net/(1 − fee). Value after the IPO n′P′ = pre-IPO value + net; investors pay fair value, (n′ − n)P′ = gross. So P′ = (pre-IPO value − fee × gross)/n and new shares = gross/P′.' },
  { key: 'l1-rightval', front: 'Value of one right', back: '(P<sub>after</sub> − subscription price) / rights per new share, which equals the drop in the old share’s price. Quantum: 3 for 7 at $6, price $10 → $8.80, a right is worth $1.20.' },
  // Lecture 2
  { key: 'l2-price', front: 'Price of a risky zero-coupon bond with zero beta', back: 'B<sub>0</sub> = E[payoff] / (1 + r<sub>f</sub>), where the payoff is min(F, firm value) in each state.' },
  { key: 'l2-yield', front: 'Yield and default spread of a one-year zero-coupon bond', back: 'y = F/B<sub>0</sub> − 1; default spread = y − r<sub>f</sub>. Match it to the rating with the closest typical spread.' },
  { key: 'l2-face', front: 'Face value of risky debt that raises I', back: 'Solve E[min(F, V)] / (1 + r) = I. With two states and default in the low one: F = [I(1 + r) − (1 − p)V<sub>L</sub>] / p.' },
  { key: 'l2-junior', front: 'Senior and subordinated (junior) debt', back: 'In default senior debt is paid first; junior debt only gets what is left. New junior debt funding a project can raise the value of existing senior bonds.' },
  { key: 'l2-conv', front: 'Convertible bond payoff at maturity', back: 'max(min(K, V), x/(n + x) × V): the principal K (or V in default), or the fraction of the firm the x new shares represent.' },
  { key: 'l2-ratio', front: 'Conversion ratio of a convertible bond', back: 'Shares received per bond: x / number of bonds, e.g. per €100 of face value x / (K/100).' },
  { key: 'l2-same', front: 'Straight versus convertible debt in a perfect market', back: 'Both fairly priced, so the share price is the same: (existing value + NPV) / shares. Shareholders are indifferent.' },
  { key: 'l2-bankr', front: 'When do bankruptcy costs lower the share price?', back: 'Only if the security can default. A convertible with a principal below the firm value in every state never triggers them.' },
  // Lecture 3
  { key: 'l3-own', front: 'Effort with own cash', back: 'High effort if κ ≤ E[V | high] − E[V | low]: the entrepreneur bears the whole cost and keeps the whole gain.' },
  { key: 'l3-equity', front: 'Effort with outside equity', back: 'Investors take α = I / E[V | high]; the entrepreneur keeps 1 − α of the gain: high effort if κ ≤ (1 − α)(E[V | high] − E[V | low]).' },
  { key: 'l3-debt', front: 'Effort with debt', back: 'Face value F from E<sub>high</sub>[min(F, V)] = I; high effort if κ ≤ Σ(p<sub>high</sub> − p<sub>low</sub>) max(V − F, 0). The entrepreneur keeps the whole upside above F.' },
  { key: 'l3-incentive', front: 'Incentivizing power of debt', back: 'For a range of effort costs only debt sustains high effort, because it leaves the entrepreneur residual claimant on the upside.' },
  { key: 'l3-pool', front: 'Pooled prices under asymmetric information', back: 'Equity: α = I / average expected value. Debt: F from the average success probability. Good types’ securities are underpriced, bad types’ overpriced.' },
  { key: 'l3-sensitive', front: 'Information sensitivity', back: 'Debt’s value depends less on private information than equity’s, so it is less mispriced. Good types prefer debt.' },
  { key: 'l3-pecking', front: 'Pecking order theory', back: 'Internal funds first, then debt, then equity. Issuing equity would reveal a bad type, so all types pool on debt.' },
  // Lecture 4
  { key: 'l4-npv', front: 'NPV rule', back: 'NPV = Σ E[CF<sub>t</sub>] / (1 + r)<sup>t</sup>. Undertake the project if NPV > 0; NPV is what you would pay for the right to do the project.' },
  { key: 'l4-incr', front: 'Incremental cash flows', back: 'CF with the project − CF without it. Exclude sunk costs and allocated costs that do not change; include opportunity costs and externalities (e.g. cannibalisation).' },
  { key: 'l4-fcf', front: 'Free cash flow', back: 'FCF = EBITDA − τ·EBIT − CapEx − ΔNWC + other = EBIT(1 − τ) + Dep − CapEx − ΔNWC + other. No interest, no dividends.' },
  { key: 'l4-nwc', front: 'Net working capital', back: 'Operating cash + inventory + accounts receivable − accounts payable. An increase is a cash outflow; NWC is recovered at the end of a project.' },
  { key: 'l4-capex', front: 'CapEx from the balance sheet', back: 'Change in non-current assets + depreciation.' },
  { key: 'l4-salvage', front: 'After-tax salvage value', back: 'Sale price − τ × (sale price − book value).' },
  { key: 'l4-tv', front: 'Continuation value', back: 'TV<sub>T</sub> = FCF<sub>T+1</sub> / (r − g), a cash flow at year T, discounted back with (1 + r)<sup>T</sup>.' },
  { key: 'l4-twin', front: 'Twin-firm method', back: 'Take the equity beta of pure players in the project’s business, unlever it: β<sub>U</sub> = E/V·β<sub>E</sub> + D/V·β<sub>D</sub>, relever at the project’s D′/E′: β<sub>E′</sub> = β<sub>U</sub> + D′/E′(β<sub>U</sub> − β<sub>D′</sub>).' },
  { key: 'l4-apv', front: 'Adjusted present value', back: 'V<sup>L</sup> = V<sup>U</sup> + PV(debt tax shield) + other financing effects. Tax shield in year t: τ·r<sub>D</sub>·D<sub>t−1</sub>.' },
  { key: 'l4-rdts', front: 'Discount rate for the tax shield', back: 'r<sub>D</sub> if the debt schedule is predetermined (perpetual debt: PV = τD); r<sub>U</sub> if debt keeps a constant leverage ratio.' },
  { key: 'l4-wacc', front: 'WACC', back: 'E′/(D′ + E′)·r<sub>E′</sub> + D′/(D′ + E′)·r<sub>D′</sub>(1 − τ); with constant leverage r<sub>U</sub> − D/V·τ·r<sub>D</sub>. V<sup>L</sup> = Σ FCF / (1 + WACC)<sup>t</sup>.' },
  { key: 'l4-relever', front: 'Levering up to a target D/V', back: 'Borrow D = D/V × V<sup>L</sup> today (V<sup>L</sup> from the WACC) and repurchase shares; the remaining shares are worth (1 − D/V) × V<sup>L</sup>.' },
  { key: 'l4-apvconst', front: 'APV with a constant leverage ratio', back: 'Shield each year τ·r<sub>D</sub>·(D/V)·V<sup>L</sup>, discounted at r<sub>U</sub>: PV(DTS) = τ r<sub>D</sub> (D/V) V<sup>L</sup> / (r<sub>U</sub> − g). Solve V<sup>L</sup> = V<sup>U</sup> + PV(DTS): the same value as FCF / (WACC − g).' },
  { key: 'l4-apvwacc', front: 'APV or WACC?', back: 'Same value in principle. WACC is quick but assumes a constant leverage ratio; APV is more flexible (fixed debt schedules, subsidised loans, distress costs).' },
  { key: 'l4-excess', front: 'Excess cash and free cash flow', back: 'Cash beyond what operations need is not working capital: NWC = (cash − excess cash) + inventory + receivables − payables. Changes in excess cash are financial investments, not part of FCF.' },
  { key: 'l4-upgrade', front: 'Incremental cash flows of an upgrade', back: 'Today: −investment + working capital released. Each year: after-tax cost savings + τ × depreciation. Last year: + after-tax extra scrap value (book value zero: fully taxed) − the working capital no longer recovered.' },
  { key: 'l4-coupon', front: 'Risk-free coupon debt above par in WACC and APV', back: 'D = PV of coupons and face value at r<sub>f</sub>. Interest expense = r<sub>f</sub> × D, not the coupon. Level perpetual FCF and constant D/E: WACC = FCF/(D + E), r<sub>U</sub> = E/V r<sub>E</sub> + D/V r<sub>D</sub>, PV(DTS) = τ r<sub>D</sub> D / r<sub>U</sub>.' },
  // Lecture 5
  { key: 'l5-real', front: 'Real option', back: 'The right, but not the obligation, to take a decision about a real investment (wait, expand, abandon) after new information arrives. It is worth more than zero and is lost once exercised.' },
  { key: 'l5-wait', front: 'Option to wait: when to invest now', back: 'Invest today only if the NPV today exceeds the value of the option to invest later. A positive NPV alone is not enough.' },
  { key: 'l5-book', front: 'Book ahead (A now, no refund) or wait (L later, only if you can go)', back: 'Book: pV/(1 + r) − A. Wait: p(V − L)/(1 + r). Indifferent at p* = A(1 + r)/L; book ahead only if p > p*.' },
  { key: 'l5-bs', front: 'Timing option with Black-Scholes', back: 'A call with K = investment cost and S<sub>x</sub> = V − PV(FCF lost while waiting). d<sub>1</sub> = ln(S<sub>x</sub>/PV(K))/(σ√T) + σ√T/2, d<sub>2</sub> = d<sub>1</sub> − σ√T, C = S<sub>x</sub>N(d<sub>1</sub>) − PV(K)N(d<sub>2</sub>).' },
  { key: 'l5-drivers', front: 'What favours waiting, what favours investing now?', back: 'Waiting: high volatility, a long window. Investing now: large cash flows lost while waiting (like dividends), low uncertainty.' },
  { key: 'l5-abandon', front: 'Option to abandon', back: 'A put on the project: keep running if the continuation value exceeds the sale value, otherwise sell. Value = max(sell now, E[max(continue, sell later)]).' },
  { key: 'l5-guarantee', front: 'Shares with a guaranteed buy-back price', back: 'A put on each share: value = n × (S + P), with P = C − S + PV(K) from Black-Scholes.' },
  { key: 'l5-tablet', front: 'Invest now or wait a year (two price states, perpetuity)', back: 'Now: E[P]/r − I. Wait: invest only if the price rises, q(P<sub>u</sub>/r − I)/(1 + r). Tablets: 1,600, 200 → 300 or 100, 10%: now 400, wait 636.36 ⇒ wait.' },
  { key: 'l5-perp', front: 'Perpetual option to invest (McDonald–Siegel)', back: 'β > 1 solves ½σ²β(β − 1) + (r − δ)β − r = 0. Invest at S̄ = β/(β − 1) × K &gt; K; below it C = (S̄ − K)(S/S̄)<sup>β</sup>. Higher σ or r raise S̄, a higher δ lowers it.' },
  { key: 'l5-abput', front: 'Option to abandon as a Black-Scholes put', back: 'P = L e<sup>−rT</sup> N(−d<sub>2</sub>) − V N(−d<sub>1</sub>), with V the project value and L the liquidation value. V = L = 60, 8 months, 1.5%, σ 35.23% ⇒ 6.53, worth something even when V = L.' },
  // Lecture 6
  { key: 'l6-npv', front: 'NPV of a takeover for the bidder', back: 'NPV = ΔV − (X − E<sub>B</sub>): synergies minus the premium paid. Synergies ΔV = V<sub>AB</sub> − V<sub>A</sub> − V<sub>B</sub>.' },
  { key: 'l6-max', front: 'Maximum price for the target’s equity', back: 'X ≤ V<sub>AB</sub> − V<sub>A</sub> − D<sub>B</sub>; per share divide by the target’s shares. Paid in stock: at most X / P<sub>A</sub> of the bidder’s shares.' },
  { key: 'l6-swap', front: 'Exchange ratio in a stock swap', back: 'Offer price per target share (premium included) / bidder share price. Bidder’s holders do not lose while the ratio ≤ (P<sub>T</sub> + S/n<sub>T</sub>)/P<sub>A</sub>.' },
  { key: 'l6-cashstock', front: 'Cash or stock?', back: 'Stock: target holders share synergies and any bidder mispricing, defer taxes; premiums tend to be larger. Cash: immediate tax for target holders. Accounting is the same either way (goodwill for any excess over fair value).' },
  { key: 'l6-freerider', front: 'Free-rider problem in tender offers', back: 'A small shareholder tenders only at the post-takeover value P(1 + gain), so the bidder captures nothing and bears the cost: bids fail. Tarcom: £20, +35%, cost £5m ⇒ tender price £27.' },
  { key: 'l6-fix', front: 'Overcoming the free-rider problem', back: 'A large, pivotal shareholder (accepts a lower price), or a toehold: break even when toehold shares × P × gain = cost of the bid.' },
  { key: 'l6-why', front: 'Good and bad reasons to merge', back: 'Good: synergies (cost savings, scale, growth, market power, tax). Not good: diversification (shareholders can do it), EPS bootstrapping, managers’ empire building.' },
];

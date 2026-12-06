// Suggested exam cheatsheet for Investment and Financing Decisions: one A4 sheet, front and back. Markdown with $…$ formulas.
import { keyFacts } from '@/lib/sheet';
import type { SheetBlock } from '@/lib/subject';
import { BANK, LECTURES } from './concepts';

const B = (topic: string | null, title: string, body: string): SheetBlock => ({ topic, title, body });
const r = String.raw;

const BLOCKS: SheetBlock[] = [
  B(null, 'Routine', r`Amounts in millions; state per-share vs total. Zero-beta cash flows ⇒ discount expected payoffs at $r_f$. Draw the state table (probability, $V$, payoff to each claim) before any formula.`),

  // Lecture 1
  B('1', 'IPO cost', r`Proceeds $=n_{new}P_{offer}(1-s)$. Value after day 1 $=(n_{old}+n_{new})P_1$.
Perfect market: $P=\frac{V_{after}-\text{proceeds}}{n_{old}}$; new shares = proceeds$/P$.
Cost to old shareholders = underpricing $n_{new}(P_1-P_{offer})$ + spread $n_{new}P_{offer}s$.
AquaVibe: 10m old, 5m new at \$20, 7%, $P_1=50$: proceeds 93, $V=750$, fair 65.70, 1.42m shares would do; cost 150 + 7 = 157.`),
  B('1', 'Rights issue', r`$k$ rights buy one share at $X$: $P_{after}=\frac{nP+\text{raised}}{n+n/k}$. Subscription price irrelevant to wealth (pro-rata rights, exercised or sold). MacKenzie: 10m at 40, 5 rights + \$30 ⇒ 60 raised, $P=38.33$; 1 right + \$6 ⇒ $P=23$, same wealth.`),
  B('1', 'Auction IPO, mechanics, right value', r`Uniform price: highest price where cumulative bids ≥ issue; all pay it, bids at it rationed. Pendle: 1m shares clear at \$13 ⇒ net $0.97\times13=12.61$m.
Net target: gross $=\frac{net}{1-s}$; $n'P'=V_{pre}+net$, $(n'-n)P'=gross$. RealNetworks: 37.5, $P'=12.50$, 3m shares.
Right $=\frac{P_{after}-X}{k}$ = drop in old price. Quantum 3-for-7 at 6, $P=10$: $P_{after}=8.80$, right 1.20.`),
  B('1', 'Winner’s curse', r`Return per unit bid $=\sum p_s\cdot\text{alloc}_s\cdot r_s$ (zero on the unallocated part; don’t divide by allocation). Sterling: average 15.6%, with allocations 10/30/100%: 1.68%. Break-even in moderate cases: $0.008+0.24x-0.02=0$ ⇒ $x=5\%$. Underpricing keeps uninformed investors in.`),

  // Lecture 2
  B('2', 'Risky zero-coupon debt', r`$$B_0=\frac{E[\min(F,V)]}{1+r_f}\qquad y=\frac F{B_0}-1$$
Spread $=y-r_f$ → nearest rating. Two states, default low: $F=\frac{I(1+r_f)-(1-p)V_L}p$. Equity $=\frac{E[\max(V-F,0)]}{1+r_f}$ = project value − debt.
Arden: 60 raised, 100/54, 5%: $F=72$, $y=20\%$, spread 15% (CC), $E=13.33$.`),
  B('2', 'Seniority', r`Senior paid first; junior gets $\min(F_{jun},\max(0,V-F_{sen}))$. A junior-funded project raises the low-state value: senior bonds gain (e.g. CC → B−); part of the project’s value goes to them. Face value of junior: solve $I_2(1+r_f)=E[\text{junior payoff}]$.`),
  B('2', 'Convertibles', r`Payoff $\max\big(\min(K,V),\frac x{n+x}V\big)$; conversion ratio $=x/$bonds (per €100: $x/(K/100)$). Perfect market: straight and convertible give the same share price $\frac{V+NPV}n$. Bankruptcy costs only matter if the security can default; a low-principal convertible never does.`),

  // Lecture 3
  B('3', 'Effort incentives', r`Own cash: high effort if $\kappa\le E_H[V]-E_L[V]$.
Equity: $\alpha=\frac I{E_H[V]}$, $\kappa\le(1-\alpha)(E_H[V]-E_L[V])$.
Debt: $E_H[\min(F,V)]=I$, $\kappa\le\sum(p_H-p_L)\max(V-F,0)$.
Quiz: 100 in, 125/75 (0.6/0.4) vs 125/75/0 (0.5/0.4/0.1): own 12.5, equity 0.6, debt $F=116.67$ ⇒ 0.83. Price on beliefs, then check incentives.`),
  B('3', 'Asymmetric information', r`Pooled equity $\alpha=I/\overline{E[V]}$; pooled debt $F$ from the average success probability. Good types’ securities underpriced: loss = value under true probabilities − money received. Debt less information-sensitive ⇒ pecking order: internal funds → debt → equity; issuing equity signals a bad type.`),

  // Lecture 4
  B('4', 'NPV and FCF', r`$NPV=\sum_t\frac{E[CF_t]}{(1+r)^t}$; incremental CFs: exclude sunk and unchanged allocated costs; include opportunity costs, cannibalisation.
$$FCF=EBIT(1-\tau)+Dep-CapEx-\Delta NWC$$
$NWC=$ cash + inventory + A/R − A/P (increase = outflow, recovered at the end). CapEx = Δ non-current assets + Dep. Salvage: sale − $\tau$(sale − book). Taxes on EBIT, never on EBIT − interest.`),
  B('4', 'Terminal value', r`$TV_T=\frac{FCF_{T+1}}{r-g}$, a cash flow at $T$, discounted $T$ years. Final-year FCF: $EBIT_T(1-\tau)+Dep_T$ + post-tax PPE + $NWC_T$.`),
  B('4', 'Discount rate', r`$E[R]=r_f+\beta(E[R_M]-r_f)$. Twin firms: $\beta_U=\frac EV\beta_E+\frac DV\beta_D$, relever $\beta_{E'}=\beta_U+\frac{D'}{E'}(\beta_U-\beta_{D'})$. $r_E=r_U+\frac DE(r_U-r_D)$. New business ⇒ twins’ beta, not the firm’s.`),
  B('4', 'APV and WACC', r`$V^L=V^U+PV(DTS)$ + other; DTS$_t=\tau r_DD_{t-1}$, discount at $r_D$ (fixed schedule; perpetual: $\tau D$) or $r_U$ (constant leverage).
$$WACC=\tfrac{E'}{V}r_{E'}+\tfrac{D'}{V}r_{D'}(1-\tau)$$
Constant leverage: $r_U-\frac DV\tau r_D$; APV check $V^L=V^U+\frac{\tau r_D\frac DV V^L}{r_U-g}$; borrow $\frac DV V^L$, buy back shares. Same value; APV for fixed schedules, subsidised loans, distress costs.`),
  B('4', 'Excess cash, upgrade, coupon debt', r`Excess cash out of NWC (financial asset); Δexcess cash not in FCF.
Upgrade: $CF_0=-I+q(\text{Inv}-\text{AP})$; yearly $\Delta EBITDA(1-\tau)+\tau\frac IT$; last year $+(S_1-S_0)(1-\tau)-q(\text{Inv}-\text{AP})$. Office: −570, 123, 233 ⇒ NPV 306.29.
Abbott: $D=$ PV at $r_f$ (113.86), $WACC=\frac{FCF}{E+D}$ = 12.38%, interest $=r_fD$ not coupon; $r_E$ 14.88%, $r_U$ 12.91%, $V^U+\frac{\tau r_fD}{r_U}=513.86$.`),

  // Lecture 5
  B('5', 'Book ahead or wait', r`Book: $\frac{pV}{1+r}-A$ (pay for sure, enjoy with $p$). Wait: $\frac{p(V-L)}{1+r}$ (pay only if you go). Indifferent at $p^*=\frac{A(1+r)}{L}$.
Heli-ski: $A=3000$, $L=4000$, $V=7000$, $p=0.7$, 5%: book 1,666.67, wait 2,000 ⇒ wait; $p^*=0.7875$.`),
  B('5', 'Timing option (Black-Scholes)', r`Invest now: $V-I$. Wait one year: call with $K=I$ on $S_x=V-PV(FCF_1)$, $PV(K)=\frac{K}{1+r_f}$.
$$d_1=\frac{\ln(S_x/PV(K))}{\sigma\sqrt T}+\frac{\sigma\sqrt T}2,\quad C=S_xN(d_1)-PV(K)N(d_2)$$
Invest now only if $V-I>C$. Zenith: $V=40$, $I=35$, 15%, σ 25%, 4%: $S_x=34$, $C=3.54<5$ ⇒ now; $V=36$: $C=1.90>1$ ⇒ wait. Never reject: $C>0$.`),
  B('5', 'Option to abandon', r`Each branch: keep (perpetuity $\frac{R-C}{r}$) or sell next year ($\frac{S}{1+r}$); value $=\max\big(S,\ \sum p_s\max(\text{keep}_s,\tfrac S{1+r})\big)$.
Flowline: 950k, +10%/−3%, costs 900k, $S=750$k, 10%: 1.45 and 0.68 ⇒ 1.07m; +3%/−2% ⇒ sell now, 0.75m.`),
  B('5', 'Guarantee = put', r`Shares plus a buy-back price $K$ in one year: $n(S+P)$, $P=C-S+PV(K)$. AltAir: 1m shares at \$25, $K=25$, 6.18%, σ 30%: $C=3.68$, $P=2.22$ ⇒ \$27.22m.`),
  B('5', 'Wait a year, abandon put, perpetual option', r`Two price states, perpetuity: now $\frac{E[P]}r-I$, wait $\frac{q(P_u/r-I)}{1+r}$. Tablets: 400 vs 636.36 ⇒ wait.
Continuous: $C=S_xN(d_1)-Ke^{-rT}N(d_2)$, $d_1=\frac{\ln(S_x/K)+(r+\sigma^2/2)T}{\sigma\sqrt T}$, $S_x=V-FCF_1e^{-r_k}$. Dealership: $C=1.214>1$ ⇒ wait.
Abandon: $P=Le^{-rT}N(-d_2)-VN(-d_1)$; 60/60, 8 mo, 35.23% ⇒ 6.53.
Perpetual: $\tfrac12\sigma^2\beta(\beta-1)+(r-\delta)\beta-r=0$, $\bar S=\frac{\beta}{\beta-1}K$, $C=(\bar S-K)(S/\bar S)^\beta$; σ, r ↑ ⇒ $\bar S$ ↑; δ ↑ ⇒ $\bar S$ ↓.`),

  // Lecture 6
  B('6', 'Maximum price', r`$V_{AB}=V_A+V_B+\Delta V$; NPV $=\Delta V-(X-E_B)$ ⇒ $X\le V_{AB}-V_A-D_B$. Each firm at its own $r_U=r_f+\beta_U(E[R_M]-r_f)$, $V=\frac{FCF_1}{r-g}$.
Vespo/Airsub: 11.5%, 10.9%; $V_B=736.84$, $V_A=1067.42$, $V_{AB}$ (3%) $=2026.06$ ⇒ $X=858.65$, \$57.24/share; stock: $P_A=28.91$ ⇒ 29.70m shares.`),
  B('6', 'Cash or stock', r`Exchange ratio $=\frac{P_T(1+\pi)}{P_A}$; $P_{post}=\frac{n_AP_A+n_TP_T+S}{n_A+\text{ratio}\cdot n_T}$; bidder ok while ratio $\le\frac{P_T+S/n_T}{P_A}$. Cash: gain $S-\pi n_TP_T$. Stock: target shares synergies/mispricing, defers tax, larger premiums; accounting same (goodwill).`),
  B('6', 'Free-rider problem', r`Small holder tenders only at $P(1+g)$ ⇒ bidder gains 0, loses cost. Large holder $h$: $p\ge\frac{hP-(h-0.5)P(1+g)}{0.5}$. Toehold: $t\cdot Pg=$ cost. Tarcom: £27; 51.6% ⇒ £19.78; toehold 0.714m (7.14%).`),
];

/** Hand-written entries per lecture, followed by the lecture's key facts from the concept bank. */
export const CHEATSHEET: SheetBlock[] = [
  ...BLOCKS.filter(b => b.topic === null),
  ...Object.keys(LECTURES).flatMap(t => [...BLOCKS.filter(b => b.topic === t), keyFacts(BANK, t, 8)]),
];

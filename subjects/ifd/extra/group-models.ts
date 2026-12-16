/* Models behind the group assignments (Investment and Financing Decisions, Group 41): the sequential market entry
   (Real Options Exercises, problem 3) and the option to expand (problem 2: rounds valued as Black-Scholes calls on
   the present value of their inflows), plus the Dixon figures that follow from the report's numbers. Pure functions,
   checked against the report's tables in tests/extra.test.ts. */
import { Phi } from '../../fd/generators';

// ---------------------------------------------------------------------------------------------------------------
// Problem 3: sequential exercise of options
// ---------------------------------------------------------------------------------------------------------------

export type Market = { name: string; I: number; up: number; down: number };
export const MARKETS: Market[] = [
  { name: 'A', I: 100, up: 160, down: 80 },
  { name: 'B', I: 55, up: 140, down: 25 },
  { name: 'C', I: 40, up: 55, down: 40 },
];

/** NPVs of a market at entry (now, after a success, after a failure) and its value of waiting, at rate r, success p.
    A deferred market is entered in year 1 in each state where its NPV at entry is positive. */
export function marketModel(m: Market, r = 0.05, p = 0.5) {
  const now = (p * m.up + (1 - p) * m.down) / (1 + r) - m.I, succ = m.up / (1 + r) - m.I, fail = m.down / (1 + r) - m.I;
  const later = (p * Math.max(succ, 0) + (1 - p) * Math.max(fail, 0)) / (1 + r);
  return { now, succ, fail, later, wait: later - now };
}

/** Value today of entering the markets in `first` now and the others in year 1 only after a success. */
export function strategyValue(first: Market[], deferred: Market[], r = 0.05, p = 0.5) {
  return first.reduce((s, m) => s + marketModel(m, r, p).now, 0) + deferred.reduce((s, m) => s + marketModel(m, r, p).later, 0);
}

/** Every strategy that enters at least one market now, best first. */
export function rankStrategies(ms: Market[], r = 0.05, p = 0.5) {
  const out: { first: Market[]; deferred: Market[]; value: number }[] = [];
  for (let mask = 1; mask < 1 << ms.length; mask++) {
    const first = ms.filter((_, i) => mask & (1 << i)), deferred = ms.filter((_, i) => !(mask & (1 << i)));
    out.push({ first, deferred, value: strategyValue(first, deferred, r, p) });
  }
  return out.sort((x, y) => y.value - x.value);
}

// ---------------------------------------------------------------------------------------------------------------
// Problem 2: option to expand
// ---------------------------------------------------------------------------------------------------------------

export type Round = { year: number; X: number; cf: [number, number, number] };
export const ROUNDS: Round[] = [
  { year: 0, X: 145, cf: [10, 12, 15] },
  { year: 3, X: 250, cf: [20, 24, 30] },
  { year: 6, X: 450, cf: [40, 48, 60] },
];

/** A round: inflows at the investment date (three years, then a perpetuity growing at g), S today, PV(X) at rf. */
export function roundModel(rd: Round, r = 0.15, g = 0.03, rf = 0.05) {
  const tv = rd.cf[2] * (1 + g) / (r - g);
  const atDate = rd.cf[0] / (1 + r) + rd.cf[1] / (1 + r) ** 2 + (rd.cf[2] + tv) / (1 + r) ** 3;
  const S = atDate / (1 + r) ** rd.year, PVX = rd.X / (1 + rf) ** rd.year;
  return { tv, atDate, npvAt: atDate - rd.X, S, PVX, npvq: S / PVX, staticNpv: (atDate - rd.X) / (1 + r) ** rd.year };
}

/** Interest tax shields of a loan B repaid in n equal instalments, interest rd on the balance at the start of each
    year, tax rate tc; present value at rd (a fixed schedule is as risky as the debt). */
export function shieldModel(B: number, rd: number, n: number, tc: number) {
  const ts = Array.from({ length: n }, (_, i) => tc * rd * (B - (B / n) * i));
  return { ts, pv: ts.reduce((s, x, i) => s + x / (1 + rd) ** (i + 1), 0) };
}

/** Black-Scholes call on S with the strike's present value PVX and cumulative volatility v = σ√t. */
export function callPV(S: number, PVX: number, v: number) {
  const d1 = Math.log(S / PVX) / v + v / 2, d2 = d1 - v;
  return { d1, d2, Nd1: Phi(d1), Nd2: Phi(d2), c: S * Phi(d1) - PVX * Phi(d2) };
}

/** Rounds 1 and 2 at volatility σ: round 1 at its NPV plus the call on round 2. */
export function expandModel(sig: number) {
  const r1 = roundModel(ROUNDS[0]), r2 = roundModel(ROUNDS[1]), v = sig * Math.sqrt(3), call = callPV(r2.S, r2.PVX, v);
  return { r1, r2, v, call, value: r1.npvAt + call.c, flex: call.c - (r2.S - r2.PVX), gain: call.c - r2.staticNpv };
}

// ---------------------------------------------------------------------------------------------------------------
// Dixon: figures that follow from the report's results ($000)
// ---------------------------------------------------------------------------------------------------------------

export const DIXON = {
  npv: -1875, lam: 5301, lam15: 4637, lam20: 5965, pvts: 1392, pvtsRA: 1270, rA: 0.1496, tax: 0.48, price: 12000, plant: 10600,
};
/** Expected NPV with the laminate option: base NPV (plus tax shields under bond financing) + p × laminate NPV. */
export const dixonExpected = (p: number, bond: boolean) => DIXON.npv + (bond ? DIXON.pvts : 0) + p * DIXON.lam;
/** NPV gained per $1 less paid: the price minus the lost depreciation tax shield (10 years straight line at r_A). */
export function dixonPerDollar(rA = DIXON.rA, tax = DIXON.tax, life = 10) {
  const annuity = (1 - (1 + rA) ** -life) / rA;
  return { annuity, perDollar: 1 - tax / life * annuity };
}

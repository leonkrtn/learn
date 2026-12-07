/* Shared pieces of the Financial Investments model trainer: random draws, number formatting in the user's decimal
   separator (Settings → Display), answer checking (2 % tolerance, comma and point) and the task building blocks. */
import { numPrefs } from '../../../lib/numfmt';

export type Unit = 'pct' | 'x' | 'eur' | 'n';
export type NumPart = { k: 'num'; q: string; ans: number; unit: Unit; dp: number };
export type McPart = { k: 'mc'; q: string; opts: string[]; correct: number };
export type Part = NumPart | McPart;
/** One exam-style task: the data, the questions and the worked solution (one step per line). */
export type Task = { text: string; parts: Part[]; sol: string[]; hint?: string };
export type TaskType = { key: string; name: string; gen: () => Task };
export type Model = {
  id: string;
  name: string;
  /** Lecture the model belongs to. */
  lecture: string;
  /** Steps at a glance, key formulas and a rule of thumb (HTML). */
  overview: string;
  types: TaskType[];
};
/** A conceptual multiple-choice item: the right answer, distractors and why. */
export type Concept = { q: string; a: string; w: string[]; why: string };

/* ---------- random draws ---------- */
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const ri = (a: number, b: number) => Math.floor(rnd(a, b + 1));
export const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
/** A value on the grid a, a + s, …, b, free of floating-point dust. */
export const grid = (a: number, b: number, s: number) => Number((a + ri(0, Math.round((b - a) / s)) * s).toFixed(10));
export function shuffle<T>(a: readonly T[]): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
export const sample = <T>(a: readonly T[], n: number) => shuffle(a).slice(0, n);
/** Draws until `ok` accepts the parameters (redraw rather than accept an invalid set). */
export function draw<T>(make: () => T, ok: (x: T) => boolean): T {
  for (let i = 0; i < 5000; i++) { const x = make(); if (ok(x)) return x; }
  throw new Error('no valid parameter set');
}

/* ---------- formatting ---------- */
const comma = () => numPrefs().sep === 'comma';
function raw(x: number, d: number): string {
  if (Math.abs(x) < 0.5 * 10 ** -d) x = 0;
  const [i, fr] = Math.abs(x).toFixed(d).split('.');
  const int = i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (x < 0 ? '−' : '') + int + (fr ? '.' + fr : '');
}
const loc = (s: string) => (comma() ? s.replace('.', ',') : s);
/** Fixed decimals. */
export const f = (x: number, d = 2) => (Number.isFinite(x) ? loc(raw(x, d)) : '–');
/** Up to d decimals, trailing zeros dropped (for given data). */
export const g = (x: number, d = 4) => (Number.isFinite(x) ? loc(raw(x, d).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')) : '–');
/** A decimal shown in percent, fixed decimals. */
export const pc = (x: number, d = 2) => f(x * 100, d) + '%';
/** A decimal shown in percent, trailing zeros dropped (for given data). */
export const pg = (x: number, d = 2) => g(x * 100, d) + '%';
/** Euro amount. */
export const eur = (x: number, d = 0) => '€' + f(x, d);
/** Stacked fraction. */
export const FR = (a: string, b: string) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;

/* ---------- answer parsing and checking ---------- */
export function parseNum(input: string): number {
  let s = String(input || '').trim().replace(/[−–]/g, '-').replace(/[€%\s']|months?|contracts?|x$/gi, '');
  if (!s) return NaN;
  let neg = false; const m = s.match(/^\((.*)\)$/); if (m) { neg = true; s = m[1]; }
  const nc = (s.match(/,/g) || []).length, nd = (s.match(/\./g) || []).length;
  if (nc && nd) { if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, ''); }
  else if (nc) s = nc === 1 ? s.replace(',', '.') : s.replace(/,/g, '');
  else if (nd > 1) s = s.replace(/\./g, '');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  const x = parseFloat(s); return neg ? -Math.abs(x) : x;
}
/** Within 2 % of the answer, or within rounding to the shown decimals; percentages also as decimals (12.5 or 0.125). */
export function isOk(p: { ans: number; unit: Unit; dp: number }, x: number): boolean {
  if (!Number.isFinite(x)) return false;
  const tol = Math.max(0.02 * Math.abs(p.ans), 0.5 * 10 ** -p.dp + 1e-12);
  const hit = (y: number) => Math.abs(y - p.ans) <= tol;
  if (hit(x)) return true;
  return p.unit === 'pct' && Math.abs(x) <= 1.5 && hit(x * 100);
}
export const ansStr = (p: NumPart) => (p.unit === 'eur' ? '€' + f(p.ans, p.dp) : f(p.ans, p.dp) + (p.unit === 'pct' ? '%' : ''));

/* ---------- task building blocks ---------- */
/** Numeric part. */
export const num = (q: string, ans: number, unit: Unit = 'x', dp = 4): NumPart => ({ k: 'num', q, ans, unit, dp });
/** Numeric part asking for a rate: `x` is a decimal, the answer is entered in percent (or as a decimal). */
export const pct = (q: string, x: number, dp = 2): NumPart => ({ k: 'num', q, ans: x * 100, unit: 'pct', dp });
/** Multiple choice with shuffled options. */
export function mc(q: string, right: string, wrong: readonly string[]): McPart {
  const opts = shuffle([right, ...wrong]);
  return { k: 'mc', q, opts, correct: opts.indexOf(right) };
}
/** Multiple choice keeping the given order (e.g. Buy / Sell / Do nothing). */
export const mcFixed = (q: string, opts: string[], correct: number): McPart => ({ k: 'mc', q, opts, correct });

/** A task of two conceptual questions from the pool, three distractors each. */
export function conceptTask(pool: readonly Concept[]): Task {
  const items = sample(pool, Math.min(2, pool.length));
  return {
    text: '<p>Choose the best answer.</p>',
    parts: items.map(c => mc(c.q, c.a, sample(c.w, 3))),
    sol: items.map(c => `<b>${c.a}</b> ${c.why}`),
  };
}

/* ---------- HTML ---------- */
export const p = (s: string) => `<p>${s}</p>`;
export const tbl = (head: string[], rows: string[][]) =>
  '<div class="tscroll"><table class="tbl"><thead><tr>' + head.map((h, i) => `<th${i ? ' class="n"' : ''}>${h}</th>`).join('') + '</tr></thead><tbody>' +
  rows.map(r => '<tr>' + r.map((c, i) => `<td${i ? ' class="n"' : ''}>${c}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
export const info = (rows: [string, string][]) =>
  '<table class="tbl info"><tbody>' + rows.map(r => `<tr><th>${r[0]}</th><td class="n">${r[1]}</td></tr>`).join('') + '</tbody></table>';
/** Overview block: numbered steps, formulas, and a rule of thumb. */
export function overview(o: { idea: string; steps: string[]; formulas?: string[]; rule: string; pitfalls?: string[] }): string {
  return `<p>${o.idea}</p><h4>Steps</h4><ol>${o.steps.map(s => `<li>${s}</li>`).join('')}</ol>` +
    (o.formulas ? `<h4>Formulas</h4><ul class="fl">${o.formulas.map(s => `<li>${s}</li>`).join('')}</ul>` : '') +
    `<p class="rule"><b>Rule of thumb.</b> ${o.rule}</p>` +
    (o.pitfalls ? `<h4>Common mistakes</h4><ul>${o.pitfalls.map(s => `<li>${s}</li>`).join('')}</ul>` : '');
}

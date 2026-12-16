/* Investment and Financing Decisions exercise sheets: helpers shared by the case families (./sheet-*.ts). Numbers in
   the text go through F from lib/extra-cases (decimal comma when the user chose it); every answer is computed from the
   case's own inputs. */
import { shuffle } from '@/lib/engine/gen-helpers';
import { F, type CaseQ, type McSub, type NumSub, type UnitSpec } from '@/lib/extra-cases';

export { F };
export type Unit = '$' | '€' | '$m' | '€m' | '$k' | '€k' | 'pct' | 'n' | 'msh';

export const UNITS: Record<Unit, UnitSpec> = {
  '$': { label: '$', pre: '$' }, '€': { label: '€', pre: '€' },
  '$m': { label: '$ m', pre: '$', suf: 'million' }, '€m': { label: '€ m', pre: '€', suf: 'million' },
  '$k': { label: '$ k', pre: '$', suf: 'thousand' }, '€k': { label: '€ k', pre: '€', suf: 'thousand' },
  pct: { label: '%', suf: '%' }, n: { label: '' }, msh: { label: 'm shares', suf: 'million shares' },
};

/** A currency: symbol, units for single amounts, millions and thousands, and money in the text. */
export type Cur = { s: '$' | '€'; u: Unit; m: Unit; k: Unit; one: (x: number, d?: number) => string; mil: (x: number, d?: number) => string };
export function cur(s: string): Cur {
  const sym = s === '€' ? '€' : '$';
  const one = (x: number, d = 2) => (x < 0 ? '−' : '') + sym + F(Math.abs(x), d);
  return { s: sym, u: sym, m: sym === '€' ? '€m' : '$m', k: sym === '€' ? '€k' : '$k', one, mil: (x, d = 2) => one(x, d) + ' million' };
}

/** Up to d decimals, trailing zeros dropped (for inputs such as 0.5 or 12). */
export const Fs = (x: number, d = 2) => { const s = F(x, d); return /[.,]/.test(s) ? s.replace(/[.,]?0+$/, '') : s; };
/** A rate or probability given as a decimal, shown in percent. */
export const Pc = (x: number, d = 2) => Fs(x * 100, d) + '%';
/** Same, with fixed decimals (for results). */
export const Pf = (x: number, d = 2) => F(x * 100, d) + '%';
export const p = (s: string) => '<p>' + s + '</p>';
export const ul = (a: string[]) => '<ul>' + a.map(x => '<li>' + x + '</li>').join('') + '</ul>';
export const b = (s: string) => '<b>' + s + '</b>';
export function table(head: string[], rows: string[][]): string {
  return '<div class="tscroll"><table class="tbl"><thead><tr>' + head.map((h, i) => `<th${i ? ' class="n"' : ''}>${h}</th>`).join('') + '</tr></thead><tbody>' +
    rows.map(r => '<tr>' + r.map((c, i) => (i ? '<td class="n">' : '<th>') + c + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</tbody></table></div>';
}
export const num = (label: string, ans: number, unit: Unit, d?: number): NumSub => ({ k: 'num', label, ans, unit, d });
/** A choice with the right option first in `opts`; the options are shuffled. */
export function mc(opts: string[], label?: string): McSub {
  const order = shuffle(opts.map((_, i) => i));
  return { k: 'mc', label, opts: order.map(i => opts[i]), correct: order.indexOf(0) };
}
/** A choice whose options keep their order (True/False, Yes/No). */
export const mcFixed = (opts: string[], correct: number, label?: string): McSub => ({ k: 'mc', label, opts, correct });
export const tf = (isTrue: boolean): McSub => mcFixed(['True', 'False'], isTrue ? 0 : 1);
export const q = (text: string, subs: CaseQ['subs'], sol: string): CaseQ => ({ text, subs, sol });
export const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
export const PROB_NOTE = 'Rates and probabilities may be entered in percent (12.5) or as decimals (0.125).';
export const inMil = (c: Cur) => `Amounts in millions (enter 10 for ${c.s}10 million).`;

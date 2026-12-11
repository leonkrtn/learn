/* Small helpers shared by the VBA trainer's generators. */
import { VBA } from './vba';

export const ri = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
export function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Rounds to d decimals and returns a number (for generated data, never for display). */
export const rd = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
export const colName = (c: number): string => VBA.colName(c);
export const A1 = (r: number, c: number) => colName(c) + r;
/** Distinct random integers in [a, b]. */
export function distinct(n: number, a: number, b: number): number[] {
  const s = new Set<number>();
  while (s.size < n) s.add(ri(a, b));
  return [...s];
}
/** A normal draw (Box-Muller). */
export function gauss(mu = 0, sd = 1) {
  let u = 0; while (u === 0) u = Math.random();
  return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}
/** Number as VBA prints it (English, no grouping). */
export const vb = (x: number) => VBA.numStr(x);
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const code = (s: unknown) => '<code>' + esc(s) + '</code>';

export const TICKERS = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA', 'JPM', 'BAC', 'KO', 'PEP', 'XOM', 'GE', 'F', 'T', 'V', 'MA', 'SAP', 'ASML', 'NOVO', 'EDP', 'GALP', 'BCP', 'NOS'];
export const NAMES = ['Alice', 'Bruno', 'Carla', 'David', 'Eva', 'Filipe', 'Gina', 'Hugo', 'Ines', 'Joao', 'Klara', 'Luis', 'Marta', 'Nuno', 'Olga', 'Pedro', 'Rita', 'Sara', 'Tiago', 'Vera'];

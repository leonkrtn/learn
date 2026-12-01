// Turns what the calculation lightbox shows (the worked calculation of one part and the type's explanation) into a
// cheatsheet entry: Markdown with $…$ formulas, rendered by lib/rich.ts like every other entry.
import type { CalcStep } from './engine/types';
import type { Explainer } from './explain';

/** Longest body the database accepts for a cheatsheet entry (check on cheat_entries.body). */
export const SHEET_BODY_MAX = 8000;

export type SheetPiece = { id: 'idea' | 'steps' | 'calc' | 'pitfalls' | 'example'; label: string; heading: string; md: string; on: boolean };

/** The calculation as a numbered list, one step per item. */
export const calcMd = (steps: CalcStep[]) => steps.map((s, i) => `${i + 1}. ${s.md.replace(/\s*\n\s*/g, ' ')}`).join('\n');

/** The parts of the lightbox that can go on the cheatsheet; `on` marks the default selection. */
export function sheetPieces(e: Explainer | undefined, steps: CalcStep[] | null): SheetPiece[] {
  const out: SheetPiece[] = [];
  if (e?.idea) out.push({ id: 'idea', label: 'Formulas and idea', heading: 'The idea', md: e.idea, on: true });
  if (e?.steps) out.push({ id: 'steps', label: 'Method step by step', heading: 'Method', md: e.steps, on: !steps?.length });
  if (steps?.length) out.push({ id: 'calc', label: 'This calculation with its numbers', heading: 'Worked calculation', md: calcMd(steps), on: false });
  if (e?.pitfalls) out.push({ id: 'pitfalls', label: 'Common mistakes', heading: 'Common mistakes', md: e.pitfalls, on: true });
  if (e?.example) out.push({ id: 'example', label: 'Worked example', heading: 'Worked example', md: [e.example, e.solution, e.answer ? '**Answer:** ' + e.answer : ''].filter(Boolean).join('\n\n'), on: false });
  return out;
}

/** The entry body for the chosen pieces, each under its own heading (a single piece goes in without one). */
export function sheetBody(pieces: SheetPiece[]): string {
  if (pieces.length === 1) return pieces[0].md.trim();
  return pieces.map(p => `## ${p.heading}\n\n${p.md.trim()}`).join('\n\n');
}

/** One formula of a Markdown text as `lib/rich.ts` renders it: `$$…$$` on its own line, `$…$` inline. */
export type Formula = { tex: string; display: boolean };

/**
 * The formulas of a Markdown text in the order they appear on the page, so the n-th rendered formula (the n-th
 * `.katex` element) maps to the n-th entry. Mirrors renderRich: code blocks hold no formulas, `\$` is a dollar sign.
 */
export function formulasOf(md: string): Formula[] {
  const s = md.replace(/\r\n?/g, '\n').replace(/^(```|~~~)[^\n]*\n([\s\S]*?)\n?\1[ \t]*$/gm, '').replace(/\\\$/g, '\u0001');
  const re = /\$\$([\s\S]+?)\$\$|\$([^\s$](?:[^$\n]*[^\s$])?)\$/g, out: Formula[] = [];
  for (let m = re.exec(s); m; m = re.exec(s)) out.push(m[1] != null ? { tex: m[1].trim(), display: true } : { tex: m[2], display: false });
  return out.map(f => ({ ...f, tex: f.tex.replace(/\u0001/g, '\\$') }));
}

/** The bold label that opens a calculation step ("**Delta hedge:** …"), as a title for the entry. */
export function stepLabel(md: string): string {
  const m = /^\s*\*\*([^*]+?)\*\*/.exec(md);
  return m ? m[1].trim().replace(/:$/, '').trim() : '';
}

/** Entry body for one formula and the user's comment: the formula on its own line, the comment below it. */
export const formulaBody = (tex: string, comment: string) => '$$' + tex + '$$' + (comment.trim() ? '\n\n' + comment.trim() : '');

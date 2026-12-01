import { renderRich } from './rich';

// Explanations per question type, opened from a wrong answer. Each is written once as Markdown with $…$ formulas
// (rendered by lib/rich.ts) in the `ex` template, which splits it at the section markers below.

export const SECTIONS = ['task', 'idea', 'steps', 'example', 'solution', 'answer', 'pitfalls'] as const;
export type Section = (typeof SECTIONS)[number];

/**
 * - task: what the question gives and what it asks for
 * - idea: why the method works
 * - steps: the solution path as a numbered list
 * - example / solution / answer: one fixed worked example, its numbered solution and the result
 * - pitfalls: the typical mistakes as a bullet list
 */
export type Explainer = Record<Section, string>;

/** An explanation, or the key of the type whose explanation applies (same calculation in another format). */
export type ExplainMap = Record<string, Explainer | string>;

/**
 * Template tag for an explanation. Backslashes stay as written (LaTeX), `\`` gives a backtick for inline code,
 * and lines `@task`, `@idea`, `@steps`, `@example`, `@solution`, `@answer`, `@pitfalls` open the sections.
 */
export function ex(strings: TemplateStringsArray, ...values: unknown[]): Explainer {
  const src = euroOutOfMath(String.raw(strings, ...values).replace(/\\`/g, '`'));
  const out: Partial<Explainer> = {};
  let cur: Section | null = null;
  const buf: string[] = [];
  const flush = () => { if (cur) out[cur] = dedent(buf.join('\n')); buf.length = 0; };
  for (const line of src.split('\n')) {
    const m = /^\s*@([a-z]+)\s*$/.exec(line);
    if (m && (SECTIONS as readonly string[]).includes(m[1])) { flush(); cur = m[1] as Section; continue; }
    buf.push(line);
  }
  flush();
  for (const s of SECTIONS) out[s] ??= '';
  return out as Explainer;
}

/** KaTeX has no glyph for €, so an amount that ends a formula moves out of it: `$x = €1{,}200$` becomes `$x =$ €1,200`. */
function euroOutOfMath(s: string): string {
  return s.replace(/\$([^$\n]*?)\s*€\s*([\d.,{}]+)\s*\$/g, (_, head: string, num: string) =>
    (head.trim() ? '$' + head.trim() + '$ ' : '') + '€' + num.replace(/\{,\}/g, ','));
}

function dedent(s: string): string {
  const lines = s.replace(/^\s*\n/, '').replace(/\s+$/, '').split('\n');
  const ind = Math.min(...lines.filter(l => l.trim()).map(l => /^ */.exec(l)![0].length));
  return lines.map(l => l.slice(Number.isFinite(ind) ? ind : 0)).join('\n');
}

/** Follows references to the explanation that applies to a type key. */
export function resolveExplainer(map: ExplainMap, key: string): Explainer | undefined {
  let v = map[key];
  for (let i = 0; typeof v === 'string' && i < 5; i++) v = map[v];
  return typeof v === 'object' ? v : undefined;
}

/** The type key whose own explanation applies to `key` (references followed), or undefined without one. */
export function explainerKey(map: ExplainMap, key: string): string | undefined {
  let k = key;
  for (let i = 0; typeof map[k] === 'string' && i < 5; i++) k = map[k] as string;
  return typeof map[k] === 'object' ? k : undefined;
}

/**
 * A moderator's correction of one section of a type's explanation (table explain_overrides). It replaces the section
 * from code for everyone while `active`; the admin can turn it off, and the code version applies again.
 */
export type ExplainOverride = { subject_slug: string; type_key: string; section: Section; body: string; active: boolean; updated_at: string; updated_by: string | null };

/** Text of a section as the `ex` template would store it: trimmed, € amounts out of formulas. */
export const normalizeSection = (s: string) => euroOutOfMath(s.replace(/\r\n?/g, '\n')).trim();

/** The explanation with the active overrides of its type in place of the sections from code. */
export function withOverrides(e: Explainer | undefined, typeKey: string | undefined, overrides: readonly ExplainOverride[]): Explainer | undefined {
  if (!e || !typeKey) return e;
  const own = overrides.filter(o => o.active && o.type_key === typeKey && (SECTIONS as readonly string[]).includes(o.section) && o.body.trim());
  if (!own.length) return e;
  const out = { ...e };
  for (const o of own) out[o.section] = normalizeSection(o.body);
  return out;
}

/** Headings of the sections as the lightbox shows them; `calc` is the calculation with the question's own numbers. */
export const SECTION_LABELS: Record<Section | 'calc', string> = {
  task: 'What the question asks',
  idea: 'The idea',
  steps: 'General method',
  example: 'Worked example',
  solution: 'Solution of the example',
  answer: 'Answer of the example',
  pitfalls: 'Common mistakes',
  calc: 'The calculation with the question’s numbers',
};

/** What keeps a corrected section from showing like the others: formula errors and the list each section needs. */
export function sectionProblems(section: Section, body: string): string[] {
  const out: string[] = [];
  const text = body.trim();
  if (!text) return ['The section is empty.'];
  if ((section === 'steps' || section === 'solution') && !/^1\. /m.test(text)) out.push('Write it as a numbered list (1. …, 2. …).');
  if (section === 'pitfalls' && !/^- /m.test(text)) out.push('Write it as a bullet list (- …).');
  for (const line of normalizeSection(text).split('\n')) {
    const h = renderRich(line);
    if (h.includes('katex-error')) { out.push(`Formula error in: ${line.trim().slice(0, 80)}`); continue; }
    if (/\$[^\s$]/.test(h.replace(/<[^>]+>/g, '').replace(/\$\d/g, ''))) out.push(`Unpaired $ in: ${line.trim().slice(0, 80)}`);
  }
  return out;
}

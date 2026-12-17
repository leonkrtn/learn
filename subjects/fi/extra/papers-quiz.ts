/* Question building for the paper trainer: multiple choice in four directions, matching boards and recall
   (authors and year typed in, checked tolerantly). Pure functions, so tests/extra.test.ts can run them. */
import { LECTURE_NAMES, PAPERS, type Paper } from './papers';

export const shuffle = <T>(a: readonly T[]): T[] => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

/** Papers of the chosen lectures (all papers when none is chosen). */
export const poolOf = (lectures: readonly string[]): Paper[] =>
  lectures.length ? PAPERS.filter(p => lectures.includes(p.lecture)) : PAPERS.slice();

/** n papers of the pool in random order; the pool repeats (reshuffled) when it is shorter than n. */
export function drawPapers(pool: readonly Paper[], n: number): Paper[] {
  const out: Paper[] = [];
  while (out.length < n && pool.length) out.push(...shuffle(pool).slice(0, n - out.length));
  return out;
}

/* ---------- multiple choice ---------- */

export type McKind = 'finding' | 'paper' | 'about' | 'lecture';
export const MC_KINDS: { kind: McKind; label: string }[] = [
  { kind: 'finding', label: 'Paper → finding' },
  { kind: 'paper', label: 'Finding → paper' },
  { kind: 'about', label: 'Paper → what it studied' },
  { kind: 'lecture', label: 'Paper → lecture' },
];
export type McQ = {
  kind: McKind;
  paper: Paper;
  /** Question text (HTML). */
  q: string;
  opts: string[];
  /** Paper behind each option (null for lecture options). */
  optPaper: (Paper | null)[];
  correct: number;
};

/** Three other papers as distractors: up to two from the same lecture (the hard ones), the rest from elsewhere. */
function distractors(p: Paper, field: (x: Paper) => string): Paper[] {
  const seen = new Set([field(p)]);
  const ok = (x: Paper) => x.id !== p.id && !seen.has(field(x)) && (seen.add(field(x)), true);
  const same = shuffle(PAPERS.filter(x => x.lecture === p.lecture)).filter(ok).slice(0, 2);
  const other = shuffle(PAPERS.filter(x => x.lecture !== p.lecture)).filter(ok);
  return [...same, ...other].slice(0, 3);
}

export function makeMc(p: Paper, kind: McKind): McQ {
  if (kind === 'lecture') {
    const ids = [p.lecture, ...shuffle(Object.keys(LECTURE_NAMES).filter(l => l !== p.lecture)).slice(0, 3)];
    const order = shuffle(ids);
    return {
      kind, paper: p,
      q: `In which lecture was <b>${p.cite}</b> discussed?`,
      opts: order.map(l => `Lecture ${l}: ${LECTURE_NAMES[l]}`),
      optPaper: order.map(() => null),
      correct: order.indexOf(p.lecture),
    };
  }
  const field = kind === 'finding' ? (x: Paper) => x.short : kind === 'about' ? (x: Paper) => x.about : (x: Paper) => x.cite;
  const papers = shuffle([p, ...distractors(p, field)]);
  const q = kind === 'finding' ? `What did <b>${p.cite}</b> find?`
    : kind === 'about' ? `What did <b>${p.cite}</b> study?`
    : `Which paper found this?<span class="quote">${p.short}</span>`;
  return { kind, paper: p, q, opts: papers.map(field), optPaper: papers, correct: papers.indexOf(p) };
}

/* ---------- matching ---------- */

export type MatchBy = 'finding' | 'topic';
export type Board = {
  by: MatchBy;
  papers: Paper[];
  /** Right-hand column: indices into `papers`, shuffled. */
  right: number[];
};
export const boardText = (b: Board, i: number) => (b.by === 'topic' ? b.papers[i].topic : b.papers[i].short);

/** A board of up to `size` papers whose right-hand texts all differ. */
export function makeBoard(papers: readonly Paper[], by: MatchBy): Board {
  const seen = new Set<string>(), ps: Paper[] = [];
  for (const p of papers) { const t = by === 'topic' ? p.topic : p.short; if (!seen.has(t)) { seen.add(t); ps.push(p); } }
  return { by, papers: ps, right: shuffle(ps.map((_, i) => i)) };
}

/* ---------- recall: authors and year ---------- */

const STOP = new Set(['and', 'et', 'al', 'und', 'the']);
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Words of letters only, accents dropped: "De Bondt & Thaler" → ["de", "bondt", "thaler"]. */
export const words = (s: string) => fold(s).split(/[^a-z]+/).filter(Boolean);

function lev(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
/** One typo is forgiven in names of five letters or more. */
const close = (typed: string, name: string) => typed === name || (name.length >= 5 && lev(typed, name) <= 1);

/**
 * Where a surname appears among the typed words: its words in a row ("de bondt") or written as one ("debondt",
 * "santaclara"). Returns the positions it covers, or null.
 */
function find(typed: string[], surname: string): number[] | null {
  const sw = words(surname), joined = sw.join(''), eq = close;
  for (let i = 0; i < typed.length; i++) {
    if (eq(typed[i], joined)) return [i];
    if (sw.length > 1 && i + sw.length <= typed.length && sw.every((w, k) => eq(typed[i + k], w))) return sw.map((_, k) => i + k);
  }
  return null;
}

/**
 * The authors are right when every surname is there (any order, separators and initials ignored, one typo per
 * long name) and nothing else is: no surname of another paper and no other word of three letters or more.
 * "et al." stands for the co-authors of a paper with three or more authors, after the first author's name.
 */
export function authorsOk(p: Paper, input: string): boolean {
  const typed = words(input);
  if (!typed.length) return false;
  const used = new Set<number>();
  const etAl = p.authors.length >= 3 && typed.includes('et') && typed.includes('al');
  for (const [k, a] of p.authors.entries()) {
    const at = find(typed, a);
    if (!at) { if (etAl && k > 0) continue; return false; }
    at.forEach(i => used.add(i));
  }
  return typed.every((t, i) => used.has(i) || STOP.has(t) || t.length < 3);
}

export const yearOk = (p: Paper, input: string) => {
  const y = Number((input.match(/\d{4}/) || [''])[0]);
  return y === p.year || !!p.altYears?.includes(y);
};

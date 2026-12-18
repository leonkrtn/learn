/* Drawing and checking catalogue questions: pure functions, so tests/extra.test.ts can run them. */
import { shuffle } from '../core';
import { CATALOG } from './index';
import { PINNED, type CatQ } from './types';

/** Options in the order shown: True/False stays as is; multiple choice is shuffled with "None of the above" and
    "It cannot be determined" kept last, as on the paper. */
export function present(q: CatQ): { opts: string[]; correct: number } {
  if (q.kind === 'tf') return { opts: q.opts.slice(), correct: q.correct };
  const idx = q.opts.map((_, i) => i);
  const order = [...shuffle(idx.filter(i => !PINNED.test(q.opts[i]))), ...idx.filter(i => PINNED.test(q.opts[i]))];
  return { opts: order.map(i => q.opts[i]), correct: order.indexOf(q.correct) };
}

/** Per question: times answered right and wrong, and whether the last answer was right. */
export type Stat = { r: number; w: number; last: 0 | 1 };
export type Stats = Record<string, Stat>;
export type Only = 'all' | 'new' | 'missed';

export function record(stats: Stats, id: string, ok: boolean): Stats {
  const s = stats[id] ?? { r: 0, w: 0, last: 0 };
  return { ...stats, [id]: { r: s.r + (ok ? 1 : 0), w: s.w + (ok ? 0 : 1), last: ok ? 1 : 0 } };
}

/** Questions of the chosen lectures (all when none is chosen) and kinds, narrowed to those never answered right
    ('new') or answered wrong last time ('missed') and, when `starred` is given, to the starred subchapters. */
export function poolOf(lectures: readonly string[], kinds: readonly CatQ['kind'][], only: Only, stats: Stats, starred?: readonly string[] | null): CatQ[] {
  return CATALOG.filter(q => (!lectures.length || lectures.includes(q.lecture)) && kinds.includes(q.kind) && (
    only === 'all' ? true : only === 'new' ? !stats[q.id]?.r : stats[q.id]?.last === 0) &&
    (!starred || starred.includes(topicKey(q.lecture, q.topic))));
}

/** A subchapter: a topic within its lecture (the same topic name may appear in two lectures). */
export const topicKey = (lecture: string, topic: string) => `${lecture}|${topic}`;

/** Every subchapter of the catalogue, by key. */
export const TOPIC_KEYS: ReadonlySet<string> = new Set(CATALOG.map(q => topicKey(q.lecture, q.topic)));

/** Starred subchapters toggled on or off, in catalogue order. */
export function toggleStar(stars: readonly string[], key: string): string[] {
  const next = new Set(stars);
  if (next.has(key)) next.delete(key); else next.add(key);
  return [...TOPIC_KEYS].filter(k => next.has(k));
}

/** Reads stored stars, keeping only subchapters that still exist. */
export function parseStars(raw: string | null): string[] {
  try {
    const a = JSON.parse(raw || '[]');
    return Array.isArray(a) ? [...TOPIC_KEYS].filter(k => a.includes(k)) : [];
  } catch { return []; }
}

/** Questions answered right at least once, of a list. */
export const known = (qs: readonly CatQ[], stats: Stats) => qs.filter(q => (stats[q.id]?.r ?? 0) > 0).length;

/** Reads stored stats, keeping only well-formed entries. */
export function parseStats(raw: string | null): Stats {
  try {
    const o = JSON.parse(raw || '{}');
    const out: Stats = {};
    for (const [k, v] of Object.entries(o as Record<string, Stat>)) {
      if (v && Number.isFinite(v.r) && Number.isFinite(v.w)) out[k] = { r: v.r, w: v.w, last: v.last ? 1 : 0 };
    }
    return out;
  } catch { return {}; }
}

/** Plain text of an HTML question, for the search in the list. */
export const plain = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').toLowerCase();

/* The whole theory catalogue: every lecture's sections flattened into questions with stable ids. */
import { L1 } from './l1';
import { L2 } from './l2';
import { L3 } from './l3';
import { L4 } from './l4';
import { L5 } from './l5';
import { L6 } from './l6';
import type { CatQ, Section } from './types';

export { LECTURE_NAMES } from '../papers';
export type { CatQ } from './types';

/** FNV-1a of the text, base 36: short and stable. */
function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

const BY_LECTURE: [string, Section[]][] = [['1', L1], ['2', L2], ['3', L3], ['4', L4], ['5', L5], ['6', L6]];

export const CATALOG: CatQ[] = BY_LECTURE.flatMap(([lecture, sections]) => sections.flatMap(s => s.items.map((d): CatQ => {
  const base = { lecture, topic: s.topic, q: d.q, why: d.why, id: lecture + '.' + hash(d.q) };
  return d.kind === 'tf'
    ? { ...base, kind: 'tf', opts: ['True', 'False'], correct: d.a ? 0 : 1 }
    : { ...base, kind: 'mc', opts: d.opts, correct: 0 };
})));

/** Topics of a lecture, in the order of the slides. */
export const topicsOf = (lecture: string): string[] => [...new Set(CATALOG.filter(q => q.lecture === lecture).map(q => q.topic))];

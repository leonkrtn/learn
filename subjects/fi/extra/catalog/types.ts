/* Question catalogue of Financial Investments: the theory questions of part I of the exam (true/false and
   multiple choice with five options), written from the lecture slides. Each lecture file lists its questions by
   topic with the helpers below; the first option of a multiple-choice question is the right one (the app shuffles
   them, keeping "None of the above" and "It cannot be determined" last, as on the paper). */

export type Draft =
  | { kind: 'tf'; q: string; a: boolean; why: string }
  | { kind: 'mc'; q: string; opts: string[]; why: string };

export type Section = { topic: string; items: Draft[] };

/** A true statement. */
export const T = (q: string, why: string): Draft => ({ kind: 'tf', q, a: true, why });
/** A false statement. */
export const F = (q: string, why: string): Draft => ({ kind: 'tf', q, a: false, why });
/** Multiple choice: the right option first, then the wrong ones. */
export const M = (q: string, opts: string[], why: string): Draft => ({ kind: 'mc', q, opts, why });

/** One question of the catalogue, as the app shows it. */
export type CatQ = {
  /** Stable id from the lecture and the question text, so stored progress survives reordering. */
  id: string;
  lecture: string;
  topic: string;
  kind: 'tf' | 'mc';
  /** Question (HTML). */
  q: string;
  /** Options in source order: True/False, or the right option first. */
  opts: string[];
  correct: number;
  /** Why the answer is right (HTML). */
  why: string;
};

/** Options that stay at the end of the list when the others are shuffled. */
export const PINNED = /^(None of the|It cannot be determined|All of the above)/;

/* Investment and Financing Decisions exercise sheets: every exercise of the problem sets, practice exercises, sample
   exam and sample quiz as a case family with fresh numbers, grouped by the sheet it comes from. */
import type { Case } from '@/lib/extra-cases';
import * as B from './sheet-budgeting';
import * as E from './sheet-exam';
import * as Fin from './sheet-financing';

export type Family = { id: string; name: string; gen: () => Case };
export type Sheet = { id: string; name: string; families: Family[] };

const fam = (id: string, name: string, gen: () => Case): Family => ({ id, name, gen });

export const SHEETS: Sheet[] = [
  { id: 'eq', name: 'Debt and equity financing (PE-DebtEquity-A)', families: [
    fam('eq.ipo', '1. AquaVibe: the cost of an IPO', Fin.caseIpo),
    fam('eq.rights', '2. MacKenzie Corp: rights issue', Fin.caseRights),
    fam('eq.winners', '3. A broker’s promise: the winner’s curse', Fin.caseWinners),
  ] },
  { id: 'wk2', name: 'Practice exercises, week 2', families: [
    fam('debt.arden', '1. A tale of two bonds', Fin.caseArden),
    fam('debt.bluepeak', '2. Debt today, equity tomorrow?', Fin.caseBluePeak),
    fam('inc.effort', '3. To toil or not to toil', Fin.caseEffort),
  ] },
  { id: 'ps3', name: 'Problem Set 3', families: [
    fam('ps3.hotel', '1. High stakes in hospitality', Fin.caseHotel),
    fam('ps3.msc', '2. Is pursuing an MSc a positive-NPV project?', Fin.caseMsc),
  ] },
  { id: 'ps4', name: 'Problem Set 4', families: [
    fam('ps4.fcf', '1. FCF calculation with excess cash', B.caseFcfCash),
    fam('ps4.office', '2. The Office: upgrading a plant', B.caseUpgrade),
    fam('ps4.abbott', '3. Abbott Industries: WACC and APV', B.caseAbbott),
  ] },
  { id: 'ro', name: 'Practice exercises: real options', families: [
    fam('ro.ski', '1. To book or not to book?', B.caseSki),
    fam('ro.entry', '2. Strategic entry decision', B.caseEntry),
    fam('ro.abandon', '3. Flowline Supply Co.', B.caseAbandon),
    fam('ro.offer', '4. Evaluating an acquisition offer', B.caseGuarantee),
  ] },
  { id: 'ma', name: 'Practice exercises: mergers and acquisitions', families: [
    fam('ma.synergy', '1. Intergalactic merger', E.caseSynergy),
    fam('ma.storm', '2. In the eye of the storm', E.caseStorm),
    fam('ma.raptor', '3. When raptors unite', E.caseRaptor),
  ] },
  { id: 'exam', name: 'Sample exam problems', families: [
    fam('exam.sky', 'Problem 1: SkyHaven Airways', E.caseSky),
    fam('exam.startup', 'Problem 2: green and flashy startups', E.caseStartup),
  ] },
  { id: 'short', name: 'Sample exam short questions (part B)', families: [
    fam('short.rights', 'Short question 1: AlphaSteel rights issue', E.caseRightsMn),
    fam('short.wait', 'Short question 2: Medigenix, invest now or wait', E.caseWait),
  ] },
  { id: 'quiz', name: 'Sample quiz questions', families: [
    fam('quiz.tf', 'Questions 1–10: true or false, IPO and rights', E.caseQuiz),
    fam('quiz.ilex', 'Questions 11–14: Ilex free cash flow exercise', E.caseIlex),
  ] },
];

export const FAMILIES: Family[] = SHEETS.flatMap(s => s.families);

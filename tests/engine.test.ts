import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gradeQuestion, isOk, parseNum } from '../lib/engine/grade';
import { CycleBag, pickAdaptive } from '../lib/engine/select';
import { SUBJECTS } from '../subjects';
import { allTypes } from '../lib/subject';
import { canRepeat, sameWithNewNumbers } from '../lib/engine/repeat';
import type { Question } from '../lib/engine/types';
import { SET_SIZE, drawItems, goTo, insertRepeat, isSeen, isUsable, poolKey, type QSet } from '../lib/engine/sets';
import fvcs from '../subjects/fvcs';
import { BANK } from '../subjects/fvcs/concepts';
import { BANK as FV_BANK } from '../subjects/fv/concepts';
import { BANK as FI_BANK } from '../subjects/fi/concepts';
import { BANK as IFD_BANK } from '../subjects/ifd/concepts';
import { BANK as FD_BANK } from '../subjects/fd/concepts';
import { BANK as PIF_BANK } from '../subjects/pif/concepts';
import { binom, bs, impliedVol, Phi } from '../subjects/fd/generators';
import { renderRich } from '../lib/rich';
import { clearRating, ratingOf, RATING_NAMES, solveFace } from '../subjects/ifd/generators';
import { bsPV } from '../subjects/ifd/gen5';
import fi from '../subjects/fi';
import pif from '../subjects/pif';
import { colL, normSInv, taxOf, code } from '../subjects/pif/generators';
import fv from '../subjects/fv';
import { impliedReturn, rateOf } from '../subjects/fv/gen4';
import { ILLIQ, L8_apv } from '../subjects/fv/gen8';

const BANKS: Record<string, typeof BANK> = { fvcs: BANK, fv: FV_BANK, fi: FI_BANK, ifd: IFD_BANK, fd: FD_BANK, pif: PIF_BANK };

test('parseNum accepts comma and point formats', () => {
  const cases: [string, number][] = [
    ['12,5', 12.5], ['12.5', 12.5], ['-3,25', -3.25], ['(1.234,56)', -1234.56], ['1,234.56', 1234.56],
    ['1.234.567', 1234567], ['€ 2 500,5', 2500.5], ['−7,1', -7.1], ['12.5%', 12.5], ['0,125', 0.125], ['45 million', 45], ['3.2m', 3.2],
  ];
  for (const [s, x] of cases) assert.equal(parseNum(s), x, s);
  assert.ok(Number.isNaN(parseNum('')));
  assert.ok(Number.isNaN(parseNum('abc')));
});

test('isOk: 2% band with absolute floors, percent as fraction', () => {
  assert.ok(isOk(100, 'm', 102));
  assert.ok(!isOk(100, 'm', 102.1));
  assert.ok(isOk(0.3, 'eur', 0.31));
  assert.ok(!isOk(0.3, 'eur', 0.312));
  assert.ok(isOk(12.5, 'pct', 0.125));
  assert.ok(isOk(1.2, 'pct', 1.25));
  assert.ok(!isOk(1.2, 'pct', 1.26));
  assert.ok(!isOk(5, 'm', NaN));
});

test('every generator of every subject runs 400 times with finite answers', () => {
  for (const mod of Object.values(SUBJECTS)) {
  const fvcs = mod;
  const ctx = { bank: BANKS[mod.slug] };
  for (const t of mod.types) {
    for (let i = 0; i < 400; i++) {
      const q = t.gen(ctx);
      assert.equal(fvcs.typeKeyOf(q.fam), t.key, t.key + ' produced ' + q.fam);
      assert.ok(q.parts.length > 0, t.key + ' has no parts');
      for (const p of q.parts) {
        if (p.type === 'num') assert.ok(Number.isFinite(p.ans), t.key + ': ' + p.prompt);
        else assert.ok(p.correct >= 0 && p.correct < p.options.length, t.key + ': bad correct index');
      }
      assert.ok(!/NaN|undefined|Infinity/.test(q.html + q.parts.map(p => 'prompt' in p ? p.prompt : '').join('')), t.key + ' text: ' + q.html.slice(0, 200));
    }
  }
  }
});

test('grading the generated solutions scores full marks', () => {
  for (const mod of Object.values(SUBJECTS)) for (const t of mod.types) {
    const fvcs = mod;
    const q = t.gen({ bank: BANKS[mod.slug] });
    const answers = Object.fromEntries(q.parts.map((p, i) => [i, p.type === 'num' ? p.ans.toFixed(8).replace('.', ',') : p.correct]));
    const g = gradeQuestion(q, answers, fvcs.tolerance);
    assert.equal(g.c, g.a, t.key + ' ' + JSON.stringify(q.parts.map(p => p.type === 'num' ? p.ans : p.correct)));
  }
});

test('FI problem sets: every type runs 400 times, A–E options are distinct and the solution scores full marks', () => {
  const sets = fi.problemSets!;
  assert.deepEqual(sets.map(p => p.id), ['1', '2', '3', '4', '5', '6']);
  const keys = sets.flatMap(p => p.types.map(t => t.key));
  assert.equal(new Set(keys).size, keys.length, 'duplicate problem-set keys');
  for (const p of sets) {
    assert.ok(p.types.some(t => t.fromPs) && p.types.some(t => !t.fromPs), 'PS ' + p.id + ' needs both groups');
    for (const t of p.types) {
      assert.equal(t.topic, p.topic);
      for (let i = 0; i < 400; i++) {
        const q = t.gen({ bank: FI_BANK });
        assert.equal(q.fam, t.key, t.key + ' produced ' + q.fam);
        assert.equal(fi.typeKeyOf(q.fam), t.key, t.key + ' maps to another type');
        assert.ok(q.solution && !/NaN|undefined|Infinity/.test(q.solution), t.key + ' solution: ' + (q.solution || '').slice(0, 200));
        assert.ok(!/NaN|undefined|Infinity/.test(q.html + q.parts.map(x => 'prompt' in x ? x.prompt : '').join('')), t.key + ' text: ' + q.html.slice(0, 200));
        for (const x of q.parts) {
          if (x.type === 'num') { assert.ok(Number.isFinite(x.ans), t.key + ': ' + x.prompt); continue; }
          assert.ok(x.correct >= 0 && x.correct < x.options.length, t.key + ': bad correct index');
          assert.equal(new Set(x.options).size, x.options.length, t.key + ' repeats an option: ' + x.options.join(' | '));
          assert.ok(!x.options.some(o => /NaN|undefined|Infinity/.test(o)), t.key + ' option text');
          if (x.type === 'mc' && !x.tf && q.parts.length === 1) assert.ok(x.options.length >= 4 && x.options.length <= 5, t.key + ' has ' + x.options.length + ' options');
        }
        const answers = Object.fromEntries(q.parts.map((x, j) => [j, x.type === 'num' ? x.ans.toFixed(8).replace('.', ',') : x.correct]));
        const g = gradeQuestion(q, answers, fi.tolerance);
        assert.equal(g.c, g.a, t.key);
      }
    }
  }
});

test('problem sets of every subject: unique keys, solutions, distinct options, full marks for the solution', () => {
  for (const mod of Object.values(SUBJECTS)) {
    const sets = mod.problemSets || [];
    const keys = sets.flatMap(p => p.types.map(t => t.key));
    assert.equal(new Set([...keys, ...mod.types.map(t => t.key)]).size, keys.length + mod.types.length, mod.slug + ': duplicate keys');
    for (const p of sets) for (const t of p.types) for (let i = 0; i < 300; i++) {
      const q = t.gen({ bank: BANKS[mod.slug] });
      assert.equal(q.fam, t.key, t.key + ' produced ' + q.fam);
      assert.equal(mod.typeKeyOf(q.fam), t.key);
      assert.ok(q.solution && !/NaN|undefined|Infinity/.test(q.solution), t.key + ' solution');
      assert.ok(!/NaN|undefined|Infinity/.test(q.html + q.parts.map(x => 'prompt' in x ? x.prompt : '').join('')), t.key + ' text');
      for (const x of q.parts) {
        if (x.type === 'num') { assert.ok(Number.isFinite(x.ans), t.key + ': ' + x.prompt); continue; }
        assert.ok(x.correct >= 0 && x.correct < x.options.length, t.key + ': bad correct index');
        assert.equal(new Set(x.options).size, x.options.length, t.key + ' repeats an option: ' + x.options.join(' | '));
      }
      const answers = Object.fromEntries(q.parts.map((x, j) => [j, x.type === 'num' ? x.ans.toFixed(8).replace('.', ',') : x.correct]));
      const g = gradeQuestion(q, answers, mod.tolerance);
      assert.equal(g.c, g.a, t.key);
    }
  }
});

test('IFD reproduces the quiz and lecture numbers', () => {
  // Arden: €60m raised, 100 or 54 equally likely, r_f 5% → face 72, spread 15% → CC; after the junior issue → B-.
  const F = solveFace([100, 54], [0.5, 0.5], 60 * 1.05);
  assert.ok(Math.abs(F - 72) < 1e-6);
  assert.equal(RATING_NAMES[ratingOf(72 / 60 - 1 - 0.05)], 'CC');
  const B1 = (0.5 * 72 + 0.5 * 62) / 1.05;
  assert.equal(RATING_NAMES[ratingOf(72 / B1 - 1 - 0.05)], 'B-');
  // Additional material, Meridian: spread 5.42% → B.
  assert.equal(RATING_NAMES[ratingOf(0.0542)], 'B');
  assert.ok(clearRating(0.15) && clearRating(0.0542));
  // BluePeak: straight debt face value 250.
  assert.ok(Math.abs(solveFace([700, 400, 200], [0.3, 0.6, 0.1], 245) - 250) < 1e-6);
  // Effort with debt: 0.6F + 0.4·75 = 100.
  assert.ok(Math.abs(solveFace([125, 75, 0], [0.6, 0.4, 0], 100) - 116.6667) < 1e-3);
  // Real options quiz. Heli-skiing: book 1,666.67, wait 2,000, indifferent at 0.7875.
  const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) < tol, `${what}: ${a} vs ${b}`);
  near(0.7 * 7000 / 1.05 - 3000, 1666.67, 0.01, 'book'); near(0.7 * 3000 / 1.05, 2000, 1e-9, 'wait'); near(3000 * 1.05 / 4000, 0.7875, 1e-12, 'p*');
  // Zenith: enter now (5 > 3.54); with V = 36 postpone (1 < 1.90).
  near(bsPV(34, 35 / 1.04, 0.25, 1).c, 3.54, 0.005, 'Zenith 40'); near(bsPV(30.6, 35 / 1.04, 0.25, 1).c, 1.90, 0.005, 'Zenith 36');
  // Flowline: 1.07 and 0.75 (sell today).
  const flow = (u: number, d: number) => Math.max(0.75, 0.5 * Math.max((0.95 * (1 + u) - 0.9) / 0.1, 0.75 / 1.1) + 0.5 * Math.max((0.95 * (1 - d) - 0.9) / 0.1, 0.75 / 1.1));
  near(flow(0.1, 0.03), 1.07, 0.005, 'Flowline'); near(flow(0.03, 0.02), 0.75, 1e-9, 'Flowline 2');
  // AltAir: 1m shares at 25 plus a put at 25, 6.18%, 30% → 27.22.
  near(25 + bsPV(25, 25 / 1.0618, 0.3, 1).p, 27.22, 0.005, 'AltAir');
});

test('FD reproduces the lecture and problem set 1 numbers', () => {
  const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) < tol, `${what}: ${a} vs ${b}`);
  // Lecture: one-period call, S0 = 100, u = 1.2712, d = 0.8521, r = 6.18%, X = 110 → 8.07.
  near(binom({ S: 100, X: 110, n: 1, u: 1.2712, d: 0.8521, growth: 1.0618, disc: 1 / 1.0618 }).V[0][0], 8.07, 0.01, 'one period');
  // Lecture: American put, u = 1.1752, d = 0.8857, r = 3.04%, X = 110 → 11.79, exercised at the down node.
  const am = binom({ S: 100, X: 110, n: 2, u: 1.1752, d: 0.8857, growth: 1.0304, disc: 1 / 1.0304, put: true, american: true });
  near(am.V[0][0], 11.79, 0.01, 'American put'); assert.ok(am.ex[1][1] && !am.ex[1][0]);
  // Lecture: four periods, u = 1.1, d = 0.95, r = 5%, X = 120: the slide rounds π to 0.67 and gets 6.5; exactly π = 2/3 and 6.39.
  near(binom({ S: 100, X: 120, n: 4, u: 1.1, d: 0.95, growth: 1.05, disc: 1 / 1.05 }).V[0][0], 6.39, 0.005, 'four periods');
  // Hull's textbook values: S = 42, X = 40, r = 10%, σ = 20%, T = 0.5 → c = 4.76, p = 0.81.
  const h = bs(42, 40, 0.5, 0.1, 0.2); near(h.c, 4.76, 0.005, 'BS call'); near(h.p, 0.81, 0.005, 'BS put');
  near(impliedVol(h.c, 42, 40, 0.5, 0.1), 0.2, 1e-4, 'implied vol'); near(Phi(1.96), 0.975, 1e-4, 'Phi');
  // PS1 2A: put interval for strike 15 → 6.70 to 7.30.
  near(4 - 12 + 15 * Math.exp(-0.02), 6.70, 0.01, 'p ask'); near(4.6 - 12 + 15 * Math.exp(-0.02), 7.30, 0.01, 'p bid');
  // PS1 6: real-world 20.2%, risk-neutral 18.6%.
  const T = 3 / 52, sq = 0.4 * Math.sqrt(T);
  near(Phi((Math.log(11 / 12) + (0.2 - 0.08) * T) / sq), 0.202, 0.001, 'real-world'); near(bs(11, 12, T, 0.1, 0.4).Nd2, 0.186, 0.001, 'risk-neutral');
  // PS1 7, 8 and 9: lead product 861.66, Nokia K 822.16, α 11.34.
  near(1000 * Math.exp(-0.15) + bs(500, 300, 3, 0.05, 0.03 * Math.sqrt(52), -0.04).p, 861.66, 0.05, 'lead');
  const nk = bs(10, 10, 2 / 12, 0.04, 0.5); near(950 / (Math.exp(-0.04 / 6) + (nk.c + nk.p) / 10), 822.16, 0.05, 'Nokia');
  near((950 - 900 * Math.exp(-0.04 / 6)) / bs(5, 10, 2 / 12, 0.04, 0.6).p, 11.34, 0.01, 'alpha');
});

test('suggested cheatsheets: known lectures, unique titles, formulas that KaTeX can render', () => {
  for (const mod of Object.values(SUBJECTS)) {
    const blocks = mod.cheatsheet || [];
    assert.ok(blocks.length > 5, mod.slug + ' has no suggested cheatsheet');
    assert.equal(new Set(blocks.map(b => b.title)).size, blocks.length, mod.slug + ': duplicate titles');
    for (const b of blocks) {
      assert.ok(b.topic === null || mod.topics.some(t => t.id === b.topic), mod.slug + ': unknown lecture ' + b.topic);
      const html = renderRich(b.body);
      assert.ok(!/katex-error/.test(html), mod.slug + ' / ' + b.title + ': ' + (html.match(/katex-error[^>]*>([^<]*)/)?.[1] || ''));
      // Every $ left in the text must be an escaped dollar sign (\$) of the source, not a formula that failed to render.
      const dollars = (html.replace(/<[^>]+>/g, '').match(/\$/g) || []).length, escaped = (b.body.match(/\\\$/g) || []).length;
      assert.equal(dollars, escaped, mod.slug + ' / ' + b.title + ': unrendered $');
    }
  }
});

test('mock exam has the real structure and 20 points', () => {
  for (let i = 0; i < 50; i++) {
    const ex = fvcs.mock!.build({ bank: BANK });
    assert.deepEqual(ex.parts.map(p => p.qs.length), [2, 3, 8, 3]);
    const pts = ex.parts.reduce((s, p) => s + p.qs.reduce((a, q) => a + (q.pts || 0), 0), 0);
    assert.ok(Math.abs(pts - 20) < 1e-9);
  }
});

test('FI mock exam follows the sample exam: 26 questions, 100 marks', () => {
  for (let i = 0; i < 50; i++) {
    const ex = fi.mock!.build({ bank: FI_BANK });
    assert.deepEqual(ex.parts.map(p => p.qs.length), [19, 3, 3, 2]);
    assert.deepEqual(ex.parts.map(p => p.qs.reduce((a, q) => a + (q.pts || 0), 0)), [38, 27, 21, 14]);
  }
});

test('PIF reproduces the class numbers', () => {
  // ProgFin-3 and the workbook: 20 000 → 4 273.405 (row 6), 30 000 → 7 800.805 (row 8).
  assert.ok(Math.abs(taxOf(20000) - 4273.405) < 1e-6);
  assert.ok(Math.abs(taxOf(30000) - 7800.805) < 1e-6);
  assert.ok(Math.abs(taxOf(7479) - 7479 * 0.145) < 1e-9);
  // NORM.INV(0.975, 0, 0.01) ≈ 0.0196; NORM.S.INV(0.5) = 0.
  assert.ok(Math.abs(normSInv(0.975) - 1.959964) < 1e-5);
  assert.ok(Math.abs(normSInv(0.025) + 1.959964) < 1e-5);
  assert.ok(Math.abs(normSInv(0.5)) < 1e-12);
  assert.equal(colL(1) + colL(26) + colL(27), 'AZAA');
  // Slide II: Sharpe with rf = 2%: A (14.14% − 2%) / 19.57% = 0.62, B (14% − 2%) / 15.99% = 0.75.
  assert.equal(((0.1414 - 0.02) / 0.1957).toFixed(2), '0.62');
  assert.equal(((0.14 - 0.02) / 0.1599).toFixed(2), '0.75');
  // Code blocks escape markup and keep string literals out of comment highlighting.
  assert.equal(code(['If x <> 0 Then MsgBox ("it\'s") \' note']), '<pre class="vba"><code>If x &lt;&gt; 0 Then MsgBox ("it\'s") <span class="c">\' note</span></code></pre>');
});

test('PIF mock exam: 22 questions, 100 marks in 120 minutes', () => {
  for (let i = 0; i < 50; i++) {
    const ex = pif.mock!.build({ bank: PIF_BANK });
    assert.deepEqual(ex.parts.map(p => p.qs.length), [12, 10, 4]);
    assert.deepEqual(ex.parts.map(p => p.qs.reduce((a, q) => a + (q.pts || 0), 0)), [24, 40, 36]);
    assert.deepEqual(ex.parts.map(p => p.pts), [24, 40, 36]);
  }
});

test('cycle mode: each round contains every type once, no repeat at the boundary', () => {
  for (const mod of Object.values(SUBJECTS)) for (const topic of mod.topics) {
    const keys = mod.types.filter(t => t.topic === topic.id).map(t => t.key);
    const bag = new CycleBag(keys);
    let prev = '';
    for (let r = 0; r < 30; r++) {
      const round = keys.map(() => bag.next());
      assert.deepEqual([...round].sort(), [...keys].sort());
      assert.notEqual(round[0], prev);
      prev = round[round.length - 1];
    }
  }
});

test('adaptive pick never repeats the previous type and favours weak types', () => {
  const types = fvcs.types.filter(t => t.topic === '1');
  let last = { type: undefined as string | undefined, topic: undefined as string | undefined };
  const counts: Record<string, number> = {};
  for (let i = 0; i < 6000; i++) {
    const t = pickAdaptive(types, { 'L1.beta': 1 }, last);
    assert.notEqual(t.key, last.type);
    counts[t.key] = (counts[t.key] || 0) + 1;
    last = { type: t.key, topic: t.topic };
  }
  assert.ok(counts['L1.beta'] > counts['L1.eps'] * 2);
});

test('"same question, new numbers" keeps the variant and sub-questions of every numeric type', () => {
  const shape = (q: Question) => q.parts.map(p => p.type + (p.type === 'num' ? ':' + p.unit : ':' + (p.type === 'choice' || p.type === 'mc' ? p.options.length : ''))).join(',');
  for (const mod of Object.values(SUBJECTS)) {
    const ctx = { bank: BANKS[mod.slug] };
    for (const t of allTypes(mod)) {
      for (let i = 0; i < 4; i++) {
        const q = t.gen(ctx);
        if (!canRepeat(q)) { assert.equal(sameWithNewNumbers(q, () => t.gen(ctx)), null); continue; }
        const r = sameWithNewNumbers(q, () => t.gen(ctx));
        assert.ok(r, t.key + ': no variant found');
        assert.equal(r.fam, q.fam, t.key);
        assert.equal(shape(r), shape(q), t.key);
        assert.notEqual(r.html + r.parts.map(p => 'prompt' in p ? p.prompt : '').join(''), q.html + q.parts.map(p => 'prompt' in p ? p.prompt : '').join(''), t.key + ': nothing changed');
      }
    }
  }
});

test('question sets: 20 drawn, survive JSON, repeat takes a slot, pool changes invalidate', () => {
  const mod = fi, ctx = { bank: BANKS.fi };
  const pool = mod.types.filter(t => t.topic === '1');
  const sig = poolKey(pool.map(t => t.key));
  assert.equal(sig, poolKey([...pool.map(t => t.key)].reverse()));
  assert.notEqual(sig, poolKey(pool.slice(1).map(t => t.key)));
  const items = drawItems(pool, ctx, {}, SET_SIZE);
  assert.equal(items.length, SET_SIZE);
  for (let i = 1; i < items.length; i++) assert.notEqual(items[i].type, items[i - 1].type, 'no type twice in a row');
  const s: QSet = JSON.parse(JSON.stringify({ pool: sig, items, pos: 3 }));
  const usable = (x: QSet, p: string): boolean => isUsable(x, p, mod.types);
  assert.ok(usable(s, sig));
  assert.ok(!usable(s, 'other'));
  assert.ok(!usable({ ...s, items: [{ type: 'nope', q: items[0].q }] }, sig));
  const extra = { type: items[3].type, q: items[3].q };
  const r = insertRepeat(s, extra, () => { throw new Error('no refill mid-set'); });
  assert.equal(r.items.length, SET_SIZE);
  assert.equal(r.pos, 4);
  assert.equal(r.items[4].q, extra.q);
  assert.ok(r.items[4].seen);
  assert.equal(r.items[SET_SIZE - 1], s.items[SET_SIZE - 2], 'the last unseen question makes room');
  const end = insertRepeat({ ...s, pos: SET_SIZE - 1 }, extra, n => drawItems(pool, ctx, {}, n));
  assert.equal(end.pos, 0);
  assert.equal(end.items[0].q, extra.q);
  assert.equal(end.items.length, SET_SIZE);
  // Shown questions are never dropped: with everything seen, a repeat grows the set.
  const allSeen: QSet = { ...s, pos: 2, items: s.items.map(x => ({ ...x, seen: true })) };
  const grown = insertRepeat(allSeen, extra, () => []);
  assert.equal(grown.items.length, SET_SIZE + 1);
  assert.deepEqual(grown.items.filter(x => x.q !== extra.q).map(x => x.q), allSeen.items.map(x => x.q));
  const back = goTo(r, 1);
  assert.equal(back.pos, 1);
  assert.ok(isSeen(back, 4), 'questions after the position stay reachable');
  assert.ok(!isSeen(back, 6));
});

test('FV reproduces the lecture and exam numbers', () => {
  // Lecture 4: S&P 500 at 1,468.36, cash flows 4.02% of the index growing 5% for five years, then 4.02% → r ≈ 8.39%.
  const cf0 = 0.0402 * 1468.36, cfs = [1, 2, 3, 4, 5].map(t => cf0 * Math.pow(1.05, t));
  assert.ok(Math.abs(impliedReturn(1468.36, cfs, 0.0402) - 0.0839) < 0.0005);
  // Synthetic rating table: coverage 4.17 → BBB.
  assert.equal(rateOf(2500 / 600)[1], 'BBB');
  // Lecture 8: base illiquidity discount of 25% for a profitable firm with $10m revenues; every APV debt policy runs.
  assert.equal(ILLIQ.find(r => r.rev === 10)!.prof, 0.25);
  for (const policy of ['perp', 'sched', 'cover'] as const) for (let i = 0; i < 300; i++) {
    const q = L8_apv(policy), vl = q.calc!.find(s => s.key === 'vl')!.value!, vu = q.calc!.find(s => s.key === 'vu')!.value!;
    assert.ok(Number.isFinite(vl) && vl > 0 && vu > 0, policy);
  }
});

test('FV mock exam: 5 + 3 + 10 questions, 100 points, every question maps to a known type', () => {
  const keys = new Set(allTypes(fv).map(t => t.key));
  for (let i = 0; i < 200; i++) {
    const ex = fv.mock!.build({ bank: FV_BANK });
    assert.deepEqual(ex.parts.map(p => p.pts), [15, 55, 30]);
    assert.deepEqual(ex.parts.map(p => p.qs.length), [5, 3, 10]);
    for (const p of ex.parts) {
      assert.ok(Math.abs(p.qs.reduce((s, q) => s + (q.pts || 0), 0) - p.pts) < 1e-9, p.title + ' points');
      for (const q of p.qs) assert.ok(keys.has(fv.typeKeyOf(q.fam)), 'unknown type ' + q.fam);
    }
    const lectures = ex.parts[2].qs.map(q => q.topic);
    assert.equal(new Set(lectures).size, 8, 'Part III covers every lecture');
  }
});

test('marked questions: stable signature, variants keep the question and change the numbers', async () => {
  const { questionSig, variantOf } = await import('../lib/engine/marked');
  for (const mod of Object.values(SUBJECTS)) {
    const ctx = { bank: BANKS[mod.slug] };
    // A sample of types per subject: each numeric variant searches for up to 1.5 s.
    for (const t of allTypes(mod).filter((_, i) => i % 9 === 0)) {
      const q = t.gen(ctx);
      assert.equal(questionSig(q), questionSig(structuredClone(q)), `${t.key}: signature is stable`);
      assert.ok(questionSig(q).length <= 64);
      const v = variantOf(q, t, ctx);
      assert.equal(v.fam, q.fam, `${t.key}: same generator`);
      assert.equal(v.parts.length, q.parts.length, `${t.key}: same sub-questions`);
      v.parts.forEach((p, i) => {
        assert.equal(p.type, q.parts[i].type);
        if (p.type === 'mc' && q.parts[i].type === 'mc') assert.equal(p.options[p.correct], (q.parts[i] as typeof p).options[(q.parts[i] as typeof p).correct], `${t.key}: shuffled options keep the answer`);
      });
    }
  }
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as FD from '../subjects/fd/extra/app';
import * as FV from '../subjects/fv/extra/app';
import * as FDH from '../subjects/fd/extra/hedging';
import * as FIC from '../subjects/fi/extra/core';
import { MODELS as FI_MODELS } from '../subjects/fi/extra/models';
import { makeBL, tangency } from '../subjects/fi/extra/models/bl';
import { makePA } from '../subjects/fi/extra/models/pa';
import { makeTB } from '../subjects/fi/extra/models/tb';
import { SUBJECTS } from '../subjects';

type Part = { type?: string; k?: string; ans?: number; correct?: number; options?: unknown[]; opts?: unknown[]; rows?: { ans: string }[] };

function checkParts(where: string, parts: Part[]) {
  assert.ok(parts.length > 0, where + ': no parts');
  parts.forEach((p, i) => {
    const at = `${where} part ${i}`;
    if (p.type === 'num' || p.k === 'num') assert.ok(Number.isFinite(p.ans), at + ': answer ' + p.ans);
    else if (p.type === 'mc' || p.k === 'mc') {
      const n = (p.options || p.opts || []).length;
      assert.ok(Number.isInteger(p.correct) && p.correct! >= 0 && p.correct! < n, at + ': correct option ' + p.correct);
    } else if (p.k === 'pos') assert.ok(p.rows!.every(r => ['L', 'S', '0'].includes(r.ans)), at + ': positions');
    else assert.fail(at + ': unknown part');
  });
}

test('every subject extra has a loader and a mount function', async () => {
  for (const mod of Object.values(SUBJECTS)) {
    const keys = (mod.extras || []).map(x => x.key);
    assert.equal(new Set(keys).size, keys.length, mod.slug + ': extra keys must be unique');
    for (const x of mod.extras || []) {
      const app = await x.load();
      assert.equal(typeof app.mount, 'function', mod.slug + '/' + x.key);
    }
  }
});

test('Firm Valuation study guide: every topic generator gives finite answers', () => {
  for (const t of FV.TOPICS) {
    assert.ok(FV.GROUPS.includes(t.group), t.id);
    for (let k = 0; k < 150; k++) {
      const task = FV.makeTask(t, null);
      checkParts(t.id, task.parts);
      assert.equal(typeof task.sol, 'string');
    }
  }
});

test('Firm Valuation study guide: the full case works for many seeds', () => {
  const ids = new Set(FV.TOPICS.map((t: { id: string }) => t.id));
  for (let seed = 1; seed <= 300; seed++) {
    const c = FV.makeCase(seed * 7919);
    FV.CASE_STEPS.forEach((st: { title: string; links: string[]; build: (c: unknown) => { parts: Part[]; text: string; sol: string; carried: unknown[] } }, i: number) => {
      const b = st.build(c);
      checkParts(`case ${seed} step ${i + 1}`, b.parts);
      st.links.forEach(id => assert.ok(ids.has(id), `step ${i + 1} links to unknown topic ${id}`));
    });
  }
});

test('Financial Derivatives exam practice: every task type gives finite answers', () => {
  const GEN = FD.GEN as Record<string, () => { parts: Part[]; sol: unknown }>;
  for (const sub of FD.ALL as string[]) {
    assert.equal(typeof GEN[sub], 'function', 'no generator for ' + sub);
    for (let k = 0; k < 150; k++) {
      const t = GEN[sub]();
      checkParts(sub, t.parts);
      assert.ok(Array.isArray(t.sol), sub + ': solution');
    }
  }
  for (const [subs] of FD.MOCK as [string | string[], number][]) if (subs !== 'TH') (subs as string[]).forEach(s => assert.ok((FD.ALL as string[]).includes(s), s));
});

test('Financial Derivatives delta hedging: every table type gives a consistent, finite table', () => {
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
  for (const type of Object.keys(FDH.TYPES)) {
    for (let k = 0; k < 300; k++) {
      const task = FDH.makeTask(type);
      const { sc, parts } = task;
      assert.equal(parts.length, sc.rows.length * FDH.COLS.length - 1, type + ': one part per cell except the interest at t = 0');
      parts.forEach((p: { ans: number; id: string }) => assert.ok(Number.isFinite(p.ans), `${type} ${p.id}: ${p.ans}`));
      let B = 0;
      sc.sol.forEach((r: Record<string, number>, t: number) => {
        assert.ok(Number.isInteger(r.held), `${type} row ${t}: whole shares`);
        assert.ok(near(r.bought, r.held - (t ? sc.sol[t - 1].held : 0)), `${type} row ${t}: purchased`);
        assert.ok(near(r.intr, t ? sc.iP * B : 0), `${type} row ${t}: interest`);
        B += r.cf + r.intr;
        assert.ok(near(r.B, B), `${type} row ${t}: risk-free position`);
        assert.ok(near(r.hed, r.unh + r.valSh + r.B), `${type} row ${t}: hedged value`);
      });
      const shortAll = sc.legs.every((l: { n: number }) => l.n < 0), longAll = sc.legs.every((l: { n: number }) => l.n > 0);
      assert.ok(shortAll || longAll, type + ': legs');
    }
  }
});

test('extras accept comma and point input within the 2% tolerance', () => {
  for (const M of [FV, FD, FDH]) {
    assert.equal(M.parseNum('1.234,5'), 1234.5);
    assert.equal(M.parseNum('12,5'), 12.5);
    assert.ok(M.isOk(100, 'num', 101.9));
    assert.ok(!M.isOk(100, 'num', 102.5));
    assert.ok(M.isOk(12.5, 'pct', 0.125));
  }
});

test('Financial Investments model trainer: every task type gives finite answers and accepts its own shown answer', () => {
  const keys = FI_MODELS.flatMap(m => m.types.map(t => t.key));
  assert.equal(new Set(keys).size, keys.length, 'type keys must be unique');
  for (const m of FI_MODELS) {
    assert.ok(m.overview.length > 200, m.id + ': overview');
    for (const t of m.types) {
      for (let k = 0; k < 300; k++) {
        const task = t.gen();
        checkParts(t.key, task.parts);
        assert.ok(task.sol.length > 0, t.key + ': solution');
        const html = task.text + task.sol.join('') + task.parts.map(p => p.q).join('');
        assert.ok(!/NaN|undefined|Infinity|\[object/.test(html), t.key + ': text contains NaN/undefined');
        for (const p of task.parts) {
          if (p.k === 'mc') assert.equal(new Set(p.opts).size, p.opts.length, t.key + ': duplicate options');
          else assert.ok(FIC.isOk(p, FIC.parseNum(FIC.ansStr(p).replace(/[−]/g, '-'))), `${t.key}: shown answer ${FIC.ansStr(p)} for ${p.ans} is rejected`);
        }
      }
    }
  }
});

test('Financial Investments model trainer: the models are internally consistent', () => {
  const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
  for (let k = 0; k < 500; k++) {
    const m = makeBL();
    // Without a view the market-implied premiums make the market weights optimal.
    const t0 = tangency(m.RB, m.RS, m.vB, m.vS, m.c);
    assert.ok(near(t0.w1, m.wB, 1e-7), 'BL prior reproduces the market weights');
    assert.ok(near(m.RsP, m.QE + m.share * m.D), 'BL posterior spread');
    assert.ok(m.share > 0 && m.share < 1, 'BL weight on the view');
    assert.ok(near(m.oB + m.oS, 1), 'BL weights sum to one');
    const t = makeTB();
    assert.ok(near(t.SRP ** 2, t.SRM ** 2 + t.IR ** 2, 1e-7), 'TB: SR² = SR_M² + IR²');
    assert.ok(near(t.wi.reduce((s, x) => s + x, 0) + t.wM, 1), 'TB weights sum to one');
    const x = makePA();
    assert.ok(near(x.hed, x.V * (1 + x.alpha + x.rf), 1e-9), 'portable alpha: hedged value is V(1 + α + rf)');
  }
});

test('Financial Investments model trainer: comma and point input within the 2% tolerance', () => {
  assert.equal(FIC.parseNum('1.234,5'), 1234.5);
  assert.equal(FIC.parseNum('12,5'), 12.5);
  assert.equal(FIC.parseNum('−0,25'), -0.25);
  assert.ok(FIC.isOk({ ans: 100, unit: 'x', dp: 2 }, 101.9));
  assert.ok(!FIC.isOk({ ans: 100, unit: 'x', dp: 2 }, 102.5));
  assert.ok(FIC.isOk({ ans: 12.5, unit: 'pct', dp: 2 }, 0.125));
  assert.ok(!FIC.isOk({ ans: 0.000317, unit: 'x', dp: 7 }, 0.0004), 'small values need a small absolute tolerance');
});

test('Financial Derivatives exam prep: every group family gives finite answers and valid choices', async () => {
  const P = await import('../subjects/fd/extra/prep-cases');
  for (const f of P.FAMILIES) {
    for (let k = 0; k < 300; k++) {
      const c = f.gen();
      assert.equal(c.fam, f.id);
      assert.ok(c.qs.length >= 4, f.id + ': too few questions');
      c.qs.forEach((q, i) => {
        assert.ok(q.subs.length > 0, `${f.id} question ${i + 1}: no answers`);
        for (const s of q.subs) {
          if (s.k === 'num') assert.ok(Number.isFinite(s.ans), `${f.id} question ${i + 1}: ${s.label} = ${s.ans}`);
          else {
            assert.ok(s.correct >= 0 && s.correct < s.opts.length, `${f.id} question ${i + 1}: correct option`);
            assert.equal(new Set(s.opts).size, s.opts.length, `${f.id} question ${i + 1}: duplicate options ${s.opts.join(' | ')}`);
          }
        }
        assert.ok(!/NaN|undefined|Infinity/.test(c.intro + q.text + q.sol + (q.fig || '')), `${f.id} question ${i + 1}: bad number in the text`);
      });
    }
  }
  const mock = P.mockExam();
  assert.deepEqual(mock.map(c => P.FAMILIES.find(f => f.id === c.fam)!.area), ['fwd', 'opt', 'tree', 'struct']);
});

test('Financial Derivatives exam prep: the models reproduce the sample exam’s solutions', async () => {
  const { divNodeModel, fwdBookModel } = await import('../subjects/fd/generators');
  const { structBinModel } = await import('../subjects/fd/extra/prep-cases');
  // Group III: BMW at 70, 35%, dividend 5 in 6 months, r = 4%, at-the-money calls over one year.
  const t = divNodeModel({ S: 70, X: 70, sig: 0.35, r: 0.04, D: 5, dt: 0.5 });
  assert.ok(Math.abs(t.E0 - 8.47) < 0.01 && Math.abs(t.A0 - 9.22) < 0.01 && Math.abs(t.dA0 - 0.56) < 0.005 && t.ex[0] && !t.ex[1]);
  // Group I: copper at 8, r = 4%, 5 long at 6 (3 months) worth 7.9, 7 long and 4 short at 7 (5 months).
  const b = fwdBookModel({ S: 8, r: 0.04, n1: 5, T1: 0.25, K1: 6, V1: 7.9, n2: 7, K2: 7, n3: 4, K3: 7, T2: 5 / 12 });
  assert.ok(Math.abs(b.F1 - 7.596) < 0.001 && Math.abs(b.y - 0.2473) < 0.0005 && Math.abs(b.F2 - 7.34) < 0.005 && Math.abs(b.V - 8.9) < 0.01 && Math.abs(b.be - 6.45) < 0.02);
  // Group IV: Galp at 10, 50%, r = 4%, two weekly steps, pays 1050 − 1000k|R|, 5% margin, 1 million units, rises twice.
  const s = structBinModel({ kind: 'shortStraddle', weekly: true, S0: 10, sig: 0.5, r: 0.04, mar: 0.05, units: 1, A: 1050, path: 'uu' });
  const near = (a: number, x: number, tol: number, what: string) => assert.ok(Math.abs(a - x) < tol, `${what}: ${a} vs ${x}`);
  // The handwritten solution rounds u to 1.072 and the nodes to 10.72 and 11.5, so it lands within about 1% of the exact
  // values; today's delta (a difference of two nearly equal option deltas) moves more: 7.33 there, 6.50 exact.
  near(s.ct.V[0][0], 0.356, 0.003, 'call'); near(s.pt.V[0][0], 0.341, 0.003, 'put'); near(s.k, 1.41, 0.015, 'k');
  near(s.Pi(0, 0), -950, 0.01, 'position today'); near(s.dPi(0, 0), -s.k * 100 * (s.pt.delta[0][0] + s.ct.delta[0][0]) * -1, 1e-9, 'delta today');
  near(s.dPi(1, 0), 141, 1.5, 'delta up'); near(s.Pi(1, 0), -946.1, 0.5, 'position up'); near(s.H2, -952.5, 1.5, 'hedged value week 2');
});

test('VBA trainer: every code task family is solved by its model solution and not by its start code', async () => {
  const { FAMILIES, makeTask } = await import('../subjects/pif/extra/tasks');
  const { check } = await import('../subjects/pif/extra/check');
  for (const fam of FAMILIES) {
    for (const mode of ['blank', 'partial', 'fix', 'scratch'] as const) {
      for (let k = 0; k < 2; k++) {
        const t = makeTask(fam, mode);
        const sol = check(t, t.solution);
        assert.ok(sol.ok, `${fam.key} ${t.mode}: model solution fails: ` + sol.items.filter(i => !i.ok).map(i => i.title + ' ' + i.detail).join(' | '));
        assert.ok(!check(t, t.starter).ok, `${fam.key} ${t.mode}: start code already passes`);
        if (k === 0) {
          // Names are free: the model solution with every procedure renamed passes too.
          let renamed = t.solution;
          for (const m of t.solution.matchAll(/^(?:Sub|Function) (\w+)/gm)) renamed = renamed.replace(new RegExp('\\b' + m[1] + '\\b', 'g'), 'My' + m[1]);
          const rn = check(t, renamed);
          assert.ok(rn.ok, `${fam.key} ${t.mode}: renamed solution fails: ` + rn.items.filter(i => !i.ok).map(i => i.title + ' ' + i.detail).join(' | '));
        }
        assert.equal(t.hints.length, 2, fam.key + ': two hints');
      }
    }
  }
});

test('VBA trainer: tasks that ask for own subs and functions reject code written inline', async () => {
  const { FAMILIES, makeTask } = await import('../subjects/pif/extra/tasks');
  const { check } = await import('../subjects/pif/extra/check');
  for (let k = 0; k < 6; k++) {
    const t = makeTask(FAMILIES.find(f => f.key === 'c6.ownfn')!, 'partial');
    if (!t.solution.includes('DiscountFactor(rate, t)')) continue;
    const inline = t.solution.replace('DiscountFactor(rate, t)', '1 / (1 + rate) ^ t').replace('PresentValue(cf, rate, t)', 'cf / (1 + rate) ^ t');
    const r = check(t, inline);
    assert.ok(!r.ok && r.items.some(i => !i.ok && /functions of your own/.test(i.title)), 'inline NPV passes the structure check');
  }
});

test('VBA trainer: every knowledge question family gives valid questions', async () => {
  const { QFAMS } = await import('../subjects/pif/extra/quiz');
  const chapters = new Set<string>();
  for (const f of QFAMS) {
    chapters.add(f.chapter);
    for (let k = 0; k < 120; k++) {
      const q = f.make();
      assert.ok(q.parts.length > 0, f.key + ': no parts');
      const scored = q.parts.filter(p => p.k === 'num' || p.k === 'mc') as Part[];
      if (scored.length) checkParts(f.key, scored);
      for (const p of q.parts) {
        if (p.k === 'mc') assert.equal(new Set(p.options).size, p.options.length, f.key + ': duplicate options');
        if (p.k === 'text') assert.ok(p.ans.length && p.ans.every(a => a.trim()), f.key + ': empty text answer');
        if (p.k === 'line') assert.ok(q.src && p.correct >= 1 && p.correct <= q.src.split('\n').length, f.key + ': line out of range');
      }
    }
  }
  for (let c = 1; c <= 13; c++) assert.ok(chapters.has(String(c)), 'no knowledge questions for chapter ' + c);
});

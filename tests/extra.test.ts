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
import { makeAttrib } from '../subjects/fi/extra/models/measures';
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
    const a = makeAttrib();
    assert.ok(near(a.wB.reduce((x, y) => x + y, 0), 1) && near(a.wP.reduce((x, y) => x + y, 0), 1), 'attribution: weights sum to one');
    assert.ok(a.wP.every(w => w >= 0.05 - 1e-12), 'attribution: no short positions');
    assert.ok(near(a.alloc + a.sel, a.retP - a.retB), 'attribution: allocation + selection = r_P − r_B');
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

test('Investment and Financing Decisions exercise sheets: every exercise gives finite answers and valid choices', async () => {
  const { FAMILIES, SHEETS } = await import('../subjects/ifd/extra/cases');
  const { UNITS } = await import('../subjects/ifd/extra/kit');
  assert.equal(new Set(FAMILIES.map(f => f.id)).size, FAMILIES.length, 'duplicate exercise ids');
  assert.equal(SHEETS.length, 9);
  for (const f of FAMILIES) {
    for (let k = 0; k < 300; k++) {
      const c = f.gen();
      assert.equal(c.fam, f.id);
      assert.ok(c.qs.length >= 2, f.id + ': too few questions');
      c.qs.forEach((q, i) => {
        assert.ok(q.subs.length > 0, `${f.id} question ${i + 1}: no answers`);
        for (const s of q.subs) {
          if (s.k === 'num') {
            assert.ok(Number.isFinite(s.ans), `${f.id} question ${i + 1}: ${s.label} = ${s.ans}`);
            assert.ok(s.unit in UNITS, `${f.id} question ${i + 1}: unknown unit ${s.unit}`);
          } else {
            assert.ok(s.correct >= 0 && s.correct < s.opts.length, `${f.id} question ${i + 1}: correct option`);
            assert.equal(new Set(s.opts).size, s.opts.length, `${f.id} question ${i + 1}: duplicate options ${s.opts.join(' | ')}`);
          }
        }
        assert.ok(!/NaN|undefined|Infinity|\[object/.test(c.intro + q.text + q.sol), `${f.id} question ${i + 1}: bad value in the text`);
      });
    }
  }
});

test('Investment and Financing Decisions exercise sheets: the models reproduce the sheets’ numbers', async () => {
  const E = await import('../subjects/ifd/extra/sheet-exam');
  const { abandonModel } = await import('../subjects/ifd/extra/sheet-budgeting');
  const near = (a: number, x: number, tol: number, what: string) => assert.ok(Math.abs(a - x) <= tol, `${what}: ${a} vs ${x}`);
  // Intergalactic merger: 12m shares at €8, 4m at €6, savings €0.5m a year at 10%, 60% to the target.
  const s = E.synergyModel({ nA: 12, PA: 8, nB: 4, PB: 6, save: 0.5, r: 0.1, share: 0.6 });
  near(s.maxCash, 7.25, 1e-9, 'max cash'); near(s.maxX, 3.625, 1e-9, 'max shares'); near(s.postMax, 8, 1e-9, 'price');
  near(s.cash, 6.75, 1e-9, 'cash at 60%'); near(s.x, 12 * 27 / 98, 1e-9, 'shares at 60%'); near(s.post, 125 / (12 + 12 * 27 / 98), 1e-9, 'price at 60%');
  // In the eye of the storm: rU = 4.5% + 1.75 × 6% = 15%, two shares per SkyBolt share.
  const st = E.stormModel({ fA: 400, gA: 0.02, DA: 500, nA: 100, fB: 300, gB: 0.025, DB: 400, nB: 40, syn: 0.08, k: 2, rf: 0.045, mrp: 0.06, bU: 1.75 });
  near(st.VA, 3076.92, 0.01, 'V Thunder'); near(st.VB, 2400, 1e-6, 'V SkyBolt'); near(st.P, 27.86, 0.01, 'post-merger price');
  near(st.PB, 50, 1e-9, 'SkyBolt price'); near(st.prem, 5.72, 0.01, 'premium'); near(st.offer, 55.72, 0.01, 'cash equivalent');
  // When raptors unite: €40 and €25, target worth €500m, synergies €150m.
  const rp = E.raptorModel({ PA: 40, PB: 25, VB: 500, S: 150 });
  near(rp.ratio, 0.8125, 1e-9, 'max ratio'); near(rp.maxCash, 32.5, 1e-9, 'max cash');
  // SkyHaven: FCF 30, rU 10%, division 500, NPV 41.44; APV with 300/250/200 outstanding; 50/50 leverage.
  const sky = E.skyModel({ inv: 15, ar: 20, ppe: 70, ap: 10, ebit: 50, g: 0.04, capexPct: 0.1, depPct: 0.06, tau: 0.35, price: 436, loss: 20, lossYears: 2, rf: 0.04, mrp: 0.05, bU: 1.2, loan: 300, repay: [50, 50, 200], dv: 0.5 });
  near(sky.fcf, 30, 1e-9, 'FCF'); near(sky.V, 500, 1e-6, 'division'); near(sky.npv, 41.44, 0.01, 'NPV');
  near(sky.pvts, 9.76, 0.01, 'PV tax shields'); near(sky.apv, 51.2, 0.01, 'APV'); near(sky.wacc, 0.093, 1e-9, 'WACC'); near(sky.npvL, 107.26, 0.02, 'NPV at 50% debt');
  // EcoVale: NPVs 21.4 and 7.8; pooled equity and debt.
  const eco = E.startupModel({ p: 0.6, GH: 50, GL: 12, FH: 30, FL: 8, I: 13.4, q: 0.3 });
  near(eco.npvG, 21.4, 1e-9, 'NPV green'); near(eco.npvF, 7.8, 1e-9, 'NPV flashy'); near(eco.alpha, 13.4 / 25.28, 1e-9, 'alpha');
  near(eco.face, 16.2, 1e-6, 'face value'); near(eco.dG, 20.28, 1e-6, 'green with debt'); near(eco.dF, 8.28, 1e-6, 'flashy with debt');
  // AlphaSteel: 3-for-7 at €40 on €50; 500 shares.
  const al = E.rightsMnModel({ N: 10, P0: 50, m: 3, n: 7, X: 40, hold: 500 });
  near(al.post, 47, 1e-9, 'price after'); near(al.sale, 1500, 1e-9, 'rights of 500 shares');
  // Shelby: 7m shares at $40, five rights buy a share at $30: a right is worth $1.67.
  near(E.rightsMnModel({ N: 7, P0: 40, m: 1, n: 5, X: 30, hold: 1 }).right, 1.67, 0.005, 'Shelby right');
  // Medigenix: €100m, €6m now; 8/6/4 at 25/50/25%; 5%. Indifference at a 5% pessimistic probability.
  const md = E.waitModel({ I: 100, C0: 6, C: [8, 6, 4], p: [0.25, 0.5, 0.25], r: 0.05 });
  near(md.now, 20, 1e-9, 'invest now'); near(md.wait, 25 / 1.05, 1e-9, 'wait'); near(md.qStar, 0.05, 1e-9, 'indifference');
  // Bumble: 50m shares at $43, closing at $70.31.
  near(E.moneyLeft(50, 43, 70.31), 1365.5, 1e-6, 'money left on the table');
  // Ilex: −485, 138.1, 286.25 and an NPV of −4.54.
  const il = E.ilexModel({ I: 400, S1: 850, g: 0.03, cogs: 0.7, sga: 100, T: 4, resale: 65, nwc: 0.1, tau: 0.35, rent: 3, r: 0.14 });
  near(il.fcf[0], -485, 1e-9, 'FCF 0'); near(il.fcf[2], 138.1, 0.01, 'FCF 2'); near(il.fcf[4], 286.25, 0.01, 'FCF 4'); near(il.npv, -4.54, 0.01, 'NPV');
  // Flowline: $950k revenue, +10% or −3%, costs $900k, sale $750k, 10%; then +3% or −2%.
  const fl = abandonModel({ R: 950000, cost: 900000, up: 0.1, dn: 0.03, p: 0.5, r: 0.1, S: 750000 });
  assert.ok(!fl.sellNow); near(fl.vU, 1450000, 1e-6, 'keep if up'); near(fl.vD, 750000 / 1.1, 1e-6, 'sell if down');
  const fl2 = abandonModel({ R: 950000, cost: 900000, up: 0.03, dn: 0.02, p: 0.5, r: 0.1, S: 750000 });
  assert.ok(fl2.sellNow); near(fl2.value, 750000, 1e-9, 'sell now');
});

test('Investment and Financing Decisions group work: every part gives valid questions and the models match the reports', async () => {
  const G = await import('../subjects/ifd/extra/group-cases');
  const M = await import('../subjects/ifd/extra/group-models');
  const { UNITS } = await import('../subjects/ifd/extra/kit');
  assert.equal(new Set(G.SECTIONS.map(s => s.id)).size, G.SECTIONS.length, 'duplicate part ids');
  const cases = [...G.SECTIONS.map(s => s.gen()), G.mixed(10)];
  for (let k = 0; k < 50; k++) cases.push(G.SECTIONS[k % G.SECTIONS.length].gen());
  for (const c of cases) {
    assert.ok(c.qs.length >= 4, c.fam + ': too few questions');
    c.qs.forEach((q, i) => {
      assert.ok(q.subs.length > 0, `${c.fam} question ${i + 1}: no answers`);
      for (const s of q.subs) {
        if (s.k === 'num') {
          assert.ok(Number.isFinite(s.ans), `${c.fam} question ${i + 1}: ${s.label} = ${s.ans}`);
          assert.ok(s.unit in UNITS, `${c.fam} question ${i + 1}: unknown unit ${s.unit}`);
        } else {
          assert.ok(s.correct >= 0 && s.correct < s.opts.length, `${c.fam} question ${i + 1}: correct option`);
          assert.equal(new Set(s.opts).size, s.opts.length, `${c.fam} question ${i + 1}: duplicate options`);
        }
      }
      assert.ok(!/NaN|undefined|Infinity|\[object/.test(c.intro + q.text + q.sol), `${c.fam} question ${i + 1}: bad value in the text`);
    });
  }
  assert.ok(!/NaN|undefined/.test(G.SUMMARY));
  const near = (x: number, y: number, tol: number, what: string) => assert.ok(Math.abs(x - y) <= tol, `${what}: ${x} vs ${y}`);
  // Concept pools: every item has distinct options and a reason; transfer cases draw quickly and stay finite.
  const K = await import('../subjects/ifd/extra/group-concepts');
  for (const c of [...K.DIXON_CONCEPTS, ...K.RO_CONCEPTS]) {
    assert.ok(c.why.length > 10, 'concept without a reason');
    if ('q' in c) assert.equal(new Set([c.right, ...c.wrong]).size, c.wrong.length + 1, 'duplicate options: ' + c.q);
  }
  assert.ok(K.DIXON_CONCEPTS.length >= 40 && K.RO_CONCEPTS.length >= 35, 'concept pools too small');
  const T = await import('../subjects/ifd/extra/group-transfer');
  const t0 = Date.now();
  for (let k = 0; k < 300; k++) {
    for (const gen of [T.transferApv, T.testMarket, T.expandCase]) {
      const c = gen();
      for (const q of c.qs) for (const s of q.subs) {
        if (s.k === 'num') assert.ok(Number.isFinite(s.ans) && s.unit in UNITS, `${c.fam}: ${s.label} = ${s.ans}`);
        else assert.equal(new Set(s.opts).size, s.opts.length, `${c.fam}: duplicate options ${s.opts.join(' | ')}`);
      }
      assert.ok(!/NaN|undefined|Infinity/.test(c.intro + c.qs.map(q => q.text + q.sol).join('')), c.fam + ': bad value in the text');
    }
    const m = T.testMarketDraw(), best = m.rank[0];
    // The rule: the optimal strategy enters the market with the lowest value of waiting.
    const low = m.ms[m.mm.map((x, i) => i).sort((i, j) => m.mm[i].wait - m.mm[j].wait)[0]];
    assert.equal(best.first[0], low);
    near(best.value, m.mm.reduce((s, x) => s + x.now, 0) + m.mm.reduce((s, x, i) => s + (m.ms[i] === low ? 0 : x.wait), 0), 1e-9, 'strategy value = NPVs + waiting');
  }
  assert.ok(Date.now() - t0 < 20000, 'transfer draws too slow');
  // Problem 3: Tables 1 to 3 of the report.
  const [A, B, C] = M.MARKETS, a = M.marketModel(A), b = M.marketModel(B), c = M.marketModel(C);
  near(a.now, 14.29, 0.005, 'A now'); near(b.now, 23.57, 0.005, 'B now'); near(c.now, 5.24, 0.005, 'C now');
  near(a.wait, 10.66, 0.005, 'A wait'); near(b.wait, 13.73, 0.005, 'B wait'); near(c.wait, 0.66, 0.005, 'C wait');
  near(M.strategyValue([A], [B]), 51.59, 0.005, 'A now, B later'); near(M.strategyValue([B], [A]), 48.51, 0.005, 'B now, A later');
  near(M.strategyValue([C], [A, B]), 67.48, 0.005, 'C now'); near(M.strategyValue([A], [B, C]), 57.48, 0.005, 'A now, B and C later');
  near(M.strategyValue([A, B, C], []), 43.10, 0.005, 'all now');
  // Problem 2: Tables 4 to 6.
  const r1 = M.roundModel(M.ROUNDS[0]), r2 = M.roundModel(M.ROUNDS[1]), r3 = M.roundModel(M.ROUNDS[2]);
  near(r1.atDate, 112.3, 0.05, 'round 1 inflows'); near(r2.S, 147.7, 0.05, 'S2'); near(r2.PVX, 216.0, 0.05, 'PV(X2)');
  near(r3.S, 194.2, 0.05, 'S3'); near(r3.PVX, 335.8, 0.05, 'PV(X3)'); near(r3.npvAt, -0.9, 0.05, 'round 3 NPV');
  [[0.4, 22.0, -10.7], [0.5, 32.1, -0.6], [0.6, 42.3, 9.6]].forEach(([s, call, val]) => {
    const e = M.expandModel(s); near(e.call.c, call, 0.05, 'call at ' + s); near(e.value, val, 0.05, 'rounds 1 + 2 at ' + s);
  });
  near(M.callPV(r3.S, r3.PVX, 0.5 * Math.sqrt(6)).c, 61.2, 0.05, 'call on round 3');
  // Dixon: break-even probabilities and the $0.76 per dollar.
  near(-M.DIXON.npv / M.DIXON.lam, 0.354, 0.0005, 'break-even p');
  near(-(M.DIXON.npv + M.DIXON.pvts) / M.DIXON.lam, 0.091, 0.0005, 'break-even p with the bond');
  near(M.dixonPerDollar().perDollar, 0.76, 0.005, 'NPV per dollar');
  // The bond: $8m at 11.25%, $1m a year over 8 years, 48%: largest shield $432k, PV $1,392k.
  const sh = M.shieldModel(8, 0.1125, 8, 0.48);
  near(sh.ts[0], 0.432, 1e-9, 'first tax shield'); near(sh.pv, 1.392, 0.0015, 'PV of the tax shields');
  near(12 + M.DIXON.npv / 1000 / M.dixonPerDollar().perDollar, 9.53, 0.01, 'maximum price');
});

test('shared case renderer reads comma and point input within the 2% tolerance', async () => {
  const C = await import('../lib/extra-cases');
  assert.equal(C.parseNum('1.234,5'), 1234.5);
  assert.equal(C.parseNum('$12.5'), 12.5);
  assert.equal(C.parseNum('−0,25'), -0.25);
  assert.ok(C.isOk(100, 'n', 101.9) && !C.isOk(100, 'n', 102.5));
  assert.ok(C.isOk(12.5, 'pct', 0.125));
  assert.equal(C.answerText({ k: 'num', label: '', ans: -2.5, unit: 'm' }, { m: { label: '€ m', pre: '€', suf: 'million' } }), '−€2.50 million');
});

test('Financial Investments papers: data complete, questions valid, recall check tells papers apart', async () => {
  const { PAPERS, LECTURE_NAMES } = await import('../subjects/fi/extra/papers');
  const Q = await import('../subjects/fi/extra/papers-quiz');
  const ids = new Set(PAPERS.map(p => p.id));
  assert.equal(ids.size, PAPERS.length, 'paper ids must be unique');
  for (const field of ['cite', 'short', 'about', 'topic'] as const)
    assert.equal(new Set(PAPERS.map(p => p[field])).size, PAPERS.length, field + ' must differ between papers');
  for (const p of PAPERS) {
    assert.ok(LECTURE_NAMES[p.lecture], p.id + ': lecture');
    assert.ok(p.cite.includes(String(p.year)), p.id + ': year in the citation');
    assert.ok(p.authors.every(a => p.cite.includes(a)), p.id + ': authors in the citation');
    for (const a of p.authors) assert.ok(!p.topic.includes(a), p.id + ': the topic must not name the authors');
    // The recall check accepts the citation itself, the names in another order, a typo, and "et al." where allowed.
    assert.ok(Q.authorsOk(p, p.cite.replace(/\(.*\)/, '')), p.id + ': own citation');
    assert.ok(Q.authorsOk(p, p.authors.slice().reverse().join(' & ').toLowerCase()), p.id + ': reversed');
    assert.ok(Q.yearOk(p, String(p.year)) && !Q.yearOk(p, String(p.year + 1)), p.id + ': year');
    const long = p.authors.findIndex(a => a.length >= 6);
    if (long >= 0) {
      const typo = p.authors.map((a, i) => (i === long ? a.slice(0, 2) + a.slice(3) : a)).join(', ');
      assert.ok(Q.authorsOk(p, typo), p.id + ': one typo forgiven in ' + typo);
    }
    if (p.authors.length >= 3) assert.ok(Q.authorsOk(p, p.authors[0] + ' et al.'), p.id + ': et al.');
    assert.ok(!Q.authorsOk(p, ''), p.id + ': empty');
    // No other paper's author list passes for this one, except an identical list (told apart by the year).
    for (const o of PAPERS) {
      if (o === p || o.authors.join() === p.authors.join()) continue;
      assert.ok(!Q.authorsOk(p, o.authors.join(' and ')), `${p.id}: ${o.cite} must not pass`);
    }
    for (let k = 0; k < 20; k++) {
      for (const { kind } of Q.MC_KINDS) {
        const q = Q.makeMc(p, kind);
        assert.equal(q.opts.length, 4, `${p.id}/${kind}: four options`);
        assert.equal(new Set(q.opts).size, 4, `${p.id}/${kind}: distinct options`);
        assert.ok(q.correct >= 0 && q.correct < 4, `${p.id}/${kind}: correct option`);
        assert.equal(q.optPaper[q.correct], p, `${p.id}/${kind}: correct paper`);
      }
    }
  }
  for (const by of ['finding', 'topic'] as const) {
    for (let k = 0; k < 200; k++) {
      const pool = Q.poolOf(k % 7 ? [String(k % 7)] : []);
      const b = Q.makeBoard(Q.drawPapers(pool, 5), by);
      assert.ok(b.papers.length >= Math.min(4, pool.length), 'board size');
      assert.deepEqual(b.right.slice().sort(), b.papers.map((_, i) => i), 'right column is a permutation');
      assert.equal(new Set(b.papers.map((_, i) => Q.boardText(b, i))).size, b.papers.length, 'distinct texts');
    }
  }
  assert.ok(Q.authorsOk(PAPERS.find(p => p.id === 'dbt85')!, 'DeBondt and Thaler'));
  assert.ok(Q.authorsOk(PAPERS.find(p => p.id === 'bscv09')!, 'Brandt, Santa Clara, Valkanov'));
  assert.ok(!Q.authorsOk(PAPERS.find(p => p.id === 'black72')!, 'Black, Jensen, Scholes'));
  assert.ok(!Q.authorsOk(PAPERS.find(p => p.id === 'ff92')!, 'Fama, French and Carhart'));
  assert.ok(Q.yearOk(PAPERS.find(p => p.id === 'bbk21')!, '2020'));
});

test('Financial Investments question catalogue: questions well formed, options presented as on the paper, calculations valid', async () => {
  const { CATALOG, LECTURE_NAMES, topicsOf } = await import('../subjects/fi/extra/catalog');
  const Q = await import('../subjects/fi/extra/catalog/quiz');
  const { FAMILIES, CBD } = await import('../subjects/fi/extra/catalog/calc');
  const { PINNED } = await import('../subjects/fi/extra/catalog/types');
  assert.ok(CATALOG.length >= 400, 'a large catalogue');
  assert.equal(new Set(CATALOG.map(q => q.id)).size, CATALOG.length, 'ids (from the question text) must be unique');
  for (const l of Object.keys(LECTURE_NAMES)) {
    const qs = CATALOG.filter(q => q.lecture === l);
    assert.ok(qs.filter(q => q.kind === 'tf').length >= 30 && qs.filter(q => q.kind === 'mc').length >= 10, 'lecture ' + l + ': enough of both kinds');
    assert.ok(qs.some(q => q.correct === 0 && q.kind === 'tf') && qs.some(q => q.correct === 1), 'lecture ' + l + ': true and false statements');
    assert.ok(topicsOf(l).length >= 4, 'lecture ' + l + ': topics');
  }
  for (const q of CATALOG) {
    const at = `${q.id} (${q.q.slice(0, 50)})`;
    assert.ok(q.q.trim() && q.why.trim() && q.topic, at + ': text');
    assert.ok(!/\b(Check|No:|Careful|Precisely|Hmm)\b/.test(q.why), at + ': explanation reads as a draft');
    for (const html of [q.q, q.why, ...q.opts]) {
      const tags = [...html.matchAll(/<\/?(sub|sup|b|i)>/g)].map(m => m[0]);
      const open = (t: string) => tags.filter(x => x === `<${t}>`).length, close = (t: string) => tags.filter(x => x === `</${t}>`).length;
      for (const t of ['sub', 'sup', 'b', 'i']) assert.equal(open(t), close(t), at + ': balanced <' + t + '>');
    }
    if (q.kind === 'tf') assert.deepEqual(q.opts, ['True', 'False'], at);
    else {
      assert.ok(q.opts.length >= 4 && q.opts.length <= 5, at + ': four or five options');
      assert.equal(new Set(q.opts).size, q.opts.length, at + ': distinct options');
      assert.equal(q.correct, 0, at + ': the right option comes first in the source');
      // Pinned options ("None of the above", "It cannot be determined") may only come at the end of the list.
      const firstPinned = q.opts.findIndex(o => PINNED.test(o));
      if (firstPinned >= 0) assert.ok(q.opts.slice(firstPinned).every(o => PINNED.test(o)) || firstPinned === 0, at + ': pinned options last');
    }
    for (let k = 0; k < 5; k++) {
      const p = Q.present(q);
      assert.equal(p.opts[p.correct], q.opts[q.correct], at + ': presented answer');
      assert.deepEqual(p.opts.slice().sort(), q.opts.slice().sort(), at + ': same options');
      const pinned = p.opts.filter(o => PINNED.test(o));
      assert.deepEqual(p.opts.slice(p.opts.length - pinned.length), pinned, at + ': pinned options stay last');
    }
  }
  // Pools and progress.
  let stats: import('../subjects/fi/extra/catalog/quiz').Stats = {};
  assert.equal(Q.poolOf([], ['tf', 'mc'], 'all', stats).length, CATALOG.length);
  assert.equal(Q.poolOf(['3'], ['tf'], 'all', stats).every(q => q.lecture === '3' && q.kind === 'tf'), true);
  const [a, b] = CATALOG;
  stats = Q.record(Q.record(stats, a.id, true), b.id, false);
  assert.ok(!Q.poolOf([], ['tf', 'mc'], 'new', stats).includes(a) && Q.poolOf([], ['tf', 'mc'], 'new', stats).includes(b));
  assert.deepEqual(Q.poolOf([], ['tf', 'mc'], 'missed', stats), [b]);
  assert.deepEqual(Q.parseStats(JSON.stringify(stats)), stats);
  assert.deepEqual(Q.parseStats('not json'), {});
  // Starred subchapters: toggled in catalogue order, kept across reloads, narrowing the pool to their questions.
  const k1 = Q.topicKey('3', 'Style analysis'), k2 = Q.topicKey('1', 'Single-index model');
  assert.ok(Q.TOPIC_KEYS.has(k1) && Q.TOPIC_KEYS.has(k2));
  let stars = Q.toggleStar(Q.toggleStar([], k1), k2);
  assert.deepEqual(stars, [k2, k1], 'catalogue order');
  assert.deepEqual(Q.parseStars(JSON.stringify([...stars, '9|Gone'])), stars, 'unknown subchapters dropped');
  assert.deepEqual(Q.parseStars('{'), []);
  const starredPool = Q.poolOf([], ['tf', 'mc'], 'all', stats, stars);
  assert.equal(starredPool.length, CATALOG.filter(q => stars.includes(Q.topicKey(q.lecture, q.topic))).length);
  assert.ok(starredPool.length > 0 && starredPool.every(q => stars.includes(Q.topicKey(q.lecture, q.topic))));
  assert.equal(Q.poolOf(['2'], ['tf', 'mc'], 'all', stats, stars).length, 0, 'stars outside the chosen lectures');
  assert.equal(Q.poolOf([], ['tf', 'mc'], 'all', stats, []).length, 0);
  stars = Q.toggleStar(stars, k1);
  assert.deepEqual(stars, [k2], 'unstarred');
  // Calculations: every family many times, five distinct options, finite numbers, a worked solution.
  assert.equal(new Set(FAMILIES.map(f => f.key)).size, FAMILIES.length, 'family keys');
  for (const fam of FAMILIES) {
    assert.ok(LECTURE_NAMES[fam.lecture], fam.key + ': lecture');
    assert.ok(Q.TOPIC_KEYS.has(Q.topicKey(fam.lecture, fam.topic)), `${fam.key}: belongs to a subchapter of the catalogue (${fam.topic})`);
    let unknown = 0;
    for (let i = 0; i < 300; i++) {
      const q = fam.gen();
      assert.equal(q.topic, fam.topic, fam.key + ': same subchapter every draw');
      assert.equal(q.opts.length, 5, fam.key + ': five options');
      assert.equal(new Set(q.opts).size, 5, `${fam.key}: distinct options ${q.opts.join(' | ')}`);
      assert.ok(q.correct >= 0 && q.correct < 5, fam.key + ': correct option');
      assert.ok(q.why.length > 0, fam.key + ': solution');
      assert.ok(!/NaN|undefined|Infinity|–%/.test(q.q + q.opts.join() + q.why.join()), `${fam.key}: finite numbers`);
      if (q.opts[q.correct] === CBD) unknown++;
    }
    if (['wdvol', 'cal'].includes(fam.key)) assert.ok(unknown > 0, fam.key + ': sometimes cannot be determined');
  }
});

test('Financial Investments catalogue holds the sample exam statements with the official answers', async () => {
  const { CATALOG } = await import('../subjects/fi/extra/catalog');
  const exam: [string, boolean][] = [
    ['Michaud (1989) argues that Markowitz optimisation tends to overweight securities more likely to have estimation errors.', true],
    ['Markowitz optimisations tend to produce robust out-of-sample gains in efficiency.', false],
    ['The CAPM implies that for a mean-variance investor the market should be the optimal risky portfolio in equilibrium.', true],
    ['Mutual funds usually charge higher fees than hedge funds.', false],
    ['Taking a time-varying level of risk with a constant conditional Sharpe ratio generally damages measured investment performance.', true],
    ['Exposure to an illiquidity premium is one of the possible explanations of the alpha of hedge funds.', true],
    ['Managers in the hedge fund industry may have some skill that allows them to achieve positive risk-adjusted returns.', true],
    ['The straightforward application of the Treynor-Black model often results in extreme weights and in portfolios with too much specific risk.', true],
  ];
  for (const [text, truth] of exam) {
    const q = CATALOG.find(x => x.q === text);
    assert.ok(q, 'missing: ' + text);
    assert.equal(q!.correct, truth ? 0 : 1, text);
  }
});

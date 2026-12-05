import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as FD from '../subjects/fd/extra/app';
import * as FV from '../subjects/fv/extra/app';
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
    if (!mod.extra) continue;
    const app = await mod.extra.load();
    assert.equal(typeof app.mount, 'function', mod.slug);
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

test('extras accept comma and point input within the 2% tolerance', () => {
  for (const M of [FV, FD]) {
    assert.equal(M.parseNum('1.234,5'), 1234.5);
    assert.equal(M.parseNum('12,5'), 12.5);
    assert.ok(M.isOk(100, 'num', 101.9));
    assert.ok(!M.isOk(100, 'num', 102.5));
    assert.ok(M.isOk(12.5, 'pct', 0.125));
  }
});

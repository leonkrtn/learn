/* Checks a code task: runs the user's code and the model solution on the same start data (and on extra data sets, so
   hard-coded answers fail) and compares cells, sheet names, Immediate output, function results or random draws. */
import { VBA } from './vba';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Cells = Record<string, string | number | boolean>;
export type Setup = { sheets?: Record<string, Cells>; files?: Record<string, string>; rand?: () => number };
/** A function argument: a plain value or a range of the first sheet. */
export type Arg = string | number | boolean | { range: string; sheet?: string };
export type Check =
  | { k: 'cells'; ref: string; sheet?: string }
  | { k: 'sheets' }
  | { k: 'debug' }
  | { k: 'func'; name: string; cases: Arg[][] }
  /** Random function: draws n values per argument list and tests them. */
  | { k: 'draws'; name: string; runs: { args: Arg[]; n: number; test: (v: number[]) => Item[] }[] }
  /** Random macro: runs the macro once and tests the numbers it wrote into ref. */
  | { k: 'cellstats'; ref: string; sheet?: string; test: (v: (number | string | null)[]) => Item[] };

export type CodeTask = {
  fam: string;
  chapter: string;
  title: string;
  /** HTML. */
  text: string;
  macro: string;
  setup: Setup;
  alt: { label: string; setup: Setup }[];
  starter: string;
  solution: string;
  checks: Check[];
  /** Two hints, the second closer to the code. */
  hints: string[];
  /** Why the solution works, shown once solved or with the solution. */
  explain: string;
  /** blank: the Sub line and declarations are given; scratch: an empty module, every line is written. */
  mode: 'blank' | 'partial' | 'fix' | 'scratch';
  /** In fix mode: what was wrong. */
  bug?: string;
  /** The from-scratch start of the same task, for switching to it. */
  scratch?: string;
  level: 1 | 2 | 3;
};

export type Item = { ok: boolean; title: string; detail: string };
export type Result = {
  items: Item[];
  ok: boolean;
  compileError?: any;
  main: { user: any; sol: any; diff: Map<number, { ok: boolean; exp: unknown; got: unknown }> | null; sheet: string | null } | null;
};

export const fmt = (v: any): string => v === VBA.EMPTY || v === undefined ? '(empty)' : typeof v === 'string' ? '"' + v + '"' : v && v.__err ? v.__err : typeof v === 'number' ? VBA.numStr(Number(v.toPrecision(12))) : String(v);
export const same = (a: any, b: any) => {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  if (a && a.__err && b && b.__err) return a.__err === b.__err;
  return a === b;
};
export const errText = (e: any) => (e.kind === 'compile' ? 'Compile error: ' : "Run-time error '" + e.num + "': ") + e.msg + (e.line ? ' (line ' + e.line + ')' : '');

export function argVal(a: Arg, env: any): unknown {
  if (a && typeof a === 'object') {
    const sh = a.sheet ? env.sheets.find((s: any) => s.name === a.sheet) : env.sheets[0];
    const r = VBA.parseA1(a.range);
    return { __t: 'Range', sh, r1: r.r1, c1: r.c1, r2: r.r2, c2: r.c2 };
  }
  return a;
}
export const argStr = (a: Arg) => a && typeof a === 'object' ? a.range : typeof a === 'string' ? '"' + a + '"' : String(a);

function runMacro(mod: any, macro: string, setup: Setup, rand?: () => number) {
  const env = VBA.makeEnv({ ...setup, rand: rand || setup.rand });
  if (!mod.procs.has(macro.toLowerCase())) return { env, missing: true, r: null as any };
  const rtm = new VBA.Runtime(mod, env);
  const r = VBA.runSync(rtm.runSub(macro), { msgs: [], maxSteps: 3e5 });
  return { env, r, missing: false };
}

/** A seeded generator, so the user's run and the solution's run draw the same numbers. */
export function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const sheetOf = (env: any, name?: string) => name ? env.sheets.find((s: any) => s.name.toLowerCase() === name.toLowerCase()) : env.sheets[0];

function compareCells(uEnv: any, sEnv: any, ref: string, sheet?: string) {
  const a = VBA.parseA1(ref), diff = new Map<number, { ok: boolean; exp: unknown; got: unknown }>(), bad: string[] = [];
  const us = sheetOf(uEnv, sheet), ss = sheetOf(sEnv, sheet);
  if (!us) return { diff, bad: ['Sheet "' + sheet + '" is missing'], missing: true };
  for (let r = a.r1; r <= a.r2; r++) for (let c = a.c1; c <= a.c2; c++) {
    const u = VBA.cellGet(us, r, c), s = VBA.cellGet(ss, r, c), ok = same(u, s);
    diff.set(VBA.K(r, c), { ok, exp: s, got: u });
    if (!ok) bad.push(VBA.colName(c) + r + ': expected ' + fmt(s) + ', yours ' + fmt(u));
  }
  return { diff, bad, missing: false };
}

export function check(task: CodeTask, src: string): Result {
  let mod: any;
  try { mod = VBA.compile(src); } catch (e: any) {
    if (!(e instanceof VBA.VBAError)) throw e;
    return { compileError: e, ok: false, main: null, items: [{ ok: false, title: 'The code does not compile', detail: errText(e) }] };
  }
  const sol = VBA.compile(task.solution);
  const items: Item[] = [];
  let main: Result['main'] = null;
  const runChecks = task.checks.filter(c => c.k === 'cells' || c.k === 'sheets' || c.k === 'debug');
  const firstCells = runChecks.find(c => c.k === 'cells') as { k: 'cells'; ref: string; sheet?: string } | undefined;

  if (runChecks.length) {
    const setups = [{ label: 'start data', setup: task.setup }, ...task.alt];
    let stopped = false;
    setups.forEach((st, si) => {
      if (stopped) return;
      const seed = 1 + si * 7919;
      const u = runMacro(mod, task.macro, st.setup, seeded(seed)), s = runMacro(sol, task.macro, st.setup, seeded(seed));
      const tag = setups.length > 1 ? ' (' + st.label + ')' : '';
      if (u.missing) { if (si === 0) items.push({ ok: false, title: 'Macro ' + task.macro + ' is missing', detail: 'Keep the name: the check starts "' + task.macro + '".' }); return; }
      if (si === 0) main = { user: u.env, sol: s.env, diff: null, sheet: firstCells?.sheet || null };
      if (u.r.timeout) { stopped = true; items.push({ ok: false, title: 'Stopped' + tag, detail: 'Still running after 300,000 steps: probably an endless loop.' }); return; }
      if (!u.r.ok) { items.push({ ok: false, title: 'Error while running' + tag, detail: errText(u.r.error) }); return; }
      for (const c of runChecks) {
        if (c.k === 'cells') {
          const cmp = compareCells(u.env, s.env, c.ref, c.sheet);
          if (si === 0 && c === firstCells && main) main.diff = cmp.diff;
          const where = (c.sheet ? c.sheet + '!' : '') + c.ref;
          items.push({ ok: !cmp.bad.length, title: 'Cells ' + where + tag, detail: cmp.bad.length ? cmp.bad.slice(0, 3).join(' · ') + (cmp.bad.length > 3 ? ' · and ' + (cmp.bad.length - 3) + ' more' : '') : 'Every cell matches.' });
        } else if (c.k === 'sheets') {
          const un = u.env.sheets.map((x: any) => x.name), sn = s.env.sheets.map((x: any) => x.name);
          const ok = un.length === sn.length && un.every((x: string, i: number) => x === sn[i]);
          items.push({ ok, title: 'Sheets' + tag, detail: ok ? sn.join(', ') : 'expected ' + sn.join(', ') + ' · yours ' + un.join(', ') });
        } else if (c.k === 'debug') {
          const ul = u.env.debug.map((x: string) => x.trim()), sl = s.env.debug.map((x: string) => x.trim());
          const ok = ul.length === sl.length && ul.every((x: string, i: number) => x === sl[i]);
          items.push({ ok, title: 'Immediate window' + tag, detail: ok ? sl.join(' | ') : 'expected: ' + (sl.join(' | ') || '(nothing)') + ' · yours: ' + (ul.join(' | ') || '(nothing)') });
        }
      }
    });
  }

  for (const c of task.checks) {
    if (c.k === 'func') {
      if (!mod.procs.has(c.name.toLowerCase()) || mod.procs.get(c.name.toLowerCase()).kind !== 'function') { items.push({ ok: false, title: 'Function ' + c.name + ' is missing', detail: 'Keep the name ' + c.name + '.' }); continue; }
      for (const args of c.cases) {
        const call = (m: any) => { const env = VBA.makeEnv(task.setup); const rtm = new VBA.Runtime(m, env); return VBA.runSync(rtm.runFunction(c.name, args.map(a => argVal(a, env))), { maxSteps: 2e5 }); };
        const u = call(mod), s = call(sol);
        const label = c.name + '(' + args.map(argStr).join(', ') + ')';
        if (!u.ok) items.push({ ok: false, title: label, detail: u.timeout ? 'Endless loop?' : errText(u.error) });
        else { const ok = same(u.value, s.value); items.push({ ok, title: label, detail: ok ? '= ' + fmt(s.value) : 'expected ' + fmt(s.value) + ', yours ' + fmt(u.value) }); }
      }
    } else if (c.k === 'draws') {
      if (!mod.procs.has(c.name.toLowerCase())) { items.push({ ok: false, title: 'Function ' + c.name + ' is missing', detail: 'Keep the name ' + c.name + '.' }); continue; }
      const env = VBA.makeEnv(task.setup), rtm = new VBA.Runtime(mod, env);
      for (const run of c.runs) {
        const vals: number[] = [];
        let fail: Item | null = null;
        for (let i = 0; i < run.n && !fail; i++) {
          const r = VBA.runSync(rtm.runFunction(c.name, run.args.map(a => argVal(a, env))), { maxSteps: 1e5 });
          if (!r.ok) fail = { ok: false, title: c.name + '(' + run.args.map(argStr).join(', ') + ')', detail: r.timeout ? 'Endless loop?' : errText(r.error) };
          else if (typeof r.value !== 'number' && typeof r.value !== 'boolean') fail = { ok: false, title: c.name + ' returns a number', detail: 'Yours returns ' + fmt(r.value) + '.' };
          else vals.push(typeof r.value === 'boolean' ? (r.value ? -1 : 0) : r.value);
        }
        if (fail) { items.push(fail); break; }
        items.push(...run.test(vals));
      }
    } else if (c.k === 'cellstats') {
      const u = runMacro(mod, task.macro, task.setup, Math.random);
      if (u.missing) { items.push({ ok: false, title: 'Macro ' + task.macro + ' is missing', detail: 'Keep the name: the check starts "' + task.macro + '".' }); continue; }
      main = { user: u.env, sol: runMacro(sol, task.macro, task.setup, Math.random).env, diff: null, sheet: c.sheet || null };
      if (u.r.timeout) { items.push({ ok: false, title: 'Stopped', detail: 'Still running after 300,000 steps: probably an endless loop.' }); continue; }
      if (!u.r.ok) { items.push({ ok: false, title: 'Error while running', detail: errText(u.r.error) }); continue; }
      const sh = sheetOf(u.env, c.sheet), a = VBA.parseA1(c.ref), vals: (number | string | null)[] = [];
      for (let r = a.r1; r <= a.r2; r++) for (let cc = a.c1; cc <= a.c2; cc++) { const v = VBA.cellGet(sh, r, cc); vals.push(v === VBA.EMPTY ? null : typeof v === 'number' || typeof v === 'string' ? v : String(v)); }
      items.push(...c.test(vals));
    }
  }
  if (!main && task.macro && mod.procs.has(task.macro.toLowerCase())) {
    const u = runMacro(mod, task.macro, task.setup, seeded(1));
    main = { user: u.env, sol: runMacro(sol, task.macro, task.setup, seeded(1)).env, diff: null, sheet: null };
  }
  return { items, ok: items.length > 0 && items.every(i => i.ok), main };
}

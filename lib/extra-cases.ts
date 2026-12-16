/* Exam-style cases for the subject extras (Financial Derivatives' exam prep, Investment and Financing Decisions'
   exercise sheets): a scenario with numbered questions that build on each other, each with number or choice answers
   and a worked solution. `renderCase` draws one case into a shadow root and grades it question by question or all at
   once; numbers follow the decimal separator chosen under Settings → Display, answers pass within 2%. */
import { numPrefs } from './numfmt';

export type NumSub = { k: 'num'; label: string; ans: number; unit: string; d?: number };
export type McSub = { k: 'mc'; label?: string; opts: string[]; correct: number };
export type Sub = NumSub | McSub;
export type CaseQ = { text: string; subs: Sub[]; sol: string; fig?: string };
export type Case = { fam: string; title: string; intro: string; qs: CaseQ[] };
/** How a unit shows: `label` next to the input, `pre` and `suf` around the correct answer. */
export type UnitSpec = { label: string; pre?: string; suf?: string };

const comma = () => { try { return numPrefs().sep === 'comma'; } catch { return false; } };
/** A number with d decimals, thousands spaced, a real minus sign. */
export function F(x: number, d = 2): string {
  if (!Number.isFinite(x)) return String(x);
  if (Math.abs(x) < 0.5 * 10 ** -d) x = 0;
  const [i, f] = Math.abs(x).toFixed(d).split('.');
  return (x < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (f ? (comma() ? ',' : '.') + f : '');
}

/** Reads a typed number: decimal comma or point, thousands separators, a unit or sign around it. */
export function parseNum(raw: string): number {
  let s = String(raw || '').trim().replace(/[−–]/g, '-').replace(/[€$%\s  ']|thousand|days|years|shares|x$/gi, '');
  if (!s) return NaN;
  let neg = false;
  const m = s.match(/^\((.*)\)$/);
  if (m) { neg = true; s = m[1]; }
  const nc = (s.match(/,/g) || []).length, nd = (s.match(/\./g) || []).length;
  if (nc && nd) { if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, ''); }
  else if (nc) s = nc === 1 ? s.replace(',', '.') : s.replace(/,/g, '');
  else if (nd > 1) s = s.replace(/\./g, '');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  const x = parseFloat(s);
  return neg ? -Math.abs(x) : x;
}

/** Within 2% (at least 0.011, or 0.05 points for percentages); a percentage may also be entered as a decimal. */
export function isOk(ans: number, unit: string, x: number): boolean {
  if (!Number.isFinite(x)) return false;
  const tol = Math.max(0.02 * Math.abs(ans), unit === 'pct' ? 0.05 : 0.011);
  const hit = (y: number) => Math.abs(y - ans) <= tol;
  return hit(x) || (unit === 'pct' && Math.abs(x) <= 1.5 && hit(x * 100));
}

/** Correct answer as text. */
export function answerText(s: Sub, units: Record<string, UnitSpec>): string {
  if (s.k === 'mc') return String.fromCharCode(65 + s.correct) + ': ' + s.opts[s.correct];
  const d = s.d ?? (Math.abs(s.ans) < 1 && s.unit !== 'pct' ? 4 : 2), u = units[s.unit] ?? { label: '' };
  return (s.ans < 0 && Math.abs(s.ans) >= 0.5 * 10 ** -d ? '−' : '') + (u.pre ?? '') + F(Math.abs(s.ans), d) + (u.suf ? ' ' + u.suf : '');
}

export type Tally = { ok: number; of: number };
export type Rendered = { el: HTMLElement; check: () => Tally; onTally: (f: (t: Tally) => void) => void };

let seq = 0;

/** Renders one case; `heading` is the small line above the title ("Group I", the sheet's name). */
export function renderCase(c: Case, heading: string, opts: { perQuestion: boolean; units: Record<string, UnitSpec> }): Rendered {
  const el = document.createElement('section'), id = 'c' + (++seq);
  el.className = 'case';
  el.innerHTML = `<header class="ch"><span class="grp">${heading}</span><h3>${c.title}</h3></header><div class="intro">${c.intro}</div><ol class="qs"></ol>`;
  const list = el.querySelector('.qs')!;
  type Item = { sub: Sub; get: () => number | null; mark: (ok: boolean) => void };
  const graders: (() => Tally & { fresh: boolean })[] = [];
  c.qs.forEach((q, qi) => {
    const li = document.createElement('li');
    li.className = 'q';
    li.innerHTML = `<div class="qt">${q.text}</div><div class="subs"></div>` +
      (opts.perQuestion ? `<div class="qa"><button class="btn ghost small chk">Check</button><button class="linkbtn show">Show solution</button></div>` : '') +
      `<div class="qsol" hidden><h4>Solution</h4>${q.sol}${q.fig || ''}</div>`;
    const box = li.querySelector('.subs')!;
    const items: Item[] = q.subs.map((s, si) => {
      const row = document.createElement('div');
      if (s.k === 'num') {
        const fid = `${id}-${qi}-${si}`;
        row.className = 'sub';
        row.innerHTML = `<label class="lab" for="${fid}">${s.label}</label><span class="inp"><input id="${fid}" class="num" inputmode="decimal" autocomplete="off" spellcheck="false"><span class="unit">${opts.units[s.unit]?.label ?? ''}</span></span><span class="corr"></span>`;
        box.appendChild(row);
        const inp = row.querySelector('input')!, corr = row.querySelector('.corr')!;
        return {
          sub: s,
          get: () => { const x = parseNum(inp.value); return Number.isFinite(x) ? x : null; },
          mark: ok => { inp.classList.toggle('ok', ok); inp.classList.toggle('bad', !ok); corr.textContent = ok ? '' : 'Answer: ' + answerText(s, opts.units); },
        };
      }
      row.className = 'sub mcq';
      row.innerHTML = (s.label ? `<div class="lab">${s.label}</div>` : '') + `<ul class="choice-list" role="radiogroup">${s.opts.map((o, i) => `<li role="radio" aria-checked="false" tabindex="0" data-i="${i}"><i class="letter">${String.fromCharCode(65 + i)}</i><span>${o}</span></li>`).join('')}</ul>`;
      box.appendChild(row);
      let sel = -1, locked = false;
      const lis = [...row.querySelectorAll('li')];
      const choose = (i: number) => { if (locked) return; sel = i; lis.forEach((x, j) => { x.classList.toggle('sel', j === i); x.setAttribute('aria-checked', String(j === i)); }); };
      lis.forEach((x, i) => {
        x.addEventListener('click', () => choose(i));
        x.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(i); } });
      });
      return {
        sub: s,
        get: () => (sel < 0 ? null : sel),
        mark: ok => { locked = true; lis.forEach((x, j) => { x.classList.remove('sel'); x.classList.toggle('right', j === s.correct); x.classList.toggle('wrong', !ok && j === sel); }); },
      };
    });
    const sol = li.querySelector('.qsol') as HTMLElement, btn = li.querySelector('.chk') as HTMLButtonElement | null;
    let done = false;
    const grade = () => {
      if (done) return { ok: 0, of: 0, fresh: false };
      done = true;
      let ok = 0;
      for (const it of items) {
        const v = it.get();
        const good = v != null && (it.sub.k === 'num' ? isOk(it.sub.ans, it.sub.unit, v) : v === it.sub.correct);
        it.mark(good);
        if (good) ok++;
      }
      sol.hidden = false;
      li.querySelectorAll('input').forEach(i => { (i as HTMLInputElement).readOnly = true; });
      li.querySelector('.qa')?.remove();
      return { ok, of: items.length, fresh: true };
    };
    graders.push(grade);
    if (btn) {
      btn.addEventListener('click', () => { const g = grade(); onQ(g.ok, g.of); });
      li.querySelector('.show')!.addEventListener('click', () => { const g = grade(); onQ(g.ok, g.of); });
      li.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') btn.click(); });
    }
    list.appendChild(li);
  });
  let tally: Tally = { ok: 0, of: 0 };
  const listeners: ((t: Tally) => void)[] = [];
  function onQ(ok: number, of: number) { if (!of) return; tally = { ok: tally.ok + ok, of: tally.of + of }; listeners.forEach(f => f(tally)); }
  return {
    el,
    check: () => { for (const g of graders) { const r = g(); if (r.fresh) onQ(r.ok, r.of); } return tally; },
    onTally: f => { listeners.push(f); },
  };
}

/** Styles of the cases and the practice bar inside the shadow root (on top of EXTRA_CSS from lib/extra.ts). */
export const CASE_CSS = String.raw`
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; margin: 14px 0 6px; }
.pick { display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: calc(14.5px * var(--fs)); }
.pick select {
  font: inherit; color: var(--ink); height: 40px; padding: 0 10px; max-width: 100%;
  border: 1px solid var(--field); border-radius: var(--r-sm); background: #fff;
}
.pick select:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--ring); }
.lede { font-size: calc(14.5px * var(--fs)); margin: 6px 0 14px; max-width: var(--measure); }
.btn.small { min-height: 38px; min-width: 0; padding: 0 18px; font-size: calc(14px * var(--fs)); }

.case {
  margin: 14px 0 18px; padding: 6px 32px 20px; background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow);
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
}
.ch { padding: 16px 0 10px; margin-bottom: 12px; border-bottom: 1px solid var(--rule); }
.ch .grp { color: var(--muted); font-size: calc(13.5px * var(--fs)); }
.ch h3 { margin: 2px 0 0; font-size: calc(20px * var(--fs)); }
.intro { font-size: calc(16.5px * var(--fs)); }
.intro p, .qt { max-width: var(--measure); }
.intro ul { max-width: var(--measure); }

.qs { margin: 8px 0 0; padding-left: 1.6em; }
.q { padding: 14px 0 10px; border-top: 1px solid var(--rule); }
.q::marker { font-weight: 600; color: var(--muted); }
.qt { margin-bottom: 8px; }
.sub { display: grid; grid-template-columns: 1fr auto; gap: 2px 16px; align-items: center; padding: 6px 0; }
.sub .lab { color: var(--ink-2); font-size: calc(15px * var(--fs)); }
.sub .inp { display: flex; align-items: center; gap: 8px; white-space: nowrap; }
.sub .unit { display: inline-block; min-width: 3.2em; color: var(--muted); font-size: calc(14px * var(--fs)); }
.sub .corr { grid-column: 1 / 3; text-align: right; font-size: calc(13.5px * var(--fs)); font-weight: 500; color: var(--wrong); min-height: 0; }
.sub .corr:empty { display: none; }
.sub.mcq { display: block; }
.sub.mcq .lab { margin-bottom: 4px; }
.choice-list li { line-height: 1.5; }
.qa { display: flex; align-items: center; gap: 14px; margin-top: 8px; }

.qsol { margin-top: 12px; padding: 10px 0 4px 14px; border-left: 2px solid var(--accent); color: var(--ink-2); font-size: calc(15px * var(--fs)); }
.qsol h4 { margin: 0 0 6px; font-size: calc(15px * var(--fs)); }
.qsol p { margin: 0 0 8px; max-width: var(--measure); }
table.tbl td.n, table.tbl th.n { text-align: right; }
table.tbl td, table.tbl th { padding: 6px 12px; }

.score { color: var(--muted); font-size: calc(14px * var(--fs)); min-height: 1.6em; font-variant-numeric: tabular-nums; }
.actions { display: flex; align-items: center; gap: 18px; margin: 10px 0 24px; flex-wrap: wrap; }
@media (max-width: 700px) { .case { padding: 4px 16px 16px; } .sub { grid-template-columns: 1fr; } .sub .corr { text-align: left; } }
`;

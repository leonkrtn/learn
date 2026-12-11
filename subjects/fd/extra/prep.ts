/* Financial Derivatives exam prep: whole exam groups (./prep-cases.ts) in practice and mock-exam mode. Practice shows
   one group of a chosen family and checks it question by question; the mock exam draws one group per area (Groups I to
   IV, about two hours) and grades everything when it is handed in. Progress stays in this browser (localStorage).
   Rendered into a shadow root with the site's tokens (lib/extra.ts). */
import { EXTRA_CSS } from '../../../lib/extra';
import { AREAS, F, FAMILIES, mockExam, type Case, type Sub } from './prep-cases';
import { isOk, parseNum } from './hedging';
import { CSS } from './prep-style';

const KEY = 'fd-exam-prep';
type Stats = { fam: Record<string, { n: number; ok: number; of: number }>; mocks: { at: number; ok: number; of: number; min: number }[] };
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const UNIT: Record<string, string> = { eur: '€', n: '', pct: '%', m: '€ m', msh: 'm sh.' };

/** Correct answer as text. */
function answerText(s: Sub): string {
  if (s.k === 'mc') return String.fromCharCode(65 + s.correct) + ': ' + s.opts[s.correct];
  const d = s.d ?? (Math.abs(s.ans) < 1 && s.unit !== 'pct' ? 4 : 2);
  return (s.unit === 'eur' ? (s.ans < 0 ? '−€' : '€') + F(Math.abs(s.ans), d) : F(s.ans, d) + (UNIT[s.unit] ? ' ' + UNIT[s.unit] : ''));
}

type Tally = { ok: number; of: number };
type Rendered = { el: HTMLElement; check: () => Tally; onTally: (f: (t: Tally) => void) => void };

/** Renders one case; `heading` is "Group I" in the mock exam. */
function renderCase(c: Case, heading: string, opts: { perQuestion: boolean }): Rendered {
  const el = document.createElement('section');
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
        row.className = 'sub';
        row.innerHTML = `<label class="lab" for="i${qi}-${si}">${s.label}</label><span class="inp"><input id="i${qi}-${si}" class="num" inputmode="decimal" autocomplete="off" spellcheck="false"><span class="unit">${UNIT[s.unit]}</span></span><span class="corr"></span>`;
        box.appendChild(row);
        const inp = row.querySelector('input')!, corr = row.querySelector('.corr')!;
        return {
          sub: s,
          get: () => { const x = parseNum(inp.value); return Number.isFinite(x) ? x : null; },
          mark: ok => { inp.classList.toggle('ok', ok); inp.classList.toggle('bad', !ok); corr.textContent = ok ? '' : 'Answer: ' + answerText(s); },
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
        const good = v != null && (it.sub.k === 'num' ? isOk(it.sub.ans, it.sub.unit === 'pct' ? 'pct' : it.sub.unit, v) : v === it.sub.correct);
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

const SHELL = `<div class="wrap prep">
  <nav class="tabs" role="tablist"><button data-tab="practice" class="on">Practice a group</button><button data-tab="mock">Mock exam</button><button data-tab="stats">Statistics</button></nav>
  <div id="view"></div>
</div>`;

export function mount(root: ShadowRoot): () => void {
  root.innerHTML = `<style>${EXTRA_CSS}${CSS}</style>` + SHELL;
  const view = root.querySelector('#view') as HTMLElement;
  let ST: Stats = { fam: {}, mocks: [] };
  try { ST = { ...ST, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* fresh */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch { /* private mode */ } };
  let timer: ReturnType<typeof setInterval> | null = null;
  const stopTimer = () => { if (timer) clearInterval(timer); timer = null; };
  let famSel = 'random';

  function record(fam: string, ok: number, of: number, newCase: boolean) {
    const s = ST.fam[fam] || (ST.fam[fam] = { n: 0, ok: 0, of: 0 });
    if (newCase) s.n++;
    s.ok += ok; s.of += of; save();
  }

  function practice() {
    stopTimer();
    const fam = famSel === 'random' ? FAMILIES[Math.floor(Math.random() * FAMILIES.length)] : FAMILIES.find(f => f.id === famSel)!;
    const c = fam.gen();
    const area = AREAS.find(a => a.id === fam.area)!;
    view.innerHTML = `<div class="bar"><label class="pick">Group <select id="fam"><option value="random">Random group</option>${AREAS.map(a => `<optgroup label="${a.name}">${FAMILIES.filter(f => f.area === a.id).map(f => `<option value="${f.id}"${f.id === famSel ? ' selected' : ''}>${f.name}</option>`).join('')}</optgroup>`).join('')}</select></label><button class="btn ghost" id="new">New group</button></div>` +
      `<p class="muted lede">Questions build on each other, as in the exam: answer, then check each question to see the worked solution. Enter numbers without units; decimal comma and point both work; 2% tolerance.</p>`;
    const r = renderCase(c, area.name, { perQuestion: true });
    const score = document.createElement('div');
    score.className = 'score';
    view.appendChild(r.el);
    view.appendChild(score);
    let first = true, last = { ok: 0, of: 0 };
    r.onTally(t => {
      record(c.fam, t.ok - last.ok, t.of - last.of, first); first = false; last = t;
      score.textContent = `${t.ok} of ${t.of} answers right so far`;
    });
    const act = document.createElement('div');
    act.className = 'actions';
    act.innerHTML = `<button class="btn" id="all">Check all</button><button class="linkbtn" id="next">Next group</button>`;
    view.appendChild(act);
    act.querySelector('#all')!.addEventListener('click', () => r.check());
    act.querySelector('#next')!.addEventListener('click', practice);
    view.querySelector('#new')!.addEventListener('click', practice);
    view.querySelector('#fam')!.addEventListener('change', e => { famSel = (e.target as HTMLSelectElement).value; practice(); });
  }

  function mockStart() {
    stopTimer();
    const best = ST.mocks.length ? Math.max(...ST.mocks.map(m => m.ok / m.of)) : null;
    view.innerHTML = `<div class="intro-card"><h3>Mock exam</h3><p>Four groups, one from each area, as in the sample exam: ${AREAS.map((a, i) => `<b>Group ${ROMAN[i]}</b> ${a.name.toLowerCase()}`).join('; ')}. Each group is a case with questions that build on each other.</p><p>Plan about 2 hours. The clock only shows the time; nothing is checked until you hand in. Work on paper where the exam asks for a plot or a tree and enter the numbers that characterise it.</p>${best != null ? `<p class="muted">Best result so far: ${F(best * 100, 0)}% (${ST.mocks.length} mock exam${ST.mocks.length > 1 ? 's' : ''}).</p>` : ''}<button class="btn" id="go">Start mock exam</button></div>`;
    view.querySelector('#go')!.addEventListener('click', mockRun);
  }

  function mockRun() {
    const cases = mockExam(), t0 = Date.now();
    view.innerHTML = `<div class="clock" role="timer"><span id="tm">0:00</span><span class="muted"> of about 2:00</span><button class="linkbtn" id="hand1">Hand in</button></div>`;
    const rs = cases.map((c, i) => { const r = renderCase(c, 'Group ' + ROMAN[i], { perQuestion: false }); view.appendChild(r.el); return r; });
    const act = document.createElement('div');
    act.className = 'actions';
    act.innerHTML = `<button class="btn" id="hand">Hand in</button>`;
    view.appendChild(act);
    const tm = view.querySelector('#tm')!;
    const fmtT = (ms: number) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s % 60).padStart(2, '0'); };
    timer = setInterval(() => { tm.textContent = fmtT(Date.now() - t0); }, 1000);
    const hand = () => {
      stopTimer();
      const res = rs.map(r => r.check()), ok = res.reduce((a, x) => a + x.ok, 0), of = res.reduce((a, x) => a + x.of, 0);
      cases.forEach((c, i) => record(c.fam, res[i].ok, res[i].of, true));
      const min = Math.round((Date.now() - t0) / 60000);
      ST.mocks.push({ at: Date.now(), ok, of, min }); ST.mocks = ST.mocks.slice(-20); save();
      const sum = document.createElement('div');
      sum.className = 'result';
      sum.innerHTML = `<h3>${ok} of ${of} answers right (${F(of ? ok / of * 100 : 0, 0)}%)</h3><p class="muted">Time ${fmtT(Date.now() - t0)}. ${res.map((x, i) => `Group ${ROMAN[i]}: ${x.ok}/${x.of}`).join(' · ')}. Solutions are shown under each question.</p><button class="btn ghost" id="again">New mock exam</button>`;
      view.querySelector('.clock')!.replaceWith(sum);
      sum.querySelector('#again')!.addEventListener('click', mockStart);
      act.innerHTML = `<button class="btn ghost" id="again2">New mock exam</button>`;
      act.querySelector('#again2')!.addEventListener('click', mockStart);
      sum.scrollIntoView?.({ block: 'start' });
    };
    act.querySelector('#hand')!.addEventListener('click', hand);
    view.querySelector('#hand1')!.addEventListener('click', hand);
  }

  function stats() {
    stopTimer();
    const rows = FAMILIES.map(f => { const s = ST.fam[f.id]; return `<tr><th>${f.name}</th><td class="n">${s ? s.n : 0}</td><td class="n">${s && s.of ? F(s.ok / s.of * 100, 0) + '%' : '—'}</td></tr>`; }).join('');
    const mocks = ST.mocks.slice().reverse().map(m => `<tr><th>${new Date(m.at).toLocaleDateString()}</th><td class="n">${m.ok}/${m.of}</td><td class="n">${F(m.ok / m.of * 100, 0)}%</td><td class="n">${m.min} min</td></tr>`).join('');
    view.innerHTML = `<h3>Groups practised</h3><div class="tscroll"><table class="tbl"><thead><tr><th>Group</th><th class="n">Cases</th><th class="n">Right</th></tr></thead><tbody>${rows}</tbody></table></div>` +
      `<h3>Mock exams</h3>${mocks ? `<div class="tscroll"><table class="tbl"><thead><tr><th>Date</th><th class="n">Answers</th><th class="n">Score</th><th class="n">Time</th></tr></thead><tbody>${mocks}</tbody></table></div>` : '<p class="muted">No mock exam yet.</p>'}` +
      `<p><button class="linkbtn" id="reset">Reset statistics</button></p>`;
    view.querySelector('#reset')!.addEventListener('click', () => { if (!confirm('Reset the exam prep statistics in this browser?')) return; ST = { fam: {}, mocks: [] }; save(); stats(); });
  }

  const tabs = [...root.querySelectorAll('.tabs button')] as HTMLButtonElement[];
  const go = (t: string) => { tabs.forEach(b => b.classList.toggle('on', b.dataset.tab === t)); if (t === 'practice') practice(); else if (t === 'mock') mockStart(); else stats(); };
  tabs.forEach(b => b.addEventListener('click', () => go(b.dataset.tab!)));
  go('practice');
  return () => { stopTimer(); root.innerHTML = ''; };
}

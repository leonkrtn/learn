/* Investment and Financing Decisions group work: quiz on what Group 41 did in its two assignments (./group-cases.ts),
   a summary to read before the exam and per-part statistics. Progress stays in this browser (localStorage). Rendered
   into a shadow root with the site's tokens (lib/extra.ts) and the shared case renderer (lib/extra-cases.ts). */
import { EXTRA_CSS } from '@/lib/extra';
import { CASE_CSS, F, renderCase } from '@/lib/extra-cases';
import { GROUPS, SECTIONS, SUMMARY, mixed } from './group-cases';
import { UNITS } from './kit';

const KEY = 'ifd-group';
type Stats = { sec: Record<string, { n: number; ok: number; of: number }>; pick?: string };

const CSS = String.raw`
.group h3 { font-size: calc(19px * var(--fs)); margin: 18px 0 8px; }
.pick select { max-width: min(100%, 28rem); }
.from { display: block; color: var(--muted); font-size: calc(13px * var(--fs)); margin-bottom: 2px; }
.summary { max-width: var(--measure); }
.summary li { margin: 6px 0; }
.summary .tscroll { max-width: none; margin: 10px 0 18px; }
`;

const SHELL = `<div class="wrap group">
  <nav class="tabs" role="tablist"><button data-tab="quiz" class="on">Quiz</button><button data-tab="summary">Summary</button><button data-tab="stats">Statistics</button></nav>
  <div id="view"></div>
</div>`;

const MIXED = 'mixed';
const LEDE = (id: string) =>
  id.startsWith('transfer.') ? 'The assignments’ methods on a new mini case, with new numbers each time: what an exam could ask beyond your own numbers.'
  : id.startsWith('concepts.') ? 'Why the group did what it did and what changes under other assumptions, drawn at random from a large pool. Shuffle again for new questions.'
  : 'What your group did in the two assignments: method, assumptions, reasoning and key results. Check each question to see what the report says.';

export function mount(root: ShadowRoot): () => void {
  root.innerHTML = `<style>${EXTRA_CSS}${CASE_CSS}${CSS}</style>` + SHELL;
  const view = root.querySelector('#view') as HTMLElement;
  let ST: Stats = { sec: {} };
  try { ST = { ...ST, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* fresh */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch { /* private mode */ } };
  let pick = ST.pick === MIXED || SECTIONS.some(s => s.id === ST.pick) ? ST.pick! : SECTIONS[0].id;

  function record(id: string, ok: number, of: number, newRound: boolean) {
    const s = ST.sec[id] || (ST.sec[id] = { n: 0, ok: 0, of: 0 });
    if (newRound) s.n++;
    s.ok += ok; s.of += of; save();
  }

  function quiz() {
    ST.pick = pick; save();
    const opts = `<option value="${MIXED}"${pick === MIXED ? ' selected' : ''}>Mixed: 10 random questions</option>` +
      GROUPS.map(g => `<optgroup label="${g.name}">${g.sections.map(s => `<option value="${s.id}"${s.id === pick ? ' selected' : ''}>${s.name}</option>`).join('')}</optgroup>`).join('');
    view.innerHTML = `<div class="bar"><label class="pick">Part <select id="part">${opts}</select></label><button class="btn ghost" id="again">Shuffle again</button></div>` +
      `<p class="muted lede">${LEDE(pick)} Numbers within 2%; decimal comma and point both work.</p>`;
    const sec = SECTIONS.find(s => s.id === pick);
    const c = sec ? sec.gen() : mixed(10);
    const head = sec ? GROUPS.find(g => g.sections.includes(sec))!.name : 'Group work';
    const r = renderCase(c, head, { perQuestion: true, units: UNITS });
    view.appendChild(r.el);
    const score = document.createElement('div');
    score.className = 'score';
    view.appendChild(score);
    let first = true, last = { ok: 0, of: 0 };
    r.onTally(t => {
      record(pick, t.ok - last.ok, t.of - last.of, first);
      first = false; last = t;
      score.textContent = `${t.ok} of ${t.of} answers right so far`;
    });
    const act = document.createElement('div');
    act.className = 'actions';
    act.innerHTML = `<button class="btn" id="all">Check all</button><button class="linkbtn" id="next">${sec ? 'Next part' : 'Ten new questions'}</button>`;
    view.appendChild(act);
    act.querySelector('#all')!.addEventListener('click', () => { r.check(); });
    act.querySelector('#next')!.addEventListener('click', () => {
      if (sec) { const i = SECTIONS.indexOf(sec); pick = SECTIONS[(i + 1) % SECTIONS.length].id; }
      quiz(); view.scrollIntoView?.({ block: 'start' });
    });
    view.querySelector('#again')!.addEventListener('click', quiz);
    view.querySelector('#part')!.addEventListener('change', e => { pick = (e.target as HTMLSelectElement).value; quiz(); });
  }

  function summary() {
    view.innerHTML = `<div class="summary">${SUMMARY}</div>`;
  }

  function stats() {
    const row = (id: string, name: string) => {
      const x = ST.sec[id];
      return `<tr><td>${name}</td><td class="n">${x ? x.n : 0}</td><td class="n">${x && x.of ? F(x.ok / x.of * 100, 0) + '%' : '—'}</td></tr>`;
    };
    const rows = GROUPS.map(g => `<tr><th colspan="3">${g.name}</th></tr>` + g.sections.map(s => row(s.id, s.name)).join('')).join('') +
      `<tr><th colspan="3">Both assignments</th></tr>` + row(MIXED, 'Mixed questions');
    const all = Object.values(ST.sec).reduce((a, x) => ({ n: a.n + x.n, ok: a.ok + x.ok, of: a.of + x.of }), { n: 0, ok: 0, of: 0 });
    view.innerHTML = `<h3>Rounds played</h3><p class="muted">${all.n} round${all.n === 1 ? '' : 's'}${all.of ? `, ${F(all.ok / all.of * 100, 0)}% of ${all.of} answers right` : ''}.</p>` +
      `<div class="tscroll"><table class="tbl"><thead><tr><th>Part</th><th class="n">Rounds</th><th class="n">Right</th></tr></thead><tbody>${rows}</tbody></table></div>` +
      `<p><button class="linkbtn" id="reset">Reset statistics</button></p>`;
    view.querySelector('#reset')!.addEventListener('click', () => { if (!confirm('Reset the group work statistics in this browser?')) return; ST = { sec: {}, pick }; save(); stats(); });
  }

  const tabs = [...root.querySelectorAll('.tabs button')] as HTMLButtonElement[];
  const go = (t: string) => { tabs.forEach(x => x.classList.toggle('on', x.dataset.tab === t)); if (t === 'quiz') quiz(); else if (t === 'summary') summary(); else stats(); };
  tabs.forEach(x => x.addEventListener('click', () => go(x.dataset.tab!)));
  go('quiz');
  return () => { root.innerHTML = ''; };
}

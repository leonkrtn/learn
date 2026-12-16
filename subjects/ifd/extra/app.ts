/* Investment and Financing Decisions exercise sheets: every exercise of the course's sheets (./cases.ts) with fresh
   numbers, grouped by sheet. Practice shows a whole sheet or one exercise and checks it question by question; the
   statistics count cases and right answers per exercise. Progress stays in this browser (localStorage). Rendered into
   a shadow root with the site's tokens (lib/extra.ts) and the shared case renderer (lib/extra-cases.ts). */
import { EXTRA_CSS } from '@/lib/extra';
import { CASE_CSS, F, renderCase } from '@/lib/extra-cases';
import { FAMILIES, SHEETS } from './cases';
import { UNITS } from './kit';

const KEY = 'ifd-sheets';
type Stats = { fam: Record<string, { n: number; ok: number; of: number }>; sheet?: string; ex?: string };

const CSS = String.raw`
.sheets h3 { font-size: calc(19px * var(--fs)); margin: 18px 0 8px; }
.pick select { max-width: min(100%, 26rem); }
`;

const SHELL = `<div class="wrap sheets">
  <nav class="tabs" role="tablist"><button data-tab="practice" class="on">Practice</button><button data-tab="stats">Statistics</button></nav>
  <div id="view"></div>
</div>`;

export function mount(root: ShadowRoot): () => void {
  root.innerHTML = `<style>${EXTRA_CSS}${CASE_CSS}${CSS}</style>` + SHELL;
  const view = root.querySelector('#view') as HTMLElement;
  let ST: Stats = { fam: {} };
  try { ST = { ...ST, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* fresh */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch { /* private mode */ } };
  let sheetId = SHEETS.some(s => s.id === ST.sheet) ? ST.sheet! : SHEETS[0].id;
  let exId = ST.ex || 'all';

  function record(fam: string, ok: number, of: number, newCase: boolean) {
    const s = ST.fam[fam] || (ST.fam[fam] = { n: 0, ok: 0, of: 0 });
    if (newCase) s.n++;
    s.ok += ok; s.of += of; save();
  }

  function practice() {
    const sheet = SHEETS.find(s => s.id === sheetId)!;
    if (exId !== 'all' && !sheet.families.some(f => f.id === exId)) exId = 'all';
    ST.sheet = sheetId; ST.ex = exId; save();
    const fams = exId === 'all' ? sheet.families : sheet.families.filter(f => f.id === exId);
    view.innerHTML = `<div class="bar"><label class="pick">Sheet <select id="sheet">${SHEETS.map(s => `<option value="${s.id}"${s.id === sheetId ? ' selected' : ''}>${s.name}</option>`).join('')}</select></label>` +
      `<label class="pick">Exercise <select id="ex"><option value="all">All exercises (${sheet.families.length})</option>${sheet.families.map(f => `<option value="${f.id}"${f.id === exId ? ' selected' : ''}>${f.name}</option>`).join('')}</select></label>` +
      `<button class="btn ghost" id="new">New numbers</button></div>` +
      `<p class="muted lede">Every exercise of the sheet with new numbers each time. Questions build on each other: answer, then check each question to see the worked solution. Enter numbers without units; decimal comma and point both work; 2% tolerance.</p>`;
    const score = document.createElement('div');
    score.className = 'score';
    let total = { ok: 0, of: 0 };
    const checks: (() => void)[] = [];
    for (const f of fams) {
      const c = f.gen(), r = renderCase(c, `${sheet.name} · ${f.name.replace(/:.*$/, '')}`, { perQuestion: true, units: UNITS });
      view.appendChild(r.el);
      let first = true, last = { ok: 0, of: 0 };
      r.onTally(t => {
        record(f.id, t.ok - last.ok, t.of - last.of, first);
        total = { ok: total.ok + t.ok - last.ok, of: total.of + t.of - last.of };
        first = false; last = t;
        score.textContent = `${total.ok} of ${total.of} answers right so far`;
      });
      checks.push(() => { r.check(); });
    }
    view.appendChild(score);
    const act = document.createElement('div');
    act.className = 'actions';
    act.innerHTML = `<button class="btn" id="all">Check all</button><button class="linkbtn" id="next">New numbers</button>`;
    view.appendChild(act);
    act.querySelector('#all')!.addEventListener('click', () => checks.forEach(f => f()));
    act.querySelector('#next')!.addEventListener('click', () => { practice(); view.scrollIntoView?.({ block: 'start' }); });
    view.querySelector('#new')!.addEventListener('click', practice);
    view.querySelector('#sheet')!.addEventListener('change', e => { sheetId = (e.target as HTMLSelectElement).value; exId = 'all'; practice(); });
    view.querySelector('#ex')!.addEventListener('change', e => { exId = (e.target as HTMLSelectElement).value; practice(); });
  }

  function stats() {
    const rows = SHEETS.map(s => `<tr><th colspan="3">${s.name}</th></tr>` + s.families.map(f => {
      const x = ST.fam[f.id];
      return `<tr><td>${f.name}</td><td class="n">${x ? x.n : 0}</td><td class="n">${x && x.of ? F(x.ok / x.of * 100, 0) + '%' : '—'}</td></tr>`;
    }).join('')).join('');
    const all = FAMILIES.reduce((a, f) => { const x = ST.fam[f.id]; return x ? { n: a.n + x.n, ok: a.ok + x.ok, of: a.of + x.of } : a; }, { n: 0, ok: 0, of: 0 });
    view.innerHTML = `<h3>Exercises practised</h3><p class="muted">${all.n} case${all.n === 1 ? '' : 's'}${all.of ? `, ${F(all.ok / all.of * 100, 0)}% of ${all.of} answers right` : ''}.</p>` +
      `<div class="tscroll"><table class="tbl"><thead><tr><th>Exercise</th><th class="n">Cases</th><th class="n">Right</th></tr></thead><tbody>${rows}</tbody></table></div>` +
      `<p><button class="linkbtn" id="reset">Reset statistics</button></p>`;
    view.querySelector('#reset')!.addEventListener('click', () => { if (!confirm('Reset the exercise sheet statistics in this browser?')) return; ST = { fam: {}, sheet: sheetId, ex: exId }; save(); stats(); });
  }

  const tabs = [...root.querySelectorAll('.tabs button')] as HTMLButtonElement[];
  const go = (t: string) => { tabs.forEach(x => x.classList.toggle('on', x.dataset.tab === t)); if (t === 'practice') practice(); else stats(); };
  tabs.forEach(x => x.addEventListener('click', () => go(x.dataset.tab!)));
  go('practice');
  return () => { root.innerHTML = ''; };
}

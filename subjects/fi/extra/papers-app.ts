/* Financial Investments paper trainer: which paper was in which lecture, what it studied and what it found.
   Three ways to practise in rounds (multiple choice in three directions, matching boards, recall of authors and
   year) plus a list of all papers by lecture. Nothing is stored: every round starts fresh. */
import { EXTRA_CSS } from '../../../lib/extra';
import { localizeText } from '../../../lib/numfmt';
import { LECTURE_NAMES, PAPERS, type Paper } from './papers';
import {
  type Board, type MatchBy, type McKind, type McQ, MC_KINDS, authorsOk, boardText, drawPapers, makeBoard, makeMc,
  poolOf, shuffle, yearOk,
} from './papers-quiz';
import { CSS as TRAINER_CSS } from './style';
import { CSS } from './papers-style';
import { SIDE_CSS } from './side-style';

type Tab = 'mc' | 'match' | 'recall' | 'list';
const TABS: [Tab, string, string][] = [
  ['mc', 'Multiple choice', '10 questions, findings and papers both ways'],
  ['match', 'Matching', '3 boards: pair papers and findings'],
  ['recall', 'Recall', '8 papers: type authors and year'],
  ['list', 'All papers', 'Read them by lecture'],
];
const ROUND = { mc: 10, match: 3, recall: 8 } as const;
const BOARD = 5;

type McItem = McQ & { sel: number | null };
type MatchItem = Board & { pairs: (number | null)[]; pick: { side: 'l' | 'r'; i: number } | null };
type RecallItem = { paper: Paper; ok?: [boolean, boolean] };
type Round =
  | { mode: 'mc'; items: McItem[] }
  | { mode: 'match'; items: MatchItem[] }
  | { mode: 'recall'; items: RecallItem[] };

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const src = (p: Paper) => [p.journal, `Lecture ${p.lecture}`].filter(Boolean).join(' · ');

/** Everything a paper card says: what it studied and what it found. */
export function card(p: Paper, open = true): string {
  const body = `<p><span class="k">Studied</span>${p.about}</p><p><span class="k">Found</span>${p.result}</p>` +
    (p.details?.length ? `<ul class="pdet">${p.details.map(d => `<li>${d}</li>`).join('')}</ul>` : '');
  const head = `<span class="pcite">${p.cite}</span><span class="psrc">${src(p)}</span><span class="ptopic">${p.topic}${p.title ? ` · “${p.title}”` : ''}</span>`;
  return open ? `<article class="pcard"><header>${head}</header>${body}</article>`
    : `<details class="pcard"><summary>${head}</summary>${body}</details>`;
}

export function mount(root: ShadowRoot): () => void {
  root.innerHTML = `<style>${EXTRA_CSS}${TRAINER_CSS}${SIDE_CSS}${CSS}</style><div class="wrap withside"><aside class="side" id="side" aria-label="Exercise menu"></aside><section id="main"></section></div>`;
  const $ = (s: string) => root.querySelector(s) as HTMLElement | null;

  let tab: Tab = 'mc';
  let lectures: string[] = [];
  let kinds: McKind[] = MC_KINDS.map(k => k.kind);
  let matchBy: MatchBy = 'finding';
  let round: Round | null = null, at = 0, checked = false, score = { c: 0, n: 0 }, missed: Paper[] = [];

  const pool = () => poolOf(lectures);
  const put = (el: HTMLElement, html: string) => { el.innerHTML = localizeText(html); };

  /* ---------- side menu: exercise, lectures, options ---------- */
  function renderSide() {
    const row = (attr: string, on: boolean, label: string, extra = '', radio = false) =>
      `<button type="button" class="srow${on ? ' on' : ''}" ${attr} role="${radio ? 'radio' : 'checkbox'}" aria-checked="${on}"><span class="box${radio ? ' round' : ''}" aria-hidden="true"></span><span class="sl">${label}</span>${extra ? `<span class="sc">${extra}</span>` : ''}</button>`;
    const count = (id: string) => PAPERS.filter(p => p.lecture === id).length;
    let h = `<div class="sgroup"><h3>Practise</h3><nav class="snav">${TABS.map(([t, l, hint]) => `<button type="button" data-tab="${t}" class="${tab === t ? 'on' : ''}" ${tab === t ? 'aria-current="page"' : ''}><span class="sl">${l}</span><span class="sh">${hint}</span></button>`).join('')}</nav></div>`;
    h += `<div class="sgroup" role="group" aria-label="Lectures"><h3>Lectures</h3>${row('data-lec="all"', !lectures.length, 'All lectures', String(PAPERS.length))}` +
      Object.entries(LECTURE_NAMES).map(([id, n]) => row(`data-lec="${id}"`, lectures.includes(id), `${id} · ${n}`, String(count(id)))).join('') + '</div>';
    if (tab === 'mc') h += `<div class="sgroup" role="group" aria-label="Question types"><h3>Question types</h3>${MC_KINDS.map(k => row(`data-kind="${k.kind}"`, kinds.includes(k.kind), k.label)).join('')}</div>`;
    if (tab === 'match') h += `<div class="sgroup" role="radiogroup" aria-label="Match papers with"><h3>Match papers with</h3>${(['finding', 'topic'] as MatchBy[]).map(b => row(`data-by="${b}"`, matchBy === b, b === 'finding' ? 'Key finding' : 'Topic', '', true)).join('')}</div>`;
    const side = $('#side')!, focused = root.activeElement as HTMLElement | null;
    const key = focused && side.contains(focused) ? [...focused.attributes].find(a => a.name.startsWith('data-')) : undefined;
    put(side, h);
    if (key) (side.querySelector(`[${key.name}="${key.value}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
  }

  /* ---------- rounds ---------- */
  function newRound(only?: Paper[]) {
    const ps = only?.length ? only : pool();
    if (tab === 'mc') round = { mode: 'mc', items: drawPapers(ps, only ? ps.length : ROUND.mc).map(p => ({ ...makeMc(p, shuffle(kinds)[0]), sel: null })) };
    else if (tab === 'recall') round = { mode: 'recall', items: drawPapers(ps, only ? ps.length : ROUND.recall).map(paper => ({ paper })) };
    else {
      const n = Math.min(BOARD, ps.length), boards = only ? Math.ceil(ps.length / n) : ROUND.match;
      const drawn = drawPapers(ps, n * boards);
      round = { mode: 'match', items: Array.from({ length: boards }, (_, b) => {
        const board = makeBoard(drawn.slice(b * n, b * n + n), matchBy);
        return { ...board, pairs: board.papers.map(() => null), pick: null };
      }) };
    }
    at = 0; checked = false; score = { c: 0, n: 0 }; missed = [];
    renderItem();
  }

  function meta(label: string) {
    const r = round!;
    return `<div class="meta"><div class="tname">${label} ${at + 1} of ${r.items.length}</div><div class="score">${score.c} / ${score.n} correct</div></div>`;
  }

  function renderItem() {
    const r = round!, box = $('#task')!;
    if (at >= r.items.length) { renderSummary(); return; }
    checked = false;
    if (r.mode === 'mc') {
      const it = r.items[at];
      put(box, meta('Question') + `<div class="prompt"><p>${it.q}</p></div><ul class="choice-list" id="mc">${it.opts.map((o, j) => `<li data-o="${j}" tabindex="0"><span class="letter">${String.fromCharCode(65 + j)}</span><span>${o}</span></li>`).join('')}</ul>` +
        `<div class="actions"><button type="button" class="btn" id="go" data-act="check">Check</button><button type="button" class="skip" data-act="skip">Skip</button></div><div id="fb" class="fb"></div>`);
      (box.querySelector('#mc li') as HTMLElement | null)?.focus({ preventScroll: true });
    } else if (r.mode === 'recall') {
      const p = r.items[at].paper;
      put(box, meta('Paper') + `<div class="prompt"><p class="muted">Lecture ${p.lecture}: ${LECTURE_NAMES[p.lecture]}</p><p><span class="k">Studied</span>${p.about}</p><p><span class="k">Found</span>${p.short}</p></div>` +
        `<div class="recall"><label><span>Authors</span><input class="txt" id="au" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="e.g. Fama and French"></label><label><span>Year</span><input class="num yr" id="yr" type="text" inputmode="numeric" autocomplete="off" placeholder="1992"></label></div>` +
        `<p class="hint">All surnames in any order; “et al.” after the first author is fine for three or more authors. One typo per long name is forgiven.</p>` +
        `<div class="actions"><button type="button" class="btn" id="go" data-act="check">Check</button><button type="button" class="skip" data-act="skip">Skip</button></div><div id="fb" class="fb"></div>`);
      ($('#au') as HTMLInputElement).focus({ preventScroll: true });
    } else renderBoard();
  }

  function renderBoard() {
    const r = round as Extract<Round, { mode: 'match' }>, b = r.items[at], box = $('#task')!;
    const nums = new Map<number, number>(); let k = 0;
    b.pairs.forEach((rv, l) => { if (rv !== null) nums.set(l, ++k); });
    const rightNum = (ri: number) => { const l = b.pairs.indexOf(ri); return l >= 0 ? nums.get(l) : undefined; };
    const state = (l: number) => (!checked ? '' : b.pairs[l] === l ? ' right' : ' wrong');
    const left = b.papers.map((p, l) => {
      const n = nums.get(l), sel = b.pick?.side === 'l' && b.pick.i === l;
      return `<button type="button" class="mi${sel ? ' sel' : ''}${n ? ' paired' : ''}${state(l)}" data-ml="${l}" ${checked ? 'disabled' : ''}><span class="badge">${n ?? ''}</span><span class="mt"><b>${p.cite}</b>${checked && b.pairs[l] !== l ? `<span class="should">${boardText(b, l)}</span>` : ''}</span></button>`;
    }).join('');
    const right = b.right.map(ri => {
      const n = rightNum(ri), sel = b.pick?.side === 'r' && b.pick.i === ri;
      const l = b.pairs.indexOf(ri);
      return `<button type="button" class="mi${sel ? ' sel' : ''}${n ? ' paired' : ''}${l >= 0 ? state(l) : ''}" data-mr="${ri}" ${checked ? 'disabled' : ''}><span class="badge">${n ?? ''}</span><span class="mt">${boardText(b, ri)}</span></button>`;
    }).join('');
    const full = b.pairs.every(x => x !== null);
    put(box, meta('Board') + `<p class="prompt">Pair every paper with its ${b.by === 'topic' ? 'topic' : 'key finding'}: click one on each side. Click a pair again to undo it.</p><div class="board"><div class="col">${left}</div><div class="col">${right}</div></div>` +
      `<div class="actions"><button type="button" class="btn" id="go" data-act="check" ${full || checked ? '' : 'disabled'}>${checked ? (at + 1 < r.items.length ? 'Next board' : 'Finish round') : 'Check'}</button>${checked ? '' : '<button type="button" class="skip" data-act="skip">Skip</button>'}</div>` +
      (checked ? `<div class="fb">${b.papers.map(p => card(p, false)).join('')}</div>` : '<div class="fb"></div>'));
  }

  function pickMatch(side: 'l' | 'r', i: number) {
    const b = (round as Extract<Round, { mode: 'match' }>).items[at];
    // Clicking a paired item undoes that pair and selects it.
    const l0 = side === 'l' ? i : b.pairs.indexOf(i);
    if (l0 >= 0 && b.pairs[l0] !== null) { b.pairs[l0] = null; b.pick = { side, i }; renderBoard(); return; }
    if (b.pick && b.pick.side !== side) {
      const l = side === 'l' ? i : b.pick.i, rv = side === 'r' ? i : b.pick.i;
      b.pairs[l] = rv; b.pick = null;
    } else b.pick = b.pick?.side === side && b.pick.i === i ? null : { side, i };
    renderBoard();
    const go = $('#go'); if (go && !go.hasAttribute('disabled')) go.focus({ preventScroll: true });
  }

  function finishItem(right: number, of: number, wrong: Paper[]) {
    score.c += right; score.n += of; missed.push(...wrong.filter(p => !missed.includes(p)));
    checked = true;
    const sc = root.querySelector('.score'); if (sc) sc.textContent = `${score.c} / ${score.n} correct`;
  }

  function check() {
    const r = round!;
    if (checked) { at++; renderItem(); $('#task')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    if (r.mode === 'mc') {
      const it = r.items[at];
      if (it.sel === null) return;
      const ok = it.sel === it.correct;
      root.querySelectorAll('#mc li').forEach((li, j) => { li.classList.remove('sel'); if (j === it.correct) li.classList.add('right'); else if (j === it.sel) li.classList.add('wrong'); });
      finishItem(ok ? 1 : 0, 1, ok ? [] : [it.paper]);
      const chose = it.optPaper[it.sel];
      put($('#fb')!, `<p class="verdict ${ok ? 'ok' : 'no'}">${ok ? 'Right.' : 'Not quite.'}</p>` +
        (!ok && chose ? `<p class="muted">Your choice belongs to <b>${chose.cite}</b> (lecture ${chose.lecture}: ${chose.topic}).</p>` : '') + card(it.paper));
    } else if (r.mode === 'recall') {
      const it = r.items[at], au = $('#au') as HTMLInputElement, yr = $('#yr') as HTMLInputElement;
      if (!au.value.trim() && !yr.value.trim()) { au.focus(); return; }
      const ok: [boolean, boolean] = [authorsOk(it.paper, au.value), yearOk(it.paper, yr.value)];
      it.ok = ok;
      au.classList.add(ok[0] ? 'ok' : 'bad'); yr.classList.add(ok[1] ? 'ok' : 'bad'); au.readOnly = yr.readOnly = true;
      finishItem(+ok[0] + +ok[1], 2, ok[0] && ok[1] ? [] : [it.paper]);
      put($('#fb')!, `<p class="verdict ${ok[0] && ok[1] ? 'ok' : 'no'}">${ok[0] && ok[1] ? 'Right: ' : 'The paper: '}<b>${it.paper.cite}</b>${it.paper.altYears ? ` (also cited as ${it.paper.altYears.join(', ')})` : ''}</p>` + card(it.paper));
    } else {
      const b = r.items[at];
      if (b.pairs.some(x => x === null)) return;
      const wrong = b.papers.filter((_, l) => b.pairs[l] !== l);
      finishItem(b.papers.length - wrong.length, b.papers.length, wrong);
      renderBoard();
      $('#go')?.focus({ preventScroll: true });
      return;
    }
    const go = $('#go')!; go.textContent = at + 1 < r.items.length ? 'Next' : 'Finish round'; go.focus({ preventScroll: true });
    root.querySelector('.actions .skip')?.remove();
  }

  function renderSummary() {
    const pct = score.n ? Math.round(score.c / score.n * 100) : 0;
    put($('#task')!, `<div class="meta"><div class="tname">Round complete</div><div class="score">${score.c} / ${score.n} correct</div></div>` +
      `<p class="prompt">${score.n ? `${pct}% right.` : 'Everything skipped.'} ${missed.length ? 'Go over the papers you missed:' : score.n ? 'Nothing missed.' : ''}</p>` +
      (missed.length ? `<div class="fb">${missed.map(p => card(p, false)).join('')}</div>` : '') +
      `<div class="actions"><button type="button" class="btn" id="go" data-act="new">New round</button>${missed.length ? '<button type="button" class="btn ghost" data-act="missed">Practise the missed papers</button>' : ''}</div>`);
    $('#go')?.focus({ preventScroll: true });
  }

  function renderList() {
    const ps = pool();
    const groups = Object.keys(LECTURE_NAMES).filter(l => ps.some(p => p.lecture === l));
    put($('#main')!, `<header class="mh"><h2>All papers</h2><span class="muted">${ps.length} papers. Click one to see what it studied and found.</span></header>` +
      groups.map(l => `<section class="lgroup"><h3>Lecture ${l}: ${LECTURE_NAMES[l]}</h3>${ps.filter(p => p.lecture === l).map(p => card(p, false)).join('')}</section>`).join(''));
  }

  function show() {
    renderSide();
    if (tab === 'list') { renderList(); return; }
    const intro = {
      mc: 'Ten questions: which paper found what, and what each paper studied.',
      match: 'Three boards of five: pair each paper with what it is known for.',
      recall: 'Eight papers: read what it studied and found, then type the authors and the year.',
    }[tab];
    put($('#main')!, `<header class="mh"><h2>${TABS.find(t => t[0] === tab)![1]}</h2><span class="muted">${intro}</span></header><section id="task" class="task"></section>`);
    newRound();
  }

  function onClick(e: Event) {
    const t = e.target as HTMLElement;
    const li = t.closest('#mc li') as HTMLElement | null;
    if (li && round?.mode === 'mc' && !checked) {
      round.items[at].sel = +li.dataset.o!;
      li.parentElement!.querySelectorAll('li').forEach(x => x.classList.toggle('sel', x === li));
      return;
    }
    const ml = t.closest('[data-ml]') as HTMLElement | null, mr = t.closest('[data-mr]') as HTMLElement | null;
    if ((ml || mr) && round?.mode === 'match' && !checked) { pickMatch(ml ? 'l' : 'r', +(ml ?? mr)!.dataset[ml ? 'ml' : 'mr']!); return; }
    const tb = t.closest('[data-tab]') as HTMLElement | null;
    if (tb) { tab = tb.dataset.tab as Tab; show(); return; }
    const lec = t.closest('[data-lec]') as HTMLElement | null;
    if (lec) {
      const id = lec.dataset.lec!;
      lectures = id === 'all' ? [] : lectures.includes(id) ? lectures.filter(x => x !== id) : [...lectures, id].sort();
      if (lectures.length === Object.keys(LECTURE_NAMES).length) lectures = [];
      show(); return;
    }
    const kd = t.closest('[data-kind]') as HTMLElement | null;
    if (kd) {
      const k = kd.dataset.kind as McKind;
      const next = kinds.includes(k) ? kinds.filter(x => x !== k) : [...kinds, k];
      if (next.length) { kinds = next; show(); }
      return;
    }
    const by = t.closest('[data-by]') as HTMLElement | null;
    if (by) { matchBy = by.dataset.by as MatchBy; show(); return; }
    const a = t.closest('[data-act]') as HTMLElement | null;
    if (!a) return;
    if (a.dataset.act === 'check') check();
    else if (a.dataset.act === 'skip') { at++; renderItem(); }
    else if (a.dataset.act === 'new') newRound();
    else if (a.dataset.act === 'missed') newRound(missed.slice());
  }

  function onKey(e: Event) {
    const k = e as KeyboardEvent, t = k.target as HTMLElement;
    if ((k.key === ' ' || k.key === 'Enter') && t.matches?.('#mc li')) {
      k.preventDefault();
      // First press selects, a second press on the selected option checks; after checking it moves on.
      if (!checked && !t.classList.contains('sel')) t.click(); else check();
      return;
    }
    if (k.key !== 'Enter' || !round || t.tagName === 'BUTTON' || t.tagName === 'SUMMARY') return;
    if (t.id === 'au' && !checked) { k.preventDefault(); ($('#yr') as HTMLInputElement).focus(); return; }
    if ($('#task')?.contains(t)) { k.preventDefault(); check(); }
  }

  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKey);
  show();
  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('keydown', onKey);
  };
}

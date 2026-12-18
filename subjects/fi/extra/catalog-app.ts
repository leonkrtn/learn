/* Financial Investments question catalogue: the questions of part I of the exam, practised freely.
   Theory questions (true/false and multiple choice with five options) come from catalog/l1–l6; calculation
   questions (numeric multiple choice with fresh numbers) from catalog/calc. Lectures, question types and the
   calculation families are chosen in the side menu; each answer is checked at once and explained. Progress per
   question stays in localStorage, so “not yet answered right” and “wrong last time” can be practised later.
   Subchapters (the topics of a lecture) can be starred, in the menu, above a question or in the list, and then
   practised on their own with “Starred only”; the calculations follow the subchapter of their family. */
import { EXTRA_CSS } from '../../../lib/extra';
import { localizeText } from '../../../lib/numfmt';
import { CATALOG, LECTURE_NAMES, type CatQ } from './catalog';
import { FAMILIES, type CalcQ } from './catalog/calc';
import { type Only, type Stats, known, parseStars, parseStats, plain, poolOf, present, record, toggleStar, topicKey } from './catalog/quiz';
import { shuffle } from './core';
import { CSS as TRAINER_CSS } from './style';
import { SIDE_CSS } from './side-style';
import { CSS as PAPERS_CSS } from './papers-style';
import { CSS } from './catalog-style';

type Tab = 'theory' | 'calc' | 'list';
type Kind = CatQ['kind'];
const TABS: [Tab, string, string][] = [
  ['theory', 'Theory questions', `True/false and multiple choice, ${CATALOG.length} questions`],
  ['calc', 'Calculations', 'Numeric multiple choice with fresh numbers'],
  ['list', 'Question list', 'Every theory question with its answer'],
];
const KINDS: [Kind, string][] = [['tf', 'True / false'], ['mc', 'Multiple choice']];
const ONLY: [Only, string][] = [['all', 'All questions'], ['new', 'Not yet answered right'], ['missed', 'Wrong last time']];
const STORE = 'fi-catalog-v1', CALC_STORE = 'fi-catalog-calc-v1', STAR_STORE = 'fi-catalog-stars-v1';
const LECTURES = Object.keys(LECTURE_NAMES);

type Current =
  | { kind: 'theory'; q: CatQ; opts: string[]; correct: number }
  | { kind: 'calc'; q: CalcQ; opts: string[]; correct: number };

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const letter = (i: number) => String.fromCharCode(65 + i);
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/></svg>';
/** Topics of a lecture in catalogue order. */
const TOPICS: Record<string, string[]> = Object.fromEntries(Object.keys(LECTURE_NAMES).map(l =>
  [l, [...new Set(CATALOG.filter(q => q.lecture === l).map(q => q.topic))]]));

function load<T>(key: string, parse: (s: string | null) => T): T {
  try { return parse(localStorage.getItem(key)); } catch { return parse(null); }
}
function save(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ } }

export function mount(root: ShadowRoot): () => void {
  root.innerHTML = `<style>${EXTRA_CSS}${TRAINER_CSS}${SIDE_CSS}${PAPERS_CSS}${CSS}</style><div class="wrap withside"><aside class="side" id="side" aria-label="Question menu"></aside><section id="main"></section></div>`;
  const $ = (s: string) => root.querySelector(s) as HTMLElement | null;

  let tab: Tab = 'theory';
  let lectures: string[] = [];
  let kinds: Kind[] = ['tf', 'mc'];
  let only: Only = 'all';
  let fams: string[] = FAMILIES.map(f => f.key);
  let stats: Stats = load(STORE, parseStats);
  let calcStats: Record<string, { r: number; n: number }> = load(CALC_STORE, s => { try { return JSON.parse(s || '{}'); } catch { return {}; } });
  let deck: CatQ[] = [], cur: Current | null = null, sel: number | null = null, checked = false;
  let score = { c: 0, n: 0 }, wrapped = false, query = '';
  let stars: string[] = load(STAR_STORE, parseStars), starOnly = false;

  const put = (el: HTMLElement, html: string) => { el.innerHTML = html; };
  const inLectures = (l: string) => !lectures.length || lectures.includes(l);
  const starredIn = () => starOnly ? stars : null;
  const famPool = () => FAMILIES.filter(f => fams.includes(f.key) && inLectures(f.lecture) &&
    (!starOnly || stars.includes(topicKey(f.lecture, f.topic))));
  const starBtn = (key: string, topic: string) => {
    const on = stars.includes(key);
    return `<button type="button" class="tstar${on ? ' on' : ''}" data-star="${esc(key)}" aria-pressed="${on}" title="${on ? 'Unstar' : 'Star'} the subchapter “${esc(topic)}” (S)" aria-label="Star the subchapter ${esc(topic)}">${STAR}</button>`;
  };

  /* ---------- side menu ---------- */
  function renderSide() {
    const row = (attr: string, on: boolean, label: string, extra = '', radio = false) =>
      `<button type="button" class="srow${on ? ' on' : ''}" ${attr} role="${radio ? 'radio' : 'checkbox'}" aria-checked="${on}"><span class="box${radio ? ' round' : ''}" aria-hidden="true"></span><span class="sl">${label}</span>${extra ? `<span class="sc">${extra}</span>` : ''}</button>`;
    const lecCount = (id?: string) => {
      if (tab === 'calc') return String(FAMILIES.filter(f => !id || f.lecture === id).length);
      const qs = CATALOG.filter(q => (!id || q.lecture === id) && kinds.includes(q.kind));
      return tab === 'theory' ? `${known(qs, stats)}/${qs.length}` : String(qs.length);
    };
    let h = `<div class="sgroup"><h3>Practise</h3><nav class="snav">${TABS.map(([t, l, hint]) => `<button type="button" data-tab="${t}" class="${tab === t ? 'on' : ''}" ${tab === t ? 'aria-current="page"' : ''}><span class="sl">${l}</span><span class="sh">${hint}</span></button>`).join('')}</nav></div>`;
    h += `<div class="sgroup" role="group" aria-label="Lectures"><h3>Lectures</h3>${row('data-lec="all"', !lectures.length, 'All lectures', lecCount())}` +
      LECTURES.map(id => row(`data-lec="${id}"`, lectures.includes(id), `${id} · ${LECTURE_NAMES[id]}`, lecCount(id))).join('') + '</div>';
    h += subchapters();
    if (tab !== 'calc') h += `<div class="sgroup" role="group" aria-label="Question types"><h3>Question types</h3>${KINDS.map(([k, l]) => row(`data-kind="${k}"`, kinds.includes(k), l)).join('')}</div>`;
    if (tab === 'theory') {
      h += `<div class="sgroup" role="radiogroup" aria-label="Which questions"><h3>Which questions</h3>${ONLY.map(([o, l]) => row(`data-only="${o}"`, only === o, l, '', true)).join('')}` +
        `<div class="resetrow"><button type="button" class="linkbtn" data-act="reset">Reset my progress</button></div></div>`;
    }
    if (tab === 'calc') {
      const shown = FAMILIES.filter(f => inLectures(f.lecture));
      const all = shown.every(f => fams.includes(f.key));
      h += `<div class="sgroup" role="group" aria-label="Calculation types"><h3>Calculation types</h3>${row('data-fam="all"', all, 'All types')}` +
        LECTURES.filter(l => shown.some(f => f.lecture === l)).map(l => `<div class="ssub">Lecture ${l}</div>` +
          shown.filter(f => f.lecture === l).map(f => {
            const s = calcStats[f.key];
            return row(`data-fam="${f.key}"`, fams.includes(f.key), f.name, s?.n ? `${s.r}/${s.n}` : '');
          }).join('')).join('') + '</div>';
    }
    const side = $('#side')!, focused = root.activeElement as HTMLElement | null;
    const key = focused && side.contains(focused) ? [...focused.attributes].find(a => a.name.startsWith('data-')) : undefined;
    put(side, h);
    if (key) (side.querySelector(`[${key.name}="${key.value}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
  }

  /** Side group of subchapters: “Starred only”, then the subchapters of the chosen lectures with their stars, or,
      with every lecture, only the starred ones. */
  function subchapters() {
    const calc = tab === 'calc';
    const count = (l: string, t: string) => {
      if (calc) return String(FAMILIES.filter(f => f.lecture === l && f.topic === t).length);
      const qs = CATALOG.filter(q => q.lecture === l && q.topic === t && kinds.includes(q.kind));
      return tab === 'theory' ? `${known(qs, stats)}/${qs.length}` : String(qs.length);
    };
    const has = (l: string, t: string) => !calc || FAMILIES.some(f => f.lecture === l && f.topic === t);
    const lecs = LECTURES.filter(inLectures);
    const starredHere = stars.filter(k => lecs.includes(k.split('|')[0]) && has(k.split('|')[0], k.slice(k.indexOf('|') + 1)));
    const listed = (l: string) => TOPICS[l].filter(t => has(l, t) && (lectures.length || stars.includes(topicKey(l, t))));
    const rows = lecs.filter(l => listed(l).length).map(l => `<div class="ssub">Lecture ${l}</div>` + listed(l).map(t => {
      const k = topicKey(l, t), on = stars.includes(k);
      return `<button type="button" class="srow trow${on ? ' on' : ''}" data-star="${esc(k)}" aria-pressed="${on}"><span class="ic" aria-hidden="true">${STAR}</span><span class="sl">${t}</span><span class="sc">${count(l, t)}</span></button>`;
    }).join('')).join('');
    const hint = lectures.length ? '' : `<p class="shint">${stars.length ? 'Choose a lecture to see all its subchapters.' : 'Star a subchapter next to a question or in the list, or choose a lecture to see its subchapters here.'}</p>`;
    return `<div class="sgroup" role="group" aria-label="Subchapters"><h3>Subchapters</h3>` +
      `<button type="button" class="srow${starOnly ? ' on' : ''}" data-staronly="1" role="checkbox" aria-checked="${starOnly}"><span class="box" aria-hidden="true"></span><span class="sl">Starred only</span><span class="sc">${starredHere.length}</span></button>` +
      rows + hint + '</div>';
  }

  function star(key: string) {
    stars = toggleStar(stars, key); save(STAR_STORE, stars);
    root.querySelectorAll<HTMLElement>('#main [data-star]').forEach(b => {
      if (b.dataset.star !== key) return;
      const on = stars.includes(key);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
      b.title = b.title.replace(/^(Unstar|Star)/, on ? 'Unstar' : 'Star');
    });
    if (starOnly && tab === 'theory') rebuildDeck();
    if (starOnly && tab === 'list') renderList();
    renderSide();
  }

  /* ---------- practice ---------- */
  function rebuildDeck() { deck = shuffle(poolOf(lectures, kinds, only, stats, starredIn())); wrapped = false; }

  function nextQuestion() {
    sel = null; checked = false;
    if (tab === 'theory') {
      if (!deck.length) {
        const pool = poolOf(lectures, kinds, only, stats, starredIn());
        if (!pool.length) { cur = null; renderTask(); return; }
        deck = shuffle(pool); wrapped = score.n > 0;
      }
      const q = deck.shift()!, p = present(q);
      cur = { kind: 'theory', q, ...p };
    } else {
      const pool = famPool();
      if (!pool.length) { cur = null; renderTask(); return; }
      const fam = pool[Math.floor(Math.random() * pool.length)], q = fam.gen();
      cur = { kind: 'calc', q, opts: q.opts, correct: q.correct };
    }
    renderTask();
  }

  function head() {
    const c = cur;
    if (!c) return '';
    const lec = c.q.lecture, tag = c.kind === 'theory' ? c.q.topic : FAMILIES.find(f => f.key === c.q.family)!.name;
    const kind = c.kind === 'calc' ? 'Calculation' : c.q.kind === 'tf' ? 'True / false' : 'Multiple choice';
    return `<div class="meta"><div class="qhead"><span class="tname">Lecture ${lec}: ${LECTURE_NAMES[lec]}</span><span class="qtag">${kind} · ${tag}</span>${starBtn(topicKey(lec, c.q.topic), c.q.topic)}</div><div class="score">${score.c} / ${score.n} correct</div></div>`;
  }

  function renderTask() {
    const box = $('#task')!;
    if (!cur) {
      const noStars = starOnly && !stars.some(k => inLectures(k.split('|')[0]));
      const msg = noStars ? 'No subchapter of these lectures is starred yet. Star one in the menu (choose a lecture to see its subchapters), or turn off “Starred only”.'
        : tab === 'calc' && starOnly ? 'No chosen calculation type belongs to a starred subchapter. Star another subchapter or turn off “Starred only”.'
        : tab === 'calc' ? 'No calculation type is chosen for these lectures. Tick at least one in the menu.'
        : only === 'missed' ? 'Nothing to repeat here: no question of this selection was answered wrong last time.'
          : only === 'new' ? 'You have answered every question of this selection right at least once. Choose “All questions” to keep practising.'
            : 'No question matches this selection.';
      put(box, `<p class="empty">${msg}</p>`);
      return;
    }
    const c = cur, theory = c.kind === 'theory';
    const prompt = theory ? `<p>${c.q.q}</p>` : c.q.q;
    const html = (wrapped && theory ? `<p class="note">You have been through every question of this selection; they come again in a new order.</p>` : '') + head() +
      `<div class="prompt">${prompt}</div><ul class="choice-list" id="mc" role="listbox" aria-label="Options">${c.opts.map((o, j) => `<li data-o="${j}" tabindex="0" role="option" aria-selected="false"><span class="letter">${letter(j)}</span><span>${o}</span></li>`).join('')}</ul>` +
      `<div class="actions"><button type="button" class="btn" id="go" data-act="check">Check</button><button type="button" class="skip" data-act="skip">Skip</button></div><div id="fb" class="fb"></div>` +
      `<p class="hint">Keys: ${c.opts.length === 2 ? 'A or B' : 'A to E'} to choose, Enter to check and go on, S to star the subchapter.</p>`;
    put(box, theory ? localizeText(html) : html);
    wrapped = false;
    (box.querySelector('#mc li') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  function choose(j: number) {
    if (!cur || checked) return;
    sel = j;
    root.querySelectorAll('#mc li').forEach((li, i) => { li.classList.toggle('sel', i === j); li.setAttribute('aria-selected', String(i === j)); });
  }

  function check() {
    if (!cur) return;
    if (checked) { nextQuestion(); return; }
    if (sel === null) return;
    const c = cur, ok = sel === c.correct;
    checked = true;
    score.c += ok ? 1 : 0; score.n++;
    root.querySelectorAll('#mc li').forEach((li, j) => { li.classList.remove('sel'); if (j === c.correct) li.classList.add('right'); else if (j === sel) li.classList.add('wrong'); });
    let fb = `<p class="verdict ${ok ? 'ok' : 'no'}">${ok ? 'Right.' : `Not quite: the answer is ${letter(c.correct)}.`}</p>`;
    if (c.kind === 'theory') {
      stats = record(stats, c.q.id, ok); save(STORE, stats);
      const s = stats[c.q.id];
      fb += (c.q.kind === 'tf' ? `<p class="answer">The statement is <b>${c.correct === 0 ? 'true' : 'false'}</b>.</p>` : '') +
        `<p class="why">${c.q.why}</p><p class="tally">This question: ${s.r} right, ${s.w} wrong so far.</p>`;
      fb = localizeText(fb);
    } else {
      const s = calcStats[c.q.family] ?? { r: 0, n: 0 };
      calcStats = { ...calcStats, [c.q.family]: { r: s.r + (ok ? 1 : 0), n: s.n + 1 } }; save(CALC_STORE, calcStats);
      fb += `<div class="why"><span class="k">Solution</span><ol>${c.q.why.map(w => `<li>${w}</li>`).join('')}</ol></div>`;
    }
    put($('#fb')!, fb);
    const sc = root.querySelector('.score'); if (sc) sc.textContent = `${score.c} / ${score.n} correct`;
    const go = $('#go')!; go.textContent = 'Next question';
    root.querySelector('.actions .skip')?.remove();
    renderSide();
    go.focus({ preventScroll: true });
  }

  /* ---------- list ---------- */
  function renderList() {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const qs = CATALOG.filter(q => inLectures(q.lecture) && kinds.includes(q.kind) &&
      (!starOnly || stars.includes(topicKey(q.lecture, q.topic))) &&
      words.every(w => plain(q.q + ' ' + q.opts.join(' ') + ' ' + q.topic).includes(w)));
    const item = (q: CatQ) => {
      const s = stats[q.id];
      const opts = q.kind === 'tf'
        ? `<p class="answer">The statement is <b>${q.correct === 0 ? 'true' : 'false'}</b>.</p>`
        : `<ol class="opts">${q.opts.map((o, i) => `<li class="${i === q.correct ? 'ok' : ''}"><span class="l">${i === q.correct ? '✓' : ''}</span>${o}</li>`).join('')}</ol>`;
      return `<details class="qitem"><summary><span class="kind">${q.kind === 'tf' ? 'T/F' : 'MC'}</span><span>${q.q}</span></summary><div class="body">${opts}<p class="why">${q.why}</p>${s ? `<p class="mine">You: ${s.r} right, ${s.w} wrong.</p>` : ''}</div></details>`;
    };
    const groups = LECTURES.filter(l => qs.some(q => q.lecture === l)).map(l => {
      const topics = [...new Set(qs.filter(q => q.lecture === l).map(q => q.topic))];
      return `<section class="lgroup"><h3>Lecture ${l}: ${LECTURE_NAMES[l]}</h3>${topics.map(t => `<h4>${starBtn(topicKey(l, t), t)}<span>${t}</span></h4>${qs.filter(q => q.lecture === l && q.topic === t).map(item).join('')}`).join('')}</section>`;
    }).join('');
    const none = starOnly && !stars.some(k => inLectures(k.split('|')[0])) ? 'No subchapter of these lectures is starred yet.' : 'No question matches.';
    put($('#list')!, localizeText(groups || `<p class="empty">${none}</p>`));
    const n = $('#count'); if (n) n.textContent = `${qs.length} question${qs.length === 1 ? '' : 's'}`;
  }

  /* ---------- pages ---------- */
  function show() {
    renderSide();
    const main = $('#main')!;
    if (tab === 'list') {
      put(main, `<header class="mh"><h2>Question list</h2><span class="muted">Every theory question by lecture and topic. Open one to see the answer and why.</span></header>` +
        `<div class="search"><input class="txt" id="q" type="search" placeholder="Search the questions" value="${esc(query)}" autocomplete="off" spellcheck="false"><span class="muted" id="count"></span></div><div id="list"></div>`);
      renderList();
      return;
    }
    const intro = tab === 'theory'
      ? 'Statements to judge and questions with five options, in the style of part I of the exam. Each answer is explained at once.'
      : 'Short calculations with five options and fresh numbers each time: choose the closest number unless it cannot be determined.';
    put(main, `<header class="mh"><h2>${TABS.find(t => t[0] === tab)![1]}</h2><span class="muted">${intro}</span></header><section id="task" class="task"></section>`);
    if (tab === 'theory') rebuildDeck();
    nextQuestion();
  }

  function onClick(e: Event) {
    const t = e.target as HTMLElement;
    const li = t.closest('#mc li') as HTMLElement | null;
    if (li) { if (!checked) choose(+li.dataset.o!); return; }
    const st = t.closest('[data-star]') as HTMLElement | null;
    if (st) { star(st.dataset.star!); return; }
    if (t.closest('[data-staronly]')) { starOnly = !starOnly; show(); return; }
    const tb = t.closest('[data-tab]') as HTMLElement | null;
    if (tb) { tab = tb.dataset.tab as Tab; score = { c: 0, n: 0 }; show(); return; }
    const lec = t.closest('[data-lec]') as HTMLElement | null;
    if (lec) {
      const id = lec.dataset.lec!;
      lectures = id === 'all' ? [] : lectures.includes(id) ? lectures.filter(x => x !== id) : [...lectures, id].sort();
      if (lectures.length === LECTURES.length) lectures = [];
      show(); return;
    }
    const kd = t.closest('[data-kind]') as HTMLElement | null;
    if (kd) {
      const k = kd.dataset.kind as Kind, next = kinds.includes(k) ? kinds.filter(x => x !== k) : [...kinds, k];
      if (next.length) { kinds = next; show(); }
      return;
    }
    const on = t.closest('[data-only]') as HTMLElement | null;
    if (on) { only = on.dataset.only as Only; show(); return; }
    const fm = t.closest('[data-fam]') as HTMLElement | null;
    if (fm) {
      const k = fm.dataset.fam!, shown = FAMILIES.filter(f => inLectures(f.lecture)).map(f => f.key);
      if (k === 'all') fams = shown.every(x => fams.includes(x)) ? fams.filter(x => !shown.includes(x)) : [...new Set([...fams, ...shown])];
      else fams = fams.includes(k) ? fams.filter(x => x !== k) : [...fams, k];
      show(); return;
    }
    const a = t.closest('[data-act]') as HTMLElement | null;
    if (!a) return;
    if (a.dataset.act === 'check') check();
    else if (a.dataset.act === 'skip') nextQuestion();
    else if (a.dataset.act === 'reset') {
      if (!confirm('Forget which catalogue questions you have answered right or wrong?')) return;
      stats = {}; calcStats = {}; save(STORE, stats); save(CALC_STORE, calcStats); show();
    }
  }

  function onKey(e: Event) {
    const k = e as KeyboardEvent, t = k.target as HTMLElement;
    if (k.altKey || k.ctrlKey || k.metaKey || !cur || tab === 'list') return;
    if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') return;
    if (k.code === 'KeyS') { k.preventDefault(); star(topicKey(cur.q.lecture, cur.q.topic)); return; }
    const n = cur.opts.length;
    const i = /^Key[A-E]$/.test(k.code) ? k.code.charCodeAt(3) - 65 : /^Digit[1-5]$/.test(k.code) ? +k.code.slice(5) - 1 : -1;
    if (i >= 0 && i < n && !checked) {
      k.preventDefault(); choose(i);
      (root.querySelectorAll('#mc li')[i] as HTMLElement | undefined)?.focus({ preventScroll: true });
      return;
    }
    if ((k.key === ' ' || k.key === 'Enter') && t.matches?.('#mc li')) {
      k.preventDefault();
      if (!checked && sel !== +t.dataset.o!) choose(+t.dataset.o!); else check();
      return;
    }
    if (k.key === 'Enter' && t.tagName !== 'BUTTON' && $('#task')?.contains(t)) { k.preventDefault(); check(); }
  }

  function onInput(e: Event) {
    const t = e.target as HTMLInputElement;
    if (t.id === 'q') { query = t.value; renderList(); }
  }

  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKey);
  root.addEventListener('input', onInput);
  show();
  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('keydown', onKey);
    root.removeEventListener('input', onInput);
  };
}

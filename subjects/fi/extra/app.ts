/* Financial Investments model trainer: a side menu with the models by lecture (Black-Litterman, Treynor-Black, Galton,
   PPP, portable alpha, performance measures, APT, CAPM variants, SML/CML) and each model's progress, the task types of
   the chosen model, mixed practice over a chosen set of models and statistics. Each model shows its steps at a glance
   and generated exam-style tasks. Progress stays in this browser (localStorage). */
import { EXTRA_CSS } from '../../../lib/extra';
import { type Model, type NumPart, type Task, ansStr, f, isOk, parseNum, pick } from './core';
import { MODELS } from './models';
import { SIDE_CSS } from './side-style';
import { CSS } from './style';

const KEY = 'fi_model_trainer_v1';
type Stat = { n: number; c: number; pn: number; pc: number; ema: number };
/** `mix`: models in mixed practice (empty: all). */
type Store = { tab: string; sel: Record<string, string>; stats: Record<string, Stat>; ovw: boolean; mix: string[] };
type Cur = Task & { key: string; model: Model; sel: (number | null)[] };

const TYPE = new Map(MODELS.flatMap(m => m.types.map(t => [t.key, { model: m, type: t }] as const)));
const strip = (s: string) => s.replace(/<[^>]+>/g, '');
/** Lectures in order, each with its models. */
const LECTURES = MODELS.reduce<{ name: string; models: Model[] }[]>((a, m) => {
  const g = a.find(x => x.name === m.lecture);
  if (g) g.models.push(m); else a.push({ name: m.lecture, models: [m] });
  return a;
}, []);

export function mount(root: ShadowRoot): () => void {
  root.innerHTML = `<style>${EXTRA_CSS}${CSS}${SIDE_CSS}</style><div class="wrap withside"><aside class="side" id="side" aria-label="Models"></aside><main id="main"></main></div>`;
  const $ = (s: string) => root.querySelector(s) as HTMLElement | null;

  let ST: Store = { tab: 'bl', sel: {}, stats: {}, ovw: true, mix: [] };
  try { ST = { ...ST, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* fresh start */ }
  if (ST.tab !== 'mixed' && ST.tab !== 'stats' && !MODELS.some(m => m.id === ST.tab)) ST.tab = 'bl';
  ST.mix = (ST.mix || []).filter(id => MODELS.some(m => m.id === id));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch { /* private mode */ } };

  let cur: Cur | null = null, checked = false, taskNo = 0, score = { c: 0, n: 0 }, last = '';

  /** Weaker types come up more often; never the same type twice in a row when there is a choice. */
  function nextKey(): string {
    const model = MODELS.find(m => m.id === ST.tab);
    const sel = model && ST.sel[model.id];
    if (sel && sel !== 'all' && TYPE.has(sel)) return sel;
    // Mixed: a random model of the mix other than the last one, then a type within it.
    const mix = mixModels(), others = mix.filter(m => TYPE.get(last)?.model !== m);
    let keys = (model ?? pick(others.length ? others : mix)).types.map(t => t.key);
    if (keys.length > 1) keys = keys.filter(k => k !== last);
    const w = keys.map(k => 1 + 3 * (ST.stats[k]?.ema ?? 0.5));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < keys.length; i++) { r -= w[i]; if (r <= 0) return keys[i]; }
    return keys[keys.length - 1];
  }

  const mixModels = () => (ST.mix.length ? MODELS.filter(m => ST.mix.includes(m.id)) : MODELS);
  /** Tasks, parts and parts right over the given task types. */
  const agg = (keys: string[]) => keys.reduce((a, k) => {
    const st = ST.stats[k];
    if (st) { a.n += st.n; a.pn += st.pn; a.pc += st.pc; }
    return a;
  }, { n: 0, pn: 0, pc: 0 });
  const right = (a: { pn: number; pc: number }) => f(a.pc / a.pn * 100, 0) + '%';
  const tasks = (n: number) => `${n} task${n === 1 ? '' : 's'}`;

  /* ---------- side menu: practice modes, models by lecture, options of the current view ---------- */
  function renderSide() {
    const row = (attr: string, on: boolean, label: string, extra = '', radio = false) =>
      `<button type="button" class="srow${on ? ' on' : ''}" ${attr} role="${radio ? 'radio' : 'checkbox'}" aria-checked="${on}"><span class="box${radio ? ' round' : ''}" aria-hidden="true"></span><span class="sl">${label}</span>${extra ? `<span class="sc">${extra}</span>` : ''}</button>`;
    const nav = (id: string, label: string, hint: string) =>
      `<button type="button" data-tab="${id}" class="${ST.tab === id ? 'on' : ''}" ${ST.tab === id ? 'aria-current="page"' : ''}><span class="sl">${label}</span><span class="sh">${hint}</span></button>`;
    const all = agg([...TYPE.keys()]), pc = (keys: string[]) => { const a = agg(keys); return a.n ? right(a) : ''; };
    let h = `<div class="sgroup"><h3>Practise</h3><nav class="snav">${nav('mixed', 'Mixed practice', `${ST.mix.length || MODELS.length} models, weaker types more often`)}${nav('stats', 'Statistics', all.n ? `${tasks(all.n)} · ${right(all)} right` : 'No answers yet')}</nav></div>`;
    if (ST.tab === 'mixed')
      h += `<div class="sgroup" role="group" aria-label="Models in the mix"><h3>Models in the mix</h3>${row('data-mix="all"', !ST.mix.length, 'All models')}${MODELS.map(x => row(`data-mix="${x.id}"`, ST.mix.includes(x.id), x.name)).join('')}</div>`;
    // Models by lecture, one line each with the share of parts right; the open model lists its task types below it.
    const model = (m: Model) => {
      const keys = m.types.map(t => t.key), a = agg(keys), on = ST.tab === m.id;
      let b = `<button type="button" data-tab="${m.id}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''} title="${a.n ? `${tasks(a.n)}, ${right(a)} of the parts right` : 'Not practised yet'}"><span class="sl">${m.name}</span><span class="sc">${pc(keys) || '–'}</span></button>`;
      if (on) {
        const sel = ST.sel[m.id] || 'all';
        b += `<div class="sopts" role="radiogroup" aria-label="Task type of ${m.name}">${row('data-type="all"', sel === 'all', 'All types', '', true)}${m.types.map(t => row(`data-type="${t.key}"`, sel === t.key, t.name, pc([t.key]), true)).join('')}</div>`;
      }
      return b;
    };
    h += `<div class="sgroup"><h3>Models</h3>${LECTURES.map(g => `<div class="ssub">${g.name.replace(/^Lecture (\d+): /, '$1 · ')}</div><nav class="snav compact">${g.models.map(model).join('')}</nav>`).join('')}</div>`;
    const side = $('#side')!, focused = root.activeElement as HTMLElement | null;
    const key = focused && side.contains(focused) ? [...focused.attributes].find(a => a.name.startsWith('data-')) : undefined;
    side.innerHTML = h;
    if (key) (side.querySelector(`[${key.name}="${key.value}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
  }

  function newTask() {
    const key = nextKey(), { model, type } = TYPE.get(key)!;
    cur = { ...type.gen(), key, model, sel: [] };
    cur.sel = cur.parts.map(() => null);
    last = key; taskNo++; checked = false;
    renderTask();
  }

  function renderModel() {
    const m = MODELS.find(x => x.id === ST.tab);
    if (!m) { renderMixed(); return; }
    $('#main')!.innerHTML = `<header class="mh"><h2>${m.name}</h2><span class="muted">${m.lecture}</span></header>
<details class="ovw" ${ST.ovw ? 'open' : ''}><summary>Steps at a glance</summary><div class="ovb">${m.overview}</div></details>
<section id="task" class="task"></section>`;
    newTask();
  }

  function renderMixed() {
    const n = mixModels().length;
    $('#main')!.innerHTML = `<header class="mh"><h2>Mixed practice</h2><span class="muted">${n === MODELS.length ? 'Tasks from all models' : `Tasks from ${n} model${n === 1 ? '' : 's'}`}, never the same model twice in a row; types you get wrong come up more often.</span></header><section id="task" class="task"></section>`;
    newTask();
  }

  function scoreText() { return `${score.c} / ${score.n} parts right`; }

  function renderTask() {
    const c = cur!, box = $('#task')!;
    const tname = TYPE.get(c.key)!.type.name;
    let h = `<div class="meta"><div class="tname">Task ${taskNo} · ${ST.tab === 'mixed' ? c.model.name + ': ' : ''}${tname}</div><div class="score" title="This visit">${scoreText()}</div></div><div class="prompt">${c.text}</div><div class="parts">`;
    c.parts.forEach((p, i) => {
      const L = String.fromCharCode(97 + i) + ')';
      if (p.k === 'num') h += `<div class="part"><span class="lab">${L}</span><span class="q">${p.q}</span><span class="inp"><input class="num" id="in${i}" data-i="${i}" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="${strip(p.q).replace(/"/g, '&quot;')}"><span class="unit">${p.unit === 'pct' ? '%' : p.unit === 'eur' ? '€' : ''}</span></span><span class="corr" id="co${i}"></span></div>`;
      else h += `<div class="part block"><div class="q">${c.parts.length > 1 ? `<span class="lab">${L}</span>` : ''}${p.q}</div><ul class="choice-list" id="mc${i}">${p.opts.map((o, j) => `<li data-p="${i}" data-o="${j}" tabindex="0"><span class="letter">${String.fromCharCode(65 + j)}</span><span>${o}</span></li>`).join('')}</ul></div>`;
    });
    h += `</div>${c.hint ? `<p class="hint">${c.hint}</p>` : ''}<p class="hint">Percentages as 5.25 or 0.0525; comma or point; 2% tolerance.</p><div class="actions"><button type="button" class="btn" id="checkBtn" data-act="check">Check</button><button type="button" class="skip" data-act="skip">Skip</button></div><div id="solBox"></div>`;
    box.innerHTML = h;
    (box.querySelector('input.num') as HTMLInputElement | null)?.focus({ preventScroll: true });
  }

  function check() {
    if (!cur) return;
    if (checked) { newTask(); $('#task')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    const c = cur; let nc = 0;
    c.parts.forEach((p, i) => {
      let ok: boolean;
      if (p.k === 'num') {
        const el = $('#in' + i) as HTMLInputElement;
        ok = isOk(p as NumPart, parseNum(el.value));
        el.classList.add(ok ? 'ok' : 'bad'); el.readOnly = true;
        if (!ok) $('#co' + i)!.textContent = '→ ' + ansStr(p as NumPart);
      } else {
        ok = c.sel[i] === p.correct;
        root.querySelectorAll(`#mc${i} li`).forEach((li, j) => { li.classList.remove('sel'); if (j === p.correct) li.classList.add('right'); else if (j === c.sel[i]) li.classList.add('wrong'); });
      }
      if (ok) nc++;
    });
    const n = c.parts.length, st = ST.stats[c.key] || (ST.stats[c.key] = { n: 0, c: 0, pn: 0, pc: 0, ema: 0.5 });
    st.n++; if (nc === n) st.c++; st.pn += n; st.pc += nc; st.ema = 0.7 * st.ema + 0.3 * (1 - nc / n);
    score.c += nc; score.n += n; save(); checked = true;
    $('#solBox')!.innerHTML = `<div class="sol"><h3>Solution</h3><ol>${c.sol.map(s => `<li>${s}</li>`).join('')}</ol></div>`;
    const btn = $('#checkBtn')!; btn.textContent = 'Next task'; btn.focus({ preventScroll: true });
    const sc = root.querySelector('.score'); if (sc) sc.textContent = scoreText();
    renderSide();
  }

  function renderStats() {
    let rows = '', any = false;
    MODELS.forEach(m => {
      const rs = m.types.map(t => [t, ST.stats[t.key]] as const).filter(([, s]) => s && s.n);
      if (!rs.length) return;
      any = true;
      const a = agg(m.types.map(t => t.key)), full = rs.reduce((x, [, st]) => x + st!.c, 0);
      rows += `<tr class="grp"><th>${m.name}</th><th class="n">${a.n}</th><th class="n">${full}</th><th class="n">${right(a)}</th></tr>` + rs.map(([t, s]) => `<tr><td>${t.name}</td><td class="n">${s!.n}</td><td class="n">${s!.c}</td><td class="n">${f(s!.pc / s!.pn * 100, 0)}%</td></tr>`).join('');
    });
    $('#main')!.innerHTML = `<header class="mh"><h2>Statistics</h2><span class="muted">Stored in this browser.</span></header><div class="task">` +
      (any ? `<div class="tscroll"><table class="tbl stats"><thead><tr><th>Task type</th><th class="n">Tasks</th><th class="n">Fully right</th><th class="n">Parts right</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="muted">No answers yet.</p>') +
      `<div class="actions"><button type="button" class="btn ghost" data-act="reset">Reset statistics</button></div></div>`;
  }

  function show() {
    taskNo = 0; cur = null;
    renderSide();
    if (ST.tab === 'stats') renderStats(); else renderModel();
  }

  let resetArm = 0;
  function onClick(e: Event) {
    const t = e.target as HTMLElement;
    const li = t.closest('ul.choice-list li') as HTMLElement | null;
    if (li && cur && !checked) {
      cur.sel[+li.dataset.p!] = +li.dataset.o!;
      li.parentElement!.querySelectorAll('li').forEach(x => x.classList.toggle('sel', x === li));
      return;
    }
    const tab = t.closest('[data-tab]') as HTMLElement | null;
    if (tab) { ST.tab = tab.dataset.tab!; save(); show(); return; }
    const ty = t.closest('[data-type]') as HTMLElement | null;
    if (ty) {
      ST.sel[ST.tab] = ty.dataset.type!; save();
      renderSide(); taskNo = 0; newTask(); return;
    }
    const mx = t.closest('[data-mix]') as HTMLElement | null;
    if (mx) {
      const id = mx.dataset.mix!;
      let next = id === 'all' ? [] : ST.mix.includes(id) ? ST.mix.filter(x => x !== id) : [...ST.mix, id];
      if (next.length === MODELS.length) next = [];
      // Unticking the last model falls back to all of them.
      ST.mix = MODELS.filter(m => next.includes(m.id)).map(m => m.id); save();
      show(); return;
    }
    const a = t.closest('[data-act]') as HTMLElement | null;
    if (!a) return;
    if (a.dataset.act === 'check') check();
    else if (a.dataset.act === 'skip') newTask();
    else if (a.dataset.act === 'reset') {
      const now = Date.now();
      if (now - resetArm < 2500) { ST.stats = {}; score = { c: 0, n: 0 }; save(); renderSide(); renderStats(); }
      else { resetArm = now; a.textContent = 'Click again to reset'; }
    }
  }
  function onToggle(e: Event) {
    const d = e.target as HTMLElement;
    if (d.classList?.contains('ovw')) { ST.ovw = (d as HTMLDetailsElement).open; save(); }
  }
  function onKey(e: Event) {
    const k = e as KeyboardEvent, t = k.target as HTMLElement;
    if (k.key === ' ' && t.matches?.('ul.choice-list li')) { k.preventDefault(); t.click(); return; }
    if (k.key !== 'Enter' || !cur) return;
    if (t.matches?.('ul.choice-list li') && !checked) { k.preventDefault(); t.click(); return; }
    if (t.tagName === 'BUTTON' || t.tagName === 'SUMMARY') return;
    if (t.classList?.contains('num') && !checked) {
      k.preventDefault();
      const ins = [...root.querySelectorAll('input.num')] as HTMLInputElement[], i = ins.indexOf(t as HTMLInputElement);
      if (i < ins.length - 1) ins[i + 1].focus(); else check();
      return;
    }
    if ($('#task')?.contains(t)) { k.preventDefault(); check(); }
  }

  root.addEventListener('click', onClick);
  root.addEventListener('toggle', onToggle, true);
  root.addEventListener('keydown', onKey);
  show();
  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('toggle', onToggle, true);
    root.removeEventListener('keydown', onKey);
  };
}

/* Financial Investments model trainer: one tab per model (Black-Litterman, Treynor-Black, Galton, PPP, portable alpha,
   performance measures, APT, CAPM variants, SML/CML) with the steps at a glance and generated exam-style tasks, plus a
   mixed tab across all models and statistics. Progress stays in this browser (localStorage). */
import { EXTRA_CSS } from '../../../lib/extra';
import { type Model, type NumPart, type Task, ansStr, f, isOk, parseNum, pick } from './core';
import { MODELS } from './models';
import { CSS } from './style';

const KEY = 'fi_model_trainer_v1';
type Stat = { n: number; c: number; pn: number; pc: number; ema: number };
type Store = { tab: string; sel: Record<string, string>; stats: Record<string, Stat>; ovw: boolean };
type Cur = Task & { key: string; model: Model; sel: (number | null)[] };

const TYPE = new Map(MODELS.flatMap(m => m.types.map(t => [t.key, { model: m, type: t }] as const)));
const strip = (s: string) => s.replace(/<[^>]+>/g, '');

export function mount(root: ShadowRoot): () => void {
  root.innerHTML = `<style>${EXTRA_CSS}${CSS}</style><div class="wrap"><nav class="tabs" aria-label="Models">${MODELS.map(m => `<button type="button" data-tab="${m.id}">${m.name}</button>`).join('')}<button type="button" data-tab="mixed">Mixed</button><button type="button" data-tab="stats">Statistics</button></nav><main id="main"></main></div>`;
  const $ = (s: string) => root.querySelector(s) as HTMLElement | null;

  let ST: Store = { tab: 'bl', sel: {}, stats: {}, ovw: true };
  try { ST = { ...ST, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* fresh start */ }
  if (ST.tab !== 'mixed' && ST.tab !== 'stats' && !MODELS.some(m => m.id === ST.tab)) ST.tab = 'bl';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch { /* private mode */ } };

  let cur: Cur | null = null, checked = false, taskNo = 0, score = { c: 0, n: 0 }, last = '';

  /** Weaker types come up more often; never the same type twice in a row when there is a choice. */
  function nextKey(): string {
    const model = MODELS.find(m => m.id === ST.tab);
    const sel = model && ST.sel[model.id];
    if (sel && sel !== 'all' && TYPE.has(sel)) return sel;
    // Mixed: a random model other than the last one, then a type within it.
    let keys = (model ?? pick(MODELS.filter(m => TYPE.get(last)?.model !== m))).types.map(t => t.key);
    if (keys.length > 1) keys = keys.filter(k => k !== last);
    const w = keys.map(k => 1 + 3 * (ST.stats[k]?.ema ?? 0.5));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < keys.length; i++) { r -= w[i]; if (r <= 0) return keys[i]; }
    return keys[keys.length - 1];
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
    const sel = ST.sel[m.id] || 'all';
    $('#main')!.innerHTML = `<header class="mh"><h2>${m.name}</h2><span class="muted">${m.lecture}</span></header>
<details class="ovw" ${ST.ovw ? 'open' : ''}><summary>Steps at a glance</summary><div class="ovb">${m.overview}</div></details>
<div class="chips" role="group" aria-label="Task type"><button type="button" data-type="all" class="${sel === 'all' ? 'on' : ''}">All types</button>${m.types.map(t => `<button type="button" data-type="${t.key}" class="${sel === t.key ? 'on' : ''}">${t.name}</button>`).join('')}</div>
<section id="task" class="task"></section>`;
    newTask();
  }

  function renderMixed() {
    $('#main')!.innerHTML = `<header class="mh"><h2>Mixed practice</h2><span class="muted">Tasks from all nine models, weaker types more often.</span></header><section id="task" class="task"></section>`;
    newTask();
  }

  function scoreText() { return `${score.c} / ${score.n} correct`; }

  function renderTask() {
    const c = cur!, box = $('#task')!;
    const tname = TYPE.get(c.key)!.type.name;
    let h = `<div class="meta"><div class="tname">Task ${taskNo} · ${ST.tab === 'mixed' ? c.model.name + ': ' : ''}${tname}</div><div class="score">${scoreText()}</div></div><div class="prompt">${c.text}</div><div class="parts">`;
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
  }

  function renderStats() {
    let rows = '', any = false;
    MODELS.forEach(m => {
      const rs = m.types.map(t => [t, ST.stats[t.key]] as const).filter(([, s]) => s && s.n);
      if (!rs.length) return;
      any = true;
      rows += `<tr class="grp"><th colspan="4">${m.name}</th></tr>` + rs.map(([t, s]) => `<tr><td>${t.name}</td><td class="n">${s!.n}</td><td class="n">${s!.c}</td><td class="n">${f(s!.pc / s!.pn * 100, 0)}%</td></tr>`).join('');
    });
    $('#main')!.innerHTML = `<header class="mh"><h2>Statistics</h2><span class="muted">Stored in this browser.</span></header><div class="task">` +
      (any ? `<div class="tscroll"><table class="tbl stats"><thead><tr><th>Task type</th><th class="n">Tasks</th><th class="n">Fully right</th><th class="n">Parts right</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="muted">No answers yet.</p>') +
      `<div class="actions"><button type="button" class="btn ghost" data-act="reset">Reset statistics</button></div></div>`;
  }

  function show() {
    root.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('on', (b as HTMLElement).dataset.tab === ST.tab));
    taskNo = 0; cur = null;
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
      root.querySelectorAll('.chips button').forEach(b => b.classList.toggle('on', b === ty));
      taskNo = 0; newTask(); return;
    }
    const a = t.closest('[data-act]') as HTMLElement | null;
    if (!a) return;
    if (a.dataset.act === 'check') check();
    else if (a.dataset.act === 'skip') newTask();
    else if (a.dataset.act === 'reset') {
      const now = Date.now();
      if (now - resetArm < 2500) { ST.stats = {}; score = { c: 0, n: 0 }; save(); renderStats(); }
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

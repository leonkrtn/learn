/* VBA trainer of Programming in Finance: a mixed stream of knowledge questions and code tasks (three questions, then
   one task in a VBA-editor layout with code window, sheet, Immediate and Locals window, breakpoints and single steps).
   Everything is generated anew each time; easier types come first in a session. Progress stays in this browser. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { EXTRA_CSS } from '../../../lib/extra';
import { type CodeTask, type Result, check, fmt, userMacro } from './check';
import { type Part, type Quiz, QFAMS, norm, okNum, parseNum } from './quiz';
import { CSS } from './style';
import { CHAPTERS, FAMILIES, type Mode, makeTask } from './tasks';
import { esc } from './util';
import { VBA as VBA_ } from './vba';
// The interpreter is untyped JavaScript (ported as is).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const VBA: any = VBA_;

const KEY = 'pif_vba_trainer_v1';
type Stat = { n: number; ok: number };
/** starts: the start codes code tasks are drawn with. */
type Store = { tab: 'practice' | 'topics'; off: string[]; starts: Mode[]; stats: Record<string, Stat> };
type TypeInfo = { key: string; chapter: string; name: string; level: number; kind: 'code' | 'quiz'; w: number };

const TYPES: TypeInfo[] = [
  ...FAMILIES.map(f => ({ key: f.key, chapter: f.chapter, name: f.name, level: f.level, kind: 'code' as const, w: 1 })),
  ...QFAMS.map(f => ({ key: f.key, chapter: f.chapter, name: f.name, level: f.level, kind: 'quiz' as const, w: f.w ?? 1.5 })),
];
const CH_KEYS = Object.keys(CHAPTERS);
const MODES: Mode[] = ['fix', 'partial', 'blank', 'scratch'];
const MODE_LABEL: Record<Mode, string> = { blank: 'Write the body', partial: 'Complete it', fix: 'Find the bug', scratch: 'From scratch' };
const MODE_NOTE: Record<Mode, string> = {
  blank: 'The Sub line and the declarations are given: write the body.',
  partial: 'Replace each TODO line with code.',
  fix: 'The code contains one mistake: run it, find it and fix it.',
  scratch: 'Write the whole procedure yourself, from the Sub line to End Sub, declarations included; only what the task hands over is given.',
};
const MODE_HINT: Record<Mode, string> = {
  fix: 'the model solution with one bug',
  partial: 'half-written code with TODO lines',
  blank: 'the Sub line and declarations, you write the body',
  scratch: 'an empty module, you write every line',
};

/* ---------------------------------------------------------------- highlighting */
const KWS = new Set('and as boolean byref byval call case const currency date dim do double each else elseif empty end error exit explicit false for function goto if in input integer is let line long loop mod new next not nothing object on open option optional or output preserve print private public redim rem resume select set single static step string sub then to true until variant wend while with xor append close base byte'.split(' '));
function hlLine(s: string) {
  let out = '', m: RegExpExecArray | null;
  const re = /("(?:[^"]|"")*"?)|('.*$)|([A-Za-z_][A-Za-z0-9_]*)|([^"'A-Za-z_]+)/g;
  while ((m = re.exec(s))) {
    if (m[0] === '') { re.lastIndex++; continue; }
    if (m[1]) out += '<span class="st">' + esc(m[1]) + '</span>';
    else if (m[2]) out += '<span class="cm">' + esc(m[2]) + '</span>';
    else if (m[3]) out += KWS.has(m[3].toLowerCase()) ? '<span class="kw">' + m[3] + '</span>' : esc(m[3]);
    else out += esc(m[4]);
  }
  return out;
}
/** Read-only code block with line numbers; with `pick`, every line is a button. */
const codeBlock = (src: string, pick = false) => '<div class="cblock' + (pick ? ' pick' : '') + '">' + src.split('\n').map((l, i) =>
  pick ? `<button type="button" class="cl" data-line="${i + 1}"><span class="no">${i + 1}</span><span class="tx">${hlLine(l) || ' '}</span></button>`
    : `<div class="cl"><span class="no">${i + 1}</span><span class="tx">${hlLine(l) || ' '}</span></div>`).join('') + '</div>';

/* ---------------------------------------------------------------- error explanations */
const EXPL_RT: Record<number, string> = {
  5: 'Invalid call, for example Sqr of a negative number, Log(0) or Mid with start 0.',
  6: 'The number does not fit the data type (Integer only goes up to 32,767), or 0 / 0.',
  9: 'An index lies outside the array bounds, or there is no sheet with exactly this name.',
  11: 'Division by 0: often an empty cell in the denominator.',
  13: 'The value does not fit the type, for example text in a Double variable or a range of several cells in a calculation.',
  28: 'Too many nested calls: a function probably calls itself endlessly.',
  52: 'This file number is not open.',
  53: 'Path or file name is wrong.',
  54: 'The file is open in the wrong mode: For Input to read, For Output or Append to write.',
  55: 'The file number is still in use: Close first, then Open again.',
  62: 'Read past the end of the file. Read with Do While Not EOF(1).',
  91: 'An object variable was assigned without Set or is still empty (Nothing).',
  424: 'An object is expected here, but a value came: for example Set with a number.',
  438: 'The object has no such property or method: often a typo.',
  1004: 'Excel refuses: row or column 0, Cells of another sheet inside Range, invalid data for a WorksheetFunction, or a sheet name that already exists.',
};
const EXPL_CE: [string, string][] = [
  ['Expected: Then or GoTo', 'Then is missing after the If condition.'],
  ['Expected: end of statement', 'Something too much on the line: for example a decimal comma (0,5 instead of 0.5) or two statements without a colon.'],
  ['Expected: list separator or )', 'VBA separates arguments with commas, not semicolons. Or a bracket is missing.'],
  ['Expected: =', 'A sub with several arguments in brackets needs Call in front, or leave the brackets out.'],
  ['Block If without End If', 'A multi-line If was not closed with End If.'],
  ['Next without For', 'Usually an End If is missing inside the loop: the message points at Next, the mistake is before it.'],
  ['For without Next', 'Every For needs its Next.'],
  ['Do without Loop', 'Every Do needs its Loop.'],
  ['Expected End', 'A block (Sub, Function or With) was not closed.'],
  ['Variable not defined', 'Option Explicit is on and the variable was not declared with Dim, or it is mistyped.'],
  ['Sub or Function not defined', 'This name does not exist: a typo, or an array used with brackets without Dim.'],
  ['ByRef argument type mismatch', 'The variable has another type than the parameter. Declare the same type, use ByVal or pass an expression.'],
  ['Argument not optional', 'An argument is missing in the call.'],
  ['Wrong number of arguments', 'The call has too many arguments.'],
  ['Constant expression required', 'The size in Dim must be a fixed number. Otherwise: Dim a() As Double, then ReDim a(1 To n).'],
  ['Duplicate declaration', 'This variable was declared twice (or has the name of a parameter).'],
  ['Invalid Next control variable', 'Next names another variable than its For.'],
  ["Can't assign to array", 'A fixed-size array cannot be assigned to. Use Dim a As Variant or Dim a() of the right type.'],
  ['Expected: identifier', 'Invalid name: it starts with a digit or is a keyword.'],
  ['Invalid outside procedure', 'This statement stands outside Sub … End Sub.'],
  ['Object required', 'Set only works with objects (sheet, range, …), not with numbers.'],
  ['Expected Function or variable', 'A sub returns no value. Use a Function for that.'],
  ['Exit For not within', 'Exit For only works inside a For loop.'],
];
const ICONS: Record<string, string> = {
  i: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" class="ic-a"/><rect x="14.4" y="13" width="3.2" height="11" fill="#fff"/><circle cx="16" cy="9" r="2" fill="#fff"/></svg>',
  x: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" class="ic-x"/><path d="M10.5 10.5l11 11M21.5 10.5l-11 11" stroke="#fff" stroke-width="3"/></svg>',
  q: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" class="ic-a"/><path d="M11.5 12.5a4.5 4.5 0 1 1 6 4.2c-1 .5-1.5 1.2-1.5 2.3v1" stroke="#fff" stroke-width="3" fill="none"/><circle cx="16" cy="24" r="1.8" fill="#fff"/></svg>',
  w: '<svg viewBox="0 0 32 32"><path d="M16 2l15 27H1z" class="ic-w"/><rect x="14.5" y="11" width="3" height="10" fill="#222"/><circle cx="16" cy="25" r="1.8" fill="#222"/></svg>',
};
const SVG = {
  run: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5l9 5.5-9 5.5z" fill="currentColor"/></svg>',
  step: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3h7M2 6.5h5M2 10h7M2 13.5h5" stroke="currentColor" stroke-width="1.4" opacity=".55"/><path d="M11.5 3v9M9 9.8l2.5 2.6 2.5-2.6" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>',
  stop: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="3.5" width="9" height="9" fill="currentColor"/></svg>',
  bp: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5" class="ic-bp"/></svg>',
  ok: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" stroke="currentColor" stroke-width="2.2" fill="none"/></svg>',
};

export function mount(root: ShadowRoot): () => void {
  root.innerHTML = `<style>${EXTRA_CSS}${CSS}</style><div class="wrap vba"><div class="top"><nav class="tabs" aria-label="VBA trainer"><button type="button" data-tab="practice">Practice</button><button type="button" data-tab="topics">Choose topics</button></nav><span class="grow"></span><span class="muted" id="count"></span><span class="drop" id="drop"></span></div><main id="main"></main><div class="dlgb" id="dlgBack" hidden><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgT"><div class="dlg-t" id="dlgT"></div><div class="dlg-b"><div id="dlgIco"></div><div id="dlgMsg"></div></div><div id="dlgX"></div><input id="dlgIn" autocomplete="off"><div id="dlgList"></div><div class="dlg-f" id="dlgBtns"></div></div></div></div>`;
  const $ = (id: string) => root.getElementById(id) as any;
  const main = $('main') as HTMLElement;

  let ST: Store = { tab: 'practice', off: [], starts: [...MODES], stats: {} };
  try { ST = { ...ST, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* fresh start */ }
  ST.starts = (ST.starts || []).filter(m => MODES.includes(m));
  if (!ST.starts.length) ST.starts = [...MODES];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch { /* private mode */ } };
  const off = () => new Set(ST.off);
  const record = (fam: string, ok: boolean) => {
    const s = ST.stats[fam] || (ST.stats[fam] = { n: 0, ok: 0 });
    s.n++; if (ok) s.ok++;
    session.n++; if (ok) session.right++;
    save();
  };

  /* ------------------------------------------------------------ the stream */
  const session = { n: 0, right: 0, slot: 0, last: '' };
  type QItem = { kind: 'quiz'; q: Quiz; sel: (number | null)[]; checked: boolean; ok: boolean };
  type CItem = { kind: 'code'; t: CodeTask; hint: number; solved: boolean; recorded: boolean; checked: boolean };
  let item: QItem | CItem | null = null;
  let view: { key: (e: KeyboardEvent) => void; destroy: () => void } | null = null;

  function pickType(): TypeInfo | null {
    const dis = off();
    const on = TYPES.filter(t => !dis.has(t.key));
    if (!on.length) return null;
    const wantCode = session.slot % 4 === 3;
    let pool = on.filter(t => (t.kind === 'code') === wantCode);
    if (!pool.length) pool = on;
    const tier = session.n < 4 ? 1 : session.n < 10 ? 2 : 3;
    const easy = pool.filter(t => t.level <= tier);
    if (easy.length) pool = easy;
    if (pool.length > 1) pool = pool.filter(t => t.key !== session.last);
    const total = pool.reduce((a, t) => a + t.w, 0);
    let r = Math.random() * total;
    for (const t of pool) { r -= t.w; if (r < 0) return t; }
    return pool[pool.length - 1];
  }
  function nextItem() {
    const ty = pickType();
    view?.destroy(); view = null;
    if (!ty) { item = null; renderPractice(); return; }
    session.slot++; session.last = ty.key;
    if (ty.kind === 'code') item = { kind: 'code', t: makeTask(FAMILIES.find(f => f.key === ty.key)!, undefined, ST.starts), hint: 0, solved: false, recorded: false, checked: false };
    else { const q = QFAMS.find(f => f.key === ty.key)!.make(); item = { kind: 'quiz', q, sel: q.parts.map(() => null), checked: false, ok: false }; }
    renderPractice();
  }
  function leaveCode() {
    if (item?.kind === 'code' && !item.recorded && (item.checked || item.hint > 0)) { item.recorded = true; record(item.t.fam, false); }
  }

  /* ------------------------------------------------------------ tabs */
  function render() {
    root.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('on', (b as HTMLElement).dataset.tab === ST.tab));
    if (ST.tab === 'topics') { view?.destroy(); view = null; updTop(); renderTopics(); }
    else if (!item) nextItem();
    else renderPractice();
  }
  let dropped: { keys: string[]; what: string } | null = null;
  function updTop() {
    $('count').textContent = ST.tab !== 'practice' ? '' : session.n ? `${session.n} answered · ${session.right} right` : 'Three questions, then a code task';
    const d = $('drop') as HTMLElement;
    if (ST.tab !== 'practice') { d.innerHTML = ''; return; }
    const cur = item ? (item.kind === 'quiz' ? item.q.fam : item.t.fam) : '';
    const ch = item ? (item.kind === 'quiz' ? item.q.chapter : item.t.chapter) : '';
    d.innerHTML = (dropped ? `<span class="muted">Removed ${esc(dropped.what)}.</span><button type="button" class="linkbtn" data-act="undo">Undo</button><span class="sep"></span>` : '') +
      (item ? `<details class="dmenu"><summary>Practised enough?</summary><div class="dpop"><button type="button" data-act="dropType">Stop practising “${esc(TYPES.find(t => t.key === cur)?.name || '')}”</button><button type="button" data-act="dropChapter">Stop practising chapter ${ch}: ${esc(CHAPTERS[ch])}</button><button type="button" data-act="topics">Choose topics …</button></div></details>` : '') +
      '<button type="button" class="linkbtn" data-act="skip">Skip</button>';
  }
  function drop(keys: string[], what: string) {
    const s = off(); keys.forEach(k => s.add(k)); ST.off = [...s]; save();
    dropped = { keys, what };
    leaveCode(); nextItem();
  }

  function renderPractice() {
    view?.destroy(); view = null;
    updTop();
    if (!item) { main.className = 'scroll'; main.innerHTML = `<div class="card"><p>No question type is selected.</p><button type="button" class="btn" data-act="topics">Choose topics</button></div>`; return; }
    if (item.kind === 'quiz') renderQuiz(item);
    else view = codeView(item);
  }

  /* ------------------------------------------------------------ knowledge questions */
  function renderQuiz(it: QItem) {
    const q = it.q, hasLine = q.parts.some(p => p.k === 'line');
    const part = (p: Part, i: number) => {
      const lab = p.label ? `<div class="plab">${p.label}</div>` : '';
      if (p.k === 'mc') {
        const tfq = p.options.length === 2 && p.options[0] === 'True';
        return `<div class="qpart${tfq ? ' tf' : ''}" data-i="${i}">${lab}<ul class="choice-list${tfq ? ' row' : ''}">${p.options.map((o, j) => `<li tabindex="0" data-i="${i}" data-j="${j}"><span class="letter">${tfq ? (j ? 'F' : 'T') : 'ABCDE'[j]}</span><span>${o}</span></li>`).join('')}</ul><div class="corr" id="corr${i}"></div></div>`;
      }
      if (p.k === 'line') return `<div class="qpart" data-i="${i}"><div class="plab">${p.label}</div><div class="muted" id="lineSel">Click the line in the code above.</div><div class="corr" id="corr${i}"></div></div>`;
      return `<div class="qpart inl" data-i="${i}">${p.label ? `<label class="plab" for="qi${i}">${p.label}</label>` : ''}<input id="qi${i}" class="${p.k === 'num' ? 'num' : 'ans txt'}" ${p.k === 'num' ? 'inputmode="decimal"' : ''} autocomplete="off" spellcheck="false" aria-label="${p.label || 'Answer'}"><div class="corr" id="corr${i}"></div></div>`;
    };
    main.className = 'scroll';
    main.innerHTML = `<section class="card quiz"><div class="meta"><span>${esc(CHAPTERS[q.chapter])}</span><span>Knowledge check</span></div><h2>${esc(q.title)}</h2><div class="prompt">${q.prompt}</div>${q.src ? codeBlock(q.src, hasLine) : ''}<div class="parts">${q.parts.map(part).join('')}</div><div class="actions"><button type="button" class="btn" data-act="qcheck" id="qBtn">Check</button><span class="muted keyhint">Enter</span></div><div id="qExp" aria-live="polite"></div></section>`;
    (root.querySelector('.quiz input') as HTMLInputElement | null)?.focus();
  }
  function quizCheck(it: QItem) {
    if (it.checked) { nextItem(); return; }
    const q = it.q;
    let all = true;
    q.parts.forEach((p, i) => {
      const corr = $('corr' + i) as HTMLElement;
      let ok = false;
      if (p.k === 'num') {
        const inp = $('qi' + i) as HTMLInputElement, v = parseNum(inp.value);
        ok = v !== null && okNum(v, p.ans, p.tol);
        inp.classList.add(ok ? 'ok' : 'bad'); inp.readOnly = true;
        if (!ok) corr.textContent = 'Correct: ' + VBA.numStr(p.ans);
      } else if (p.k === 'text') {
        const inp = $('qi' + i) as HTMLInputElement, u = norm(inp.value), un = parseNum(inp.value);
        ok = p.ans.some(a => norm(a) === u || (un !== null && parseNum(a) !== null && Math.abs(parseNum(a)! - un) < 1e-9));
        inp.classList.add(ok ? 'ok' : 'bad'); inp.readOnly = true;
        if (!ok) corr.innerHTML = 'Correct: <code>' + esc(p.ans[0]) + '</code>';
      } else if (p.k === 'mc') {
        ok = it.sel[i] === p.correct;
        root.querySelectorAll(`li[data-i="${i}"]`).forEach((li, j) => { li.classList.remove('sel'); if (j === p.correct) li.classList.add('right'); else if (j === it.sel[i]) li.classList.add('wrong'); });
      } else if (p.k === 'line') {
        ok = it.sel[i] === p.correct;
        root.querySelectorAll('.cblock .cl').forEach((b, j) => { b.classList.remove('sel'); if (j + 1 === p.correct) b.classList.add('right'); else if (j + 1 === it.sel[i]) b.classList.add('wrong'); });
        if (!ok) corr.textContent = (p.label.startsWith('Before') ? 'It belongs before line ' : 'The mistake is in line ') + p.correct + '.';
      }
      if (!ok) all = false;
    });
    it.checked = true; it.ok = all;
    record(q.fam, all);
    $('qExp').innerHTML = `<div class="verdict ${all ? 'ok' : 'no'}">${all ? 'Right.' : 'Not quite.'}</div><div class="expl">${q.explain}</div>`;
    $('qBtn').textContent = 'Next';
    updTop();
    $('qBtn').focus();
  }

  /* ------------------------------------------------------------ dialogs */
  let dlgOpen = false;
  function dialog(o: { title?: string; icon?: string; msg?: string; extra?: string; input?: boolean; def?: string; list?: string[]; buttons: { label: string; value?: any; pri?: boolean; input?: boolean; list?: boolean }[] }): Promise<any> {
    return new Promise(resolve => {
      const back = $('dlgBack');
      $('dlgT').textContent = o.title || 'Microsoft Excel';
      $('dlgIco').innerHTML = o.icon ? ICONS[o.icon] : ''; $('dlgIco').hidden = !o.icon;
      $('dlgMsg').textContent = o.msg || '';
      $('dlgX').hidden = !o.extra; $('dlgX').textContent = o.extra || '';
      const inp = $('dlgIn') as HTMLInputElement, list = $('dlgList') as HTMLElement;
      inp.hidden = !o.input; inp.value = o.def || '';
      list.hidden = !o.list;
      let pickv = o.list ? o.list[0] : null;
      if (o.list) {
        list.innerHTML = o.list.map((p, i) => `<label class="opt"><input type="radio" name="fpick" value="${i}"${i === 0 ? ' checked' : ''}><span>${esc(p)}</span></label>`).join('');
        list.onchange = (e: Event) => { pickv = o.list![+(e.target as HTMLInputElement).value]; };
      }
      const btns = $('dlgBtns') as HTMLElement;
      btns.innerHTML = '';
      const val = (b: (typeof o.buttons)[number]) => b.input ? inp.value : b.list ? pickv : b.value;
      const done = (v: any) => { back.hidden = true; dlgOpen = false; back.removeEventListener('keydown', key, true); resolve(v); };
      o.buttons.forEach(b => {
        const el = document.createElement('button');
        el.type = 'button'; el.textContent = b.label; if (b.pri) el.className = 'pri';
        el.onclick = () => done(val(b));
        btns.appendChild(el);
      });
      const cancel = o.buttons[o.buttons.length - 1];
      const key = (e: KeyboardEvent) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(cancel.input ? null : cancel.value); }
        else if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') { e.preventDefault(); e.stopPropagation(); done(val(o.buttons.find(b => b.pri) || o.buttons[0])); }
        else if (e.key === 'Tab') {
          const f = [...back.querySelectorAll('button,input')].filter((x: any) => !x.hidden && x.offsetParent) as HTMLElement[];
          const i = f.indexOf(root.activeElement as HTMLElement);
          if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
        } else if (['F5', 'F8', 'F9'].includes(e.key)) e.preventDefault();
      };
      back.addEventListener('keydown', key, true);
      back.hidden = false; dlgOpen = true;
      ((o.input ? inp : btns.querySelector('.pri') || btns.firstChild) as HTMLElement).focus();
    });
  }
  function msgDialog(ev: any) {
    if (ev.confirm) return dialog({ title: ev.title, icon: 'w', msg: ev.text, buttons: [{ label: 'Delete', value: true, pri: true }, { label: 'Cancel', value: false }] });
    const b = (ev.buttons || 0) & 7, ic = (ev.buttons || 0) & 112;
    const icon = ic === 16 ? 'x' : ic === 32 ? 'q' : ic === 48 ? 'w' : ic === 64 ? 'i' : '';
    const sets: Record<number, [string, number][]> = { 0: [['OK', 1]], 1: [['OK', 1], ['Cancel', 2]], 3: [['Yes', 6], ['No', 7], ['Cancel', 2]], 4: [['Yes', 6], ['No', 7]], 5: [['Retry', 4], ['Cancel', 2]], 2: [['Abort', 3], ['Retry', 4], ['Ignore', 5]] };
    return dialog({ title: ev.title, icon, msg: ev.text, buttons: (sets[b] || sets[0]).map((x, i) => ({ label: x[0], value: x[1], pri: i === 0 })) });
  }
  function errDialog(e: any, canDebug: boolean) {
    const ce = e.kind === 'compile';
    const extra = ce ? (EXPL_CE.find(([k]) => e.msg.startsWith(k)) || ['', ''])[1] : (EXPL_RT[e.num] || '');
    const head = ce ? 'Compile error:\n\n' + e.msg : "Run-time error '" + e.num + "':\n\n" + e.msg;
    return dialog({ title: 'Microsoft Visual Basic', icon: ce ? 'w' : 'x', msg: head, extra: extra + (e.line ? (extra ? ' ' : '') + '(line ' + e.line + ')' : ''), buttons: ce || !canDebug ? [{ label: 'OK', value: 'ok', pri: true }] : [{ label: 'Debug', value: 'debug', pri: true }, { label: 'End', value: 'end' }] });
  }

  /* ------------------------------------------------------------ code tasks */
  function codeView(it: CItem) {
    const t = it.t;
    main.className = 'split';
    main.innerHTML = `<section class="card task side"><div class="meta"><span>${esc(CHAPTERS[t.chapter])}</span><span>${MODE_LABEL[t.mode]}</span></div><h2>${esc(t.title)}</h2><div class="prompt">${t.text}</div><p class="note">${MODE_NOTE[t.mode]} Run with F5, step with F8, check with <kbd>Ctrl</kbd>+<kbd>Enter</kbd>.</p>
<div class="tbtns"><button type="button" class="btn ghost sm" id="bHint">Hint 1</button><button type="button" class="linkbtn" id="bStart">Back to the start code</button><button type="button" class="linkbtn" id="bNew">Same task, new data</button>${t.mode !== 'scratch' && t.scratch ? '<button type="button" class="linkbtn" id="bScratch">Write it from scratch</button>' : ''}</div>
<div id="hints"></div><div class="solbox" id="solBox" hidden></div><div id="result" aria-live="polite"></div></section>
<section class="vbe surface" aria-label="VBA editor">
<div class="tb" role="toolbar" aria-label="Debug"><button type="button" id="bRun" title="Run or continue (F5)">${SVG.run}<span id="bRunL">Run</span><kbd>F5</kbd></button><button type="button" id="bStep" title="Step into (F8)">${SVG.step}Step<kbd>F8</kbd></button><button type="button" id="bStop" title="Reset">${SVG.stop}Reset</button><span class="sep"></span><button type="button" id="bBp" title="Breakpoint on the line with the cursor (F9)">${SVG.bp}Breakpoint<kbd>F9</kbd></button><span class="sep"></span><label class="msel">Macro <select id="macroSel"></select></label><span class="grow"></span><span id="mode"></span><button type="button" class="chk" id="bCheck" title="Compare with the model solution (Ctrl+Enter)">${SVG.ok}Check</button></div>
<div class="vgrid">
<div class="pane codewin"><div class="cap">Module1 (Code)</div><div class="editor"><div class="gutter" title="Click: set or remove a breakpoint"><div id="gutIn"></div></div><div class="edwrap"><pre id="hl" aria-hidden="true"></pre><textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="VBA code"></textarea></div></div></div>
<div class="pane xl"><div class="cap"><span id="xinfo"></span><div class="seg" id="seg" hidden><button type="button" id="segU" aria-pressed="true">Your result</button><button type="button" id="segS" aria-pressed="false">Model solution</button></div></div><div class="xbody" id="xbody"></div><div class="stabs" id="stabs" role="tablist" aria-label="Sheets and files"></div></div>
<div class="pane imm"><div class="cap">Immediate <span class="capn">Debug.Print · ?x</span><button type="button" class="mini" id="bClr">Clear</button></div><pre id="immOut"></pre><input id="immIn" placeholder="?variable + Enter (in break mode)" aria-label="Immediate window input" autocomplete="off" spellcheck="false"></div>
<div class="pane loc"><div class="cap">Locals</div><div id="locOut"></div></div>
</div>
<div class="status"><span id="stMsg"></span><span id="pos">Line 1, column 1</span></div></section>`;

    const ta = $('code') as HTMLTextAreaElement, hl = $('hl') as HTMLElement, gutIn = $('gutIn') as HTMLElement;
    let R: any = null, runId = 0, lastMod: any = null, execLine = 0, errLine = 0, errKind = '', bps = new Set<number>();
    let baseEnv = VBA.makeEnv(t.setup);
    let shown: { env: any; diff: Map<number, { ok: boolean; exp: unknown; got: unknown }> | null; sol: any; sheet: string | null } = { env: baseEnv, diff: null, sol: null, sheet: null };
    const vw = { sheet: 0, file: null as string | null, mode: 'user' as 'user' | 'sol' };
    const openArr = new Set<string>();
    let immLines: string[] = [];
    let dead = false, liveT: any = 0, prevLines = 1, immRaf = 0;
    ta.value = t.starter;

    /* editor */
    function renderCode() {
      const lines = ta.value.split('\n');
      let h = '', g = '';
      lines.forEach((ln, i) => {
        const n = i + 1, bp = bps.has(n), ex = n === execLine, rt = n === errLine && errKind === 'run', er = n === errLine && errKind === 'compile';
        h += `<span class="ln${bp ? ' bp' : ''}${ex ? ' ex' : ''}${rt ? ' rt' : ''}${er ? ' er' : ''}">${hlLine(ln) || ' '}</span>`;
        g += `<div class="gl${bp ? ' bp' : ''}${ex || rt ? ' ex' : ''}" data-l="${n}">${n}</div>`;
      });
      hl.innerHTML = h; gutIn.innerHTML = g;
      syncScroll();
    }
    function syncScroll() {
      hl.style.transform = `translate(${-ta.scrollLeft}px,${-ta.scrollTop}px)`;
      gutIn.style.transform = `translateY(${-ta.scrollTop}px)`;
    }
    const caretLine = () => ta.value.slice(0, ta.selectionStart).split('\n').length;
    function onInput() {
      const nl = ta.value.split('\n').length, delta = nl - prevLines;
      if (delta) {
        const cl = caretLine(), list: number[] = [];
        for (const l of bps) {
          if (delta > 0) list.push(l > cl - delta ? l + delta : l);
          else if (l <= cl) list.push(l);
          else if (l > cl - delta) list.push(l + delta);
        }
        bps = new Set(list.filter(l => l >= 1 && l <= nl));
      }
      prevLines = nl;
      if (R) { stopRun(true); setStatus('Code changed: execution ended.'); }
      execLine = 0; if (errKind === 'run') { errLine = 0; errKind = ''; }
      renderCode(); updatePos();
      const r = $('result').querySelector('.res'); if (r) r.classList.add('stale');
      clearTimeout(liveT); liveT = setTimeout(liveCheck, 450);
    }
    function compileQuiet() {
      prevLines = ta.value.split('\n').length;
      try { const m = VBA.compile(ta.value); lastMod = m; updateMacros(m); return m; } catch { updateMacros(null); return null; }
    }
    function liveCheck() {
      if (dead) return;
      try {
        const m = VBA.compile(ta.value); lastMod = m; updateMacros(m);
        if (errKind === 'compile') { errLine = 0; errKind = ''; renderCode(); setStatus(''); }
      } catch (e: any) {
        if (!(e instanceof VBA.VBAError)) return;
        const ce = e as any;
        errKind = 'compile'; errLine = ce.line && ce.line !== caretLine() ? ce.line : 0;
        renderCode();
        setStatus('Compile error: ' + ce.msg + (ce.line ? ' (line ' + ce.line + ')' : ''), true);
      }
    }
    function updateMacros(m: any) {
      const sel = $('macroSel') as HTMLSelectElement;
      if (!m) { if (!sel.options.length) sel.innerHTML = `<option>${esc(t.macro)}</option>`; return; }
      const subs = m.list.filter((p: any) => p.kind === 'sub' && p.params.every((x: any) => x.optional)).map((p: any) => p.name as string);
      const cur = sel.value;
      sel.innerHTML = subs.map((n: string) => `<option>${esc(n)}</option>`).join('') || '<option value="">(no macro)</option>';
      const mine = userMacro(m, t), named = mine && m.procs.get(mine)?.name;
      sel.value = subs.includes(cur) ? cur : subs.find((n: string) => n === named) || subs[0] || '';
    }
    function updatePos() {
      const before = ta.value.slice(0, ta.selectionStart).split('\n');
      $('pos').textContent = 'Line ' + before.length + ', column ' + (before[before.length - 1].length + 1);
    }
    function ins(text: string) {
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      if (!document.execCommand('insertText', false, text)) { ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end'); onInput(); }
    }
    function replaceCode(src: string) {
      ta.focus(); ta.select();
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      if (!document.execCommand('insertText', false, src)) { ta.value = src; onInput(); }
      ta.setSelectionRange(0, 0); ta.scrollTop = 0; syncScroll();
    }
    const OPENER = /^(?:(?:public|private)\s+)?(sub|function)\b|^for\b|^do\b|^while\b|^with\b|^else\b|^elseif\b.*\bthen$|^if\b.*\bthen$/i;
    function taKey(e: KeyboardEvent) {
      if (e.key === 'Tab') {
        e.preventDefault();
        const v = ta.value, s = ta.selectionStart, en = ta.selectionEnd;
        if ((s !== en && v.slice(s, en).includes('\n')) || e.shiftKey) {
          const ls = v.lastIndexOf('\n', s - 1) + 1, le = v.indexOf('\n', en - (en > s && v[en - 1] === '\n' ? 1 : 0)), end = le < 0 ? v.length : le;
          const block = v.slice(ls, end).split('\n').map(l => e.shiftKey ? l.replace(/^ {1,4}|^\t/, '') : '    ' + l).join('\n');
          ta.setSelectionRange(ls, end); ins(block); ta.setSelectionRange(ls, ls + block.length);
        } else ins('    ');
        return;
      }
      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) {
        e.preventDefault();
        const v = ta.value, s = ta.selectionStart, ls = v.lastIndexOf('\n', s - 1) + 1;
        const line = v.slice(ls, s), ind = /^\s*/.exec(line)![0];
        const codeOnly = line.replace(/'.*$/, '').trim();
        ins('\n' + ind + (OPENER.test(codeOnly) ? '    ' : ''));
      }
    }
    ta.addEventListener('scroll', syncScroll);
    ta.addEventListener('input', onInput);
    ta.addEventListener('keydown', taKey);
    ['keyup', 'click', 'select'].forEach(ev => ta.addEventListener(ev, updatePos));

    function toggleBp(n: number) {
      const line = (ta.value.split('\n')[n - 1] || '').trim();
      if (bps.has(n)) bps.delete(n);
      else {
        if (!line || line.startsWith("'") || /^dim\b/i.test(line)) { setStatus('A breakpoint only goes on a line with executable code (not on empty lines, comments or Dim).'); return; }
        bps.add(n);
      }
      renderCode();
    }
    gutIn.addEventListener('click', e => { const g = (e.target as HTMLElement).closest('.gl') as HTMLElement | null; if (g) toggleBp(+g.dataset.l!); });

    /* sheet */
    const rgbCss = (n: number) => { n = Math.max(0, Math.min(16777215, Math.round(n))); return `rgb(${n & 255},${(n >> 8) & 255},${(n >> 16) & 255})`; };
    const curEnv = () => vw.mode === 'sol' && shown.sol ? shown.sol : shown.env;
    function renderGrid() {
      const env = curEnv();
      renderTabs(env);
      renderSeg();
      if (vw.file) { renderFile(env); return; }
      if (vw.sheet >= env.sheets.length) vw.sheet = env.active;
      const sh = env.sheets[vw.sheet];
      const base = baseEnv.sheets.find((s: any) => s.name === sh.name);
      const diffName = shown.sheet || (shown.env.sheets[0] && shown.env.sheets[0].name);
      const diff = shown.diff && sh.name.toLowerCase() === String(diffName).toLowerCase() ? shown.diff : null;
      let mr = 0, mc = 0;
      const scan = (k: number) => { const r = Math.floor(k / 20000), c = k % 20000; if (r > mr) mr = r; if (c > mc) mc = c; };
      for (const k of sh.cells.keys()) scan(k);
      if (base) for (const k of base.cells.keys()) scan(k);
      if (diff) for (const k of diff.keys()) scan(k);
      const rows = Math.min(Math.max(mr + 3, 16), 200), cols = Math.min(Math.max(mc + 2, 7), 30);
      let h = '<table class="grid"><thead><tr><th class="corner"></th>';
      for (let c = 1; c <= cols; c++) h += '<th>' + VBA.colName(c) + '</th>';
      h += '</tr></thead><tbody>';
      for (let r = 1; r <= rows; r++) {
        h += '<tr><th>' + r + '</th>';
        for (let c = 1; c <= cols; c++) {
          const k = VBA.K(r, c), v = VBA.cellGet(sh, r, c), txt = VBA.cellText(sh, r, c);
          const cls: string[] = [], st: string[] = [];
          if (typeof v === 'number') cls.push('n');
          if (base && vw.mode === 'user') { const b = VBA.cellGet(base, r, c); if (b !== v && !(typeof b === 'number' && typeof v === 'number' && Math.abs(b - v) < 1e-12)) cls.push('chg'); }
          if (k === sh.last && R) cls.push('last');
          let tip = '';
          if (diff && diff.has(k)) { const d = diff.get(k)!; if (!d.ok) { cls.push('bad'); tip = vw.mode === 'sol' ? 'yours: ' + fmt(d.got) : 'expected: ' + fmt(d.exp); } }
          const f = sh.fmt.get(k);
          if (f) {
            if (f.b) st.push('font-weight:700'); if (f.i) st.push('font-style:italic');
            if (f.fc != null) st.push('color:' + rgbCss(f.fc)); if (f.bg != null) st.push('background:' + rgbCss(f.bg));
            if (f.al === -4108) st.push('text-align:center'); else if (f.al === -4152) st.push('text-align:right'); else if (f.al === -4131) st.push('text-align:left');
          }
          h += `<td${cls.length ? ' class="' + cls.join(' ') + '"' : ''}${st.length ? ' style="' + st.join(';') + '"' : ''}${tip ? ' title="' + esc(tip) + '"' : ''}>${esc(txt)}</td>`;
        }
        h += '</tr>';
      }
      $('xbody').innerHTML = h + '</tbody></table>';
    }
    function renderTabs(env: any) {
      const files = [...env.files.values()];
      $('stabs').innerHTML = env.sheets.map((s: any, i: number) => `<button type="button" role="tab" data-s="${i}" aria-selected="${!vw.file && vw.sheet === i}">${esc(s.name)}</button>`).join('') +
        files.map((f: any) => `<button type="button" role="tab" class="ftab" data-f="${esc(f.path)}" aria-selected="${vw.file === f.path}">${esc(f.path.split('\\').pop())}</button>`).join('');
      const sh = env.sheets[vw.sheet];
      $('xinfo').textContent = vw.file ? vw.file : (sh ? sh.name : '');
    }
    $('stabs').addEventListener('click', (e: Event) => {
      const b = (e.target as HTMLElement).closest('button') as HTMLElement | null; if (!b) return;
      if (b.dataset.f) vw.file = b.dataset.f; else { vw.file = null; vw.sheet = +b.dataset.s!; }
      renderGrid();
    });
    function renderFile(env: any) {
      const f = [...env.files.values()].find((x: any) => x.path === vw.file) as any;
      if (!f) { vw.file = null; renderGrid(); return; }
      const lines = f.text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
      let pos = -1, num = 0;
      if (R) for (const [k, h] of env.open) if (h.f === f && h.mode === 'input') { pos = h.pos; num = k; }
      $('xbody').innerHTML = '<div class="file">' + (pos >= 0 ? `<div class="fnote">Open as #${num}. Read: ${pos} of ${lines.length} lines${pos < lines.length ? '; highlighted is the next line for Line Input' : '; EOF is now True'}.</div>` : '<div class="fnote">The file as plain text. Line Input reads it line by line.</div>') +
        lines.map((l: string, i: number) => `<div class="fl${pos >= 0 && i < pos ? ' read' : ''}${i === pos ? ' next' : ''}"><span class="no">${i + 1}</span><span class="pt">${i === pos ? '▶' : ''}</span><span>${esc(l)}</span></div>`).join('') + '</div>';
    }
    function renderSeg() {
      const has = !!shown.sol;
      $('seg').hidden = !has;
      if (has) { $('segU').setAttribute('aria-pressed', String(vw.mode === 'user')); $('segS').setAttribute('aria-pressed', String(vw.mode === 'sol')); }
    }
    $('segU').onclick = () => { vw.mode = 'user'; renderGrid(); };
    $('segS').onclick = () => { vw.mode = 'sol'; renderGrid(); };

    /* Locals and Immediate */
    function renderLocals(scope: any) {
      const out = $('locOut');
      if (!scope) { out.innerHTML = '<div class="lnote">Variables with value and type appear here. Start with F8 or set a breakpoint.</div>'; return; }
      const pr = scope.proc;
      let h = '<div class="lrow lhead"><span>Expression</span><span>Value</span><span>Type</span></div>';
      if (pr) h += `<div class="lproc">${esc((pr.kind === 'sub' ? 'Sub ' : 'Function ') + pr.name)}</div>`;
      for (const s of scope.vars.values()) {
        const d = VBA.describeSlot(s);
        const row = `<span class="ln1">${esc(d.name)}</span><span class="lv">${esc(d.value)}</span><span class="lt">${esc(d.type)}</span>`;
        if (d.items) {
          const key = (pr ? pr.name : '') + '.' + d.name;
          h += `<details class="arr" data-k="${esc(key)}"${openArr.has(key) ? ' open' : ''}><summary class="lrow">${row}</summary>${d.items.map((x: any) => `<div class="lrow sub"><span class="ln1">${esc(x.name)}</span><span class="lv">${esc(x.value)}</span><span class="lt">${esc(x.type)}</span></div>`).join('')}</details>`;
        } else h += `<div class="lrow">${row}</div>`;
      }
      if (!scope.vars.size) h += '<div class="lnote">No variables.</div>';
      out.innerHTML = h;
    }
    $('locOut').addEventListener('toggle', (e: Event) => { const d = e.target as HTMLDetailsElement; if (d.dataset && d.dataset.k) { if (d.open) openArr.add(d.dataset.k); else openArr.delete(d.dataset.k); } }, true);
    function renderImm() {
      immRaf = 0;
      if (dead) return;
      const o = $('immOut');
      o.textContent = immLines.slice(-400).join('\n');
      o.scrollTop = o.scrollHeight;
    }
    const immAdd = (s: string) => { immLines.push(s); if (!immRaf) immRaf = requestAnimationFrame(renderImm); };
    $('bClr').onclick = () => { immLines = []; renderImm(); };
    function immShow(v: any) {
      if (v && v.__t === 'Range' && v.r1 === v.r2 && v.c1 === v.c2) v = VBA.cellGet(v.sh, v.r1, v.c1);
      if (typeof v === 'number') return (v >= 0 ? ' ' : '') + VBA.numStr(v);
      if (typeof v === 'string') return v;
      if (v instanceof VBA.VArr) return '(Array ' + (v as any).b.map(([l, h]: number[]) => l + ' To ' + h).join(', ') + '): expand it in the Locals window';
      return VBA.show(v);
    }
    $('immIn').addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const el = e.target as HTMLInputElement, src = el.value.trim(); el.value = '';
      if (!src) return;
      immAdd(src);
      const expr = src.replace(/^\?\s*/, '').replace(/^print\s+/i, '');
      try {
        const rtm = R ? R.rt : new VBA.Runtime(lastMod || VBA.compile(''), shown.env);
        immAdd(immShow(VBA.evalIn(rtm, expr, R && R.paused ? R.scope : null)));
        if (!R) renderGrid();
      } catch (err: any) {
        immAdd(err instanceof VBA.VBAError ? (err.kind === 'compile' ? 'Compile error: ' : 'Error ' + err.num + ': ') + err.msg : 'Error: ' + err.message);
      }
    });

    /* running */
    function setMode(m: 'design' | 'run' | 'brk') {
      $('mode').textContent = { design: '', run: '[running]', brk: '[break]' }[m];
      $('bRun').disabled = m === 'run'; $('bStep').disabled = m === 'run'; $('bStop').disabled = m === 'design';
      $('bRunL').textContent = m === 'brk' ? 'Continue' : 'Run';
    }
    function setStatus(s: string, err = false) { const el = $('stMsg'); if (!el) return; el.textContent = s || ''; el.classList.toggle('err', err); }
    function revealLine(n: number) {
      if (!n) return;
      const lh = parseFloat(getComputedStyle(ta).lineHeight) || 20, top = 6 + (n - 1) * lh;
      if (top < ta.scrollTop || top + lh > ta.scrollTop + ta.clientHeight) { ta.scrollTop = Math.max(0, top - ta.clientHeight / 3); syncScroll(); }
    }
    function startRun(mode: 'run' | 'step') {
      if (R && R.paused) { pump(mode); return; }
      if (R) return;
      let mod: any;
      try { mod = VBA.compile(ta.value); } catch (e: any) {
        if (!(e instanceof VBA.VBAError)) throw e;
        const ce = e as any;
        errKind = 'compile'; errLine = ce.line || 0; renderCode(); revealLine(errLine);
        setStatus('Compile error: ' + ce.msg, true);
        errDialog(ce, false).then(() => ta.focus());
        return;
      }
      lastMod = mod; updateMacros(mod);
      const name = ($('macroSel') as HTMLSelectElement).value;
      if (!name) { setStatus('No macro without parameters: a sub with parameters needs a caller.', true); return; }
      errLine = 0; errKind = ''; execLine = 0;
      const env = VBA.makeEnv(t.setup);
      env.onPrint = () => { immLines = env.debug.slice(); if (!immRaf) immRaf = requestAnimationFrame(renderImm); };
      immLines = []; renderImm();
      const rtm = new VBA.Runtime(mod, env);
      R = { rt: rtm, env, gen: rtm.runSub(name), steps: 0, scope: null, paused: false, send: undefined, id: ++runId, name, lastDraw: 0 };
      shown = { env, diff: null, sol: null, sheet: null }; vw.mode = 'user';
      if (vw.sheet >= env.sheets.length) vw.sheet = 0;
      const r = $('result').querySelector('.res'); if (r) r.classList.add('stale');
      setStatus((mode === 'step' ? 'Single step: ' : 'Running: ') + name);
      pump(mode);
    }
    function pump(mode: 'run' | 'step') {
      if (!R || dead) return;
      const me = R.id;
      R.paused = false; execLine = 0;
      setMode('run');
      const t0 = performance.now();
      let n = 0;
      for (;;) {
        let r: any;
        try { r = R.gen.next(R.send); R.send = undefined; } catch (e) { runError(e); return; }
        if (r.done) { finish(); return; }
        const ev = r.value;
        if (ev.t === 'stmt') {
          R.steps++; R.scope = ev.scope;
          if (mode === 'step' || bps.has(ev.line)) { pause(ev.line); return; }
          if (R.steps > 3e7) { runError(new VBA.VBAError('runtime', 18, 'Stopped after 30 million steps: endless loop?', ev.line)); return; }
          if (++n >= 1500) {
            n = 0;
            if (performance.now() - t0 > 30) {
              const now = performance.now();
              if (now - R.lastDraw > 250) { R.lastDraw = now; renderGrid(); setStatus('Running … ' + R.steps.toLocaleString('en-GB') + ' steps · Reset stops it'); }
              setTimeout(() => { if (R && R.id === me && !R.paused) pump(mode); }, 0);
              return;
            }
          }
        } else {
          renderGrid();
          const p = ev.t === 'msgbox' ? msgDialog(ev)
            : ev.t === 'input' ? dialog({ title: ev.title, msg: ev.prompt, input: true, def: ev.def, buttons: [{ label: 'OK', input: true, pri: true }, { label: 'Cancel', value: null }] })
              : dialog({ title: 'Open', msg: 'Choose a file (Application.GetOpenFilename):', list: ev.files.length ? ev.files : ['(no file)'], buttons: [{ label: 'Open', list: true, pri: true }, { label: 'Cancel', value: null }] });
          p.then(v => {
            if (!R || R.id !== me) return;
            R.send = ev.t === 'file' && v === '(no file)' ? null : v;
            pump(mode);
          });
          return;
        }
      }
    }
    function pause(line: number) {
      R.paused = true; execLine = line;
      setMode('brk');
      renderCode(); revealLine(line); renderGrid(); renderLocals(R.scope);
      setStatus('Stopped before line ' + line + ' · F8 next step · F5 continue · ?variable in the Immediate window');
    }
    function finish() {
      const r = R; R = null; execLine = 0;
      setMode('design'); renderCode(); renderGrid(); renderLocals(r.scope);
      let changed = 0;
      for (const sh of r.env.sheets) {
        const base = baseEnv.sheets.find((s: any) => s.name === sh.name);
        const keys = new Set<number>([...sh.cells.keys(), ...(base ? base.cells.keys() : [])]);
        for (const k of keys) if (sh.cells.get(k) !== (base && base.cells.get(k))) changed++;
      }
      setStatus('Done: ' + r.name + ', ' + r.steps.toLocaleString('en-GB') + ' steps, ' + changed + ' cells changed.' + (changed ? ' Shaded cells were written by your code.' : ''));
    }
    async function runError(e: any) {
      const r = R;
      if (e === VBA.END) { finish(); return; }
      if (!(e instanceof VBA.VBAError)) { R = null; setMode('design'); console.error(e); dialog({ title: 'VBA trainer', icon: 'x', msg: 'Internal error of the trainer: ' + (e && e.message), buttons: [{ label: 'OK', value: 1, pri: true }] }); return; }
      r.paused = true;
      errKind = e.kind === 'compile' ? 'compile' : 'run'; errLine = e.line || 0;
      setMode('brk'); renderCode(); revealLine(errLine); renderGrid(); renderLocals(r.scope);
      setStatus((e.kind === 'compile' ? 'Compile error: ' : "Run-time error '" + e.num + "': ") + e.msg + (e.line ? ' (line ' + e.line + ')' : ''), true);
      const v = await errDialog(e, true);
      if (dead) return;
      R = null; setMode('design');
      if (v === 'debug' && e.kind !== 'compile') setStatus("Run-time error '" + e.num + "' in line " + e.line + ', marked. The Locals window shows the values at this moment; everything before it has already happened.', true);
      else if (v === 'end') { errLine = 0; errKind = ''; renderCode(); }
      ta.focus();
    }
    function stopRun(silent = false) {
      if (!R) return;
      R = null; execLine = 0;
      setMode('design'); renderCode(); renderGrid();
      if (!silent) setStatus('Reset.');
    }
    $('bRun').onclick = () => startRun('run');
    $('bStep').onclick = () => startRun('step');
    $('bStop').onclick = () => { stopRun(); errLine = 0; errKind = ''; renderCode(); };
    $('bBp').onclick = () => { toggleBp(caretLine()); ta.focus(); };

    /* checking */
    function doCheck() {
      if (R) stopRun(true);
      let res: Result;
      try { res = check(t, ta.value); } catch (e: any) { console.error(e); setStatus('Internal error while checking: ' + e.message, true); return; }
      it.checked = true;
      if (errKind === 'run') { errLine = 0; errKind = ''; renderCode(); }
      if (res.compileError) { errKind = 'compile'; errLine = (res.compileError as any).line || 0; renderCode(); revealLine(errLine); }
      if (res.main) {
        shown = { env: res.main.user, diff: res.main.diff, sol: res.main.sol, sheet: res.main.sheet }; vw.mode = 'user'; vw.file = null;
        const si = res.main.sheet ? res.main.user.sheets.findIndex((s: any) => s.name.toLowerCase() === res.main!.sheet!.toLowerCase()) : 0;
        vw.sheet = si >= 0 ? si : 0;
        immLines = res.main.user.debug.slice(); renderImm();
      }
      if (res.ok && !it.solved) {
        it.solved = true;
        if (!it.recorded) { it.recorded = true; record(t.fam, it.hint < 3); }
      }
      renderResult(res); renderGrid(); renderLocals(null);
      const nOk = res.items.filter(i => i.ok).length;
      setStatus(res.ok ? 'Checked: solved.' : nOk ? 'Checked: ' + nOk + ' of ' + res.items.length + ' checks passed.' : 'Checked: not solved yet.', !res.ok);
    }
    function renderResult(res: Result) {
      const good = res.items.filter(i => i.ok), bad = res.items.filter(i => !i.ok);
      const row = (i: { ok: boolean; title: string; detail: string }) => `<div class="ri ${i.ok ? 'ok' : 'no'}"><span class="m">${i.ok ? '✓' : '✗'}</span><span>${esc(i.title)}</span><span class="d">${esc(i.detail)}</span></div>`;
      let h = `<div class="res ${res.ok ? 'ok' : 'no'}"><h3>${res.ok ? (res.items.length === 1 ? 'Solved: the check passes' : 'Solved: all ' + res.items.length + ' checks pass') : good.length ? good.length + ' of ' + res.items.length + ' checks passed' : 'Not solved yet'}</h3>`;
      h += bad.map(row).join('') + good.map(row).join('');
      if (res.ok && it.hint < 3) h += `<div class="rx"><b>Why it works:</b> ${esc(t.explain)}${t.mode === 'fix' && t.bug ? `<br><b>The mistake was:</b> ${esc(t.bug)}` : ''}</div>`;
      else if (res.main && res.main.diff && [...res.main.diff.values()].some(d => !d.ok)) h += '<div class="rx">Cells marked in red differ. Hover over them, or switch to “Model solution” to see the expected result.</div>';
      else if (!res.compileError) h += '<div class="rx">Step through your code with F8 and watch the values in the Locals window.</div>';
      h += '</div>';
      if (res.ok) h += '<div class="actions"><button type="button" class="btn" data-act="next" id="bNext">Next question</button></div>';
      $('result').innerHTML = h;
      if (res.ok) ($('bNext') as HTMLElement).focus();
    }
    $('bCheck').onclick = doCheck;

    /* staged help */
    const hintBtn = $('bHint') as HTMLButtonElement;
    function setHintLabel() { hintBtn.textContent = it.hint === 0 ? 'Hint 1' : it.hint === 1 ? 'Hint 2' : 'Show the solution'; hintBtn.hidden = it.hint >= 3; }
    hintBtn.onclick = () => {
      if (it.hint < 2) {
        $('hints').insertAdjacentHTML('beforeend', `<div class="box"><b>Hint ${it.hint + 1}.</b> ${esc(t.hints[it.hint])}</div>`);
        it.hint++;
      } else {
        it.hint = 3;
        const sb = $('solBox') as HTMLElement;
        sb.hidden = false;
        sb.innerHTML = `<h3>Model solution</h3>${codeBlock(t.solution)}<p><b>Why it works:</b> ${esc(t.explain)}</p>${t.mode === 'fix' && t.bug ? `<p><b>The mistake was:</b> ${esc(t.bug)}</p>` : ''}<button type="button" class="btn ghost sm" id="bTake">Take it into the editor</button>`;
        $('bTake').onclick = () => { replaceCode(t.solution); compileQuiet(); renderCode(); };
      }
      setHintLabel();
    };
    setHintLabel();
    $('bStart').onclick = () => { replaceCode(t.starter); compileQuiet(); renderCode(); };
    const bScratch = $('bScratch') as HTMLButtonElement | null;
    if (bScratch) bScratch.onclick = () => {
      item = { ...it, t: { ...t, mode: 'scratch', starter: t.scratch! }, hint: 0, checked: it.checked, solved: false };
      renderPractice();
    };
    $('bNew').onclick = () => {
      leaveCode();
      const fam = FAMILIES.find(f => f.key === t.fam)!;
      item = { kind: 'code', t: makeTask(fam, t.mode), hint: 0, solved: false, recorded: false, checked: false };
      renderPractice();
    };

    /* start */
    compileQuiet(); renderCode(); renderGrid(); renderLocals(null); setMode('design'); renderImm();
    setStatus(t.mode === 'fix' ? 'Press F5 to see what goes wrong.' : 'Ready. F5 runs the macro, Ctrl+Enter checks it.');

    return {
      key(e: KeyboardEvent) {
        if (e.key === 'F5') { e.preventDefault(); startRun('run'); }
        else if (e.key === 'F8') { e.preventDefault(); startRun('step'); }
        else if (e.key === 'F9') { e.preventDefault(); toggleBp(caretLine()); }
        else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); doCheck(); }
      },
      destroy() { dead = true; R = null; clearTimeout(liveT); if (immRaf) cancelAnimationFrame(immRaf); },
    };
  }

  /* ------------------------------------------------------------ topics */
  function renderTopics() {
    main.className = 'scroll';
    const dis = off();
    const pct = (k: string) => { const s = ST.stats[k]; return s && s.n ? `${s.ok} of ${s.n}` : ''; };
    main.innerHTML = `<section class="card topics"><p class="muted">Untick whatever you do not want to practise any more, a single type or a whole chapter. The stream mixes three knowledge questions with one code task and starts each session with the easier types.</p><div class="tbtns"><button type="button" class="linkbtn" data-act="all">Select all</button><button type="button" class="linkbtn" data-act="none">Clear all</button><button type="button" class="linkbtn" data-act="onlycode">Only code tasks</button><button type="button" class="linkbtn" data-act="onlyquiz">Only knowledge questions</button></div>` +
      `<div class="chap starts"><div class="ch">Start code of the code tasks</div><div class="tys">${MODES.map(m => `<label><input type="checkbox" data-start="${m}"${ST.starts.includes(m) ? ' checked' : ''}> <span>${MODE_LABEL[m]}</span><span class="kind">${MODE_HINT[m]}</span></label>`).join('')}</div></div>` +
      CH_KEYS.map(ch => {
        const ts = TYPES.filter(t => t.chapter === ch);
        const n = ts.filter(t => !dis.has(t.key)).length;
        return `<div class="chap"><label class="ch"><input type="checkbox" data-ch="${ch}"${n ? ' checked' : ''}${n && n < ts.length ? ' data-mixed="1"' : ''}> ${ch}. ${esc(CHAPTERS[ch])}</label><div class="tys">${ts.map(t => `<label><input type="checkbox" data-ty="${t.key}"${dis.has(t.key) ? '' : ' checked'}> <span>${esc(t.name)}</span><span class="kind">${t.kind === 'code' ? 'Code task' : 'Question'}</span><span class="st">${pct(t.key)}</span></label>`).join('')}</div></div>`;
      }).join('') + '</section>';
    root.querySelectorAll('input[data-mixed]').forEach(i => { (i as HTMLInputElement).indeterminate = true; });
  }
  function setOff(keys: string[]) { ST.off = [...new Set(keys)]; save(); renderTopics(); }

  /* ------------------------------------------------------------ events */
  function onClick(e: Event) {
    const el = e.target as HTMLElement;
    const tab = el.closest('nav.tabs button') as HTMLElement | null;
    if (tab) { ST.tab = tab.dataset.tab as Store['tab']; save(); render(); return; }
    const act = (el.closest('[data-act]') as HTMLElement | null)?.dataset.act;
    if (act === 'skip') { dropped = null; leaveCode(); nextItem(); return; }
    if (act === 'dropType' && item) { const k = item.kind === 'quiz' ? item.q.fam : item.t.fam; drop([k], '“' + (TYPES.find(t => t.key === k)?.name || k) + '”'); return; }
    if (act === 'dropChapter' && item) { const ch = item.kind === 'quiz' ? item.q.chapter : item.t.chapter; drop(TYPES.filter(t => t.chapter === ch).map(t => t.key), 'chapter ' + ch); return; }
    if (act === 'undo' && dropped) { const s = off(); dropped.keys.forEach(k => s.delete(k)); ST.off = [...s]; save(); dropped = null; updTop(); return; }
    if (act === 'next') { dropped = null; nextItem(); return; }
    if (act === 'topics') { ST.tab = 'topics'; save(); render(); return; }
    if (act === 'qcheck' && item?.kind === 'quiz') { quizCheck(item); return; }
    if (act === 'all') return setOff([]);
    if (act === 'none') return setOff(TYPES.map(t => t.key));
    if (act === 'onlycode') return setOff(TYPES.filter(t => t.kind !== 'code').map(t => t.key));
    if (act === 'onlyquiz') return setOff(TYPES.filter(t => t.kind !== 'quiz').map(t => t.key));
    if (item?.kind === 'quiz' && !item.checked) {
      const li = el.closest('.quiz li[data-j]') as HTMLElement | null;
      if (li) {
        const i = +li.dataset.i!, j = +li.dataset.j!;
        item.sel[i] = j;
        root.querySelectorAll(`li[data-i="${i}"]`).forEach(x => x.classList.toggle('sel', x === li));
        return;
      }
      const cl = el.closest('.cblock.pick .cl') as HTMLElement | null;
      if (cl) {
        const i = item.q.parts.findIndex(p => p.k === 'line'), n = +cl.dataset.line!;
        item.sel[i] = n;
        root.querySelectorAll('.cblock .cl').forEach(x => x.classList.toggle('sel', x === cl));
        const ls = $('lineSel'); if (ls) ls.textContent = 'Line ' + n + ' selected.';
      }
    }
  }
  function onChange(e: Event) {
    const el = e.target as HTMLInputElement;
    if (el.dataset.start) {
      const m = el.dataset.start as Mode, on = new Set(ST.starts);
      if (el.checked) on.add(m); else on.delete(m);
      if (!on.size) { el.checked = true; return; }   // at least one start code stays
      ST.starts = MODES.filter(x => on.has(x)); save();
      if (item?.kind === 'code' && !item.checked && !item.hint && !ST.starts.includes(item.t.mode)) item = null;   // an untouched task gets the new start
    } else if (el.dataset.ty) {
      const s = off(); if (el.checked) s.delete(el.dataset.ty); else s.add(el.dataset.ty);
      setOff([...s]);
    } else if (el.dataset.ch) {
      const keys = TYPES.filter(t => t.chapter === el.dataset.ch).map(t => t.key), s = off();
      keys.forEach(k => el.checked ? s.delete(k) : s.add(k));
      setOff([...s]);
    }
  }
  function onKey(e: KeyboardEvent) {
    if (dlgOpen) return;
    if (ST.tab !== 'practice' || !item) return;
    if (item.kind === 'code') { view?.key(e); return; }
    const tg = e.target as HTMLElement;
    if (e.key === 'Enter' && !e.altKey && !e.ctrlKey && !e.metaKey && tg.tagName !== 'BUTTON') {
      if (tg.tagName === 'LI') { tg.click(); return; }
      e.preventDefault();
      if (tg.tagName === 'INPUT' && !item.checked) {
        const ins = [...root.querySelectorAll('.quiz input')] as HTMLInputElement[], i = ins.indexOf(tg as HTMLInputElement);
        if (i >= 0 && i < ins.length - 1) { ins[i + 1].focus(); return; }
      }
      quizCheck(item);
    } else if ((e.key === ' ') && tg.tagName === 'LI') { e.preventDefault(); tg.click(); }
  }
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  root.addEventListener('keydown', onKey as EventListener);
  render();
  return () => {
    view?.destroy();
    root.removeEventListener('click', onClick);
    root.removeEventListener('change', onChange);
    root.removeEventListener('keydown', onKey as EventListener);
  };
}

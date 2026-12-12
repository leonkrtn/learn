// @ts-nocheck
/* VBA interpreter of the VBA trainer: tokenizer, parser, static checks and a generator-based runtime with a small
   Excel object model (sheets, cells, ranges, formats, WorksheetFunction, text files). Ported as is from the standalone
   trainer; every run yields one event per statement, so the UI can step, pause on breakpoints and show the locals. */

export const VBA = (() => {
'use strict';

const EMPTY = Object.freeze({ __empty: true });
const UNINIT = Object.freeze({ __uninit: true });
const MISSING = Object.freeze({ __missing: true });
const END = Object.freeze({ __end: true });
const MAXR = 1048576, MAXC = 16384;

class VBAError extends Error {
  constructor(kind, num, msg, line) { super(msg); this.kind = kind; this.num = num; this.msg = msg; this.line = line == null ? null : line; }
}
const RTM = {
  5: 'Invalid procedure call or argument', 6: 'Overflow', 7: 'Out of memory', 9: 'Subscript out of range',
  11: 'Division by zero', 13: 'Type mismatch', 28: 'Out of stack space', 52: 'Bad file name or number',
  53: 'File not found', 54: 'Bad file mode', 55: 'File already open', 62: 'Input past end of file', 67: 'Too many files',
  91: 'Object variable or With block variable not set', 424: 'Object required',
  438: "Object doesn't support this property or method", 1004: 'Application-defined or object-defined error'
};
const rt = (n, m) => new VBAError('runtime', n, m || RTM[n] || 'Application-defined or object-defined error', null);
const ce = (m, line) => new VBAError('compile', 0, m, line);

const NUMRE = /^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/;
const isObj = v => v !== null && typeof v === 'object' && v.__t !== undefined;
const isRange = v => isObj(v) && v.__t === 'Range';
function bankers(x) { const f = Math.floor(x), d = x - f; if (d > 0.5) return f + 1; if (d < 0.5) return f; return f % 2 === 0 ? f : f + 1; }
function chk(n) { if (!Number.isFinite(n)) throw rt(6); return n; }
function numStr(n) {
  if (Object.is(n, -0)) n = 0;
  if (Number.isInteger(n) && Math.abs(n) < 1e15) return String(n);
  let s = String(Number(n.toPrecision(15)));
  const m = /^(-?[\d.]+)e([+-])(\d+)$/.exec(s);
  if (m) s = m[1] + 'E' + m[2] + m[3].padStart(2, '0');
  return s;
}

/* ---------- arrays ---------- */
class VArr {
  constructor(b, type) {
    this.b = b; this.type = type || 'variant'; this.mul = [];
    let n = 1;
    for (let d = b.length - 1; d >= 0; d--) { this.mul[d] = n; const sz = b[d][1] - b[d][0] + 1; if (sz < 0) throw rt(9); n *= sz; }
    if (n > 4e6) throw rt(7);
    this.size = n; this.d = new Array(n).fill(defVal(this.type));
  }
  idx(ix) {
    if (ix.length !== this.b.length) throw rt(9);
    let o = 0;
    for (let d = 0; d < ix.length; d++) { const i = ix[d]; if (i < this.b[d][0] || i > this.b[d][1]) throw rt(9); o += (i - this.b[d][0]) * this.mul[d]; }
    return o;
  }
  get(ix) { return this.d[this.idx(ix)]; }
  set(ix, v) { this.d[this.idx(ix)] = v; }
  clone() { const a = Object.create(VArr.prototype); a.b = this.b.map(x => x.slice()); a.type = this.type; a.mul = this.mul.slice(); a.size = this.size; a.d = this.d.slice(); return a; }
  dims() { return this.b.map(([l, h]) => h - l + 1); }
}

const OBJ_TYPES = new Set(['object', 'worksheet', 'range', 'workbook', 'chart', 'chartobject', 'series', 'application', 'worksheetfunction', 'collection', 'font', 'interior', 'borders', 'sheets', 'workbooks', 'shape']);
const NUM_TYPES = new Set(['integer', 'long', 'single', 'double', 'currency', 'byte', 'longlong', 'date', 'decimal']);
function defVal(t) { if (NUM_TYPES.has(t)) return 0; if (t === 'string') return ''; if (t === 'boolean') return false; if (OBJ_TYPES.has(t)) return null; return EMPTY; }

/* ---------- cells ---------- */
const K = (r, c) => r * 20000 + c;
function cellGet(sh, r, c) { const v = sh.cells.get(K(r, c)); return v === undefined ? EMPTY : v; }
function cellSet(sh, r, c, v) {
  const k = K(r, c);
  if (v === EMPTY || v === '' || v === undefined) { sh.cells.delete(k); sh.last = k; return; }
  if (v === null) throw rt(91);
  if (typeof v === 'string' && NUMRE.test(v)) v = parseFloat(v);
  if (typeof v === 'number') { if (!Number.isFinite(v)) throw rt(6); if (Object.is(v, -0)) v = 0; }
  if (v === MISSING) throw rt(13);
  sh.cells.set(k, v);
  sh.last = k;
}
function rangeVal(rg) {
  const nr = rg.r2 - rg.r1 + 1, nc = rg.c2 - rg.c1 + 1;
  if (nr === 1 && nc === 1) return cellGet(rg.sh, rg.r1, rg.c1);
  if (nr * nc > 2e6) throw rt(7);
  const a = new VArr([[1, nr], [1, nc]], 'variant');
  for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) a.d[i * nc + j] = cellGet(rg.sh, rg.r1 + i, rg.c1 + j);
  return a;
}
function colNum(s) {
  s = String(s).trim().toUpperCase();
  if (!/^[A-Z]{1,3}$/.test(s)) throw rt(1004);
  let n = 0; for (const ch of s) n = n * 26 + ch.charCodeAt(0) - 64;
  if (n > MAXC) throw rt(1004);
  return n;
}
function colName(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
function parseA1(s) {
  const m = /^\s*\$?([A-Za-z]{1,3})\$?(\d+)\s*(?::\s*\$?([A-Za-z]{1,3})\$?(\d+)\s*)?$/.exec(s);
  if (m) {
    const r1 = +m[2], c1 = colNum(m[1]), r2 = m[3] ? +m[4] : r1, c2 = m[3] ? colNum(m[3]) : c1;
    if (r1 < 1 || r2 < 1 || r1 > MAXR || r2 > MAXR) throw rt(1004);
    return { r1: Math.min(r1, r2), c1: Math.min(c1, c2), r2: Math.max(r1, r2), c2: Math.max(c1, c2) };
  }
  const m2 = /^\s*\$?([A-Za-z]{1,3})\s*:\s*\$?([A-Za-z]{1,3})\s*$/.exec(s);
  if (m2) { const a = colNum(m2[1]), b = colNum(m2[2]); return { r1: 1, c1: Math.min(a, b), r2: MAXR, c2: Math.max(a, b) }; }
  const m3 = /^\s*\$?(\d+)\s*:\s*\$?(\d+)\s*$/.exec(s);
  if (m3) { const a = +m3[1], b = +m3[2]; if (a < 1 || b < 1) throw rt(1004); return { r1: Math.min(a, b), c1: 1, r2: Math.max(a, b), c2: MAXC }; }
  throw rt(1004);
}
function addr(r, c) { return '$' + colName(c) + '$' + r; }
function rangeAddr(rg) { const a = addr(rg.r1, rg.c1); return rg.r1 === rg.r2 && rg.c1 === rg.c2 ? a : a + ':' + addr(rg.r2, rg.c2); }
function forEachCell(rg, fn) {
  const area = (rg.r2 - rg.r1 + 1) * (rg.c2 - rg.c1 + 1);
  if (area > 50000) {
    const list = [];
    for (const [k, v] of rg.sh.cells) { const r = Math.floor(k / 20000), c = k % 20000; if (r >= rg.r1 && r <= rg.r2 && c >= rg.c1 && c <= rg.c2) list.push([r, c, v]); }
    list.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const [r, c, v] of list) fn(v, r, c);
    return;
  }
  for (let r = rg.r1; r <= rg.r2; r++) for (let c = rg.c1; c <= rg.c2; c++) fn(cellGet(rg.sh, r, c), r, c);
}

/* ---------- conversions ---------- */
function prim(v) {
  if (isObj(v)) { if (v.__t === 'Range') return rangeVal(v); throw rt(438); }
  return v;
}
function toNum(v) {
  switch (typeof v) {
    case 'number': return v;
    case 'boolean': return v ? -1 : 0;
    case 'string': if (NUMRE.test(v)) return parseFloat(v); throw rt(13);
  }
  if (v === EMPTY) return 0;
  if (v === null) throw rt(91);
  if (isObj(v)) return toNum(prim(v));
  throw rt(13);
}
function toStr(v) {
  switch (typeof v) {
    case 'string': return v;
    case 'number': return numStr(v);
    case 'boolean': return v ? 'True' : 'False';
  }
  if (v === EMPTY) return '';
  if (v === null) throw rt(91);
  if (isObj(v)) return toStr(prim(v));
  throw rt(13);
}
function toBool(v) {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') { const l = v.trim().toLowerCase(); if (l === 'true') return true; if (l === 'false') return false; if (NUMRE.test(v)) return parseFloat(v) !== 0; throw rt(13); }
  if (v === EMPTY) return false;
  if (v === null) throw rt(91);
  if (isObj(v)) return toBool(prim(v));
  throw rt(13);
}
function intRange(n, lo, hi) { if (n < lo || n > hi) throw rt(6); return n; }
function coerce(t, v) {
  switch (t) {
    case 'variant': return v === undefined ? EMPTY : v;
    case 'integer': return intRange(bankers(toNum(v)), -32768, 32767);
    case 'long': return intRange(bankers(toNum(v)), -2147483648, 2147483647);
    case 'longlong': return bankers(toNum(v));
    case 'byte': return intRange(bankers(toNum(v)), 0, 255);
    case 'double': case 'single': case 'currency': case 'date': case 'decimal': return toNum(v);
    case 'string': return toStr(v);
    case 'boolean': return toBool(v);
  }
  throw rt(13);
}
const idx = v => bankers(toNum(prim(v)));
const isNumLike = v => typeof v === 'number' || typeof v === 'boolean' || v === EMPTY;
function cmp(a, b) {
  if (isNumLike(a) && isNumLike(b)) { const x = toNum(a), y = toNum(b); return x < y ? -1 : x > y ? 1 : 0; }
  if (a === EMPTY) a = ''; if (b === EMPTY) b = '';
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === 'string' && isNumLike(b)) { if (NUMRE.test(a)) { const x = parseFloat(a), y = toNum(b); return x < y ? -1 : x > y ? 1 : 0; } return 1; }
  if (typeof b === 'string' && isNumLike(a)) { if (NUMRE.test(b)) { const x = toNum(a), y = parseFloat(b); return x < y ? -1 : x > y ? 1 : 0; } return -1; }
  if (a === null || b === null) throw rt(91);
  throw rt(13);
}
function binop(op, a, b) {
  if (op === 'is') {
    if (!(a === null || isObj(a)) || !(b === null || isObj(b))) throw rt(424);
    return a === b;
  }
  a = prim(a); b = prim(b);
  switch (op) {
    case '+':
      if (typeof a === 'string' && typeof b === 'string') return a + b;
      if (a === EMPTY && b === EMPTY) return 0;
      if (a === EMPTY && typeof b === 'string') return b;
      if (b === EMPTY && typeof a === 'string') return a;
      return chk(toNum(a) + toNum(b));
    case '-': return chk(toNum(a) - toNum(b));
    case '*': return chk(toNum(a) * toNum(b));
    case '/': { const x = toNum(a), y = toNum(b); if (y === 0) throw rt(x === 0 ? 6 : 11); return chk(x / y); }
    case '\\': { const x = bankers(toNum(a)), y = bankers(toNum(b)); if (y === 0) throw rt(11); return Math.trunc(x / y); }
    case 'mod': { const x = bankers(toNum(a)), y = bankers(toNum(b)); if (y === 0) throw rt(11); const r = x % y; return r === 0 ? 0 : r; }
    case '^': { const x = toNum(a), y = toNum(b); const r = Math.pow(x, y); if (Number.isNaN(r)) throw rt(5); return chk(r); }
    case '&': return toStr(a) + toStr(b);
    case '=': return cmp(a, b) === 0;
    case '<>': return cmp(a, b) !== 0;
    case '<': return cmp(a, b) < 0;
    case '>': return cmp(a, b) > 0;
    case '<=': return cmp(a, b) <= 0;
    case '>=': return cmp(a, b) >= 0;
    case 'and': case 'or': case 'xor': {
      if (typeof a === 'boolean' && typeof b === 'boolean') return op === 'and' ? a && b : op === 'or' ? a || b : a !== b;
      const x = bankers(toNum(a)) | 0, y = bankers(toNum(b)) | 0;
      return op === 'and' ? x & y : op === 'or' ? x | y : x ^ y;
    }
  }
  throw rt(5);
}
function vbVal(s) {
  s = s.replace(/[ \t\r\n]/g, '');
  const m = /^[+-]?(\d+\.?\d*|\.\d+)([eEdD][+-]?\d+)?/.exec(s);
  return m ? parseFloat(m[0].replace(/[dD]/, 'e')) : 0;
}
function vbRound(x, n) { const f = Math.pow(10, n); const y = Number((x * f).toPrecision(15)); return bankers(y) / f; }
function fmtNum(v, f) {
  if (typeof v !== 'number') return null;
  const fl = (f || '').toLowerCase();
  if (!f || fl === 'general' || fl === 'general number') return null;
  if (fl === 'percent') return (v * 100).toFixed(2) + '%';
  if (fl === 'fixed') return v.toFixed(2);
  if (fl === 'standard') return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const m = /^(#,##)?0(\.(0+))?(%)?$/.exec(f);
  if (m) {
    const x = m[4] ? v * 100 : v, d = m[3] ? m[3].length : 0;
    const s = m[1] ? x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : x.toFixed(d);
    return s + (m[4] ? '%' : '');
  }
  return null;
}
function typeName(v) {
  if (typeof v === 'number') return 'Double';
  if (typeof v === 'string') return 'String';
  if (typeof v === 'boolean') return 'Boolean';
  if (v === EMPTY) return 'Empty';
  if (v === null) return 'Nothing';
  if (v === UNINIT) return 'Variant()';
  if (v instanceof VArr) return cap(v.type) + '()';
  if (isObj(v)) return { Range: 'Range', Sheet: 'Worksheet', App: 'Application', WF: 'WorksheetFunction', WB: 'Workbook', Sheets: 'Sheets', Font: 'Font', Interior: 'Interior', Borders: 'Borders', RC: 'Range' }[v.__t] || 'Object';
  if (v && v.__err) return 'Error';
  return 'Variant';
}
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const TYPE_CASE = { longlong: 'LongLong', worksheetfunction: 'WorksheetFunction', chartobject: 'ChartObject' };
const typeCase = t => TYPE_CASE[t] || cap(t);

/* ---------- normal distribution ---------- */
function normInv(p) {
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  const pl = 0.02425;
  let q, r, x;
  if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  else if (p <= 1 - pl) { q = p - 0.5; r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  else { q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const e = normCdf(x) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2);
  return x - u / (1 + x * u / 2);
}
function erfc(x) {
  const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r;
}
const normCdf = x => 0.5 * erfc(-x / Math.SQRT2);

/* ---------- tokenizer ---------- */
function tokenize(src) {
  const toks = [];
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  for (let li = 0; li < lines.length; li++) {
    const text = lines[li], ln = li + 1, start = toks.length;
    let i = 0, cont = false;
    while (i < text.length) {
      const ch = text[i];
      if (ch === ' ' || ch === '\t' || ch === '\u00a0') { i++; continue; }
      if (ch === "'" || ch === '\u2019' || ch === '\u2018') break;
      const prev = toks.length > start ? toks[toks.length - 1] : null;
      if (ch === '"' || ch === '\u201c' || ch === '\u201d' || ch === '\u201e') {
        let s = ''; i++; let closed = false;
        while (i < text.length) {
          const c2 = text[i];
          if (c2 === '"' || c2 === '\u201c' || c2 === '\u201d') { if (text[i + 1] === '"') { s += '"'; i += 2; continue; } i++; closed = true; break; }
          s += c2; i++;
        }
        if (!closed) throw ce('Expected: "', ln);
        toks.push({ t: 'str', v: s, line: ln }); continue;
      }
      const prevVal = prev && (prev.t === 'id' || prev.t === 'num' || prev.t === 'str' || (prev.t === 'op' && prev.v === ')'));
      if (/\d/.test(ch) || (ch === '.' && /\d/.test(text[i + 1] || '') && !prevVal)) {
        const m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(text.slice(i));
        toks.push({ t: 'num', v: parseFloat(m[0]), line: ln }); i += m[0].length;
        if (text[i] === '#' && !/\d/.test(text[i + 1] || '')) i++;
        continue;
      }
      if (/[A-Za-z_\u00C0-\u024F]/.test(ch)) {
        const m = /^[A-Za-z_\u00C0-\u024F][A-Za-z0-9_\u00C0-\u024F]*/.exec(text.slice(i));
        const w = m[0]; i += w.length;
        if (text[i] === '$') i++;
        if (w === '_' && /^\s*$/.test(text.slice(i))) { cont = true; break; }
        const l = w.toLowerCase();
        if (l === 'rem' && (!prev || (prev.t === 'op' && prev.v === ':'))) break;
        toks.push({ t: 'id', v: w, l, line: ln }); continue;
      }
      const two = text.substr(i, 2);
      if (two === '<>' || two === '<=' || two === '>=' || two === ':=') { toks.push({ t: 'op', v: two, line: ln }); i += 2; continue; }
      if ('+-*/\\^&=<>(),.:;#'.includes(ch)) { toks.push({ t: 'op', v: ch, line: ln }); i++; continue; }
      if (ch === '\u2212') { toks.push({ t: 'op', v: '-', line: ln }); i++; continue; }
      throw ce('Invalid character', ln);
    }
    if (cont) continue;
    toks.push({ t: 'nl', line: ln });
  }
  toks.push({ t: 'eof', line: lines.length });
  return toks;
}

/* ---------- parser ---------- */
const RESERVED = new Set(['dim', 'if', 'then', 'else', 'elseif', 'end', 'for', 'next', 'sub', 'function', 'as', 'to', 'step', 'do', 'loop', 'while', 'until', 'wend', 'and', 'or', 'not', 'xor', 'mod', 'call', 'set', 'exit', 'true', 'false', 'nothing', 'each', 'in', 'new', 'is', 'byval', 'byref', 'optional', 'redim', 'preserve', 'const', 'with', 'select', 'case', 'goto', 'on', 'option', 'private', 'public', 'static', 'let', 'empty', 'like', 'global']);
const BLOCK_END_MSG = { next: 'Next without For', loop: 'Loop without Do', wend: 'Wend without While', 'end if': 'End If without block If', else: 'Else without If', elseif: 'Else without If', 'end with': 'End With without With', 'end select': 'End Select without Select Case' };
const MISSING_MSG = { for: 'For without Next', if: 'Block If without End If', do: 'Do without Loop', while: 'While without Wend', with: 'Expected End With', sub: 'Expected End Sub', function: 'Expected End Function' };

class Parser {
  constructor(toks) { this.toks = toks; this.p = 0; this.loops = []; this.procKind = null; }
  get cur() { return this.toks[this.p]; }
  peek(o = 0) { return this.toks[Math.min(this.p + o, this.toks.length - 1)]; }
  next() { const t = this.toks[this.p]; if (this.p < this.toks.length - 1) this.p++; return t; }
  kw(w, o = 0) { const t = this.peek(o); return t.t === 'id' && t.l === w; }
  op(v, o = 0) { const t = this.peek(o); return t.t === 'op' && t.v === v; }
  eatKw(w) { if (this.kw(w)) { this.next(); return true; } return false; }
  eatOp(v) { if (this.op(v)) { this.next(); return true; } return false; }
  err(msg, line) { throw ce(msg, line != null ? line : this.cur.line); }
  expectOp(v, msg) { if (!this.eatOp(v)) this.err(msg || 'Expected: ' + v); }
  expectKw(w, msg) { if (!this.eatKw(w)) this.err(msg || 'Expected: ' + cap(w)); }
  id(msg) { const t = this.cur; if (t.t !== 'id' || RESERVED.has(t.l)) this.err(msg || 'Expected: identifier'); this.next(); return t; }
  atEol() { const t = this.cur; return t.t === 'nl' || t.t === 'eof'; }
  atEnd(single) { const t = this.cur; return t.t === 'nl' || t.t === 'eof' || (t.t === 'op' && t.v === ':') || (single && t.t === 'id' && t.l === 'else'); }
  skipSeps() { while (this.cur.t === 'nl' || this.op(':')) this.next(); }

  module() {
    const mod = { procs: new Map(), list: [], globals: [], explicit: false, base: 0 };
    for (;;) {
      this.skipSeps();
      const t = this.cur;
      if (t.t === 'eof') break;
      if (this.kw('option')) {
        this.next();
        if (this.eatKw('explicit')) mod.explicit = true;
        else if (this.eatKw('base')) { const n = this.next(); if (n.t !== 'num' || (n.v !== 0 && n.v !== 1)) this.err('Expected: 0 or 1', n.line); mod.base = n.v; }
        else if (this.eatKw('compare')) this.next();
        else this.err('Expected: Base or Compare or Explicit or Private');
        if (!this.atEnd(false)) this.err('Expected: end of statement');
        continue;
      }
      let mods = false;
      while (this.kw('public') || this.kw('private') || this.kw('static')) { this.next(); mods = true; }
      if (this.kw('sub') || this.kw('function')) {
        const pr = this.proc();
        if (mod.procs.has(pr.l)) this.err('Ambiguous name detected: ' + pr.name, pr.line);
        mod.procs.set(pr.l, pr); mod.list.push(pr); continue;
      }
      if (this.kw('dim') || this.kw('global')) { const line = this.next().line; mod.globals.push(this.dimList(line)); if (!this.atEnd(false)) this.err('Expected: end of statement'); continue; }
      if (this.kw('const')) { const line = this.next().line; mod.globals.push(this.constList(line)); if (!this.atEnd(false)) this.err('Expected: end of statement'); continue; }
      if (mods && this.cur.t === 'id') { mod.globals.push(this.dimList(this.cur.line)); if (!this.atEnd(false)) this.err('Expected: end of statement'); continue; }
      this.err('Invalid outside procedure');
    }
    return mod;
  }
  proc() {
    const kt = this.next(), kind = kt.l, line = kt.line;
    const nt = this.id();
    const params = [], seen = new Set();
    if (this.eatOp('(')) {
      if (!this.eatOp(')')) {
        do {
          const prm = { byval: false, optional: false, def: null, type: 'variant', isArray: false };
          for (;;) {
            if (this.eatKw('byval')) prm.byval = true;
            else if (this.eatKw('byref')) prm.byval = false;
            else if (this.eatKw('optional')) prm.optional = true;
            else if (this.kw('paramarray')) this.err('ParamArray is not supported in this trainer');
            else break;
          }
          const pn = this.id();
          prm.name = pn.v; prm.l = pn.l;
          if (seen.has(pn.l)) this.err('Duplicate declaration in current scope', pn.line);
          seen.add(pn.l);
          if (this.eatOp('(')) { this.expectOp(')', 'Expected: )'); prm.isArray = true; }
          if (this.eatKw('as')) prm.type = this.typeName();
          if (this.eatOp('=')) prm.def = this.expr();
          params.push(prm);
        } while (this.eatOp(','));
        this.expectOp(')', 'Expected: list separator or )');
      }
    }
    let ret = 'variant';
    if (kind === 'function' && this.eatKw('as')) { ret = this.typeName(); if (this.op('(')) { this.next(); this.expectOp(')'); ret = 'variant'; } }
    if (!this.atEnd(false)) this.err('Expected: end of statement');
    this.procKind = kind; this.loops = [];
    const r = this.block(['end ' + kind], { kind, line });
    const et = this.next(); this.next();
    return { kind, name: nt.v, l: nt.l, params, ret, body: r.stmts, line, endLine: et.line };
  }
  typeName() {
    const t = this.cur;
    if (t.t !== 'id') this.err('Expected: identifier');
    this.next();
    let l = t.l;
    if (l === 'new') return this.typeName();
    while (this.op('.')) { this.next(); const n = this.next(); l = n.l || l; }
    if (l === 'string' && this.op('*')) { this.next(); this.next(); }
    return l;
  }
  term() {
    const t = this.cur;
    if (t.t !== 'id') return null;
    switch (t.l) {
      case 'end': { const n = this.peek(1); if (n.t === 'id' && ['sub', 'function', 'if', 'with', 'select'].includes(n.l)) return 'end ' + n.l; return null; }
      case 'else': case 'elseif': case 'next': case 'loop': case 'wend': return t.l;
      case 'sub': case 'function': return 'proc';
      case 'private': case 'public': { const n = this.peek(1); if (n.t === 'id' && (n.l === 'sub' || n.l === 'function')) return 'proc'; return null; }
    }
    return null;
  }
  block(terms, ctx) {
    const stmts = [];
    for (;;) {
      this.skipSeps();
      const t = this.cur;
      if (t.t === 'eof') this.err(MISSING_MSG[ctx.kind], ctx.line);
      const term = this.term();
      if (term) {
        if (terms.includes(term)) return { stmts, term };
        if (term === 'end sub' || term === 'end function' || term === 'proc') this.err(MISSING_MSG[ctx.kind], ctx.kind === 'sub' || ctx.kind === 'function' ? t.line : ctx.line);
        this.err(BLOCK_END_MSG[term], t.line);
      }
      this.statement(stmts, false);
      if (!this.atEnd(false)) this.err('Expected: end of statement');
    }
  }
  statement(out, single) {
    const t = this.cur, line = t.line;
    if (this.op('.')) { out.push(this.generic(line, false, false, single)); return; }
    if (t.t !== 'id') this.err('Expected: line number or label or statement or end of statement');
    switch (t.l) {
      case 'dim': case 'static': this.next(); out.push(this.dimList(line)); return;
      case 'private': case 'public': case 'global': this.err('Invalid attribute in Sub or Function');
      case 'const': this.next(); out.push(this.constList(line)); return;
      case 'redim': this.next(); out.push(this.redim(line)); return;
      case 'if': out.push(this.ifStmt()); return;
      case 'for': out.push(this.forStmt()); return;
      case 'do': out.push(this.doStmt()); return;
      case 'while': out.push(this.whileStmt()); return;
      case 'with': out.push(this.withStmt()); return;
      case 'exit': out.push(this.exitStmt()); return;
      case 'call': this.next(); out.push(this.generic(line, false, true, single)); return;
      case 'set': this.next(); out.push(this.generic(line, true, false, single)); return;
      case 'let': this.next(); out.push(this.generic(line, false, false, single)); return;
      case 'open': out.push(this.openStmt()); return;
      case 'close': out.push(this.closeStmt()); return;
      case 'line': if (this.kw('input', 1)) { out.push(this.lineInput()); return; } break;
      case 'print': if (this.op('#', 1)) { out.push(this.printFile()); return; } break;
      case 'on': out.push(this.onError()); return;
      case 'end': { const n = this.peek(1); if (n.t === 'nl' || n.t === 'eof' || (n.t === 'op' && n.v === ':')) { this.next(); out.push({ k: 'end', line }); return; } this.err('Expected: If or Sub or Function or With or end of statement'); }
      case 'option': this.err('Invalid inside procedure');
      case 'select': this.err('Select Case is not supported in this trainer: use If / ElseIf');
      case 'goto': case 'gosub': this.err('GoTo is not supported in this trainer');
      case 'debug': if (this.op('.', 1) && this.kw('print', 2)) { this.next(); this.next(); this.next(); out.push(this.printItems(line, null)); return; } break;
      case 'then': this.err('Expected: statement');
    }
    out.push(this.generic(line, false, false, single));
  }
  generic(line, isSet, isCall, single) {
    const r = this.postfix(true);
    if (this.op('=') && !isCall) {
      this.next();
      const expr = this.expr();
      return { k: 'assign', target: r.node, expr, set: isSet, line };
    }
    if (isSet) this.err('Expected: =');
    let callee = r.node, args = [];
    if (this.atEnd(single)) {
      if (r.node.k === 'call') {
        if (!isCall && r.node.args.length >= 2) this.err('Expected: =');
        callee = r.node.fn; args = r.node.args;
        if (!isCall && args.length === 1 && args[0].k !== 'named') args = [{ k: 'paren', e: args[0], line }];
      }
    } else {
      if (isCall) this.err('Expected: end of statement');
      if (r.lastParen) { this.p = r.parenPos; callee = r.before; }
      args = this.argList(single);
    }
    if (callee.k !== 'id' && callee.k !== 'member') this.err('Expected: Sub or Function name', line);
    return { k: 'call', callee, args, line };
  }
  argList(single) {
    const args = [];
    for (;;) {
      if (this.atEnd(single)) { if (args.length && this.op(',', -1)) args.push({ k: 'missing' }); break; }
      if (this.op(',')) { args.push({ k: 'missing' }); this.next(); continue; }
      args.push(this.arg());
      if (!this.eatOp(',')) break;
      if (this.atEnd(single)) args.push({ k: 'missing' });
    }
    return args;
  }
  arg() {
    if (this.cur.t === 'id' && this.op(':=', 1)) { const n = this.next(); this.next(); return { k: 'named', l: n.l, name: n.v, e: this.expr() }; }
    return this.expr();
  }
  callArgs() {
    const args = [];
    if (this.eatOp(')')) return args;
    for (;;) {
      if (this.op(',')) { args.push({ k: 'missing' }); this.next(); continue; }
      if (this.op(')')) { args.push({ k: 'missing' }); this.next(); return args; }
      args.push(this.arg());
      if (this.eatOp(',')) continue;
      if (this.eatOp(')')) return args;
      this.err('Expected: list separator or )');
    }
  }
  postfix(stmt) {
    const t = this.cur;
    let node;
    if (this.op('.')) { this.next(); const id = this.memberName(); node = { k: 'member', obj: { k: 'with' }, name: id.v, l: id.l, line: t.line }; }
    else if (t.t === 'id') {
      if (RESERVED.has(t.l)) this.err(stmt ? 'Expected: line number or label or statement or end of statement' : 'Expected: expression');
      this.next(); node = { k: 'id', name: t.v, l: t.l, line: t.line };
    } else this.err('Expected: expression');
    let lastParen = false, parenPos = -1, before = null;
    for (;;) {
      if (this.op('(')) { before = node; parenPos = this.p; this.next(); const args = this.callArgs(); node = { k: 'call', fn: node, args, line: t.line }; lastParen = true; }
      else if (this.op('.')) { this.next(); const id = this.memberName(); node = { k: 'member', obj: node, name: id.v, l: id.l, line: t.line }; lastParen = false; }
      else break;
    }
    return stmt ? { node, lastParen, parenPos, before } : node;
  }
  memberName() { const t = this.cur; if (t.t !== 'id') this.err('Expected: identifier'); this.next(); return t; }
  expr() { return this.eXor(); }
  eXor() { let a = this.eOr(); while (this.kw('xor')) { this.next(); a = { k: 'bin', op: 'xor', a, b: this.eOr() }; } return a; }
  eOr() { let a = this.eAnd(); while (this.kw('or')) { this.next(); a = { k: 'bin', op: 'or', a, b: this.eAnd() }; } return a; }
  eAnd() { let a = this.eNot(); while (this.kw('and')) { this.next(); a = { k: 'bin', op: 'and', a, b: this.eNot() }; } return a; }
  eNot() { if (this.kw('not')) { this.next(); return { k: 'not', e: this.eNot() }; } return this.eCmp(); }
  eCmp() {
    let a = this.eCat();
    for (;;) {
      const t = this.cur;
      if (t.t === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(t.v)) { this.next(); a = { k: 'bin', op: t.v, a, b: this.eCat() }; }
      else if (this.kw('is')) { this.next(); a = { k: 'bin', op: 'is', a, b: this.eCat() }; }
      else return a;
    }
  }
  eCat() { let a = this.eAdd(); while (this.op('&')) { this.next(); a = { k: 'bin', op: '&', a, b: this.eAdd() }; } return a; }
  eAdd() { let a = this.eMod(); for (;;) { if (this.op('+') || this.op('-')) { const o = this.next().v; a = { k: 'bin', op: o, a, b: this.eMod() }; } else return a; } }
  eMod() { let a = this.eIDiv(); while (this.kw('mod')) { this.next(); a = { k: 'bin', op: 'mod', a, b: this.eIDiv() }; } return a; }
  eIDiv() { let a = this.eMul(); while (this.op('\\')) { this.next(); a = { k: 'bin', op: '\\', a, b: this.eMul() }; } return a; }
  eMul() { let a = this.eNeg(); for (;;) { if (this.op('*') || this.op('/')) { const o = this.next().v; a = { k: 'bin', op: o, a, b: this.eNeg() }; } else return a; } }
  eNeg() { if (this.op('-')) { this.next(); return { k: 'neg', e: this.eNeg() }; } if (this.op('+')) { this.next(); return this.eNeg(); } return this.ePow(); }
  ePow() { let a = this.atom(); while (this.op('^')) { this.next(); a = { k: 'bin', op: '^', a, b: this.powRhs() }; } return a; }
  powRhs() { if (this.op('-')) { this.next(); return { k: 'neg', e: this.powRhs() }; } if (this.op('+')) { this.next(); return this.powRhs(); } return this.atom(); }
  atom() {
    const t = this.cur;
    if (t.t === 'num' || t.t === 'str') { this.next(); return { k: 'lit', v: t.v }; }
    if (t.t === 'op' && t.v === '(') { this.next(); const e = this.expr(); this.expectOp(')', 'Expected: )'); return { k: 'paren', e }; }
    if (t.t === 'id') {
      if (t.l === 'true') { this.next(); return { k: 'lit', v: true }; }
      if (t.l === 'false') { this.next(); return { k: 'lit', v: false }; }
      if (t.l === 'nothing') { this.next(); return { k: 'lit', v: null }; }
      if (t.l === 'empty') { this.next(); return { k: 'lit', v: EMPTY }; }
      if (t.l === 'new') this.err('New is not supported in this trainer');
      return this.postfix(false);
    }
    if (this.op('.')) return this.postfix(false);
    this.err('Expected: expression');
  }
  dimList(line) {
    const vars = [];
    do {
      const id = this.id();
      const v = { name: id.v, l: id.l, type: 'variant', bounds: null, dynamic: false };
      if (this.eatOp('(')) { if (this.eatOp(')')) v.dynamic = true; else { v.bounds = this.boundsList(); this.expectOp(')', 'Expected: )'); } }
      if (this.eatKw('as')) v.type = this.typeName();
      vars.push(v);
    } while (this.eatOp(','));
    return { k: 'dim', vars, line };
  }
  boundsList() { const b = []; do { const e1 = this.expr(); if (this.eatKw('to')) b.push([e1, this.expr()]); else b.push([null, e1]); } while (this.eatOp(',')); return b; }
  constList(line) {
    const items = [];
    do {
      const id = this.id(); let type = 'variant';
      if (this.eatKw('as')) type = this.typeName();
      this.expectOp('=', 'Expected: =');
      items.push({ name: id.v, l: id.l, type, expr: this.expr() });
    } while (this.eatOp(','));
    return { k: 'const', items, line };
  }
  redim(line) {
    const preserve = this.eatKw('preserve'), items = [];
    do {
      const id = this.id(); this.expectOp('(', 'Expected: ('); const bounds = this.boundsList(); this.expectOp(')', 'Expected: )');
      let type = null; if (this.eatKw('as')) type = this.typeName();
      items.push({ name: id.v, l: id.l, bounds, type });
    } while (this.eatOp(','));
    return { k: 'redim', preserve, items, line };
  }
  ifStmt() {
    const line = this.next().line;
    const cond = this.expr();
    if (!this.eatKw('then')) this.err('Expected: Then or GoTo');
    if (!this.atEol()) {
      const body = this.inline();
      let elseBody = null;
      if (this.eatKw('else')) elseBody = this.inline();
      return { k: 'if', branches: [{ cond, body }], elseBody, line };
    }
    const branches = []; let elseBody = null;
    let r = this.block(['elseif', 'else', 'end if'], { kind: 'if', line });
    branches.push({ cond, body: r.stmts });
    for (;;) {
      if (r.term === 'elseif') {
        const l2 = this.next().line; const c = this.expr();
        if (!this.eatKw('then')) this.err('Expected: Then or GoTo');
        if (!this.atEol()) this.err('Expected: end of statement');
        r = this.block(['elseif', 'else', 'end if'], { kind: 'if', line });
        branches.push({ cond: c, body: r.stmts, line: l2 });
      } else if (r.term === 'else') {
        this.next();
        r = this.block(['end if'], { kind: 'if', line });
        elseBody = r.stmts;
      } else { this.next(); this.next(); break; }
    }
    return { k: 'if', branches, elseBody, line };
  }
  inline() {
    const out = [];
    for (;;) {
      while (this.op(':')) this.next();
      if (this.atEol() || this.kw('else')) break;
      this.statement(out, true);
      if (!this.atEnd(true)) this.err('Expected: end of statement');
    }
    for (const s of out) s.inline = true;
    return out;
  }
  forStmt() {
    const line = this.next().line;
    if (this.eatKw('each')) {
      const v = this.id(); this.expectKw('in', 'Expected: In'); const coll = this.expr();
      this.loops.push('for'); const r = this.block(['next'], { kind: 'for', line }); this.loops.pop();
      const nt = this.next();
      if (!this.atEnd(false)) { const nv = this.id(); if (nv.l !== v.l) this.err('Invalid Next control variable reference', nv.line); }
      return { k: 'foreach', v: { k: 'id', name: v.v, l: v.l }, coll, body: r.stmts, line, nextLine: nt.line };
    }
    const v = this.id();
    this.expectOp('=', 'Expected: =');
    const from = this.expr();
    this.expectKw('to', 'Expected: To');
    const to = this.expr();
    let step = null; if (this.eatKw('step')) step = this.expr();
    this.loops.push('for'); const r = this.block(['next'], { kind: 'for', line }); this.loops.pop();
    const nt = this.next();
    if (!this.atEnd(false)) { const nv = this.id(); if (nv.l !== v.l) this.err('Invalid Next control variable reference', nv.line); }
    return { k: 'for', v: { k: 'id', name: v.v, l: v.l }, from, to, step, body: r.stmts, line, nextLine: nt.line };
  }
  doStmt() {
    const line = this.next().line;
    let pre = null;
    if (this.kw('while') || this.kw('until')) { const w = this.next().l; pre = { w, e: this.expr() }; }
    this.loops.push('do'); const r = this.block(['loop'], { kind: 'do', line }); this.loops.pop();
    const lt = this.next();
    let post = null;
    if (this.kw('while') || this.kw('until')) { const w = this.next().l; post = { w, e: this.expr() }; }
    if (pre && post) this.err('Expected: end of statement', lt.line);
    return { k: 'do', pre, post, body: r.stmts, line, loopLine: lt.line };
  }
  whileStmt() {
    const line = this.next().line; const e = this.expr();
    this.loops.push('while'); const r = this.block(['wend'], { kind: 'while', line }); this.loops.pop();
    const wt = this.next();
    return { k: 'do', pre: { w: 'while', e }, post: null, body: r.stmts, line, loopLine: wt.line };
  }
  withStmt() {
    const line = this.next().line; const e = this.expr();
    const r = this.block(['end with'], { kind: 'with', line });
    this.next(); this.next();
    return { k: 'with', e, body: r.stmts, line };
  }
  exitStmt() {
    const line = this.next().line, t = this.cur;
    if (t.t !== 'id') this.err('Expected: Do or For or Sub or Function or Property');
    this.next();
    switch (t.l) {
      case 'for': if (!this.loops.includes('for')) this.err('Exit For not within For...Next', line); return { k: 'exit', w: 'for', line };
      case 'do': if (!this.loops.includes('do')) this.err('Exit Do not within Do...Loop', line); return { k: 'exit', w: 'do', line };
      case 'sub': if (this.procKind !== 'sub') this.err('Exit Sub not allowed in Function or Property', line); return { k: 'exit', w: 'proc', line };
      case 'function': if (this.procKind !== 'function') this.err('Exit Function not allowed in Sub or Property', line); return { k: 'exit', w: 'proc', line };
    }
    this.err('Expected: Do or For or Sub or Function or Property', line);
  }
  openStmt() {
    const line = this.next().line;
    const path = this.expr();
    this.expectKw('for', 'Expected: For');
    const mt = this.cur;
    if (mt.t !== 'id' || !['input', 'output', 'append', 'binary', 'random'].includes(mt.l)) this.err('Expected: Input or Output or Append');
    this.next();
    if (mt.l === 'binary' || mt.l === 'random') this.err('This trainer supports Input, Output and Append only');
    this.expectKw('as', 'Expected: As');
    this.eatOp('#');
    return { k: 'open', path, mode: mt.l, num: this.expr(), line };
  }
  lineInput() {
    const line = this.next().line; this.next();
    this.expectOp('#', 'Expected: #');
    const num = this.expr();
    this.expectOp(',', 'Expected: ,');
    return { k: 'lineinput', num, target: this.postfix(false), line };
  }
  closeStmt() {
    const line = this.next().line, nums = [];
    if (!this.atEnd(false)) { do { this.eatOp('#'); nums.push(this.expr()); } while (this.eatOp(',')); }
    return { k: 'close', nums, line };
  }
  printFile() {
    const line = this.next().line; this.next();
    const num = this.expr();
    this.expectOp(',', 'Expected: ,');
    return this.printItems(line, num);
  }
  printItems(line, num) {
    const items = []; let trailing = null;
    while (!this.atEnd(false)) {
      if (this.op(';') || this.op(',')) { const sep = this.next().v; if (items.length) items[items.length - 1].sep = sep; else items.push({ e: null, sep }); trailing = sep; continue; }
      items.push({ e: this.expr(), sep: null }); trailing = null;
    }
    return { k: 'print', num, items, noNl: trailing === ';', line };
  }
  onError() {
    const line = this.next().line;
    this.expectKw('error', 'Expected: Error');
    if (this.eatKw('resume')) { this.expectKw('next', 'Expected: Next'); return { k: 'onerr', mode: 'resume', line }; }
    if (this.eatKw('goto')) { const t = this.next(); if (t.t === 'num' && t.v === 0) return { k: 'onerr', mode: 'goto0', line }; this.err('On Error GoTo <label> is not supported in this trainer: use On Error Resume Next', line); }
    this.err('Expected: GoTo or Resume');
  }
}

/* ---------- builtins ---------- */
const CONSTS = {
  vbcrlf: '\r\n', vbnewline: '\r\n', vbcr: '\r', vblf: '\n', vbtab: '\t', vbnullstring: '',
  vbok: 1, vbcancel: 2, vbabort: 3, vbretry: 4, vbignore: 5, vbyes: 6, vbno: 7,
  vbokonly: 0, vbokcancel: 1, vbyesnocancel: 3, vbyesno: 4, vbcritical: 16, vbquestion: 32, vbexclamation: 48, vbinformation: 64,
  vbblack: 0, vbred: 255, vbgreen: 65280, vbyellow: 65535, vbblue: 16711680, vbmagenta: 16711935, vbcyan: 16776960, vbwhite: 16777215,
  xlup: -4162, xldown: -4121, xltoleft: -4159, xltoright: -4161, xlthin: 2, xlmedium: -4138, xlthick: 4, xlhairline: 1,
  xlhaligncenter: -4108, xlcenter: -4108, xlhalignleft: -4131, xlleft: -4131, xlhalignright: -4152, xlright: -4152,
  xlline: 4, xlcolumnclustered: 51, xlxyscatter: -4169, xlpie: 5, xlhistogram: 118, xlnone: -4142, xlcontinuous: 1,
  xlcalculationmanual: -4135, xlcalculationautomatic: -4105, xlsolid: 1
};
const N = x => toNum(prim(x)), S = x => toStr(prim(x));
const has = (a, i) => a.length > i && a[i] !== MISSING;
function arrArg(v) { if (v === UNINIT) throw rt(9); if (!(v instanceof VArr)) throw rt(13); return v; }
const BFN = {
  abs: a => Math.abs(N(a[0])), int: a => Math.floor(N(a[0])), fix: a => Math.trunc(N(a[0])), sgn: a => Math.sign(N(a[0])),
  sqr: a => { const x = N(a[0]); if (x < 0) throw rt(5); return Math.sqrt(x); },
  exp: a => chk(Math.exp(N(a[0]))),
  log: a => { const x = N(a[0]); if (x <= 0) throw rt(5); return Math.log(x); },
  sin: a => Math.sin(N(a[0])), cos: a => Math.cos(N(a[0])), tan: a => Math.tan(N(a[0])), atn: a => Math.atan(N(a[0])),
  rnd: function (a) { const x = has(a, 0) ? N(a[0]) : 1; if (x === 0 && this.env.lastRnd !== undefined) return this.env.lastRnd; return (this.env.lastRnd = this.env.rand()); },
  randomize: () => undefined,
  round: a => vbRound(N(a[0]), has(a, 1) ? bankers(N(a[1])) : 0),
  cint: a => coerce('integer', prim(a[0])), clng: a => coerce('long', prim(a[0])), cbyte: a => coerce('byte', prim(a[0])),
  cdbl: a => toNum(prim(a[0])), csng: a => toNum(prim(a[0])), ccur: a => toNum(prim(a[0])),
  cstr: a => toStr(prim(a[0])), cbool: a => toBool(prim(a[0])), cvar: a => prim(a[0]),
  val: a => vbVal(S(a[0])),
  str: a => { const x = N(a[0]); return (x >= 0 ? ' ' : '') + numStr(x); },
  format: a => { const v = prim(a[0]); const r = has(a, 1) ? fmtNum(typeof v === 'string' && NUMRE.test(v) ? parseFloat(v) : v, S(a[1])) : null; return r == null ? toStr(v) : r; },
  len: a => { const v = prim(a[0]); if (v instanceof VArr) throw rt(13); return toStr(v).length; },
  mid: a => { const s = S(a[0]), st = bankers(N(a[1])); if (st < 1) throw rt(5); if (has(a, 2)) { const n = bankers(N(a[2])); if (n < 0) throw rt(5); return s.substr(st - 1, n); } return s.substr(st - 1); },
  left: a => { const n = bankers(N(a[1])); if (n < 0) throw rt(5); return S(a[0]).slice(0, n); },
  right: a => { const s = S(a[0]), n = bankers(N(a[1])); if (n < 0) throw rt(5); return n === 0 ? '' : s.slice(Math.max(0, s.length - n)); },
  instr: a => {
    let st = 1, s1, s2;
    if (a.length >= 3 && typeof prim(a[0]) === 'number') { st = bankers(N(a[0])); s1 = S(a[1]); s2 = S(a[2]); } else { s1 = S(a[0]); s2 = S(a[1]); }
    if (st < 1) throw rt(5);
    if (st > s1.length) return s2 === '' && st === s1.length + 1 ? st : 0;
    if (s2 === '') return st;
    return s1.indexOf(s2, st - 1) + 1;
  },
  instrrev: a => S(a[0]).lastIndexOf(S(a[1])) + 1,
  split: a => { const s = S(a[0]); const d = has(a, 1) ? S(a[1]) : ' '; const parts = s === '' ? [] : d === '' ? [s] : s.split(d); const arr = new VArr([[0, parts.length - 1]], 'string'); arr.d = parts; return arr; },
  join: a => { const arr = arrArg(a[0]); return arr.d.map(toStr).join(has(a, 1) ? S(a[1]) : ' '); },
  trim: a => S(a[0]).replace(/^ +| +$/g, ''), ltrim: a => S(a[0]).replace(/^ +/, ''), rtrim: a => S(a[0]).replace(/ +$/, ''),
  ucase: a => S(a[0]).toUpperCase(), lcase: a => S(a[0]).toLowerCase(),
  replace: a => { const s = S(a[0]), f = S(a[1]); return f === '' ? s : s.split(f).join(S(a[2])); },
  space: a => ' '.repeat(Math.max(0, bankers(N(a[0])))),
  chr: a => String.fromCharCode(bankers(N(a[0]))),
  asc: a => { const s = S(a[0]); if (!s) throw rt(5); return s.charCodeAt(0); },
  strreverse: a => [...S(a[0])].reverse().join(''),
  ubound: a => { const arr = arrArg(a[0]); const d = has(a, 1) ? bankers(N(a[1])) : 1; if (d < 1 || d > arr.b.length) throw rt(9); return arr.b[d - 1][1]; },
  lbound: a => { const arr = arrArg(a[0]); const d = has(a, 1) ? bankers(N(a[1])) : 1; if (d < 1 || d > arr.b.length) throw rt(9); return arr.b[d - 1][0]; },
  array: function (a) { const b = this.mod.base; const arr = new VArr([[b, b + a.length - 1]], 'variant'); arr.d = a.map(x => isObj(x) || x === null ? x : prim(x)); return arr; },
  isarray: a => a[0] instanceof VArr || a[0] === UNINIT,
  isempty: a => { const v = isRange(a[0]) ? prim(a[0]) : a[0]; return v === EMPTY; },
  isnumeric: a => { const v = isRange(a[0]) ? prim(a[0]) : a[0]; if (typeof v === 'number' || typeof v === 'boolean' || v === EMPTY) return true; return typeof v === 'string' && NUMRE.test(v); },
  isobject: a => isObj(a[0]) || a[0] === null,
  isnull: () => false,
  typename: a => typeName(a[0]),
  now: () => new Date().toLocaleString('en-GB'), date: () => new Date().toLocaleDateString('en-GB'), time: () => new Date().toLocaleTimeString('en-GB'),
  timer: () => { const d = new Date(); return (d - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 1000; },
  eof: function (a) { const h = this.env.open.get(idx(a[0])); if (!h) throw rt(52); return h.mode !== 'input' ? true : h.pos >= h.lines.length; },
  freefile: function () { for (let i = 1; i < 256; i++) if (!this.env.open.has(i)) return i; throw rt(67); },
  rgb: a => { const c = x => Math.max(0, Math.min(255, bankers(N(x)))); return c(a[0]) + c(a[1]) * 256 + c(a[2]) * 65536; },
  iif: a => toBool(prim(a[0])) ? a[1] : a[2],
  doevents: () => 0
};
const REQ = { abs: 1, int: 1, fix: 1, sgn: 1, sqr: 1, exp: 1, log: 1, sin: 1, cos: 1, tan: 1, atn: 1, round: 1, cint: 1, clng: 1, cbyte: 1, cdbl: 1, csng: 1, ccur: 1, cstr: 1, cbool: 1, cvar: 1, val: 1, str: 1, format: 1, len: 1, mid: 2, left: 2, right: 2, instr: 2, instrrev: 2, split: 1, join: 1, trim: 1, ltrim: 1, rtrim: 1, ucase: 1, lcase: 1, replace: 3, space: 1, chr: 1, asc: 1, strreverse: 1, ubound: 1, lbound: 1, isarray: 1, isempty: 1, isnumeric: 1, isobject: 1, typename: 1, eof: 1, rgb: 3, iif: 3, msgbox: 1, inputbox: 1 };
const GCALL = new Set(['cells', 'range', 'worksheets', 'sheets', 'columns', 'rows']);
const GOBJ = new Set(['application', 'worksheetfunction', 'thisworkbook', 'activeworkbook', 'activesheet', 'worksheets', 'sheets', 'cells', 'rows', 'columns', 'debug']);
const BUILTINS = new Set([...Object.keys(BFN), ...Object.keys(CONSTS), ...GCALL, ...GOBJ, 'msgbox', 'inputbox']);
const APP = { __t: 'App' }, WF = { __t: 'WF' }, WB = { __t: 'WB' }, SHEETS = { __t: 'Sheets' }, DEBUGO = { __t: 'Debug' };
const WF_NAMES = new Set(['average', 'sum', 'max', 'min', 'count', 'counta', 'median', 'stdev_s', 'stdev', 'stdev_p', 'stdevp', 'var_s', 'var', 'var_p', 'varp', 'norminv', 'norm_inv', 'norm_s_inv', 'normsinv', 'normdist', 'norm_dist', 'norm_s_dist', 'normsdist', 'randbetween', 'round', 'roundup', 'rounddown', 'correl', 'covariance_s', 'covariance_p', 'covar', 'sumproduct', 'percentile_inc', 'percentile', 'transpose', 'mmult', 'skew', 'kurt', 'large', 'small', 'product', 'power', 'ln']);

/* ---------- static check ---------- */
function walk(stmts, fn) { for (const s of stmts) { fn(s); if (s.body) walk(s.body, fn); if (s.branches) for (const b of s.branches) walk(b.body, fn); if (s.elseBody) walk(s.elseBody, fn); } }
function check(mod) {
  const gl = new Map();
  for (const g of mod.globals) for (const v of (g.vars || g.items)) { if (gl.has(v.l) || mod.procs.has(v.l)) throw ce('Duplicate declaration in current scope', g.line); gl.set(v.l, { isConst: g.k === 'const', fixed: !!v.bounds }); }
  for (const pr of mod.list) checkProc(mod, gl, pr);
}
function checkProc(mod, gl, pr) {
  const dec = new Map(), assigned = new Set(), ex = mod.explicit;
  for (const p of pr.params) dec.set(p.l, {});
  if (pr.kind === 'function') dec.set(pr.l, {});
  walk(pr.body, s => {
    if (s.k === 'dim') for (const v of s.vars) { if (dec.has(v.l)) throw ce('Duplicate declaration in current scope', s.line); dec.set(v.l, { fixed: !!v.bounds }); }
    if (s.k === 'const') for (const v of s.items) { if (dec.has(v.l)) throw ce('Duplicate declaration in current scope', s.line); dec.set(v.l, { isConst: true }); }
    if (s.k === 'assign' && s.target.k === 'id') assigned.add(s.target.l);
    if (s.k === 'for' || s.k === 'foreach') assigned.add(s.v.l);
    if (s.k === 'lineinput' && s.target.k === 'id') assigned.add(s.target.l);
    if (s.k === 'redim') for (const it of s.items) assigned.add(it.l);
  });
  const isConstName = l => dec.has(l) ? !!dec.get(l).isConst : !!(gl.get(l) && gl.get(l).isConst);
  const constExpr = e => e.k === 'lit' ? typeof e.v === 'number' : (e.k === 'neg' || e.k === 'paren') ? constExpr(e.e) : e.k === 'bin' ? constExpr(e.a) && constExpr(e.b) : e.k === 'id' ? isConstName(e.l) : false;
  const known = l => dec.has(l) || gl.has(l) || mod.procs.has(l) || BUILTINS.has(l);
  const visit = (e, line, callee) => {
    if (!e) return;
    switch (e.k) {
      case 'id':
        if (callee) { if (!known(e.l) && !(assigned.has(e.l) && !ex)) throw ce('Sub or Function not defined', line); }
        else if (ex && !known(e.l)) throw ce('Variable not defined', line);
        return;
      case 'member': visit(e.obj, line, false); return;
      case 'call': visit(e.fn, line, true); for (const a of e.args) visit(a.k === 'named' ? a.e : a, line, false); return;
      case 'bin': visit(e.a, line); visit(e.b, line); return;
      case 'neg': case 'not': case 'paren': visit(e.e, line); return;
    }
  };
  const target = (t, line) => { if (t.k === 'id') { if (ex && !known(t.l)) throw ce('Variable not defined', line); } else visit(t, line); };
  const vs = stmts => {
    for (const s of stmts) {
      const L = s.line;
      switch (s.k) {
        case 'dim': for (const v of s.vars) if (v.bounds) for (const [a, b] of v.bounds) if ((a && !constExpr(a)) || !constExpr(b)) throw ce('Constant expression required', L); break;
        case 'const': for (const i of s.items) visit(i.expr, L); break;
        case 'assign': target(s.target, L); visit(s.expr, L); break;
        case 'call': visit(s.callee, L, true); for (const a of s.args) visit(a.k === 'named' ? a.e : a, L); break;
        case 'if': for (const b of s.branches) { visit(b.cond, b.line || L); vs(b.body); } if (s.elseBody) vs(s.elseBody); break;
        case 'for': target(s.v, L); visit(s.from, L); visit(s.to, L); visit(s.step, L); vs(s.body); break;
        case 'foreach': target(s.v, L); visit(s.coll, L); vs(s.body); break;
        case 'do': if (s.pre) visit(s.pre.e, L); if (s.post) visit(s.post.e, s.loopLine); vs(s.body); break;
        case 'with': visit(s.e, L); vs(s.body); break;
        case 'redim': for (const it of s.items) { target({ k: 'id', l: it.l }, L); if (dec.has(it.l) && dec.get(it.l).fixed) throw ce('Array already dimensioned', L); for (const [a, b] of it.bounds) { visit(a, L); visit(b, L); } } break;
        case 'open': visit(s.path, L); visit(s.num, L); break;
        case 'lineinput': visit(s.num, L); target(s.target, L); break;
        case 'close': for (const n of s.nums) visit(n, L); break;
        case 'print': if (s.num) visit(s.num, L); for (const i of s.items) visit(i.e, L); break;
      }
    }
  };
  vs(pr.body);
}

function compile(src) { const p = new Parser(tokenize(src)); const mod = p.module(); check(mod); return mod; }

/* ---------- runtime ---------- */
function slot(name, type) { return { name, type: type || 'variant', value: defVal(type || 'variant'), arr: false, fixed: false, isConst: false, isRet: false }; }
function sync(gen) { let r; while (!(r = gen.next()).done); return r.value; }
function* multiIndex(b) {
  if (b.some(([l, h]) => h < l)) return;
  const ix = b.map(x => x[0]);
  for (;;) {
    yield ix.slice();
    let d = b.length - 1;
    while (d >= 0) { ix[d]++; if (ix[d] <= b[d][1]) break; ix[d] = b[d][0]; d--; }
    if (d < 0) return;
  }
}

class Runtime {
  constructor(mod, env) {
    this.mod = mod; this.env = env; this.glob = new Map(); this.depth = 0;
    for (const g of mod.globals) {
      if (g.k === 'dim') for (const v of g.vars) this.glob.set(v.l, this.makeVar(v, null));
      else for (const c of g.items) { const s = slot(c.name, c.type); this.assign(s, sync(this.eval(c.expr, null)), false); s.isConst = true; this.glob.set(c.l, s); }
    }
  }
  lookup(l, sc) { if (sc) { const s = sc.vars.get(l); if (s) return s; } return this.glob.get(l); }
  makeVar(v, sc) {
    const s = slot(v.name, v.type);
    if (v.bounds) {
      const b = v.bounds.map(([lo, hi]) => [lo ? idx(sync(this.eval(lo, sc))) : this.mod.base, idx(sync(this.eval(hi, sc)))]);
      s.arr = true; s.fixed = true; s.value = new VArr(b, v.type);
    } else if (v.dynamic) { s.arr = true; s.value = UNINIT; }
    return s;
  }
  hoist(stmts, sc) {
    walk(stmts, s => {
      if (s.k === 'dim') for (const v of s.vars) { if (!sc.vars.has(v.l)) sc.vars.set(v.l, this.makeVar(v, sc)); }
      if (s.k === 'const') for (const c of s.items) { const sl = slot(c.name, c.type); this.assign(sl, sync(this.eval(c.expr, sc)), false); sl.isConst = true; sc.vars.set(c.l, sl); }
    });
  }
  *runSub(name) {
    const pr = this.mod.procs.get(name.toLowerCase());
    if (!pr || pr.kind !== 'sub') throw rt(0, 'Macro "' + name + '" not found');
    if (pr.params.some(p => !p.optional)) throw ce('Argument not optional', pr.line);
    return yield* this.callProc(pr, [], null, pr.line);
  }
  *runFunction(name, vals) {
    const pr = this.mod.procs.get(name.toLowerCase());
    if (!pr || pr.kind !== 'function') throw rt(0, 'Function "' + name + '" not found');
    return yield* this.callProc(pr, vals.map(v => ({ k: 'lit', v })), null, pr.line);
  }
  *callProc(pr, args, sc, line) {
    if (this.depth > 250) throw rt(28);
    const vars = new Map(), scope = { vars, proc: pr, resume: false, withs: [] };
    const pos = [], named = new Map();
    for (const a of args) { if (a.k === 'named') named.set(a.l, a.e); else pos.push(a); }
    if (pos.length > pr.params.length) throw ce('Wrong number of arguments or invalid property assignment', line);
    for (const k of named.keys()) if (!pr.params.some(p => p.l === k)) throw ce('Named argument not found', line);
    for (let i = 0; i < pr.params.length; i++) {
      const p = pr.params[i];
      const a = i < pos.length ? pos[i] : named.get(p.l);
      if (!a || a.k === 'missing') {
        if (!p.optional) throw ce('Argument not optional', line);
        const s = slot(p.name, p.type);
        if (p.def) this.assign(s, yield* this.eval(p.def, sc), false);
        vars.set(p.l, s); continue;
      }
      if (!p.byval && a.k === 'id') {
        let s = this.lookup(a.l, sc);
        if (!s && !this.mod.procs.has(a.l) && !BUILTINS.has(a.l)) { s = slot(a.name, 'variant'); (sc ? sc.vars : this.glob).set(a.l, s); }
        if (s && !s.isConst && !s.isRet) {
          if (p.isArray) { if (!(s.value instanceof VArr) && s.value !== UNINIT) throw ce('Type mismatch: array or user-defined type expected', line); }
          else if (p.type !== 'variant' && s.type !== p.type) throw ce('ByRef argument type mismatch', line);
          vars.set(p.l, s); continue;
        }
      }
      const v = yield* this.eval(a, sc);
      const s = slot(p.name, p.type);
      if (p.isArray) { if (!(v instanceof VArr)) throw ce('Type mismatch: array or user-defined type expected', line); s.arr = true; s.value = v; }
      else this.assign(s, v, (isObj(v) || v === null) && (p.type === 'variant' || OBJ_TYPES.has(p.type)));
      vars.set(p.l, s);
    }
    let ret = null;
    if (pr.kind === 'function') { ret = slot(pr.name, pr.ret); ret.isRet = true; vars.set(pr.l, ret); }
    this.hoist(pr.body, scope);
    this.depth++;
    try {
      yield { t: 'stmt', line: pr.line, scope };
      yield* this.block(pr.body, scope);
      yield { t: 'stmt', line: pr.endLine, scope, end: true };
    } finally { this.depth--; }
    return ret ? ret.value : undefined;
  }
  *block(stmts, sc) {
    for (const s of stmts) {
      let sig;
      if (sc.resume) {
        try { sig = yield* this.stmt(s, sc); }
        catch (e) { if (e instanceof VBAError && e.kind === 'runtime') { this.env.lastErr = e; continue; } throw e; }
      } else sig = yield* this.stmt(s, sc);
      if (sig) return sig;
    }
  }
  truth(v) { return toBool(prim(v)); }
  *stmt(s, sc) {
    if (!s.inline && s.k !== 'dim' && s.k !== 'const') yield { t: 'stmt', line: s.line, scope: sc };
    try {
      switch (s.k) {
        case 'dim': case 'const': return;
        case 'assign': { const v = yield* this.eval(s.expr, sc); yield* this.assignTo(s.target, v, s.set, sc); return; }
        case 'call': yield* this.callStmt(s, sc); return;
        case 'if':
          for (const b of s.branches) if (this.truth(yield* this.eval(b.cond, sc))) return yield* this.block(b.body, sc);
          if (s.elseBody) return yield* this.block(s.elseBody, sc);
          return;
        case 'for': return yield* this.forStmt(s, sc);
        case 'foreach': return yield* this.forEach(s, sc);
        case 'do': return yield* this.doStmt(s, sc);
        case 'exit': return s.w === 'for' ? 'xfor' : s.w === 'do' ? 'xdo' : 'xproc';
        case 'redim': yield* this.redim(s, sc); return;
        case 'with': {
          const o = yield* this.eval(s.e, sc);
          if (o === null) throw rt(91);
          if (!isObj(o)) throw rt(424);
          sc.withs.push(o);
          try { return yield* this.block(s.body, sc); } finally { sc.withs.pop(); }
        }
        case 'print': {
          let out = '';
          for (const it of s.items) {
            if (it.e) { const v = prim(yield* this.eval(it.e, sc)); if (v instanceof VArr) throw rt(13); out += typeof v === 'number' ? (v >= 0 ? ' ' : '') + numStr(v) + ' ' : toStr(v); }
            if (it.sep === ',') out += ' '.repeat(14 - (out.length % 14));
          }
          if (s.num) {
            const h = this.env.open.get(idx(yield* this.eval(s.num, sc)));
            if (!h) throw rt(52);
            if (h.mode === 'input') throw rt(54);
            h.f.text += out + (s.noNl ? '' : '\n');
          } else this.env.print(out, s.noNl);
          return;
        }
        case 'open': {
          const path = toStr(prim(yield* this.eval(s.path, sc))), n = idx(yield* this.eval(s.num, sc));
          if (n < 1 || n > 511) throw rt(52);
          if (this.env.open.has(n)) throw rt(55);
          const key = path.toLowerCase();
          let f = this.env.files.get(key);
          if (s.mode === 'input') {
            if (!f) throw rt(53);
            const txt = f.text.replace(/\r\n?/g, '\n');
            const lines = txt === '' ? [] : (txt.endsWith('\n') ? txt.slice(0, -1) : txt).split('\n');
            this.env.open.set(n, { mode: 'input', f, lines, pos: 0, path: f.path });
          } else {
            if (!f) { f = { path, text: '' }; this.env.files.set(key, f); }
            if (s.mode === 'output') f.text = '';
            this.env.open.set(n, { mode: s.mode, f, path: f.path });
          }
          return;
        }
        case 'lineinput': {
          const h = this.env.open.get(idx(yield* this.eval(s.num, sc)));
          if (!h) throw rt(52);
          if (h.mode !== 'input') throw rt(54);
          if (h.pos >= h.lines.length) throw rt(62);
          const line = h.lines[h.pos++];
          yield* this.assignTo(s.target, line, false, sc);
          return;
        }
        case 'close':
          if (!s.nums.length) this.env.open.clear();
          else for (const n of s.nums) this.env.open.delete(idx(yield* this.eval(n, sc)));
          return;
        case 'onerr': sc.resume = s.mode === 'resume'; return;
        case 'end': throw END;
      }
    } catch (e) { if (e instanceof VBAError && e.line == null) e.line = s.line; throw e; }
  }
  *forStmt(s, sc) {
    const sl = this.loopSlot(s.v, sc);
    const from = toNum(prim(yield* this.eval(s.from, sc)));
    const to = toNum(prim(yield* this.eval(s.to, sc)));
    const step = s.step ? toNum(prim(yield* this.eval(s.step, sc))) : 1;
    this.assign(sl, from, false);
    for (;;) {
      const i = toNum(sl.value);
      if (step >= 0 ? i > to : i < to) return;
      const sig = yield* this.block(s.body, sc);
      if (sig === 'xfor') return;
      if (sig) return sig;
      yield { t: 'stmt', line: s.nextLine, scope: sc };
      this.assign(sl, toNum(sl.value) + step, false);
    }
  }
  *forEach(s, sc) {
    const coll = yield* this.eval(s.coll, sc);
    const sl = this.loopSlot(s.v, sc);
    let items;
    if (coll instanceof VArr) {
      if (sl.type !== 'variant') throw ce('For Each control variable on arrays must be Variant', s.line);
      items = [];
      const dims = coll.b.length;
      if (dims === 1) items = coll.d.slice();
      else { const order = [...multiIndex(coll.b)].sort((x, y) => { for (let d = dims - 1; d >= 0; d--) if (x[d] !== y[d]) return x[d] - y[d]; return 0; }); items = order.map(ix => coll.get(ix)); }
    } else if (isRange(coll)) {
      items = [];
      const area = (coll.r2 - coll.r1 + 1) * (coll.c2 - coll.c1 + 1);
      if (area > 200000) throw rt(7);
      for (let r = coll.r1; r <= coll.r2; r++) for (let c = coll.c1; c <= coll.c2; c++) items.push({ __t: 'Range', sh: coll.sh, r1: r, c1: c, r2: r, c2: c });
    } else if (isObj(coll) && coll.__t === 'Sheets') items = this.env.sheets.map(sh => this.sheetObj(sh));
    else if (coll === UNINIT) throw rt(92, 'For loop not initialized');
    else throw rt(coll === null ? 91 : 424);
    for (const it of items) {
      this.assign(sl, it, isObj(it) || it === null);
      const sig = yield* this.block(s.body, sc);
      if (sig === 'xfor') return;
      if (sig) return sig;
      yield { t: 'stmt', line: s.nextLine, scope: sc };
    }
  }
  *doStmt(s, sc) {
    let first = true;
    for (;;) {
      if (!first) yield { t: 'stmt', line: s.pre ? s.line : s.loopLine, scope: sc };
      first = false;
      if (s.pre) { const c = this.truth(yield* this.eval(s.pre.e, sc)); if (s.pre.w === 'while' ? !c : c) return; }
      const sig = yield* this.block(s.body, sc);
      if (sig === 'xdo') return;
      if (sig) return sig;
      if (s.pre) yield { t: 'stmt', line: s.loopLine, scope: sc };
      if (s.post) { if (!s.pre) yield { t: 'stmt', line: s.loopLine, scope: sc }; const c = this.truth(yield* this.eval(s.post.e, sc)); if (s.post.w === 'while' ? !c : c) return; first = true; }
    }
  }
  loopSlot(v, sc) {
    let sl = this.lookup(v.l, sc);
    if (!sl) { sl = slot(v.name, 'variant'); sc.vars.set(v.l, sl); }
    if (sl.isConst) throw ce('Assignment to constant not permitted');
    return sl;
  }
  *redim(s, sc) {
    for (const it of s.items) {
      let sl = this.lookup(it.l, sc);
      const b = [];
      for (const [lo, hi] of it.bounds) b.push([lo ? idx(yield* this.eval(lo, sc)) : this.mod.base, idx(yield* this.eval(hi, sc))]);
      if (!sl) { sl = slot(it.name, it.type || 'variant'); sl.arr = true; sl.value = UNINIT; sc.vars.set(it.l, sl); }
      if (sl.fixed) throw ce('Array already dimensioned', s.line);
      if (!sl.arr && sl.type !== 'variant') throw ce('Expected array', s.line);
      const old = sl.value;
      const na = new VArr(b, sl.arr ? sl.type : (it.type || 'variant'));
      if (s.preserve && old instanceof VArr) {
        if (old.b.length !== b.length) throw rt(9);
        for (let d = 0; d < b.length - 1; d++) if (old.b[d][0] !== b[d][0] || old.b[d][1] !== b[d][1]) throw rt(9);
        const ov = b.map((x, d) => [Math.max(x[0], old.b[d][0]), Math.min(x[1], old.b[d][1])]);
        for (const ix of multiIndex(ov)) na.set(ix, old.get(ix));
      }
      sl.value = na;
    }
  }
  assign(s, v, isSet) {
    if (s.isConst) throw ce('Assignment to constant not permitted');
    if (isSet) {
      if (s.arr) throw ce("Can't assign to array");
      if (s.type !== 'variant' && !OBJ_TYPES.has(s.type)) throw ce('Object required');
      if (!(v === null || isObj(v))) throw rt(424);
      if (v && s.type !== 'variant' && s.type !== 'object') {
        const want = { worksheet: 'Sheet', range: 'Range', workbook: 'WB', application: 'App', worksheetfunction: 'WF', sheets: 'Sheets', font: 'Font', interior: 'Interior', borders: 'Borders' }[s.type];
        if (want && v.__t !== want && !(want === 'Range' && v.__t === 'RC')) throw rt(13);
      }
      s.value = v && v.__t === 'RC' ? v.rg : v; return;
    }
    if (OBJ_TYPES.has(s.type)) throw rt(s.value === null ? 91 : 438);
    if (isRange(v)) v = rangeVal(v);
    else if (isObj(v)) throw rt(438);
    if (v instanceof VArr) {
      if (s.arr) { if (s.fixed) throw ce("Can't assign to array"); if (s.type !== 'variant' && v.type !== s.type) throw rt(13); s.value = v.clone(); return; }
      if (s.type !== 'variant') throw rt(13);
      s.value = v.clone(); return;
    }
    if (v === UNINIT) { if (s.type === 'variant' || s.arr) { s.value = UNINIT; return; } throw rt(13); }
    if (s.arr) throw ce("Can't assign to array");
    if (v === MISSING) throw ce('Argument not optional');
    s.value = coerce(s.type, v === undefined ? EMPTY : v);
  }
  *assignTo(t, v, isSet, sc) {
    if (t.k === 'id') {
      let s = this.lookup(t.l, sc);
      if (!s) {
        if (this.mod.procs.has(t.l)) throw ce('Function call on left-hand side of assignment must return Variant or Object');
        if (BUILTINS.has(t.l)) throw ce('Expected: variable');
        s = slot(t.name, 'variant'); (sc ? sc.vars : this.glob).set(t.l, s);
      }
      this.assign(s, v, isSet); return;
    }
    if (t.k === 'call' && t.fn.k === 'id') {
      const s = this.lookup(t.fn.l, sc);
      if (s && (s.value instanceof VArr || s.value === UNINIT || s.arr)) {
        const arr = s.value;
        if (!(arr instanceof VArr)) throw rt(9);
        const ix = [];
        for (const a of t.args) ix.push(idx(yield* this.eval(a, sc)));
        if (isSet) { if (!(v === null || isObj(v))) throw rt(424); arr.set(ix, v); return; }
        let w = isRange(v) ? rangeVal(v) : v;
        if (isObj(w)) throw rt(438);
        if (w instanceof VArr) { if (arr.type !== 'variant') throw rt(13); w = w.clone(); }
        else w = coerce(arr.type, w);
        arr.set(ix, w); return;
      }
    }
    if (t.k === 'call') {
      const o = yield* this.eval(t, sc);
      if (isRange(o)) { if (isSet) throw ce('Invalid use of property'); this.setRangeValue(o, v); return; }
      throw ce('Expected: variable or procedure, not ' + (typeof o));
    }
    if (t.k === 'member') {
      const o = yield* this.objOf(t.obj, sc);
      this.setMember(o, t.l, v, isSet); return;
    }
    throw ce('Invalid assignment');
  }
  *objOf(node, sc) {
    if (node.k === 'with') { if (!sc || !sc.withs.length) throw ce('Invalid or unqualified reference'); return sc.withs[sc.withs.length - 1]; }
    return yield* this.eval(node, sc);
  }
  *eval(e, sc) {
    switch (e.k) {
      case 'lit': return e.v;
      case 'paren': return yield* this.eval(e.e, sc);
      case 'id': return yield* this.evalId(e, sc);
      case 'member': { const o = yield* this.objOf(e.obj, sc); return yield* this.getMember(o, e.l, null, e, sc); }
      case 'call': return yield* this.evalCall(e, sc);
      case 'neg': { const v = prim(yield* this.eval(e.e, sc)); return v === EMPTY ? 0 : chk(-toNum(v)); }
      case 'not': { const v = prim(yield* this.eval(e.e, sc)); if (typeof v === 'boolean') return !v; return ~(bankers(toNum(v)) | 0); }
      case 'bin': { const a = yield* this.eval(e.a, sc); const b = yield* this.eval(e.b, sc); return binop(e.op, a, b); }
      case 'missing': return MISSING;
      case 'named': return yield* this.eval(e.e, sc);
    }
    throw rt(5);
  }
  *evalId(e, sc) {
    const s = this.lookup(e.l, sc);
    if (s) return s.value;
    const pr = this.mod.procs.get(e.l);
    if (pr) { if (pr.kind === 'sub') throw ce('Expected Function or variable', e.line); return yield* this.callProc(pr, [], sc, e.line); }
    if (e.l in CONSTS) return CONSTS[e.l];
    if (GOBJ.has(e.l)) return this.gobj(e.l);
    if (BFN[e.l] || e.l === 'msgbox' || e.l === 'inputbox') return yield* this.builtin(e.l, [], sc, e);
    const ns = slot(e.name, 'variant'); (sc ? sc.vars : this.glob).set(e.l, ns);
    return EMPTY;
  }
  *evalArgs(args, sc) {
    const out = [];
    for (const a of args) {
      if (a.k === 'missing') out.push(MISSING);
      else if (a.k === 'named') out.push({ __named: a.l, v: yield* this.eval(a.e, sc) });
      else out.push(yield* this.eval(a, sc));
    }
    return out;
  }
  *evalCall(e, sc) {
    const f = e.fn;
    if (f.k === 'id') {
      const s = this.lookup(f.l, sc);
      if (s && !(s.isRet && !(s.value instanceof VArr))) {
        const v = s.value;
        if (v instanceof VArr) { const ix = []; for (const a of e.args) ix.push(idx(yield* this.eval(a, sc))); return v.get(ix); }
        if (v === UNINIT) throw rt(9);
        if (isRange(v)) return this.relCells(v, yield* this.evalArgs(e.args, sc));
        if (s.arr) throw rt(9);
        throw rt(13);
      }
      const pr = this.mod.procs.get(f.l);
      if (pr) { if (pr.kind === 'sub') throw ce('Expected Function or variable', e.line); return yield* this.callProc(pr, e.args, sc, e.line); }
      if (BFN[f.l] || GCALL.has(f.l) || f.l === 'msgbox' || f.l === 'inputbox') return yield* this.builtin(f.l, e.args, sc, f);
      if (GOBJ.has(f.l)) throw rt(438);
      throw ce('Sub or Function not defined', e.line);
    }
    if (f.k === 'member') {
      const o = yield* this.objOf(f.obj, sc);
      const args = yield* this.evalArgs(e.args, sc);
      return yield* this.getMember(o, f.l, args, f, sc);
    }
    const v = yield* this.eval(f, sc);
    const args = yield* this.evalArgs(e.args, sc);
    if (v instanceof VArr) return v.get(args.map(idx));
    if (isRange(v)) return this.relCells(v, args);
    throw rt(13);
  }
  *callStmt(s, sc) {
    const c = s.callee;
    if (c.k === 'id') {
      const pr = this.mod.procs.get(c.l);
      if (pr) { yield* this.callProc(pr, s.args, sc, s.line); return; }
      if (this.lookup(c.l, sc)) throw ce('Expected procedure, not variable', s.line);
      if (BFN[c.l] || GCALL.has(c.l) || c.l === 'msgbox' || c.l === 'inputbox') { yield* this.builtin(c.l, s.args, sc, c); return; }
      if (GOBJ.has(c.l)) throw ce('Invalid use of object', s.line);
      throw ce('Sub or Function not defined', s.line);
    }
    const o = yield* this.objOf(c.obj, sc);
    const args = yield* this.evalArgs(s.args, sc);
    yield* this.getMember(o, c.l, args, c, sc);
  }
  *builtin(l, argNodes, sc, node) {
    const a = yield* this.evalArgs(argNodes, sc);
    if (REQ[l] && a.filter(x => x !== MISSING).length < REQ[l]) throw ce('Argument not optional', node.line);
    if (l === 'msgbox') {
      const text = toStr(prim(a[0]));
      const title = has(a, 2) ? toStr(prim(a[2])) : 'Microsoft Excel';
      const buttons = has(a, 1) ? toNum(prim(a[1])) : 0;
      const r = yield { t: 'msgbox', text, title, buttons };
      return r == null ? 1 : r;
    }
    if (l === 'inputbox') {
      const r = yield { t: 'input', prompt: toStr(prim(a[0])), title: has(a, 1) ? toStr(prim(a[1])) : 'Microsoft Excel', def: has(a, 2) ? toStr(prim(a[2])) : '' };
      return r == null ? '' : String(r);
    }
    if (GCALL.has(l)) return this.globalCall(l, a);
    return BFN[l].call(this, a.map(x => x && x.__named ? x.v : x), node);
  }
  gobj(l) {
    const sh = this.activeSh();
    switch (l) {
      case 'application': return APP;
      case 'worksheetfunction': return WF;
      case 'thisworkbook': case 'activeworkbook': return WB;
      case 'activesheet': return this.sheetObj(sh);
      case 'worksheets': case 'sheets': return SHEETS;
      case 'cells': return this.mkRange(sh, 1, 1, MAXR, MAXC);
      case 'rows': return { __t: 'RC', rg: this.mkRange(sh, 1, 1, MAXR, MAXC), dir: 'r' };
      case 'columns': return { __t: 'RC', rg: this.mkRange(sh, 1, 1, MAXR, MAXC), dir: 'c' };
      case 'debug': return DEBUGO;
    }
  }
  globalCall(l, a) {
    const sh = this.activeSh();
    switch (l) {
      case 'cells': return this.cellsOf(sh, a);
      case 'range': return this.rangeOf(sh, a);
      case 'worksheets': case 'sheets': return a.length ? this.sheetObj(this.findSheet(a[0])) : SHEETS;
      case 'columns': return a.length ? this.colRange(sh, a[0]) : this.gobj('columns');
      case 'rows': return a.length ? this.rowRange(sh, a[0]) : this.gobj('rows');
    }
  }
  activeSh() { return this.env.sheets[this.env.active] || this.env.sheets[0]; }
  sheetObj(sh) { return sh.obj || (sh.obj = { __t: 'Sheet', sh }); }
  findSheet(key) {
    const k = prim(key);
    if (typeof k === 'number') { const sh = this.env.sheets[bankers(k) - 1]; if (!sh) throw rt(9); return sh; }
    const name = toStr(k).toLowerCase();
    const sh = this.env.sheets.find(s => s.name.toLowerCase() === name);
    if (!sh) throw rt(9);
    return sh;
  }
  mkRange(sh, r1, c1, r2, c2) {
    if (r1 > r2) [r1, r2] = [r2, r1];
    if (c1 > c2) [c1, c2] = [c2, c1];
    if (r1 < 1 || c1 < 1 || r2 > MAXR || c2 > MAXC) throw rt(1004);
    return { __t: 'Range', sh, r1, c1, r2, c2 };
  }
  cellsOf(sh, a) {
    const p = a.filter(x => x !== MISSING);
    if (!p.length) return this.mkRange(sh, 1, 1, MAXR, MAXC);
    if (p.length === 1) { const i = idx(p[0]); if (i < 1) throw rt(1004); const r = Math.floor((i - 1) / MAXC) + 1, c = (i - 1) % MAXC + 1; return this.mkRange(sh, r, c, r, c); }
    const r = idx(p[0]);
    const cv = prim(p[1]);
    const c = typeof cv === 'string' && !NUMRE.test(cv) ? colNum(cv) : bankers(toNum(cv));
    if (r < 1 || r > MAXR || c < 1 || c > MAXC) throw rt(1004);
    return { __t: 'Range', sh, r1: r, c1: c, r2: r, c2: c };
  }
  rangeOf(sh, a) {
    if (!a.length || a[0] === MISSING) throw ce('Argument not optional');
    if (has(a, 1)) {
      const rx = isRange(a[0]) ? a[0] : this.rangeOf(sh, [a[0]]), ry = isRange(a[1]) ? a[1] : this.rangeOf(sh, [a[1]]);
      if (rx.sh !== sh || ry.sh !== sh) throw rt(1004);
      return this.mkRange(sh, Math.min(rx.r1, ry.r1), Math.min(rx.c1, ry.c1), Math.max(rx.r2, ry.r2), Math.max(rx.c2, ry.c2));
    }
    if (isRange(a[0])) { if (a[0].sh !== sh) throw rt(1004); return a[0]; }
    const r = parseA1(toStr(prim(a[0])));
    return this.mkRange(sh, r.r1, r.c1, r.r2, r.c2);
  }
  colRange(sh, x) {
    const v = prim(x);
    if (typeof v === 'string' && !NUMRE.test(v)) { const m = /^\s*([A-Za-z]{1,3})\s*(?::\s*([A-Za-z]{1,3}))?\s*$/.exec(v); if (!m) throw rt(13); const a = colNum(m[1]), b = m[2] ? colNum(m[2]) : a; return this.mkRange(sh, 1, a, MAXR, b); }
    const c = idx(v); if (c < 1 || c > MAXC) throw rt(1004); return this.mkRange(sh, 1, c, MAXR, c);
  }
  rowRange(sh, x) {
    const v = prim(x);
    if (typeof v === 'string' && !NUMRE.test(v)) { const r = parseA1(v); return this.mkRange(sh, r.r1, 1, r.r2, MAXC); }
    const r = idx(v); if (r < 1 || r > MAXR) throw rt(1004); return this.mkRange(sh, r, 1, r, MAXC);
  }
  relCells(rg, a) {
    const p = a.filter(x => x !== MISSING);
    if (!p.length) return rg;
    const nc = rg.c2 - rg.c1 + 1;
    if (p.length === 1) { const i = idx(p[0]); if (i < 1) throw rt(1004); const r = rg.r1 + Math.floor((i - 1) / nc), c = rg.c1 + (i - 1) % nc; return this.mkRange(rg.sh, r, c, r, c); }
    const i = idx(p[0]); const cv = prim(p[1]);
    const j = typeof cv === 'string' && !NUMRE.test(cv) ? colNum(cv) : bankers(toNum(cv));
    const r = rg.r1 + i - 1, c = rg.c1 + j - 1;
    if (r < 1 || c < 1) throw rt(1004);
    return this.mkRange(rg.sh, r, c, r, c);
  }
  setRangeValue(rg, v) {
    if (isRange(v)) v = rangeVal(v);
    else if (isObj(v)) throw rt(438);
    const nr = rg.r2 - rg.r1 + 1, nc = rg.c2 - rg.c1 + 1;
    if (nr * nc > 500000) throw rt(7);
    if (v instanceof VArr) {
      if (v.b.length > 2) throw rt(13);
      const NA = { __err: '#N/A' };
      for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
        let x;
        if (v.b.length === 2) { const [a, b] = v.dims(); x = i < a && j < b ? v.get([v.b[0][0] + i, v.b[1][0] + j]) : NA; }
        else { const n = v.dims()[0]; x = j < n ? v.get([v.b[0][0] + j]) : NA; }
        if (isObj(x)) x = prim(x);
        if (x instanceof VArr) x = NA;
        cellSet(rg.sh, rg.r1 + i, rg.c1 + j, x === null ? EMPTY : x);
      }
      return;
    }
    if (v === UNINIT) throw rt(9);
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) cellSet(rg.sh, rg.r1 + i, rg.c1 + j, v);
  }
  fmtSet(rg, key, val) {
    const area = (rg.r2 - rg.r1 + 1) * (rg.c2 - rg.c1 + 1);
    if (area > 20000) return;
    for (let r = rg.r1; r <= rg.r2; r++) for (let c = rg.c1; c <= rg.c2; c++) {
      const k = K(r, c); const f = rg.sh.fmt.get(k) || {};
      if (val === undefined) delete f[key]; else f[key] = val;
      rg.sh.fmt.set(k, f);
    }
  }
  fmtGet(rg, key) { const f = rg.sh.fmt.get(K(rg.r1, rg.c1)); return f ? f[key] : undefined; }
  *getMember(o, l, a, node, sc) {
    if (o === null) throw rt(91);
    if (!isObj(o)) throw rt(424);
    switch (o.__t) {
      case 'App': return yield* this.appMember(l, a, node);
      case 'WF': if (WF_NAMES.has(l)) return this.wf(l, a || [], node.name); break;
      case 'WB':
        switch (l) {
          case 'worksheets': case 'sheets': return a && a.length ? this.sheetObj(this.findSheet(a[0])) : SHEETS;
          case 'name': return 'VBA-Trainer.xlsm';
          case 'path': return 'C:\\Kurs';
          case 'save': case 'activate': return true;
          case 'activesheet': return this.sheetObj(this.activeSh());
        }
        break;
      case 'Sheets':
        switch (l) {
          case 'count': return this.env.sheets.length;
          case 'add': return this.addSheet(a || []);
          case 'item': return this.sheetObj(this.findSheet(a[0]));
        }
        break;
      case 'Sheet': return yield* this.sheetMember(o.sh, l, a);
      case 'Range': return this.rangeMember(o, l, a);
      case 'RC':
        if (l === 'count') return o.dir === 'r' ? o.rg.r2 - o.rg.r1 + 1 : o.rg.c2 - o.rg.c1 + 1;
        if (l === 'autofit' || l === 'select') return true;
        if (l === 'item' && a && a.length) return o.dir === 'r' ? this.rangeMember(o.rg, 'rows', a) : this.rangeMember(o.rg, 'columns', a);
        return this.rangeMember(o.rg, l, a);
      case 'Font': case 'Interior': case 'Borders': {
        const map = { Font: { bold: 'b', italic: 'i', size: 'sz', color: 'fc', name: 'fn' }, Interior: { color: 'bg', colorindex: 'bg', pattern: 'pt' }, Borders: { weight: 'bw', linestyle: 'bs', color: 'bcol' } }[o.__t];
        if (map[l]) { const v = this.fmtGet(o.rg, map[l]); return v === undefined ? (l === 'bold' || l === 'italic' ? false : l === 'size' ? 11 : l === 'color' && o.__t === 'Interior' ? 16777215 : 0) : v; }
        break;
      }
    }
    throw rt(438);
  }
  *appMember(l, a, node) {
    switch (l) {
      case 'worksheetfunction': return WF;
      case 'cells': case 'range': case 'worksheets': case 'sheets': case 'columns': case 'rows':
        return a ? this.globalCall(l, a) : this.gobj(l);
      case 'activesheet': return this.sheetObj(this.activeSh());
      case 'thisworkbook': case 'activeworkbook': return WB;
      case 'displayalerts': case 'screenupdating': case 'enableevents': case 'calculation': case 'statusbar':
        return this.env.app[l] === undefined ? (l === 'calculation' ? -4105 : l === 'statusbar' ? false : true) : this.env.app[l];
      case 'calculate': case 'volatile': case 'wait': case 'cutcopymode': return true;
      case 'name': return 'Microsoft Excel';
      case 'version': return '16.0';
      case 'getopenfilename': { const r = yield { t: 'file', files: [...this.env.files.values()].map(f => f.path) }; return r == null ? false : r; }
      case 'inputbox': { const r = yield { t: 'input', prompt: a && a.length ? toStr(prim(a[0])) : '', title: a && has(a, 1) ? toStr(prim(a[1])) : 'Eingabe', def: a && has(a, 2) ? toStr(prim(a[2])) : '' }; return r == null ? false : String(r); }
    }
    if (WF_NAMES.has(l)) return this.wf(l, a || [], node.name);
    throw rt(438);
  }
  addSheet(a) {
    const nm = k => (a.find(x => x && x.__named === k) || {}).v;
    const after = nm('after'), before = nm('before');
    let i = 1; while (this.env.sheets.some(s => s.name.toLowerCase() === ('sheet' + i))) i++;
    const sh = { name: 'Sheet' + i, cells: new Map(), fmt: new Map() };
    let pos = this.env.active;
    if (after && after.__t === 'Sheet') pos = this.env.sheets.indexOf(after.sh) + 1;
    else if (before && before.__t === 'Sheet') pos = this.env.sheets.indexOf(before.sh);
    if (pos < 0) pos = this.env.sheets.length;
    this.env.sheets.splice(pos, 0, sh);
    this.env.active = pos;
    return this.sheetObj(sh);
  }
  *sheetMember(sh, l, a) {
    const env = this.env;
    switch (l) {
      case 'cells': return this.cellsOf(sh, a || []);
      case 'range': return this.rangeOf(sh, a || []);
      case 'name': return sh.name;
      case 'activate': case 'select': { const i = env.sheets.indexOf(sh); if (i >= 0) env.active = i; return true; }
      case 'delete': {
        const i = env.sheets.indexOf(sh);
        if (i < 0) throw rt(424);
        if (env.sheets.length <= 1) throw rt(1004);
        if (env.app.displayalerts === undefined || toBool(env.app.displayalerts)) {
          const ok = yield { t: 'msgbox', confirm: true, title: 'Microsoft Excel', text: 'Microsoft Excel will permanently delete this sheet. Do you want to continue?' };
          if (ok === false) return false;
        }
        env.sheets.splice(i, 1);
        if (env.active >= env.sheets.length || env.active > i) env.active = Math.max(0, env.active - 1);
        return true;
      }
      case 'columns': return a && a.length ? this.colRange(sh, a[0]) : { __t: 'RC', rg: this.mkRange(sh, 1, 1, MAXR, MAXC), dir: 'c' };
      case 'rows': return a && a.length ? this.rowRange(sh, a[0]) : { __t: 'RC', rg: this.mkRange(sh, 1, 1, MAXR, MAXC), dir: 'r' };
      case 'usedrange': {
        let r1 = Infinity, c1 = Infinity, r2 = 0, c2 = 0;
        for (const k of sh.cells.keys()) { const r = Math.floor(k / 20000), c = k % 20000; r1 = Math.min(r1, r); c1 = Math.min(c1, c); r2 = Math.max(r2, r); c2 = Math.max(c2, c); }
        return r2 ? this.mkRange(sh, r1, c1, r2, c2) : this.mkRange(sh, 1, 1, 1, 1);
      }
      case 'index': return env.sheets.indexOf(sh) + 1;
      case 'visible': return -1;
      case 'parent': return WB;
      case 'calculate': return true;
      case 'chartobjects': case 'shapes': case 'listobjects':
        throw rt(438, "Object doesn't support this property or method (this trainer has no charts)");
    }
    throw rt(438);
  }
  rangeMember(rg, l, a) {
    const nr = rg.r2 - rg.r1 + 1, nc = rg.c2 - rg.c1 + 1, sh = rg.sh;
    switch (l) {
      case 'value': case 'value2': return rangeVal(rg);
      case 'formula': case 'formular1c1': { const v = cellGet(sh, rg.r1, rg.c1); return v === EMPTY ? '' : v && v.__err ? v.__err : toStr(v); }
      case 'text': return cellText(sh, rg.r1, rg.c1);
      case 'cells': case 'item': return a && a.length ? this.relCells(rg, a) : rg;
      case 'range': { const r = isRange(a[0]) ? a[0] : parseA1(toStr(prim(a[0]))); return this.mkRange(sh, rg.r1 + r.r1 - 1, rg.c1 + r.c1 - 1, rg.r1 + r.r2 - 1, rg.c1 + r.c2 - 1); }
      case 'count': case 'countlarge': return nr * nc;
      case 'row': return rg.r1;
      case 'column': return rg.c1;
      case 'rows': if (a && a.length) { const i = idx(a[0]); return this.mkRange(sh, rg.r1 + i - 1, rg.c1, rg.r1 + i - 1, rg.c2); } return { __t: 'RC', rg, dir: 'r' };
      case 'columns': if (a && a.length) { const i = idx(a[0]); return this.mkRange(sh, rg.r1, rg.c1 + i - 1, rg.r2, rg.c1 + i - 1); } return { __t: 'RC', rg, dir: 'c' };
      case 'address': { const abs = !(a && a.length && a[0] !== MISSING && !toBool(prim(a[0]))); const s = rangeAddr(rg); return abs ? s : s.replace(/\$/g, ''); }
      case 'offset': { const dr = a && has(a, 0) ? idx(a[0]) : 0, dc = a && has(a, 1) ? idx(a[1]) : 0; return this.mkRange(sh, rg.r1 + dr, rg.c1 + dc, rg.r2 + dr, rg.c2 + dc); }
      case 'resize': { const r = a && has(a, 0) ? idx(a[0]) : nr, c = a && has(a, 1) ? idx(a[1]) : nc; if (r < 1 || c < 1) throw rt(1004); return this.mkRange(sh, rg.r1, rg.c1, rg.r1 + r - 1, rg.c1 + c - 1); }
      case 'end': return this.rangeEnd(rg, toNum(prim(a && a[0])));
      case 'currentregion': return this.currentRegion(rg);
      case 'clearcontents': forEachCell(rg, (v, r, c) => cellSet(sh, r, c, EMPTY)); return true;
      case 'clear': case 'delete': forEachCell(rg, (v, r, c) => { cellSet(sh, r, c, EMPTY); sh.fmt.delete(K(r, c)); }); if (nr * nc <= 20000) for (let r = rg.r1; r <= rg.r2; r++) for (let c = rg.c1; c <= rg.c2; c++) sh.fmt.delete(K(r, c)); return true;
      case 'font': return { __t: 'Font', rg };
      case 'interior': return { __t: 'Interior', rg };
      case 'borders': return { __t: 'Borders', rg };
      case 'numberformat': { const v = this.fmtGet(rg, 'nf'); return v === undefined ? 'General' : v; }
      case 'horizontalalignment': { const v = this.fmtGet(rg, 'al'); return v === undefined ? 1 : v; }
      case 'autofit': case 'select': case 'activate': case 'calculate': return true;
      case 'entirecolumn': return this.mkRange(sh, 1, rg.c1, MAXR, rg.c2);
      case 'entirerow': return this.mkRange(sh, rg.r1, 1, rg.r2, MAXC);
      case 'worksheet': case 'parent': return this.sheetObj(sh);
      case 'columnwidth': return 8.43;
      case 'hasformula': return false;
    }
    throw rt(438);
  }
  rangeEnd(rg, dir) {
    const sh = rg.sh;
    const d = { [-4162]: [-1, 0], [-4121]: [1, 0], [-4159]: [0, -1], [-4161]: [0, 1] }[dir];
    if (!d) throw rt(1004);
    const [dr, dc] = d;
    let r = rg.r1, c = rg.c1;
    const filled = (r, c) => sh.cells.has(K(r, c));
    const inB = (r, c) => r >= 1 && r <= MAXR && c >= 1 && c <= MAXC;
    const line = [];
    for (const k of sh.cells.keys()) { const rr = Math.floor(k / 20000), cc = k % 20000; if (dr !== 0 ? cc === c : rr === r) line.push(dr !== 0 ? rr : cc); }
    line.sort((x, y) => x - y);
    const pos = dr !== 0 ? r : c, step = dr || dc, edge = step < 0 ? 1 : (dr !== 0 ? MAXR : MAXC);
    const set = new Set(line);
    const at = p => dr !== 0 ? [p, c] : [r, p];
    if (!inB(...at(pos + step))) return this.mkRange(sh, r, c, r, c);
    let p = pos;
    if (set.has(p) && set.has(p + step)) { while (set.has(p + step)) p += step; }
    else {
      const cand = step < 0 ? line.filter(x => x < p) : line.filter(x => x > p);
      p = cand.length ? (step < 0 ? cand[cand.length - 1] : cand[0]) : edge;
    }
    const [fr, fc] = at(p);
    return this.mkRange(sh, fr, fc, fr, fc);
  }
  currentRegion(rg) {
    const sh = rg.sh;
    let r1 = rg.r1, c1 = rg.c1, r2 = rg.r2, c2 = rg.c2;
    const pts = [...sh.cells.keys()].map(k => [Math.floor(k / 20000), k % 20000]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const [r, c] of pts) {
        if (r >= r1 - 1 && r <= r2 + 1 && c >= c1 - 1 && c <= c2 + 1 && !(r >= r1 && r <= r2 && c >= c1 && c <= c2)) {
          r1 = Math.min(r1, r); r2 = Math.max(r2, r); c1 = Math.min(c1, c); c2 = Math.max(c2, c); changed = true;
        }
      }
    }
    return this.mkRange(sh, Math.max(1, r1), Math.max(1, c1), r2, c2);
  }
  setMember(o, l, v, isSet) {
    if (o === null) throw rt(91);
    if (!isObj(o)) throw rt(424);
    if (isSet) throw rt(438);
    switch (o.__t) {
      case 'Range':
        if (l === 'value' || l === 'value2' || l === 'formula' || l === 'formular1c1') { this.setRangeValue(o, v); return; }
        if (l === 'numberformat') { this.fmtSet(o, 'nf', toStr(prim(v))); return; }
        if (l === 'horizontalalignment') { this.fmtSet(o, 'al', toNum(prim(v))); return; }
        if (['columnwidth', 'rowheight', 'wraptext', 'name', 'verticalalignment', 'indentlevel'].includes(l)) return;
        break;
      case 'RC': if (['columnwidth', 'rowheight', 'hidden'].includes(l)) return; if (l === 'numberformat') { this.fmtSet(o.rg, 'nf', toStr(prim(v))); return; } break;
      case 'Font': {
        const m = { bold: ['b', toBool], italic: ['i', toBool], size: ['sz', toNum], color: ['fc', toNum], name: ['fn', toStr], underline: ['u', x => x], strikethrough: ['st', toBool], colorindex: ['fci', toNum] }[l];
        if (m) { this.fmtSet(o.rg, m[0], m[1](prim(v))); return; }
        break;
      }
      case 'Interior': {
        if (l === 'color') { this.fmtSet(o.rg, 'bg', toNum(prim(v))); return; }
        if (l === 'colorindex') { const ci = toNum(prim(v)); const pal = { 1: 0, 2: 16777215, 3: 255, 4: 65280, 5: 16711680, 6: 65535, 7: 16711935, 8: 16776960, 15: 12632256, 16: 8421504 }; this.fmtSet(o.rg, 'bg', ci === -4142 ? undefined : pal[ci]); return; }
        if (l === 'pattern' || l === 'patterncolor' || l === 'tintandshade') return;
        break;
      }
      case 'Borders': if (['weight', 'linestyle', 'color', 'colorindex'].includes(l)) { this.fmtSet(o.rg, 'bw', toNum(prim(v))); return; } break;
      case 'Sheet':
        if (l === 'name') {
          const name = toStr(prim(v));
          if (!name || name.length > 31 || /[\\\/\?\*\[\]:]/.test(name)) throw rt(1004);
          if (this.env.sheets.some(s => s !== o.sh && s.name.toLowerCase() === name.toLowerCase())) throw rt(1004);
          o.sh.name = name; return;
        }
        if (l === 'visible') return;
        break;
      case 'App':
        if (['displayalerts', 'screenupdating', 'enableevents', 'statusbar', 'calculation', 'cutcopymode'].includes(l)) { this.env.app[l] = prim(v); return; }
        break;
    }
    throw rt(438);
  }
  wf(l, a, name) {
    const fail = () => { throw rt(1004, 'Unable to get the ' + name + ' property of the WorksheetFunction class'); };
    a = a.map(x => x && x.__named ? x.v : x);
    const nums = list => {
      const out = [];
      for (const x of list) {
        if (x === MISSING) continue;
        if (isRange(x)) forEachCell(x, v => { if (v && v.__err) fail(); if (typeof v === 'number') out.push(v); });
        else if (x instanceof VArr) { for (const v of x.d) { if (v && v.__err) fail(); if (typeof v === 'number') out.push(v); } }
        else if (x === UNINIT) fail();
        else { const p = prim(x); if (typeof p === 'number' || typeof p === 'boolean') out.push(toNum(p)); else if (typeof p === 'string') { if (NUMRE.test(p)) out.push(parseFloat(p)); else fail(); } }
      }
      return out;
    };
    const vals = x => { if (isRange(x)) { const o = []; forEachCell(x, v => o.push(v)); return o; } if (x instanceof VArr) return x.d.slice(); return [prim(x)]; };
    const num = i => { if (!has(a, i)) fail(); const p = prim(a[i]); if (typeof p === 'string' && !NUMRE.test(p)) fail(); return toNum(p); };
    const mean = v => v.reduce((s, x) => s + x, 0) / v.length;
    const ss = v => { const m = mean(v); return v.reduce((s, x) => s + (x - m) * (x - m), 0); };
    const pairs = () => {
      const x = vals(a[0]), y = vals(a[1]);
      if (x.length !== y.length) fail();
      const px = [], py = [];
      for (let i = 0; i < x.length; i++) if (typeof x[i] === 'number' && typeof y[i] === 'number') { px.push(x[i]); py.push(y[i]); }
      return [px, py];
    };
    const toArr2 = x => {
      if (isRange(x)) return rangeVal(x) instanceof VArr ? rangeVal(x) : (() => { const v = new VArr([[1, 1], [1, 1]], 'variant'); v.d[0] = rangeVal(x); return v; })();
      if (x instanceof VArr) { if (x.b.length === 2) return x; const n = x.dims()[0]; const v = new VArr([[1, 1], [1, n]], 'variant'); v.d = x.d.slice(); return v; }
      const v = new VArr([[1, 1], [1, 1]], 'variant'); v.d[0] = prim(x); return v;
    };
    switch (l) {
      case 'average': { const v = nums(a); if (!v.length) fail(); return mean(v); }
      case 'sum': return nums(a).reduce((s, x) => s + x, 0);
      case 'product': return nums(a).reduce((s, x) => s * x, 1);
      case 'max': { const v = nums(a); return v.length ? Math.max(...v) : 0; }
      case 'min': { const v = nums(a); return v.length ? Math.min(...v) : 0; }
      case 'count': { let n = 0; for (const x of a) { if (isRange(x)) forEachCell(x, v => { if (typeof v === 'number') n++; }); else if (x instanceof VArr) n += x.d.filter(v => typeof v === 'number').length; else if (x !== MISSING && typeof prim(x) === 'number') n++; } return n; }
      case 'counta': { let n = 0; for (const x of a) { if (isRange(x)) forEachCell(x, v => { if (v !== EMPTY) n++; }); else if (x instanceof VArr) n += x.d.filter(v => v !== EMPTY).length; else if (x !== MISSING) n++; } return n; }
      case 'median': { const v = nums(a).sort((x, y) => x - y); if (!v.length) fail(); const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; }
      case 'stdev_s': case 'stdev': { const v = nums(a); if (v.length < 2) fail(); return Math.sqrt(ss(v) / (v.length - 1)); }
      case 'stdev_p': case 'stdevp': { const v = nums(a); if (!v.length) fail(); return Math.sqrt(ss(v) / v.length); }
      case 'var_s': case 'var': { const v = nums(a); if (v.length < 2) fail(); return ss(v) / (v.length - 1); }
      case 'var_p': case 'varp': { const v = nums(a); if (!v.length) fail(); return ss(v) / v.length; }
      case 'norminv': case 'norm_inv': { const p = num(0), m = num(1), s = num(2); if (p <= 0 || p >= 1 || s <= 0) fail(); return m + s * normInv(p); }
      case 'norm_s_inv': case 'normsinv': { const p = num(0); if (p <= 0 || p >= 1) fail(); return normInv(p); }
      case 'normdist': case 'norm_dist': { const x = num(0), m = num(1), s = num(2); if (s <= 0) fail(); const z = (x - m) / s; return toBool(prim(a[3])) ? normCdf(z) : Math.exp(-z * z / 2) / (s * Math.sqrt(2 * Math.PI)); }
      case 'norm_s_dist': { const z = num(0); return has(a, 1) && !toBool(prim(a[1])) ? Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) : normCdf(z); }
      case 'normsdist': return normCdf(num(0));
      case 'randbetween': { const lo = Math.ceil(num(0)), hi = Math.floor(num(1)); if (lo > hi) fail(); return lo + Math.floor(this.env.rand() * (hi - lo + 1)); }
      case 'round': case 'roundup': case 'rounddown': {
        const x = num(0), n = has(a, 1) ? Math.trunc(num(1)) : 0, f = Math.pow(10, n), y = Math.abs(x) * f, e = Number(y.toPrecision(15));
        const r = l === 'round' ? Math.floor(e + 0.5) : l === 'roundup' ? Math.ceil(e) : Math.floor(e);
        return Math.sign(x) * r / f;
      }
      case 'correl': { const [x, y] = pairs(); if (x.length < 2) fail(); const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; } if (!sxx || !syy) fail(); return sxy / Math.sqrt(sxx * syy); }
      case 'covariance_s': case 'covariance_p': case 'covar': { const [x, y] = pairs(); const n = x.length; if (n < (l === 'covariance_s' ? 2 : 1)) fail(); const mx = mean(x), my = mean(y); let s = 0; for (let i = 0; i < n; i++) s += (x[i] - mx) * (y[i] - my); return s / (l === 'covariance_s' ? n - 1 : n); }
      case 'sumproduct': { const lists = a.filter(x => x !== MISSING).map(vals); const n = lists[0].length; if (lists.some(x => x.length !== n)) fail(); let s = 0; for (let i = 0; i < n; i++) { let p = 1; for (const L of lists) p *= typeof L[i] === 'number' ? L[i] : 0; s += p; } return s; }
      case 'percentile_inc': case 'percentile': { const v = nums([a[0]]).sort((x, y) => x - y), k = num(1); if (!v.length || k < 0 || k > 1) fail(); const h = (v.length - 1) * k, lo = Math.floor(h); return lo + 1 < v.length ? v[lo] + (h - lo) * (v[lo + 1] - v[lo]) : v[lo]; }
      case 'large': case 'small': { const v = nums([a[0]]).sort((x, y) => l === 'large' ? y - x : x - y), k = Math.ceil(num(1)); if (k < 1 || k > v.length) fail(); return v[k - 1]; }
      case 'skew': { const v = nums(a), n = v.length; if (n < 3) fail(); const m = mean(v), s = Math.sqrt(ss(v) / (n - 1)); if (!s) fail(); return n / ((n - 1) * (n - 2)) * v.reduce((t, x) => t + ((x - m) / s) ** 3, 0); }
      case 'kurt': { const v = nums(a), n = v.length; if (n < 4) fail(); const m = mean(v), s = Math.sqrt(ss(v) / (n - 1)); if (!s) fail(); const q = v.reduce((t, x) => t + ((x - m) / s) ** 4, 0); return n * (n + 1) / ((n - 1) * (n - 2) * (n - 3)) * q - 3 * (n - 1) ** 2 / ((n - 2) * (n - 3)); }
      case 'power': return chk(Math.pow(num(0), num(1)));
      case 'ln': { const x = num(0); if (x <= 0) fail(); return Math.log(x); }
      case 'transpose': {
        const x = a[0];
        if (x instanceof VArr && x.b.length === 1) { const n = x.dims()[0]; const v = new VArr([[1, n], [1, 1]], 'variant'); v.d = x.d.slice(); return v; }
        const m = toArr2(x); const [r, c] = m.dims(); const v = new VArr([[1, c], [1, r]], 'variant');
        for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) v.d[j * r + i] = m.d[i * c + j];
        return v;
      }
      case 'mmult': {
        const A = toArr2(a[0]), B = toArr2(a[1]); const [ar, ac] = A.dims(), [br, bc] = B.dims();
        if (ac !== br) fail();
        const v = new VArr([[1, ar], [1, bc]], 'variant');
        for (let i = 0; i < ar; i++) for (let j = 0; j < bc; j++) { let s = 0; for (let k = 0; k < ac; k++) { const x = A.d[i * ac + k], y = B.d[k * bc + j]; if (typeof x !== 'number' || typeof y !== 'number') fail(); s += x * y; } v.d[i * bc + j] = s; }
        return v;
      }
    }
    throw rt(438);
  }
}

function cellText(sh, r, c) {
  const v = cellGet(sh, r, c);
  if (v === EMPTY) return '';
  if (v && v.__err) return v.__err;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') {
    const f = sh.fmt.get(K(r, c));
    const s = f && f.nf ? fmtNum(v, f.nf) : null;
    if (s != null) return s;
    if (Number.isInteger(v) && Math.abs(v) < 1e11) return String(v);
    const a = Math.abs(v);
    if (a !== 0 && (a < 1e-4 || a >= 1e11)) return v.toExponential(4).replace(/e([+-])(\d)$/, 'E$10$2').replace('e', 'E');
    return String(Number(v.toPrecision(10)));
  }
  return String(v);
}

function makeEnv(setup) {
  setup = setup || {};
  const env = { sheets: [], active: 0, files: new Map(), open: new Map(), debug: [], app: {}, rand: setup.rand || Math.random, cont: false };
  const shs = setup.sheets || { Sheet1: {} };
  for (const name of Object.keys(shs)) {
    const sh = { name, cells: new Map(), fmt: new Map() };
    const cells = shs[name] || {};
    for (const ref of Object.keys(cells)) { const r = parseA1(ref); cellSet(sh, r.r1, r.c1, cells[ref]); }
    sh.last = undefined;
    env.sheets.push(sh);
  }
  for (const p of Object.keys(setup.files || {})) env.files.set(p.toLowerCase(), { path: p, text: setup.files[p] });
  env.print = (s, noNl) => {
    if (env.cont && env.debug.length) env.debug[env.debug.length - 1] += s; else env.debug.push(s);
    env.cont = !!noNl;
    if (env.onPrint) env.onPrint();
  };
  return env;
}

function runSync(gen, opts) {
  opts = opts || {};
  const max = opts.maxSteps || 3e6;
  let steps = 0, send, last = null;
  try {
    for (;;) {
      const r = gen.next(send); send = undefined;
      if (r.done) return { ok: true, value: r.value, steps, scope: last };
      const ev = r.value;
      if (ev.t === 'stmt') {
        last = ev.scope;
        if (opts.enter && ev.scope && ev.scope.proc && ev.line === ev.scope.proc.line && !ev.end) opts.enter.add(ev.scope.proc.l);   // procedures entered
        if (++steps > max) return { ok: false, timeout: true, steps, scope: last };
      }
      else if (ev.t === 'msgbox') { if (opts.msgs) opts.msgs.push(ev.text); send = ev.confirm ? true : 1; }
      else if (ev.t === 'input') send = opts.inputs && opts.inputs.length ? opts.inputs.shift() : '';
      else if (ev.t === 'file') send = ev.files.length ? ev.files[0] : false;
    }
  } catch (e) {
    if (e === END) return { ok: true, steps, scope: last };
    if (e instanceof VBAError) return { ok: false, error: e, steps, scope: last };
    throw e;
  }
}

/* Immediate window: evaluate an expression in a scope */
function evalIn(rtm, src, scope) {
  const p = new Parser(tokenize(src));
  const e = p.expr();
  if (!(p.cur.t === 'nl' || p.cur.t === 'eof')) p.err('Expected: end of statement');
  const g = rtm.eval(e, scope || { vars: new Map(), withs: [] });
  let r, send;
  for (;;) { r = g.next(send); send = undefined; if (r.done) return r.value; if (r.value.t === 'msgbox') send = 1; else if (r.value.t === 'input') send = ''; else if (r.value.t === 'file') send = false; }
}

function show(v) {
  if (typeof v === 'string') return '"' + v + '"';
  if (typeof v === 'number') return numStr(v);
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (v === EMPTY) return 'Empty';
  if (v === null) return 'Nothing';
  if (v === UNINIT) return '';
  if (v instanceof VArr) return '';
  if (v && v.__err) return 'Error 2042';
  if (isRange(v)) { const s = (v.r1 === v.r2 && v.c1 === v.c2) ? ' = ' + show(cellGet(v.sh, v.r1, v.c1)) : ''; return v.sh.name + '!' + rangeAddr(v) + s; }
  if (isObj(v)) { if (v.__t === 'Sheet') return 'Worksheet "' + v.sh.name + '"'; return typeName(v); }
  return String(v);
}
function describeSlot(s) {
  const v = s.value;
  let type;
  if (v instanceof VArr) type = typeCase(v.type) + '(' + v.b.map(([l, h]) => l + ' To ' + h).join(', ') + ')';
  else if (v === UNINIT) type = typeCase(s.type) + '()';
  else if (s.type === 'variant') type = 'Variant/' + typeName(v);
  else if (OBJ_TYPES.has(s.type)) type = typeCase(s.type) + (v === null ? '' : '/' + typeName(v));
  else type = typeCase(s.type);
  const out = { name: s.name, value: show(v), type };
  if (v instanceof VArr) {
    const items = [];
    let n = 0;
    for (const ix of multiIndex(v.b)) { if (n++ >= 60) { items.push({ name: '…', value: (v.size - 60) + ' more', type: '' }); break; } items.push({ name: s.name + '(' + ix.join(', ') + ')', value: show(v.get(ix)), type: typeName(v.get(ix)) }); }
    out.items = items;
  }
  return out;
}

return { compile, tokenize, Runtime, makeEnv, runSync, evalIn, VBAError, EMPTY, UNINIT, END, VArr, cellGet, cellSet, cellText, colName, colNum, parseA1, describeSlot, show, numStr, typeName, K, RTM, normInv };
})();

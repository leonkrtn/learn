/* Code-reading questions of the VBA trainer, per chapter: "What happens when it runs?" (the outcome comes from running
   the snippet in the interpreter: output, run-time error, compile error or endless loop) and "Find the bug and the fix"
   (a working program with one line broken: click the line and pick the correct version). */
import { A1, code, distinct, esc, pick, rd, ri, shuffle } from './util';
import { VBA as VBA_ } from './vba';
import type { Part, Quiz } from './quiz';

// The interpreter is untyped JavaScript (ported as is).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const VBA: any = VBA_;

type Env = { sheet?: Record<string, string | number>; files?: Record<string, string> };
type Outcome = { label: string; kind: 'out' | 'rt' | 'ce' | 'loop'; line: number | null; lines: string[] };

export function outcome(src: string, env: Env = {}): Outcome {
  const e = VBA.makeEnv({ sheets: { Sheet1: env.sheet || {} }, files: env.files || {} });
  try {
    const mod = VBA.compile(src);
    const r = VBA.runSync(new VBA.Runtime(mod, e).runSub('Main'), { msgs: [], maxSteps: 2e5 });
    if (r.timeout) return { label: LOOP, kind: 'loop', line: null, lines: e.debug };
    if (!r.ok && r.error.kind === 'compile') return { label: CE(r.error.msg), kind: 'ce', line: r.error.line, lines: [] };
    if (!r.ok) return { label: RE(r.error.num), kind: 'rt', line: r.error.line, lines: e.debug };
    return { label: P(...e.debug.map((s: string) => s.trim().replace(/\s+/g, ' '))), kind: 'out', line: null, lines: e.debug };
  } catch (err: any) {
    if (err instanceof VBA.VBAError) return { label: CE(err.msg), kind: 'ce', line: err.line, lines: [] };
    throw err;
  }
}
/** Output labels: several Debug.Print lines joined with " | ". */
export const P = (...lines: (string | number)[]) => lines.length ? 'Prints ' + lines.map(String).join(' | ') : 'Runs without printing anything';
export const RE = (n: number) => `Run-time error ${n}: ${VBA.RTM[n] || 'Application-defined or object-defined error'}`;
export const CE = (m: string) => 'Compile error: ' + m;
export const LOOP = 'It never stops (endless loop)';
const S = (...lines: string[]) => 'Sub Main()\n' + lines.map(l => '    ' + l).join('\n') + '\nEnd Sub';
const ind = (n: number, s: string) => ' '.repeat(4 * n) + s;

type Snip = { src: string; env?: Env; wrong: string[]; why: string };
type FixSnip = { good: string; line: number; bad: string; wrongFix: string[]; why: string; env?: Env };

/* ================================================================ What happens? */
const HAPPEN: Record<string, (() => Snip)[]> = {
  '1': [
    () => { const big = Math.random() < 0.5, v = big ? ri(33, 65) * 1000 + ri(1, 9) * 10 : ri(5, 32) * 1000 + ri(1, 9) * 10;
      return { src: S('Dim n As Integer', `n = ${v}`, 'Debug.Print n'), wrong: [P(v), RE(6), RE(13), P(32767)], why: 'An Integer only holds whole numbers from −32,768 to 32,767; anything above gives Overflow (6). For larger numbers use Long.' }; },
    () => { const a = ri(2, 9), b = ri(2, 9), ex = Math.random() < 0.6;
      return { src: (ex ? 'Option Explicit\n\n' : '') + `Sub Main()\n    Dim total As Double\n    total = ${a}\n    totl = total + ${b}\n    Debug.Print total\nEnd Sub`, wrong: [P(a + b), P(a), P(0), CE('Variable not defined')], why: ex ? 'With Option Explicit every name must be declared: the typo totl stops the macro before it starts.' : 'Without Option Explicit the typo totl silently becomes a new variable; total keeps its value.' }; },
    () => { const a = ri(2, 9), b = ri(2, 9);
      return { src: S('Dim a, b As Double', `a = "${a}"`, `b = ${b}`, 'Debug.Print a + b', 'Debug.Print a & b'), wrong: [P(`${a}${b}`, `${a}${b}`), P(a + b, a + b), RE(13), P(a + b, `${a} ${b}`)], why: 'a is a Variant holding the text "' + a + '". + adds when the text looks like a number; & always joins as text.' }; },
    () => { const k = ri(1, 20);
      return { src: S('Dim n As Long', `n = ${k}.5`, 'Debug.Print n'), wrong: [P(k), P(k + 1), P(`${k}.5`), RE(13)], why: 'Assigning a decimal to a Long rounds; exactly .5 goes to the even number (banker\'s rounding).' }; },
    () => { const a = ri(2, 9), b = ri(2, 9);
      return { src: S(`Debug.Print "Total: " & ${a} + ${b}`), wrong: [P(`Total: ${a}${b}`), P(`Total: ${a} ${b}`), RE(13)], why: '+ binds before &: the sum is computed first, then joined to the text.' }; },
    () => { const r = rd(ri(10, 40) / 100, 2), r2 = rd(r + 0.05, 2);
      return { src: S(`Const rate As Double = ${r}`, `rate = ${r2}`, 'Debug.Print rate'), wrong: [P(r), P(r2), RE(13), CE('Expected: =')], why: 'A Const cannot change while the macro runs: VBA refuses to compile the assignment.' }; },
  ],
  '2': [
    () => { const r = ri(2, 9), c = ri(2, 6), v = ri(2, 40), swap = Math.random() < 0.5 && r !== c;
      return { src: S(`Cells(${r}, ${c}) = ${v}`, `Debug.Print Range("${swap ? A1(c, r) : A1(r, c)}") * 2`), wrong: [P(2 * v), P(0), P(v), RE(1004)], why: `Cells(row, column): Cells(${r}, ${c}) is ${A1(r, c)}.${swap ? ` ${A1(c, r)} is a different, empty cell: empty counts as 0.` : ''}` }; },
    () => ({ src: S('Dim ws As Worksheet', 'ws = Worksheets("Sheet1")', 'ws.Cells(1, 1) = 5'), wrong: [P(), RE(424), RE(9), CE('Expected: Set')], why: 'An object variable must be assigned with Set. Without it VBA tries to copy a value into ws, which is still Nothing.' }),
    () => { const nm = pick(['Prices', 'prices', 'Price', 'Data']);
      return { src: S(`Worksheets("${nm}").Cells(1, 1) = 5`, 'Debug.Print Worksheets.Count'), env: {}, wrong: [P(1), P(2), RE(9), RE(1004)], why: 'The workbook only has Sheet1 here, so no sheet of that name exists: Subscript out of range (9).' }; },
    () => { const n = ri(3, 7), v = ri(2, 9);
      return { src: S('Dim i As Long, s As Double', `Range("A1:A${n}") = ${v}`, `For i = 1 To ${n}`, '    s = s + Cells(i, 1)', 'Next i', 'Debug.Print s'), wrong: [P(v), P((n - 1) * v), P(0), RE(13)], why: 'One value assigned to a block fills every cell of the block.' }; },
    () => { const c = ri(1, 5);
      return { src: S('Dim i As Long', 'For i = 0 To 3', `    Cells(i, ${c}) = i`, 'Next i'), wrong: [P(), RE(9), RE(13), RE(5)], why: 'Rows and columns start at 1: Cells(0, …) does not exist, Excel refuses with 1004 at the first pass.' }; },
    () => { const n = ri(2, 5);
      return { src: S('Dim r As Range', `Set r = Range("B1:B${n}")`, 'r.Value = 1', 'Debug.Print Range("B1") + Range("B2")'), wrong: [P(1), P(0), RE(91), RE(424)], why: 'r refers to the cells themselves (Set), so writing r.Value writes into the sheet.' }; },
  ],
  '3': [
    () => { const a = ri(1, 4), b = a + ri(3, 8), ok = Math.random() < 0.5;
      return { src: S('Dim x As Long, y As Long', `x = ${a}`, `Do While x < ${b}`, '    y = y + x', ...(ok ? ['    x = x + 1'] : []), 'Loop', 'Debug.Print y'), wrong: [LOOP, P((b - a) * (a + b - 1) / 2), P(0), P(a)], why: ok ? 'x grows by 1 each pass, so the loop ends when x reaches ' + b + '.' : 'Nothing inside the loop changes x, so x < ' + b + ' stays true forever.' }; },
    () => { const t = ri(2, 6);
      return { src: S('Dim x As Long', `x = ${t}`, 'If x > 3 Then', '    x = x * 2', 'Debug.Print x'), wrong: [P(t * 2), P(t), CE('Block If without End If'), CE('Expected: Then or GoTo')], why: 'A multi-line If must be closed with End If; without it nothing runs.' }; },
    () => ({ src: S('Dim i As Long, x As Long', 'For i = 1 To 5', '    If i > 2 Then', '        x = x + i', 'Next i', 'Debug.Print x'), wrong: [P(12), P(15), CE('Block If without End If'), CE('Next without For')], why: 'The End If is missing inside the loop, so VBA thinks Next belongs to the If block: "Next without For". The message points at Next, the mistake is before it.' }),
    () => { const s = ri(1, 3), e = s + ri(4, 9), st = pick([2, 3]);
      return { src: S('Dim i As Long, n As Long', `For i = ${s} To ${e} Step ${st}`, '    n = n + 1', 'Next i', 'Debug.Print n', 'Debug.Print i'), wrong: [P(Math.floor((e - s) / st) + 1, e), P(Math.floor((e - s) / st), e), P(Math.floor((e - s) / st) + 2, e + st)], why: 'Next adds the step before it checks; after the loop i is the first value past the end.' }; },
    () => { const x = ri(3, 9), b = ri(2, 4);
      return { src: S('Dim x As Long', `x = ${x}`, `If x = 1 Or ${b} Then`, '    Debug.Print "match"', 'Else', '    Debug.Print "no match"', 'End If'), wrong: [P('no match'), P('match'), RE(13), CE('Expected: expression')], why: `${b} on its own counts as True, so the condition is always True. Write x = 1 Or x = ${b}.` }; },
    () => { const a = ri(2, 4), b = ri(3, 5), k = ri(2, b - 1);
      return { src: S('Dim i As Long, j As Long, n As Long', `For i = 1 To ${a}`, `    For j = 1 To ${b}`, `        If j = ${k} Then Exit For`, '        n = n + 1', '    Next j', 'Next i', 'Debug.Print n'), wrong: [P(k - 1), P(a * b), P(a * k), P((k - 1) * a + 1)], why: `Exit For only leaves the inner loop; the outer loop goes on. Each outer pass counts ${k - 1} inner passes.` }; },
  ],
  '4': [
    () => { const n = ri(3, 8);
      return { src: S('Dim n As Long', `n = ${n}`, 'Dim p(1 To n) As Double', 'Debug.Print UBound(p)'), wrong: [P(n), P(n - 1), RE(9), CE('Constant expression required')], why: 'The size in Dim must be a fixed number. Use Dim p() As Double and ReDim p(1 To n).' }; },
    () => { const n = ri(3, 6), over = Math.random() < 0.6;
      return { src: S(`Dim p(1 To ${n}) As Double, i As Long`, `For i = 1 To ${over ? n + 1 : n}`, '    p(i) = i * 2', 'Next i', `Debug.Print p(${n})`), wrong: [P(2 * n), P(0), RE(9), RE(6)], why: over ? `p only goes up to ${n}; p(${n + 1}) is outside the bounds: Subscript out of range.` : 'The loop stays inside the bounds of p.' }; },
    () => { const v = ri(2, 9), pres = Math.random() < 0.5;
      return { src: S('Dim p() As Double', 'ReDim p(1 To 2)', `p(1) = ${v}`, `ReDim ${pres ? 'Preserve ' : ''}p(1 To 3)`, 'Debug.Print p(1)'), wrong: [P(v), P(0), RE(9), CE('Array already dimensioned')], why: pres ? 'ReDim Preserve keeps the data when the array grows.' : 'ReDim without Preserve creates a fresh, empty array: the old value is gone.' }; },
    () => { const k = ri(1, 4), vals = Array.from({ length: 3 }, () => ri(10, 99));
      const line = '2025-03-01,' + vals.join(',');
      return { src: S('Dim parts() As String', `parts = Split("${line}", ",")`, `Debug.Print parts(${k})`), wrong: [P(vals[k - 1] ?? vals[0]), P(vals[k] ?? '2025-03-01'), RE(9), P(line.split(',')[k - 1])], why: 'Split starts counting at 0: element 0 is the date, so there are 4 elements, 0 to 3.' }; },
    () => { const a = ri(1, 9), b = ri(1, 9), two = Math.random() < 0.5;
      return { src: S('Dim v As Variant', 'v = Range("A1:A2").Value', `Debug.Print v(2${two ? ', 1' : ''})`), env: { sheet: { A1: a, A2: b } }, wrong: [P(b), P(a), RE(9), RE(13)], why: 'A range array is always 2D, even for one column: v(row, 1). ' + (two ? '' : 'v(2) with one index gives Subscript out of range.') }; },
    () => { const w = pick(['Portfolio', 'EURUSD', 'Sharpe', 'Lisbon']), p = ri(2, 4), n = ri(2, 3);
      return { src: S(`Debug.Print Mid("${w}", ${p}, ${n}) & Len("${w}")`), wrong: [P(w.slice(p, p + n) + w.length), P(w.slice(p - 1, p - 1 + n) + (w.length - 1)), P(w.slice(p - 1, p + n) + w.length)], why: 'Mid counts from position 1; Len counts the characters.' }; },
  ],
  '5': [
    () => ({ src: S('Dim x As Double', `x = 0,${ri(1, 9)}`, 'Debug.Print x * 2'), wrong: [P('1'), P(0), RE(13), CE('Expected: end of statement')], why: 'VBA always writes decimals with a point. 0,5 is read as two things separated by a comma.' }),
    () => { const a = Math.random() < 0.5 ? ri(2, 9) : 0;
      return { src: S('Debug.Print Cells(1, 1) / Cells(2, 1)'), env: { sheet: a ? { A1: a } : {} }, wrong: [P(0), RE(11), RE(6), RE(13)], why: a ? 'A2 is empty and counts as 0: Division by zero (11).' : 'Both cells are empty: 0 / 0 is not "division by zero" but Overflow (6).' }; },
    () => { const v = ri(2, 9);
      return { src: S(`Cells(1, 1) = ${v}`, 'Cells(2, 1) = Cells(1, 1) / Cells(3, 1)', 'Cells(4, 1) = "done"', 'Debug.Print Cells(1, 1)'), wrong: [P(v), P(), RE(11), RE(6)], why: 'A run-time error stops the macro at that line. A1 was already written; A4 never gets "done".' }; },
    () => ({ src: S('On Error Resume Next', 'Dim x As Double', 'x = 1 / 0', 'Debug.Print "x = " & x'), wrong: [P('x = 0'), RE(11), P('x = '), P()], why: 'On Error Resume Next skips the failing line, so x keeps its start value 0. Switch it off again with On Error GoTo 0.' }),
    () => { const a = ri(2, 6);
      return { src: S('Dim i As Long', `For i = 1 To ${a}`, `Next j`), wrong: [P(), CE('Next without For'), CE('Invalid Next control variable reference'), RE(9)], why: 'Next must name the same variable as its For.' }; },
  ],
  '6': [
    () => { const v = ri(2, 9), form = pick(['Twice a', 'Twice (a)', 'Call Twice(a)']);
      return { src: `Sub Twice(x As Double)\n    x = x * 2\nEnd Sub\n\nSub Main()\n    Dim a As Double\n    a = ${v}\n    ${form}\n    Debug.Print a\nEnd Sub`, wrong: [P(v), P(2 * v), CE('Expected: ='), RE(13)], why: form === 'Twice (a)' ? 'Brackets around a single argument without Call turn it into an expression: Twice gets a copy, a stays ' + v + '.' : 'Arguments are passed ByRef by default: Twice changes a itself.' }; },
    () => { const a = ri(1, 9), b = ri(1, 9);
      return { src: `Sub Report(x As Double, y As Double)\n    Debug.Print x + y\nEnd Sub\n\nSub Main()\n    Report(${a}, ${b})\nEnd Sub`, wrong: [P(a + b), CE('Expected: ='), CE('Argument not optional'), RE(13)], why: 'Without Call, several arguments must not stand in brackets: Report ' + a + ', ' + b + ' or Call Report(' + a + ', ' + b + ').' }; },
    () => { const x = ri(2, 9);
      return { src: `Function Square(x As Double) As Double\n    Sqare = x * x\nEnd Function\n\nSub Main()\n    Debug.Print Square(${x})\nEnd Sub`, wrong: [P(x * x), P(0), CE('Variable not defined'), RE(13)], why: 'The result goes into a mistyped name, which is just a new variable. The function itself is never assigned and returns 0.' }; },
    () => ({ src: `Function Fee(amount As Double, rate As Double) As Double\n    Fee = amount * rate\nEnd Function\n\nSub Main()\n    Debug.Print Fee(${ri(100, 900)})\nEnd Sub`, wrong: [P(0), CE('Argument not optional'), CE('Wrong number of arguments'), RE(5)], why: 'Fee needs both arguments. Mark the second one Optional (with a default) if it may be left out.' }),
    () => { const v = ri(2, 9);
      return { src: `Sub Grow(x As Double)\n    x = x + 1\nEnd Sub\n\nSub Main()\n    Dim n As Long\n    n = ${v}\n    Grow n\n    Debug.Print n\nEnd Sub`, wrong: [P(v), P(v + 1), CE('ByRef argument type mismatch'), RE(13)], why: 'A ByRef parameter needs a variable of exactly its type: n is a Long, x a Double. Declare n As Double, use ByVal, or pass an expression.' }; },
    () => { const v = ri(2, 9), byv = Math.random() < 0.5;
      return { src: `Function Plus(${byv ? 'ByVal ' : ''}x As Double) As Double\n    x = x + 10\n    Plus = x\nEnd Function\n\nSub Main()\n    Dim a As Double, b As Double\n    a = ${v}\n    b = Plus(a)\n    Debug.Print a\n    Debug.Print b\nEnd Sub`, wrong: [P(v, v + 10), P(v + 10, v + 10), P(v, v), P(v + 10, v + 20)], why: byv ? 'ByVal gives the function a copy: a keeps its value.' : 'ByRef (the default): the function changes a itself.' }; },
  ],
  '7': [
    () => { const lims = distinct(4, 2, 9).sort((a, b) => a - b).map(x => x * 10000), inc = ri(lims[0] / 1000 + 1, lims[2] / 1000) * 1000, ex = Math.random() < 0.5;
      return { src: S('Dim i As Long, row As Long', `For i = 1 To 4`, `    If ${inc} <= Cells(i, 1) Then`, '        row = i', ...(ex ? ['        Exit For'] : []), '    End If', 'Next i', 'Debug.Print row'), env: { sheet: Object.fromEntries(lims.map((l, i) => ['A' + (i + 1), l])) }, wrong: ['Prints 1', 'Prints 2', 'Prints 3', 'Prints 4', 'Prints 0'], why: ex ? 'Exit For stops at the first upper limit that is at least the income.' : 'Without Exit For the condition stays true for every higher bracket, so row ends at the last one: 4.' }; },
    () => { const lim = ri(2, 6) * 10000, inc = ri(1, 9) * 1000;
      return { src: S('Dim old As Double', 'old = Cells(2, 1)', `Cells(2, 1) = ${inc}`, '\' ... read the result here ...', 'Cells(2, 1) = old', 'Debug.Print Cells(2, 1)'), env: { sheet: { A2: lim } }, wrong: [P(inc), P(lim), P(0), RE(13)], why: 'Overwrite – read – restore: the original limit is saved in old and written back, so the model is intact for the next calculation.' }; },
  ],
  '8': [
    () => { const m = pick([0, 0.05, 0.1, 100]), s = pick([0.01, 0.2, 15]);
      return { src: S(`Debug.Print Round(WorksheetFunction.NormInv(0.5, ${m}, ${s}), 6)`), wrong: [P(s), P(0.5), P(m + s), RE(1004)], why: 'With probability 0.5 NormInv returns the median, which is the mean.' }; },
    () => { const m = pick([0, 0.05]), s = pick([0.01, 0.2]);
      return { src: S(`Debug.Print WorksheetFunction.NormInv(0, ${m}, ${s})`), wrong: [P(m), P(-1.96 * s + m), RE(1004), RE(5)], why: 'Probability 0 belongs to −infinity: Excel refuses (1004). Rnd() can return 0, so this can happen in a simulation.' }; },
    () => ({ src: S('Dim x As Double, n As Long', 'Do', '    x = Rnd()', '    n = n + 1', 'Loop Until x >= 1', 'Debug.Print n'), wrong: [P(1), LOOP, RE(6), P(0)], why: 'Rnd() returns values in [0, 1): it is never 1, so the loop never ends.' }),
    () => { const k = ri(2, 9);
      return { src: S(`Debug.Print WorksheetFunction.RandBetween(${k}, ${k})`), wrong: [P(k - 1), P(k), P(0), RE(1004)], why: 'RandBetween includes both ends: from ' + k + ' to ' + k + ' only ' + k + ' is possible.' }; },
    () => ({ src: S('Debug.Print WorksheetFunction.Rand()'), wrong: [P('0.5'), RE(438), CE('Sub or Function not defined'), RE(1004)], why: 'There is no WorksheetFunction.Rand: VBA has its own Rnd().' }),
  ],
  '9': [
    () => { const v = Array.from({ length: ri(3, 6) }, () => ri(1, 20)), f = pick(['Average', 'Max', 'Sum', 'Count']);
      const ans = f === 'Average' ? rd(v.reduce((a, b) => a + b, 0) / v.length, 10) : f === 'Max' ? Math.max(...v) : f === 'Sum' ? v.reduce((a, b) => a + b, 0) : v.length;
      return { src: S(`Debug.Print WorksheetFunction.${f}(Range("A1:A${v.length}"))`), env: { sheet: Object.fromEntries(v.map((x, i) => ['A' + (i + 1), x])) }, wrong: [P(VBA.numStr(rd(ans + 1, 4))), P(v[0]), P(v.length), RE(1004)], why: `WorksheetFunction.${f} works on a range just like =${f.toUpperCase()}(A1:A${v.length}).` }; },
    () => ({ src: S('Debug.Print WorksheetFunction.StDev_S(Range("A1"))'), env: { sheet: { A1: ri(1, 9) } }, wrong: [P(0), RE(1004), RE(11), RE(6)], why: 'A sample standard deviation needs at least two values (it divides by n − 1). Excel\'s #DIV/0! turns into error 1004 in VBA.' }),
    () => ({ src: S('Dim r As Range', 'r = Range("A1:A3")', 'Debug.Print WorksheetFunction.Sum(r)'), env: { sheet: { A1: 1, A2: 2, A3: 3 } }, wrong: [P(6), RE(91), RE(424), RE(13)], why: 'A Range variable is an object and must be assigned with Set.' }),
    () => { const n = ri(3, 6);
      return { src: S('Dim i As Long, j As Long, k As Long', `For i = 1 To ${n}`, '    For j = 1 To i - 1', '        k = k + 1', '    Next j', 'Next i', 'Debug.Print k'), wrong: [P(n * n), P(n * (n + 1) / 2), P(n), P((n - 1) * (n - 1))], why: `The inner loop only runs below the diagonal: 0 + 1 + … + ${n - 1} = ${n * (n - 1) / 2} entries of a ${n}×${n} matrix.` }; },
  ],
  '10': [
    () => ({ src: S('Sheets.Add', 'ActiveSheet.Name = "Sheet1"'), wrong: [P(), RE(9), RE(1004), RE(438)], why: 'Sheet names must be unique: Sheet1 already exists.' }),
    () => ({ src: S('Sheets("Report").Delete', 'Debug.Print Sheets.Count'), wrong: [P(1), P(0), RE(9), RE(1004)], why: 'There is no sheet "Report": Subscript out of range. Check first, or skip with On Error Resume Next.' }),
    () => { const n = ri(1, 3);
      return { src: S('Dim k As Long', `For k = 1 To ${n}`, '    Sheets.Add after:=Sheets(Sheets.Count)', 'Next k', 'Debug.Print Sheets.Count'), wrong: [P(n), P(n + 2), P(1), RE(1004)], why: `Each Sheets.Add adds one sheet to the one that was there: 1 + ${n}.` }; },
    () => ({ src: S('Dim ws As Worksheet, n As Long', 'Sheets.Add', 'Sheets.Add', 'For Each ws In Worksheets', '    n = n + 1', 'Next ws', 'Debug.Print n'), wrong: [P(2), P(3), P(1), RE(91)], why: 'For Each visits every worksheet: the original one plus the two new ones.' }),
  ],
  '11': [
    () => { const n = ri(3, 7);
      return { src: S('Dim t As String, n As Long', 'Open "C:\\data.csv" For Input As #1', 'Do While Not EOF(1)', '    Line Input #1, t', '    n = n + 1', 'Loop', 'Close #1', 'Debug.Print n'), env: { files: { 'C:\\data.csv': ['date,price', ...Array.from({ length: n }, (_, i) => `2025-01-0${i + 1},${ri(90, 110)}`)].join('\n') + '\n' } }, wrong: [P(n), P(n + 2), P(n - 1), RE(62)], why: 'The loop reads every line, the header included: ' + (n + 1) + '.' }; },
    () => { const n = ri(2, 4);
      return { src: S('Dim t As String, i As Long', 'Open "C:\\data.csv" For Input As #1', `For i = 1 To ${n + 2}`, '    Line Input #1, t', 'Next i', 'Close #1'), env: { files: { 'C:\\data.csv': ['date,price', ...Array.from({ length: n }, (_, i) => `2025-01-0${i + 1},${ri(90, 110)}`)].join('\n') + '\n' } }, wrong: [P(), RE(62), RE(52), RE(9)], why: `The file has ${n + 1} lines but the loop reads ${n + 2}: Input past end of file. Read with Do While Not EOF(1).` }; },
    () => ({ src: S('Open "C:\\data.csv" For Input As #1', 'Open "C:\\data.csv" For Input As #1', 'Close #1'), env: { files: { 'C:\\data.csv': 'a,b\n1,2\n' } }, wrong: [P(), RE(55), RE(52), RE(53)], why: 'File number 1 is still open: Close #1 first (or use FreeFile).' }),
    () => { const k = ri(1, 3), vals = Array.from({ length: 3 }, () => ri(90, 120));
      return { src: S('Dim t As String', 'Open "C:\\data.csv" For Input As #1', 'Line Input #1, t', 'Line Input #1, t', 'Close #1', `Debug.Print Split(t, ",")(${k})`), env: { files: { 'C:\\data.csv': 'date,A,B,C\n2025-01-02,' + vals.join(',') + '\n' } }, wrong: [P(vals[k - 1]), P(vals[k] ?? 'C'), P(['A', 'B', 'C'][k - 1]), RE(9)], why: 'The first Line Input reads the header, the second the first data line. Split counts from 0, element 0 is the date.' }; },
    () => ({ src: S('Dim t As String', 'Line Input #2, t'), wrong: [P(), RE(52), RE(53), RE(62)], why: 'File number 2 was never opened: Bad file name or number.' }),
  ],
  '13': [
    () => { const a = ri(2, 9);
      return { src: S(`Debug.Print -${a} ^ 2`), wrong: [P(a * a), P(-a * a), P(-2 * a)], why: 'VBA computes ^ before the minus. Excel\'s =-' + a + '^2 gives ' + a * a + '.' }; },
    () => { const a = ri(11, 19), b = ri(2, 9);
      return { src: S(`Debug.Print "${a}" < "${b}"`, `Debug.Print ${a} < ${b}`), wrong: [P('False', 'False'), P('True', 'True'), P('False', 'True'), RE(13)], why: 'Text is compared character by character: "1" comes before "' + b + '". As numbers ' + a + ' > ' + b + '.' }; },
    () => { const k = ri(1, 8);
      return { src: S(`Debug.Print Round(${k}.5)`, `Debug.Print WorksheetFunction.Round(${k}.5, 0)`), wrong: [P(k + 1, k + 1), P(k, k), P(k + (k % 2 ? 1 : 0), k), P(`${k}.5`, k + 1)], why: 'VBA\'s Round sends halves to the even number; Excel\'s ROUND rounds halves up.' }; },
    () => ({ src: S('Debug.Print 0.1 + 0.2 = 0.3'), wrong: [P('True'), P('False'), RE(13)], why: 'Decimals are stored in binary and slightly off: compare with a tolerance, Abs(a - b) < 1E-9.' }),
    () => { const n = ri(4, 7);
      return { src: S('Dim i As Long, c As Long', `For i = 1 To ${n}`, '    i = i + 1', '    c = c + 1', 'Next i', 'Debug.Print c'), wrong: [P(n), P(Math.ceil(n / 2) + 1), P(Math.floor(n / 2)), LOOP], why: 'Both the manual i = i + 1 and Next increase i, so it moves in steps of 2.' }; },
    () => ({ src: S('Debug.Print "Report" = "report"'), wrong: [P('True'), P('False'), RE(13)], why: 'Text comparison in VBA is case-sensitive by default.' }),
  ],
};

/* ================================================================ Find the bug and the fix */
const FIX: Record<string, (() => FixSnip)[]> = {
  '1': [
    () => { const r = pick([0.25, 0.28, 0.3]);
      return { good: S('Dim income As Double, tax As Double', 'income = Cells(1, 2)', `tax = income * ${r}`, 'Cells(2, 2) = tax'), line: 4, bad: `    tax = income * 0,${String(r).slice(2)}`, wrongFix: [`    tax = income * "${r}"`, `    tax = income * ${r}%`, '    tax = income * Cells(1, 2)'], why: 'VBA writes decimals with a point.', env: { sheet: { B1: ri(20, 80) * 1000 } } }; },
    () => ({ good: S('Dim shares As Long', `shares = ${ri(40, 90) * 1000}`, 'Debug.Print shares'), line: 2, bad: '    Dim shares As Integer', wrongFix: ['    Dim shares As Byte', '    Dim shares As String', '    Dim shares'], why: 'Integer stops at 32,767; Long holds about ±2.1 billion.' }),
    () => ({ good: S('Dim name As String, n As Long', 'name = Cells(1, 1)', 'n = Cells(1, 2)', 'Cells(2, 1) = name & ": " & n & " shares"'), line: 5, bad: '    Cells(2, 1) = name + ": " + n + " shares"', wrongFix: ['    Cells(2, 1) = name, ": ", n, " shares"', '    Cells(2, 1) = "name: n shares"', '    Cells(2, 1) = name & ": " + n & " shares"'], why: '+ with text and a number tries to add and fails (Type mismatch); & always joins as text.', env: { sheet: { A1: pick(['NOS', 'EDP', 'GALP']), B1: ri(10, 500) } } }),
  ],
  '2': [
    () => ({ good: S('Dim ws As Worksheet', 'Set ws = Worksheets("Sheet1")', 'ws.Cells(1, 1) = 5'), line: 3, bad: '    ws = Worksheets("Sheet1")', wrongFix: ['    Let ws = Worksheets("Sheet1")', '    ws = Worksheets("Sheet1").Value', '    Set ws = "Sheet1"'], why: 'An object variable needs Set.' }),
    () => { const n = ri(3, 6), c = ri(2, 5);
      return { good: S('Dim i As Long', `For i = 1 To ${n}`, `    Cells(i, ${c}) = Cells(1, i)`, 'Next i', `Debug.Print Cells(${n}, ${c})`), line: 4, bad: `    Cells(${c}, i) = Cells(1, i)`, wrongFix: [`    Cells(i, ${c}) = Cells(i, 1)`, `    Range(i, ${c}) = Cells(1, i)`, `    Cells(${c}, i) = Cells(i, 1)`], why: `Cells(row, column): to write down column ${c}, the row is i and the column is ${c}.`, env: { sheet: Object.fromEntries(Array.from({ length: n }, (_, i) => [A1(1, i + 1), ri(1, 99)])) } }; },
    () => ({ good: S('Dim i As Long', 'For i = 1 To 3', '    Cells(i, 1) = i', 'Next i'), line: 3, bad: '    For i = 0 To 3', wrongFix: ['    For i = 0 To 2', '    For i = 1 To 3 Step 0', '    For i = 3 To 1'], why: 'Row 0 does not exist: rows and columns start at 1.' }),
  ],
  '3': [
    () => { const t = ri(3, 8);
      return { good: S('Dim x As Long, y As Long', `x = ${t}`, 'If x > 5 Then', '    y = 1', 'Else', '    y = 2', 'End If', 'Debug.Print y'), line: 4, bad: '    If x > 5', wrongFix: ['    If x > 5 Do', '    If (x > 5)', '    ElseIf x > 5 Then'], why: 'After the If condition comes Then.' }; },
    () => { const n = ri(3, 6);
      return { good: S('Dim i As Long, s As Long', `For i = 1 To ${n}`, '    If i Mod 2 = 0 Then', '        s = s + i', '    End If', 'Next i', 'Debug.Print s'), line: 6, bad: '', wrongFix: ['    End Sub', '    Next', '    Loop'], why: 'The If block inside the loop needs its End If; otherwise VBA reports "Next without For".' }; },
    () => { const b = ri(10, 30);
      return { good: S('Dim x As Long, n As Long', 'x = 1', `Do While x < ${b}`, '    x = x * 2', '    n = n + 1', 'Loop', 'Debug.Print n'), line: 5, bad: '    x = x * 1', wrongFix: ['    x = 2', '    x = x', '    n = x * 2'], why: 'Nothing changes x, so the loop never ends. x must grow towards the limit.' }; },
    () => { const x = ri(2, 4);
      return { good: S('Dim x As Long', `x = ${x}`, 'If x = 1 Or x = 5 Then', '    Debug.Print "edge"', 'Else', '    Debug.Print "inside"', 'End If'), line: 4, bad: '    If x = 1 Or 5 Then', wrongFix: ['    If x = (1 Or 5) Then', '    If x = 1 And x = 5 Then', '    If x = 1, 5 Then'], why: '5 on its own counts as True: each comparison needs its own x =.' }; },
  ],
  '4': [
    () => { const n = ri(3, 7);
      return { good: S('Dim n As Long, i As Long', 'Dim p() As Double', `n = ${n}`, 'ReDim p(1 To n)', 'For i = 1 To n', '    p(i) = i', 'Next i', 'Debug.Print p(n)'), line: 3, bad: '    Dim p(1 To n) As Double', wrongFix: ['    Dim p(n) As Double', '    ReDim p As Double', '    Dim p As Double'], why: 'A Dim size must be a constant. Declare an empty array and size it with ReDim.' }; },
    () => { const n = ri(3, 6);
      return { good: S(`Dim p(1 To ${n}) As Double, i As Long`, `For i = 1 To ${n}`, '    p(i) = Cells(i, 1)', 'Next i', 'Debug.Print p(1)'), line: 3, bad: `    For i = 0 To ${n}`, wrongFix: [`    For i = 1 To ${n + 1}`, `    For i = 0 To ${n - 1}`, `    For i = ${n} To 1`], why: `p runs from 1 to ${n}; index 0 is outside its bounds.`, env: { sheet: Object.fromEntries(Array.from({ length: n }, (_, i) => ['A' + (i + 1), ri(1, 99)])) } }; },
    () => ({ good: S('Dim x() As Double', 'ReDim x(1 To 1)', 'x(1) = 5', 'ReDim Preserve x(1 To 2)', 'x(2) = 7', 'Debug.Print x(1) + x(2)'), line: 5, bad: '    ReDim x(1 To 2)', wrongFix: ['    Dim x(1 To 2)', '    ReDim Preserve x(2 To 2)', '    x(1 To 2) = x'], why: 'Without Preserve the array is emptied and x(1) is lost.' }),
    () => ({ good: S('Dim parts() As String', 'parts = Split("2025-01-02,101.5,99.2", ",")', 'Debug.Print Val(parts(2))'), line: 4, bad: '    Debug.Print Val(parts(3))', wrongFix: ['    Debug.Print Val(parts(1, 2))', '    Debug.Print Val(parts)', '    Debug.Print parts(3)'], why: 'Split counts from 0: three pieces are elements 0 to 2.' }),
  ],
  '5': [
    () => ({ good: S('Dim i As Long', 'For i = 1 To 3', '    Cells(i, 1) = i * 0.5', 'Next i'), line: 5, bad: '    Next j', wrongFix: ['    Loop', '    End For', '    Next i + 1'], why: 'Next names the variable of its For.' }),
    () => ({ good: S('Dim avg As Double', 'If Cells(2, 1) <> 0 Then', '    avg = Cells(1, 1) / Cells(2, 1)', 'End If', 'Debug.Print avg'), line: 3, bad: '    If True Then', wrongFix: ['    If Cells(2, 1) = 0 Then', '    If Cells(1, 1) <> 0 Then', '    If avg <> 0 Then'], why: 'Guard the division: only divide when the denominator is not 0.', env: { sheet: { A1: ri(10, 90) } } }),
  ],
  '6': [
    () => { const a = ri(1, 9), b = ri(1, 9);
      return { good: `Sub Report(x As Double, y As Double)\n    Debug.Print x + y\nEnd Sub\n\nSub Main()\n    Call Report(${a}, ${b})\nEnd Sub`, line: 6, bad: `    Report(${a}, ${b})`, wrongFix: [`    Report = (${a}, ${b})`, `    Call Report ${a}, ${b}`, `    Report(${a}; ${b})`], why: 'With brackets around several arguments, Call is needed (or leave out the brackets: Report ' + a + ', ' + b + ').' }; },
    () => { const x = ri(2, 9);
      return { good: `Function Square(x As Double) As Double\n    Square = x * x\nEnd Function\n\nSub Main()\n    Debug.Print Square(${x})\nEnd Sub`, line: 2, bad: '    Sqare = x * x', wrongFix: ['    Return x * x', '    x = x * x', '    Square x * x'], why: 'A function returns what is assigned to its own name.' }; },
    () => ({ good: `Sub Grow(ByVal x As Double)\n    x = x + 1\nEnd Sub\n\nSub Main()\n    Dim n As Long\n    n = 4\n    Grow n\n    Debug.Print n\nEnd Sub`, line: 1, bad: 'Sub Grow(x As Double)', wrongFix: ['Sub Grow(x As Long, y)', 'Sub Grow(ByRef x As Double)', 'Function Grow(x As Double)'], why: 'A ByRef parameter needs a variable of exactly its type; ByVal accepts any number and works on a copy.' }),
  ],
  '7': [
    () => { const lims = [10000, 30000, 60000, 1e9];
      return { good: S('Dim i As Long, row As Long, income As Double', `income = ${ri(11, 29) * 1000}`, 'For i = 1 To 4', '    If income <= Cells(i, 1) Then', '        row = i', '        Exit For', '    End If', 'Next i', 'Debug.Print row'), line: 7, bad: '', wrongFix: ['        Exit Sub', '        row = 1', '        End If'], why: 'Without Exit For the condition stays true for all higher brackets and row ends at 4.', env: { sheet: Object.fromEntries(lims.map((l, i) => ['A' + (i + 1), l])) } }; },
  ],
  '8': [
    () => ({ good: S('Dim i As Long', 'For i = 1 To 5', '    Cells(i, 1) = Int(6 * Rnd()) + 1', 'Next i', 'Debug.Print WorksheetFunction.Min(Range("A1:A5")) >= 1'), line: 4, bad: '    Cells(i, 1) = Int(6 * Rnd())', wrongFix: ['    Cells(i, 1) = Int(5 * Rnd()) + 1', '    Cells(i, 1) = Round(6 * Rnd())', '    Cells(i, 1) = Rnd() * 6'], why: 'Int(6 * Rnd()) gives 0 to 5; + 1 shifts it to a die from 1 to 6.' }),
  ],
  '9': [
    () => ({ good: S('Dim r As Range', 'Set r = Range("A1:A3")', 'Debug.Print WorksheetFunction.Sum(r)'), line: 3, bad: '    r = Range("A1:A3")', wrongFix: ['    Set r = "A1:A3"', '    r = Range("A1:A3").Value', '    Let r = Range("A1:A3")'], why: 'A Range variable is an object: assign it with Set.', env: { sheet: { A1: 1, A2: 2, A3: 3 } } }),
  ],
  '10': [
    () => ({ good: S('Application.DisplayAlerts = False', 'On Error Resume Next', 'Sheets("Report").Delete', 'On Error GoTo 0', 'Application.DisplayAlerts = True', 'Sheets.Add', 'ActiveSheet.Name = "Report"'), line: 3, bad: '    Application.DisplayAlerts = False', wrongFix: ['    On Error GoTo 0', '    Sheets("Report").Activate', '    Sheets.Add'], why: 'Deleting a "Report" that does not exist fails with error 9; skip that error around the Delete only.' }),
  ],
  '11': [
    () => { const n = ri(2, 4);
      return { good: S('Dim t As String, n As Long', 'Open "C:\\data.csv" For Input As #1', 'Do While Not EOF(1)', '    Line Input #1, t', '    n = n + 1', 'Loop', 'Close #1', 'Debug.Print n'), line: 4, bad: '    Do While EOF(1)', wrongFix: ['    Do Until Not EOF(1)', '    Do While Not EOF(2)', '    Do While EOF(1) = True'], why: 'Read with Do While Not EOF(1): the loop stops at the end of the file whatever its length.', env: { files: { 'C:\\data.csv': ['date,p', ...Array.from({ length: n }, (_, i) => `2025-01-0${i + 1},${ri(90, 110)}`)].join('\n') + '\n' } } }; },
    () => ({ good: S('Dim t As String', 'Open "C:\\data.csv" For Input As #1', 'Line Input #1, t', 'Close #1', 'Open "C:\\data.csv" For Input As #1', 'Line Input #1, t', 'Close #1', 'Debug.Print t'), line: 5, bad: '', wrongFix: ['    Close #2', '    EOF(1)', '    Line Input #1, t'], why: 'File number 1 must be closed before it is opened again (error 55).', env: { files: { 'C:\\data.csv': 'date,p\n2025-01-02,100\n' } } }),
  ],
  '13': [
    () => ({ good: S('Dim a As Double', 'a = 0.1 + 0.2', 'If Abs(a - 0.3) < 0.000000001 Then', '    Debug.Print "equal"', 'Else', '    Debug.Print "different"', 'End If'), line: 4, bad: '    If a = 0.3 Then', wrongFix: ['    If a == 0.3 Then', '    If Round(a) = 0.3 Then', '    If a = "0.3" Then'], why: '0.1 + 0.2 is not exactly 0.3 in binary: compare with a tolerance.' }),
    () => { const n = ri(4, 7);
      return { good: S('Dim i As Long, c As Long', `For i = 1 To ${n}`, '    c = c + 1', 'Next i', 'Debug.Print c'), line: 4, bad: '    c = c + 1: i = i + 1', wrongFix: ['    c = i + 1', '    c = c + i', '    i = c + 1'], why: 'Never change the counter inside a For loop: Next already increases it.' }; },
  ],
};

/* ================================================================ families */
type QFam = { key: string; chapter: string; name: string; level: 1 | 2 | 3; w?: number; make: () => Quiz };

function happenFam(ch: string): QFam {
  return { key: `k${ch}.happen`, chapter: ch, name: 'What happens when it runs?', level: 2, w: 2, make() {
    for (let t = 0; t < 30; t++) {
      const sn = pick(HAPPEN[ch])();
      const o = outcome(sn.src, sn.env);
      const wrong = [...new Set(sn.wrong.filter(w => w !== o.label))];
      if (wrong.length < 2) continue;
      const opts = [o.label, ...shuffle(wrong).slice(0, 3)];
      const order = shuffle(opts.map((_, i) => i));
      const at = o.line ? ` (line ${o.line})` : '';
      return {
        fam: `k${ch}.happen`, chapter: ch, level: 2, title: 'What happens when it runs?',
        prompt: `<p>Main is started. What happens?${sn.env?.sheet && Object.keys(sn.env.sheet).length ? ' The sheet holds ' + Object.entries(sn.env.sheet).map(([k, v]) => `${k} = ${esc(v)}`).join(', ') + '; every other cell is empty.' : ''}${sn.env?.files ? ' The file ' + code(Object.keys(sn.env.files)[0]) + ' contains:' : ''}</p>${sn.env?.files ? '<pre class="file">' + esc(Object.values(sn.env.files)[0]) + '</pre>' : ''}`,
        src: sn.src,
        parts: [{ k: 'mc', label: '', options: order.map(i => esc(opts[i])), correct: order.indexOf(0) }],
        explain: `<p><b>${esc(o.label)}</b>${at}. ${esc(sn.why)}</p>`,
      };
    }
    throw new Error('no happen question for chapter ' + ch);
  } };
}

function fixFam(ch: string): QFam {
  return { key: `k${ch}.fix`, chapter: ch, name: 'Find the bug and the fix', level: 2, w: 2, make() {
    for (let t = 0; t < 30; t++) {
      const f = pick(FIX[ch])();
      const lines = f.good.split('\n');
      const right = lines[f.line - 1];
      // An empty bad line means the line is missing: show the program without it and ask where it belongs.
      const badLines = [...lines];
      if (f.bad === '') badLines.splice(f.line - 1, 1); else badLines[f.line - 1] = f.bad;
      const bad = badLines.join('\n');
      const og = outcome(f.good, f.env), ob = outcome(bad, f.env);
      if (og.kind !== 'out' || ob.label === og.label) continue;
      const missing = f.bad === '';
      const opts = [right.trim(), ...shuffle([...new Set(f.wrongFix.map(s => s.trim()).filter(s => s !== right.trim()))]).slice(0, 3)];
      const order = shuffle(opts.map((_, i) => i));
      const parts: Part[] = [
        { k: 'line', label: missing ? 'Before which line is a line missing?' : 'Which line is wrong?', correct: f.line },
        { k: 'mc', label: missing ? 'Which line is missing there?' : 'What should that line read?', options: order.map(i => code(opts[i])), correct: order.indexOf(0) },
      ];
      return {
        fam: `k${ch}.fix`, chapter: ch, level: 2, title: missing ? 'A line is missing' : 'Find the bug and the fix',
        prompt: `<p>This macro should ${og.lines.length ? 'print ' + code(og.lines.map(s => s.trim()).join(' | ')) : 'run without an error'}, but ${ob.kind === 'out' ? 'it prints ' + code(ob.lines.map(s => s.trim()).join(' | ') || 'nothing') : ob.kind === 'loop' ? 'it never stops' : 'it stops with ' + code(ob.label)}. ${missing ? 'One line is missing: click the line before which it belongs, then pick it.' : 'Click the wrong line, then pick the corrected version.'}${f.env?.sheet && Object.keys(f.env.sheet).length ? ' Sheet: ' + Object.entries(f.env.sheet).map(([k, v]) => `${k} = ${esc(v)}`).join(', ') + '.' : ''}</p>`,
        src: bad,
        parts,
        explain: `<p>Line ${f.line} ${missing ? 'needs' : 'should read'} ${code(right.trim())}. ${esc(f.why)}</p>`,
      };
    }
    throw new Error('no fix question for chapter ' + ch);
  } };
}

export const CODE_QFAMS: QFam[] = [
  ...Object.keys(HAPPEN).map(happenFam),
  ...Object.keys(FIX).map(fixFam),
];

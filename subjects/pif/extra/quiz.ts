/* Knowledge questions of the VBA trainer, drawn between the code tasks: trace generated code (the answer comes from
   running it in the interpreter), find the wrong line, multiple choice and true/false from the course summary,
   fill-in-the-blank code and "what does … do?". Every call draws new numbers, statements or distractors. */
import { VBA as VBA_ } from './vba';
// The interpreter is untyped JavaScript (ported as is).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const VBA: any = VBA_;
import { CODE_QFAMS } from './quiz-code';
import { A1, code, distinct, esc, pick, rd, ri, shuffle, vb } from './util';

export type Part =
  | { k: 'num'; label: string; ans: number; tol?: number }
  | { k: 'text'; label: string; ans: string[] }
  | { k: 'mc'; label: string; options: string[]; correct: number }
  | { k: 'line'; label: string; correct: number };
export type Quiz = {
  fam: string; chapter: string; level: 1 | 2 | 3;
  title: string;
  /** HTML. */
  prompt: string;
  /** VBA shown with line numbers (needed for 'line' parts). */
  src?: string;
  parts: Part[];
  /** HTML shown after checking. */
  explain: string;
};
/** w: how often the stream draws the family (default 1.5); plain recall less often than reading code. */
export type QFam = { key: string; chapter: string; name: string; level: 1 | 2 | 3; w?: number; make: () => Quiz };

/* ---------------------------------------------------------------- running generated code */
type Run = { out: string[]; msgs: string[]; err: { kind: string; num: number; msg: string; line: number | null } | null; env: ReturnType<typeof VBA.makeEnv> };
export function run(src: string, sheet: Record<string, string | number> = {}, macro = 'Main'): Run {
  const env = VBA.makeEnv({ sheets: { Sheet1: sheet } });
  try {
    const mod = VBA.compile(src);
    const msgs: string[] = [];
    const r = VBA.runSync(new VBA.Runtime(mod, env).runSub(macro), { msgs, maxSteps: 2e5 });
    if (r.timeout) return { out: env.debug, msgs, err: { kind: 'runtime', num: 0, msg: 'endless loop', line: null }, env };
    return { out: env.debug, msgs, err: r.ok ? null : r.error, env };
  } catch (e) {
    if (e instanceof VBA.VBAError) return { out: [], msgs: [], err: e as Run['err'], env };
    throw e;
  }
}
const printed = (src: string, sheet?: Record<string, string | number>) => { const r = run(src, sheet); if (r.err) throw new Error('trace code failed: ' + r.err.msg + '\n' + src); return r.out.map(s => s.trim()); };
const sub = (body: string) => 'Sub Main()\n' + body.replace(/^\n/, '').replace(/\n$/, '') + '\nEnd Sub';
const errLabel = (e: NonNullable<Run['err']>) => e.kind === 'compile' ? 'Compile error: ' + e.msg : `Run-time error ${e.num}: ${e.msg}`;

/** Multiple choice with the right answer and distinct distractors (as plain text, escaped). */
function mc(label: string, right: string, wrong: string[], max = 4): Part {
  const opts = [right, ...shuffle([...new Set(wrong.filter(w => w !== right))]).slice(0, max - 1)];
  const order = shuffle(opts.map((_, i) => i));
  return { k: 'mc', label, options: order.map(i => code(opts[i])), correct: order.indexOf(0) };
}
/** Multiple choice whose options are HTML already. */
function mcHtml(label: string, right: string, wrong: string[], max = 4): Part {
  const opts = [right, ...shuffle([...new Set(wrong.filter(w => w !== right))]).slice(0, max - 1)];
  const order = shuffle(opts.map((_, i) => i));
  return { k: 'mc', label, options: order.map(i => opts[i]), correct: order.indexOf(0) };
}
const tf = (label: string, truth: boolean): Part => ({ k: 'mc', label, options: ['True', 'False'], correct: truth ? 0 : 1 });
const pre = (s: string) => '<pre class="vb">' + esc(s) + '</pre>';

/* ---------------------------------------------------------------- facts from the course summary */
// [chapter, statement, true?, why]
const FACTS: [string, string, boolean, string][] = [
  ['1', 'A Sub returns a value through its own name.', false, 'A Function returns a value by assigning to its name; a Sub only acts.'],
  ['1', 'A Function can be used in an Excel cell, e.g. =Square(A1).', true, 'User-defined functions appear in the function wizard under "User Defined".'],
  ['1', 'Code is kept when the workbook is saved as .xlsx.', false, 'Only .xlsm (macro-enabled) keeps the code; .xlsx, .csv and .html do not.'],
  ['1', 'A single quote \' starts a comment that VBA ignores.', true, 'Everything after \' on the line is a comment (green in the editor).'],
  ['1', 'An underscore _ at the end of a line continues the statement on the next line.', true, '" _" (space + underscore) continues a statement; a colon : puts two statements on one line.'],
  ['1', 'Dim a, b As Double declares two Double variables.', false, 'As only applies to the name right before it: a is a Variant.'],
  ['1', 'Without Option Explicit a mistyped variable name raises an error.', false, 'VBA silently creates a new, empty Variant; Option Explicit turns the typo into "Variable not defined".'],
  ['1', 'Option Explicit must stand at the very top of the module.', true, 'It applies to the whole module and must come before any procedure.'],
  ['1', 'InputBox always returns a String; Cancel returns "".', true, 'Convert the answer yourself if you need a number.'],
  ['1', 'An Integer can hold 40,000.', false, 'Integer only goes up to 32,767: 40,000 gives Overflow (6). Use Long.'],
  ['1', 'Assigning 2.5 to a Long stores 3.', false, 'Long rounds halves to the even number (banker\'s rounding): 2.5 → 2, 3.5 → 4.'],
  ['1', 'Assigning an empty cell to a Double gives 0, without an error.', true, 'Empty behaves like 0 for numbers and like "" for text.'],
  ['1', 'The Locals window shows name, value and type of every variable of the running procedure.', true, 'View > Locals Window; arrays and ranges can be expanded.'],
  ['1', 'The Properties window shows the current values of your variables.', false, 'Properties shows settings of the selected item (e.g. the sheet name); values are in the Locals window.'],
  ['1', 'A red line in the code editor marks a syntax error.', true, 'The line turns red when you leave it; a yellow line marks the next line to run in break mode.'],
  ['1', 'Blue text in the code editor marks keywords such as Dim, If and Next.', true, 'Green = comment, blue = keyword, black = normal code, red = syntax error.'],
  ['1', 'VBA is case-sensitive: Total and total are two different variables.', false, 'VBA is not case-sensitive in code; the editor adjusts the spelling of declared names.'],
  ['1', 'The macro list only shows public subs without parameters.', true, 'Subs with parameters and functions need a caller.'],
  ['1', 'Debug.Print writes to the Immediate window.', true, 'Good for long output without clicking through message boxes.'],
  ['1', 'A colour such as RGB(255, 0, 0) is assigned with Set.', false, 'A colour is just a number; Set is only for objects. Set colour = RGB(…) gives error 424.'],
  ['2', 'Cells(2, 5) is cell B5.', false, 'Cells(row, column): Cells(2, 5) is E2. B5 is Cells(5, 2).'],
  ['2', 'Without a sheet in front, Range and Cells refer to the active sheet.', true, 'Hence ws.Cells(…) is safer than Cells(…).'],
  ['2', '.ClearContents deletes values and formats.', false, '.ClearContents deletes values and formulas but keeps the format; .Clear deletes everything.'],
  ['2', 'A property is set with =, a method is called without =.', true, '.Value = 5 sets a property; .Delete is a method (an action).'],
  ['2', 'Set ws = Worksheets("Sheet1") stores a copy of the sheet in ws.', false, 'ws holds a reference to the sheet, like a remote control; changes through ws change the sheet.'],
  ['2', 'v = Range("A1") without Set gives v a copy of the value of A1.', true, 'Without Set the default property .Value is copied.'],
  ['2', 'Worksheets("Prices") fails with error 9 if the sheet is called "Price".', true, 'No sheet with exactly this name: Subscript out of range (9).'],
  ['2', 'Sheets(2) is the sheet named "2".', false, 'Sheets(2) is the second sheet from the left; the index is the position, not the name.'],
  ['2', 'In a With block, everything that starts with a dot refers to the object after With.', true, 'With Sheets("Report").Cells(1, 4) … .Value = … End With.'],
  ['2', 'CurrentRegion is the contiguous block around a cell up to the first completely empty row and column.', true, '.Count counts its cells, .Rows.Count its rows.'],
  ['2', 'ws.Cells(ws.Rows.Count, 1).End(xlUp).Row gives the last used row in column A.', true, 'It starts at the bottom of the sheet and jumps up to the first filled cell.'],
  ['2', 'Range("A1:A3") = 5 writes 5 into A1 only.', false, 'One value assigned to a block fills every cell of the block.'],
  ['2', 'Sheets also contains chart sheets, Worksheets only worksheets.', true, 'For loops over worksheets only, use Worksheets.'],
  ['3', 'In an If … ElseIf block, every branch whose condition is true runs.', false, 'Only the first true branch runs; then VBA jumps to End If.'],
  ['3', 'A single-line If such as If x > 0 Then y = 1 needs no End If.', true, 'Only the multi-line If needs End If.'],
  ['3', 'Else needs a condition.', false, 'ElseIf needs a condition; Else is the catch-all branch without one.'],
  ['3', 'After For i = 1 To 3 … Next, i is 3.', false, 'Next adds the step before the check: after the loop i is 4, the first value outside.'],
  ['3', 'For i = 1 To 0 runs zero times.', true, 'The start is already past the end.'],
  ['3', 'Changing n inside For i = 1 To n changes the number of passes.', false, 'The limits are fixed when the loop starts.'],
  ['3', 'Exit For in the inner of two nested loops also ends the outer loop.', false, 'Exit only leaves the loop it is in; the outer loop continues.'],
  ['3', 'Do While c … Loop may run zero times.', true, 'It tests before the body; Do … Loop While c tests after it and runs at least once.'],
  ['3', 'Do … Loop Until c runs at least once.', true, 'The test comes after the body.'],
  ['3', 'If x = 1 Or 2 Then is True only when x is 1 or 2.', false, '2 on its own counts as True, so the condition is always True. Write x = 1 Or x = 2.'],
  ['3', 'Step 0 in a For loop gives an endless loop.', true, 'i never moves.'],
  ['3', 'The inner loop runs completely for each value of the outer loop.', true, '3 outer × 2 inner passes = 6 passes of the inner body.'],
  ['4', 'Dim a(5) As Double has 5 elements.', false, 'Without a lower bound the index starts at 0: a(0) … a(5) are 6 elements.'],
  ['4', 'Split always returns an array that starts at index 0, even with Option Base 1.', true, 'So column k of a CSV line is element k − 1.'],
  ['4', 'v = Range("A1:A10").Value gives a 1D array v(1 To 10).', false, 'A range array is always 2D: v(1 To 10, 1 To 1).'],
  ['4', 'ReDim without Preserve keeps the old contents.', false, 'ReDim creates a fresh, empty array; ReDim Preserve keeps the data (last dimension only).'],
  ['4', 'The size in Dim must be a constant.', true, 'Dim a(1 To n) with a variable n is a compile error: use Dim a() and ReDim a(1 To n).'],
  ['4', 'A 1D array written into a range fills a row.', true, 'For a column use a 2D array (1 To n, 1 To 1) or WorksheetFunction.Transpose.'],
  ['4', 'InStr returns 0 if the text is not found.', true, 'Positions count from 1, so 0 means "not found".'],
  ['4', 'Val("100.01") reads the point as the decimal sign, whatever the regional settings.', true, 'CDbl follows the regional settings and can misread it in German or Portuguese Excel.'],
  ['4', 'UBound(a, 2) gives the upper bound of the second dimension.', true, 'Number of elements = UBound − LBound + 1.'],
  ['4', 'Writing a whole array into a range is slower than writing cell by cell.', false, 'It is much faster: one write instead of thousands.'],
  ['5', 'With a compile error, the lines before the error have already run.', false, 'Nothing runs: VBA checks the whole module first.'],
  ['5', 'With a run-time error, everything before the error line has already happened.', true, 'Cells written before the error stay written.'],
  ['5', 'Step Into runs one line and also steps into called subs.', true, 'Step Over runs a called sub completely in one step.'],
  ['5', 'A breakpoint stops after the marked line has run.', false, 'It stops before the line; the yellow line has not run yet.'],
  ['5', '"Next without For" usually means an End If is missing inside the loop.', true, 'The message points at Next, the mistake is before it.'],
  ['5', 'x = 0,5 in VBA gives "Expected: end of statement".', true, 'VBA always uses the point: x = 0.5.'],
  ['5', 'Division by 0 gives error 11.', true, '0 / 0 gives error 6 (Overflow) instead.'],
  ['5', 'A UDF with a run-time error shows an error box when used in a cell.', false, 'In a cell it simply shows #VALUE!; no box appears.'],
  ['5', 'On Error Resume Next skips every later error until On Error GoTo 0.', true, 'Switch it off straight after the risky line.'],
  ['6', 'A sub with parameters can be started with the Run button.', false, 'It needs a caller that supplies the values.'],
  ['6', 'Arguments are matched to parameters by position, not by name.', true, 'Call income_tax(salary, 5) works although the parameter is called income.'],
  ['6', 'Classify(income, 2) without Call is a syntax error.', true, 'Brackets around several arguments only with Call; without Call: Classify income, 2.'],
  ['6', 'By default VBA passes arguments ByVal.', false, 'The default is ByRef: the procedure gets the original variable.'],
  ['6', 'An expression such as a + b is always passed as a copy.', true, 'Only a plain variable can be changed by a ByRef parameter.'],
  ['6', 'A UDF called from a cell may change other cells.', false, 'It can only return its value; trying to change cells gives #VALUE!.'],
  ['6', 'A mistyped return name (output_vars = … instead of output_var = …) gives a compile error.', false, 'Without Option Explicit it is a new variable: the function returns 0 / "" silently.'],
  ['6', 'In VBA, NORM.INV is called as WorksheetFunction.Norm_Inv.', true, 'The dot in the Excel name becomes an underscore, and arguments are separated by commas.'],
  ['6', 'WorksheetFunction.Rand exists.', false, 'Use VBA\'s own Rnd().'],
  ['6', 'Writing .Formula = "=NORM.INV(RAND(), 0, 0.01)" stores a fixed number in the cell.', false, 'It stores a formula that recalculates; WorksheetFunction stores a plain number.'],
  ['6', 'A function without an As type returns a Variant.', true, 'Missing type = Variant.'],
  ['7', 'In the tax case, the original upper limits are saved in an array so they can be restored.', true, 'Overwrite – read – restore: otherwise the model is broken for the next calculation.'],
  ['7', 'Without Exit For the tax loop overwrites every higher row too.', true, 'income <= upper(i) stays true for all higher rows.'],
  ['7', 'In Tax_One / Tax_Batch, more clients only change the inner sub.', false, 'More clients change the outer sub (loop limit); a new tax rule changes the inner one.'],
  ['7', 'Build a large program in rounds and test each round in its own test sub.', true, 'Outer shell first, the core last; test edge cases such as exactly on a threshold.'],
  ['8', 'Rnd() can return 1.', false, 'Rnd() is uniform on [0, 1): 0 is possible, 1 never.'],
  ['8', 'Without Randomize, Rnd gives the same sequence after every restart of Excel.', true, 'Randomize seeds the generator from the clock.'],
  ['8', 'For a continuous random variable, P(X = x) is a very small positive number.', false, 'It is exactly 0: single points carry no probability mass.'],
  ['8', 'NormInv(0.5, mean, sd) returns the mean.', true, 'The median of a normal distribution is its mean.'],
  ['8', 'NormInv with probability 0 gives error 1004.', true, 'Probability 0 corresponds to −infinity.'],
  ['8', 'Bootstrapping draws from the real data with replacement.', true, 'It assumes no distribution.'],
  ['8', 'With r_j = ρ·r₁ + √(1 − ρ²)·ε, assets 2–5 are correlated with each other with ρ.', false, 'They only share asset 1\'s shock: ρ·ρ = ρ² among each other.'],
  ['8', 'Five assets with the same mean and volatility always end a simulation at the same value.', false, 'There is a "winner" every run, and it changes: pure luck.'],
  ['8', 'If the sheet is on manual calculation, call Application.Calculate before reading the model result.', true, 'Otherwise the report shows the same value every time.'],
  ['9', 'StDev_S divides by n − 1.', true, 'Sample standard deviation; StDev_P divides by n.'],
  ['9', 'The diagonal of a covariance matrix holds the variances.', true, 'Cov(x, x) = Var(x) = StDev_S(x)².'],
  ['9', 'A correlation matrix has 0 on its diagonal.', false, 'Each asset is perfectly correlated with itself: the diagonal is 1.'],
  ['9', 'Covariance_S with ranges of different length gives error 1004.', true, 'The pairs must match.'],
  ['9', 'A daily Sharpe ratio is annualised by multiplying with 252.', false, 'With √252: the mean scales with 252, the volatility with √252.'],
  ['9', 'The Sortino downside deviation divides by the number of returns below the target.', false, 'It divides by all N observations; returns above the target contribute 0.'],
  ['9', 'A portfolio with a higher Sharpe ratio can be riskier because of negative skewness and fat tails.', true, 'Sharpe only uses mean and standard deviation.'],
  ['9', 'With equal weights, the portfolio variance equals the sum of all covariance matrix entries / N².', true, 'σ²P = w\'Σw with w = 1/N.'],
  ['9', 'A Range variable must be assigned with Set.', true, 'A Range is an object.'],
  ['10', 'ChartObject is the frame on the sheet, Chart is its content.', true, 'Path: Worksheet → ChartObjects → ChartObject → Chart.'],
  ['10', 'Adding a second sheet called "Report" gives error 1004.', true, 'Sheet names must be unique: delete the old one first.'],
  ['10', 'Sheets("Report").Delete on a missing sheet runs without error.', false, 'It fails with error 9; check first or use On Error Resume Next.'],
  ['10', 'Application.DisplayAlerts = False switches off the confirmation when deleting a sheet.', true, 'Switch it back on straight away.'],
  ['10', 'Application.ScreenUpdating = False makes long macros faster.', true, 'Excel does not redraw the screen at every step.'],
  ['10', 'after:=Sheets(Sheets.Count) passes a named argument.', true, ':= sets an argument by its name.'],
  ['10', 'A column chart with GapWidth = 0 looks like a histogram.', true, 'No gaps between the bars.'],
  ['11', 'Open path For Output As #2 appends to the end of the file.', false, 'For Output overwrites; For Append appends.'],
  ['11', 'EOF(1) is True when the file pointer is at the end of file 1.', true, 'Do While Not EOF(1) reads every line.'],
  ['11', 'Application.GetOpenFilename returns "False" when the user cancels.', true, 'Hence If filepath = "False" Then Exit Sub.'],
  ['11', 'Opening #1 again without Close #1 gives error 55.', true, 'File already open; or use FreeFile.'],
  ['11', 'n prices give n returns.', false, 'n − 1: the first price has no predecessor.'],
  ['11', 'A counter for a file with millions of lines should be a Long.', true, 'Integer stops at 32,767.'],
  ['11', 'VBA reads large CSV files line by line because a sheet holds at most 1,048,576 rows.', true, 'Keep only the needed columns in an array, calculate in memory, write only the results.'],
  ['12', 'Solver is controlled with SolverReset, SolverOk, SolverAdd and SolverSolve.', true, 'Call them with Call.'],
  ['12', 'Without the reference to Solver (Tools > References), VBA reports "Sub or Function not defined".', true, 'Solver\'s procedures are unknown without it.'],
  ['12', 'Solver works on the active sheet.', true, 'Activate the sheet first: Sheets("MinVar").Activate.'],
  ['12', 'MaxMinVal:=2 maximises the target cell.', false, '1 = max, 2 = min, 3 = a specific value.'],
  ['12', 'Relation:=3 in SolverAdd means >=.', true, '1 = <=, 2 = =, 3 = >=, 4 = integer, 5 = binary.'],
  ['12', 'The portfolio variance is linear in the weights, so Simplex LP is right.', false, 'It is quadratic: use GRG Nonlinear.'],
  ['12', 'SolverSolve UserFinish:=True runs without the result dialog, which is needed in loops.', true, 'False would show the dialog every time.'],
  ['12', 'SolverReset clears the old settings before a new setup.', true, 'Otherwise old constraints remain.'],
  ['12', 'With w ≥ 0, any target return can be reached on the efficient frontier.', false, 'Only returns between the smallest and the largest single return.'],
  ['13', '-2 ^ 2 is 4 in VBA.', false, 'VBA computes ^ before the minus: −4. Excel\'s =-2^2 gives 4.'],
  ['13', '"10" < "9" is True when both are text.', true, 'Text is compared character by character: "1" < "9".'],
  ['13', '"Report" = "report" is True in VBA.', false, 'Text comparison is case-sensitive.'],
  ['13', 'If 0.1 + 0.2 = 0.3 Then … is True.', false, 'Decimals are stored imprecisely: compare with a small tolerance.'],
  ['13', 'VBA\'s Round(2.5) and WorksheetFunction.Round(2.5, 0) give the same result.', false, 'VBA rounds halves to even (2), Excel rounds halves up (3).'],
  ['13', 'A variable set in sub A is available in sub B.', false, 'Variables only live in their own procedure: pass them as arguments.'],
];

// [chapter, command, meaning]
const CMDS: [string, string, string][] = [
  ['1', 'Option Explicit', 'forces Dim for every variable'],
  ['1', 'Option Base 1', 'makes arrays start at 1 by default'],
  ['1', 'Const rate As Double = 0.28', 'declares a value that cannot change'],
  ['1', 'MsgBox ("Total = " & total)', 'shows a message box'],
  ['1', 'InputBox("Name?")', 'asks the user for input and returns a String'],
  ['1', 'Debug.Print x', 'writes x to the Immediate window'],
  ['1', 'Int(7.9)', 'rounds down to a whole number: 7'],
  ['1', 'Round(2.5)', 'rounds halves to even: 2'],
  ['1', 'Sqr(252)', 'takes the square root'],
  ['1', 'CStr(3.14)', 'converts to text: "3.14"'],
  ['2', 'rng.ClearContents', 'deletes values and formulas but keeps the format'],
  ['2', 'rng.Clear', 'deletes values, formulas and formats'],
  ['2', 'Columns("A").AutoFit', 'adjusts the column width to the contents'],
  ['2', 'Cells(1, 1).CurrentRegion.Count', 'counts the cells of the block around A1'],
  ['2', 'ws.Cells(ws.Rows.Count, 1).End(xlUp).Row', 'gives the last filled row in column A'],
  ['2', 'c.Interior.Color = RGB(255, 0, 0)', 'colours the cell background red'],
  ['2', 'c.NumberFormat = "0.0%"', 'shows the number as a percentage with one decimal'],
  ['2', 'c.Borders.Weight = xlThick', 'draws a thick border'],
  ['2', 'Set ws = Nothing', 'releases the object reference'],
  ['2', 'ThisWorkbook.Save', 'saves the workbook'],
  ['3', 'Exit For', 'leaves the For loop immediately'],
  ['3', 'Exit Sub', 'ends the sub immediately'],
  ['3', 'For i = 10 To 1 Step -1', 'counts backwards from 10 to 1'],
  ['3', 'For Each c In rng', 'visits every cell of the range'],
  ['3', 'Do While Not EOF(1)', 'repeats until the end of file 1'],
  ['3', 'Do … Loop Until c', 'runs at least once and stops when c becomes true'],
  ['4', 'ReDim Preserve x(1 To n + 1)', 'enlarges the array and keeps its data'],
  ['4', 'UBound(a, 2)', 'gives the upper bound of the second dimension'],
  ['4', 'Split(s, ",")', 'cuts the text at the commas into a 0-based array'],
  ['4', 'InStr(s, ",")', 'gives the position of the first comma (0 if none)'],
  ['4', 'Mid(s, 2, 3)', 'takes 3 characters from position 2'],
  ['4', 'Len(s)', 'gives the number of characters'],
  ['4', 'Trim(s)', 'removes spaces at both ends'],
  ['4', 'Val("100.01")', 'turns text into a number, the point is the decimal sign'],
  ['4', 'WorksheetFunction.Transpose(arr)', 'turns a row array into a column (and back)'],
  ['5', 'F8', 'Step Into: runs one line'],
  ['5', 'F9', 'sets or removes a breakpoint'],
  ['5', 'F5', 'runs or continues the macro'],
  ['5', '?x in the Immediate window', 'shows the current value of x'],
  ['5', 'On Error Resume Next', 'skips errors from here on'],
  ['5', 'On Error GoTo 0', 'switches error skipping off again'],
  ['6', 'Call Tax_One(25000, 15, 3)', 'runs the sub with three arguments'],
  ['6', 'ByVal x As Double', 'passes a copy, the caller\'s variable stays unchanged'],
  ['6', 'Optional target As Double = 0', 'makes the argument optional with default 0'],
  ['6', 'Application.Volatile', 'makes a UDF recalculate on every recalculation'],
  ['6', 'Application.WorksheetFunction.StDev_S(col)', 'computes the sample standard deviation'],
  ['8', 'Randomize', 'seeds the random generator from the clock'],
  ['8', 'Rnd()', 'draws a uniform number in [0, 1)'],
  ['8', 'WorksheetFunction.RandBetween(1, 6)', 'draws a whole number from 1 to 6'],
  ['8', 'WorksheetFunction.NormInv(Rnd(), 0, 0.01)', 'draws a normal return with mean 0 and sd 1 %'],
  ['8', 'Application.Calculate', 'recalculates the workbook ("Calculate Now")'],
  ['9', 'WorksheetFunction.Covariance_S(x, y)', 'computes the sample covariance'],
  ['9', 'WorksheetFunction.Correl(x, y)', 'computes the correlation'],
  ['9', 'WorksheetFunction.Skew(x)', 'computes the skewness'],
  ['9', 'WorksheetFunction.Kurt(x)', 'computes the excess kurtosis'],
  ['9', 'WorksheetFunction.SumProduct(x, y)', 'computes Σ x·y, e.g. a weighted portfolio return'],
  ['9', 'WorksheetFunction.MMult(a, b)', 'multiplies two matrices'],
  ['9', 'WorksheetFunction.Percentile_Inc(x, 0.05)', 'gives the 5 % percentile, e.g. for VaR'],
  ['10', 'Application.DisplayAlerts = False', 'suppresses confirmation boxes'],
  ['10', 'Application.ScreenUpdating = False', 'stops redrawing the screen while the macro runs'],
  ['10', 'Sheets.Add(after:=Sheets(Sheets.Count))', 'adds a new sheet after the last one'],
  ['10', 'ws.ChartObjects.Add(200, 200, 400, 300)', 'adds a chart frame at left 200, top 200, 400 wide, 300 high'],
  ['10', '.SeriesCollection.NewSeries', 'adds a data series to the chart'],
  ['10', '.ChartType = xlColumnClustered', 'makes it a column chart'],
  ['11', 'Application.GetOpenFilename', 'opens a file dialog and returns the path as text'],
  ['11', 'Open p For Input As #1', 'opens the file for reading as number 1'],
  ['11', 'Open p For Append As #2', 'opens the file to add lines at the end'],
  ['11', 'Line Input #1, textline', 'reads one whole line into textline'],
  ['11', 'Print #2, "a,b,c"', 'writes one line into file 2'],
  ['11', 'Close #1', 'closes file 1'],
  ['11', 'FreeFile', 'gives a file number that is not in use'],
  ['12', 'Call SolverReset', 'clears the old Solver settings'],
  ['12', 'Call SolverOk(SetCell:="$B$6", MaxMinVal:=2, ByChange:="$B$2:$B$3")', 'minimises B6 by changing B2:B3'],
  ['12', 'Call SolverAdd(CellRef:="$B$7", Relation:=2, FormulaText:="1")', 'adds the constraint B7 = 1'],
  ['12', 'Call SolverSolve(UserFinish:=True)', 'solves without showing the result dialog'],
];

const factFam = (ch: string): QFam => ({ key: `k${ch}.facts`, chapter: ch, name: 'True or false', level: 1, w: 0.6, make() {
  const pool = FACTS.filter(f => f[0] === ch);
  const picked = shuffle([...pool]).slice(0, Math.min(3, pool.length));
  return {
    fam: `k${ch}.facts`, chapter: ch, level: 1, title: 'True or false?',
    prompt: '<p>Decide for each statement.</p>',
    parts: picked.map(f => tf(esc(f[1]), f[2])),
    explain: '<ul>' + picked.map(f => `<li><b>${f[2] ? 'True' : 'False'}:</b> ${esc(f[1])} ${esc(f[3])}</li>`).join('') + '</ul>',
  };
} });

const whatFam = (ch: string): QFam => ({ key: `k${ch}.what`, chapter: ch, name: 'What does … do?', level: 1, w: 0.8, make() {
  const pool = CMDS.filter(c => c[0] === ch);
  const [, cmd, mean] = pick(pool);
  const others = shuffle(CMDS.filter(c => c[2] !== mean).sort((a, b) => (a[0] === ch ? 0 : 1) - (b[0] === ch ? 0 : 1)).slice(0, 12)).map(c => esc(c[2]));
  return {
    fam: `k${ch}.what`, chapter: ch, level: 1, title: 'What does it do?',
    prompt: `<p>What does ${code(cmd)} do?</p>`,
    parts: [mcHtml('', esc(mean), others)],
    explain: `<p>${code(cmd)} ${esc(mean)}.</p>`,
  };
} });

/* ---------------------------------------------------------------- generated: operators and types (1, 13) */
const kOps: QFam = { key: 'k1.ops', chapter: '1', name: 'Operators: +, &, integer division, Mod, ^', level: 1, make() {
  const a = ri(2, 9), b = ri(2, 9), c = ri(10, 30), d = ri(3, 7);
  const items: [string, string][] = [
    [`"${a}" & ${b}`, '& always joins as text.'],
    [`"${a}" + ${b}`, '+ adds if one side is a number and the text looks like a number.'],
    [`"${a}" + "${b}"`, 'Two strings: + joins them.'],
    [`${c} \\ ${d}`, '\\ is integer division: it cuts off the decimals.'],
    [`${c} Mod ${d}`, 'Mod gives the remainder.'],
    [`-${c} Mod ${d}`, 'Mod keeps the sign of the left number.'],
    [`-${a} ^ 2`, 'VBA computes ^ before the minus.'],
    [`${c} / ${d * 2}`, '/ is ordinary division.'],
    [`${a} + ${b} & ${a}`, '+ binds before &: first the sum, then joined with the text.'],
    [`${a} * 2 ^ 2`, '^ binds before *.'],
  ];
  const [expr, why] = pick(items);
  const out = printed(sub(`Debug.Print ${expr}`))[0];
  const alts = [String(a) + String(b), String(a + b), String(Math.trunc(c / d)), vb(rd(c / d, 4)), String(c % d), String(-(c % d)), String(a * a), String(-a * a), String(a + b) + String(a), String(a * 4), String(a * 2 * a * 2), 'Type mismatch (error 13)'];
  return {
    fam: 'k1.ops', chapter: '1', level: 1, title: 'What does Debug.Print show?',
    prompt: '<p>What does this line print in the Immediate window?</p>', src: `Debug.Print ${expr}`,
    parts: [mc('', out, alts.filter(x => x !== out))],
    explain: `<p>${code(expr)} gives ${code(out)}. ${esc(why)}</p>`,
  };
} };

const kTypes: QFam = { key: 'k1.types', chapter: '1', name: 'Data types: what is stored?', level: 2, make() {
  const h = ri(1, 20) + 0.5;
  const big = ri(33, 60) * 1000;
  const cases: [string, string, string][] = [
    [`Dim n As Long\nn = ${vb(h)}\nDebug.Print n`, '', 'Long rounds halves to the even number (banker\'s rounding).'],
    [`Dim n As Integer\nn = ${big}\nDebug.Print n`, '', 'Integer only goes up to 32,767.'],
    ['Dim a, b As Double\nDebug.Print TypeName(a), TypeName(b)', '', 'As only applies to the name right before it: a is an empty Variant.'],
    [`Dim s As String\ns = ${vb(rd(1 + Math.random() * 9, 2))}\nDebug.Print TypeName(s)`, '', 'A String accepts numbers and stores them as text.'],
    ['Dim x As Double\nx = Cells(1, 1)\nDebug.Print x', '', 'An empty cell gives 0 in a Double, without an error.'],
    [`Dim x As Double\nx = "pending"\nDebug.Print x`, '', 'Text that does not look like a number cannot go into a Double.'],
    [`x = ${ri(2, 9)}\nDebug.Print Hello & x`, '', 'Without quotes, Hello is a new, empty variable.'],
  ];
  const [body, , why] = pick(cases);
  const r = run(sub(body));
  const right = r.err ? errLabel(r.err) : r.out.join(' | ').trim().replace(/\s+/g, ' ');
  const wrong = ['0', String(Math.floor(h)), String(Math.ceil(h)), vb(h), 'Run-time error 6: Overflow', 'Run-time error 13: Type mismatch', 'Double Double', 'Empty Double', 'Variant Double', 'String', 'Double', String(big), 'Hello', 'Compile error: Variable not defined'];
  return {
    fam: 'k1.types', chapter: '1', level: 2, title: 'What happens?',
    prompt: '<p>What does this code print, or which error stops it?</p>', src: sub(body),
    parts: [mc('', right, wrong.filter(w => w.replace(/\s+/g, ' ') !== right))],
    explain: `<p>Result: ${code(right)}. ${esc(why)}</p>`,
  };
} };

/* ---------------------------------------------------------------- 2 cells */
const kCells: QFam = { key: 'k2.cells', chapter: '2', name: 'Cells(row, col) and addresses', level: 1, make() {
  const r = ri(1, 20), c = ri(1, 12);
  if (Math.random() < 0.5) return {
    fam: 'k2.cells', chapter: '2', level: 1, title: 'Which cell?',
    prompt: `<p>Which cell is ${code(`Cells(${r}, ${c})`)}? Answer with its address, e.g. ${code('C7')}.</p>`,
    parts: [{ k: 'text', label: '', ans: [A1(r, c)] }],
    explain: `<p>Cells takes the row first and the column second: row ${r}, column ${c} = ${A1(r, c)}. ${c !== r ? `(${A1(c, r)} would be Cells(${c}, ${r}).)` : ''}</p>`,
  };
  const n = ri(2, 4), sc = ri(2, 4), tc = ri(6, 9), tr = ri(1, 4);
  const src = `For i = 1 To ${n}\n    Cells(i + ${tr}, ${tc}) = Cells(2, i + ${sc - 1})\nNext i`;
  const from = A1(2, sc) + ':' + A1(2, sc + n - 1), to = A1(tr + 1, tc) + ':' + A1(tr + n, tc);
  return {
    fam: 'k2.cells', chapter: '2', level: 1, title: 'What does the loop copy?',
    prompt: '<p>Which range is copied where?</p>', src,
    parts: [mc('', `${from} → ${to}`, [`${A1(sc, 2)}:${A1(sc + n - 1, 2)} → ${to}`, `${from} → ${A1(tc, tr + 1)}:${A1(tc, tr + n)}`, `${from} → ${A1(tr, tc)}:${A1(tr + n - 1, tc)}`, `${A1(2, sc - 1)}:${A1(2, sc + n - 2)} → ${to}`])],
    explain: `<p>The source moves along row 2 (columns ${sc}…${sc + n - 1} = ${from}), the target down column ${tc} (rows ${tr + 1}…${tr + n} = ${to}).</p>`,
  };
} };

const SETQ: [string, string, string][] = [
  ['Dim ws As Worksheet\nws = Sheets("Sheet1")', 'Run-time error 91: Object variable or With block variable not set', 'An object variable needs Set.'],
  ['Dim c As Range\nSet c = Range("A1")\nc.Value = 99', 'A1 becomes 99', 'c is a reference to A1: changing c.Value changes the cell.'],
  ['Dim v As Variant\nv = Range("A1")\nv = 99', 'A1 does not change', 'Without Set, v holds a copy of the value.'],
  ['Dim colour As Long\nSet colour = RGB(255, 0, 0)', 'Compile error: Object required', 'Set only works with objects; a colour is a number. With a declared type VBA reports it at the start.'],
  ['Dim x\nSet x = 5', 'Run-time error 424: Object required', 'Set only works with objects.'],
  ['Dim v\nv = Range("A1")\nv.Value = 1', 'Run-time error 424: Object required', 'v holds a copied value, not the cell.'],
  ['Dim ws As Worksheet\nSet ws = Sheets("Sheet1")\nws.Cells(1, 1) = 5', 'A1 becomes 5', 'Correct: Set links ws to the sheet.'],
];
const kSet: QFam = { key: 'k2.set', chapter: '2', name: 'Set or not?', level: 2, make() {
  const [body, right, why] = pick(SETQ);
  return {
    fam: 'k2.set', chapter: '2', level: 2, title: 'Set or not?',
    prompt: '<p>What happens?</p>', src: body,
    parts: [mc('', right, SETQ.map(s => s[1]).concat(['Compile error: Expected: =', 'Nothing happens']))],
    explain: `<p>${esc(right)}. ${esc(why)} Rule: a value (number, text, colour) is assigned with =, an object (sheet, range, chart) with Set.</p>`,
  };
} };

/* ---------------------------------------------------------------- 3 loops and If */
const kFor: QFam = { key: 'k3.for', chapter: '3', name: 'Trace a For loop', level: 1, make() {
  const neg = Math.random() < 0.35;
  const st = neg ? -pick([1, 2, 3]) : pick([1, 1, 2, 3]);
  const s = neg ? ri(4, 12) : ri(0, 5), e = neg ? s - ri(0, 9) : s + ri(-1, 10);
  const src = sub(`Dim i As Long, n As Long\nFor i = ${s} To ${e}${st !== 1 ? ' Step ' + st : ''}\n    n = n + 1\nNext i\nDebug.Print n, i`);
  const [n, i] = printed(src)[0].split(/\s+/).map(Number);
  return {
    fam: 'k3.for', chapter: '3', level: 1, title: 'Trace the loop',
    prompt: '<p>How many times does the body run, and what is i after the loop?</p>', src,
    parts: [{ k: 'num', label: 'passes n', ans: n }, { k: 'num', label: 'i after the loop', ans: i }],
    explain: `<p>Passes = Int((end − start) / Step) + 1 = ${n}${n === 0 ? ' (the start is already past the end)' : ''}. Next adds the step before it checks, so i stops at the first value outside the range: ${i}.</p>`,
  };
} };

const kIf: QFam = { key: 'k3.if', chapter: '3', name: 'Which branch runs?', level: 1, make() {
  const hi = pick([0.08, 0.1, 0.12]), lo = pick([0.01, 0.02, 0.03]), wrongOrder = Math.random() < 0.4;
  const x = pick([hi, lo, rd(hi + 0.02, 2), rd(lo + 0.01, 2), -lo, 0, rd(-lo - 0.02, 2)]);
  const conds = wrongOrder ? [[`ret > ${vb(lo)}`, 'Buy'], [`ret > ${vb(hi)}`, 'Strong Buy']] : [[`ret > ${vb(hi)}`, 'Strong Buy'], [`ret > ${vb(lo)}`, 'Buy']];
  const src = sub(`Dim ret As Double\nret = ${vb(x)}\nIf ${conds[0][0]} Then\n    Debug.Print "${conds[0][1]}"\nElseIf ${conds[1][0]} Then\n    Debug.Print "${conds[1][1]}"\nElseIf ret < -${vb(lo)} Then\n    Debug.Print "Sell"\nElse\n    Debug.Print "Hold"\nEnd If`);
  const out = printed(src)[0];
  return {
    fam: 'k3.if', chapter: '3', level: 1, title: 'Which branch runs?',
    prompt: '<p>What does the code print?</p>', src,
    parts: [mc('', out, ['Strong Buy', 'Buy', 'Sell', 'Hold', 'Strong Buy and Buy'])],
    explain: `<p>${code(out)}. The conditions are checked from top to bottom and only the first true branch runs. ${wrongOrder ? 'Here the broader test comes first, so "Strong Buy" can never be reached. ' : ''}> excludes the boundary.</p>`,
  };
} };

const kLoops: QFam = { key: 'k3.loops', chapter: '3', name: 'Nested loops, Do loops, Exit For', level: 2, make() {
  const v = ri(0, 3);
  if (v === 0) {
    const a = ri(2, 5), b = ri(2, 4), m = pick(['i * j', 'i + j', '1', 'j']);
    const src = sub(`Dim i As Long, j As Long, x As Long\nFor i = 1 To ${a}\n    For j = 1 To ${b}\n        x = x + ${m}\n    Next j\nNext i\nDebug.Print x`);
    const x = Number(printed(src)[0]);
    return { fam: 'k3.loops', chapter: '3', level: 2, title: 'Nested loops', prompt: '<p>What does the code print?</p>', src, parts: [{ k: 'num', label: 'x', ans: x }], explain: `<p>The inner loop runs completely for each outer value: ${a} × ${b} = ${a * b} passes of the body, adding ${m} each time. x = ${x}.</p>` };
  }
  if (v === 1) {
    const vals = Array.from({ length: 6 }, () => pick([ri(10, 60), -ri(5, 40)]));
    const T = ri(60, 140);
    const src = sub(`Dim i As Long, total As Double\nFor i = 1 To 6\n    If Cells(i, 1) > 0 Then total = total + Cells(i, 1)\n    If total >= ${T} Then Exit For\nNext i\nDebug.Print total, i`);
    const [tot, i] = printed(src, Object.fromEntries(vals.map((x, k) => ['A' + (k + 1), x])))[0].split(/\s+/).map(Number);
    return { fam: 'k3.loops', chapter: '3', level: 2, title: 'Sum until the target', prompt: `<p>A1:A6 hold ${vals.join(', ')}. What does the code print?</p>`, src, parts: [{ k: 'num', label: 'total', ans: tot }, { k: 'num', label: 'i', ans: i }], explain: `<p>Negative values are skipped; Exit For leaves the loop as soon as the total reaches ${T}. ${i <= 6 ? `That happens at i = ${i}, and i keeps that value.` : 'The target is never reached, so the loop runs to the end and i is 7.'} total = ${vb(tot)}.</p>` };
  }
  if (v === 2) {
    const x0 = ri(1, 8), lim = ri(5, 60), k = pick([2, 3]);
    const pre = Math.random() < 0.5;
    const src = sub(`Dim x As Long, n As Long\nx = ${x0}\n${pre ? `Do While x < ${lim}\n    x = x * ${k}\n    n = n + 1\nLoop` : `Do\n    x = x * ${k}\n    n = n + 1\nLoop Until x >= ${lim}`}\nDebug.Print n, x`);
    const [n, x] = printed(src)[0].split(/\s+/).map(Number);
    return { fam: 'k3.loops', chapter: '3', level: 2, title: 'Do loop', prompt: '<p>How many passes, and what is x at the end?</p>', src, parts: [{ k: 'num', label: 'n', ans: n }, { k: 'num', label: 'x', ans: x }], explain: `<p>${pre ? 'Do While tests before the body, so it may run zero times.' : 'Do … Loop Until tests after the body, so it runs at least once.'} x is multiplied by ${k} until it reaches ${lim}: n = ${n}, x = ${x}.</p>` };
  }
  const a = ri(3, 6), s = pick(['AA', 'A', 'xy']);
  const src = sub(`Dim i As Long, x As String\nx = "${s}"\nFor i = ${a} To 0 Step -2\n    x = x & x\nNext i\nDebug.Print Len(x), i`);
  const [len, i] = printed(src)[0].split(/\s+/).map(Number);
  return { fam: 'k3.loops', chapter: '3', level: 2, title: 'Backwards with Step', prompt: '<p>What are Len(x) and i at the end?</p>', src, parts: [{ k: 'num', label: 'Len(x)', ans: len }, { k: 'num', label: 'i', ans: i }], explain: `<p>i takes ${Array.from({ length: Math.floor(a / 2) + 1 }, (_, k) => a - 2 * k).join(', ')}; each pass doubles x, so its length is ${s.length} · 2^${Math.floor(a / 2) + 1} = ${len}. After the loop i is the first value outside: ${i}.</p>` };
} };

/* ---------------------------------------------------------------- 4 strings and arrays */
const kStr: QFam = { key: 'k4.str', chapter: '4', name: 'String functions', level: 1, make() {
  const words = ['Portfolio', 'Lisbon', 'Sharpe', 'EURUSD', 'NVDA_2024Q3', '2025-01-01', 'Catolica', 'returns'];
  const w = pick(words), L = w.length, p = ri(1, Math.max(1, L - 3)), n = ri(1, 3);
  const line = `2025-01-01T09:30:0${ri(0, 9)},${vb(rd(90 + Math.random() * 20, 1))},${vb(rd(50 + Math.random() * 20, 1))},${vb(rd(200 + Math.random() * 60, 1))}`;
  const items: [string, string][] = [
    [`Len("${w}")`, 'Len counts the characters.'],
    [`Mid("${w}", ${p}, ${n})`, `Mid takes ${n} character(s) from position ${p} (counting from 1).`],
    [`Left("${w}", ${n + 1})`, 'Left takes characters from the start.'],
    [`Right("${w}", ${n + 1})`, 'Right takes characters from the end.'],
    [`InStr("${w}", "${w[p]}")`, 'InStr gives the position of the first match, counting from 1.'],
    [`InStr("${w}", "z")`, 'InStr gives 0 when there is no match.'],
    [`UBound(Split("${line}", ","))`, 'Split starts at index 0: n pieces give UBound n − 1.'],
    [`Split("${line}", ",")(${ri(1, 3)})`, 'Split counts from 0; element 0 is the timestamp.'],
    [`Val("${vb(rd(Math.random() * 100, 2))}abc")`, 'Val reads digits until the first character that does not fit.'],
    [`UCase(Left("${w}", 3))`, 'UCase turns the text into capitals.'],
  ];
  const [expr, why] = pick(items);
  const out = printed(sub(`Debug.Print ${expr}`))[0];
  return {
    fam: 'k4.str', chapter: '4', level: 1, title: 'String functions',
    prompt: `<p>What does ${code('Debug.Print ' + expr)} show? Type the output without quotes.</p>`,
    parts: [{ k: 'text', label: '', ans: [out] }],
    explain: `<p>${code(out)}. ${esc(why)}</p>`,
  };
} };

const kBounds: QFam = { key: 'k4.bounds', chapter: '4', name: 'Array bounds: 0 or 1?', level: 2, make() {
  const n = ri(3, 9), r = ri(2, 12), c = ri(2, 6);
  const items: [string, string, string][] = [
    [`Dim a(${n}) As Double\nDebug.Print UBound(a) - LBound(a) + 1`, `${n + 1}`, 'Without a lower bound the index starts at 0.'],
    [`Dim a(1 To ${n}) As Double\nDebug.Print UBound(a) - LBound(a) + 1`, `${n}`, 'Explicit bounds: 1 To n has n elements.'],
    [`Dim v As Variant\nv = Range("A1:${A1(r, c)}").Value\nDebug.Print UBound(v, 1), UBound(v, 2)`, `${r} ${c}`, 'A range array is 2D and starts at 1: (1 To rows, 1 To columns).'],
    [`Dim a As Variant\na = Array(${Array.from({ length: n }, (_, k) => '"' + String.fromCharCode(97 + k) + '"').join(', ')})\nDebug.Print LBound(a), UBound(a)`, `0 ${n - 1}`, 'Array(…) starts at 0 (unless Option Base 1).'],
  ];
  const [body, right, why] = pick(items);
  const out = printed(sub(body))[0].split(/\s+/).join(' ');
  if (out !== right) throw new Error('bounds mismatch ' + out + ' vs ' + right);
  const nums = out.split(' ').map(Number);
  return {
    fam: 'k4.bounds', chapter: '4', level: 2, title: 'Array bounds',
    prompt: '<p>What does the code print?</p>', src: sub(body),
    parts: nums.map((x, k) => ({ k: 'num' as const, label: nums.length > 1 ? ['first value', 'second value'][k] : '', ans: x })),
    explain: `<p>${code(out)}. ${esc(why)}</p>`,
  };
} };

/* ---------------------------------------------------------------- 5 which line is wrong */
type Inj = { find: RegExp; to: (m: RegExpExecArray) => string; why: string };
const PROGRAMS: (() => { body: string; sheet: Record<string, number | string> })[] = [
  () => { const n = ri(4, 7); return { sheet: Object.fromEntries(Array.from({ length: n }, (_, k) => ['B' + (k + 1), ri(10, 200)])), body: `Sub Main()\n    Dim prices(1 To ${n}) As Double\n    Dim i As Long, total As Double\n    For i = 1 To ${n}\n        prices(i) = Cells(i, 2)\n        If prices(i) > 100 Then\n            total = total + prices(i)\n        End If\n    Next i\n    Cells(1, 4) = total * 0.5\nEnd Sub` }; },
  () => ({ sheet: { A1: 'x' }, body: `Sub Main()\n    Dim ws As Worksheet\n    Dim i As Long\n    Set ws = Worksheets("Sheet1")\n    For i = 1 To ${ri(3, 6)}\n        ws.Cells(i + 1, 1) = i * 0.25\n    Next i\n    ws.Cells(1, 2) = Sqr(ws.Cells(2, 1))\nEnd Sub` }),
  () => ({ sheet: {}, body: `Sub Main()\n    Dim s As String, parts() As String\n    s = "2025-01-01T09:30:00,100.5,60.2"\n    parts = Split(s, ",")\n    If UBound(parts) = 2 Then\n        Cells(1, 1) = Val(parts(1)) * 1.5\n    End If\n    Call Report(Cells(1, 1), 2)\nEnd Sub\n\nSub Report(x As Variant, r As Long)\n    Cells(r, 1) = x\nEnd Sub` }),
];
const INJ: Inj[] = [
  { find: /^(\s*If .*) Then$/m, to: m => m[1], why: 'After the If condition Then is missing.' },
  { find: /^(\s*\w[\w(). ]* = [^\n"]*?)(\d+)\.(\d+)/m, to: m => m[1] + m[2] + ',' + m[3], why: 'VBA always writes decimals with a point; the comma separates arguments.' },
  { find: /^(\s*)Next i$/m, to: m => m[1] + 'Next j', why: 'Next must name the same variable as its For.' },
  { find: /^(\s*)Set ws = /m, to: m => m[1] + 'ws = ', why: 'An object variable needs Set; without it ws stays Nothing.' },
  { find: /^(\s*)For i = 1 To (\d+)$/m, to: m => `${m[1]}For i = 1 To ${+m[2] + 1}`, why: 'The loop runs one step past the end of the array or data.' },
  { find: /Worksheets\("Sheet1"\)/, to: () => 'Worksheets("Sheet 1")', why: 'There is no sheet with exactly that name.' },
  { find: /^(\s*)Call Report\((.*)\)$/m, to: m => `${m[1]}Report(${m[2]})`, why: 'Without Call, several arguments must not stand in brackets.' },
  { find: /^(\s*)Cells\(i, 2\)/m, to: m => m[1] + 'Cells(i - 1, 2)', why: 'Row 0 does not exist.' },
  { find: /^(\s*)prices\(i\) = Cells\(i, 2\)$/m, to: m => `${m[1]}prices(i) = Cells(i - 1, 2)`, why: 'For i = 1 this reads row 0, which does not exist.' },
  { find: /Sqr\(ws\.Cells\(2, 1\)\)/, to: () => 'Sqr(-ws.Cells(2, 1))', why: 'The square root of a negative number is an invalid call.' },
  { find: /^(\s*)Dim i As Long, total As Double$/m, to: m => `${m[1]}Dim i As Long, total As Double, i As Long`, why: 'i is declared twice.' },
];
const kBug: QFam = { key: 'k5.bug', chapter: '5', name: 'Which line is wrong?', level: 2, make() {
  for (let t = 0; t < 40; t++) {
    const p = pick(PROGRAMS)(), inj = pick(INJ);
    const m = inj.find.exec(p.body);
    if (!m) continue;
    const src = p.body.slice(0, m.index) + inj.to(m) + p.body.slice(m.index + m[0].length);
    const line = p.body.slice(0, m.index + (m[0].match(/^\s*/)?.[0].length ?? 0)).split('\n').length;
    const r = run(src, p.sheet);
    if (!r.err) continue;
    const right = errLabel(r.err);
    const pool = ['Compile error: Expected: Then or GoTo', 'Compile error: Expected: end of statement', 'Compile error: Invalid Next control variable reference', 'Run-time error 91: Object variable or With block variable not set', 'Run-time error 9: Subscript out of range', 'Compile error: Expected: =', 'Run-time error 1004: Application-defined or object-defined error', 'Run-time error 5: Invalid procedure call or argument', 'Compile error: Duplicate declaration in current scope', 'Run-time error 13: Type mismatch', 'Run-time error 11: Division by zero', 'Compile error: Variable not defined'];
    return {
      fam: 'k5.bug', chapter: '5', level: 2, title: 'Which line is wrong?',
      prompt: '<p>This macro stops with an error. Click the line that contains the mistake, then pick the message VBA shows.</p>', src,
      parts: [{ k: 'line', label: 'wrong line', correct: line }, mc('message', right, pool)],
      explain: `<p>Line ${line}: ${esc(inj.why)} VBA reports ${code(right)}${r.err.line && r.err.line !== line ? ` and highlights line ${r.err.line}` : ''}. ${r.err.kind === 'compile' ? 'A compile error stops the macro before any line runs.' : 'A run-time error stops at that line; everything before it has already happened.'}</p>`,
    };
  }
  throw new Error('no bug question');
} };

// [situation, error number, why]
const ERRS: [string, number, string][] = [
  ['prices(4) with Dim prices(1 To 3)', 9, 'Index outside the bounds: Subscript out of range.'],
  ['Worksheets("Price") when the sheet is called "Prices"', 9, 'No sheet with exactly that name.'],
  ['x / 0 with x = 5', 11, 'Division by zero.'],
  ['Dim n As Integer: n = 40000', 6, 'Overflow: Integer only goes up to 32,767.'],
  ['Dim x As Double: x = "pending"', 13, 'Type mismatch: the text is not a number.'],
  ['Dim ws As Worksheet: ws = Sheets("Sheet1")', 91, 'Set forgotten: the object variable is still Nothing.'],
  ['Set x = 5', 424, 'Object required: Set only works with objects.'],
  ['Sheets("Report").Value = 5', 438, 'A sheet has no .Value property.'],
  ['Cells(0, 1) = 5', 1004, 'Row 0 does not exist: Excel refuses.'],
  ['Sqr(-0.04)', 5, 'Invalid procedure call: no square root of a negative number.'],
  ['Line Input #2, t without opening file #2', 52, 'Bad file name or number.'],
  ['Open p For Input As #1 twice without Close', 55, 'File already open.'],
  ['Line Input #1 after the last line', 62, 'Input past end of file.'],
  ['WorksheetFunction.NormInv(0, 0, 0.01)', 1004, 'Excel\'s function gets invalid data ("Unable to get the NormInv property").'],
  ['a second sheet named "Report"', 1004, 'Sheet names must be unique.'],
];
const kErr: QFam = { key: 'k5.errnum', chapter: '5', name: 'Which error number?', level: 1, make() {
  const [sit, num, why] = pick(ERRS);
  const nums = [5, 6, 9, 11, 13, 52, 55, 62, 91, 424, 438, 1004];
  return {
    fam: 'k5.errnum', chapter: '5', level: 1, title: 'Which run-time error?',
    prompt: `<p>Which error number stops the code here?</p><p>${code(sit)}</p>`,
    parts: [mc('', String(num), nums.map(String))],
    explain: `<p>Error ${num}. ${esc(why)}</p>`,
  };
} };

/* ---------------------------------------------------------------- 6 ByRef, Call */
const kByref: QFam = { key: 'k6.byref', chapter: '6', name: 'ByRef and ByVal', level: 3, make() {
  const p = ri(1, 6), q = ri(2, 4), a0 = ri(2, 9), byval = Math.random() < 0.35;
  const src = `Function transform(${byval ? 'ByVal ' : ''}x As Double) As Double\n    x = x + ${p}\n    transform = x * ${q}\nEnd Function\n\nSub Main()\n    Dim a As Double, b As Double, c As Double\n    a = ${a0}\n    b = transform(a)\n    c = transform(transform(a))\n    Debug.Print a, b, c\nEnd Sub`;
  const [a, b, c] = printed(src)[0].split(/\s+/).map(Number);
  return {
    fam: 'k6.byref', chapter: '6', level: 3, title: byval ? 'ByVal: a copy' : 'ByRef: the original',
    prompt: '<p>What are a, b and c at the end?</p>', src,
    parts: [{ k: 'num', label: 'a', ans: a }, { k: 'num', label: 'b', ans: b }, { k: 'num', label: 'c', ans: c }],
    explain: byval
      ? `<p>ByVal passes a copy: a stays ${a0}. b = (${a0} + ${p}) · ${q} = ${b}; c = ((${b} + ${p}) · ${q}) with the inner result = ${c}.</p>`
      : `<p>ByRef (the default) passes the variable itself: the first call raises a to ${a0 + p}, b = ${b}. The inner call of the second line raises a again to ${a0 + 2 * p} and returns ${(a0 + 2 * p) * q}; the outer call gets that result as an expression, i.e. a copy: c = (${(a0 + 2 * p) * q} + ${p}) · ${q} = ${c}. a = ${a}.</p>`,
  };
} };

const kCall: QFam = { key: 'k6.call', chapter: '6', name: 'Calling subs with arguments', level: 2, make() {
  const r = ri(2, 20), c = ri(2, 8), fee = ri(1, 20) * 10;
  const right = `Call write_fee(${fee}, ${r}, ${c})`;
  const wrong = [`Call write_fee(${fee}, ${c}, ${r})`, `write_fee(${fee}, ${r}, ${c})`, `Call write_fee(${r}, ${c}, ${fee})`, `Call write_fee ${fee}, ${r}, ${c}`];
  return {
    fam: 'k6.call', chapter: '6', level: 2, title: 'Which call is right?',
    prompt: `<p>${code('Sub write_fee(fee As Double, out_row As Long, out_col As Long)')} writes the fee into the cell (out_row, out_col). Which call writes ${fee} into <b>${A1(r, c)}</b>?</p>`,
    parts: [mc('', right, wrong)],
    explain: `<p>${A1(r, c)} is row ${r}, column ${c}. Arguments are matched by position: (fee, row, column). With Call the arguments need brackets; without Call two arguments in brackets are a syntax error (write_fee ${fee}, ${r}, ${c} would work).</p>`,
  };
} };

/* ---------------------------------------------------------------- 7 tax by hand */
const kTax: QFam = { key: 'k7.tax', chapter: '7', name: 'Progressive tax by hand', level: 2, make() {
  const ups = distinct(3, 5, 40).sort((a, b) => a - b).map(x => x * 1000), rates = distinct(4, 10, 45).sort((a, b) => a - b);
  const lows = [0, ...ups], highs = [...ups, 1e9];
  const inc = pick([ups[0], ups[1] + ri(1, 20) * 100, ups[2] + ri(1, 40) * 500, ri(1, ups[0] / 1000 - 1) * 1000]);
  let tax = 0; for (let i = 0; i < 4; i++) if (inc > lows[i]) tax += (Math.min(inc, highs[i]) - lows[i]) * rates[i] / 100;
  const row = lows.findIndex((l, i) => inc > l && inc <= highs[i]);
  return {
    fam: 'k7.tax', chapter: '7', level: 2, title: 'Tax by hand',
    prompt: `<p>Brackets: ${lows.map((l, i) => `${vb(l)}–${i < 3 ? vb(highs[i]) : '∞'} at ${rates[i]} %`).join(', ')}. Each rate applies only to the part of the income inside its bracket.</p><p>What is the tax on an income of ${vb(inc)}, and in which bracket (1–4) does the overwrite–read–restore macro write the income?</p>`,
    parts: [{ k: 'num', label: 'tax', ans: rd(tax, 4) }, { k: 'num', label: 'bracket', ans: row + 1 }],
    explain: `<p>${lows.map((l, i) => inc > l ? `${vb(Math.min(inc, highs[i]) - l)} · ${rates[i]} %` : '').filter(Boolean).join(' + ')} = ${vb(rd(tax, 2))}. The macro finds the first upper limit ≥ income (row ${row + 1}${inc === highs[row] ? ', exactly on its limit: <= keeps it there' : ''}), overwrites it with the income and reads the cumulative tax of that row, then restores the limit.</p>`,
  };
} };

/* ---------------------------------------------------------------- 8 simulation */
const kSim: QFam = { key: 'k8.sim', chapter: '8', name: 'Random numbers and NormInv', level: 2, make() {
  const v = ri(0, 3);
  if (v === 0) {
    const a = pick([-2, -1, -0.05, 0, 2]), w = pick([1, 3, 4, 6, 0.1]);
    return { fam: 'k8.sim', chapter: '8', level: 2, title: 'Uniform draws', prompt: `<p>Which formula draws uniformly from [${vb(a)}, ${vb(rd(a + w, 2))})?</p>`, parts: [mc('', `Rnd() * ${vb(w)} + (${vb(a)})`, [`Rnd() * ${vb(rd(a + w, 2))} + (${vb(a)})`, `Rnd() * ${vb(w)}`, `(Rnd() + (${vb(a)})) * ${vb(w)}`, `Rnd() * (${vb(a)}) + ${vb(w)}`])], explain: `<p>Rnd() · (b − a) + a with width b − a = ${vb(w)}. In a cell: =RAND()*${vb(w)}${a < 0 ? '' : '+'}${vb(a)}.</p>` };
  }
  if (v === 1) {
    const mu = pick([0, 0.0005, 0.05, 0.1]), sd = pick([0.01, 0.02, 0.15, 0.2]), p = pick([0.975, 0.025, 0.5]);
    const z = p === 0.5 ? 0 : p > 0.5 ? 1.96 : -1.96;
    return { fam: 'k8.sim', chapter: '8', level: 2, title: 'NormInv', prompt: `<p>About what does ${code(`WorksheetFunction.NormInv(${p}, ${vb(mu)}, ${vb(sd)})`)} return?</p>`, parts: [{ k: 'num', label: '', ans: rd(mu + z * sd, 6), tol: 0.02 }], explain: `<p>NormInv(p, mean, sd) = mean + z · sd with z = ${z} for p = ${p}: ${vb(mu)} ${z < 0 ? '−' : '+'} ${Math.abs(z)} · ${vb(sd)} ≈ ${vb(rd(mu + z * sd, 4))}.</p>` };
  }
  if (v === 2) {
    const rho = pick([0.2, 0.3, 0.5, 0.6, 0.8]);
    return { fam: 'k8.sim', chapter: '8', level: 2, title: 'Correlated returns', prompt: `<p>Assets 2–5 are built as r_j = ${vb(rho)} · r₁ + √(1 − ${vb(rho)}²) · ε_j with independent shocks. What is the correlation between asset 2 and asset 3?</p>`, parts: [{ k: 'num', label: 'ρ₂₃', ans: rd(rho * rho, 4) }], explain: `<p>They only share asset 1's shock: ρ · ρ = ${vb(rd(rho * rho, 4))}. √(1 − ρ²) keeps each volatility at the level of asset 1.</p>` };
  }
  const lo = ri(1, 3), hi = lo + ri(2, 7);
  return { fam: 'k8.sim', chapter: '8', level: 2, title: 'Random whole numbers', prompt: `<p>Which expression returns a whole number from ${lo} to ${hi}, both included, with equal probability?</p>`, parts: [mc('', `Int((${hi} - ${lo} + 1) * Rnd() + ${lo})`, [`Int((${hi} - ${lo}) * Rnd() + ${lo})`, `Round((${hi} - ${lo}) * Rnd() + ${lo})`, `Int(${hi} * Rnd() + ${lo})`, `Rnd() * ${hi} + ${lo}`])], explain: `<p>There are ${hi - lo + 1} values; Int((hi − lo + 1) · Rnd() + lo) maps [0, 1) onto them evenly. WorksheetFunction.RandBetween(${lo}, ${hi}) does the same.</p>` };
} };

/* ---------------------------------------------------------------- 9 statistics */
const kStats: QFam = { key: 'k9.stats', chapter: '9', name: 'Sharpe, Sortino, matrix counts', level: 2, make() {
  const v = ri(0, 2);
  if (v === 0) {
    const m = rd(ri(2, 12) / 10000, 5), s = rd(ri(6, 20) / 1000, 4), rf = pick([0, 0.02, 0.03]);
    const sh = Math.sqrt(252) * (m - rf / 252) / s;
    return { fam: 'k9.stats', chapter: '9', level: 2, title: 'Sharpe ratio', prompt: `<p>Daily returns have a mean of ${vb(m)} and a sample standard deviation of ${vb(s)}. The risk-free rate is ${vb(rf)} per year. What does ${code('sharpe_ratio')} (√252 · (mean − rf/252) / sd) return?</p>`, parts: [{ k: 'num', label: 'Sharpe', ans: rd(sh, 6), tol: 0.02 }], explain: `<p>rf per day = ${vb(rf)} / 252 = ${vb(rd(rf / 252, 6))}. √252 · (${vb(m)} − ${vb(rd(rf / 252, 6))}) / ${vb(s)} = ${vb(rd(sh, 3))}.</p>` };
  }
  if (v === 1) {
    const r = Array.from({ length: 5 }, () => rd(ri(-30, 30) / 1000, 3)), T = 0;
    if (!r.some(x => x < T)) r[0] = -0.01;
    const dd = Math.sqrt(r.reduce((a, x) => a + (x < T ? (x - T) ** 2 : 0), 0) / r.length), m = r.reduce((a, b) => a + b, 0) / r.length;
    return { fam: 'k9.stats', chapter: '9', level: 2, title: 'Sortino ratio', prompt: `<p>Returns: ${r.map(vb).join(', ')}. Target 0. What is the Sortino ratio (mean − target) / √(Σ min(r − target, 0)² / N)?</p>`, parts: [{ k: 'num', label: 'Sortino', ans: rd(m / dd, 6), tol: 0.02 }], explain: `<p>Downside deviation over all N = 5 returns: √(${r.filter(x => x < 0).map(x => vb(x) + '²').join(' + ')} / 5) = ${vb(rd(dd, 5))}. Mean = ${vb(rd(m, 5))}. Sortino = ${vb(rd(m / dd, 3))}.</p>` };
  }
  const k = ri(3, 8);
  return { fam: 'k9.stats', chapter: '9', level: 2, title: 'Matrix entries', prompt: `<p>A covariance matrix of ${k} assets is computed with a double loop. How many entries lie below the diagonal, and how many cells has the loop filled when it first stops at a breakpoint on the inner ${code('Next j')}?</p>`, parts: [{ k: 'num', label: 'below the diagonal', ans: k * (k - 1) / 2 }, { k: 'num', label: 'cells filled at the first stop', ans: 1 }], explain: `<p>k(k − 1)/2 = ${k * (k - 1) / 2} entries below the diagonal (the same above it, by symmetry). The breakpoint stops after the first inner pass: one cell, top left.</p>` };
} };

/* ---------------------------------------------------------------- 10 report */
const kBin: QFam = { key: 'k10.bin', chapter: '10', name: 'Histogram bins by hand', level: 2, make() {
  const w = pick([5, 10, 20]), mn = rd(50 + Math.random() * 50, 1), mx = rd(mn + 20 + Math.random() * 60, 1), x = rd(mn + Math.random() * (mx - mn), 1);
  const lb = w * Math.floor(mn / w), nb = Math.floor((mx - lb) / w) + 1, bn = Math.floor((x - lb) / w) + 1;
  return {
    fam: 'k10.bin', chapter: '10', level: 2, title: 'Histogram bins',
    prompt: `<p>${code('make_chart')} uses binWidth = ${w}. The prices run from ${vb(mn)} to ${vb(mx)}.</p><pre class="vb">lowerbound = binWidth * Int(minprice / binWidth)\nnbins = Int((maxPrice - lowerbound) / binWidth) + 1\nbinnumber = Int((cell.Value - lowerbound) / binWidth) + 1</pre><p>What are lowerbound, nbins and the bin number of a price of ${vb(x)}?</p>`,
    parts: [{ k: 'num', label: 'lowerbound', ans: lb }, { k: 'num', label: 'nbins', ans: nb }, { k: 'num', label: 'bin of ' + vb(x), ans: bn }],
    explain: `<p>lowerbound = ${w} · Int(${vb(mn)} / ${w}) = ${lb}; nbins = Int((${vb(mx)} − ${lb}) / ${w}) + 1 = ${nb}; bin = Int((${vb(x)} − ${lb}) / ${w}) + 1 = ${bn}. Bins start at 1.</p>`,
  };
} };

/* ---------------------------------------------------------------- 11 CSV */
const kCsv: QFam = { key: 'k11.csv', chapter: '11', name: 'CSV lines and Split', level: 1, make() {
  const k = ri(3, 6), j = ri(1, k), m = ri(100, 2000) * 1000;
  const line = '2025-01-01T09:30:00,' + Array.from({ length: k }, () => vb(rd(20 + Math.random() * 400, 2))).join(',');
  return {
    fam: 'k11.csv', chapter: '11', level: 1, title: 'CSV and Split',
    prompt: `<p>A file has a header line ${code('timestamp,' + Array.from({ length: k }, (_, i) => 'Asset' + (i + 1)).join(','))} and ${vb(m)} data lines such as</p>${pre(line)}<p>After ${code('parts = Split(textline, ",")')}: which index holds Asset${j}, what is UBound(parts), and how many returns do the ${vb(m)} prices give?</p>`,
    parts: [{ k: 'num', label: 'index of Asset' + j, ans: j }, { k: 'num', label: 'UBound(parts)', ans: k }, { k: 'num', label: 'returns', ans: m - 1 }],
    explain: `<p>Split counts from 0 and the timestamp is element 0, so Asset${j} is parts(${j}); ${k + 1} pieces give UBound ${k}. n prices give n − 1 = ${vb(m - 1)} returns. count_lines would return ${vb(m + 1)} (header included).</p>`,
  };
} };

/* ---------------------------------------------------------------- 12 Solver */
const kSolver: QFam = { key: 'k12.solver', chapter: '12', name: 'Solver arguments', level: 2, make() {
  const v = ri(0, 2);
  if (v === 0) {
    const goal = pick([['minimise', 2], ['maximise', 1], ['set to a specific value', 3]] as const);
    return { fam: 'k12.solver', chapter: '12', level: 2, title: 'SolverOk', prompt: `<p>You want to ${goal[0]} the target cell. Which value goes into ${code('MaxMinVal:=')}?</p>`, parts: [{ k: 'num', label: 'MaxMinVal', ans: goal[1] }], explain: '<p>1 = max, 2 = min, 3 = a specific value (then ValueOf gives the value).</p>' };
  }
  if (v === 1) {
    const rel = pick([['<=', 1], ['=', 2], ['>=', 3], ['integer', 4], ['binary', 5]] as const);
    return { fam: 'k12.solver', chapter: '12', level: 2, title: 'SolverAdd', prompt: `<p>Which ${code('Relation:=')} adds the constraint "${rel[0]}"?</p>`, parts: [{ k: 'num', label: 'Relation', ans: rel[1] }], explain: '<p>1 = <=, 2 = =, 3 = >=, 4 = integer, 5 = binary, 6 = all different.</p>' };
  }
  return { fam: 'k12.solver', chapter: '12', level: 2, title: 'Order of the calls', prompt: '<p>In which order are the Solver procedures called for one optimisation?</p>', parts: [mc('', 'SolverReset → SolverOk → SolverAdd → SolverSolve', ['SolverOk → SolverReset → SolverAdd → SolverSolve', 'SolverAdd → SolverOk → SolverSolve → SolverReset', 'SolverSolve → SolverOk → SolverAdd → SolverReset'])], explain: '<p>Reset clears the old settings, Ok sets target and changing cells, Add adds constraints, Solve solves (UserFinish:=True without the dialog).</p>' };
} };

/* ---------------------------------------------------------------- 13 traps */
const kTrap: QFam = { key: 'k13.trap', chapter: '13', name: 'Classic traps traced', level: 2, make() {
  const a = ri(2, 9), b = ri(2, 6), x = ri(1, 4);
  const items: [string, string][] = [
    [`Dim x As Long\nx = ${x}\nIf x = 1 Or ${b} Then\n    Debug.Print "yes"\nElse\n    Debug.Print "no"\nEnd If`, `${b} on its own counts as True, so the condition is always True. Correct: x = 1 Or x = ${b}.`],
    [`Debug.Print -${a} ^ 2`, 'VBA computes ^ before the minus.'],
    [`Debug.Print Round(${a}.5), Application.WorksheetFunction.Round(${a}.5, 0)`, 'VBA rounds halves to even, Excel rounds halves up.'],
    [`Debug.Print "1${a}" < "${a + 1 > 9 ? 9 : a + 1}"`, 'Both are text: they are compared character by character.'],
    [`Debug.Print "Report" = "report"`, 'Text comparison is case-sensitive.'],
    [`Debug.Print 0.1 + 0.2 = 0.3`, 'Decimals are stored imprecisely.'],
    [`Dim i As Long\nFor i = 1 To ${a + 3}\n    i = i + 1\n    Debug.Print i\nNext i\nDebug.Print "after: " & i`, 'The manual +1 and Next both increase i.'],
    [`Dim x\nx = "${a}"\nDebug.Print x + ${b} & x`, '+ before &: first the sum, then joined with the text.'],
  ];
  const [body, why] = pick(items);
  const out = printed(sub(body)).join(' | ').replace(/\s+/g, ' ');
  const alts = ['yes', 'no', String(a * a), String(-a * a), `${a} ${a + 1}`, `${a + 1} ${a + 1}`, `${a} ${a}`, 'True', 'False', String(a + b) + String(a), String(a) + String(b) + String(a), 'Type mismatch (error 13)'];
  return {
    fam: 'k13.trap', chapter: '13', level: 2, title: 'Spot the trap',
    prompt: '<p>What does the code print? (Several outputs are separated by | .)</p>', src: sub(body),
    parts: [mc('', out, alts.concat([out.split(' | ').reverse().join(' | ')]))],
    explain: `<p>${code(out)}. ${esc(why)}</p>`,
  };
} };

/* ---------------------------------------------------------------- gaps */
// [chapter, code with ___ , accepted answers, why]
const GAPS: [string, string, string[], string][] = [
  ['1', '___ Explicit', ['Option'], 'Option Explicit forces Dim for every variable.'],
  ['1', 'Dim shares ___ Long', ['As'], 'Every variable needs its own As.'],
  ['2', '___ ws = Worksheets("Data")', ['Set'], 'An object variable needs Set.'],
  ['2', 'lastRow = ws.Cells(ws.Rows.Count, 1).End(___).Row', ['xlUp'], 'Start at the bottom and jump up.'],
  ['2', 'n = ws.Cells(1, 1).___.Rows.Count - 1', ['CurrentRegion'], 'CurrentRegion is the block around A1.'],
  ['3', 'For i = 10 To 1 ___ -1', ['Step'], 'Step sets the increment, also negative.'],
  ['3', 'If income < 0 Then MsgBox "Invalid": Exit ___', ['Sub'], 'Exit Sub ends the program after invalid input.'],
  ['3', 'Do While Not ___(1)', ['EOF'], 'EOF(1) is True at the end of file 1.'],
  ['3', 'For ___ cell In rng', ['Each'], 'For Each visits every cell of the range.'],
  ['3', 'Do\n    x = x * 2\nLoop ___ x >= 100', ['Until'], 'Loop Until tests after the body.'],
  ['4', 'ReDim ___ x(1 To n + 1)', ['Preserve'], 'Preserve keeps the data when the array grows.'],
  ['4', 'n = ___(a) - LBound(a) + 1', ['UBound'], 'Number of elements = UBound − LBound + 1.'],
  ['4', 'parts = ___(textline, ",")', ['Split'], 'Split cuts the line at the commas.'],
  ['4', 'price = ___(parts(2))', ['Val'], 'Val reads the point as the decimal sign.'],
  ['6', 'ret = Application.WorksheetFunction.___(Rnd(), 0, 0.01)', ['NormInv', 'Norm_Inv'], 'NORM.INV becomes NormInv / Norm_Inv in VBA.'],
  ['6', 'sd = Application.WorksheetFunction.___(col)', ['StDev_S'], 'STDEV.S becomes StDev_S.'],
  ['6', 'Function transform(___ x As Double) As Double   \' a copy', ['ByVal'], 'ByVal passes a copy.'],
  ['6', '___ Classify(income, 2)', ['Call'], 'With brackets around several arguments, Call is needed.'],
  ['8', 'r = Application.WorksheetFunction.___(2, 41)', ['RandBetween'], 'RandBetween draws a whole number with both ends included.'],
  ['9', 'cov = Application.WorksheetFunction.___(col1, col2)', ['Covariance_S'], 'The sample covariance.'],
  ['10', 'Application.___ = False   \' no confirmation box', ['DisplayAlerts'], 'DisplayAlerts suppresses the confirmation.'],
  ['10', 'Set r = Sheets.Add(after:=Sheets(Sheets.___))', ['Count'], 'Sheets.Count is the number of sheets.'],
  ['11', 'Open filepath For ___ As #1   \' read', ['Input'], 'For Input reads; Output overwrites; Append adds.'],
  ['11', 'Line ___ #1, textline', ['Input'], 'Line Input reads one whole line.'],
  ['11', 'filepath = Application.___', ['GetOpenFilename'], 'Opens the file dialog.'],
  ['12', 'Call SolverOk(SetCell:="$B$6", MaxMinVal:=___, ByChange:="$B$2:$B$3")   \' minimise', ['2'], '1 = max, 2 = min, 3 = value.'],
  ['12', 'Call SolverAdd(CellRef:="$B$2:$B$3", Relation:=___, FormulaText:="0")   \' >= 0', ['3'], '3 is >=.'],
  ['12', 'Call SolverSolve(UserFinish:=___)   \' no dialog', ['True'], 'True runs through without the result dialog.'],
];
const gapFam = (ch: string): QFam => ({ key: `k${ch}.gap`, chapter: ch, name: 'Fill the gap', level: 1, w: 0.8, make() {
  const [, src, ans, why] = pick(GAPS.filter(g => g[0] === ch));
  return {
    fam: `k${ch}.gap`, chapter: ch, level: 1, title: 'Fill the gap',
    prompt: '<p>What goes into the gap ___ ?</p>', src,
    parts: [{ k: 'text', label: '', ans }],
    explain: `<p>${code(ans[0])}. ${esc(why)}</p>`,
  };
} });

const CHS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13'];
export const QFAMS: QFam[] = [
  ...CHS.filter(ch => FACTS.some(f => f[0] === ch)).map(factFam),
  ...CHS.filter(ch => CMDS.some(c => c[0] === ch)).map(whatFam),
  ...CHS.filter(ch => GAPS.some(g => g[0] === ch)).map(gapFam),
  kOps, kTypes, kCells, kSet, kFor, kIf, kLoops, kStr, kBounds, kBug, kErr, kByref, kCall, kTax, kSim, kStats, kBin, kCsv, kSolver, kTrap,
  ...CODE_QFAMS,
].sort((a, b) => +a.chapter - +b.chapter);

/* ---------------------------------------------------------------- checking answers */
export const norm = (s: string) => s.trim().replace(/^["“”]|["“”]$/g, '').replace(/\s+/g, ' ').toLowerCase();
export function parseNum(s: string): number | null {
  let t = s.trim().replace(/\s/g, '').replace(/%$/, '');
  if (!t) return null;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
  else t = t.replace(',', '.');
  const x = Number(t);
  return Number.isFinite(x) ? x : null;
}
/** Whole-number answers (counts, positions, indices) must match exactly; others within the tolerance (2 %). */
export function okNum(v: number, ans: number, tol = 0.02) {
  if (Number.isInteger(ans)) return Math.abs(v - ans) < 1e-9;
  return Math.abs(v - ans) <= tol * Math.abs(ans) + 1e-12;
}

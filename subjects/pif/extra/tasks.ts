/* Code tasks of the VBA trainer: one generator per family. Every call draws new data, a variant of the task and one of
   four starting points: empty body, half-written code with TODOs, the model solution with one bug to find, or an empty
   module to write from scratch. The model solution is written with markers: a line ending in ⟦text⟧ is removed in the
   half-written and the empty start (text becomes the TODO), a line ending in ⟦*⟧ only in the empty start. */
import { type CodeTask, type Cells, type Check, type Item, type Setup, check } from './check';
import { A1, NAMES, TICKERS, code, colName, distinct, gauss, pick, rd, ri, shuffle, vb } from './util';

export type Mode = CodeTask['mode'];
type Spec = {
  title: string; text: string; macro: string; setup: Setup; alt?: { label: string; setup: Setup }[];
  sol: string; checks: Check[]; hints: string[]; explain: string;
  /** [find, replace, what is wrong]: applied to the model solution for the fix-the-bug start. */
  bugs?: [string, string, string][];
};
export type Family = { key: string; chapter: string; name: string; level: 1 | 2 | 3; make: () => Spec };

export const CHAPTERS: Record<string, string> = {
  '1': 'Basics: programs, variables, data types',
  '2': 'Objects, cells & references',
  '3': 'Control structures: If & loops',
  '4': 'Arrays & strings',
  '5': 'Debugging & error messages',
  '6': 'Subs with parameters, Call & functions',
  '7': 'Pattern: an Excel model as a calculator',
  '8': 'Simulation',
  '9': 'Portfolio statistics',
  '10': 'Report automation & charts',
  '11': 'Importing large CSV files',
  '12': 'Controlling Solver with VBA',
  '13': 'Typical traps',
};

const MARK = /\s*⟦([^⟧]*)⟧\s*$/;
/** The model solution without markers, or a starting point built from it. */
export function render(sol: string, mode: 'solution' | 'partial' | 'blank'): string {
  const out: string[] = [];
  let last: string | null = null, blank = false;
  for (const line of sol.replace(/^\n/, '').split('\n')) {
    const m = MARK.exec(line), clean = line.replace(MARK, '').replace(/\s+$/, '');
    if (!m || mode === 'solution') { out.push(clean); last = null; continue; }
    const tag = m[1], ind = /^\s*/.exec(line)![0];
    if (mode === 'partial') {
      if (tag === '*') { out.push(clean); last = null; } else if (tag !== last) { out.push(ind + "' TODO: " + tag); last = tag; }
    } else if (!blank) { out.push(ind + "' Your code here"); blank = true; }
  }
  return out.join('\n').replace(/\n*$/, '\n');
}

const col = (c: number, from: number, vals: (string | number)[]): Cells => Object.fromEntries(vals.map((v, i) => [A1(from + i, c), v]));
const row = (r: number, from: number, vals: (string | number)[]): Cells => Object.fromEntries(vals.map((v, i) => [A1(r, from + i), v]));
const one = (cells: Cells): Setup => ({ sheets: { Sheet1: cells } });
const pct = (x: number) => vb(rd(x * 100, 4)) + ' %';

/* ---------------------------------------------------------------- 1 Basics */
const c1Value: Family = { key: 'c1.value', chapter: '1', name: 'Variables, types and output', level: 1, make() {
  if (Math.random() < 0.5) {
    const data = () => { const tk = pick(TICKERS); return { tk, sh: ri(5, 400), px: rd(20 + Math.random() * 480, 2), fee: pick([0.001, 0.0025, 0.005, 0.01]) }; };
    const set = (d: ReturnType<typeof data>) => one({ A1: 'Ticker', B1: d.tk, A2: 'Shares', B2: d.sh, A3: 'Price', B3: d.px, A4: 'Fee rate', B4: d.fee, A6: 'Value', A7: 'Fee', A8: 'Net value', A9: 'Label' });
    return {
      title: 'Portfolio value with typed variables',
      text: `<p>B1:B4 hold a ticker, a number of shares, a price and a fee rate. Read them into variables of the right type (${code('String')}, ${code('Long')}, ${code('Double')}) and write</p><ul><li><b>B6</b>: the value = shares × price</li><li><b>B7</b>: the fee = value × fee rate</li><li><b>B8</b>: the net value = value − fee</li><li><b>B9</b>: a label such as ${code('AAPL: 120 shares')}, joined with ${code('&')}</li></ul>`,
      macro: 'PortfolioValue', setup: set(data()), alt: [{ label: 'other inputs', setup: set(data()) }],
      sol: `
Sub PortfolioValue()
    Dim ticker As String
    Dim shares As Long
    Dim price As Double, feeRate As Double
    Dim pv As Double, fee As Double
    ticker = Cells(1, 2)                 ' B1 = row 1, column 2 ⟦Read B1:B4 into the four variables⟧
    shares = Cells(2, 2) ⟦Read B1:B4 into the four variables⟧
    price = Cells(3, 2) ⟦Read B1:B4 into the four variables⟧
    feeRate = Cells(4, 2) ⟦Read B1:B4 into the four variables⟧
    pv = shares * price                  ' Long times Double gives a Double ⟦Compute the value and the fee⟧
    fee = pv * feeRate ⟦Compute the value and the fee⟧
    Cells(6, 2) = pv ⟦Write the results into B6:B9⟧
    Cells(7, 2) = fee ⟦Write the results into B6:B9⟧
    Cells(8, 2) = pv - fee ⟦Write the results into B6:B9⟧
    Cells(9, 2) = ticker & ": " & shares & " shares"   ' & joins text and numbers ⟦Write the results into B6:B9⟧
End Sub`,
      checks: [{ k: 'cells', ref: 'A1:B9' }],
      hints: ['Read each input with Cells(row, 2): the inputs stand in column B, rows 1 to 4. Then compute with the variables and write back with Cells(row, 2) = …', 'Cells(9, 2) = ticker & ": " & shares & " shares". Use & (not +) to join text and numbers.'],
      explain: 'An assignment reads right to left: ticker = Cells(1, 2) copies the value of B1 into the variable. Shares fit a Long, the price and the fee rate need a Double. & always joins as text, so a number becomes part of the label; + would try to add and fail with a type mismatch.',
      bugs: [
        ['ticker & ": " & shares & " shares"', 'ticker + ": " + shares + " shares"', '+ tries to add the text and the number: Type mismatch (13). & always joins as text.'],
        ['Cells(6, 2) = pv', 'Cells(2, 6) = pv', 'Cells takes the row first: Cells(2, 6) is F2, not B6.'],
        ['fee = pv * feeRate', 'fee = pv * feeRat', 'Without Option Explicit the typo feeRat is a new, empty variable: the fee becomes 0 without any error.'],
      ],
    };
  }
  const data = () => ({ s1: ri(10, 200), p1: rd(10 + Math.random() * 90, 2), s2: ri(10, 200), p2: rd(10 + Math.random() * 90, 2) });
  const set = (d: ReturnType<typeof data>) => one({ A1: 'Lot 1 shares', B1: d.s1, A2: 'Lot 1 price', B2: d.p1, A3: 'Lot 2 shares', B3: d.s2, A4: 'Lot 2 price', B4: d.p2, A6: 'Total shares', A7: 'Total cost', A8: 'Average price', A9: 'Label' });
  return {
    title: 'Average purchase price',
    text: `<p>You bought a stock in two lots (B1:B4: shares and price of lot 1, then of lot 2). Write</p><ul><li><b>B6</b>: total shares</li><li><b>B7</b>: total cost = shares₁ × price₁ + shares₂ × price₂</li><li><b>B8</b>: average price = total cost / total shares</li><li><b>B9</b>: ${code('Average: ')} followed by the average price rounded to 2 decimals with ${code('Round')}</li></ul>`,
    macro: 'AverageCost', setup: set(data()), alt: [{ label: 'other lots', setup: set(data()) }],
    sol: `
Sub AverageCost()
    Dim s1 As Long, s2 As Long
    Dim p1 As Double, p2 As Double
    Dim cost As Double, avg As Double
    s1 = Cells(1, 2) ⟦Read the two lots from B1:B4⟧
    p1 = Cells(2, 2) ⟦Read the two lots from B1:B4⟧
    s2 = Cells(3, 2) ⟦Read the two lots from B1:B4⟧
    p2 = Cells(4, 2) ⟦Read the two lots from B1:B4⟧
    cost = s1 * p1 + s2 * p2 ⟦Compute total cost and average price⟧
    avg = cost / (s1 + s2)               ' brackets: divide by the sum ⟦Compute total cost and average price⟧
    Cells(6, 2) = s1 + s2 ⟦Write B6:B9⟧
    Cells(7, 2) = cost ⟦Write B6:B9⟧
    Cells(8, 2) = avg ⟦Write B6:B9⟧
    Cells(9, 2) = "Average: " & Round(avg, 2) ⟦Write B6:B9⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:B9' }],
    hints: ['Four variables for the inputs, two for the results. The average divides the total cost by the total number of shares.', 'avg = cost / (s1 + s2): without the brackets VBA divides by s1 only and then adds s2.'],
    explain: 'Multiplication and division come before addition, so cost / (s1 + s2) needs its brackets. The average price must be a Double: in a Long it would be rounded to a whole number (halves to even). Round(avg, 2) is VBA\'s rounding; "Average: " & … turns the number into text.',
    bugs: [
      ['avg = cost / (s1 + s2)', 'avg = cost / s1 + s2', 'Without brackets VBA computes cost / s1 first and then adds s2.'],
      ['Dim cost As Double, avg As Double', 'Dim cost As Double, avg As Long', 'A Long holds whole numbers only: the average price is rounded.'],
      ['Cells(7, 2) = cost', 'Cells(7, 2) = Cost_', 'Cost_ is an undeclared, empty variable: B7 stays empty.'],
    ],
  };
} };

/* ---------------------------------------------------------------- 2 Objects, cells & references */
const c2Copy: Family = { key: 'c2.copy', chapter: '2', name: 'Cells(row, col): copy a row into a column', level: 1, make() {
  const n = ri(3, 6), tc = ri(n + 3, n + 6), tr = ri(2, 5);
  const vals = () => Array.from({ length: n }, () => rd(50 + Math.random() * 150, 2));
  if (Math.random() < 0.5) {
    const set = (v: number[]) => one({ A1: 'Period', ...row(1, 2, v.map((_, i) => 'P' + (i + 1))), A2: 'Price', ...row(2, 2, v), [A1(tr - 1, tc)]: 'Copy' });
    const src = 'B2:' + A1(2, n + 1), dst = A1(tr, tc) + ':' + A1(tr + n - 1, tc);
    return {
      title: 'Copy a row into a column',
      text: `<p>Row 2 holds ${n} prices in <b>${src}</b>. Copy them into the column <b>${dst}</b> in the same order, with a ${code('For')} loop and ${code('Cells(row, col)')}.</p>`,
      macro: 'RowToColumn', setup: set(vals()), alt: [{ label: 'other prices', setup: set(vals()) }],
      sol: `
Sub RowToColumn()
    Dim i As Long
    For i = 1 To ${n} ⟦*⟧
        Cells(${tr - 1} + i, ${tc}) = Cells(2, 1 + i)   ' the source moves along row 2, the target down column ${colName(tc)} ⟦Copy value i: from row 2, column 1 + i to row ${tr - 1} + i, column ${tc}⟧
    Next i ⟦*⟧
End Sub`,
      checks: [{ k: 'cells', ref: 'A1:' + A1(tr + n, tc + 1) }],
      hints: [`Column ${colName(tc)} is column number ${tc}. The i-th price sits in Cells(2, 1 + i).`, `Cells(${tr - 1} + i, ${tc}) = Cells(2, 1 + i) inside For i = 1 To ${n}.`],
      explain: `i does two jobs: it counts the passes and picks the cell. In the source only the column moves (1 + i), in the target only the row (${tr - 1} + i). Writing a cell is like pasting, reading like copying.`,
      bugs: [
        [`Cells(${tr - 1} + i, ${tc}) = Cells(2, 1 + i)`, `Cells(${tc}, ${tr - 1} + i) = Cells(2, 1 + i)`, 'Row and column are swapped in the target: Cells takes the row first.'],
        [`For i = 1 To ${n}`, `For i = 1 To ${n - 1}`, 'The loop stops one price too early.'],
        [`Cells(${tr - 1} + i, ${tc}) = Cells(2, 1 + i)`, `Cells(${tr - 1} + i, ${tc}) = Cells(2, i)`, 'Cells(2, i) starts in column A, the label, one column too far left.'],
      ],
    };
  }
  const set = (v: number[]) => one({ A1: 'Return', ...col(1, 2, v), [A1(tr, tc - 1)]: 'In %' });
  const v4 = () => Array.from({ length: n }, () => rd(-0.08 + Math.random() * 0.2, 4));
  const dst = A1(tr, tc) + ':' + A1(tr, tc + n - 1);
  return {
    title: 'Copy a column into a row, in percent',
    text: `<p>Column A holds ${n} returns as decimals in <b>A2:A${n + 1}</b>. Write them as percentages (× 100) into the row <b>${dst}</b>, the first return in ${A1(tr, tc)}.</p>`,
    macro: 'ColumnToRow', setup: set(v4()), alt: [{ label: 'other returns', setup: set(v4()) }],
    sol: `
Sub ColumnToRow()
    Dim i As Long
    For i = 1 To ${n} ⟦*⟧
        Cells(${tr}, ${tc - 1} + i) = Cells(1 + i, 1) * 100   ' row ${tr} is fixed, the column moves ⟦Write return i times 100 into row ${tr}, column ${tc - 1} + i⟧
    Next i ⟦*⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:' + A1(Math.max(n + 1, tr), tc + n) }],
    hints: [`The i-th return is Cells(1 + i, 1). Column ${colName(tc)} is number ${tc}.`, `Cells(${tr}, ${tc - 1} + i) = Cells(1 + i, 1) * 100`],
    explain: 'Now the source moves down a column (the row index changes) and the target along a row (the column index changes). Cells(row, col): the first number is always the row.',
    bugs: [
      [`Cells(${tr}, ${tc - 1} + i) = Cells(1 + i, 1) * 100`, `Cells(${tr}, ${tc - 1} + i) = Cells(1, 1 + i) * 100`, 'Cells(1, 1 + i) walks along row 1 instead of down column A.'],
      [`Cells(${tr}, ${tc - 1} + i) = Cells(1 + i, 1) * 100`, `Cells(${tr}, ${tc - 1} + i) = Cells(i, 1) * 100`, 'Cells(i, 1) starts at the header in A1, one row too high: the text "Return" cannot be multiplied.'],
    ],
  };
} };

const c2Sheets: Family = { key: 'c2.sheets', chapter: '2', name: 'Worksheet variables with Set', level: 2, make() {
  const k = ri(3, 6);
  const data = () => {
    const tk = shuffle([...TICKERS]).slice(0, k);
    const s = tk.map(() => rd(20 + Math.random() * 200, 2)), e = s.map(x => rd(x * (0.8 + Math.random() * 0.45), 2));
    return { sheets: { Summary: {}, Prices: { A1: 'Asset', B1: 'Start', C1: 'End', ...col(1, 2, tk), ...col(2, 2, s), ...col(3, 2, e) } } } as Setup;
  };
  return {
    title: 'Read from one sheet, write to another',
    text: `<p>The workbook has two sheets. <b>Summary</b> is active, the data are on <b>Prices</b>: ${k} assets in rows 2–${k + 1} with start and end price.</p><p>On <b>Summary</b> write the headers ${code('Asset')} (A1) and ${code('Return')} (B1), then per asset its name and its return = end / start − 1. Use two ${code('Worksheet')} variables set with ${code('Set')}, and put the sheet in front of every ${code('Cells')}.</p>`,
    macro: 'Summarise', setup: data(), alt: [{ label: 'other prices', setup: data() }],
    sol: `
Sub Summarise()
    Dim src As Worksheet, dst As Worksheet
    Dim i As Long
    Set src = Worksheets("Prices")       ' object variable: needs Set ⟦Link src to Prices and dst to Summary with Set⟧
    Set dst = Worksheets("Summary") ⟦Link src to Prices and dst to Summary with Set⟧
    dst.Cells(1, 1) = "Asset" ⟦Write the two headers⟧
    dst.Cells(1, 2) = "Return" ⟦Write the two headers⟧
    For i = 2 To ${k + 1} ⟦*⟧
        dst.Cells(i, 1) = src.Cells(i, 1) ⟦Copy the name and write end / start - 1⟧
        dst.Cells(i, 2) = src.Cells(i, 3) / src.Cells(i, 2) - 1 ⟦Copy the name and write end / start - 1⟧
    Next i ⟦*⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:B' + (k + 2), sheet: 'Summary' }, { k: 'cells', ref: 'A1:C' + (k + 1), sheet: 'Prices' }],
    hints: ['Set src = Worksheets("Prices") links the variable to the sheet. Without a sheet in front, Cells means the active sheet, here Summary.', 'dst.Cells(i, 2) = src.Cells(i, 3) / src.Cells(i, 2) - 1 for i = 2 To ' + (k + 1) + '.'],
    explain: 'A worksheet is an object, so the variable holds a reference and needs Set. With src. and dst. in front, every Cells refers to the right sheet no matter which one is active; if the sheet names change you edit one line.',
    bugs: [
      ['Set src = Worksheets("Prices")', 'src = Worksheets("Prices")', 'Without Set an object variable stays Nothing: error 91 "Object variable or With block variable not set".'],
      ['dst.Cells(i, 2) = src.Cells(i, 3) / src.Cells(i, 2) - 1', 'dst.Cells(i, 2) = Cells(i, 3) / Cells(i, 2) - 1', 'Cells without a sheet refers to the active sheet (Summary), where C and B are empty: 0 / 0 gives an overflow error.'],
      ['Set src = Worksheets("Prices")', 'Set src = Worksheets("Price")', 'There is no sheet called exactly "Price": Subscript out of range (9).'],
    ],
  };
} };

/* ---------------------------------------------------------------- 3 If & loops */
const c3Loop: Family = { key: 'c3.loop', chapter: '3', name: 'For loop with a counter row', level: 1, make() {
  const st = pick([1, 1, 2, 3]), s = ri(1, 4), n = ri(5, 9), e = s + st * (n - 1), c = ri(1, 3), r0 = ri(1, 3);
  const k = ri(2, 9);
  const f = pick([['its square', 'i ^ 2'], ['its cube', 'i ^ 3'], [k + ' times the number', k + ' * i'], ['2 to the power of the number', '2 ^ i'], ['the number divided by ' + k, 'i / ' + k]] as const);
  const rng = A1(r0, c) + ':' + A1(r0 + n - 1, c), nxt = A1(r0, c + 1) + ':' + A1(r0 + n - 1, c + 1);
  return {
    title: 'Numbers and a formula in two columns',
    text: `<p>Write the numbers ${s}, ${s + st}, ${s + 2 * st}, … ${e} into <b>${rng}</b> and next to each, in <b>${nxt}</b>, ${f[0]}.</p>${st > 1 ? `<p>Count with ${code('Step ' + st)} and keep a separate row counter.</p>` : '<p>Keep a separate row counter that moves one row down per pass.</p>'}`,
    macro: 'Numbers', setup: one({}),
    sol: `
Sub Numbers()
    Dim i As Long, r As Long
    r = ${r0}                              ' first output row ⟦Start the row counter at ${r0}⟧
    For i = ${s} To ${e}${st > 1 ? ' Step ' + st : ''} ⟦*⟧
        Cells(r, ${c}) = i ⟦Write i and ${f[1]} into row r⟧
        Cells(r, ${c + 1}) = ${f[1]} ⟦Write i and ${f[1]} into row r⟧
        r = r + 1                          ' next row ⟦Move the row counter down⟧
    Next i ⟦*⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:' + A1(r0 + n + 1, c + 2) }],
    hints: [`For i = ${s} To ${e}${st > 1 ? ' Step ' + st : ''} … Next i, and a variable r for the row that grows by 1 in each pass. Column ${colName(c)} is number ${c}.`, `Cells(r, ${c}) = i and Cells(r, ${c + 1}) = ${f[1]}, then r = r + 1.`],
    explain: `Next adds the step to i and checks whether i is still within ${e}; the loop runs ${n} times. Because i jumps${st > 1 ? ' by ' + st : ''} and the rows should not, the row has its own counter r.`,
    bugs: [
      [`For i = ${s} To ${e}`, `For i = ${s} To ${e - st}`, 'The end value is one step too small: the last number is missing.'],
      ['r = r + 1', "' r = r + 1", 'Without r = r + 1 every pass writes into the same row.'],
      [`Cells(r, ${c + 1}) = ${f[1]}`, `Cells(${c + 1}, r) = ${f[1]}`, 'Row and column swapped: Cells takes the row first.'],
    ],
  };
} };

const c3Signal: Family = { key: 'c3.signal', chapter: '3', name: 'If / ElseIf / Else: trading signal', level: 1, make() {
  const hi = pick([0.08, 0.1, 0.12, 0.15]), lo = pick([0.01, 0.02, 0.03]), neg = -pick([0.02, 0.03, 0.05]);
  const ge = Math.random() < 0.35, op = ge ? '>=' : '>', word = ge ? 'at least' : 'over';
  const L = pick([['Strong Buy', 'Buy', 'Sell', 'Hold'], ['Strong', 'Positive', 'Negative', 'Neutral'], ['A', 'B', 'D', 'C']]);
  const n = ri(6, 8);
  const vals = () => shuffle([hi, lo, neg, rd(hi + 0.01 + Math.random() * 0.1, 3), rd(neg - 0.01 - Math.random() * 0.05, 3), rd(Math.random() * 0.01, 3), ...Array.from({ length: 4 }, () => rd(-0.08 + Math.random() * 0.25, 3))].slice(0, n));
  const set = (v: number[]) => one({ A1: 'Return', B1: 'Signal', ...col(1, 2, v) });
  return {
    title: 'Trading signal with If / ElseIf',
    text: `<p><b>A2:A${n + 1}</b> hold returns. Write the signal into <b>B2:B${n + 1}</b>:</p><ul><li>${word} ${vb(hi)} → ${code(L[0])}</li><li>${word} ${vb(lo)} → ${code(L[1])}</li><li>below ${vb(neg)} → ${code(L[2])}</li><li>otherwise → ${code(L[3])}</li></ul><p>Mind the order of the conditions and the values exactly on a boundary.</p>`,
    macro: 'Signal', setup: set(vals()), alt: [{ label: 'other returns', setup: set(vals()) }],
    sol: `
Sub Signal()
    Dim i As Long
    Dim ret As Double
    For i = 2 To ${n + 1} ⟦*⟧
        ret = Cells(i, 1) ⟦*⟧
        If ret ${op} ${vb(hi)} Then              ' most specific test first ⟦Test the conditions from the most specific to the catch-all and write the signal into column B⟧
            Cells(i, 2) = "${L[0]}" ⟦Test the conditions from the most specific to the catch-all and write the signal into column B⟧
        ElseIf ret ${op} ${vb(lo)} Then ⟦Test the conditions from the most specific to the catch-all and write the signal into column B⟧
            Cells(i, 2) = "${L[1]}" ⟦Test the conditions from the most specific to the catch-all and write the signal into column B⟧
        ElseIf ret < ${vb(neg)} Then ⟦Test the conditions from the most specific to the catch-all and write the signal into column B⟧
            Cells(i, 2) = "${L[2]}" ⟦Test the conditions from the most specific to the catch-all and write the signal into column B⟧
        Else ⟦Test the conditions from the most specific to the catch-all and write the signal into column B⟧
            Cells(i, 2) = "${L[3]}"             ' catch-all branch ⟦Test the conditions from the most specific to the catch-all and write the signal into column B⟧
        End If ⟦Test the conditions from the most specific to the catch-all and write the signal into column B⟧
    Next i ⟦*⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:B' + (n + 1) }],
    hints: [`Only the first true branch runs, so the test for ${vb(hi)} must come before the test for ${vb(lo)}. "${word}" means ${op}.`, `If ret ${op} ${vb(hi)} Then … ElseIf ret ${op} ${vb(lo)} Then … ElseIf ret < ${vb(neg)} Then … Else … End If`],
    explain: `In an If block only the first true branch runs; then VBA jumps to End If. If the test for ${vb(lo)} came first, ${vb(hi + 0.02)} would only get "${L[1]}". ${ge ? '>= includes the boundary: exactly ' + vb(hi) + ' is "' + L[0] + '".' : '> excludes the boundary: exactly ' + vb(hi) + ' is only "' + L[1] + '".'}`,
    bugs: [
      [`If ret ${op} ${vb(hi)} Then`, `If ret ${op} ${vb(lo)} Then`, `The test for ${vb(lo)} is first, so the branch for ${vb(hi)} is never reached.`],
      [`If ret ${op} ${vb(hi)} Then`, `If ret ${ge ? '>' : '>='} ${vb(hi)} Then`, `${ge ? '> excludes' : '>= includes'} the boundary: a return of exactly ${vb(hi)} gets the wrong signal.`],
      [`ElseIf ret < ${vb(neg)} Then`, `ElseIf ret > ${vb(neg)} Then`, `ret > ${vb(neg)} is true for almost everything left: the catch-all branch is never reached.`],
    ],
  };
} };

const c3Count: Family = { key: 'c3.count', chapter: '3', name: 'Loop + If: classify and count', level: 1, make() {
  const n = ri(5, 8);
  const v = pick([
    { what: 'salaries', T: pick([30000, 35000, 40000]), hi: 'Senior', lo: 'Junior', cnt: 'Seniors', gen: () => ri(20, 60) * 1000 },
    { what: 'prices', T: pick([50, 100, 150]), hi: 'Expensive', lo: 'Cheap', cnt: 'Expensive', gen: () => rd(20 + Math.random() * 200, 2) },
  ]);
  const vals = () => shuffle([v.T, ...Array.from({ length: n - 1 }, v.gen)]);
  const nm = shuffle([...NAMES]).slice(0, n);
  const set = (x: number[]) => one({ ...col(1, 1, nm), ...col(2, 1, x), D1: v.cnt });
  return {
    title: 'Classify and count',
    text: `<p>Names stand in <b>A1:A${n}</b>, ${v.what} in <b>B1:B${n}</b>. Write ${code(v.hi)} into column C if the value is greater than ${vb(v.T)}, otherwise ${code(v.lo)}. Count the ${code(v.hi)} rows and write the count into <b>E1</b>.</p>`,
    macro: 'Classify', setup: set(vals()), alt: [{ label: 'other values', setup: set(vals()) }],
    sol: `
Sub Classify()
    Dim i As Long, cnt As Long
    Dim x As Double
    cnt = 0                               ' counter starts at 0 ⟦*⟧
    For i = 1 To ${n} ⟦*⟧
        x = Cells(i, 2) ⟦Read the value and write the label into column C; count the hits⟧
        If x > ${vb(v.T)} Then ⟦Read the value and write the label into column C; count the hits⟧
            Cells(i, 3) = "${v.hi}" ⟦Read the value and write the label into column C; count the hits⟧
            cnt = cnt + 1                 ' counter pattern ⟦Read the value and write the label into column C; count the hits⟧
        Else ⟦Read the value and write the label into column C; count the hits⟧
            Cells(i, 3) = "${v.lo}" ⟦Read the value and write the label into column C; count the hits⟧
        End If ⟦Read the value and write the label into column C; count the hits⟧
    Next i ⟦*⟧
    Cells(1, 5) = cnt ⟦Write the count into E1⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:E' + n }],
    hints: [`For i = 1 To ${n}: read the value from column B, decide with If … Else … End If, and add 1 to a counter in the first branch.`, 'cnt = cnt + 1 inside the If branch; after the loop Cells(1, 5) = cnt.'],
    explain: `"Greater than" is >, so exactly ${vb(v.T)} counts as "${v.lo}". The counter pattern cnt = cnt + 1 adds one per hit; it starts at 0 and is written once after the loop.`,
    bugs: [
      [`If x > ${vb(v.T)} Then`, `If x >= ${vb(v.T)} Then`, `>= includes the boundary: exactly ${vb(v.T)} is classified as "${v.hi}".`],
      ['cnt = cnt + 1', 'cnt = 1', 'cnt = 1 does not count, it only sets the counter to 1.'],
      ['Cells(1, 5) = cnt', 'Cells(5, 1) = cnt', 'Cells(5, 1) is A5, not E1.'],
    ],
  };
} };

const c3Nested: Family = { key: 'c3.nested', chapter: '3', name: 'Nested loops: tables', level: 2, make() {
  if (Math.random() < 0.5) {
    const k = ri(2, 4), m = ri(2, 4), off = m + 3;
    const vals = () => Array.from({ length: k * m }, () => ri(1, 99));
    const set = (v: number[]) => {
      const c: Cells = {};
      for (let j = 1; j <= m; j++) { c[A1(1, 1 + j)] = 'Period ' + j; c[A1(1 + j, off)] = 'Period ' + j; }
      for (let i = 1; i <= k; i++) { c[A1(1 + i, 1)] = 'Asset ' + i; c[A1(1, off + i)] = 'Asset ' + i; for (let j = 1; j <= m; j++) c[A1(1 + i, 1 + j)] = v[(i - 1) * m + j - 1]; }
      return one(c);
    };
    const out = A1(2, off + 1) + ':' + A1(1 + m, off + k);
    return {
      title: 'Turn a table',
      text: `<p>The table on the left has the assets in the rows and the periods in the columns (${k} × ${m}). Fill <b>${out}</b> on the right so that the periods are in the rows and the assets in the columns. The labels are already there.</p>`,
      macro: 'Transpose', setup: set(vals()), alt: [{ label: 'other numbers', setup: set(vals()) }],
      sol: `
Sub Transpose()
    Dim i As Long, j As Long
    For i = 1 To ${k}          ' asset i is in row 1 + i on the left ⟦*⟧
        For j = 1 To ${m}      ' period j is in column 1 + j on the left ⟦*⟧
            Cells(1 + j, ${off} + i) = Cells(1 + i, 1 + j)   ' row and column swap roles ⟦Copy the value of asset i, period j to row 1 + j, column ${off} + i⟧
        Next j ⟦*⟧
    Next i ⟦*⟧
End Sub`,
      checks: [{ k: 'cells', ref: 'A1:' + A1(1 + Math.max(k, m), off + k) }],
      hints: ['Two loops: i over the assets, j over the periods. Left, the value of asset i in period j is Cells(1 + i, 1 + j).', `On the right, period j is row 1 + j and asset i is column ${off} + i: Cells(1 + j, ${off} + i) = Cells(1 + i, 1 + j).`],
      explain: 'The inner loop runs completely for each value of the outer one. Each value keeps its two indices; only their roles change: the asset index picks the row on the left and the column on the right.',
      bugs: [
        [`Cells(1 + j, ${off} + i) = Cells(1 + i, 1 + j)`, `Cells(1 + i, ${off} + j) = Cells(1 + i, 1 + j)`, 'The target uses the same orientation as the source: nothing is turned.'],
        [`For j = 1 To ${m}`, `For j = 1 To ${m - 1}`, 'The inner loop misses the last period.'],
      ],
    };
  }
  const ny = ri(3, 5), nr = ri(3, 5), r0 = pick([0.01, 0.02, 0.03]), dr = pick([0.01, 0.005, 0.02]), amt = pick([100, 1000, 250, 500]);
  const fv = Math.random() < 0.5;
  return {
    title: fv ? 'Sensitivity table: future value' : 'Sensitivity table: present value',
    text: `<p>Build a table of the ${fv ? 'future value of ' + amt + ' €: ' + amt + ' · (1 + r) ^ n' : 'present value of ' + amt + ' € paid in n years: ' + amt + ' / (1 + r) ^ n'}.</p><ul><li>years n = 1 … ${ny} in <b>B3:B${2 + ny}</b></li><li>rates r = ${vb(r0)}, ${vb(rd(r0 + dr, 4))}, … (${nr} rates, step ${vb(dr)}) in <b>C2:${A1(2, 2 + nr)}</b></li><li>the values in the body of the table</li></ul>`,
    macro: 'Sensitivity', setup: one({ B2: 'n \\ r' }),
    sol: `
Sub Sensitivity()
    Dim i As Long, j As Long
    Dim r As Double
    For i = 1 To ${ny} ⟦*⟧
        Cells(2 + i, 2) = i                         ' years in column B ⟦Write year i into column B⟧
        For j = 1 To ${nr} ⟦*⟧
            r = ${vb(r0)} + (j - 1) * ${vb(dr)} ⟦Compute rate j and write it into row 2⟧
            Cells(2, 2 + j) = r ⟦Compute rate j and write it into row 2⟧
            Cells(2 + i, 2 + j) = ${amt} ${fv ? '*' : '/'} (1 + r) ^ i   ' ^ before * and / ⟦Write the value for year i and rate j⟧
        Next j ⟦*⟧
    Next i ⟦*⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:' + A1(3 + ny, 3 + nr) }],
    hints: [`Outer loop over the years (rows), inner loop over the rates (columns). Rate j = ${vb(r0)} + (j − 1) · ${vb(dr)}.`, `Cells(2 + i, 2 + j) = ${amt} ${fv ? '*' : '/'} (1 + r) ^ i`],
    explain: `^ binds before * and /, so ${amt} ${fv ? '*' : '/'} (1 + r) ^ i needs no extra brackets around the power. The rate labels are rewritten in every outer pass, which does no harm; the inner loop fills one row of the table per year.`,
    bugs: [
      [`Cells(2 + i, 2 + j) = ${amt} ${fv ? '*' : '/'} (1 + r) ^ i`, `Cells(2 + i, 2 + j) = ${amt} ${fv ? '*' : '/'} (1 + r) ^ j`, 'The exponent uses the rate index j instead of the year i.'],
      [`r = ${vb(r0)} + (j - 1) * ${vb(dr)}`, `r = ${vb(r0)} + j * ${vb(dr)}`, 'The first rate is already one step too high.'],
      [`Cells(2 + i, 2 + j) = ${amt} ${fv ? '*' : '/'} (1 + r) ^ i`, `Cells(2 + i, 2 + j) = ${amt} ${fv ? '*' : '/'} 1 + r ^ i`, 'Without brackets VBA computes r ^ i first and adds 1 afterwards.'],
    ],
  };
} };

const c3Until: Family = { key: 'c3.until', chapter: '3', name: 'Do loop: payback year', level: 2, make() {
  const data = (never: boolean) => {
    const n = ri(5, 9), inv = ri(8, 20) * 100;
    const cf = Array.from({ length: n - 1 }, () => ri(1, 6) * 100);
    if (never) { const tot = cf.reduce((a, b) => a + b, 0); if (tot >= inv) cf[cf.length - 1] -= tot - inv + 100; }
    else { const tot = cf.reduce((a, b) => a + b, 0); if (tot < inv) cf[cf.length - 1] += inv - tot + 100; }
    return one({ A1: 'Year', B1: 'Cash flow', ...col(1, 2, Array.from({ length: n }, (_, i) => i)), ...col(2, 2, [-inv, ...cf]), D2: 'Payback year', D3: 'Cumulative' });
  };
  return {
    title: 'Payback year with a Do loop',
    text: `<p>Column B holds the cash flows of an investment, year 0 is the (negative) investment. The number of years differs from case to case: stop at the first empty row.</p><p>Find the first year in which the cumulative cash flow is <b>≥ 0</b>. Write that year into <b>E2</b> and the cumulative cash flow at that point into <b>E3</b>. If the investment is never paid back, write ${code('never')} into E2 and leave E3 empty.</p>`,
    macro: 'Payback', setup: data(false), alt: [{ label: 'never paid back', setup: data(true) }, { label: 'other cash flows', setup: data(false) }],
    sol: `
Sub Payback()
    Dim i As Long
    Dim cum As Double
    Cells(2, 5) = "never"                 ' default, overwritten when found ⟦Write the default "never" into E2⟧
    i = 2 ⟦*⟧
    Do While Cells(i, 1) <> ""            ' until the first empty row ⟦*⟧
        cum = cum + Cells(i, 2)           ' running total ⟦Add the cash flow; at the first cumulative >= 0 write year and total, then leave the loop⟧
        If cum >= 0 Then ⟦Add the cash flow; at the first cumulative >= 0 write year and total, then leave the loop⟧
            Cells(2, 5) = Cells(i, 1) ⟦Add the cash flow; at the first cumulative >= 0 write year and total, then leave the loop⟧
            Cells(3, 5) = cum ⟦Add the cash flow; at the first cumulative >= 0 write year and total, then leave the loop⟧
            Exit Do                       ' first match: stop ⟦Add the cash flow; at the first cumulative >= 0 write year and total, then leave the loop⟧
        End If ⟦Add the cash flow; at the first cumulative >= 0 write year and total, then leave the loop⟧
        i = i + 1 ⟦Go to the next row⟧
    Loop ⟦*⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:E12' }],
    hints: ['Do While Cells(i, 1) <> "" … Loop runs until the first empty row; you move i on yourself with i = i + 1. Keep a running total cum = cum + Cells(i, 2).', 'If cum >= 0 Then: write Cells(i, 1) into E2 and cum into E3, then Exit Do. Before the loop write "never" into E2.'],
    explain: 'A Do loop is the tool when the number of passes is unknown. The If must test the running total, not the single cash flow. Exit Do stops at the first match; without it every later year would overwrite the answer, because the total stays ≥ 0.',
    bugs: [
      ['            Exit Do', "            ' Exit Do", 'Without Exit Do the later years overwrite the answer: the total stays ≥ 0.'],
      ['If cum >= 0 Then', 'If Cells(i, 2) >= 0 Then', 'The condition checks the single cash flow instead of the running total.'],
      ['        i = i + 1', "        ' i = i + 1", 'i never moves: the loop reads the same row forever.'],
    ],
  };
} };

/* ---------------------------------------------------------------- 4 Arrays & strings */
const c4Array: Family = { key: 'c4.array', chapter: '4', name: 'Arrays: sum, average, maximum', level: 1, make() {
  const n = ri(5, 10);
  const vals = () => Array.from({ length: n }, () => rd(80 + Math.random() * 60, 2));
  const set = (v: number[]) => one({ A1: 'Day', B1: 'Price', ...col(1, 2, v.map((_, i) => i + 1)), ...col(2, 2, v), D2: 'Total', D3: 'Average', D4: 'Max', D5: 'Day of max' });
  return {
    title: 'Store prices in an array',
    text: `<p><b>B2:B${n + 1}</b> hold ${n} prices. Store them in an array ${code(`prices(1 To ${n})`)} and write into column E: the total (E2), the average (E3), the highest price (E4) and the day on which it occurred (E5; the first day if it occurs twice).</p>`,
    macro: 'Prices', setup: set(vals()), alt: [{ label: 'other prices', setup: set(vals()) }],
    sol: `
Sub Prices()
    Dim prices(1 To ${n}) As Double
    Dim i As Long, best As Long
    Dim total As Double, maxP As Double
    For i = 1 To ${n} ⟦*⟧
        prices(i) = Cells(i + 1, 2)       ' day i is in row i + 1 ⟦Fill the array and add up the total⟧
        total = total + prices(i)         ' accumulator ⟦Fill the array and add up the total⟧
    Next i ⟦*⟧
    maxP = prices(1)                      ' start with the first value ⟦Find the maximum and its day⟧
    best = 1 ⟦Find the maximum and its day⟧
    For i = 2 To ${n} ⟦Find the maximum and its day⟧
        If prices(i) > maxP Then ⟦Find the maximum and its day⟧
            maxP = prices(i) ⟦Find the maximum and its day⟧
            best = i ⟦Find the maximum and its day⟧
        End If ⟦Find the maximum and its day⟧
    Next i ⟦Find the maximum and its day⟧
    Cells(2, 5) = total ⟦Write the results into E2:E5⟧
    Cells(3, 5) = total / ${n} ⟦Write the results into E2:E5⟧
    Cells(4, 5) = maxP ⟦Write the results into E2:E5⟧
    Cells(5, 5) = best ⟦Write the results into E2:E5⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:E' + (n + 1) }],
    hints: ['First loop: prices(i) = Cells(i + 1, 2) and total = total + prices(i). The array keeps every value, a simple variable only the last one.', 'Maximum: maxP = prices(1), then For i = 2 To ' + n + ': If prices(i) > maxP Then maxP = prices(i): best = i.'],
    explain: 'The array keeps all prices, so a second loop can look for the maximum. Starting with maxP = prices(1) works for any data (starting with 0 fails if all values are negative). > keeps the first day when the maximum occurs twice.',
    bugs: [
      [`Cells(3, 5) = total / ${n}`, `Cells(3, 5) = total / ${n - 1}`, `The average divides by ${n - 1} instead of ${n}.`],
      ['If prices(i) > maxP Then', 'If prices(i) < maxP Then', '< finds the minimum, not the maximum.'],
      [`For i = 1 To ${n}`, `For i = 1 To ${n + 1}`, `prices(${n + 1}) does not exist: Subscript out of range (9).`],
    ],
  };
} };

const c4Strings: Family = { key: 'c4.strings', chapter: '4', name: 'String functions: Mid, Left, Right, Split, Val', level: 2, make() {
  const n = ri(5, 7);
  const v = Math.random();
  if (v < 0.4) {
    const codes = () => Array.from({ length: n }, () => pick(TICKERS) + '_' + ri(2014, 2026) + 'Q' + ri(1, 4));
    const set = (c: string[]) => one({ A1: 'Code', B1: 'Year', C1: 'Quarter', ...col(1, 2, c) });
    return {
      title: 'Year and quarter from a code',
      text: `<p><b>A2:A${n + 1}</b> hold codes such as ${code('NVDA_2024Q3')} or ${code('T_2023Q1')}; the tickers have different lengths. Write the year as a number into column <b>B</b> and the quarter as a number into column <b>C</b>.</p>`,
      macro: 'SplitCode', setup: set(codes()), alt: [{ label: 'other codes', setup: set(codes()) }],
      sol: `
Sub SplitCode()
    Dim i As Long
    Dim s As String
    For i = 2 To ${n + 1} ⟦*⟧
        s = Cells(i, 1) ⟦*⟧
        Cells(i, 2) = Val(Mid(s, Len(s) - 5, 4))   ' the year starts 6 characters from the end ⟦Take the year with Mid counted from the end, and the quarter with Right⟧
        Cells(i, 3) = Val(Right(s, 1)) ⟦Take the year with Mid counted from the end, and the quarter with Right⟧
    Next i ⟦*⟧
End Sub`,
      checks: [{ k: 'cells', ref: 'A1:C' + (n + 1) }],
      hints: ['The ticker length varies, the end does not: "2024Q3" is always the last 6 characters. Mid(s, start, length) counts from 1.', 'Year: Val(Mid(s, Len(s) - 5, 4)). Quarter: Val(Right(s, 1)).'],
      explain: 'Count from the stable end: with Len(s) = L the year starts at position L − 5. Val turns the text into a number (the point is always the decimal sign); without it the cell would hold the text "2024".',
      bugs: [
        ['Val(Mid(s, Len(s) - 5, 4))', 'Val(Mid(s, Len(s) - 6, 4))', 'The start is one character too early: the underscore comes first and Val gives 0.'],
        ['Val(Right(s, 1))', 'Val(Left(s, 1))', 'Left takes the first character of the ticker.'],
      ],
    };
  }
  if (v < 0.7) {
    const pairs = ['EURUSD', 'GBPUSD', 'USDJPY', 'EURCHF', 'EURGBP', 'AUDUSD', 'USDCAD'];
    const quotes = () => Array.from({ length: n }, () => pick(pairs) + '=' + vb(rd(0.5 + Math.random() * 1.5, 4)));
    const set = (q: string[]) => one({ A1: 'Quote', B1: 'Base', C1: 'Quote ccy', D1: 'Rate', ...col(1, 2, q) });
    return {
      title: 'Currency quotes: Left, Mid, Val',
      text: `<p><b>A2:A${n + 1}</b> hold quotes such as ${code('EURUSD=1.0832')}. Write the base currency (first 3 letters) into column <b>B</b>, the quote currency (letters 4–6) into column <b>C</b> and the rate as a number into column <b>D</b>.</p>`,
      macro: 'Quotes', setup: set(quotes()), alt: [{ label: 'other quotes', setup: set(quotes()) }],
      sol: `
Sub Quotes()
    Dim i As Long
    Dim s As String
    For i = 2 To ${n + 1} ⟦*⟧
        s = Cells(i, 1) ⟦*⟧
        Cells(i, 2) = Left(s, 3) ⟦Split the quote with Left, Mid and Val⟧
        Cells(i, 3) = Mid(s, 4, 3)         ' 3 characters from position 4 ⟦Split the quote with Left, Mid and Val⟧
        Cells(i, 4) = Val(Mid(s, 8))       ' from position 8 to the end; Val reads the point ⟦Split the quote with Left, Mid and Val⟧
    Next i ⟦*⟧
End Sub`,
      checks: [{ k: 'cells', ref: 'A1:D' + (n + 1) }],
      hints: ['Positions count from 1: "EUR" is 1–3, "USD" is 4–6, "=" is 7, the rate starts at 8.', 'Left(s, 3), Mid(s, 4, 3) and Val(Mid(s, 8)).'],
      explain: 'Mid(s, start, n) takes n characters from position start; without n it takes the rest. Val always reads the point as the decimal sign, CDbl would follow the regional settings and can misread "1.0832".',
      bugs: [
        ['Cells(i, 3) = Mid(s, 4, 3)', 'Cells(i, 3) = Mid(s, 3, 3)', 'Mid starts one position too early.'],
        ['Cells(i, 4) = Val(Mid(s, 8))', 'Cells(i, 4) = Val(Mid(s, 7))', 'From position 7 the text starts with "=", so Val returns 0.'],
      ],
    };
  }
  const dates = () => Array.from({ length: n }, () => `${ri(2015, 2026)}-${String(ri(1, 12)).padStart(2, '0')}-${String(ri(1, 28)).padStart(2, '0')}`);
  const set = (d: string[]) => one({ A1: 'Date', B1: 'Year', C1: 'Month', D1: 'Day', ...col(1, 2, d) });
  return {
    title: 'Split a date with Split',
    text: `<p><b>A2:A${n + 1}</b> hold dates as text such as ${code('2025-03-14')}. Split each with ${code('Split(s, "-")')} and write year, month and day as numbers into columns <b>B</b>, <b>C</b> and <b>D</b>.</p>`,
    macro: 'SplitDate', setup: set(dates()), alt: [{ label: 'other dates', setup: set(dates()) }],
    sol: `
Sub SplitDate()
    Dim i As Long
    Dim parts() As String
    For i = 2 To ${n + 1} ⟦*⟧
        parts = Split(Cells(i, 1), "-")    ' parts(0) = year, parts(1) = month, parts(2) = day ⟦Split the text and write the three parts as numbers⟧
        Cells(i, 2) = Val(parts(0)) ⟦Split the text and write the three parts as numbers⟧
        Cells(i, 3) = Val(parts(1)) ⟦Split the text and write the three parts as numbers⟧
        Cells(i, 4) = Val(parts(2)) ⟦Split the text and write the three parts as numbers⟧
    Next i ⟦*⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:D' + (n + 1) }],
    hints: ['Split returns a one-dimensional array that starts at index 0, even with Option Base 1.', 'parts = Split(Cells(i, 1), "-"), then Val(parts(0)), Val(parts(1)), Val(parts(2)).'],
    explain: 'Split always counts from 0: the k-th piece is parts(k − 1). Val turns "03" into the number 3.',
    bugs: [
      ['Cells(i, 2) = Val(parts(0))', 'Cells(i, 2) = Val(parts(1))', 'Split starts at 0: parts(1) is the month, not the year.'],
      ['Cells(i, 4) = Val(parts(2))', 'Cells(i, 4) = Val(parts(3))', 'parts(3) does not exist: the array runs from 0 to 2, so Subscript out of range (9).'],
    ],
  };
} };

const c4Redim: Family = { key: 'c4.redim', chapter: '4', name: 'Dynamic arrays: ReDim and Range = array', level: 2, make() {
  const set = () => one({ A1: 'Days', B1: ri(4, 14), A2: 'Start price', B2: rd(50 + Math.random() * 100, 2), A3: 'Daily growth', B3: pick([0.001, 0.002, 0.005, 0.01, -0.003]), D1: 'Price path' });
  return {
    title: 'Price path with ReDim',
    text: `<p>B1 holds the number of days n (it changes from case to case), B2 a start price and B3 a daily growth rate g. Build the path price(1) = start, price(i) = price(i − 1) · (1 + g) in a <b>dynamic</b> 2D array ${code('path(1 To n, 1 To 1)')} and write it into <b>D2:D(n + 1)</b> in one step with ${code('Range(…).Value = path')}.</p>`,
    macro: 'PricePath', setup: set(), alt: [{ label: 'other n', setup: set() }, { label: 'another n', setup: set() }],
    sol: `
Sub PricePath()
    Dim n As Long, i As Long
    Dim g As Double
    Dim path() As Double                   ' size unknown yet: empty brackets
    n = Cells(1, 2) ⟦Read n and g⟧
    g = Cells(3, 2) ⟦Read n and g⟧
    ReDim path(1 To n, 1 To 1)             ' 2D: n rows, 1 column ⟦Size the array with ReDim⟧
    path(1, 1) = Cells(2, 2) ⟦Fill the path⟧
    For i = 2 To n ⟦Fill the path⟧
        path(i, 1) = path(i - 1, 1) * (1 + g) ⟦Fill the path⟧
    Next i ⟦Fill the path⟧
    Range(Cells(2, 4), Cells(n + 1, 4)).Value = path   ' same size as the array ⟦Write the whole array into D2:D(n + 1) at once⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:D20' }],
    hints: ['Dim path() As Double without a size, then ReDim path(1 To n, 1 To 1) once n is known. Dim path(1 To n) would be a compile error.', 'Range(Cells(2, 4), Cells(n + 1, 4)).Value = path writes all n values at once; the range must be exactly n × 1.'],
    explain: 'The size in Dim must be a constant, so a size from a cell needs Dim … () and ReDim. A column range takes a 2D array (n × 1); a 1D array would fill a row. Writing the whole array at once is much faster than cell by cell.',
    bugs: [
      ['ReDim path(1 To n, 1 To 1)', 'ReDim path(1 To n - 1, 1 To 1)', 'The array is one row too short: path(n, 1) is out of range (9).'],
      ['Range(Cells(2, 4), Cells(n + 1, 4)).Value = path', 'Range(Cells(2, 4), Cells(n, 4)).Value = path', 'The range is one cell shorter than the array, so the last price is cut off.'],
      ['path(i, 1) = path(i - 1, 1) * (1 + g)', 'path(i, 1) = path(1, 1) * (1 + g)', 'Every day grows from the start price instead of the previous day.'],
    ],
  };
} };

/* ---------------------------------------------------------------- 6 Subs, Call & functions */
const c6If: Family = { key: 'c6.if', chapter: '6', name: 'Function with If', level: 2, make() {
  const v = Math.random();
  if (v < 0.4) {
    const T = pick([0.5, 0.6, 0.7, 0.8, 1]), prem = pick([0.02, 0.03, 0.04]);
    const cs = () => [rd(0.07 + Math.random() * 0.06, 3), rd(0.02 + Math.random() * 0.03, 3)];
    const cases = [[...cs(), T * 100, 100, 0.25], [...cs(), rd(T * 100 - 10), 100, 0.3], [...cs(), rd(T * 100 + 30), 100, 0.21], [...cs(), 0, 100, 0.3], [...cs(), 150, 100, 0.2]];
    return {
      title: 'Cost of equity with a default premium',
      text: `<p>Write the function for the cost of equity (Modigliani–Miller with taxes):</p><p class="formula">re = ru + D/E · (ru − rd) · (1 − τ)</p><p>If D/E is <b>greater than ${vb(T)}</b>, add a default premium of <b>${vb(prem)}</b> to rd first. The macro ${code('Test')} prints two examples into the Immediate window.</p>`,
      macro: 'Test', setup: one({}),
      sol: `
Function CostOfEquity(ru As Double, rd As Double, D As Double, E As Double, taxRate As Double) As Double
    If D / E > ${vb(T)} Then ⟦Add the premium to rd if D / E > ${vb(T)}⟧
        rd = rd + ${vb(prem)} ⟦Add the premium to rd if D / E > ${vb(T)}⟧
    End If ⟦Add the premium to rd if D / E > ${vb(T)}⟧
    CostOfEquity = ru + D / E * (ru - rd) * (1 - taxRate)   ' return: assign to the function name ⟦Return the formula through the function name⟧
End Function

Sub Test()
    Debug.Print CostOfEquity(0.1, 0.05, 50, 100, 0.25)
    Debug.Print CostOfEquity(0.1, 0.05, ${T * 100 + 20}, 100, 0.25)
End Sub`,
      checks: [{ k: 'func', name: 'CostOfEquity', cases }],
      hints: ['A function returns its result by assigning to its own name: CostOfEquity = …', `If D / E > ${vb(T)} Then rd = rd + ${vb(prem)}, then the formula with the (possibly higher) rd.`],
      explain: `The If changes rd before the formula uses it. Exactly ${vb(T)} gets no premium because > excludes the boundary. Note: rd is passed ByRef, so the caller's variable would change too; with literal numbers in the call that does not matter.`,
      bugs: [
        [`If D / E > ${vb(T)} Then`, `If D / E >= ${vb(T)} Then`, `>= also adds the premium at exactly D/E = ${vb(T)}.`],
        ['CostOfEquity = ru + D / E * (ru - rd) * (1 - taxRate)', 'CostOfEquty = ru + D / E * (ru - rd) * (1 - taxRate)', 'The return name is mistyped: a new variable gets the value and the function returns 0.'],
        ['CostOfEquity = ru + D / E * (ru - rd) * (1 - taxRate)', 'CostOfEquity = ru + D / E * (ru - rd) * 1 - taxRate', 'Without brackets VBA subtracts taxRate at the end instead of multiplying by (1 − τ).'],
      ],
    };
  }
  if (v < 0.7) {
    const a = pick([5000, 10000, 20000]), b = a * pick([2, 3, 5]), f = pick([10, 20, 25]), p1 = pick([0.002, 0.003, 0.005]), p2 = pick([0.001, 0.0015]);
    return {
      title: 'Tiered fee function',
      text: `<p>Write ${code('Fee(amount As Double) As Double')} for a broker's fee:</p><ul><li>amount up to and including ${vb(a)} → a flat fee of ${vb(f)}</li><li>amount up to and including ${vb(b)} → ${vb(p1)} × amount</li><li>above → ${vb(p2)} × amount</li></ul>`,
      macro: 'Test', setup: one({}),
      sol: `
Function Fee(amount As Double) As Double
    If amount <= ${vb(a)} Then ⟦Return the fee of the matching tier⟧
        Fee = ${vb(f)} ⟦Return the fee of the matching tier⟧
    ElseIf amount <= ${vb(b)} Then        ' only reached if amount > ${vb(a)} ⟦Return the fee of the matching tier⟧
        Fee = ${vb(p1)} * amount ⟦Return the fee of the matching tier⟧
    Else ⟦Return the fee of the matching tier⟧
        Fee = ${vb(p2)} * amount ⟦Return the fee of the matching tier⟧
    End If ⟦Return the fee of the matching tier⟧
End Function

Sub Test()
    Debug.Print Fee(${a / 2}), Fee(${b}), Fee(${b * 2})
End Sub`,
      checks: [{ k: 'func', name: 'Fee', cases: [[ri(1, a - 1)], [a], [a + 1], [ri(a + 1, b - 1)], [b], [b + 1], [b * ri(2, 9)]] }],
      hints: ['"Up to and including" is <=. Test the lowest tier first; ElseIf is only reached when the tests above were false.', `If amount <= ${vb(a)} Then Fee = ${vb(f)} ElseIf amount <= ${vb(b)} Then Fee = ${vb(p1)} * amount Else Fee = ${vb(p2)} * amount`],
      explain: 'The branches are tested from top to bottom, so the ElseIf only sees amounts above the first limit. <= includes the boundary: exactly ' + vb(a) + ' still pays the flat fee.',
      bugs: [
        [`If amount <= ${vb(a)} Then`, `If amount < ${vb(a)} Then`, `< excludes the boundary: exactly ${vb(a)} pays the percentage fee.`],
        [`ElseIf amount <= ${vb(b)} Then`, `ElseIf amount >= ${vb(b)} Then`, 'The middle tier is tested the wrong way round.'],
      ],
    };
  }
  const allow = pick([8000, 10000, 12000]), rate = pick([0.15, 0.2, 0.25, 0.3]);
  return {
    title: 'Tax with an allowance',
    text: `<p>Write ${code('TaxDue(income As Double) As Double')}: incomes up to an allowance of ${vb(allow)} are tax-free; above it, ${vb(rate)} of the part above the allowance is due. A negative income returns ${code('-1')} as an error code.</p>`,
    macro: 'Test', setup: one({}),
    sol: `
Function TaxDue(income As Double) As Double
    If income < 0 Then ⟦Return -1 for a negative income and leave the function⟧
        TaxDue = -1 ⟦Return -1 for a negative income and leave the function⟧
        Exit Function                     ' nothing more to do ⟦Return -1 for a negative income and leave the function⟧
    End If ⟦Return -1 for a negative income and leave the function⟧
    If income > ${vb(allow)} Then ⟦Tax only the part above the allowance⟧
        TaxDue = (income - ${vb(allow)}) * ${vb(rate)} ⟦Tax only the part above the allowance⟧
    Else ⟦Tax only the part above the allowance⟧
        TaxDue = 0 ⟦Tax only the part above the allowance⟧
    End If ⟦Tax only the part above the allowance⟧
End Function

Sub Test()
    Debug.Print TaxDue(${allow / 2}), TaxDue(${allow * 3})
End Sub`,
    checks: [{ k: 'func', name: 'TaxDue', cases: [[-ri(1, 1000)], [0], [ri(1, allow - 1)], [allow], [allow + ri(1, 5000)], [allow * ri(3, 9)]] }],
    hints: ['Check the input first: If income < 0 Then TaxDue = -1: Exit Function.', `TaxDue = (income - ${vb(allow)}) * ${vb(rate)} when the income is above the allowance, otherwise 0.`],
    explain: 'Exit Function leaves the function at once with the value assigned so far. Checking invalid input first is the pattern from the tax case: never calculate with invalid data.',
    bugs: [
      [`TaxDue = (income - ${vb(allow)}) * ${vb(rate)}`, `TaxDue = income - ${vb(allow)} * ${vb(rate)}`, 'Without brackets VBA multiplies the allowance by the rate first.'],
      ['        Exit Function', "        ' Exit Function", 'Without Exit Function the code goes on and overwrites the -1 with 0.'],
    ],
  };
} };

const c6Call: Family = { key: 'c6.call', chapter: '6', name: 'Outer sub calls an inner sub', level: 2, make() {
  const T = pick([40000, 50000, 60000]);
  const data = () => { const n = ri(4, 8); return one({ A1: 'Income', B1: 'Class', ...col(1, 2, shuffle([T, ...Array.from({ length: n - 1 }, () => ri(20, 120) * 1000)])) }); };
  return {
    title: 'Call Classify for every row',
    text: `<p>The sub ${code('Classify(income, out_row)')} is finished: it writes ${code('High')} or ${code('Low')} into column B of row out_row. Do not change it.</p><p>Write the outer sub ${code('Classify_All')}: for every income in column A (from row 2 down to the first empty cell; the number of rows varies) read the income and call ${code('Classify')} for that row.</p>`,
    macro: 'Classify_All', setup: data(), alt: [{ label: 'more rows', setup: data() }, { label: 'other incomes', setup: data() }],
    sol: `
Sub Classify(income As Double, out_row As Long)
    If income > ${T} Then
        Cells(out_row, 2) = "High"
    Else
        Cells(out_row, 2) = "Low"
    End If
End Sub

Sub Classify_All()
    Dim income As Double
    Dim r As Long
    r = 2 ⟦*⟧
    Do While Cells(r, 1) <> "" ⟦*⟧
        income = Cells(r, 1) ⟦Read the income of row r and call Classify for that row⟧
        Call Classify(income, r)          ' with Call: brackets ⟦Read the income of row r and call Classify for that row⟧
        r = r + 1 ⟦Next row⟧
    Loop ⟦*⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:B12' }],
    hints: ['The outer sub only does the flow: loop over the rows, read the input, call the inner sub. Do While Cells(r, 1) <> "" stops at the first empty row.', 'Call Classify(income, r) or, without Call and without brackets, Classify income, r.'],
    explain: 'Arguments are matched by position: income goes to income, r goes to out_row. With Call the arguments need brackets; without Call they must not have them: Classify(income, r) on its own is a syntax error. income and r are declared with the same types as the parameters, as ByRef requires.',
    bugs: [
      ['Call Classify(income, r)', 'Classify(income, r)', 'Without Call, two arguments in brackets are a syntax error (Expected: =).'],
      ['Call Classify(income, r)', 'Call Classify(r, income)', 'The arguments are matched by position: income and row are swapped.'],
      ['    Dim r As Long', '    Dim r As Integer', 'ByRef needs the exact type: an Integer variable passed to out_row As Long is a compile error (ByRef argument type mismatch).'],
    ],
  };
} };

const c6Udf: Family = { key: 'c6.udf', chapter: '6', name: 'User-defined functions', level: 2, make() {
  const v = Math.random();
  if (v < 0.3) return {
    title: 'CAGR as a function',
    text: `<p>Write ${code('CAGR(startValue As Double, endValue As Double, years As Double) As Double')}, the compound annual growth rate:</p><p class="formula">CAGR = (end / start) ^ (1 / years) − 1</p>`,
    macro: 'Test', setup: one({}),
    sol: `
Function CAGR(startValue As Double, endValue As Double, years As Double) As Double
    CAGR = (endValue / startValue) ^ (1 / years) - 1   ' brackets around 1 / years ⟦Return the growth rate through the function name⟧
End Function

Sub Test()
    Debug.Print CAGR(100, 150, 5)
End Sub`,
    checks: [{ k: 'func', name: 'CAGR', cases: Array.from({ length: 5 }, () => [ri(50, 200), ri(60, 400), ri(1, 12)]) }],
    hints: ['A function returns its result by assigning to its own name.', 'CAGR = (endValue / startValue) ^ (1 / years) - 1'],
    explain: '^ binds before /, so ^ 1 / years would compute (…) ^ 1 and then divide by years. A typo in the name on the left (CAGRR = …) gives no error but returns 0.',
    bugs: [
      ['^ (1 / years) - 1', '^ 1 / years - 1', '^ binds before /: the code takes the power 1 and then divides by years.'],
      ['    CAGR = (endValue / startValue)', '    CAGRR = (endValue / startValue)', 'The return name is mistyped: the function returns 0.'],
    ],
  };
  if (v < 0.55) return {
    title: 'Present value of an annuity',
    text: `<p>Write ${code('AnnuityPV(c As Double, r As Double, n As Long) As Double')}: the present value of n yearly payments c at rate r. Use a ${code('For')} loop that discounts each payment: c / (1 + r) ^ t for t = 1 … n.</p>`,
    macro: 'Test', setup: one({}),
    sol: `
Function AnnuityPV(c As Double, r As Double, n As Long) As Double
    Dim t As Long
    Dim total As Double
    For t = 1 To n ⟦Add up the discounted payments⟧
        total = total + c / (1 + r) ^ t   ' payment t, discounted t years ⟦Add up the discounted payments⟧
    Next t ⟦Add up the discounted payments⟧
    AnnuityPV = total ⟦Return the total⟧
End Function

Sub Test()
    Debug.Print AnnuityPV(100, 0.05, 10)
End Sub`,
    checks: [{ k: 'func', name: 'AnnuityPV', cases: Array.from({ length: 5 }, () => [ri(1, 50) * 10, pick([0.02, 0.03, 0.05, 0.08, 0.1]), ri(1, 20)]) }],
    hints: ['Accumulator pattern: total = total + … inside For t = 1 To n.', 'total = total + c / (1 + r) ^ t, then AnnuityPV = total.'],
    explain: 'Each payment is discounted with its own exponent t. ^ binds before /, so c / (1 + r) ^ t divides c by the discount factor. The function name receives the result once, after the loop.',
    bugs: [
      ['For t = 1 To n', 'For t = 0 To n', 'Starting at t = 0 adds a payment today that does not exist.'],
      ['total = total + c / (1 + r) ^ t', 'total = c / (1 + r) ^ t', 'Without total + the loop keeps only the last payment.'],
    ],
  };
  if (v < 0.8) {
    const words = ['hello', 'portfolio', 'Lisbon', 'VBA', 'Sharpe', 'returns', 'Catolica'];
    return {
      title: 'Reverse a string',
      text: `<p>Write ${code('Reverse(s As String) As String')} that returns the text backwards (${code('"hello"')} → ${code('"olleh"')}), with ${code('Len')}, ${code('Mid')} and a loop.</p>`,
      macro: 'Test', setup: one({}),
      sol: `
Function Reverse(s As String) As String
    Dim L As Long, p As Long
    L = Len(s) ⟦Loop over the positions and append the characters from the back⟧
    For p = 1 To L ⟦Loop over the positions and append the characters from the back⟧
        Reverse = Reverse & Mid(s, L + 1 - p, 1)   ' p = 1 takes the last character ⟦Loop over the positions and append the characters from the back⟧
    Next p ⟦Loop over the positions and append the characters from the back⟧
End Function

Sub Test()
    Debug.Print Reverse("hello")
End Sub`,
      checks: [{ k: 'func', name: 'Reverse', cases: [...shuffle([...words]).slice(0, 3).map(w => [w]), ['a'], ['']] }],
      hints: ['Mid(s, k, 1) is the character at position k (from 1). The function name works like a variable that starts as "".', 'For p = 1 To Len(s): Reverse = Reverse & Mid(s, L + 1 - p, 1).'],
      explain: 'For p = 1 the position L + 1 − p is L, the last character; for p = L it is 1. With L − p the last pass would ask for position 0: error 5.',
      bugs: [
        ['Mid(s, L + 1 - p, 1)', 'Mid(s, L - p, 1)', 'For p = L the start is 0: Invalid procedure call or argument (5).'],
        ['Reverse = Reverse & Mid(s, L + 1 - p, 1)', 'Reverse = Mid(s, L + 1 - p, 1) & Reverse', 'Putting each character in front rebuilds the original order.'],
      ],
    };
  }
  return {
    title: 'Count a character',
    text: `<p>Write ${code('CountChar(s As String, ch As String) As Long')} that returns how often the single character ch occurs in s, with a loop over ${code('Mid(s, i, 1)')}.</p>`,
    macro: 'Test', setup: one({}),
    sol: `
Function CountChar(s As String, ch As String) As Long
    Dim i As Long
    For i = 1 To Len(s) ⟦Compare every character with ch and count the matches⟧
        If Mid(s, i, 1) = ch Then CountChar = CountChar + 1   ' single-line If: no End If ⟦Compare every character with ch and count the matches⟧
    Next i ⟦Compare every character with ch and count the matches⟧
End Function

Sub Test()
    Debug.Print CountChar("2025-01-01T09:30:00,100.0", ",")
End Sub`,
    checks: [{ k: 'func', name: 'CountChar', cases: [['2025-01-01T09:30:00,100.0,60.0', ','], ['banana', 'a'], ['Mississippi', 's'], ['abc', 'x'], ['', 'a']] }],
    hints: ['Positions run from 1 to Len(s).', 'If Mid(s, i, 1) = ch Then CountChar = CountChar + 1'],
    explain: 'The function name starts at 0 and serves as the counter. Text comparison is case-sensitive: "A" is not "a".',
    bugs: [
      ['For i = 1 To Len(s)', 'For i = 0 To Len(s)', 'Mid(s, 0, 1) is an invalid call (5): counting starts at 1.'],
      ['For i = 1 To Len(s)', 'For i = 2 To Len(s)', 'The first character is never checked.'],
    ],
  };
} };

const c6Wf: Family = { key: 'c6.wf', chapter: '6', name: 'WorksheetFunction on Range objects', level: 2, make() {
  const k = ri(3, 5), n = ri(8, 14);
  const stats = shuffle([['Mean', 'Average'], ['StDev', 'StDev_S'], ['Min', 'Min'], ['Max', 'Max'], ['Median', 'Median']]).slice(0, ri(2, 3));
  const sharpe = Math.random() < 0.5;
  const data = () => {
    const c: Cells = { A1: 'Day' };
    for (let j = 1; j <= k; j++) c[A1(1, 1 + j)] = 'Asset ' + j;
    for (let i = 1; i <= n; i++) { c[A1(1 + i, 1)] = i; for (let j = 1; j <= k; j++) c[A1(1 + i, 1 + j)] = rd(gauss(0.05, 0.1), 4); }
    stats.forEach((s, m) => { c[A1(n + 3 + m, 1)] = s[0]; });
    if (sharpe) c[A1(n + 3 + stats.length, 1)] = 'Sharpe';
    return one(c);
  };
  const out = n + 3;
  return {
    title: 'Summary table with WorksheetFunction',
    text: `<p>${k} assets have ${n} returns each in <b>B2:${A1(n + 1, k + 1)}</b>. Below each column, from row ${out}, write ${stats.map(s => s[0].toLowerCase() === 'stdev' ? 'the sample standard deviation' : 'the ' + s[0].toLowerCase()).join(', ')}${sharpe ? ' and the Sharpe ratio mean / standard deviation (rf = 0)' : ''} in the order of the labels in column A. Use a ${code('Range')} variable per column and ${code('Application.WorksheetFunction')}.</p>`,
    macro: 'Summary', setup: data(), alt: [{ label: 'other returns', setup: data() }],
    sol: `
Sub Summary()
    Dim ws As Worksheet
    Dim rng As Range
    Dim j As Long
    Set ws = Worksheets("Sheet1")
    For j = 1 To ${k} ⟦*⟧
        Set rng = ws.Range(ws.Cells(2, j + 1), ws.Cells(${n + 1}, j + 1))   ' column of asset j ⟦Set rng to the returns of asset j⟧
${stats.map((s, m) => `        ws.Cells(${out + m}, j + 1) = Application.WorksheetFunction.${s[1]}(rng) ⟦Write the statistics below the column⟧`).join('\n')}${sharpe ? `\n        ws.Cells(${out + stats.length}, j + 1) = Application.WorksheetFunction.Average(rng) / Application.WorksheetFunction.StDev_S(rng) ⟦Write the statistics below the column⟧` : ''}
    Next j ⟦*⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:' + A1(out + stats.length + 1, k + 1) }],
    hints: ['ws.Range(ws.Cells(2, j + 1), ws.Cells(' + (n + 1) + ', j + 1)) is the column of asset j. A Range is an object: Set.', 'ws.Cells(' + out + ', j + 1) = Application.WorksheetFunction.' + stats[0][1] + '(rng)' + (stats.some(s => s[1] === 'StDev_S') || sharpe ? ' · sample standard deviation = StDev_S' : '')],
    explain: 'Only the column changes between the assets, so one loop builds a new Range per column. In VBA the dot of the Excel name becomes an underscore (STDEV.S → StDev_S) and the arguments are separated by commas. StDev_S divides by n − 1, as is right for a sample.',
    bugs: [
      [`ws.Cells(${n + 1}, j + 1))`, `ws.Cells(${n}, j + 1))`, 'The range stops one row early: the last return is missing.'],
      ['Set rng = ws.Range(', 'rng = ws.Range(', 'A Range is an object: without Set, error 91.'],
      ...(stats.some(s => s[1] === 'StDev_S') ? [['StDev_S(rng)', 'StDev_P(rng)', 'StDev_P is the population standard deviation (divides by n), not the sample one.'] as [string, string, string]] : []),
    ],
  };
} };

/* ---------------------------------------------------------------- 6 Programs built from own subs and functions */
const c6Modular: Family = { key: 'c6.modular', chapter: '6', name: 'A macro that calls your own subs', level: 3, make() {
  if (Math.random() < 0.5) {
    const n = ri(6, 11);
    const data = () => {
      const c: Cells = { A1: 'Price', C1: 'Return', E2: 'Average return', E3: 'Best day', E4: 'Days' };
      let p = ri(40, 300);
      for (let i = 0; i < ri(n - 2, n + 2); i++) { c[A1(2 + i, 1)] = rd(p, 2); p *= 1 + gauss(0.002, 0.03); }
      for (let i = 0; i < n + 4; i++) c[A1(2 + i, 3)] = rd(gauss(0, 0.05), 4);   // old results
      c.F2 = 0.5; c.F3 = 0.9; c.F4 = 99;
      return one(c);
    };
    return {
      title: 'Return report in three subs',
      text: `<p>Column A holds daily prices from A2 down (the number of rows varies). Column C and F2:F4 still hold <b>old results</b>.</p><p>Write three subs of your own, each with one job, and a macro that does nothing but call them with ${code('Call')}, in this order:</p><ol><li>a sub that clears <b>C2:C40</b> and <b>F2:F4</b> (${code('ClearContents')});</li><li>a sub that writes the daily return price / previous price − 1 into column C, from row 3 down to the last price;</li><li>a sub that writes the average return into <b>F2</b>, the best return into <b>F3</b> and the number of returns into <b>F4</b>, reading column C from row 3 down to the first empty cell.</li></ol>`,
      macro: 'Analyse', setup: data(), alt: [{ label: 'other prices', setup: data() }, { label: 'other prices', setup: data() }],
      sol: `
Sub ClearOld()
    Range("C2:C40").ClearContents ⟦Clear C2:C40 and F2:F4⟧
    Range("F2:F4").ClearContents ⟦Clear C2:C40 and F2:F4⟧
End Sub

Sub WriteReturns()
    Dim r As Long
    r = 3 ⟦*⟧
    Do While Cells(r, 1) <> "" ⟦Loop from row 3 to the last price and write the return into column C⟧
        Cells(r, 3) = Cells(r, 1) / Cells(r - 1, 1) - 1   ' today / yesterday - 1 ⟦Loop from row 3 to the last price and write the return into column C⟧
        r = r + 1 ⟦Loop from row 3 to the last price and write the return into column C⟧
    Loop ⟦Loop from row 3 to the last price and write the return into column C⟧
End Sub

Sub WriteSummary()
    Dim r As Long, n As Long
    Dim total As Double, best As Double
    r = 3 ⟦*⟧
    best = Cells(3, 3)                    ' start with the first return, not with 0 ⟦*⟧
    Do While Cells(r, 3) <> "" ⟦Add up the returns, keep the best and count them⟧
        total = total + Cells(r, 3) ⟦Add up the returns, keep the best and count them⟧
        If Cells(r, 3) > best Then best = Cells(r, 3) ⟦Add up the returns, keep the best and count them⟧
        n = n + 1 ⟦Add up the returns, keep the best and count them⟧
        r = r + 1 ⟦Add up the returns, keep the best and count them⟧
    Loop ⟦Add up the returns, keep the best and count them⟧
    Cells(2, 6) = total / n ⟦Write the average, the best return and the count into F2:F4⟧
    Cells(3, 6) = best ⟦Write the average, the best return and the count into F2:F4⟧
    Cells(4, 6) = n ⟦Write the average, the best return and the count into F2:F4⟧
End Sub

Sub Analyse()
    Call ClearOld                         ' first the old results go ⟦Call the three subs: clear, returns, summary⟧
    Call WriteReturns ⟦Call the three subs: clear, returns, summary⟧
    Call WriteSummary                     ' reads what WriteReturns wrote ⟦Call the three subs: clear, returns, summary⟧
End Sub`,
      checks: [{ k: 'cells', ref: 'A1:F' + (n + 10) }, { k: 'uses', subs: 3 }],
      hints: ['The macro only fixes the order: clear, then the returns, then the summary, because the summary reads what the returns sub wrote. Subs without arguments are called with Call Name.', 'Call ClearOld / Call WriteReturns / Call WriteSummary. In the returns sub: r = 3, Do While Cells(r, 1) <> "": Cells(r, 3) = Cells(r, 1) / Cells(r - 1, 1) - 1: r = r + 1: Loop.'],
      explain: 'Each sub does one job and can be tested on its own with F5 or F8. The order matters: the summary reads column C until the first empty cell, so the old results have to be cleared and the new returns written before it runs. Call Name runs a sub and comes back to the next line of the macro.',
      bugs: [
        ['    Call WriteReturns ⟦', '    Call WriteSummary ⟦', 'WriteSummary runs before the returns exist: the summary reads an empty column.'],
        ['Range("C2:C40").ClearContents', 'Range("C3:C40").ClearContents', 'C2 keeps its old value: the clearing starts one row too low.'],
        ['Cells(r, 1) / Cells(r - 1, 1) - 1', 'Cells(r, 1) / Cells(r - 1, 1)', 'Without − 1 the sub writes the gross return (1.02) instead of the return (0.02).'],
        ['    Cells(2, 6) = total / n', '    Cells(2, 6) = total / r', 'r is the row after the last return, not the number of returns.'],
      ].map(([a, b, w]) => [a.replace(' ⟦', ''), b.replace(' ⟦', ''), w] as [string, string, string]),
    };
  }
  const n = ri(5, 9), vat = pick([0.06, 0.13, 0.19, 0.2, 0.23]), lim = pick([200, 250, 500, 1000]);
  const data = () => {
    const c: Cells = { A1: 'Item', B1: 'Quantity', C1: 'Unit price', D1: 'Amount', F2: 'Net total', F3: 'VAT', F4: 'Lines over ' + lim };
    const m = ri(n - 2, n + 2);
    for (let i = 0; i < m; i++) { c[A1(2 + i, 1)] = 'Item ' + (i + 1); c[A1(2 + i, 2)] = ri(1, 40); c[A1(2 + i, 3)] = rd(1 + Math.random() * 120, 2); }
    for (let i = 0; i < n + 4; i++) c[A1(2 + i, 4)] = ri(1, 999);   // old amounts
    c.G2 = 1; c.G3 = 2; c.G4 = 3;
    return one(c);
  };
  return {
    title: 'Invoice in three subs',
    text: `<p>From row 2 down, column A holds items, B quantities and C unit prices (the number of rows varies). Column D and G2:G4 still hold <b>old results</b>. The VAT rate is <b>${vb(vat)}</b>.</p><p>Write three subs of your own and a macro that only calls them with ${code('Call')}, in this order:</p><ol><li>a sub that clears <b>D2:D40</b> and <b>G2:G4</b>;</li><li>a sub that writes quantity × unit price into column D for every item;</li><li>a sub that writes the net total of column D into <b>G2</b>, the VAT on it into <b>G3</b> and the number of amounts over ${lim} into <b>G4</b>.</li></ol>`,
    macro: 'Invoice', setup: data(), alt: [{ label: 'other items', setup: data() }, { label: 'other items', setup: data() }],
    sol: `
Sub ClearOld()
    Range("D2:D40").ClearContents ⟦Clear D2:D40 and G2:G4⟧
    Range("G2:G4").ClearContents ⟦Clear D2:D40 and G2:G4⟧
End Sub

Sub WriteAmounts()
    Dim r As Long
    r = 2 ⟦*⟧
    Do While Cells(r, 1) <> "" ⟦Write quantity times unit price into column D for every item⟧
        Cells(r, 4) = Cells(r, 2) * Cells(r, 3) ⟦Write quantity times unit price into column D for every item⟧
        r = r + 1 ⟦Write quantity times unit price into column D for every item⟧
    Loop ⟦Write quantity times unit price into column D for every item⟧
End Sub

Sub WriteTotals()
    Dim r As Long, n As Long
    Dim total As Double
    r = 2 ⟦*⟧
    Do While Cells(r, 4) <> "" ⟦Add up column D and count the amounts over ${lim}⟧
        total = total + Cells(r, 4) ⟦Add up column D and count the amounts over ${lim}⟧
        If Cells(r, 4) > ${lim} Then n = n + 1 ⟦Add up column D and count the amounts over ${lim}⟧
        r = r + 1 ⟦Add up column D and count the amounts over ${lim}⟧
    Loop ⟦Add up column D and count the amounts over ${lim}⟧
    Cells(2, 7) = total ⟦Write the total, the VAT and the count into G2:G4⟧
    Cells(3, 7) = total * ${vb(vat)} ⟦Write the total, the VAT and the count into G2:G4⟧
    Cells(4, 7) = n ⟦Write the total, the VAT and the count into G2:G4⟧
End Sub

Sub Invoice()
    Call ClearOld ⟦Call the three subs: clear, amounts, totals⟧
    Call WriteAmounts ⟦Call the three subs: clear, amounts, totals⟧
    Call WriteTotals                      ' needs the amounts ⟦Call the three subs: clear, amounts, totals⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:G' + (n + 10) }, { k: 'uses', subs: 3 }],
    hints: ['One job per sub, and the macro only sets the order: clear, amounts, totals. The totals sub reads column D down to the first empty cell, so the old amounts must be gone first.', 'Call ClearOld / Call WriteAmounts / Call WriteTotals. In the amounts sub: Cells(r, 4) = Cells(r, 2) * Cells(r, 3) inside Do While Cells(r, 1) <> "".'],
    explain: 'Splitting the macro into subs keeps each part short and testable. Clearing first matters twice: rows of an older, longer invoice would stay in column D, and the totals sub would add them up. Call Name runs the sub and returns to the next line.',
    bugs: [
      ['    Call ClearOld\n', '', 'Without clearing, the old amounts below the last item are added to the total.'],
      ['    Call WriteAmounts\n', '', 'The amounts are never written: the totals sub reads an empty column.'],
      ['If Cells(r, 4) > ' + lim, 'If Cells(r, 2) > ' + lim, 'The count compares the quantity, not the amount.'],
      ['total * ' + vb(vat), 'total * (1 + ' + vb(vat) + ')', 'That is the gross total, not the VAT.'],
    ],
  };
} };

const c6Args: Family = { key: 'c6.args', chapter: '6', name: 'Subs with arguments, called in a loop', level: 3, make() {
  const k = ri(3, 5), n = ri(6, 12), gap = ri(2, 3), out = n + 1 + gap;
  const data = () => {
    const c: Cells = { A1: 'Day' };
    for (let j = 1; j <= k; j++) c[A1(1, 1 + j)] = pick(TICKERS) + j;
    for (let i = 1; i <= n; i++) { c[A1(1 + i, 1)] = i; for (let j = 1; j <= k; j++) c[A1(1 + i, 1 + j)] = rd(gauss(0.01, 0.04), 4); }
    return one(c);
  };
  const last = colName(k + 1);
  return {
    title: 'One sub per column, called with arguments',
    text: `<p>B2:${last}${n + 1} hold ${n} returns for each of ${k} assets. Write two subs <b>with arguments</b> and a macro that calls them:</p><ul><li>a sub that takes a row number and writes the labels ${code('Mean')}, ${code('Min')} and ${code('Max')} into column A from that row down;</li><li>a sub that takes a column number and a row number and writes the mean, the minimum and the maximum of that column's returns (rows 2 to ${n + 1}) from that row down, with a loop of its own;</li><li>the macro calls the label sub once for row ${out} and the column sub for every asset column, with ${code('Call')}.</li></ul>`,
    macro: 'Report', setup: data(), alt: [{ label: 'other returns', setup: data() }],
    sol: `
Sub WriteLabels(out_row As Long)
    Cells(out_row, 1) = "Mean" ⟦Write Mean, Min and Max into column A from out_row down⟧
    Cells(out_row + 1, 1) = "Min" ⟦Write Mean, Min and Max into column A from out_row down⟧
    Cells(out_row + 2, 1) = "Max" ⟦Write Mean, Min and Max into column A from out_row down⟧
End Sub

Sub ColumnStats(c As Long, out_row As Long)
    Dim r As Long
    Dim total As Double, lo As Double, hi As Double
    lo = Cells(2, c) ⟦*⟧
    hi = Cells(2, c) ⟦*⟧
    For r = 2 To ${n + 1} ⟦Loop over rows 2 to ${n + 1} of column c: sum, minimum, maximum⟧
        total = total + Cells(r, c) ⟦Loop over rows 2 to ${n + 1} of column c: sum, minimum, maximum⟧
        If Cells(r, c) < lo Then lo = Cells(r, c) ⟦Loop over rows 2 to ${n + 1} of column c: sum, minimum, maximum⟧
        If Cells(r, c) > hi Then hi = Cells(r, c) ⟦Loop over rows 2 to ${n + 1} of column c: sum, minimum, maximum⟧
    Next r ⟦Loop over rows 2 to ${n + 1} of column c: sum, minimum, maximum⟧
    Cells(out_row, c) = total / ${n} ⟦Write mean, min and max from out_row down⟧
    Cells(out_row + 1, c) = lo ⟦Write mean, min and max from out_row down⟧
    Cells(out_row + 2, c) = hi ⟦Write mean, min and max from out_row down⟧
End Sub

Sub Report()
    Dim c As Long                         ' Long, like the parameter: ByRef needs the same type
    Call WriteLabels(${out}) ⟦Call WriteLabels once and ColumnStats for every asset column⟧
    For c = 2 To ${k + 1} ⟦Call WriteLabels once and ColumnStats for every asset column⟧
        Call ColumnStats(c, ${out}) ⟦Call WriteLabels once and ColumnStats for every asset column⟧
    Next c ⟦Call WriteLabels once and ColumnStats for every asset column⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:' + colName(k + 2) + (out + 3) }, { k: 'uses', subs: 2 }],
    hints: ['A sub with arguments cannot be run with F5: the macro passes the values. With Call, the arguments go in brackets: Call Name(a, b).', `Call WriteLabels(${out}), then For c = 2 To ${k + 1}: Call ColumnStats(c, ${out}): Next c. In ColumnStats start lo and hi with the first return, not with 0.`],
    explain: 'The column sub is written once and reused for every asset: only its arguments change. Arguments are matched by position, so ColumnStats(c, out_row) gets the column first. A variable passed ByRef must have the parameter\'s type (c As Long), and min and max start from the first value, because 0 may be above every return.',
    bugs: [
      [`Call ColumnStats(c, ${out})`, `ColumnStats(c, ${out})`, 'Without Call, two arguments in brackets are a syntax error (Expected: =).'],
      ['    Dim c As Long', '    Dim c As Integer', 'ByRef needs the exact type: an Integer passed to c As Long is a compile error (ByRef argument type mismatch).'],
      [`Call ColumnStats(c, ${out})`, `Call ColumnStats(${out}, c)`, 'The arguments are matched by position: column and row are swapped.'],
      ['    lo = Cells(2, c)', '    lo = 0', 'The minimum starts at 0, which may be below every return.'],
      [`For c = 2 To ${k + 1}`, `For c = 2 To ${k}`, 'The last asset column is left out.'],
    ],
  };
} };

const c6OwnFn: Family = { key: 'c6.ownfn', chapter: '6', name: 'Your own functions used in a sub', level: 3, make() {
  if (Math.random() < 0.5) {
    const n = ri(4, 8);
    const data = () => {
      const c: Cells = { A1: 'Rate', B1: rd(pick([0.03, 0.04, 0.05, 0.06, 0.08, 0.1]) + ri(0, 9) / 1000, 3), A3: 'Year', B3: 'Cash flow', C3: 'DF', D3: 'PV' };
      const m = ri(n - 1, n + 1);
      for (let t = 0; t < m; t++) { c[A1(4 + t, 1)] = t; c[A1(4 + t, 2)] = t === 0 ? -ri(50, 200) * 10 : ri(10, 80) * 10; }
      return one(c);
    };
    return {
      title: 'Net present value with two functions of your own',
      text: `<p>B1 holds the discount rate; from row 4 down, column A holds the year t and column B the cash flow (the number of years varies).</p><p>Write <b>above</b> your macro:</p><ul><li>a function for the discount factor 1 / (1 + r)<sup>t</sup> with the arguments r and t;</li><li>a function for the present value of one cash flow, cf × discount factor, with the arguments cf, r and t, which <b>uses your first function</b>;</li></ul><p>and a macro that writes for every year the discount factor into column C and the present value into column D, and below the last year ${code('NPV')} into column C and the sum of the present values into column D. The macro uses both functions.</p>`,
      macro: 'NPVTable', setup: data(), alt: [{ label: 'other cash flows', setup: data() }, { label: 'other cash flows', setup: data() }],
      sol: `
Function DiscountFactor(r As Double, t As Long) As Double
    DiscountFactor = 1 / (1 + r) ^ t ⟦Return 1 / (1 + r) ^ t through the function name⟧
End Function

Function PresentValue(cf As Double, r As Double, t As Long) As Double
    PresentValue = cf * DiscountFactor(r, t)   ' a function can call another one ⟦Return cf times the discount factor⟧
End Function

Sub NPVTable()
    Dim row As Long, t As Long
    Dim rate As Double, cf As Double, npv As Double
    rate = Cells(1, 2) ⟦*⟧
    row = 4 ⟦*⟧
    Do While Cells(row, 1) <> "" ⟦For every year: read t and cf, write the discount factor and the present value, add up⟧
        t = Cells(row, 1) ⟦For every year: read t and cf, write the discount factor and the present value, add up⟧
        cf = Cells(row, 2) ⟦For every year: read t and cf, write the discount factor and the present value, add up⟧
        Cells(row, 3) = DiscountFactor(rate, t) ⟦For every year: read t and cf, write the discount factor and the present value, add up⟧
        Cells(row, 4) = PresentValue(cf, rate, t) ⟦For every year: read t and cf, write the discount factor and the present value, add up⟧
        npv = npv + Cells(row, 4) ⟦For every year: read t and cf, write the discount factor and the present value, add up⟧
        row = row + 1 ⟦For every year: read t and cf, write the discount factor and the present value, add up⟧
    Loop ⟦For every year: read t and cf, write the discount factor and the present value, add up⟧
    Cells(row, 3) = "NPV" ⟦Below the last year: NPV and the sum⟧
    Cells(row, 4) = npv ⟦Below the last year: NPV and the sum⟧
End Sub`,
      checks: [
        { k: 'func', name: 'DiscountFactor', cases: Array.from({ length: 4 }, () => [pick([0.02, 0.05, 0.07, 0.1]), ri(0, 12)]) },
        { k: 'func', name: 'PresentValue', cases: Array.from({ length: 4 }, () => [ri(1, 50) * 100, pick([0.03, 0.06, 0.09]), ri(0, 10)]) },
        { k: 'cells', ref: 'A1:E' + (n + 6) },
        { k: 'uses', funcs: 2 },
      ],
      hints: ['A function returns its value by assigning to its own name, and it can be used in an expression like a built-in one: Cells(row, 3) = DiscountFactor(rate, t).', 'Function PresentValue(cf As Double, r As Double, t As Long) As Double: PresentValue = cf * DiscountFactor(r, t). In the macro read t and cf into variables of those types and loop with Do While Cells(row, 1) <> "".'],
      explain: 'The discount factor is written once and used twice: in the table and inside PresentValue. Reading t into a Long and cf into a Double before the calls gives the functions the types they expect. After the loop, row is the first empty row, which is where the NPV goes.',
      bugs: [
        ['DiscountFactor = 1 / (1 + r) ^ t', 'DiscountFactor = 1 / 1 + r ^ t', '^ binds before / and +: the brackets around 1 + r are missing.'],
        ['PresentValue = cf * DiscountFactor(r, t)', 'PresentValue = cf * DiscountFactor(t, r)', 'The arguments are matched by position: rate and year are swapped.'],
        ['        npv = npv + Cells(row, 4)\n', '', 'The present values are never added up: the NPV stays 0.'],
        ['    Cells(row, 3) = "NPV"', '    Cells(row + 1, 3) = "NPV"', 'The NPV label lands one row below the sum.'],
      ],
    };
  }
  const hi = ri(80, 90), mid = ri(60, 75), pA = pick([0.1, 0.12, 0.15]), pB = pick([0.04, 0.05, 0.06]);
  const n = ri(5, 9);
  const data = () => {
    const c: Cells = { A1: 'Name', B1: 'Score', C1: 'Salary', D1: 'Grade', E1: 'Bonus', G1: 'Total bonus' };
    const names = shuffle([...NAMES]).slice(0, ri(n - 2, n + 1));
    names.forEach((nm, i) => { c[A1(2 + i, 1)] = nm; c[A1(2 + i, 2)] = i === 0 ? hi : i === 1 ? mid : ri(35, 100); c[A1(2 + i, 3)] = ri(25, 90) * 1000; });
    return one(c);
  };
  return {
    title: 'Grades and bonuses with two functions of your own',
    text: `<p>From row 2 down, column A holds names, B scores and C salaries (the number of rows varies).</p><p>Write <b>above</b> your macro:</p><ul><li>a function that turns a score into a grade: ${code('A')} from ${hi} on, ${code('B')} from ${mid} on, otherwise ${code('C')};</li><li>a function that takes a salary and a grade and returns the bonus: ${vb(pA * 100)} % of the salary for A, ${vb(pB * 100)} % for B, nothing for C;</li></ul><p>and a macro that writes for every person the grade into column D and the bonus into column E, and the total of all bonuses into <b>G2</b>. The macro uses both functions.</p>`,
    macro: 'Evaluate', setup: data(), alt: [{ label: 'other people', setup: data() }, { label: 'other people', setup: data() }],
    sol: `
Function Grade(score As Double) As String
    If score >= ${hi} Then ⟦Return A, B or C with If / ElseIf / Else⟧
        Grade = "A" ⟦Return A, B or C with If / ElseIf / Else⟧
    ElseIf score >= ${mid} Then ⟦Return A, B or C with If / ElseIf / Else⟧
        Grade = "B" ⟦Return A, B or C with If / ElseIf / Else⟧
    Else ⟦Return A, B or C with If / ElseIf / Else⟧
        Grade = "C" ⟦Return A, B or C with If / ElseIf / Else⟧
    End If ⟦Return A, B or C with If / ElseIf / Else⟧
End Function

Function Bonus(salary As Double, g As String) As Double
    If g = "A" Then ⟦Return the bonus for the grade (0 for C)⟧
        Bonus = salary * ${vb(pA)} ⟦Return the bonus for the grade (0 for C)⟧
    ElseIf g = "B" Then ⟦Return the bonus for the grade (0 for C)⟧
        Bonus = salary * ${vb(pB)} ⟦Return the bonus for the grade (0 for C)⟧
    End If                                ' for C the function keeps its start value 0 ⟦Return the bonus for the grade (0 for C)⟧
End Function

Sub Evaluate()
    Dim r As Long
    Dim g As String
    Dim total As Double
    r = 2 ⟦*⟧
    Do While Cells(r, 1) <> "" ⟦For every person: grade into D, bonus into E, add up⟧
        g = Grade(Cells(r, 2)) ⟦For every person: grade into D, bonus into E, add up⟧
        Cells(r, 4) = g ⟦For every person: grade into D, bonus into E, add up⟧
        Cells(r, 5) = Bonus(Cells(r, 3), g) ⟦For every person: grade into D, bonus into E, add up⟧
        total = total + Cells(r, 5) ⟦For every person: grade into D, bonus into E, add up⟧
        r = r + 1 ⟦For every person: grade into D, bonus into E, add up⟧
    Loop ⟦For every person: grade into D, bonus into E, add up⟧
    Cells(2, 7) = total ⟦Write the total into G2⟧
End Sub`,
    checks: [
      { k: 'func', name: 'Grade', cases: [[hi], [hi - 1], [mid], [mid - 1], [ri(0, 100)], [100]] },
      { k: 'func', name: 'Bonus', cases: [[ri(30, 90) * 1000, 'A'], [ri(30, 90) * 1000, 'B'], [ri(30, 90) * 1000, 'C']] },
      { k: 'cells', ref: 'A1:G' + (n + 4) },
      { k: 'uses', funcs: 2 },
    ],
    hints: ['Check the highest grade first: If score >= ' + hi + ' … ElseIf score >= ' + mid + ' … Else. A function returns by assigning to its own name; a Double function that assigns nothing returns 0.', 'g = Grade(Cells(r, 2)), Cells(r, 4) = g, Cells(r, 5) = Bonus(Cells(r, 3), g), inside Do While Cells(r, 1) <> "".'],
    explain: 'Each rule lives in one function, so the macro reads like the task: grade, then bonus, then add up. The grade is kept in a variable and handed to the bonus function. ElseIf is only tested when the first condition failed, so the order of the thresholds matters; ">=" makes a score of exactly ' + hi + ' an A.',
    bugs: [
      ['If score >= ' + hi + ' Then', 'If score > ' + hi + ' Then', 'A score of exactly ' + hi + ' must be an A: > leaves it out.'],
      ['Bonus = salary * ' + vb(pA), 'Bonus = ' + vb(pA), 'The bonus is the rate, not the rate times the salary.'],
      ['        total = total + Cells(r, 5)\n', '', 'The bonuses are never added up: G2 stays 0.'],
      ['Cells(r, 5) = Bonus(Cells(r, 3), g)', 'Cells(r, 5) = Bonus(Cells(r, 2), g)', 'The bonus is computed on the score, not on the salary.'],
    ],
  };
} };

/* ---------------------------------------------------------------- 7 Model as calculator */
function taxTable() {
  const m = ri(4, 6);
  const ups = distinct(m - 1, 5, 60).sort((a, b) => a - b).map(x => x * 1000);
  const rates = distinct(m, 10, 48).sort((a, b) => a - b);
  const lows = [0, ...ups], highs = [...ups, 1e9];
  const cells: Cells = { A2: 'Over', B2: 'Not over', C2: 'Rate %' };
  for (let i = 0; i < m; i++) { cells[A1(3 + i, 1)] = lows[i]; cells[A1(3 + i, 2)] = highs[i]; cells[A1(3 + i, 3)] = rates[i]; }
  return { m, ups, cells };
}
const c7Tax: Family = { key: 'c7.tax', chapter: '7', name: 'Progressive income tax from the table', level: 2, make() {
  const t = taxTable(), last = 2 + t.m;
  return {
    title: 'Progressive income tax',
    text: `<p>Rows 3–${last} hold a progressive tax table: lower limit (A), upper limit (B), rate in percent (C). Each rate applies only to the part of the income inside its bracket.</p><p>Write ${code('Tax(income As Double) As Double')} that loops over the table rows and adds rate / 100 × (the part of the income in that bracket). Do not change the table.</p>`,
    macro: 'Test', setup: one(t.cells),
    sol: `
Function Tax(income As Double) As Double
    Dim i As Long
    Dim lower As Double, upper As Double, part As Double
    For i = 3 To ${last} ⟦*⟧
        lower = Cells(i, 1) ⟦Read the bracket of row i⟧
        upper = Cells(i, 2) ⟦Read the bracket of row i⟧
        If income > lower Then ⟦If the income reaches into the bracket, add the taxed part⟧
            part = upper - lower                    ' the whole bracket ... ⟦If the income reaches into the bracket, add the taxed part⟧
            If income < upper Then part = income - lower   ' ... or only up to the income ⟦If the income reaches into the bracket, add the taxed part⟧
            Tax = Tax + part * Cells(i, 3) / 100 ⟦If the income reaches into the bracket, add the taxed part⟧
        End If ⟦If the income reaches into the bracket, add the taxed part⟧
    Next i ⟦*⟧
End Function

Sub Test()
    Debug.Print Tax(${t.ups[1]}), Tax(${t.ups[t.ups.length - 1] + 5000})
End Sub`,
    checks: [{ k: 'func', name: 'Tax', cases: [[0], [ri(1, t.ups[0] - 1)], [t.ups[0]], [t.ups[1]], [t.ups[1] + ri(1, 900)], [t.ups[t.ups.length - 1] + ri(1, 50) * 1000], [ri(100, 300) * 1000]] }],
    hints: ['A bracket counts only if income > lower. Its taxed part is the whole width (upper − lower), unless the income ends inside it (then income − lower).', 'Tax = Tax + part * Cells(i, 3) / 100 for each row i = 3 To ' + last + '.'],
    explain: 'This is the same logic as the course\'s table with columns D–F (width, tax per bracket, cumulative tax), done in a loop. In the course workbook VBA instead overwrites the upper limit of the income\'s bracket with the income, reads the cumulative tax that Excel recalculates, and restores the limit (overwrite – read – restore); this trainer\'s sheet has no formulas, so the function does the arithmetic itself.',
    bugs: [
      ['Tax = Tax + part * Cells(i, 3) / 100', 'Tax = Tax + part * Cells(i, 3)', 'The rate is in percent: without / 100 the tax is 100 times too high.'],
      ['            If income < upper Then part = income - lower', "            ' If income < upper Then part = income - lower", 'Every bracket the income reaches is taxed in full, also the one in which it ends.'],
    ],
  };
} };

const c7Batch: Family = { key: 'c7.batch', chapter: '7', name: 'Tax_Batch: outer loop with input check', level: 3, make() {
  const t = taxTable(), last = 2 + t.m;
  const data = () => { const n = ri(4, 8); return one({ ...t.cells, E1: 'Income', F1: 'Tax', ...col(5, 2, shuffle([-ri(1, 50) * 100, t.ups[0], ...Array.from({ length: n - 2 }, () => ri(1, 90) * 1000)])) }); };
  return {
    title: 'Tax_Batch for all clients',
    text: `<p>${code('Tax_One(income, out_row, out_col)')} is finished: it computes the tax of one income with the table in A3:C${last} and writes it into the cell (out_row, out_col).</p><p>Write ${code('Tax_Batch')}: for every client income in column E (from row 2 to the first empty cell) write the tax into column F of the same row by calling ${code('Tax_One')}. A negative income is invalid: write ${code('invalid')} into column F instead and do not call ${code('Tax_One')}.</p>`,
    macro: 'Tax_Batch', setup: data(), alt: [{ label: 'other clients', setup: data() }],
    sol: `
Sub Tax_One(income As Double, out_row As Long, out_col As Long)
    Dim i As Long
    Dim tax As Double, part As Double
    For i = 3 To ${last}
        If income > Cells(i, 1) Then
            part = Cells(i, 2) - Cells(i, 1)
            If income < Cells(i, 2) Then part = income - Cells(i, 1)
            tax = tax + part * Cells(i, 3) / 100
        End If
    Next i
    Cells(out_row, out_col) = tax
End Sub

Sub Tax_Batch()
    Dim r As Long
    Dim income As Double
    r = 2 ⟦*⟧
    Do While Cells(r, 5) <> "" ⟦*⟧
        income = Cells(r, 5) ⟦Read the income; write "invalid" if it is negative, otherwise call Tax_One for row r, column 6⟧
        If income < 0 Then                  ' check the input before the Call ⟦Read the income; write "invalid" if it is negative, otherwise call Tax_One for row r, column 6⟧
            Cells(r, 6) = "invalid" ⟦Read the income; write "invalid" if it is negative, otherwise call Tax_One for row r, column 6⟧
        Else ⟦Read the income; write "invalid" if it is negative, otherwise call Tax_One for row r, column 6⟧
            Call Tax_One(income, r, 6) ⟦Read the income; write "invalid" if it is negative, otherwise call Tax_One for row r, column 6⟧
        End If ⟦Read the income; write "invalid" if it is negative, otherwise call Tax_One for row r, column 6⟧
        r = r + 1 ⟦Next row⟧
    Loop ⟦*⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:F12' }],
    hints: ['The outer sub owns the flow and the input check; the inner sub owns the calculation. Do While Cells(r, 5) <> "" … Loop.', 'If income < 0 Then Cells(r, 6) = "invalid" Else Call Tax_One(income, r, 6) End If'],
    explain: 'Tax_One no longer checks the input, so the check belongs in the outer sub before the Call. Arguments go by position: (income, row, column). More clients only change the outer loop, a new tax rule only the inner sub.',
    bugs: [
      ['Call Tax_One(income, r, 6)', 'Call Tax_One(income, 6, r)', 'Row and column are swapped in the call: arguments are matched by position.'],
      ['If income < 0 Then', 'If income > 0 Then', 'The test is the wrong way round: valid incomes are marked invalid.'],
      ['        r = r + 1', "        ' r = r + 1", 'r never moves: an endless loop on the same row.'],
    ],
  };
} };

/* ---------------------------------------------------------------- 8 Simulation */
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const sdev = (v: number[]) => { const m = mean(v); return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1)); };
const f3 = (x: number) => vb(rd(x, 4));

const c8Draw: Family = { key: 'c8.draw', chapter: '8', name: 'Random draws as functions', level: 2, make() {
  const v = Math.random();
  if (v < 0.35) return {
    title: 'Coin(p): 1 with probability p',
    text: `<p>${code('Coin(p)')} should return 1 with probability p and 0 otherwise. Fill in the gap, using ${code('Rnd()')}. The macro ${code('Test')} throws 1,000 coins with p = 0.3.</p>`,
    macro: 'Test', setup: one({}),
    sol: `
Function Coin(p As Double) As Integer
    Dim x As Integer
    x = 0
    If Rnd() < p Then x = 1              ' Rnd() is uniform in [0, 1): P(Rnd() < p) = p ⟦Set x to 1 with probability p⟧
    Coin = x
End Function

Sub Test()
    Dim i As Long, total As Long
    For i = 1 To 1000
        total = total + Coin(0.3)
    Next i
    Debug.Print "Share of ones: " & total / 1000
End Sub`,
    checks: [{ k: 'draws', name: 'Coin', runs: [0.3, 0.8, 0, 1].map(p => ({ args: [p], n: p === 0 || p === 1 ? 200 : 4000, test: (d: number[]): Item[] => {
      const odd = d.find(x => x !== 0 && x !== 1);
      if (odd !== undefined) return [{ ok: false, title: 'Only 0 or 1', detail: 'Yours also returns ' + vb(odd) + '.' + (odd === -1 ? ' True is stored as −1: set x = 1.' : '') }];
      const m = mean(d);
      if (p === 0 || p === 1) return [{ ok: d.every(x => x === p), title: `Coin(${p}) always returns ${p}`, detail: d.every(x => x === p) ? 'right' : 'yours also returns other values' }];
      return [{ ok: Math.abs(m - p) <= 0.035, title: `Coin(${p}): share of ones ≈ ${p}`, detail: 'yours: ' + f3(m) + ' in ' + d.length + ' throws' }];
    } })) }],
    hints: ['Rnd() is uniform in [0, 1). How likely is Rnd() < p?', 'If Rnd() < p Then x = 1'],
    explain: 'Rnd() < p happens exactly with probability p, because Rnd() is uniform on [0, 1). Rnd() > p would give 1 with probability 1 − p. Each call of Rnd() is a new draw, so call it only once per coin.',
    bugs: [
      ['If Rnd() < p Then x = 1', 'If Rnd() > p Then x = 1', 'Rnd() > p happens with probability 1 − p.'],
      ['If Rnd() < p Then x = 1', 'If Rnd() < p Then x = True', 'True is stored as −1 in a number.'],
    ],
  };
  if (v < 0.7) {
    const lo = ri(1, 3), hi = lo + ri(3, 8);
    return {
      title: 'Dice(lo, hi): a random whole number',
      text: `<p>Write ${code('Dice(lo As Long, hi As Long) As Long')} that returns a random whole number from lo to hi, <b>both included</b>, each equally likely. Use ${code('Rnd()')} and ${code('Int')}, not WorksheetFunction.</p>`,
      macro: 'Test', setup: one({}),
      sol: `
Function Dice(lo As Long, hi As Long) As Long
    Dice = Int((hi - lo + 1) * Rnd() + lo)   ' hi - lo + 1 possible values ⟦Scale Rnd() to the hi - lo + 1 values and round down with Int⟧
End Function

Sub Test()
    Debug.Print Dice(1, 6), Dice(1, 6), Dice(1, 6)
End Sub`,
      checks: [{ k: 'draws', name: 'Dice', runs: [[lo, hi], [0, 1]].map(([a, b]) => ({ args: [a, b], n: 3000, test: (d: number[]): Item[] => {
        const bad = d.find(x => !Number.isInteger(x) || x < a || x > b);
        if (bad !== undefined) return [{ ok: false, title: `Dice(${a}, ${b}) stays within ${a}…${b}`, detail: 'yours also returns ' + vb(bad) }];
        const miss = Array.from({ length: b - a + 1 }, (_, i) => a + i).filter(x => !d.includes(x));
        const m = mean(d), want = (a + b) / 2, se = Math.sqrt(((b - a + 1) ** 2 - 1) / 12 / d.length);
        return [{ ok: !miss.length, title: `Dice(${a}, ${b}) hits every value`, detail: miss.length ? 'never drawn: ' + miss.join(', ') : 'all ' + (b - a + 1) + ' values occur' },
          { ok: Math.abs(m - want) <= 4 * se, title: `Dice(${a}, ${b}): mean ≈ ${vb(want)}`, detail: 'yours: ' + f3(m) }];
      } })) }],
      hints: ['Rnd() * k is uniform in [0, k); Int cuts off the decimals, giving 0 … k − 1.', 'Int((hi - lo + 1) * Rnd() + lo)'],
      explain: 'There are hi − lo + 1 whole numbers from lo to hi. (hi − lo + 1) · Rnd() is uniform in [0, hi − lo + 1); + lo shifts it; Int rounds down. Without the + 1 the value hi would never come up. WorksheetFunction.RandBetween(lo, hi) does the same.',
      bugs: [
        ['Int((hi - lo + 1) * Rnd() + lo)', 'Int((hi - lo) * Rnd() + lo)', 'Without + 1 the highest value is never drawn.'],
        ['Int((hi - lo + 1) * Rnd() + lo)', 'Round((hi - lo + 1) * Rnd() + lo)', 'Round rounds to the nearest number, so hi + 1 can come up and the end values are half as likely.'],
      ],
    };
  }
  const a = pick([-2, -1, -0.05, -0.02, 0, 1]), b = rd(a + pick([1, 2, 4, 6, 0.04, 0.1]), 2);
  return {
    title: 'Uniform(a, b): uniform draws',
    text: `<p>Write ${code('Uniform(a As Double, b As Double) As Double')} that returns a draw uniformly distributed on [a, b).</p>`,
    macro: 'Test', setup: one({}),
    sol: `
Function Uniform(a As Double, b As Double) As Double
    Uniform = Rnd() * (b - a) + a        ' stretch [0, 1) to the width b - a, then shift by a ⟦Stretch Rnd() to [a, b)⟧
End Function

Sub Test()
    Debug.Print Uniform(-2, 4)
End Sub`,
    checks: [{ k: 'draws', name: 'Uniform', runs: [[a, b], [-2, 4]].map(([x, y]) => ({ args: [x, y], n: 3000, test: (d: number[]): Item[] => {
      const out = d.find(v2 => v2 < x || v2 >= y);
      if (out !== undefined) return [{ ok: false, title: `Uniform(${vb(x)}, ${vb(y)}) stays in [${vb(x)}, ${vb(y)})`, detail: 'yours also returns ' + f3(out) }];
      const m = mean(d), se = (y - x) / Math.sqrt(12 * d.length), lo2 = Math.min(...d), hi2 = Math.max(...d);
      const spread = lo2 < x + 0.05 * (y - x) && hi2 > y - 0.05 * (y - x);
      return [{ ok: Math.abs(m - (x + y) / 2) <= 4 * se, title: `Uniform(${vb(x)}, ${vb(y)}): mean ≈ ${vb((x + y) / 2)}`, detail: 'yours: ' + f3(m) },
        { ok: spread, title: 'The draws cover the whole interval', detail: 'smallest ' + f3(lo2) + ', largest ' + f3(hi2) }];
    } })) }],
    hints: ['Rnd() is uniform on [0, 1). Multiply to get the right width, add to move the start.', 'Uniform = Rnd() * (b - a) + a'],
    explain: 'Rnd() · (b − a) is uniform on [0, b − a); adding a moves it to [a, b). In a cell the same is =RAND()*(b-a)+a. b itself never comes up because Rnd() never returns 1.',
    bugs: [
      ['Rnd() * (b - a) + a', 'Rnd() * b + a', 'Rnd() · b + a ends at a + b, not at b.'],
      ['Rnd() * (b - a) + a', 'Rnd() * (b - a)', 'Without + a the interval starts at 0.'],
    ],
  };
} };

const c8Fill: Family = { key: 'c8.fill', chapter: '8', name: 'Simulated returns: fill an array, write once', level: 2, make() {
  const n = ri(40, 60), k = ri(3, 5), normal = Math.random() < 0.6;
  const mu = pick([0, 0.0005, 0.001]), sd = pick([0.01, 0.015, 0.02]);
  const a = -pick([0.02, 0.01, 0.005]), b = -a;
  const ref = 'A3:' + A1(n + 2, k);
  const N = n * k;
  return {
    title: normal ? 'Normal returns with NormInv' : 'Uniform returns',
    text: `<p>Simulate ${n} days of returns for ${k} assets and write them into <b>${ref}</b> (rows 1–2 are title and header). ${normal ? `Draw each return from a normal distribution with mean ${vb(mu)} and standard deviation ${vb(sd)} using ${code('Application.WorksheetFunction.NormInv(Rnd(), mean, sd)')}.` : `Draw each return uniformly from [${vb(a)}, ${vb(b)}).`}</p><p>Fill a 2D array first and write it into the range in <b>one</b> step.</p>`,
    macro: 'Simulate', setup: one({ A1: 'Simulated returns', ...row(2, 1, Array.from({ length: k }, (_, j) => 'Asset ' + (j + 1))) }),
    sol: `
Sub Simulate()
    Dim ws As Worksheet, ret_range As Range
    Dim returns(1 To ${n}, 1 To ${k}) As Double    ' ${n} days x ${k} assets
    Dim i As Long, j As Long
    Set ws = Worksheets("Sheet1")
    Set ret_range = ws.Range(ws.Cells(3, 1), ws.Cells(${n + 2}, ${k}))   ' ${ref} ⟦Set the output range ${ref}⟧
    For i = 1 To ${n} ⟦*⟧
        For j = 1 To ${k} ⟦*⟧
            returns(i, j) = ${normal ? `Application.WorksheetFunction.NormInv(Rnd(), ${vb(mu)}, ${vb(sd)})` : `Rnd() * (${vb(b)} - (${vb(a)})) + (${vb(a)})`} ⟦Draw return (i, j)⟧
        Next j ⟦*⟧
    Next i ⟦*⟧
    ret_range.Value = returns             ' everything at once: the sizes must match ⟦Write the array into the range in one step⟧
End Sub`,
    checks: [{ k: 'cellstats', ref, test: (vals): Item[] => {
      const nums = vals.filter((x): x is number => typeof x === 'number');
      if (nums.length !== N) return [{ ok: false, title: `${N} numbers in ${ref}`, detail: 'yours: ' + nums.length + ' numbers' }];
      if (normal) {
        const m = mean(nums), s = sdev(nums);
        return [{ ok: true, title: `${N} numbers in ${ref}`, detail: 'every cell filled' },
          { ok: Math.abs(m - mu) <= 4 * sd / Math.sqrt(N), title: `mean ≈ ${vb(mu)}`, detail: 'yours: ' + vb(rd(m, 5)) },
          { ok: Math.abs(s / sd - 1) <= 0.2, title: `standard deviation ≈ ${vb(sd)}`, detail: 'yours: ' + vb(rd(s, 5)) }];
      }
      const out = nums.find(x => x < a || x >= b), m = mean(nums);
      return [{ ok: true, title: `${N} numbers in ${ref}`, detail: 'every cell filled' },
        { ok: out === undefined, title: `all in [${vb(a)}, ${vb(b)})`, detail: out === undefined ? 'right' : 'yours also has ' + vb(rd(out, 5)) },
        { ok: Math.abs(m - (a + b) / 2) <= 4 * (b - a) / Math.sqrt(12 * N), title: `mean ≈ ${vb((a + b) / 2)}`, detail: 'yours: ' + vb(rd(m, 5)) }];
    } }],
    hints: [`Dim returns(1 To ${n}, 1 To ${k}) As Double; two loops fill it; ret_range.Value = returns writes it.`, normal ? `returns(i, j) = Application.WorksheetFunction.NormInv(Rnd(), ${vb(mu)}, ${vb(sd)})` : `returns(i, j) = Rnd() * (b - a) + a with a = ${vb(a)}, b = ${vb(b)}`],
    explain: `${normal ? 'NormInv turns a uniform probability into a normal draw (inversion method): the argument order is (p, mean, sd). ' : ''}Writing the whole array at once is fast; the range must have exactly the size of the array. Every run gives new numbers: differences between the columns' means are pure noise.`,
    bugs: [
      [`For j = 1 To ${k}`, `For j = 1 To ${k - 1}`, 'The last asset is never drawn: its column stays 0.'],
      ...(normal ? [[`NormInv(Rnd(), ${vb(mu)}, ${vb(sd)})`, `NormInv(Rnd(), ${vb(sd)}, ${vb(mu)})`, 'Mean and standard deviation are swapped: NormInv(p, mean, sd).'] as [string, string, string]] : [[`Rnd() * (${vb(b)} - (${vb(a)})) + (${vb(a)})`, `Rnd() * ${vb(b)}`, 'The draws only cover [0, b).'] as [string, string, string]]),
    ],
  };
} };

const c8Boot: Family = { key: 'c8.boot', chapter: '8', name: 'Bootstrapping with RandBetween', level: 3, make() {
  const m = ri(8, 12), first = 2, last = m + 1, nd = 400;
  const vals = distinct(m, -300, 300).map(x => x / 10000);
  return {
    title: 'Bootstrap historical returns',
    text: `<p>The sheet <b>Data</b> holds ${m} historical returns in <b>B${first}:B${last}</b> (header in row 1). Draw ${nd} returns <b>with replacement</b> and write them into <b>Sim!A1:A${nd}</b>: each draw picks a random row of the data with ${code('Application.WorksheetFunction.RandBetween')} and copies that return.</p>`,
    macro: 'Bootstrap', setup: { sheets: { Sim: {}, Data: { A1: 'Day', B1: 'Return', ...col(1, 2, vals.map((_, i) => i + 1)), ...col(2, 2, vals) } } },
    sol: `
Sub Bootstrap()
    Dim i As Long, r As Long
    For i = 1 To ${nd} ⟦*⟧
        r = Application.WorksheetFunction.RandBetween(${first}, ${last})   ' first to last data row, both included ⟦Draw a random data row r and copy its return to Sim, row i⟧
        Sheets("Sim").Cells(i, 1).Value = Sheets("Data").Cells(r, 2).Value ⟦Draw a random data row r and copy its return to Sim, row i⟧
    Next i ⟦*⟧
End Sub`,
    checks: [{ k: 'cellstats', ref: 'A1:A' + nd, sheet: 'Sim', test: (got): Item[] => {
      const bad = got.find(x => typeof x !== 'number' || !vals.includes(x));
      if (bad !== undefined) return [{ ok: false, title: 'Every draw is a historical return', detail: 'yours also has ' + (bad === null ? 'an empty cell' : typeof bad === 'string' ? '"' + bad + '"' : vb(bad)) }];
      const miss = vals.filter(x => !got.includes(x));
      return [{ ok: true, title: 'Every draw is a historical return', detail: nd + ' draws' }, { ok: !miss.length, title: 'Every data row can be drawn', detail: miss.length ? 'never drawn: ' + miss.map(vb).join(', ') + ' (check the first and last row)' : 'all ' + m + ' returns occur' }];
    } }],
    hints: [`RandBetween(lo, hi) includes both ends. The data are in rows ${first} to ${last}.`, `r = Application.WorksheetFunction.RandBetween(${first}, ${last}) and Sheets("Sim").Cells(i, 1).Value = Sheets("Data").Cells(r, 2).Value`],
    explain: 'Bootstrapping assumes no distribution: it resamples the real data with replacement. RandBetween must cover exactly the data rows: from 1 it would also draw the header, up to ' + m + ' it would never draw the last return.',
    bugs: [
      [`RandBetween(${first}, ${last})`, `RandBetween(1, ${last})`, 'Row 1 is the header: the text "Return" can be drawn.'],
      [`RandBetween(${first}, ${last})`, `RandBetween(${first}, ${last - 1})`, 'The last data row can never be drawn.'],
    ],
  };
} };

/* ---------------------------------------------------------------- 9 Portfolio statistics */
function returnsSheet(k: number, n: number, mu = 0.0005, sd = 0.01, r0 = 2): Cells {
  const c: Cells = {};
  for (let j = 1; j <= k; j++) { c[A1(r0 - 1, j)] = 'Fund ' + j; for (let i = 0; i < n; i++) c[A1(r0 + i, j)] = rd(gauss(mu, sd * (0.6 + 0.8 * Math.random())), 5); }
  return c;
}
const c9Ratio: Family = { key: 'c9.ratio', chapter: '9', name: 'Sharpe and Sortino ratio as UDFs', level: 2, make() {
  const k = ri(3, 4), n = ri(20, 30), last = n + 1;
  const ranges = Array.from({ length: k }, (_, j) => ({ range: A1(2, j + 1) + ':' + A1(last, j + 1) }));
  if (Math.random() < 0.55) return {
    title: 'Sharpe ratio from daily returns',
    text: `<p>Columns A–${colName(k)} hold ${n} daily returns of ${k} funds. Write ${code('sharpe_ratio(returns As Range, rf As Double) As Double')}: rf is an <b>annual</b> rate, there are 252 trading days.</p><p class="formula">Sharpe = √252 · (mean − rf / 252) / standard deviation (sample)</p>`,
    macro: 'Test', setup: one(returnsSheet(k, n)),
    sol: `
Function sharpe_ratio(returns As Range, rf As Double) As Double
    Dim avg As Double, sd As Double, rf_d As Double
    avg = Application.WorksheetFunction.Average(returns) ⟦Mean and sample standard deviation of the range⟧
    sd = Application.WorksheetFunction.StDev_S(returns) ⟦Mean and sample standard deviation of the range⟧
    rf_d = rf / 252                       ' annual rf -> daily ⟦Turn rf into a daily rate and annualise the ratio⟧
    sharpe_ratio = Sqr(252) * (avg - rf_d) / sd ⟦Turn rf into a daily rate and annualise the ratio⟧
End Function

Sub Test()
    Debug.Print sharpe_ratio(Range("A2:A${last}"), 0.02)
End Sub`,
    checks: [{ k: 'func', name: 'sharpe_ratio', cases: ranges.map(r => [r, pick([0, 0.02, 0.03, 0.04])]) }],
    hints: ['A Range argument goes straight into Application.WorksheetFunction.Average(returns) and .StDev_S(returns).', 'sharpe_ratio = Sqr(252) * (avg - rf / 252) / sd'],
    explain: 'The mean scales with 252, the volatility with √252, so the ratio scales with √252. rf must be daily before it is subtracted from a daily mean. In a cell: =sharpe_ratio(B2:B505; 0,02) with German settings, in VBA always commas and points.',
    bugs: [
      ['rf_d = rf / 252', 'rf_d = rf', 'The annual rf is subtracted from a daily mean.'],
      ['StDev_S(returns)', 'StDev_P(returns)', 'StDev_P is the population standard deviation; a sample needs StDev_S.'],
      ['sharpe_ratio = Sqr(252) * (avg - rf_d) / sd', 'sharpe_ratio = 252 * (avg - rf_d) / sd', 'The ratio scales with √252, not with 252.'],
    ],
  };
  return {
    title: 'Sortino ratio from daily returns',
    text: `<p>Columns A–${colName(k)} hold ${n} daily returns of ${k} funds. Write ${code('sortino_ratio(returns As Range, target As Double) As Double')} (daily data, daily target, not annualised):</p><p class="formula">Sortino = (mean − target) / √( Σ min(r − target, 0)² / N )</p><p>N is the number of <b>all</b> returns; returns above the target contribute 0. Loop with ${code('For Each cell In returns')}.</p>`,
    macro: 'Test', setup: one(returnsSheet(k, n)),
    sol: `
Function sortino_ratio(returns As Range, target As Double) As Double
    Dim n As Long, sumsq As Double
    Dim cell As Range
    n = returns.Count ⟦Count all returns⟧
    For Each cell In returns ⟦Add the squared shortfalls below the target⟧
        If cell.Value < target Then sumsq = sumsq + (cell.Value - target) ^ 2 ⟦Add the squared shortfalls below the target⟧
    Next cell ⟦Add the squared shortfalls below the target⟧
    sortino_ratio = (Application.WorksheetFunction.Average(returns) - target) / Sqr(sumsq / n)   ' divide by ALL n ⟦Divide the excess mean by the downside deviation⟧
End Function

Sub Test()
    Debug.Print sortino_ratio(Range("A2:A${last}"), 0)
End Sub`,
    checks: [{ k: 'func', name: 'sortino_ratio', cases: ranges.map(r => [r, pick([0, 0.0001, -0.0002, 0.0005])]) }],
    hints: ['returns.Count gives N. For Each cell In returns visits every cell; only values below the target add (value − target)².', 'sortino_ratio = (Average(returns) - target) / Sqr(sumsq / n)'],
    explain: 'The downside deviation runs over all N observations; values above the target contribute 0. Dividing only by the number of bad days, or by the standard deviation of all returns, are the classic wrong variants.',
    bugs: [
      ['Sqr(sumsq / n)', 'Sqr(sumsq / (n - 1))', 'The downside deviation divides by N, not by N − 1.'],
      ['If cell.Value < target Then', 'If cell.Value > target Then', 'This measures the upside, not the downside.'],
    ],
  };
} };

const c9Matrix: Family = { key: 'c9.matrix', chapter: '9', name: 'Covariance and correlation matrix', level: 2, make() {
  const k = ri(3, 5), n = ri(10, 20), corr = Math.random() < 0.4, fn = corr ? 'Correl' : 'Covariance_S';
  const r0 = n + 4;
  const data = () => { const c = returnsSheet(k, n, 0.05, 0.1, 2); c[A1(r0, 1)] = corr ? 'Corr' : 'Cov'; for (let i = 1; i <= k; i++) { c[A1(r0, i + 1)] = 'Fund ' + i; c[A1(r0 + i, 1)] = 'Fund ' + i; } return one(c); };
  return {
    title: corr ? 'Correlation matrix' : 'Covariance matrix',
    text: `<p>${k} funds have ${n} returns each in <b>A2:${A1(n + 1, k)}</b>. Fill the ${k} × ${k} ${corr ? 'correlation' : 'sample covariance'} matrix into <b>${A1(r0 + 1, 2)}:${A1(r0 + k, k + 1)}</b>: row i, column j holds ${corr ? 'Correl' : 'Covariance_S'}(fund i, fund j). The labels are already there.</p>`,
    macro: 'Matrix', setup: data(), alt: [{ label: 'other returns', setup: data() }],
    sol: `
Sub Matrix()
    Dim ws As Worksheet
    Dim col_i As Range, col_j As Range
    Dim i As Long, j As Long
    Set ws = Worksheets("Sheet1")
    For i = 1 To ${k} ⟦*⟧
        Set col_i = ws.Range(ws.Cells(2, i), ws.Cells(${n + 1}, i)) ⟦Set the column of fund i⟧
        For j = 1 To ${k} ⟦*⟧
            Set col_j = ws.Range(ws.Cells(2, j), ws.Cells(${n + 1}, j)) ⟦Set the column of fund j and write the pair's value⟧
            ws.Cells(${r0} + i, 1 + j) = Application.WorksheetFunction.${fn}(col_i, col_j) ⟦Set the column of fund j and write the pair's value⟧
        Next j ⟦*⟧
    Next i ⟦*⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:' + A1(r0 + k, k + 1) }],
    hints: ['Loop over every pair (i, j): build the two return columns as Range objects (Set), then write the value into row ' + r0 + ' + i, column 1 + j.', `ws.Cells(${r0} + i, 1 + j) = Application.WorksheetFunction.${fn}(col_i, col_j)`],
    explain: corr ? 'The diagonal is 1 (each fund with itself) and the matrix is symmetric. A breakpoint on the inner Next shows the matrix filling row by row.' : 'The diagonal holds the variances: Covariance_S(x, x) = StDev_S(x)². The matrix is symmetric: Cov(i, j) = Cov(j, i). The sample version Covariance_S divides by n − 1.',
    bugs: [
      [`Set col_j = ws.Range(ws.Cells(2, j), ws.Cells(${n + 1}, j))`, `Set col_j = ws.Range(ws.Cells(2, i), ws.Cells(${n + 1}, i))`, 'col_j is built with i: every cell holds the value of fund i with itself.'],
      ...(corr ? [] : [['Covariance_S(col_i, col_j)', 'Covariance_P(col_i, col_j)', 'Covariance_P divides by n instead of n − 1.'] as [string, string, string]]),
      [`ws.Cells(${r0} + i, 1 + j)`, `ws.Cells(${r0} + i, j)`, 'One column too far left: the labels in column A are overwritten.'],
    ],
  };
} };

const c9Port: Family = { key: 'c9.port', chapter: '9', name: 'Equally weighted portfolio', level: 3, make() {
  const k = ri(3, 6), n = ri(15, 30), pc = k + 2;
  const data = () => one({ A1: 'Daily returns', ...returnsSheet(k, n, 0.0005, 0.01, 3), [A1(2, pc)]: 'Portfolio', [A1(1, pc + 2)]: 'Variance' });
  return {
    title: 'Variance of an equally weighted portfolio',
    text: `<p>${k} assets have ${n} daily returns in <b>A3:${A1(n + 2, k)}</b>. Write the daily return of the equally weighted portfolio (the average of all assets on that day) into column <b>${colName(pc)}</b> (rows 3–${n + 2}), and the <b>sample</b> variance of that column into <b>${A1(1, pc + 3)}</b>.</p>`,
    macro: 'Portfolio', setup: data(), alt: [{ label: 'other returns', setup: data() }],
    sol: `
Sub Portfolio()
    Dim ws As Worksheet
    Dim i As Long
    Set ws = Worksheets("Sheet1")
    For i = 1 To ${n} ⟦*⟧
        ws.Cells(i + 2, ${pc}) = Application.WorksheetFunction.Average(ws.Range(ws.Cells(i + 2, 1), ws.Cells(i + 2, ${k})))   ' one day = one row ⟦Write the average of row i + 2 into column ${colName(pc)}⟧
    Next i ⟦*⟧
    ws.Cells(1, ${pc + 3}) = Application.WorksheetFunction.Var_S(ws.Range(ws.Cells(3, ${pc}), ws.Cells(${n + 2}, ${pc})))   ' sample variance ⟦Write the sample variance of the portfolio column⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:' + A1(n + 2, pc + 3) }],
    hints: ['Each day is a row: the range of day i runs from column 1 to column ' + k + ' in row i + 2.', 'Average(ws.Range(ws.Cells(i + 2, 1), ws.Cells(i + 2, ' + k + '))), then Var_S over ' + A1(3, pc) + ':' + A1(n + 2, pc) + '.'],
    explain: 'With equal weights the portfolio return is the plain average across the assets. The same variance follows from the covariance matrix: σ²P = w\'Σw = sum of all entries / N². The sample version Var_S matches Covariance_S.',
    bugs: [
      [`ws.Cells(i + 2, ${k})))   '`, `ws.Cells(i + 2, ${k - 1})))   '`, 'The last asset is left out of the average.'],
      ['Var_S(', 'Var_P(', 'Var_P is the population variance; the task asks for the sample variance.'],
    ],
  };
} };

/* ---------------------------------------------------------------- 10 Report automation */
const c10Report: Family = { key: 'c10.report', chapter: '10', name: 'Report sheet: delete, create, fill', level: 3, make() {
  const n = ri(6, 12), vals = Array.from({ length: n }, () => rd(80 + Math.random() * 60, 2));
  const data: Cells = { A1: 'Price', ...col(1, 2, vals) };
  const withOld: Setup = { sheets: { Data: data, Report: { A1: 'old report', B5: 123 }, Notes: { A1: 'keep me' } } };
  const without: Setup = { sheets: { Data: data, Notes: { A1: 'keep me' } } };
  return {
    title: 'Build a report sheet',
    text: `<p>The sheet <b>Data</b> holds ${n} prices in A2:A${n + 1}. Write a report macro:</p><ol><li>delete the sheet <b>Report</b> if it exists (without a confirmation box);</li><li>add a new sheet after the last one and name it ${code('Report')};</li><li>on Report: ${code('Prices')} in A1, the prices below it;</li><li>the labels ${code('Average')}, ${code('Stdev')}, ${code('Min')}, ${code('Max')} in <b>D4:G4</b> and the values (StDev_P for Stdev) in <b>D5:G5</b>.</li></ol><p>The check runs it once with an old Report sheet and once without.</p>`,
    macro: 'MakeReport', setup: withOld, alt: [{ label: 'no old Report', setup: without }],
    sol: `
Sub MakeReport()
    Dim ws As Worksheet, r As Worksheet, src As Worksheet
    Dim i As Long
    For Each ws In Sheets ⟦Delete the old Report sheet if it exists, without a confirmation⟧
        If ws.Name = "Report" Then ⟦Delete the old Report sheet if it exists, without a confirmation⟧
            Application.DisplayAlerts = False   ' no confirmation box ⟦Delete the old Report sheet if it exists, without a confirmation⟧
            ws.Delete ⟦Delete the old Report sheet if it exists, without a confirmation⟧
            Application.DisplayAlerts = True    ' back on at once ⟦Delete the old Report sheet if it exists, without a confirmation⟧
        End If ⟦Delete the old Report sheet if it exists, without a confirmation⟧
    Next ws ⟦Delete the old Report sheet if it exists, without a confirmation⟧
    Set r = Sheets.Add(after:=Sheets(Sheets.Count))   ' new sheet at the end ⟦Add a sheet after the last one and name it Report⟧
    r.Name = "Report" ⟦Add a sheet after the last one and name it Report⟧
    Set src = Sheets("Data") ⟦Copy the prices with a header⟧
    r.Cells(1, 1) = "Prices" ⟦Copy the prices with a header⟧
    For i = 2 To ${n + 1} ⟦Copy the prices with a header⟧
        r.Cells(i, 1) = src.Cells(i, 1) ⟦Copy the prices with a header⟧
    Next i ⟦Copy the prices with a header⟧
    r.Range("D4:G4").Value = Array("Average", "Stdev", "Min", "Max")   ' a 1D array fills a row ⟦Write the statistics table into D4:G5⟧
    With Application.WorksheetFunction ⟦Write the statistics table into D4:G5⟧
        r.Cells(5, 4) = .Average(r.Range("A2:A${n + 1}")) ⟦Write the statistics table into D4:G5⟧
        r.Cells(5, 5) = .StDev_P(r.Range("A2:A${n + 1}")) ⟦Write the statistics table into D4:G5⟧
        r.Cells(5, 6) = .Min(r.Range("A2:A${n + 1}")) ⟦Write the statistics table into D4:G5⟧
        r.Cells(5, 7) = .Max(r.Range("A2:A${n + 1}")) ⟦Write the statistics table into D4:G5⟧
    End With ⟦Write the statistics table into D4:G5⟧
End Sub`,
    checks: [{ k: 'sheets' }, { k: 'cells', ref: 'A1:G' + (n + 1), sheet: 'Report' }],
    hints: ['For Each ws In Sheets … If ws.Name = "Report" Then: switch off Application.DisplayAlerts, ws.Delete, switch it back on. Then Set r = Sheets.Add(after:=Sheets(Sheets.Count)) and r.Name = "Report".', 'Write with r.Cells(…) so the right sheet is used; the statistics come from Application.WorksheetFunction.Average(r.Range("A2:A' + (n + 1) + '")) and so on.'],
    explain: 'Deleting first matters: a second sheet named "Report" fails with error 1004, and Sheets("Report").Delete on a missing sheet fails with error 9, hence the loop with the name test. DisplayAlerts goes back on straight away so real warnings stay visible. after:=Sheets(Sheets.Count) is a named argument.',
    bugs: [
      ['            ws.Delete', "            ' ws.Delete", 'The old Report is not deleted: renaming the new sheet to "Report" fails with error 1004.'],
      ['.StDev_P(r.Range', '.StDev_S(r.Range', 'The task asks for StDev_P.'],
      ['Set r = Sheets.Add(after:=Sheets(Sheets.Count))', 'Set r = Sheets.Add(before:=Sheets(1))', 'The new sheet goes in front of the first sheet instead of after the last one.'],
    ],
  };
} };

/* ---------------------------------------------------------------- 11 CSV */
const FILE = 'C:\\Course\\prices.csv';
function csv(k: number, m: number) {
  const p = Array.from({ length: k }, () => rd(20 + Math.random() * 400, 1));
  const lines = ['timestamp,' + Array.from({ length: k }, (_, j) => 'Asset' + (j + 1)).join(',')];
  const day = ri(1, 28), hh = ri(9, 15);
  for (let i = 0; i < m; i++) {
    lines.push(`2025-0${ri(1, 9)}-${String(day).padStart(2, '0')}T${hh}:30:${String(i).padStart(2, '0')},` + p.map(x => vb(x)).join(','));
    for (let j = 0; j < k; j++) p[j] = rd(p[j] * (1 + gauss(0, 0.003)), 2);
  }
  return lines.join('\n') + '\n';
}
const c11Csv: Family = { key: 'c11.csv', chapter: '11', name: 'Read a CSV file line by line', level: 3, make() {
  const k = ri(3, 5), j = ri(2, k), v = Math.random();
  const set = (extra: Cells) => ({ sheets: { Sheet1: extra }, files: { [FILE]: csv(k, ri(6, 12)) } } as Setup);
  if (v < 0.4) return {
    title: 'Import one column of a CSV file',
    text: `<p>The file ${code('prices.csv')} (tab on the right of the sheet) has a header line and then one line per second: timestamp and ${k} prices. Read it line by line, skip the header, and for every data line write the <b>timestamp into column A</b> and the <b>price of Asset${j} into column B</b>, from row 2. Then print ${code('lines: n')} (n = number of data lines) with ${code('Debug.Print')}.</p>`,
    macro: 'Import', setup: set({ A1: 'timestamp', B1: 'Asset' + j }), alt: [{ label: 'another file', setup: set({ A1: 'timestamp', B1: 'Asset' + j }) }],
    sol: `
Sub Import()
    Dim filepath As String, textline As String
    Dim parts() As String
    Dim n As Long
    filepath = Application.GetOpenFilename
    Open filepath For Input As #1
    Line Input #1, textline              ' skip the header ⟦Skip the header line⟧
    Do While Not EOF(1) ⟦*⟧
        Line Input #1, textline ⟦Read a line, split it and write timestamp and Asset${j}⟧
        n = n + 1 ⟦Read a line, split it and write timestamp and Asset${j}⟧
        parts = Split(textline, ",")     ' parts(0) = timestamp, parts(${j}) = Asset${j} ⟦Read a line, split it and write timestamp and Asset${j}⟧
        Cells(n + 1, 1) = parts(0) ⟦Read a line, split it and write timestamp and Asset${j}⟧
        Cells(n + 1, 2) = Val(parts(${j})) ⟦Read a line, split it and write timestamp and Asset${j}⟧
    Loop ⟦*⟧
    Close #1
    Debug.Print "lines: " & n
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:B14' }, { k: 'debug' }],
    hints: ['One Line Input for the header first. Then Do While Not EOF(1): read a line, count it, Split it at the commas.', `Split counts from 0 and the timestamp is element 0, so Asset${j} is parts(${j}). Val reads the point as the decimal sign.`],
    explain: `textline only ever holds the current line. Split turns it into parts(0), parts(1), …: Asset${j} is parts(${j}) because the timestamp takes slot 0. Do While Not EOF(1) reads exactly as many lines as the file has; with F8 you see in the file tab which line comes next.`,
    bugs: [
      [`Cells(n + 1, 2) = Val(parts(${j}))`, `Cells(n + 1, 2) = Val(parts(${j - 1}))`, `parts(${j - 1}) is one column to the left: Split counts from 0 and the timestamp is element 0.`],
      ['    Line Input #1, textline              \' skip the header', "    ' Line Input #1, textline", 'The header is not skipped: it becomes the first data row.'],
    ],
  };
  if (v < 0.75) return {
    title: 'Average return from a CSV file',
    text: `<p>The file ${code('prices.csv')} has a header line and then the prices of ${k} assets per line. Compute the <b>average simple return</b> of Asset${j}: rₜ = Pₜ / Pₜ₋₁ − 1 between consecutive lines. Write it into <b>B1</b> and the number of returns into <b>B2</b>.</p><p>Read the prices into an array first: count the lines with a first pass, ${code('ReDim')}, then read again.</p>`,
    macro: 'AverageReturn', setup: set({ A1: 'Average return', A2: 'Returns' }), alt: [{ label: 'another file', setup: set({ A1: 'Average return', A2: 'Returns' }) }],
    sol: `
Sub AverageReturn()
    Dim filepath As String, textline As String
    Dim parts() As String, p() As Double
    Dim nobs As Long, i As Long
    Dim total As Double
    filepath = Application.GetOpenFilename
    Open filepath For Input As #1        ' first pass: count the lines ⟦First pass: count the data lines⟧
    Do While Not EOF(1) ⟦First pass: count the data lines⟧
        Line Input #1, textline ⟦First pass: count the data lines⟧
        nobs = nobs + 1 ⟦First pass: count the data lines⟧
    Loop ⟦First pass: count the data lines⟧
    Close #1 ⟦First pass: count the data lines⟧
    nobs = nobs - 1                      ' without the header ⟦First pass: count the data lines⟧
    ReDim p(1 To nobs) ⟦Size the array and read the prices of Asset${j}⟧
    Open filepath For Input As #1 ⟦Size the array and read the prices of Asset${j}⟧
    Line Input #1, textline              ' skip the header ⟦Size the array and read the prices of Asset${j}⟧
    For i = 1 To nobs ⟦Size the array and read the prices of Asset${j}⟧
        Line Input #1, textline ⟦Size the array and read the prices of Asset${j}⟧
        parts = Split(textline, ",") ⟦Size the array and read the prices of Asset${j}⟧
        p(i) = Val(parts(${j})) ⟦Size the array and read the prices of Asset${j}⟧
    Next i ⟦Size the array and read the prices of Asset${j}⟧
    Close #1 ⟦Size the array and read the prices of Asset${j}⟧
    For i = 2 To nobs                    ' n prices give n - 1 returns ⟦Add up the returns and write average and count⟧
        total = total + p(i) / p(i - 1) - 1 ⟦Add up the returns and write average and count⟧
    Next i ⟦Add up the returns and write average and count⟧
    Cells(1, 2) = total / (nobs - 1) ⟦Add up the returns and write average and count⟧
    Cells(2, 2) = nobs - 1 ⟦Add up the returns and write average and count⟧
End Sub`,
    checks: [{ k: 'cells', ref: 'A1:B2' }],
    hints: ['First pass: Do While Not EOF(1) with a counter, Close #1; the data lines are the count minus the header. Then ReDim p(1 To nobs) and open the file again.', `In the second pass skip the header, then p(i) = Val(Split(textline, ",")(${j})). Returns: For i = 2 To nobs, total = total + p(i) / p(i - 1) - 1, average = total / (nobs - 1).`],
    explain: 'The array size must be known before it is filled, hence the counting pass. n prices give only n − 1 returns because the first price has no predecessor. Close #1 before opening the same number again, otherwise error 55.',
    bugs: [
      ['Cells(1, 2) = total / (nobs - 1)', 'Cells(1, 2) = total / nobs', 'n prices give n − 1 returns: dividing by n understates the average.'],
      ['    Close #1\n    nobs = nobs - 1', "    ' Close #1\n    nobs = nobs - 1", 'The first file is still open when it is opened again as #1: error 55 "File already open".'],
      ['    nobs = nobs - 1', "    ' nobs = nobs - 1", 'The header was counted as a data line: the array has one slot too many, and the last Line Input reads past the end of the file (62).'],
    ],
  };
  return {
    title: 'count_lines as a function',
    text: `<p>Write ${code('count_lines(filepath As String) As Long')} that opens the file for reading, counts every line (header included) and closes it again. The macro ${code('Test')} prints the result for ${code('prices.csv')}.</p>`,
    macro: 'Test', setup: set({}),
    sol: `
Function count_lines(filepath As String) As Long
    Dim textline As String, n As Long     ' Long: files can have millions of lines
    Open filepath For Input As #1 ⟦Open the file for reading⟧
    Do While Not EOF(1) ⟦Read line by line and count⟧
        Line Input #1, textline ⟦Read line by line and count⟧
        n = n + 1 ⟦Read line by line and count⟧
    Loop ⟦Read line by line and count⟧
    Close #1 ⟦Close the file and return the count⟧
    count_lines = n ⟦Close the file and return the count⟧
End Function

Sub Test()
    Debug.Print "lines: " & count_lines("${FILE.replace(/\\/g, '\\')}")
End Sub`,
    checks: [{ k: 'func', name: 'count_lines', cases: [[FILE], [FILE]] }],
    hints: ['Open filepath For Input As #1, then Do While Not EOF(1) … Loop with Line Input #1, textline inside.', 'Count with n = n + 1 in the loop, Close #1, then count_lines = n.'],
    explain: 'EOF(1) turns True once the last line has been read, so the loop runs exactly once per line. Close #1 matters: calling the function twice would otherwise fail with error 55. The count is a Long because an Integer stops at 32,767.',
    bugs: [
      ['    Close #1\n    count_lines = n', "    ' Close #1\n    count_lines = n", 'The file stays open: the second call fails with error 55 "File already open".'],
      ['        n = n + 1', '        n = 1', 'n = 1 does not count.'],
    ],
  };
} };

/* ---------------------------------------------------------------- 5 Debugging: any family, with one bug */
const BUGGY = (): Family[] => FAMILIES.filter(f => f.key !== 'c5.fix');
const c5Fix: Family = { key: 'c5.fix', chapter: '5', name: 'Find and fix the bug', level: 2, make: () => pick(BUGGY()).make() };

export const FAMILIES: Family[] = [c1Value, c2Copy, c2Sheets, c3Loop, c3Signal, c3Count, c3Nested, c3Until, c4Array, c4Strings, c4Redim, c5Fix, c6If, c6Call, c6Udf, c6Wf, c6Modular, c6Args, c6OwnFn, c7Tax, c7Batch, c8Draw, c8Fill, c8Boot, c9Ratio, c9Matrix, c9Port, c10Report, c11Csv];

/** The number of arguments in a procedure's first line. */
const argc = (sig: string) => (/\(([^)]*)\)/.exec(sig)?.[1] ?? '').split(',').filter(x => x.trim()).length;
/**
 * The from-scratch start: an empty module that names in a comment what the check needs (names are free). Procedures
 * the task hands over finished (no marker in the model solution, such as a given helper sub) stay, unless they call a
 * procedure the user names.
 */
export function scratchStart(t: Pick<CodeTask, 'macro' | 'checks'>, sol: string): string {
  const need = new Set<string>();
  for (const c of t.checks) {
    if (c.k === 'func' || c.k === 'draws') need.add(c.name.toLowerCase());
    else if (t.macro) need.add(t.macro.toLowerCase());
  }
  const head = /^\s*(?:Public\s+|Private\s+)?(?:Sub|Function)\s+(\w+)/i, tail = /^\s*End\s+(?:Sub|Function)\b/i;
  const sigs: string[] = [], given: string[] = [];
  let cur: string[] | null = null, name = '', marked = false, sig = '';
  for (const line of sol.replace(/^\n/, '').split('\n')) {
    const m = head.exec(line);
    if (m && !cur) { cur = []; name = m[1].toLowerCase(); marked = false; sig = line.replace(MARK, '').replace(/'.*$/, '').trim(); }
    if (!cur) continue;
    cur.push(line.replace(/\s+$/, ''));
    if (MARK.test(line)) marked = true;
    if (tail.test(line)) {
      // A finished procedure stays, unless it calls one the user names freely (a Test sub would break).
      if (!marked && !need.has(name)) { if (![...need].some(n => new RegExp('\\b' + n + '\\b', 'i').test(cur!.slice(1).join('\n')))) given.push(cur.join('\n')); }
      else if (need.has(name)) sigs.push(/^\s*Sub/i.test(sig) ? 'a Sub without arguments that runs the task, like ' + sig : 'a Function with ' + argc(sig) + (argc(sig) === 1 ? ' argument' : ' arguments') + ', like ' + sig);
      cur = null;
    }
  }
  return "' Write every line yourself, declarations included. The names are up to you.\n' Needed:\n" + sigs.map(s => "'   " + s).join('\n') + '\n\n' +
    (given.length ? "' Given, do not change:\n" + given.join('\n\n') + '\n' : '');
}

/** The start codes drawn when none is asked for, by level. */
const MIX: Record<1 | 2 | 3, Mode[]> = { 1: ['partial', 'partial', 'blank', 'fix', 'scratch'], 2: ['partial', 'blank', 'blank', 'fix', 'scratch'], 3: ['partial', 'blank', 'blank', 'fix', 'scratch'] };

/**
 * A new task of the family. The start code is `want`, or drawn from the mix limited to `allowed`. Fix mode falls back
 * to the half-written start if no bug breaks the check. Find and fix the bug is always a fix.
 */
export function makeTask(fam: Family, want?: Mode, allowed?: Mode[]): CodeTask {
  if (fam.key === 'c5.fix') {
    for (let k = 0; k < 8; k++) { const t = build(fam, 'fix'); if (t.mode === 'fix') return t; }
  }
  if (!want && allowed && allowed.length) {
    const mix = MIX[fam.level].filter(m => allowed.includes(m));
    want = pick(mix.length ? mix : allowed);
  }
  return build(fam, want);
}

function build(fam: Family, want?: Mode): CodeTask {
  const sp = fam.make();
  const solution = render(sp.sol, 'solution');
  let mode: Mode = want ?? (fam.key === 'c5.fix' ? 'fix' : pick<Mode>(MIX[fam.level]));
  const base = { fam: fam.key, chapter: fam.chapter, title: sp.title, text: sp.text, macro: sp.macro, setup: sp.setup, alt: sp.alt || [], solution, checks: sp.checks, hints: sp.hints, explain: sp.explain, level: fam.level, scratch: '' };
  base.scratch = scratchStart(base, sp.sol);
  if (mode === 'fix') {
    for (const [from, to, note] of shuffle([...(sp.bugs || [])])) {
      if (!solution.includes(from)) continue;
      const starter = solution.replace(from, to);
      const t: CodeTask = { ...base, starter, mode: 'fix', bug: note };
      if (!check(t, starter).ok) return t;
    }
    mode = 'partial';
  }
  if (mode === 'scratch') return { ...base, mode, starter: base.scratch };
  return { ...base, mode, starter: render(sp.sol, mode) };
}

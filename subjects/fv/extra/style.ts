/** Styles of the Firm Valuation study guide inside its shadow root (shared rules in lib/extra.ts). */
export const CSS = String.raw`
.lead { color: var(--muted); max-width: var(--measure); margin: 18px 0 8px; }

/* topic list and case steps: one glass list per group */
.menu h3 { font-size: calc(18px * var(--fs)); margin: 30px 0 10px; }
.list {
  background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow); overflow: hidden;
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
}
.menu a.item {
  display: grid; grid-template-columns: 2.6rem 1fr; gap: 0 10px; align-items: center; padding: 13px 20px;
  border-bottom: 1px solid var(--rule); text-decoration: none; color: var(--ink);
}
.menu a.item:last-child { border-bottom: 0; }
.menu a.item:hover { background: var(--soft); }
.menu a.item:hover > span:nth-child(2) { color: var(--accent); }
.menu a.item3 { grid-template-columns: 2.6rem 1fr auto; }
.item .n {
  width: 26px; height: 26px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
  background: var(--accent-soft); color: var(--accent-ink); font-size: calc(13px * var(--fs)); font-weight: 700;
}
.item > span:nth-child(2) { font-weight: 600; font-size: calc(15.5px * var(--fs)); }
.item .d { display: block; color: var(--muted); font-size: calc(13.5px * var(--fs)); font-weight: 400; }
.st { color: var(--muted); font-size: calc(13.5px * var(--fs)); white-space: nowrap; padding-left: 12px; }
.st.done { color: var(--ink-2); font-weight: 600; }
.st.full { color: var(--right); }

/* topic page */
.back { margin: 14px 0 0 -4px; }
.meta { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 6px 16px; margin: 6px 0 4px; }
.meta .t { font-family: var(--display); font-size: calc(25px * var(--fs)); font-weight: 600; letter-spacing: -0.028em; line-height: 1.2; }
.meta .g { color: var(--muted); font-size: calc(14.5px * var(--fs)); }
h2 { font-size: calc(20px * var(--fs)); margin: 36px 0 10px; }
.when { max-width: var(--measure); }
p { max-width: var(--measure); }
.fbox {
  overflow-x: auto; margin: 4px 0 8px; padding: 4px 18px; background: var(--soft);
  border: 1px solid var(--rule); border-radius: var(--r-sm); font-size: calc(17px * var(--fs));
}
.fline { padding: 10px 0; white-space: nowrap; }
.fline + .fline { border-top: 1px solid var(--rule); }
.fnote { color: var(--muted); font-size: calc(14px * var(--fs)); white-space: normal; }
.prof {
  border-left: 3px solid var(--accent); background: var(--accent-soft); border-radius: 0 var(--r-sm) var(--r-sm) 0;
  padding: 12px 18px 12px 14px; margin: 10px 0; max-width: var(--measure);
}
.prof ul { margin: 0; padding-left: 18px; }
ol.err {
  border-left: 3px solid var(--wrong); background: var(--wrong-bg); border-radius: 0 var(--r-sm) var(--r-sm) 0;
  padding: 12px 18px 12px 36px; margin: 10px 0; max-width: var(--measure);
}
ol.err li { margin: 5px 0; }
.pager { display: flex; justify-content: space-between; gap: 16px; margin-top: 40px; padding-top: 14px; border-top: 1px solid var(--rule); }
.pager button { background: none; border: 0; padding: 0; color: var(--ink); font-weight: 600; text-align: left; font-size: calc(15px * var(--fs)); }
.pager button:last-child { text-align: right; }
.pager button:hover { color: var(--accent); }
.pager small { display: block; color: var(--muted); font-weight: 500; font-size: calc(13px * var(--fs)); }

/* the question */
.task {
  margin-top: 8px; padding: 20px 28px 22px; background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow);
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur); font-size: calc(17px * var(--fs));
}
.task > p { margin: 0 0 12px; }
.hint { color: var(--muted); font-size: calc(13.5px * var(--fs)); margin: 10px 0 4px; }
.parts { margin-top: 10px; border-top: 1px solid var(--rule); }
.row { display: grid; grid-template-columns: 2.1rem 1fr auto; align-items: center; gap: 4px 16px; padding: 10px 0; border-bottom: 1px solid var(--rule); }
.row:last-child { border-bottom: 0; }
.row .k { font-weight: 600; color: var(--muted); }
.row .inp { display: flex; align-items: center; gap: 8px; justify-self: end; }
.row .unit { min-width: 2.6em; }
.fb { grid-column: 2 / 4; font-size: calc(13.5px * var(--fs)); font-weight: 500; text-align: right; }
.fb:empty { display: none; }
.fb.ok { color: var(--right); }
.fb.bad { color: var(--wrong); }
.mcrow { grid-template-columns: 2.1rem 1fr; }
.mcrow .fb { grid-column: 2 / 3; text-align: left; }
ul.mc { grid-column: 2 / 3; }
.btns { display: flex; gap: 12px 14px; align-items: center; flex-wrap: wrap; margin-top: 20px; }
.score { color: var(--muted); margin-left: auto; font-size: calc(14.5px * var(--fs)); }
.sol { display: none; margin-top: 18px; padding-top: 12px; border-top: 1px solid var(--rule); color: var(--ink-2); font-size: calc(15.5px * var(--fs)); }
.sol.show { display: block; }
.sol p { margin: 0 0 8px; }
table.num th, table.num td { white-space: nowrap; }
table.num th:not(:first-child), table.num td:not(:first-child) { text-align: right; }
table.carry td:last-child { white-space: nowrap; }

/* full valuation case */
.ticks { display: flex; flex-wrap: wrap; gap: 4px; margin: 12px 0 0; }
.ticks a {
  display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 26px;
  border: 1px solid var(--rule-strong); border-radius: 4px; background: var(--soft);
  color: var(--ink-2); text-decoration: none; font-size: calc(12px * var(--fs)); font-variant-numeric: tabular-nums;
}
.ticks a:hover { border-color: var(--accent); color: var(--accent); }
.ticks a.done { background: var(--accent-soft); border-color: transparent; color: var(--accent-ink); }
.ticks a.here { border: 1.5px solid var(--accent); color: var(--accent-ink); font-weight: 700; }
.revise { color: var(--muted); font-size: calc(14px * var(--fs)); margin-top: 12px; }
.revise a { font-weight: 600; text-decoration: none; }
.revise a:hover { text-decoration: underline; }
span.ok { color: var(--right); }
span.bad { color: var(--wrong); }
.bar { display: inline-block; height: 6px; border-radius: 3px; background: var(--accent); vertical-align: middle; }
`;

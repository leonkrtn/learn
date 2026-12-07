/** Styles of the Financial Investments model trainer inside its shadow root (shared rules in lib/extra.ts). */
export const CSS = String.raw`
.tabs { margin-bottom: 14px; }
.mh { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 16px; margin: 6px 0 10px; }
.mh h2 { margin: 0; font-size: calc(24px * var(--fs)); }
.mh .muted { font-size: calc(14.5px * var(--fs)); }

/* steps at a glance */
.ovw {
  margin: 0 0 12px; padding: 0 24px; background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow);
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
}
.ovw > summary { padding: 14px 0; width: auto; }
.ovw[open] > summary { border-bottom: 1px solid var(--rule); }
.ovb { padding: 4px 0 16px; font-size: calc(15.5px * var(--fs)); max-width: var(--measure); }
.ovb h4 { font-size: calc(16px * var(--fs)); margin: 16px 0 4px; }
.ovb ol li, .ovb ul li { margin: 5px 0; }
.ovb .fl { list-style: none; padding-left: 0; }
.ovb .fl li { padding: 4px 0; border-bottom: 1px solid var(--rule); }
.ovb .fl li:last-child { border-bottom: 0; }
.rule { margin-top: 14px; padding-left: 12px; box-shadow: inset 2px 0 0 var(--accent); }

/* task type choice */
.chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 12px; }
.chips button {
  min-height: 34px; padding: 0 12px; background: var(--glass-fill); border: 1px solid var(--field);
  border-radius: var(--r-sm); font-size: calc(13.5px * var(--fs)); color: var(--ink-2);
}
.chips button:hover { border-color: var(--field-hover); color: var(--ink); }
.chips button.on { border-color: var(--accent); background: var(--accent-soft); color: var(--accent-ink); box-shadow: inset 0 0 0 1px var(--accent); font-weight: 600; }

/* the task */
.task {
  padding: 4px 32px 26px; background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow);
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur); scroll-margin-top: 80px;
}
.meta {
  display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 18px 0 12px; margin-bottom: 14px;
  border-bottom: 1px solid var(--rule); color: var(--muted); font-size: calc(14.5px * var(--fs));
}
.tname { color: var(--ink); font-family: var(--display); font-size: calc(17px * var(--fs)); font-weight: 600; letter-spacing: -0.02em; }
.score { white-space: nowrap; font-variant-numeric: tabular-nums; }
.prompt { font-size: calc(16.5px * var(--fs)); line-height: 1.65; }
.prompt p { margin: 0 0 12px; max-width: var(--measure); }
table.tbl td.n, table.tbl th.n { text-align: right; }
table.info th { color: var(--muted); font-weight: 400; padding-right: 28px; }
table.stats tr.grp th { padding-top: 18px; font-family: var(--display); }

.parts { margin-top: 12px; border-top: 1px solid var(--rule); }
.part { display: grid; grid-template-columns: 2.1rem 1fr auto; gap: 4px 16px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--rule); }
.part:last-child { border-bottom: 0; }
.part .lab { font-weight: 600; color: var(--muted); }
.part .inp { white-space: nowrap; display: flex; align-items: center; gap: 8px; }
.part .unit { display: inline-block; min-width: 1.4em; }
.corr { grid-column: 2 / 4; text-align: right; font-size: calc(13.5px * var(--fs)); font-weight: 500; color: var(--wrong); min-height: 1.2em; }
.part.block { display: block; padding: 12px 0; }
.part.block .q { margin-bottom: 6px; }
.part.block .q .lab { margin-right: 0.6em; }
.hint { color: var(--muted); font-size: calc(13.5px * var(--fs)); margin: 12px 0 0; }
.hint + .hint { margin-top: 2px; }
.actions { display: flex; align-items: center; gap: 18px; margin: 22px 0 0; flex-wrap: wrap; }

.sol { margin-top: 22px; padding-top: 12px; border-top: 1px solid var(--rule); color: var(--ink-2); font-size: calc(15.5px * var(--fs)); }
.sol h3 { font-size: calc(17px * var(--fs)); margin: 0 0 8px; }
.sol ol { margin: 0; padding-left: 1.4em; }
.sol li { margin: 6px 0; }

@media (max-width: 700px) {
  .task, .ovw { padding-left: 16px; padding-right: 16px; }
  .part { grid-template-columns: 1.6rem 1fr; }
  .part .inp { grid-column: 2; }
}
`;

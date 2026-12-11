/** Styles of the Financial Derivatives exam prep inside its shadow root (shared rules in lib/extra.ts). */
export const CSS = String.raw`
.prep h3 { font-size: calc(19px * var(--fs)); margin: 18px 0 8px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; margin: 14px 0 6px; }
.pick { display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: calc(14.5px * var(--fs)); }
.pick select {
  font: inherit; color: var(--ink); height: 40px; padding: 0 10px; max-width: 100%;
  border: 1px solid var(--field); border-radius: var(--r-sm); background: #fff;
}
.pick select:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--ring); }
.lede { font-size: calc(14.5px * var(--fs)); margin: 6px 0 14px; max-width: var(--measure); }
.btn.small { min-height: 38px; min-width: 0; padding: 0 18px; font-size: calc(14px * var(--fs)); }

.case {
  margin: 14px 0 18px; padding: 6px 32px 20px; background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow);
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
}
.ch { padding: 16px 0 10px; margin-bottom: 12px; border-bottom: 1px solid var(--rule); }
.ch .grp { color: var(--muted); font-size: calc(13.5px * var(--fs)); }
.ch h3 { margin: 2px 0 0; font-size: calc(20px * var(--fs)); }
.intro { font-size: calc(16.5px * var(--fs)); }
.intro p, .qt { max-width: var(--measure); }
.intro ul { max-width: var(--measure); }

.qs { margin: 8px 0 0; padding-left: 1.6em; }
.q { padding: 14px 0 10px; border-top: 1px solid var(--rule); }
.q::marker { font-weight: 600; color: var(--muted); }
.qt { margin-bottom: 8px; }
.sub { display: grid; grid-template-columns: 1fr auto; gap: 2px 16px; align-items: center; padding: 6px 0; }
.sub .lab { color: var(--ink-2); font-size: calc(15px * var(--fs)); }
.sub .inp { display: flex; align-items: center; gap: 8px; white-space: nowrap; }
.sub .unit { display: inline-block; min-width: 3.2em; color: var(--muted); font-size: calc(14px * var(--fs)); }
.sub .corr { grid-column: 1 / 3; text-align: right; font-size: calc(13.5px * var(--fs)); font-weight: 500; color: var(--wrong); min-height: 0; }
.sub .corr:empty { display: none; }
.sub.mcq { display: block; }
.sub.mcq .lab { margin-bottom: 4px; }
.choice-list li { line-height: 1.5; }
.qa { display: flex; align-items: center; gap: 14px; margin-top: 8px; }

.qsol { margin-top: 12px; padding: 10px 0 4px 14px; border-left: 2px solid var(--accent); color: var(--ink-2); font-size: calc(15px * var(--fs)); }
.qsol h4 { margin: 0 0 6px; font-size: calc(15px * var(--fs)); }
.qsol p { margin: 0 0 8px; max-width: var(--measure); }
table.tbl td.n, table.tbl th.n { text-align: right; }
table.tbl td, table.tbl th { padding: 6px 12px; }

.tree { display: grid; gap: 4px 14px; margin: 12px 0; font-size: calc(13px * var(--fs)); line-height: 1.4; font-variant-numeric: tabular-nums; }
.tree .th { color: var(--muted); font-size: calc(12.5px * var(--fs)); }
.tree .col { display: flex; flex-direction: column; justify-content: space-around; gap: 8px; }
.tree .node { border: 1px solid var(--rule-strong); border-radius: var(--r-sm); background: #fff; padding: 4px 8px; }
svg.plot { width: 100%; max-width: 640px; height: auto; margin: 10px 0; display: block; }
svg.plot text { font-family: var(--sans); }
svg.plot text[fill="#5f5f5f"] { fill: var(--muted); }
svg.plot text[fill="#111"] { fill: var(--ink); }
svg.plot line[stroke="#111"] { stroke: var(--ink-2); }
svg.plot line[stroke="#d6d6d6"] { stroke: var(--rule-strong); }
svg.plot polyline { stroke: var(--accent); }
svg.plot circle { fill: var(--accent); }

.score { color: var(--muted); font-size: calc(14px * var(--fs)); min-height: 1.6em; font-variant-numeric: tabular-nums; }
.actions { display: flex; align-items: center; gap: 18px; margin: 10px 0 24px; flex-wrap: wrap; }
.intro-card, .result {
  margin: 14px 0; padding: 6px 32px 22px; background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow);
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
}
.intro-card p { max-width: var(--measure); }
.clock {
  position: sticky; top: 0; z-index: 2; display: flex; align-items: center; gap: 10px; margin: 10px 0; padding: 10px 18px;
  background: var(--glass-dense); border-radius: var(--r-lg); box-shadow: var(--shadow); font-variant-numeric: tabular-nums;
}
.clock #tm { font-family: var(--display); font-weight: 700; font-size: calc(18px * var(--fs)); }
.clock .linkbtn { margin-left: auto; }
@media (max-width: 700px) { .case, .intro-card, .result { padding: 4px 16px 16px; } .sub { grid-template-columns: 1fr; } .sub .corr { text-align: left; } }
`;

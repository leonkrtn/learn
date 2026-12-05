/** Styles of the Financial Derivatives exam practice inside its shadow root (shared rules in lib/extra.ts). */
export const CSS = String.raw`
#main, .ov {
  margin-top: 8px; padding: 4px 32px 26px; background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow);
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
}
/* Cheat sheet, statistics and settings open in place of the task. */
.ov { display: none; }
.ov.open { display: block; }
.ov.open + #main { display: none; }
.ovh { display: flex; justify-content: space-between; align-items: center; padding: 18px 0 12px; margin-bottom: 8px; border-bottom: 1px solid var(--rule); }
.ovh h2 { margin: 0; font-size: calc(22px * var(--fs)); }
.ovh .linkbtn { margin-right: -4px; }

.meta {
  display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 20px 0 12px; margin-bottom: 16px;
  border-bottom: 1px solid var(--rule); color: var(--muted); font-size: calc(14.5px * var(--fs));
}
.tname { color: var(--ink); font-family: var(--display); font-size: calc(19px * var(--fs)); font-weight: 700; letter-spacing: -0.02em; }
.score { white-space: nowrap; font-variant-numeric: tabular-nums; }
.prompt { font-size: calc(17px * var(--fs)); line-height: 1.65; }
.prompt p { margin: 0 0 12px; max-width: var(--measure); }
.orig { color: var(--muted); font-style: italic; font-size: calc(14.5px * var(--fs)); }
table.tbl td.n, table.tbl th.n { text-align: right; }
table.info th { color: var(--muted); font-weight: 400; padding-right: 28px; }

.parts { margin-top: 12px; border-top: 1px solid var(--rule); }
.part { display: grid; grid-template-columns: 2.1rem 1fr auto; gap: 4px 16px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--rule); }
.part:last-child { border-bottom: 0; }
.part .lab { font-weight: 600; color: var(--muted); font-style: normal; }
.part .inp { white-space: nowrap; display: flex; align-items: center; gap: 8px; }
.part .unit { display: inline-block; min-width: 2.6em; }
.corr { grid-column: 2 / 4; text-align: right; font-size: calc(13.5px * var(--fs)); font-weight: 500; color: var(--wrong); }
.corr:empty { display: none; }
.part.block { display: block; padding: 12px 0; }
.part.block .q { margin-bottom: 6px; }
.part.block .q .lab { margin-right: 0.6em; }
.posrow { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 8px; padding: 7px 0; border-bottom: 1px solid var(--rule); }
.posrow:last-child { border-bottom: 0; }
.seg { display: inline-flex; gap: 6px; }
.seg button {
  min-width: 5.4rem; min-height: 38px; padding: 0 14px; background: #fff; border: 1px solid var(--field);
  border-radius: var(--r-sm); font-size: calc(14.5px * var(--fs));
}
.seg button:hover { border-color: var(--field-hover); }
.seg button.on { border-color: var(--accent); background: var(--accent-soft); color: var(--accent-ink); box-shadow: inset 0 0 0 1px var(--accent); font-weight: 600; }
.posrow.ok .rname { color: var(--right); }
.posrow.bad .rname { color: var(--wrong); }
.posrow .want { font-size: calc(13.5px * var(--fs)); color: var(--wrong); margin-left: 0.5em; font-weight: 500; }
.hint { color: var(--muted); font-size: calc(13.5px * var(--fs)); margin: 12px 0 0; }
.actions { display: flex; align-items: center; gap: 18px; margin: 22px 0 0; flex-wrap: wrap; }

.sol { margin-top: 22px; padding-top: 12px; border-top: 1px solid var(--rule); color: var(--ink-2); font-size: calc(15.5px * var(--fs)); }
.sol h3 { font-size: calc(17px * var(--fs)); margin: 0 0 8px; }
.sol ol { margin: 0; padding-left: 1.4em; }
.sol li { margin: 4px 0; }
.sol .expl { margin: 0; }

.tree { display: grid; gap: 4px 14px; margin: 12px 0; font-size: calc(13.5px * var(--fs)); line-height: 1.4; font-variant-numeric: tabular-nums; }
.tree .node { border: 1px solid var(--rule-strong); border-radius: var(--r-sm); background: #fff; padding: 4px 8px; }
.tree .th { color: var(--muted); font-size: calc(12.5px * var(--fs)); }
svg.plot { width: 100%; height: auto; margin: 10px 0; display: block; }
svg.plot text { font-family: var(--sans); }
svg.plot text[fill="#5f5f5f"] { fill: var(--muted); }
svg.plot text[fill="#111"] { fill: var(--ink); }
svg.plot line[stroke="#111"] { stroke: var(--ink-2); }
svg.plot line[stroke="#d6d6d6"] { stroke: var(--rule-strong); }
svg.plot polyline { stroke: var(--accent); }
svg.plot circle { fill: var(--accent); }

/* cheat sheet, settings, cycle choice */
.cs h4 { font-size: calc(16px * var(--fs)); margin: 22px 0 6px; padding-bottom: 4px; border-bottom: 1px solid var(--rule); }
.cs p { margin: 4px 0; font-size: calc(15.5px * var(--fs)); max-width: none; }
.ov h4 { font-size: calc(16px * var(--fs)) !important; font-variant: normal !important; letter-spacing: -0.02em !important; font-weight: 600 !important; margin: 22px 0 6px; }
.set label { display: flex; gap: 10px; align-items: center; cursor: pointer; padding: 3px 0; }
.set .fam { border-bottom: 1px solid var(--rule); padding: 10px 0; }
.set .fam > label { font-weight: 600; }
.set .subs { padding-left: 28px; font-size: calc(15px * var(--fs)); }
.set input[type=checkbox] { width: 16px; height: 16px; accent-color: var(--accent); margin: 0; }
.cyc button {
  display: block; width: 100%; text-align: left; padding: 12px 4px; border: 0; border-bottom: 1px solid var(--rule);
  background: none; font-weight: 600;
}
.cyc button:last-child { border-bottom: 0; }
.cyc button:hover { color: var(--accent); }
.cyc button .muted { font-weight: 400; }
.big { font-family: var(--display); font-size: calc(34px * var(--fs)); font-weight: 700; letter-spacing: -0.03em; margin: 10px 0; }
`;

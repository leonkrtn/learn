/** Styles of the delta hedging tables inside their shadow root (shared rules in lib/extra.ts). */
export const CSS = String.raw`
.wrap { max-width: none; }
.tabs { margin-bottom: 8px; }
#main {
  margin-top: 8px; padding: 4px 28px 24px; background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow);
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
}
.meta {
  display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 20px 0 12px; margin-bottom: 14px;
  border-bottom: 1px solid var(--rule); color: var(--muted); font-size: calc(14.5px * var(--fs));
}
.tname { color: var(--ink); font-family: var(--display); font-size: calc(19px * var(--fs)); font-weight: 700; letter-spacing: -0.02em; }
.score { white-space: nowrap; font-variant-numeric: tabular-nums; }
.prompt p { margin: 0 0 12px; max-width: var(--measure); font-size: calc(16.5px * var(--fs)); line-height: 1.65; }

/* the given data: label and value per row, three to a line */
.facts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 28px; margin: 6px 0 18px; max-width: 900px; }
.facts > div { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 7px 0; border-bottom: 1px solid var(--rule); }
.facts span { color: var(--muted); font-size: calc(14px * var(--fs)); }
.facts b { font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums lining-nums; }

/* the hedging table */
.tblwrap { overflow-x: auto; border-radius: var(--r); background: #fff; box-shadow: 0 0 0 1px var(--rule-strong); }
table.h {
  width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 0; margin: 0;
  font-size: calc(13.5px * var(--fs)); font-variant-numeric: tabular-nums lining-nums;
}
table.h col.cw { width: calc(62px * var(--fs)); }
table.h col.cg { width: calc(80px * var(--fs)); }
table.h col.cf { width: calc(100px * var(--fs)); }
.h th, .h td {
  padding: 0; border: 0; border-right: 1px solid var(--rule); border-bottom: 1px solid var(--rule);
  text-align: right; vertical-align: middle; font-weight: 400;
}
.h tr > :last-child { border-right: 0; }
.h tbody tr:last-child > * { border-bottom: 0; }
.h th:first-child, .h td:first-child { padding-left: 0; }
.h .gl { border-right-color: var(--rule-strong); }
.h thead th { background: var(--soft); color: var(--ink-2); text-align: center; line-height: 1.3; }
.h .grp th { padding: 8px 12px; text-align: left; font-size: calc(12.5px * var(--fs)); font-weight: 600; color: var(--muted); }
.h .grp th.gf { color: var(--ink); padding-top: 4px; padding-bottom: 4px; }
.h .gfin { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.ftog {
  background: none; border: 0; padding: 4px 6px; margin-right: -4px; border-radius: var(--r-sm);
  color: var(--muted); font-size: calc(12.5px * var(--fs)); font-weight: 500;
}
.ftog:hover { color: var(--accent); background: var(--hover); }
.ftog .off-t, .bench.nof .ftog .on-t { display: none; }
.bench.nof .ftog .off-t { display: inline; }
.bench.nof .h .fm { display: none; }
.bench.nof .h .nm th { border-bottom-color: var(--rule-strong); }
.h .nm th { padding: 8px 6px 6px; font-size: calc(12.5px * var(--fs)); font-weight: 600; vertical-align: bottom; }
.h .lt { display: block; margin-bottom: 3px; color: var(--muted); font-size: calc(11px * var(--fs)); font-weight: 600; letter-spacing: 0.02em; }
.h .fm th {
  padding: 5px 6px 7px; font-size: calc(11.5px * var(--fs)); font-style: italic; color: var(--muted); font-weight: 400;
  border-bottom-color: var(--rule-strong); overflow-wrap: anywhere;
}
.h tbody th.wk { text-align: center; background: var(--soft); color: var(--ink); font-weight: 600; font-size: calc(14px * var(--fs)); }
.h .wk small { display: block; margin-top: 1px; color: var(--muted); font-size: calc(10.5px * var(--fs)); font-weight: 500; }
.h td.g, .h td.g0 { padding: 0 10px; background: var(--soft); color: var(--ink-2); white-space: nowrap; }
.h td.g0 { color: var(--muted); }
.h td.in { position: relative; height: calc(52px * var(--fs)); background: #fff; transition: background-color 0.12s; }
.h td.in:hover { background: var(--soft); }
.h td.in:focus-within { background: #fff; box-shadow: inset 0 0 0 2px var(--accent); }
.h td.in input {
  display: block; width: 100%; height: calc(52px * var(--fs)); padding: 0 10px; border: 0; border-radius: 0; background: transparent;
  text-align: right; font-variant-numeric: tabular-nums lining-nums; outline: none; appearance: none; -webkit-appearance: none;
}
.h td.in.right { background: var(--right-bg); }
.h td.in.right input { color: var(--right); font-weight: 600; }
.h td.in.wrong { background: var(--wrong-bg); }
.h td.in.wrong input { color: var(--wrong); }
.h .sol {
  position: absolute; right: 10px; bottom: 3px; pointer-events: none; white-space: nowrap;
  font-size: calc(11px * var(--fs)); font-weight: 600; color: var(--muted);
}
.h td.wrong .sol { color: var(--wrong); }

.hint { color: var(--muted); font-size: calc(13.5px * var(--fs)); margin: 12px 0 0; max-width: var(--measure); }
.bfoot { display: flex; justify-content: space-between; align-items: center; gap: 12px 20px; margin-top: 18px; flex-wrap: wrap; }
.verdict { min-height: 1.6em; font-size: calc(15px * var(--fs)); font-weight: 500; color: var(--muted); }
.verdict.ok { color: var(--right); }
.verdict.no { color: var(--wrong); }
.actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.actions .btn { min-width: 8.5rem; }
.linkbtn { display: inline-flex; align-items: center; gap: 7px; }
.linkbtn svg, .opencard svg, .x svg { display: block; flex: none; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }

/* too narrow for the table: a card that opens it full screen */
.opencard {
  display: flex; align-items: center; gap: 18px; padding: 18px 22px; border-radius: var(--r);
  background: #fff; box-shadow: 0 0 0 1px var(--rule);
}
.opencard .ic { flex: none; width: 46px; height: 46px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--r); background: var(--accent-soft); color: var(--accent); }
.opencard h4 { margin: 0 0 2px; font-size: calc(16px * var(--fs)); }
.opencard p { margin: 0; color: var(--muted); font-size: calc(14px * var(--fs)); }

.bench:not(.narrow) .opencard, .bench.indlg .opencard,
.bench:not(.narrow) [data-act=open], .bench.indlg [data-act=open],
.bench.narrow:not(.indlg) .tblwrap, .bench.narrow:not(.indlg) .hint,
.bench.narrow:not(.indlg) [data-act=check], .bench.narrow:not(.indlg) [data-act=show],
.bench.narrow:not(.indlg) [data-act=full], .bench.indlg [data-act=full],
.bench:not(.indlg) .bhead { display: none; }

/* full-screen lightbox */
dialog.hdlg {
  width: calc(100vw - 40px); height: calc(100vh - 40px); max-width: none; max-height: none; margin: auto; padding: 0; border: 0;
  color: var(--ink); background: var(--glass-dense); border-radius: var(--r-lg); overflow: hidden;
  box-shadow: var(--shadow), 0 24px 60px -24px rgba(16, 17, 20, 0.35);
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
}
dialog.hdlg::backdrop { background: rgba(16, 17, 20, 0.38); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); }
.dlgin, .bench.indlg { height: 100%; }
.bench.indlg { display: flex; flex-direction: column; }
.bhead { flex: none; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 20px; padding: 18px 28px 14px; border-bottom: 1px solid var(--rule); }
.bhead .pos { margin: 2px 0 0; color: var(--muted); font-size: calc(14px * var(--fs)); }
.bhead .facts { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 4px 28px; margin: 10px 0 0; max-width: none; }
.bhead .facts > div { padding: 0; border: 0; gap: 8px; }
.x {
  flex: none; width: 40px; height: 40px; display: inline-flex; align-items: center; justify-content: center;
  border: 0; border-radius: var(--r); background: transparent; color: var(--ink-2); margin: -4px -8px 0 0;
}
.x:hover { background: var(--hover); color: var(--ink); }
.bench.indlg .bbody { flex: 1; min-height: 0; overflow: auto; padding: 18px 28px; }
.bench.indlg .bfoot { flex: none; margin: 0; padding: 14px 28px; border-top: 1px solid var(--rule); }
`;

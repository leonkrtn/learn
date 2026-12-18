/** Styles of the Financial Investments question catalogue, on top of EXTRA_CSS, the model trainer's CSS (style.ts),
    SIDE_CSS and the paper trainer's CSS (papers-style.ts: feedback, verdicts). */
export const CSS = String.raw`
.qhead { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; }
.qtag { color: var(--muted); font-size: calc(13.5px * var(--fs)); }
.why { margin: 8px 0 0; max-width: var(--measure); color: var(--ink-2); font-size: calc(15.5px * var(--fs)); }
.why ol { margin: 4px 0 0; padding-left: 1.4em; }
.why li { margin: 4px 0; }
.answer { margin: 6px 0 0; font-size: calc(15px * var(--fs)); }
.tally { margin: 10px 0 0; color: var(--muted); font-size: calc(13.5px * var(--fs)); }
.note { margin: 0 0 12px; padding: 10px 14px; border-radius: var(--r-sm); background: var(--accent-soft); color: var(--ink-2); font-size: calc(14.5px * var(--fs)); max-width: var(--measure); }
.empty { padding: 18px 0 6px; color: var(--ink-2); max-width: var(--measure); }
.prompt .tbl { margin-top: 4px; }
.resetrow { padding: 4px 10px 2px; }

/* starred subchapters */
.tstar {
  display: inline-flex; align-items: center; justify-content: center; align-self: center; width: 28px; height: 28px; padding: 0;
  border: 0; border-radius: var(--r-sm); background: none; color: var(--muted);
}
.tstar:hover { background: var(--hover); color: var(--ink); }
.tstar svg, .trow .ic svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linejoin: round; }
.tstar.on, .tstar.on:hover { color: var(--accent); }
.tstar.on svg, .trow.on .ic svg { fill: currentColor; }
.trow .ic { display: inline-flex; justify-content: center; color: var(--muted); }
.trow.on .ic { color: var(--accent); }
.trow .ic svg { width: 15px; height: 15px; }
.shint { margin: 4px 10px 2px; color: var(--muted); font-size: calc(12.5px * var(--fs)); line-height: 1.4; }
.lgroup h4 { display: flex; align-items: center; gap: 4px; margin-left: -6px; }

/* list of all questions */
.search { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 0 0 12px; }
.search input { flex: 1 1 18rem; max-width: 32rem; }
.lgroup h4 { margin: 14px 0 2px; font-size: calc(15px * var(--fs)); color: var(--ink-2); }
.qitem { border-bottom: 1px solid var(--rule); max-width: var(--measure); }
.qitem:last-child { border-bottom: 0; }
.qitem > summary {
  display: grid; grid-template-columns: 2.4rem 1fr; gap: 10px; width: auto; padding: 9px 0; list-style: none;
  color: var(--ink); font-weight: 400; font-size: calc(15px * var(--fs)); line-height: 1.5;
}
.qitem > summary::-webkit-details-marker { display: none; }
.qitem .kind { color: var(--muted); font-size: calc(12.5px * var(--fs)); font-weight: 600; padding-top: 2px; }
.qitem .body { padding: 0 0 12px 3.05rem; }
.qitem ol.opts { list-style: none; padding: 0; margin: 0; font-size: calc(14.5px * var(--fs)); }
.qitem ol.opts li { margin: 2px 0; color: var(--ink-2); }
.qitem ol.opts li.ok { color: var(--right); font-weight: 600; }
.qitem ol.opts li .l { display: inline-block; width: 1.6em; color: var(--muted); font-weight: 600; }
.qitem ol.opts li.ok .l { color: var(--right); }
.qitem .why { margin-top: 6px; font-size: calc(14.5px * var(--fs)); }
.qitem .mine { margin-top: 4px; color: var(--muted); font-size: calc(13px * var(--fs)); }
`;

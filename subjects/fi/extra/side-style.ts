/** Side menu shared by the Financial Investments extras (model trainer, papers): what to practise on the left,
    the exercise on the right; options are checkbox and radio rows. Stays in view under the site's top bar. */
export const SIDE_CSS = String.raw`
.wrap.withside { max-width: 1180px; display: grid; grid-template-columns: 15.5rem minmax(0, 1fr); gap: 0 28px; align-items: start; }
#main .mh { margin-top: 0; }
.side {
  position: sticky; top: calc(var(--topbar, 0px) + 12px); max-height: calc(100vh - var(--topbar, 0px) - 24px); overflow-y: auto; overscroll-behavior: contain; padding: 6px 0; background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow);
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
}
.sgroup { padding: 8px 10px 10px; }
.sgroup + .sgroup { border-top: 1px solid var(--rule); }
.sgroup h3 { margin: 4px 8px 6px; font-size: calc(13.5px * var(--fs)); font-weight: 600; color: var(--muted); letter-spacing: 0; }
.snav { display: flex; flex-direction: column; gap: 2px; }
.snav > button {
  display: flex; flex-direction: column; align-items: flex-start; gap: 1px; width: 100%; padding: 7px 10px; text-align: left;
  background: none; border: 0; border-radius: var(--r-sm); box-shadow: inset 2px 0 0 transparent;
}
.snav > button:hover { background: var(--hover); }
.snav > button.on { background: var(--accent-soft); box-shadow: inset 2px 0 0 var(--accent); }
.snav > button .sl { font-weight: 600; font-size: calc(15px * var(--fs)); color: var(--ink); }
.snav > button.on .sl { color: var(--accent-ink); }
.snav > button .sh { font-size: calc(12.5px * var(--fs)); color: var(--muted); line-height: 1.35; }
.srow {
  display: grid; grid-template-columns: 18px 1fr auto; gap: 10px; align-items: center; width: 100%; padding: 6px 10px;
  background: none; border: 0; border-radius: var(--r-sm); text-align: left; font-size: calc(14px * var(--fs)); color: var(--ink-2); line-height: 1.3;
}
.srow:hover { background: var(--hover); color: var(--ink); }
.srow .box { width: 16px; height: 16px; border: 1.5px solid var(--field-hover); border-radius: 4px; background: #fff; position: relative; }
.srow .box.round { border-radius: 50%; }
.srow.on { color: var(--ink); }
.srow.on .box { border-color: var(--accent); background: var(--accent); }
.srow.on .box::after { content: ''; position: absolute; left: 4.5px; top: 1.5px; width: 4px; height: 8px; border: solid #fff; border-width: 0 2px 2px 0; transform: rotate(45deg); }
.srow.on .box.round { background: #fff; }
.srow.on .box.round::after { left: 3px; top: 3px; width: 7px; height: 7px; border: 0; border-radius: 50%; background: var(--accent); transform: none; }
.srow .sc { color: var(--muted); font-size: calc(12.5px * var(--fs)); font-variant-numeric: tabular-nums; }
.snav.compact > button { flex-direction: row; justify-content: space-between; align-items: baseline; gap: 10px; padding: 6px 10px; }
.snav.compact > button .sl { font-weight: 500; font-size: calc(14.5px * var(--fs)); }
.snav.compact > button.on .sl { font-weight: 600; }
.snav > button .sc { color: var(--muted); font-size: calc(12.5px * var(--fs)); font-variant-numeric: tabular-nums; }
.sopts { margin: 2px 0 8px 12px; padding-left: 4px; box-shadow: inset 1px 0 0 var(--rule); }
.sopts .srow { font-size: calc(13.5px * var(--fs)); padding: 5px 8px; }
.sgroup .ssub { margin: 10px 10px 2px; font-size: calc(12.5px * var(--fs)); color: var(--muted); }
.sgroup .ssub:first-of-type { margin-top: 2px; }
@media (max-width: 860px) {
  .wrap.withside { grid-template-columns: 1fr; }
  .side { position: static; max-height: none; margin-bottom: 14px; display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); }
  .sgroup + .sgroup { border-top: 0; }
}
`;

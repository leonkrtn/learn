/** Styles of the Financial Investments paper trainer, on top of EXTRA_CSS and the model trainer's CSS (style.ts). */
export const CSS = String.raw`
/* layout: a side menu (exercise, lectures, options) next to the exercise */
.wrap.papers { max-width: 1180px; display: grid; grid-template-columns: 15.5rem minmax(0, 1fr); gap: 0 28px; align-items: start; }
#main .mh { margin-top: 0; }
.side {
  position: sticky; top: 12px; padding: 6px 0; background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow);
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
}
.sgroup { padding: 8px 10px 10px; }
.sgroup + .sgroup { border-top: 1px solid var(--rule); }
.sgroup h3 { margin: 4px 8px 6px; font-size: calc(13.5px * var(--fs)); font-weight: 600; color: var(--muted); letter-spacing: 0; }
.snav { display: flex; flex-direction: column; gap: 2px; }
.snav button {
  display: flex; flex-direction: column; align-items: flex-start; gap: 1px; width: 100%; padding: 7px 10px; text-align: left;
  background: none; border: 0; border-radius: var(--r-sm); box-shadow: inset 2px 0 0 transparent;
}
.snav button:hover { background: var(--hover); }
.snav button.on { background: var(--accent-soft); box-shadow: inset 2px 0 0 var(--accent); }
.snav .sl { font-weight: 600; font-size: calc(15px * var(--fs)); color: var(--ink); }
.snav button.on .sl { color: var(--accent-ink); }
.snav .sh { font-size: calc(12.5px * var(--fs)); color: var(--muted); line-height: 1.35; }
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
.prompt .quote { display: block; margin: 10px 0 0; padding-left: 12px; box-shadow: inset 2px 0 0 var(--accent); font-weight: 500; }
.k { display: block; color: var(--muted); font-size: calc(13.5px * var(--fs)); font-weight: 600; }

/* paper cards: in feedback, the summary and the list */
.pcard { margin: 0; padding: 12px 0; border-bottom: 1px solid var(--rule); max-width: var(--measure); font-size: calc(15.5px * var(--fs)); }
.pcard:last-child { border-bottom: 0; }
.pcard header, .pcard > summary { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; color: var(--ink); font-weight: 400; width: auto; }
details.pcard > summary { list-style: none; }
details.pcard > summary::-webkit-details-marker { display: none; }
details.pcard > summary::before { content: '›'; color: var(--muted); width: 0.8em; transition: transform 0.15s; }
details.pcard[open] > summary::before { transform: rotate(90deg); }
.pcite { font-family: var(--display); font-weight: 600; font-size: calc(16px * var(--fs)); letter-spacing: -0.01em; }
.psrc { color: var(--muted); font-size: calc(13.5px * var(--fs)); }
.ptopic { flex-basis: 100%; color: var(--ink-2); font-size: calc(14.5px * var(--fs)); }
details.pcard .ptopic { padding-left: 0.8em; }
.pcard p { margin: 10px 0 0; }
details.pcard > p, details.pcard > ul { padding-left: 0.8em; }
.pdet { margin: 8px 0 0; color: var(--ink-2); font-size: calc(14.5px * var(--fs)); }
.fb { margin-top: 18px; min-height: 1px; }
.fb:not(:empty) { padding-top: 6px; border-top: 1px solid var(--rule); }
.verdict { margin: 10px 0 4px; font-weight: 600; }
.verdict.ok { color: var(--right); }
.verdict.no { color: var(--wrong); }

/* recall */
.recall { display: flex; flex-wrap: wrap; gap: 12px 20px; margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--rule); }
.recall label { display: flex; flex-direction: column; gap: 4px; font-size: calc(13.5px * var(--fs)); font-weight: 600; color: var(--muted); }
.recall label:first-child { flex: 1 1 18rem; }
input.txt {
  width: 100%; height: 40px; padding: 0 12px; border: 1px solid var(--field); border-radius: var(--r-sm); background: #fff;
  font-size: calc(16px * var(--fs)); font-weight: 400; appearance: none; -webkit-appearance: none;
}
input.txt:hover { border-color: var(--field-hover); }
input.txt:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--ring); }
input.txt.ok { border-color: var(--right); background: var(--right-bg); color: var(--right); }
input.txt.bad { border-color: var(--wrong); background: var(--wrong-bg); color: var(--wrong); }
input.num.yr { width: 7rem; text-align: left; font-size: calc(16px * var(--fs)); font-weight: 400; }

/* matching */
.board { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 8px 20px; margin-top: 12px; }
.board .col { display: flex; flex-direction: column; gap: 8px; }
.mi {
  display: grid; grid-template-columns: 26px 1fr; gap: 12px; align-items: start; text-align: left; flex: 1 0 auto;
  padding: 10px 14px; background: #fff; border: 1px solid var(--field); border-radius: var(--r); line-height: 1.45;
  font-size: calc(15px * var(--fs));
}
.mi:hover:not(:disabled) { border-color: var(--field-hover); background: var(--soft); }
.mi:disabled { cursor: default; }
.mi .badge {
  display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 7px;
  background: var(--hover); color: var(--ink-2); font-size: calc(13px * var(--fs)); font-weight: 600;
}
.mi.sel { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
.mi.paired { background: var(--accent-soft); border-color: var(--accent); }
.mi.paired .badge { background: var(--accent); color: #fff; }
.mi.right { background: var(--right-bg); border-color: var(--right); color: var(--right); }
.mi.right .badge { background: var(--right); }
.mi.wrong { background: var(--wrong-bg); border-color: var(--wrong); color: var(--wrong); }
.mi.wrong .badge { background: var(--wrong); }
.mi .mt b { font-weight: 600; }
.mi .should { display: block; margin-top: 4px; color: var(--ink-2); font-size: calc(14px * var(--fs)); }
.mi .should::before { content: '→ '; }

/* list of all papers */
.lgroup { margin: 0 0 14px; padding: 6px 32px 10px; background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow); -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur); }
.lgroup h3 { font-size: calc(17px * var(--fs)); margin: 14px 0 2px; }

@media (max-width: 860px) {
  .wrap.papers { grid-template-columns: 1fr; }
  .side { position: static; margin-bottom: 14px; display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); }
  .sgroup + .sgroup { border-top: 0; }
}
@media (max-width: 700px) {
  .board { grid-template-columns: 1fr; }
  .lgroup { padding-left: 16px; padding-right: 16px; }
}
`;

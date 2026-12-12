/** Styles of the VBA trainer inside its shadow root (shared rules in lib/extra.ts): site tokens, VBA-editor layout. */
export const CSS = String.raw`
.wrap.vba { max-width: none; height: 100%; display: flex; flex-direction: column; container-type: inline-size; }
.top { flex: none; display: flex; align-items: center; flex-wrap: wrap; gap: 4px 16px; margin: 0 0 10px; box-shadow: inset 0 -1px 0 var(--rule); }
.top .tabs { margin: 0; box-shadow: none; }
.top .grow { flex: 1; }
#count { font-size: calc(14px * var(--fs)); font-variant-numeric: tabular-nums; }
.drop { display: flex; align-items: center; gap: 4px 12px; font-size: calc(14px * var(--fs)); }
.drop .sep { width: 1px; height: 18px; background: var(--rule-strong); }
.drop .linkbtn { padding: 6px 2px; }
details.dmenu { position: relative; margin: 0; }
details.dmenu > summary { list-style: none; color: var(--muted); font-weight: 500; padding: 6px 2px; width: auto; }
details.dmenu > summary::-webkit-details-marker { display: none; }
details.dmenu > summary:hover, details.dmenu[open] > summary { color: var(--accent); }
.dpop { position: absolute; right: 0; top: calc(100% + 4px); z-index: 20; min-width: 20rem; padding: 4px; background: #fff; border-radius: var(--r-lg); box-shadow: var(--shadow-lift, var(--shadow)); display: flex; flex-direction: column; }
.dpop button { text-align: left; background: none; border: 0; padding: 9px 12px; border-radius: var(--r-sm); font-size: calc(14px * var(--fs)); }
.dpop button:hover { background: var(--hover); }
main.scroll { flex: 1; min-height: 0; overflow: auto; padding: 2px 2px 24px; }
main.scroll > .card { margin: 0 auto; }
main.split { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; overflow: auto; }

code, kbd, .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
code { font-size: 0.9em; background: var(--soft); border: 1px solid var(--rule); border-radius: var(--r-sm); padding: 0 4px; overflow-wrap: anywhere; }
kbd { font-size: calc(11.5px * var(--fs)); color: var(--muted); border: 1px solid var(--rule-strong); border-bottom-width: 2px; border-radius: 3px; padding: 1px 4px; background: #fff; }
[hidden] { display: none !important; }

.bar { display: flex; align-items: center; gap: 12px; margin: 4px 0 8px; font-size: calc(14px * var(--fs)); max-width: 920px; }
.bar .grow, .tb .grow { flex: 1; }
.card { background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow); -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur); padding: 6px 28px 24px; max-width: 920px; }
.meta { display: flex; justify-content: space-between; gap: 16px; padding: 16px 0 10px; margin-bottom: 10px; border-bottom: 1px solid var(--rule); color: var(--muted); font-size: calc(14px * var(--fs)); }
.card h2 { margin: 0 0 10px; font-size: calc(21px * var(--fs)); }
.card h3 { margin: 0 0 8px; font-size: calc(16px * var(--fs)); }
.prompt { font-size: calc(16.5px * var(--fs)); line-height: 1.6; }
.prompt p, .prompt ul { max-width: var(--measure); }
.prompt table { margin: 6px 0 12px; }
.note { color: var(--muted); font-size: calc(14.5px * var(--fs)); margin: 4px 0 10px; }
.tbtns { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; margin: 6px 0 0; }
.btn.sm { min-height: 36px; min-width: 0; padding: 0 16px; font-size: calc(14px * var(--fs)); }
.box { margin-top: 10px; padding: 10px 14px; border-left: 3px solid var(--accent); background: var(--accent-soft); font-size: calc(15px * var(--fs)); max-width: var(--measure); border-radius: 0 var(--r-sm) var(--r-sm) 0; }
.solbox { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--rule); }
.solbox p { max-width: var(--measure); font-size: calc(15px * var(--fs)); }
.actions { display: flex; align-items: center; gap: 16px; margin: 18px 0 0; }
.keyhint { font-size: calc(13px * var(--fs)); }

/* code shown in a question or the solution */
.cblock { margin: 10px 0 14px; padding: 8px 0; background: #fff; border: 1px solid var(--rule); border-radius: var(--r-sm); overflow-x: auto; font: calc(13.5px * var(--fs))/1.6 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; max-width: 820px; }
.cblock .cl { display: grid; grid-template-columns: 3em max-content; width: 100%; min-width: max-content; padding: 0 14px 0 0; border: 0; background: none; text-align: left; font: inherit; color: var(--ink); white-space: pre; }
.cblock .no { color: var(--faint, var(--muted)); text-align: right; padding-right: 12px; user-select: none; }
.cblock.pick .cl { cursor: pointer; }
.cblock.pick .cl:hover { background: var(--hover); }
.cblock .cl.sel { background: var(--accent-soft); box-shadow: inset 3px 0 0 var(--accent); }
.cblock .cl.right { background: var(--right-bg); box-shadow: inset 3px 0 0 var(--right); }
.cblock .cl.wrong { background: var(--wrong-bg); box-shadow: inset 3px 0 0 var(--wrong); }
pre.file { margin: 6px 0 12px; padding: 8px 14px; background: #fff; border: 1px solid var(--rule); border-radius: var(--r-sm); max-width: 820px; overflow-x: auto; }
.kw { color: var(--accent-ink); }
.cm { color: var(--muted); font-style: italic; }
.st { color: var(--ink-2); }

/* knowledge questions */
.parts { margin-top: 8px; border-top: 1px solid var(--rule); }
.qpart { padding: 12px 0; border-bottom: 1px solid var(--rule); }
.qpart:last-child { border-bottom: 0; }
.qpart.inl { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
.plab { font-size: calc(15.5px * var(--fs)); }
.qpart.inl .plab { min-width: 9rem; color: var(--ink-2); }
input.ans.txt { width: 16rem; text-align: left; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.choice-list.row { flex-direction: row; flex-wrap: wrap; }
.choice-list.row li { min-width: 9rem; }
.choice-list code { background: none; border: 0; padding: 0; }
.corr { color: var(--wrong); font-size: calc(14px * var(--fs)); font-weight: 500; margin-top: 4px; }
.corr:empty { display: none; }
.qpart.inl .corr { margin-top: 0; }
.verdict { margin-top: 18px; font-weight: 600; }
.verdict.ok { color: var(--right); }
.verdict.no { color: var(--wrong); }
.expl { font-size: calc(15.5px * var(--fs)); max-width: var(--measure); color: var(--ink-2); }
.expl p, .expl ul { margin: 6px 0; }

/* result of a code check */
.res { margin-top: 14px; border-top: 1px solid var(--rule); max-width: 820px; }
.res.stale { opacity: 0.55; }
.res h3 { margin: 12px 0 6px; }
.res.ok h3 { color: var(--right); }
.res.no h3 { color: var(--wrong); }
.ri { display: grid; grid-template-columns: 20px minmax(0, 1fr); gap: 1px 8px; padding: 6px 0; border-top: 1px solid var(--rule); font-size: calc(14.5px * var(--fs)); }
.ri .m { font-weight: 700; }
.ri.ok .m { color: var(--right); }
.ri.no .m { color: var(--wrong); }
.ri .d { grid-column: 2; color: var(--muted); font-size: calc(13.5px * var(--fs)); overflow-wrap: anywhere; }
.rx { padding: 10px 0 0; border-top: 1px solid var(--rule); font-size: calc(14.5px * var(--fs)); }

/* the editor */
.vbe { margin-top: 0; overflow: hidden; --lh: calc(20px * var(--fs)); }
.tb { display: flex; flex-wrap: wrap; align-items: center; gap: 2px; padding: 6px 8px; border-bottom: 1px solid var(--rule); }
.tb button { display: inline-flex; align-items: center; gap: 6px; min-height: 34px; padding: 0 10px; border: 1px solid transparent; border-radius: var(--r-sm); background: transparent; font-size: calc(14px * var(--fs)); white-space: nowrap; }
.tb button:hover:not(:disabled) { background: var(--hover); }
.tb button:disabled { opacity: 0.4; cursor: default; }
.tb svg { width: 15px; height: 15px; flex: none; }
.tb #bRun svg { color: var(--accent); }
.ic-bp { fill: var(--wrong); }
.ic-a { fill: var(--accent); }
.ic-x { fill: var(--wrong); }
.ic-w { fill: #e0a800; }
.tb .sep { width: 1px; height: 22px; background: var(--rule-strong); margin: 0 6px; }
.tb .chk { background: var(--accent); color: #fff; font-weight: 600; padding: 0 14px; }
.tb .chk:hover:not(:disabled) { background: var(--accent-hover); }
.msel { display: inline-flex; align-items: center; gap: 6px; font-size: calc(13.5px * var(--fs)); color: var(--muted); }
.msel select { min-height: 30px; max-width: 14rem; padding: 0 6px; border: 1px solid var(--field); border-radius: var(--r-sm); background: #fff; font: inherit; color: var(--ink); }
#mode { font-size: calc(13px * var(--fs)); color: var(--accent-ink); font-weight: 600; margin-right: 8px; }

.vgrid { display: grid; grid-template-columns: minmax(0, 1fr); }
.pane { display: flex; flex-direction: column; min-height: 0; min-width: 0; border-bottom: 1px solid var(--rule); background: rgba(255, 255, 255, 0.6); }
.codewin { height: 440px; }
.xl { height: 360px; }
.imm, .loc { height: 190px; }
/* Wide: the task on the left, the editor fills the rest of the window. */
@container (min-width: 1000px) {
  main.split { grid-template-columns: minmax(300px, 27%) minmax(0, 1fr); overflow: hidden; }
  .side { min-height: 0; overflow: auto; max-width: none; padding: 4px 22px 22px; }
  .side .meta { flex-direction: column; gap: 2px; padding-top: 14px; }
  .side .cblock, .side .res { max-width: none; }
  .vbe { margin-top: 0; min-height: 0; display: flex; flex-direction: column; }
  .vgrid { flex: 1; min-height: 0; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) clamp(140px, 26%, 220px); }
  .codewin, .xl, .imm, .loc { height: auto; }
  .codewin, .imm { border-right: 1px solid var(--rule); }
}
.cap { display: flex; align-items: center; gap: 8px; padding: 0 10px; min-height: 30px; border-bottom: 1px solid var(--rule); font-size: calc(13px * var(--fs)); font-weight: 600; color: var(--ink-2); white-space: nowrap; overflow: hidden; background: var(--soft); }
.capn { font-weight: 400; color: var(--muted); }
.cap .mini { margin-left: auto; border: 1px solid var(--rule-strong); background: #fff; border-radius: var(--r-sm); font-weight: 400; font-size: calc(12px * var(--fs)); padding: 1px 8px; min-height: 22px; }
#xinfo { overflow: hidden; text-overflow: ellipsis; }

.editor { flex: 1; display: flex; min-height: 0; background: #fff; }
.gutter { width: 46px; flex: none; background: var(--soft); border-right: 1px solid var(--rule); overflow: hidden; cursor: pointer; user-select: none; }
#gutIn { padding-top: 6px; }
.gl { height: var(--lh); font: calc(11px * var(--fs))/var(--lh) ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: var(--muted); text-align: right; padding-right: 8px; position: relative; }
.gl:hover { color: var(--ink); }
.gl.bp::before { content: ""; position: absolute; left: 5px; top: 50%; width: 11px; height: 11px; margin-top: -5.5px; border-radius: 50%; background: var(--wrong); }
.gl.ex::after { content: ""; position: absolute; left: 4px; top: 50%; margin-top: -6px; border: 6px solid transparent; border-left: 9px solid var(--accent); }
.edwrap { position: relative; flex: 1; min-width: 0; overflow: hidden; }
#hl, #code { font: calc(13.5px * var(--fs))/var(--lh) ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; padding: 6px 10px 6px 8px; margin: 0; tab-size: 4; white-space: pre; letter-spacing: 0; word-spacing: 0; font-variant-ligatures: none; }
#hl { position: absolute; top: 0; left: 0; min-width: 100%; pointer-events: none; color: var(--ink); }
#hl .ln { display: block; height: var(--lh); }
.ln.bp { background: var(--wrong-bg); box-shadow: inset 3px 0 0 var(--wrong); }
.ln.ex { background: var(--accent-soft); box-shadow: inset 3px 0 0 var(--accent); }
.ln.rt { background: var(--wrong-bg); box-shadow: inset 3px 0 0 var(--wrong); }
.ln.er, .ln.er .kw, .ln.er .cm, .ln.er .st { color: var(--wrong); }
#code { position: absolute; inset: 0; width: 100%; height: 100%; resize: none; border: 0; outline: 0; background: transparent; color: transparent; caret-color: var(--ink); overflow: auto; -webkit-text-fill-color: transparent; }
#code::selection { background: rgba(var(--accent-rgb), 0.25); }

.seg { display: flex; margin-left: auto; border: 1px solid var(--rule-strong); border-radius: var(--r-sm); overflow: hidden; flex: none; }
.seg button { border: 0; background: #fff; padding: 2px 9px; min-height: 22px; font-size: calc(12px * var(--fs)); font-weight: 400; }
.seg button[aria-pressed=true] { background: var(--accent); color: #fff; font-weight: 600; }
.xbody { flex: 1; overflow: auto; background: #fff; min-height: 0; }
table.grid { border-collapse: collapse; margin: 0; font-size: calc(13px * var(--fs)); line-height: 1.25; color: var(--ink); }
.grid th { position: sticky; top: 0; background: var(--soft); color: var(--muted); font-weight: 400; border: 1px solid var(--rule); padding: 3px 6px; z-index: 1; min-width: 64px; text-align: center; }
.grid th:first-child, .grid td:first-child { padding-left: 6px; }
.grid tbody th { left: 0; min-width: 38px; }
.grid thead th.corner { left: 0; z-index: 3; min-width: 38px; }
.grid td { border: 1px solid var(--rule); padding: 2px 6px; height: 23px; min-width: 64px; white-space: nowrap; max-width: 240px; overflow: hidden; text-overflow: ellipsis; vertical-align: middle; }
.grid td.n { text-align: right; }
.grid td.chg { background: var(--accent-soft); }
.grid td.last { outline: 2px solid var(--accent); outline-offset: -2px; }
.grid td.bad { background: var(--wrong-bg); outline: 2px solid var(--wrong); outline-offset: -2px; }
.stabs { display: flex; gap: 2px; padding: 0 6px; border-top: 1px solid var(--rule); overflow-x: auto; flex: none; background: var(--soft); }
.stabs button { border: 0; background: none; padding: 5px 12px; min-height: 32px; color: var(--muted); white-space: nowrap; font-size: calc(13.5px * var(--fs)); }
.stabs button[aria-selected=true] { background: #fff; color: var(--ink); font-weight: 600; box-shadow: inset 0 -2px 0 var(--accent); }
.stabs .ftab { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.file { font: calc(13px * var(--fs))/1.6 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; padding: 0 0 8px; }
.fnote { font-family: var(--sans); color: var(--muted); padding: 8px 10px; border-bottom: 1px solid var(--rule); margin-bottom: 4px; white-space: normal; }
.fl { display: grid; grid-template-columns: 40px 18px max-content; white-space: pre; }
.fl .no { color: var(--muted); text-align: right; padding-right: 6px; }
.fl .pt { color: var(--accent); }
.fl.read { color: var(--muted); }
.fl.next { background: var(--accent-soft); }

#immOut { flex: 1; overflow: auto; margin: 0; padding: 4px 10px; font: calc(13px * var(--fs))/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; white-space: pre; min-height: 0; background: #fff; }
#immIn { flex: none; border: 0; border-top: 1px solid var(--rule); padding: 6px 10px; font: calc(13.5px * var(--fs)) ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; min-height: 32px; background: var(--soft); outline: 0; }
#immIn:focus { background: #fff; box-shadow: inset 0 0 0 2px var(--ring); }
#locOut { flex: 1; overflow: auto; min-height: 0; background: #fff; }
.lrow { display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.3fr) minmax(0, 1fr); gap: 8px; padding: 2px 10px; font: calc(13px * var(--fs))/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; border-bottom: 1px solid var(--rule); }
.lrow span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lhead { font-family: var(--sans); color: var(--muted); background: var(--soft); position: sticky; top: 0; z-index: 1; }
.lproc { padding: 3px 10px; font-size: calc(12.5px * var(--fs)); color: var(--accent-ink); background: var(--accent-soft); }
.lnote { padding: 8px 10px; color: var(--muted); font-size: calc(13.5px * var(--fs)); }
details.arr { margin: 0; }
details.arr > summary { list-style: none; cursor: pointer; width: auto; color: inherit; font-weight: 400; font-size: inherit; }
details.arr > summary::-webkit-details-marker { display: none; }
details.arr > summary .ln1::before { content: "⊞ "; color: var(--muted); }
details.arr[open] > summary .ln1::before { content: "⊟ "; }
.lrow.sub { padding-left: 26px; color: var(--ink-2); }
.status { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 12px; padding: 5px 10px; font-size: calc(13px * var(--fs)); color: var(--ink-2); min-height: 28px; }
#stMsg { overflow: hidden; text-overflow: ellipsis; }
#stMsg.err { color: var(--wrong); }
#pos { white-space: nowrap; color: var(--muted); margin-left: auto; }

/* message boxes */
.dlgb { position: fixed; inset: 0; background: rgba(20, 28, 40, 0.28); display: grid; place-items: center; z-index: 50; padding: 16px; }
.dlg { background: #fff; border-radius: var(--r-lg); box-shadow: var(--shadow-lift, var(--shadow)); width: min(470px, 100%); font-size: calc(14.5px * var(--fs)); overflow: hidden; }
.dlg-t { padding: 8px 14px; font-size: calc(13px * var(--fs)); border-bottom: 1px solid var(--rule); color: var(--muted); }
.dlg-b { display: flex; gap: 14px; align-items: flex-start; padding: 18px 18px 10px; }
#dlgIco svg { width: 32px; height: 32px; }
#dlgMsg { white-space: pre-wrap; overflow-wrap: anywhere; }
#dlgX { padding: 0 18px 12px; color: var(--ink-2); font-size: calc(14px * var(--fs)); }
#dlgIn { display: block; margin: 0 18px 12px; width: calc(100% - 36px); min-height: 38px; padding: 6px 10px; border: 1px solid var(--field); border-radius: var(--r-sm); }
#dlgIn:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--ring); }
#dlgList { margin: 0 18px 12px; border: 1px solid var(--rule); border-radius: var(--r-sm); max-height: 180px; overflow: auto; }
.opt { display: flex; gap: 8px; align-items: center; padding: 8px 10px; font: calc(13.5px * var(--fs)) ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; cursor: pointer; }
.opt:hover { background: var(--hover); }
.opt input { accent-color: var(--accent); }
.dlg-f { display: flex; justify-content: flex-end; gap: 8px; padding: 10px 14px; background: var(--soft); border-top: 1px solid var(--rule); }
.dlg-f button { min-width: 92px; min-height: 34px; border: 1px solid var(--field); border-radius: var(--r-sm); background: #fff; }
.dlg-f button.pri { border-color: var(--accent); background: var(--accent); color: #fff; font-weight: 600; }

/* topic choice */
.card.topics { padding-top: 18px; }
.topics .chap { border-bottom: 1px solid var(--rule); padding: 10px 0; }
.topics .ch { display: flex; gap: 10px; align-items: center; font-weight: 600; cursor: pointer; }
.topics .tys { padding-left: 28px; font-size: calc(14.5px * var(--fs)); }
.topics .tys label { display: grid; grid-template-columns: 16px minmax(0, 1fr) 7rem 5rem; gap: 10px; align-items: center; padding: 3px 0; cursor: pointer; }
/* A scroll that reaches its edge must not hand the gesture on: on an iPad that would swipe the page back. */
main.scroll, main.split, .side, .xbody, #code, #immOut, #locOut, .cblock, pre.file, .stabs, #dlgList { overscroll-behavior: contain; }
.topics .starts .tys label { grid-template-columns: 16px 9rem minmax(0, 1fr); }
.topics .starts .ch { cursor: default; }
.topics .kind, .topics .st { color: var(--muted); font-size: calc(13px * var(--fs)); }
.topics .st { text-align: right; font-variant-numeric: tabular-nums; }
.topics input[type=checkbox] { width: 16px; height: 16px; accent-color: var(--accent); margin: 0; }
`;

/** A subject's extra: a self-contained study app (ported from a standalone HTML file) shown on /s/<slug>/extra/<key>. */
export type ExtraApp = {
  /** Renders the app into a shadow root and returns the clean-up. */
  mount: (root: ShadowRoot) => () => void;
};

export type ExtraSpec = {
  /** Path segment: /s/<slug>/extra/<key>. */
  key: string;
  /** Sidebar label. */
  label: string;
  /** Page heading. */
  title: string;
  /** One line under the heading. */
  lede: string;
  icon: string;
  /** Opens as a full-screen lightbox over the site (the app fills the window height) instead of inside the page. */
  fullscreen?: boolean;
  /** Loaded on demand, so the app's content stays out of the other pages. */
  load: () => Promise<ExtraApp>;
};

/**
 * Shared styles of the extras inside their shadow root. The site's custom properties (fonts, accent, text size,
 * glass) inherit into it, the site's class rules do not, so the extras restate the few they need here.
 */
export const EXTRA_CSS = String.raw`
:host { display: block; }
* { box-sizing: border-box; }
.wrap {
  max-width: 920px; color: var(--ink); font-family: var(--sans); font-size: calc(16.5px * var(--fs));
  line-height: 1.6; font-variant-numeric: lining-nums;
}
h2, h3, h4 { font-family: var(--display); font-weight: 600; line-height: 1.25; letter-spacing: -0.02em; color: var(--ink); }
p { margin: 0 0 12px; }
ul, ol { margin: 6px 0 12px; padding-left: 22px; }
li { margin: 3px 0; }
a { color: var(--accent); text-underline-offset: 3px; }
button, input { font: inherit; color: inherit; }
button { cursor: pointer; touch-action: manipulation; }
a:focus-visible, button:focus-visible, summary:focus-visible, li:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
sub, sup { line-height: 0; }
b { font-weight: 600; }
.muted { color: var(--muted); }

/* tabs, as on the settings page */
.tabs { display: flex; flex-wrap: wrap; gap: 4px 22px; margin: -4px 0 8px; box-shadow: inset 0 -1px 0 var(--rule); }
.tabs button { background: none; border: 0; padding: 8px 0 10px; color: var(--muted); font-weight: 500; font-size: calc(14.5px * var(--fs)); }
.tabs button:hover { color: var(--ink); }
.tabs button.on { color: var(--ink); font-weight: 600; box-shadow: inset 0 -2px 0 var(--accent); }

/* buttons */
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  min-height: 46px; min-width: 9rem; padding: 0 26px; border: 0; color: #fff;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.28), rgba(255, 255, 255, 0) 52%), var(--accent);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), inset 0 -1px 0 rgba(0, 0, 0, 0.18), 0 1px 2px rgba(var(--accent-rgb), 0.35);
  border-radius: var(--r); font-size: calc(15px * var(--fs)); font-weight: 600; letter-spacing: -0.005em;
}
.btn:hover { background: linear-gradient(180deg, rgba(255, 255, 255, 0.32), rgba(255, 255, 255, 0) 52%), var(--accent-hover); }
.btn.ghost { background: var(--glass-fill); color: var(--ink); box-shadow: var(--glass-rim); }
.btn.ghost:hover { background: var(--glass-dense); }
.skip, .linkbtn, .back {
  background: none; border: 0; padding: 8px 4px; color: var(--muted); text-decoration: none;
  font-size: calc(14.5px * var(--fs)); font-weight: 500; border-radius: 6px;
}
.skip:hover, .linkbtn:hover, .back:hover { color: var(--accent); }

/* surfaces: glass with a hairline edge; rows inside are separated by rules */
.surface {
  background: var(--glass-fill); border-radius: var(--r-lg); box-shadow: var(--shadow);
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
}

/* fractions written as stacked spans */
.frac { display: inline-flex; flex-direction: column; vertical-align: middle; text-align: center; margin: 0 0.15em; font-size: 0.9em; line-height: 1.3; }
.frac > span { padding: 0 0.25em; }
.frac > span:first-child { border-bottom: 1px solid currentColor; }

/* tables */
table { border-collapse: collapse; font-variant-numeric: tabular-nums lining-nums; font-size: calc(15px * var(--fs)); margin: 8px 0 16px; }
th, td { padding: 7px 14px; border-bottom: 1px solid var(--rule); text-align: left; vertical-align: top; font-weight: 400; }
th { font-weight: 600; color: var(--ink-2); }
tr:first-child th, thead th { border-bottom-color: var(--rule-strong); }
th:first-child, td:first-child { padding-left: 0; }

/* number entry, as in the practice runner */
input.ans, input.num {
  width: 9.4rem; height: 40px; padding: 0 12px; text-align: right;
  border: 1px solid var(--field); border-radius: var(--r-sm); background: #fff;
  font-variant-numeric: tabular-nums lining-nums; appearance: none; -webkit-appearance: none;
}
input.ans:hover, input.num:hover { border-color: var(--field-hover); }
input.ans:focus, input.num:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--ring); }
input.ans.ok, input.num.ok { border-color: var(--right); box-shadow: 0 0 0 3px rgba(27, 122, 69, 0.14); background: var(--right-bg); color: var(--right); }
input.ans.bad, input.num.bad { border-color: var(--wrong); box-shadow: 0 0 0 3px rgba(192, 38, 45, 0.12); background: var(--wrong-bg); color: var(--wrong); }
.unit { color: var(--muted); font-size: calc(14.5px * var(--fs)); }

/* choices, as in the practice runner */
.choice-list { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.choice-list li {
  display: grid; grid-template-columns: 26px 1fr; column-gap: 14px; align-items: start; margin: 0;
  background: #fff; border: 1px solid var(--field); border-radius: var(--r); padding: 10px 16px; line-height: 26px; cursor: pointer;
}
.choice-list li:hover { border-color: var(--field-hover); background: var(--soft); }
.choice-list .letter {
  display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 7px;
  background: var(--hover); color: var(--ink-2); font-size: calc(13px * var(--fs)); font-weight: 600; font-style: normal;
}
.choice-list li.sel { border-color: var(--accent); background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent); }
.choice-list li.sel .letter { background: var(--accent); color: #fff; }
.choice-list li.right { color: var(--right); border-color: var(--right); background: var(--right-bg); box-shadow: inset 0 0 0 1px var(--right); }
.choice-list li.right .letter { background: var(--right); color: #fff; }
.choice-list li.wrong { color: var(--wrong); border-color: var(--wrong); background: var(--wrong-bg); box-shadow: none; }
.choice-list li.wrong .letter { background: var(--wrong); color: #fff; }

details { margin: 8px 0; }
summary { cursor: pointer; color: var(--accent); font-weight: 600; font-size: calc(14.5px * var(--fs)); width: max-content; }
.tscroll { overflow-x: auto; }
`;

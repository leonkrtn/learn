/** Styles of the Financial Derivatives exam prep inside its shadow root (shared rules in lib/extra.ts and lib/extra-cases.ts). */
export const CSS = String.raw`
.prep h3 { font-size: calc(19px * var(--fs)); margin: 18px 0 8px; }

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
@media (max-width: 700px) { .intro-card, .result { padding: 4px 16px 16px; } }
`;

'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { calcView } from '@/lib/calc';
import { fmtSolution } from '@/lib/engine/grade';
import { localizeText } from '@/lib/numfmt';
import type { Question } from '@/lib/engine/types';
import { explainerKey, resolveExplainer, withOverrides, type Explainer } from '@/lib/explain';
import { formulasOf, stepLabel } from '@/lib/sheetEntry';
import { allTypes, type SubjectModule } from '@/lib/subject';
import Icon from './Icons';
import ReportMistake from './ReportMistake';
import Rich from './Rich';
import { useSubject } from './SubjectContext';

// Loaded on demand: the entry editors bring MathLive along.
const SheetComposer = dynamic(() => import('./SheetComposer'), { ssr: false, loading: () => <section className="sheetcomposer" aria-label="Loading"><span className="skel w40" /><span className="skel w80" /></section> });
const FormulaToSheet = dynamic(() => import('./FormulaToSheet'), { ssr: false });

const LET = 'abcdefghij';
const R = ({ src, className }: { src: string; className?: string }) => <Rich text={src} className={className} localize source={src} />;
/** A calculation step; fractions in display size so the numbers stay readable. */
const Step = ({ md }: { md: string }) => <Rich text={md.replace(/\\frac(?=\{)/g, '\\dfrac')} localize source={md} />;

/** A formula clicked in the lightbox: its TeX, a title suggested by the step it sits in, and where the click was. */
type Picked = { tex: string; label: string; x: number; y: number };
const Html = ({ html, className }: { html: string; className?: string }) => <span className={className} dangerouslySetInnerHTML={{ __html: localizeText(html) }} />;

/** Modal lightbox with a title and a close button; closes on Escape, the button or a click on the backdrop.
 *  `onEscape` may claim the Escape key (return true), e.g. to close an open editor first. A click on a formula in the
 *  body calls `onPick` (null for a click anywhere else); `overlay` floats above the body. */
function Lightbox({ kicker, title, onClose, actions, onEscape, onPick, overlay, children }: {
  kicker: string; title: ReactNode; onClose: () => void; actions?: ReactNode; onEscape?: () => boolean;
  onPick?: (p: Picked | null) => void; overlay?: ReactNode; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    // The page behind stays put while the lightbox scrolls.
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);
  const pick = (ev: MouseEvent) => {
    if (!onPick) return;
    const k = (ev.target as Element).closest('.katex'), host = k?.closest<HTMLElement>('[data-src]');
    const d = ref.current;
    if (!k || !host || !d) { onPick(null); return; }
    const f = formulasOf(host.dataset.src || '')[Array.from(host.querySelectorAll('.katex')).indexOf(k)];
    if (!f) { onPick(null); return; }
    // The dialog is the containing block of the popover; keep it inside the dialog.
    // Just below the formula (above it near the bottom edge), never over the formula itself.
    const r = d.getBoundingClientRect(), fr = k.getBoundingClientRect(), x = Math.min(Math.max(ev.clientX - r.left - 40, 12), r.width - 332);
    const below = fr.bottom - r.top + 8, y = below > r.height - 120 ? fr.top - r.top - 108 : below;
    onPick({ tex: f.tex, label: stepLabel(host.dataset.src || ''), x, y });
  };
  return (
    <dialog ref={ref} className="explain" aria-labelledby="explain-title" onClose={onClose}
      onCancel={ev => { if (onEscape?.()) ev.preventDefault(); }}
      onClick={ev => { if (ev.target === ref.current) ref.current?.close(); }}>
      <div className="explainin">
        <header className="explainhead">
          <div>
            <p className="explainunit">{kicker}</p>
            <h2 id="explain-title">{title}</h2>
          </div>
          <div className="explainacts">
            {actions}
            <button type="button" className="explainclose" aria-label="Close" onClick={() => ref.current?.close()}><Icon name="close" size={22} /></button>
          </div>
        </header>
        <div className={'explainbody' + (onPick ? ' pickable' : '')} onClick={pick} onScroll={() => onPick?.(null)}>{children}</div>
      </div>
      {overlay}
    </dialog>
  );
}

function useTypeInfo(mod: SubjectModule, typeKey: string) {
  const { overrides } = useSubject();
  return useMemo(() => {
    const type = allTypes(mod).find(t => t.key === typeKey);
    const ps = mod.problemSets?.find(p => p.types.some(t => t.key === typeKey));
    const theory = mod.theory.find(p => p.types.includes(typeKey)) || (!ps && type ? mod.theory.find(p => p.topic === type.topic) : undefined);
    const unit = ps ? `${ps.label ?? 'Problem set ' + ps.id}: ${ps.title}` : mod.topics.find(t => t.id === type?.topic)?.name || '';
    // The explanation from code with the moderators' active corrections in place; `owner` is the type it belongs to.
    const owner = explainerKey(mod.explain, typeKey);
    return { type, theory, unit, owner, e: withOverrides(resolveExplainer(mod.explain, typeKey), owner, overrides) };
  }, [mod, typeKey, overrides]);
}

/** The general method of the question type, kept short next to the calculation. */
function Method({ e, mod, theory }: { e: Explainer; mod: SubjectModule; theory?: { slug: string; title: string } }) {
  return (
    <>
      <section><h3>The idea</h3><R src={e.idea} /></section>
      <section className="pitfall"><h3>Common mistakes</h3><R src={e.pitfalls} /></section>
      <details className="explainmethod">
        <summary>General method and a worked example</summary>
        <R src={e.steps} className="steps" />
        <h4>Example</h4>
        <R src={e.example} className="exproblem" />
        <R src={e.solution} className="steps" />
        <R src={e.answer} className="exanswer" />
      </details>
      {theory && <p className="explainmore">The full lecture explanation: <Link href={`/s/${mod.slug}/theory/${theory.slug}`}>{theory.title}</Link></p>}
    </>
  );
}

type SheetState = 'closed' | 'open' | 'saved';

/** Header button of the lightbox that opens the cheatsheet composer, and after saving a link to the cheatsheet. */
function SheetButton({ state, setState }: { state: SheetState; setState: (s: SheetState) => void }) {
  return (
    <button type="button" className={'act' + (state === 'open' ? ' on' : '')} aria-expanded={state === 'open'} onClick={() => setState(state === 'open' ? 'closed' : 'open')}>
      <Icon name="sheet" size={16} />{state === 'saved' ? 'Add again' : 'Add to cheatsheet'}
    </button>
  );
}

/** Confirmation after saving, with a link to the cheatsheet page. */
const SheetSaved = ({ mod }: { mod: SubjectModule }) => (
  <p className="sheetsaved">Added to your cheatsheet. <Link href={`/s/${mod.slug}/cheatsheet`}>Open the cheatsheet</Link></p>
);

/** The correct answer of a part as text. */
function answerOf(q: Question, k: number): string {
  const p = q.parts[k];
  if (p.type === 'num') return fmtSolution(p);
  return localizeText(p.options[p.correct]);
}

/**
 * Lightbox for one part of a checked question: the calculation with the question's own numbers up to this part's
 * answer, earlier parts collapsed, and the type's method alongside. Without a calculation it shows the stored
 * solution and the type's explanation.
 */
export function PartDialog({ mod, q, part, onClose }: { mod: SubjectModule; q: Question; part: number; onClose: () => void }) {
  const typeKey = mod.typeKeyOf(q.fam);
  const info = useTypeInfo(mod, typeKey);
  const { type, unit, owner, e } = info;
  const { role, lite } = useSubject();
  // The phone and offline app have no other pages to link to and no cheatsheet or moderation.
  const theory = lite ? undefined : info.theory;
  const view = useMemo(() => calcView(q, part), [q, part]);
  const p = q.parts[part];
  const single = q.parts.length === 1 && p.type === 'mc';
  const kicker = [type?.name, unit].filter(Boolean).join(' · ');
  const title = single || p.type === 'mc' ? (type?.name || 'Explanation') : <><span className="partlbl">{LET[part]})</span> <Html html={p.prompt} /></>;
  const [sheet, setSheet] = useState<SheetState>('closed');
  const topic = type && mod.topics.some(t => t.id === type.topic) ? type.topic : null;
  const steps = useMemo(() => view ? [...view.earlier.flatMap(g => g.steps), ...view.own] : null, [view]);
  const canSheet = !!e || !!steps?.length;
  const [picked, setPicked] = useState<Picked | null>(null);
  const [adding, setAdding] = useState<Picked | null>(null);
  const [report, setReport] = useState(false);
  const actions = lite ? null : <>
    {owner && role !== 'user' && (
      <Link className="act" href={`/s/${mod.slug}/explain/${encodeURIComponent(owner)}`} target="_blank" title="Correct this explanation (opens in a new tab)">
        <Icon name="edit" size={16} />Edit
      </Link>
    )}
    {owner && (
      <button type="button" className={'act' + (report ? ' on' : '')} aria-expanded={report} title="Report a mistake in this explanation"
        onClick={() => { setPicked(null); setReport(r => !r); }}>
        <Icon name="flag" size={16} />Report
      </button>
    )}
    {canSheet && <SheetButton state={sheet} setState={setSheet} />}
  </>;
  const onEscape = () => {
    if (report) { setReport(false); return true; }
    if (picked) { setPicked(null); return true; }
    if (sheet !== 'open') return false;
    setSheet('closed'); return true;
  };
  const overlay = <>
    {report && owner && <ReportMistake slug={mod.slug} typeKey={owner} q={q} hasCalc={!!view} onClose={() => setReport(false)} />}
    {picked && (
      <div className="pickpop" role="dialog" aria-label="Add formula to the cheatsheet" style={{ left: picked.x, top: picked.y }}>
        <p>Add this formula to your cheatsheet?</p>
        <div className="composerbar">
          <span className="spacer" />
          <button type="button" className="linkbtn" onClick={() => setPicked(null)}>No</button>
          <button type="button" className="btn small" autoFocus onClick={() => { setAdding(picked); setPicked(null); }}>Yes, add</button>
        </div>
      </div>
    )}
    {adding && <FormulaToSheet mod={mod} tex={adding.tex} title={adding.label || type?.name || ''} topic={topic}
      onClose={() => setAdding(null)} onSaved={() => setSheet('saved')} />}
  </>;
  // A formula click closes the report form; a click elsewhere or scrolling leaves it open.
  const onPick = (p: Picked | null) => { if (p) setReport(false); setPicked(p); };
  const box = { actions, onEscape, onPick: lite ? undefined : onPick, overlay };
  const hint = lite ? null : <p className="note picknote">Click any formula to put it on your cheatsheet with your own comment.</p>;
  const sheetRow = sheet === 'open'
    ? <SheetComposer mod={mod} title={type?.name || 'Explanation'} topic={topic} e={e} steps={steps} onSaved={() => setSheet('saved')} onCancel={() => setSheet('closed')} />
    : sheet === 'saved' ? <SheetSaved mod={mod} /> : null;

  if (!view) {
    // Concept questions and stored questions without a calculation: the reasoning plus the type's explanation.
    return (
      <Lightbox kicker={unit || 'Explanation'} title={title} onClose={onClose} {...box}>
        {sheetRow}
        <div className="explaincol">
          {q.solution && <section><h3>Why</h3><div className="qtext" dangerouslySetInnerHTML={{ __html: localizeText(q.solution) }} /></section>}
          {e && <>
            <section><h3>What the question asks</h3><R src={e.task} /></section>
            <section><h3>The idea</h3><R src={e.idea} /></section>
            <section className="pitfall"><h3>Common mistakes</h3><R src={e.pitfalls} /></section>
            {hint}
          </>}
        </div>
        <div className="explaincol worked">
          {e ? <>
            <section><h3>Worked example</h3><R src={e.example} className="exproblem" /></section>
            <section><h3>Solution</h3><R src={e.solution} className="steps" /></section>
            <section className="exanswer"><h3>Answer</h3><R src={e.answer} /></section>
            {theory && <p className="explainmore">The full lecture explanation: <Link href={`/s/${mod.slug}/theory/${theory.slug}`}>{theory.title}</Link></p>}
          </> : <p className="note">No explanation for this question type yet.</p>}
        </div>
      </Lightbox>
    );
  }

  return (
    <Lightbox kicker={kicker} title={title} onClose={onClose} {...box}>
      {sheetRow}
      <div className="explaincol calccol">
        {view.earlier.length > 0 && (
          <section>
            <h3>Earlier parts this builds on</h3>
            {view.earlier.map(g => (
              <details className="calcgroup" key={g.part}>
                <summary>
                  <span className="partlbl">{LET[g.part]})</span> <Html html={q.parts[g.part].type === 'mc' ? '' : (q.parts[g.part] as { prompt: string }).prompt} />
                  <span className="calcres">{answerOf(q, g.part)}</span>
                </summary>
                <ol className="calcsteps">{g.steps.map((s, i) => <li key={i} className={s.key ? 'res' : ''}><Step md={s.md} /></li>)}</ol>
              </details>
            ))}
          </section>
        )}
        <section>
          <h3>{view.earlier.length ? 'This part' : 'The calculation'}</h3>
          <ol className="calcsteps">
            {view.own.map((s, i) => <li key={i} className={i === view.own.length - 1 ? 'res final' : s.key ? 'res' : ''}><Step md={s.md} /></li>)}
          </ol>
        </section>
        <section className="exanswer"><h3>Answer</h3><p>{answerOf(q, part)}</p></section>
        {hint}
      </div>
      <div className="explaincol worked">
        {e ? <Method e={e} mod={mod} theory={theory} /> : null}
      </div>
    </Lightbox>
  );
}

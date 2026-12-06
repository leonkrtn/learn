'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { gradeQuestion } from '@/lib/engine/grade';
import type { Answers, Graded, Question } from '@/lib/engine/types';
import { explainerKey, resolveExplainer, withOverrides } from '@/lib/explain';
import { guideEntries } from '@/lib/subject';
import QuestionView from './QuestionView';
import Rich from './Rich';
import { useSubject } from './SubjectContext';

const R = ({ src, className }: { src: string; className?: string }) => <Rich text={src} className={className} localize source={src} />;
const href = (slug: string, key: string) => `/s/${slug}/guide/${encodeURIComponent(key)}`;

/** The study guide's index: every question type, grouped by lecture and problem set, with your record on it. */
export function GuideIndex() {
  const { mod, stats } = useSubject();
  const groups = useMemo(() => {
    const out: { title: string; items: { key: string; name: string; n: number }[] }[] = [];
    guideEntries(mod).forEach((e, i) => {
      let g = out[out.length - 1];
      if (!g || g.title !== e.group) out.push(g = { title: e.group, items: [] });
      g.items.push({ key: e.type.key, name: e.type.name, n: i + 1 });
    });
    return out;
  }, [mod]);
  return (
    <div className="page">
      <div className="pagehead"><h1>Study guide</h1></div>
      <p className="lede">Every question type on its own page: what it asks, the idea, the method step by step, as many questions of only this type as you like with new numbers, and the usual mistakes.</p>
      {groups.map(g => (
        <section key={g.title} className="guidegroup">
          <h2>{g.title}</h2>
          <div className="theorylist guidelist">
            {g.items.map(t => {
              const st = stats[t.key];
              return (
                <Link key={t.key} href={href(mod.slug, t.key)}>
                  <span className="lec">{t.n}</span>
                  <span className="t">{t.name}</span>
                  <span className="d">{st?.answers ? `${st.answers} answered · ${Math.round(100 * st.correct / st.answers)}%` : 'Not practised yet'}</span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/** One question type: its explanation around a practice box that draws questions of only this type. */
export function GuideType({ typeKey }: { typeKey: string }) {
  const { mod, bank, record, overrides, stats } = useSubject();
  const list = useMemo(() => guideEntries(mod), [mod]);
  const i = list.findIndex(x => x.type.key === typeKey);
  const entry = list[i];
  const type = entry?.type;
  const prev = list[i - 1], next = list[i + 1];
  const e = useMemo(() => withOverrides(resolveExplainer(mod.explain, typeKey), explainerKey(mod.explain, typeKey), overrides), [mod, typeKey, overrides]);
  const theory = mod.theory.find(p => p.types.includes(typeKey)) || mod.theory.find(p => p.topic === type?.topic);

  const [q, setQ] = useState<Question | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [graded, setGraded] = useState<Graded | null>(null);
  const [tally, setTally] = useState({ a: 0, c: 0, n: 0 });

  // Questions are drawn on the client, so server and client markup agree.
  const draw = useCallback(() => {
    if (!type) return;
    setQ(type.gen({ bank }));
    setAnswers({});
    setGraded(null);
    setTally(t => ({ ...t, n: t.n + 1 }));
  }, [type, bank]);
  useEffect(() => { setTally({ a: 0, c: 0, n: 0 }); draw(); }, [draw]);

  const check = useCallback(() => {
    if (!q || !type || graded) return;
    const g = gradeQuestion(q, answers, mod.tolerance);
    setGraded(g);
    setTally(t => ({ ...t, a: t.a + g.a, c: t.c + g.c }));
    record(type.key, type.topic, 'guide', g.a, g.c, { fam: q.fam, answers });
  }, [q, type, graded, answers, mod.tolerance, record]);

  // Enter checks, and after checking draws the next question (as in practice).
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== 'Enter' || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const t = ev.target as HTMLElement | null;
      const lockedAnswer = !!graded && !!t && (
        (t.tagName === 'INPUT' && (t as HTMLInputElement).readOnly && t.classList.contains('numin'))
        || (t.tagName === 'BUTTON' && !!t.closest('.qpanel .mc, .qpanel .seg, .qpanel .selin')));
      if (t && !lockedAnswer && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.tagName === 'MATH-FIELD' || t.isContentEditable)) return;
      if (t?.closest?.('.drawer') || document.querySelector('dialog[open]')) return;
      if (t && t.tagName === 'BUTTON' && !t.dataset.primary && !lockedAnswer) return;
      ev.preventDefault();
      if (graded) draw(); else check();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [graded, draw, check]);

  if (!type) return null;
  const st = stats[type.key];

  return (
    <div className="page guide">
      <div className="pagehead">
        <h1>{type.name}</h1>
        <span className="aside"><Link href={`/s/${mod.slug}/guide`}>Study guide</Link> · {i + 1} of {list.length}</span>
      </div>
      <p className="lede">{entry.group}{st?.answers ? ` · answered ${st.answers} times, ${Math.round(100 * st.correct / st.answers)}% correct` : ''}</p>

      {e && (
        <article className="panel explaincol guidedoc">
          <section><h3>What the question asks</h3><R src={e.task} /></section>
          <section><h3>The idea</h3><R src={e.idea} /></section>
          <section><h3>Step by step</h3><R src={e.steps} className="steps" /></section>
        </article>
      )}

      <h2 className="guidehead">Practice</h2>
      <div className="panel qpanel">
        <div className="meta">
          <div className="qno">Question {Math.max(tally.n, 1)}<small>{type.name}</small></div>
          <div className="metar"><span>{tally.a ? <>Correct: <b>{tally.c}</b> of {tally.a}</> : 'New numbers every time'}</span></div>
        </div>
        {q ? <QuestionView q={q} answers={answers} onChange={a => { if (!graded) setAnswers(a); }} graded={graded} onSubmit={check} />
          : <div className="skel" style={{ height: 220 }} />}
        <div className="actions">
          <div className="actl">
            <button type="button" className="linkbtn" style={{ visibility: graded ? 'hidden' : 'visible' }} onClick={draw}>Skip</button>
          </div>
          <button type="button" className="btn" data-primary="1" onClick={graded ? draw : check}>{graded ? 'New question' : 'Check'}</button>
        </div>
        <p className="note answernote">
          {graded ? 'Click an answer field to see its calculation with these numbers. ' : ''}
          {mod.answerNote} Answers within {Math.round(mod.tolerance * 100)}% of the solution count as correct.
        </p>
      </div>

      {e && (
        <article className="panel explaincol guidedoc">
          <section className="pitfall"><h3>Common mistakes</h3><R src={e.pitfalls} /></section>
          <section>
            <h3>Worked example</h3>
            <R src={e.example} className="exproblem" />
            <R src={e.solution} className="steps" />
            <div className="exanswer"><h3>Answer</h3><R src={e.answer} /></div>
          </section>
          {theory && <p className="explainmore">The full lecture explanation: <Link href={`/s/${mod.slug}/theory/${theory.slug}`}>{theory.title}</Link></p>}
        </article>
      )}

      <div className="pager">
        <span>{prev && <Link className="btn ghost small" href={href(mod.slug, prev.type.key)}>← {prev.type.name}</Link>}</span>
        <span>{next && <Link className="btn ghost small" href={href(mod.slug, next.type.key)}>{next.type.name} →</Link>}</span>
      </div>
    </div>
  );
}

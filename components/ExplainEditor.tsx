'use client';

import Link from 'next/link';
import { useState } from 'react';
import { normalizeSection, SECTION_LABELS, SECTIONS, sectionProblems, type ExplainOverride, type Explainer, type Section } from '@/lib/explain';
import { supabaseBrowser } from '@/lib/supabase/client';
import Rich from './Rich';

const COLS = 'subject_slug, type_key, section, body, active, updated_at, updated_by';
/** Classes the lightbox gives each section, so the preview looks the same. */
const LOOK: Partial<Record<Section, string>> = { steps: 'steps', solution: 'steps', example: 'exproblem' };
const fmtWhen = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/**
 * Corrects a type's explanation section by section. A saved section overrides the code for everyone at once; text equal
 * to the code removes the override. The admin turns overrides off and on; a moderator cannot undo the admin's decision.
 */
export default function ExplainEditor({ slug, typeKey, typeName, usedBy, original, initial, admin, names, loadError }: {
  slug: string; typeKey: string; typeName: string; usedBy: string[]; original: Explainer;
  initial: ExplainOverride[]; admin: boolean; names: Record<string, string>; loadError?: string;
}) {
  const [rows, setRows] = useState<Partial<Record<Section, ExplainOverride>>>(() => Object.fromEntries(initial.map(r => [r.section, r])));
  const [who, setWho] = useState(names);
  return (
    <div className="page wide expedit">
      <div className="pagehead">
        <div>
          <h1>{typeName}</h1>
          <p className="note">
            Corrections apply for everyone as soon as you save them (after a page reload). The text in code stays underneath:
            remove a correction and the code version shows again.{usedBy.length > 0 && <> The same explanation is shown for {usedBy.join(', ')}.</>}
          </p>
        </div>
        <div className="aside"><Link href="/settings/moderation">Reports and corrections</Link></div>
      </div>
      {loadError && <p className="err">Corrections could not be loaded: {loadError}</p>}
      {SECTIONS.map(s => (
        <SectionEditor key={s} section={s} slug={slug} typeKey={typeKey} original={original[s]} row={rows[s]} admin={admin} who={who}
          onSaved={(r, name) => { setRows(prev => ({ ...prev, [s]: r ?? undefined })); if (r?.updated_by && name) setWho(w => ({ ...w, [r.updated_by!]: name })); }} />
      ))}
    </div>
  );
}

function SectionEditor({ section, slug, typeKey, original, row, admin, who, onSaved }: {
  section: Section; slug: string; typeKey: string; original: string; row?: ExplainOverride; admin: boolean;
  who: Record<string, string>; onSaved: (r: ExplainOverride | null, name?: string) => void;
}) {
  const saved = row?.body ?? original;
  const [draft, setDraft] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const dirty = normalizeSection(draft) !== normalizeSection(saved);
  const problems = sectionProblems(section, draft);
  const sb = supabaseBrowser();
  const where = () => sb.from('explain_overrides').delete().eq('subject_slug', slug).eq('type_key', typeKey).eq('section', section);

  async function run(fn: () => Promise<{ row: ExplainOverride | null; error: { message: string } | null }>, ok: string) {
    setBusy(true); setMsg(null);
    const { row: r, error } = await fn();
    setBusy(false);
    if (error) { setMsg({ ok: false, text: error.message }); return; }
    let name: string | undefined;
    if (r?.updated_by && !who[r.updated_by]) {
      const { data } = await sb.from('profiles').select('display_name').eq('user_id', r.updated_by).maybeSingle();
      name = data?.display_name;
    }
    onSaved(r, name);
    setMsg({ ok: true, text: ok });
  }

  const save = () => run(async () => {
    const body = normalizeSection(draft);
    if (body === normalizeSection(original)) {
      // Back to the code text: the override is no longer needed.
      if (!row) return { row: null, error: null };
      const { error } = await where();
      return { row: error ? row : null, error };
    }
    const { data, error } = await sb.from('explain_overrides')
      .upsert({ subject_slug: slug, type_key: typeKey, section, body }, { onConflict: 'subject_slug,type_key,section' })
      .select(COLS).single();
    return { row: (data as ExplainOverride | null) ?? row ?? null, error };
  }, 'Saved');

  const reset = () => run(async () => {
    const { error } = await where();
    if (!error) setDraft(original);
    return { row: error ? row ?? null : null, error };
  }, 'The code version shows again');

  const toggle = () => row && run(async () => {
    const { data, error } = await sb.from('explain_overrides').update({ active: !row.active })
      .eq('subject_slug', slug).eq('type_key', typeKey).eq('section', section).select(COLS).single();
    return { row: (data as ExplainOverride | null) ?? row, error };
  }, row.active ? 'Turned off: everyone sees the code version' : 'Turned on');

  const status = !row ? 'From code'
    : `Corrected by ${(row.updated_by && who[row.updated_by]) || 'a moderator'}, ${fmtWhen(row.updated_at)}` + (row.active ? '' : ' · turned off by the admin');

  return (
    <section className="exsec">
      <header>
        <h2>{SECTION_LABELS[section]}</h2>
        <span className={'exstate' + (row && !row.active ? ' off' : '')}>{status}</span>
      </header>
      <div className="exgrid">
        <label className="exin">
          <textarea aria-label={SECTION_LABELS[section] + ', Markdown with $…$ formulas'} value={draft} spellCheck rows={Math.min(18, Math.max(4, draft.split('\n').length + 1))}
            onChange={e => { setDraft(e.target.value); setMsg(null); }}
            onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && dirty && !busy && draft.trim()) { e.preventDefault(); save(); } }} />
        </label>
        <div className="explaincol exprev">
          <div className={section === 'pitfalls' ? 'pitfall' : section === 'answer' ? 'exanswer' : undefined}>
            <Rich text={normalizeSection(draft)} className={LOOK[section]} localize />
          </div>
        </div>
      </div>
      <ul className="exwarn" aria-live="polite">{problems.map(p => <li key={p}>{p}</li>)}</ul>
      {row && row.body !== original && (
        <details className="excode">
          <summary>Version in code</summary>
          <pre>{original}</pre>
        </details>
      )}
      <div className="composerbar">
        <span className={msg?.ok ? 'okmsg' : 'err'} aria-live="polite">{msg?.text}</span>
        <span className="spacer" />
        {dirty && <button type="button" className="linkbtn" disabled={busy} onClick={() => { setDraft(saved); setMsg(null); }}>Discard changes</button>}
        {row && (admin || row.active) && <button type="button" className="linkbtn" disabled={busy} onClick={reset}>Remove correction</button>}
        {row && admin && <button type="button" className="btn ghost small" disabled={busy} onClick={toggle}>{row.active ? 'Turn off' : 'Turn on'}</button>}
        <button type="button" className="btn small" disabled={busy || !dirty || !draft.trim()} onClick={save}>Save</button>
      </div>
    </section>
  );
}

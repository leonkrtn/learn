'use client';

import { useState } from 'react';
import type { Question } from '@/lib/engine/types';
import { SECTION_LABELS, SECTIONS } from '@/lib/explain';
import { supabaseBrowser } from '@/lib/supabase/client';

/** The question as plain text for the moderators: stem and part prompts, tags dropped. */
export function questionText(q: Question): string {
  const doc = new DOMParser();
  const text = (html: string) => (doc.parseFromString(html, 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim();
  const parts = q.parts.map((p, i) => p.type === 'mc' ? '' : `${'abcdefghij'[i]}) ${text(p.prompt)}`).filter(Boolean);
  return [text(q.html), ...parts].join('\n').slice(0, 4000);
}

/**
 * Popover of the explanation lightbox: tells the moderators where an explanation is wrong. `typeKey` is the type that
 * owns the explanation; `hasCalc` offers the calculation with the question's numbers as the place of the mistake.
 */
export default function ReportMistake({ slug, typeKey, q, hasCalc, onClose }: {
  slug: string; typeKey: string; q: Question; hasCalc: boolean; onClose: () => void;
}) {
  const [section, setSection] = useState('');
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'edit' | 'sending' | 'sent'>('edit');
  const [err, setErr] = useState<string | null>(null);
  const places = [...(hasCalc ? ['calc' as const] : []), ...SECTIONS];

  async function send() {
    const m = message.trim();
    if (m.length < 3) { setErr('Describe the mistake in a few words.'); return; }
    setState('sending');
    const { error } = await supabaseBrowser().from('explain_reports').insert({
      subject_slug: slug, type_key: typeKey, section: section || null, message: m.slice(0, 2000), question: questionText(q),
    });
    if (error) { setState('edit'); setErr('The report could not be sent: ' + error.message); return; }
    setState('sent');
  }

  return (
    <div className="pickpop reportpop" role="dialog" aria-label="Report a mistake">
      {state === 'sent' ? <>
        <p className="okmsg">Thanks. A moderator will look at it.</p>
        <div className="composerbar"><span className="spacer" /><button type="button" className="btn small" autoFocus onClick={onClose}>Close</button></div>
      </> : <>
        <p>What is wrong in this explanation?</p>
        <label className="field">
          <span>Where</span>
          <select value={section} onChange={e => setSection(e.target.value)}>
            <option value="">Not sure, or several places</option>
            {places.map(s => <option key={s} value={s}>{SECTION_LABELS[s]}</option>)}
          </select>
        </label>
        <label className="field">
          <span>What should it say</span>
          <textarea rows={4} maxLength={2000} value={message} autoFocus onChange={e => { setMessage(e.target.value); setErr(null); }}
            onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(); }} />
        </label>
        <p className="err" aria-live="polite">{err}</p>
        <div className="composerbar">
          <span className="spacer" />
          <button type="button" className="linkbtn" onClick={onClose}>Cancel</button>
          <button type="button" className="btn small" disabled={state === 'sending'} onClick={send}>Send report</button>
        </div>
      </>}
    </div>
  );
}

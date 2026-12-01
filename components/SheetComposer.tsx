'use client';

import { useMemo, useState } from 'react';
import type { CalcStep } from '@/lib/engine/types';
import type { Explainer } from '@/lib/explain';
import { localizeMd } from '@/lib/numfmt';
import { SHEET_BODY_MAX, sheetBody, sheetPieces } from '@/lib/sheetEntry';
import type { SubjectModule } from '@/lib/subject';
import { supabaseBrowser } from '@/lib/supabase/client';
import { EntryEditor } from './CheatsheetView';

/**
 * Puts what the lightbox shows on the user's cheatsheet: pick the formulas and idea, the method, this calculation,
 * the common mistakes or the worked example; the entry editor opens prefilled (title, lecture, body) and can be
 * edited before saving. Changing the selection rebuilds the text.
 */
export default function SheetComposer({ mod, title, topic, e, steps, onSaved, onCancel }: {
  mod: SubjectModule; title: string; topic: string | null; e?: Explainer; steps: CalcStep[] | null; onSaved: () => void; onCancel: () => void;
}) {
  const pieces = useMemo(() => sheetPieces(e, steps), [e, steps]);
  const [on, setOn] = useState<Set<string>>(() => new Set(pieces.filter(p => p.on).map(p => p.id)));
  const [err, setErr] = useState<string | null>(null);
  const chosen = pieces.filter(p => on.has(p.id));
  const body = localizeMd(sheetBody(chosen));
  const toggle = (id: string, v: boolean) => setOn(prev => { const n = new Set(prev); if (v) n.add(id); else n.delete(id); return n; });

  async function save(v: { title: string; body: string; topic: string | null }) {
    if (v.body.length > SHEET_BODY_MAX) { setErr(`The entry is ${v.body.length.toLocaleString('en-US')} characters long; an entry holds at most ${SHEET_BODY_MAX.toLocaleString('en-US')}. Leave out a part or shorten the text.`); return; }
    const { error } = await supabaseBrowser().from('cheat_entries').insert({ ...v, subject_slug: mod.slug, sort: Date.now() });
    if (error) { setErr('The entry could not be saved: ' + error.message); return; }
    setErr(null); onSaved();
  }

  return (
    <section className="sheetcomposer" aria-label="Add to my cheatsheet">
      <h3>Add to my cheatsheet</h3>
      <div className="sheetpick">
        {pieces.map(p => (
          <label className="opt" key={p.id}><input type="checkbox" checked={on.has(p.id)} onChange={ev => toggle(p.id, ev.target.checked)} /> {p.label}</label>
        ))}
      </div>
      <p className="note">Edit the text before saving if you like; changing the selection above starts the text afresh.</p>
      <EntryEditor key={chosen.map(p => p.id).join()} topics={mod.topics} initial={{ title, body, topic }} onSave={save} onCancel={onCancel} />
      {err && <p className="err">{err}</p>}
    </section>
  );
}


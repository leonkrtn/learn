'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { localizeMd } from '@/lib/numfmt';
import { SHEET_BODY_MAX, formulaBody } from '@/lib/sheetEntry';
import type { SubjectModule } from '@/lib/subject';
import { supabaseBrowser } from '@/lib/supabase/client';
import Icon from './Icons';
import Rich from './Rich';
import TexEditor from './TexEditor';

/**
 * Second lightbox over the calculation: one clicked formula, a title, the lecture and the user's own comment, saved as
 * one cheatsheet entry (formula on its own line, comment below). Loaded on demand because the editor brings MathLive.
 */
export default function FormulaToSheet({ mod, tex, title: title0, topic: topic0, onClose, onSaved }: {
  mod: SubjectModule; tex: string; title: string; topic: string | null; onClose: () => void; onSaved: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState(title0);
  const [topic, setTopic] = useState(topic0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // Numbers in the formula follow the user's decimal separator, as in the calculation it came from.
  const formula = localizeMd('$$' + tex + '$$').slice(2, -2);

  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);

  async function save() {
    if (busy) return;
    const body = formulaBody(formula, comment);
    if (body.length > SHEET_BODY_MAX) { setErr(`The entry is ${body.length.toLocaleString('en-US')} characters long; an entry holds at most ${SHEET_BODY_MAX.toLocaleString('en-US')}.`); return; }
    setBusy(true);
    const { error } = await supabaseBrowser().from('cheat_entries').insert({ title: title.trim(), body, topic, subject_slug: mod.slug, sort: Date.now() });
    setBusy(false);
    if (error) { setErr('The entry could not be saved: ' + error.message); return; }
    onSaved();
    ref.current?.close();
  }

  return (
    // Rendered inside the calculation lightbox: React passes close, cancel and click events on to the outer dialog,
    // which must not close with this one.
    <dialog ref={ref} className="explain sheetdlg" aria-labelledby="sheetdlg-title"
      onClose={ev => { ev.stopPropagation(); onClose(); }} onCancel={ev => ev.stopPropagation()}
      onClick={ev => { ev.stopPropagation(); if (ev.target === ref.current) ref.current?.close(); }}>
      <div className="explainin">
        <header className="explainhead">
          <div>
            <p className="explainunit">My cheatsheet · {mod.short}</p>
            <h2 id="sheetdlg-title">Add formula</h2>
          </div>
          <button type="button" className="explainclose" aria-label="Close" onClick={() => ref.current?.close()}><Icon name="close" size={22} /></button>
        </header>
        <div className="sheetdlgbody">
          <div className="sheetformula"><Rich text={'$$' + formula + '$$'} /></div>
          <div className="editrow">
            <label className="field grow"><span>Title</span><input value={title} onChange={e => setTitle(e.target.value)} maxLength={200} /></label>
            <label className="field"><span>Lecture</span>
              <select value={topic ?? ''} onChange={e => setTopic(e.target.value || null)}>
                <option value="">General</option>
                {mod.topics.map(t => <option key={t.id} value={t.id}>Lecture {t.id} · {t.name}</option>)}
              </select>
            </label>
          </div>
          <div className="field"><span>Your comment</span>
            <TexEditor value={comment} onChange={setComment} rows={4} autoFocus onSubmit={save} placeholder="When to use it, what the letters stand for, a trap to remember …" />
          </div>
          {err && <p className="err">{err}</p>}
          <div className="composerbar">
            <Link href={`/s/${mod.slug}/cheatsheet`} className="linkbtn">Open my cheatsheet</Link>
            <span className="spacer" />
            <button type="button" className="linkbtn" onClick={() => ref.current?.close()}>Cancel</button>
            <button type="button" className="btn small" disabled={busy} onClick={save}>Add to cheatsheet</button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SECTION_LABELS, type ExplainOverride, type Section } from '@/lib/explain';
import { supabaseBrowser } from '@/lib/supabase/client';

type Place = { subject: string; typeName: string };
export type ModReport = Place & {
  id: string; user_id: string | null; subject_slug: string; type_key: string; section: Section | 'calc' | null;
  message: string; question: string | null; status: 'open' | 'fixed' | 'dismissed';
  handled_by: string | null; handled_at: string | null; created_at: string;
};
export type ModOverride = Place & ExplainOverride;
export type Moderator = { user_id: string; email: string; display_name: string | null; created_at: string };

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const editHref = (r: { subject_slug: string; type_key: string }) => `/s/${r.subject_slug}/explain/${encodeURIComponent(r.type_key)}`;
const STATUS = { open: 'Open', fixed: 'Fixed', dismissed: 'Dismissed' } as const;

export default function ModerationView({ admin, reports: initialReports, overrides: initialOverrides, moderators, names, error }: {
  admin: boolean; reports: ModReport[]; overrides: ModOverride[]; moderators: Moderator[]; names: Record<string, string>; error?: string;
}) {
  const [reports, setReports] = useState(initialReports);
  const [overrides, setOverrides] = useState(initialOverrides);
  const [show, setShow] = useState<'open' | 'handled'>('open');
  const [err, setErr] = useState<string | null>(error ? 'Could not load everything: ' + error : null);
  const [busy, setBusy] = useState(false);
  const sb = supabaseBrowser();
  const name = (id: string | null) => (id && names[id]) || 'someone';

  async function setStatus(r: ModReport, status: ModReport['status']) {
    setBusy(true);
    const { data, error: e } = await sb.from('explain_reports').update({ status }).eq('id', r.id).select('status, handled_by, handled_at').single();
    setBusy(false);
    if (e) { setErr('The report could not be updated: ' + e.message); return; }
    setErr(null);
    setReports(rs => rs.map(x => x.id === r.id ? { ...x, ...data } : x));
  }

  async function toggle(list: ModOverride[], active: boolean) {
    setBusy(true);
    let failed: string | null = null;
    for (const o of list) {
      const { error: e } = await sb.from('explain_overrides').update({ active })
        .eq('subject_slug', o.subject_slug).eq('type_key', o.type_key).eq('section', o.section);
      if (e) { failed = e.message; break; }
      setOverrides(os => os.map(x => x === o || (x.subject_slug === o.subject_slug && x.type_key === o.type_key && x.section === o.section) ? { ...x, active } : x));
    }
    setBusy(false);
    setErr(failed ? 'The correction could not be changed: ' + failed : null);
  }

  const open = reports.filter(r => r.status === 'open');
  const shown = show === 'open' ? open : reports.filter(r => r.status !== 'open');
  const live = overrides.filter(o => o.active);

  return (
    <div className="moderation">
      <p className="note" style={{ marginTop: 0 }}>
        Corrections replace a section of a question type’s explanation for everyone; the explanation in code stays underneath.
        {admin ? ' As the admin you turn corrections off and on and name the moderators.' : ' The admin can turn a correction off; then the code version shows again.'}
      </p>
      <p className="err" aria-live="polite">{err}</p>

      <div className="sechead">
        <h2 className="sec">Reports <small>{open.length} open</small></h2>
        <div className="vis" role="group" aria-label="Show reports">
          <button type="button" className={show === 'open' ? 'on' : ''} onClick={() => setShow('open')}>Open</button>
          <button type="button" className={show === 'handled' ? 'on' : ''} onClick={() => setShow('handled')}>Handled</button>
        </div>
      </div>
      <section className="markgroup panel">
        {!shown.length && <p className="note modempty">{show === 'open' ? 'No open reports.' : 'No handled reports yet.'}</p>}
        {shown.map(r => (
          <div className="markrow" key={r.id}>
            <div className="mrbody">
              <b>{r.subject} · {r.typeName}</b>
              <span className="muted">{r.section ? SECTION_LABELS[r.section] : 'Whole explanation'} · {name(r.user_id)}, {fmtDate(r.created_at)}
                {r.status !== 'open' && ` · ${STATUS[r.status]} by ${name(r.handled_by)}${r.handled_at ? ', ' + fmtDate(r.handled_at) : ''}`}</span>
              <p className="modmsg">{r.message}</p>
              {r.question && <details className="excode"><summary>The question</summary><pre>{r.question}</pre></details>}
            </div>
            <div className="modacts">
              <Link className="act" href={editHref(r)}>Edit explanation</Link>
              {r.status === 'open' ? <>
                <button type="button" className="act" disabled={busy} onClick={() => setStatus(r, 'fixed')}>Mark fixed</button>
                <button type="button" className="act" disabled={busy} onClick={() => setStatus(r, 'dismissed')}>Dismiss</button>
              </> : <button type="button" className="act" disabled={busy} onClick={() => setStatus(r, 'open')}>Reopen</button>}
            </div>
          </div>
        ))}
      </section>

      <div className="sechead">
        <h2 className="sec">Corrections <small>{live.length} on, {overrides.length - live.length} off</small></h2>
        {admin && overrides.length > 0 && (
          <button type="button" className="btn ghost small" disabled={busy} onClick={() => toggle(live.length ? live : overrides, !live.length)}>
            {live.length ? 'Turn all off' : 'Turn all on'}
          </button>
        )}
      </div>
      <section className="markgroup panel">
        {!overrides.length && <p className="note modempty">No corrections yet. Open an explanation and choose Edit, or start from a report.</p>}
        {overrides.map(o => (
          <div className="markrow" key={`${o.subject_slug}/${o.type_key}/${o.section}`}>
            <div className="mrbody">
              <b>{o.subject} · {o.typeName}</b>
              <span className="muted">{SECTION_LABELS[o.section]} · {name(o.updated_by)}, {fmtDate(o.updated_at)}</span>
              <p className={o.active ? 'modstate' : 'modstate off'}>{o.active ? 'On: shown instead of the code version' : 'Off: the code version is shown'}</p>
            </div>
            <div className="modacts">
              <Link className="act" href={editHref(o)}>Edit</Link>
              {admin && <button type="button" className="act" disabled={busy} onClick={() => toggle([o], !o.active)}>{o.active ? 'Turn off' : 'Turn on'}</button>}
            </div>
          </div>
        ))}
      </section>

      {admin && <Moderators initial={moderators} />}
    </div>
  );
}

/** The admin names moderators by the email address of their account and removes them again. */
function Moderators({ initial }: { initial: Moderator[] }) {
  const [list, setList] = useState(initial);
  const [email, setEmail] = useState('');
  const [armed, setArmed] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const sb = supabaseBrowser();

  async function reload() {
    const { data } = await sb.rpc('moderator_list');
    if (data) setList(data as Moderator[]);
  }
  async function add() {
    const v = email.trim();
    if (!v.includes('@')) { setMsg({ ok: false, text: 'Enter the email address of an account.' }); return; }
    setBusy(true);
    const { error } = await sb.rpc('grant_moderator', { p_email: v });
    setBusy(false);
    if (error) { setMsg({ ok: false, text: error.message }); return; }
    setEmail('');
    setMsg({ ok: true, text: `${v} is now a moderator` });
    reload();
  }
  async function remove(m: Moderator) {
    if (armed !== m.user_id) { setArmed(m.user_id); return; }
    setBusy(true);
    const { error } = await sb.rpc('revoke_moderator', { p_user: m.user_id });
    setBusy(false); setArmed(null);
    if (error) { setMsg({ ok: false, text: error.message }); return; }
    setMsg({ ok: true, text: `${m.email} is no longer a moderator` });
    setList(l => l.filter(x => x.user_id !== m.user_id));
  }

  return <>
    <h2 className="sec">Moderators <small>{list.length}</small></h2>
    <section className="markgroup panel">
      {!list.length && <p className="note modempty">No moderators yet.</p>}
      {list.map(m => (
        <div className="markrow" key={m.user_id}>
          <div className="mrbody">
            <b>{m.display_name || m.email}</b>
            <span className="muted">{m.email} · since {fmtDate(m.created_at)}</span>
          </div>
          <div className="modacts">
            <button type="button" className={'act' + (armed === m.user_id ? ' danger' : '')} disabled={busy} onClick={() => remove(m)} onBlur={() => armed === m.user_id && setArmed(null)}>
              {armed === m.user_id ? 'Click again to remove' : 'Remove'}
            </button>
          </div>
        </div>
      ))}
      <div className="opt modadd">
        <input className="textin" type="email" placeholder="Email address of the account" value={email} aria-label="Email address of the new moderator"
          onChange={e => { setEmail(e.target.value); setMsg(null); }} onKeyDown={e => { if (e.key === 'Enter') add(); }} />
        <button type="button" className="btn ghost small" disabled={busy} onClick={add}>Make moderator</button>
        <span className={msg?.ok ? 'okmsg' : 'err'} aria-live="polite">{msg?.text}</span>
      </div>
    </section>
  </>;
}

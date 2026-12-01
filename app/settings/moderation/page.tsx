import { notFound } from 'next/navigation';
import ModerationView, { type ModOverride, type ModReport, type Moderator } from '@/components/ModerationView';
import { explainerKey } from '@/lib/explain';
import { getRole, OVERRIDE_COLS } from '@/lib/queries';
import { allTypes } from '@/lib/subject';
import { requireUser } from '@/lib/supabase/server';
import { getSubject } from '@/subjects';

export const metadata = { title: 'Moderation' };

type Raw = { subject_slug: string; type_key: string };

/** Name of the type that owns an explanation, and the subject's short name. */
function where(r: Raw) {
  const mod = getSubject(r.subject_slug);
  const types = mod ? allTypes(mod) : [];
  const type = types.find(t => t.key === r.type_key) || types.find(t => mod && explainerKey(mod.explain, t.key) === r.type_key);
  return { subject: mod?.short || r.subject_slug, typeName: type?.name || r.type_key };
}

/** Reports of mistakes in explanations, the corrections in place and, for the admin, who the moderators are. */
export default async function ModerationPage() {
  const { sb } = await requireUser();
  const role = await getRole(sb);
  if (role === 'user') notFound();
  const [reports, overrides, mods] = await Promise.all([
    sb.from('explain_reports').select('id, user_id, subject_slug, type_key, section, message, question, status, handled_by, handled_at, created_at')
      .order('created_at', { ascending: false }).limit(300),
    sb.from('explain_overrides').select(OVERRIDE_COLS).order('updated_at', { ascending: false }),
    role === 'admin' ? sb.rpc('moderator_list') : Promise.resolve({ data: [], error: null }),
  ]);
  const rep = (reports.data || []) as Omit<ModReport, 'subject' | 'typeName'>[];
  const ov = (overrides.data || []) as Omit<ModOverride, 'subject' | 'typeName'>[];
  const ids = [...new Set([...rep.flatMap(r => [r.user_id, r.handled_by]), ...ov.map(o => o.updated_by)].filter((x): x is string => !!x))];
  const profiles = ids.length ? (await sb.from('profiles').select('user_id, display_name').in('user_id', ids)).data || [] : [];
  const error = reports.error || overrides.error || mods.error;
  return (
    <ModerationView admin={role === 'admin'} error={error?.message}
      reports={rep.map(r => ({ ...r, ...where(r) }))} overrides={ov.map(o => ({ ...o, ...where(o) }))}
      moderators={(mods.data || []) as Moderator[]}
      names={Object.fromEntries(profiles.map(p => [p.user_id as string, p.display_name as string]))} />
  );
}

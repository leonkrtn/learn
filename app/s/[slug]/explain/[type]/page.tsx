import { notFound } from 'next/navigation';
import ExplainEditor from '@/components/ExplainEditor';
import { explainerKey, type ExplainOverride, type Explainer } from '@/lib/explain';
import { getRole, OVERRIDE_COLS } from '@/lib/queries';
import { allTypes } from '@/lib/subject';
import { requireUser } from '@/lib/supabase/server';
import { getSubject } from '@/subjects';

export const metadata = { title: 'Edit explanation' };

/** Moderators correct the explanation of a question type section by section; the version in code stays underneath. */
export default async function ExplainEditPage({ params }: { params: Promise<{ slug: string; type: string }> }) {
  const { slug, type } = await params;
  const mod = getSubject(slug);
  let key = type;
  try { key = decodeURIComponent(type); } catch { /* already decoded */ }
  const owner = mod && explainerKey(mod.explain, key);
  if (!mod || !owner) notFound();
  const { sb } = await requireUser();
  const role = await getRole(sb);
  if (role === 'user') {
    return <div className="page"><div className="pagehead"><h1>Edit explanation</h1></div><p className="note">Only moderators can correct explanations. Use Report in the explanation to tell them about a mistake.</p></div>;
  }
  const { data, error } = await sb.from('explain_overrides').select(OVERRIDE_COLS).eq('subject_slug', slug).eq('type_key', owner);
  const rows = (data || []) as ExplainOverride[];
  const ids = [...new Set(rows.map(r => r.updated_by).filter((x): x is string => !!x))];
  const profiles = ids.length ? (await sb.from('profiles').select('user_id, display_name').in('user_id', ids)).data || [] : [];
  const types = allTypes(mod).filter(t => explainerKey(mod.explain, t.key) === owner);
  const name = types.find(t => t.key === owner)?.name || types[0]?.name || owner;
  return (
    <ExplainEditor slug={slug} typeKey={owner} typeName={name} usedBy={types.filter(t => t.key !== owner).map(t => t.name)}
      original={mod.explain[owner] as Explainer} initial={rows} admin={role === 'admin'} loadError={error?.message}
      names={Object.fromEntries(profiles.map(p => [p.user_id as string, p.display_name as string]))} />
  );
}

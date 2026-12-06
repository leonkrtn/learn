import { notFound } from 'next/navigation';
import { GuideType } from '@/components/Guide';
import { guideEntries } from '@/lib/subject';
import { getSubject } from '@/subjects';

async function find(params: Promise<{ slug: string; type: string }>) {
  const { slug, type } = await params;
  const mod = getSubject(slug);
  let key = type;
  try { key = decodeURIComponent(type); } catch { /* already decoded */ }
  return mod?.guide ? guideEntries(mod).find(e => e.type.key === key) : undefined;
}

export default async function GuideTypePage({ params }: { params: Promise<{ slug: string; type: string }> }) {
  const e = await find(params);
  if (!e) notFound();
  return <GuideType key={e.type.key} typeKey={e.type.key} />;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string; type: string }> }) {
  return { title: (await find(params))?.type.name || 'Study guide' };
}

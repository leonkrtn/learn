import { notFound, redirect } from 'next/navigation';
import { getSubject } from '@/subjects';

/** /s/<slug>/extra opens the subject's first extra (older links point here). */
export default async function ExtraIndex({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const first = getSubject(slug)?.extras?.[0];
  if (!first) notFound();
  redirect(`/s/${slug}/extra/${first.key}`);
}

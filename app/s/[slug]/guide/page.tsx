import { notFound } from 'next/navigation';
import { GuideIndex } from '@/components/Guide';
import { getSubject } from '@/subjects';

export const metadata = { title: 'Study guide' };

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  if (!getSubject((await params).slug)?.guide) notFound();
  return <GuideIndex />;
}

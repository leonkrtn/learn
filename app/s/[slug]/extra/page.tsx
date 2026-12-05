import { notFound } from 'next/navigation';
import ExtraView from '@/components/ExtraView';
import { getSubject } from '@/subjects';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: getSubject(slug)?.extra?.title || 'Extra' };
}

export default async function ExtraPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const extra = getSubject(slug)?.extra;
  if (!extra) notFound();
  return (
    <div className="page">
      <div className="pagehead"><h1>{extra.title}</h1></div>
      <p className="lede">{extra.lede}</p>
      <ExtraView />
    </div>
  );
}

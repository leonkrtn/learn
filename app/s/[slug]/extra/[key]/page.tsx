import { notFound } from 'next/navigation';
import ExtraView from '@/components/ExtraView';
import { getSubject } from '@/subjects';

type Params = Promise<{ slug: string; key: string }>;
const find = (slug: string, key: string) => getSubject(slug)?.extras?.find(x => x.key === key);

export async function generateMetadata({ params }: { params: Params }) {
  const { slug, key } = await params;
  return { title: find(slug, key)?.title || 'Extra' };
}

export default async function ExtraPage({ params }: { params: Params }) {
  const { slug, key } = await params;
  const extra = find(slug, key);
  if (!extra) notFound();
  if (extra.fullscreen) return <ExtraView extraKey={extra.key} />;
  return (
    <div className="page">
      <div className="pagehead"><h1>{extra.title}</h1></div>
      <p className="lede">{extra.lede}</p>
      <ExtraView extraKey={extra.key} />
    </div>
  );
}

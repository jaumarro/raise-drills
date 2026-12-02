import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Practice } from '../../../components/Practice';
import { DRILLS } from '../../../core/domain/training';
import { alt, size } from '../../opengraph-image';
export function generateStaticParams() { return DRILLS.map(drill => ({mode: drill.id})); }
export async function generateMetadata({params}: {params: Promise<{mode: string}>}): Promise<Metadata> {
  const {mode} = await params;
  const drill = DRILLS.find(drill => drill.id === mode);
  if (!drill) return {title: 'Practice'};
  const description = `${drill.description} Free Dygma Raise 2 practice on your own Bazecor layout, in your browser.`;
  const url = `/practice/${drill.id}`;
  // A page-level openGraph replaces the root one whole, so the shared card has to be named again.
  const images = [{url: '/opengraph-image', width: size.width, height: size.height, alt}];
  return {title: drill.name, description, alternates: {canonical: url}, openGraph: {title: `${drill.name} · Raise Drills`, description, url, images}};
}
export default async function Page({params, searchParams}: {params: Promise<{mode: string}>; searchParams: Promise<{start?: string}>}) {
  const {mode} = await params;
  const {start} = await searchParams;
  const drill = DRILLS.find(drill => drill.id === mode);
  if (!drill) notFound();
  return <>
    <h1 className="sr-only">{drill.name}: Dygma Raise 2 practice</h1>
    <Practice mode={drill.id} basics={start === 'basics'} />
  </>;
}

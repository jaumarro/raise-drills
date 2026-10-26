import { notFound } from 'next/navigation';
import { Practice } from '../../../components/Practice';
import { DRILLS } from '../../../core/domain/training';
export function generateStaticParams() { return DRILLS.map(drill => ({mode: drill.id})); }
export async function generateMetadata({params}: {params: Promise<{mode: string}>}) {
  const {mode} = await params;
  return {title: DRILLS.find(drill => drill.id === mode)?.name ?? 'Practice'};
}
export default async function Page({params}: {params: Promise<{mode: string}>}) {
  const {mode} = await params;
  const drill = DRILLS.find(drill => drill.id === mode);
  if (!drill) notFound();
  return <Practice mode={drill.id} />;
}

import Link from 'next/link';
export function PolicyPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return <article className="page-container policy-page"><Link href="/" className="policy-back">← Back to the studio</Link><p className="eyebrow accent">THE SMALL PRINT · SEPTEMBER 2026</p><h1 className="page-title">{title}</h1><p className="policy-intro">{intro}</p><div className="policy-content">{children}</div></article>;
}

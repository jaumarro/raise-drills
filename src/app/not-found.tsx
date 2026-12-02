import Link from 'next/link';
export default function NotFound() {
  return <section className="page-container empty-state"><h1>This page isn’t mapped.</h1><p>Head back to the studio and choose a drill.</p><Link className="button primary" href="/">Back to home</Link></section>;
}

'use client';
export default function ErrorPage({reset}: {reset: () => void}) {
  return <div className="page-container"><section className="empty-state"><h1>Let’s try that again.</h1><p>The page could not finish loading. Your browser’s saved layout has not been deleted.</p><button className="button primary" onClick={reset}>Try again</button></section></div>;
}

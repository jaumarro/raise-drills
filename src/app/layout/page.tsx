import { LayoutManager } from '../../components/LayoutManager';
// Shows whatever export this browser loaded, so there is nothing for a search engine to index.
export const metadata = { title: 'My layout', robots: { index: false, follow: true } };
export default function Page() { return <LayoutManager />; }

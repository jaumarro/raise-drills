import { Progress } from '../../components/Progress';
import { readProgressSample } from '../../adapters/mock-progress';
// Personal practice history from this browser, so there is nothing for a search engine to index.
export const metadata = { title: 'My progress', robots: { index: false, follow: true } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// `/progress?sample` previews the page on made-up data in development. Production never reads the query, so the page stays static.
export default async function Page({ searchParams }: Props) {
  if (process.env.NODE_ENV === 'production' || !('sample' in (await searchParams))) return <Progress />;
  return <Progress sample={await readProgressSample()} />;
}

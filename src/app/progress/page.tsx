import { Progress } from '../../components/Progress';
import { readProgressSample } from '../../adapters/mock-progress';
export const metadata = { title: 'My progress' };
export default async function Page() {
  const sample = await readProgressSample();
  return <Progress sample={sample} />;
}

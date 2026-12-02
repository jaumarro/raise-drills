import { Progress } from '../../components/Progress';
import { readKeyErrors, readWeeklyProgress } from '../../adapters/mock-progress';
export const metadata = { title: 'My progress' };
export default async function Page() {
  const [weekly, keyErrors] = await Promise.all([readWeeklyProgress(), readKeyErrors()]);
  return <Progress weekly={weekly} keyErrors={keyErrors} />;
}

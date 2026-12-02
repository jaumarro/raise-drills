import { Progress } from '../../components/Progress';
import { OLD_KEYBOARD_WPM, readProgressSample } from '../../adapters/mock-progress';
export const metadata = { title: 'My progress' };
export default async function Page() {
  const sample = await readProgressSample();
  return <Progress sample={sample} oldWpm={OLD_KEYBOARD_WPM} />;
}

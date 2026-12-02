import type { DrillSpeed } from '../../adapters/mock-progress';
import type { Resolution } from '../../core/domain/history.mjs';
import { drillSpeedups as speedupsFor } from '../../core/domain/progress.mjs';

export const DRILLS = [
  { id: 'keys', label: 'Keys', color: 'accent', item: 'key' },
  { id: 'prose', label: 'Prose', color: 'mod', item: 'sentence' },
  { id: 'code', label: 'Code', color: 'hold', item: 'line' },
  { id: 'navigate', label: 'Navigate', color: 'lime', item: 'move' },
  { id: 'chords', label: 'Chords', color: 'peach', item: 'shortcut' },
] as const;

export type Speedup = { periodStart: string; drill: string; label: string; speedup: number };

// Items differ in size (a key, a whole line), so each drill is measured against its own first week.
export const drillSpeedups = (rows: DrillSpeed[]): Speedup[] => speedupsFor(rows, DRILLS);

/** Drills present in the rows, in card order; a chart only gets bands and legend entries for these. */
export const drillsIn = (rows: { drill: string }[]) => DRILLS.filter(drill => rows.some(row => row.drill === drill.id));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Column heading for a period start, matching how `periodLabel` writes it. */
export const PERIOD_HEADING: Record<Resolution, string> = { day: 'Day', week: 'Week of', month: 'Month' };

/** `2026-09-07` as `7 Sep`, or `Sep 2026` for a month. Periods without practice are skipped, so a count of them would mislabel. */
export function periodLabel(start: string, period: Resolution): string {
  const [year, month, day] = start.split('-').map(Number);
  if (period === 'month') return `${MONTHS[month - 1]} ${year}`;
  return `${day} ${MONTHS[month - 1]}`;
}

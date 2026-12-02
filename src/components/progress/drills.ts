import type { DrillSpeed } from '../../adapters/mock-progress';

export const DRILLS = [
  { id: 'keys', label: 'Keys', color: 'accent' },
  { id: 'prose', label: 'Prose', color: 'mod' },
  { id: 'code', label: 'Code', color: 'hold' },
  { id: 'navigate', label: 'Navigate', color: 'lime' },
  { id: 'chords', label: 'Chords', color: 'peach' },
] as const;

export type Speedup = { weekStart: string; drill: string; label: string; speedup: number };

// Items differ in size (a key, a whole line), so each drill is measured against its own first week.
export function drillSpeedups(rows: DrillSpeed[]): Speedup[] {
  const firstWeek = rows.map(row => row.weekStart).sort()[0];
  return DRILLS.flatMap(drill => {
    const own = rows.filter(row => row.drill === drill.id);
    const base = own.find(row => row.weekStart === firstWeek)?.medianMs;
    if (!base) return [];
    return own.map(row => ({ weekStart: row.weekStart, drill: drill.id, label: drill.label, speedup: Math.round((100 * base) / row.medianMs) / 100 }));
  });
}

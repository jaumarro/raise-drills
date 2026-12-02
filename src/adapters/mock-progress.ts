import { readFile } from 'node:fs/promises';
import path from 'node:path';

export type WeeklyProgress = { week: string; drill: string; wpm: number; accuracy: number };
export type KeyErrors = { key: string; layer: string; presses: number; errors: number; errorRate: number };

const DATA_DIR = path.join(process.cwd(), 'test-data/analytics');

// The mock files hold no quoted fields, so a plain split is enough.
async function readCsv(file: string): Promise<string[][]> {
  const text = await readFile(path.join(DATA_DIR, file), 'utf8');
  return text.trim().split('\n').slice(1).map(line => line.split(','));
}

export async function readWeeklyProgress(): Promise<WeeklyProgress[]> {
  const rows = await readCsv('my_weekly_progress.csv');
  return rows.map(([week, drill, wpm, accuracy]) => ({ week, drill, wpm: Number(wpm), accuracy: Number(accuracy) }));
}

export async function readKeyErrors(): Promise<KeyErrors[]> {
  const rows = await readCsv('my_key_errors.csv');
  return rows.map(([key, layer, presses, errors, errorRate]) => ({ key, layer, presses: Number(presses), errors: Number(errors), errorRate: Number(errorRate) }));
}

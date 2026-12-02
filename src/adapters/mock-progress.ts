import { readFile } from 'node:fs/promises';
import path from 'node:path';

export type DrillSpeed = { periodStart: string; drill: string; medianMs: number };
export type DrillAccuracy = { periodStart: string; drill: string; accuracy: number };
export type Mastery = { periodStart: string; new: number; learning: number; mastered: number };
export type KeyErrors = { key: string; layer: string; presses: number; errors: number; errorRate: number };

export type ProgressSample = {
  speed: DrillSpeed[];
  accuracy: DrillAccuracy[];
  mastery: Mastery[];
  keyErrors: KeyErrors[];
};

const DATA_DIR =path.join(process.cwd(), 'test-data/analytics');

// The mock files hold no quoted fields, so a plain split is enough.
async function readCsv(file: string): Promise<string[][]> {
  const text = await readFile(path.join(DATA_DIR, file), 'utf8');
  return text.trim().split('\n').slice(1).map(line => line.split(','));
}

async function readDrillSpeed(): Promise<DrillSpeed[]> {
  const rows = await readCsv('my_drill_speed.csv');
  return rows.map(([periodStart, drill, medianMs]) => ({ periodStart, drill, medianMs: Number(medianMs) }));
}

async function readDrillAccuracy(): Promise<DrillAccuracy[]> {
  const rows = await readCsv('my_drill_accuracy.csv');
  return rows.map(([periodStart, drill, accuracy]) => ({ periodStart, drill, accuracy: Number(accuracy) }));
}

async function readMastery(): Promise<Mastery[]> {
  const rows = await readCsv('my_mastery.csv');
  return rows.map(([periodStart, fresh, learning, mastered]) => ({ periodStart, new: Number(fresh), learning: Number(learning), mastered: Number(mastered) }));
}

async function readKeyErrors(): Promise<KeyErrors[]> {
  const rows = await readCsv('my_key_errors.csv');
  return rows.map(([key, layer, presses, errors, errorRate]) => ({ key, layer, presses: Number(presses), errors: Number(errors), errorRate: Number(errorRate) }));
}

export async function readProgressSample(): Promise<ProgressSample> {
  const [speed, accuracy, mastery, keyErrors] = await Promise.all([readDrillSpeed(), readDrillAccuracy(), readMastery(), readKeyErrors()]);
  return { speed, accuracy, mastery, keyErrors };
}

'use client';

import { useCallback, useMemo } from 'react';
import type { DrillAccuracy, KeyErrors, Mastery } from '../../adapters/mock-progress';
import type { Colors } from './chart-theme';
import type { Speedup } from './drills';
import { accuracyData, accuracySpec, keyErrorData, keyErrorSpec, masteryData, masterySpec, speedData, speedSpec, tileKey } from './specs';
import { ThemedGraph } from './ThemedGraph';

export function SpeedChart({ rows }: { rows: Speedup[] }) {
  const data = useMemo(() => speedData(rows), [rows]);
  return <ThemedGraph data={data} buildSpec={speedSpec} headline />;
}

export function AccuracyChart({ rows }: { rows: DrillAccuracy[] }) {
  const data = useMemo(() => accuracyData(rows), [rows]);
  return <ThemedGraph data={data} buildSpec={accuracySpec} />;
}

// Eight columns still read at half the page; the full list stays in the table.
const CHART_KEYS = 8;

export function KeyErrorChart({ rows }: { rows: KeyErrors[] }) {
  const keyOrder = useMemo(() => worstKeysFirst(rows).slice(0, CHART_KEYS), [rows]);
  const data = useMemo(() => keyErrorData(rows.filter(row => keyOrder.includes(tileKey(row.key)))), [rows, keyOrder]);
  const buildSpec = useCallback((colors: Colors) => keyErrorSpec(colors, keyOrder), [keyOrder]);
  return <ThemedGraph data={data} buildSpec={buildSpec} />;
}

export function MasteryChart({ rows }: { rows: Mastery[] }) {
  const data = useMemo(() => masteryData(rows), [rows]);
  return <ThemedGraph data={data} buildSpec={masterySpec} />;
}

function worstKeysFirst(rows: KeyErrors[]): string[] {
  const worst = new Map<string, number>();
  for (const row of rows) {
    worst.set(row.key, Math.max(worst.get(row.key) ?? 0, row.errorRate));
  }
  return [...worst].sort((a, b) => b[1] - a[1]).map(([key]) => tileKey(key));
}

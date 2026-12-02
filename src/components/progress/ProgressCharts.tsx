'use client';

import { useCallback, useMemo } from 'react';
import type { KeyErrors, Mastery } from '../../adapters/mock-progress';
import type { Resolution } from '../../core/domain/history.mjs';
import type { AccuracyEnds } from '../../core/domain/progress.mjs';
import type { Colors } from './chart-theme';
import { drillsIn, type Speedup } from './drills';
import { accuracyData, accuracySpec, keyErrorData, keyErrorSpec, masteryData, masterySpec, speedData, speedSpec, tileKey } from './specs';
import { ThemedGraph } from './ThemedGraph';

export function SpeedChart({ rows, period }: { rows: Speedup[]; period: Resolution }) {
  const data = useMemo(() => speedData(rows, period), [rows, period]);
  const drills = useMemo(() => drillsIn(rows), [rows]);
  const buildSpec = useCallback((colors: Colors) => speedSpec(colors, drills), [drills]);
  return <ThemedGraph data={data} buildSpec={buildSpec} headline />;
}

export function AccuracyChart({ ends }: { ends: AccuracyEnds[] }) {
  const data = useMemo(() => accuracyData(ends), [ends]);
  const drills = useMemo(() => drillsIn(ends.map(end => ({ drill: end.id }))), [ends]);
  const buildSpec = useCallback((colors: Colors) => accuracySpec(colors, drills), [drills]);
  return <ThemedGraph data={data} buildSpec={buildSpec} />;
}

// Eight columns still read at half the page; the full list stays in the table.
const CHART_KEYS = 8;

export function KeyErrorChart({ rows }: { rows: KeyErrors[] }) {
  const keyOrder = useMemo(() => worstKeysFirst(rows).slice(0, CHART_KEYS), [rows]);
  const data = useMemo(() => keyErrorData(rows.filter(row => keyOrder.includes(tileKey(row.key)))), [rows, keyOrder]);
  const buildSpec = useCallback((colors: Colors) => keyErrorSpec(colors, keyOrder), [keyOrder]);
  return <ThemedGraph data={data} buildSpec={buildSpec} />;
}

export function MasteryChart({ rows, period }: { rows: Mastery[]; period: Resolution }) {
  const data = useMemo(() => masteryData(rows, period), [rows, period]);
  return <ThemedGraph data={data} buildSpec={masterySpec} />;
}

function worstKeysFirst(rows: KeyErrors[]): string[] {
  const worst = new Map<string, number>();
  for (const row of rows) {
    worst.set(row.key, Math.max(worst.get(row.key) ?? 0, row.errorRate));
  }
  return [...worst].sort((a, b) => b[1] - a[1]).map(([key]) => tileKey(key));
}

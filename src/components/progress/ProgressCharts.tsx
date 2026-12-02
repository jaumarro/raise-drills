'use client';

import { useCallback, useMemo } from 'react';
import type { DrillAccuracy, KeyErrors, Mastery, ProseSpeed } from '../../adapters/mock-progress';
import type { Colors } from './chart-theme';
import { accuracyData, accuracySpec, keyErrorData, keyErrorSpec, masteryData, masterySpec, speedData, speedSpec, tileKey } from './specs';
import { ThemedGraph } from './ThemedGraph';

export function SpeedChart({ rows, oldWpm }: { rows: ProseSpeed[]; oldWpm: number }) {
  const data = useMemo(() => speedData(rows), [rows]);
  const buildSpec = useCallback((colors: Colors) => speedSpec(colors, oldWpm), [oldWpm]);
  return <ThemedGraph data={data} buildSpec={buildSpec} />;
}

export function AccuracyChart({ rows }: { rows: DrillAccuracy[] }) {
  const data = useMemo(() => accuracyData(rows), [rows]);
  return <ThemedGraph data={data} buildSpec={accuracySpec} />;
}

export function KeyErrorChart({ rows }: { rows: KeyErrors[] }) {
  const data = useMemo(() => keyErrorData(rows), [rows]);
  const keyOrder = useMemo(() => worstKeysFirst(rows), [rows]);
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

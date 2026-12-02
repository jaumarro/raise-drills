'use client';

import { useCallback, useMemo } from 'react';
import type { DrillAccuracy, ProseSpeed } from '../../adapters/mock-progress';
import type { Colors } from './chart-theme';
import { accuracyData, accuracySpec, speedData, speedSpec } from './specs';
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

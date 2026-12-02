'use client';

import { useCallback, useMemo } from 'react';
import type { ProseSpeed } from '../../adapters/mock-progress';
import type { Colors } from './chart-theme';
import { speedData, speedSpec } from './specs';
import { ThemedGraph } from './ThemedGraph';

export function SpeedChart({ rows, oldWpm }: { rows: ProseSpeed[]; oldWpm: number }) {
  const data = useMemo(() => speedData(rows), [rows]);
  const buildSpec = useCallback((colors: Colors) => speedSpec(colors, oldWpm), [oldWpm]);
  return <ThemedGraph data={data} buildSpec={buildSpec} />;
}

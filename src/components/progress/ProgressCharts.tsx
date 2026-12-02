'use client';

import { useCallback, useMemo } from 'react';
import type { DrillAccuracy, KeyErrors, Mastery, ProseSpeed } from '../../adapters/mock-progress';
import type { Colors } from './chart-theme';
import { accuracyData, accuracySpec, keyErrorData, keyErrorSpec, masteryData, masterySpec, speedData, speedSpec, tileKey, type SpeedNote } from './specs';
import { ThemedGraph } from './ThemedGraph';

// A plateau is the first week that is no faster than the one before it.
function speedNotes(rows: ProseSpeed[]): SpeedNote[] {
  const notes: SpeedNote[] = [{ id: 'start', weekStart: rows[0].weekStart, text: 'Week 1: slow is normal', edge: true }];
  const plateau = rows.findIndex((row, index) => index > 0 && row.wpm <= rows[index - 1].wpm);
  if (plateau <= 0) return notes;
  const recovered = rows.slice(plateau + 1).some(row => row.wpm > rows[plateau - 1].wpm);
  const text = recovered ? 'A plateau, then a jump' : 'A plateau';
  notes.push({ id: 'plateau', weekStart: rows[plateau].weekStart, text });
  return notes;
}

export function SpeedChart({ rows }: { rows: ProseSpeed[] }) {
  const data = useMemo(() => speedData(rows), [rows]);
  const notes = useMemo(() => speedNotes(rows), [rows]);
  const buildSpec = useCallback((colors: Colors) => speedSpec(colors, notes), [notes]);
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

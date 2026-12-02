import { config, createSpec, geom, pipe, scale, style, type Data, type Spec } from '@graphysdk/react';
import type { KeyErrors, Mastery } from '../../adapters/mock-progress';
import type { Resolution } from '../../core/domain/history.mjs';
import type { AccuracyEnds } from '../../core/domain/progress.mjs';
import { HIDE_BADGE, siteStyles, type Colors } from './chart-theme';
import { DRILLS, PERIOD_HEADING, type Speedup } from './drills';
import { kit } from './kit';

// Values are already 0 to 100, so a unit label rather than a percent format that would multiply them.
const PERCENT = { type: 'unit', label: '%' } as const;

export function speedData(rows: Speedup[], period: Resolution): Data {
  return {
    columns: [{ key: 'periodStart', label: PERIOD_HEADING[period] }, { key: 'drill', label: 'Drill' }, { key: 'speedup', label: `Times faster than its first ${period}`, valueFormat: { type: 'unit', label: '×', side: 'before' } }],
    rows: rows.map(({ periodStart, label, speedup }) => ({ periodStart, drill: label, speedup })),
  };
}

type ChartDrill = (typeof DRILLS)[number];

// Every line starts at 1×, so the axis starts there too and the fan uses the whole plot.
export function speedSpec(colors: Colors, drills: readonly ChartDrill[]): Spec {
  return pipe(
    createSpec({ x: 'periodStart', y: 'speedup', color: 'drill' }),
    geom.line(),
    geom.point({ interactive: false }),
    scale.x(),
    scale.y.continuous({ domainMin: 1 }),
    scale.color.discrete({ domain: drills.map(drill => drill.label), range: drills.map(drill => colors[drill.color]) }),
    config({ ...HIDE_BADGE, legend: { position: 'none' }, headline: { show: 'current', compareWith: 'first' } }),
    siteStyles(colors, [
      style.geom.line({ strokeWidth: 2.5 }),
      style.geom.point({ stroke: colors.surface, strokeWidth: 2, size: 7 }),
    ])
  );
}

const FIRST = 'First';
const LATEST = 'Latest';

// A drill seen in one period only gets a single dot: there is no first period to compare it with.
export function accuracyData(ends: AccuracyEnds[]): Data {
  return {
    columns: [{ key: 'drill', label: 'Drill' }, { key: 'week', label: 'Period' }, { key: 'accuracy', label: 'Accuracy', valueFormat: PERCENT }],
    rows: ends.flatMap(end => [
      ...(end.first === null ? [] : [{ drill: end.label, week: FIRST, accuracy: end.first }]),
      { drill: end.label, week: LATEST, accuracy: end.last },
    ]),
  };
}

// Grouped by week so each band holds two dots; each drill's dots then take its card color, faded for the first week.
export function accuracySpec(colors: Colors, drills: readonly ChartDrill[]): Spec {
  const drillFills = drills.map(drill => kit.style.geom.dumbbell({ fill: colors[drill.color] }, { where: { variable: 'drill', eq: drill.label } }));
  return kit.pipe(
    kit.createSpec({ x: 'drill', y: 'accuracy', color: 'week' }),
    kit.geom.dumbbell({ dataLabels: { showDataLabels: true } }),
    kit.scale.x.discrete({ domain: drills.map(drill => drill.label) }),
    kit.scale.y.continuous({ domainMax: 100 }),
    kit.scale.color.discrete(),
    kit.coord.flip(),
    kit.config({ ...HIDE_BADGE, legend: { position: 'none' } }),
    siteStyles(
      colors,
      [
        kit.style.geom.dumbbell({ size: 14, stroke: colors.surface, strokeWidth: 2 }),
        kit.style.geom.dumbbell.connector({ stroke: colors.line, strokeWidth: 4 }),
        kit.style.dataLabel({ fontSize: 11, textColor: colors.muted }),
      ],
      [...drillFills, kit.style.geom.dumbbell({ fillAlpha: 0.35 }, { where: { variable: 'week', eq: FIRST } })]
    )
  );
}

// The engine reads a lone '-' cell as missing, even in a text column; a hyphen glyph draws the same.
export const tileKey = (key: string) => (key === '-' ? '‐' : key);

export function keyErrorData(rows: KeyErrors[]): Data {
  return {
    columns: [{ key: 'key', label: 'Key' }, { key: 'layer', label: 'Layer' }, { key: 'errorRate', label: 'Error rate', valueFormat: PERCENT }],
    rows: rows.map(({ key, layer, errorRate }) => ({ key: tileKey(key), layer, errorRate })),
  };
}

// Keys run worst first, so the eye starts where the work is.
export function keyErrorSpec(colors: Colors, keyOrder: string[]): Spec {
  return pipe(
    createSpec({ x: 'key', y: 'layer', color: 'errorRate' }),
    geom.tile(),
    scale.x.discrete({ domain: keyOrder }),
    scale.y.discrete(),
    scale.color.continuous({ range: [colors.raised, colors.peach] }),
    config({ ...HIDE_BADGE, legend: { position: 'none' }, axes: { x: { position: 'top' } } }),
    siteStyles(colors, [
      style.geom.tile({ cornerRadius: 4, stroke: colors.surface, strokeWidth: 2 }),
      style.tickLabel({ textColor: colors.ink, fontFamily: "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace", fontSize: 13 }),
      style.dataLabel({ fontSize: 10 }),
    ])
  );
}

export const MASTERY_STATES = [
  { id: 'mastered', label: 'Mastered', color: 'accent' },
  { id: 'learning', label: 'Learning', color: 'muted' },
  { id: 'new', label: 'New', color: 'line' },
] as const;

export function masteryData(rows: Mastery[], period: Resolution): Data {
  return {
    columns: [{ key: 'periodStart', label: PERIOD_HEADING[period] }, { key: 'state', label: 'State' }, { key: 'items', label: 'Keys' }],
    rows: rows.flatMap(row => MASTERY_STATES.map(state => ({ periodStart: row.periodStart, state: state.label, items: row[state.id] }))),
  };
}

export function masterySpec(colors: Colors): Spec {
  return pipe(
    createSpec({ x: 'periodStart', y: 'items', color: 'state' }),
    geom.bar({ position: 'stack' }),
    scale.x(),
    scale.y.continuous(),
    scale.color.discrete({ domain: MASTERY_STATES.map(state => state.label), range: MASTERY_STATES.map(state => colors[state.color]) }),
    config({ ...HIDE_BADGE, legend: { position: 'right', display: 'direct' }, axes: { y: { position: 'left' } } }),
    // Labels take their series color by default, and New's border grey is too dark to read as text.
    siteStyles(colors, [style.geom.bar({ cornerRadius: 3 })], [style.legend.directLabel({ textColor: colors.ink })])
  );
}

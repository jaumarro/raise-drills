import { annotation, config, createSpec, geom, pipe, scale, style, type Data, type Spec } from '@graphysdk/react';
import type { DrillAccuracy, KeyErrors, Mastery, ProseSpeed } from '../../adapters/mock-progress';
import { HIDE_BADGE, siteStyles, type Colors } from './chart-theme';
import { DRILLS } from './drills';
import { kit } from './kit';

export function speedData(rows: ProseSpeed[]): Data {
  return {
    columns: [{ key: 'weekStart', label: 'Week of' }, { key: 'wpm', label: 'Prose WPM' }],
    rows: rows.map(({ weekStart, wpm }) => ({ weekStart, wpm })),
  };
}

export type SpeedNote = { id: string; weekStart: string; text: string; edge?: boolean };

// A note on the first week grows rightwards from its point, or half of it falls off the plot.
function speedNote({ id, weekStart, text, edge }: SpeedNote, color: string) {
  const textAlign = edge ? 'left' : 'center';
  return annotation.text({
    id,
    content: { type: 'doc', content: [{ type: 'paragraph', attrs: { textAlign }, content: [{ type: 'text', text, marks: [{ type: 'textStyle', attrs: { color, fontSize: 12 } }] }] }] },
    at: { anchorType: 'observation', anchorValue: weekStart, align: 'top', offset: { y: -14, unit: 'px' } },
    width: 0.2,
    align: edge ? 'bottomLeft' : 'bottom',
  });
}

export function speedSpec(colors: Colors, notes: SpeedNote[]): Spec {
  return pipe(
    createSpec({ x: 'weekStart', y: 'wpm' }),
    geom.line(),
    geom.point({ interactive: false }),
    scale.x(),
    scale.y.continuous({ domainMin: 0 }),
    ...notes.map(note => speedNote(note, colors.muted)),
    config({ ...HIDE_BADGE, legend: { position: 'none' }, headline: { show: 'current', compareWith: 'first', size: 'large' } }),
    siteStyles(colors, [
      style.geom.line({ stroke: colors.mod, strokeWidth: 3, fillAlpha: 0.25 }),
      style.geom.point({ fill: colors.mod, stroke: colors.surface, strokeWidth: 2, size: 8 }),
    ])
  );
}

export const FIRST_WEEK = 'Week 1';

export function accuracyData(rows: DrillAccuracy[]): Data {
  const weeks = [...new Set(rows.map(row => row.weekStart))].sort();
  const lastWeek = `Week ${weeks.length}`;
  const ends = [{ week: FIRST_WEEK, weekStart: weeks[0] }, { week: lastWeek, weekStart: weeks.at(-1) }];
  const label = (id: string) => DRILLS.find(drill => drill.id === id)?.label ?? id;
  return {
    columns: [{ key: 'drill', label: 'Drill' }, { key: 'week', label: 'Week' }, { key: 'accuracy', label: 'Accuracy %' }],
    rows: ends.flatMap(({ week, weekStart }) =>
      rows.filter(row => row.weekStart === weekStart).map(row => ({ drill: label(row.drill), week, accuracy: row.accuracy }))
    ),
  };
}

// Grouped by week so each band holds two dots; each drill's dots then take its card color, faded for the first week.
export function accuracySpec(colors: Colors): Spec {
  const drillFills = DRILLS.map(drill => kit.style.geom.dumbbell({ fill: colors[drill.color] }, { where: { variable: 'drill', eq: drill.label } }));
  return kit.pipe(
    kit.createSpec({ x: 'drill', y: 'accuracy', color: 'week' }),
    kit.geom.dumbbell({ dataLabels: { showDataLabels: true } }),
    kit.scale.x.discrete({ domain: DRILLS.map(drill => drill.label) }),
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
      [...drillFills, kit.style.geom.dumbbell({ fillAlpha: 0.35 }, { where: { variable: 'week', eq: FIRST_WEEK } })]
    )
  );
}

// The engine reads a lone '-' cell as missing, even in a text column; a hyphen glyph draws the same.
export const tileKey = (key: string) => (key === '-' ? '‐' : key);

export function keyErrorData(rows: KeyErrors[]): Data {
  return {
    columns: [{ key: 'key', label: 'Key' }, { key: 'layer', label: 'Layer' }, { key: 'errorRate', label: 'Error rate %' }],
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

export function masteryData(rows: Mastery[]): Data {
  return {
    columns: [{ key: 'weekStart', label: 'Week of' }, { key: 'state', label: 'State' }, { key: 'items', label: 'Keys' }],
    rows: rows.flatMap(row => MASTERY_STATES.map(state => ({ weekStart: row.weekStart, state: state.label, items: row[state.id] }))),
  };
}

export function masterySpec(colors: Colors): Spec {
  return pipe(
    createSpec({ x: 'weekStart', y: 'items', color: 'state' }),
    geom.bar({ position: 'stack' }),
    scale.x(),
    scale.y.continuous(),
    scale.color.discrete({ domain: MASTERY_STATES.map(state => state.label), range: MASTERY_STATES.map(state => colors[state.color]) }),
    config({ ...HIDE_BADGE, legend: { position: 'bottom', align: 'center', display: 'pill' } }),
    siteStyles(colors, [style.geom.bar({ cornerRadius: 3 })])
  );
}

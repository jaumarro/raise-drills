import { config, createSpec, geom, pipe, scale, style, type Data, type Spec } from '@graphysdk/react';
import type { ProseSpeed } from '../../adapters/mock-progress';
import { HIDE_BADGE, siteStyles, type Colors } from './chart-theme';

export function speedData(rows: ProseSpeed[]): Data {
  return {
    columns: [{ key: 'weekStart', label: 'Week of' }, { key: 'wpm', label: 'Prose WPM' }],
    rows: rows.map(({ weekStart, wpm }) => ({ weekStart, wpm })),
  };
}

export function speedSpec(colors: Colors, oldWpm: number): Spec {
  return pipe(
    createSpec({ x: 'weekStart', y: 'wpm' }),
    geom.line(),
    geom.point({ interactive: false }),
    geom.rule({ id: 'old', aes: { y: { value: oldWpm } }, params: { label: 'Old keyboard', labelPosition: 'start' } }),
    scale.x(),
    scale.y.continuous({ domainMin: 0 }),
    config({ ...HIDE_BADGE, legend: { position: 'none' }, headline: { show: 'current', compareWith: 'first', size: 'medium' } }),
    siteStyles(colors, [
      style.geom.line({ stroke: colors.mod, strokeWidth: 3 }),
      style.geom.point({ fill: colors.mod, stroke: colors.surface, strokeWidth: 2, size: 8 }),
      style.geom.rule({ stroke: colors.muted, strokeWidth: 1.5, dashArray: [6, 5] }),
      style.geom.rule.label({ fontSize: 11 }),
    ])
  );
}

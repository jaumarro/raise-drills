'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import { GraphProvider, config, createSpec, geom, pipe, scale, style, styles, useGraphHistoryShortcuts, type GraphHandle, type Spec } from '@graphysdk/react';
import { EditableGraphRenderer } from '@graphysdk/react/editable';
import type { WeeklyProgress } from '../adapters/mock-progress';
import './graphy-editor.css';

type ColorScheme = 'light' | 'dark';

// Mirrors src/styles/tokens.css. Series follow the data's drill order (keys, code, navigate, chords) and the drill card colors.
const PALETTE = {
  dark: { series: ['#72f5d4', '#bda0ff', '#c6de8a', '#f2ac8e'], ink: '#f1f4f8', muted: '#929bac', line: '#2a303e', surface: '#1b212d' },
  light: { series: ['#00765f', '#7544ba', '#54761a', '#b75229'], ink: '#14202b', muted: '#586577', line: '#d6dce5', surface: '#ffffff' },
} as const;

const BODY_FONT = "'DM Sans', Arial, sans-serif";
const MONO_FONT = "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";

function buildSpec(scheme: ColorScheme): Spec {
  const colors = PALETTE[scheme];
  return pipe(
    createSpec({ x: 'week', y: 'wpm', color: 'drill' }),
    geom.line(),
    geom.point({ interactive: false }),
    scale.x(),
    scale.y(),
    scale.color.discrete({ range: [...colors.series] }),
    config({ legend: { position: 'top' }, content: { brandMark: { enabled: false } } }),
    styles({
      defaults: [
        style.graph({ alpha: 0, stroke: colors.line, strokeWidth: 1, fontFamily: BODY_FONT, textColor: colors.ink, padding: { top: 4, right: 8, bottom: 4, left: 4 } }),
        style.gridLine({ stroke: colors.line, dashArray: [] }),
        style.tickLine({ stroke: colors.line }),
        style.tickLabel({ textColor: colors.muted, fontFamily: MONO_FONT, fontSize: 11 }),
        style.axisLabel({ textColor: colors.muted }),
        style.legendItem({ textColor: colors.ink }),
        style.geom.line({ strokeWidth: 2.5 }),
        style.tooltip({ fill: colors.surface, stroke: colors.line, strokeWidth: 1 }),
      ],
    })
  );
}

// The theme lives on <html data-theme>, written by the toggle in AppShell.
function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

const readTheme = (): ColorScheme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
const serverTheme = (): ColorScheme => 'dark';

export function ProgressChart({ rows }: { rows: WeeklyProgress[] }) {
  const colorScheme = useSyncExternalStore(subscribeTheme, readTheme, serverTheme);
  return <ThemedChart key={colorScheme} rows={rows} colorScheme={colorScheme} />;
}

// Keyed on the scheme: the palette is baked into the spec, so a theme switch starts a fresh one.
function ThemedChart({ rows, colorScheme }: { rows: WeeklyProgress[]; colorScheme: ColorScheme }) {
  const [spec, setSpec] = useState<Spec>(() => buildSpec(colorScheme));
  const handleRef = useRef<GraphHandle>(null);
  useGraphHistoryShortcuts(handleRef);
  const data = {
    columns: [{ key: 'week', label: 'Week' }, { key: 'drill', label: 'Drill' }, { key: 'wpm', label: 'WPM' }],
    rows: rows.map(({ week, drill, wpm }) => ({ week, drill, wpm })),
  };
  return (
    <figure className="progress-chart">
      <figcaption>Words per minute per drill</figcaption>
      <div className="progress-chart-plot">
        <GraphProvider data={data} spec={spec} onSpecChange={setSpec} handleRef={handleRef} colorScheme={colorScheme} telemetry={false}>
          <EditableGraphRenderer mode="point-and-edit" />
        </GraphProvider>
      </div>
    </figure>
  );
}

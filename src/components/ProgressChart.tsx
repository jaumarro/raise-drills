'use client';

import { useSyncExternalStore } from 'react';
import { GraphProvider, GraphRenderer, config, createSpec, geom, pipe, scale } from '@graphysdk/react';
import type { WeeklyProgress } from '../adapters/mock-progress';

type ColorScheme = 'light' | 'dark';

const spec = pipe(
  createSpec({ x: 'week', y: 'wpm', color: 'drill' }),
  geom.line(),
  geom.point({ interactive: false }),
  scale.x(),
  scale.y(),
  scale.color.discrete(),
  config({ legend: { position: 'top' } })
);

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
  const data = {
    columns: [{ key: 'week', label: 'Week' }, { key: 'drill', label: 'Drill' }, { key: 'wpm', label: 'WPM' }],
    rows: rows.map(({ week, drill, wpm }) => ({ week, drill, wpm })),
  };
  return (
    <figure className="progress-chart">
      <figcaption>Words per minute per drill</figcaption>
      <div className="progress-chart-plot">
        <GraphProvider data={data} spec={spec} colorScheme={colorScheme} telemetry={false}>
          <GraphRenderer />
        </GraphProvider>
      </div>
    </figure>
  );
}

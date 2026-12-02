'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import { GraphProvider, config, createSpec, geom, pipe, scale, useGraphHistoryShortcuts, type GraphHandle, type Spec } from '@graphysdk/react';
import { EditableGraphRenderer } from '@graphysdk/react/editable';
import type { WeeklyProgress } from '../adapters/mock-progress';
import './graphy-editor.css';

type ColorScheme = 'light' | 'dark';

const initialSpec = pipe(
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
  const [spec, setSpec] = useState<Spec>(initialSpec);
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

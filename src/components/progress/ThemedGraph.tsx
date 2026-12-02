'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { GraphRenderer, type Data, type Spec } from '@graphysdk/react';
import { PALETTE, type ColorScheme, type Colors } from './chart-theme';
import { kit } from './kit';

// The theme lives on <html data-theme>, written by the toggle in AppShell.
function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

const readTheme = (): ColorScheme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
const serverTheme = (): ColorScheme => 'dark';

type Props = { data: Data; buildSpec: (colors: Colors) => Spec; headline?: boolean };

export function ThemedGraph({ data, buildSpec, headline = false }: Props) {
  const colorScheme = useSyncExternalStore(subscribeTheme, readTheme, serverTheme);
  const spec = useMemo(() => buildSpec(PALETTE[colorScheme]), [buildSpec, colorScheme]);
  const className = headline ? 'progress-chart-plot has-headline' : 'progress-chart-plot';
  return (
    <div className={className}>
      <kit.GraphProvider data={data} spec={spec} colorScheme={colorScheme} telemetry={false}>
        <GraphRenderer />
      </kit.GraphProvider>
    </div>
  );
}

import type { Metadata } from 'next';
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import './globals.css';
import { LayoutProvider } from '../components/LayoutProvider';
import { AppShell } from '../components/AppShell';

export const metadata: Metadata = {
  title: { default: 'Raise Drills — Make it muscle memory', template: '%s · Raise Drills' },
  description: 'Find your flow on Dygma Raise 2. A keyboard-first trainer built around your own Bazecor layout. Independent, educational, and saved locally.',
};
const themeScript = `(function(){try{var t=localStorage.getItem('raise.theme.v1')||'system';document.documentElement.dataset.theme=t==='light'||t==='dark'?t:matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';}catch(e){document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';}})()`;
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html: themeScript}} /></head><body><LayoutProvider><AppShell>{children}</AppShell></LayoutProvider></body></html>;
}

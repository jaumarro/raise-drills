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
import { AUTHOR, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from './site';
import { Analytics } from '@vercel/analytics/next';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Raise Drills: practice drills for the Dygma Raise 2', template: '%s · Raise Drills' },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [AUTHOR],
  creator: AUTHOR.name,
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en', title: 'Raise Drills: practice drills for the Dygma Raise 2', description: SITE_DESCRIPTION },
  twitter: { card: 'summary_large_image' },
};
const themeScript = `(function(){try{var t=localStorage.getItem('raise.theme.v1')||'system';document.documentElement.dataset.theme=t==='light'||t==='dark'?t:matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';}catch(e){document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';}})()`;
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html: themeScript}} /></head><body><LayoutProvider><AppShell>{children}</AppShell></LayoutProvider><Analytics /></body></html>;
}

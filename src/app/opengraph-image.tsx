import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const alt = 'Raise Drills: practice drills for the Dygma Raise 2, on your own layout';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const BG = '#0c0e13';
const INK = '#f1f4f8';
const MUTED = '#929bac';
const ACCENT = '#72f5d4';
const HALF = 'M6 19h21a2 2 0 0 1 2 2v23a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2v-6H6a2 2 0 0 1-2-2V21a2 2 0 0 1 2-2z';
const DRILLS = ['Keys', 'Sentences', 'Symbols', 'Cursor', 'Shortcuts'];

// The image renderer reads woff but not woff2.
const font = (pkg: string, file: string) => readFile(join(process.cwd(), 'node_modules/@fontsource', pkg, 'files', file));

export default async function Image() {
  const [display, body] = await Promise.all([
    font('space-grotesk', 'space-grotesk-latin-700-normal.woff'),
    font('dm-sans', 'dm-sans-latin-400-normal.woff'),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: BG, color: INK, fontFamily: 'DM Sans' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <svg width="72" height="72" viewBox="0 0 64 64" fill="none" stroke={ACCENT} strokeWidth="2.5" strokeLinejoin="round">
            <path d={HALF} transform="translate(33 0) scale(-1 1) rotate(-6 17 32)" />
            <path d={HALF} transform="translate(31 0) rotate(-6 17 32)" />
          </svg>
          <span style={{ fontFamily: 'Space Grotesk', fontSize: 40 }}>Raise Drills</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <span style={{ fontFamily: 'Space Grotesk', fontSize: 84, lineHeight: 1.02, letterSpacing: '-0.04em' }}>New Raise 2? Feeling slow on it is normal.</span>
          <span style={{ fontSize: 32, color: MUTED }}>Short drills on your own Bazecor layout. Free, in your browser.</span>
        </div>
        <div style={{ display: 'flex', gap: 14 }}>
          {DRILLS.map(drill => (
            <span key={drill} style={{ fontSize: 24, color: ACCENT, border: `2px solid ${ACCENT}`, borderRadius: 10, padding: '8px 18px' }}>{drill}</span>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Space Grotesk', data: display, style: 'normal', weight: 700 },
        { name: 'DM Sans', data: body, style: 'normal', weight: 400 },
      ],
    },
  );
}

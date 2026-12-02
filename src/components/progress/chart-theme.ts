import { style, styles } from '@graphysdk/react';

export type ColorScheme = 'light' | 'dark';

// Mirrors src/styles/tokens.css. Drills keep their card colors: keys accent, code hold, navigate lime, chords peach, prose mod.
export const PALETTE = {
  dark: {
    ink: '#f1f4f8', muted: '#929bac', line: '#2a303e', surface: '#12161e', raised: '#1b212d',
    accent: '#72f5d4', hold: '#bda0ff', lime: '#c6de8a', peach: '#f2ac8e', mod: '#f7c57d',
  },
  light: {
    ink: '#14202b', muted: '#586577', line: '#d6dce5', surface: '#ffffff', raised: '#ebeff4',
    accent: '#00765f', hold: '#7544ba', lime: '#54761a', peach: '#b75229', mod: '#995e0e',
  },
} as const;

export type Colors = (typeof PALETTE)[ColorScheme];

const BODY_FONT = "'DM Sans', Arial, sans-serif";
const MONO_FONT = "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";

type StyleEntry = NonNullable<Parameters<typeof styles>[0]['defaults']>[number];

export function siteStyles(colors: Colors, entries: StyleEntry[] = [], overrides: StyleEntry[] = []) {
  return styles({
    overrides,
    defaults: [
      style.graph({ alpha: 0, strokeWidth: 0,fontFamily: BODY_FONT, textColor: colors.ink, padding: { top: 20, right: 28, bottom: 16, left: 28 } }),
      style.gridLine({ stroke: colors.line, dashArray: [] }),
      style.tickLine({ stroke: colors.line }),
      style.tickLabel({ textColor: colors.muted, fontFamily: MONO_FONT, fontSize: 11 }),
      style.axisLabel({ textColor: colors.muted }),
      style.legend.item({ textColor: colors.ink }),
      style.headline.item.trendUp({ textColor: colors.accent }),
      style.headline.item.trendDown({ textColor: colors.peach }),
      style.headline.item.trendFlat({ textColor: colors.muted }),
      style.tooltip({ fill: colors.raised, stroke: colors.line, strokeWidth: 1 }),
      ...entries,
    ],
  });
}

export const HIDE_BADGE = { content: { graphyBadge: { visible: false } } } as const;

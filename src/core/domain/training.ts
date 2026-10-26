export type DrillMode = 'keys' | 'code' | 'nav' | 'chords';
export type Drill = { id: DrillMode; name: string; description: string; tag: string; hotkey: string };
export const DRILLS: readonly Drill[] = [
  { id: 'keys', name: 'Find your keys', description: 'Build muscle memory. Meet every key, layer, and thumb cluster.', tag: 'THE FOUNDATIONS', hotkey: '1' },
  { id: 'code', name: 'Find your flow', description: 'Turn tricky symbols into second nature with real code snippets.', tag: 'CODE & SYMBOLS', hotkey: '2' },
  { id: 'nav', name: 'Make your moves', description: 'Jump words, cross lines, and get exactly where you want to go.', tag: 'NAVIGATION', hotkey: '3' },
  { id: 'chords', name: 'Play the chords', description: 'Put powerful editor and terminal shortcuts at your fingertips.', tag: 'SHORTCUTS', hotkey: '4' },
];

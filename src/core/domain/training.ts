export type DrillMode = 'keys' | 'code' | 'nav' | 'chords';
export type Drill = { id: DrillMode; name: string; description: string; tag: string; hotkey: string };
export const DRILLS: readonly Drill[] = [
  { id: 'keys', name: 'Find your keys', description: 'One key at a time, including symbols on other layers and the thumb keys.', tag: 'KEYS', hotkey: '1' },
  { id: 'code', name: 'Type symbols', description: 'Real lines of code with brackets, quotes and operators.', tag: 'CODE', hotkey: '2' },
  { id: 'nav', name: 'Move the cursor', description: 'Reach a target with arrows, word jumps and line jumps.', tag: 'NAVIGATE', hotkey: '3' },
  { id: 'chords', name: 'Learn shortcuts', description: 'Common editor and terminal shortcuts, one combo at a time.', tag: 'CHORDS', hotkey: '4' },
];

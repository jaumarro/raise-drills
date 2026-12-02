export function detectPlatform(nav) {
  const name = (nav?.userAgentData?.platform || nav?.platform || '').toLowerCase();
  if (/mac|iphone|ipad/.test(name)) return 'mac';
  if (/win/.test(name)) return 'windows';
  return 'linux';
}

const MODS = '⌃⌥⇧⌘';

function canonical(step) {
  let i = 0;
  while (i < step.length && MODS.includes(step[i])) i++;
  const mods = [...MODS].filter(m => step.slice(0, i).includes(m)).join('');
  return mods + step.slice(i);
}

// Chords the browser or the OS acts on before the page can cancel them.
const PC_RESERVED = ['⌃N', '⌃⇧N', '⌃T', '⌃⇧T', '⌃W', '⌃⇧W', '⌃Tab', '⌃⇧Tab', '⌃PgUp', '⌃PgDn', '⌥F4', '⌃⇧Esc'];
const RESERVED = {
  mac: ['⌘N', '⌘⇧N', '⌘T', '⌘⇧T', '⌘W', '⌘⇧W', '⌘Q', '⌘H', '⌘M', '⌘L', '⌘Tab', '⌘Space', '⌃↑', '⌃↓', '⌃←', '⌃→'],
  windows: PC_RESERVED,
  linux: [...PC_RESERVED, '⌃⌥L', '⌃⌥T', '⌃⌥↑', '⌃⌥↓', '⌃⌥←', '⌃⌥→'],
};

// Single keys the keys drill never asks for. Tab, Escape and F6 move browser focus; F11 is Show Desktop on macOS.
export function reservedKeyCodes(platform) {
  return platform === 'mac' ? ['Tab', 'Escape', 'F6', 'F11'] : ['Tab', 'Escape', 'F6'];
}

export function isReserved(platform, step) {
  return RESERVED[platform].some(chord => canonical(chord) === canonical(step));
}

// JetBrains default keymaps: [action, macOS, Windows/Linux].
const EDITOR = [
  ['Find action', '⌘⇧A', '⌃⇧A'], ['Go to file', '⌘⇧O', '⌃⇧N'], ['Go to class', '⌘O', '⌃N'], ['Go to symbol', '⌘⌥O', '⌃⌥⇧N'],
  ['Recent files', '⌘E', '⌃E'], ['Go to declaration', '⌘B', '⌃B'], ['Reformat code', '⌘⌥L', '⌃⌥L'], ['Show intentions', '⌥Enter', '⌥Enter'],
  ['Duplicate line', '⌘D', '⌃D'], ['Toggle comment', '⌘/', '⌃/'], ['Find in files', '⌘⇧F', '⌃⇧F'],
  ['Replace in files', '⌘⇧R', '⌃⇧R'], ['Run', '⌃R', '⇧F10'], ['Debug', '⌃D', '⇧F9'], ['Terminal', '⌥F12', '⌥F12'],
  ['File structure', '⌘F12', '⌃F12'], ['Move line up', '⇧⌥↑', '⇧⌥↑'], ['Move line down', '⇧⌥↓', '⇧⌥↓'], ['Extend selection', '⌥↑', '⌃W'],
  ['Complete statement', '⌘⇧Enter', '⌃⇧Enter'], ['Delete line', '⌘Bksp', '⌃Y'], ['Add next occurrence', '⌃G', '⌥J'], ['Optimize imports', '⌃⌥O', '⌃⌥O'],
  ['Go to line', '⌘L', '⌃G'], ['Quick docs', 'F1', '⌃Q'], ['Parameter info', '⌘P', '⌃P'], ['Next error', 'F2', 'F2'],
];

const SHELL = [
  ['terminal', 'Line start', '⌃A'], ['terminal', 'Line end', '⌃E'], ['terminal', 'Cut to line start', '⌃U'], ['terminal', 'Cut to line end', '⌃K'],
  ['terminal', 'Delete word back', '⌃W'], ['terminal', 'History search', '⌃R'], ['terminal', 'Clear screen', '⌃L'], ['terminal', 'Interrupt', '⌃C'],
  ['terminal', 'End of input', '⌃D'], ['terminal', 'Suspend', '⌃Z'], ['terminal', 'Word back', '⌥B'], ['terminal', 'Word forward', '⌥F'],
  ['terminal', 'Delete word forward', '⌥D'], ['terminal', 'Last argument', '⌥.'], ['terminal', 'Previous command', '⌃P'], ['terminal', 'Undo', '⌃⇧-'],
  ['tmux', 'Split vertical', '⌃B', '⇧5'], ['tmux', 'Split horizontal', '⌃B', "⇧'"], ['tmux', 'Next pane', '⌃B', 'O'], ['tmux', 'Zoom pane', '⌃B', 'Z'], ['tmux', 'New window', '⌃B', 'C'],
];

export function chordsFor(platform) {
  const editor = EDITOR.map(([desc, mac, pc]) => ['editor', desc, platform === 'mac' ? mac : pc]);
  return [...editor, ...SHELL].filter(([, , ...steps]) => !steps.some(step => isReserved(platform, step)));
}

const PC_NAMES = { '⌃': 'Ctrl+', '⌥': 'Alt+', '⇧': 'Shift+' };

export function chordLabel(platform, step) {
  if (platform === 'mac') return step;
  let i = 0, label = '';
  while (i < step.length && PC_NAMES[step[i]]) label += PC_NAMES[step[i++]];
  return label + step.slice(i);
}

// How each system moves the caret by word, by line and to the ends of the text.
export function editingKeys(platform) {
  if (platform === 'mac') {
    return { word: 'alt', line: 'meta', documentStart: 'meta+ArrowUp', documentEnd: 'meta+ArrowDown', hint: 'Arrows, ⌥ word jumps, ⌘ line and document jumps, Home/End, PgUp/PgDn.' };
  }
  return { word: 'ctrl', line: null, documentStart: 'ctrl+Home', documentEnd: 'ctrl+End', hint: 'Arrows, Ctrl word jumps, Home/End for lines, Ctrl+Home/End for the whole text, PgUp/PgDn.' };
}

// Windows reports AltGr as Ctrl+Alt, which would hide characters like @ { [ on ISO layouts.
export function heldModifiers(e) {
  const altGraph = e.getModifierState?.('AltGraph') === true;
  return { ctrl: e.ctrlKey && !altGraph, alt: e.altKey && !altGraph, meta: e.metaKey };
}

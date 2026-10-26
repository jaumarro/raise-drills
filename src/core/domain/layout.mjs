export const MAX_EXPORT_BYTES = 2 * 1024 * 1024;

const EXPECTED_ROWS = {
  left: [
    [0, 1, 2, 3, 4, 5, 6],
    [16, 17, 18, 19, 20, 21, 22],
    [32, 33, 34, 35, 36, 37, 38],
    [48, 49, 50, 51, 52, 53, 54],
    [64, 65, 66, 67, 68, 69, 70, 71],
  ],
  right: [
    [9, 10, 11, 12, 13, 14, 15],
    [24, 25, 26, 27, 28, 29, 30, 31],
    [41, 42, 43, 44, 45, 46, 47],
    [57, 58, 59, 60, 61, 62, 63],
    [72, 73, 74, 75, 76, 77, 78, 79],
  ],
};

function fail(message) {
  throw new Error(message);
}

function commandMap(backup) {
  const commands = new Map();
  for (const item of backup) {
    if (!item || typeof item !== 'object' || Array.isArray(item) || typeof item.command !== 'string') {
      fail('The Bazecor backup contains a malformed command.');
    }
    if (commands.has(item.command)) fail(`The Bazecor backup contains duplicate ${item.command} commands.`);
    commands.set(item.command, item.data);
  }
  return commands;
}

function validateMatrix(matrix, variant) {
  if (!matrix || typeof matrix !== 'object' || matrix.rows !== 5 || matrix.columns !== 16) {
    fail('The Raise 2 keyboard matrix is missing or invalid.');
  }

  const seen = new Set();
  for (const side of ['left', 'right']) {
    if (!Array.isArray(matrix[side]) || matrix[side].length !== 5) {
      fail('The Raise 2 keyboard matrix must contain five rows on each side.');
    }
    matrix[side].forEach((row, rowIndex) => {
      if (!Array.isArray(row)) fail('The keyboard matrix contains an invalid row.');
      const expected = EXPECTED_ROWS[side][rowIndex];
      const allowed = new Set(expected);
      const required = variant === 'ANSI' && side === 'left' && rowIndex === 3
        ? expected.filter(position => position !== 49)
        : expected;
      if (row.length < required.length || row.length > expected.length) {
        fail('The keyboard matrix is incomplete for a Raise 2.');
      }
      for (const position of row) {
        if (!Number.isInteger(position) || !allowed.has(position) || seen.has(position)) {
          fail('The keyboard matrix contains invalid or duplicate positions.');
        }
        seen.add(position);
      }
      if (required.some(position => !seen.has(position))) {
        fail('The keyboard matrix is incomplete for a Raise 2.');
      }
    });
  }
}

function variantFor(info) {
  const type = info.keyboardType;
  if (type !== undefined && (typeof type !== 'string' || !/^(ansi|iso)$/i.test(type.trim()))) {
    fail('The Raise 2 keyboard type must be ISO or ANSI.');
  }
  if (typeof type === 'string') return type.trim().toUpperCase();
  return /\bansi\b/i.test(info.displayName) ? 'ANSI' : 'ISO';
}

function parseDefaultLayer(value, layerCount) {
  const text = typeof value === 'number' ? String(value) : value;
  if (typeof text !== 'string' || !/^\d+$/.test(text.trim())) {
    fail('The Bazecor default layer is missing or invalid.');
  }
  const layer = Number(text.trim());
  if (!Number.isSafeInteger(layer) || layer < 0 || layer >= layerCount) {
    fail('The default layer is outside this keymap.');
  }
  return layer;
}

export function validateExport(json) {
  if (!json || typeof json !== 'object' || Array.isArray(json)) fail('Choose a Bazecor JSON backup.');
  if (!json.neuron || typeof json.neuron !== 'object' || Array.isArray(json.neuron)) {
    fail('The export is missing Bazecor device information.');
  }

  const device = json.neuron.device;
  const info = device?.info;
  const model = info?.displayName;
  if (typeof model !== 'string' || !/\braise\s*2\b/i.test(model)) {
    fail('This version supports Dygma Raise 2 only. Export a Raise 2 backup from Bazecor.');
  }
  if (model.length > 120) fail('The keyboard model name is too long.');
  const variant = variantFor(info);
  validateMatrix(device.keyboard, variant);

  if (!Array.isArray(json.backup)) fail('No Bazecor backup commands found.');
  const commands = commandMap(json.backup);
  const rawKeymap = commands.get('keymap.custom');
  if (typeof rawKeymap !== 'string' || !rawKeymap.trim()) fail('The export is missing keymap.custom.');
  if (!/^[\d\s]+$/.test(rawKeymap)) fail('The keymap must contain numeric keycodes.');
  const keys = rawKeymap.trim().split(/\s+/).map(Number);
  if (keys.length > 800 || keys.length % 80 !== 0 || keys.some(value => !Number.isInteger(value) || value < 0 || value > 65535)) {
    fail('The keymap must contain complete layers of 80 valid keycodes (up to 10 layers).');
  }
  if (!keys.some(value => value !== 0 && value !== 65535)) fail('This layout has no assigned keys.');

  const layerCount = keys.length / 80;
  const defaultLayer = parseDefaultLayer(commands.get('settings.defaultLayer'), layerCount);
  const layerMetadata = json.neuron.layers;
  if (!Array.isArray(layerMetadata) || layerMetadata.length < layerCount) {
    fail('The export does not describe every keymap layer.');
  }
  for (let index = 0; index < layerCount; index += 1) {
    const layer = layerMetadata[index];
    if (!layer || typeof layer !== 'object' || typeof layer.name !== 'string' || layer.name.length > 100) {
      fail('Layer names must be text of at most 100 characters.');
    }
  }
  if (json.neuron.name !== undefined && (typeof json.neuron.name !== 'string' || json.neuron.name.length > 120)) {
    fail('The keyboard name must be text of at most 120 characters.');
  }
  for (const name of ['superkeys.map', 'macros.map']) {
    const value = commands.get(name);
    if (value !== undefined && (typeof value !== 'string' || !/^[\d\s]*$/.test(value))) {
      fail(`${name} must contain numeric keycodes.`);
    }
  }

  const layers = Array.from({ length: layerCount }, (_, index) => ({
    name: layerMetadata[index].name || `L${index + 1}`,
    used: keys.slice(index * 80, (index + 1) * 80).some(value => value !== 0 && value !== 65535),
  }));
  return {
    name: json.neuron.name || 'My Raise 2',
    model,
    layers,
    variant,
    defaultLayer,
  };
}

export function parseExport(text) {
  if (typeof text !== 'string') fail('Choose a Bazecor JSON backup.');
  if (new TextEncoder().encode(text).length > MAX_EXPORT_BYTES) fail('Choose a JSON export smaller than 2 MB.');
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    fail('This file is not valid JSON. Choose a backup exported from Bazecor.');
  }
  validateExport(json);
  return json;
}

export function describeExport(json) {
  return validateExport(json);
}

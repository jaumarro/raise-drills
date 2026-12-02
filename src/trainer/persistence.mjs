const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const finite = (value, fallback = 0) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;

export function sanitizeStats(value) {
  const clean = {};
  if (!record(value)) return clean;
  for (const mode of ['keys', 'prose', 'code', 'nav', 'chords']) {
    if (!record(value[mode])) continue;
    clean[mode] = Object.create(null);
    for (const [id, entry] of Object.entries(value[mode])) {
      if (!record(entry)) continue;
      const seen = Math.floor(finite(entry.seen));
      clean[mode][id] = {
        box: Math.min(4, Math.floor(finite(entry.box))),
        seen,
        err: Math.min(seen, Math.floor(finite(entry.err))),
        lat: finite(entry.lat),
      };
    }
  }
  return clean;
}

export function sanitizePrefs(value) {
  if (!record(value)) return {};
  const clean = {};
  if (Array.isArray(value.langs)) clean.langs = value.langs.filter(lang => typeof lang === 'string');
  if (typeof value.os === 'string') clean.os = value.os;
  if (['iso', 'ansi', 'auto'].includes(value.variant)) clean.variant = value.variant;
  clean.learned = Object.create(null);
  if (record(value.learned)) {
    for (const [code, glyph] of Object.entries(value.learned)) {
      if (/^(Key[A-Z]|Digit[0-9]|Numpad[A-Za-z0-9]+|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Backquote|Comma|Period|Slash|IntlBackslash)$/.test(code) && typeof glyph === 'string' && [...glyph].length === 1) clean.learned[code] = glyph;
    }
  }
  return clean;
}

export function layoutSignature(data) {
  if (!record(data) || !Array.isArray(data.backup)) return '';
  const command = name => {
    const value = data.backup.find(item => item?.command === name)?.data;
    return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;
  };
  return JSON.stringify({
    model: data.neuron?.device?.info?.displayName,
    variant: data.neuron?.device?.info?.keyboardType,
    matrix: data.neuron?.device?.keyboard,
    keys: command('keymap.custom'),
    defaultLayer: command('settings.defaultLayer'),
    superkeys: command('superkeys.map'),
    macros: command('macros.map'),
  });
}

import { parseExport, validateExport } from '../core/domain/layout.mjs';
import { HISTORY_KEY } from '../core/domain/history.mjs';

export const LAYOUT_KEY = 'raise.layout.v1';
export const META_KEY = 'raise.layout.meta.v1';
export const PREFS_KEY = 'raise.prefs.v1';
export const STATS_KEY = 'raise.stats.v1';

export type LayoutRecord = {
  data: ReturnType<typeof parseExport>;
  filename: string;
  savedAt: string | null;
  sessionOnly?: boolean;
  demo?: boolean;
  raw?: string;
};

export type LoadLayoutResult = { record: LayoutRecord | null; error: string | null };

function browserStorage(): Storage {
  if (typeof window === 'undefined') throw new Error('Browser storage is not available.');
  return window.localStorage;
}

function safeFilename(filename: string): string {
  const value = filename.trim().slice(0, 240);
  return value || 'Bazecor export.json';
}

function restore(storage: Storage, key: string, value: string | null) {
  try {
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
  } catch {
    // The caller already reports that persistence is unavailable.
  }
}

function withoutLayoutPreferences(raw: string | null): string | null {
  if (raw === null) return null;
  let preferences: Record<string, unknown>;
  try {
    const parsed = JSON.parse(raw);
    preferences = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    preferences = {};
  }
  delete preferences.thumbMap;
  delete preferences.learned;
  delete preferences.shape;
  delete preferences.variant;
  return JSON.stringify(preferences);
}

export function loadLayout(): LoadLayoutResult {
  let raw: string | null;
  try {
    raw = browserStorage().getItem(LAYOUT_KEY);
  } catch {
    return { record: null, error: 'Browser storage is unavailable. You can still import a layout for this session.' };
  }
  if (!raw) return { record: null, error: null };

  try {
    const data = parseExport(raw);
    let meta: { filename?: unknown; savedAt?: unknown } = {};
    try {
      const candidate = JSON.parse(browserStorage().getItem(META_KEY) || '{}');
      if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) meta = candidate;
    } catch {
      // Old records did not have metadata; the layout itself remains usable.
    }
    return {
      record: {
        data,
        raw,
        filename: typeof meta.filename === 'string' ? safeFilename(meta.filename) : 'Saved Bazecor export',
        savedAt: typeof meta.savedAt === 'string' && !Number.isNaN(Date.parse(meta.savedAt)) ? meta.savedAt : null,
      },
      error: null,
    };
  } catch {
    return { record: null, error: 'The saved layout is damaged or unsupported and was ignored. Import a fresh Bazecor backup.' };
  }
}

export function saveLayout(raw: string, filename: string): LayoutRecord {
  const data = parseExport(raw);
  validateExport(data);
  const storage = browserStorage();
  const savedAt = new Date().toISOString();
  const metadata = JSON.stringify({ filename: safeFilename(filename), savedAt });
  const previous = {
    layout: storage.getItem(LAYOUT_KEY),
    meta: storage.getItem(META_KEY),
    prefs: storage.getItem(PREFS_KEY),
  };

  try {
    storage.setItem(LAYOUT_KEY, raw);
    storage.setItem(META_KEY, metadata);
    const preferences = withoutLayoutPreferences(previous.prefs);
    if (preferences === null) storage.removeItem(PREFS_KEY);
    else storage.setItem(PREFS_KEY, preferences);
  } catch {
    restore(storage, LAYOUT_KEY, previous.layout);
    restore(storage, META_KEY, previous.meta);
    restore(storage, PREFS_KEY, previous.prefs);
    throw new Error('This browser could not save the layout. It is available for this session only.');
  }

  return { data, raw, filename: safeFilename(filename), savedAt };
}

export function removeSavedLayout() {
  const storage = browserStorage();
  const preferences = withoutLayoutPreferences(storage.getItem(PREFS_KEY));
  storage.removeItem(LAYOUT_KEY);
  storage.removeItem(META_KEY);
  if (preferences === null) storage.removeItem(PREFS_KEY);
  else storage.setItem(PREFS_KEY, preferences);
}

export function removeCorruptLayout() {
  try {
    const storage = browserStorage();
    storage.removeItem(LAYOUT_KEY);
    storage.removeItem(META_KEY);
  } catch {
    // Loading already returned a useful storage error.
  }
}

export function clearPracticeProgress() {
  const storage = browserStorage();
  storage.removeItem(STATS_KEY);
  storage.removeItem(HISTORY_KEY);
}

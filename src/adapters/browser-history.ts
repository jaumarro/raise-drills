import { HISTORY_KEY, emptyHistory, sanitizeHistory, type History } from '../core/domain/history.mjs';

let cachedRaw: string | null | undefined;
let cachedHistory: History = emptyHistory();

function storedRaw(): string | null {
  try {
    return window.localStorage.getItem(HISTORY_KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): History {
  if (raw === null) return emptyHistory();
  try {
    return sanitizeHistory(JSON.parse(raw));
  } catch {
    return emptyHistory();
  }
}

// useSyncExternalStore needs the same object back while storage is unchanged.
export function readHistory(): History {
  const raw = storedRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedHistory = parse(raw);
  }
  return cachedHistory;
}

/** Another tab practising writes the store; clearing practice data fires `raise:stats-cleared` in this one. */
export function subscribeHistory(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === HISTORY_KEY || event.key === null) onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener('raise:stats-cleared', onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('raise:stats-cleared', onChange);
  };
}

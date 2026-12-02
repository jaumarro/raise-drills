// Practice history in weekly buckets rather than raw events, so a year of use stays a few KB in local storage.
export const HISTORY_KEY = 'raise.history.v1';
export const HISTORY_DRILLS = ['keys', 'prose', 'code', 'navigate', 'chords'];
const MAX_WEEKS = 104;

// Geometric buckets from 100 ms to about two minutes. A median needs the spread of times; a running mean would not give it.
const BUCKET_FLOOR_MS = 100;
const BUCKET_RATIO = 1.15;
const BUCKETS = 52;

/** @typedef {{ done: number, errors: number, times: number[] }} DrillWeek */
/** @typedef {{ key: string, layer: string, presses: number, errors: number }} KeyTally */
/** @typedef {{ new: number, learning: number, mastered: number }} MasteryCount */
/** @typedef {{ drills: Record<string, DrillWeek>, keys: Record<string, KeyTally>, mastery: MasteryCount | null }} HistoryWeek */
/** @typedef {{ weeks: Record<string, HistoryWeek> }} History */

/** @returns {History} */
export function emptyHistory() {
  return { weeks: {} };
}

const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');

/** The Monday of the local week holding `date`, as YYYY-MM-DD. */
export function historyWeekStart(/** @type {Date} */ date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));
  return `${monday.getFullYear()}-${pad(monday.getMonth() + 1)}-${pad(monday.getDate())}`;
}

function timeBucket(/** @type {number} */ ms) {
  if (!(ms > BUCKET_FLOOR_MS)) return 0;
  return Math.min(BUCKETS - 1, Math.floor(Math.log(ms / BUCKET_FLOOR_MS) / Math.log(BUCKET_RATIO)));
}

/** @returns {HistoryWeek} */
function weekAt(/** @type {History} */ history, /** @type {Date} */ at) {
  const key = historyWeekStart(at);
  if (!history.weeks[key]) {
    history.weeks[key] = { drills: {}, keys: {}, mastery: null };
    const stale = Object.keys(history.weeks).sort().slice(0, -MAX_WEEKS);
    for (const old of stale) delete history.weeks[old];
  }
  return history.weeks[key];
}

/** One finished item: a key, a line, a move or a chord. `errors` counts the misses on the way to it. */
export function logDrillResult(/** @type {History} */ history, /** @type {string} */ drill, /** @type {{ ms: number, errors: number, at: Date }} */ result) {
  if (!HISTORY_DRILLS.includes(drill)) return history;
  const week = weekAt(history, result.at);
  const tally = (week.drills[drill] ??= { done: 0, errors: 0, times: new Array(BUCKETS).fill(0) });
  tally.done++;
  tally.errors += Math.max(0, Math.floor(result.errors));
  tally.times[timeBucket(result.ms)]++;
  return history;
}

/** One press in the keys drill, right or wrong, on the layer that drill asked for. */
export function logKeyPress(/** @type {History} */ history, /** @type {{ key: string, layer: string, ok: boolean, at: Date }} */ press) {
  const week = weekAt(history, press.at);
  const id = `${press.layer}\t${press.key}`;
  const tally = (week.keys[id] ??= { key: press.key, layer: press.layer, presses: 0, errors: 0 });
  tally.presses++;
  if (!press.ok) tally.errors++;
  return history;
}

/** The latest Leitner state of the drillable keys; each week keeps its last snapshot. */
export function logMastery(/** @type {History} */ history, /** @type {MasteryCount} */ counts, /** @type {Date} */ at) {
  weekAt(history, at).mastery = { new: counts.new, learning: counts.learning, mastered: counts.mastered };
  return history;
}

/** @returns {Record<string, unknown> | null} */
const asRecord = (/** @type {unknown} */ value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? /** @type {Record<string, unknown>} */ (value) : null;
const count = (/** @type {unknown} */ value) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0);
const WEEK_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** @returns {DrillWeek} */
function cleanDrill(/** @type {Record<string, unknown>} */ tally) {
  const raw = Array.isArray(tally.times) ? tally.times : [];
  const times = Array.from({ length: BUCKETS }, (_, index) => count(raw[index]));
  return { done: count(tally.done), errors: count(tally.errors), times };
}

/** @returns {HistoryWeek} */
function cleanWeek(/** @type {Record<string, unknown>} */ week) {
  /** @type {HistoryWeek} */
  const out = { drills: {}, keys: {}, mastery: null };
  for (const [drill, raw] of Object.entries(asRecord(week.drills) ?? {})) {
    const tally = asRecord(raw);
    if (tally && HISTORY_DRILLS.includes(drill)) out.drills[drill] = cleanDrill(tally);
  }
  for (const [id, raw] of Object.entries(asRecord(week.keys) ?? {})) {
    const tally = asRecord(raw);
    if (!tally || typeof tally.key !== 'string' || typeof tally.layer !== 'string') continue;
    const presses = count(tally.presses);
    out.keys[id] = { key: tally.key, layer: tally.layer, presses, errors: Math.min(presses, count(tally.errors)) };
  }
  const mastery = asRecord(week.mastery);
  if (mastery) out.mastery = { new: count(mastery.new), learning: count(mastery.learning), mastered: count(mastery.mastered) };
  return out;
}

/** @returns {History} */
export function sanitizeHistory(/** @type {unknown} */ value) {
  const clean = emptyHistory();
  const weeks = Object.entries(asRecord(asRecord(value)?.weeks) ?? {}).sort(([a], [b]) => a.localeCompare(b)).slice(-MAX_WEEKS);
  for (const [key, raw] of weeks) {
    const week = asRecord(raw);
    if (week && WEEK_KEY.test(key)) clean.weeks[key] = cleanWeek(week);
  }
  return clean;
}

/** The median of a bucketed week, at the geometric middle of the bucket it falls in. */
export function medianTime(/** @type {number[]} */ times) {
  const total = times.reduce((sum, n) => sum + n, 0);
  if (!total) return 0;
  let seen = 0;
  const index = times.findIndex(n => (seen += n) >= total / 2);
  return Math.round(BUCKET_FLOOR_MS * BUCKET_RATIO ** (index + 0.5));
}

const sortedWeeks = (/** @type {History} */ history) => Object.keys(history.weeks).sort();
const round1 = (/** @type {number} */ n) => Math.round(n * 10) / 10;

export function speedRows(/** @type {History} */ history) {
  return sortedWeeks(history).flatMap(weekStart =>
    Object.entries(history.weeks[weekStart].drills)
      .filter(([, tally]) => tally.done > 0)
      .map(([drill, tally]) => ({ weekStart, drill, medianMs: medianTime(tally.times) }))
  );
}

export function accuracyRows(/** @type {History} */ history) {
  return sortedWeeks(history).flatMap(weekStart =>
    Object.entries(history.weeks[weekStart].drills)
      .filter(([, tally]) => tally.done > 0)
      .map(([drill, tally]) => ({ weekStart, drill, accuracy: round1((100 * tally.done) / (tally.done + tally.errors)) }))
  );
}

export function masteryRows(/** @type {History} */ history) {
  return sortedWeeks(history).flatMap(weekStart => {
    const mastery = history.weeks[weekStart].mastery;
    return mastery ? [{ weekStart, ...mastery }] : [];
  });
}

/** Errors per key over the most recent weeks: where the user fails now, not where they failed at the start. */
export function keyErrorRows(/** @type {History} */ history, recentWeeks = 2) {
  /** @type {Map<string, KeyTally>} */
  const merged = new Map();
  for (const weekStart of sortedWeeks(history).slice(-recentWeeks)) {
    for (const [id, tally] of Object.entries(history.weeks[weekStart].keys)) {
      const sum = merged.get(id) ?? { key: tally.key, layer: tally.layer, presses: 0, errors: 0 };
      merged.set(id, { ...sum, presses: sum.presses + tally.presses, errors: sum.errors + tally.errors });
    }
  }
  return [...merged.values()]
    .filter(tally => tally.presses > 0)
    .map(tally => ({ ...tally, errorRate: round1((100 * tally.errors) / tally.presses) }));
}

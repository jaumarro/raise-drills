// Practice history in daily buckets rather than raw events. Charts merge days into weeks or months, so the
// times are kept as histograms: two medians cannot be merged, two histograms can.
export const HISTORY_KEY = 'raise.history.v1';
export const HISTORY_DRILLS = ['keys', 'prose', 'code', 'navigate', 'chords'];
const MAX_DAYS = 730;

// Geometric 5% buckets from 100 ms to about two minutes, stored sparse: a day touches only a few of them.
// A median moves a whole bucket at a time, so coarser buckets draw visible steps in the charts.
const BUCKET_FLOOR_MS = 100;
const BUCKET_RATIO = 1.05;
const BUCKETS = 146;

/** @typedef {'day' | 'week' | 'month'} Resolution */
/** @typedef {Record<string, number>} TimeBuckets */
/** @typedef {{ done: number, errors: number, times: TimeBuckets }} DrillTally */
/** @typedef {{ key: string, layer: string, presses: number, errors: number }} KeyTally */
/** @typedef {{ new: number, learning: number, mastered: number }} MasteryCount */
/** @typedef {{ drills: Record<string, DrillTally>, keys: Record<string, KeyTally>, mastery: MasteryCount | null }} HistoryDay */
/** @typedef {{ days: Record<string, HistoryDay> }} History */

/** @returns {History} */
export function emptyHistory() {
  return { days: {} };
}

const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
const isoDay = (/** @type {Date} */ date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const parseDay = (/** @type {string} */ day) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
};

/** The Monday of the local week holding `date`, as YYYY-MM-DD. */
export function historyWeekStart(/** @type {Date} */ date) {
  return isoDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7)));
}

/** The first day of the period holding `date`, as YYYY-MM-DD. */
export function periodStart(/** @type {Date} */ date, /** @type {Resolution} */ resolution) {
  if (resolution === 'week') return historyWeekStart(date);
  if (resolution === 'month') return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-01`;
  return isoDay(date);
}

const DAY_MS = 86_400_000;

/** Days for up to three weeks of data, weeks up to six months, months beyond: enough points to draw a line, few enough to read. */
export function pickResolution(/** @type {History} */ history) {
  const days = sortedDays(history);
  if (days.length < 2) return 'day';
  const span = Math.round((parseDay(days[days.length - 1]).getTime() - parseDay(days[0]).getTime()) / DAY_MS);
  if (span <= 21) return 'day';
  if (span <= 182) return 'week';
  return 'month';
}

function timeBucket(/** @type {number} */ ms) {
  if (!(ms > BUCKET_FLOOR_MS)) return 0;
  return Math.min(BUCKETS - 1, Math.floor(Math.log(ms / BUCKET_FLOOR_MS) / Math.log(BUCKET_RATIO)));
}

/** @returns {HistoryDay} */
function dayAt(/** @type {History} */ history, /** @type {Date} */ at) {
  const key = isoDay(at);
  if (!history.days[key]) {
    history.days[key] = { drills: {}, keys: {}, mastery: null };
    const stale = Object.keys(history.days).sort().slice(0, -MAX_DAYS);
    for (const old of stale) delete history.days[old];
  }
  return history.days[key];
}

/** One finished item: a key, a line, a move or a chord. `errors` counts the misses on the way to it. */
export function logDrillResult(/** @type {History} */ history, /** @type {string} */ drill, /** @type {{ ms: number, errors: number, at: Date }} */ result) {
  if (!HISTORY_DRILLS.includes(drill)) return history;
  const tally = (dayAt(history, result.at).drills[drill] ??= { done: 0, errors: 0, times: {} });
  tally.done++;
  tally.errors += Math.max(0, Math.floor(result.errors));
  const bucket = timeBucket(result.ms);
  tally.times[bucket] = (tally.times[bucket] ?? 0) + 1;
  return history;
}

/** One press in the keys drill, right or wrong, on the layer that drill asked for. */
export function logKeyPress(/** @type {History} */ history, /** @type {{ key: string, layer: string, ok: boolean, at: Date }} */ press) {
  const id = `${press.layer}\t${press.key}`;
  const tally = (dayAt(history, press.at).keys[id] ??= { key: press.key, layer: press.layer, presses: 0, errors: 0 });
  tally.presses++;
  if (!press.ok) tally.errors++;
  return history;
}

/** The latest Leitner state of the drillable keys; each day keeps its last snapshot. */
export function logMastery(/** @type {History} */ history, /** @type {MasteryCount} */ counts, /** @type {Date} */ at) {
  dayAt(history, at).mastery = { new: counts.new, learning: counts.learning, mastered: counts.mastered };
  return history;
}

/** @returns {Record<string, unknown> | null} */
const asRecord = (/** @type {unknown} */ value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? /** @type {Record<string, unknown>} */ (value) : null;
const count = (/** @type {unknown} */ value) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0);
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** @returns {DrillTally} */
function cleanDrill(/** @type {Record<string, unknown>} */ tally) {
  /** @type {TimeBuckets} */
  const times = {};
  for (const [bucket, n] of Object.entries(asRecord(tally.times) ?? {})) {
    const index = Number(bucket);
    if (Number.isInteger(index) && index >= 0 && index < BUCKETS && count(n)) times[index] = count(n);
  }
  return { done: count(tally.done), errors: count(tally.errors), times };
}

/** @returns {HistoryDay} */
function cleanDay(/** @type {Record<string, unknown>} */ day) {
  /** @type {HistoryDay} */
  const out = { drills: {}, keys: {}, mastery: null };
  for (const [drill, raw] of Object.entries(asRecord(day.drills) ?? {})) {
    const tally = asRecord(raw);
    if (tally && HISTORY_DRILLS.includes(drill)) out.drills[drill] = cleanDrill(tally);
  }
  for (const [id, raw] of Object.entries(asRecord(day.keys) ?? {})) {
    const tally = asRecord(raw);
    if (!tally || typeof tally.key !== 'string' || typeof tally.layer !== 'string') continue;
    const presses = count(tally.presses);
    out.keys[id] = { key: tally.key, layer: tally.layer, presses, errors: Math.min(presses, count(tally.errors)) };
  }
  const mastery = asRecord(day.mastery);
  if (mastery) out.mastery = { new: count(mastery.new), learning: count(mastery.learning), mastered: count(mastery.mastered) };
  return out;
}

/** @returns {History} */
export function sanitizeHistory(/** @type {unknown} */ value) {
  const clean = emptyHistory();
  const days = Object.entries(asRecord(asRecord(value)?.days) ?? {}).sort(([a], [b]) => a.localeCompare(b)).slice(-MAX_DAYS);
  for (const [key, raw] of days) {
    const day = asRecord(raw);
    if (day && DAY_KEY.test(key)) clean.days[key] = cleanDay(day);
  }
  return clean;
}

/** The median of bucketed times, at the geometric middle of the bucket it falls in. */
export function medianTime(/** @type {TimeBuckets} */ times) {
  const buckets = Object.entries(times).map(([bucket, n]) => [Number(bucket), n]).sort((a, b) => a[0] - b[0]);
  const total = buckets.reduce((sum, [, n]) => sum + n, 0);
  if (!total) return 0;
  let seen = 0;
  const [index] = buckets.find(([, n]) => (seen += n) >= total / 2) ?? [0];
  return Math.round(BUCKET_FLOOR_MS * BUCKET_RATIO ** (index + 0.5));
}

const sortedDays = (/** @type {History} */ history) => Object.keys(history.days).sort();
const round1 = (/** @type {number} */ n) => Math.round(n * 10) / 10;

/** Days grouped by the period they fall in, periods in order. */
function periods(/** @type {History} */ history, /** @type {Resolution} */ resolution) {
  /** @type {Map<string, HistoryDay[]>} */
  const grouped = new Map();
  for (const day of sortedDays(history)) {
    const start = periodStart(parseDay(day), resolution);
    grouped.set(start, [...(grouped.get(start) ?? []), history.days[day]]);
  }
  return [...grouped];
}

/** @returns {Map<string, DrillTally>} */
function mergeDrills(/** @type {HistoryDay[]} */ days) {
  /** @type {Map<string, DrillTally>} */
  const merged = new Map();
  for (const [drill, tally] of days.flatMap(day => Object.entries(day.drills))) {
    const sum = merged.get(drill) ?? { done: 0, errors: 0, times: {} };
    sum.done += tally.done;
    sum.errors += tally.errors;
    for (const [bucket, n] of Object.entries(tally.times)) sum.times[bucket] = (sum.times[bucket] ?? 0) + n;
    merged.set(drill, sum);
  }
  return merged;
}

export function speedRows(/** @type {History} */ history, /** @type {Resolution} */ resolution = 'week') {
  return periods(history, resolution).flatMap(([start, days]) =>
    [...mergeDrills(days)].filter(([, tally]) => tally.done > 0).map(([drill, tally]) => ({ periodStart: start, drill, medianMs: medianTime(tally.times) }))
  );
}

export function accuracyRows(/** @type {History} */ history, /** @type {Resolution} */ resolution = 'week') {
  return periods(history, resolution).flatMap(([start, days]) =>
    [...mergeDrills(days)]
      .filter(([, tally]) => tally.done > 0)
      .map(([drill, tally]) => ({ periodStart: start, drill, accuracy: round1((100 * tally.done) / (tally.done + tally.errors)) }))
  );
}

/** Each period shows the last snapshot taken in it. */
export function masteryRows(/** @type {History} */ history, /** @type {Resolution} */ resolution = 'week') {
  return periods(history, resolution).flatMap(([start, days]) => {
    const mastery = days.map(day => day.mastery).filter(snapshot => snapshot !== null).at(-1);
    return mastery ? [{ periodStart: start, ...mastery }] : [];
  });
}

/** Each practised drill over the whole history: items done, accuracy and median time per item. */
export function drillTotals(/** @type {History} */ history) {
  return [...mergeDrills(Object.values(history.days))]
    .filter(([, tally]) => tally.done > 0)
    .map(([drill, tally]) => ({ drill, done: tally.done, accuracy: round1((100 * tally.done) / (tally.done + tally.errors)), medianMs: medianTime(tally.times) }));
}

/** Errors per key over the most recent weeks of practice: where the user fails now, not where they failed at the start. */
export function keyErrorRows(/** @type {History} */ history, recentWeeks = 2) {
  const days = sortedDays(history);
  if (!days.length) return [];
  const since = isoDay(new Date(parseDay(days[days.length - 1]).getTime() - (7 * recentWeeks - 1) * DAY_MS));
  /** @type {Map<string, KeyTally>} */
  const merged = new Map();
  for (const day of days.filter(day => day >= since)) {
    for (const [id, tally] of Object.entries(history.days[day].keys)) {
      const sum = merged.get(id) ?? { key: tally.key, layer: tally.layer, presses: 0, errors: 0 };
      merged.set(id, { ...sum, presses: sum.presses + tally.presses, errors: sum.errors + tally.errors });
    }
  }
  return [...merged.values()]
    .filter(tally => tally.presses > 0)
    .map(tally => ({ ...tally, errorRate: round1((100 * tally.errors) / tally.presses) }));
}

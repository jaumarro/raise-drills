// What the progress page may claim from the history it has. Every comparison is against a drill's own
// first period, because a drill started later has no result from the very first period to compare with.
import { periodStart } from './history.mjs';

/** @typedef {import('./history.mjs').Resolution} Resolution */
/** @typedef {import('./history.mjs').History} History */
/** @typedef {{ id: string, label: string }} DrillLabel */
/** @typedef {{ periodStart: string, drill: string, medianMs: number }} SpeedRow */
/** @typedef {{ periodStart: string, drill: string, accuracy: number }} AccuracyRow */
/** @typedef {{ periodStart: string, new: number, learning: number, mastered: number }} MasteryRow */
/** @typedef {{ key: string, layer: string, presses: number, errors: number, errorRate: number }} KeyErrorRow */
/** @typedef {{ periodStart: string, drill: string, label: string, speedup: number }} Speedup */
/** @typedef {{ id: string, label: string, first: number | null, last: number }} AccuracyEnds */
/** @typedef {'no-layout' | 'empty' | 'first-period' | 'trend'} ProgressState */

const parseDay = (/** @type {string} */ day) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
};

/** Periods with at least one finished item or key press. A mastery snapshot alone is not practice. */
export function practisedPeriods(/** @type {History} */ history, /** @type {Resolution} */ resolution) {
  const practised = Object.entries(history.days).filter(([, day]) =>
    Object.values(day.drills).some(tally => tally.done > 0) || Object.values(day.keys).some(tally => tally.presses > 0)
  );
  return new Set(practised.map(([day]) => periodStart(parseDay(day), resolution))).size;
}

/**
 * One point cannot make a trend, so a single period of practice gets its own state. History outlives the layout
 * (the stock demo is never saved), so only an empty history asks for one.
 * @returns {ProgressState}
 */
export function progressState(/** @type {{ hasLayout: boolean, periods: number }} */ { hasLayout, periods }) {
  if (periods === 0) return hasLayout ? 'empty' : 'no-layout';
  if (periods === 1) return 'first-period';
  return 'trend';
}

/** When the next comparable point arrives: "next week", "next month", "after another day of practice". */
export function nextPeriod(/** @type {Resolution} */ period) {
  return period === 'day' ? 'after another day of practice' : `next ${period}`;
}

/** @returns {Speedup[]} */
export function drillSpeedups(/** @type {SpeedRow[]} */ rows, /** @type {readonly DrillLabel[]} */ drills) {
  return drills.flatMap(drill => {
    const own = rows.filter(row => row.drill === drill.id && row.medianMs > 0).sort((a, b) => a.periodStart.localeCompare(b.periodStart));
    const base = own[0]?.medianMs;
    if (!base) return [];
    return own.map(row => ({ periodStart: row.periodStart, drill: drill.id, label: drill.label, speedup: Math.round((100 * base) / row.medianMs) / 100 }));
  });
}

/** Speedups of drills seen in two periods or more. A lone period would headline as a flat trend it never had. */
export function comparableSpeedups(/** @type {Speedup[]} */ rows) {
  return rows.filter(row => rows.some(other => other.drill === row.drill && other.periodStart !== row.periodStart));
}

const times = (/** @type {number} */ speedup) => `${speedup.toFixed(1)}×`;

/** Each drill's latest period, only for drills seen in two periods or more; fastest first. */
function latestComparable(/** @type {Speedup[]} */ rows) {
  /** @type {Map<string, Speedup[]>} */
  const byDrill = new Map();
  for (const row of rows) byDrill.set(row.drill, [...(byDrill.get(row.drill) ?? []), row]);
  return [...byDrill.values()]
    .filter(own => own.length > 1)
    .map(own => own.reduce((latest, row) => (row.periodStart > latest.periodStart ? row : latest)))
    .sort((a, b) => b.speedup - a.speedup);
}

/** "Every drill is faster", "2 of 3 drills are faster", "No drill is faster yet", for the drills that can be compared. */
function shareOfDrills(
  /** @type {{ part: number, whole: number, practised: number, period: Resolution }} */ { part, whole, practised, period },
  /** @type {string} */ singular,
  /** @type {string} */ plural
) {
  const every = whole < practised ? `Every drill with two ${period}s of practice` : 'Every drill';
  if (part === whole) return `${every} ${singular} than in its first ${period}.`;
  if (part === 0) return `No drill ${singular} than in its first ${period} yet.`;
  return `${part} of ${whole} drills ${plural} than in their first ${period}.`;
}

/** @returns {string | null} null when no drill has two periods to compare. */
export function speedTakeaway(/** @type {Speedup[]} */ rows, /** @type {Resolution} */ period) {
  const latest = latestComparable(rows);
  if (!latest.length) return null;
  if (latest.length === 1) return `${latest[0].label} is at ${times(latest[0].speedup)} its first-${period} speed.`;
  const faster = latest.filter(row => row.speedup > 1).length;
  const practised = new Set(rows.map(row => row.drill)).size;
  const opening = shareOfDrills({ part: faster, whole: latest.length, practised, period }, 'is faster', 'are faster');
  const fastest = latest[0];
  const slowest = latest[latest.length - 1];
  const top = fastest.speedup > 1 ? `${fastest.label} gained most at ${times(fastest.speedup)}` : `${fastest.label} is closest at ${times(fastest.speedup)}`;
  return `${opening} ${top}, ${slowest.label} is at ${times(slowest.speedup)}.`;
}

/** @returns {AccuracyEnds[]} `first` is null for a drill seen in one period only. */
export function accuracyEnds(/** @type {AccuracyRow[]} */ rows, /** @type {readonly DrillLabel[]} */ drills) {
  return drills.flatMap(drill => {
    const own = rows.filter(row => row.drill === drill.id).sort((a, b) => a.periodStart.localeCompare(b.periodStart));
    if (!own.length) return [];
    const first = own.length > 1 ? own[0].accuracy : null;
    return [{ id: drill.id, label: drill.label, first, last: own[own.length - 1].accuracy }];
  });
}

/** @returns {string | null} */
export function accuracyTakeaway(/** @type {AccuracyEnds[]} */ ends, /** @type {Resolution} */ period) {
  if (!ends.length) return null;
  const compared = ends.flatMap(end => (end.first === null ? [] : [{ ...end, first: end.first, gain: end.last - end.first }]));
  if (!compared.length) {
    const ranked = [...ends].sort((a, b) => b.last - a.last);
    const later = `The comparison starts ${nextPeriod(period)}.`;
    if (ranked.length === 1) return `${ranked[0].label} is at ${ranked[0].last}% accuracy. ${later}`;
    return `${ranked[0].label} is most accurate at ${ranked[0].last}%, ${ranked[ranked.length - 1].label} least at ${ranked[ranked.length - 1].last}%. ${later}`;
  }
  if (compared.length === 1) return `${compared[0].label} went from ${compared[0].first}% to ${compared[0].last}% since its first ${period}.`;
  const improved = compared.filter(end => end.gain > 0).length;
  const opening = shareOfDrills({ part: improved, whole: compared.length, practised: ends.length, period }, 'misses less', 'miss less');
  const best = [...compared].sort((a, b) => b.gain - a.gain)[0];
  return best.gain > 0 ? `${opening} ${best.label} gained most, from ${best.first}% to ${best.last}%.` : opening;
}

/** Layers come from the export as names like `L1`; anything else is shown as stored. */
export function layerName(/** @type {string} */ layer) {
  const number = /^L?(\d+)$/.exec(layer)?.[1];
  return number ? `layer ${number}` : layer;
}

// One miss in two presses reads as 50%: below this many presses an error rate is noise.
export const MIN_KEY_PRESSES = 3;

/** Missed keys pressed often enough to judge, worst first. */
export function keysToDrill(/** @type {KeyErrorRow[]} */ rows, limit = 5) {
  return rows
    .filter(row => row.presses >= MIN_KEY_PRESSES && row.errors > 0)
    .sort((a, b) => b.errorRate - a.errorRate || b.presses - a.presses)
    .slice(0, limit);
}

/** @returns {string | null} null when the keys drill has no presses to report. */
export function keyErrorTakeaway(/** @type {KeyErrorRow[]} */ rows) {
  const pressed = rows.filter(row => row.presses > 0);
  if (!pressed.length) return null;
  const missed = keysToDrill(rows, 3);
  const keyCount = new Set(pressed.map(row => `${row.layer}\t${row.key}`)).size;
  if (!missed.length) return `No misses lately across ${keyCount} ${keyCount === 1 ? 'key' : 'keys'}.`;
  const worst = missed[0];
  const others = missed.slice(1, 3).map(row => row.key);
  const opening = `${worst.key} on ${layerName(worst.layer)} misses most, ${worst.errorRate}% of presses lately.`;
  return others.length ? `${opening} Then ${others.join(' ')}. Drill those next.` : `${opening} Drill it next.`;
}

/** @returns {string | null} */
export function masteryTakeaway(/** @type {MasteryRow[]} */ rows, /** @type {Resolution} */ period) {
  const last = rows[rows.length - 1];
  if (!last) return null;
  const total = last.new + last.learning + last.mastered;
  if (!total) return null;
  const now = `${last.mastered} of ${total} keys mastered, ${last.new} still new.`;
  const first = rows[0];
  if (rows.length < 2 || first.mastered === last.mastered) return now;
  return `${now} Up from ${first.mastered} in your first ${period}.`;
}

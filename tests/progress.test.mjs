import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyHistory, logDrillResult, logKeyPress, logMastery } from '../src/core/domain/history.mjs';
import {
  accuracyEnds, accuracyTakeaway, comparableSpeedups, drillSpeedups, keyErrorTakeaway, keysToDrill, layerName, masteryTakeaway, nextPeriod,
  practisedPeriods, progressState, speedTakeaway,
} from '../src/core/domain/progress.mjs';

const DRILLS = [
  { id: 'keys', label: 'Keys' },
  { id: 'prose', label: 'Prose' },
  { id: 'code', label: 'Code' },
];
const W1 = '2026-09-07';
const W2 = '2026-09-14';
const W3 = '2026-09-21';

test('the page state follows the layout, then the number of practised periods', () => {
  assert.equal(progressState({ hasLayout: false, periods: 0 }), 'no-layout');
  assert.equal(progressState({ hasLayout: false, periods: 4 }), 'trend');
  assert.equal(progressState({ hasLayout: true, periods: 0 }), 'empty');
  assert.equal(progressState({ hasLayout: true, periods: 1 }), 'first-period');
  assert.equal(progressState({ hasLayout: true, periods: 2 }), 'trend');
});

test('only periods with results or key presses count as practised', () => {
  const history = emptyHistory();
  logMastery(history, { new: 10, learning: 0, mastered: 0 }, new Date(2026, 8, 1));
  assert.equal(practisedPeriods(history, 'day'), 0);
  logKeyPress(history, { key: 'a', layer: 'L0', ok: true, at: new Date(2026, 8, 8) });
  logDrillResult(history, 'prose', { ms: 9000, errors: 0, at: new Date(2026, 8, 9) });
  logDrillResult(history, 'prose', { ms: 9000, errors: 0, at: new Date(2026, 8, 15) });
  assert.equal(practisedPeriods(history, 'day'), 3);
  assert.equal(practisedPeriods(history, 'week'), 2);
  assert.equal(practisedPeriods(history, 'month'), 1);
});

test('the next comparable point is named for the period', () => {
  assert.equal(nextPeriod('day'), 'after another day of practice');
  assert.equal(nextPeriod('week'), 'next week');
  assert.equal(nextPeriod('month'), 'next month');
});

test('each drill is measured against its own first period', () => {
  const speedups = drillSpeedups([
    { periodStart: W1, drill: 'keys', medianMs: 2000 },
    { periodStart: W2, drill: 'keys', medianMs: 1000 },
    { periodStart: W2, drill: 'prose', medianMs: 9000 },
    { periodStart: W3, drill: 'prose', medianMs: 6000 },
  ], DRILLS);
  assert.deepEqual(speedups.map(row => [row.drill, row.periodStart, row.speedup]), [
    ['keys', W1, 1], ['keys', W2, 2], ['prose', W2, 1], ['prose', W3, 1.5],
  ]);
});

test('the speed chart keeps only drills seen in two periods', () => {
  const speedups = drillSpeedups([
    { periodStart: W1, drill: 'keys', medianMs: 2000 },
    { periodStart: W2, drill: 'keys', medianMs: 1000 },
    { periodStart: W2, drill: 'prose', medianMs: 9000 },
  ], DRILLS);
  assert.deepEqual(comparableSpeedups(speedups).map(row => row.drill), ['keys', 'keys']);
});

test('speed makes no claim until a drill has two periods', () => {
  const speedups = drillSpeedups([
    { periodStart: W1, drill: 'keys', medianMs: 2000 },
    { periodStart: W2, drill: 'prose', medianMs: 9000 },
  ], DRILLS);
  assert.equal(speedTakeaway(speedups, 'week'), null);
  assert.equal(speedTakeaway([], 'week'), null);
});

test('speed names one drill plainly and counts the rest honestly', () => {
  const one = drillSpeedups([
    { periodStart: W1, drill: 'keys', medianMs: 2000 },
    { periodStart: W2, drill: 'keys', medianMs: 1000 },
    { periodStart: W2, drill: 'code', medianMs: 5000 },
  ], DRILLS);
  assert.equal(speedTakeaway(one, 'week'), 'Keys is at 2.0× its first-week speed.');
  assert.equal(speedTakeaway(one, 'day'), 'Keys is at 2.0× its first-day speed.');

  const mixed = drillSpeedups([
    { periodStart: W1, drill: 'keys', medianMs: 2000 },
    { periodStart: W2, drill: 'keys', medianMs: 1000 },
    { periodStart: W1, drill: 'prose', medianMs: 9000 },
    { periodStart: W2, drill: 'prose', medianMs: 10000 },
  ], DRILLS);
  assert.equal(speedTakeaway(mixed, 'week'), '1 of 2 drills are faster than in their first week. Keys gained most at 2.0×, Prose is at 0.9×.');

  const slower = drillSpeedups([
    { periodStart: W1, drill: 'keys', medianMs: 1000 },
    { periodStart: W2, drill: 'keys', medianMs: 1250 },
    { periodStart: W1, drill: 'prose', medianMs: 9000 },
    { periodStart: W2, drill: 'prose', medianMs: 10000 },
  ], DRILLS);
  assert.match(speedTakeaway(slower, 'month') ?? '', /^No drill is faster than in its first month yet\. Prose is closest/);
});

test('"every drill" is scoped when some drills have one period only', () => {
  const speedups = drillSpeedups([
    { periodStart: W1, drill: 'keys', medianMs: 2000 },
    { periodStart: W2, drill: 'keys', medianMs: 1000 },
    { periodStart: W1, drill: 'prose', medianMs: 9000 },
    { periodStart: W2, drill: 'prose', medianMs: 6000 },
    { periodStart: W2, drill: 'code', medianMs: 5000 },
  ], DRILLS);
  assert.match(speedTakeaway(speedups, 'day') ?? '', /^Every drill with two days of practice is faster than in its first day\./);
  assert.match(speedTakeaway(speedups.filter(row => row.drill !== 'code'), 'week') ?? '', /^Every drill is faster than in its first week\./);
});

test('accuracy shows current values without a comparison in a drill\'s first period', () => {
  const ends = accuracyEnds([
    { periodStart: W1, drill: 'keys', accuracy: 91 },
    { periodStart: W1, drill: 'code', accuracy: 78.5 },
  ], DRILLS);
  assert.deepEqual(ends.map(end => [end.id, end.first, end.last]), [['keys', null, 91], ['code', null, 78.5]]);
  assert.equal(accuracyTakeaway(ends, 'week'), 'Keys is most accurate at 91%, Code least at 78.5%. The comparison starts next week.');
  assert.equal(accuracyTakeaway(ends.slice(0, 1), 'day'), 'Keys is at 91% accuracy. The comparison starts after another day of practice.');
  assert.equal(accuracyTakeaway([], 'week'), null);
});

test('accuracy compares only drills with two periods', () => {
  const ends = accuracyEnds([
    { periodStart: W1, drill: 'keys', accuracy: 80 },
    { periodStart: W3, drill: 'keys', accuracy: 90 },
    { periodStart: W1, drill: 'prose', accuracy: 95 },
    { periodStart: W2, drill: 'prose', accuracy: 93 },
    { periodStart: W3, drill: 'code', accuracy: 70 },
  ], DRILLS);
  assert.equal(accuracyTakeaway(ends, 'week'), '1 of 2 drills miss less than in their first week. Keys gained most, from 80% to 90%.');
  assert.equal(accuracyTakeaway(ends.filter(end => end.id === 'keys'), 'month'), 'Keys went from 80% to 90% since its first month.');
});

test('key errors name the worst key, or say there were no misses', () => {
  assert.equal(keyErrorTakeaway([]), null);
  assert.equal(keyErrorTakeaway([{ key: 'a', layer: 'L0', presses: 20, errors: 0, errorRate: 0 }]), 'No misses lately across 1 key.');
  const rows = [
    { key: '[', layer: 'L1', presses: 40, errors: 4, errorRate: 10 },
    { key: '{', layer: 'L2', presses: 20, errors: 5, errorRate: 25 },
    { key: ']', layer: 'L1', presses: 30, errors: 2, errorRate: 6.7 },
    { key: 'a', layer: 'L0', presses: 90, errors: 0, errorRate: 0 },
  ];
  assert.equal(keyErrorTakeaway(rows), '{ on layer 2 misses most, 25% of presses lately. Then [ ]. Drill those next.');
  assert.equal(keyErrorTakeaway(rows.slice(1, 2)), '{ on layer 2 misses most, 25% of presses lately. Drill it next.');
});

test('keys pressed fewer than three times are not judged', () => {
  const rows = [
    { key: 'PgUp', layer: 'L2', presses: 2, errors: 1, errorRate: 50 },
    { key: '[', layer: 'L1', presses: 4, errors: 1, errorRate: 25 },
    { key: ']', layer: 'L1', presses: 8, errors: 2, errorRate: 25 },
    { key: 'a', layer: 'L0', presses: 9, errors: 0, errorRate: 0 },
  ];
  assert.deepEqual(keysToDrill(rows).map(row => row.key), [']', '[']);
  assert.equal(keyErrorTakeaway(rows), '] on layer 1 misses most, 25% of presses lately. Then [. Drill those next.');
});

test('layer names read as numbers when they are numbered', () => {
  assert.equal(layerName('L3'), 'layer 3');
  assert.equal(layerName('2'), 'layer 2');
  assert.equal(layerName('Numpad'), 'Numpad');
});

test('mastery reports the latest snapshot and the change only when there is one', () => {
  assert.equal(masteryTakeaway([], 'week'), null);
  assert.equal(masteryTakeaway([{ periodStart: W1, new: 0, learning: 0, mastered: 0 }], 'week'), null);
  assert.equal(masteryTakeaway([{ periodStart: W1, new: 80, learning: 14, mastered: 0 }], 'week'), '0 of 94 keys mastered, 80 still new.');
  assert.equal(
    masteryTakeaway([{ periodStart: W1, new: 80, learning: 14, mastered: 0 }, { periodStart: W2, new: 60, learning: 24, mastered: 10 }], 'day'),
    '10 of 94 keys mastered, 60 still new. Up from 0 in your first day.'
  );
});

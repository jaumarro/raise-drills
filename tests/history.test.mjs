import assert from 'node:assert/strict';
import test from 'node:test';
import {
  accuracyRows, drillTotals, emptyHistory, historyWeekStart, keyErrorRows, logDrillResult, logKeyPress, logMastery,
  masteryRows, medianTime, periodStart, pickResolution, sanitizeHistory, speedRows,
} from '../src/core/domain/history.mjs';

const monday = new Date(2026, 8, 7, 10);
const sunday = new Date(2026, 8, 13, 22);
const nextMonday = new Date(2026, 8, 14, 9);
const day = (offset, hour = 12) => new Date(2026, 8, 7 + offset, hour);

test('a week runs Monday to Sunday in local time', () => {
  assert.equal(historyWeekStart(monday), '2026-09-07');
  assert.equal(historyWeekStart(sunday), '2026-09-07');
  assert.equal(historyWeekStart(nextMonday), '2026-09-14');
});

test('periods start on the day, the Monday or the first of the month', () => {
  assert.equal(periodStart(sunday, 'day'), '2026-09-13');
  assert.equal(periodStart(sunday, 'week'), '2026-09-07');
  assert.equal(periodStart(sunday, 'month'), '2026-09-01');
});

test('the resolution scales with the span of practice', () => {
  const spanning = days => {
    const history = emptyHistory();
    logDrillResult(history, 'keys', { ms: 500, errors: 0, at: day(0) });
    logDrillResult(history, 'keys', { ms: 500, errors: 0, at: day(days) });
    return pickResolution(history);
  };
  assert.equal(pickResolution(emptyHistory()), 'day');
  assert.equal(spanning(21), 'day');
  assert.equal(spanning(22), 'week');
  assert.equal(spanning(182), 'week');
  assert.equal(spanning(183), 'month');
});

test('results merge into the period they happened in, per drill', () => {
  const history = emptyHistory();
  logDrillResult(history, 'prose', { ms: 9000, errors: 2, at: monday });
  logDrillResult(history, 'prose', { ms: 8000, errors: 0, at: sunday });
  logDrillResult(history, 'keys', { ms: 700, errors: 1, at: nextMonday });
  assert.deepEqual(accuracyRows(history, 'week'), [
    { periodStart: '2026-09-07', drill: 'prose', accuracy: 50 },
    { periodStart: '2026-09-14', drill: 'keys', accuracy: 50 },
  ]);
  assert.deepEqual(accuracyRows(history, 'day').map(row => row.periodStart), ['2026-09-07', '2026-09-13', '2026-09-14']);
  assert.deepEqual(accuracyRows(history, 'month'), [
    { periodStart: '2026-09-01', drill: 'prose', accuracy: 50 },
    { periodStart: '2026-09-01', drill: 'keys', accuracy: 50 },
  ]);
});

test('drill totals add up every day of practice', () => {
  const history = emptyHistory();
  logDrillResult(history, 'keys', { ms: 1000, errors: 1, at: monday });
  logDrillResult(history, 'keys', { ms: 1000, errors: 0, at: nextMonday });
  logDrillResult(history, 'prose', { ms: 9000, errors: 0, at: sunday });
  const totals = drillTotals(history);
  assert.deepEqual(totals.map(({ drill, done, accuracy }) => ({ drill, done, accuracy })), [
    { drill: 'keys', done: 2, accuracy: 66.7 },
    { drill: 'prose', done: 1, accuracy: 100 },
  ]);
  assert.ok(Math.abs(totals[0].medianMs - 1000) / 1000 < 0.05);
  assert.deepEqual(drillTotals(emptyHistory()), []);
});

test('unknown drills are ignored', () => {
  const history = logDrillResult(emptyHistory(), 'nav', { ms: 900, errors: 0, at: monday });
  assert.deepEqual(history.days, {});
});

test('the median holds across merged days, within one bucket of the true median', () => {
  const history = emptyHistory();
  [400, 500, 5000].forEach((ms, index) => logDrillResult(history, 'keys', { ms, errors: 0, at: day(index) }));
  [600, 700].forEach(ms => logDrillResult(history, 'keys', { ms, errors: 0, at: day(4) }));
  const [{ medianMs }] = speedRows(history, 'week');
  assert.ok(Math.abs(medianMs - 600) / 600 < 0.15, `${medianMs}`);
  assert.equal(medianTime({}), 0);
});

test('key errors add up over the last two weeks of practice only', () => {
  const history = emptyHistory();
  const press = (ok, at) => logKeyPress(history, { key: '[', layer: 'L3', ok, at });
  press(false, day(-14));
  press(true, day(-13));
  press(false, day(-13));
  press(true, day(0));
  press(true, day(0));
  assert.deepEqual(keyErrorRows(history), [{ key: '[', layer: 'L3', presses: 4, errors: 1, errorRate: 25 }]);
  assert.deepEqual(keyErrorRows(emptyHistory()), []);
});

test('each period keeps its latest mastery snapshot', () => {
  const history = emptyHistory();
  logMastery(history, { new: 90, learning: 4, mastered: 0 }, monday);
  logMastery(history, { new: 80, learning: 10, mastered: 4 }, sunday);
  logDrillResult(history, 'keys', { ms: 500, errors: 0, at: nextMonday });
  assert.deepEqual(masteryRows(history, 'week'), [{ periodStart: '2026-09-07', new: 80, learning: 10, mastered: 4 }]);
  assert.equal(masteryRows(history, 'day').length, 2);
});

test('only two years of days are kept', () => {
  const history = emptyHistory();
  for (let offset = 0; offset < 740; offset++) logDrillResult(history, 'keys', { ms: 500, errors: 0, at: new Date(2024, 0, 1 + offset) });
  const days = Object.keys(history.days).sort();
  assert.equal(days.length, 730);
  assert.equal(days[0], periodStart(new Date(2024, 0, 11), 'day'));
});

test('stored history survives a round trip and junk is dropped', () => {
  const history = emptyHistory();
  logDrillResult(history, 'code', { ms: 20000, errors: 3, at: monday });
  logKeyPress(history, { key: 'A', layer: 'L1', ok: false, at: monday });
  logMastery(history, { new: 1, learning: 2, mastered: 3 }, monday);
  assert.deepEqual(sanitizeHistory(JSON.parse(JSON.stringify(history))), history);

  assert.deepEqual(sanitizeHistory(null), emptyHistory());
  assert.deepEqual(sanitizeHistory({ days: { nope: {}, '2026-09-07': { drills: { bogus: {}, keys: { times: { 3: 2, 999: 1, x: 4 } } }, keys: { x: { key: 1 } } } } }), {
    days: { '2026-09-07': { drills: { keys: { done: 0, errors: 0, times: { 3: 2 } } }, keys: {}, mastery: null } },
  });
  const clamped = sanitizeHistory({ days: { '2026-09-07': { keys: { x: { key: 'A', layer: 'L1', presses: 2, errors: 9 } } } } });
  assert.equal(clamped.days['2026-09-07'].keys.x.errors, 2);
});

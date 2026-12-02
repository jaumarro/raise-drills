import assert from 'node:assert/strict';
import test from 'node:test';
import {
  accuracyRows, emptyHistory, historyWeekStart, keyErrorRows, logDrillResult, logKeyPress, logMastery,
  masteryRows, medianTime, sanitizeHistory, speedRows,
} from '../src/core/domain/history.mjs';

const monday = new Date(2026, 8, 7, 10);
const sunday = new Date(2026, 8, 13, 22);
const nextMonday = new Date(2026, 8, 14, 9);

test('a week runs Monday to Sunday in local time', () => {
  assert.equal(historyWeekStart(monday), '2026-09-07');
  assert.equal(historyWeekStart(sunday), '2026-09-07');
  assert.equal(historyWeekStart(nextMonday), '2026-09-14');
});

test('results land in the week they happened, per drill', () => {
  const history = emptyHistory();
  logDrillResult(history, 'prose', { ms: 9000, errors: 2, at: monday });
  logDrillResult(history, 'prose', { ms: 8000, errors: 0, at: sunday });
  logDrillResult(history, 'keys', { ms: 700, errors: 1, at: nextMonday });
  assert.deepEqual(accuracyRows(history), [
    { weekStart: '2026-09-07', drill: 'prose', accuracy: 50 },
    { weekStart: '2026-09-14', drill: 'keys', accuracy: 50 },
  ]);
});

test('unknown drills are ignored', () => {
  const history = logDrillResult(emptyHistory(), 'nav', { ms: 900, errors: 0, at: monday });
  assert.deepEqual(history.weeks, {});
});

test('the median time stays within one bucket of the true median', () => {
  const history = emptyHistory();
  for (const ms of [400, 500, 600, 700, 5000]) logDrillResult(history, 'keys', { ms, errors: 0, at: monday });
  const [{ medianMs }] = speedRows(history);
  assert.ok(Math.abs(medianMs - 600) / 600 < 0.15, `${medianMs}`);
  assert.equal(medianTime([]), 0);
});

test('key errors add up over the recent weeks only', () => {
  const history = emptyHistory();
  const press = (key, ok, at) => logKeyPress(history, { key, layer: 'L3', ok, at });
  press('[', false, new Date(2026, 7, 31));
  press('[', true, monday);
  press('[', false, monday);
  press('[', true, nextMonday);
  press('[', true, nextMonday);
  assert.deepEqual(keyErrorRows(history), [{ key: '[', layer: 'L3', presses: 4, errors: 1, errorRate: 25 }]);
});

test('each week keeps its latest mastery snapshot', () => {
  const history = emptyHistory();
  logMastery(history, { new: 90, learning: 4, mastered: 0 }, monday);
  logMastery(history, { new: 80, learning: 10, mastered: 4 }, sunday);
  assert.deepEqual(masteryRows(history), [{ weekStart: '2026-09-07', new: 80, learning: 10, mastered: 4 }]);
});

test('only two years of weeks are kept', () => {
  const history = emptyHistory();
  for (let week = 0; week < 110; week++) logDrillResult(history, 'keys', { ms: 500, errors: 0, at: new Date(2024, 0, 1 + 7 * week) });
  const weeks = Object.keys(history.weeks).sort();
  assert.equal(weeks.length, 104);
  assert.equal(weeks[0], historyWeekStart(new Date(2024, 0, 1 + 7 * 6)));
});

test('stored history survives a round trip and junk is dropped', () => {
  const history = emptyHistory();
  logDrillResult(history, 'code', { ms: 20000, errors: 3, at: monday });
  logKeyPress(history, { key: 'A', layer: 'L1', ok: false, at: monday });
  logMastery(history, { new: 1, learning: 2, mastered: 3 }, monday);
  assert.deepEqual(sanitizeHistory(JSON.parse(JSON.stringify(history))), history);

  assert.deepEqual(sanitizeHistory(null), emptyHistory());
  assert.deepEqual(sanitizeHistory({ weeks: { nope: {}, '2026-09-07': { drills: { bogus: {} }, keys: { x: { key: 1 } } } } }), {
    weeks: { '2026-09-07': { drills: {}, keys: {}, mastery: null } },
  });
  const clamped = sanitizeHistory({ weeks: { '2026-09-07': { keys: { x: { key: 'A', layer: 'L1', presses: 2, errors: 9 } } } } });
  assert.equal(clamped.weeks['2026-09-07'].keys.x.errors, 2);
});

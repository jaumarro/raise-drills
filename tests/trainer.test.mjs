import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizePrefs, sanitizeStats } from '../src/trainer/persistence.mjs';

test('corrupt progress cannot break weighted drills or inject markup', () => {
  for (const input of [null, [], 42, 'invalid']) assert.deepEqual(sanitizeStats(input), {});
  const stats = sanitizeStats({ keys: { a: { box: '<img>', seen: '4', err: -2, lat: Infinity }, b: null, c: { box: 8, seen: 2, err: 5, lat: 123 } }, nav: [] });
  assert.deepEqual(stats.keys.a, { box: 0, seen: 0, err: 0, lat: 0 });
  assert.equal(stats.keys.b, undefined);
  assert.deepEqual(stats.keys.c, { box: 4, seen: 2, err: 2, lat: 123 });
});

test('prose progress survives a reload', () => {
  const stats = sanitizeStats({ prose: { 'prose:0': { box: 2, seen: 3, err: 1, lat: 4000 } } });
  assert.deepEqual(stats.prose['prose:0'], { box: 2, seen: 3, err: 1, lat: 4000 });
});

test('prose sentences are plain typeable ASCII', async () => {
  const { PROSE_LINES } = await import('../src/prose.js');
  assert.ok(PROSE_LINES.length >= 60);
  assert.equal(new Set(PROSE_LINES).size, PROSE_LINES.length);
  for (const line of PROSE_LINES) assert.match(line, /^[A-Z][A-Za-z0-9 ,.'?-]*[.?]$/, line);
});

test('preferences drop saved thumb maps and corrupt learned markup', () => {
  assert.deepEqual(sanitizePrefs(null), {});
  const prefs = sanitizePrefs({ langs: ['ts', 1], learned: { KeyA: '<img>', KeyB: 'é', __proto__: {} }, variant: 'invalid', thumbMap: { 'left-top-outer': 800, 'left-bottom-inner': 70, 'right-top-inner': null, 'right-bottom-outer': '73' } });
  assert.deepEqual(prefs.langs, ['ts']);
  assert.equal(prefs.learned.KeyA, undefined);
  assert.equal(prefs.learned.KeyB, 'é');
  assert.equal(prefs.variant, undefined);
  assert.equal(prefs.thumbMap, undefined);
});

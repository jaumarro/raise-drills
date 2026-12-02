import assert from 'node:assert/strict';
import test from 'node:test';
import { guidedSteps } from '../src/trainer/guided.mjs';

const base = pos => ({ layer: 0, pos, access: [] });
const layered = pos => ({ layer: 1, pos, access: [{ pos: 70, how: 'hold' }] });
const item = (glyph, routes, mods = false) => ({ glyph, routes, mods });
const options = { plain: it => !it.mods, isThumb: pos => pos >= 67, glyph: it => it.glyph };

test('the first session goes letter, thumb key, then a symbol behind a layer', () => {
  const items = [
    item("'", [layered(20)]),
    item('A', [base(30)], true),
    item('Space', [base(68)]),
    item('Q', [base(17)]),
    item('[', [layered(21)]),
  ];
  const steps = guidedSteps(items, options);
  assert.deepEqual(steps.map(s => s.item.glyph), ['Q', 'Space', "'"]);
  assert.deepEqual(steps.map(s => s.kind), ['letter', 'thumb', 'layer']);
  assert.equal(steps[2].route.access.length, 1);
});

test('the layer step prefers a symbol over an arrow', () => {
  const steps = guidedSteps([item('↑', [layered(18)]), item('{', [layered(19)])], options);
  assert.deepEqual(steps.map(s => s.item.glyph), ['{']);
});

test('with no symbol behind a layer, any key there teaches the hold', () => {
  const steps = guidedSteps([item('F10', [layered(18)]), item('↑', [layered(19)])], options);
  assert.deepEqual(steps.map(s => s.item.glyph), ['↑']);
});

test('a symbol on the base layer is not the layer step', () => {
  const steps = guidedSteps([item('Q', [base(17)]), item('-', [base(12)])], options);
  assert.deepEqual(steps.map(s => s.kind), ['letter']);
});

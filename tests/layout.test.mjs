import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { MAX_EXPORT_BYTES, describeExport, parseExport, validateExport } from '../src/core/domain/layout.mjs';

const stockText = await readFile(new URL('../layouts/raise2-stock.json', import.meta.url), 'utf8');
const stock = JSON.parse(stockText);

function copy() {
  return structuredClone(stock);
}

function command(layout, name) {
  return layout.backup.find(item => item.command === name);
}

test('accepts the stock Raise 2 export and describes its complete layout', () => {
  const parsed = parseExport(stockText);
  const description = describeExport(parsed);
  assert.equal(description.model, 'Dygma Raise 2 ISO');
  assert.equal(description.variant, 'ISO');
  assert.equal(description.layers.length, 10);
  assert.equal(description.defaultLayer, 0);
  assert.equal(description.layers[0].used, true);
});

test('rejects malformed JSON and oversized exports before use', () => {
  assert.throws(() => parseExport('{ nope'), /not valid JSON/);
  assert.throws(() => parseExport(' '.repeat(MAX_EXPORT_BYTES + 1)), /smaller than 2 MB/);
});

test('accepts an ANSI Raise 2 matrix without the ISO-only key position', () => {
  const layout = copy();
  layout.neuron.device.info.displayName = 'Dygma Raise 2 ANSI';
  layout.neuron.device.info.keyboardType = 'ansi';
  layout.neuron.device.keyboard.left[3] = layout.neuron.device.keyboard.left[3].filter(position => position !== 49);
  assert.equal(validateExport(layout).variant, 'ANSI');
});

test('rejects unsupported devices even when their matrix resembles a Raise', () => {
  const layout = copy();
  layout.neuron.device.info.displayName = 'Dygma Defy wireless';
  assert.throws(() => validateExport(layout), /Raise 2 only/);
});

test('rejects truncated, misplaced, and duplicate matrix positions', () => {
  const truncated = copy();
  truncated.neuron.device.keyboard.left[0].pop();
  assert.throws(() => validateExport(truncated), /matrix is incomplete/);

  const misplaced = copy();
  misplaced.neuron.device.keyboard.left[0][0] = 9;
  assert.throws(() => validateExport(misplaced), /invalid or duplicate positions/);

  const duplicate = copy();
  duplicate.neuron.device.keyboard.right[0][1] = duplicate.neuron.device.keyboard.right[0][0];
  assert.throws(() => validateExport(duplicate), /invalid or duplicate positions/);
});

test('requires complete layers of bounded numeric keycodes', () => {
  const truncated = copy();
  const keymap = command(truncated, 'keymap.custom');
  keymap.data = keymap.data.trim().split(/\s+/).slice(0, -1).join(' ');
  assert.throws(() => validateExport(truncated), /complete layers of 80/);

  const nonNumeric = copy();
  command(nonNumeric, 'keymap.custom').data = command(nonNumeric, 'keymap.custom').data.replace(/^\d+/, '<script>');
  assert.throws(() => validateExport(nonNumeric), /numeric keycodes/);

  const outOfRange = copy();
  command(outOfRange, 'keymap.custom').data = command(outOfRange, 'keymap.custom').data.replace(/^\d+/, '70000');
  assert.throws(() => validateExport(outOfRange), /complete layers of 80/);
});

test('requires metadata for every keymap layer', () => {
  const layout = copy();
  layout.neuron.layers.pop();
  assert.throws(() => validateExport(layout), /describe every keymap layer/);
});

test('rejects missing, malformed, and out-of-bounds default layers', () => {
  const missing = copy();
  missing.backup = missing.backup.filter(item => item.command !== 'settings.defaultLayer');
  assert.throws(() => validateExport(missing), /default layer is missing or invalid/);

  const malformed = copy();
  command(malformed, 'settings.defaultLayer').data = '0 1';
  assert.throws(() => validateExport(malformed), /default layer is missing or invalid/);

  const outside = copy();
  command(outside, 'settings.defaultLayer').data = '10';
  assert.throws(() => validateExport(outside), /outside this keymap/);
});

test('rejects malformed optional firmware maps and duplicate commands', () => {
  const macro = copy();
  macro.backup.push({ command: 'macros.map', data: '1 two 3' });
  assert.throws(() => validateExport(macro), /macros.map must contain numeric/);

  const duplicate = copy();
  duplicate.backup.push(structuredClone(command(duplicate, 'keymap.custom')));
  assert.throws(() => validateExport(duplicate), /duplicate keymap.custom/);
});

test('treats imported names as data while enforcing safe size limits', () => {
  const layout = copy();
  layout.neuron.name = '<img src=x onerror=alert(1)>';
  layout.neuron.layers[0].name = '<script>alert(1)</script>';
  const result = validateExport(layout);
  assert.equal(result.name, layout.neuron.name);
  assert.equal(result.layers[0].name, layout.neuron.layers[0].name);

  layout.neuron.name = 'x'.repeat(121);
  assert.throws(() => validateExport(layout), /at most 120/);
});

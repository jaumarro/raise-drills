import assert from 'node:assert/strict';
import test from 'node:test';
import { chordsFor, chordLabel, detectPlatform, heldModifiers, isReserved, reservedKeyCodes } from '../src/trainer/platform.mjs';

const PLATFORMS = ['mac', 'windows', 'linux'];

test('the platform comes from the browser, preferring client hints', () => {
  assert.equal(detectPlatform({ userAgentData: { platform: 'macOS' }, platform: 'Win32' }), 'mac');
  assert.equal(detectPlatform({ platform: 'MacIntel' }), 'mac');
  assert.equal(detectPlatform({ platform: 'Win32' }), 'windows');
  assert.equal(detectPlatform({ userAgentData: { platform: 'Linux' } }), 'linux');
  assert.equal(detectPlatform({}), 'linux');
});

test('no prompted chord is one the browser or the OS keeps', () => {
  for (const platform of PLATFORMS) {
    for (const [, desc, ...steps] of chordsFor(platform)) {
      for (const step of steps) assert.equal(isReserved(platform, step), false, `${platform}: ${desc} ${step}`);
    }
  }
});

test('reserved chords match whatever order the modifiers are written in', () => {
  assert.equal(isReserved('windows', '⇧⌃T'), true);
  assert.equal(isReserved('linux', '⌥⌃L'), true);
  assert.equal(isReserved('mac', '⌃W'), false);
});

test('Windows and Linux never ask for the Command key and drop Ctrl+W', () => {
  for (const platform of ['windows', 'linux']) {
    const steps = chordsFor(platform).flatMap(([, , ...s]) => s);
    assert.equal(steps.some(step => step.includes('⌘')), false, platform);
    assert.equal(steps.includes('⌃W'), false, platform);
  }
  assert.ok(chordsFor('mac').some(([, desc]) => desc === 'Delete word back'));
});

test('the keys drill skips F11 on macOS, where it shows the desktop', () => {
  assert.ok(reservedKeyCodes('mac').includes('F11'));
  assert.equal(reservedKeyCodes('windows').includes('F11'), false);
  assert.ok(reservedKeyCodes('linux').includes('Tab'));
});

test('macOS leaves out Command+L, which the browser keeps for its address bar', () => {
  assert.equal(chordsFor('mac').some(([, desc]) => desc === 'Go to line'), false);
  assert.ok(chordsFor('windows').some(([, desc]) => desc === 'Go to line'));
});

test('every action is prompted with one chord per platform', () => {
  for (const platform of PLATFORMS) {
    const ids = chordsFor(platform).map(([group, desc]) => group + ':' + desc);
    assert.equal(new Set(ids).size, ids.length, platform);
    const sequences = chordsFor(platform).map(([group, , ...steps]) => group + ':' + steps.join(' '));
    assert.equal(new Set(sequences).size, sequences.length, platform);
  }
});

test('Windows and Linux spell modifiers out', () => {
  assert.equal(chordLabel('windows', '⌃⇧A'), 'Ctrl+Shift+A');
  assert.equal(chordLabel('linux', '⇧F10'), 'Shift+F10');
  assert.equal(chordLabel('mac', '⌘⇧A'), '⌘⇧A');
});

test('AltGr is typing, not a Ctrl+Alt shortcut', () => {
  const altGr = { ctrlKey: true, altKey: true, metaKey: false, getModifierState: key => key === 'AltGraph' };
  assert.deepEqual(heldModifiers(altGr), { ctrl: false, alt: false, meta: false });
  const ctrlAlt = { ctrlKey: true, altKey: true, metaKey: false, getModifierState: () => false };
  assert.deepEqual(heldModifiers(ctrlAlt), { ctrl: true, alt: true, meta: false });
});

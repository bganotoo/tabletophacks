import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_PRESETS, saveNamed, removeSaved, loadGroups, loadPresets, isValidPresetConfig } from './gamepresets.js';
import { DEFAULT_CONFIG } from './gametracker.js';

test('every built-in preset is named once and playable', () => {
  const names = BUILTIN_PRESETS.map((p) => p.name.toLowerCase());
  assert.equal(new Set(names).size, names.length, 'duplicate names');
  for (const p of BUILTIN_PRESETS) {
    assert.ok(p.name.trim());
    assert.ok(isValidPresetConfig({ ...DEFAULT_CONFIG, ...p.config }), p.name);
  }
});

test('saveNamed adds, or replaces a same-named entry in place', () => {
  const one = saveNamed([], { id: 'a', name: ' Friday ', players: ['Ann'] });
  assert.deepEqual(one, [{ id: 'a', name: 'Friday', players: ['Ann'] }]);
  const two = saveNamed(one, { id: 'b', name: 'friday', players: ['Ben'] });
  assert.deepEqual(two, [{ id: 'a', name: 'friday', players: ['Ben'] }]);
  assert.deepEqual(removeSaved(two, 'a'), []);
});

test('loading keeps usable entries and drops the rest', () => {
  const group = { id: 'a', name: 'G', players: ['Ann'] };
  assert.deepEqual(loadGroups([group, { ...group, players: [] }, { ...group, players: [3] }, { ...group, name: '' }, null]), [group]);
  const preset = { id: 'a', name: 'P', config: { ...DEFAULT_CONFIG } };
  assert.deepEqual(loadPresets([preset, { ...preset, config: null }, { ...preset, config: { ...DEFAULT_CONFIG, turns: 0 } }, 4]), [preset]);
  for (const junk of [null, {}, 'x']) {
    assert.deepEqual(loadGroups(junk), []);
    assert.deepEqual(loadPresets(junk), []);
  }
});

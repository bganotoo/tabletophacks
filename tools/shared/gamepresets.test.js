import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_PRESETS, configFor, saveNamed, removeSaved, loadGroups, groupSource, loadPresets, isValidPresetConfig } from './gamepresets.js';
import { DEFAULT_CONFIG } from './gametracker.js';

test('every built-in preset is named once and playable', () => {
  const names = BUILTIN_PRESETS.map((p) => p.name.toLowerCase());
  assert.equal(new Set(names).size, names.length, 'duplicate names');
  for (const p of BUILTIN_PRESETS) {
    assert.ok(p.name.trim());
    assert.ok(isValidPresetConfig({ ...DEFAULT_CONFIG, ...p.config }), p.name);
    for (const count of Object.keys(p.roundsByPlayers ?? {})) {
      assert.ok(isValidPresetConfig({ ...DEFAULT_CONFIG, ...configFor(p, Number(count)) }), `${p.name} for ${count}`);
    }
  }
});

test('configFor picks the rounds for the player count, else the preset\'s own', () => {
  const preset = { name: 'P', config: { rounds: 7, lowWins: true }, roundsByPlayers: { 3: 20 } };
  assert.deepEqual(configFor(preset, 3), { rounds: 20, lowWins: true });
  assert.deepEqual(configFor(preset, 9), preset.config);
  assert.deepEqual(configFor({ name: 'Q', config: { rounds: 7 } }, 3), { rounds: 7 });
});

test('a preset saved before newer options existed still loads', () => {
  const old = { id: 'a', name: 'P', config: { categories: ['Score'], turns: 1, rounds: 3, turnSeconds: null, lowWins: false } };
  assert.deepEqual(loadPresets([old]), [old]);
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

test('groupSource saves, replaces, and removes groups, and stores each change', () => {
  const kept = { 'game-groups': [{ id: 'a', name: 'Friday', players: ['Ann'] }, null] };
  const store = { get: (key, fallback) => kept[key] ?? fallback, set: (key, value) => { kept[key] = value; } };
  const groups = groupSource(store, () => 'b');
  assert.equal(groups.saved().length, 1);
  assert.equal(groups.save(' friday ', ['Ben']), 'a');
  assert.equal(groups.save('Sunday', ['Cy', 'Di']), 'b');
  assert.deepEqual(kept['game-groups'], [{ id: 'a', name: 'friday', players: ['Ben'] }, { id: 'b', name: 'Sunday', players: ['Cy', 'Di'] }]);
  groups.remove('a');
  assert.deepEqual(kept['game-groups'], groups.saved());
  assert.deepEqual(groups.saved().map((g) => g.id), ['b']);
});

/**
 * End-to-end checks for the export/import and backup/restore paths, walked the
 * same way the app.js files walk them — real tool state in, a JSON file out,
 * and the file back into a store. The app.js wiring itself needs a DOM and is
 * untested by convention, so this covers everything up to the button.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSnapshot,
  parseSnapshot,
  buildBackup,
  parseBackup,
  restorePlan,
} from './backup.js';
import { createStore } from './store.js';
import { createEncounter, addCombatant, nextTurn } from './encounter.js';
import { createBook } from './gametracker.js';

/** A fake DOM Storage, so `storageEntries`-shaped reads work in Node. */
function fakeStorage() {
  const map = new Map();
  return {
    map,
    get length() { return map.size; },
    key: (i) => [...map.keys()][i],
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

const entriesOf = (storage) => [...storage.map.entries()];

test('an encounter survives export, loss, and import', () => {
  let state = createEncounter();
  state = addCombatant(state, { id: 'a', name: 'Goblin', initiative: 14 });
  state = addCombatant(state, { id: 'b', name: 'Thistle', initiative: 19 });
  state = nextTurn(state);

  const file = JSON.stringify(buildSnapshot('encounter', state, new Date()), null, 2);
  const result = parseSnapshot(file, 'encounter');

  assert.equal(result.ok, true, result.error);
  assert.deepEqual(result.data, state);
  assert.equal(result.data.combatants.length, 2);
  assert.equal(result.data.turnIndex, state.turnIndex);
});

test('a backup reverts what it covered and leaves the rest alone', () => {
  const storage = fakeStorage();
  const store = createStore(storage);
  store.set('packs', [{ id: 'p1', name: 'My Pack', source: '{}' }]);
  store.set('encounter', addCombatant(createEncounter(), { id: 'a', name: 'Goblin', initiative: 11 }));
  store.set('library', [{ id: 'L1', data: 'kept' }]);
  storage.setItem('someone-elses-key', 'not ours');

  const file = JSON.stringify(buildBackup(entriesOf(storage), new Date()), null, 2);
  assert.ok(!file.includes('someone-elses-key'), 'a backup must not carry foreign keys');

  // Wreck things: edit the pack, clear the encounter, add a key the backup
  // never saw.
  store.set('packs', [{ id: 'p1', name: 'Ruined', source: 'broken' }]);
  store.set('encounter', createEncounter());
  store.set('game', createBook());

  const parsed = parseBackup(file);
  assert.equal(parsed.ok, true, parsed.error);
  const plan = restorePlan(entriesOf(storage), parsed.keys);
  assert.deepEqual(plan.replaced.sort(), ['th:encounter:v1', 'th:library:v1', 'th:packs:v1']);
  assert.deepEqual(plan.unaffected, ['th:game:v1']);

  for (const [key, value] of plan.writes) {
    assert.equal(store.setRaw(key, value), true);
  }

  assert.equal(store.get('packs', [])[0].name, 'My Pack');
  assert.equal(store.get('encounter', null).combatants[0].name, 'Goblin');
  assert.deepEqual(store.get('library', []), [{ id: 'L1', data: 'kept' }]);
  assert.notEqual(store.get('game', null), null, 'a key absent from the backup is untouched');
  assert.equal(storage.getItem('someone-elses-key'), 'not ours');
});

test('a backup naming a foreign key is refused at parse and at write', () => {
  const storage = fakeStorage();
  const store = createStore(storage);
  const hostile = '{"tabletophacks":"backup","version":1,"keys":{"authToken":"stolen"}}';

  assert.equal(parseBackup(hostile).ok, false);
  assert.equal(store.setRaw('authToken', 'stolen'), false);
  assert.equal(storage.getItem('authToken'), null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateLegacy } from './gamelegacy.js';
import { isValidGame, playerTotal } from './gametracker.js';
import { loadPresets } from './gamepresets.js';

let n = 0;
const makeId = () => `n${(n += 1)}`;

const score = {
  activeId: 's1',
  sheets: [
    {
      id: 's1', name: 'Catan night',
      players: [{ id: 'p1', name: 'Ada' }, { id: 'p2', name: 'Bo' }],
      columns: [{ id: 'c1', name: 'Roads' }, { id: 'c2', name: 'Cities' }],
      scores: { p1: { c1: 2, c2: 6 }, p2: { c2: -1 } },
    },
    { id: 's2', name: 'Empty', players: [], columns: [], scores: {} },
    { id: 's3', name: 'Template', players: [], columns: [{ id: 'c', name: 'Bonus' }], scores: {} },
    { id: 's4', name: 'No columns', players: [{ id: 'p', name: 'Cy' }], columns: [], scores: {} },
  ],
};
const timer = {
  round: 3, activeIndex: 1, perTurnMs: 45000, running: true, turnStartedAt: 1, turnElapsedBeforePause: 2000,
  players: [{ id: 'a', name: 'Dee', totalMs: 9000 }, { id: 'b', name: 'Eli', totalMs: 500 }],
};

test('score sheets become games with their columns as categories', () => {
  const { games, presets, activeId, moved } = migrateLegacy({ score, timer: null }, makeId);
  assert.deepEqual(moved, ['score']);
  assert.deepEqual(games.map((g) => g.name), ['Catan night', 'No columns']);
  assert.ok(games.every(isValidGame));
  assert.equal(activeId, games[0].id);
  assert.deepEqual(games[0].categories.map((c) => c.name), ['Roads', 'Cities']);
  assert.deepEqual(games[0].players.map((p) => playerTotal(games[0], p.id)), [8, -1]);
  assert.deepEqual(presets.map((p) => [p.name, p.config.categories]), [['Template', ['Bonus']]]);
  assert.equal(loadPresets(presets).length, 1);
});

test('a timer becomes a paused game that keeps its place and its times', () => {
  const { games: [g], moved } = migrateLegacy({ score: null, timer }, makeId);
  assert.deepEqual(moved, ['timer']);
  assert.ok(isValidGame(g));
  assert.deepEqual([g.round, g.activeIndex, g.turnSeconds, g.running, g.turnElapsedBeforePause], [3, 1, 45, false, 2000]);
  assert.deepEqual(g.players.map((p) => p.totalMs), [9000, 500]);
});

test('empty old data is cleared away without making a game', () => {
  const out = migrateLegacy({ score: { activeId: null, sheets: [] }, timer: { ...timer, players: [], activeIndex: 0 } }, makeId);
  assert.deepEqual(out, { games: [], presets: [], activeId: null, moved: ['timer', 'score'] });
});

test('missing or damaged data is neither converted nor marked for removal', () => {
  for (const junk of [null, 7, {}, { sheets: 'x' }, { players: [4] }]) {
    assert.deepEqual(migrateLegacy({ score: junk, timer: junk }, makeId).moved, []);
  }
});

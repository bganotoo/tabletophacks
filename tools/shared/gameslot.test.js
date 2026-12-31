import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from './store.js';
import { gameSlot } from './gameslot.js';
import * as qwixx from '../../games/qwixx/qwixx.js';
import * as express from '../../games/20-express/twentyexpress.js';
import * as rail from '../../games/rail-baron/railbaron.js';

const rules = {
  isValid: (v) => Array.isArray(v?.moves),
  isStarted: (g) => g.moves.length > 0,
  create: () => ({ who: 'Player 1', moves: [] }),
  renew: (g) => ({ ...g, moves: [] }),
};

function setup(saved) {
  const map = new Map();
  const store = createStore({
    getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: (k) => map.delete(k),
  });
  if (saved !== undefined) store.set('g', saved);
  return { slot: gameSlot(store, 'g', rules), stored: () => store.get('g', null) };
}

const A = { who: 'Ana', moves: [1, 2] };
const B = { who: 'Ana', moves: [9] };

test('a first visit opens a blank game with nothing to go back to', () => {
  const { slot } = setup();
  assert.deepEqual(slot.opening, rules.create());
  assert.equal(slot.previous(slot.opening), null);
});

test('unusable saved data is ignored', () => {
  const { slot } = setup({ junk: true });
  assert.deepEqual(slot.opening, rules.create());
  assert.equal(slot.previous(slot.opening), null);
});

test('landing opens a new game with the same players and offers the last one', () => {
  const { slot, stored } = setup(A);
  assert.deepEqual(slot.opening, { who: 'Ana', moves: [] });
  assert.deepEqual(slot.previous(slot.opening), A);
  assert.deepEqual(stored(), A);
});

test('a saved game nobody played keeps its players and is not offered', () => {
  const { slot } = setup({ who: 'Bo', moves: [] });
  assert.equal(slot.opening.who, 'Bo');
  assert.equal(slot.previous(slot.opening), null);
});

test('the last game stays saved until the new one has a move', () => {
  const { slot, stored } = setup(A);
  slot.save({ who: 'Cy', moves: [] });
  assert.deepEqual(stored(), A);
  slot.save(B);
  assert.deepEqual(stored(), B);
  assert.equal(slot.previous(B), null);
});

test('undoing the only move brings the last game back, on screen and in storage', () => {
  const { slot, stored } = setup(A);
  slot.save(B);
  slot.save(slot.opening);
  assert.deepEqual(slot.previous(slot.opening), A);
  assert.deepEqual(stored(), A);
});

test('reloading returns the last game and stops offering it', () => {
  const { slot, stored } = setup(A);
  assert.deepEqual(slot.reload(), A);
  assert.deepEqual(stored(), A);
  assert.equal(slot.previous(rules.create()), null);
});

test('New game sets the game in play aside, replacing an older one', () => {
  const { slot, stored } = setup(A);
  slot.save(B);
  const next = slot.renew(B);
  slot.save(next);
  assert.deepEqual(next, { who: 'Ana', moves: [] });
  assert.deepEqual(slot.previous(next), B);
  assert.deepEqual(stored(), B);
});

test('New game before any move does not lose the last game', () => {
  const { slot } = setup(A);
  assert.deepEqual(slot.previous(slot.renew(slot.opening)), A);
});

test('without a last game, setup alone is saved', () => {
  const { slot, stored } = setup();
  slot.save({ who: 'Dee', moves: [] });
  assert.equal(stored().who, 'Dee');
});

test('every helper reports a new game as not started and a move as started', () => {
  const q = qwixx.addBoard(qwixx.createGame(), { id: 'a' });
  assert.equal(qwixx.isStarted(qwixx.newGame(q)), false);
  assert.equal(qwixx.isStarted(qwixx.toggleMark(q, 'a', 'red', 2)), true);
  const x = express.addBoard(express.createGame(), { id: 'a' });
  assert.equal(express.isStarted(express.newGame(x)), false);
  assert.equal(express.isStarted(express.drawTile(x, express.TILES[0])), true);
  const r = rail.addPlayer(rail.createGame(), { id: 'a', name: 'Ana' });
  assert.equal(rail.isStarted(r), false);
  const home = rail.setCity(r, 'a', 'home', 'Boston');
  assert.equal(rail.isStarted(home), true);
  assert.equal(rail.isStarted(rail.newGame(home)), false);
});

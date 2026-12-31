import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLORS, NUMBERS, addBoard, blocked, createGame, isLocked, isMarked, isStarted, isValidGame, lockHolder,
  newGame, outcome, points, removeBoard, renameBoard, score, setEnded, standings, toggleClosed, toggleMark,
  togglePenalty,
} from './qwixx.js';

const game = (...ids) => ids.reduce((s, id) => addBoard(s, { id, name: id }), createGame());
const mark = (s, id, color, ...numbers) => numbers.reduce((acc, n) => toggleMark(acc, id, color, n), s);
const board = (s, id = 'a') => s.boards.find((b) => b.id === id);
const lockRow = (s, id, color) => mark(s, id, color, ...NUMBERS[color].slice(0, 5), NUMBERS[color][10]);

test('red and yellow count up, green and blue count down', () => {
  assert.deepEqual(COLORS, ['red', 'yellow', 'green', 'blue']);
  for (const c of ['red', 'yellow']) assert.deepEqual(NUMBERS[c], [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  for (const c of ['green', 'blue']) assert.deepEqual(NUMBERS[c], [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
});

test('points match the printed table', () => {
  assert.deepEqual([...Array(13).keys()].map(points), [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78]);
});

test('marking blocks everything to its left, in the row\'s own direction', () => {
  const s = mark(game('a'), 'a', 'red', 5);
  assert.equal(blocked(s, 'a', 'red', 4), 'skipped');
  assert.equal(blocked(s, 'a', 'red', 6), null);
  assert.deepEqual(board(mark(s, 'a', 'red', 3)).marks.red, [5]);

  const down = mark(game('a'), 'a', 'green', 9);
  assert.equal(blocked(down, 'a', 'green', 10), 'skipped');
  assert.equal(blocked(down, 'a', 'green', 8), null);
});

test('only the latest mark can be taken back', () => {
  let s = mark(game('a'), 'a', 'red', 3, 5);
  assert.equal(blocked(s, 'a', 'red', 3), 'marked');
  assert.equal(blocked(s, 'a', 'red', 5), null);
  s = mark(s, 'a', 'red', 3);
  assert.deepEqual(board(s).marks.red, [3, 5]);
  s = mark(s, 'a', 'red', 5);
  assert.deepEqual(board(s).marks.red, [3]);
  assert.equal(blocked(s, 'a', 'red', 4), null);
});

test('the last number needs five marks before it', () => {
  const four = mark(game('a'), 'a', 'blue', 12, 11, 10, 9);
  assert.equal(blocked(four, 'a', 'blue', 2), 'too-few');
  assert.equal(mark(four, 'a', 'blue', 2), four);
  assert.equal(blocked(mark(four, 'a', 'blue', 8), 'a', 'blue', 2), null);
});

test('marking the last number locks the row for everyone and scores the lock', () => {
  const s = lockRow(game('a', 'b'), 'a', 'red');
  assert.ok(isLocked(s, 'red'));
  assert.equal(lockHolder(s, 'red').id, 'a');
  assert.equal(score(board(s)).red, 28, 'six numbers and the lock');
  assert.equal(blocked(s, 'b', 'red', 2), 'locked');
  assert.equal(blocked(s, 'b', 'yellow', 2), null);
  const undone = mark(s, 'a', 'red', 12);
  assert.ok(!isLocked(undone, 'red'));
  assert.equal(score(board(undone)).red, 15);
});

test('a full row and its lock is 78', () => {
  assert.equal(score(board(mark(game('a'), 'a', 'green', ...NUMBERS.green))).green, 78);
});

test('two boards can lock the same row on one roll, if both qualify', () => {
  const ready = mark(game('a', 'b', 'c'), 'b', 'red', 2, 3, 4, 5, 6);
  const s = lockRow(ready, 'a', 'red');
  assert.equal(blocked(s, 'b', 'red', 12), null);
  assert.equal(blocked(s, 'b', 'red', 7), 'locked');
  assert.equal(blocked(s, 'c', 'red', 12), 'locked');
  assert.equal(score(board(mark(s, 'b', 'red', 12), 'b')).red, 28);
});

test('a row locked by someone off this device closes with no bonus, and can reopen', () => {
  const open = mark(game('a'), 'a', 'red', 2, 3);
  const s = toggleClosed(open, 'red');
  assert.ok(isLocked(s, 'red'));
  assert.equal(lockHolder(s, 'red'), undefined);
  assert.equal(score(board(s)).red, 3);
  assert.equal(blocked(s, 'a', 'red', 7), 'locked');
  assert.equal(blocked(s, 'a', 'red', 3), 'locked', 'a closed row does not lose marks to a stray tap');
  assert.ok(!isLocked(toggleClosed(s, 'red'), 'red'));
});

test('a lock held by a board cannot be toggled off from the lock itself', () => {
  const s = lockRow(game('a'), 'a', 'red');
  assert.equal(toggleClosed(s, 'red'), s);
});

test('penalties cost five each and stop at four', () => {
  let s = game('a');
  for (let i = 0; i < 4; i++) s = togglePenalty(s, 'a', i);
  assert.equal(board(s).penalties, 4);
  assert.deepEqual(score(board(s)), { red: 0, yellow: 0, green: 0, blue: 0, penalties: -20, total: -20 });
  assert.equal(board(togglePenalty(s, 'a', 0)).penalties, 3, 'tapping a marked box takes one back');
});

test('the game ends on two locked rows, four penalties, or by hand', () => {
  const s = game('a', 'b');
  assert.equal(outcome(s), null);
  const one = lockRow(s, 'a', 'red');
  assert.equal(outcome(one), null);
  assert.equal(outcome(toggleClosed(one, 'blue')), 'locks');
  let p = s;
  for (let i = 0; i < 4; i++) p = togglePenalty(p, 'b', i);
  assert.equal(outcome(p), 'penalties');
  assert.equal(outcome(setEnded(s, true)), 'called');
  assert.equal(outcome(setEnded(setEnded(s, true), false)), null);
});

test('standings run high to low and ties share a place', () => {
  let s = game('a', 'b', 'c');
  s = togglePenalty(s, 'a', 0);
  s = mark(s, 'b', 'red', 2);
  s = mark(s, 'c', 'blue', 7);
  assert.deepEqual(standings(s).map((r) => [r.board.id, r.score.total, r.place]), [['b', 1, 1], ['c', 1, 1], ['a', -5, 3]]);
});

test('boards are named, renamed, and removed, but the last one stays', () => {
  let s = addBoard(addBoard(createGame(), { id: 'x' }), { id: 'y', name: '  Bo ' });
  assert.deepEqual(s.boards.map((b) => b.name), ['Player 1', 'Bo']);
  s = renameBoard(s, 'y', '   ');
  assert.equal(board(s, 'y').name, 'Bo');
  s = removeBoard(renameBoard(s, 'y', 'Cy'), 'x');
  assert.deepEqual(s.boards.map((b) => b.name), ['Cy']);
  assert.equal(removeBoard(s, 'y'), s);
  assert.equal(addBoard(s, { id: 'z' }).boards[1].name, 'Player 2');
});

test('a row stays locked when the board that locked it is removed', () => {
  const s = removeBoard(lockRow(game('a', 'b'), 'a', 'red'), 'a');
  assert.deepEqual(s.closed, ['red']);
  assert.equal(blocked(s, 'b', 'red', 2), 'locked');
});

test('a default name never repeats one in use', () => {
  const s = removeBoard(addBoard(addBoard(createGame(), { id: 'x' }), { id: 'y' }), 'x');
  assert.equal(addBoard(s, { id: 'z' }).boards[1].name, 'Player 1');
});

test('a new game keeps the boards and clears the rest', () => {
  const s = newGame(setEnded(togglePenalty(toggleClosed(lockRow(game('a', 'b'), 'a', 'red'), 'blue'), 'b', 0), true));
  assert.deepEqual(s, game('a', 'b'));
});

test('a game counts as started once anything is marked', () => {
  const s = game('a');
  assert.ok(!isStarted(s));
  for (const next of [mark(s, 'a', 'red', 4), togglePenalty(s, 'a', 0), toggleClosed(s, 'red'), setEnded(s, true)]) {
    assert.ok(isStarted(next));
  }
});

test('moves never change the state they were given', () => {
  const s = game('a');
  const before = structuredClone(s);
  togglePenalty(toggleClosed(lockRow(s, 'a', 'red'), 'blue'), 'a', 0);
  assert.deepEqual(s, before);
});

test('saved games are checked before use', () => {
  const good = togglePenalty(toggleClosed(lockRow(game('a', 'b'), 'a', 'red'), 'blue'), 'b', 0);
  assert.ok(isValidGame(JSON.parse(JSON.stringify(good))));
  const broken = (fn) => { const s = structuredClone(good); fn(s); return s; };
  for (const bad of [
    null, 7, 'x', {}, [], { boards: [] }, createGame(),
    broken((s) => { s.boards[0] = null; }),
    broken((s) => { s.boards[0].name = 5; }),
    broken((s) => { delete s.boards[0].marks.blue; }),
    broken((s) => { s.boards[0].marks.red = [5, 3]; }),
    broken((s) => { s.boards[0].marks.red = [13]; }),
    broken((s) => { s.boards[0].marks.red = [2, 12]; }),
    broken((s) => { s.boards[0].penalties = 5; }),
    broken((s) => { s.boards[1].id = 'a'; }),
    broken((s) => { s.closed = ['pink']; }),
    broken((s) => { delete s.closed; }),
  ]) assert.equal(isValidGame(bad), false, JSON.stringify(bad));
  assert.ok(isMarked(board(good), 'red', 12));
});

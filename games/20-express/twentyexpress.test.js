import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARS, TILES, WILD, addBoard, canDraw, copiesLeft, carPosition, createGame, drawTile, isFresh, isOver, isStarted,
  isValidGame, latestCar, newGame, pendingTile, placeTile, points, removeBoard, renameBoard, score, seriesOf, standings,
  tileAt, waiting,
} from './twentyexpress.js';

const game = (...ids) => ids.reduce((s, id) => addBoard(s, { id, name: id }), createGame());
const board = (s, id = 'a') => s.boards.find((b) => b.id === id);
/** Draw each tile and put it in the given car: [[tile, car], ...] */
const play = (s, moves, id = 'a') => moves.reduce((acc, [tile, car]) => placeTile(drawTile(acc, tile), id, car), s);
/** Fill cars from the left; null leaves a gap. */
const train = (tiles) => play(game('a'), tiles.map((t, i) => [t, i]).filter(([t]) => t !== null));
const lengths = (tiles) => {
  const s = train(tiles);
  return seriesOf(s, board(s)).map((x) => x.length);
};

test('the bag holds 40 tiles: 11-19 twice, everything else once', () => {
  const s = createGame();
  assert.equal(TILES.reduce((sum, t) => sum + copiesLeft(s, t), 0), 40);
  for (const t of [1, 10, 20, 30, WILD]) assert.equal(copiesLeft(s, t), 1);
  for (const t of [11, 15, 19]) assert.equal(copiesLeft(s, t), 2);
});

test('points match the printed table', () => {
  assert.deepEqual(Array.from({ length: 20 }, (_, i) => points(i + 1)),
    [0, 1, 3, 5, 7, 9, 11, 15, 20, 25, 30, 35, 40, 50, 60, 70, 85, 100, 150, 300]);
});

test('the rulebook example scores 30', () => {
  const s = train([3, 4, 7, 6, 10, 9, 14, WILD, 15, 20, 22, 26, 27, 28, 16, 18, 19, 11, 12, 14]);
  assert.deepEqual(seriesOf(s, board(s)).map((x) => x.points), [3, 1, 20, 3, 3]);
  assert.equal(score(s, board(s)), 30);
  assert.equal(isOver(s), true);
});

test('the other rulebook series', () => {
  assert.deepEqual(lengths([4, 6, 17, 23, 25, 29]), [6]);
  assert.deepEqual(lengths([7, 10, 11, 11, 15]), [5]);
  assert.deepEqual(lengths([5, 12, WILD, 14, 17, 21, 23, 27]), [8]);
  assert.deepEqual(lengths([2, 9, 13, 16, 19, 8, 10, 15]), [5, 3]);
});

test('a perfect train scores 300', () => {
  const s = train(Array.from({ length: CARS }, (_, i) => i + 1));
  assert.equal(score(s, board(s)), 300);
});

test('a wild between two series joins the longer one, and only that one', () => {
  assert.deepEqual(lengths([5, 9, 12, WILD, 3, 4]), [4, 2]);
  assert.deepEqual(lengths([5, 9, WILD, 3, 4, 8]), [2, 4]);
  assert.deepEqual(lengths([9, WILD, 3]), [2, 1]);
});

test('a wild fits between equal numbers and at either end', () => {
  assert.deepEqual(lengths([11, WILD, 11]), [3]);
  assert.deepEqual(lengths([WILD, 1]), [2]);
  assert.deepEqual(lengths([30, WILD]), [2]);
  assert.deepEqual(lengths([WILD]), [1]);
});

test('gaps are skipped over, and a series knows the cars it spans', () => {
  const s = train([null, 3, null, 8, 2]);
  assert.deepEqual(seriesOf(s, board(s)), [
    { start: 1, end: 3, length: 2, points: 1 },
    { start: 4, end: 4, length: 1, points: 0 },
  ]);
  assert.equal(score(game('a'), board(game('a'))), 0);
});

test('a tile runs out', () => {
  let s = play(game('a'), [[14, 0], [14, 1]]);
  assert.equal(copiesLeft(s, 14), 0);
  assert.equal(drawTile(s, 14), s);
  s = play(s, [[WILD, 2]]);
  assert.equal(drawTile(s, WILD), s);
  assert.equal(drawTile(s, 31), s);
});

test('the next draw waits for every train', () => {
  let s = drawTile(game('a', 'b'), 5);
  assert.equal(canDraw(s), false);
  s = placeTile(s, 'a', 0);
  assert.deepEqual(waiting(s).map((b) => b.id), ['b']);
  assert.equal(drawTile(s, 6), s);
  s = placeTile(s, 'b', 3);
  assert.equal(canDraw(s), true);
  assert.deepEqual(drawTile(s, 6).drawn, [5, 6]);
});

test('a draw can be corrected until someone places it', () => {
  let s = drawTile(game('a', 'b'), 5);
  assert.equal(isFresh(s), true);
  s = drawTile(s, 6);
  assert.deepEqual(s.drawn, [6]);
  assert.equal(copiesLeft(s, 5), 1);
  s = placeTile(s, 'a', 0);
  assert.equal(isFresh(s), false);
  assert.equal(drawTile(s, 7), s);
});

test('a tile goes in an empty car, once', () => {
  const s = play(game('a'), [[5, 4]]);
  assert.equal(tileAt(s, board(s), 4), 5);
  assert.equal(placeTile(s, 'a', 6), s, 'nothing to place');
  const next = play(s, [[6, 5]]);
  const drawn = drawTile(next, 7);
  assert.equal(placeTile(drawn, 'a', 4), drawn, 'taken by an earlier tile');
});

test('the latest tile can be taken back and moved', () => {
  let s = play(game('a'), [[5, 0], [14, 1]]);
  assert.equal(latestCar(board(s)), 1);
  s = placeTile(s, 'a', 1);
  assert.equal(pendingTile(s, board(s)), 14);
  assert.equal(latestCar(board(s)), 0);
  s = placeTile(s, 'a', 9);
  assert.equal(tileAt(s, board(s), 9), 14);
  assert.equal(latestCar(board(game('a'))), -1);
});

test('a train added late catches up in order', () => {
  let s = addBoard(play(game('a'), [[5, 0], [14, 1]]), { id: 'b' });
  assert.equal(canDraw(s), false);
  assert.equal(pendingTile(s, board(s, 'b')), 5);
  s = placeTile(s, 'b', 0);
  assert.equal(pendingTile(s, board(s, 'b')), 14);
  s = placeTile(s, 'b', 1);
  assert.equal(pendingTile(s, board(s, 'b')), null);
  assert.equal(canDraw(s), true);
});

test('no more than twenty tiles', () => {
  const s = train(Array.from({ length: CARS }, (_, i) => i + 1));
  assert.equal(canDraw(s), false);
  assert.equal(drawTile(s, 25), s);
});

test('cars follow the printed sheet, each next to the one before', () => {
  const at = Array.from({ length: CARS }, (_, i) => carPosition(i));
  const spot = ({ row, column }) => [row, column];
  assert.deepEqual([0, 4, 5, 14, 15, 19].map((i) => spot(at[i])), [[6, 1], [2, 1], [1, 1], [1, 10], [2, 10], [6, 10]]);
  const step = { top: [-1, 0], bottom: [1, 0], left: [0, -1], right: [0, 1] };
  const move = (p, side) => [p.row + step[side][0], p.column + step[side][1]];
  for (let i = 1; i < CARS; i++) {
    assert.deepEqual(move(at[i - 1], at[i - 1].to), spot(at[i]), `out of car ${i}`);
    assert.deepEqual(move(at[i], at[i].from), spot(at[i - 1]), `into car ${i + 1}`);
  }
});

test('names default, trim, and never go blank', () => {
  let s = addBoard(addBoard(createGame(), { id: 'a' }), { id: 'b' });
  assert.deepEqual(s.boards.map((b) => b.name), ['Player 1', 'Player 2']);
  s = removeBoard(s, 'a');
  s = addBoard(s, { id: 'c' });
  assert.deepEqual(s.boards.map((b) => b.name), ['Player 2', 'Player 1']);
  assert.equal(board(renameBoard(s, 'c', '  Ana '), 'c').name, 'Ana');
  assert.equal(renameBoard(s, 'c', '  '), s);
});

test('the last train stays', () => {
  const s = game('a');
  assert.equal(removeBoard(s, 'a'), s);
});

test('a new game keeps the players', () => {
  const s = newGame(play(game('a', 'b'), [[5, 0]]));
  assert.deepEqual(s.boards.map((b) => b.name), ['a', 'b']);
  assert.equal(isStarted(s), false);
  assert.equal(isStarted(drawTile(s, 1)), true);
});

test('standings share a place on a tie', () => {
  let s = game('a', 'b', 'c');
  for (const [tile, cars] of [[5, [0, 0, 1]], [9, [1, 1, 0]]]) {
    s = drawTile(s, tile);
    ['a', 'b', 'c'].forEach((id, i) => { s = placeTile(s, id, cars[i]); });
  }
  assert.deepEqual(standings(s).map((r) => [r.place, r.board.id, r.score]), [[1, 'a', 1], [1, 'b', 1], [3, 'c', 0]]);
});

test('saved games are checked before use', () => {
  const good = play(game('a', 'b'), [[5, 0]]);
  assert.ok(isValidGame(JSON.parse(JSON.stringify(good))));
  assert.ok(isValidGame(drawTile(game('a'), WILD)));
  const withCars = (cars) => ({ ...good, boards: [{ ...good.boards[0], cars }] });
  const empty = Array(CARS).fill(null);
  for (const bad of [
    null, {}, 7, createGame(), { ...good, drawn: [31] }, { ...good, drawn: [5, 5] },
    { ...good, drawn: Array(21).fill(1) }, { ...good, drawn: null },
    { ...good, boards: [good.boards[0], good.boards[0]] },
    withCars([]), withCars(null), withCars(empty.with(0, 1)), withCars(empty.with(0, 0).with(1, 0)), withCars(empty.with(0, '0')),
  ]) assert.equal(isValidGame(bad), false, JSON.stringify(bad));
});

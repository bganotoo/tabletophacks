import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_PLAYERS, ROUNDS, addPlayer, canEnd, cardsIn, createGame, dealerOf, endGame, isStarted, isValidGame,
  moveUp, newGame, nextRound, nobodyOut, parseScore, removePlayer, renamePlayer, setDealer, setScore,
  standings, totals, wildName, wildRank,
} from './fivecrowns.js';

const game = (ids = ['a', 'b', 'c']) => createGame(ids);
const fill = (state, scores) => scores.reduce((s, score, seat) => setScore(s, s.rounds.length - 1, seat, score), state);
/** Play complete rounds in order. */
const play = (state, rounds) => rounds.reduce((s, scores) => nextRound(fill(s, scores)), state);
const whole = () => play(game(), Array.from({ length: ROUNDS }, (_, i) => [0, i, 10]));
const names = (state) => state.players.map((p) => p.name);
const ids = (state) => state.players.map((p) => p.id);

test('hands run from 3 cards to 13, and the matching rank is wild', () => {
  const rounds = Array.from({ length: ROUNDS }, (_, i) => i);
  assert.deepEqual(rounds.map(cardsIn), [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  assert.deepEqual(rounds.map(wildRank), ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']);
  assert.deepEqual([0, 7, 8, 9, 10].map(wildName), ['3s', '10s', 'Jacks', 'Queens', 'Kings']);
});

test('the deal passes left each round and comes back around', () => {
  const s = game();
  assert.deepEqual([0, 1, 2, 3, 10].map((i) => dealerOf(s, i).id), ['a', 'b', 'c', 'a', 'b']);
  assert.deepEqual([0, 1, 2].map((i) => dealerOf(setDealer(s, 'c'), i).id), ['c', 'a', 'b']);
});

test('scores add up, round by round', () => {
  const s = play(game(), [[0, 12, 50], [7, 0, 20]]);
  assert.deepEqual(totals(s), [7, 12, 70]);
  assert.deepEqual(totals(s, 1), [0, 12, 50]);
  assert.deepEqual(totals(setScore(s, 2, 0, 5)), [12, 12, 70]);
});

test('the next round waits for every score', () => {
  const s = fill(game(), [0, 5]);
  assert.equal(nextRound(s), s);
  assert.equal(nextRound(setScore(s, 0, 2, 9)).rounds.length, 2);
});

test('the game ends after round 11', () => {
  const s = whole();
  assert.equal(s.rounds.length, 11);
  assert.equal(s.over, true);
  assert.equal(nextRound(s), s);
  assert.equal(isValidGame(s), true);
  assert.deepEqual(totals(s), [0, 55, 110]);
});

test('the lowest total wins, and ties share a place', () => {
  const s = endGame(play(game(), [[30, 0, 12], [0, 12, 0]]));
  assert.deepEqual(standings(s).map((r) => [r.player.id, r.score, r.place]), [['b', 12, 1], ['c', 12, 1], ['a', 30, 3]]);
});

test('an earlier score can be corrected but not blanked, even after the game', () => {
  const s = play(game(), [[0, 5, 6]]);
  assert.deepEqual(totals(setScore(s, 0, 1, 15)), [0, 15, 6]);
  assert.equal(setScore(s, 0, 1, null), s);
  const done = whole();
  assert.equal(setScore(done, 10, 1, null), done);
  assert.equal(totals(setScore(done, 10, 1, 0))[1], 45);
});

test('the round being played can be blanked', () => {
  assert.equal(setScore(fill(game(), [4]), 0, 0, null).rounds[0][0], null);
});

test('only real scores and seats are accepted', () => {
  const s = game();
  for (const bad of [-1, 1.5, NaN, 1000, '5', undefined]) assert.equal(setScore(s, 0, 0, bad), s);
  assert.equal(setScore(s, 1, 0, 5), s);
  assert.equal(setScore(s, 0, 3, 5), s);
});

test('typed scores are read, blank or not', () => {
  assert.deepEqual([' 47 ', '0', '007', ''].map(parseScore), [47, 0, 7, null]);
  for (const bad of ['-3', '4.5', 'x', '1000', '1e2']) assert.equal(parseScore(bad), undefined, bad);
});

test('a full round without a 0 is flagged', () => {
  assert.equal(nobodyOut([3, 4]), true);
  assert.equal(nobodyOut([3, 0]), false);
  assert.equal(nobodyOut([3, null]), false);
});

test('ending early drops the round in progress and keeps a finished one', () => {
  assert.equal(canEnd(game()), false);
  assert.equal(endGame(fill(play(game(), [[0, 1, 2]]), [9])).rounds.length, 1);
  const s = endGame(fill(game(), [0, 1, 2]));
  assert.equal(s.rounds.length, 1);
  assert.equal(isValidGame(s), true);
  assert.equal(endGame(s), s);
});

test('players join and leave during round one, scores with them', () => {
  const s = addPlayer(fill(game(), [1, 2, 3]), 'd');
  assert.deepEqual(names(s), ['Player 1', 'Player 2', 'Player 3', 'Player 4']);
  assert.deepEqual(s.rounds, [[1, 2, 3, null]]);
  const fewer = removePlayer(s, 'b');
  assert.deepEqual(fewer.rounds, [[1, 3, null]]);
  assert.deepEqual(names(addPlayer(fewer, 'e')).at(-1), 'Player 2');
});

test('the table keeps two players and stops at the most', () => {
  const two = game(['a', 'b']);
  assert.equal(removePlayer(two, 'a'), two);
  const full = game(Array.from({ length: MAX_PLAYERS }, (_, i) => `p${i}`));
  assert.equal(addPlayer(full, 'x'), full);
});

test('when the dealer leaves, the deal goes to the left', () => {
  assert.equal(removePlayer(game(), 'a').dealer, 'b');
  assert.equal(removePlayer(setDealer(game(), 'c'), 'c').dealer, 'a');
  assert.equal(removePlayer(game(), 'b').dealer, 'a');
});

test('moving up swaps seats and scores; the first deal stays with its player', () => {
  const s = moveUp(fill(game(), [1, 2, 3]), 'b');
  assert.deepEqual(ids(s), ['b', 'a', 'c']);
  assert.deepEqual(s.rounds, [[2, 1, 3]]);
  assert.equal(s.dealer, 'a');
  assert.equal(moveUp(s, 'b'), s);
});

test('seats and the first deal are fixed after round one', () => {
  const s = play(game(), [[0, 1, 2]]);
  assert.equal(addPlayer(s, 'd'), s);
  assert.equal(removePlayer(s, 'a'), s);
  assert.equal(moveUp(s, 'b'), s);
  assert.equal(setDealer(s, 'b'), s);
});

test('renaming trims, and a blank keeps the old name', () => {
  const s = game();
  assert.equal(names(renamePlayer(s, 'a', ' Ana '))[0], 'Ana');
  assert.equal(renamePlayer(s, 'a', '  '), s);
  assert.equal(renamePlayer(s, 'a', 'Player 1'), s);
});

test('a new game keeps the players and first dealer', () => {
  const s = newGame(setDealer(renamePlayer(game(), 'b', 'Bo'), 'b'));
  assert.deepEqual(names(s), ['Player 1', 'Bo', 'Player 3']);
  assert.equal(s.dealer, 'b');
  assert.equal(isStarted(s), false);
  assert.equal(isStarted(setScore(s, 0, 0, 0)), true);
  assert.equal(isStarted(newGame(whole())), false);
});

test('saved games are checked', () => {
  const s = play(game(), [[0, 1, 2]]);
  assert.equal(isValidGame(JSON.parse(JSON.stringify(s))), true);
  const bad = [
    null, {}, [], { ...s, players: s.players.slice(1) }, { ...s, players: [s.players[0], s.players[0], s.players[1]] },
    { ...s, dealer: 'z' }, { ...s, rounds: [] }, { ...s, over: true }, { ...s, rounds: [[null, 1, 2], [0, 1, 2]] },
    { ...s, rounds: [[0, 1]] }, { ...s, rounds: [[0, 1, -2]] }, { ...s, rounds: Array(12).fill([0, 1, 2]) },
  ];
  for (const v of bad) assert.equal(isValidGame(v), false, JSON.stringify(v));
});

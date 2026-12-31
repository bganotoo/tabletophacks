import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bidBalance, biddingOrder, bidsIn, canEnd, createGame, dealerOf, endGame, enter, handCount,
  handPoints, isComplete, isLastHand, isValidGame, nextEntry, nextHand, pointsIn, putHand, renamePlayer,
  standings, totals, tricksOff,
} from './wizard.js';

const game = (names = ['Paul', 'Thomas', 'Marie']) => createGame(names.map((name) => ({ id: name, name })));
const hand = (bids, took = bids.map(() => null)) => ({ bids, took });
/** Play complete hands in order: [[bids, took], ...] */
const play = (state, hands) =>
  hands.reduce((s, [bids, took]) => nextHand(putHand(s, s.hands.length - 1, hand(bids, took))), state);
/** Any complete hand: the first seat bids and takes everything. */
const sweep = (players, cards) => {
  const all = Array.from({ length: players }, (_, i) => (i ? 0 : cards));
  return [all, all];
};
const whole = (names) => play(game(names), Array.from({ length: handCount(names.length) }, (_, i) => sweep(names.length, i + 1)));

test('the deck runs out after 20, 15, 12, or 10 hands', () => {
  assert.deepEqual([3, 4, 5, 6].map(handCount), [20, 15, 12, 10]);
});

test('an exact bid scores 20 and 10 a trick; a miss costs 10 for each trick out', () => {
  assert.equal(handPoints(0, 0), 20);
  assert.equal(handPoints(2, 2), 40);
  assert.equal(handPoints(2, 1), -10);
  assert.equal(handPoints(0, 3), -30);
});

test("the rulebook's three sample hands", () => {
  const s = play(game(), [
    [[0, 1, 1], [0, 0, 1]],
    [[2, 0, 0], [1, 0, 1]],
    [[0, 2, 1], [1, 2, 0]],
  ]);
  assert.deepEqual([0, 1, 2].map((i) => pointsIn(s.hands[i], i)), [[20, -10, 30], [-10, 20, -10], [-10, 40, -10]]);
  assert.deepEqual(totals(s), [0, 50, 10]);
  assert.deepEqual(totals(s, 1), [20, -10, 30]);
});

test('the first player deals first, the deal moves left, and the dealer bids last', () => {
  const s = game(['a', 'b', 'c', 'd']);
  assert.deepEqual([0, 1, 3, 4].map((i) => dealerOf(s, i)), [0, 1, 3, 0]);
  assert.deepEqual(biddingOrder(s, 0), [1, 2, 3, 0]);
  assert.deepEqual(biddingOrder(s, 2), [3, 0, 1, 2]);
});

test('entries are asked for in bidding order: all the bids, then all the tricks', () => {
  const s = game();
  let h = s.hands[0];
  const asked = [];
  for (let next = nextEntry(s, 0, h); next; next = nextEntry(s, 0, h)) {
    asked.push(`${next.column}${next.seat}`);
    h = enter(h, 0, next.column, next.seat, 0);
  }
  // The dealer's tricks are filled in from the rest.
  assert.deepEqual(asked, ['bids1', 'bids2', 'bids0', 'took1', 'took2']);
  assert.deepEqual(h.took, [1, 0, 0]);
  assert.equal(isComplete(h, 0), true);
});

test('the last tricks are left blank when the others already have too many', () => {
  const h = enter(hand([1, 1, 1], [2, null, null]), 2, 'took', 1, 2);
  assert.deepEqual(h.took, [2, 2, null]);
  assert.equal(tricksOff(h, 2), 1);
});

test('tricks that do not add up are reported and keep the hand open', () => {
  assert.equal(tricksOff(hand([1, 1, 1], [1, null, null]), 2), 0);
  const h = hand([1, 1, 1], [1, 1, 0]);
  assert.equal(tricksOff(h, 2), -1);
  assert.equal(isComplete(h, 2), false);
  assert.equal(pointsIn(h, 2), null);
});

test('a number the hand does not have is refused', () => {
  const h = hand([null, null, null]);
  for (const bad of [-1, 3, 1.5, NaN]) assert.equal(enter(h, 1, 'bids', 0, bad), h);
  assert.deepEqual(enter(h, 1, 'bids', 0, 2).bids, [2, null, null]);
});

test('bids are compared with the tricks there are', () => {
  assert.equal(bidBalance(hand([1, 2, 1]), 2), 1);
  assert.equal(bidBalance(hand([1, 1, 1]), 2), 0);
  assert.equal(bidsIn(hand([1, null, 1])), false);
});

test('the next hand waits for a complete one', () => {
  const s = game();
  assert.equal(nextHand(s), s);
  assert.equal(play(s, [sweep(3, 1)]).hands.length, 2);
});

test('the game ends after the hand that deals the whole deck', () => {
  const s = whole(['a', 'b', 'c', 'd', 'e', 'f']);
  assert.equal(s.hands.length, 10);
  assert.equal(isLastHand(s, 9), true);
  assert.equal(isLastHand(s, 8), false);
  assert.equal(s.over, true);
  assert.equal(nextHand(s), s);
  assert.equal(isValidGame(s), true);
});

test('ending early drops the hand in progress', () => {
  assert.equal(canEnd(game()), false);
  const s = play(game(), [sweep(3, 1)]);
  const ended = endGame(putHand(s, 1, hand([1, 0, null])));
  assert.equal(ended.hands.length, 1);
  assert.equal(ended.over, true);
  assert.equal(isValidGame(ended), true);
  assert.equal(endGame(ended), ended);
});

test('ending early keeps a finished hand', () => {
  const s = putHand(game(), 0, hand(...sweep(3, 1)));
  assert.equal(endGame(s).hands.length, 1);
});

test('an earlier hand can be corrected, but not left incomplete', () => {
  const s = play(game(), [sweep(3, 1)]);
  assert.equal(putHand(s, 0, hand([1, 0, 0], [0, 0, 0])), s);
  assert.deepEqual(totals(putHand(s, 0, hand([1, 0, 0], [0, 1, 0]))), [-10, -10, 20]);
});

test('standings run high to low and share tied places', () => {
  const s = endGame(play(game(), [[[1, 0, 0], [1, 0, 0]]]));
  assert.deepEqual(standings(s).map((r) => [r.player.name, r.score, r.place]), [['Paul', 30, 1], ['Thomas', 20, 2], ['Marie', 20, 2]]);
});

test('renaming trims, and a blank keeps the old name', () => {
  const s = game();
  assert.equal(renamePlayer(s, 'Paul', ' Pablo ').players[0].name, 'Pablo');
  assert.equal(renamePlayer(s, 'Paul', '  '), s);
});

test('saved games are checked', () => {
  const s = play(game(), [sweep(3, 1)]);
  assert.equal(isValidGame(JSON.parse(JSON.stringify(s))), true);
  const bad = [
    null, {}, [], { ...s, players: s.players.slice(1) }, { ...s, players: [s.players[0], s.players[0], s.players[1]] },
    { ...s, hands: [] }, { ...s, over: true },
    { ...s, hands: [hand([1, 0, 0]), hand([null, null, null])] }, { ...s, hands: [hand([2, 0, 0])] },
    { ...s, hands: [hand([1, 0])] },
  ];
  for (const v of bad) assert.equal(isValidGame(v), false, JSON.stringify(v));
});

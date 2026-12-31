import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from './gametracker.js';

let n = 0;
const id = () => `id${(n += 1)}`;
const config = (over = {}) => T.cleanConfig({ ...T.DEFAULT_CONFIG, ...over }, id);
const game = (over = {}, names = ['Ann', 'Ben']) =>
  T.createGame({
    id: id(), name: 'Test', config: config(over),
    players: names.map((name) => ({ id: name.toLowerCase(), name })),
  });
const at = (g) => [g.round, g.turn, g.players[g.activeIndex].name];
const S = (round, turn = 1) => ({ round, turn });

test('cleanConfig: blanks mean no limit, and names get ids', () => {
  const c = T.cleanConfig({ categories: [' Gold ', { id: 'x', name: 'War' }], turns: '', rounds: '', turnSeconds: '0' }, () => 'new');
  assert.deepEqual(c, {
    categories: [{ id: 'new', name: 'Gold' }, { id: 'x', name: 'War' }],
    turns: 1, rounds: null, turnSeconds: null, lowWins: false,
  });
  assert.equal(T.cleanConfig({ categories: ['a'], rounds: '5' }, id).rounds, 5);
});

test('cleanConfig refuses what cannot be played', () => {
  for (const bad of [{ categories: [] }, { categories: [' '] }, { turns: 0 }, { turns: 1.5 }, { rounds: -1 }, { rounds: 'x' }, { rounds: 9999 }, { turnSeconds: -5 }]) {
    assert.throws(() => config(bad), T.TrackerError, JSON.stringify(bad));
  }
});

test('presetConfig strips ids and play state', () => {
  assert.deepEqual(T.presetConfig(game({ categories: ['A', 'B'], rounds: 3 })), {
    categories: ['A', 'B'], turns: 1, rounds: 3, turnSeconds: null, lowWins: false,
  });
});

test('a game needs a player, at creation and ever after', () => {
  assert.throws(() => game({}, []), /at least one player/);
  assert.throws(() => T.removePlayer(game({}, ['Solo']), 'solo'), /at least one player/);
});

test('endTurn walks players, then turns, then rounds, then ends the game', () => {
  let g = game({ turns: 2, rounds: 2 });
  const seen = [at(g)];
  while (!g.over) {
    g = T.endTurn(g, 0);
    seen.push(at(g));
  }
  assert.deepEqual(seen, [
    [1, 1, 'Ann'], [1, 1, 'Ben'], [1, 2, 'Ann'], [1, 2, 'Ben'],
    [2, 1, 'Ann'], [2, 1, 'Ben'], [2, 2, 'Ann'], [2, 2, 'Ben'], [2, 2, 'Ben'],
  ]);
  assert.equal(T.endTurn(g, 0), g);
});

test('goBack retraces endTurn exactly, including out of game over', () => {
  let g = game({ turns: 2, rounds: 2 });
  const path = [];
  while (!g.over) { path.push(at(g)); g = T.endTurn(g, 0); }
  while (path.length) { g = T.goBack(g, 0); assert.deepEqual(at(g), path.pop()); assert.equal(g.over, false); }
  assert.equal(T.canGoBack(g), false);
  assert.equal(T.goBack(g, 0), g);
});

test('an open-ended solo game just keeps adding rounds', () => {
  let g = game({}, ['Solo']);
  for (let i = 0; i < 50; i += 1) g = T.endTurn(g, 0);
  assert.equal(g.round, 51);
  assert.equal(g.over, false);
});

test('endRound skips the rest of a round, and finishes the last one', () => {
  let g = T.endTurn(game({ turns: 3, rounds: 2 }), 0);
  g = T.endRound(g, 0);
  assert.deepEqual(at(g), [2, 1, 'Ann']);
  assert.equal(T.endRound(g, 0).over, true);
});

test('the clock is computed, pauses, and banks on hand-off', () => {
  let g = T.toggleClock(game({ turnSeconds: 60 }), 1000);
  assert.equal(T.turnElapsedMs(g, 11000), 10000);
  assert.equal(T.turnRemainingMs(g, 11000), 50000);
  g = T.toggleClock(g, 11000);
  assert.equal(T.turnElapsedMs(g, 999999), 10000);
  g = T.endTurn(T.toggleClock(g, 20000), 25000);
  assert.equal(T.playerTotalMs(g, 'ann', 27000), 15000);
  assert.equal(T.playerTotalMs(g, 'ben', 27000), 2000, 'the live turn counts for whoever is up');
  assert.equal(T.turnElapsedMs(T.resetClock(g, 30000), 31000), 1000);
});

test('expiry needs a limit and a live game', () => {
  const run = (g) => T.toggleClock(g, 0);
  assert.equal(T.isExpired(run(game({ turnSeconds: 5 })), 4999), false);
  assert.equal(T.isExpired(run(game({ turnSeconds: 5 })), 5000), true);
  assert.equal(T.isExpired(run(game()), 1e9), false);
  const over = T.endRound(run(game({ rounds: 1, turnSeconds: 5 })), 100);
  assert.equal(over.running, false, 'finishing stops the clock');
  assert.equal(T.isExpired(over, 1e9), false);
  assert.equal(T.toggleClock(over, 0), over);
});

test('scores are kept per player, slot, and category, and total up', () => {
  let g = T.endRound(game({ categories: ['Gold', 'War'], turns: 2 }), 0);
  const [gold, war] = g.categories.map((c) => c.id);
  g = T.setScore(g, 'ann', S(1), gold, '3');
  g = T.setScore(g, 'ann', S(1, 2), gold, -1);
  g = T.setScore(g, 'ann', S(2), war, 0.1);
  g = T.setScore(g, 'ann', S(2), gold, 0.2);
  assert.equal(T.getScore(g, 'ann', S(1), gold), 3);
  assert.equal(T.getScore(g, 'ann', S(1), war), null);
  assert.equal(T.playerTotal(g, 'ann'), 2.3);
  g = T.setScore(g, 'ann', S(1), gold, ' ');
  assert.equal(T.getScore(g, 'ann', S(1), gold), null);
  assert.throws(() => T.setScore(g, 'ann', S(1), gold, 'lots'), T.TrackerError);
  assert.deepEqual(T.slots(g), [S(1), S(1, 2), S(2), S(2, 2)]);
});

test('leaders: none before a score, ties shared, low can win', () => {
  const names = (g) => T.leaders(g).map((p) => p.name);
  const play = (over) => {
    const g = game(over);
    const c = g.categories[0].id;
    return T.setScore(T.setScore(g, 'ann', S(1), c, 5), 'ben', S(1), c, 2);
  };
  assert.deepEqual(names(game()), []);
  assert.deepEqual(names(play()), ['Ann']);
  assert.deepEqual(names(play({ lowWins: true })), ['Ben']);
  const tied = play();
  assert.deepEqual(names(T.setScore(tied, 'ben', S(1), tied.categories[0].id, 5)), ['Ann', 'Ben']);
});

test('editing players keeps the same person up', () => {
  let g = T.endTurn(game({}, ['Ann', 'Ben', 'Cy']), 0);
  g = T.movePlayer(g, 'ben', -1);
  assert.deepEqual([g.players[0].name, at(g)[2]], ['Ben', 'Ben']);
  assert.equal(T.movePlayer(g, 'ben', -1), g);
  g = T.addPlayer(g, { id: 'dee', name: ' Dee ' });
  assert.equal(at(g)[2], 'Ben');
  assert.equal(at(T.removePlayer(g, 'ann'))[2], 'Ben');
  const gone = T.removePlayer(T.toggleClock(g, 0), 'ben');
  assert.deepEqual([at(gone)[2], gone.running], ['Ann', false]);
  assert.throws(() => T.renamePlayer(g, 'ann', ' '), T.TrackerError);
});

test('removing a player drops their scores', () => {
  let g = game();
  g = T.setScore(g, 'ann', S(1), g.categories[0].id, 4);
  assert.deepEqual(T.removePlayer(g, 'ann').scores, {});
});

test('updateSetup: scores follow a renamed category and leave with a removed one', () => {
  let g = game({ categories: ['Gold', 'War'], turns: 2 });
  const [gold, war] = g.categories;
  g = T.setScore(g, 'ann', S(1, 2), gold.id, 3);
  g = T.setScore(g, 'ann', S(1), war.id, 4);
  const renamed = T.updateSetup(g, { name: 'X', config: config({ categories: [{ ...gold, name: 'Coins' }, war], turns: 2 }) });
  assert.equal(T.playerTotal(renamed, 'ann'), 7);
  assert.equal(T.scoresLost(g, renamed), 0);
  const cut = T.updateSetup(g, { name: 'X', config: config({ categories: [war], turns: 2 }) });
  assert.equal(T.playerTotal(cut, 'ann'), 4);
  assert.equal(T.scoresLost(g, cut), 1);
  assert.equal(T.scoresLost(g, T.updateSetup(g, { name: 'X', config: config({ categories: [gold, war] }) })), 1);
});

test('updateSetup: cannot end before now, and more rounds reopen a finished game', () => {
  let g = T.endRound(T.endRound(game({ rounds: 2 }), 0), 0);
  assert.equal(g.over, true);
  assert.throws(() => T.updateSetup(g, { name: 'X', config: config({ rounds: 1 }) }), /already in round 2/);
  assert.equal(T.updateSetup(g, { name: 'X', config: config({ rounds: 2 }) }).over, true);
  g = T.updateSetup(g, { name: 'X', config: config({ rounds: 3 }) });
  assert.equal(g.over, false);
  assert.equal(T.endRound(g, 0).round, 3);
});

test('the book pauses a game when leaving it and opens a neighbour on delete', () => {
  const [a, b, c] = [game(), game(), game()];
  let book = T.addGame(T.createBook(), a, 0);
  book = T.updateActive(book, (g) => T.toggleClock(g, 0));
  book = T.addGame(book, b, 5000);
  assert.equal(book.games[0].running, false);
  assert.equal(T.turnElapsedMs(book.games[0], 1e9), 5000);
  book = T.addGame(book, c, 0);
  assert.equal(T.activeGame(T.selectGame(book, a.id, 0)).id, a.id);
  assert.equal(T.selectGame(book, 'nope', 0), book);
  book = T.removeGame(book, c.id);
  assert.equal(book.activeId, b.id);
  assert.equal(T.removeGame(book, a.id).activeId, b.id);
  assert.deepEqual(T.removeGame(T.removeGame(book, b.id), a.id), T.createBook());
});

test('nextGameName skips names in use', () => {
  const book = { activeId: null, games: [{ name: 'Game 2' }] };
  assert.equal(T.nextGameName(book), 'Game 3');
  assert.equal(T.nextGameName(T.createBook()), 'Game 1');
});

test('loadBook round-trips good games, drops damaged ones, repairs activeId', () => {
  let g = T.toggleClock(game({ rounds: 3, turnSeconds: 30 }), 5);
  g = T.setScore(g, 'ann', S(1), g.categories[0].id, 1);
  const book = JSON.parse(JSON.stringify(T.addGame(T.createBook(), g, 0)));
  assert.deepEqual(T.loadBook(book), book);
  const damaged = [
    { ...g, players: [] }, { ...g, activeIndex: 9 }, { ...g, scores: { ann: { x: 'y' } } },
    { ...g, round: 0 }, { ...g, turnStartedAt: null }, null,
  ];
  assert.deepEqual(T.loadBook({ activeId: 'gone', games: [...damaged, g] }), { activeId: g.id, games: [g] });
  for (const junk of [null, undefined, 7, 'x', [], {}]) assert.deepEqual(T.loadBook(junk), T.createBook());
});

test('clock formats', () => {
  assert.equal(T.formatClock(61999), '1:01');
  assert.equal(T.formatCountdown(60000), '1:00');
  assert.equal(T.formatCountdown(59001), '1:00');
  assert.equal(T.formatCountdown(0), '0:00');
  assert.equal(T.formatCountdown(-1500), '-0:01');
});

test('nothing mutates its input', () => {
  const freeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && freeze(v)); return Object.freeze(o); };
  const g = freeze(T.toggleClock(game({ turns: 2 }), 0));
  const c = g.categories[0].id;
  for (const fn of [T.endTurn, T.endRound, T.pause, T.resetClock, T.goBack]) fn(g, 10);
  T.setScore(g, 'ann', S(1), c, 1);
  T.movePlayer(g, 'ann', 1);
  T.removePlayer(g, 'ann');
});

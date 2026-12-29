import test from 'node:test';
import assert from 'node:assert/strict';
import { RNG } from '../../gen/rng.js';
import { REGIONS, REGION_TABLE, CITY_TABLES, PAYOFF_ROWS, CORRECTIONS } from './data.js';
import {
  REGION_NAMES, addPlayer, chartDifferences, chooseRegion, collect, createGame, isValidGame, lookup, newGame,
  payoff, regionOf, removePlayer, renamePlayer, rollDice, rollTrip, setAutoReroll, setChart, setCity,
} from './railbaron.js';

/** An RNG that deals out exactly these die faces, blue first in each trio. */
function dice(...faces) {
  return {
    int(min, max) {
      assert.deepEqual([min, max], [1, 6]);
      assert.ok(faces.length, 'rolled more dice than expected');
      return faces.shift();
    },
    left: () => faces.length,
  };
}

const CITIES = Object.values(REGIONS).flat();
const game = (...names) => names.reduce((s, name) => addPlayer(s, { id: name, name }), createGame());
const at = (city) => setCity(game('Ann'), 'Ann', 'from', city);
const only = (state) => state.players[0];

// ── Data ───────────────────────────────────────────────────────────────────

test('the board has 67 distinct cities in seven alphabetical regions', () => {
  assert.equal(REGION_NAMES.length, 7);
  assert.equal(CITIES.length, 67);
  assert.equal(new Set(CITIES).size, 67);
  for (const list of Object.values(REGIONS)) assert.deepEqual(list, [...list].sort());
});

test('every table covers 2-12 both ways, and reaches exactly its own cities', () => {
  for (const column of ['odd', 'even']) assert.equal(REGION_TABLE[column].length, 11);
  assert.deepEqual(new Set([...REGION_TABLE.odd, ...REGION_TABLE.even]), new Set(REGION_NAMES));
  for (const region of REGION_NAMES) {
    const { odd, even } = CITY_TABLES[region];
    assert.deepEqual([odd.length, even.length], [11, 11], region);
    assert.deepEqual([...new Set([...odd, ...even])].sort(), REGIONS[region], region);
  }
});

test('the payoff chart is a full triangle of half-thousands, with two free pairs', () => {
  assert.equal(PAYOFF_ROWS.length, 67);
  const free = [];
  PAYOFF_ROWS.forEach((row, i) => {
    assert.equal(row.length, i, CITIES[i]);
    row.forEach((v, j) => {
      assert.ok(v >= 0 && Number.isInteger(v * 2), `${CITIES[i]}-${CITIES[j]}: ${v}`);
      if (v === 0) free.push(`${CITIES[j]}-${CITIES[i]}`);
    });
  });
  assert.deepEqual(free, ['Minneapolis-St. Paul', 'Oakland-San Francisco']);
});

test('payoffs match the printed chart, in both directions', () => {
  const printed = [
    ['New York', 'Reno', 29500],
    ['Seattle', 'Kansas City', 19500],
    ['Miami', 'Portland, OR', 35000],
    ['Portland, ME', 'Portland, OR', 33500],
    ['San Francisco', 'Tucumcari', 14500],
    // Oddities that really are printed this way.
    ['Atlanta', 'Casper', 25500],
    ['Chattanooga', 'Tampa', 2000],
    ['Minneapolis', 'St. Paul', 0],
    // Corrected from the source spreadsheet.
    ['Boston', 'Spokane', 28500],
    ['Cleveland', 'San Francisco', 26000],
    ['Fargo', 'Portland, OR', 16000],
    ['Phoenix', 'St. Paul', 19500],
    ['Casper', 'Oklahoma City', 10500],
  ];
  for (const [a, b, amount] of printed) {
    assert.equal(payoff(a, b), amount, `${a}-${b}`);
    assert.equal(payoff(b, a), amount, `${b}-${a}`);
  }
  assert.equal(payoff('Miami', 'Miami'), 0);
  assert.throws(() => payoff('Miami', 'Atlantis'), /Atlantis/);
});

test('the corrected chart changes 73 distinct trips and nothing else', () => {
  const diffs = chartDifferences();
  assert.equal(diffs.length, 73);
  assert.equal(new Set(CORRECTIONS.map(([a, b]) => [a, b].sort().join('|'))).size, 73);
  for (const d of diffs) {
    assert.notEqual(d.printed, d.corrected, `${d.from}-${d.to}`);
    assert.ok(d.corrected > 0 && Number.isInteger(d.corrected / 500), `${d.from}-${d.to}`);
  }
  let changed = 0;
  CITIES.forEach((a, i) => CITIES.slice(0, i).forEach((b) => {
    if (payoff(a, b) !== payoff(a, b, 'corrected')) changed++;
  }));
  assert.equal(changed, 73);
});

test('corrected payoffs apply in both directions', () => {
  for (const [a, b, amount] of [
    ['Atlanta', 'Casper', 15500],
    ['Oklahoma City', 'Shreveport', 4000],
    ['Chicago', 'San Diego', 24000],
    ['San Diego', 'Tucumcari', 13000],
    ['New York', 'Reno', 29500], // the same on both charts
  ]) {
    assert.equal(payoff(a, b, 'corrected'), amount, `${a}-${b}`);
    assert.equal(payoff(b, a, 'corrected'), amount, `${b}-${a}`);
  }
  assert.equal(payoff('Reno', 'Reno', 'corrected'), 0);
});

// ── Dice ───────────────────────────────────────────────────────────────────

test('blue picks the column and the white total picks the row', () => {
  assert.equal(lookup(REGION_TABLE, { blue: 1, white: [1, 1] }), 'Plains');
  assert.equal(lookup(REGION_TABLE, { blue: 2, white: [1, 1] }), 'Southwest');
  // The rulebook's own example: even 9 is Northwest, then odd 11 is Billings.
  assert.equal(lookup(REGION_TABLE, { blue: 4, white: [4, 5] }), 'Northwest');
  assert.equal(lookup(CITY_TABLES.Northwest, { blue: 3, white: [5, 6] }), 'Billings');
});

test('simulated rolls land on regions at the odds of three real dice', () => {
  const expected = {};
  for (let b = 1; b <= 6; b++) for (let w = 1; w <= 6; w++) for (let x = 1; x <= 6; x++) {
    const region = lookup(REGION_TABLE, { blue: b, white: [w, x] });
    expected[region] = (expected[region] ?? 0) + 1 / 216;
  }
  const rng = new RNG('rail-baron-odds');
  const N = 60000;
  const seen = {};
  for (let i = 0; i < N; i++) {
    const region = lookup(REGION_TABLE, rollDice(rng));
    seen[region] = (seen[region] ?? 0) + 1;
  }
  for (const region of REGION_NAMES) {
    assert.ok(Math.abs(seen[region] / N - expected[region]) < 0.01, region);
  }
});

// ── Trips ──────────────────────────────────────────────────────────────────

test("a player's first roll sets the home city", () => {
  const rng = dice(4, 4, 5, 3, 5, 6);
  const p = only(rollTrip(game('Ann'), 'Ann', rng));
  assert.deepEqual([p.home, p.from, p.to], ['Billings', 'Billings', null]);
  assert.deepEqual(p.roll.region, { blue: 4, white: [4, 5] });
  assert.deepEqual(p.roll.city, { blue: 3, white: [5, 6] });
  assert.equal(rng.left(), 0);
});

test('a home city someone else has is rolled again', () => {
  let s = rollTrip(game('Ann', 'Bob'), 'Ann', dice(4, 4, 5, 3, 5, 6));
  s = rollTrip(s, 'Bob', dice(4, 4, 5, 3, 5, 6, 1, 1, 1, 1, 1, 1));
  assert.equal(s.players[1].home, 'Kansas City');
});

test('one roll in another region gives a destination', () => {
  const p = only(rollTrip(at('Miami'), 'Ann', dice(4, 4, 5, 3, 5, 6)));
  assert.deepEqual([p.from, p.to, p.choosing, p.home], ['Miami', 'Billings', false, 'Miami']);
  assert.equal(p.roll.chosen, false);
});

test('rolling your own region asks for a pick before any city roll', () => {
  const rng = dice(1, 1, 2);
  let s = rollTrip(at('Miami'), 'Ann', rng);
  assert.deepEqual([only(s).choosing, only(s).to, only(s).roll.city], [true, null, null]);
  assert.equal(rng.left(), 0);
  assert.equal(only(rollTrip(s, 'Ann', dice())).choosing, true, 'cannot roll past the pick');

  s = chooseRegion(s, 'Ann', 'Northwest', dice(3, 5, 6));
  assert.deepEqual([only(s).choosing, only(s).to, only(s).roll.chosen], [false, 'Billings', true]);
  assert.deepEqual(only(s).roll.region, { blue: 1, white: [1, 2] }, 'keeps the region dice on show');
  assert.throws(() => chooseRegion(s, 'Ann', 'Atlantis', dice()), /Atlantis/);
});

test('auto-reroll throws your own region away until another comes up', () => {
  assert.equal(createGame().autoReroll, false, 'off unless asked for');
  const on = setAutoReroll(at('Miami'), true);
  // Southeast twice, then Northwest, then Billings.
  const rng = dice(1, 1, 2, 3, 2, 2, 4, 4, 5, 3, 5, 6);
  const p = only(rollTrip(on, 'Ann', rng));
  assert.equal(rng.left(), 0);
  assert.deepEqual([p.choosing, p.to, p.roll.rerolls], [false, 'Billings', 2]);
  assert.deepEqual(p.roll.region, { blue: 4, white: [4, 5] }, 'shows the roll that counted');

  assert.equal(only(rollTrip(on, 'Ann', dice(4, 4, 5, 3, 5, 6))).roll.rerolls, 0);
  assert.equal(only(rollTrip(setAutoReroll(on, false), 'Ann', dice(1, 1, 2))).choosing, true);
});

test('auto-reroll never offers a choice, and leaves a pending one alone', () => {
  const rng = new RNG('auto-reroll');
  let s = setAutoReroll(game('Ann'), true);
  for (let i = 0; i < 2000; i++) {
    s = only(s).to ? collect(s, 'Ann') : rollTrip(s, 'Ann', rng);
    const p = only(s);
    assert.ok(!p.choosing && !p.stayed);
    if (p.to) assert.notEqual(regionOf(p.to), regionOf(p.from));
  }
  assert.ok(isValidGame(JSON.parse(JSON.stringify(s))));
  const pending = setAutoReroll(rollTrip(at('Miami'), 'Ann', dice(1, 1, 2)), true);
  assert.equal(only(chooseRegion(pending, 'Ann', 'Northwest', dice(3, 5, 6))).to, 'Billings');
  assert.equal(newGame(s).autoReroll, true, 'a new game keeps the setting');
});

test('a region can only be picked when it was rolled', () => {
  const s = at('Miami');
  assert.deepEqual(chooseRegion(s, 'Ann', 'Plains', dice()), s);
});

test('staying in the region and rolling your own city costs the turn', () => {
  let s = rollTrip(at('Miami'), 'Ann', dice(1, 1, 2));
  s = chooseRegion(s, 'Ann', 'Southeast', dice(2, 3, 3));
  assert.deepEqual([only(s).stayed, only(s).from, only(s).to], [true, 'Miami', null]);
  s = rollTrip(s, 'Ann', dice(4, 4, 5, 3, 5, 6));
  assert.deepEqual([only(s).stayed, only(s).to], [false, 'Billings']);
});

test('collecting pays out and starts the next trip from there', () => {
  const s = collect(rollTrip(at('Miami'), 'Ann', dice(4, 4, 5, 3, 5, 6)), 'Ann');
  const p = only(s);
  assert.deepEqual(p.paid, { from: 'Miami', to: 'Billings' });
  assert.deepEqual([p.from, p.to, p.home], ['Billings', null, 'Miami']);
  assert.deepEqual(collect(s, 'Ann'), s, 'nothing to collect twice');
  assert.equal(only(rollTrip(s, 'Ann', dice(1, 3, 3, 1, 1, 1))).paid, null);
});

test('a roll mid-trip changes nothing', () => {
  const s = rollTrip(at('Miami'), 'Ann', dice(4, 4, 5, 3, 5, 6));
  assert.deepEqual(rollTrip(s, 'Ann', dice()), s);
});

test('cities can be set by hand', () => {
  let s = setCity(at('Miami'), 'Ann', 'to', 'Seattle');
  assert.deepEqual(only(collect(s, 'Ann')).paid, { from: 'Miami', to: 'Seattle' });
  s = setCity(s, 'Ann', 'from', 'Seattle');
  assert.deepEqual([only(s).from, only(s).to, only(s).home], ['Seattle', null, 'Miami']);
  assert.equal(only(setCity(s, 'Ann', 'home', 'Reno')).home, 'Reno');
  assert.equal(only(setCity(game('Ann'), 'Ann', 'to', 'Reno')).to, null, 'no trip without a start');
  assert.throws(() => setCity(s, 'Ann', 'to', 'Atlantis'), /Atlantis/);
});

test('one player rolling leaves the others alone', () => {
  const s = game('Ann', 'Bob');
  assert.equal(rollTrip(s, 'Ann', dice(4, 4, 5, 3, 5, 6)).players[1], s.players[1]);
  assert.equal(s.players[0].from, null, 'input is not mutated');
});

test('the chart is a game setting that a new game keeps', () => {
  const s = setChart(at('Miami'), 'corrected');
  assert.deepEqual([createGame().chart, s.chart, newGame(s).chart], ['printed', 'corrected', 'corrected']);
  assert.equal(only(s).from, 'Miami');
  assert.throws(() => setChart(s, 'metric'), /metric/);
});

// ── Players and storage ────────────────────────────────────────────────────

test('blank names get a free number, and renames ignore blanks', () => {
  let s = addPlayer(addPlayer(createGame(), { id: 'a', name: 'Player 2' }), { id: 'b', name: '  ' });
  assert.deepEqual(s.players.map((p) => p.name), ['Player 2', 'Player 3']);
  s = renamePlayer(renamePlayer(s, 'b', ' Cy '), 'b', ' ');
  assert.equal(s.players[1].name, 'Cy');
  assert.deepEqual(removePlayer(s, 'a').players.map((p) => p.id), ['b']);
});

test('a new game keeps the names and clears the board', () => {
  const s = newGame(rollTrip(at('Miami'), 'Ann', new RNG(1)));
  assert.deepEqual(s, game('Ann'));
});

test('every reachable state survives storage, and damaged ones are refused', () => {
  const rng = new RNG('play');
  let s = game('Ann', 'Bob', 'Cy');
  const seen = new Set();
  for (let i = 0; i < 3000; i++) {
    const p = s.players[i % 3];
    s = p.choosing ? chooseRegion(s, p.id, rng.pick(REGION_NAMES), rng)
      : p.to ? collect(s, p.id) : rollTrip(s, p.id, rng);
    const q = s.players[i % 3];
    if (q.choosing) seen.add('choosing');
    if (q.stayed) seen.add('stayed');
    if (q.to) assert.notEqual(q.to, q.from);
    if (q.to && !q.roll.chosen) assert.notEqual(regionOf(q.to), regionOf(q.from));
    assert.ok(isValidGame(JSON.parse(JSON.stringify(s))));
  }
  assert.deepEqual([...seen].sort(), ['choosing', 'stayed']);

  // Saved before there was a chart setting, when payouts kept their amount.
  assert.ok(isValidGame({ players: [{ ...only(at('Miami')), paid: { from: 'Reno', to: 'Miami', amount: 33000 } }] }));
  assert.equal(isValidGame({ chart: 'metric', players: [] }), false);
  assert.equal(isValidGame({ autoReroll: 'yes', players: [] }), false);

  const broken = (patch) => ({ players: [{ ...only(at('Miami')), ...patch }] });
  assert.ok(isValidGame(broken({})));
  for (const bad of [null, 7, {}, { players: [null] }, broken({ from: 'Atlantis' }), broken({ choosing: true }),
    broken({ roll: {} }), broken({ paid: {} }), broken({ from: null, to: 'Reno' })]) {
    assert.equal(isValidGame(bad), false, JSON.stringify(bad));
  }
});

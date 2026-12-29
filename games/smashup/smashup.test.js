import test from 'node:test';
import assert from 'node:assert/strict';
import { RNG } from '../../gen/rng.js';
import { FACTIONS, NOTED, SETS, THEMES, WEAKNESSES } from './data.js';
import {
  DIFFICULTIES, balance, createState, dealLineups, enabledFactions, faction, newDeal, pairInfo, pairKey,
  readState, rollNames, setAllSets, setupFor, toggleFaction, toggleSet,
} from './smashup.js';

const IDS = FACTIONS.map((f) => f.id);
const everyPair = IDS.flatMap((a, i) => IDS.slice(i + 1).map((b) => [a, b]));
const lineupFactions = (lineup) => lineup.pairs.flatMap((p) => p.factions.map((f) => f.id));

// ── Data ───────────────────────────────────────────────────────────────────

test('every faction is complete and belongs to a set', () => {
  assert.equal(new Set(IDS).size, IDS.length);
  const boxed = new Set(SETS.flatMap((s) => s.factions));
  assert.deepEqual([...boxed].sort(), [...IDS].sort());
  assert.equal(new Set(SETS.map((s) => s.id)).size, SETS.length);
  for (const f of FACTIONS) {
    assert.ok(Number.isInteger(f.complexity) && f.complexity >= 1 && f.complexity <= 5, f.id);
    assert.ok(f.strength >= 1 && f.strength <= 5, f.id);
    assert.ok(WEAKNESSES[f.weak], `${f.id} weak: ${f.weak}`);
    assert.match(f.plan, /\.$/, f.id);
    assert.ok(Object.keys(f.gives).length && Object.keys(f.wants).length, f.id);
    for (const theme of [...Object.keys(f.gives), ...Object.keys(f.wants)]) assert.ok(THEMES[theme], `${f.id}: ${theme}`);
    for (const want of Object.values(f.wants)) assert.match(want, /^[A-Z“].*\.$/, f.id);
  }
});

test('noted pairs use sorted, real ids', () => {
  for (const key of NOTED) {
    const ids = key.split('+');
    assert.equal(ids.length, 2, key);
    assert.ok(ids.every((id) => IDS.includes(id)), key);
    assert.equal(pairKey(...ids), key);
  }
});

// ── Pairs ──────────────────────────────────────────────────────────────────

test('every pair gets a difficulty, a power, some strategy, and a caution', () => {
  for (const [a, b] of everyPair) {
    const info = pairInfo(a, b);
    assert.ok(info.difficulty >= 1 && info.difficulty <= 5);
    assert.ok(DIFFICULTIES[info.difficulty]);
    assert.ok(info.power >= 2 && info.power <= 10, `${info.key} ${info.power}`);
    assert.ok(info.combos.length === 1 || info.combos.length === 2);
    assert.ok(info.caution);
    for (const text of [info.caution, ...info.combos]) assert.doesNotMatch(text, /undefined|[^.]\.\.(?!\.)|\s{2}/);
  }
});

test('pair info does not depend on order', () => {
  assert.deepEqual(pairInfo('zombies', 'ghosts'), pairInfo('ghosts', 'zombies'));
});

test('difficulty leans toward the harder half', () => {
  assert.equal(pairInfo('dinosaurs', 'zombies').difficulty, 1);
  assert.equal(pairInfo('dinosaurs', 'ghosts').difficulty, 4); // 1 and 5
  assert.equal(pairInfo('ghosts', 'geeks').difficulty, 5);
});

test('a combo names the cards from the half that supplies them', () => {
  const { combos } = pairInfo('mythic-greeks', 'wizards');
  assert.ok(combos.some((c) => c.includes('Time Loop') && c.includes('Odysseus')), combos.join('\n'));
});

test('synergy raises power and a shared weakness lowers it', () => {
  const base = (a, b) => faction(a).strength + faction(b).strength;
  assert.ok(pairInfo('ghosts', 'zombies').power > base('ghosts', 'zombies'));
  const shared = everyPair.map(([a, b]) => pairInfo(a, b)).find((p) => p.sharedWeakness && !p.hasCombo && !p.noted);
  assert.ok(shared.power < base(...shared.factions.map((f) => f.id)));
});

// ── State ──────────────────────────────────────────────────────────────────

test('a new state is two players with the base game', () => {
  const s = createState(7);
  assert.equal(s.players, 2);
  assert.deepEqual(enabledFactions(s), [...SETS[0].factions]);
});

test('a disabled faction stays disabled across its sets and when a set is toggled', () => {
  let s = toggleSet(toggleSet(createState(1), 'big-geeky-box', true), 'bigger-geekier-box', true);
  assert.equal(enabledFactions(s).filter((id) => id === 'geeks').length, 1);
  s = toggleFaction(s, 'geeks', false);
  assert.ok(!enabledFactions(s).includes('geeks'));
  s = toggleSet(toggleSet(s, 'big-geeky-box', false), 'big-geeky-box', true);
  assert.ok(!enabledFactions(s).includes('geeks'));
  assert.ok(enabledFactions(toggleFaction(s, 'geeks', true)).includes('geeks'));
});

test('all sets can be switched on or cut back to the base game, keeping disabled factions', () => {
  const s = toggleFaction(setAllSets(createState(1), true), 'ninjas', false);
  assert.equal(enabledFactions(s).length, FACTIONS.length - 1);
  assert.equal(enabledFactions(setAllSets(s, false)).length, 7);
});

test('damaged saves are repaired field by field', () => {
  for (const bad of [null, 7, 'x', [], {}]) assert.deepEqual(readState(bad, 5), createState(5));
  const s = readState({ players: 9, sets: ['core', 'nope', 'core', 'marvel'], off: ['ninjas', 3], seed: 'x', option: 2 }, 5);
  assert.deepEqual(s, { players: 2, sets: ['core', 'marvel'], off: ['ninjas'], seed: 5, option: 2, rolls: {} });
  assert.deepEqual(readState({ ...createState(8), sets: [] }, 5).sets, []);
});

test('refreshing a name counts up for that pair, and a new deal starts over', () => {
  const s = rollNames(rollNames(createState(1), 'ninjas+robots'), 'ninjas+robots');
  assert.deepEqual(s.rolls, { 'ninjas+robots': 2 });
  assert.deepEqual(readState(s, 5), s);
  assert.deepEqual(newDeal({ ...s, option: 2 }, 9, { players: 3 }), { ...createState(9), players: 3 });
});

test('damaged name refreshes are dropped one by one', () => {
  const rolls = { 'ninjas+robots': 3, 'robots+ninjas': 1, 'ninjas+nope': 1, 'aliens+ninjas': -1, 'aliens+robots': 'x' };
  assert.deepEqual(readState({ ...createState(1), rolls }, 5).rolls, { 'ninjas+robots': 3 });
  assert.deepEqual(readState({ ...createState(1), rolls: 7 }, 5).rolls, {});
});

// ── Dealing ────────────────────────────────────────────────────────────────

test('each option gives every player two factions and never repeats one', () => {
  for (const players of [2, 3, 4]) {
    for (let seed = 0; seed < 25; seed++) {
      const lineups = dealLineups(IDS, players, new RNG(seed));
      assert.equal(lineups.length, 3);
      for (const lineup of lineups) {
        assert.equal(lineup.pairs.length, players);
        assert.equal(new Set(lineupFactions(lineup)).size, players * 2);
      }
      const all = lineups.flatMap(lineupFactions);
      assert.equal(new Set(all).size, all.length, 'options should not share factions when there are plenty');
    }
  }
});

test('line-ups are close: far closer than random dealing', () => {
  for (const players of [2, 3, 4]) {
    for (let seed = 0; seed < 25; seed++) {
      for (const { gap } of dealLineups(IDS, players, new RNG(seed))) assert.ok(gap <= 0.8, `${players}p seed ${seed}: ${gap}`);
    }
  }
});

test('gap is the distance between the strongest and weakest pair', () => {
  const [lineup] = dealLineups(IDS, 4, new RNG(3));
  const powers = lineup.pairs.map((p) => p.power);
  assert.ok(Math.abs(lineup.gap - (Math.max(...powers) - Math.min(...powers))) < 1e-9);
});

test('the base game alone still gives three different options for each player count', () => {
  for (const players of [2, 3, 4]) {
    const lineups = dealLineups(SETS[0].factions, players, new RNG(1));
    const keys = lineups.map((l) => l.pairs.map((p) => p.key).sort().join());
    assert.equal(new Set(keys).size, 3);
  }
});

test('exactly enough factions works, too few gives nothing', () => {
  const four = SETS[0].factions.slice(0, 4);
  assert.equal(dealLineups(four, 2, new RNG(1)).length, 3); // the only three pairings
  assert.deepEqual(dealLineups(four, 3, new RNG(1)), []);
  assert.deepEqual(dealLineups([], 2, new RNG(1)), []);
});

test('the same seed deals the same options, and every faction turns up eventually', () => {
  const deal = (seed) => dealLineups(IDS, 4, new RNG(seed));
  assert.deepEqual(deal(11), deal(11));
  const seen = new Set();
  for (let seed = 0; seed < 150; seed++) deal(seed).flatMap(lineupFactions).forEach((id) => seen.add(id));
  assert.equal(seen.size, IDS.length);
});

test('balance is described in words', () => {
  assert.equal(balance(0), 'Dead even');
  assert.notEqual(balance(3), balance(0));
});

test('shared decks are listed once, only when needed', () => {
  const lineup = { pairs: [pairInfo('orcs', 'innsmouth'), pairInfo('elves', 'ninjas')] };
  assert.deepEqual(setupFor(lineup), ['the Madness deck', 'the monster and treasure decks']);
  assert.deepEqual(setupFor({ pairs: [pairInfo('ninjas', 'robots')] }), []);
});

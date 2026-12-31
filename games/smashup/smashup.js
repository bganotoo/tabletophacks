/** Smash Up Randomizer logic: pair write-ups, balanced line-ups, and settings.
 *  Pure; randomness is passed in. See data.js for the facts it works from, and
 *  names.js for pair names. */

import { FACTIONS, NOTED, SETS, THEMES, WEAKNESSES } from './data.js';

export const PLAYER_COUNTS = [2, 3, 4];
export const DIFFICULTIES = { 1: 'Easy', 2: 'Fairly easy', 3: 'Moderate', 4: 'Tricky', 5: 'Hard' };

const BASE_SET = 'core';
const OPTION_COUNT = 3;
/** A gap this small is as even as the strength estimates can tell. */
const CLOSE_ENOUGH = 0.4;
const MAX_DEALS = 60;

const BY_ID = new Map(FACTIONS.map((f) => [f.id, f]));
const SET_IDS = new Set(SETS.map((s) => s.id));

export const faction = (id) => BY_ID.get(id);

// --- pairs -----------------------------------------------------------------

export const pairKey = (a, b) => [a, b].sort().join('+');

/** Where one half supplies what the other is after. */
function combosFrom(giver, taker) {
  return Object.keys(taker.wants)
    .filter((theme) => giver.gives[theme])
    .map((theme) => ({ theme, text: `Use ${giver.gives[theme]} (${giver.name}) to ${THEMES[theme]}. ${taker.wants[theme]}` }));
}

/** Up to two combos: one in each direction if possible, never the same theme twice. */
function pickCombos(a, b) {
  const [ab, ba] = [combosFrom(a, b), combosFrom(b, a)];
  const picked = [];
  for (const combo of [ab[0], ba[0], ...ab.slice(1), ...ba.slice(1)]) {
    if (combo && picked.length < 2 && !picked.some((p) => p.theme === combo.theme)) picked.push(combo);
  }
  return { texts: picked.map((p) => p.text), count: ab.length + ba.length };
}

function cautionFor(a, b) {
  if (a.weak === b.weak) {
    const { is, tip } = WEAKNESSES[a.weak];
    return `Both halves share a weak spot: each ${is}. ${tip}`;
  }
  const covers = (helper, f) => WEAKNESSES[f.weak].fix.find((theme) => helper.gives[theme]);
  const [exposed] = [[a, b], [b, a]].find(([f, partner]) => !covers(partner, f)) ?? [];
  if (exposed) {
    const { is, tip } = WEAKNESSES[exposed.weak];
    return `The ${exposed.name} half ${is}. ${tip}`;
  }
  return 'Each half covers the other’s weak spot, so try to keep some of both in hand.';
}

/** For pairs with no combo: what each half does best, to be played in turns. */
function separatePlans(a, b) {
  const best = (f) => {
    const [theme, cards] = Object.entries(f.gives)[0];
    return `${cards} (${f.name}) to ${THEMES[theme]}`;
  };
  return `No direct combo, so take turns. Use ${best(a)}, and ${best(b)}.`;
}

const cache = new Map();

/** Everything there is to say about a pair. Order of arguments is irrelevant. */
export function pairInfo(idA, idB) {
  const key = pairKey(idA, idB);
  if (cache.has(key)) return cache.get(key);
  const [a, b] = key.split('+').map(faction);
  const { texts, count } = pickCombos(a, b);
  const noted = NOTED.has(key);
  const sharedWeakness = a.weak === b.weak;
  const synergy = Math.min(count, 3) * 0.2 + (noted ? 0.4 : 0) - (sharedWeakness ? 0.4 : 0);
  const [easier, harder] = [a.complexity, b.complexity].sort((x, y) => x - y);
  const info = {
    key,
    factions: [a, b],
    difficulty: Math.round((harder * 2 + easier) / 3),
    power: Math.min(10, a.strength + b.strength + synergy),
    noted,
    sharedWeakness,
    combos: texts.length ? texts : [separatePlans(a, b)],
    hasCombo: texts.length > 0,
    caution: cautionFor(a, b),
  };
  cache.set(key, info);
  return info;
}

// --- dealing ---------------------------------------------------------------

/** Every way to split an even list of ids into pairs. */
function pairings(ids) {
  if (!ids.length) return [[]];
  const [first, ...rest] = ids;
  return rest.flatMap((partner, i) =>
    pairings([...rest.slice(0, i), ...rest.slice(i + 1)]).map((others) => [[first, partner], ...others]));
}

function toLineup(pairs) {
  const infos = pairs.map(([a, b]) => pairInfo(a, b));
  const powers = infos.map((p) => p.power);
  return { pairs: infos, gap: Math.max(...powers) - Math.min(...powers) };
}

const lineupKey = (lineup) => lineup.pairs.map((p) => p.key).sort().join();

function draw(pool, count, rng) {
  const deck = [...pool];
  for (let i = 0; i < count; i++) {
    const j = rng.int(i, deck.length - 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, count);
}

/** Draw at random first, then find the evenest pairing of what was drawn, so
 *  strong factions still show up instead of being filtered out. */
function dealOne(pool, size, rng, taken) {
  let best = null;
  for (let i = 0; i < MAX_DEALS && !(best?.gap <= CLOSE_ENOUGH); i++) {
    for (const pairs of pairings(draw(pool, size, rng))) {
      const lineup = toLineup(pairs);
      if ((!best || lineup.gap < best.gap) && !taken.has(lineupKey(lineup))) best = lineup;
    }
  }
  return best;
}

/**
 * Up to three different line-ups, sharing no factions when the pool allows.
 * @param {string[]} pool enabled faction ids @param {number} players
 * @param {{ int(min: number, max: number): number }} rng
 * @returns {{ pairs: object[], gap: number }[]} empty when the pool is too small
 */
export function dealLineups(pool, players, rng) {
  const size = players * 2;
  if (pool.length < size) return [];
  const lineups = [];
  const taken = new Set();
  let fresh = pool;
  for (let i = 0; i < OPTION_COUNT; i++) {
    if (fresh.length < size) fresh = pool;
    const lineup = dealOne(fresh, size, rng, taken);
    if (!lineup) break;
    lineups.push(lineup);
    taken.add(lineupKey(lineup));
    const used = new Set(lineup.pairs.flatMap((p) => p.factions.map((f) => f.id)));
    fresh = fresh.filter((id) => !used.has(id));
  }
  return lineups;
}

/** @param {number} gap power between the strongest and weakest pair */
export function balance(gap) {
  if (gap <= 0.25) return 'Dead even';
  if (gap <= 0.6) return 'Very close';
  if (gap <= 1.2) return 'Slight edge';
  return 'Lopsided';
}

/** Shared decks the table needs for a line-up. */
export function setupFor(lineup) {
  const ids = new Set(lineup.pairs.flatMap((p) => p.factions.map((f) => f.id)));
  return SETS.filter((s) => s.setup && s.factions.some((id) => ids.has(id))).map((s) => s.setup);
}

// --- state -----------------------------------------------------------------

export function createState(seed) {
  return { players: PLAYER_COUNTS[0], sets: [BASE_SET], off: [], seed, option: 0, rolls: {} };
}

function isPairKey(key) {
  const ids = key.split('+');
  return ids.length === 2 && ids[0] < ids[1] && ids.every((id) => BY_ID.has(id));
}

/** A saved state with anything unusable replaced by its default. */
export function readState(raw, seed) {
  const state = createState(seed);
  if (!raw || typeof raw !== 'object') return state;
  const known = (list, has) => [...new Set(list.filter(has))];
  if (PLAYER_COUNTS.includes(raw.players)) state.players = raw.players;
  if (Array.isArray(raw.sets)) state.sets = known(raw.sets, (id) => SET_IDS.has(id));
  if (Array.isArray(raw.off)) state.off = known(raw.off, (id) => BY_ID.has(id));
  if (Number.isInteger(raw.seed)) state.seed = raw.seed;
  if (Number.isInteger(raw.option) && raw.option >= 0 && raw.option < OPTION_COUNT) state.option = raw.option;
  if (raw.rolls && typeof raw.rolls === 'object') {
    state.rolls = Object.fromEntries(Object.entries(raw.rolls)
      .filter(([key, n]) => isPairKey(key) && Number.isSafeInteger(n) && n > 0));
  }
  return state;
}

/** Ids in owned sets and not disabled, each once. */
export function enabledFactions(state) {
  const off = new Set(state.off);
  const owned = SETS.filter((s) => state.sets.includes(s.id)).flatMap((s) => s.factions);
  return [...new Set(owned)].filter((id) => !off.has(id));
}

const withMember = (list, id, on) => (on ? [...new Set([...list, id])] : list.filter((x) => x !== id));

export const toggleSet = (state, id, on) => ({ ...state, sets: withMember(state.sets, id, on) });
export const toggleFaction = (state, id, on) => ({ ...state, off: withMember(state.off, id, !on) });
export const setAllSets = (state, on) => ({ ...state, sets: on ? SETS.map((s) => s.id) : [BASE_SET] });

/** Move a pair on to its next set of names. */
export const rollNames = (state, key) => ({ ...state, rolls: { ...state.rolls, [key]: (state.rolls[key] ?? 0) + 1 } });

/** A fresh deal: new line-ups, and names from the top. */
export const newDeal = (state, seed, changes = {}) => ({ ...state, seed, option: 0, rolls: {}, ...changes });

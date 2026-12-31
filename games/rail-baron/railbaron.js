/** Rail Baron game state. Pure and immutable: every transition returns a NEW
 *  state, and randomness comes from an injected RNG (see gen/rng.js). The app
 *  supplies ids and persists the result.
 *  See docs/superpowers/specs/2026-12-29-rail-baron-design.md */

import { REGIONS, REGION_TABLE, CITY_TABLES, PAYOFF_ROWS, CORRECTIONS } from './data.js';

export const REGION_NAMES = Object.keys(REGIONS);

const CITIES = REGION_NAMES.flatMap((region) => REGIONS[region]);
const CITY_INDEX = new Map(CITIES.map((city, i) => [city, i]));
const REGION_OF = new Map(
  REGION_NAMES.flatMap((region) => REGIONS[region].map((city) => [city, region])),
);

export const isCity = (city) => CITY_INDEX.has(city);

/** @returns {string|undefined} the region a city belongs to */
export const regionOf = (city) => REGION_OF.get(city);

/** The payoff charts a game can use. A game saved before there was a choice has
 *  no `chart`, and means the printed one. */
export const CHARTS = ['printed', 'corrected'];

const cell = (a, b) => `${Math.max(a, b)}:${Math.min(a, b)}`;
const CORRECTED = new Map(
  CORRECTIONS.map(([from, to, k]) => [cell(CITY_INDEX.get(from), CITY_INDEX.get(to)), k]),
);

/** Dollars for a trip, the same in either direction.
 *  @param {string} from @param {string} to @param {'printed'|'corrected'} [chart] */
export function payoff(from, to, chart = 'printed') {
  const a = CITY_INDEX.get(from);
  const b = CITY_INDEX.get(to);
  if (a === undefined || b === undefined) throw new RangeError(`unknown city: ${a === undefined ? from : to}`);
  if (a === b) return 0;
  const fixed = chart === 'corrected' ? CORRECTED.get(cell(a, b)) : undefined;
  return (fixed ?? PAYOFF_ROWS[Math.max(a, b)][Math.min(a, b)]) * 1000;
}

/** Every trip the two charts pay differently, in dollars. */
export function chartDifferences() {
  return CORRECTIONS.map(([from, to]) => ({
    from, to, printed: payoff(from, to), corrected: payoff(from, to, 'corrected'),
  }));
}

/**
 * @typedef {{ blue: number, white: [number, number] }} Dice
 * @typedef {{ region: Dice|null, city: Dice|null, regionName: string, chosen: boolean, rerolls?: number }} Roll
 *   `regionName` is where the city roll happened; `chosen` means the player picked it.
 *   `rerolls` counts region rolls thrown away by the auto-reroll setting.
 * @typedef {{ id: string, name: string, home: string|null, from: string|null, to: string|null,
 *   choosing: boolean, stayed: boolean, roll: Roll|null,
 *   paid: { from: string, to: string }|null }} Player
 *   `choosing`: rolled their own region and owes a pick. `stayed`: rolled the
 *   city they were already in, which costs a turn. `paid` is the trip just
 *   finished; its amount is looked up, so it follows the chart in use.
 */

/** One blue die and two white. @returns {Dice} */
export function rollDice(rng) {
  return { blue: rng.int(1, 6), white: [rng.int(1, 6), rng.int(1, 6)] };
}

export const parity = (dice) => (dice.blue % 2 ? 'odd' : 'even');
export const total = (dice) => dice.white[0] + dice.white[1];

/** Read a destination table: blue picks the column, the white total the row. */
export function lookup(table, dice) {
  return table[parity(dice)][total(dice) - 2];
}

export function createGame() {
  return { chart: 'printed', autoReroll: false, players: [] };
}

const freshTrip = { home: null, from: null, to: null, choosing: false, stayed: false, roll: null, paid: null };

const update = (state, id, fn) => ({
  ...state,
  players: state.players.map((p) => (p.id === id ? { ...p, ...fn(p) } : p)),
});

/** A blank name becomes "Player N", using the first number not taken. */
export function addPlayer(state, { id, name }) {
  let clean = String(name ?? '').trim();
  for (let n = state.players.length + 1; !clean; n++) {
    if (!state.players.some((p) => p.name === `Player ${n}`)) clean = `Player ${n}`;
  }
  return { ...state, players: [...state.players, { id, name: clean, ...freshTrip }] };
}

/** A blank name keeps the old one. */
export function renamePlayer(state, id, name) {
  return update(state, id, (p) => ({ name: String(name ?? '').trim() || p.name }));
}

export function removePlayer(state, id) {
  return { ...state, players: state.players.filter((p) => p.id !== id) };
}

/** Same players and settings, everything else cleared. */
export function newGame(state) {
  return { ...state, players: state.players.map((p) => ({ id: p.id, name: p.name, ...freshTrip })) };
}

/** Whether anyone has a city yet. */
export const isStarted = (state) => state.players.some((p) => p.home || p.from || p.to || p.roll);

function rollCity(player, roll, rng) {
  const dice = rollDice(rng);
  const city = lookup(CITY_TABLES[roll.regionName], dice);
  const stayed = city === player.from;
  return { to: stayed ? null : city, stayed, choosing: false, paid: null, roll: { ...roll, city: dice } };
}

/** No two players may share a home city, so the rules re-roll until it is free.
 *  Only the roll that counted is kept. */
function rollHome(state, player, rng) {
  const taken = new Set(state.players.filter((p) => p.id !== player.id).map((p) => p.home));
  for (;;) {
    const region = rollDice(rng);
    const roll = { region, regionName: lookup(REGION_TABLE, region), chosen: false };
    const { to: city, roll: done } = rollCity(player, roll, rng);
    if (!taken.has(city)) return { ...freshTrip, home: city, from: city, roll: done };
  }
}

/** Roll a home city, or the next destination. Landing on the player's own
 *  region stops before the city roll and sets `choosing`, or with `autoReroll`
 *  on, rolls the region again until it is a different one. No-op mid-trip. */
export function rollTrip(state, id, rng) {
  return update(state, id, (p) => {
    if (p.to || p.choosing) return {};
    if (!p.from) return rollHome(state, p, rng);
    const here = regionOf(p.from);
    let region = rollDice(rng);
    let rerolls = 0;
    while (state.autoReroll && lookup(REGION_TABLE, region) === here) {
      region = rollDice(rng);
      rerolls++;
    }
    const roll = { region, regionName: lookup(REGION_TABLE, region), chosen: false, city: null, rerolls };
    if (roll.regionName === here) {
      return { choosing: true, stayed: false, paid: null, roll };
    }
    return rollCity(p, roll, rng);
  });
}

/** Take the region the player picked and roll its city. */
export function chooseRegion(state, id, region, rng) {
  if (!Object.hasOwn(REGIONS, region)) throw new RangeError(`unknown region: ${region}`);
  return update(state, id, (p) =>
    p.choosing ? rollCity(p, { ...p.roll, regionName: region, chosen: true }, rng) : {});
}

/** Switch payoff charts, mid-game or not. */
export function setChart(state, chart) {
  if (!CHARTS.includes(chart)) throw new RangeError(`unknown chart: ${chart}`);
  return { ...state, chart };
}

/** Whether rolling your own region rolls again instead of offering a choice. A
 *  player already choosing still gets to choose. */
export function setAutoReroll(state, on) {
  return { ...state, autoReroll: Boolean(on) };
}

/** Finish the trip: note it for the payout and start the next one from here. */
export function collect(state, id) {
  return update(state, id, (p) =>
    p.to
      ? { from: p.to, to: null, roll: null, stayed: false, paid: { from: p.from, to: p.to } }
      : {});
}

/** Set a city by hand, for joining mid-game or fixing a mistake. The first
 *  current city also becomes home. */
export function setCity(state, id, field, city) {
  const value = city || null;
  if (value && !isCity(value)) throw new RangeError(`unknown city: ${value}`);
  return update(state, id, (p) => {
    if (field === 'home') return { home: value };
    const next = { ...p, [field]: value, choosing: false, stayed: false, roll: null, paid: null };
    if (!next.from || next.to === next.from) next.to = null;
    next.home ??= next.from;
    return next;
  });
}

const cityOrNull = (v) => v === null || isCity(v);
const isDie = (v) => Number.isInteger(v) && v >= 1 && v <= 6;
const isDice = (d) => isDie(d?.blue) && Array.isArray(d.white) && d.white.length === 2 && d.white.every(isDie);

function isValidPlayer(p) {
  return Boolean(p) &&
    typeof p.id === 'string' && typeof p.name === 'string' &&
    cityOrNull(p.home) && cityOrNull(p.from) && cityOrNull(p.to) &&
    typeof p.choosing === 'boolean' && typeof p.stayed === 'boolean' &&
    (!p.to || p.from !== null) &&
    (!p.choosing || (p.from !== null && p.roll !== null)) &&
    (p.roll === null || (isDice(p.roll?.region) && (p.roll.city === null || isDice(p.roll.city)) &&
      Object.hasOwn(REGIONS, p.roll.regionName))) &&
    (p.paid === null || (isCity(p.paid?.from) && isCity(p.paid.to)));
}

/** Shape guard for whatever came out of storage. */
export function isValidGame(state) {
  return Array.isArray(state?.players) && state.players.every(isValidPlayer) &&
    (state.chart === undefined || CHARTS.includes(state.chart)) &&
    (state.autoReroll === undefined || typeof state.autoReroll === 'boolean');
}

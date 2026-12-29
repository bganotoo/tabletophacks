/** Pair names: gen/ templates that draw on both factions' words. */

import { Generator } from '../../gen/index.js';
import { SPECIALS, WORDS } from './words.js';

/** One name for the heading, the rest as alternatives. */
export const NAMES_SHOWN = 4;
/** Enough refreshes that nobody sees the list come round again by accident. */
const PAGES = 12;
const MAX_DRAWS = 2000;

/** `x` and `y` are the two factions. Each pattern also runs with them swapped.
 *  `~` marks the join in a blend. One-word names are the most likely by far. */
const PATTERNS = [
  { text: '{x-pre}~{y-suf}', weight: 14 },
  { text: '{x-adj} {y-noun}', weight: 3 },
  { text: '{x-thing} {y-noun}', weight: 3 },
  { text: '{x-verb} & {y-verb}', weight: 1 },
];
const SPECIAL_WEIGHT = 12;

const swap = (text) => text.replace(/\{([xy])-/g, (_, side) => (side === 'x' ? '{y-' : '{x-'));

/** @param {string} key sorted ids joined by "+", as pairKey makes */
function generatorFor(key) {
  const [x, y] = key.split('+');
  const tables = {
    'pair-name': PATTERNS.flatMap((p) => [p, { ...p, text: swap(p.text) }]),
  };
  for (const [side, id] of [['x', x], ['y', y]]) {
    for (const [kind, list] of Object.entries(WORDS[id])) tables[`${side}-${kind}`] = list.split(' ');
  }
  if (SPECIALS[key]) tables['pair-name'].push({ text: SPECIALS[key], weight: SPECIAL_WEIGHT });
  return Generator.fromData(tables);
}

/** Closes up a blend, sharing a letter where the halves meet: Zom~mancers. */
const fuse = (raw) => raw.replace(/(.)~\1/i, '$1').replace('~', '');

/** "Mage~mages", "Spell Spells": the halves are the same word twice. */
function echoes(raw) {
  const [a, b] = raw.toLowerCase().split(/~| & | /);
  return Boolean(b) && (a.slice(0, 4) === b.slice(0, 4) || a.endsWith(b) || b.endsWith(a));
}

const cache = new Map();

/** Different names for a pair in the order they will be offered. */
function nameList(key, seed) {
  const id = `${seed}:${key}`;
  if (cache.has(id)) return cache.get(id);
  const generator = generatorFor(key);
  const names = new Set();
  for (let i = 0; i < MAX_DRAWS && names.size < NAMES_SHOWN * PAGES; i++) {
    const raw = generator.run('pair-name', { seed: `${id}:${i}` });
    if (raw === SPECIALS[key] || !echoes(raw)) names.add(fuse(raw));
  }
  cache.set(id, [...names]);
  return cache.get(id);
}

/**
 * The names to show for a pair, best guess first. Each `roll` gives a fresh
 * set; the same seed and roll always give the same one.
 * @param {string} key @param {number} seed @param {number} [roll]
 * @returns {string[]}
 */
export function pairNames(key, seed, roll = 0) {
  const names = nameList(key, seed);
  const page = roll % Math.floor(names.length / NAMES_SHOWN);
  return names.slice(page * NAMES_SHOWN, (page + 1) * NAMES_SHOWN);
}

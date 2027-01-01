/**
 * What this site has saved in the browser, one row per `th:` key, for the
 * Your data page. Pure: takes `storageEntries()` output, returns plain rows.
 */

import { KEY_PREFIX } from './store.js';
import { usageBytes } from './storage.js';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const arrayCount = (one, many) => (value) =>
  Array.isArray(value) ? plural(value.length, one, many) : '';

/** Every key a tool writes, in the order the page lists them. A `detail`
 *  receives the parsed value and may assume nothing about its shape. */
const KNOWN = [
  {
    name: 'packs',
    tool: 'Workshop',
    href: '/tools/workshop/',
    label: 'Custom packs',
    detail: arrayCount('pack'),
  },
  {
    name: 'preview-count',
    tool: 'Workshop',
    href: '/tools/workshop/',
    label: 'How many results to preview',
    detail: (v) => (typeof v === 'number' ? `${v} at a time` : ''),
  },
  {
    name: 'library',
    tool: 'Generator',
    href: '/tools/generator/',
    label: 'Saved results',
    detail: arrayCount('saved result'),
  },
  {
    name: 'settings',
    tool: 'Generator',
    href: '/tools/generator/',
    label: 'Last generator used and how many of each to generate',
  },
  {
    name: 'encounter',
    tool: 'Initiative Tracker',
    href: '/tools/initiative/',
    label: 'Current encounter',
    detail: (v) =>
      Array.isArray(v?.combatants) && typeof v.round === 'number'
        ? `${plural(v.combatants.length, 'combatant')}, round ${v.round}`
        : '',
  },
  {
    name: 'game',
    tool: 'Game Tracker',
    href: '/tools/game/',
    label: 'Games',
    detail: (v) => (Array.isArray(v?.games) ? plural(v.games.length, 'game') : ''),
  },
  {
    name: 'game-presets',
    tool: 'Game Tracker',
    href: '/tools/game/',
    label: 'Your game presets',
    detail: arrayCount('preset'),
  },
  {
    name: 'game-groups',
    tool: 'Game Tracker',
    href: '/tools/game/',
    label: 'Your groups',
    detail: arrayCount('group'),
  },
  {
    name: 'game-sound',
    tool: 'Game Tracker',
    href: '/tools/game/',
    label: 'Sound setting',
    detail: (v) => (typeof v === 'boolean' ? (v ? 'Sound on' : 'Sound off') : ''),
  },
  // Written by the tools the Game Tracker replaced; it converts them on opening.
  {
    name: 'score',
    tool: 'Game Tracker',
    href: '/tools/game/',
    label: 'Score sheets from the old Score Tracker',
    detail: (v) => (Array.isArray(v?.sheets) ? plural(v.sheets.length, 'score sheet') : ''),
  },
  {
    name: 'timer',
    tool: 'Game Tracker',
    href: '/tools/game/',
    label: 'Game from the old Game Timer',
    detail: (v) => (Array.isArray(v?.players) ? plural(v.players.length, 'player') : ''),
  },
  {
    name: 'timer-sound',
    tool: 'Game Tracker',
    href: '/tools/game/',
    label: 'Sound setting from the old Game Timer',
    detail: (v) => (typeof v === 'boolean' ? (v ? 'Sound on' : 'Sound off') : ''),
  },
  {
    name: 'dice-history',
    tool: 'Dice Roller',
    href: '/tools/dice/',
    label: 'Roll history',
    detail: arrayCount('recent roll'),
  },
  {
    name: 'rail-baron',
    tool: 'Rail Baron Lookups',
    href: '/games/rail-baron/',
    label: 'Last game',
    detail: (v) => (Array.isArray(v?.players) ? plural(v.players.length, 'player') : ''),
  },
  {
    name: 'smashup',
    tool: 'Smash Up Randomizer',
    href: '/games/smashup/',
    label: 'Your sets and line-ups',
    detail: (v) => (Array.isArray(v?.sets) ? plural(v.sets.length, 'set') : ''),
  },
  {
    name: 'qwixx',
    tool: 'Qwixx Score Sheet',
    href: '/games/qwixx/',
    label: 'Last game',
    detail: (v) => (Array.isArray(v?.boards) ? plural(v.boards.length, 'board') : ''),
  },
  {
    name: '20-express',
    tool: '20 Express Score Sheet',
    href: '/games/20-express/',
    label: 'Last game',
    detail: (v) => (Array.isArray(v?.boards) ? plural(v.boards.length, 'train') : ''),
  },
  {
    name: 'wizard',
    tool: 'Wizard Score Sheet',
    href: '/games/wizard/',
    label: 'Last game',
    detail: (v) => (Array.isArray(v?.players) ? plural(v.players.length, 'player') : ''),
  },
  {
    name: 'five-crowns',
    tool: 'Five Crowns Score Sheet',
    href: '/games/five-crowns/',
    label: 'Last game',
    detail: (v) => (Array.isArray(v?.players) ? plural(v.players.length, 'player') : ''),
  },
  {
    name: 'notices',
    tool: null,
    href: null,
    label: 'Notices you have dismissed',
  },
];

const ORDER = new Map(KNOWN.map((k, i) => [k.name, i]));
const KEY_RE = /^th:(.+):v\d+$/;

function describe(rawDetail, raw) {
  if (!rawDetail) return '';
  try {
    return rawDetail(JSON.parse(raw));
  } catch {
    return '';
  }
}

/**
 * @param {Iterable<[string, string]>} entries
 * @returns {{ key: string, known: boolean, name: string, tool: string|null, href: string|null,
 *             label: string, detail: string, bytes: number }[]}
 */
export function inventory(entries) {
  const rows = [];
  for (const [key, raw] of entries) {
    if (!key.startsWith(KEY_PREFIX)) continue;
    const name = key.match(KEY_RE)?.[1] ?? key.slice(KEY_PREFIX.length);
    const known = ORDER.has(name) && KEY_RE.test(key) ? KNOWN[ORDER.get(name)] : null;
    rows.push({
      key,
      known: Boolean(known),
      name,
      tool: known?.tool ?? null,
      href: known?.href ?? null,
      label: known?.label ?? 'Other saved data',
      detail: known ? describe(known.detail, raw) : '',
      bytes: usageBytes([[key, raw]]),
      rank: known ? ORDER.get(name) : KNOWN.length,
    });
  }
  // Array.prototype.sort is stable, so unknown keys keep storage order.
  return rows.sort((a, b) => a.rank - b.rank).map(({ rank, ...row }) => row);
}

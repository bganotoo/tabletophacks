/** Saved groups (who plays together) and presets (how a game is set up).
 *  Pure list handling; the app persists the results. */

import { cleanConfig, presetConfig } from './gametracker.js';

/**
 * Ready-made setups for popular games, offered above the user's own presets.
 * To add one, append `{ name, config }`: `config` takes any DEFAULT_CONFIG
 * fields, with `categories` as plain names. gamepresets.test.js checks them.
 * When the rounds depend on how many are playing, add `roundsByPlayers`.
 * @type {{ name: string, config: object, roundsByPlayers?: Record<number, number> }[]}
 */
export const BUILTIN_PRESETS = [
  // One round per wild rank, 3s through Kings.
  { name: 'Five Crowns', config: { rounds: 11, lowWins: true, rotateFirst: true } },
  { name: 'Pit', config: { target: 500 } },
  // Rounds run until one deals out all 60 cards.
  { name: 'Wizard', config: { rotateFirst: true }, roundsByPlayers: { 3: 20, 4: 15, 5: 12, 6: 10 } },
];

/** A preset's config for this many players. */
export function configFor({ config, roundsByPlayers }, playerCount) {
  const rounds = roundsByPlayers?.[playerCount];
  return rounds ? { ...config, rounds } : config;
}

/** Add an entry, or replace the one with the same name (ignoring case). */
export function saveNamed(list, entry) {
  const key = entry.name.trim().toLowerCase();
  const at = list.findIndex((e) => e.name.toLowerCase() === key);
  const saved = { ...entry, name: entry.name.trim() };
  if (at < 0) return [...list, saved];
  return list.map((e, i) => (i === at ? { ...saved, id: e.id } : e));
}

export function removeSaved(list, id) {
  return list.filter((e) => e.id !== id);
}

const isEntry = (e) => typeof e?.id === 'string' && typeof e.name === 'string' && e.name.trim() !== '';

/** Keep the usable groups from storage. */
export function loadGroups(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (g) =>
      isEntry(g) && Array.isArray(g.players) && g.players.length > 0 &&
      g.players.every((p) => typeof p === 'string' && p.trim() !== ''),
  );
}

export function isValidPresetConfig(config) {
  try {
    cleanConfig(presetConfig(config), () => 'x');
    return true;
  } catch {
    return false;
  }
}

/** Keep the usable presets from storage. */
export function loadPresets(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((p) => isEntry(p) && isValidPresetConfig(p.config));
}

/**
 * The saved groups as a source for `savedPicker`. Every page that asks who is
 * playing shares the one list.
 * @param {{ get: Function, set: Function }} store
 * @param {() => string} makeId
 */
export function groupSource(store, makeId) {
  const KEY = 'game-groups';
  let groups = loadGroups(store.get(KEY, null));
  const keep = (next) => {
    groups = next;
    store.set(KEY, groups);
  };
  return {
    saved: () => groups,
    /** @param {string[]} players @returns {string} the group's id */
    save(name, players) {
      keep(saveNamed(groups, { id: makeId(), name, players }));
      return groups.find((g) => g.name === name.trim()).id;
    },
    remove(id) {
      keep(removeSaved(groups, id));
    },
  };
}

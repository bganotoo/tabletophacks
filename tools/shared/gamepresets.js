/** Saved groups (who plays together) and presets (how a game is set up).
 *  Pure list handling; the app persists the results. */

import { cleanConfig, presetConfig } from './gametracker.js';

/**
 * Ready-made setups for popular games, offered above the user's own presets.
 * To add one, append `{ name, config }`: `config` takes any DEFAULT_CONFIG
 * fields, with `categories` as plain names. gamepresets.test.js checks them.
 * @type {{ name: string, config: object }[]}
 */
export const BUILTIN_PRESETS = [];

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

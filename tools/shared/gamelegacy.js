/** Carries data saved by the old Score Tracker (`th:score`) and Game Timer
 *  (`th:timer`) into the Game Tracker. Runs whenever those keys exist, not just
 *  once, because restoring an old backup brings them back. */

import { DEFAULT_CONFIG, cleanConfig, createGame, isValidGame, setScore } from './gametracker.js';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const areNamed = (list) =>
  Array.isArray(list) && list.every((x) => typeof x?.id === 'string' && typeof x.name === 'string');
const orElse = (name, fallback) => name.trim() || fallback;

function isScoreBook(v) {
  return (
    isObject(v) && Array.isArray(v.sheets) &&
    v.sheets.every(
      (s) => typeof s?.id === 'string' && typeof s.name === 'string' &&
        areNamed(s.players) && areNamed(s.columns) && isObject(s.scores),
    )
  );
}

function isTimer(v) {
  return isObject(v) && areNamed(v.players) && Number.isInteger(v.round) && Number.isInteger(v.activeIndex);
}

/** A sheet's columns become categories in round 1. */
function fromSheet(sheet, makeId) {
  const categories = sheet.columns.map((c) => ({ id: makeId(), name: orElse(c.name, 'Score') }));
  const config = cleanlyConfigured(categories, makeId);
  const players = sheet.players.map((p) => ({ id: makeId(), name: orElse(p.name, 'Player') }));
  let game = createGame({ id: makeId(), name: orElse(sheet.name, 'Score sheet'), players, config });
  sheet.players.forEach((p, i) => {
    sheet.columns.forEach((c, j) => {
      const value = sheet.scores[p.id]?.[c.id];
      if (Number.isFinite(value)) {
        game = setScore(game, players[i].id, { round: 1, turn: 1 }, categories[j].id, value);
      }
    });
  });
  return game;
}

/** No category cap here: an old sheet wider than the limit still comes over. */
function cleanlyConfigured(categories, makeId) {
  const config = cleanConfig(DEFAULT_CONFIG, makeId);
  return categories.length ? { ...config, categories } : config;
}

function fromTimer(timer, makeId) {
  const turnSeconds = timer.perTurnMs > 0 ? Math.max(1, Math.round(timer.perTurnMs / 1000)) : null;
  const game = createGame({
    id: makeId(),
    name: 'Turn timer',
    players: timer.players.map((p) => ({ id: makeId(), name: orElse(p.name, 'Player') })),
    config: cleanConfig({ ...DEFAULT_CONFIG, turnSeconds }, makeId),
  });
  const moved = {
    ...game,
    players: game.players.map((p, i) => ({ ...p, totalMs: timer.players[i].totalMs })),
    round: timer.round,
    activeIndex: timer.activeIndex,
    // Land paused; a clock left running since some earlier visit means nothing.
    turnElapsedBeforePause: timer.turnElapsedBeforePause,
  };
  return isValidGame(moved) ? moved : game;
}

/**
 * @param {{ score: unknown, timer: unknown }} stored parsed values, or null
 * @param {() => string} makeId
 * @returns {{ games: object[], presets: object[], activeId: string|null, moved: string[] }}
 *   `moved` names the keys fully carried over, which are safe to remove. A
 *   value too damaged to read is left out, and so left alone.
 */
export function migrateLegacy({ score, timer }, makeId) {
  const games = [];
  const presets = [];
  const moved = [];
  let activeId = null;
  if (isTimer(timer)) {
    if (timer.players.length) games.push(fromTimer(timer, makeId));
    moved.push('timer');
  }
  if (isScoreBook(score)) {
    for (const sheet of score.sheets) {
      if (sheet.players.length) {
        const game = fromSheet(sheet, makeId);
        games.push(game);
        if (sheet.id === score.activeId) activeId = game.id;
      } else if (sheet.columns.length) {
        // Columns with nobody playing is a setup, which is what a preset is.
        const names = sheet.columns.map((c) => orElse(c.name, 'Score'));
        presets.push({
          id: makeId(),
          name: orElse(sheet.name, 'Score sheet'),
          config: { ...DEFAULT_CONFIG, categories: names },
        });
      }
    }
    moved.push('score');
  }
  return { games, presets, activeId: activeId ?? games.at(-1)?.id ?? null, moved };
}

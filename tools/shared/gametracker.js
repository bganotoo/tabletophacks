/** Game Tracker state machine: turn order, turn clock, and scores. Pure and
 *  immutable: every function returns NEW state, every timing function takes an
 *  explicit `now` (epoch ms), and the app supplies ids. Clock readings are
 *  COMPUTED from timestamps, never stored as a ticking number, so they survive
 *  tab-switching and reloads.
 *
 *  A BOOK is every saved game plus which one is open. A GAME is played as
 *  rounds > turns > players: everyone takes turn 1, then everyone takes turn 2,
 *  and after the last turn the round advances. A SLOT is one round/turn pair,
 *  and each player has one score per category per slot, kept sparsely in
 *  `scores[playerId]["round.turn.categoryId"]`.
 *  See docs/superpowers/specs/2026-12-31-game-tracker-design.md */

/** Thrown for invalid input; the message is fit to show the user. */
export class TrackerError extends Error {
  constructor(message) {
    super(message);
    this.name = 'TrackerError';
  }
}

export const DEFAULT_CONFIG = Object.freeze({
  categories: ['Score'],
  turns: 1,
  rounds: null, // null: play until you stop
  target: null, // a total that makes the current round the last one
  turnSeconds: null, // null: count up, no limit
  lowWins: false,
  rotateFirst: false, // each round starts with the next player along
});

export const LIMITS = Object.freeze({ categories: 40, turns: 20, rounds: 200, target: 1000000, turnSeconds: 86400 });

function cleanName(name, what) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) throw new TrackerError(`${what} cannot be blank`);
  return trimmed;
}

const isBlank = (v) => v === null || v === undefined || String(v).trim() === '';

function wholeNumber(value, what, max) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) {
    throw new TrackerError(`${what} must be a whole number from 1 to ${max}`);
  }
  return n;
}

// --- configuration ---------------------------------------------------------

/**
 * Validate a configuration from a form, a preset, or a game. Blank rounds,
 * target, or seconds mean "no limit"; blank turns means 1. Categories may be plain names
 * or `{ id, name }`, and any without an id gets one from `makeId`.
 */
export function cleanConfig(raw, makeId) {
  const categories = (raw.categories ?? []).map((c) => {
    const { id, name } = typeof c === 'string' ? { name: c } : c;
    return { id: id ?? makeId(), name: cleanName(name, 'a category') };
  });
  if (!categories.length) throw new TrackerError('add at least one score category');
  if (categories.length > LIMITS.categories) {
    throw new TrackerError(`use at most ${LIMITS.categories} score categories`);
  }
  let turnSeconds = null;
  if (!isBlank(raw.turnSeconds) && Number(raw.turnSeconds) !== 0) {
    turnSeconds = wholeNumber(raw.turnSeconds, 'seconds per turn', LIMITS.turnSeconds);
  }
  return {
    categories,
    turns: isBlank(raw.turns) ? 1 : wholeNumber(raw.turns, 'turns per round', LIMITS.turns),
    rounds: isBlank(raw.rounds) ? null : wholeNumber(raw.rounds, 'rounds', LIMITS.rounds),
    target: isBlank(raw.target) ? null : wholeNumber(raw.target, 'the target score', LIMITS.target),
    turnSeconds,
    lowWins: Boolean(raw.lowWins),
    rotateFirst: Boolean(raw.rotateFirst),
  };
}

/** The part of a game or config a preset keeps: no ids, no play state. */
export function presetConfig({ categories, turns, rounds, target, turnSeconds, lowWins, rotateFirst }) {
  return {
    categories: categories.map((c) => (typeof c === 'string' ? c : c.name)),
    turns,
    rounds,
    target,
    turnSeconds,
    lowWins,
    rotateFirst,
  };
}

// --- book ------------------------------------------------------------------

export function createBook() {
  return { activeId: null, games: [] };
}

export function activeGame(book) {
  return book.games.find((g) => g.id === book.activeId) ?? null;
}

/** Add a game and open it, pausing whichever was open. */
export function addGame(book, game, now) {
  const paused = updateActive(book, (g) => pause(g, now));
  return { activeId: game.id, games: [...paused.games, game] };
}

/** Open another game, pausing the one being left. */
export function selectGame(book, id, now) {
  if (id === book.activeId || !book.games.some((g) => g.id === id)) return book;
  return { ...updateActive(book, (g) => pause(g, now)), activeId: id };
}

/** Drop a game; if it was open, its neighbour opens instead. */
export function removeGame(book, id) {
  const at = book.games.findIndex((g) => g.id === id);
  const games = book.games.filter((g) => g.id !== id);
  if (book.activeId !== id) return { ...book, games };
  return { activeId: games[Math.min(at, games.length - 1)]?.id ?? null, games };
}

/** Replace the open game with `fn(game)`. */
export function updateActive(book, fn) {
  return { ...book, games: book.games.map((g) => (g.id === book.activeId ? fn(g) : g)) };
}

/** The first unused "Game N". */
export function nextGameName(book) {
  const used = new Set(book.games.map((g) => g.name));
  let n = book.games.length + 1;
  while (used.has(`Game ${n}`)) n += 1;
  return `Game ${n}`;
}

// --- game setup ------------------------------------------------------------

/** @param {{ id: string, name: string, players: {id: string, name: string}[],
 *            config: ReturnType<typeof cleanConfig> }} setup */
export function createGame({ id, name, players, config }) {
  if (!players.length) throw new TrackerError('add at least one player');
  return {
    id,
    name: cleanName(name, 'the game name'),
    ...config,
    players: players.map((p) => ({ id: p.id, name: cleanName(p.name, 'a name'), totalMs: 0 })),
    round: 1,
    turn: 1,
    activeIndex: 0,
    firstIndex: 0, // who started this round
    over: false,
    running: false,
    turnStartedAt: null,
    turnElapsedBeforePause: 0,
    scores: {},
  };
}

/** Change the setup of a game in progress. Scores follow their category's id;
 *  scores in a removed category or turn go with it (see `scoresLost`). */
export function updateSetup(game, { name, config }) {
  if (config.rounds !== null && config.rounds < game.round) {
    throw new TrackerError(`this game is already in round ${game.round}`);
  }
  const kept = new Set(config.categories.map((c) => c.id));
  const scores = {};
  for (const [pid, row] of Object.entries(game.scores)) {
    scores[pid] = Object.fromEntries(
      Object.entries(row).filter(([key]) => {
        const [, turn, categoryId] = key.split('.');
        return kept.has(categoryId) && Number(turn) <= config.turns;
      }),
    );
  }
  const next = {
    ...game,
    ...config,
    name: cleanName(name, 'the game name'),
    scores,
    turn: Math.min(game.turn, config.turns),
  };
  return { ...next, over: game.over && isLastRound(next) };
}

const countScores = (game) =>
  Object.values(game.scores).reduce((n, row) => n + Object.keys(row).length, 0);

/** How many entered scores the change from `before` to `after` drops. */
export function scoresLost(before, after) {
  return countScores(before) - countScores(after);
}

// --- players ---------------------------------------------------------------

/** Edit the player list while keeping the same player active, and the same one
 *  first if the start rotates. */
function withPlayers(game, players) {
  const indexNow = (i) => players.findIndex((p) => p.id === game.players[i].id);
  let firstIndex = 0;
  if (game.rotateFirst) {
    const kept = indexNow(game.firstIndex);
    firstIndex = kept >= 0 ? kept : game.firstIndex % players.length;
  }
  const found = indexNow(game.activeIndex);
  if (found >= 0) return { ...game, players, firstIndex, activeIndex: found };
  // The active player left: whoever takes their place starts a fresh turn.
  const played = wrap(game, game.activeIndex - game.firstIndex);
  return {
    ...game,
    players,
    firstIndex,
    activeIndex: (firstIndex + Math.min(played, players.length - 1)) % players.length,
    running: false,
    turnStartedAt: null,
    turnElapsedBeforePause: 0,
  };
}

export function addPlayer(game, { id, name }) {
  return withPlayers(game, [...game.players, { id, name: cleanName(name, 'a name'), totalMs: 0 }]);
}

export function renamePlayer(game, id, name) {
  const clean = cleanName(name, 'a name');
  return { ...game, players: game.players.map((p) => (p.id === id ? { ...p, name: clean } : p)) };
}

/** Move a player by ±1 in the turn order. No-op at the ends. */
export function movePlayer(game, id, delta) {
  const players = game.players.slice();
  const i = players.findIndex((p) => p.id === id);
  const j = i + Math.sign(delta);
  if (i < 0 || j < 0 || j >= players.length) return game;
  [players[i], players[j]] = [players[j], players[i]];
  return withPlayers(game, players);
}

export function removePlayer(game, id) {
  if (game.players.length === 1) throw new TrackerError('a game needs at least one player');
  const { [id]: _gone, ...scores } = game.scores;
  return withPlayers({ ...game, scores }, game.players.filter((p) => p.id !== id));
}

// --- clock -----------------------------------------------------------------

export function turnElapsedMs(game, now) {
  return game.turnElapsedBeforePause + (game.running ? now - game.turnStartedAt : 0);
}

/** Time left this turn (negative once over), or null when there is no limit. */
export function turnRemainingMs(game, now) {
  return game.turnSeconds === null ? null : game.turnSeconds * 1000 - turnElapsedMs(game, now);
}

export function isExpired(game, now) {
  const remaining = turnRemainingMs(game, now);
  return !game.over && remaining !== null && remaining <= 0;
}

export function pause(game, now) {
  if (!game.running) return game;
  return { ...game, running: false, turnStartedAt: null, turnElapsedBeforePause: turnElapsedMs(game, now) };
}

export function toggleClock(game, now) {
  if (game.running) return pause(game, now);
  return game.over ? game : { ...game, running: true, turnStartedAt: now };
}

function freshClock(game, now) {
  return { ...game, turnElapsedBeforePause: 0, turnStartedAt: game.running ? now : null };
}

/** Restart this turn's clock, discarding the time already on it. */
export function resetClock(game, now) {
  return freshClock(game, now);
}

/** Time banked on finished turns, plus the live turn if this player is up. */
export function playerTotalMs(game, id, now) {
  const i = game.players.findIndex((p) => p.id === id);
  if (i < 0) return 0;
  return game.players[i].totalMs + (i === game.activeIndex ? turnElapsedMs(game, now) : 0);
}

// --- turns -----------------------------------------------------------------

/** A player index, wrapped around the table. */
function wrap(game, index) {
  const n = game.players.length;
  return ((index % n) + n) % n;
}

/** Whether finishing this round finishes the game: it is the last one, or
 *  someone has reached the target score. */
export function isLastRound(game) {
  if (game.rounds !== null && game.round >= game.rounds) return true;
  return game.target !== null && game.players.some((p) => playerTotal(game, p.id) >= game.target);
}

/** Bank the live turn onto the active player and restart the clock. */
function bank(game, now) {
  const elapsed = turnElapsedMs(game, now);
  const players = game.players.map((p, i) =>
    i === game.activeIndex ? { ...p, totalMs: p.totalMs + elapsed } : p,
  );
  return freshClock({ ...game, players }, now);
}

/** Enter the next round, or end the game after the last one. A finished game
 *  stays on its final position, so `goBack` can reopen it. */
function advanceRound(game) {
  if (isLastRound(game)) return { ...game, over: true, running: false, turnStartedAt: null };
  const first = game.rotateFirst ? wrap(game, game.firstIndex + 1) : 0;
  return { ...game, round: game.round + 1, turn: 1, firstIndex: first, activeIndex: first };
}

/** Hand off to the next player, rolling into the next turn and round. */
export function endTurn(game, now) {
  if (game.over) return game;
  const banked = bank(game, now);
  const next = wrap(game, game.activeIndex + 1);
  if (next !== game.firstIndex) return { ...banked, activeIndex: next };
  if (game.turn < game.turns) return { ...banked, turn: game.turn + 1, activeIndex: next };
  return advanceRound(banked);
}

/** Skip whatever is left of this round. */
export function endRound(game, now) {
  return game.over ? game : advanceRound(bank(game, now));
}

export function canGoBack(game) {
  return game.over || game.round > 1 || game.turn > 1 || game.activeIndex !== game.firstIndex;
}

/** Step back one player, for a turn ended by mistake; reopens a finished game. */
export function goBack(game, now) {
  if (!canGoBack(game)) return game;
  if (game.over) return { ...game, over: false };
  const banked = bank(game, now);
  const previous = { ...banked, activeIndex: wrap(game, game.activeIndex - 1) };
  if (game.activeIndex !== game.firstIndex) return previous;
  if (game.turn > 1) return { ...previous, turn: game.turn - 1 };
  const first = game.rotateFirst ? wrap(game, game.firstIndex - 1) : 0;
  return { ...banked, round: game.round - 1, turn: game.turns, firstIndex: first, activeIndex: wrap(game, first - 1) };
}

// --- scores ----------------------------------------------------------------

const scoreKey = ({ round, turn }, categoryId) => `${round}.${turn}.${categoryId}`;

/** Every round/turn pair reached so far, in play order. */
export function slots(game) {
  const list = [];
  for (let round = 1; round <= game.round; round += 1) {
    for (let turn = 1; turn <= game.turns; turn += 1) list.push({ round, turn });
  }
  return list;
}

/** @returns {number|null} null when nothing has been entered */
export function getScore(game, playerId, slot, categoryId) {
  return game.scores[playerId]?.[scoreKey(slot, categoryId)] ?? null;
}

/** Set one score; blank clears it. Negatives and fractions are fine. */
export function setScore(game, playerId, slot, categoryId, value) {
  const row = { ...game.scores[playerId] };
  if (isBlank(value)) {
    delete row[scoreKey(slot, categoryId)];
  } else {
    const n = Number(value);
    if (!Number.isFinite(n)) throw new TrackerError('a score must be a number');
    row[scoreKey(slot, categoryId)] = n;
  }
  return { ...game, scores: { ...game.scores, [playerId]: row } };
}

/** A player's total, rounded so 0.1 + 0.2 reads as 0.3. */
export function playerTotal(game, playerId) {
  const sum = Object.values(game.scores[playerId] ?? {}).reduce((a, b) => a + b, 0);
  return Math.round(sum * 100) / 100;
}

/** Everyone tied for the lead; empty until someone has a score. */
export function leaders(game) {
  if (!countScores(game)) return [];
  const totals = game.players.map((p) => playerTotal(game, p.id));
  const best = game.lowWins ? Math.min(...totals) : Math.max(...totals);
  return game.players.filter((_, i) => totals[i] === best);
}

// --- display ---------------------------------------------------------------

function mmss(ms, secs) {
  return `${ms < 0 ? '-' : ''}${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

/** Count-UP display: floors, so each second shows for its whole second. */
export function formatClock(ms) {
  return mmss(ms, Math.floor(Math.abs(ms) / 1000));
}

/** Count-DOWN display: ceils while time remains, so a full budget does not
 *  flash to 0:59 at once and 0:00 means exactly expired. Overtime counts up. */
export function formatCountdown(ms) {
  return ms <= 0 ? formatClock(ms) : mmss(ms, Math.ceil(ms / 1000));
}

// --- loading ---------------------------------------------------------------

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isCount = (v) => Number.isInteger(v) && v >= 1;
const isNamed = (v) => isObject(v) && typeof v.id === 'string' && typeof v.name === 'string';

export function isValidGame(g) {
  return (
    isNamed(g) &&
    Array.isArray(g.players) && g.players.length > 0 &&
    g.players.every((p) => isNamed(p) && Number.isFinite(p.totalMs)) &&
    Array.isArray(g.categories) && g.categories.length > 0 && g.categories.every(isNamed) &&
    isCount(g.turns) && (g.rounds === null || isCount(g.rounds)) &&
    (g.target === null || isCount(g.target)) &&
    (g.turnSeconds === null || isCount(g.turnSeconds)) &&
    typeof g.rotateFirst === 'boolean' &&
    Number.isInteger(g.firstIndex) && g.firstIndex >= 0 && g.firstIndex < g.players.length &&
    typeof g.lowWins === 'boolean' && typeof g.over === 'boolean' &&
    isCount(g.round) && isCount(g.turn) &&
    Number.isInteger(g.activeIndex) && g.activeIndex >= 0 && g.activeIndex < g.players.length &&
    typeof g.running === 'boolean' &&
    (g.running ? Number.isFinite(g.turnStartedAt) : g.turnStartedAt === null) &&
    Number.isFinite(g.turnElapsedBeforePause) &&
    isObject(g.scores) &&
    Object.values(g.scores).every((row) => isObject(row) && Object.values(row).every(Number.isFinite))
  );
}

/** What a game saved before these options existed is taken to mean. */
const ADDED_LATER = { target: null, rotateFirst: false, firstIndex: 0 };

/** Read a stored book, keeping the games that are intact. */
export function loadBook(value) {
  const games = Array.isArray(value?.games) ? value.games.map((g) => ({ ...ADDED_LATER, ...g })).filter(isValidGame) : [];
  const open = games.find((g) => g.id === value.activeId) ?? games.at(-1);
  return { activeId: open?.id ?? null, games };
}

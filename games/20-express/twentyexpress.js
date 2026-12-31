/** 20 Express score sheets. Pure and immutable: every transition
 *  returns a NEW state, or the same one when the move is not allowed. The app
 *  supplies ids and persists the result.
 *  See docs/superpowers/specs/2026-12-31-20-express-design.md
 *
 * @typedef {number|'wild'} Tile
 * @typedef {{ id: string, name: string, cars: (number|null)[] }} Board
 *   A car holds the position of its tile in `drawn`, which tells the two 14s
 *   apart. A board places every tile in the order it was drawn.
 * @typedef {{ drawn: Tile[], boards: Board[] }} Game
 * @typedef {{ start: number, end: number, length: number, points: number }} Series
 *   `start` and `end` are cars; `length` leaves out any gaps between them.
 */

/** Cars in a train, and so tiles in a game. */
export const CARS = 20;
export const WILD = 'wild';
/** Every different tile. */
export const TILES = [...Array.from({ length: 30 }, (_, i) => i + 1), WILD];

const copies = (tile) => (tile >= 11 && tile <= 19 ? 2 : 1);

const POINTS = [0, 0, 1, 3, 5, 7, 9, 11, 15, 20, 25, 30, 35, 40, 50, 60, 70, 85, 100, 150, 300];

/** What a series of this many tiles scores. */
export const points = (length) => POINTS[length];

const find = (state, id) => state.boards.find((b) => b.id === id);
const patch = (state, id, change) => ({
  ...state,
  boards: state.boards.map((b) => (b.id === id ? { ...b, ...change } : b)),
});
const blank = () => ({ cars: Array(CARS).fill(null) });

// --- boards ----------------------------------------------------------------

/** @returns {Game} */
export const createGame = () => ({ drawn: [], boards: [] });

function defaultName(state) {
  const taken = new Set(state.boards.map((b) => b.name));
  let n = state.boards.length + 1;
  // Removing a board can leave a later number in use and an earlier one free.
  if (taken.has(`Player ${n}`)) for (n = 1; taken.has(`Player ${n}`);) n++;
  return `Player ${n}`;
}

export const addBoard = (state, { id, name = '' }) => ({
  ...state,
  boards: [...state.boards, { id, name: name.trim() || defaultName(state), ...blank() }],
});

/** A blank name keeps the old one. */
export const renameBoard = (state, id, name) =>
  (name.trim() ? patch(state, id, { name: name.trim() }) : state);

/** The last board stays. */
export const removeBoard = (state, id) =>
  (state.boards.length < 2 ? state : { ...state, boards: state.boards.filter((b) => b.id !== id) });

/** Same players, empty trains. */
export const newGame = (state) => ({
  ...createGame(),
  boards: state.boards.map(({ id, name }) => ({ id, name, ...blank() })),
});

export const isStarted = (state) => state.drawn.length > 0;

// --- tiles -----------------------------------------------------------------

const placedCount = (board) => board.cars.filter((c) => c !== null).length;

/** @returns {Tile|null} the tile this board has to place next */
export const pendingTile = (state, board) => state.drawn[placedCount(board)] ?? null;

/** @returns {Board[]} boards that still have a tile to place */
export const waiting = (state) => state.boards.filter((b) => pendingTile(state, b) !== null);

/** How many of this tile are still in the bag. */
export const copiesLeft = (state, tile) => copies(tile) - state.drawn.filter((t) => t === tile).length;

export const canDraw = (state) => state.drawn.length < CARS && waiting(state).length === 0;

/** Whether the latest tile is not in any train yet, and so can be corrected. */
export const isFresh = (state) =>
  state.drawn.length > 0 && state.boards.every((b) => placedCount(b) < state.drawn.length);

/** Record a tile, replacing the latest one if nobody has placed it. */
export function drawTile(state, tile) {
  if (!TILES.includes(tile) || copiesLeft(state, tile) < 1) return state;
  if (canDraw(state)) return { ...state, drawn: [...state.drawn, tile] };
  return isFresh(state) ? { ...state, drawn: [...state.drawn.slice(0, -1), tile] } : state;
}

// --- trains ----------------------------------------------------------------

/**
 * Where a car sits on the printed sheet: five up the left side, ten across the
 * top, five down the right. `from` and `to` are the sides facing the cars
 * before and after it.
 * @returns {{ row: number, column: number, from: string, to: string }}
 */
export function carPosition(car) {
  if (car < 5) return { row: 6 - car, column: 1, from: 'bottom', to: 'top' };
  if (car < 15) return { row: 1, column: car - 4, from: car === 5 ? 'bottom' : 'left', to: car === 14 ? 'bottom' : 'right' };
  return { row: car - 13, column: 10, from: 'top', to: 'bottom' };
}

/** @returns {Tile|null} */
export const tileAt = (state, board, car) => (board.cars[car] === null ? null : state.drawn[board.cars[car]]);

/** The car holding the board's latest tile, or -1. */
export const latestCar = (board) => {
  const count = placedCount(board);
  return count ? board.cars.indexOf(count - 1) : -1;
};

const setCar = (board, car, value) => board.cars.map((c, i) => (i === car ? value : c));

/** Put the board's next tile in an empty car, or take its latest one back. */
export function placeTile(state, id, car) {
  const board = find(state, id);
  if (car === latestCar(board)) return patch(state, id, { cars: setCar(board, car, null) });
  if (board.cars[car] !== null || pendingTile(state, board) === null) return state;
  return patch(state, id, { cars: setCar(board, car, placedCount(board)) });
}

export const isOver = (state) => state.drawn.length === CARS && waiting(state).length === 0;

// --- scoring ---------------------------------------------------------------

/**
 * The series on a board, left to right, single tiles included. Empty cars are
 * skipped, so mid-game this is how things stand rather than a floor.
 * @returns {Series[]}
 */
export function seriesOf(state, board) {
  const filled = board.cars.flatMap((_, car) => {
    const tile = tileAt(state, board, car);
    return tile === null ? [] : [{ car, tile }];
  });
  /** @type {{ car: number, tile: Tile }[][]} */
  const runs = [];
  for (const slot of filled) {
    if (slot.tile === WILD) continue;
    if (runs.length && slot.tile >= runs.at(-1).at(-1).tile) runs.at(-1).push(slot);
    else runs.push([slot]);
  }
  const wild = filled.find((slot) => slot.tile === WILD);
  if (wild) {
    // Inside a run there is one candidate; between two, the longer gains at
    // least as much, because the steps in POINTS never shrink.
    const before = runs.filter((run) => run[0].car < wild.car).at(-1);
    const after = runs.find((run) => run.at(-1).car > wild.car);
    const home = !before || after?.length > before.length ? after : before;
    if (home) home.push(wild);
    else runs.push([wild]);
  }
  return runs.map((run) => {
    const cars = run.map((slot) => slot.car);
    return { start: Math.min(...cars), end: Math.max(...cars), length: run.length, points: points(run.length) };
  });
}

export const score = (state, board) => seriesOf(state, board).reduce((sum, s) => sum + s.points, 0);

/** Boards from high score to low. Tied boards share a place. */
export function standings(state) {
  const rows = state.boards.map((board) => ({ board, score: score(state, board) }));
  return rows
    .map((r) => ({ ...r, place: 1 + rows.filter((o) => o.score > r.score).length }))
    .sort((a, b) => a.place - b.place);
}

// --- saved games -----------------------------------------------------------

/** The filled cars must hold the first tiles drawn, each once. */
function isValidBoard(b, drawnCount) {
  if (typeof b?.id !== 'string' || typeof b.name !== 'string') return false;
  if (!Array.isArray(b.cars) || b.cars.length !== CARS) return false;
  const placed = b.cars.filter((c) => c !== null);
  return placed.length <= drawnCount && placed.every((_, i) => placed.includes(i));
}

/** Guards what comes back from storage. */
export const isValidGame = (v) =>
  Array.isArray(v?.drawn) && v.drawn.length <= CARS &&
  v.drawn.every((t) => TILES.includes(t) && copiesLeft(v, t) >= 0) &&
  Array.isArray(v.boards) && v.boards.length > 0 && v.boards.every((b) => isValidBoard(b, v.drawn.length)) &&
  new Set(v.boards.map((b) => b.id)).size === v.boards.length;

/** Qwixx score sheets. Pure and immutable: every transition returns a NEW
 *  state, or the same one when the move is not allowed. The app supplies ids
 *  and persists the result.
 *  See docs/superpowers/specs/2026-12-31-qwixx-design.md
 *
 * @typedef {'red'|'yellow'|'green'|'blue'} Color
 * @typedef {{ id: string, name: string, marks: Record<Color, number[]>, penalties: number }} Board
 *   `marks` are in the order the row is printed.
 * @typedef {{ boards: Board[], closed: Color[], ended: boolean }} Game
 *   `closed` rows were locked by a player who is not on this device. A row one
 *   of these boards locked is not listed: its last number says so.
 *   `ended` means someone called the game, rather than the rules ending it.
 */

const UP = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const DOWN = [...UP].reverse();

/** Each row's numbers, left to right. */
export const NUMBERS = { red: UP, yellow: UP, green: DOWN, blue: DOWN };
export const COLORS = Object.keys(NUMBERS);

export const MAX_PENALTIES = 4;
export const PENALTY_POINTS = 5;
/** Marks a row needs before its last number can be marked. */
export const MARKS_TO_LOCK = 5;
const LOCKS_TO_END = 2;

export const lastNumber = (color) => NUMBERS[color].at(-1);

const find = (state, id) => state.boards.find((b) => b.id === id);
const patch = (state, id, change) => ({
  ...state,
  boards: state.boards.map((b) => (b.id === id ? { ...b, ...change } : b)),
});
const blank = () => ({ marks: Object.fromEntries(COLORS.map((c) => [c, []])), penalties: 0 });

// --- boards ----------------------------------------------------------------

/** @returns {Game} */
export const createGame = () => ({ boards: [], closed: [], ended: false });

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

/** The last board stays. Rows the board had locked stay locked for the rest. */
export function removeBoard(state, id) {
  if (state.boards.length < 2) return state;
  const board = find(state, id);
  return {
    ...state,
    boards: state.boards.filter((b) => b !== board),
    closed: COLORS.filter((c) => state.closed.includes(c) || hasLock(board, c)),
  };
}

/** Same boards, nothing marked. */
export const newGame = (state) => ({
  ...createGame(),
  boards: state.boards.map(({ id, name }) => ({ id, name, ...blank() })),
});

export const isStarted = (state) =>
  state.ended || state.closed.length > 0 ||
  state.boards.some((b) => b.penalties > 0 || COLORS.some((c) => b.marks[c].length > 0));

// --- rows ------------------------------------------------------------------

export const isMarked = (board, color, number) => board.marks[color].includes(number);

/** Whether this board marked the row's last number, and so its lock. */
export const hasLock = (board, color) => isMarked(board, color, lastNumber(color));

/** @returns {Board|undefined} the first board here that locked the row itself */
export const lockHolder = (state, color) => state.boards.find((b) => hasLock(b, color));

/** Locked for everyone, whoever did it. */
export const isLocked = (state, color) => state.closed.includes(color) || Boolean(lockHolder(state, color));

/**
 * Why a number cannot be tapped right now, or null if it can: to mark it, or
 * to take back the row's latest mark.
 * @returns {null|'marked'|'skipped'|'locked'|'too-few'}
 */
export function blocked(state, id, color, number) {
  const board = find(state, id);
  const marks = board.marks[color];
  const isLast = number === lastNumber(color);
  if (hasLock(board, color)) return isLast ? null : 'locked';
  if (isLocked(state, color)) {
    // Everyone may use the white dice, so another player can lock the same row
    // on the same roll. The last number stays open for them.
    return isLast && marks.length >= MARKS_TO_LOCK ? null : 'locked';
  }
  if (marks.includes(number)) return number === marks.at(-1) ? null : 'marked';
  const at = (n) => NUMBERS[color].indexOf(n);
  if (marks.length && at(number) < at(marks.at(-1))) return 'skipped';
  return isLast && marks.length < MARKS_TO_LOCK ? 'too-few' : null;
}

export function toggleMark(state, id, color, number) {
  if (blocked(state, id, color, number)) return state;
  const { marks } = find(state, id);
  const row = marks[color].includes(number) ? marks[color].slice(0, -1) : [...marks[color], number];
  return patch(state, id, { marks: { ...marks, [color]: row } });
}

/** Close or reopen a row that a player elsewhere locked. A lock earned by a
 *  board here is undone by taking back its last number instead. */
export function toggleClosed(state, color) {
  if (state.closed.includes(color)) return { ...state, closed: state.closed.filter((c) => c !== color) };
  return lockHolder(state, color) ? state : { ...state, closed: [...state.closed, color] };
}

/** Tapping an empty box adds a penalty; a marked one takes one back. */
export function togglePenalty(state, id, index) {
  const { penalties } = find(state, id);
  const next = index < penalties ? penalties - 1 : penalties + 1;
  return patch(state, id, { penalties: Math.min(next, MAX_PENALTIES) });
}

// --- scoring ---------------------------------------------------------------

/** 1, 3, 6, 10... up to 78 for all eleven numbers and the lock. */
export const points = (marks) => (marks * (marks + 1)) / 2;

/** @param {Board} board */
export function score(board) {
  const rows = Object.fromEntries(
    COLORS.map((c) => [c, points(board.marks[c].length + (hasLock(board, c) ? 1 : 0))]),
  );
  // `|| 0` because no penalties would otherwise be -0.
  const penalties = -PENALTY_POINTS * board.penalties || 0;
  return { ...rows, penalties, total: COLORS.reduce((sum, c) => sum + rows[c], penalties) };
}

/** Boards from high score to low. Tied boards share a place, as the rules have it. */
export function standings(state) {
  const rows = state.boards.map((board) => ({ board, score: score(board) }));
  return rows
    .map((r) => ({ ...r, place: 1 + rows.filter((o) => o.score.total > r.score.total).length }))
    .sort((a, b) => a.place - b.place);
}

export const setEnded = (state, ended) => ({ ...state, ended });

/** @returns {null|'locks'|'penalties'|'called'} why the game is over */
export function outcome(state) {
  if (COLORS.filter((c) => isLocked(state, c)).length >= LOCKS_TO_END) return 'locks';
  if (state.boards.some((b) => b.penalties >= MAX_PENALTIES)) return 'penalties';
  return state.ended ? 'called' : null;
}

// --- saved games -----------------------------------------------------------

function isValidRow(marks, color) {
  if (!Array.isArray(marks)) return false;
  const at = marks.map((n) => NUMBERS[color].indexOf(n));
  return at.every((pos, i) => pos >= 0 && (i === 0 || pos > at[i - 1])) &&
    (!marks.includes(lastNumber(color)) || marks.length > MARKS_TO_LOCK);
}

const isValidBoard = (b) =>
  typeof b?.id === 'string' && typeof b.name === 'string' &&
  Number.isInteger(b.penalties) && b.penalties >= 0 && b.penalties <= MAX_PENALTIES &&
  COLORS.every((c) => isValidRow(b.marks?.[c], c));

/** Guards what comes back from storage. */
export const isValidGame = (v) =>
  Array.isArray(v?.boards) && v.boards.length > 0 && v.boards.every(isValidBoard) &&
  new Set(v.boards.map((b) => b.id)).size === v.boards.length &&
  Array.isArray(v.closed) && v.closed.every((c) => COLORS.includes(c)) &&
  typeof v.ended === 'boolean';

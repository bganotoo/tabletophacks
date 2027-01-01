/** Five Crowns score sheet. Pure and immutable: every transition returns a NEW
 *  state, or the same one when the move is not allowed. The app supplies ids
 *  and persists the result.
 *  See docs/superpowers/specs/2026-12-31-five-crowns-design.md
 *
 * @typedef {{ id: string, name: string }} Player
 * @typedef {(number|null)[]} Round scores in seat order, null until entered
 * @typedef {{ players: Player[], dealer: string, rounds: Round[], over: boolean }} Game
 *   Players sit in order going left. `dealer` is the id of whoever deals round
 *   one. Every round but the last in `rounds` is complete, and all are once the
 *   game is over.
 */

export const ROUNDS = 11;
export const MIN_PLAYERS = 2;
/** One set seats seven; the rulebook combines two sets for more. */
export const MAX_PLAYERS = 14;
export const MAX_SCORE = 999;

const FIRST_HAND = 3;
const FACES = { 11: 'J', 12: 'Q', 13: 'K' };
const FACE_NAMES = { J: 'Jacks', Q: 'Queens', K: 'Kings' };

// --- rounds, counted from 0 ------------------------------------------------

/** Cards dealt to each player. */
export const cardsIn = (index) => index + FIRST_HAND;

/** The wild card's rank as printed: the one that matches the number of cards. */
export const wildRank = (index) => FACES[cardsIn(index)] ?? String(cardsIn(index));

/** The wild cards in words: "3s", "Kings". */
export const wildName = (index) => FACE_NAMES[wildRank(index)] ?? `${wildRank(index)}s`;

export const isLastRound = (index) => index === ROUNDS - 1;

export const isComplete = (round) => round.every((score) => score !== null);

/** Someone goes out every round, so a complete round without a 0 is suspect. */
export const nobodyOut = (round) => isComplete(round) && !round.includes(0);

/** @returns {Player} */
export function dealerOf(state, index) {
  const first = state.players.findIndex((p) => p.id === state.dealer);
  return state.players[(first + index) % state.players.length];
}

/** A typed score. @returns {number|null|undefined} null when blank, undefined when it is not one */
export function parseScore(text) {
  const t = text.trim();
  if (!t) return null;
  return /^\d+$/.test(t) && Number(t) <= MAX_SCORE ? Number(t) : undefined;
}

// --- players ---------------------------------------------------------------

const blankRound = (players) => players.map(() => null);

function defaultName(players) {
  const taken = new Set(players.map((p) => p.name));
  let n = players.length + 1;
  // Removing a player can leave a later number in use and an earlier one free.
  if (taken.has(`Player ${n}`)) for (n = 1; taken.has(`Player ${n}`);) n++;
  return `Player ${n}`;
}

/** @param {string[]} ids one for each player @returns {Game} */
export function createGame(ids) {
  const players = ids.reduce((list, id) => [...list, { id, name: defaultName(list) }], []);
  return { players, dealer: ids[0], rounds: [blankRound(players)], over: false };
}

/** Same players and first dealer, no scores. */
export const newGame = ({ players, dealer }) => ({ players, dealer, rounds: [blankRound(players)], over: false });

export const isStarted = (state) => state.rounds.length > 1 || state.rounds[0].some((score) => score !== null);

/** Seats and the first deal are settled once round one is behind the table. */
export const canChangeSeats = (state) => !state.over && state.rounds.length === 1;

export function addPlayer(state, id) {
  if (!canChangeSeats(state) || state.players.length >= MAX_PLAYERS) return state;
  return {
    ...state,
    players: [...state.players, { id, name: defaultName(state.players) }],
    rounds: [[...state.rounds[0], null]],
  };
}

export function removePlayer(state, id) {
  const seat = state.players.findIndex((p) => p.id === id);
  if (!canChangeSeats(state) || seat < 0 || state.players.length <= MIN_PLAYERS) return state;
  const keep = (_, i) => i !== seat;
  const players = state.players.filter(keep);
  // The deal goes to whoever sat on the dealer's left.
  const dealer = state.dealer === id ? players[seat % players.length].id : state.dealer;
  return { ...state, players, dealer, rounds: [state.rounds[0].filter(keep)] };
}

/** Swap a player with the one before them, score and all. */
export function moveUp(state, id) {
  const seat = state.players.findIndex((p) => p.id === id);
  if (!canChangeSeats(state) || seat < 1) return state;
  const swap = (list) => list.map((v, i) => (i === seat - 1 ? list[seat] : i === seat ? list[seat - 1] : v));
  return { ...state, players: swap(state.players), rounds: [swap(state.rounds[0])] };
}

export const setDealer = (state, id) =>
  (canChangeSeats(state) && id !== state.dealer && state.players.some((p) => p.id === id) ? { ...state, dealer: id } : state);

/** A blank name keeps the old one. */
export function renamePlayer(state, id, name) {
  const next = name.trim();
  if (!next || state.players.some((p) => p.id === id && p.name === next)) return state;
  return { ...state, players: state.players.map((p) => (p.id === id ? { ...p, name: next } : p)) };
}

// --- scores ----------------------------------------------------------------

const isScore = (v) => Number.isInteger(v) && v >= 0 && v <= MAX_SCORE;

/** Enter or correct a score. Only the round being played can be left blank. */
export function setScore(state, index, seat, score) {
  const round = state.rounds[index];
  if (!round || !(seat in round) || round[seat] === score) return state;
  const playing = !state.over && index === state.rounds.length - 1;
  if (!isScore(score) && !(score === null && playing)) return state;
  const next = round.map((s, i) => (i === seat ? score : s));
  return { ...state, rounds: state.rounds.map((r, i) => (i === index ? next : r)) };
}

/** Totals in seat order over the first `count` rounds. Blanks count nothing. */
export const totals = (state, count = state.rounds.length) =>
  state.rounds.slice(0, count).reduce((acc, round) => acc.map((t, seat) => t + (round[seat] ?? 0)), state.players.map(() => 0));

/** Go on to the next round, or end the game after the last. */
export function nextRound(state) {
  const index = state.rounds.length - 1;
  if (state.over || !isComplete(state.rounds[index])) return state;
  if (isLastRound(index)) return { ...state, over: true };
  return { ...state, rounds: [...state.rounds, blankRound(state.players)] };
}

const completeRounds = (state) => state.rounds.filter(isComplete);

export const canEnd = (state) => !state.over && completeRounds(state).length > 0;

/** Stop early. A round still being played does not count. */
export const endGame = (state) => (canEnd(state) ? { ...state, rounds: completeRounds(state), over: true } : state);

/** Players from low score to high. Tied players share a place. */
export function standings(state) {
  const scores = totals(state);
  return state.players
    .map((player, seat) => ({ player, score: scores[seat], place: 1 + scores.filter((s) => s < scores[seat]).length }))
    .sort((a, b) => a.place - b.place);
}

// --- saved games -----------------------------------------------------------

/** Guards what comes back from storage. */
export function isValidGame(v) {
  if (!Array.isArray(v?.players) || !Array.isArray(v.rounds) || typeof v.over !== 'boolean') return false;
  const count = v.players.length;
  return count >= MIN_PLAYERS && count <= MAX_PLAYERS &&
    v.players.every((p) => typeof p?.id === 'string' && typeof p.name === 'string') &&
    new Set(v.players.map((p) => p.id)).size === count &&
    v.players.some((p) => p.id === v.dealer) &&
    v.rounds.length > 0 && v.rounds.length <= ROUNDS &&
    v.rounds.every((round, i) => Array.isArray(round) && round.length === count &&
      round.every((s) => s === null || isScore(s)) &&
      (isComplete(round) || (!v.over && i === v.rounds.length - 1)));
}

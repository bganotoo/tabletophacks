/** Wizard score pad. Pure and immutable: every transition returns a NEW state,
 *  or the same one when the move is not allowed. The app supplies ids and
 *  persists the result.
 *  See docs/superpowers/specs/2026-12-31-wizard-design.md
 *
 * @typedef {{ id: string, name: string }} Player
 * @typedef {'bids'|'took'} Column
 * @typedef {{ bids: (number|null)[], took: (number|null)[] }} Hand
 *   Bids and tricks taken sit in seat order, null until entered.
 * @typedef {{ players: Player[], hands: Hand[], over: boolean }} Game
 *   Players sit in order going left, and the first one deals the first hand.
 *   Every hand but the last in `hands` is complete, and all are once it is over.
 */

export const DECK = 60;
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 6;

/** Hands in a game: they grow by a card until one deals out the whole deck. */
export const handCount = (players) => DECK / players;

/** Cards each player holds, and so tricks to win, in a hand counted from 0. */
export const cardsIn = (index) => index + 1;

const blankHand = (players) => ({ bids: Array(players).fill(null), took: Array(players).fill(null) });

// --- the game --------------------------------------------------------------

/** @param {Player[]} players @returns {Game} */
export const createGame = (players) => ({ players, hands: [blankHand(players.length)], over: false });

/** A blank name keeps the old one. */
export function renamePlayer(state, id, name) {
  if (!name.trim()) return state;
  return { ...state, players: state.players.map((p) => (p.id === id ? { ...p, name: name.trim() } : p)) };
}

/** @returns {number} the dealer's seat */
export const dealerOf = (state, index) => index % state.players.length;

/** Seats in the order they bid: left of the dealer first, the dealer last. */
export const biddingOrder = (state, index) =>
  state.players.map((_, i) => (dealerOf(state, index) + 1 + i) % state.players.length);

export const isLastHand = (state, index) => cardsIn(index) === handCount(state.players.length);

// --- a hand ----------------------------------------------------------------

const sum = (values) => values.reduce((total, v) => total + (v ?? 0), 0);
const full = (values) => values.every((v) => v !== null);

/** How the bids compare with the tricks there are: 0 is even, above is overbid. */
export const bidBalance = (hand, index) => sum(hand.bids) - cardsIn(index);

export const bidsIn = (hand) => full(hand.bids);

/** How far the tricks taken are from the number played, or 0 while that can
 *  still come right. */
export function tricksOff(hand, index) {
  const off = sum(hand.took) - cardsIn(index);
  return full(hand.took) || off > 0 ? off : 0;
}

export const isComplete = (hand, index) =>
  full(hand.bids) && full(hand.took) && sum(hand.took) === cardsIn(index);

/**
 * Enter a bid or a number of tricks. The tricks have to add up, so entering
 * all but one player's fills in the last.
 * @param {Hand} hand @param {number} index @param {Column} column
 * @param {number} seat @param {number} value @returns {Hand}
 */
export function enter(hand, index, column, seat, value) {
  if (!Number.isInteger(value) || value < 0 || value > cardsIn(index)) return hand;
  const values = hand[column].map((v, i) => (i === seat ? value : v));
  if (column === 'took') {
    const left = cardsIn(index) - sum(values);
    if (values.filter((v) => v === null).length === 1 && left >= 0) values[values.indexOf(null)] = left;
  }
  return { ...hand, [column]: values };
}

/** What to enter next: every bid in turn, then every player's tricks.
 *  @returns {{ column: Column, seat: number }|null} */
export function nextEntry(state, index, hand) {
  for (const column of ['bids', 'took']) {
    const seat = biddingOrder(state, index).find((s) => hand[column][s] === null);
    if (seat !== undefined) return { column, seat };
  }
  return null;
}

/** 20 for an exact bid plus 10 a trick; otherwise minus 10 for each trick out. */
export const handPoints = (bid, took) => (bid === took ? 20 + 10 * took : -10 * Math.abs(bid - took));

/** Everyone's points for a hand, or null until it is complete. */
export const pointsIn = (hand, index) =>
  (isComplete(hand, index) ? hand.bids.map((bid, seat) => handPoints(bid, hand.took[seat])) : null);

/** Totals in seat order over the first `count` hands, complete ones only. */
export function totals(state, count = state.hands.length) {
  return state.hands.slice(0, count).reduce((acc, hand, index) => {
    const points = pointsIn(hand, index);
    return points ? acc.map((t, seat) => t + points[seat]) : acc;
  }, state.players.map(() => 0));
}

// --- moving on -------------------------------------------------------------

/** Store a hand. One already behind the table has to stay complete. */
export function putHand(state, index, hand) {
  const settled = state.over || index < state.hands.length - 1;
  if (settled && !isComplete(hand, index)) return state;
  return { ...state, hands: state.hands.map((h, i) => (i === index ? hand : h)) };
}

/** Deal the next hand, or end the game after the last. */
export function nextHand(state) {
  const index = state.hands.length - 1;
  if (state.over || !isComplete(state.hands[index], index)) return state;
  if (isLastHand(state, index)) return { ...state, over: true };
  return { ...state, hands: [...state.hands, blankHand(state.players.length)] };
}

const completeHands = (state) => state.hands.filter(isComplete);

export const canEnd = (state) => !state.over && completeHands(state).length > 0;

/** Stop early. A hand still being played does not count. */
export const endGame = (state) => (canEnd(state) ? { ...state, hands: completeHands(state), over: true } : state);

/** Players from high score to low. Tied players share a place. */
export function standings(state) {
  const scores = totals(state);
  return state.players
    .map((player, seat) => ({ player, score: scores[seat], place: 1 + scores.filter((s) => s > scores[seat]).length }))
    .sort((a, b) => a.place - b.place);
}

// --- saved games -----------------------------------------------------------

function isValidHand(hand, index, players) {
  const entries = (values) => Array.isArray(values) && values.length === players &&
    values.every((v) => v === null || (Number.isInteger(v) && v >= 0 && v <= cardsIn(index)));
  return entries(hand?.bids) && entries(hand.took);
}

/** Guards what comes back from storage. */
export function isValidGame(v) {
  if (!Array.isArray(v?.players) || !Array.isArray(v.hands) || typeof v.over !== 'boolean') return false;
  const count = v.players.length;
  return count >= MIN_PLAYERS && count <= MAX_PLAYERS &&
    v.players.every((p) => typeof p?.id === 'string' && typeof p.name === 'string') &&
    new Set(v.players.map((p) => p.id)).size === count &&
    v.hands.length > 0 && v.hands.length <= handCount(count) &&
    v.hands.every((h, i) => isValidHand(h, i, count) && (isComplete(h, i) || (!v.over && i === v.hands.length - 1)));
}

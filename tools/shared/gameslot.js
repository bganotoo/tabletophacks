/** The one saved game behind a game helper. Landing on the page means starting
 *  a new game, so the last one is offered rather than opened. It stays in
 *  storage until the new game has a move in it: a page reloaded mid-game, or
 *  opened just to look, never costs anyone their scores. */

/**
 * @template G
 * @param {{ get: Function, set: Function }} store
 * @param {string} key
 * @param {object} rules
 * @param {(v: unknown) => boolean} rules.isValid
 * @param {(game: G) => boolean} rules.isStarted
 * @param {() => G} rules.create a first game
 * @param {(game: G) => G} rules.renew a new game for the same players
 */
export function gameSlot(store, key, { isValid, isStarted, create, renew }) {
  const saved = store.get(key, null);
  const usable = isValid(saved);
  let last = usable && isStarted(saved) ? saved : null;

  /** @returns {G|null} the game to offer while `game` is on screen */
  const previous = (game) => (isStarted(game) ? null : last);

  return {
    /** The game to show on landing. */
    opening: usable ? renew(saved) : create(),
    previous,
    save: (game) => store.set(key, previous(game) ?? game),
    /** A new game after `game`, which becomes the one to go back to. */
    renew(game) {
      if (isStarted(game)) last = game;
      return renew(game);
    },
    /** Take the last game back up. */
    reload() {
      const game = last;
      last = null;
      return game;
    },
  };
}

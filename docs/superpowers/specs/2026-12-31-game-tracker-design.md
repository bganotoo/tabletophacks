# Game Tracker

Replaces the Score Tracker and Game Timer with one tool at `/tools/game/`.
The old pages are deleted, with no redirects.

## What it does

Tracks turn order, a turn clock, and scores for one or more players (or teams),
in one or more categories, over one or more turns per round and one or more
rounds (or no round limit).

- **Setup is a dialog with nothing else on screen.** Step 1, "Who is playing?":
  type a name, Enter, repeat. At least one is required, and the dialog cannot be
  dismissed on a first visit. Step 2, "What are you playing?": categories,
  rounds, a target score, turns, seconds per turn, whether the lowest score wins,
  whether the first player rotates. Defaults are
  playable, so Enter twice starts a game.
- **Groups** (who) and **presets** (how) are saved from those steps and offered
  in a menu there. Saving under an existing name replaces it.
- **New game** starts from the open game's players and rules. Games are kept
  until deleted, and leaving one pauses its clock.

## Decisions

- **Order of play:** everyone takes turn 1, then everyone takes turn 2, then the
  round ends.
- **Rotating first player:** each round starts with the next player along, and
  everyone still plays once per turn. The game stores who started the round
  (`firstIndex`) instead of deriving it from the round number, so adding or
  removing players cannot shift the order mid-round.
- **Target score:** reaching it makes the current round the last; the round is
  still played out. It works with lowest-score-wins, where reaching it ends the
  game and the lowest total wins. A tie at the end stays a tie.
- **Scores** are per player, round, turn, and category, and any reached cell can
  be corrected later. The grid shows rounds reached so far, not future ones.
- **The clock is optional.** It starts paused, and with no limit it counts up.
- **Back** undoes a mistaken End turn. The time stays banked where it was spent.
- **Editing a game's setup** keeps scores with their category, and asks before
  dropping any. Rounds cannot be set below the current one.

## Storage

`game` (every game and which is open), `game-presets`, `game-groups`,
`game-sound`. Loading keeps intact entries and drops damaged ones.
Games saved before an option existed get its default (`ADDED_LATER`).

`gamelegacy.js` converts `score` and `timer` data on opening, then removes the
old keys. Sheet columns become categories in round 1; a sheet with columns but
no players becomes a preset. It checks on every load, not once, because
restoring an old backup brings those keys back.

## Adding built-in presets

Append `{ name, config }` to `BUILTIN_PRESETS` in `tools/shared/gamepresets.js`.
`config` takes any `DEFAULT_CONFIG` fields, with categories as plain names. The
menu lists them under "Popular games", and the tests check each is playable.
When the rounds depend on the number of players, add `roundsByPlayers`
(`{ 3: 20, 4: 15 }`); setup fills in the Rounds field from it, and the game
stores a plain number.

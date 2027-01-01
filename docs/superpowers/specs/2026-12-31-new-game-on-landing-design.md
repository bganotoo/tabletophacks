# New game on landing

Opening a game page means a new game is starting. The last game is offered, not
shown. This covers the Game Tracker and every helper under `games/`. The
Initiative Tracker is left out: an encounter is often built ahead of time, so
opening the page to an empty one would hide the preparation.

## Behaviour

- The new game keeps the last one's players and settings, as New game does.
- **Reload previous game** brings the last game back exactly, finished or not.
  It shows only when there is one, and goes once the new game has a move.
- The last game stays in storage until then. A phone that reloads the page
  mid-game loses nothing, and after a stray tap, Undo brings the offer back.
- New game sets the game in play aside the same way.

## Per page

| Page | New game on landing | The last game |
|------|---------------------|---------------|
| Qwixx, 20 Express, Rail Baron, Five Crowns | Blank boards, through `gameslot.js` | Button beside New game |
| Wizard | "Who is playing?" | Button in place of Cancel; Undo after starting |
| Game Tracker | Setup dialog, with nothing behind it | Button in place of Cancel; also in the game list |
| Smash Up | A new deal | "Reload previous line-ups" |

The button sits below the boards because it disappears on the first move, and
anything above them would shift the board under the player's finger.

Smash Up saves its new deal at once, since a deal can be played without another
tap. So its previous line-ups are always the last ones shown, one visit back.
The offer goes if sets or factions change, because the same seed would then deal
something else.

## Approaches considered

- **Ask first, on every page** ("New game or previous?"): one more tap for the
  usual case.
- **Keep the last game under a second key**: survives longer, but every helper
  would have two saved games to validate, list, and back up.
- **Leave the last game in place until the new one has a move** (chosen): one
  key, no change to the saved format.

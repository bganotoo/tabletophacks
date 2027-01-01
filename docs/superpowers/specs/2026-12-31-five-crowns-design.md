# Five Crowns Helper

`/games/five-crowns/`: a score sheet for the card game Five Crowns. It tracks the
dealer and everyone's score over the 11 rounds, then shows the final standings.

## Who it is for

A table with the cards in front of it. One device keeps score for everyone, as the
printed pad does.

## Rules it follows

- 11 rounds, dealing 3 cards up to 13. The rank matching the number of cards is
  wild, ending with Kings.
- The deal passes left each round. The rulebook does not say who deals first, so
  the table picks.
- Players score the cards left in their hands; whoever went out scores 0. The
  lowest total wins, and ties are shared.
- 2 to 7 players, or more with two sets combined. The page stops at 14.

## Decisions

- **No setup screen.** Like Qwixx, the page opens on a playable sheet. Names are
  edited in place, and a returning table finds its players already there.
- **Seats and the first dealer can change during round 1 only.** The deal order
  and past scores depend on them. That is late enough to fix a forgotten player.
- **The table types its scores,** already added up. Card values are in the help.
- **The next round waits for every score.** A round without a 0 gets a note, since
  someone must have gone out, but it is not blocked.
- **Any earlier round can be corrected** from the score sheet, even after the game.
  One visit to a field is one step to undo.
- **Ending early** drops a round that is missing scores.

The current game is saved under `th:five-crowns:v1`; undo history is not. The
whole-site backup covers it.

## Approaches considered

- **Wizard's "Who is playing?" step:** brings saved groups, but adds a screen before
  every game. Wizard needs it because its number of hands depends on the players.
- **A sheet per player, as in Qwixx:** the deal and the standings belong to the
  whole table.
- **The Game Tracker's Five Crowns preset:** still there, but it does not show the
  cards to deal or the wild card.

Rules source: the publisher's [instructions](https://www.buffalolib.org/sites/default/files/gaming-unplugged/inst/19%20Five%20Crowns%20Instructions.pdf).

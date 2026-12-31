# Wizard Helper

`/games/wizard/`: a score pad for the card game Wizard. It replaces the printed
pad and the arithmetic, not the cards.

## Who it is for

People who know the game and have the cards on the table, so the page does not
explain the rules. One device keeps score for everyone, as the pad does.

## Rules it follows

- 3 to 6 players. Hands grow by one card until one deals out all 60: 20, 15, 12,
  or 10 hands.
- The first player listed deals first, and the deal passes left. Bidding starts left of the dealer, who bids last.
- An exact bid scores 20 plus 10 a trick. A miss costs 10 for each trick over or
  under.
- The highest total wins, and ties are shared.

## Decisions

- **One tap per entry.** The page asks for each bid in bidding order, then each
  player's tricks, on number buttons that stay in one place. Any entry can be
  tapped to change it.
- **The last player's tricks are filled in,** since they have to add up. If they do
  not, the page says so and the next hand waits.
- **Score only.** The page does not note trump or restrict the dealer's bid. Tables
  that play the Canadian rule or plus/minus one follow it themselves; the page
  shows whether the bids are over, under, or even.
- **Any earlier hand can be corrected** from the score sheet. The correction is made
  on a copy, so a saved hand is always complete. Undo covers everything else.
- **Ending early** drops the hand in progress. A full three-player game is 20 hands.
- **Players are fixed once the game starts,** because the number of hands depends
  on them. They can be renamed.
- **No help with hidden or delayed bids,** which a shared screen would give away.

## What is shared

The name list and saved-group menu moved out of the Game Tracker's setup dialog
into `tools/shared/roster.js`, and the groups' storage into `groupSource` in
`gamepresets.js`. A group saved in either place shows up in both.

The current game is saved under `th:wizard:v1`; undo history is not. The
whole-site backup covers it.

## Approaches considered

The Game Tracker already has a Wizard preset, but it takes finished scores, so
the table still does the arithmetic and the bids are not recorded. Building on its
state would have meant storing bids beside scores that are derived from them.
A sheet per player, as in Qwixx, does not fit: the pad belongs to the table, and
the tricks only add up across everyone.

Rules sources: the [U.S. Games Systems rulebook](https://rulespal.com/wizard/rulebook),
whose sample hands are used in the tests, and the publisher's
[FAQ](https://www.usgamesinc.com/Wizard-FAQ.html).

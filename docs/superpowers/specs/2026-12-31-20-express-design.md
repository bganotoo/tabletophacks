# 20 Express Helper

`/games/20-express/`: score sheets for the number game 20 Express (also
published as Streams), so nobody needs the printed pad or has to look up the
scoring table at the end. It replaces the pad, not the game: the tiles are real.

## Who it is for

People who know the game and have it on the table, so the page does not explain
the rules. Usually one player with their own phone; a shared device can hold
several trains. The first load shows an empty train, with no setup and no names.

## Rules it follows

- 40 tiles: 1-10 and 20-30 once each, 11-19 twice, and one wild.
- Twenty are drawn. Each player writes every tile in any empty car of a 20-car
  train before the next is drawn.
- A series is a run of cars that never goes down; equal neighbours are fine. It
  scores by length: 0, 1, 3, 5, 7, 9, 11, 15, 20, 25, 30, 35, 40, 50, 60, 70, 85,
  100, 150, 300.
- The wild stands for any number but counts in one series only. Between two
  series that it cannot join up, it goes to the longer one. The table's steps
  never shrink, so that is always worth at least as much.
- The highest total wins. The rules do not mention ties; here they are shared.

## Decisions

- **The page never draws.** Tap the number that came out of the bag. The grid also
  shows what is left.
- **Laid out like the pad:** five cars up the left side, ten across the top, five
  down the right, with the engine below the first. The number grid sits in the
  middle, so a phone shows the whole sheet at once. Cars are about 31px wide on a
  phone, which is the price of ten across; a mis-tap is taken back with one tap.
- **When the last car is filled, a coloured band wraps each series** and follows the train around the corners,
  ending in the points it scores.
- **One train at a time,** behind tabs, at every screen size, since the number
  grid sits inside the train.
- **The tile belongs to the game, not the train.** Each train places every tile
  in order, and the next draw waits until all have. A train added late catches up
  on the earlier tiles.
- **A car holds the position of a draw, not its number.** That tells the two 14s
  apart and gives each train's next tile without storing it.
- **Mistakes are easy to fix.** Until a tile is placed, tapping another number
  replaces it. Tapping a train's latest tile takes it back. Undo covers the rest.
- **No scores until the end.** Points and bands stay hidden until every train is
  full, on the tabs too, so all the scores appear together.
- **Empty cars are blank.** Their position is in the `aria-label` only.
- **No placement advice.** Choosing the car is the whole game.

The current game is saved under `th:20-express:v1`; undo history is not. Like the
other helpers, it is covered by the whole-site backup.

## Approaches considered

A sheet only, typing any number into any car (it cannot catch a third 14 or a
skipped turn), drawing tiles on the page (that replaces the game), and folding the
train into rows (it reads less like the pad, and breaks a series at each row end).

Rules source: [20 Express rulebook](https://www.blueorangegames.com/webroot/img/games/old_games_rules/us/20express_rules-1.pdf),
including the scoring table and the worked example used in the tests.

# Qwixx Helper

`/games/qwixx/`: score sheets for the dice game Qwixx, so nobody needs the
printed pad or has to add up triangular numbers at the end.

## Who it is for

Mainly one player with their own phone, while others use paper or their own
devices. That player sees a board on first load, with no setup and no names. A
shared device can hold several boards. It does not roll dice or track turns; it
assumes real dice.

## Rules it follows

- Red and yellow run 2-12, green and blue 12-2. Marks go left to right, and a
  number passed over is gone.
- The last number needs five marks before it. Marking it also marks the lock,
  which counts as one more mark, and closes the row for everyone.
- Another player may lock the same row on the same roll, if they also have five
  marks. So the last number stays open in a locked row for a board that qualifies.
- A row of n marks scores n(n + 1) / 2, up to 78. A penalty costs 5.
- The game ends at two locked rows or anyone's fourth penalty. Ties are shared.

## Decisions

- **Locks belong to the game, not the board.** Whether a row is locked is derived
  from the boards' last numbers, plus a `closed` list for rows locked by a player
  who is not on this device. That is what tapping the lock does; it gives no bonus.
- **Illegal marks are refused, but mistakes are easy to fix.** Tapping a row's
  latest mark takes it back, and Undo covers everything else.
- **The end of the game freezes nothing.** A third row can lock on the final roll,
  and other boards may still have marks to make, so results update as they do.
- **End game** exists because a fourth penalty on someone else's sheet is
  invisible here.
- **Scores show throughout,** as they are public in the printed game too.
- **Phones fold each row in two** (six cells each) because twelve across leaves
  about 28px per number. Landscape and larger screens keep the printed layout.
- **Several boards:** tabs with running totals below 1100px, side by side above it.

The current game is saved under `th:qwixx:v1`; undo history is not. Like the other
helpers, it is covered by the whole-site backup rather than an export of its own.

## Approaches considered

Stacking every board on a phone (long scrolling every roll), and a free-form sheet
with no rule checks (closer to paper, but it cannot catch a passed number).

Rules source: [Qwixx rulebook](https://cdn.shopify.com/s/files/1/0009/5698/9500/files/qwixx-rules-en.pdf).

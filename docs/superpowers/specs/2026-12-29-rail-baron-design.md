# Rail Baron Helper

`/games/rail-baron/`: rolls destinations and looks up payoffs for the board game
Rail Baron, so nobody has to read the two printed charts at the table.

## Rules it follows

From the Avalon Hill rulebook:

- Three dice, twice: once for the region, once for the city. The colored die is
  odd or even, the two white dice are the 2-12 row.
- Rolling the region you are already in lets you choose **any** region, your own
  included ("he does not have to go to that region"). You pick only the region;
  the city is still rolled. So the picker offers all seven.
  An optional setting, off by default, is a house rule: it rolls the region
  again until it is a different one, and the dice row says "rerolled".
- Rolling the city you are already in loses the turn.
- A player's first roll is their home city. No two players may share one, so a
  taken city is rolled again.
- Payoffs are the same in both directions.

## Interface

One card per player with one main button, which is always that player's next
step: Roll home city, Roll destination, Collect payout, Roll destination, and so
on. One tap rolls both sets of dice. The region picker replaces the button only
when the rules call for it, and one tap there also rolls the city. Collecting
moves the player to the destination, ready for the next roll. Undo covers
mis-taps; the Edit panel sets any city by hand, for joining mid-game.

Considered and dropped: a single shared dice tray with player tabs (an extra tap
to switch players every turn), and tracking cash (purchases and fees make a
payout total misleading).

## Data

`data.js` was generated from the owner's spreadsheet and compared with five other
complete transcriptions, two more for the disputed cells, and a scan of the
printed 1977 chart. The destination tables matched. Five of 2,211 payoffs did
not, and the scan settled each one:

| Trip | Spreadsheet | Printed chart |
|---|---|---|
| Boston - Spokane | 26.5 | 28.5 |
| Cleveland - San Francisco | 20 | 26 |
| Fargo - Portland, OR | 18 | 16 |
| Phoenix - St. Paul | 18.5 | 19.5 |
| Casper - Oklahoma City | blank | 10.5 |

Some printed values look like misprints: Atlanta - Casper 25.5, Chattanooga -
Tampa 2, Dallas - Memphis 9. They are kept on the printed chart, which is the
default. The printed chart also contradicts itself once: Jacksonville - Miami is 3 in
one direction and 3.5 in the other. The spreadsheet and every other transcription
use 3.

## The corrected chart

A game can switch between the printed chart and a corrected one. The corrected
values are those of the Boxcars reprint, stored in `data.js` as 73 overrides
(`CORRECTIONS`); 56 of them are San Diego trips. Payouts are looked up when shown,
so switching charts updates the last payout too.

They come from two independent transcriptions of the Boxcars chart:
[BoxcarsRouteHelper](https://github.com/Vector241-Eric/BoxcarsRouteHelper), typed
in twice and compared by its author, and
[boxcars_payoff](https://github.com/sir-buckyball/boxcars_payoff)
(train-game-helper carries the same data, typos included). They agree on 72
differences from the printed chart. Of the six cells where they disagree:

- Five have the printed value in BoxcarsRouteHelper and an implausible or lone value
  in the other (Pittsburgh - Indianapolis 0, Detroit - Shreveport 10.8, Albany -
  and Atlanta - Sacramento 17, Portland, ME - Detroit 8). Treated as typos.
- San Diego - Tucumcari is 13 or 12, against 11 printed. We use 13: it is the
  double-entered value, and San Diego usually pays 1.5 more than Los Angeles (11.5).

This was not checked against a scan, unlike the printed chart. The Train Gamers
Association publishes rules calling for a corrected chart but not the chart
itself, so nothing here claims to be it: the page names the Boxcars reprint. TGA
events also round payoffs up to the next $1,000, which the app does not do.

Sources: [rulebook](https://rulespal.com/rail-baron/rulebook),
[chart scan and tables](https://www.ewert-technologies.ca/home/products/rail-baron-tools-home/rail-baron-tools-reference-charts.html),
[kenware tables](https://kenware.com/RB-Tables.html),
[TGA 2025 rules](https://traingamers.com/wp-content/uploads/2025/08/Boxcars_clarifications_2025.pdf).

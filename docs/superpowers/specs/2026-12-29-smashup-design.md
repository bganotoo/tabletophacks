# Smash Up Helper

`/games/smashup/`: pick a player count and get faction pairings that should make
an even game, with a name, difficulty, and strategy for every pair.

## Interface

- **Line-ups.** 2, 3, or 4 players (the rulebook's range). Three options at a
  time, one shown in full; each says how even it is. "Deal new options" rerolls.
  When enough factions are enabled the three options share none.
- **Settings** (`#settings`, so Back works). A checkbox per boxed set or promo,
  and one per faction inside it. A disabled faction stays disabled if its set is
  turned off and on again, or if another owned set also contains it. Only the
  base game is on at first.
- Player count, settings, seed, chosen option, and name refreshes per pair are saved under `th:smashup:v1`.
  Line-ups are not stored: the same seed and settings always give the same ones.
  Opening the page deals new ones (see `2026-12-31-new-game-on-landing-design.md`).
  A new deal clears the name refreshes.

## Pair information

106 factions make 5,565 pairs, too many to write by hand, so pairs are composed:

- **Name.** Built by the generator framework (`names.js`) from each faction's
  words (`words.js`): blend fronts and backs, adjectives, nouns, objects, verbs.
  Templates draw on both factions, in either order, and favour one-word blends
  (Ninjasaurs) over "Stealthy Raptors" and "Sneak & Stomp". A few pairs also have
  a hand-picked short name (`SPECIALS`) in the mix. A card shows one name and
  three alternatives; its refresh button deals four more, 12 sets before they
  come round again. Names are not unique across pairs.
- **Difficulty.** Each faction has a 1-5 complexity. A pair leans toward its
  harder half: `(2 * harder + easier) / 3`, rounded.
- **Strategy.** Each faction lists what it *gives* and *wants* by theme (extra
  actions, counters, movement...), naming the cards involved. Where one half
  gives what the other wants, that is the combo. Each also has a one-line plan
  and one weak spot, which the partner may cover or share.
- **Power.** The two strengths, plus up to about 1 for synergy, less 0.4 for a
  shared weak spot.

## Balance

A line-up's *gap* is its strongest pair's power minus its weakest's. The dealer
draws random factions, tries every way of pairing them (105 for four players),
and takes the first deal under a small threshold, or the best seen. Drawing
first and pairing second means strong factions still appear, carried by weaker
partners, instead of being filtered out.

Considered and dropped: pairing fixed "tiers" (always the same few pairings),
and minimising the gap over all factions (same problem, worse).

## Data and how far to trust it

| What | Source |
|---|---|
| Sets, factions, card effects, complexity | [Smash Up Wiki](https://smashup.fandom.com/wiki/Category:Factions) |
| `NOTED` pairs | The synergy sections of the wiki's faction pages |
| Strength of the first ~50 factions | [A published 100-game log](https://uncalledfor.home.blog/2019/07/23/bonus-post-8-mikes-smash-up-faction-tier-list/), games per win |
| Strength of the rest (`guess: true`) | Our estimate from the card lists |

- Strength is the weak point. The log is one player's 100 games. Its tiers map to
  S 4.5, A 4, B 3, C 2.5, D 2, F 1.5. No public win-rate data was found for later
  factions. BoardGameGeek and TierMaker block automated reading, so their
  rankings were not used. The page says strength is an estimate.
- The wiki gives no complexity for 17 factions (the Munchkin set,
  Tricksters, Bear Cavalry, Super Spies, Giant Ants, Vampires, Mega Troopers,
  Vigilantes, Penguins, World Champs); those are ours. Where its table and a
  faction page disagree, the table wins.
- Titans are ignored.
- All prose is ours; only names of cards and factions come from the game.

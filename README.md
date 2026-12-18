# Lantern Tide — a card duel of three channels

make.fun bounty entry for **Make the best card game**.

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/yipchiuwong/makefun-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/yipchiuwong/makefun-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

You and the Keeper each guard a lantern of 20 light. Every round you
spend energy to place cards in the ▲ Ember, ● Tide and ◆ Thorn
channels. A card gains +2 power in its home channel and +2 against the
suit it beats (Ember beats Thorn, Thorn beats Tide, Tide beats Ember;
★ Star gains +1 against anything). Win a channel and the margin burns
the rival's lantern. Cards also carry riders — Aegis softens a lost
channel, Surge draws, Mend restores light, Spark burns 1, Banner
strengthens neighbouring channels. The Keeper's favoured suit is shown
before you commit, so its hand can be read and countered. First
lantern out, or the brighter lantern after 8 rounds, wins.

## Play

No build step and no network request, but the game is made of ES
modules and browsers refuse those from `file://`, so serve the folder
(any static server works):

```
node serve.ts        # then open http://localhost:8080/game/index.html
```

The table is drawn on a stage of at least 1240×800 and scaled to the
window, so it fits any landscape screen; on a portrait phone it asks you
to turn the device sideways.

Mouse: click a card, then a channel. Keys: 1–5 pick a card, Q/W/E
choose a channel, Enter ends the turn, M mutes the synthesised sound.

Screenshot states (real renders through the game's own code):
`?shot=table`, `?shot=title`, `?shot=win`, `?shot=loss`, and `?seed=`
deals a repeatable duel.

## Layout

- `game/` — the playable game: `index.html` plus `src/` modules
  (`cards.js` the deck, `rules.js` lane maths, `ai.js` the Keeper,
  `render.js` card DOM, `sound.js` WebAudio tones, `main.js` the duel)
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit library, unchanged (not in this repo; `main.ts` needs it from the make.fun kit)
- `screenshots/` — title, table, win and loss renders

MIT licensed; see `LICENSE`.

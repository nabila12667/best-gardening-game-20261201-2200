# best-gardening-game-20261201-2200

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/nabila12667/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/nabila12667/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Verdant Acres** is a polished 2D gardening game: plant, water, and harvest five crops across a 40-plot garden while weeds sprout, aphids attack, and the seasons turn. Earn 500 coins before the end of Day 14 to win — buy seeds, fertilizer, and a sprinkler along the way. Everything is drawn in code on a canvas with a live day/night cycle, butterflies, bees, and WebAudio bleeps; no external assets, no network.

## Run it

```bash
node main.ts
```

Then open `out/index.html` in a browser. Zero dependencies, Node 22+.

## How to play

- **Plant:** pick a seed in the shop (or press `1`–`5`), then click an empty soil plot.
- **Water:** click a growing crop to water it — thirsty crops grow slowly.
- **Harvest:** click a glowing mature crop to sell it for coins.
- **Pests & weeds:** click weeds to pull them and aphids to squash them before they ruin a crop.
- **Days & seasons:** each day lasts 45 seconds (or press `N` / Next Day). Summer grows fastest, Winter slowest.
- **Win:** earn 500 coins before Day 14 ends. Go broke with nothing growing and the season is over.
- **Controls:** `Space` pause · `M` mute · `R` restart · `N` next day · `Enter` start.

## Screenshots

![Title screen](screenshots/01-title.png)
![Planting](screenshots/02-planting.png)
![Harvest](screenshots/03-harvest.png)
![Season change](screenshots/04-season.png)

## Play-test

```bash
node test-play.cjs
```

Launches headless Chromium (Playwright), plays the game end to end via mouse and keyboard, checks `window.GARDEN` state transitions, and asserts zero console/page errors.

<sub>Entered on [make.fun](https://make.fun/?ref=zev7b4v8&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>

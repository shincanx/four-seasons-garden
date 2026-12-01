# Kebun Empat Musim — Four Seasons Garden

A complete gardening game for the make.fun bounty
[best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200).

[![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![make.fun rank](https://make.fun/badge/best-gardening-game-20261201-2200/shincanx/four-seasons-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![make.fun reward](https://make.fun/badge/best-gardening-game-20261201-2200/shincanx/four-seasons-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

## About

**Kebun Empat Musim** (Four Seasons Garden) is an original 2D gardening game
that runs entirely from static files in a desktop browser — no network, no
build step. Tend a 6×4 garden through a full year of four seasons. Every
season brings its own crops, weather and soil moisture that carries from day
to day; crops pay off on different schedules, so every planting is a real
choice between what to grow now and what the season rewards.

- **Four seasons, one year:** Semi (Spring), Panas (Summer), Gugur (Autumn)
  and Dingin (Winter), each 10 days, with a season calendar always on screen.
- **Nine original crops** — lobak, selada, tomat, jagung, labu, wortel, kubis,
  bawang, and the glowing Beri Kunang (firefly berry) — each with its own
  growth schedule, season affinity and market price.
- **Water and soil carry between days:** moisture drains day by day (faster
  in summer), thirsty plants stall, and fireflies gather to point you at the
  beds that need water.
- **Market Day** at the end of every season pays a bonus for in-season crops.
- **Watering can in hand, seed and harvest inventory** — plant, water,
  harvest and sell with mouse and keyboard.

## How to play

- **Mouse:** click a seed packet to pick it, then click an empty bed to plant.
  Click a bed with the watering can to water it. Click a mature crop to
  harvest it. Click a harvested crop in the inventory to sell it.
- **Keys:** `1` watering can, `2` shovel (clear a bed), `3` harvest basket,
  `Space` end the day, `R` restart after the year ends.
- **Goal:** earn as many coins as you can before day 40. Sell on Market Day
  (every 10th day) for a bonus on in-season crops.

## Run it

Serve `game/` with any static server and open `index.html` in desktop
Chrome, for example:

```sh
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080 in Chrome.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
into the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).

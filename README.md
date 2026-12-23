# Neon Harbor Grand Prix

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/ravinza-co/neon-harbor-kart-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/ravinza-co/neon-harbor-kart-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)


[![Competition](https://img.shields.io/badge/make.fun-best--kart--racer--game-ff2e88)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![Reward](https://img.shields.io/badge/reward-%24100%20%2F%2050%20places-ffe45e)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![Rank](https://img.shields.io/badge/judged-screenshots%20%2B%20source%20outline-00c2ff)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

An original kart racer around a neon harbour at sunset, built for the
[make.fun kart racer bounty](https://make.fun/bounty/best-kart-racer-game-20261222-1600).
Eight karts, three laps, and rivals who **remember** what you did to them.

![On the grid under the gantry](screenshots/1-cover-grid.jpg)
![Sambal boost past the item boxes](screenshots/2-boost-item.jpg)
![Mira remembers the bump and guards the inside](screenshots/3-rival-memory.jpg)
![Crossing the finish first](screenshots/4-finish-first.jpg)

## How to play

```sh
node serve.ts   # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. No build step, no
network requests, no assets — everything is drawn and sounded in code.

| Control | Action |
|---|---|
| ↑ / W (or hold mouse) | Drive |
| ← → / A D (or move mouse) | Steer |
| ↓ / S | Brake |
| SHIFT + steer | Drift — release for a boost |
| SPACE (or click) | Use item |
| P | Pause |
| R | Restart |

## The race

- **The course** — a pseudo-3D segmented loop past the marina, crane canyon,
  lighthouse climb, ferris-wheel esses and grandstand straight, with curves,
  hills, neon edge strips and a chequered finish under the start gantry.
- **Rival memory** — Mira, Bara, Sari, Dito, Lala, Omar and Nina remember
  bumps, overtakes, slipstreams and clean passes, and react where you can see
  it: guarding the inside line, weaving to break your tow, hunting you down,
  or leaving you room out of respect. Every reaction is announced with a
  memory banner and a speech bubble.
- **Items you pick up** — floating ? boxes grant a 🌶 sambal boost, a 🥥
  coconut bubble shield (blocks one spin), or a 🪁 kite trap dropped behind
  you. Leaders draw defence, chasers draw fire. Painted boost pads add speed.
- **Feel** — drift charge that pays out as boost, slipstream slingshots,
  exhaust flames, speed lines, crowd noise near the grandstands, a WebAudio
  engine whose pitch follows your speed, and confetti at the finish.
- **HUD** — position, lap counter, race timer, best lap, live position
  tower, harbour minimap with every kart, item slot, drift/boost meter and
  speed in km/h, labelled in every moment of the race.

## Tests

```sh
node --test test/kart.test.mjs
```

14 tests cover kart physics (throttle, brake, offroad cap, drift charge,
slipstream, curve throw), lap/position ranking, item effects and balance,
rival-memory reactions, and finish detection.

## Layout

- `game/index.html` + `game/src/` — the playable game, one job per file:
  course, physics, rival memory, items, road renderer, kart/scenery art,
  HUD, sound, staged screenshot states, race loop.
- `main.ts` — entrypoint: copies `game/` and `screenshots/` to
  `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json`.
- `vendor/makefun-game.ts` — the competition kit library, unchanged.
- `screenshots/` — four real renders of the game (`?shot=cover|boost|memory|finish`).

## License

MIT — see [LICENSE](LICENSE). SPDX-License-Identifier: MIT

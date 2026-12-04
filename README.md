# TETHERLIGHT

[![Make the best space exploration game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Ipan8/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Ipan8/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A space exploration game for [make.fun](https://make.fun)'s **Best Space Exploration Game** bounty — rover KITE-1 surveys planet VESKA-9, tethered to lander ANCHOR by a glowing power cable.

## The game

KITE-1 rolls out from lander ANCHOR on a 4-minute mission: scan six named sites, harvest **100 ORE**, and haul it home before the solar storm hits. The twist is the **tether** — the rover only has power within 420 m of a live node. Drop up to 3 relay beacons to stretch the network further, but every metre out costs power, and power only recharges on the cable.

- **6 sites worth reaching**: Crystal Field, Ice Vent, Wreck of the Meridian, Monolith, Fungal Bloom, Impact Crater — further sites hold richer ore.
- **Fuel and time as route decisions**: POWER drains while driving (faster on rough ground), recharges only on the network; the STORM countdown ends the mission.
- **Discovery log**: every scan, harvest, beacon and warning is written to the mission log.
- **Full-map view**: the whole survey zone fits in one 1280×720 frame — plan the route, don't scroll it.

## Play

Serve it locally and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

- **WASD / arrows** — drive (with drift and dust)
- **E (hold)** — scan a site, then harvest its ore
- **B** — drop a relay beacon (max 3, must land inside a live range ring)
- **R** — restart the mission · **P** — pause · **M** — mute

Win by banking 100 ORE at the lander. Lose if the storm arrives or the battery dies off the cable.

## Layout

- `game/index.html` + `game/src/*.js` — the game (plain static files, no build step, no network)
- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game (cover, harvest, far site, haul home)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `serve.ts` — a tiny local static server for play-testing

## Screenshots

1. `1-cover.jpg` — KITE-1 just out of the lander, cable taut, storm clock running
2. `2-harvest.jpg` — harvesting at Crystal Field with a beacon live
3. `3-farsite.jpg` — the Wreck of the Meridian at the edge of the network, power low
4. `4-return.jpg` — hauling 100 ORE home as the storm closes in

Built fresh in-session for the make.fun bounty that opened 2026-12-04T12:00:00Z.

## Verification (headless Chromium, 4 Dec 2026)

- Play-test: 0 console errors, 0 page errors, 0 failed requests. The rover
  drives with the keyboard, POWER falls while driving and recharges parked on
  the cable, the storm clock ticks, and staged shots prove the rover can
  reach a site, scan it, harvest ORE (20 at Crystal Field, 100 hauled home),
  and drop live beacons.
- `main.ts` run twice (`MAKEFUN_OUTPUT_DIR=out` / `out2`): outputs
  byte-identical, `dossier.json` 598,369 bytes.

# MERAPI SKY COURIER

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/slow-respon/flight-game-20261127/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/slow-respon/flight-game-20261127/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

A complete original flight game for the make.fun **"Make the best flight game"**
bounty (`best-flight-game-20261126-0057`, $500 total, 50 paid places, entries
close 2026-11-28 07:57 WIB). Fly a sky courier over the volcanoes, rice
terraces and coast of Java: thread the sky rings, haul cargo between mountain
airfields, mind your fuel and your airframe, and bring her home in one piece.

## The game

You are Rani, a courier pilot for Merapi Air Post. Three sorties, one plane,
the "Garuda Kencana" — a twin-prop bush plane with a heart of gold and a fuel
gauge that never lies:

1. **Ring Run** — thread 8 sky rings over the terraces before the sun sets.
2. **Cargo Courier** — the medicine is aboard; thread 4 rings and deliver it to
   the coast strip at Parangtritis. Every landing is a decision.
3. **Volcano Pass** — cross the Merapi gap through the high rings and land at
   the far field with whatever fuel you have left.

Throttle rewards discipline: full power burns fuel and shakes the airframe,
gentle hands keep her flying. Too slow and she stalls; too steep and the
mountain wins. Landings are judged — grease it for a bonus, slam it and you
pay in damage.

## Controls

- **A / Left** — pull up to climb, **D / Right** — push down to dive
- **W** — throttle up, **S** — throttle down / airbrake
- **F** — flaps (slower, steadier, for landing)
- **P** — pause, **M** — mute, **R** — restart a sortie
- **Mouse** — menus and buttons; click to start

HUD shows altitude, speed, heading, fuel, damage, the mission objective and
your score. A compass strip runs along the top; the windsock at each field
shows the wind you will land in.

## Play it

Serve `game/` with any static server and open it in desktop Chrome:

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests: every file the game loads lives under
`game/`. Sounds are synthesised live with WebAudio — no audio files.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node.js 22.18 or later, standard library only. The program copies `game/` and
`screenshots/` to the output directory and writes `out/dossier.json`. Run it
twice and the outputs are byte-identical.

## Files

- `game/index.html` — the page and canvas
- `game/src/config.js` — every tuning number, colour and mission in one place
- `game/src/random.js` — seeded random numbers (the world is deterministic)
- `game/src/world.js` — terrain, volcano, terraces, runways, rings, clouds
- `game/src/plane.js` — flight physics: thrust, lift, drag, stall, damage
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised engine, wind and chimes
- `game/src/hud.js` — instruments: altimeter, speed, heading, fuel, damage
- `game/src/missions.js` — the three sorties, objectives and scoring
- `game/src/render.js` — sky, terrain, plane, screens
- `game/src/shots.js` — deterministic screenshot scenes with an autopilot
- `game/src/main.js` — boot, the fixed-step loop, screens, `?shot=` mode
- `main.ts` — the make.fun entrypoint: copies the game and writes the dossier
- `serve.ts` — a tiny static server for local play-testing

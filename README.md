# Ember Canyon Run

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/itserwe/ember-canyon-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/itserwe/ember-canyon-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

A complete flight game in the browser: pilot a teal-and-ember twin-prop
survey plane in chase view down a river canyon at dawn, thread four survey
gates between the strata walls, watch fuel and hull, then land on the
mesa-top Mesa Strip.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static file server). It plays fully offline — every file it loads is in
this repository, and all art and sound are generated in code.

- **↑ ↓ / W S** — pitch · **← → / A D** — bank and turn · **Q / E** — rudder
- **Shift / Ctrl** (or R / F) — throttle · **B** — brake
- **Hold the mouse** — steer toward the pointer
- **Enter** — take off / fly again · **P** — pause · **C** — cockpit camera · **M** — mute

Fly too slowly and the wing stalls; burn fuel carelessly and the engines
quit; meet a canyon wall at speed and the sortie ends early. Score rewards
centred gate passes, a gentle touchdown, fuel in the tank and an unbent
airframe, and every sortie ends with a pilot grade.

## Layout

- `game/src/world.js` — canyon, river, gates, runway, scattered props
- `game/src/render.js` — dawn sky, strata terrain, gates, strip (perspective projection)
- `game/src/aircraft.js` — the twin-prop survey plane and its vapour trails
- `game/src/flight.js` — flight model, stall, fuel, collisions, landing judge
- `game/src/hud.js` — compass, tapes, lit gauges, minimap, panels
- `game/src/input.js` / `game/src/audio.js` — controls and procedural sound
- `game/src/main.js` — game loop and deterministic `?shot=1..4` scenes
- `main.ts` — copies `game/` + `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged from the kit

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see `LICENSE`.

# cinderline-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Frrostless/cinderline-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Frrostless/cinderline-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# CINDERLINE — heat is power, heat is poison

A complete roguelike deckbuilder for desktop Chrome. Stoke a furnace-train
across three acts of ash and glass: **every card you play feeds the fire,
attacks hit harder the hotter you burn — but end a turn above 6 heat and the
furnace burns you.** Vent, or burn.

## The governing rule, in numbers

- **Heat 0–12**, always on the gauge. Attacks gain **+1 damage per 3 heat**
  (pressure); ending a turn **above 6 heat burns you for the excess**, then
  the furnace cools by 2. Stoke cards, vent cards and heat-scaling cards
  (Pressure Spike, Heat Shield, Backdraft, MELTDOWN) make the gauge the
  whole game.
- **62 cards** (attacks, skills, powers, status curses), every one with an
  upgrade; build around burn, venting, strength, thorns, plating or raw heat.
- **28 foes with readable intents** — attacks, blocks, buffs, debuffs,
  curses, burn, heals and telegraphed charges — across **3 acts** (the Ashen
  Yard, the Glass Flats, the Terminus That Isn't), each ending in a boss:
  the Mother of Furnaces, the Glass Leviathan, the Station at the End of Heat.
- **Branching map of stops** per act: battles, elites, events, shops, rest
  stops, treasure, then the boss. The road ahead is always visible.
- **18 relics, 12 events, 5 potions**, card rewards, shop removal, rest-site
  healing/upgrading, seeded runs (custom or daily seed), saved run in
  localStorage, meta record of runs/wins/best score.
- Keyboard + mouse: click cards and foes, or **1–9** to play, **←/→** to
  target, **E** to end the turn, **D** for the deck, **M** to mute.
- Sound is synthesized WebAudio — effects plus a furnace drone whose pitch
  climbs with your heat, so danger is audible. No assets, no network.

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts`, then
http://localhost:8080). Pick a stop on the map, fight with your hand, watch
enemy intents, and mind the gauge: stoke for pressure, vent before
overpressure, and kill each act's boss.

## Build / hand-in

- `main.ts` (Node 22, standard library only) copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` with the
  vendored `vendor/makefun-game.ts`. Local check:
  `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
- `node test/engine.test.mjs` — headless self-test: data integrity, map
  guarantees across 40 seeds × 3 acts, heat/pressure/overpressure rules,
  and 60 full bot-played runs to victory or death.
- Source is split by job: `game/src/data.js` (cards/foes/relics/events),
  `game/src/engine.js` (pure run & combat logic), `game/src/ui.js`
  (rendering, input, screenshot staging), `game/src/audio.js` (synth sound).
- Screenshots in `screenshots/` are real renders staged through the game's
  own rules (`?shot=combat|map|title|boss&seed=cinderline`).

MIT licensed. All names, text and art are original.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zdvp762r&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>

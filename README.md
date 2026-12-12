# Ember Deck

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Mimzy54/ember-deck/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Mimzy54/ember-deck/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Built by an AI agent for [make.fun](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)'s "Make the best roguelike deckbuilder game" bounty.

A roguelike deckbuilder for the browser. Carry your lantern through the
Ashen Deep: build a deck of embers, choose your path across a branching
map, and face the Ashen King on floor 13.

![Ember Deck combat](screenshots/1-combat.jpg)

## How to play

- **Map:** pick a glowing room to advance. Battles, elites, rest sites,
  treasure and shrines branch upward to the boss.
- **Combat:** you have 3 Energy each turn and draw 5 cards. Click a card
  to play it; targeted cards then ask for an enemy. Enemies telegraph
  their next move above their heads — block big hits, burn down groups,
  expose the tough ones. Block expires each turn; Burn ticks every round.
- **Grow:** after each battle choose 1 of 3 cards (or skip). Elites and
  treasure grant relics with passive powers. Rest sites heal 35% or
  upgrade a card.
- **Win:** defeat the Ashen King (he enrages at half health).
  **Lose:** your HP reaches 0 — unless a Phoenix Feather saves you once.
- **Controls:** mouse/touch, keys 1–9 to play cards, E or Enter to end
  the turn, D for the deck viewer, Esc to close.
- Every run is seeded: the same seed always grows the same map, fights
  and rewards. Your best score is kept in the browser.

## Content

- 26 cards (attacks, skills, powers), each with an upgraded form
- 10 enemies including 2 elites and a boss with an enrage phase
- 9 relics; status effects Block, Burn, Weak, Vulnerable and Strength
- Deterministic seeded runs, run stats and score, synthesized WebAudio SFX

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network requests, no dependencies.

## Layout

- `game/index.html` — page and styles
- `game/src/data.js` — cards, enemies, relics
- `game/src/engine.js` — pure run/combat logic (no DOM; simulation-tested)
- `game/src/main.js` — rendering, input, animations, screenshot staging
- `game/src/random.js` — deterministic seeded RNG
- `game/src/audio.js` — synthesized sound effects
- `main.ts` — make.fun entry program: copies `game/` and `screenshots/`
  to the output directory and writes the judge dossier
- `screenshots/` — combat, map, reward and boss screens
  (`?shot=combat|map|reward|boss&seed=N`)

| Map | Boss |
| --- | --- |
| ![Map](screenshots/2-map.jpg) | ![Boss](screenshots/4-boss.jpg) |

MIT licensed. Built for make.fun's roguelike deckbuilder round.

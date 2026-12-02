# Dewdrop Acres — Make the best gardening game

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/aurorabelle788/best-gardening-game-20261201-2200-v1/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/aurorabelle788/best-gardening-game-20261201-2200-v1/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An entry for the [best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200) on make.fun.

## The game

**Dewdrop Acres** is a complete, original gardening game that plays offline
in a desktop browser from its own static files. Plant seeds, water the soil,
harvest when ripe, and mind the seasons.

- **Four beds, 24 plots**, with crops at every stage of growth — sprout,
  growing, nearly there, and ready to harvest.
- **Six original crops** — Dew Lettuce, Sunpetal, Ember Carrot, Moonberry,
  Star Melon and Frost Turnip — each on its own schedule and price.
- **Water and soil carry between days**: a crop only grows overnight if its
  soil was wet when the day ended. Rain waters every bed for free; sun
  dries the soil fast.
- **A real seasonal choice**: each season favours a crop, which then grows a
  day sooner and sells for 50% more. Plant with the season, or pay for haste.
- **A season calendar** across the top shows all 28 days of the year, with
  today ringed in gold; a daily goal, a seed inventory, a harvest inventory
  and tomorrow's forecast sit beside the beds.
- **Tools in hand**: trowel, watering can and basket — keyboard (1/2/3,
  Q W E R T Y for seeds, Space to end the day) and mouse both work.
- **Synthesised sound** (Web Audio, no audio files) and a saved garden
  (localStorage, guarded — the game plays on without it).

## Play it

Serve `game/` with any static server and open `game/index.html`, for
example:

```sh
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080 in desktop Chrome. No network requests,
no build step, no libraries — the whole game is plain canvas JavaScript
under `game/src/`, one file per job.

## Layout

- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/index.html`, `game/style.css` — the page shell.
- `game/src/main.js` — boot and frame loop.
- `game/src/plants.js` — the crop catalogue, seasons and growth rules.
- `game/src/state.js` — coins, seeds, harvest, plots, weather, goals, days.
- `game/src/render.js` — every pixel: beds, plants, panels, calendar, tools.
- `game/src/input.js` — mouse and keyboard.
- `game/src/audio.js` — synthesised sounds.
- `game/src/scenes.js` — deterministic starting gardens (used for the
  screenshots: `?scene=cover|planting|harvest|winter`).
- `game/src/rng.js` — the seeded random the weather and scenes use.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — four real renders of the game's own code.

## License

MIT — see `LICENSE`.

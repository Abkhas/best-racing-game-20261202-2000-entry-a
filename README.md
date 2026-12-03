[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Abkhas/best-racing-game-20261202-2000-entry-a/rank.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Abkhas/best-racing-game-20261202-2000-entry-a/reward.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)

# TIDEWATER GP — Harbour Loop

A 3D chase-cam racing game for the make.fun "Make the best racing game" bounty. Three laps of a 4.6 km storm-dusk harbour circuit against eleven rivals, led by ORCA — who defends the inside, blocks on the straight, and pits on lap 3.

**The rule, in one line:** DRAFT TO BUILD THE CHAIN — BANK IT BEFORE THE GATE — DON'T TOUCH THE WALL.

## Play

Open `game/index.html` (or run `node serve.ts` and open http://localhost:8123). Pick an event, a car, a perk — wait for the lights, race 3 laps.

| Key | Action |
| --- | --- |
| ↑ / ↓ | Throttle / brake |
| ← / → | Steer (hold ← in a hard corner to drift) |
| D | Draft — sit within 25 m of the car ahead: +14 km/h, chain +0.5/s |
| B | Bank — turn the chain into credits (150 CR per point, +1 nitro at ×4.0+) |
| N | Nitro — +30 km/h for 3 s (2 to start, +1 per banked chain) |
| X | Pit — 8 s, fresh tyres |
| 1–6 | Pick a car · 4–6 pick a perk · R race again · P pause |

## The skill loop — DRAFT → CHAIN → BANK → SURGE

Drafting builds a chain (×0.0–8.0, +0.5/s drafting, +0.25/s clean drifting). Banking turns it into credits and nitro. An unbanked chain is lost on a wall scrape or a spin. The loop is printed as arithmetic on the cover: **CHAIN ×6.5 — DRAFT ORCA — [B] BANK +975 CR**.

## The circuit — HARBOUR LOOP, 4.6 km, 3 laps

| Corner | Speed |
| --- | --- |
| T1 CRANE GATE | 68 km/h — drift it or lose it |
| T2–T3 CONTAINER SNAKES | 150 km/h |
| T4 VIADUCT KINK | 210 km/h |
| T5 LIGHTHOUSE STRAIGHT | 312 km/h |

Three districts: Harbour Quay (container cranes, stacks), Old Town (night market, tram), Sea Viaduct (lighthouse point). Rain on lap 3.

## The garage — 6 cars · 12,480 CR in the bank

| Car | # | Character | Top |
| --- | --- | --- | --- |
| GALE | 11 | Top speed — fastest down the Lighthouse Straight | 312 km/h |
| REEF | 4 | Cornering — sticks to the Snakes at full throttle | 272 km/h |
| CURRENT | 27 | Slipstream — lives in the draft, hungry for ORCA | 288 km/h |
| BUOY | 9 | Heavy — wall scrapes cost half speed (8,500 CR) | 258 km/h |
| FERRY | 2 | Balanced — chain never decays off-draft (12,000 CR) | 278 km/h |
| STORM | 77 | Prototype — surge lasts 5 s, not 3 (25,000 CR) | 318 km/h |

5 garage parts (ENGINE · TURBO · AERO · TYRES · NITRO TANK), 9 contracts, 14 medals. Active contract: WIN HARBOUR LOOP +4,000 CR.

## The field — 12 cars

ORCA #8 leads (pace 0.995), hunted by MONSOON #19, JOLT #31, PETRA #34, SABLE #52, WREN #63, TERN #71, DUSK #88, FLARE #90, PIKE #17, COVE #24.

## The finish — one save state

P1 · 4:13.500 · best lap 1:23.500 · top 312 km/h · 11 overtakes · 14 drafts · chain banked ×8.0 · **winnings 17,220 CR · balance 29,700 CR** · feat CHAIN MASTER ×8 unlocked. The same state is on every screenshot: cover (lap 2/3, P3, 296 km/h, CHAIN ×6.5, ghost −0.350), cars, finish, lights-out.

## Files

| File | Job |
| --- | --- |
| `game/src/config.js` | All numbers: track, cars, rivals, economy, staged states |
| `game/src/track.js` | Circuit geometry + pace table (best-lap floor 79.51 s) |
| `game/src/world.js` | Race simulation: physics, draft/chain/bank, pits, weather |
| `game/src/render.js` | Three.js scene: harbour, cranes, lighthouse, cars, HUD labels |
| `game/src/input.js` | Keyboard + pointer input |
| `game/src/shots.js` | Staged screenshot states (one save state, four shots) |
| `game/index.html` | Screens + HUD + styles |
| `game/src/main.js` | Game loop + screen flow |
| `sim.mjs` | Headless playtest: full races + every staged number checked |

`node sim.mjs` — ALL CHECKS PASSED. `node main.ts` writes the dossier (`output/tidewater-gp.md`).

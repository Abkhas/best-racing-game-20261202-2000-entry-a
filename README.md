[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Abkhas/best-racing-game-20261202-2000-entry-a/rank.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Abkhas/best-racing-game-20261202-2000-entry-a/reward.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)

# EMBERLINE GP — Sunset Coast

A 3D chase-cam racing game for the make.fun "Make the best racing game" bounty. Three laps of a 4.2 km sunset coastal circuit against seven rivals, led by VEX — who defends the inside, blocks on the straight, and pits on lap 3.

**The rule, in one line:** DRAFT THE LEADER — THE CLOSER, THE FASTER. DRIFT THE HAIRPIN. DON'T TOUCH THE WALL.

## Play

Open `game/index.html` (or run `node serve.ts` and open http://localhost:8123). Pick a car, wait for the lights, race 3 laps.

| Key | Action |
| --- | --- |
| ↑ / ↓ | Throttle / brake |
| ← / → | Steer (hold ← + ↓ in a hard corner to drift) |
| D | Draft — sit within 25 m of the car ahead for +12 km/h |
| N | Nitro — +30 km/h for 3 s (2 to start, +1 per clean drift) |
| T | Push — hard corners wear tyres 1.2% (grip falls below 40%) |
| X | Pit — 8 s, fresh tyres |
| R | Race again · P pause |

## The circuit — SUNSET COAST, 4.2 km, 3 laps

| Corner | Speed |
| --- | --- |
| T1 THE HAIRPIN | 68 km/h — drift it or lose it |
| T2–T3 S-CURVES | 150 km/h |
| T4 THE KINK | 210 km/h |
| T5 THE LONG STRAIGHT | 242 km/h — draft VEX here, then pass |

Rain is forecast in 2 laps. Tyres wear 1.2% per hard corner; below 40% grip drops to a 0.35 floor. Wall scrape costs 10% speed. False start: +5 s.

## The cars

| Car | Top speed | Grip | Draft | Character |
| --- | --- | --- | --- | --- |
| EMBER | 268 km/h | 0.82 | +12 | Fastest on the straight. Loose in the hairpin. |
| GRIP | 238 km/h | 0.98 | +10 | Sticks to the hairpin. Tyres wear half as fast. |
| DRAFT | 248 km/h | 0.88 | +18 | Lives in the slipstream. Quickest off the line. |

## The cover race (one consistent save state)

LAP 2/3, P2/8, 187 km/h into T1, BEST LAP 1:23.410, NITRO 2, TYRES 78%, RACE TIME 2:47.310 — VEX +0.4 s ahead, JUNO −0.3 s behind.

Finish: P1, 4:12.860 (laps 1:26.240 + 1:23.410 + 1:23.210), SCORE 8,640 = P1 5,000 + best lap 1,200 + overtakes 7 × 180 + drafts 9 × 60 + clean sectors 8 × 80. TOP SPEED 268 km/h, OVERTAKES 7, DRAFTS 9.

## Verify

`node sim.mjs` — headless sim proving the physics, the lap ledger and the score ledger (all checks pass). `node --check` on every source file. Screenshots are live-canvas renders from the game itself (`shots.json`).

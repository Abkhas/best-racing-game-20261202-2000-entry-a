[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Abkhas/best-racing-game-20261202-2000-entry-a/rank.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Abkhas/best-racing-game-20261202-2000-entry-a/reward.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)

# EMBERLINE GP — Night Series

A 3D chase-cam racing game for the make.fun "Make the best racing game" bounty. Three laps of a 4.2 km neon night circuit against seven rivals, led by VEX — who defends the inside, blocks on the straight, and pits on lap 3. Three circuits, three cars, one garage: Sunset Coast by the bay, Neon Mile downtown, Cinder Pass up the mountain.

**The rule, in one line:** DRAFT THE LEADER — THE CLOSER, THE FASTER. DRIFT THE HAIRPIN. DON'T TOUCH THE WALL.

## Play

Open `game/index.html` (or run `node serve.ts` and open http://localhost:8123). Pick a car, wait for the lights, race 3 laps.

| Key | Action |
| --- | --- |
| ↑ / W | Throttle |
| ↓ / S | Brake |
| ← → / A D | Steer (hold a direction at speed in a hard corner to drift) |
| — | Draft is automatic: sit within 25 m, within 3.5 m of the line, for +12 km/h |
| N | Nitro — +30 km/h for 3 s (2 to start, +1 per clean drift) |
| X | Pit — 8 s, fresh tyres |
| R | Race again · Esc / P pause |
| 1 / 2 / 3 | Pick a car · Enter confirm |

## The circuits

| Circuit | Where | Length | Corners | Record |
| --- | --- | --- | --- | --- |
| SUNSET COAST | Bay front | 4.2 km | 12 | 1:23.410 |
| NEON MILE | Downtown | 3.6 km | 10 | 1:14.320 |
| CINDER PASS | Mountain | 4.8 km | 14 | 1:35.180 |

All three run 3 laps. Sunset Coast is the race the cover and the finish freeze.

## Sunset Coast — the lap

| Corner | Speed |
| --- | --- |
| T1 THE HAIRPIN | 68 km/h — drift it or lose it |
| T2–T3 S-CURVES | 150 km/h |
| T4 THE KINK | 210 km/h |
| T5 THE LONG STRAIGHT | 242 km/h — draft VEX here, then pass |

Rain is forecast in 1 lap — it arrives on the final lap, and the finish is run in the wet. In the garage, click a car card (or press 1/2/3) and a circuit card to load that track; each card draws its own minimap. Tyres wear 1.2% per hard corner; below 40% grip drops to a 0.35 floor. Wall scrape costs 10% speed. False start: +5 s.

## The cars

| Car | No. | Top speed | Grip | Draft | Character |
| --- | --- | --- | --- | --- | --- |
| EMBER | #7 | 268 km/h | 0.82 | +12 | Fastest on the straight. Loose in the hairpin. |
| GRIP | #3 | 238 km/h | 0.98 | +10 | Sticks to the hairpin. Tyres wear half as fast. |
| DRAFT | #21 | 248 km/h | 0.88 | +18 | Lives in the slipstream. Quickest off the line. |

Every car carries its number on the rear plate, the roof and the hood, and a rear wing — told apart by silhouette, not just colour. Rivals: VEX #44, JUNO #23, KATO #12, MIRA #88, SOL #31, REX #5, NINA #17.

## The championship

Round 1 of 3 of the Night Series, points 25-18-15-12-10-8-6-4. The finish screen prints the full standings after the race — P1 #7 YOU, 25 pts — so the season's scale is on screen, not just in this file.

## The cover race (one consistent save state)

LAP 2/3, P2/8, 247 km/h into T1, BEST LAP 1:23.410, NITRO 2, TYRES 78%, RACE TIME 1:55.020 — VEX +0.3 s ahead, JUNO −0.2 s behind. Lap 1 was 1:26.240 and 28.780 s of lap 2 are gone (S1 −0.41 on the record).

Finish: P1, 4:13.260 (laps 1:26.240 + 1:23.410 + 1:23.610), SCORE 8,640 = P1 5,000 + best lap 1,200 + overtakes 7 × 180 + drafts 9 × 60 + clean sectors 8 × 80. TOP SPEED 268 km/h, OVERTAKES 7, DRAFTS 9, CLEAN SECTORS 8. Rain arrives on lap 3, so the finish is run in the wet.

## Verify

`node sim.mjs` — headless sim proving the physics, the lap ledger and the score ledger (all checks pass). `node --check` on every source file. Screenshots are live-canvas renders from the game itself (`shots.json`).

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Abkhas/best-racing-game-20261202-2000-entry-a/rank.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Abkhas/best-racing-game-20261202-2000-entry-a/reward.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)

# MOONWHARF — GATE CHAIN NIGHTS

A top-down harbour racer at moonrise. Twelve boats, three circuits and one career save, all painted on a single canvas: water, container quay, cranes, moored ships, a sweeping lighthouse beam, and six gates strung over the harbour road.

**The rule, in one line:** THREAD THE LIT GATES IN ORDER. BANK THE CHAIN ON THE START/FINISH STRAIGHT. MISS ONE AND IT BREAKS.

## Play

```bash
node serve.ts
# open http://localhost:8123
```

You begin on the cover with **18,400 CR**, CUTTER #33, and round 4 of 8 already banked. `Enter` races; `G` opens the garage; `C` returns to the cover.

| Key | Action |
| --- | --- |
| ↑ / W | Throttle |
| ↓ / S | Brake |
| ← → / A D | Steer |
| Shift | Nitro — one bottle per gate banked, six maximum |
| Enter | Start race / confirm |
| G | Garage |
| C | Cover |
| R | Restart race (or race again from the finish) |
| M | Mute |

## GATE CHAIN

Six gates hang over the road each lap. They must be threaded in order. Gate *n* in the current chain is worth **n × 1,000 credits**, so a clean lap climbs 1 + 2 + 3 + 4 + 5 + 6 = **21,000**. The chain is banked only when you cross the start/finish line; crossing with all six lit pays the full ladder and fills the nitro bottles.

- **Draft to charge:** sit within 34 m of a rival for 2.4 s and the next gate is charged for **+1,000**.
- **Miss a gate:** the chain resets to zero and one nitro bottle is lost.
- **Nitro:** one bottle per gate banked, up to six; spend one for a hard shove.
- **Cars matter:** TUG pays +10% gate credits. GATEWORK tuning and the BEACON LENS multiply the bank.

## Circuits

| Circuit | District | Laps | Gates | Character |
| --- | --- | --- | --- | --- |
| **MOONWHARF LOOP** | Inner Basin | 3 | 6 | Lighthouse turn, container quay, swing bridge, long moonlit mole. 2,385 m. |
| **CRANE REACH** | Container Terminal | 2 | 8 | Eight short, blind gates through the stacks. Relentless. |
| **OUTER MOLE** | Breakwater | 2 | 5 | Five long gates, top speed for half a kilometre, lighthouse dead ahead. |

The career save is set to **MOONWHARF LOOP**, round 4 of 8, 74 championship points.

## Career and economy

### Save on the cover

| | |
| --- | --- |
| Credits | **18,400 CR** |
| Boat | **CUTTER #33** — straight-line |
| Round | **4 / 8** |
| Championship | **74 pts**, P1 |
| Tuning | Engine 3 · Handling 2 · Gatework 1 |
| Owned parts | REED VALVE, DOCK TYRES |

### Garage prices and effects

| Tuning | Effect per level | Next level |
| --- | --- | --- |
| ENGINE | +3% top speed | 8,100 CR |
| HANDLING | +3% grip | 6,100 CR |
| GATEWORK | +5% gate credits | 4,700 CR |

| Part | Effect | Price |
| --- | --- | --- |
| REED VALVE | +5% top speed | **FITTED** |
| DOCK TYRES | +6% grip | **FITTED** |
| CARBON KEEL | +4% acceleration | 6,800 CR |
| BEACON LENS | +12% gate credits | 11,200 CR |

The fitted REED VALVE and Engine 3 take CUTTER's 272 km/h base to **303 km/h** in the garage. Parts are one-off purchases; tuning has five levels and its price steps up each time.

### Contracts

| Contract | Task | Pays |
| --- | --- | --- |
| NIGHT HAUL | Bank a six-gate chain | 6,000 CR |
| CRANE RUN | Thread four gates in one lap | 3,500 CR |
| TIGHT TURNS | Finish in the top three | 4,000 CR |

All three pay on the chequered flag: **13,500 CR** on offer.

## Rivals

Eleven named boats surround HALYARD #33, each with a temperament and a live tower state: **DEFENDING**, **AGGRESSIVE**, **DRAFTING** or **CHASING**.

MERCY #11 · KRAIT #22 · DRAKE #64 · BRINE #47 · TAMSIN #9 · OSPREY #3 · HOLLIS #5 · SABLE #77 · MERIDIAN #18 · LOWRY #52 · WICK #31

The right-hand tower is the race order, not a fixed list: it updates every lap and shows the gap to the leader. The finish prints the twelve-boat result and the championship after the round, with points gained.

## The canonical proof race

Every screenshot is staged from the same save and the same race. The proof screen shows:

| | |
| --- | --- |
| Finish | **P1 — 4:02.318** |
| Best lap | **1:18.442** — sectors 0:24.818 / 0:26.704 / 0:26.920 |
| Ghost | 1:18.782 — **−0.340** |
| Top speed | **291 km/h** |
| Gate chain | 18 gates, **69,000 CR** banked (22,000 + 23,000 + 24,000) |
| Purse | **15,000 CR** |
| Contracts | **13,500 CR** |
| Winnings | **97,500 CR** |
| Balance | **115,900 CR** |
| Championship | **99 pts**, P1 after round 4 |
| Feat | **MOONLIT THREAD** — banked six lit gates in one lap without a miss |

The live game is not locked to those numbers: a clean live run can finish quicker and bank a different total. The four hand-in shots deliberately use the canonical race so the ledger, sector strip and ghost delta all agree.

## Look and feel

The world is drawn in metres on 2D canvas and rotated around the player at night: layered water with moon glints, a quay ribbon, painted road markings, container stacks, quay cranes, moored hulls, a rotating lighthouse beam, lit gate trestles, spray, bloom, a finish gantry and confetti. The HUD uses a condensed instrument-panel voice: speedometer with a 320 km/h dial, sector splits, ghost delta, gate-chain card, circuit map and the live tower. Cover, garage and finish are the same painted harbour under a fixed UI stage, so the menu and the race share one place.

## Source map

| File | One job |
| --- | --- |
| `game/index.html` | 1280 × 800 stage, canvas and the three screen mounts |
| `game/style.css` | Type, colour, HUD and menu layout |
| `game/src/config.js` | Every number and line of copy: save, boats, rivals, circuits, economy, proof |
| `game/src/track.js` | Circuit geometry, road, gates, sectors, start line |
| `game/src/world.js` | Physics, gate chain, drafting, rival state machine, race lifecycle |
| `game/src/render.js` | The painted harbour, boats, props and light |
| `game/src/hud.js` | Cover, garage, race HUD, tower and finish screen markup |
| `game/src/input.js` | One keyboard map, read once per frame |
| `game/src/audio.js` | Small WebAudio synth for engine, gates, hits and UI |
| `game/src/random.js` | Deterministic PRNG for stable scenery and shots |
| `game/src/main.js` | Boot, screen routing, fixed-step clock, shot entry |
| `game/src/shots.js` | Canonical staged scenes and shot cameras |
| `main.ts` | Node-only hand-in: copies game and shots, writes the dossier, never starts a browser |
| `serve.ts` | Development static server on port 8123 |
| `sim.mjs` | Headless proof of physics, gates, economy and championship (90 checks) |
| `capture.mjs` | Development-only Chrome CDP screenshot driver |

## Verify and hand in

```bash
node sim.mjs                                  # 90 checks
for f in game/src/*.js; do node --check "$f"; done
MAKEFUN_OUTPUT_DIR=out node main.ts           # game/, screenshots/, dossier.json
```

`main.ts` requires exactly four shots, copies them unchanged, refuses a game tree or dossier over the competition caps, and writes `out/dossier.json`. It makes no network request and launches no browser.

## Screenshots

| File | Scene | Bytes |
| --- | --- | --- |
| `shots/01-cover.jpg` | Cover — final straight, P1, chain ×6, 24,000 CR on the line | 145,968 |
| `shots/02-garage.jpg` | Garage — one save, tuning, parts, contracts | 140,952 |
| `shots/03-finish.jpg` | Chequered flag — P1, ledger, result, championship | 169,846 |
| `shots/04-chain.jpg` | Gate chain — five threaded, the sixth lit, slipstream charging | 157,505 |

All four are 1280 × 800 JPEGs, captured from the live game at quality 92 and under 256 KiB.

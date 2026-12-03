# PLAYTEST — EMBERLINE GP (headless Chrome, Playwright chromium, swiftshader)

Tool: `/tmp/cdp-race.mjs play` — real key events dispatched through CDP into the
live game at `http://127.0.0.1:8123/?low=1` (`?low=1` disables shadows and halves
the pixel ratio: swiftshader is the bottleneck, and the frame loop clamps dt to
1/30 s, so full quality runs ~0.2 fps there and a 60 s session simulates under
a second of race. On real hardware the game runs at full speed; `?low=1` is a
genuine quality setting, not a test-only path).

## Run 1 — 40 s (03:54 WIB)

Held ↑ through the countdown, steered, pressed N. **Failed to start the race:**
the two Enters were sent 500 ms apart and collapsed into a single frame under
swiftshader, so only one screen change registered (title → cars). The game was
still on the car-select screen at the end.

**Changed:** the driver now sends one Enter, polls `window.__game.state.screen`
until it actually changes, then sends the next. (Driver fix, not a game fix.)

## Run 2 — 60 s (04:00 WIB)

Enter → cars → countdown → race. Held ↑ from the start.
Result: LAP 1/3, 122 km/h, P8, NITRO 1, RACE TIME 3.0 s, prog −1 m.
**The false-start rule fired as designed** ("FALSE START — +5s PENALTY"): I held
throttle through the lights. Throttle accelerates (0 → 122 km/h), nitro fired
(2 → 1). Only 3.0 s of game time in 60 s of wall time — swiftshader still the
bottleneck even in low mode.

**Changed:** the driver now waits for the screen to be `race` (lights finished)
before starting the key schedule, so the playtest drives clean laps.

## Run 3 — 150 s (04:05–04:09 WIB)

Clean start, ↑ held, steered left/right in 10 s blocks, N at 70 s.
Result: LAP 1/3, **239 km/h**, P8, TYRES 99%, NITRO 1, RACE TIME 9.9 s,
prog **365 m**, d −4.9. **Wall scrape fired as designed** ("WALL SCRAPE — TOO
MUCH SPEED INTO THE HAIRPIN") when I steered hard left into T1: the car
crossed to d −4.9 and the message + speed penalty landed. Nitro fired again
(2 → 1). The chase cam, HUD (LAP / P8 / NINA +0.8 s / speed / nitro / tyres),
minimap and decision bar all updated live; the player car (#7, orange) is
visible ahead of the lagged camera.

## What felt wrong

- **Swiftshader is unusable for real playtesting at full quality** (~0.2 fps;
  ~1.5 fps in low mode). The dt clamp (1/30 s) is correct for real hardware
  but makes headless sessions run at 1/20 speed. The sim (`node sim.mjs`) is
  the real physics proof; the browser runs prove the wiring (keys → input →
  stepRace → HUD/render) and the rules firing.
- **Steering by blind key blocks is a poor driver.** I hit the wall in T1
  because the 10 s left-hold was far too long for the hairpin. A human
  watching the screen would lift and turn in. Not a game bug.
- The bottom decision bar overlaps the NITRO/TYRES cluster at 800×500. At the
  shipped 1280×800 it does not (see the cover shot). Not changed.

## Not yet playtested in the browser

A full 3-lap race to the finish screen (needs ~4 minutes of game time; at
1.5 fps that is ~80 minutes of wall time). The finish path is covered by the
staged finish shot and by `sim.mjs`, which runs the full race to the ledger.

---

# DEEPEN ROUND — r1 rank 50/4,221, 73.3627% (03 Dec ~09:30–10:00 WIB)

Neighbour scan (`dev/racing-r1-neighbours-20261203.md` in the dev-scratch dir):
the 5 entries above us (ranks 45–49) all have identifiable cars, a speedo
dial at 234–300 km/h, and a scale ledger on the finish screen. Deepen
implements those three levers in this same entry.

**Chrome launch (new finding):** `/opt/meta-chromium/chrome` refuses to start
in this VM — `ERROR: chrome/app/chrome_main_delegate.cc:1283 — Hatch WebGL
domain policy is required for browser startup`. The working browser is the
Playwright headless shell already on disk:
`~/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell`
(HeadlessChrome/131). Launch with `--remote-debugging-port=9222 --no-sandbox
--disable-gpu`, then shoot with `~/workspace/makefun-tools/shot-cdp.mjs`
(plain Node + CDP, 2.5 s wait after load). Server: `node serve.ts --port 8123`.

## What changed

- **Car identity:** every car gets a rear wing (body-coloured plane on two
  uprights), a red emissive tail-light bar + round tail lights, a rear number
  plate, a roof number decal and a hood number decal, centre stripes, and
  body emissive 0.16 so rivals read at distance. Numbers: EMBER #7, GRIP #3,
  DRAFT #21; rivals VEX #44, JUNO #23, KATO #12, MIRA #88, SOL #31, REX #5,
  NINA #17. The old dark spoiler slabs were removed (the wing replaces them).
  The floating 3D number chip and the 3D `driftLabel` were removed — the chip
  duplicated the plate, the label duplicated the HUD "DRIFT! +120" headline.
- **Speedo dial:** the plain `#hud-speed` number is a `<canvas id="hud-dial">`
  (230×175) drawing a real dial — 0–300 km/h, red zone 260–300, needle +
  digital readout. Staged race 247 km/h; lights-out 0.
- **Scale ledger:** the finish screen is now two panels — the score ledger
  (8640) beside a championship table (places + named rivals + numbers +
  points, 25/18/15/12/10/8/6/4). `championshipStandings()` in world.js
  orders the field by progress; the staged finish uses `placeFinishField()`
  (rivals behind by finish gaps in seconds) so the table reads P1 · #7 YOU.
  The finish screen also gained a checkered top band and 3D + HTML confetti.
- **Rain:** forecast "RAIN IN 1 LAP" now actually arrives — lap 3 sets
  `state.raining`: 150 seeded diagonal streaks + splash rings on a 2D
  overlay, wet road (roughness 0.35), spray off the rear wheels. Physics
  untouched (visual only). The finish shot is staged raining.
- **Cover fixes:** the decision bar moved to the bottom-left (the v1 note
  above was wrong — at 1280×800 the centred bar DID collide with the
  TYRES bar: "fresh tyr…" ran into "TYRES 78%"). Road brightened
  (#5d5a68, sheen 0.10). Save state restaged: 247 km/h, VEX +0.3 s,
  JUNO −0.2 s, rain in 1 lap.

## Eye-check cycles (7)

1. Cover: dial reads, plate + wing on the car, no duplicate DRIFT. Found:
   decision bar collides with TYRES bar; gold wing reads as a floating
   plank; roof number too small.
2. Cover + cars + finish + lightsout: bar fixed, wing body-coloured. Found:
   **standings bug — finish table read VEX P1 / YOU P2** (placeField put
   VEX ahead even in the finish staging); lightsout named two rivals
   (3D label VEX vs HUD chip NINA); cars shot too small/far.
3. Finish fixed (P1 · #7 YOU, 25 PTS). Cars camera closer — but the cars
   slid up behind the cards; a 3D confetti sprite landed on the "BEST LAP"
   meta text.
4. Cars still clipped + confetti still touched the meta line. Found the
   cause: track samples are ~11 m apart on the long straight (per-segment
   sampling), so 6 m-apart spots snap onto one sample and overlap.
5. Spots back to 188/200/212 (distinct samples), camera 17 m: all three
   cars visible, EMBER's nose clips the left edge.
6. Camera 19 m: all three cars fully in frame, plates read (DRAFT "21").
7. Live smoke test (below) + final re-shoot of all four shots.

## Live smoke test — 03 Dec ~10:00 WIB

`/tmp/live-check.mjs` (CDP): booted the game with no `?shot=` — title
screen, **zero console errors**. Forced lap 3 live: rain streaks + splash
rings + wet road all render; roof "7" and rear plate "7" read clearly from
the title camera; a rival ahead shows plate "17". Note: the evaluate set
`state.screen` directly without `setScreen()`, so the title overlay stayed
up in that forced frame — a test artifact, not a game bug (the live
Enter → setScreen path is untouched).

## Verification (this round)

- `node --check` on all `game/src/*.js` + `node sim.mjs` — ALL CHECKS PASSED
  (ledger sums 8,640; lap times sum 4:12.860; best lap above the
  perfect-line floor).
- Run-gate, local: `MAKEFUN_OUTPUT_DIR=/tmp/rungate-out2 node main.ts`
  as user **nobody** — exit 0, dossier.json 650,967 B, 4 images listed,
  dossier.json mode 0644. (Copied game files are 660, as in the v1
  submitted state; the packager re-runs the full run-gate before submit.)
- Screenshots: `screenshots/01-cover.jpg` (102,215 B), `02-cars.jpg`
  (96,004 B), `03-finish.jpg` (110,891 B), `04-lightsout.jpg` (91,095 B) —
  all 1280×800, all under the 256 KiB cap.
- Not done here (parent): bundle, kit-check, duel-gate, submit. Target r3
  21:00 WIB; r2 15:00 rides on the live v1 entry.

---

# NIGHT SERIES ROUND — look-first challenger (03 Dec ~11:00–14:20 WIB)

The neighbours above us (ranks 45–49 in r1) win on **race feel / speed**,
**car & track identity**, **scale proof on screen** and plain craft. Deepen
covered identity and proof with dials and ledgers, but the entry still looked
like the same bright afternoon demo. This round is a look pass that keeps every
one of those levers legible at 1280×800.

**Look chosen: night neon city.** Sunset is the default racer look; a night
city gives us a stronger silhouette (lit skyline, glowing kerbs and walls),
free contrast for the HUD (cyan/magenta on near-black violet), and a natural
excuse for underglow, neon signage and rain. Everything that had to read —
car numbers and plates, the 0–300 dial, the ledger, the finish — was re-checked
against the darker frame rather than assumed.

## What changed

- **World (`world.js`, `scene.js`, `textures.js`):** near-black violet asphalt
  (`#141020` family) with a wet sheen, cyan kerbs, magenta catch fencing,
  emissive wall strips, procedurally lit skyline blocks either side, neon sign
  gantries over the road, and a low violet fog that hides the horizon cut.
  Cars get underglow pools and brighter brake/rain light emissives.
- **Car mesh (`carMesh.js`):** spoiler rebuilt as a body-coloured wing with a
  separate `wingEdge` accent so it reads as a wing and not a floating plank on
  a dark road; number plates and roof decals are now unlit/emissive so they
  survive the night grading.
- **HUD (`hud.js`):** dial redrawn with a cyan track, magenta redline and a
  brighter needle; speed text supports three digits at 1280×800; the ghost
  delta only draws when there is a real sector time to diff; split rows show
  S1/S2/S3 with signed deltas; minimap draws the selected circuit.
- **Circuits (`track.js`, `config.js`):** Sunset Coast geometry untouched
  (840 samples, 4200 m, sectors 0.35/0.72). Neon Mile (3.6 km, 10 corners,
  PB 1:14.320) and Cinder Pass (4.8 km, 14 corners, PB 1:35.180) are additive
  circuits via `useCircuit(id)`; `minimapFor(id)` gives the garage cards their
  own maps. Garage now shows 3 car cards (EMBER #7, GRIP #3, DRAFT #21) and 3
  circuit cards.
- **Screens:** `setScreen()` writes `body.dataset.screen`, so the title,
  garage, race and finish layouts can hide each other's furniture instead of
  stacking (the old bug: finish proof panels sat on the speedo and the bottom
  ticker).
- **Numbers (`config.js`):** cover staged at lap 2, 1:55.020, 247 km/h,
  DRIFT! +120, ghost −0.41; finish 4:13.260 with laps 86.240 / 83.410 /
  83.610 (lap 2 best), splits 29.270 / 31.070 / 23.270, top 268 km/h, ledger
  sums 8,640, `SCALE` ledger = 3 circuits / 3 cars / 7 rivals / 12 corners /
  8 drivers / 268 km/h.

## Eye-check cycles (7)

Each cycle is a real capture at 1280×800 — a throwaway CDP script driving
headless Chrome against `?shot=…` staging (not Chrome `--screenshot`, which
fired before the scene was drawn) — viewed before the next change.

1. First night capture: silhouette good, but the asphalt was so dark the road
   edges vanished and the cyan kerbs read as floating dashes. Raised road
   value, thickened kerb geometry, added the fog floor.
2. Cover: dial legible, but the ghost row showed **−82.30 s** — the grid-start
   progress wrapped through `sOf(prog)` and faked a huge gain. Gated the delta
   on `state.sectorMs[0] != null`; the staged cover now shows −0.41.
3. Garage: three cars were placed 6 m apart on one 11 m track sample, so they
   merged into one blob behind the cards. Spots moved to distinct samples,
   camera to 17 m; EMBER's nose still clipped the left edge.
4. Garage again at 19 m: all three cars and all three plates (7 / 3 / 21)
   read, and the three minimaps are visibly different shapes.
5. Finish: proof panels overlapped the dial and the ticker, and a confetti
   sprite landed on the BEST LAP line. Hid the ticker on finish, dropped the
   speedo to `bottom: 60px`, restaged the winning car into the open
   lower-right corner clear of both panels and the PRESS R hint.
6. Lights-out: the camera sat behind a wall of rivals. Moved it to show P8
   with the field strung out ahead, 0 km/h on the dial, LIGHTS OUT! banner
   clear of the car numbers.
7. Live circuit switch: selecting Neon Mile kept the **Sunset road geometry**
   — the minimap, PB and splits changed but the 3D world did not.
   `pickCircuit` now calls `rebuildWorld()` (which also rebuilds the cars),
   and `useCircuit` mutates `TRACK.pbMs` / `TRACK.sectorBestMs` so the HUD's
   record split is the selected circuit's. Verified live on Neon Mile
   (PB 1:14.320, REC 26.480 / 27.150 / 20.690) and Cinder Pass (1:35.180,
   31.840 / 37.260 / 26.080), each with its own geometry.

## Supersedes the r1 numbers

The Deepen round above is historical. It reported **4:12.860** and the old
screenshot bytes (102,215 / 96,004 / 110,891 / 91,095 B). The shipped night
build stages **4:13.260** (ledger still 8,640) and re-shoots all four frames.

## Verification (this round)

- `node sim.mjs` — **SIM: ALL CHECKS PASSED** (finish time 4:13.260, ledger
  8,640, best lap = lap 2, live ledger also sums exactly).
- Run-gate: `MAKEFUN_OUTPUT_DIR=/tmp/emberline-out node main.ts` — exit 0,
  dossier.json 1,046,821 B, 4 images copied.
- Screenshots (all 1280×800, all ≤256 KiB):
  `01-cover.jpg` 183,258 B · `02-cars.jpg` 178,444 B · `03-finish.jpg`
  123,139 B · `04-lightsout.jpg` 189,581 B.
- `game/` is 15 files / 809,557 B; `game/index.html` 19,236 B (caps: 993
  entries, 48 MiB, 1 MiB per text file — well inside).
- Not done (by instruction): push, bundle, submit.

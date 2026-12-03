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

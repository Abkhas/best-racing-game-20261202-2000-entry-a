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

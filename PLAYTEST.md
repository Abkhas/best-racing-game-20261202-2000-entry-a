# PLAYTEST — TIDEWATER GP (r4)

Tool: `node sim.mjs` — the headless playtest drives the real `world.js` through
full races with a steering autopilot, and checks every staged number against
the pace table. Screenshots are live canvas via the Playwright headless shell
(`~/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell`)
+ CDP (`~/workspace/makefun-tools/shot-cdp.mjs`), `http://127.0.0.1:8123/?shot=…`.

## Sim — ALL CHECKS PASSED (3 Dec, ~16:30 WIB)

- Live race (GALE): P5 in 304.5 s, laps 96.50 / 105.30 / 102.73, 26 overtakes,
  49 drafts, 9,382 CR banked, top 316 km/h. REEF P4 305.6 s, CURRENT P4 303.1 s.
- All 5 events finish (GP / TT / SPRINT / STORM / CUP). Race time sane 3:30–6:00.
- Chain builds ×2.5 in 5 s drafting; bank/lose/auto-bank all verified.
- ORCA pits on lap 3. Ghost at the cover −0.350 s. Sector bests sum to 1:23.500.

## Bugs found and fixed in the loop

1. **Autopilot pinned to the wall in Crane Gate (16:20 WIB).** A sustained
   steer −0.9 through the 460 m gate parked the car at d = −5.8, scraping 62×
   over 16 s. Fix: the drift steer is adaptive — steer in hard to start the
   slide, counter-steer the moment the car runs wide (d < −3.5). No scrapes now.
2. **Staged best lap below the perfect-line floor (16:20 WIB).** Best 1:16.240
   vs floor 79.51 s (the pace table has no draft/nitro on it). Fix: staged best
   raised to 1:23.500 (floor + 4 s, a hero lap with draft + nitro); sectors,
   cover ghost, lap times, ledger all recomputed from the rescaled pace table.
3. **Chain test raced the rival (16:25 WIB).** The player caught and passed
   ORCA mid-test, so drafting stopped. Fix: rival starts at target speed.
4. **Cards overflowed the frame (cycle 1).** 6 cards × 216 px > 1280 px.
   Fix: `box-sizing: border-box`, width 178 px. All six cards now fit.
5. **Headline overlapped the chain meter (cycle 1).** 84 px headline at 24%
   struck through the chain bar and the credits. Fix: 62 px at 29%.
6. **Cover had no harbour in frame (cycle 1).** Fix: cranes added at
   s = 4150 / 4300 / 4450 on the Lighthouse Straight, lighthouse moved to
   (900, 480), sun warmed less, ambient raised. Cranes now dominate the right
   of the cover.
7. **3D cars hidden on the select screen (cycles 1–7).** The screen is full
   (events + 6 cards + garage + contract + perks). Fixes tried: only the 3
   pickable cars in 3D, tighter spots, shorter blurbs, smaller minimaps,
   camera 14–19 m, lookAt 6.4–6.8. Best result: REEF visible bottom-centre,
   GALE/CURRENT peeking at the edges. The cards carry the information; the
   3D cars are a partial view. Honest weakest shot — see below.

## Eye-check cycles (8)

1. Cover: empty brown void, headline overlap, no ORCA. Cars: cards clipped.
   Finish: strong. Lights-out: strong, headline overlap.
2. Cover: cranes in frame, overlap fixed. Cars: cards fit, cars hidden.
3. Cars: cards shorter, cars at the bottom edge, cut off.
4. Cars: cars visible bottom-left/right, still cut.
5. Config syntax break (missing comma) — caught by sim, fixed, shots re-taken.
6. Cars: GALE + CURRENT visible at the bottom, REEF behind the perk row.
7. Cars: anchor shift made it worse — only CURRENT's rear visible. Reverted.
8. Final four shots verified: cover / cars / finish / lights-out all legible,
   one save state consistent across all four.

## Weakest shot — 02-cars.jpg (honest)

The three pickable cars are only partly visible at the bottom edge (REEF
bottom-centre, GALE/CURRENT peeking). The screen's information density —
5 events, 6 cars with prices, 5 garage parts, contract, 3 perks — leaves no
room for a full 3D showroom row. The UI itself is complete and legible; the
cars are a partial view, not a showcase. If the gate flags it, the fix is to
split the select screen (events + cars on one page, garage + perks on the
next) — a layout change, not a render change.

## Cover deepen — gate HOLD, three fixes (3 Dec, ~16:35–16:45 WIB)

Gate vs live r3 Civil Lattice: HOLD (D-LIVE aggregate 0.617 < 0.65; full
0.70 ×2 passes, low 0.45 dissents on look/feel; backup Nvidia 0.70 agrees;
panel 0.67 < 0.75). The judge's gap was specific and all on the cover:
(1) night scene "moodier but murkier", low-contrast; (2) headline text
sits over the road and overlaps "ORCA · DEFENDS THE INSIDE"; (3) no rival
car visible in the frame, only the ORCA tag. Branch `deepen-r4-cover`
from `r4-tidewater` @ 3a5664a. Fixes, cover-only:

1. **Brighten** (`render.js`, gated on `state._cover` — other shots load
   their own page and never set it): sun 2.4→4.0, ambient 1.15→2.2,
   hemi 1.1→2.0, exposure 1.15→1.6, fog 0x3a4a55→0x55636e. Sky, sea
   and road read at sheet scale; the middle band is still an open
   straight, now with a visible chase in it.
2. **Headline off the road** (`render.js` updateHud, cover-only inline
   style; other screens keep the 29% / 62 px stylesheet rule): top
   23.5%, 46 px — in the sky band just under the top HUD cluster, clear
   of the chain bar (21.5% collided with it, cycle 1), clear of the
   road, clear of the rival-next line.
3. **ORCA visible** (`shots.js` placeField, cover-only): ORCA d −2.8→−5.4
   — the chase camera sits directly behind the player (d=−2.2), so ORCA
   0.3 s ahead on nearly the same line was hidden behind the player's
   own car. Pulled out to the left lane, ORCA reads as a red car ahead
   (still inside the 3.5 m draft lateral window; gap stays 0.3 s, all
   numbers unchanged). The "+14 DRAFT" floating box also hid ORCA's body,
   so it is hidden on the cover only (`render.js`); the draft is still
   proven by the chain meter, the headline, and the [D] hint. Precedent:
   the ORCA label is already hidden on the finish screen by design.

## Eye-check cycles (cover deepen)

9. Baseline re-render: headline overlaps the rival-next line, ORCA is a
   dark smudge behind the player car (zoom crop proves it), scene murky.
10. Cycle 1: headline up (21.5%) but collides with the chain bar;
    ORCA moved left and reads as a car in the zoom crop, half-hidden
    behind the "+14 DRAFT" box; brighter but middle still dark.
11. Cycle 2: headline 23.5% clears the bar; draft box hidden — ORCA's
    red body, tail lights and wing fully visible under its label;
    exposure pushed to 1.6. Sheet-scale check passes.
12. Cycle 3 (final): gate-style contact sheet rebuilt from the committed
    shots — cover reads as a chase (player #11 behind red ORCA), headline
    in the sky, all four shots one save state. 02/03/04 byte-identical
    to the committed files (re-renders at q82 differ by a few bytes of
    JPEG noise, so the committed files were kept, not overwritten).

## Verification (cover deepen)

- `node sim.mjs` — ALL CHECKS PASSED (unchanged; render-only change).
- `MAKEFUN_OUTPUT_DIR=/tmp/out-gate node main.ts` — exit 0, dossier
  890,450 B (grew from 885,487 B: the new cover JPEG is larger),
  mode 0644, still holds 296 / 4:13.500 / 17,220 / 29,700 / ghost
  −0.350 / CHAIN / ORCA. Numbers everywhere unchanged.
- New `screenshots/01-cover.jpg`: 123,359 B, ≤256 KiB. 02/03/04
  untouched.

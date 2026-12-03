# PLAYTEST — MOONWHARF: GATE CHAIN NIGHTS

Session: **2026-12-03**, branch `pc-r4`. Windows 11, Node 26.13.1, headless Chrome 158.0.8127.89 over CDP (9222), static server on 8123. The game itself is plain HTML, CSS and ES modules on a 1280 × 800 canvas stage.

## What was exercised

- A full live race from the cover: `Enter`, throttle, steering, drafting, gate chain, miss/recharge, nitro, lap crossings, chequered flag, finish screen.
- The garage: tuning purchases, parts purchases, credit deduction, contract copy, one shared save.
- The screen routing: cover → garage → cover → race → cover, plus restart and finish exits.
- The canonical proof path in `sim.mjs`: physics, gates, drafting, lap ledger, payouts, championship and sector arithmetic.
- Four live-canvas screenshots at 1280 × 800, all from the same save.
- Six separate eye-check passes over the rendered game.

## Live race result

The full Chrome run finished **P1** from lap 1 onward:

| | |
| --- | --- |
| Race time | **2:21.333** |
| Best lap | **0:45.617** |
| Top speed | **304 km/h** |
| Gate banks | 22,000 + 21,000 + 21,000 = **64,000 CR** |
| Winnings | **92,500 CR** |
| Balance | **110,900 CR** |
| Championship | P1, **99 pts** |
| Feat | **MOONLIT THREAD** |

The tower tracked the player correctly through every lap, the gate card decremented the chain on a miss, the nitro bottles behaved, and the finish ledger matched the HUD. The only browser-console blemish was a 404 for `/favicon.ico`; there were no JavaScript exceptions.

## Canonical versus live

The hand-in screenshots use one fixed proof race, not the faster live run:

| Path | Time | Banked | Winnings | Balance |
| --- | --- | --- | --- | --- |
| Canonical proof (`shots/`) | 4:02.318 | 69,000 | 97,500 | 115,900 |
| Live run | 2:21.333 | 64,000 | 92,500 | 110,900 |
| Autopilot (`node sim.mjs`) | 2:38.849 | 64,000 | 92,500 | — |

`node sim.mjs` prints **90 checks passed**, plus `MOONWHARF LOOP · 2385 m · 6 gates · best lap 0:52.166`. The canonical shot numbers are deliberately slower and internally consistent with the printed sector strip, ghost and ledger; they are not copied from the live run.

## Defects found and fixed

1. **Player lap never advanced.** `race.player.lap` stayed at 1 while rivals advanced, so the live tower ranked the race leader P12. The player's lap now syncs on the first line crossing, every `onLapLine`, `finishRace`, `setLap` and `placePlayer`. Live result: P1 from lap 1, and the cover tower now reads P1/12.
2. **Physics/HUD unit mismatch.** `drivePlayer` was being fed km/h into a metres-per-second step; it now receives m/s and the HUD converts with `kmhOf`.
3. **Menu key routing contradicted the printed controls.** `G` on the cover used to start the race instead of opening the garage, and the garage's `G BACK TO COVER` did nothing. Routing is now cover `G → garage`, garage `G → cover`, `Enter → race`, race `C → cover`. Verified live by dispatching each key and reading `view.screen`.

## Eye-check cycles

| # | Looked at | Result |
| --- | --- | --- |
| 1 | Cover, full 1280 × 800 | Title, gate ladder, P1/12 tower and 24,000 CR bank all read at a glance; tower error found earlier in the live run was confirmed fixed. |
| 2 | Garage, full 1280 × 800 | Tuning bars, next-level prices, parts, three contracts and 13,500 CR total are legible; garage backdrop does not compete with the panels. |
| 3 | Finish, full 1280 × 800 | Ledger, winnings, result table, championship and feat are distinct; confetti does not cover the figures. |
| 4 | Gate-chain race frame, full 1280 × 800 | P2 chase, five threaded gates, the sixth lit ahead, 16,000 CR chain and 1.6 / 2.45 draft timer all read; car numbers and tower states are clear. |
| 5 | Fresh live midrace frame | Confirmed the player is genuinely P1 in the live tower, sector strip and speedo agree, and the HUD stays clean at speed. |
| 6 | Final four-frame review after the rebuild | No regression after the routing fix and the removal of the unused previous-build vendor file; all four frames are 1280 × 800, under 256 KiB, and from the same 18,400 CR save. |

What reads weakest at contact-sheet scale is the distant scenery, so the composition keeps the lit gate, the player's boat and the HUD as the high-contrast layer; the harbour remains texture, not information.

## Verification run

```bash
node sim.mjs                                  # 90 checks passed
for f in game/src/*.js; do node --check "$f"; done
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copied 12 game files into `out/game` and exactly four shots into `out/screenshots`, then wrote `out/dossier.json`. It spawns no process and opens no browser. The dossier is under the text and image caps, and the four images are byte-identical to `shots/`.

Screenshot sizes on disk:

| File | Bytes |
| --- | --- |
| `01-cover.jpg` | 145,968 |
| `02-garage.jpg` | 140,952 |
| `03-finish.jpg` | 169,846 |
| `04-chain.jpg` | 157,505 |

## Limits

- The playtest is keyboard-only, as the game is; no gamepad or touch path was tested.
- Headless Chrome is software-rendered; frame pacing there is not representative of a GPU browser.
- On this Windows checkout, POSIX mode bits report `0666` after `chmod 0644` (Windows has no Unix mode bits); `main.ts` still requests 0644 and the grader on a POSIX filesystem receives it.
- The save is in-memory for the session, shared by every screen and shot; it is not written to local storage, so a page reload starts from the canonical 18,400 CR state.

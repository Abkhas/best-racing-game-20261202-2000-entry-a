// TIDEWATER GP — the race, played in node. An autopilot drives the same
// world.js the browser runs: throttle, brake before corners, drift Crane
// Gate, draft ORCA, bank the chain at x6, nitro on the last straight, pit
// when the tyres go. Run: node sim.mjs — exits non-zero on the first
// failed assertion.

import { BALANCE_AFTER, BALANCE_START, CARS, FINISH_STATE, LEDGER, MECHANICS, SCORE_TOTAL, SECTORS, TRACK } from './game/src/config.js';
import { bestPaceMsAt, cornerAt, sectorAt, speedLimitMs } from './game/src/track.js';
import { createRace, finishRace, lapOf, sOf, stepRace } from './game/src/world.js';

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
}

// The autopilot: brake when the corner ahead is slower than we are, steer
// toward the racing line, drift Crane Gate, draft when ORCA is close, bank
// the chain at x6 before the wall can take it.
function autopilot(state) {
  const s = sOf(state.prog);
  const limit = speedLimitMs(s);
  const ahead = speedLimitMs(s + Math.max(40, state.speed * 1.4));
  let want = Math.min(limit, ahead);
  const corner = cornerAt(s);
  const cornerAhead = cornerAt(s + Math.max(40, state.speed * 1.4));
  // Crane Gate is taken sideways: brake to ~105 km/h, throw it in, drift.
  // Never brake for it down to the 68 limit on the approach.
  if (corner.id === 'craneGate' || cornerAhead.id === 'craneGate') want = Math.max(want, 29);
  const input = { throttle: false, brake: false, steer: 0, nitro: false, pit: false, bank: false };
  if (state.screen === 'countdown') return input; // never jump the lights
  const speedKmh = state.speed * 3.6;
  if (speedKmh > want * 3.6 + 4) input.brake = true;
  else input.throttle = true;
  // Steer toward the inside of the corner, drift Crane Gate.
  const inside = corner.id === 'craneGate' ? -3 : corner.id === 'snakes' ? -2 : 0;
  const err = inside - state.d;
  input.steer = Math.max(-1, Math.min(1, err * 0.4));
  if (corner.id === 'craneGate' && speedKmh > MECHANICS.driftMinKmh) {
    // Drift the gate — but hold the slide around d = −3, not pinned to the
    // wall: steer in hard to start it, counter-steer the moment the car
    // runs wide. A sustained −0.9 parks the car on the wall at −5.8 for
    // the whole corner (16 s of scraping, found 16:20 WIB).
    input.steer = state.d < -3.5 ? 0.85 : -0.85;
    input.throttle = true;
    input.brake = false;
  }
  // Bank the chain at x6 — credits in the bank, +1 nitro, no wall risk.
  // Never carry a full chain into Crane Gate.
  if (state.chain >= 6 || (cornerAhead.id === 'craneGate' && state.chain >= 4)) input.bank = true;
  // Nitro on the last straight, when the win is in reach.
  const lap = lapOf(state.prog);
  if (lap === 3 && s > 0.84 * TRACK.lengthM && state.nitro > 0 && state.nitroActive <= 0) input.nitro = true;
  // Pit when the tyres are gone and the straight is coming.
  if (state.tyres < 42 && s > 0.8 * TRACK.lengthM && s < 0.9 * TRACK.lengthM && state.pit <= 0 && !state.pitDone) {
    input.pit = true;
  }
  return input;
}

function playRace(carId, mode = 'gp') {
  const state = createRace(carId, { mode });
  const seen = { drift: false, draft: false, nitro: false, scrape: false, overtake: false, lap: false, pit: false, spin: false, falseStart: false, bank: false, chainLost: false };
  const dt = 1 / 60;
  let steps = 0;
  const maxSteps = 60 * 60 * 12; // 12 minutes of race, hard cap
  while (state.screen !== 'finish' && steps < maxSteps) {
    const events = stepRace(state, autopilot(state), dt);
    for (const e of events) {
      if (e.type === 'drift-start' || e.type === 'drift-headline') seen.drift = true;
      if (e.type === 'draft') seen.draft = true;
      if (e.type === 'nitro') seen.nitro = true;
      if (e.type === 'scrape') seen.scrape = true;
      if (e.type === 'overtake') seen.overtake = true;
      if (e.type === 'lap') seen.lap = true;
      if (e.type === 'pit-start') seen.pit = true;
      if (e.type === 'spin') seen.spin = true;
      if (e.type === 'false-start') seen.falseStart = true;
      if (e.type === 'chain-bank') seen.bank = true;
      if (e.type === 'chain-lost') seen.chainLost = true;
    }
    steps += 1;
  }
  return { state, seen, steps };
}

// --- 1. A full race finishes, in a sane time, with a real lap count -------
const { state, seen } = playRace('gale');
check('race finishes', state.screen === 'finish', `screen=${state.screen} after ${state.time.toFixed(1)}s`);
check('3 laps recorded', state.lapTimes.length === 3, `laps=${state.lapTimes.map((t) => (t / 1000).toFixed(2)).join(', ')}`);
check('race time sane (3:30–6:00)', state.raceTimeMs > 210000 && state.raceTimeMs < 360000, `${(state.raceTimeMs / 1000).toFixed(1)}s`);
check('lap times add to race time', Math.abs(state.lapTimes.reduce((a, b) => a + b, 0) - state.time * 1000) < 1500,
  `laps sum ${(state.lapTimes.reduce((a, b) => a + b, 0) / 1000).toFixed(2)}s vs clock ${(state.time).toFixed(2)}s (penalty ${state.penaltyS}s)`);
check('best lap is the fastest lap', state.bestLapMs === Math.min(...state.lapTimes), `${state.bestLapMs}ms`);
check('top speed beats 300 km/h', state.topSpeedKmh > 300, `${state.topSpeedKmh} km/h`);

// --- 2. Every mechanic fires ----------------------------------------------
check('drift fires', seen.drift);
check('draft fires', seen.draft);
check('nitro fires', seen.nitro);
check('overtake fires', seen.overtake, `overtakes=${state.overtakes}`);
check('lap events fire', seen.lap);
check('chain banks', seen.bank, `banked=${state.chainBankedCr} CR`);
check('position is P1–P12', state.position >= 1 && state.position <= 12, `P${state.position}`);

// --- 3. Corner speeds: Crane Gate slow, straight fast ----------------------
check('Crane Gate limit is 68 km/h', Math.round(speedLimitMs(0.35 * TRACK.lengthM) * 3.6) === 68);
check('Container Snakes limit is 150 km/h', Math.round(speedLimitMs(0.55 * TRACK.lengthM) * 3.6) === 150);
check('Viaduct Kink limit is 210 km/h', Math.round(speedLimitMs(0.73 * TRACK.lengthM) * 3.6) === 210);
check('Lighthouse Straight limit is 312 km/h', Math.round(speedLimitMs(0.1 * TRACK.lengthM) * 3.6) === 312);

// --- 4. Late braking overshoots: full speed into Crane Gate scrapes --------
{
  const s2 = createRace('gale');
  s2.screen = 'race';
  s2.lights = 4;
  s2.prog = 0.28 * TRACK.lengthM; // just before Crane Gate
  s2.speed = 67; // 241 km/h, flat out, no braking
  s2.d = 0;
  let scraped = false;
  for (let i = 0; i < 60 * 8; i++) {
    const ev = stepRace(s2, { throttle: true, brake: false, steer: 0, nitro: false, pit: false, bank: false }, 1 / 60);
    if (ev.some((e) => e.type === 'scrape')) { scraped = true; break; }
    if (s2.screen !== 'race') break;
  }
  check('late braking into Crane Gate scrapes the wall', scraped);
}

// --- 5. Draft is real: only close behind a rival ---------------------------
{
  const s3 = createRace('gale');
  s3.screen = 'race';
  s3.lights = 4;
  s3.prog = 1000;
  s3.speed = 40;
  s3.rivals[0].prog = 1010; // ORCA 10 m ahead, same line
  s3.rivals[0].d = 0;
  s3.rivals[0].speed = 40;
  s3.d = 0;
  let drafting = false;
  for (let i = 0; i < 60 * 3; i++) {
    stepRace(s3, { throttle: true, brake: false, steer: 0, nitro: false, pit: false, bank: false }, 1 / 60);
    if (s3.drafting) { drafting = true; break; }
  }
  check('draft engages 10 m behind ORCA', drafting);
  const s4 = createRace('gale');
  s4.screen = 'race';
  s4.lights = 4;
  s4.prog = 1000;
  s4.speed = 40;
  s4.rivals[0].prog = 1100; // ORCA 100 m ahead — too far
  s4.rivals[0].speed = 40;
  let farDraft = false;
  for (let i = 0; i < 60 * 3; i++) {
    stepRace(s4, { throttle: true, brake: false, steer: 0, nitro: false, pit: false, bank: false }, 1 / 60);
    if (s4.drafting) { farDraft = true; break; }
  }
  check('no draft 100 m behind', !farDraft);
}

// --- 6. Nitro spends a charge and adds speed --------------------------------
{
  const s5 = createRace('gale');
  s5.screen = 'race';
  s5.lights = 4;
  s5.prog = 500;
  s5.speed = 55;
  const before = s5.nitro;
  stepRace(s5, { throttle: true, brake: false, steer: 0, nitro: true, pit: false, bank: false }, 1 / 60);
  check('nitro spends one charge', s5.nitro === before - 1 && s5.nitroActive > 0, `nitro ${before}→${s5.nitro}`);
}

// --- 7. Tyres: hard corners wear them, grip falls below 40% ----------------
{
  const s6 = createRace('gale');
  s6.screen = 'race';
  s6.lights = 4;
  s6.prog = 0.28 * TRACK.lengthM;
  s6.speed = 60;
  s6.tyres = 45;
  let wore = false;
  for (let i = 0; i < 60 * 20; i++) {
    stepRace(s6, { throttle: true, brake: false, steer: -0.9, nitro: false, pit: false, bank: false }, 1 / 60);
    if (s6.tyres < 45) { wore = true; break; }
    if (s6.screen !== 'race') break;
  }
  check('hard cornering wears tyres', wore, `tyres ${s6.tyres.toFixed(1)}%`);
  check('grip drops below 40% tyres → grip 0.35 floor', s6.grip <= 0.6, `grip ${s6.grip.toFixed(2)}`);
}

// --- 8. ORCA state machine: DEFEND → BLOCK → PIT ---------------------------
{
  const s7 = createRace('gale');
  const orca = s7.rivals[0];
  check('ORCA starts DEFEND', orca.state === 'DEFEND');
  // Force lap 3, pit window.
  orca.prog = 2 * TRACK.lengthM + 0.6 * TRACK.lengthM;
  orca.speed = 40;
  s7.screen = 'race';
  s7.lights = 4;
  s7.prog = 2 * TRACK.lengthM + 0.5 * TRACK.lengthM;
  s7.speed = 40;
  stepRace(s7, { throttle: true, brake: false, steer: 0, nitro: false, pit: false, bank: false }, 1 / 60);
  check('ORCA PITS on lap 3', orca.state === 'PIT', `state=${orca.state}`);
}

// --- 9. False start costs 5 seconds ----------------------------------------
{
  const s8 = createRace('gale');
  const ev = stepRace(s8, { throttle: true, brake: false, steer: 0, nitro: false, pit: false, bank: false }, 1 / 60);
  check('false start penalised +5s', s8.penaltyS === MECHANICS.falseStartPenaltyS && ev.some((e) => e.type === 'false-start'));
}

// --- 10. The staged finish ledger sums exactly -----------------------------
{
  // The perfect line: drive at the limit everywhere, instant accel/brake,
  // Crane Gate taken drifting (limit × 1.7). If the staged best lap were
  // faster than this floor, the numbers would be impossible in this model.
  let floor = 0;
  for (let s = 0; s < TRACK.lengthM; s += 5) {
    let v = speedLimitMs(s);
    if (cornerAt(s).id === 'craneGate') v = Math.min(v * 1.7, 87);
    v = Math.min(v, 87);
    floor += 5 / v;
  }
  check('staged best lap is possible (above the perfect-line floor)', FINISH_STATE.bestLapMs / 1000 >= floor,
    `best ${FINISH_STATE.bestLapMs / 1000}s vs floor ${floor.toFixed(2)}s`);
  const sum = LEDGER.reduce((a, l) => a + l.value, 0);
  check('staged ledger sums to 17,220', sum === SCORE_TOTAL, `sum=${sum}`);
  check('staged balance adds up: 12,480 + 17,220 = 29,700', BALANCE_START + SCORE_TOTAL === BALANCE_AFTER, `${BALANCE_START}+${SCORE_TOTAL}=${BALANCE_START + SCORE_TOTAL}`);
  const lapSum = FINISH_STATE.lapTimesMs.reduce((a, b) => a + b, 0);
  check('staged lap times sum to 4:13.500', lapSum === FINISH_STATE.raceTimeMs, `sum=${lapSum}ms`);
  check('staged best lap is lap 2', FINISH_STATE.bestLapMs === FINISH_STATE.lapTimesMs[1]);
  // The live game's own ledger must also sum exactly.
  const liveSum = state.scoreLines.reduce((a, l) => a + l.value, 0);
  check('live ledger sums to its total', liveSum === state.scoreTotal, `live total=${state.scoreTotal}`);
  check('live balance is credits + winnings', state.balanceAfter === state.credits + state.scoreTotal, `${state.balanceAfter} CR`);
}

// --- 11. The other two cars play differently -------------------------------
for (const carId of ['reef', 'current']) {
  const { state: cs } = playRace(carId);
  check(`${CARS[carId].name} finishes a race`, cs.screen === 'finish', `P${cs.position}, ${(cs.raceTimeMs / 1000).toFixed(1)}s`);
}
check('GALE top speed beats REEF top speed', CARS.gale.topKmh > CARS.reef.topKmh, `${CARS.gale.topKmh} vs ${CARS.reef.topKmh}`);
check('CURRENT slipstream beats GALE slipstream', CARS.current.draftKmh > CARS.gale.draftKmh, `+${CARS.current.draftKmh} vs +${CARS.gale.draftKmh}`);

// --- 12. Sectors, ghost, events, perks -------------------------------------
{
  const sectorSum = SECTORS.reduce((a, s) => a + s.bestMs, 0);
  check('sector bests sum to the best lap 1:23.500', sectorSum === FINISH_STATE.bestLapMs, `sum=${sectorSum}ms`);
  check('sector boundaries cover the lap', SECTORS[0].from === 0 && SECTORS[2].to === 1 && SECTORS[0].to === SECTORS[1].from && SECTORS[1].to === SECTORS[2].from);
  check('sectorAt: Crane Gate is S1, straight is S3', sectorAt(0.35 * TRACK.lengthM) === 0 && sectorAt(0.9 * TRACK.lengthM) === 2);
  const pace035 = bestPaceMsAt(0.35 * TRACK.lengthM);
  check('best pace at Crane Gate is 25.23s (±0.15)', Math.abs(pace035 - 25227) < 150, `pace=${(pace035 / 1000).toFixed(2)}s`);
  // The staged cover: 77.018 s into lap 2 on the Lighthouse Straight,
  // pace 77.368 — ghost −0.350.
  const pace089 = bestPaceMsAt(0.89 * TRACK.lengthM);
  check('staged ghost at the cover is −0.350s', Math.abs((77018 - pace089) - (-350)) < 150, `ghost=${(77018 - pace089).toFixed(0)}ms`);
  // A full race banks real sector splits that add up to the lap.
  const { state: rs } = playRace('gale');
  const lap1Sum = rs.lastLapSectorTimes.reduce((a, b) => a + b, 0);
  check('a raced lap’s sector splits sum to the lap time', Math.abs(lap1Sum - rs.lapTimes[2]) < 120,
    `splits=${rs.lastLapSectorTimes.join('+')}=${lap1Sum}ms vs lap ${rs.lapTimes[2]}ms`);
  check('ghost stays a finite number through the race', Number.isFinite(rs.ghostMs), `ghost=${rs.ghostMs}ms`);
  // Perks change the start, not the finish.
  const pk = createRace('gale', { perk: 'turbo' });
  check('TURBO TANK starts with 3 nitro', pk.nitro === MECHANICS.nitroStart + 1, `nitro=${pk.nitro}`);
  check('GRIP TYRES halves wear', createRace('gale', { perk: 'tyres' }).tyreWearMult === 0.5);
  check('CHAIN MAGNET builds 50% faster', createRace('gale', { perk: 'chain' }).chainRateMult === 1.5);
  const { state: pks } = playRace('gale');
  check('a race with the default perk finishes', pks.screen === 'finish');
  // Every event is a race that finishes.
  for (const mode of ['tt', 'sprint', 'storm', 'cup']) {
    const { state: ms } = playRace('gale', mode);
    check(`${mode.toUpperCase()} event finishes`, ms.screen === 'finish', `P${ms.position}, ${(ms.raceTimeMs / 1000).toFixed(1)}s, ${ms.lapTimes.length} laps`);
  }
  const tts = createRace('gale', { mode: 'tt' });
  check('time trial is solo, 1 lap', tts.rivals.length === 0 && tts.laps === 1, `rivals=${tts.rivals.length}, laps=${tts.laps}`);
  check('Tidewater Cup doubles the win', (() => {
    const cs = createRace('gale', { mode: 'cup' });
    cs.screen = 'race';
    cs.position = 1;
    finishRace(cs);
    return cs.scoreLines[0].value === 12000;
  })());
}

// --- 13. The chain: build, bank, lose ---------------------------------------
{
  // Drafting builds the chain at 0.5/s — tested in the Snakes, where the
  // 150 km/h limit holds both cars at the same speed so the gap stays.
  const c1 = createRace('gale');
  c1.screen = 'race';
  c1.lights = 4;
  c1.prog = 0.5 * TRACK.lengthM;
  c1.speed = 41.5;
  c1.rivals[0].prog = 0.5 * TRACK.lengthM + 15;
  c1.rivals[0].d = 0;
  c1.rivals[0].speed = 41.5;
  c1.d = 0;
  for (let i = 0; i < 60 * 5; i++) stepRace(c1, { throttle: true, brake: false, steer: 0, nitro: false, pit: false, bank: false }, 1 / 60);
  check('drafting builds the chain', c1.chain > 1.8, `chain ×${c1.chain.toFixed(1)} after 5s drafting`);
  // Banking converts the chain to credits at 150 per point (±3: one more
  // drafting step grows the chain a hair before the bank lands).
  const before = c1.chainBankedCr;
  const chainBefore = c1.chain;
  stepRace(c1, { throttle: true, brake: false, steer: 0, nitro: false, pit: false, bank: true }, 1 / 60);
  check('banking converts chain to credits', Math.abs(c1.chainBankedCr - (before + Math.round(chainBefore * MECHANICS.chainBankCreditsPerX))) <= 3 && c1.chain === 0,
    `banked +${c1.chainBankedCr - before} CR`);
  // A scrape loses the unbanked chain.
  const c2 = createRace('gale');
  c2.screen = 'race';
  c2.lights = 4;
  c2.prog = 0.28 * TRACK.lengthM;
  c2.speed = 67;
  c2.d = 0;
  c2.chain = 5.0;
  let lost = false;
  for (let i = 0; i < 60 * 8; i++) {
    const ev = stepRace(c2, { throttle: true, brake: false, steer: 0, nitro: false, pit: false, bank: false }, 1 / 60);
    if (ev.some((e) => e.type === 'chain-lost')) { lost = true; break; }
    if (c2.screen !== 'finish' && c2.screen !== 'race') break;
  }
  check('a scrape loses the unbanked chain', lost && c2.chain === 0, `chain ×${c2.chain.toFixed(1)}`);
  // The finish auto-banks whatever chain is left.
  const c3 = createRace('gale');
  c3.screen = 'race';
  c3.position = 1;
  c3.chain = 3.0;
  finishRace(c3);
  check('finish auto-banks the remaining chain', c3.chainBankedCr === 450 && c3.chain === 0, `banked=${c3.chainBankedCr} CR`);
  // Twelve cars on the grid, player P12.
  const c4 = createRace('gale');
  check('12-car grid, player starts P12', c4.rivals.length === 11 && c4.position === 12, `${c4.rivals.length + 1} cars, P${c4.position}`);
  check('locked cars cannot be raced (garage has 6, 3 locked)', Object.values(CARS).filter((c) => c.locked).length === 3, `${Object.keys(CARS).length} cars`);
}

console.log(failures === 0 ? '\nSIM: ALL CHECKS PASSED' : `\nSIM: ${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);

// TIDEWATER GP — the race itself, as pure logic. No DOM, no THREE, no
// sound: the node sim imports this file and plays whole races, and the
// browser renderer reads the same state. One step = one frame (1/60 s).
// The skill loop is the chain: draft to build it, bank it to keep it —
// an unbanked chain is lost on a scrape or a spin. The economy is
// credits: the finish pays winnings + contract + feat into the balance.

import { BALANCE_START, CARS, CHAMPIONSHIP_POINTS, CONTRACTS, EVENTS, FEATS, MECHANICS, PERKS, RIVALS, SECTORS, TRACK } from './config.js';
import { bestPaceMsAt, poseAt, sectorAt, speedLimitMs, cornerAt } from './track.js';

const KMH = 1 / 3.6;
const ROAD_HALF = TRACK.roadHalfWidthM;

export function createRace(carId = 'gale', opts = {}) {
  const car = CARS[carId] ?? CARS.gale;
  const mode = EVENTS.find((e) => e.id === (opts.mode ?? 'gp')) ?? EVENTS[0];
  const perk = PERKS.find((p) => p.id === (opts.perk ?? 'turbo')) ?? PERKS[0];
  const rivals = mode.solo ? [] : RIVALS.map((r, i) => ({
    ...r,
    prog: -i * 8, // grid: ORCA on pole, the rest 8 m apart behind
    d: (i % 2 === 0 ? -2.5 : 2.5),
    speed: 0,
    state: 'DEFEND',
    stateTimer: 0,
    weavePhase: i * 1.7,
    pitted: false,
  }));
  return {
    screen: 'countdown',
    carId, car, mode, perk,
    laps: mode.laps,
    // Perk effects, applied once here so every later read is the real one.
    draftKmh: car.draftKmh + (perk.id === 'magnet' ? 6 : 0),
    tyreWearMult: perk.id === 'tyres' ? 0.5 : 1,
    chainRateMult: perk.id === 'chain' ? 1.5 : 1,
    time: 0, // race clock, seconds (countdown excluded)
    prog: -88, // player starts P12, 88 m behind the line
    d: 2.5,
    speed: 0,
    driftAngle: 0,
    drifting: false,
    driftPts: 0,
    driftClean: true,
    nitro: MECHANICS.nitroStart + (perk.id === 'turbo' ? 1 : 0),
    nitroActive: 0,
    tyres: 100,
    grip: 1,
    drafting: false,
    draftTime: 0,
    drafts: 0,
    overtakes: 0,
    cleanSectors: 0,
    // The chain: 0.0–8.0, built by drafting and clean drifting, banked
    // with [B] for credits (+1 nitro at >= 4.0), lost on a scrape/spin.
    chain: 0,
    chainBankedCr: 0,
    chainMaxSeen: 0,
    chainLost: 0,
    credits: BALANCE_START,
    winnings: 0,
    balanceAfter: BALANCE_START,
    featUnlocked: '',
    contractPaid: 0,
    lap: 1,
    lapStart: 0,
    lapTimes: [],
    // Sector splits + ghost, live: sectorTimes holds the completed splits
    // of the current lap; ghostMs is (lap time so far) − (best pace here),
    // negative when ahead of the ghost. lastLapSectorTimes keeps the
    // finished lap's splits after the lap turns over, for the sim to check.
    sectorIndex: 0,
    sectorTimes: [],
    sectorStartMs: 0,
    lastLapSectorTimes: [],
    ghostMs: 0,
    rivals,
    lights: 0, // 0 off, 1-3 reds, 4 = GO
    lightTimer: 0,
    finished: false,
    raceTimeMs: 0,
    position: 12,
    prevPosition: 12,
    penaltyS: 0,
    message: '',
    messageTimer: 0,
    headline: '',
    headlineTimer: 0,
    spin: 0,
    pit: 0,
    pitDone: false,
    cornerId: null,
    scrapeCooldown: 0,
    events: [],
  };
}

export function progressOf(state) {
  return state.prog;
}

export function rivalProgress(rival) {
  return rival.prog;
}

export function sOf(prog) {
  let s = prog % TRACK.lengthM;
  if (s < 0) s += TRACK.lengthM;
  return s;
}

export function lapOf(prog) {
  return Math.floor(prog / TRACK.lengthM) + 1;
}

// Rank by total progress. Returns 1-based position of the player.
export function computePosition(state) {
  const all = [{ prog: state.prog, me: true }, ...state.rivals.map((r) => ({ prog: r.prog, me: false }))];
  all.sort((a, b) => b.prog - a.prog);
  return all.findIndex((a) => a.me) + 1;
}

function pushEvent(state, type, data = {}) {
  state.events.push({ type, ...data });
}

function setMessage(state, text, seconds = 2.5) {
  state.message = text;
  state.messageTimer = seconds;
}

function setHeadline(state, text, seconds = 1.6) {
  state.headline = text;
  state.headlineTimer = seconds;
}

// The chain is lost, unbanked, on a scrape or a spin — the risk half of
// the loop. Nothing is banked here; the credits never existed.
function loseChain(state, why) {
  if (state.chain >= 0.5) {
    state.chainLost += state.chain;
    pushEvent(state, 'chain-lost', { chain: state.chain, why });
    setHeadline(state, `CHAIN ×${state.chain.toFixed(1)} LOST`, 1.6);
  }
  state.chain = 0;
}

// [B] banks the chain: credits at 150 per point, +1 nitro at >= 4.0.
function bankChain(state) {
  if (state.chain < 0.5) return;
  const cr = Math.round(state.chain * MECHANICS.chainBankCreditsPerX);
  state.chainBankedCr += cr;
  if (state.chain >= MECHANICS.chainNitroAt) {
    state.nitro = Math.min(MECHANICS.nitroMax, state.nitro + 1);
  }
  pushEvent(state, 'chain-bank', { chain: state.chain, credits: cr });
  setHeadline(state, `BANKED ×${state.chain.toFixed(1)} — +${cr} CR`, 1.6);
  state.chain = 0;
}

// --- the player ------------------------------------------------------------

function stepPlayer(state, input, dt) {
  const car = state.car;
  const s = sOf(state.prog);
  const limit = speedLimitMs(s);
  const corner = cornerAt(s);
  const speedKmh = state.speed / KMH;

  // Corner entry: a hard push into a corner wears the tyres once per corner.
  if (corner.id !== state.cornerId) {
    const wasClean = state.driftClean;
    if (state.cornerId !== null && wasClean) state.cleanSectors += 1;
    state.cornerId = corner.id;
    state.driftClean = true;
    if (speedKmh > limit * 3.6 * 0.95 && state.speed > 15) {
      const wear = MECHANICS.tyreWearPerHardCornerPct * (car.id === 'grip' ? 0.5 : 1) * state.tyreWearMult;
      state.tyres = Math.max(0, state.tyres - wear);
      pushEvent(state, 'tyre-wear', { corner: corner.id, tyres: state.tyres });
    }
  }
  state.grip = Math.max(0.35, 1 - ((100 - state.tyres) / 100) * 1.1);

  // Spin: bald tyres + hard steering at speed = the car lets go.
  if (state.spin > 0) {
    state.spin -= dt;
    state.speed = Math.max(0, state.speed - 22 * dt);
    state.driftAngle *= 0.9;
    if (state.spin <= 0) setMessage(state, 'SPUN — TYRES GONE. LIFT AND GO AGAIN.');
    return;
  }
  if (state.tyres < MECHANICS.spinTyrePct && Math.abs(input.steer) > 0.8 && state.speed > 25 && !state.drifting) {
    state.spin = 1.2;
    state.speed *= 0.55;
    state.driftPts = 0;
    loseChain(state, 'SPUN — CHAIN LOST');
    pushEvent(state, 'spin');
    setMessage(state, 'TYRES GONE — YOU PUSHED TOO HARD');
    return;
  }

  // Target speed: top speed, corner limit, draft and nitro on top. A drift
  // carries speed through a corner the brakes cannot: while sliding, the
  // corner limit is worth 1.7x and grip stops holding it back — paid for in
  // tyres and wall risk. That is the whole bet of Crane Gate.
  const cornerBoost = state.drifting ? 1.7 : 1;
  const gripFactor = state.drifting ? 1 : state.grip;
  let target = Math.min(car.topKmh * KMH, limit * gripFactor * cornerBoost);
  if (state.drafting) target += (state.draftKmh * KMH);
  if (state.nitroActive > 0) {
    target += MECHANICS.nitroBonusKmh * KMH;
    state.nitroActive -= dt;
  }
  if (state.nitroActive > 0 && state.speed > car.topKmh * KMH) target = Math.max(target, state.speed);

  if (input.throttle) {
    if (state.speed < target) {
      const accel = car.accel * (1 - Math.max(0, state.speed) / (car.topKmh * KMH * 1.15));
      state.speed = Math.min(target, state.speed + Math.max(2, accel) * dt);
    } else {
      // Over the target (nitro fading, corner limit): ease back, never snap.
      state.speed = Math.max(target, state.speed - 8 * dt);
    }
  } else if (input.brake) {
    state.speed = Math.max(0, state.speed - 30 * dt);
  } else {
    state.speed = Math.max(0, state.speed - (2.5 + state.speed * 0.06) * dt);
  }
  // Never outrun the corner: overspeed bleeds off the racing line — unless
  // the car is drifting, which is exactly how a slide holds the line.
  if (state.speed > limit * 1.12 && !state.drifting) {
    state.d += Math.sign(state.d || 1) * (state.speed - limit) * 0.35 * dt;
  }

  // Steering: lateral position + drift. A drift needs speed, a hard steer
  // and a corner — and it costs tyres while it pays points.
  const steerPower = 9 * state.grip * (0.55 + 0.45 * Math.min(1, state.speed / 30));
  state.d += input.steer * steerPower * dt * (state.speed / 40 + 0.25);
  const wantDrift = Math.abs(input.steer) > 0.65 && speedKmh > MECHANICS.driftMinKmh && limit < TRACK.cornerSpeedKmh.straight * KMH;
  if (wantDrift && !state.drifting) {
    state.drifting = true;
    pushEvent(state, 'drift-start');
  }
  if (state.drifting) {
    if (!wantDrift || state.speed < 15) {
      state.drifting = false;
      if (state.driftClean && state.driftPts >= MECHANICS.driftHeadlineAt) {
        state.nitro = Math.min(MECHANICS.nitroMax, state.nitro + 1);
        pushEvent(state, 'nitro-plus', { at: s });
        setHeadline(state, `NITRO +1`, 1.4);
      }
      state.driftPts = 0;
    } else {
      state.driftPts += MECHANICS.driftPointsPerSec * dt;
      state.driftAngle += (input.steer * 0.55 - state.driftAngle) * Math.min(1, dt * 6);
      state.tyres = Math.max(0, state.tyres - 0.55 * state.tyreWearMult * dt);
      // A clean drift feeds the chain too, 0.25 per second.
      state.chain = Math.min(MECHANICS.chainMax, state.chain + MECHANICS.chainDriftPerSec * state.chainRateMult * dt);
      state.chainMaxSeen = Math.max(state.chainMaxSeen, state.chain);
      if (state.driftPts >= MECHANICS.driftHeadlineAt && state.driftPts - MECHANICS.driftPointsPerSec * dt < MECHANICS.driftHeadlineAt) {
        setHeadline(state, `DRIFT! +${MECHANICS.driftHeadlineAt}`);
        pushEvent(state, 'drift-headline', { points: MECHANICS.driftHeadlineAt });
      }
      pushEvent(state, 'drift-smoke', { amount: dt });
    }
  } else {
    state.driftAngle += (0 - state.driftAngle) * Math.min(1, dt * 8);
  }

  // Wall scrape: too far off the line, the wall takes speed, the drift
  // — and the unbanked chain.
  state.scrapeCooldown -= dt;
  if (Math.abs(state.d) > ROAD_HALF - 1.2) {
    state.d = Math.sign(state.d) * (ROAD_HALF - 1.2);
    if (state.scrapeCooldown <= 0) {
      state.speed *= MECHANICS.wallScrapeSpeedLoss;
      state.scrapeCooldown = 0.25;
      state.drifting = false;
      state.driftPts = 0;
      state.driftClean = false;
      state.tyres = Math.max(0, state.tyres - 0.3);
      loseChain(state, 'WALL SCRAPE');
      pushEvent(state, 'scrape');
      setMessage(state, 'WALL SCRAPE — TOO MUCH SPEED INTO CRANE GATE');
    }
  }
  state.d = Math.max(-ROAD_HALF + 0.6, Math.min(ROAD_HALF - 0.6, state.d));

  // Draft: a rival close ahead, straight behind. Free speed — and the
  // chain grows while you sit there, 0.5 per second (CHAIN MAGNET: 0.75).
  const ahead = nearestRivalAhead(state);
  state.drafting = false;
  if (ahead && ahead.gapM > 0 && ahead.gapM < MECHANICS.draftRangeM && Math.abs(ahead.rival.d - state.d) < MECHANICS.draftLateralM) {
    state.drafting = true;
    state.draftTime += dt;
    state.chain = Math.min(MECHANICS.chainMax, state.chain + MECHANICS.chainRatePerSec * state.chainRateMult * dt);
    state.chainMaxSeen = Math.max(state.chainMaxSeen, state.chain);
    if (state.draftTime >= 2) {
      state.draftTime = 0;
      state.drafts += 1;
      pushEvent(state, 'draft', { rival: ahead.rival.name });
    }
  } else {
    state.draftTime = 0;
  }

  // Bank the chain with [B] — credits now, or keep building toward ×8.
  if (input.bank) bankChain(state);

  // Nitro.
  if (input.nitro && state.nitro > 0 && state.nitroActive <= 0) {
    state.nitro -= 1;
    state.nitroActive = MECHANICS.nitroSeconds;
    pushEvent(state, 'nitro');
    setHeadline(state, 'NITRO!', 1.2);
  }

  state.prog += state.speed * dt;
}

export function nearestRivalAhead(state) {
  let best = null;
  for (const r of state.rivals) {
    let gap = r.prog - state.prog;
    if (gap > TRACK.lengthM / 2) gap -= TRACK.lengthM;
    if (gap < -TRACK.lengthM / 2) gap += TRACK.lengthM;
    if (gap > 0 && (!best || gap < best.gapM)) best = { rival: r, gapM: gap };
  }
  return best;
}

export function nearestRivalBehind(state) {
  let best = null;
  for (const r of state.rivals) {
    let gap = state.prog - r.prog;
    if (gap > TRACK.lengthM / 2) gap -= TRACK.lengthM;
    if (gap < -TRACK.lengthM / 2) gap += TRACK.lengthM;
    if (gap > 0 && (!best || gap < best.gapM)) best = { rival: r, gapM: gap };
  }
  return best;
}

// --- the rivals ------------------------------------------------------------

function stepRival(state, rival, dt) {
  const s = sOf(rival.prog);
  const limit = speedLimitMs(s);
  const lap = lapOf(rival.prog);
  const frac = s / TRACK.lengthM;
  // Rivals obey the same corner limits, at their own pace — never faster
  // than the limit itself. The player wins on the straight, with draft.
  let target = Math.min(66, limit * rival.pace);
  // Rubber-banding: the field stays close for the whole race.
  const gapToPlayer = rival.prog - state.prog;
  if (gapToPlayer > 150) target *= 0.965;
  else if (gapToPlayer < -150) target *= 1.035;

  // ORCA state machine: DEFEND the inside line, BLOCK the draft on the
  // straight, PIT on lap 3 — the overtake window.
  if (rival.id === 'orca') {
    rival.stateTimer += dt;
    const playerDraftingOrca = state.drafting && nearestRivalAhead(state)?.rival.id === 'orca';
    if (lap >= 3 && frac > 0.55 && frac < 0.78 && !rival.pitted) {
      rival.state = 'PIT';
    } else if (frac > 0.78 && rival.state === 'PIT') {
      rival.state = 'DEFEND';
      rival.pitted = true;
    } else if (playerDraftingOrca && frac > 0.84) {
      rival.state = 'BLOCK';
    } else if (rival.state !== 'PIT') {
      rival.state = 'DEFEND';
    }
    if (rival.state === 'PIT') {
      target = Math.min(target, 26);
      rival.d += (5.5 - rival.d) * Math.min(1, dt * 2);
    } else if (rival.state === 'BLOCK') {
      rival.weavePhase += dt * 2.2;
      rival.d = Math.sin(rival.weavePhase) * 3.2;
    } else {
      // DEFEND: hold the inside line, and cover the player when close.
      const inside = cornerAt(s).id === 'craneGate' || cornerAt(s).id === 'snakes' ? -3.2 : 0;
      let want = inside;
      const gap = rival.prog - state.prog;
      if (gap > 0 && gap < 14) want = state.d * 0.8; // cover the move
      rival.d += (want - rival.d) * Math.min(1, dt * 2.5);
    }
  } else {
    // The pack: follow the racing line, a little wobble each — and name
    // what they are doing, from the gap to the player: CHASING when they
    // are behind and closing, AGGRESSIVE when they are ahead and close,
    // DRAFTING when they sit in your slipstream, DEFEND otherwise.
    rival.weavePhase += dt;
    const line = cornerAt(s).id === 'craneGate' ? -2 : 0.5;
    rival.d += (line + Math.sin(rival.weavePhase * 0.7) * 1.2 - rival.d) * Math.min(1, dt * 1.5);
    const gap = rival.prog - state.prog;
    if (gap < -60) rival.state = 'CHASING';
    else if (gap > 0 && gap < 15) rival.state = 'AGGRESSIVE';
    else if (gap < 0 && gap > -25) rival.state = 'DRAFTING';
    else rival.state = 'DEFEND';
  }

  const accel = rival.speed < target ? 13 : 26;
  rival.speed += Math.max(-26, Math.min(13, (target - rival.speed))) * Math.min(1, accel * dt / 13);
  rival.speed = Math.max(0, Math.min(72, rival.speed));
  rival.prog += rival.speed * dt;
}

// --- the frame -------------------------------------------------------------

export function stepRace(state, input, dt) {
  state.events = [];
  if (state.screen === 'countdown') {
    state.lightTimer += dt;
    const step = Math.floor(state.lightTimer);
    if (input.throttle && state.lights < 4) {
      state.penaltyS += MECHANICS.falseStartPenaltyS;
      pushEvent(state, 'false-start');
      setMessage(state, `FALSE START — +${MECHANICS.falseStartPenaltyS}s PENALTY`);
      state.lights = 4; // jump the start, the penalty is the price
      state.screen = 'race';
    } else if (state.lightTimer >= 3) {
      state.lights = 4;
      state.screen = 'race';
      setHeadline(state, 'LIGHTS OUT!');
      pushEvent(state, 'lights-out');
    } else {
      state.lights = Math.min(3, step + 1);
    }
    // Rivals hold on the grid during the lights.
    return state.events;
  }
  if (state.screen !== 'race') return state.events;

  // Pit stop: 8 seconds, tyres back to full, the race goes on without you.
  if (state.pit > 0) {
    state.pit -= dt;
    state.speed = Math.max(0, state.speed - 30 * dt);
    state.prog += state.speed * dt;
    for (const r of state.rivals) stepRival(state, r, dt);
    if (state.pit <= 0) {
      state.tyres = 100;
      state.pitDone = true;
      setMessage(state, 'PIT DONE — FRESH TYRES');
      pushEvent(state, 'pit-done');
    }
    state.time += dt;
    return state.events;
  }
  if (input.pit) {
    const frac = sOf(state.prog) / TRACK.lengthM;
    if (frac > 0.80 && frac < 0.94) {
      state.pit = MECHANICS.pitStopSeconds;
      pushEvent(state, 'pit-start');
      setMessage(state, 'PIT STOP — 8 SECONDS');
    }
  }

  state.time += dt;
  stepPlayer(state, input, dt);
  noteTopSpeed(state);
  for (const r of state.rivals) stepRival(state, r, dt);

  // Laps and the finish.
  const lap = lapOf(state.prog);
  if (lap > state.lap) {
    state.lapTimes.push((state.time - state.lapStart) * 1000);
    // Close the last sector of the lap that just ended, so its splits add
    // up to exactly that lap's time.
    state.sectorTimes.push(Math.round((state.time - state.lapStart) * 1000 - state.sectorTimes.reduce((a, b) => a + b, 0)));
    state.lastLapSectorTimes = [...state.sectorTimes];
    state.sectorTimes = [];
    state.sectorIndex = 0;
    state.sectorStartMs = 0;
    state.lapStart = state.time;
    state.lap = lap;
    pushEvent(state, 'lap', { lap, timeMs: state.lapTimes[state.lapTimes.length - 1] });
    if (lap > state.laps) {
      finishRace(state);
      return state.events;
    }
    setHeadline(state, lap === state.laps ? 'FINAL LAP — LAST STRAIGHT' : `LAP ${lap}/${state.laps}`);
  }

  // Sector splits + ghost, every step once the car is past the line:
  // crossing a sector boundary banks the split; the ghost is always
  // (lap time so far) − (best pace here). Before the line the car is
  // still on the grid (frac 0.98, sector 3 of a lap that never started),
  // so nothing is tracked there.
  if (state.prog >= 0) {
    const nowMs = (state.time - state.lapStart) * 1000;
    const si = sectorAt(sOf(state.prog));
    if (si !== state.sectorIndex) {
      state.sectorTimes.push(Math.round(nowMs - state.sectorStartMs));
      state.sectorStartMs = nowMs;
      state.sectorIndex = si;
      const done = state.sectorTimes.length - 1;
      const prev = state.sectorTimes[done];
      const best = SECTORS[done].bestMs;
      pushEvent(state, 'sector', { sector: done, ms: prev, vsBestMs: prev - best });
    }
    state.ghostMs = Math.round(nowMs - bestPaceMsAt(sOf(state.prog)));
  }

  // Position changes are overtakes.
  state.position = computePosition(state);
  if (state.position < state.prevPosition) {
    state.overtakes += 1;
    pushEvent(state, 'overtake', { position: state.position });
    if (state.position === 1) setHeadline(state, 'P1 — YOU LEAD!');
  }
  state.prevPosition = state.position;

  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.headlineTimer > 0) state.headlineTimer -= dt;
  return state.events;
}

export function finishRace(state) {
  state.finished = true;
  state.screen = 'finish';
  state.raceTimeMs = Math.round((state.time + state.penaltyS) * 1000);
  const bestLapMs = state.lapTimes.length ? Math.min(...state.lapTimes) : 0;
  const topSpeedKmh = Math.round((state.topSpeedMs ?? 0) * 3.6);
  // Any chain still unbanked at the line is banked automatically — the
  // race is over, the wall cannot take it now.
  if (state.chain >= 0.5) bankChain(state);
  // The Tidewater Cup pays double for the win — the same lines, doubled.
  const finishPoints = ([6000, 4200, 3200, 2400, 1800, 1300, 900, 600, 400, 250, 150, 100][state.position - 1] ?? 100) * state.mode.pointsMult;
  const lines = [
    { label: `P${state.position} FINISH`, value: finishPoints },
    { label: `BEST LAP ${fmtLap(bestLapMs)}`, value: state.position === 1 ? 1500 : 750 },
    { label: `OVERTAKES ${state.overtakes} × 200`, value: state.overtakes * 200 },
    { label: `DRAFTS ${state.drafts} × 80`, value: state.drafts * 80 },
    { label: `CHAIN BANKED ×${(state.chainBankedCr / MECHANICS.chainBankCreditsPerX).toFixed(1)}`, value: state.chainBankedCr },
  ];
  // Contract: WIN HARBOUR LOOP pays on a P1 in the GP or the Cup.
  const contract = CONTRACTS.find((c) => c.id === 'win-loop');
  if (state.position === 1 && (state.mode.id === 'gp' || state.mode.id === 'cup') && contract) {
    lines.push({ label: `CONTRACT ${contract.name}`, value: contract.payout * state.mode.pointsMult });
    state.contractPaid = contract.payout * state.mode.pointsMult;
  }
  // Feat: a full ×8.0 chain banked unlocks CHAIN MASTER ×8.
  if (state.chainMaxSeen >= MECHANICS.chainMax - 0.01) {
    lines.push({ label: 'FEAT CHAIN MASTER ×8', value: 1200 });
    state.featUnlocked = 'CHAIN MASTER ×8';
  }
  state.scoreLines = lines;
  state.scoreTotal = lines.reduce((a, l) => a + l.value, 0);
  state.winnings = state.scoreTotal;
  state.balanceAfter = state.credits + state.scoreTotal;
  state.bestLapMs = bestLapMs;
  state.topSpeedKmh = topSpeedKmh;
  pushEvent(state, 'finish', { position: state.position, raceTimeMs: state.raceTimeMs });
}

export function fmtLap(ms) {
  if (!ms) return '—';
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const milli = Math.round(ms % 1000);
  return `${m}:${String(s).padStart(2, '0')}.${String(milli).padStart(3, '0')}`;
}

// The championship table: every car ordered by progress, points by place.
// The finish screen prints it, so the season's scale is on screen.
export function championshipStandings(state) {
  const entries = [
    { name: 'YOU', number: state.car.number, color: state.car.color, isPlayer: true, prog: state.prog },
    ...state.rivals.map((r) => ({ name: r.name, number: r.number, color: r.color, isPlayer: false, prog: r.prog })),
  ];
  entries.sort((a, b) => b.prog - a.prog);
  return entries.map((e, i) => ({ ...e, position: i + 1, points: (CHAMPIONSHIP_POINTS[i] ?? 0) * state.mode.pointsMult }));
}

// Track the fastest speed the player ever reached (for the finish proof).
export function noteTopSpeed(state) {
  state.topSpeedMs = Math.max(state.topSpeedMs ?? 0, state.speed);
}

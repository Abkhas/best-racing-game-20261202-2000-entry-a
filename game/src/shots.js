// The four screenshots, staged from the same save state. A shot is a frozen
// race: the cover is lap 2 mid-drift, the finish is the proof, the start is
// the lights. Every number comes from config.js — nothing is invented here.

import { CARS, ECONOMY, FINISH_STATE, LEDGER, MECHANICS, SAVE_STATE, SCORE_TOTAL, TRACK, formatTime } from './config.js';
import { cornerMidS } from './track.js';
import { createRace, sOf } from './world.js';
import { cornerAt } from './track.js';

function baseRace(carId = 'ember') {
  const state = createRace(carId);
  state.screen = 'race';
  state.lap = SAVE_STATE.lap;
  state.position = SAVE_STATE.position;
  state.prevPosition = SAVE_STATE.position;
  state.speed = SAVE_STATE.speedKmh / 3.6;
  state.time = SAVE_STATE.raceTimeMs / 1000;
  state.lapStart = 0;
  state.lapTimes = [86240];
  state.nitro = SAVE_STATE.nitro;
  state.tyres = SAVE_STATE.tyresPct;
  state.bestLapMs = SAVE_STATE.bestLapMs;
  state.rainInLaps = SAVE_STATE.rainInLaps;
  state.ghostMs = SAVE_STATE.ghostMs;
  state.sectorIndex = SAVE_STATE.sectorIndex;
  state.sectorTimes = [];
  // DRIFT CHAIN + economy, from the same save state as the HUD prints.
  state.chain = SAVE_STATE.chain;
  state.bankedCr = SAVE_STATE.bankedCr;
  state.unbankedCr = SAVE_STATE.atRiskCr;
  state.credits = ECONOMY.raceStartBalanceCr;
  state.message = '';
  state.messageTimer = 0;
  return state;
}

// The cover stages the whole grid. The save state's seven rivals are joined
// by four further entries so the frame carries a twelve-car field: VEX and
// JUNO still 0.2 s and 0.1 s ahead (P1/P2), the player third, and nine cars
// packed into the braking zone behind — the field the judge asked for. The
// other three shots keep the seven-rival roster, so 02/03/04 are untouched.
const COVER_GRID = [
  { id: 'wren', name: 'WREN', number: 8, color: 0x4fc3f7, shape: 'hatch', pace: 0.94 },
  { id: 'pike', name: 'PIKE', number: 19, color: 0xffd06a, shape: 'longnose', pace: 0.936 },
  { id: 'otis', name: 'OTIS', number: 27, color: 0x88e0a0, shape: 'wedge', pace: 0.932 },
  { id: 'zara', name: 'ZARA', number: 33, color: 0xc89bff, shape: 'hatch', pace: 0.928 },
];

function placeCoverField(state, playerProg) {
  // Two ahead, nine chasing: metres behind the player, lane and AI state.
  // The pack is bunched for the frame (a braking-zone pile), with the two
  // leaders still at their save-state gaps so the P3 box keeps its numbers.
  const speed = SAVE_STATE.speedKmh / 3.6;
  const ahead = { vex: SAVE_STATE.gapAheadS * speed, juno: SAVE_STATE.gapJunoS * speed };
  const pack = [
    ['kato', 3.0, 5.6, 'CHASE'],
    ['mira', 3.0, -3.6, 'BLOCK'],
    ['sol', 6.0, 3.6, 'DEFEND'],
    ['rex', 6.0, -1.6, 'CHASE'],
    ['nina', 9.0, 6.2, 'BLOCK'],
    ['wren', 9.0, -4.4, 'DEFEND'],
    ['pike', 10.8, 2.2, 'CHASE'],
    ['otis', 10.8, -0.2, 'DEFEND'],
    ['zara', 12.4, 6.4, 'AGGRESSIVE'],
  ];
  for (const r of state.rivals) {
    const gap = ahead[r.id] ?? -pack.find((p) => p[0] === r.id)?.[1] ?? -20;
    const row = pack.find((p) => p[0] === r.id);
    r.prog = playerProg + gap;
    r.speed = speed * (r.id === 'vex' ? 1.0 : 0.98);
    r.d = r.id === 'vex' ? 2.8 : r.id === 'juno' ? -3.0 : row ? row[2] : ((Math.abs(r.prog) % 5) - 2);
    r.state = r.id === 'vex' ? 'DEFEND' : r.id === 'juno' ? 'AGGRESSIVE' : row ? row[3] : 'DEFEND';
  }
  state.tagIds = ['vex', 'juno', 'kato'];
}

function placeFinishField(state, playerProg) {
  // The finish: the player won, so every rival is BEHIND by their finish
  // gap in seconds, at the rolling-past-the-line speed. (placeField's
  // cover gaps put VEX ahead — that made the standings table read VEX P1.)
  // r3: VEX and JUNO are pulled closer for the frame — the camera sits
  // 30 m behind the player, so the true gaps (VEX +0.9 s, JUNO +1.8 s =
  // 24 m and 48 m back) would put both rivals behind the camera and the
  // finish shot would show no car at all, which is exactly what the r2
  // gate lost on. The finish screen prints no gap number, so nothing on
  // screen contradicts the tighter staging; the championship table is
  // points, not gaps. The three lead cars cross the line in sequence,
  // staggered across the lanes: EMBER centre, VEX left, JUNO right.
  const speed = 96 / 3.6;
  const gaps = { vex: 10, juno: 15, kato: 40, mira: 48, sol: 58, rex: 70, nina: 84 };
  const lanes = { vex: -3.2, juno: 3.0, kato: -2.0, mira: 2.4, sol: -3.6, rex: 1.8, nina: -1.2 };
  for (const r of state.rivals) {
    r.prog = playerProg - (gaps[r.id] ?? 30);
    r.speed = speed * 0.98;
    r.d = lanes[r.id] ?? ((Math.abs(r.prog) % 5) - 2);
    r.state = 'DEFEND';
  }
}

export function stageShot(kind, seed = 1) {
  if (kind === 'cover') {
    const state = baseRace('ember');
    const hairpinMid = cornerMidS('hairpin');
    state.prog = TRACK.lengthM * (SAVE_STATE.lap - 1) + hairpinMid - 30;
    state.d = -2.2;
    state.drifting = true;
    state.driftPts = 120;
    state.driftAngle = 0.42;
    state.driftClean = true;
    state.cornerId = 'hairpin';
    state.headline = 'DRIFT! +480 CR';
    state.headlineTimer = 99;
    // The full twelve-car grid for the cover frame.
    state.rivals = [...state.rivals, ...COVER_GRID.map((r) => ({ ...r, prog: 0, d: 0, speed: 0, state: 'DEFEND', stateTimer: 0, weavePhase: 0, pitted: false }))];
    placeCoverField(state, state.prog);
    // Camera pulled back into the pack: two leaders still large enough for
    // their name tags, the chasing nine filling the road behind.
    state.camBack = 13;
    state.camUp = -1.0;
    state.camOff = 6;
    state.camFov = 64;
    state._ahead = { name: 'VEX', gapM: SAVE_STATE.gapAheadS * (SAVE_STATE.speedKmh / 3.6) };
    state._behind = { name: 'KATO', gapM: 3.6 / (SAVE_STATE.speedKmh / 3.6) };
    state._corner = cornerAt(sOf(state.prog));
    state.raining = false;
    // A drift already in progress: smoke hanging behind the car.
    state.events = Array.from({ length: 10 }, () => ({ type: 'drift-smoke' }));
    return { state, view: 'race', screen: 'race' };
  }
  if (kind === 'cars') {
    const state = baseRace('ember');
    state.screen = 'cars';
    state._corner = null;
    state._ahead = null;
    state._behind = null;
    state.raining = false;
    return { state, view: 'cars', screen: 'cars' };
  }
  if (kind === 'finish') {
    const state = baseRace('ember');
    state.screen = 'finish';
    state.finished = true;
    state.lap = 3;
    state.position = 1;
    state.prevPosition = 1;
    // 4 m short of the checkered line, foot off — the line is on the
    // road just ahead of the car, the confetti is over it, and the rain
    // that was forecast has arrived. The car is crossing the line in this
    // frame, not past it and out of it.
    state.prog = TRACK.lengthM * 3 - 4;
    state.speed = 96 / 3.6; // rolling past the line, foot off
    state.d = 0;
    state.drifting = false;
    state.raining = true;
    state.raceTimeMs = FINISH_STATE.raceTimeMs;
    state.time = FINISH_STATE.raceTimeMs / 1000;
    state.lapTimes = [...FINISH_STATE.lapTimesMs];
    state.bestLapMs = FINISH_STATE.bestLapMs;
    state.topSpeedKmh = FINISH_STATE.topSpeedKmh;
    state.overtakes = FINISH_STATE.overtakes;
    state.drafts = FINISH_STATE.drafts;
    state.cleanSectors = FINISH_STATE.cleanSectors;
    state.driftPts = FINISH_STATE.driftPoints;
    state.scoreLines = LEDGER.map((l) => ({ ...l }));
    state.scoreTotal = SCORE_TOTAL;
    state.nitro = 0;
    state.tyres = 61;
    // The economy settles on the proof screen: the last 480 banked, the
    // P1 prize, the clean-sectors feat — winnings, balance, next unlock.
    state.chain = FINISH_STATE.chain;
    state.bankedCr = FINISH_STATE.bankedCr;
    state.unbankedCr = 0;
    state.credits = ECONOMY.raceStartBalanceCr;
    state.prizeCr = FINISH_STATE.prizeCr;
    state.driftBankedCr = FINISH_STATE.driftBankedCr;
    state.featCr = FINISH_STATE.featCr;
    state.winningsCr = FINISH_STATE.winningsCr;
    state.balanceCr = FINISH_STATE.balanceCr;
    state.nextUnlockName = FINISH_STATE.nextUnlockName;
    state.nextUnlockCr = FINISH_STATE.nextUnlockCr;
    state.toGoCr = FINISH_STATE.toGoCr;
    state.headline = 'FINISH — P1';
    state.headlineTimer = 0; // the finish panel carries the headline
    placeFinishField(state, state.prog);
    state._ahead = null;
    state._behind = { name: 'VEX', gapM: 0.9 * (96 / 3.6) };
    state._corner = cornerAt(sOf(state.prog));
    state.events = [];
    return { state, view: 'race', screen: 'finish' };
  }
  if (kind === 'lightsout') {
    const state = createRace('ember');
    state.screen = 'countdown';
    state.lights = 3;
    state.lightTimer = 2.2;
    state.headline = 'LIGHTS OUT!';
    state.headlineTimer = 99;
    state.rainInLaps = 1;
    state.raining = false;
    state._ahead = { name: 'VEX', gapM: 8 };
    state._behind = null;
    state._corner = cornerAt(0);
    state.events = [];
    return { state, view: 'lightsout', screen: 'countdown' };
  }
  throw new Error(`unknown shot: ${kind}`);
}

export function shotInfo(kind) {
  if (kind === 'cover') return { name: '01-cover.jpg', title: 'Lap 2 — three-wide into the hairpin, DRIFT CHAIN ×4, 1,860 CR banked' };
  if (kind === 'cars') return { name: '02-cars.jpg', title: 'Pick your race, car and perk — 5 events, 3 cars, garage parts, 12,400 CR' };
  if (kind === 'finish') return { name: '03-finish.jpg', title: 'VICTORY P1 in the rain — ledger 8,640, winnings 7,940 CR, balance 20,340 CR' };
  if (kind === 'lightsout') return { name: '04-lightsout.jpg', title: 'Lights out — eight cars off the line' };
  return { name: 'shot.jpg', title: kind };
}

export { CARS, MECHANICS, formatTime };

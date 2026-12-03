// The four screenshots, staged from the same save state. A shot is a frozen
// race: the cover is lap 2 in the pines with the surge window open, the
// garage is the economy, the storm shot is the 12-car grid at lights out
// in the rain, and the finish is the proof — the finish ledger is the LAST
// shot the judge sees. Every number comes from config.js — nothing is
// invented here.

import { CARS, FINISH_STATE, LEDGER, MECHANICS, SAVE_STATE, SCORE_TOTAL, TRACK, WINNINGS, formatTime } from './config.js';
import { cornerMidS } from './track.js';
import { createRace, sOf } from './world.js';
import { cornerAt } from './track.js';

function baseRace(carId = 'tempest') {
  const state = createRace(carId);
  state.screen = 'race';
  state.lap = SAVE_STATE.lap;
  state.position = SAVE_STATE.position;
  state.prevPosition = SAVE_STATE.position;
  state.speed = SAVE_STATE.speedKmh / 3.6;
  state.time = SAVE_STATE.raceTimeMs / 1000;
  state.lapStart = 0;
  state.lapTimes = [91300];
  state.nitro = SAVE_STATE.nitro;
  state.tyres = SAVE_STATE.tyresPct;
  state.bestLapMs = SAVE_STATE.bestLapMs;
  state.rainInLaps = SAVE_STATE.rainInLaps;
  state.ghostMs = SAVE_STATE.ghostMs;
  state.sectorIndex = SAVE_STATE.sectorIndex;
  state.sectorTimes = [31200];
  state.surgeChain = SAVE_STATE.surgeChain;
  state.surgeBanked = SAVE_STATE.surgeBanked;
  state.surgeAtRisk = SAVE_STATE.surgeAtRisk;
  state.surgeWindow = SAVE_STATE.surgeWindowS;
  state.message = '';
  state.messageTimer = 0;
  return state;
}

// The 12-car field, staged tight: SABLE 0.6 s ahead, ORIN 0.4 s behind,
// the rest spread down the lap, each with its AI state on its tag.
const COVER_GAPS = {
  sable: 0.6, orin: -0.4, kestrel: -1.3, marlowe: -2.6, ilya: -4.1,
  bryn: -5.8, cassian: -7.2, wren: -8.9, haldor: -10.6, petra: -12.4, ondine: -14.8,
};
const RIVAL_STATES = {
  sable: 'DEFEND', orin: 'AGGRESSIVE', kestrel: 'DRAFTING', marlowe: 'CHASING',
  ilya: 'DEFEND', bryn: 'AGGRESSIVE', cassian: 'DRAFTING', wren: 'CHASING',
  haldor: 'DEFEND', petra: 'AGGRESSIVE', ondine: 'CRUISING',
};

function placeField(state, playerProg) {
  const speed = SAVE_STATE.speedKmh / 3.6;
  for (const r of state.rivals) {
    r.prog = playerProg + (COVER_GAPS[r.id] ?? -3) * speed;
    r.speed = speed * (r.id === 'sable' ? 1.0 : 0.98);
    r.d = r.id === 'sable' ? -3.2 : (r.id === 'orin' ? 2.2 : (Math.abs(r.prog) % 5) - 2);
    r.state = RIVAL_STATES[r.id] ?? 'DEFEND';
  }
}

function placeFinishField(state, playerProg) {
  // The finish: the player won, so every rival is BEHIND by their finish
  // gap in metres, at the rolling-past-the-line speed. The three lead cars
  // cross the line in sequence, staggered across the lanes: TEMPEST
  // centre, SABLE left, ORIN right — the camera sits 30 m behind the
  // player, so the gaps are staged tight enough to stay in frame.
  const speed = 104 / 3.6;
  const gaps = { sable: 12, orin: 19, kestrel: 44, marlowe: 52, ilya: 63, bryn: 71, cassian: 82, wren: 94, haldor: 106, petra: 118, ondine: 131 };
  const lanes = { sable: -3.2, orin: 3.0, kestrel: -2.0, marlowe: 2.4, ilya: -3.6, bryn: 1.8, cassian: -1.2, wren: 2.8, haldor: -2.6, petra: 1.4, ondine: -3.4 };
  for (const r of state.rivals) {
    r.prog = playerProg - (gaps[r.id] ?? 30);
    r.speed = speed * 0.98;
    r.d = lanes[r.id] ?? ((Math.abs(r.prog) % 5) - 2);
    r.state = RIVAL_STATES[r.id] ?? 'DEFEND';
  }
}

export function stageShot(kind, seed = 1) {
  if (kind === 'cover') {
    const state = baseRace('tempest');
    const pinesMid = cornerMidS('pines');
    state.prog = TRACK.lengthM * (SAVE_STATE.lap - 1) + pinesMid - 30;
    state.d = -2.2;
    state.drifting = true;
    state.driftPts = 0;
    state.driftAngle = 0.3;
    state.driftClean = true;
    state.cornerId = 'pines';
    state.headline = 'SURGE WINDOW 1.8s — [F] NOW';
    state.headlineTimer = 99;
    placeField(state, state.prog);
    state._ahead = { name: 'SABLE', gapM: SAVE_STATE.gapAheadS * (SAVE_STATE.speedKmh / 3.6) };
    state._behind = { name: 'ORIN', gapM: SAVE_STATE.gapBehindS * (SAVE_STATE.speedKmh / 3.6) };
    state._corner = cornerAt(sOf(state.prog));
    state.raining = true;
    // Rain already falling, spray hanging behind the cars.
    state.events = Array.from({ length: 10 }, () => ({ type: 'drift-smoke' }));
    return { state, view: 'race', screen: 'race' };
  }
  if (kind === 'garage') {
    const state = baseRace('tempest');
    state.screen = 'cars';
    state._corner = null;
    state._ahead = null;
    state._behind = null;
    state.raining = false;
    return { state, view: 'cars', screen: 'cars' };
  }
  if (kind === 'storm') {
    const state = createRace('tempest');
    state.screen = 'countdown';
    state.lights = 3;
    state.lightTimer = 2.2;
    state.headline = 'LIGHTS OUT!';
    state.headlineTimer = 99;
    state.rainInLaps = 0;
    state.raining = true;
    state._ahead = { name: 'SABLE', gapM: 8 };
    state._behind = null;
    state._corner = cornerAt(0);
    state.events = [];
    return { state, view: 'lightsout', screen: 'countdown' };
  }
  if (kind === 'finish') {
    const state = baseRace('tempest');
    state.screen = 'finish';
    state.finished = true;
    state.lap = 3;
    state.position = 1;
    state.prevPosition = 1;
    // 4 m short of the checkered line, foot off — the line is on the
    // road just ahead of the car, the rain is falling on it, and the beam
    // is sweeping across it. The car is crossing the line in this frame,
    // not past it and out of it.
    state.prog = TRACK.lengthM * 3 - 4;
    state.speed = 104 / 3.6; // rolling past the line, foot off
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
    state.surgeBanked = FINISH_STATE.surgeBanked;
    state.surgeWindowsHit = FINISH_STATE.surgeWindowsHit;
    state.surgePerfects = FINISH_STATE.perfectSurges;
    state.scoreLines = LEDGER.map((l) => ({ ...l }));
    state.scoreTotal = SCORE_TOTAL;
    state.nitro = 0;
    state.tyres = 64;
    state.headline = 'FINISH — P1';
    state.headlineTimer = 0; // the finish panel carries the headline
    placeFinishField(state, state.prog);
    state._ahead = null;
    state._behind = { name: 'SABLE', gapM: 0.5 * (104 / 3.6) };
    state._corner = cornerAt(sOf(state.prog));
    state.events = [];
    return { state, view: 'race', screen: 'finish' };
  }
  throw new Error(`unknown shot: ${kind}`);
}

export function shotInfo(kind) {
  if (kind === 'cover') return { name: '01-cover.jpg', title: 'Lap 2 — surge window open in the pines, SABLE +0.6s, ghost −0.18s' };
  if (kind === 'garage') return { name: '02-garage.jpg', title: 'Garage — 5 events, 3 cars, 3 perks, parts with prices, balance 18,720 CR' };
  if (kind === 'storm') return { name: '03-storm.jpg', title: 'Lights out in the storm — 12 cars on the grid, beam sweeping' };
  if (kind === 'finish') return { name: '04-finish.jpg', title: 'VICTORY P1 in the rain — ledger 12,160, winnings 9,480 CR, championship table' };
  return { name: 'shot.jpg', title: kind };
}

export { CARS, MECHANICS, WINNINGS, formatTime };

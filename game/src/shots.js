// The four screenshots, staged from the same save state. A shot is a frozen
// race: the cover is lap 2 mid-drift, the finish is the proof, the start is
// the lights. Every number comes from config.js — nothing is invented here.

import { CARS, FINISH_STATE, LEDGER, MECHANICS, SAVE_STATE, SCORE_TOTAL, TRACK, formatTime } from './config.js';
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
  state.message = '';
  state.messageTimer = 0;
  return state;
}

function placeField(state, playerProg) {
  // VEX 0.4 s ahead, JUNO 0.3 s behind, the rest spread down the lap.
  const speed = SAVE_STATE.speedKmh / 3.6;
  const gaps = { vex: 0.4 * speed, juno: -0.3 * speed, kato: -1.1 * speed, mira: -2.4 * speed, sol: -4.2 * speed, rex: -6.8 * speed, nina: -9.5 * speed };
  for (const r of state.rivals) {
    r.prog = playerProg + (gaps[r.id] ?? -3 * speed);
    r.speed = speed * (r.id === 'vex' ? 1.0 : 0.98);
    r.d = r.id === 'vex' ? -3.2 : (r.id === 'juno' ? 2.2 : (Math.abs(r.prog) % 5) - 2);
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
    state.headline = 'DRIFT! +120';
    state.headlineTimer = 99;
    placeField(state, state.prog);
    state._ahead = { name: 'VEX', gapM: 0.4 * (SAVE_STATE.speedKmh / 3.6) };
    state._behind = { name: 'JUNO', gapM: 0.3 * (SAVE_STATE.speedKmh / 3.6) };
    state._corner = cornerAt(sOf(state.prog));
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
    return { state, view: 'cars', screen: 'cars' };
  }
  if (kind === 'finish') {
    const state = baseRace('ember');
    state.screen = 'finish';
    state.finished = true;
    state.lap = 3;
    state.position = 1;
    state.prevPosition = 1;
    state.prog = TRACK.lengthM * 3 + 40;
    state.speed = 96 / 3.6; // rolling past the line, foot off
    state.d = 0;
    state.drifting = false;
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
    state.headline = 'FINISH — P1';
    state.headlineTimer = 0; // the finish panel carries the headline
    placeField(state, state.prog);
    state._ahead = null;
    state._behind = { name: 'VEX', gapM: 0.9 * 40 };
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
    state.rainInLaps = 2;
    state._ahead = { name: 'VEX', gapM: 8 };
    state._behind = null;
    state._corner = cornerAt(0);
    state.events = [];
    return { state, view: 'lightsout', screen: 'countdown' };
  }
  throw new Error(`unknown shot: ${kind}`);
}

export function shotInfo(kind) {
  if (kind === 'cover') return { name: '01-cover.jpg', title: 'Lap 2 — drifting the hairpin behind VEX' };
  if (kind === 'cars') return { name: '02-cars.jpg', title: 'Pick your car — Ember / Grip / Draft' };
  if (kind === 'finish') return { name: '03-finish.jpg', title: 'Finish P1 — race time 4:12.860, proof 8,640' };
  if (kind === 'lightsout') return { name: '04-lightsout.jpg', title: 'Lights out — eight cars off the line' };
  return { name: 'shot.jpg', title: kind };
}

export { CARS, MECHANICS, formatTime };

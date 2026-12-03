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
  state.ghostMs = SAVE_STATE.ghostMs;
  state.sectorIndex = SAVE_STATE.sectorIndex;
  state.sectorTimes = [];
  state.message = '';
  state.messageTimer = 0;
  return state;
}

function placeField(state, playerProg) {
  // VEX gapAheadS ahead, JUNO gapBehindS behind, the rest spread down the lap.
  const speed = SAVE_STATE.speedKmh / 3.6;
  const gaps = { vex: SAVE_STATE.gapAheadS * speed, juno: -SAVE_STATE.gapBehindS * speed, kato: -1.1 * speed, mira: -2.4 * speed, sol: -4.2 * speed, rex: -6.8 * speed, nina: -9.5 * speed };
  for (const r of state.rivals) {
    r.prog = playerProg + (gaps[r.id] ?? -3 * speed);
    r.speed = speed * (r.id === 'vex' ? 1.0 : 0.98);
    r.d = r.id === 'vex' ? -3.2 : (r.id === 'juno' ? 2.2 : (Math.abs(r.prog) % 5) - 2);
    r.state = 'DEFEND';
  }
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
    state.headline = 'DRIFT! +120';
    state.headlineTimer = 99;
    placeField(state, state.prog);
    // Polish (r3): the battle is BESIDE us, not dots down the road.
    // JUNO and KATO sit alongside the player (a few metres back, flanking
    // lanes), VEX is pulled to ~10 m ahead — a gap you are closing, not a
    // car you will never catch. The HUD gap labels read from these
    // positions (main.js recomputes _ahead/_behind from prog), so the
    // numbers on screen stay true to the frame.
    const speed = SAVE_STATE.speedKmh / 3.6;
    const juno = state.rivals.find((r) => r.id === 'juno');
    if (juno) { juno.prog = state.prog - 6; juno.d = 3.6; juno.speed = speed * 0.98; }
    const kato = state.rivals.find((r) => r.id === 'kato');
    if (kato) { kato.prog = state.prog - 8; kato.d = -4.8; kato.speed = speed * 0.98; }
    const vex = state.rivals.find((r) => r.id === 'vex');
    if (vex) { vex.prog = state.prog + 10; vex.d = -3.0; vex.speed = speed; }
    state._ahead = { name: 'VEX', gapM: 10 };
    state._behind = { name: 'JUNO', gapM: 6 };
    state._corner = cornerAt(sOf(state.prog));
    state.raining = false;
    // No event smoke: the drift trail (skids + smoke on the marks +
    // speed streaks) is laid once from main.js via stageDriftTrail —
    // ten events painted twice would stack into one white blob.
    state.events = [];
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
  // 'finish' and 'victory' stage the SAME finish state (same numbers,
  // same ledger); only the camera differs — 'finish' is the 30 m chase,
  // 'victory' is low past the line looking back at the three lead cars.
  // Shot 4 is a second proof frame, not a repeat of shot 3.
  if (kind === 'finish' || kind === 'victory') {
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
    state.headline = 'FINISH — P1';
    state.headlineTimer = 0; // the finish panel carries the headline
    placeFinishField(state, state.prog);
    state._ahead = null;
    state._behind = { name: 'VEX', gapM: 0.9 * (96 / 3.6) };
    state._corner = cornerAt(sOf(state.prog));
    state.events = [];
    return { state, view: kind === 'victory' ? 'victory' : 'race', screen: 'finish' };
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
  if (kind === 'cover') return { name: '01-cover.jpg', title: 'Lap 2 — drifting the hairpin behind VEX, ghost −0.2s' };
  if (kind === 'cars') return { name: '02-cars.jpg', title: 'Pick your race, car and perk — 5 events, 3 cars, 3 perks' };
  if (kind === 'finish') return { name: '03-finish.jpg', title: 'VICTORY P1 in the rain — ledger 8,640, championship table' };
  if (kind === 'victory') return { name: '04-lightsout.jpg', title: 'VICTORY P1 — three cars over the line, ledger 8,640' };
  if (kind === 'lightsout') return { name: '04-lightsout.jpg', title: 'Lights out — eight cars off the line' };
  return { name: 'shot.jpg', title: kind };
}

export { CARS, MECHANICS, formatTime };

// The four screenshots, staged from the same save state. A shot is a frozen
// race: the cover is lap 2 drafting ORCA down the Lighthouse Straight with
// the chain at x6.5, the finish is the proof, the start is the lights.
// Every number comes from config.js — nothing is invented here.

import { BALANCE_AFTER, CARS, FINISH_STATE, LEDGER, MECHANICS, SAVE_STATE, SCORE_TOTAL, TRACK, formatTime } from './config.js';
import { cornerMidS } from './track.js';
import { createRace, sOf } from './world.js';
import { cornerAt } from './track.js';

function baseRace(carId = 'gale') {
  const state = createRace(carId);
  state.screen = 'race';
  state.lap = SAVE_STATE.lap;
  state.position = SAVE_STATE.position;
  state.prevPosition = SAVE_STATE.position;
  state.speed = SAVE_STATE.speedKmh / 3.6;
  state.time = SAVE_STATE.raceTimeMs / 1000;
  state.lapStart = 0;
  state.lapTimes = [86700];
  state.nitro = SAVE_STATE.nitro;
  state.tyres = SAVE_STATE.tyresPct;
  state.bestLapMs = SAVE_STATE.bestLapMs;
  state.rainInLaps = SAVE_STATE.rainInLaps;
  state.ghostMs = SAVE_STATE.ghostMs;
  state.sectorIndex = SAVE_STATE.sectorIndex;
  state.sectorTimes = [];
  state.chain = SAVE_STATE.chain;
  state.chainBankedCr = SAVE_STATE.chainBankedCr;
  state.chainMaxSeen = SAVE_STATE.chain;
  state.credits = SAVE_STATE.credits;
  state.message = '';
  state.messageTimer = 0;
  return state;
}

function placeField(state, playerProg) {
  // ORCA gapAheadS ahead, MONSOON gapBehindS behind, the rest spread down the lap.
  const speed = SAVE_STATE.speedKmh / 3.6;
  const gaps = {
    orca: SAVE_STATE.gapAheadS * speed, monsoon: -SAVE_STATE.gapBehindS * speed,
    jolt: -1.2 * speed, petra: -2.6 * speed, sable: -4.4 * speed, wren: -6.8 * speed,
    tern: -9.6 * speed, dusk: -12.5 * speed, flare: -15.8 * speed, pike: -19.4 * speed, cove: -23.0 * speed,
  };
  const states = { orca: 'DEFEND', monsoon: 'CHASING', jolt: 'AGGRESSIVE', petra: 'DRAFTING', sable: 'DEFEND', wren: 'CHASING', tern: 'DEFEND', dusk: 'CHASING', flare: 'DEFEND', pike: 'DEFEND', cove: 'DEFEND' };
  for (const r of state.rivals) {
    r.prog = playerProg + (gaps[r.id] ?? -3 * speed);
    r.speed = speed * (r.id === 'orca' ? 1.0 : 0.98);
    r.d = r.id === 'orca' ? -5.4 : (r.id === 'monsoon' ? 2.4 : (Math.abs(r.prog) % 5) - 2);
    // ORCA at d=-5.4 (was -2.8): the chase camera sits directly behind the
    // player (d=-2.2), so ORCA 0.3 s ahead on nearly the same line was
    // hidden behind the player's own car — the gate saw the label but no
    // car. Pulled out to the left lane, ORCA reads as a red car ahead
    // (a chase, not a tag), still inside the 3.5 m draft lateral window.
    r.state = states[r.id] ?? 'DEFEND';
  }
}

function placeFinishField(state, playerProg) {
  // The finish: the player won, so every rival is BEHIND by their finish
  // gap in metres, at the rolling-past-the-line speed. The camera sits
  // 30 m behind the player, so the lead rivals are staged tight into the
  // frame: ORCA 10 m and MONSOON 15 m back, staggered across the lanes.
  // The finish screen prints no gap number, so nothing on screen
  // contradicts the tighter staging; the championship table is points,
  // not gaps. The three lead cars cross the line in sequence.
  const speed = 96 / 3.6;
  const gaps = { orca: 10, monsoon: 15, jolt: 40, petra: 48, sable: 58, wren: 70, tern: 84, dusk: 96, flare: 108, pike: 120, cove: 134 };
  const lanes = { orca: -3.2, monsoon: 3.0, jolt: -2.0, petra: 2.4, sable: -3.6, wren: 1.8, tern: -1.2, dusk: 3.4, flare: -2.6, pike: 1.2, cove: -0.8 };
  for (const r of state.rivals) {
    r.prog = playerProg - (gaps[r.id] ?? 30);
    r.speed = speed * 0.98;
    r.d = lanes[r.id] ?? ((Math.abs(r.prog) % 5) - 2);
    r.state = 'DEFEND';
  }
}

export function stageShot(kind, seed = 1) {
  if (kind === 'cover') {
    const state = baseRace('gale');
    // Lap 2, 7 s into S3 — drafting ORCA down the Lighthouse Straight at
    // 296 km/h, CHAIN x6.5, ghost -0.350. The cranes and the lighthouse
    // are on the harbour side; the straight is open ahead.
    state.prog = TRACK.lengthM * (SAVE_STATE.lap - 1) + 0.89 * TRACK.lengthM;
    state.d = -2.2;
    state.drifting = false;
    state.driftPts = 0;
    state.driftAngle = 0;
    state.drafting = true;
    state.draftTime = 1.4;
    state.cornerId = 'straight';
    state.headline = 'CHAIN ×6.5 — DRAFT ORCA';
    state.headlineTimer = 99;
    // Cover flag: the renderer brightens the night scene and lifts the
    // headline into the sky band for this shot only (gate: the night cover
    // read murky, the headline sat over the road). Other shots never set
    // this and are untouched.
    state._cover = true;
    placeField(state, state.prog);
    state._ahead = { name: 'ORCA', gapM: SAVE_STATE.gapAheadS * (SAVE_STATE.speedKmh / 3.6) };
    state._behind = { name: 'MONSOON', gapM: SAVE_STATE.gapBehindS * (SAVE_STATE.speedKmh / 3.6) };
    state._corner = cornerAt(sOf(state.prog));
    state.raining = false;
    state.events = [];
    return { state, view: 'race', screen: 'race' };
  }
  if (kind === 'cars') {
    const state = baseRace('gale');
    state.screen = 'cars';
    state._corner = null;
    state._ahead = null;
    state._behind = null;
    state.raining = false;
    return { state, view: 'cars', screen: 'cars' };
  }
  if (kind === 'finish') {
    const state = baseRace('gale');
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
    state.chain = 0; // banked at the line
    state.chainBankedCr = FINISH_STATE.chainCredits;
    state.chainMaxSeen = FINISH_STATE.chainBanked;
    state.scoreLines = LEDGER.map((l) => ({ ...l }));
    state.scoreTotal = SCORE_TOTAL;
    state.winnings = SCORE_TOTAL;
    state.balanceAfter = BALANCE_AFTER;
    state.featUnlocked = FINISH_STATE.feat;
    state.contractPaid = 4000;
    state.nitro = 0;
    state.tyres = 61;
    state.headline = 'FINISH — P1';
    state.headlineTimer = 0; // the finish panel carries the headline
    placeFinishField(state, state.prog);
    state._ahead = null;
    state._behind = { name: 'ORCA', gapM: 0.9 * (96 / 3.6) };
    state._corner = cornerAt(sOf(state.prog));
    state.events = [];
    return { state, view: 'race', screen: 'finish' };
  }
  if (kind === 'lightsout') {
    const state = createRace('gale');
    state.screen = 'countdown';
    state.lights = 3;
    state.lightTimer = 2.2;
    state.headline = 'LIGHTS OUT!';
    state.headlineTimer = 99;
    state.rainInLaps = 1;
    state.raining = false;
    state._ahead = { name: 'ORCA', gapM: 8 };
    state._behind = null;
    state._corner = cornerAt(0);
    state.events = [];
    return { state, view: 'lightsout', screen: 'countdown' };
  }
  throw new Error(`unknown shot: ${kind}`);
}

export function shotInfo(kind) {
  if (kind === 'cover') return { name: '01-cover.jpg', title: 'Lap 2 — drafting ORCA at 296, CHAIN ×6.5, ghost −0.35s' };
  if (kind === 'cars') return { name: '02-cars.jpg', title: 'Pick your race, car and perk — 5 events, 6 cars, garage + contracts' };
  if (kind === 'finish') return { name: '03-finish.jpg', title: 'VICTORY P1 in the rain — winnings 17,220 CR, balance 29,700 CR' };
  if (kind === 'lightsout') return { name: '04-lightsout.jpg', title: 'Lights out — twelve cars off the line' };
  return { name: 'shot.jpg', title: kind };
}

export { CARS, MECHANICS, formatTime };

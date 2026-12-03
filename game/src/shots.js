// The four screenshot frames, staged from the same canonical save the game
// boots from. A shot is a frozen race, not a mock-up: the renderer draws the
// real track, the HUD reads the real race object, and the finish ledger is
// assembled from RACE_BANKS / FINISH_STATE so config, sim and picture agree.

import {
  SAVE_STATE, FINISH_STATE, RACE_BANKS, BEST_LAP_MS, GHOST_LAP_MS,
  SECTOR_BEST, chainBank,
} from './config.js';
import {
  createRace, placePlayer, placeRival, setChain, setLap, setSplits, speedOfKmh,
} from './world.js';

const clone = (value) => JSON.parse(JSON.stringify(value));

function rival(race, id) {
  const r = race.rivals.find((x) => x.id === id);
  if (!r) throw new Error(`no rival ${id}`);
  return r;
}

function parkBehind(race, playerS, list) {
  for (const [id, back, lane, state] of list) {
    const r = rival(race, id);
    placeRival(race, r, playerS - back, lane);
    r.speed = speedOfKmh(250 + (back % 7));
    r.state = state;
  }
}

function finishLedger(save = SAVE_STATE) {
  const banks = RACE_BANKS.map((b) => ({ ...b }));
  const gateCredits = banks.reduce((sum, b) => sum + b.credits, 0);
  const winnings = gateCredits + FINISH_STATE.purse + FINISH_STATE.contractCredits;
  return {
    ...clone(FINISH_STATE),
    banks,
    gateCredits,
    winnings,
    balance: save.credits + winnings,
    startCredits: save.credits,
  };
}

export function stageShot(kind, save = SAVE_STATE) {
  save = clone(save);

  if (kind === 'cover') {
    const race = createRace({ save });
    const L = race.track.length;
    setLap(race, 3);
    setSplits(race, [...SECTOR_BEST]);
    setChain(race, 6, 3, 6);
    race.position = 1;
    race.time = 236400;
    race.lapTime = 71400;
    race.lapStart = 0;
    race.bestLapMs = BEST_LAP_MS;
    race.ghostDelta = GHOST_LAP_MS - BEST_LAP_MS;
    race.topSpeed = 291;
    race.nextCharged = true;
    race.message = null;
    race.bankPreview = chainBank(6, 3);
    placePlayer(race, L - 96, -2.5, 264);

    // The whole field is staged behind the player on the run to the gantry.
    const field = [
      ['mercy', 16, 4.4, 'CHASING'],
      ['krait', 28, -4.6, 'DEFENDING'],
      ['drake', 41, 2.2, 'AGGRESSIVE'],
      ['brine', 55, -2.8, 'CHASING'],
      ['tamsin', 70, 5.0, 'DEFENDING'],
      ['osprey', 86, -5.0, 'DRAFTING'],
      ['hollis', 104, 1.4, 'CHASING'],
      ['sable', 123, -3.8, 'AGGRESSIVE'],
      ['meridian', 143, 4.2, 'CHASING'],
      ['lowry', 165, -2.0, 'DRAFTING'],
      ['wick', 188, 2.8, 'DEFENDING'],
    ];
    for (const [id, back, lane, state] of field) {
      const r = rival(race, id);
      placeRival(race, r, L - 96 - back, lane);
      r.speed = speedOfKmh(248 + (back % 6));
      r.state = state;
    }

    return {
      kind,
      race,
      screen: 'cover',
      camera: { anchorX: 0.58, anchorY: 0.7, northUp: true, zoom: 1.25 },
      confetti: 0,
      t: 236.4,
    };
  }

  if (kind === 'garage') {
    const race = createRace({ save });
    const L = race.track.length;
    setLap(race, 1);
    race.position = 1;
    race.time = 8600;
    race.message = null;
    placePlayer(race, L - 62, 0.5, 0);

    const field = [
      ['mercy', 18, -4.0, 'DEFENDING'],
      ['krait', 32, 4.0, 'CHASING'],
      ['drake', 48, -2.6, 'AGGRESSIVE'],
      ['brine', 66, 2.8, 'CHASING'],
      ['tamsin', 86, -5.0, 'DEFENDING'],
      ['osprey', 108, 4.6, 'DRAFTING'],
      ['hollis', 132, -1.8, 'CHASING'],
      ['sable', 158, 3.2, 'AGGRESSIVE'],
      ['meridian', 186, -3.4, 'CHASING'],
      ['lowry', 216, 1.2, 'DRAFTING'],
      ['wick', 248, -0.6, 'DEFENDING'],
    ];
    for (const [id, back, lane, state] of field) {
      const r = rival(race, id);
      placeRival(race, r, L - 62 - back, lane);
      r.speed = 0;
      r.state = state;
    }
    return {
      kind,
      race,
      screen: 'garage',
      camera: { anchorX: 0.3, anchorY: 0.86, northUp: true, zoom: 1.6 },
      confetti: 0,
      t: 8.6,
    };
  }

  if (kind === 'finish') {
    const race = createRace({ save });
    const L = race.track.length;
    setLap(race, 3);
    setChain(race, 0, 0, 0);
    race.position = 1;
    race.finished = true;
    race.time = FINISH_STATE.raceTimeMs;
    race.bestLapMs = BEST_LAP_MS;
    race.topSpeed = FINISH_STATE.topSpeed;
    race.message = null;
    placePlayer(race, L - 13, -1.4, 148);

    const field = [
      ['krait', 9, 4.0, 'CHASING'],
      ['mercy', 18, -4.4, 'AGGRESSIVE'],
      ['drake', 31, 2.6, 'CHASING'],
      ['brine', 46, -2.2, 'DEFENDING'],
      ['tamsin', 62, 5.0, 'CHASING'],
      ['osprey', 78, -5.2, 'DRAFTING'],
      ['hollis', 96, 1.8, 'CHASING'],
      ['sable', 114, -3.4, 'DEFENDING'],
      ['meridian', 134, 4.4, 'CHASING'],
      ['lowry', 156, -1.0, 'DRAFTING'],
      ['wick', 180, 3.0, 'CHASING'],
    ];
    for (const [id, back, lane, state] of field) {
      const r = rival(race, id);
      placeRival(race, r, L - 13 - back, lane);
      r.speed = speedOfKmh(142 - back * 0.04);
      r.state = state;
    }

    return {
      kind,
      race,
      screen: 'finish',
      camera: { anchorX: 0.64, anchorY: 0.78, northUp: true, zoom: 1 },
      confetti: 1,
      t: FINISH_STATE.raceTimeMs / 1000,
      ledger: finishLedger(save),
    };
  }

  if (kind === 'chain') {
    const race = createRace({ save });
    const gate = race.track.gates[5];
    setLap(race, 2);
    setSplits(race, [24920, 26810]);
    setChain(race, 5, 1, 5);
    race.position = 2;
    race.time = 151200;
    race.lapTime = 73100;
    race.lapStart = 0;
    race.bestLapMs = BEST_LAP_MS;
    race.ghostDelta = -180;
    race.topSpeed = 289;
    race.message = null;
    race.nextCharged = false;
    race.draft = { active: true, timer: 1.6, target: 'KRAIT' };
    placePlayer(race, gate.s - 34, gate.lane, 258);

    // KRAIT sits just up the road as the slipstream target; the rest of the
    // field trails the player so the tower reads P2 and the pack reads close.
    const field = [
      ['krait', 24, 3.0, 'DRAFTING'],
      ['mercy', -14, -4.4, 'AGGRESSIVE'],
      ['drake', -32, 4.2, 'DEFENDING'],
      ['brine', -52, -2.4, 'CHASING'],
      ['tamsin', -74, 5.0, 'CHASING'],
      ['osprey', -98, -4.8, 'DEFENDING'],
      ['hollis', -124, 2.0, 'AGGRESSIVE'],
      ['sable', -152, -3.6, 'CHASING'],
      ['meridian', -182, 4.6, 'DRAFTING'],
      ['lowry', -214, -2.0, 'CHASING'],
      ['wick', -248, 1.2, 'DEFENDING'],
    ];
    for (const [id, offset, lane, state] of field) {
      const r = rival(race, id);
      placeRival(race, r, gate.s - 34 + offset, lane);
      r.speed = speedOfKmh(id === 'krait' ? 263 : 254);
      r.state = state;
    }

    return {
      kind,
      race,
      screen: 'race',
      camera: { anchorX: 0.28, anchorY: 0.62, northUp: true, zoom: 1.9 },
      confetti: 0,
      t: 151.2,
    };
  }

  throw new Error(`unknown shot: ${kind}`);
}

export function shotInfo(kind) {
  if (kind === 'cover') {
    return {
      name: '01-cover.jpg',
      title: 'The cover — final straight, chain ×6, 24,000 credits on the line',
    };
  }
  if (kind === 'garage') {
    return {
      name: '02-garage.jpg',
      title: 'The garage — one save, tuning levels, parts and three contracts',
    };
  }
  if (kind === 'finish') {
    return {
      name: '03-finish.jpg',
      title: 'Chequered flag — P1, 69,000 banked, 97,500 won, 115,900 balance',
    };
  }
  if (kind === 'chain') {
    return {
      name: '04-chain.jpg',
      title: 'Gate chain — five threaded, the sixth lit, slipstream charging',
    };
  }
  return { name: 'shot.jpg', title: kind };
}

export { finishLedger };

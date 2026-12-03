// MOONWHARF — race logic, one job only: what happens each frame.
// Player boat physics, rival progression and mood, GATE CHAIN threading,
// drafting, banks, laps, sectors, ghost delta, position tower and the finish
// ledger. Everything numeric comes from config.js; everything spatial comes
// from track.js. The renderer only reads this module, never writes it.

import {
  CARS, CAR_BY_ID, RIVALS, PLAYER_NAME, GATE_RULES, TUNING,
  POINTS_TABLE, SAVE_STATE, effectiveStats, chainBank, SECTOR_BEST,
  BEST_LAP_MS, GHOST_LAP_MS, FINISH_STATE,
} from './config.js';
import {
  getTrack, pointAt, nearestOnTrack, curvatureAt, gridSlot, wrapS,
} from './track.js';

export const SPEED_SCALE = 0.62;     // world metres/s per displayed km/h
export function kmhOf(speed) {
  return (speed * 3.6) / SPEED_SCALE;
}
export function speedOfKmh(kmh) {
  return (kmh * SPEED_SCALE) / 3.6;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

function crossedForward(prev, next, target, length) {
  if (prev === next) return false;
  if (prev < next) return prev < target && target <= next;
  return target > prev || target <= next;
}

function signedGap(ahead, behind, length) {
  let d = ahead - behind;
  while (d > length / 2) d -= length;
  while (d < -length / 2) d += length;
  return d;
}

export function createRace({ save = SAVE_STATE, circuitId = save.circuit, carId = save.car } = {}) {
  const track = getTrack(circuitId);
  const car = CAR_BY_ID[carId] || CARS[0];
  const stats = effectiveStats(car, save);
  const topSpeed = speedOfKmh(stats.top);

  const player = {
    name: PLAYER_NAME,
    number: car.number,
    car,
    x: 0, y: 0, heading: track.start.heading,
    speed: 0, lat: 0, boost: 0,
    s: 0, prevS: 0, lateral: 0, lap: 0,
    offroad: 0, nitroActive: false,
    isPlayer: true,
    colour: car.colour,
    accent: car.accent,
    hull: car.hull,
    length: car.length,
    width: car.width,
  };

  // Twelve boats on the grid, player fifth.
  const order = [...RIVALS].sort((a, b) => b.points - a.points);
  order.splice(4, 0, { player: true, id: 'halyard' });
  const rivals = [];
  let slot = 0;
  let playerSlot = 0;
  for (const entry of order) {
    const g = gridSlot(track, slot);
    if (entry.player) {
      playerSlot = slot;
      player.x = g.x;
      player.y = g.y;
      player.heading = Math.atan2(g.ty, g.tx);
      player.s = wrapS(track, -10 - slot * 7.5);
      player.prevS = player.s;
      player.lateral = slot % 2 === 0 ? -3.4 : 3.4;
      player.go = 0;
    } else {
      const pace = entry.pace * (0.997 + slot * 0.0006);
      rivals.push({
        def: entry,
        id: entry.id,
        name: entry.name,
        number: entry.number,
        colour: entry.colour,
        hull: entry.hull,
        length: entry.hull === 'skiff' ? 10.5 : entry.hull === 'tug' ? 13.5 : 13,
        width: entry.hull === 'tug' ? 6.4 : entry.hull === 'skiff' ? 5.6 : 5.2,
        lane: entry.lane,
        s: wrapS(track, -8 - slot * 7.5),
        lap: 0,
        total: -8 - slot * 7.5,
        speed: 0,
        pace,
        state: 'CHASING',
        x: g.x, y: g.y, heading: Math.atan2(g.ty, g.tx),
        gap: 0,
        wobble: slot * 1.7,
        isPlayer: false,
      });
    }
    slot++;
  }

  const race = {
    save, car, stats, track, player, rivals,
    time: 0,
    running: true,
    finished: false,
    finishLedger: null,
    laps: track.laps,
    lap: 0,
    lapStart: 0,
    lapTime: 0,
    lastLapMs: null,
    bestLapMs: null,
    splits: [],
    sectorNext: 0,
    ghostDelta: 0,
    chain: 0,
    charged: 0,
    gateNext: 0,
    gateMissed: 0,
    nextCharged: false,
    draft: { active: false, timer: 0, target: null },
    nitro: 2,
    nitroDrain: 0,
    banks: [],
    fullChainBanked: false,
    creditsEarned: 0,
    position: playerSlot + 1,
    topSpeed: 0,
    message: null,
    events: [],
    headline: null,
    startSlot: playerSlot,
    boostPulse: 0,
  };
  race.bankPreview = 0;
  race.lapDisplay = 1;
  race.gear = 1;
  say(race, 'MOONWHARF · LIGHTS OUT', 'lap', 2.4);
  return race;
}

export function say(race, text, kind = 'info', seconds = 2.4) {
  race.message = { text, kind, t: seconds };
}

// ---------------------------------------------------------------- player drive
function drivePlayer(race, dt, controls) {
  const p = race.player;
  const track = race.track;
  const car = race.car;
  const grip = race.stats.grip;
  const topKmh = race.stats.top;
  const top = speedOfKmh(topKmh); // physics runs in metres/second

  let throttle = controls.throttle ?? 0;
  let steer = controls.steer ?? 0;
  let wantNitro = !!controls.nitro;

  if (controls.auto) {
    const aim = autopilotAim(race);
    const desired = Math.atan2(aim.y - p.y, aim.x - p.x);
    let diff = desired - p.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    steer = clamp(diff * 2.6, -1, 1);
    const curve = curvatureAt(track, p.s + 20, 30);
    const speedKmh = kmhOf(p.speed);
    const safeKmh = lerp(topKmh, topKmh * 0.55, Math.min(1, curve * 4));
    throttle = speedKmh > safeKmh + 12 ? -0.7 : 1;
    wantNitro = controls.autoNitro !== false && race.nitro > 0 && curve < 0.02;
  }

  // Steering authority falls away with speed and rises with grip.
  const speedN = clamp(p.speed / 16, 0, 1);
  const highSpeed = 1 - 0.26 * clamp(p.speed / top, 0, 1);
  p.heading += steer * car.turn * (0.55 + grip * 0.4) * speedN * highSpeed * dt;

  const offroad = Math.abs(p.lateral) > track.roadHalf + 0.5;
  p.offroad = lerp(p.offroad, offroad ? 1 : 0, 1 - Math.exp(-8 * dt));

  const boost = p.boost;
  let accel;
  if (throttle > 0) {
    accel = race.stats.accel * throttle * (1 - clamp(p.speed / (top * (1 + boost * 0.2)), 0, 1));
    if (p.speed < 3) accel *= 1.35;
  } else if (throttle < 0) {
    accel = -24 * -throttle - p.speed * 0.22;
  } else {
    accel = -p.speed * 0.22;
  }
  if (offroad) accel -= p.speed * 0.85;

  p.speed = clamp(p.speed + accel * dt, 0, top * (1 + boost * 0.2));
  if (wantNitro && race.nitro > 0 && p.speed > 12) {
    p.nitroActive = true;
    p.speed = Math.min(top * 1.09, p.speed + 16 * dt);
  } else {
    p.nitroActive = false;
  }

  // Lateral slip: the boat slides before the fenders bite.
  const slide = (1.02 - grip) * 0.9;
  p.lat += -steer * p.speed * slide * dt * 1.6;
  p.lat = clamp(p.lat, -16, 16);
  p.lat *= Math.exp(-(4.2 + grip * 3.5 + (offroad ? 8 : 0)) * dt);

  const fx = Math.cos(p.heading);
  const fy = Math.sin(p.heading);
  const nx = -fy;
  const ny = fx;
  p.x += (fx * p.speed + nx * p.lat) * dt;
  p.y += (fy * p.speed + ny * p.lat) * dt;

  race.boostPulse = lerp(race.boostPulse, p.nitroActive ? 1 : 0, 1 - Math.exp(-6 * dt));
  race.topSpeed = Math.max(race.topSpeed, kmhOf(p.speed));
}

function autopilotAim(race) {
  const p = race.player;
  const track = race.track;
  const gate = track.gates[race.gateNext];
  let lane = 0;
  if (gate) {
    const ahead = signedGap(gate.s, p.s, track.length);
    if (ahead > 0 && ahead < 120) lane = gate.lane * clamp(1 - ahead / 160, 0.35, 1);
  }
  const aim = pointAt(track, p.s + clamp(18 + p.speed * 0.4, 22, 62), lane);
  return aim;
}

// ---------------------------------------------------------------- progress
function advanceProgress(race, dt) {
  const p = race.player;
  const track = race.track;
  const L = track.length;
  p.prevS = p.s;
  const near = nearestOnTrack(track, p.x, p.y, p.s);
  p.s = near.s;
  p.lateral = near.lateral;

  // Gate line crossed this frame?
  const gate = track.gates[race.gateNext];
  if (gate && crossedForward(p.prevS, p.s, gate.s, L)) {
    const offset = Math.abs(p.lateral - gate.lane);
    if (offset <= gate.half + 1.2) {
      threadGate(race, gate);
    } else {
      missGate(race, gate);
    }
  }

  // Sector boundaries.
  while (race.sectorNext < 2 && crossedForward(p.prevS, p.s, track.sectors[race.sectorNext + 1], L)) {
    const ms = race.time - race.lapStart;
    race.splits.push({
      index: race.sectorNext,
      ms,
      delta: ms - (SECTOR_BEST[race.sectorNext] || 0),
    });
    race.sectorNext++;
  }

  // Start/finish line.
  if (p.prevS > L * 0.75 && p.s < L * 0.25) {
    onLapLine(race);
  }

  const f = p.s / L;
  race.lapTime = race.time - race.lapStart;
  race.ghostDelta = race.lapTime - GHOST_LAP_MS * f;

  if (p.nitroActive) {
    race.nitroDrain += dt;
    if (race.nitroDrain >= 1.1) {
      race.nitroDrain -= 1.1;
      race.nitro = Math.max(0, race.nitro - 1);
      if (race.nitro === 0) say(race, 'NITRO DRY', 'warn', 1.2);
    }
  } else {
    race.nitroDrain = Math.min(race.nitroDrain, 0.35);
  }
  race.lapTime = race.time - race.lapStart;
}

function threadGate(race, gate) {
  race.chain++;
  race.gateNext++;
  race.nitro = Math.min(GATE_RULES.nitroCap, race.nitro + GATE_RULES.nitroPerGate);
  let extra = 0;
  if (race.nextCharged) {
    race.charged++;
    extra = GATE_RULES.chargeBonus;
    race.nextCharged = false;
  }
  race.draft.timer = 0;
  race.draft.active = false;
  race.events.push({ type: 'gate', gate: race.chain });
  say(
    race,
    extra
      ? `GATE ${race.chain} LIT · CHARGED +1,000`
      : `GATE ${race.chain} LIT · ${chainBank(race.chain, race.charged).toLocaleString('en-US')} CR`,
    'gate', 1.5,
  );
  race.bankPreview = Math.round(chainBank(race.chain, race.charged) * race.stats.gateMul);
}

function missGate(race, gate) {
  if (race.chain > 0) {
    say(race, `CHAIN BROKEN · GATE ${race.chain + 1} MISSED`, 'miss', 2.6);
    race.events.push({ type: 'miss' });
  }
  race.chain = 0;
  race.charged = 0;
  race.nextCharged = false;
  race.nitro = Math.max(0, race.nitro - 1);
  race.gateNext++;
  race.bankPreview = 0;
}

function onLapLine(race) {
  const track = race.track;
  if (race.lap === 0) {
    race.lap = 1;
    race.player.lap = 1;
    race.lapStart = race.time;
    race.splits = [];
    race.sectorNext = 0;
    race.headline = `LAP 1 / ${track.laps}`;
    say(race, 'LIGHTS OUT · THREAD THE LIT GATES', 'lap', 2.2);
    return;
  }

  // Bank whatever chain is live before the flag.
  const credits = Math.round(chainBank(race.chain, race.charged) * race.stats.gateMul);
  if (race.chain > 0) {
    race.banks.push({
      lap: race.lap,
      gates: race.chain,
      charged: race.charged,
      credits,
      nitro: race.chain,
    });
    race.creditsEarned += credits;
    if (race.chain >= race.track.gateCount) race.fullChainBanked = true;
    race.events.push({ type: 'bank', credits });
    say(race, `BANKED ${credits.toLocaleString('en-US')} CR · +${race.chain} NITRO`, 'bank', 3);
  } else {
    say(race, 'NOTHING TO BANK', 'warn', 1.6);
  }

  const lapMs = race.time - race.lapStart;
  race.lastLapMs = lapMs;
  if (!race.bestLapMs || lapMs < race.bestLapMs) race.bestLapMs = lapMs;

  race.chain = 0;
  race.charged = 0;
  race.gateNext = 0;
  race.nextCharged = false;
  race.draft.timer = 0;
  race.splits = [];
  race.sectorNext = 0;
  race.lapStart = race.time;
  race.bankPreview = 0;

  if (race.lap >= track.laps) {
    finishRace(race);
    return;
  }
  race.lap++;
  race.player.lap = race.lap;
  race.headline = `LAP ${race.lap} / ${track.laps}`;
}

// ---------------------------------------------------------------- rivals
function updateRivals(race, dt) {
  const track = race.track;
  const L = track.length;
  for (const r of race.rivals) {
    const lapTarget = BEST_LAP_MS / 1000 / r.pace;
    let target = L / lapTarget;
    const curve = curvatureAt(track, r.s + 18, 26);
    target *= 1 - Math.min(0.24, curve * 1.1);
    target *= 0.97 + 0.06 * Math.sin(race.time * 0.00035 + r.wobble);

    // Slipstream: close behind another boat adds pace.
    for (const other of race.rivals) {
      if (other === r) continue;
      const d = signedGap(other.s, r.s, L);
      if (d > 3 && d < 18 && Math.abs(other.lane - r.lane) < 4.5) {
        target *= 1.05;
        r.slipTarget = other.id;
        break;
      }
    }

    r.speed = lerp(r.speed, target, 1 - Math.exp(-2.6 * dt));
    r.s += r.speed * dt;
    r.total += r.speed * dt;
    const rLane = r.lane + Math.sin(r.s * 0.011 + r.wobble) * 0.9;
    if (r.s >= L) {
      r.s -= L;
      r.lap++;
    }
    const pt = pointAt(track, r.s, rLane);
    r.x = pt.x;
    r.y = pt.y;
    r.heading = Math.atan2(pt.ty, pt.tx);
  }

  const pTotal = race.player.lap * L + race.player.s;
  const lead = Math.max(pTotal, ...race.rivals.map((r) => r.lap * L + r.s));
  const leadSpeed = Math.max(30, race.player.speed);
  for (const r of race.rivals) {
    const total = r.lap * L + r.s;
    r.gap = (lead - total) / leadSpeed;
    const toPlayer = pTotal - total;
    const base = {
      defender: 'DEFENDING',
      aggressive: 'AGGRESSIVE',
      drafter: 'DRAFTING',
      chaser: 'CHASING',
    }[r.def.temperament] || 'CHASING';
    let state = base;
    if (toPlayer > -20 && toPlayer < 16) {
      state = r.def.temperament === 'aggressive' && toPlayer > 4 ? 'AGGRESSIVE' : toPlayer >= 0 ? 'DEFENDING' : 'CHASING';
    } else if (r.slipTarget && toPlayer < 44 && toPlayer > -30) {
      state = 'DRAFTING';
    }
    r.state = state;
    r.slipTarget = null;
  }

  const order12 = [
    { total: pTotal, isPlayer: true },
    ...race.rivals.map((r) => ({ total: r.lap * L + r.s, isPlayer: false })),
  ].sort((a, b) => b.total - a.total);
  race.position = order12.findIndex((x) => x.isPlayer) + 1;
}

function updateDraft(race, dt) {
  const p = race.player;
  const L = race.track.length;
  let best = null;
  let bestGap = Infinity;
  for (const r of race.rivals) {
    const d = signedGap(r.s, p.s, L);
    if (d > GATE_RULES.draftMinM && d < GATE_RULES.draftRangeM) {
      if (Math.abs(r.lane - p.lateral) < GATE_RULES.draftLateralM && d < bestGap) {
        best = r;
        bestGap = d;
      }
    }
  }
  race.draft.active = !!best && p.speed > 20;
  race.draft.target = best ? best.name : null;
  if (race.draft.active) {
    race.draft.timer += dt;
    if (race.draft.timer >= GATE_RULES.draftChargeSeconds && !race.nextCharged) {
      race.nextCharged = true;
      race.draft.timer = GATE_RULES.draftChargeSeconds;
      say(race, 'NEXT GATE CHARGED · +1,000', 'charge', 2);
      race.events.push({ type: 'charge' });
    }
  } else {
    race.draft.timer = Math.max(0, race.draft.timer - dt * 1.6);
  }
}

export function update(race, dt, controls = {}) {
  dt = clamp(dt, 0, 0.05);
  if (!race.running) return;
  race.time += dt * 1000;

  if (race.finished) {
    for (const r of race.rivals) r.gap = r.gap || 0;
    tickMessage(race, dt);
    return;
  }

  drivePlayer(race, dt, controls);
  advanceProgress(race, dt);
  updateDraft(race, dt);
  updateRivals(race, dt);
  tickMessage(race, dt);
  race.lapDisplay = clamp(race.lap, 1, race.laps);
  race.bankPreview = Math.round(chainBank(race.chain, race.charged) * race.stats.gateMul);
}

function tickMessage(race, dt) {
  if (!race.message) return;
  race.message.t -= dt;
  if (race.message.t <= 0) race.message = null;
}

// ---------------------------------------------------------------- finish
function finishRace(race) {
  race.finished = true;
  race.lap = race.laps;
  race.player.lap = race.laps;
  const track = race.track;
  const L = track.length;
  const pTotal = race.laps * L;
  const entries = [
    { name: PLAYER_NAME, number: race.car.number, total: pTotal, isPlayer: true, colour: race.car.colour },
    ...race.rivals.map((r) => ({
      name: r.name, number: r.number, total: r.lap * L + r.s, isPlayer: false, colour: r.colour,
    })),
  ].sort((a, b) => b.total - a.total);
  const leader = entries[0];
  const speed = Math.max(34, race.player.speed);
  const result = entries.map((e, i) => ({
    pos: i + 1,
    name: e.name,
    number: e.number,
    player: e.isPlayer,
    colour: e.colour,
    gap: i === 0 ? '—' : `+${((leader.total - e.total) / speed).toFixed(3)}`,
    pts: POINTS_TABLE[i] ?? 0,
  }));
  const playerRow = result.find((r) => r.player);

  const basePoints = new Map();
  basePoints.set(PLAYER_NAME, race.save.points);
  for (const r of RIVALS) basePoints.set(r.name, r.points);
  const standings = result
    .map((row) => ({
      name: row.name,
      number: row.number,
      player: !!row.player,
      gained: row.pts,
      pts: (basePoints.get(row.name) || 0) + row.pts,
    }))
    .sort((a, b) => b.pts - a.pts)
    .map((row, i) => ({ ...row, pos: i + 1 }));

  const contractCredits = FINISH_STATE.contractCredits;
  const winnings = race.creditsEarned + (track.purse?.[playerRow.pos - 1] ?? 0) + contractCredits;
  race.position = playerRow.pos;
  race.finishLedger = {
    position: playerRow.pos,
    startCredits: race.save.credits,
    startPoints: race.save.points,
    round: race.save.round,
    carName: race.car.name,
    raceTimeMs: race.time,
    bestLapMs: race.bestLapMs || BEST_LAP_MS,
    topSpeed: Math.round(race.topSpeed),
    banks: race.banks,
    gateCredits: race.creditsEarned,
    purse: track.purse?.[playerRow.pos - 1] ?? 0,
    contractCredits,
    winnings,
    balance: race.save.credits + winnings,
    feat: race.fullChainBanked
      ? FINISH_STATE.feat
      : { id: 'clean_line', name: 'CLEAN LINE', detail: 'Finished without breaking a full chain.' },
    result,
    standings,
  };
  race.events.push({ type: 'finish' });
  say(race, `CHEQUERED FLAG · P${playerRow.pos}`, 'bank', 8);
}

// ---------------------------------------------------------------- staging
// Screenshots and the sim use these to place a real race in a known state.
export function placePlayer(race, s, lane, speedKmh) {
  const p = race.player;
  const pt = pointAt(race.track, s, lane);
  p.s = wrapS(race.track, s);
  p.prevS = p.s;
  p.x = pt.x;
  p.y = pt.y;
  p.heading = Math.atan2(pt.ty, pt.tx);
  p.speed = speedOfKmh(speedKmh);
  p.lat = 0;
  p.lateral = lane;
  p.lap = race.lap;
}

export function placeRival(race, rival, s, lane) {
  const pt = pointAt(race.track, s, lane);
  rival.s = wrapS(race.track, s);
  rival.x = pt.x;
  rival.y = pt.y;
  rival.heading = Math.atan2(pt.ty, pt.tx);
  rival.lane = lane;
  rival.lap = race.lap;
  rival.total = rival.lap * race.track.length + rival.s;
}

export function setChain(race, gates, charged, nitro = gates) {
  race.chain = gates;
  race.charged = charged;
  race.nitro = Math.min(GATE_RULES.nitroCap, nitro);
  race.gateNext = Math.min(gates, race.track.gateCount);
  race.bankPreview = Math.round(chainBank(gates, charged) * race.stats.gateMul);
}

export function setLap(race, lap) {
  race.lap = lap;
  race.player.lap = lap;
  race.lapStart = 0;
  race.lapDisplay = clamp(lap, 1, race.laps);
}

export function setSplits(race, splits) {
  race.splits = splits.map((ms, index) => ({
    index,
    ms,
    delta: ms - (SECTOR_BEST[index] || 0),
  }));
  race.sectorNext = splits.length;
}

export function standingRows(race) {
  const rows = [
    { name: PLAYER_NAME, number: race.car.number, total: race.player.lap * race.track.length + race.player.s, player: true, colour: race.car.colour },
    ...race.rivals.map((r) => ({
      name: r.name,
      number: r.number,
      total: r.lap * race.track.length + r.s,
      player: false,
      colour: r.colour,
      state: r.state,
      gap: r.gap,
    })),
  ].sort((a, b) => b.total - a.total);
  return rows;
}

export function liveTower(race) {
  const L = race.track.length;
  const rows = standingRows(race);
  const lead = rows[0].total;
  const speed = Math.max(32, race.player.speed);
  return rows.map((row, i) => {
    const rival = race.rivals.find((r) => r.name === row.name);
    return {
      pos: i + 1,
      name: row.name,
      number: row.number,
      player: row.player,
      colour: row.colour,
      state: row.player ? 'YOU' : (rival?.state ?? 'CHASING'),
      gap: i === 0 ? 'LEAD' : `+${((lead - row.total) / speed).toFixed(1)}`,
    };
  });
}

export function testingUtils() {
  return { clamp, lerp, crossedForward, signedGap };
}

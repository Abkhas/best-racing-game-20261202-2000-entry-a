// Proof pass for MOONWHARF. Runs in plain Node (no browser, no build step):
// checks the one-save economy and the canonical race arithmetic, stages each
// screenshot through the real world, then drives a full three-lap race on the
// autopilot to prove the simulation finishes and pays out.

import assert from 'node:assert/strict';
import {
  SAVE_STATE, FINISH_STATE, FINISH_WINNINGS, FINISH_BALANCE, RACE_BANKS,
  BEST_LAP_MS, GHOST_LAP_MS, SECTOR_BEST, POINTS_TABLE, TOWER_STATES,
  GATE_RULES, chainValue, chainBank, effectiveStats, upgradeCost,
  PART_BY_ID, CAR_BY_ID,
} from './game/src/config.js';
import {
  createRace, update, liveTower, standingRows, speedOfKmh,
} from './game/src/world.js';
import { stageShot, shotInfo } from './game/src/shots.js';

let checks = 0;
function eq(actual, expected, label) {
  assert.deepEqual(actual, expected, label);
  checks++;
}
function near(actual, expected, tolerance, label) {
  assert.ok(Math.abs(actual - expected) <= tolerance,
    `${label}: ${actual} not within ${tolerance} of ${expected}`);
  checks++;
}

const clone = (v) => JSON.parse(JSON.stringify(v));
const save = clone(SAVE_STATE);

// ------------------------------------------------------------------ the save
eq(save.credits, 18400, 'save credits');
eq(save.car, 'cutter', 'save car');
eq(save.tuning, { engine: 3, handling: 2, gatework: 1 }, 'tuning levels');
eq(save.owned, ['reed_valve', 'dock_tyres'], 'owned parts');
eq(save.points, 74, 'championship points before round 4');
eq(save.round, 4, 'round');

const car = CAR_BY_ID.cutter;
const stats = effectiveStats(car, save);
near(stats.top, 302.736, 0.01, 'effective top speed');
near(stats.gateMul, 1, 0.0001, 'gate multiplier at level 1');
eq(upgradeCost('engine', 4), 8100, 'engine 3→4 price');
eq(upgradeCost('handling', 3), 6100, 'handling 2→3 price');
eq(upgradeCost('gatework', 2), 4700, 'gatework 1→2 price');
eq(PART_BY_ID.carbon_keel.price, 6800, 'carbon keel price');
eq(PART_BY_ID.beacon_lens.price, 11200, 'beacon lens price');

// --------------------------------------------------------------- gate maths
eq(GATE_RULES.perGate, 1000, 'per gate');
eq(chainValue(6), 21000, '1+…+6');
eq(chainBank(6, 0), 21000, 'six uncharged');
eq(chainBank(6, 1), 22000, 'six gates, one charged');
eq(chainBank(6, 2), 23000, 'six gates, two charged');
eq(chainBank(6, 3), 24000, 'six gates, three charged');
near(GATE_RULES.nitroCap, 6, 0, 'nitro cap');

// ------------------------------------------------------------- the payday
eq(RACE_BANKS.map((b) => b.gates), [6, 6, 6], 'three full laps');
eq(RACE_BANKS.map((b) => b.credits), [22000, 23000, 24000], 'lap banks');
eq(FINISH_STATE.gateCredits, 69000, 'race gate credits');
eq(FINISH_STATE.contractCredits, 13500, 'contracts pay 6,000 + 3,500 + 4,000');
eq(FINISH_STATE.purse, 15000, 'P1 purse');
eq(FINISH_WINNINGS, 97500, 'canonical winnings');
eq(FINISH_BALANCE, 115900, 'canonical balance');
eq(FINISH_STATE.banks.reduce((s, b) => s + b.credits, 0), 69000, 'ledger banks add up');

eq(SECTOR_BEST.reduce((s, v) => s + v, 0), 78442, 'sectors add to the best lap');
eq(BEST_LAP_MS, 78442, 'best lap');
eq(BEST_LAP_MS - GHOST_LAP_MS, -340, 'you are 0.340 ahead of the ghost');
eq(FINISH_STATE.result.length, 12, 'twelve finishers');
eq(FINISH_STATE.standings.length, 12, 'twelve championship rows');
eq(new Set(FINISH_STATE.result.map((r) => r.name)).size, 12, 'unique finishers');
eq(FINISH_STATE.result.find((r) => r.player).name, 'HALYARD', 'player name');
eq(FINISH_STATE.result.find((r) => r.player).pos, 1, 'P1');
eq(FINISH_STATE.standings.find((r) => r.player).pts, 99, '74 + 25 points');
eq(POINTS_TABLE.length, 12, 'points table');
eq(TOWER_STATES, ['DEFENDING', 'AGGRESSIVE', 'DRAFTING', 'CHASING'], 'tower vocabulary');

// --------------------------------------------------------------- the shots
const kinds = ['cover', 'garage', 'finish', 'chain'];
const names = kinds.map((k) => shotInfo(k).name);
eq(names, ['01-cover.jpg', '02-garage.jpg', '03-finish.jpg', '04-chain.jpg'], 'shot names');

const cover = stageShot('cover', save);
eq(cover.screen, 'cover', 'cover screen');
eq(cover.race.chain, 6, 'cover chain');
eq(cover.race.bankPreview, 24000, 'cover bank');
eq(cover.race.track.name, 'MOONWHARF LOOP', 'cover circuit');
near(cover.race.track.length, 2385.1, 0.5, 'track length');

const garage = stageShot('garage', save);
eq(garage.screen, 'garage', 'garage screen');

const finish = stageShot('finish', save);
eq(finish.screen, 'finish', 'finish screen');
eq(finish.ledger.gateCredits, 69000, 'finish gate credits');
eq(finish.ledger.purse, 15000, 'finish purse');
eq(finish.ledger.contractCredits, 13500, 'finish contracts');
eq(finish.ledger.winnings, 97500, 'finish winnings');
eq(finish.ledger.balance, 115900, 'finish balance');
eq(finish.ledger.startCredits, 18400, 'finish starts at 18,400');
eq(finish.ledger.feat.name, 'MOONLIT THREAD', 'named feat');
eq(finish.ledger.result.length, 12, 'finish result rows');

const chain = stageShot('chain', save);
eq(chain.screen, 'race', 'chain is in-race');
eq(chain.race.chain, 5, 'chain five');
eq(chain.race.charged, 1, 'one charged');
eq(chain.race.bankPreview, 16000, '16,000 on the line');
eq(chain.race.gateNext, 5, 'next gate is the sixth');
eq(chain.race.draft.active, true, 'slipstream armed');
eq(chain.race.draft.target, 'KRAIT', 'draft target');
near(chain.race.track.gates[5].s - chain.race.player.s, 34, 0.01, 'gate six is 34 m ahead');
eq(chain.race.gateNext + 1, 6, 'light six');

for (const shot of [cover, garage, finish, chain]) {
  eq(standingRows(shot.race).length, 12, 'twelve standing rows');
  eq(liveTower(shot.race).length, 12, 'twelve tower rows');
  eq(liveTower(shot.race).map((r) => r.pos), Array.from({ length: 12 }, (_, i) => i + 1), 'tower ordered');
}

const chainStates = new Set(liveTower(chain.race).map((r) => r.state));
assert.ok(TOWER_STATES.every((s) => chainStates.has(s)), 'all four rival states on stage');
checks++;

// ------------------------------------------------------------ autopilot run
const race = createRace({ save: clone(save) });
eq(race.startSlot, 4, 'fifth grid slot');
eq(race.position, 5, 'starts P5');
let steps = 0;
const maxSteps = 260 * 60;
while (!race.finished && steps < maxSteps) {
  update(race, 1 / 60, { auto: true });
  steps++;
}
assert.ok(race.finished, 'autopilot finishes inside 260 s');
checks++;
const ledger = race.finishLedger;
assert.ok(ledger, 'finish ledger exists');
checks++;
eq(ledger.standings.length, 12, 'live standings');
eq(ledger.result.length, 12, 'live result');
eq(race.banks.length, 3, 'three lap banks');
eq(race.banks.every((b) => b.gates === 6), true, 'six gates each lap');
eq(ledger.gateCredits, race.banks.reduce((s, b) => s + b.credits, 0), 'live gate credits');
eq(ledger.winnings, ledger.gateCredits + ledger.purse + ledger.contractCredits, 'live payout sums');
eq(ledger.balance, 18400 + ledger.winnings, 'live balance from the save');
assert.ok(ledger.bestLapMs > 0 && ledger.bestLapMs < 90000, 'live best lap plausible');
checks++;
assert.ok(ledger.topSpeed > 250, 'live top speed');
checks++;

function lap(ms) {
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const t = Math.floor(ms % 1000);
  return `${m}:${String(s).padStart(2, '0')}.${String(t).padStart(3, '0')}`;
}

console.log(`MOONWHARF proof — ${checks} checks passed`);
console.log(`canonical  ${lap(FINISH_STATE.raceTimeMs)} · ${FINISH_STATE.gateCredits.toLocaleString('en-US')} banked · ${FINISH_WINNINGS.toLocaleString('en-US')} won · balance ${FINISH_BALANCE.toLocaleString('en-US')}`);
console.log(`autopilot  ${lap(ledger.raceTimeMs)} · P${ledger.position} · ${ledger.gateCredits.toLocaleString('en-US')} banked · ${ledger.winnings.toLocaleString('en-US')} won`);
console.log(`track      ${race.track.name} · ${race.track.length.toFixed(0)} m · ${race.track.gates.length} gates · best lap ${lap(ledger.bestLapMs)}`);
console.log(`shots      ${names.join(', ')}`);

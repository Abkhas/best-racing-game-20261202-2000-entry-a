// MOONWHARF — every number the game believes in, in one place.
// Jobs: the career save, the three boats, the eleven rivals, the three
// harbour circuits, the GATE CHAIN payout ladder, contracts, parts, tuning,
// championship points and the canonical proof screen. Geometry lives in
// track.js; this file is only numbers and copy.

export const TITLE = 'MOONWHARF';
export const SUBTITLE = 'GATE CHAIN NIGHTS';
export const RULE_LINE =
  'Thread the six lit harbour gates in order. Each gate is worth its place in the chain: ' +
  '1 + 2 + 3 + 4 + 5 + 6 × 1,000 credits. Bank the chain on the start/finish straight for ' +
  'credits and nitro. Miss a gate and the chain breaks. Sit in a rival\'s slipstream to charge ' +
  'the next gate for another 1,000.';

export const GATE_RULES = {
  perGate: 1000,       // gate n in a chain is worth n × 1,000
  chargeBonus: 1000,   // a gate threaded while charged adds this
  nitroPerGate: 1,
  nitroCap: 6,
  draftChargeSeconds: 2.4, // clean slipstream time to arm the next gate
  draftRangeM: 34,
  draftMinM: 5,
  draftLateralM: 4.6,
  missSlackM: 48,
};

export const CARS = [
  {
    id: 'cutter',
    name: 'CUTTER',
    number: 33,
    tag: 'STRAIGHT-LINE',
    top: 272,
    accel: 15.2,
    grip: 0.86,
    turn: 2.12,
    draft: 9,
    gateBonus: 0,
    length: 13,
    width: 5.2,
    hull: 'cutter',
    colour: '#f4c95d',
    accent: '#20d6c7',
    blurb: 'Long, low and quickest at the top end. The harbour straight is yours; the crane turns are not.',
  },
  {
    id: 'spray',
    name: 'SPRAY',
    number: 6,
    tag: 'POINT-AND-SQUIRT',
    top: 247,
    accel: 17.4,
    grip: 1.04,
    turn: 2.72,
    draft: 7,
    gateBonus: 0,
    length: 10.5,
    width: 5.6,
    hull: 'skiff',
    colour: '#39d2f4',
    accent: '#ff5d8f',
    blurb: 'A skiff built for tight quays. Turns inside the gate frames the big boats have to square up for.',
  },
  {
    id: 'tug',
    name: 'TUG',
    number: 19,
    tag: 'GRIP-AND-GRUNT',
    top: 258,
    accel: 14.1,
    grip: 1.14,
    turn: 1.95,
    draft: 8,
    gateBonus: 0.10,
    length: 13.5,
    width: 6.4,
    hull: 'tug',
    colour: '#ff7d3a',
    accent: '#f4e7c3',
    blurb: 'Wide fenders, enormous grip, and 10% more credits on every gate you bank. Slow in, fast out.',
  },
];

export const CAR_BY_ID = Object.fromEntries(CARS.map((c) => [c.id, c]));

export const PLAYER_NAME = 'HALYARD';

// Eleven rivals + HALYARD = a twelve-driver harbour.
// temperament drives the state machine, pace the corner/straight target.
export const RIVALS = [
  { id: 'mercy', name: 'MERCY', number: 11, colour: '#e4436d', hull: 'skiff', temperament: 'defender', pace: 0.989, lane: -2.6, points: 70 },
  { id: 'krait', name: 'KRAIT', number: 22, colour: '#7be36b', hull: 'cutter', temperament: 'aggressive', pace: 0.981, lane: 3.0, points: 64 },
  { id: 'drake', name: 'DRAKE', number: 64, colour: '#4ff0c8', hull: 'cutter', temperament: 'drafter', pace: 0.962, lane: -1.6, points: 58 },
  { id: 'brine', name: 'BRINE', number: 47, colour: '#ffd166', hull: 'skiff', temperament: 'drafter', pace: 0.958, lane: 4.2, points: 46 },
  { id: 'tamsin', name: 'TAMSIN', number: 9, colour: '#c78bff', hull: 'cutter', temperament: 'defender', pace: 0.951, lane: -3.8, points: 41 },
  { id: 'osprey', name: 'OSPREY', number: 3, colour: '#ff9a4d', hull: 'tug', temperament: 'aggressive', pace: 0.944, lane: 2.1, points: 39 },
  { id: 'hollis', name: 'HOLLIS', number: 5, colour: '#59a6ff', hull: 'tug', temperament: 'chaser', pace: 0.936, lane: 0.4, points: 34 },
  { id: 'sable', name: 'SABLE', number: 77, colour: '#b7c0d2', hull: 'cutter', temperament: 'aggressive', pace: 0.928, lane: 1.2, points: 29 },
  { id: 'meridian', name: 'MERIDIAN', number: 18, colour: '#dce6ff', hull: 'skiff', temperament: 'chaser', pace: 0.921, lane: 4.8, points: 25 },
  { id: 'lowry', name: 'LOWRY', number: 52, colour: '#ff6f4a', hull: 'tug', temperament: 'defender', pace: 0.912, lane: -2.0, points: 19 },
  { id: 'wick', name: 'WICK', number: 31, colour: '#ffe066', hull: 'skiff', temperament: 'chaser', pace: 0.903, lane: -4.4, points: 12 },
];

export const RIVAL_BY_ID = Object.fromEntries(RIVALS.map((r) => [r.id, r]));

export const CIRCUITS = [
  {
    id: 'moonwharf',
    name: 'MOONWHARF LOOP',
    district: 'INNER BASIN',
    laps: 3,
    gates: 6,
    blurb: 'One lap of the inner harbour: lighthouse turn, container quay, the swing bridge and the long moonlit mole.',
    purse: [15000, 9500, 7000, 5000, 4000, 3200, 2500, 2000, 1600, 1300, 1000, 800],
    gateFractions: [0.105, 0.245, 0.40, 0.555, 0.72, 0.875],
    gateLanes: [-3.6, 4.5, -5.0, 2.4, 5.0, -1.4],
  },
  {
    id: 'crane',
    name: 'CRANE REACH',
    district: 'CONTAINER TERMINAL',
    laps: 2,
    gates: 8,
    blurb: 'Eight gates in and out of the container stacks. Short, blind and relentless; the cranes never stop.',
    purse: [11000, 7200, 5400, 4000, 3200, 2600, 2100, 1700, 1400, 1100, 900, 700],
    gateFractions: [0.09, 0.21, 0.33, 0.45, 0.57, 0.69, 0.80, 0.91],
    gateLanes: [3.2, -3.8, 5.0, -1.6, 4.2, -4.8, 1.2, -2.8],
  },
  {
    id: 'mole',
    name: 'OUTER MOLE',
    district: 'BREAKWATER',
    laps: 2,
    gates: 5,
    blurb: 'Two laps of the outer breakwater. Five long gates, top speed for half a kilometre, the lighthouse coming at you.',
    purse: [13000, 8400, 6200, 4600, 3600, 2900, 2300, 1900, 1500, 1200, 950, 750],
    gateFractions: [0.14, 0.31, 0.49, 0.67, 0.85],
    gateLanes: [4.0, -4.2, 2.0, -5.0, 0.8],
  },
];

export const CIRCUIT_BY_ID = Object.fromEntries(CIRCUITS.map((c) => [c.id, c]));

// Three sector bests from the canonical lap; they add to 1:18.442 exactly.
export const SECTOR_BEST = [24818, 26704, 26920];
export const BEST_LAP_MS = 78442;
export const GHOST_LAP_MS = 78782; // ghost puts you 0.340 up before the last sector
export const TOP_SPEED_KMH = 291;

export const TUNING = [
  { id: 'engine', name: 'ENGINE', effect: '+3% TOP SPEED / LEVEL', base: 4200, step: 1300 },
  { id: 'handling', name: 'HANDLING', effect: '+3% GRIP / LEVEL', base: 3900, step: 1100 },
  { id: 'gatework', name: 'GATEWORK', effect: '+5% GATE CREDITS / LEVEL', base: 3500, step: 1200 },
];

export const PARTS = [
  { id: 'reed_valve', name: 'REED VALVE', effect: '+5% TOP SPEED', price: 9800, owned: true },
  { id: 'dock_tyres', name: 'DOCK TYRES', effect: '+6% GRIP', price: 7400, owned: true },
  { id: 'carbon_keel', name: 'CARBON KEEL', effect: '+4% ACCELERATION', price: 6800, owned: false },
  { id: 'beacon_lens', name: 'BEACON LENS', effect: '+12% GATE CREDITS', price: 11200, owned: false },
];

export const PART_BY_ID = Object.fromEntries(PARTS.map((p) => [p.id, p]));

export const CONTRACTS = [
  { id: 'night_haul', name: 'NIGHT HAUL', task: 'BANK A SIX-GATE CHAIN', pays: 6000 },
  { id: 'crane_run', name: 'CRANE RUN', task: 'THREAD FOUR GATES IN ONE LAP', pays: 3500 },
  { id: 'tight_turns', name: 'TIGHT TURNS', task: 'FINISH IN THE TOP THREE', pays: 4000 },
];

// One career snapshot; every screenshot is staged from this exact save.
export const SAVE_STATE = {
  credits: 18400,
  car: 'cutter',
  circuit: 'moonwharf',
  round: 4,
  rounds: 8,
  points: 74,
  tuning: { engine: 3, handling: 2, gatework: 1 },
  owned: ['reed_valve', 'dock_tyres'],
  contracts: { night_haul: 0, crane_run: 0, tight_turns: 0 },
};

// Canonical banked chain arithmetic for the race in the screenshots.
// Every lap threads all six gates; the draft arms one, two and three of them.
// 1+2+3+4+5+6 = 21,000, plus 1,000 per charged gate.
export const RACE_BANKS = [
  { lap: 1, gates: 6, charged: 1, credits: 22000, nitro: 6 },
  { lap: 2, gates: 6, charged: 2, credits: 23000, nitro: 6 },
  { lap: 3, gates: 6, charged: 3, credits: 24000, nitro: 6 },
];

export const FINISH_STATE = {
  position: 1,
  raceTimeMs: 242318,
  bestLapMs: BEST_LAP_MS,
  topSpeed: TOP_SPEED_KMH,
  banks: RACE_BANKS,
  gateCredits: RACE_BANKS.reduce((sum, b) => sum + b.credits, 0),
  purse: 15000,
  contractCredits: CONTRACTS.reduce((sum, c) => sum + c.pays, 0),
  feat: {
    id: 'moonlit_thread',
    name: 'MOONLIT THREAD',
    detail: 'Banked six lit gates in one lap without a miss.',
  },
  bestSectors: SECTOR_BEST,
  ghostLapMs: GHOST_LAP_MS,
  result: [
    { pos: 1, name: PLAYER_NAME, number: 33, gap: '—', pts: 25, player: true },
    { pos: 2, name: 'MERCY', number: 11, gap: '+1.418', pts: 18 },
    { pos: 3, name: 'KRAIT', number: 22, gap: '+4.902', pts: 15 },
    { pos: 4, name: 'BRINE', number: 47, gap: '+9.114', pts: 12 },
    { pos: 5, name: 'TAMSIN', number: 9, gap: '+12.660', pts: 10 },
    { pos: 6, name: 'DRAKE', number: 64, gap: '+15.208', pts: 8 },
    { pos: 7, name: 'OSPREY', number: 3, gap: '+19.440', pts: 6 },
    { pos: 8, name: 'HOLLIS', number: 5, gap: '+23.071', pts: 4 },
    { pos: 9, name: 'SABLE', number: 77, gap: '+27.318', pts: 2 },
    { pos: 10, name: 'MERIDIAN', number: 18, gap: '+31.006', pts: 1 },
    { pos: 11, name: 'LOWRY', number: 52, gap: '+35.542', pts: 0 },
    { pos: 12, name: 'WICK', number: 31, gap: '+40.119', pts: 0 },
  ],
  standings: [
    { pos: 1, name: PLAYER_NAME, number: 33, pts: 99, player: true, gained: 25 },
    { pos: 2, name: 'MERCY', number: 11, pts: 88, gained: 18 },
    { pos: 3, name: 'KRAIT', number: 22, pts: 79, gained: 15 },
    { pos: 4, name: 'DRAKE', number: 64, pts: 66, gained: 8 },
    { pos: 5, name: 'BRINE', number: 47, pts: 58, gained: 12 },
    { pos: 6, name: 'TAMSIN', number: 9, pts: 51, gained: 10 },
    { pos: 7, name: 'OSPREY', number: 3, pts: 45, gained: 6 },
    { pos: 8, name: 'HOLLIS', number: 5, pts: 38, gained: 4 },
    { pos: 9, name: 'SABLE', number: 77, pts: 31, gained: 2 },
    { pos: 10, name: 'MERIDIAN', number: 18, pts: 26, gained: 1 },
    { pos: 11, name: 'LOWRY', number: 52, pts: 19, gained: 0 },
    { pos: 12, name: 'WICK', number: 31, pts: 12, gained: 0 },
  ],
};

export const FINISH_WINNINGS =
  FINISH_STATE.gateCredits + FINISH_STATE.purse + FINISH_STATE.contractCredits;
export const FINISH_BALANCE = SAVE_STATE.credits + FINISH_WINNINGS;

export const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0];

// 1,000 × (1+…+n): the ladder printed on the cover.
export function chainValue(gates) {
  return (gates * (gates + 1) * GATE_RULES.perGate) / 2;
}

export function chainBank(gates, charged) {
  return chainValue(gates) + charged * GATE_RULES.chargeBonus;
}

export function formatTime(ms) {
  if (!Number.isFinite(ms) || ms < 0) ms = 0;
  const total = Math.floor(ms);
  const m = Math.floor(total / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const t = total % 1000;
  return `${m}:${String(s).padStart(2, '0')}.${String(t).padStart(3, '0')}`;
}

export function formatLap(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const t = Math.floor(ms % 1000);
  return `${m}:${String(s).padStart(2, '0')}.${String(t).padStart(3, '0')}`;
}

export function formatDelta(ms) {
  const sign = ms < 0 ? '−' : '+';
  const abs = Math.abs(ms);
  return `${sign}${(abs / 1000).toFixed(3)}`;
}

export function upgradeCost(tuningId, level) {
  const t = TUNING.find((x) => x.id === tuningId);
  if (!t) return 0;
  return t.base + (level - 1) * t.step;
}

export function effectiveStats(car, save) {
  const engineLevel = save.tuning.engine;
  const handlingLevel = save.tuning.handling;
  const gateLevel = save.tuning.gatework;
  const owned = new Set(save.owned);
  let topMul = 1 + 0.03 * (engineLevel - 1);
  let gripMul = 1 + 0.03 * (handlingLevel - 1);
  let accelMul = 1;
  let gateMul = 1 + 0.05 * (gateLevel - 1) + car.gateBonus;
  if (owned.has('reed_valve')) topMul *= 1.05;
  if (owned.has('dock_tyres')) gripMul *= 1.06;
  if (owned.has('carbon_keel')) accelMul *= 1.04;
  if (owned.has('beacon_lens')) gateMul *= 1.12;
  return {
    top: car.top * topMul,
    grip: car.grip * gripMul,
    accel: car.accel * accelMul,
    gateMul,
  };
}

export const TOWER_STATES = ['DEFENDING', 'AGGRESSIVE', 'DRAFTING', 'CHASING'];

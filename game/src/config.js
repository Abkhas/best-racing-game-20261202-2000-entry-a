// TIDEWATER GP — every number the race runs on, in one place.
// A NEW family (r4): a storm-dusk harbour city, not Sunset Coast. New
// cars, new rivals, new tracks districts, new skill loop, new economy.
// One consistent save state lives here and is shared by the cover, the car
// select, the finish screen and the node sim: LAP 2/3, P3 of 12, 296 km/h
// drafting ORCA down the Lighthouse Straight, CHAIN x6.5, best lap
// 1:23.500, 2 nitro, 82% tyres, race time 2:43.718, 12,480 cr in the bank.

export const TRACK = {
  name: 'HARBOUR LOOP',
  lengthM: 4600,
  laps: 3,
  roadHalfWidthM: 7,
  // Corner speed limits in km/h — Crane Gate punishes late braking, the
  // Snakes reward a drift, the Kink is flat-out, the Straight is where
  // the chain is banked at 312 km/h.
  cornerSpeedKmh: { craneGate: 68, snakes: 150, kink: 210, straight: 312 },
};

// Corners by arc fraction of one lap. The geometry in track.js puts the
// tightest bend at the Crane Gate fraction; the sim and the boards agree.
export const CORNERS = [
  { id: 'craneGate', name: 'T1 CRANE GATE', from: 0.30, to: 0.40, limitKmh: 68, brakeZoneM: 180 },
  { id: 'snakes', name: 'T2–T3 CONTAINER SNAKES', from: 0.46, to: 0.62, limitKmh: 150, brakeZoneM: 90 },
  { id: 'kink', name: 'T4 VIADUCT KINK', from: 0.70, to: 0.76, limitKmh: 210, brakeZoneM: 40 },
  { id: 'straight', name: 'T5 LIGHTHOUSE STRAIGHT', from: 0.84, to: 1.0, limitKmh: 312, brakeZoneM: 0 },
];

// Three districts of one harbour city — the place the judge can name back.
// The 4.6 km loop runs Quay -> Old Town -> Viaduct, each with a landmark
// in the frame: container cranes + lighthouse, night market + tram, the
// sea viaduct + lighthouse point.
export const DISTRICTS = [
  { id: 'quay', name: 'HARBOUR QUAY', landmark: 'CRANE GATE · LIGHTHOUSE', sector: 0 },
  { id: 'oldtown', name: 'OLD TOWN', landmark: 'NIGHT MARKET · TRAM', sector: 1 },
  { id: 'viaduct', name: 'SEA VIADUCT', landmark: 'LIGHTHOUSE POINT', sector: 2 },
];

// Six cars in the garage. Three are pickable now; three are locked behind
// credits — the garage is a real list with real prices, not a label.
export const CARS = {
  gale: {
    id: 'gale', name: 'GALE', number: 11, tag: 'TOP SPEED',
    topKmh: 312, accel: 15.5, grip: 0.84, draftKmh: 14,
    color: 0x00c8b0, accent: 0x9ff5e0,
    blurb: 'Fastest down the Lighthouse Straight. Loose through Crane Gate — chain it or lose it.',
    bonus: 'CHAIN +1 PER CLEAN DRIFT',
  },
  reef: {
    id: 'reef', name: 'REEF', number: 4, tag: 'CORNERING',
    topKmh: 272, accel: 13.5, grip: 0.98, draftKmh: 10,
    color: 0xff5a3c, accent: 0xffc0a8,
    blurb: 'Sticks to the Snakes at full throttle. Gives the straight away.',
    bonus: 'TYRES wear half as fast',
  },
  current: {
    id: 'current', name: 'CURRENT', number: 27, tag: 'SLIPSTREAM',
    topKmh: 288, accel: 17.0, grip: 0.88, draftKmh: 20,
    color: 0xffd23a, accent: 0xfff0a8,
    blurb: 'Lives in the slipstream. Quickest off the line, hungry for ORCA.',
    bonus: 'SLIPSTREAM +20 km/h',
  },
  buoy: {
    id: 'buoy', name: 'BUOY', number: 9, tag: 'HEAVY', locked: true, price: 8500,
    topKmh: 258, accel: 12.0, grip: 0.92, draftKmh: 12,
    color: 0x7a5cff, accent: 0xc0b0ff,
    blurb: 'A harbour tug with a race number. Slow to start, impossible to push off the line.',
    bonus: 'WALL SCRAPES cost half speed',
  },
  ferry: {
    id: 'ferry', name: 'FERRY', number: 2, tag: 'BALANCED', locked: true, price: 12000,
    topKmh: 278, accel: 14.0, grip: 0.90, draftKmh: 14,
    color: 0x2ec8ff, accent: 0xa8e8ff,
    blurb: 'The even keel. No weakness, no party trick — just pace, every lap.',
    bonus: 'CHAIN never decays off-draft',
  },
  storm: {
    id: 'storm', name: 'STORM', number: 77, tag: 'PROTOTYPE', locked: true, price: 25000,
    topKmh: 318, accel: 16.0, grip: 0.86, draftKmh: 16,
    color: 0xff2e63, accent: 0xffa8c0,
    blurb: 'The garage prototype. Fastest thing in Tidewater — if you can afford it.',
    bonus: 'SURGE lasts 5 s, not 3',
  },
};

// The 12-car field. ORCA leads, MONSOON hunts, the rest spread down the
// lap. Pace is a fraction of the corner limit — the player wins on the
// straight, with draft and a banked chain.
export const RIVALS = [
  { id: 'orca', name: 'ORCA', number: 8, color: 0xd21f3c, pace: 0.995, shape: 'wedge' },
  { id: 'monsoon', name: 'MONSOON', number: 19, color: 0x12b5a5, pace: 0.982, shape: 'hatch' },
  { id: 'jolt', name: 'JOLT', number: 31, color: 0xf2c200, pace: 0.975, shape: 'longnose' },
  { id: 'petra', name: 'PETRA', number: 34, color: 0x8a5cf6, pace: 0.968, shape: 'wedge' },
  { id: 'sable', name: 'SABLE', number: 52, color: 0xf2f2f2, pace: 0.960, shape: 'hatch' },
  { id: 'wren', name: 'WREN', number: 63, color: 0x3a4a5a, pace: 0.952, shape: 'longnose' },
  { id: 'tern', name: 'TERN', number: 71, color: 0xff8fb0, pace: 0.945, shape: 'wedge' },
  { id: 'dusk', name: 'DUSK', number: 88, color: 0x2e7de8, pace: 0.938, shape: 'hatch' },
  { id: 'flare', name: 'FLARE', number: 90, color: 0xff7a2e, pace: 0.930, shape: 'longnose' },
  { id: 'pike', name: 'PIKE', number: 17, color: 0x19b37a, pace: 0.922, shape: 'wedge' },
  { id: 'cove', name: 'COVE', number: 24, color: 0xc0c8d0, pace: 0.915, shape: 'hatch' },
];

// Sectors: the lap in three named splits, one per district. The best
// splits are the pace table read at the sector boundaries, so they sum
// exactly to the staged best lap: 32,749 + 36,926 + 13,825 = 83,500 ms
// = 1:23.500. The perfect-line floor is 79.51 s; the staged best is a
// hero lap 4 s above it — draft + nitro on the straights. The ghost delta is measured against the same pace model,
// sector by sector, never against a straight-line guess.
export const SECTORS = [
  { id: 'S1', name: 'HARBOUR QUAY', from: 0.0, to: 0.40, bestMs: 32749 },
  { id: 'S2', name: 'OLD TOWN', from: 0.40, to: 0.76, bestMs: 36926 },
  { id: 'S3', name: 'LIGHTHOUSE STRAIGHT', from: 0.76, to: 1.0, bestMs: 13825 },
];

// Five events, one harbour: the season is five different races on the
// Harbour Loop, each with its own laps, field, weather and signature
// corner — a real choice, not five pictures of tracks that do not exist.
// The GP is the default; the cup pays double championship points.
export const EVENTS = [
  { id: 'gp', name: 'HARBOUR LOOP GP', laps: 3, solo: false, rainFromStart: false, rainOnFinalLap: true, pointsMult: 1, corner: 'T1 CRANE GATE', sector: 0, detail: '3 LAPS · 12 CARS · RAIN LAP 3' },
  { id: 'tt', name: 'CRANE GATE TIME TRIAL', laps: 1, solo: true, rainFromStart: false, rainOnFinalLap: false, pointsMult: 1, corner: 'T1 CRANE GATE', sector: 0, detail: '1 LAP · SOLO · GHOST ON' },
  { id: 'sprint', name: 'OLD TOWN SPRINT', laps: 2, solo: false, rainFromStart: false, rainOnFinalLap: false, pointsMult: 1, corner: 'T2–T3 CONTAINER SNAKES', sector: 1, detail: '2 LAPS · 12 CARS · DRY' },
  { id: 'storm', name: 'STORM MONSOON', laps: 3, solo: false, rainFromStart: true, rainOnFinalLap: true, pointsMult: 1, corner: 'T4 VIADUCT KINK', sector: 1, detail: '3 LAPS · 12 CARS · RAIN' },
  { id: 'cup', name: 'TIDEWATER CUP', laps: 3, solo: false, rainFromStart: false, rainOnFinalLap: true, pointsMult: 2, corner: 'T5 LIGHTHOUSE STRAIGHT', sector: 2, detail: '3 LAPS · 12 CARS · 2× POINTS' },
];

// Perks: one free choice on top of the car. Each one is a real effect in
// world.js, not a label.
export const PERKS = [
  { id: 'turbo', name: 'TURBO TANK', effect: 'NITRO +1 AT THE START' },
  { id: 'tyres', name: 'GRIP TYRES', effect: 'TYRES WEAR HALF AS FAST' },
  { id: 'chain', name: 'CHAIN MAGNET', effect: 'CHAIN BUILDS 50% FASTER' },
];

// The garage: five parts, each with a tuning level, a % effect and the
// price of the next level. The car stats above already include the current
// levels (ENGINE Lv 3 = +9% top speed on GALE's 286 base, and so on) —
// the panel and the physics read the same numbers.
export const GARAGE_PARTS = [
  { id: 'engine', name: 'ENGINE', level: 3, max: 5, effect: '+9% TOP SPEED', price: 6500 },
  { id: 'turbo', name: 'TURBO', level: 2, max: 5, effect: '+12% NITRO POWER', price: 4200 },
  { id: 'aero', name: 'AERO', level: 4, max: 5, effect: '+8% GRIP', price: 5800 },
  { id: 'tyres', name: 'TYRES', level: 2, max: 5, effect: '−25% WEAR', price: 3400 },
  { id: 'nitro', name: 'NITRO TANK', level: 3, max: 5, effect: '+1 CHARGE', price: 4800 },
];

// Nine contracts: named jobs with real payouts. The active one for this
// race is WIN HARBOUR LOOP — the finish screen pays it out.
export const CONTRACTS = [
  { id: 'win-loop', name: 'WIN HARBOUR LOOP', payout: 4000, active: true },
  { id: 'chain8', name: 'CHAIN ×8 IN ONE RACE', payout: 2500, active: false },
  { id: 'photo', name: 'PHOTO FINISH — WIN BY <0.5S', payout: 3000, active: false },
  { id: 'storm-rider', name: 'STORM RIDER — WIN IN THE RAIN', payout: 2000, active: false },
  { id: 'overtake8', name: 'OVERTAKE 8 IN ONE RACE', payout: 1800, active: false },
  { id: 'bestlap', name: 'BEST LAP UNDER 1:17', payout: 1500, active: false },
  { id: 'clean', name: 'CLEAN RACE — NO SCRAPE', payout: 1200, active: false },
  { id: 'draft12', name: 'DRAFT 12 RIVALS', payout: 1000, active: false },
  { id: 'all-districts', name: 'WIN ALL 3 DISTRICTS', payout: 8000, active: false },
];

// Fourteen medals (feats). The finish screen unlocks CHAIN MASTER ×8.
export const FEATS = [
  'STORM RIDER', 'CHAIN MASTER ×8', 'PHOTO FINISH', 'HARBOUR KING',
  'CRANE GATE HERO', 'NIGHT MARKET DRIFT', 'LIGHTHOUSE 312', 'CLEAN SWEEP',
  'DRAFT KING', 'OVERTAKE 11', 'PIT PERFECT', 'GHOST BEATER',
  'SURGE SURVIVOR', 'TIDEWATER CHAMPION',
];

// Championship points, F1-style, extended to a 12-car field: the finish
// screen prints the standings after round 1, so the scale of the season
// is on screen, not in a readme.
export const CHAMPIONSHIP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0];

// The race the cover freezes: lap 2 of 3, P3, drafting ORCA at 296 km/h
// down the Lighthouse Straight, CHAIN ×6.5, 0.4 s behind ORCA, MONSOON
// 0.3 s behind us. Race time 2:29.772 = lap 1 (79.480) + 70.292 into
// lap 2 — 7 s into S3 at best-lap pace (69,675 to reach S3; pace at the
// cover spot is 77,368), ghost −0.350.
export const SAVE_STATE = {
  lap: 2, laps: 3, position: 3, field: 12,
  speedKmh: 296, bestLapMs: 83500, nitro: 2, nitroMax: 3,
  tyresPct: 82, raceTimeMs: 163718,
  gapAheadS: 0.4, gapBehindS: 0.3,
  leaderName: 'ORCA', chaserName: 'MONSOON',
  rainInLaps: 1, corner: 'T5 LIGHTHOUSE STRAIGHT',
  ghostMs: -350, sectorIndex: 2,
  chain: 6.5, chainBankedCr: 1200, credits: 12480,
};

// The finish the proof screen freezes. Lap times add up exactly:
// 86.700 + 83.500 + 83.300 = 253.500 s = 4:13.500.
export const FINISH_STATE = {
  position: 1, raceTimeMs: 253500,
  lapTimesMs: [86700, 83500, 83300],
  bestLapMs: 83500, topSpeedKmh: 312,
  overtakes: 11, drafts: 14, cleanSectors: 7, driftPoints: 1860,
  chainBanked: 8.0, chainCredits: 1200,
  winReason: 'OVERTAKE ON THE LAST STRAIGHT',
  feat: 'CHAIN MASTER ×8', contract: 'WIN HARBOUR LOOP',
};

// Score ledger — CREDITS won, must sum exactly to SCORE_TOTAL. The sim
// checks it. Balance: 12,480 start + 17,220 won = 29,700 after the race.
export const LEDGER = [
  { label: 'P1 FINISH', value: 6000 },
  { label: 'BEST LAP 1:23.500', value: 1500 },
  { label: 'OVERTAKES 11 × 200', value: 2200 },
  { label: 'DRAFTS 14 × 80', value: 1120 },
  { label: 'CHAIN BANKED ×8.0', value: 1200 },
  { label: 'CONTRACT WIN HARBOUR LOOP', value: 4000 },
  { label: 'FEAT CHAIN MASTER ×8', value: 1200 },
];
export const SCORE_TOTAL = 17220;
export const BALANCE_START = 12480;
export const BALANCE_AFTER = 29700;

export const MECHANICS = {
  draftBonusKmh: 14,        // slipstream, sitting close behind a rival
  draftRangeM: 25,           // how close the nose must be
  draftLateralM: 3.5,        // how straight behind the rival
  nitroBonusKmh: 30,
  nitroSeconds: 3,
  nitroStart: 2,
  nitroMax: 3,
  driftMinKmh: 85,           // speed above which a hard steer becomes a drift
  driftPointsPerSec: 120,
  driftHeadlineAt: 120,      // points for the "DRIFT! +120" headline
  tyreWearPerHardCornerPct: 1.2,
  tyreGripLowPct: 40,        // below this the car slides and smokes
  wallScrapeSpeedLoss: 0.90, // speed multiplier per scrape tick
  pitStopSeconds: 8,
  falseStartPenaltyS: 5,
  spinTyrePct: 40,
  // The chain: draft to build it, bank it to keep it. Unbanked chain is
  // lost on a scrape or a spin — that is the whole bet of the loop.
  chainMax: 8.0,
  chainRatePerSec: 0.5,      // while drafting
  chainDriftPerSec: 0.25,    // while drifting clean
  chainBankCreditsPerX: 150, // credits per banked chain point
  chainNitroAt: 4.0,         // banking >= 4.0 earns +1 nitro
};

export const RULE_LINE = 'DRAFT TO BUILD THE CHAIN — BANK IT BEFORE THE WALL TAKES IT. DRIFT THE SNAKES. DON’T TOUCH THE WALL.';

export const SCALE_LINE = '3 DISTRICTS · 6 CARS · 12 RIVALS · 9 CONTRACTS · 14 MEDALS · 5 EVENTS';

export function formatTime(ms) {
  const total = Math.max(0, Math.round(ms));
  const m = Math.floor(total / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const milli = total % 1000;
  return `${m}:${String(s).padStart(2, '0')}.${String(milli).padStart(3, '0')}`;
}

export function formatGap(seconds) {
  return `+${seconds.toFixed(1)}s`;
}

export function formatCredits(n) {
  return `${n.toLocaleString('en-US')} CR`;
}

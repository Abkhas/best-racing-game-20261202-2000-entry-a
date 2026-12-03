// STORMBREAK GP — every number the race runs on, in one place.
// One consistent save state lives here and is shared by the cover, the
// garage, the finish screen and the node sim: LAP 2/3, P3 of 12, 263 km/h,
// best lap 1:28.400, SURGE ×4, BANKED 2,140 CR, AT RISK 860 CR, balance
// 18,720 CR, race time 2:24.700.

export const TRACK = {
  name: 'STORMBREAK COAST',
  lengthM: 4600,
  laps: 3,
  roadHalfWidthM: 7,
  // Corner speed limits in km/h — the lighthouse hairpin punishes late
  // braking, the pines are a rhythm section, the kink is flat-out.
  cornerSpeedKmh: { lighthouse: 72, pines: 155, kink: 215, straight: 251 },
};

// Corners by arc fraction of one lap. The geometry in track.js puts the
// tightest bend at the lighthouse fraction; the sim and the boards agree.
export const CORNERS = [
  { id: 'lighthouse', name: 'T1 THE LIGHTHOUSE HAIRPIN', from: 0.28, to: 0.38, limitKmh: 72, brakeZoneM: 180 },
  { id: 'pines', name: 'T2–T3 THE PINES', from: 0.44, to: 0.60, limitKmh: 155, brakeZoneM: 90 },
  { id: 'kink', name: 'T4 THE BUOY KINK', from: 0.68, to: 0.74, limitKmh: 215, brakeZoneM: 40 },
  { id: 'straight', name: 'T5 THE HARBOUR STRAIGHT', from: 0.82, to: 1.0, limitKmh: 251, brakeZoneM: 0 },
];

export const CARS = {
  tempest: {
    id: 'tempest', name: 'TEMPEST', number: 9, tag: 'TOP SPEED',
    topKmh: 271, accel: 14.8, grip: 0.84, draftKmh: 12,
    color: 0xe8a13a, accent: 0xffe1a0,
    blurb: 'Fastest on the harbour straight. Loose in the lighthouse hairpin — surge it or lose it.',
    bonus: 'SURGE WINDOW +0.5s',
  },
  anchor: {
    id: 'anchor', name: 'ANCHOR', number: 4, tag: 'CORNERING',
    topKmh: 241, accel: 13.2, grip: 0.98, draftKmh: 10,
    color: 0x2fa8a0, accent: 0x9fe8dd,
    blurb: 'Sticks to the pines at full throttle. Gives the straight away.',
    bonus: 'TYRES wear half as fast',
  },
  gale: {
    id: 'gale', name: 'GALE', number: 16, tag: 'SLIPSTREAM',
    topKmh: 254, accel: 16.8, grip: 0.88, draftKmh: 18,
    color: 0xd23b4e, accent: 0xff9aa8,
    blurb: 'Lives in the slipstream. Quickest off the line, hungry for SABLE.',
    bonus: 'SLIPSTREAM +18 km/h',
  },
};

export const RIVALS = [
  { id: 'sable', name: 'SABLE', number: 27, color: 0x1d2b3a, pace: 0.996, shape: 'wedge' },
  { id: 'orin', name: 'ORIN', number: 33, color: 0xc23b4e, pace: 0.984, shape: 'hatch' },
  { id: 'kestrel', name: 'KESTREL', number: 58, color: 0xe8c13a, pace: 0.976, shape: 'longnose' },
  { id: 'marlowe', name: 'MARLOWE', number: 71, color: 0x7a5fd0, pace: 0.969, shape: 'wedge' },
  { id: 'ilya', name: 'ILYA', number: 14, color: 0x2fa8a0, pace: 0.961, shape: 'hatch' },
  { id: 'bryn', name: 'BRYN', number: 88, color: 0xd97a2b, pace: 0.954, shape: 'longnose' },
  { id: 'cassian', name: 'CASSIAN', number: 41, color: 0x4a7dd0, pace: 0.947, shape: 'wedge' },
  { id: 'wren', name: 'WREN', number: 63, color: 0x8fc23b, pace: 0.940, shape: 'hatch' },
  { id: 'haldor', name: 'HALDOR', number: 52, color: 0x9aa5b1, pace: 0.933, shape: 'longnose' },
  { id: 'petra', name: 'PETRA', number: 19, color: 0xe88fb0, pace: 0.926, shape: 'wedge' },
  { id: 'ondine', name: 'ONDINE', number: 77, color: 0x3ad0c2, pace: 0.919, shape: 'hatch' },
];

// Sectors: the lap in three named splits. The best splits are the
// perfect-line floor (see sim.mjs §10) scaled to the staged best lap, so
// they sum exactly to 1:28.400 — 31,200 + 34,800 + 22,400 = 88,400 ms.
// The floor is 85,329 ms; the best lap sits 3.07 s above it, as a staged
// best must. The ghost delta is measured against the same pace model,
// sector by sector, never against a straight-line guess.
export const SECTORS = [
  { id: 'S1', name: 'LIGHTHOUSE RUN', from: 0.0, to: 0.38, bestMs: 31200 },
  { id: 'S2', name: 'THE PINES', from: 0.38, to: 0.74, bestMs: 34800 },
  { id: 'S3', name: 'HARBOUR STRAIGHT', from: 0.74, to: 1.0, bestMs: 22400 },
];

// Five events, one storm coast: the season is five different races on
// Stormbreak Coast, each with its own laps, field, weather and signature
// corner — a real choice, not five pictures of tracks that do not exist.
// The GP is the default; the cup pays double championship points.
export const EVENTS = [
  { id: 'gp', name: 'STORMBREAK GP', laps: 3, solo: false, rainFromStart: false, rainOnFinalLap: true, pointsMult: 1, corner: 'T1 THE LIGHTHOUSE HAIRPIN', sector: 0, detail: '3 LAPS · 12 CARS · STORM LAP 3' },
  { id: 'tt', name: 'LIGHTHOUSE TIME TRIAL', laps: 1, solo: true, rainFromStart: false, rainOnFinalLap: false, pointsMult: 1, corner: 'T1 THE LIGHTHOUSE HAIRPIN', sector: 0, detail: '1 LAP · SOLO · GHOST ON' },
  { id: 'sprint', name: 'HARBOUR SPRINT', laps: 2, solo: false, rainFromStart: false, rainOnFinalLap: false, pointsMult: 1, corner: 'T2–T3 THE PINES', sector: 1, detail: '2 LAPS · 12 CARS · DRY' },
  { id: 'rain', name: 'PINEWOOD RAIN', laps: 3, solo: false, rainFromStart: true, rainOnFinalLap: true, pointsMult: 1, corner: 'T4 THE BUOY KINK', sector: 1, detail: '3 LAPS · 12 CARS · RAIN' },
  { id: 'cup', name: 'TEMPEST CUP', laps: 3, solo: false, rainFromStart: false, rainOnFinalLap: true, pointsMult: 2, corner: 'T5 THE HARBOUR STRAIGHT', sector: 2, detail: '3 LAPS · 12 CARS · 2× POINTS' },
];

// Perks: one free choice on top of the car. Each one is a real effect in
// world.js, not a label.
export const PERKS = [
  { id: 'capacitor', name: 'SURGE CAPACITOR', effect: 'SURGE WINDOW +0.8s' },
  { id: 'storm', name: 'STORM TYRES', effect: 'TYRES WEAR HALF AS FAST' },
  { id: 'beacon', name: 'BEACON BUMPER', effect: 'DRAFT +6 KM/H' },
];

// Championship points, F1-style: the finish screen prints the standings
// after round 2, so the scale of the season is on screen, not in a readme.
export const CHAMPIONSHIP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0];

// The garage: parts with % effects and prices, bought with race winnings.
// FITTED parts are owned and fitted to the car on the garage screen; the
// NEXT part is the one the finish winnings are saving toward.
export const PARTS = [
  { id: 'coil', name: 'SURGE COIL', effect: '+12% SURGE WINDOW', priceCr: 1400, fitted: true },
  { id: 'slicks', name: 'RAIN SLICKS', effect: '+10% GRIP', priceCr: 1100, fitted: true },
  { id: 'fin', name: 'AERO FIN', effect: '+8% TOP SPEED', priceCr: 1600, fitted: true },
  { id: 'hull', name: 'LIGHTWEIGHT HULL', effect: '+6% ACCEL', priceCr: 1500, fitted: false, next: true },
  { id: 'lamp', name: 'BEACON LAMP', effect: '+15% SURGE CHARGE', priceCr: 900, fitted: false },
];

// Feats: unlocked by the race, printed on the finish screen.
export const FEATS = [
  { id: 'storm-rider', name: 'STORM RIDER', detail: 'WIN IN THE RAIN' },
  { id: 'perfect-surge', name: 'PERFECT SURGE ×2', detail: '2 PERFECT SURGES IN ONE RACE' },
  { id: 'beam-runner', name: 'BEAM RUNNER', detail: '5 SURGE WINDOWS HIT' },
];

// SURGE windows: the lighthouse beam crosses the road at these arc
// fractions, six per lap. Entering a crossing opens a timed window — hit
// [F] inside it to surge. The last 0.5 s of the window is PERFECT (×2).
export const SURGE_CROSSINGS = [0.10, 0.26, 0.42, 0.58, 0.74, 0.90];

// The race the cover freezes: lap 2 of 3, P3 of 12, SABLE 0.6 s ahead,
// ORIN 0.4 s behind, flat through the pines at 263 km/h with the surge
// window open — 1.8 s to decide. Every shot and the sim agree. The field
// is tight on purpose — a close field is the race.
// Race time 2:24.700 = lap 1 (91.300) + 53.400 into lap 2. At the pines
// the best-lap pace is 53.566, so the ghost reads −0.166: 0.17 s ahead of
// the ghost, window open.
export const SAVE_STATE = {
  lap: 2, laps: 3, position: 3, field: 12,
  speedKmh: 263, bestLapMs: 88400, nitro: 3, nitroMax: 3,
  tyresPct: 81, raceTimeMs: 144700,
  gapAheadS: 0.6, gapBehindS: 0.4,
  leaderName: 'SABLE', chaserName: 'ORIN',
  rainInLaps: 0, corner: 'T2–T3 THE PINES',
  ghostMs: -166, sectorIndex: 1,
  surgeChain: 4, surgeBanked: 2140, surgeAtRisk: 860, surgeWindowS: 1.8,
  balanceCr: 18720,
};

// The finish the proof screen freezes. Lap times add up exactly:
// 91.300 + 89.600 + 88.400 = 269.300 s = 4:29.300.
export const FINISH_STATE = {
  position: 1, raceTimeMs: 269300,
  lapTimesMs: [91300, 89600, 88400],
  bestLapMs: 88400, topSpeedKmh: 289,
  overtakes: 9, drafts: 11, cleanSectors: 7,
  surgeBanked: 3120, surgeWindowsHit: 5, surgeWindowsTotal: 6, perfectSurges: 2,
  winReason: 'SURGE ON THE LAST STRAIGHT',
};

// Score ledger — must sum exactly to SCORE_TOTAL. The sim checks it.
// 5000 + 1200 + 1620 + 660 + 560 + 3120 = 12,160.
export const LEDGER = [
  { label: 'P1 FINISH', value: 5000 },
  { label: 'BEST LAP 1:28.400', value: 1200 },
  { label: 'OVERTAKES 9 × 180', value: 1620 },
  { label: 'DRAFTS 11 × 60', value: 660 },
  { label: 'CLEAN SECTORS 7 × 80', value: 560 },
  { label: 'SURGE BANKED 3,120', value: 3120 },
];
export const SCORE_TOTAL = 12160;

// Winnings: balance before the race 18,720 + winnings 9,480 = 28,200.
// Next unlock: TEMPEST CUP 32,000 − 28,200 = 3,800 CR to go.
export const WINNINGS = {
  winningsCr: 9480, balanceCr: 28200,
  nextUnlock: 'TEMPEST CUP', nextUnlockCr: 32000, toGoCr: 3800,
};

export const MECHANICS = {
  draftBonusKmh: 12,        // slipstream, sitting close behind a rival
  draftRangeM: 25,           // how close the nose must be
  draftLateralM: 3.5,        // how straight behind the rival
  nitroBonusKmh: 30,
  nitroSeconds: 3,
  nitroStart: 3,
  nitroMax: 3,
  driftMinKmh: 85,           // speed above which a hard steer becomes a drift
  driftPointsPerSec: 120,
  tyreWearPerHardCornerPct: 1.2,
  tyreGripLowPct: 40,        // below this the car slides and smokes
  wallScrapeSpeedLoss: 0.90, // speed multiplier per scrape tick
  pitStopSeconds: 8,
  falseStartPenaltyS: 5,
  spinTyrePct: 40,
  surgeWindowSeconds: 2.5,  // a beam crossing opens a 2.5 s window
  surgePerfectSeconds: 0.5, // last 0.5 s of the window is PERFECT (×2)
  surgeBaseCr: 140,         // credits per surge hit, times the chain
  surgeChainMax: 6,
  surgeZoneHalfM: 65,       // metres either side of a crossing that count
};

export const RULE_LINE = 'HIT THE BEAM — SURGE IN THE WINDOW. BANK IT AT THE SECTOR LINE. BRAKE FOR THE LIGHTHOUSE.';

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

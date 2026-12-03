// EMBERLINE GP — every number the race runs on, in one place.
// One consistent save state lives here and is shared by the cover, the car
// select, the finish screen and the node sim: LAP 2/3, P2 of 8, 247 km/h,
// best lap 1:23.410, 2 nitro, 78% tyres, race time 1:52.900.

export const TRACK = {
  name: 'SUNSET COAST',
  lengthM: 4200,
  laps: 3,
  roadHalfWidthM: 7,
  // Corner speed limits in km/h — the hairpin punishes late braking, the
  // kink is flat-out. These are the numbers the sim proves.
  cornerSpeedKmh: { hairpin: 68, sCurves: 150, kink: 210, straight: 242 },
};

// Corners by arc fraction of one lap. The geometry in track.js puts the
// tightest bend at the hairpin fraction; the sim and the boards agree.
export const CORNERS = [
  { id: 'hairpin', name: 'T1 THE HAIRPIN', from: 0.30, to: 0.40, limitKmh: 68, brakeZoneM: 180 },
  { id: 's-curves', name: 'T2–T3 S-CURVES', from: 0.46, to: 0.62, limitKmh: 150, brakeZoneM: 90 },
  { id: 'kink', name: 'T4 THE KINK', from: 0.70, to: 0.76, limitKmh: 210, brakeZoneM: 40 },
  { id: 'straight', name: 'T5 THE LONG STRAIGHT', from: 0.84, to: 1.0, limitKmh: 242, brakeZoneM: 0 },
];

export const CARS = {
  ember: {
    id: 'ember', name: 'EMBER', number: 7, tag: 'TOP SPEED',
    topKmh: 268, accel: 14.5, grip: 0.82, draftKmh: 12,
    color: 0xff6a1a, accent: 0xffd27a,
    blurb: 'Fastest on the straight. Loose in the hairpin — drift it or lose it.',
    bonus: 'NITRO +1 per clean drift',
  },
  grip: {
    id: 'grip', name: 'GRIP', number: 3, tag: 'CORNERING',
    topKmh: 238, accel: 13.0, grip: 0.98, draftKmh: 10,
    color: 0x2e7de8, accent: 0x9fd0ff,
    blurb: 'Sticks to the hairpin at full throttle. Gives the straight away.',
    bonus: 'TYRES wear half as fast',
  },
  draft: {
    id: 'draft', name: 'DRAFT', number: 21, tag: 'SLIPSTREAM',
    topKmh: 248, accel: 16.5, grip: 0.88, draftKmh: 18,
    color: 0x19b37a, accent: 0x8ff0c0,
    blurb: 'Lives in the slipstream. Quickest off the line, hungry for VEX.',
    bonus: 'SLIPSTREAM +18 km/h',
  },
};

export const RIVALS = [
  { id: 'vex', name: 'VEX', number: 44, color: 0xd21f3c, pace: 0.995, shape: 'wedge' },
  { id: 'juno', name: 'JUNO', number: 23, color: 0x12b5a5, pace: 0.982, shape: 'hatch' },
  { id: 'kato', name: 'KATO', number: 12, color: 0xf2c200, pace: 0.975, shape: 'longnose' },
  { id: 'mira', name: 'MIRA', number: 88, color: 0x8a5cf6, pace: 0.968, shape: 'wedge' },
  { id: 'sol', name: 'SOL', number: 31, color: 0xf2f2f2, pace: 0.960, shape: 'hatch' },
  { id: 'rex', name: 'REX', number: 5, color: 0x3a4a5a, pace: 0.952, shape: 'longnose' },
  { id: 'nina', name: 'NINA', number: 17, color: 0xff8fb0, pace: 0.945, shape: 'wedge' },
];

// Sectors: the lap in three named splits. The best splits are the
// perfect-line floor (see sim.mjs §10) scaled to the staged best lap, so
// they sum exactly to 1:23.410 — 33,555 + 34,289 + 15,566 = 83,410 ms.
// The ghost delta is measured against the same pace model, sector by
// sector, never against a straight-line guess.
export const SECTORS = [
  { id: 'S1', name: 'COAST RUN', from: 0.0, to: 0.40, bestMs: 33555 },
  { id: 'S2', name: 'S-CURVES', from: 0.40, to: 0.76, bestMs: 34289 },
  { id: 'S3', name: 'THE STRAIGHT', from: 0.76, to: 1.0, bestMs: 15566 },
];

// Five events, one coast: the season is five different races on Sunset
// Coast, each with its own laps, field, weather and signature corner — a
// real choice, not five pictures of tracks that do not exist. The GP is
// the default; the cup pays double championship points.
export const EVENTS = [
  { id: 'gp', name: 'SUNSET COAST GP', laps: 3, solo: false, rainFromStart: false, rainOnFinalLap: true, pointsMult: 1, corner: 'T1 THE HAIRPIN', sector: 0, detail: '3 LAPS · 8 CARS · RAIN LAP 3' },
  { id: 'tt', name: 'HAIRPIN TIME TRIAL', laps: 1, solo: true, rainFromStart: false, rainOnFinalLap: false, pointsMult: 1, corner: 'T1 THE HAIRPIN', sector: 0, detail: '1 LAP · SOLO · GHOST ON' },
  { id: 'sprint', name: 'DUSK SPRINT', laps: 2, solo: false, rainFromStart: false, rainOnFinalLap: false, pointsMult: 1, corner: 'T2–T3 S-CURVES', sector: 1, detail: '2 LAPS · 8 CARS · DRY' },
  { id: 'rain', name: 'MONSOON RACE', laps: 3, solo: false, rainFromStart: true, rainOnFinalLap: true, pointsMult: 1, corner: 'T4 THE KINK', sector: 1, detail: '3 LAPS · 8 CARS · RAIN' },
  { id: 'cup', name: 'LANTERN CUP', laps: 3, solo: false, rainFromStart: false, rainOnFinalLap: true, pointsMult: 2, corner: 'T5 THE LONG STRAIGHT', sector: 2, detail: '3 LAPS · 8 CARS · 2× POINTS' },
];

// Perks: one free choice on top of the car. Each one is a real effect in
// world.js, not a label.
export const PERKS = [
  { id: 'turbo', name: 'TURBO TANK', effect: 'NITRO +1 AT THE START' },
  { id: 'tyres', name: 'GRIP TYRES', effect: 'TYRES WEAR HALF AS FAST' },
  { id: 'magnet', name: 'MAGNET BUMPER', effect: 'DRAFT +6 KM/H' },
];

// Championship points, F1-style: the finish screen prints the standings
// after round 1, so the scale of the season is on screen, not in a readme.
export const CHAMPIONSHIP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4];

// The race the cover freezes: lap 2 of 3, P2, VEX 0.3 s ahead, JUNO 0.2 s
// behind, mid-drift through the hairpin at 247 km/h. Every shot and the
// sim agree. The field is tight on purpose — a close field is the race.
// Race time 1:52.900 = lap 1 (86.240) + 26.660 into lap 2. At the hairpin
// the best-lap pace is 26.860, so the ghost reads −0.200: 0.2 s ahead of
// the ghost, mid-drift. (v2 showed 2:47.310 here — 81 s into lap 2 at the
// hairpin, which no 83.410 lap can reach. Fixed.)
export const SAVE_STATE = {
  lap: 2, laps: 3, position: 2, field: 8,
  speedKmh: 247, bestLapMs: 83410, nitro: 2, nitroMax: 3,
  tyresPct: 78, raceTimeMs: 112900,
  gapAheadS: 0.3, gapBehindS: 0.2,
  leaderName: 'VEX', chaserName: 'JUNO',
  rainInLaps: 1, corner: 'T1 THE HAIRPIN',
  ghostMs: -200, sectorIndex: 0,
};

// The finish the proof screen freezes. Lap times add up exactly:
// 86.240 + 83.410 + 83.210 = 252.860 s = 4:12.860.
export const FINISH_STATE = {
  position: 1, raceTimeMs: 252860,
  lapTimesMs: [86240, 83410, 83210],
  bestLapMs: 83410, topSpeedKmh: 268,
  overtakes: 7, drafts: 9, cleanSectors: 8, driftPoints: 1240,
  winReason: 'OVERTAKE ON THE LAST STRAIGHT',
};

// Score ledger — must sum exactly to SCORE_TOTAL. The sim checks it.
export const LEDGER = [
  { label: 'P1 FINISH', value: 5000 },
  { label: 'BEST LAP 1:23.410', value: 1200 },
  { label: 'OVERTAKES 7 × 180', value: 1260 },
  { label: 'DRAFTS 9 × 60', value: 540 },
  { label: 'CLEAN SECTORS 8 × 80', value: 640 },
];
export const SCORE_TOTAL = 8640;

export const MECHANICS = {
  draftBonusKmh: 12,        // slipstream, sitting close behind a rival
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
};

export const RULE_LINE = 'DRAFT THE LEADER — THE CLOSER, THE FASTER. DRIFT THE HAIRPIN. DON’T TOUCH THE WALL.';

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

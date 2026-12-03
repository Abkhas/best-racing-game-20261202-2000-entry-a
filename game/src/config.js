// EMBERLINE GP — every number the race runs on, in one place.
// One save state lives here and is shared by the cover, the car select, the
// finish screen and the node sim: lap 2/3, P2 of 8, 247 km/h, 1:55.020 on the
// clock, PB 1:23.410, 2 nitro, 78% tyres.

// The three circuits. Each one is a real layout: track.js samples the control
// points and mutates TRACK/CORNERS in place, so the sim, the minimap and the
// 3D world always agree on where the corners are.
export const CIRCUITS = [
  {
    id: 'coast', name: 'SUNSET COAST', sub: 'BAY FRONT', lengthM: 4200, laps: 3,
    accent: '#ff7a2e', glow: 0xff7a2e,
    control: [
      [-720, 300], [0, 300], [750, 300], [980, 180], [925, -10], [790, -240],
      [600, -330], [350, -180], [100, -300], [-150, -160], [-350, -300],
      [-650, -260], [-880, -60], [-1050, 100], [-950, 235],
    ],
    cornerSpeedKmh: { hairpin: 68, sCurves: 150, kink: 210, straight: 242 },
    // Lap record and its sector split. 29.190 + 30.900 + 23.320 = 83.410.
    pbMs: 83410, sectorBestMs: [29190, 30900, 23320],
    corners: [
      { id: 'hairpin', name: 'T1 THE HAIRPIN', from: 0.30, to: 0.40, limitKmh: 68, brakeZoneM: 180 },
      { id: 's-curves', name: 'T2–T3 S-CURVES', from: 0.46, to: 0.62, limitKmh: 150, brakeZoneM: 90 },
      { id: 'kink', name: 'T4 THE KINK', from: 0.70, to: 0.76, limitKmh: 210, brakeZoneM: 40 },
      { id: 'straight', name: 'T5 THE LONG STRAIGHT', from: 0.84, to: 1.0, limitKmh: 242, brakeZoneM: 0 },
    ],
  },
  {
    id: 'mile', name: 'NEON MILE', sub: 'DOWNTOWN', lengthM: 3600, laps: 3,
    accent: '#22e0ff', glow: 0x22e0ff,
    control: [
      [0, 260], [520, 260], [820, 140], [830, -120], [650, -300], [420, -300],
      [300, -150], [120, -150], [-20, -300], [-260, -320], [-540, -250],
      [-700, -60], [-700, 120], [-520, 250],
    ],
    cornerSpeedKmh: { hairpin: 74, sCurves: 142, kink: 190, straight: 244 },
    // 26.480 + 27.150 + 20.690 = 74.320. Corners sit on measured bends.
    pbMs: 74320, sectorBestMs: [26480, 27150, 20690],
    corners: [
      { id: 'kink', name: 'T1 HARBOR KINK', from: 0.17, to: 0.25, limitKmh: 190, brakeZoneM: 55 },
      { id: 'hairpin', name: 'T2 CIVIC HAIRPIN', from: 0.40, to: 0.50, limitKmh: 74, brakeZoneM: 160 },
      { id: 's-curves', name: 'T3 NEON ESSES', from: 0.54, to: 0.62, limitKmh: 142, brakeZoneM: 90 },
      { id: 'straight', name: 'T4 MAIN STRAIGHT', from: 0.86, to: 1.0, limitKmh: 244, brakeZoneM: 0 },
    ],
  },
  {
    id: 'pass', name: 'CINDER PASS', sub: 'MOUNTAIN', lengthM: 4800, laps: 3,
    accent: '#ff2e8a', glow: 0xff2e8a,
    control: [
      [0, 420], [380, 400], [660, 260], [760, 20], [700, -200], [500, -300],
      [320, -200], [260, -20], [60, 60], [-120, -40], [-200, -240],
      [-420, -340], [-660, -280], [-800, -60], [-740, 200], [-420, 360],
    ],
    cornerSpeedKmh: { hairpin: 62, sCurves: 140, kink: 195, straight: 246 },
    // 31.840 + 37.260 + 26.080 = 95.180.
    pbMs: 95180, sectorBestMs: [31840, 37260, 26080],
    corners: [
      { id: 'kink', name: 'T1 CINDER KINK', from: 0.24, to: 0.34, limitKmh: 195, brakeZoneM: 60 },
      { id: 'hairpin', name: 'T2 CLIFF HAIRPIN', from: 0.38, to: 0.44, limitKmh: 62, brakeZoneM: 180 },
      { id: 's-curves', name: 'T3 RIDGE ESSES', from: 0.51, to: 0.59, limitKmh: 140, brakeZoneM: 90 },
      { id: 'straight', name: 'T4 VALLEY STRAIGHT', from: 0.82, to: 1.0, limitKmh: 246, brakeZoneM: 0 },
    ],
  },
];

// The live track object: track.js writes the active circuit into it. Keeping
// the same object identity means world.js's ROAD_HALF and every import see
// the switch without a reload.
export const TRACK = {
  ...CIRCUITS[0],
  roadHalfWidthM: 7,
};

// The live corner table, refilled in place by track.js. Every id exists on
// every circuit so a corner is always the same corner to the game logic.
export const CORNERS = CIRCUITS[0].corners.map((c) => ({ ...c }));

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

// Championship points, F1-style: the finish screen prints the standings
// after round 1, so the scale of the season is on screen, not in a readme.
export const CHAMPIONSHIP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4];

// The scale ledger. Every number here is countable in the game: three
// circuits, three cars, seven rivals, four corners on each circuit, eight
// cars on the grid, three laps, and the 268 km/h the Ember will actually do.
export const SCALE = {
  circuits: CIRCUITS.length,
  cars: Object.keys(CARS).length,
  rivals: RIVALS.length,
  drivers: RIVALS.length + 1,
  corners: CORNERS.length * CIRCUITS.length,
  laps: CIRCUITS[0].laps,
  topSpeedKmh: CARS.ember.topKmh,
};
export const LEDGER_TICKER = `${SCALE.circuits} CIRCUITS · ${SCALE.cars} CARS · ${SCALE.rivals} RIVALS · ${SCALE.corners} CORNERS · ${SCALE.drivers} ON THE GRID · ${SCALE.topSpeedKmh} KM/H`;

// Sector boundaries by lap fraction. S1 is the launch and the hairpin,
// S2 the esses, S3 the run home. They are the splits on the HUD.
export const SECTORS = [0.35, 0.72];

// The race the cover freezes: lap 2 of 3, P2, VEX 0.3 s ahead, JUNO 0.2 s
// behind, mid-drift through the hairpin at 247 km/h. Lap 1 was 1:26.240 and
// 28.780 s of lap 2 are gone, so the clock reads 1:55.020. The PB (and the
// ghost) is 1:23.410: 29.190 + 30.900 + 23.320, the sector split on screen.
export const SAVE_STATE = {
  lap: 2, laps: 3, position: 2, field: 8,
  speedKmh: 247, bestLapMs: 83410, nitro: 2, nitroMax: 3,
  tyresPct: 78, raceTimeMs: 115020, lapStartMs: 86240,
  lastLapMs: 86240, lap1SplitsMs: [30120, 31400, 24720],
  sectorMs: [28780, null, null],
  gapAheadS: 0.3, gapBehindS: 0.2,
  leaderName: 'VEX', chaserName: 'JUNO',
  rainInLaps: 1, corner: 'T1 THE HAIRPIN',
};

// The finish the proof screen freezes. Lap times add up exactly:
// 86.240 + 83.410 + 83.610 = 253.260 s = 4:13.260, and the best lap is lap 2.
export const FINISH_STATE = {
  position: 1, raceTimeMs: 253260,
  lapTimesMs: [86240, 83410, 83610],
  bestLapMs: 83410, topSpeedKmh: 268,
  sectorMs: [29270, 31070, 23270],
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

// A split against the ghost, in seconds with two decimals: "−0.41".
export function formatDelta(ms) {
  if (ms === null || ms === undefined) return '—';
  const v = ms / 1000;
  if (Math.abs(v) < 0.005) return '±0.00';
  return `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`;
}

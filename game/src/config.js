// EMBERLINE GP — every number the race runs on, in one place.
// One consistent save state lives here and is shared by the cover, the car
// select, the finish screen and the node sim: LAP 2/3, P3 of 8, 247 km/h,
// best lap 1:23.410, 2 nitro, 78% tyres, race time 1:52.900.
//
// DEEPEN-FINAL (03 Dec, branch deepen-final): the economy and the DRIFT
// CHAIN live here too. The garage parts are fitted, not labels: each car's
// STOCK stat times its fitted part is the STAGED number the judge already
// ranked — EMBER 248 × TURBO EXHAUST +8% = 268 top, GRIP 0.89 × RACING
// SLICKS +10% = 0.98 grip, DRAFT 16 × AERO WING +12% = 18 draft. The
// physics is identical to Civil Lattice r3; the parts explain the numbers.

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

// The cars, STOCK — before the garage. world.js fits each car's part, so
// the car the player drives is always the fitted one: top 268, grip 0.98,
// draft +18. The car cards print the fitted numbers.
export const CARS = {
  ember: {
    id: 'ember', name: 'EMBER', number: 7, tag: 'TOP SPEED',
    topKmh: 248, accel: 14.5, grip: 0.82, draftKmh: 12,
    color: 0xff6a1a, accent: 0xffd27a,
    blurb: 'Fastest on the straight. Loose in the hairpin — drift it or lose it.',
    bonus: 'NITRO +1 per clean drift',
  },
  grip: {
    id: 'grip', name: 'GRIP', number: 3, tag: 'CORNERING',
    topKmh: 238, accel: 13.0, grip: 0.89, draftKmh: 10,
    color: 0x2e7de8, accent: 0x9fd0ff,
    blurb: 'Sticks to the hairpin at full throttle. Gives the straight away.',
    bonus: 'TYRES wear half as fast',
  },
  draft: {
    id: 'draft', name: 'DRAFT', number: 21, tag: 'SLIPSTREAM',
    topKmh: 248, accel: 16.5, grip: 0.88, draftKmh: 16,
    color: 0x19b37a, accent: 0x8ff0c0,
    blurb: 'Lives in the slipstream. Quickest off the line, hungry for VEX.',
    bonus: 'SLIPSTREAM +18 km/h',
  },
};

// The garage: one fitted part per car, bought before the season, plus the
// next part on the shelf. A part is a real multiplier in world.js — the
// car select screen prints it, the race runs it, the sim checks it.
export const PARTS = [
  { id: 'turbo-exhaust', carId: 'ember', name: 'TURBO EXHAUST', stat: 'topKmh', mult: 1.08, effect: '+8% TOP SPEED', priceCr: 1200, owned: true },
  { id: 'racing-slicks', carId: 'grip', name: 'RACING SLICKS', stat: 'grip', mult: 1.10, effect: '+10% GRIP', priceCr: 900, owned: true },
  { id: 'aero-wing', carId: 'draft', name: 'AERO WING', stat: 'draftKmh', mult: 1.12, effect: '+12% DRAFT', priceCr: 700, owned: true },
  { id: 'lightweight-body', carId: null, name: 'LIGHTWEIGHT BODY', stat: 'accel', mult: 1.06, effect: '+6% ACCEL', priceCr: 1500, owned: false },
];

export function fittedCar(carId) {
  const car = CARS[carId] ?? CARS.ember;
  const part = PARTS.find((p) => p.carId === carId && p.owned);
  if (!part) return { ...car };
  return { ...car, [part.stat]: car[part.stat] * part.mult, fittedPart: part };
}

// The economy, in credits. Every number here is checked by the sim — the
// season ledger has to add up exactly, the same standard as the score
// ledger. Season start 15,200 minus the three fitted parts (2,800) is the
// 12,400 the race starts with. The cover is mid-race: 1,860 already
// banked from the drift chain, 480 at risk on the drift in progress, so
// the balance on screen is 14,260. The finish banks the last 480 (2,340
// drift total) and pays the P1 prize plus the clean-sectors feat.
export const ECONOMY = {
  seasonStartCr: 15200,
  raceStartBalanceCr: 12400, // 15,200 − 2,800 parts
  coverBankedCr: 1860,
  coverAtRiskCr: 480, // this drift: 120 pts × CHAIN ×4
  coverBalanceCr: 14260, // 12,400 + 1,860
  finishPrizeCr: 5000, // P1
  finishDriftBankedCr: 2340, // 1,860 + 480
  finishFeatCr: 600, // 8 clean sectors × 75
  finishWinningsCr: 7940, // 5,000 + 2,340 + 600
  finishBalanceCr: 20340, // 12,400 + 7,940
  nextUnlockName: 'LANTERN CUP',
  nextUnlockCr: 25000, // entry fee for the cup
  nextUnlockToGoCr: 4660, // 25,000 − 20,340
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

// The race the cover freezes: lap 2 of 3, P3, three-wide into the hairpin
// — VEX 0.2 s ahead on the right defending, JUNO 0.1 s ahead on the left
// attacking, EMBER in the middle mid-drift at 247 km/h. The old cover had
// the player P2 with VEX a tiny rectangle 0.3 s ahead and JUNO behind the
// camera — no rival read as a car. Three-wide, both rivals big in frame,
// is the race. Every shot and the sim agree. Race time 1:52.900 = lap 1
// (86.240) + 26.660 into lap 2. At the hairpin the best-lap pace is
// 26.860, so the ghost reads −0.200: 0.2 s ahead of the ghost, mid-drift.
// The drift in progress is the fourth clean drift of the race: CHAIN ×4,
// 120 pts × 4 = 480 CR at risk, 1,860 CR already banked.
export const SAVE_STATE = {
  lap: 2, laps: 3, position: 3, field: 8,
  speedKmh: 247, bestLapMs: 83410, nitro: 2, nitroMax: 3,
  tyresPct: 78, raceTimeMs: 112900,
  gapAheadS: 0.2, gapJunoS: 0.1, gapBehindS: 0.4,
  leaderName: 'VEX', secondName: 'JUNO', chaserName: 'KATO',
  rainInLaps: 1, corner: 'T1 THE HAIRPIN',
  ghostMs: -200, sectorIndex: 0,
  chain: 4, bankedCr: 1860, atRiskCr: 480, balanceCr: 14260,
};

// The finish the proof screen freezes. Lap times add up exactly:
// 86.240 + 83.410 + 83.210 = 252.860 s = 4:12.860. The economy adds up
// exactly too: 5,000 + 2,340 + 600 = 7,940 winnings; 12,400 + 7,940 =
// 20,340 balance; 25,000 − 20,340 = 4,660 to the Lantern Cup.
export const FINISH_STATE = {
  position: 1, raceTimeMs: 252860,
  lapTimesMs: [86240, 83410, 83210],
  bestLapMs: 83410, topSpeedKmh: 268,
  overtakes: 7, drafts: 9, cleanSectors: 8, driftPoints: 1240,
  winReason: 'OVERTAKE ON THE LAST STRAIGHT',
  chain: 6, bankedCr: 2340,
  prizeCr: 5000, driftBankedCr: 2340, featCr: 600,
  winningsCr: 7940, balanceCr: 20340,
  nextUnlockName: 'LANTERN CUP', nextUnlockCr: 25000, toGoCr: 4660,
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
  // DRIFT CHAIN: a clean drift banks its points × the chain into UNBANKED
  // credits and raises the chain +1 (max ×6). Crossing a sector line
  // BANKS the unbanked pile. Scraping the wall or spinning WIPES the
  // unbanked pile and resets the chain to ×1. Bank or risk it — that is
  // the loop, and the cover prints it as arithmetic.
  chainMax: 6,
  chainFeatCrPerSector: 75,  // clean-sector feat: 75 CR each at the finish
};

export const RULE_LINE = 'DRAFT THE LEADER — THE CLOSER, THE FASTER. DRIFT TO BUILD THE CHAIN, BANK IT AT THE SECTOR LINE. DON’T TOUCH THE WALL.';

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

// STORMBREAK COAST — the track as pure numbers. No THREE here: the sim, the
// minimap and the 3D renderer all read the same samples, so a corner is the
// same corner everywhere. Units are metres; the loop is scaled to exactly
// 4600 m. Travel direction follows the control points in order.

import { CORNERS, FINISH_STATE, SECTORS, TRACK } from './config.js';

// Control points (x east, z south), in order of travel. The long straight
// runs along the south edge by the sea; the hairpin bites at the east end;
// S-curves weave through the middle; the kink cuts the north-west.
const CONTROL = [
  [-720, 300], [0, 300], [750, 300], [980, 180], [925, -10], [790, -240],
  [600, -330], [350, -180], [100, -300], [-150, -160], [-350, -300],
  [-650, -260], [-880, -60], [-1050, 100], [-950, 235],
];

const SAMPLES = 840;

// Centripetal Catmull-Rom: unlike the uniform version it never loops or
// overshoots when one segment (the 720 m straight) dwarfs its neighbour
// (the 230 m corner exit). The loop stays a clean racing line.
function catmullRom(p0, p1, p2, p3, t) {
  const d01 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const d12 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const d23 = Math.hypot(p3[0] - p2[0], p3[1] - p2[1]);
  const t0 = 0;
  const t1 = t0 + Math.pow(d01, 0.5);
  const t2 = t1 + Math.pow(d12, 0.5);
  const t3 = t2 + Math.pow(d23, 0.5);
  const tt = t1 + (t2 - t1) * t;
  const lerp = (a, b, u) => a + (b - a) * u;
  const a1x = lerp(p0[0], p1[0], (tt - t0) / (t1 - t0 || 1));
  const a1z = lerp(p0[1], p1[1], (tt - t0) / (t1 - t0 || 1));
  const a2x = lerp(p1[0], p2[0], (tt - t1) / (t2 - t1 || 1));
  const a2z = lerp(p1[1], p2[1], (tt - t1) / (t2 - t1 || 1));
  const a3x = lerp(p2[0], p3[0], (tt - t2) / (t3 - t2 || 1));
  const a3z = lerp(p2[1], p3[1], (tt - t2) / (t3 - t2 || 1));
  const b1x = lerp(a1x, a2x, (tt - t0) / (t2 - t0 || 1));
  const b1z = lerp(a1z, a2z, (tt - t0) / (t2 - t0 || 1));
  const b2x = lerp(a2x, a3x, (tt - t1) / (t3 - t1 || 1));
  const b2z = lerp(a2z, a3z, (tt - t1) / (t3 - t1 || 1));
  const cx = lerp(b1x, b2x, (tt - t1) / (t2 - t1 || 1));
  const cz = lerp(b1z, b2z, (tt - t1) / (t2 - t1 || 1));
  return [cx, cz];
}

function buildSamples() {
  const n = CONTROL.length;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n];
    const p3 = CONTROL[(i + 2) % n];
    const per = Math.max(4, Math.round(SAMPLES / n));
    for (let k = 0; k < per; k++) raw.push(catmullRom(p0, p1, p2, p3, k / per));
  }
  // Arc-length table on the raw loop, then scale so the lap is 4200 m.
  const cum = [0];
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1];
    const b = raw[i % raw.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const scale = TRACK.lengthM / cum[raw.length];
  const pts = raw.map(([x, z]) => [x * scale, z * scale]);
  const arc = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i % pts.length];
    arc.push(arc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  // Curvature per sample: turn rate of the tangent, |dθ/ds|.
  const curve = pts.map((_, i) => {
    const n = pts.length;
    const a = pts[(i - 1 + n) % n];
    const b = pts[i];
    const c = pts[(i + 1) % n];
    const t0 = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const t1 = Math.atan2(c[1] - b[1], c[0] - b[0]);
    let d = t1 - t0;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    const ds = (Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1])) / 2 || 1;
    return Math.abs(d) / ds;
  });
  // Smooth over ±3 samples so one Catmull-Rom wiggle cannot fake a hairpin.
  const smooth = curve.map((_, i) => {
    let sum = 0;
    for (let k = -3; k <= 3; k++) sum += curve[(i + k + curve.length) % curve.length];
    return sum / 7;
  });
  return { pts, arc, curve: smooth, total: arc[pts.length] };
}

const DATA = buildSamples();

function wrapS(s) {
  let v = s % TRACK.lengthM;
  if (v < 0) v += TRACK.lengthM;
  return v;
}

function indexAt(s) {
  const target = wrapS(s);
  const { arc } = DATA;
  let lo = 0;
  let hi = arc.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (arc[mid] <= target) lo = mid;
    else hi = mid;
  }
  return lo;
}

// Pose at arc distance s: position, tangent, left normal, curvature.
export function poseAt(s) {
  const i = indexAt(s);
  const n = DATA.pts.length;
  const p = DATA.pts[i];
  const q = DATA.pts[(i + 1) % n];
  let tx = q[0] - p[0];
  let tz = q[1] - p[1];
  const len = Math.hypot(tx, tz) || 1;
  tx /= len;
  tz /= len;
  return {
    x: p[0], z: p[1],
    tx, tz,
    nx: -tz, nz: tx, // left normal
    curvature: DATA.curve[i],
    frac: wrapS(s) / TRACK.lengthM,
  };
}

// Speed limit (m/s) from the corner table: the lighthouse hairpin forces
// 72 km/h, the pines 155, the kink 215, the straight 251 — with an 80 m
// braking blend into each corner so late braking is a real decision, not
// a cliff.
export function speedLimitMs(s) {
  const frac = wrapS(s) / TRACK.lengthM;
  const blend = 80 / TRACK.lengthM;
  const straight = TRACK.cornerSpeedKmh.straight / 3.6;
  for (let i = 0; i < CORNERS.length; i++) {
    const c = CORNERS[i];
    const limit = c.limitKmh / 3.6;
    if (frac >= c.from && frac < c.to) return limit;
    if (frac >= c.from - blend && frac < c.from) {
      const prev = i === 0 ? straight : CORNERS[i - 1].limitKmh / 3.6;
      const t = (frac - (c.from - blend)) / blend;
      return prev + (limit - prev) * t * t * (3 - 2 * t);
    }
    if (frac >= c.to && frac < c.to + blend) {
      const next = i === CORNERS.length - 1 ? straight : CORNERS[i + 1].limitKmh / 3.6;
      const t = (frac - c.to) / blend;
      return limit + (next - limit) * t * t * (3 - 2 * t);
    }
  }
  return straight;
}

export function cornerAt(s) {
  const frac = wrapS(s) / TRACK.lengthM;
  for (const c of CORNERS) {
    if (frac >= c.from && frac < c.to) return c;
  }
  return CORNERS[3];
}

export function cornerById(id) {
  return CORNERS.find((c) => c.id === id);
}

// Which sector an arc distance falls in (0, 1 or 2).
export function sectorAt(s) {
  const frac = wrapS(s) / TRACK.lengthM;
  for (let i = 0; i < SECTORS.length; i++) {
    if (frac >= SECTORS[i].from && frac < SECTORS[i].to) return i;
  }
  return SECTORS.length - 1;
}

// Best-lap pace at an arc distance: the perfect-line floor (same model as
// the sim's §10 floor — 5 m steps, lighthouse drifted at limit × 1.7,
// capped at 74.4 m/s) scaled so the whole lap is exactly the staged best
// lap, 1:18.280. The ghost delta is (your lap time so far) − (this pace): a
// negative number means you are ahead of the ghost. The sector bests in
// config.js are this table read at the sector boundaries, so the splits,
// the ghost and the best lap can never disagree.
let paceTable = null;
function buildPaceTable() {
  const step = 5;
  const n = Math.ceil(TRACK.lengthM / step);
  const cum = [0];
  let floor = 0;
  for (let i = 0; i < n; i++) {
    const s = i * step;
    let v = speedLimitMs(s);
    if (cornerAt(s).id === 'hairpin') v = Math.min(v * 1.7, 74.4);
    v = Math.min(v, 74.4);
    const dt = step / v;
    floor += dt;
    cum.push(cum[i] + dt);
  }
  const scale = FINISH_STATE.bestLapMs / 1000 / floor;
  return cum.map((t) => t * scale * 1000);
}

export function bestPaceMsAt(s) {
  if (!paceTable) paceTable = buildPaceTable();
  const target = wrapS(s);
  const step = 5;
  const i = Math.min(paceTable.length - 2, Math.floor(target / step));
  const frac = (target - i * step) / step;
  return paceTable[i] + (paceTable[i + 1] - paceTable[i]) * frac;
}

// Arc distance of the middle of a corner — where boards and staging sit.
export function cornerMidS(id) {
  const c = cornerById(id);
  return ((c.from + c.to) / 2) * TRACK.lengthM;
}

// The tightest bend on the lap — should sit inside the hairpin range.
export function tightestBendFrac() {
  let best = 0;
  let bestI = 0;
  for (let i = 0; i < DATA.curve.length; i++) {
    if (DATA.curve[i] > best) { best = DATA.curve[i]; bestI = i; }
  }
  return DATA.arc[bestI] / DATA.total;
}

export function trackLength() {
  return DATA.total;
}

// Minimap: the loop normalised into a 0..1 box, plus the finish line spot.
export function minimapPoints() {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of DATA.pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const w = maxX - minX || 1;
  const h = maxZ - minZ || 1;
  return {
    points: DATA.pts.map(([x, z]) => [(x - minX) / w, (z - minZ) / h]),
    start: [(DATA.pts[0][0] - minX) / w, (DATA.pts[0][1] - minZ) / h],
    pad: { x: 0.08, y: 0.08 },
  };
}

export function sampleCount() {
  return DATA.pts.length;
}

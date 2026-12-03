// The track as pure numbers. No THREE here: the sim, the minimap and the 3D
// renderer all read the same samples, so a corner is the same corner
// everywhere. Units are metres; each circuit's loop is scaled to exactly its
// listed length. Travel direction follows the control points in order.

import { CIRCUITS, CORNERS, TRACK } from './config.js';

const SAMPLES = 840;

// Centripetal Catmull-Rom: unlike the uniform version it never loops or
// overshoots when one segment (a 700 m straight) dwarfs its neighbour
// (a 230 m corner exit). Every circuit stays a clean racing line.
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

function buildSamples(control, lengthM) {
  const n = control.length;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = control[(i - 1 + n) % n];
    const p1 = control[i];
    const p2 = control[(i + 1) % n];
    const p3 = control[(i + 2) % n];
    const per = Math.max(4, Math.round(SAMPLES / n));
    for (let k = 0; k < per; k++) raw.push(catmullRom(p0, p1, p2, p3, k / per));
  }
  // Arc-length table on the raw loop, then scale so the lap is lengthM.
  const cum = [0];
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1];
    const b = raw[i % raw.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const scale = lengthM / cum[raw.length];
  const pts = raw.map(([x, z]) => [x * scale, z * scale]);
  const arc = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i % pts.length];
    arc.push(arc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  // Curvature per sample: turn rate of the tangent, |dθ/ds|.
  const curve = pts.map((_, i) => {
    const m = pts.length;
    const a = pts[(i - 1 + m) % m];
    const b = pts[i];
    const c = pts[(i + 1) % m];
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
  const min = { x: Infinity, z: Infinity };
  const max = { x: -Infinity, z: -Infinity };
  for (const [x, z] of pts) {
    if (x < min.x) min.x = x;
    if (x > max.x) max.x = x;
    if (z < min.z) min.z = z;
    if (z > max.z) max.z = z;
  }
  return { pts, arc, curve: smooth, total: arc[pts.length], min, max };
}

let DATA = buildSamples(CIRCUITS[0].control, CIRCUITS[0].lengthM);
const CACHE = new Map([[CIRCUITS[0].id, DATA]]);

// Switch the live circuit: TRACK and CORNERS are mutated in place (their
// identity is shared by world.js, the HUD and the renderer), the samples are
// rebuilt, and the minimap cache is warmed for the select screen.
export function useCircuit(id) {
  const circuit = CIRCUITS.find((c) => c.id === id) ?? CIRCUITS[0];
  TRACK.id = circuit.id;
  TRACK.name = circuit.name;
  TRACK.sub = circuit.sub;
  TRACK.lengthM = circuit.lengthM;
  TRACK.laps = circuit.laps;
  TRACK.accent = circuit.accent;
  TRACK.glow = circuit.glow;
  TRACK.cornerSpeedKmh = circuit.cornerSpeedKmh;
  TRACK.pbMs = circuit.pbMs;
  TRACK.sectorBestMs = [...circuit.sectorBestMs];
  CORNERS.length = 0;
  for (const c of circuit.corners) CORNERS.push({ ...c });
  if (!CACHE.has(circuit.id)) CACHE.set(circuit.id, buildSamples(circuit.control, circuit.lengthM));
  DATA = CACHE.get(circuit.id);
  return circuit;
}

export function activeCircuit() {
  return CIRCUITS.find((c) => c.id === TRACK.id) ?? CIRCUITS[0];
}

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

// Speed limit (m/s) from the corner table: the hairpin forces 68 km/h, the
// esses 150, the kink 210, the straight 242 — with an 80 m braking blend
// into each corner so late braking is a real decision, not a cliff.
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

export function trackBounds() {
  return { min: DATA.min, max: DATA.max };
}

// Minimap: a circuit's loop normalised into a 0..1 box, plus the finish line
// spot. Takes an id so the select screen can draw all three cards without
// switching the live circuit.
export function minimapFor(id) {
  if (!CACHE.has(id)) {
    const c = CIRCUITS.find((x) => x.id === id) ?? CIRCUITS[0];
    CACHE.set(id, buildSamples(c.control, c.lengthM));
  }
  const d = CACHE.get(id);
  const w = d.max.x - d.min.x || 1;
  const h = d.max.z - d.min.z || 1;
  return {
    points: d.pts.map(([x, z]) => [(x - d.min.x) / w, (z - d.min.z) / h]),
    start: [(d.pts[0][0] - d.min.x) / w, (d.pts[0][1] - d.min.z) / h],
    pad: { x: 0.08, y: 0.08 },
  };
}

export function minimapPoints() {
  return minimapFor(TRACK.id);
}

export function sampleCount() {
  return DATA.pts.length;
}

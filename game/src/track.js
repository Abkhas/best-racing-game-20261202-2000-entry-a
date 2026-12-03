// MOONWHARF — harbour geometry, one job only: where everything is.
// Each circuit is a closed Catmull-Rom quay ribbon resampled to a metre
// table, plus gate marks, sector splits and the painted-harbour props
// (terminal, cranes, ships, lighthouse, containers). No game rules here.

import { CIRCUITS } from './config.js';

const ROAD_HALF = 11;
const LAND_HALF = 45;
const STEP = 3.5;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function buildPath(points) {
  const raw = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let j = 0; j < 90; j++) raw.push(catmull(p0, p1, p2, p3, j / 90));
  }
  const cum = [0];
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1];
    const b = raw[i % raw.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = cum[raw.length];
  const count = Math.floor(total / STEP);
  const samples = [];
  let cursor = 0;
  for (let i = 0; i < count; i++) {
    const target = (i / count) * total;
    while (cursor < raw.length - 1 && cum[cursor + 1] < target) cursor++;
    const a = raw[cursor];
    const b = raw[(cursor + 1) % raw.length];
    const seg = Math.max(0.0001, cum[cursor + 1] - cum[cursor]);
    const t = Math.min(1, Math.max(0, (target - cum[cursor]) / seg));
    samples.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, s: target });
  }
  for (let i = 0; i < samples.length; i++) {
    const a = samples[(i - 1 + samples.length) % samples.length];
    const b = samples[(i + 1) % samples.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    samples[i].tx = dx / len;
    samples[i].ty = dy / len;
    samples[i].nx = -samples[i].ty;
    samples[i].ny = samples[i].tx;
  }
  return { samples, length: total };
}

function makeContainers(seed, bounds) {
  const r = rng(seed);
  const palette = ['#8a5a3c', '#4f7f83', '#8b8f5a', '#734d55', '#3e6478', '#9a6b3f', '#5f7a62', '#7b6f8d'];
  const out = [];
  for (const b of bounds) {
    for (let y = b.y; y < b.y + b.h; y += 15) {
      for (let x = b.x; x < b.x + b.w; x += 22) {
        if (r() < 0.22) continue;
        out.push({
          x: x + r() * 2,
          y: y + r() * 2,
          w: 18 + r() * 3,
          h: 6.4,
          angle: (r() - 0.5) * 0.03,
          colour: palette[Math.floor(r() * palette.length)],
          stack: r() < 0.24,
        });
      }
    }
  }
  return out;
}

function lampsAlong(samples, length, offset, spacing, phase = 0) {
  const out = [];
  const n = samples.length;
  for (let s = phase; s < length; s += spacing) {
    const i = Math.floor((s / length) * n) % n;
    const p = samples[i];
    out.push({ x: p.x + p.nx * offset, y: p.y + p.ny * offset, s });
  }
  return out;
}

const MOONWHARF = {
  id: 'moonwharf',
  points: [
    [180, 4], [320, 22], [415, 75], [470, 165], [480, 290], [440, 400],
    [350, 478], [210, 516], [60, 520], [-90, 505], [-220, 460], [-320, 380],
    [-378, 280], [-400, 170], [-390, 60], [-330, -10], [-180, -28], [-30, -24], [90, -10],
  ],
  land: [
    { name: 'terminal', points: [[-480, -46], [-480, -245], [520, -245], [610, -140], [540, -46]] },
    { name: 'east-yard', points: [[492, 62], [660, 80], [700, 340], [560, 486], [474, 438], [526, 300], [510, 170]] },
    { name: 'south-yard', points: [[40, 556], [320, 600], [410, 742], [-90, 742], [-70, 596]] },
    { name: 'west-dock', points: [[-468, 120], [-640, 168], [-664, 366], [-470, 430], [-424, 320]] },
    { name: 'lighthouse-pier', points: [[86, -44], [156, -44], [174, -214], [112, -220]] },
  ],
  lighthouse: { x: 124, y: -150, height: 1, beamLength: 340, phase: 0.8 },
  cranes: [
    { x: -120, y: -82, angle: -Math.PI / 2, jib: 58, tall: 1 },
    { x: 14, y: -86, angle: -Math.PI / 2 - 0.14, jib: 62, tall: 1 },
    { x: 150, y: -82, angle: -Math.PI / 2 + 0.1, jib: 55, tall: 1 },
    { x: 290, y: -88, angle: -Math.PI / 2, jib: 64, tall: 1 },
    { x: 420, y: -80, angle: -Math.PI / 2 - 0.2, jib: 52, tall: 0.9 },
    { x: 590, y: 200, angle: -Math.PI / 2 + 0.5, jib: 60, tall: 1 },
  ],
  warehouses: [
    { x: -292, y: -158, w: 96, h: 52, angle: 0, label: 'COLD STORE 4' },
    { x: -150, y: -196, w: 74, h: 42, angle: 0.06, label: 'BOND 12' },
    { x: 430, y: -176, w: 92, h: 54, angle: -0.04, label: 'GRAIN SHED' },
    { x: -540, y: 260, w: 72, h: 90, angle: 0.2, label: 'DRYDOCK 2' },
  ],
  containers: [
    { x: -420, y: -222, w: 300, h: 80 },
    { x: -80, y: -230, w: 350, h: 74 },
    { x: 300, y: -230, w: 250, h: 60 },
    { x: 520, y: 120, w: 130, h: 150 },
    { x: 260, y: 596, w: 170, h: 60 },
  ],
  ships: [
    { x: -20, y: 206, angle: -0.08, length: 126, width: 25, type: 'bulk', name: 'IRON TIDE' },
    { x: 312, y: 348, angle: -0.55, length: 156, width: 30, type: 'container', name: 'NIGHT FERRY' },
    { x: -270, y: 292, angle: 0.9, length: 30, width: 13, type: 'tug', name: 'BOSUN' },
    { x: 180, y: 116, angle: 1.35, length: 24, width: 10, type: 'tug', name: 'PIP' },
    { x: 616, y: 604, angle: 0.2, length: 100, width: 22, type: 'bulk', name: 'SALT MERCHANT' },
  ],
  buoys: [
    { x: 345, y: 175, phase: 0.2 }, { x: 300, y: 255, phase: 1.4 },
    { x: -220, y: 145, phase: 2.1 }, { x: 60, y: 380, phase: 0.7 },
    { x: 610, y: 440, phase: 2.7 }, { x: -350, y: -120, phase: 1.9 },
  ],
  seed: 4041,
};

const CRANE = {
  id: 'crane',
  points: [
    [0, 0], [150, 10], [252, 66], [300, 160], [286, 246], [206, 300],
    [108, 292], [26, 330], [-66, 344], [-158, 312], [-214, 236], [-218, 140], [-176, 64], [-96, 22],
  ],
  land: [
    { name: 'terminal-north', points: [[-260, -60], [360, -70], [420, 40], [390, 180], [330, 240], [300, 70], [80, 40], [-40, 80]] },
    { name: 'terminal-south', points: [[-30, 342], [220, 360], [320, 500], [-280, 520], [-300, 350]] },
  ],
  lighthouse: { x: 344, y: 356, height: 0.7, beamLength: 250, phase: 2.2 },
  cranes: [
    { x: -140, y: -30, angle: -Math.PI / 2, jib: 52, tall: 1 },
    { x: 20, y: -40, angle: -Math.PI / 2 + 0.25, jib: 58, tall: 1 },
    { x: 190, y: -40, angle: -Math.PI / 2 - 0.2, jib: 62, tall: 1 },
    { x: 330, y: 60, angle: Math.PI, jib: 50, tall: 0.9 },
    { x: -170, y: 400, angle: Math.PI / 2, jib: 56, tall: 1 },
    { x: 80, y: 430, angle: Math.PI / 2 - 0.2, jib: 48, tall: 0.8 },
  ],
  warehouses: [
    { x: -210, y: -120, w: 90, h: 44, angle: 0, label: 'REEFER 6' },
    { x: 240, y: -120, w: 80, h: 44, angle: 0.1, label: 'BOND 3' },
    { x: 120, y: 466, w: 94, h: 40, angle: 0.04, label: 'CHANDLER' },
  ],
  containers: [
    { x: -240, y: -96, w: 210, h: 58 },
    { x: 20, y: -104, w: 250, h: 62 },
    { x: 300, y: 100, w: 80, h: 110 },
    { x: -200, y: 380, w: 200, h: 70 },
    { x: 140, y: 380, w: 160, h: 62 },
  ],
  ships: [
    { x: 400, y: 200, angle: 1.2, length: 104, width: 22, type: 'container', name: 'STACK RUNNER' },
    { x: -300, y: 140, angle: -0.5, length: 26, width: 11, type: 'tug', name: 'HITCH' },
    { x: -20, y: 560, angle: 0.1, length: 60, width: 15, type: 'tug', name: 'CRANE WIFE' },
  ],
  buoys: [
    { x: 360, y: 160, phase: 0.4 }, { x: -260, y: 60, phase: 1.8 },
    { x: -60, y: 220, phase: 2.5 }, { x: 230, y: 470, phase: 1.1 },
  ],
  seed: 7109,
};

const MOLE = {
  id: 'mole',
  points: [
    [0, 0], [300, 10], [600, 40], [852, 130], [980, 280], [990, 450],
    [900, 590], [720, 660], [480, 690], [240, 670], [40, 600], [-100, 480],
    [-150, 340], [-110, 190], [-50, 80],
  ],
  land: [
    { name: 'mole-head', points: [[980, 360], [1120, 380], [1150, 540], [1010, 560], [940, 470]] },
    { name: 'harbour-shed', points: [[-260, 600], [120, 740], [360, 820], [-330, 820], [-330, 640]] },
    { name: 'north-yard', points: [[-260, -100], [600, -140], [760, -20], [600, 40], [260, 10], [-140, 30]] },
  ],
  lighthouse: { x: 1050, y: 480, height: 1.2, beamLength: 420, phase: 4.0 },
  cranes: [
    { x: 80, y: -56, angle: -Math.PI / 2, jib: 50, tall: 0.9 },
    { x: 380, y: -64, angle: -Math.PI / 2 + 0.2, jib: 58, tall: 1 },
    { x: 640, y: -30, angle: -Math.PI / 2 - 0.1, jib: 50, tall: 0.8 },
    { x: 980, y: 470, angle: Math.PI, jib: 40, tall: 0.6 },
  ],
  warehouses: [
    { x: -160, y: 676, w: 90, h: 44, angle: 0.1, label: 'MOLE STORE' },
    { x: 650, y: -90, w: 84, h: 40, angle: 0, label: 'PILOT 1' },
  ],
  containers: [
    { x: -180, y: 620, w: 260, h: 54 },
    { x: 260, y: -120, w: 320, h: 70 },
    { x: 700, y: -100, w: 140, h: 54 },
  ],
  ships: [
    { x: 470, y: 150, angle: 2.8, length: 128, width: 24, type: 'bulk', name: 'LONG SOUND' },
    { x: 820, y: 390, angle: 1.4, length: 30, width: 12, type: 'tug', name: 'SPARE' },
    { x: -40, y: 440, angle: 0.2, length: 110, width: 26, type: 'container', name: 'OUTER LIGHT' },
  ],
  buoys: [
    { x: 880, y: 260, phase: 0.9 }, { x: 760, y: 560, phase: 2.2 },
    { x: 280, y: 540, phase: 1.5 }, { x: -190, y: 360, phase: 0.1 },
    { x: 340, y: 280, phase: 2.9 },
  ],
  seed: 9331,
};

const DEFS = { moonwharf: MOONWHARF, crane: CRANE, mole: MOLE };

function buildTrack(def, meta) {
  const { samples, length } = buildPath(def.points.map(([x, y]) => ({ x, y })));
  const gates = meta.gateFractions.map((f, i) => ({
    index: i + 1,
    s: f * length,
    lane: meta.gateLanes[i] ?? 0,
    half: 5.6,
  }));
  const lamps = [
    ...lampsAlong(samples, length, LAND_HALF - 6, 96, 14),
    ...lampsAlong(samples, length, -LAND_HALF + 6, 96, 62),
  ];
  const bollards = lampsAlong(samples, length, LAND_HALF - 2.4, 26, 5);
  const quayEdge = lampsAlong(samples, length, ROAD_HALF + 4.2, 12, 0);
  return {
    id: def.id,
    name: meta.name,
    district: meta.district,
    laps: meta.laps,
    gateCount: meta.gates,
    blurb: meta.blurb,
    purse: meta.purse,
    samples,
    length,
    step: STEP,
    roadHalf: ROAD_HALF,
    landHalf: LAND_HALF,
    gates,
    sectors: [0, length / 3, (length * 2) / 3],
    land: def.land || [],
    lighthouse: def.lighthouse,
    cranes: def.cranes || [],
    warehouses: def.warehouses || [],
    containers: makeContainers(def.seed, def.containers || []),
    ships: def.ships || [],
    buoys: def.buoys || [],
    lamps,
    bollards,
    quayEdge,
    start: { x: samples[0].x, y: samples[0].y, heading: Math.atan2(samples[0].ty, samples[0].tx) },
  };
}

export const TRACKS = {};
for (const meta of CIRCUITS) TRACKS[meta.id] = buildTrack(DEFS[meta.id], meta);

export function getTrack(id) {
  return TRACKS[id] || TRACKS.moonwharf;
}

export function wrapS(track, s) {
  const L = track.length;
  return ((s % L) + L) % L;
}

export function sampleAt(track, s) {
  const L = track.length;
  const wrapped = wrapS(track, s);
  const n = track.samples.length;
  const idx = Math.floor((wrapped / L) * n) % n;
  return track.samples[idx];
}

export function pointAt(track, s, lane = 0) {
  const p = sampleAt(track, s);
  return { x: p.x + p.nx * lane, y: p.y + p.ny * lane, tx: p.tx, ty: p.ty, nx: p.nx, ny: p.ny };
}

export function gatePoint(track, gate) {
  return pointAt(track, gate.s, gate.lane);
}

// Local nearest-centreline lookup. The window keeps the cost tiny and the
// wrap handling means the start line does not confuse the search.
export function nearestOnTrack(track, x, y, hintS = 0) {
  const n = track.samples.length;
  const L = track.length;
  const hintIdx = Math.floor((wrapS(track, hintS) / L) * n) % n;
  let best = null;
  let bestD = Infinity;
  for (let d = -26; d <= 26; d++) {
    const i = (hintIdx + d + n) % n;
    const p = track.samples[i];
    const dx = x - p.x;
    const dy = y - p.y;
    const dist = dx * dx + dy * dy;
    if (dist < bestD) {
      bestD = dist;
      best = p;
    }
  }
  const dx = x - best.x;
  const dy = y - best.y;
  return {
    s: best.s,
    index: Math.round(best.s / track.step),
    dist: Math.sqrt(bestD),
    lateral: dx * best.nx + dy * best.ny,
    sample: best,
    nx: best.nx,
    ny: best.ny,
  };
}

export function curvatureAt(track, s, ahead = 40) {
  const a = sampleAt(track, s + ahead);
  const b = sampleAt(track, s + ahead * 2);
  let diff = Math.atan2(b.ty, b.tx) - Math.atan2(a.ty, a.tx);
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}

export function gridSlot(track, slot, row = 0) {
  // Slot 0 is pole at the line; the grid runs back in pairs.
  const back = 10 + slot * 7.5;
  const lane = slot % 2 === 0 ? -3.4 : 3.4;
  return pointAt(track, -back, lane);
}

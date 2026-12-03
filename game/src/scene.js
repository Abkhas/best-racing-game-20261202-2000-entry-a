// The night city: wet road, neon edges, kerbs, barriers, lit towers, boards
// and the start gantry. Built from the live circuit's samples, so every
// circuit gets its own skyline and its own corners. Kept out of render.js so
// the renderer only knows about cameras and frames.

import { CIRCUITS, CORNERS, TRACK } from './config.js';
import { poseAt, sampleCount, trackBounds } from './track.js';
import {
  makeAsphaltTexture, makeBoardTexture, makeCheckerTexture, makeGlowTexture,
  makeGroundTexture, makeSkyTexture, makeWindowTexture,
} from './textures.js';
import { mulberry32 } from './random.js';

const SIDES = [-1, 1];

function addMesh(group, geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  group.add(m);
  return m;
}

// A surface that follows the track between two arc distances: y is constant
// (or a function of s), offset is the lateral centre, width the half-width.
function ribbonGeometry(fromS, toS, offset, halfWidth, yFn, step, vScale) {
  const positions = [];
  const uvs = [];
  const idx = [];
  const steps = Math.max(2, Math.ceil((toS - fromS) / step));
  for (let i = 0; i <= steps; i++) {
    const s = fromS + ((toS - fromS) * i) / steps;
    const p = poseAt(s);
    const y = typeof yFn === 'function' ? yFn(s, p) : yFn;
    const ox = p.x + p.nx * offset;
    const oz = p.z + p.nz * offset;
    positions.push(ox - p.nx * halfWidth, y, oz - p.nz * halfWidth);
    positions.push(ox + p.nx * halfWidth, y, oz + p.nz * halfWidth);
    const v = (s - fromS) / vScale;
    uvs.push(0, v, 1, v);
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// Same, but standing up: a wall panel of given height at a lateral offset.
function wallGeometry(fromS, toS, offset, height, step) {
  const positions = [];
  const uvs = [];
  const idx = [];
  const steps = Math.max(2, Math.ceil((toS - fromS) / step));
  for (let i = 0; i <= steps; i++) {
    const s = fromS + ((toS - fromS) * i) / steps;
    const p = poseAt(s);
    const x = p.x + p.nx * offset;
    const z = p.z + p.nz * offset;
    positions.push(x, 0, z, x, height, z);
    const v = (s - fromS) / 12;
    uvs.push(0, v, 1, v);
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// One board on two legs, facing the track. Reads as a trackside neon sign.
function addBoard(group, s, side, texture, w, h, tex) {
  const p = poseAt(s);
  const d = side * (16 + w * 0.15);
  const x = p.x + p.nx * d;
  const z = p.z + p.nz * d;
  const face = Math.atan2(-p.nx * side, -p.nz * side);
  const board = addMesh(group, new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }), x, 7 + h / 2, z);
  board.rotation.y = face;
  const legMat = new THREE.MeshLambertMaterial({ color: 0x0b0813 });
  for (const off of [-w * 0.36, w * 0.36]) {
    const leg = addMesh(group, new THREE.BoxGeometry(0.22, 8.2, 0.22), legMat,
      x + Math.cos(face) * off, 4, z - Math.sin(face) * off);
    leg.rotation.y = face;
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, color: 0xffffff, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  glow.scale.set(w * 1.5, h * 2.2, 1);
  glow.position.set(x, 7 + h / 2, z);
  group.add(glow);
}

export function buildWorld() {
  const THREE = window.THREE;
  const group = new THREE.Group();
  const rng = mulberry32(1907 + TRACK.lengthM);

  const asphalt = makeAsphaltTexture(THREE);
  asphalt.repeat.set(1, 1);
  const windows = makeWindowTexture(THREE);
  const groundTex = makeGroundTexture(THREE);
  groundTex.repeat.set(60, 60);
  const glowTex = makeGlowTexture(THREE);
  const skyTex = makeSkyTexture(THREE);
  const accentHex = TRACK.accent;

  // Sky dome and haze.
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1600, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  dome.rotation.y = 1.2;
  group.add(dome);

  // City floor.
  const bounds = trackBounds();
  const cx = (bounds.min.x + bounds.max.x) / 2;
  const cz = (bounds.min.z + bounds.max.z) / 2;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200),
    new THREE.MeshBasicMaterial({ map: groundTex, color: 0x6a5a8a }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cx, -0.12, cz);
  group.add(ground);

  // The road itself, unbroken around the lap.
  const N = sampleCount();
  const L = TRACK.lengthM;
  const step = L / N;
  asphalt.repeat.set(1, 1);
  const road = new THREE.Mesh(ribbonGeometry(0, L, 0, 7.0, 0.0, step * 2, 16),
    new THREE.MeshLambertMaterial({ map: asphalt, color: 0xa9a2c8, emissive: 0x140c22, emissiveIntensity: 1 }));
  group.add(road);

  // Glowing edges: cyan on the left, magenta on the right, all the way round.
  const edgeL = new THREE.Mesh(ribbonGeometry(0, L, 6.82, 0.16, 0.035, step * 2, 4),
    new THREE.MeshBasicMaterial({ color: 0x35e8ff }));
  const edgeR = new THREE.Mesh(ribbonGeometry(0, L, -6.82, 0.16, 0.035, step * 2, 4),
    new THREE.MeshBasicMaterial({ color: 0xff2f9a }));
  group.add(edgeL, edgeR);

  // Kerbs at every real corner: alternating cyan/white slabs on both sides.
  const kerbA = new THREE.MeshBasicMaterial({ color: 0x38e6ff });
  const kerbB = new THREE.MeshBasicMaterial({ color: 0xf2f7ff });
  for (const c of CORNERS) {
    if (c.id === 'straight') continue;
    const from = c.from * L;
    const to = c.to * L;
    for (const side of SIDES) {
      for (let s = from; s < to; s += 4.5) {
        const k = Math.floor((s - from) / 4.5) % 2 ? kerbA : kerbB;
        const seg = ribbonGeometry(s, Math.min(to, s + 2.4), side * 6.6, 0.55, 0.045, 1.2, 4);
        const m = new THREE.Mesh(seg, k);
        group.add(m);
      }
    }
  }

  // Barriers with a neon cap: the wall you scrape is visible at night.
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x0c0916, emissive: 0x1a0e2c, emissiveIntensity: 1 });
  for (const side of SIDES) {
    group.add(new THREE.Mesh(wallGeometry(0, L, side * 9.0, 0.95, step * 3), wallMat));
    const cap = new THREE.Mesh(ribbonGeometry(0, L, side * 9.0, 0.09, 1.0, step * 2, 6),
      new THREE.MeshBasicMaterial({ color: side > 0 ? 0x35e8ff : 0xff2f9a }));
    group.add(cap);
  }

  // Start/finish line and gantry.
  const checker = makeCheckerTexture(THREE);
  checker.repeat.set(8, 1);
  const line = new THREE.Mesh(ribbonGeometry(-0.5, 4.0, 0, 7.0, 0.02, 2, 4.5),
    new THREE.MeshBasicMaterial({ map: checker }));
  group.add(line);
  const startPose = poseAt(0);
  const gantry = new THREE.Group();
  const dark = new THREE.MeshLambertMaterial({ color: 0x0b0814, emissive: 0x22103a, emissiveIntensity: 1 });
  for (const side of SIDES) {
    const pylon = addMesh(gantry, new THREE.BoxGeometry(0.7, 8.2, 0.7), dark,
      startPose.x + startPose.nx * side * 10.5, 4.1, startPose.z + startPose.nz * side * 10.5);
    pylon.rotation.y = Math.atan2(startPose.tx, startPose.tz);
    const strip = addMesh(gantry, new THREE.BoxGeometry(0.12, 7.4, 0.12),
      new THREE.MeshBasicMaterial({ color: side > 0 ? 0x38e6ff : 0xff2f9a }),
      startPose.x + startPose.nx * side * 10.5, 4.1, startPose.z + startPose.nz * side * 10.5);
    strip.rotation.y = pylon.rotation.y;
  }
  const beam = addMesh(gantry, new THREE.BoxGeometry(22, 0.8, 0.8), dark, startPose.x, 8.2, startPose.z);
  beam.rotation.y = Math.atan2(startPose.tx, startPose.tz);
  const bannerTex = makeBoardTexture(THREE, 'EMBERLINE', 'GP · NIGHT SERIES', accentHex);
  const banner = addMesh(gantry, new THREE.PlaneGeometry(15, 3.6),
    new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide }), startPose.x, 8.0, startPose.z);
  banner.rotation.y = Math.atan2(-startPose.tx, -startPose.tz);
  const bannerGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xffffff, transparent: true, opacity: 0.35,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  bannerGlow.scale.set(30, 14, 1);
  bannerGlow.position.set(startPose.x, 8, startPose.z);
  gantry.add(bannerGlow);
  group.add(gantry);

  // Corner boards: each corner announces itself by name in neon.
  const boardPlan = [
    { s: 0.035 * L, side: 1, text: TRACK.name, sub: `${(L / 1000).toFixed(1)} KM · ${TRACK.laps} LAPS`, color: accentHex },
    { s: (CORNERS[0].from - 0.02) * L, side: -1, text: 'T1', sub: CORNERS[0].name.replace(/^T\d\s/, ''), color: '#38e6ff' },
    { s: CORNERS[1].from * L, side: 1, text: 'T2', sub: CORNERS[1].name.replace(/^T\d\s/, ''), color: '#ff2f9a' },
    { s: CORNERS[2].from * L, side: -1, text: 'T3', sub: CORNERS[2].name.replace(/^T\d\s/, ''), color: '#ffd27a' },
    { s: 0.78 * L, side: 1, text: 'T4', sub: 'FLAT OUT', color: '#38e6ff' },
  ];
  for (const b of boardPlan) {
    addBoard(group, b.s, b.side, makeBoardTexture(THREE, b.text, b.sub, b.color), 11, 5.5, glowTex);
  }

  // Light posts: warm lamps over the wet road every 120 m, alternating sides.
  const postMat = new THREE.MeshLambertMaterial({ color: 0x14101f });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff0c4 });
  for (let s = 30, i = 0; s < L; s += 120, i++) {
    const side = i % 2 ? 1 : -1;
    const p = poseAt(s);
    const x = p.x + p.nx * side * 11.2;
    const z = p.z + p.nz * side * 11.2;
    addMesh(group, new THREE.BoxGeometry(0.24, 9, 0.24), postMat, x, 4.5, z);
    addMesh(group, new THREE.BoxGeometry(1.5, 0.22, 0.5), lampMat, x - p.nx * side * 0.8, 9.1, z - p.nz * side * 0.8);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: 0xffd9a0, transparent: true, opacity: 0.5,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    glow.scale.set(7, 7, 1);
    glow.position.set(x - p.nx * side * 0.8, 9.1, z - p.nz * side * 0.8);
    group.add(glow);
  }

  // City blocks along both sides: the skyline that makes it a downtown lap.
  // Four facade variants, tinted differently, so the skyline has depth without
  // uploading a texture per building.
  const buildingMats = [[0xd6dcff, 1, 3], [0xbfd8ff, 2, 5], [0xe4d6ff, 1, 5], [0xa8c4ff, 2, 8]].map(([c, rx, ry]) => {
    const t = windows.clone();
    t.needsUpdate = true;
    t.repeat.set(rx, ry);
    return new THREE.MeshBasicMaterial({ map: t, color: c });
  });
  const roofMats = [0x38e6ff, 0xff2f9a, 0xffd27a].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  const blockCount = Math.round(N / 7);
  for (let i = 0; i < blockCount; i++) {
    const s = (i / blockCount) * L + rng() * 20;
    const p = poseAt(s);
    for (const side of SIDES) {
      if (rng() < 0.18) continue;
      const dist = 26 + rng() * 62;
      const w = 9 + rng() * 16;
      const d = 9 + rng() * 16;
      const h = 12 + Math.pow(rng(), 1.7) * 78;
      const x = p.x + p.nx * side * dist + (rng() - 0.5) * 10;
      const z = p.z + p.nz * side * dist + (rng() - 0.5) * 10;
      const mat = buildingMats[Math.floor(rng() * buildingMats.length)];
      const b = addMesh(group, new THREE.BoxGeometry(w, h, d), mat, x, h / 2, z);
      b.rotation.y = rng() * Math.PI;
      if (h > 30 && rng() < 0.5) {
        const bar = addMesh(group, new THREE.BoxGeometry(w * 0.9, 0.35, 0.35),
          roofMats[Math.floor(rng() * roofMats.length)], x, h + 0.2, z);
        bar.rotation.y = b.rotation.y;
      }
    }
  }

  // A far ring of towers closes the horizon with silhouettes and neon crowns.
  for (let i = 0; i < 54; i++) {
    const a = (i / 54) * Math.PI * 2 + rng() * 0.05;
    const r = 700 + rng() * 420;
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    const w = 24 + rng() * 40;
    const h = 60 + Math.pow(rng(), 1.4) * 190;
    const mat = buildingMats[i % buildingMats.length];
    const b = addMesh(group, new THREE.BoxGeometry(w, h, w * 0.8), mat, x, h / 2, z);
    b.rotation.y = a;
    const crown = addMesh(group, new THREE.BoxGeometry(w * 1.05, 0.9, w * 0.85),
      roofMats[i % roofMats.length], x, h + 0.5, z);
    crown.rotation.y = a;
  }

  // Puddle glows on the road: fake wet reflections of the city.
  for (let i = 0; i < 26; i++) {
    const s = rng() * L;
    const p = poseAt(s);
    const d = (rng() - 0.5) * 11;
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(4 + rng() * 7, 2 + rng() * 3),
      new THREE.MeshBasicMaterial({
        map: glowTex, color: i % 2 ? 0x35e8ff : 0xff2f9a,
        transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
    blob.rotation.x = -Math.PI / 2;
    blob.position.set(p.x + p.nx * d, 0.03, p.z + p.nz * d);
    group.add(blob);
  }

  group.userData.circuit = TRACK.id;
  return group;
}

export function circuitOption(id) {
  return CIRCUITS.find((c) => c.id === id) ?? CIRCUITS[0];
}

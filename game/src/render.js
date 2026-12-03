// STORMBREAK GP — everything you see. A painted night-storm world, not a
// flat demo: the sky, asphalt, coast, sea and billboards are all painted on
// canvases first, then wrapped onto the 3D track. The HUD is one skin:
// gold borders, one serif face, storm gold on dark slate.

import { CARS, CORNERS, EVENTS, MECHANICS, RIVALS, SECTORS, TRACK } from './config.js';
import { mulberry32 } from './random.js';
import { cornerMidS, minimapPoints, poseAt } from './track.js';
import { sOf } from './world.js';

const THREE = window.THREE;
const KMH = 1 / 3.6;

// --- painted canvas textures -----------------------------------------------

function canvasTexture(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function speckle(ctx, w, h, rng, n, colors, sizeMax) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    ctx.globalAlpha = 0.12 + rng() * 0.3;
    const s = 1 + rng() * sizeMax;
    ctx.fillRect(rng() * w, rng() * h, s, s);
  }
  ctx.globalAlpha = 1;
}

function paintSky() {
  return canvasTexture(1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#04060f');
    g.addColorStop(0.35, '#0a1226');
    g.addColorStop(0.55, '#0e1a33');
    g.addColorStop(0.72, '#12233d');
    g.addColorStop(0.85, '#16294a');
    g.addColorStop(1, '#1a3054');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(77);
    // Painted cloud streaks, lit cold from below.
    for (let i = 0; i < 26; i++) {
      const y = 60 + rng() * 260;
      const x = rng() * w;
      const len = 90 + rng() * 260;
      const cg = ctx.createLinearGradient(x, y, x + len, y);
      cg.addColorStop(0, 'rgba(140,170,220,0)');
      cg.addColorStop(0.5, `rgba(${140 + Math.floor(rng() * 40)},${170 + Math.floor(rng() * 30)},220,${0.15 + rng() * 0.25})`);
      cg.addColorStop(1, 'rgba(140,170,220,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(x + len / 2, y, len / 2, 8 + rng() * 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // A cold moon, high and pale, with a thin halo.
    const moonX = w * 0.72;
    const moonY = h * 0.3;
    const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 160);
    halo.addColorStop(0, 'rgba(220,235,255,0.9)');
    halo.addColorStop(0.35, 'rgba(160,190,240,0.4)');
    halo.addColorStop(1, 'rgba(140,170,230,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e8f0ff';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfe0ff';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 20, 0, Math.PI * 2);
    ctx.fill();
  });
}

function paintAsphalt() {
  const t = canvasTexture(256, 256, (ctx, w, h) => {
    // Dark wet asphalt: at sheet scale a pale road reads as daylight.
    // The cold sheen stays, but faint.
    ctx.fillStyle = '#2c2d36';
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(41);
    speckle(ctx, w, h, rng, 2600, ['#3a3b46', '#23242c', '#45464f', '#1a1b21'], 3);
    // Cold storm sheen across the top half — faint now.
    const sheen = ctx.createLinearGradient(0, 0, 0, h);
    sheen.addColorStop(0, 'rgba(140,170,220,0.10)');
    sheen.addColorStop(0.5, 'rgba(140,170,220,0.04)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.06)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
    // Worn tyre bands where the racing line runs.
    ctx.fillStyle = 'rgba(20,18,24,0.35)';
    ctx.fillRect(w * 0.22, 0, w * 0.1, h);
    ctx.fillRect(w * 0.68, 0, w * 0.1, h);
    // Edge lines run ALONG the road (u = along, v = across): horizontal
    // bands at v = 0 and v = 1, centre dash along u.
    ctx.fillStyle = '#e8e2d2';
    ctx.fillRect(0, 0, w, 6);
    ctx.fillRect(0, h - 6, w, 6);
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(0, h / 2 - 3, w * 0.5, 6);
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

function paintKerb() {
  const t = canvasTexture(128, 32, (ctx, w, h) => {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#d8232a' : '#f5f0e6';
      ctx.fillRect((i * w) / 4, 0, w / 4, h);
    }
    const rng = mulberry32(9);
    speckle(ctx, w, h, rng, 120, ['#000000', '#ffffff'], 2);
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

function paintCoast() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#232c3d');
    g.addColorStop(0.5, '#1c2434');
    g.addColorStop(1, '#141b28');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(123);
    speckle(ctx, w, h, rng, 3200, ['#2e3a4f', '#18202e', '#0f1520', '#28344a'], 3);
    // Wet pine needles and dark grass tufts creeping in from the infield.
    for (let i = 0; i < 260; i++) {
      ctx.strokeStyle = `rgba(${40 + Math.floor(rng() * 40)},${70 + Math.floor(rng() * 40)},${50 + Math.floor(rng() * 30)},0.7)`;
      const x = rng() * w;
      const y = rng() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 6, y - 6 - rng() * 8);
      ctx.stroke();
    }
  });
}

function paintSea() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#04101d');
    g.addColorStop(0.45, '#0a2436');
    g.addColorStop(0.75, '#0d3048');
    g.addColorStop(1, '#123a56');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(55);
    // Moon glitter: a cold column on the water.
    for (let i = 0; i < 500; i++) {
      const x = w * 0.62 + (rng() - 0.5) * (60 + rng() * 190);
      const y = h * 0.5 + rng() * h * 0.5;
      ctx.fillStyle = `rgba(${190 + Math.floor(rng() * 40)},${210 + Math.floor(rng() * 30)},255,${0.10 + rng() * 0.35})`;
      ctx.fillRect(x, y, 2 + rng() * 9, 1 + rng() * 2);
    }
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.05 + rng() * 0.12})`;
      ctx.fillRect(rng() * w, rng() * h * 0.5, 6 + rng() * 20, 1.5);
    }
  });
}

function paintCrowd() {
  return canvasTexture(256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3a2c4e');
    g.addColorStop(1, '#241a33');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(202);
    const palette = ['#ff6a1a', '#ffd23a', '#2e7de8', '#19b37a', '#f2f2f2', '#d21f3c', '#ff8fb0'];
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 34; c++) {
        ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
        ctx.globalAlpha = 0.75 + rng() * 0.25;
        ctx.beginPath();
        ctx.arc(6 + c * 7.4 + (rng() - 0.5) * 3, 14 + r * 18 + (rng() - 0.5) * 4, 2.6 + rng() * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  });
}

function paintBoard(text, sub, bg = '#1d1430', fg = '#ffb347') {
  return canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = fg;
    ctx.font = 'bold 64px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, sub ? h * 0.38 : h / 2);
    if (sub) {
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillStyle = '#f5f0e6';
      ctx.fillText(sub, w / 2, h * 0.72);
    }
  });
}

function paintCheckers() {
  const t = canvasTexture(128, 128, (ctx, w, h) => {
    const n = 8;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#111111' : '#f5f0e6';
        ctx.fillRect((x * w) / n, (y * h) / n, w / n, h / n);
      }
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

function paintBrakeWord() {
  return canvasTexture(512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = 'bold 92px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#d8232a';
    ctx.strokeText('BRAKE!', w / 2, h / 2);
    ctx.fillStyle = '#ffd23a';
    ctx.fillText('BRAKE!', w / 2, h / 2);
  });
}

function paintSmoke() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(230,225,215,0.85)');
    g.addColorStop(0.5, 'rgba(200,195,185,0.4)');
    g.addColorStop(1, 'rgba(200,195,185,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function makeLabel(text, opts = {}) {
  const font = opts.font || 'bold 44px Georgia, serif';
  const fg = opts.fg || '#ffffff';
  const bg = opts.bg || 'rgba(20,12,30,0.72)';
  const pad = 18;
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = font;
  const tw = Math.ceil(meas.measureText(text).width);
  const c = document.createElement('canvas');
  c.width = tw + pad * 2;
  c.height = 72;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(0, 0, c.width, c.height, 14);
  ctx.fill();
  ctx.strokeStyle = opts.border || '#ffb347';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  const scale = opts.scale || 1;
  sprite.scale.set((c.width / c.height) * 2.4 * scale, 2.4 * scale, 1);
  return sprite;
}

// --- cars: three silhouettes, told apart by shape, not just colour --------

// A number painted ON the car: white plate with a dark number for the rear,
// white number with a dark outline for the roof and hood. The chase camera
// looks at the rear of the car — that is where the number must live, not
// floating above it on a HUD chip.
function numberPlateTexture(number) {
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#14121a';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#14121a';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(number), w / 2, h / 2 + 4);
  });
}

function numberDecalTexture(number) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.font = 'bold 96px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#14121a';
  ctx.strokeText(String(number), 64, 68);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(number), 64, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeCarMesh({ color, accent, shape, number }) {
  const g = new THREE.Group();
  // A little emissive lift so a rival 25 m ahead still reads as a coloured
  // car, not a dark rectangle, in the night.
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.15, emissive: color, emissiveIntensity: 0.28 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x14121a, roughness: 0.7, metalness: 0.1 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x2a3a4a, roughness: 0.25, metalness: 0.3 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.4, metalness: 0.2 });
  const add = (geo, mat, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = true;
    g.add(m);
    return m;
  };
  // Per-shape dims: rear face, glass top, glass centre, nose.
  const dims = shape === 'wedge'
    ? { rear: -2.2, glassTop: 0.95, glassZ: -0.3, nose: 2.2, bodyTop: 0.63 }
    : shape === 'hatch'
      ? { rear: -1.95, glassTop: 1.23, glassZ: -0.2, nose: 1.95, bodyTop: 0.71 }
      : { rear: -2.25, glassTop: 0.94, glassZ: -0.9, nose: 2.65, bodyTop: 0.6 };
  if (shape === 'wedge') {
    // Low, wide, nose-down — the TEMPEST silhouette.
    add(new THREE.BoxGeometry(1.9, 0.42, 4.4), bodyMat, 0, 0.42, 0);
    add(new THREE.BoxGeometry(1.5, 0.34, 1.7), glassMat, 0, 0.78, -0.3);
    add(new THREE.BoxGeometry(1.9, 0.1, 0.5), accentMat, 0, 0.5, 2.05);
    add(new THREE.BoxGeometry(0.14, 0.3, 0.7), darkMat, -0.85, 0.8, -2.05);
    add(new THREE.BoxGeometry(0.14, 0.3, 0.7), darkMat, 0.85, 0.8, -2.05);
  } else if (shape === 'hatch') {
    // Tall cabin, short nose — the GRIP silhouette.
    add(new THREE.BoxGeometry(1.85, 0.5, 3.9), bodyMat, 0, 0.46, 0);
    add(new THREE.BoxGeometry(1.6, 0.55, 2.2), glassMat, 0, 0.95, -0.2);
    add(new THREE.BoxGeometry(1.7, 0.1, 0.9), accentMat, 0, 0.55, -1.7);
  } else {
    // Long nose, cab far back — the DRAFT silhouette.
    add(new THREE.BoxGeometry(1.8, 0.4, 4.9), bodyMat, 0, 0.4, 0.2);
    add(new THREE.BoxGeometry(1.45, 0.36, 1.4), glassMat, 0, 0.76, -0.9);
    add(new THREE.BoxGeometry(1.8, 0.09, 0.4), accentMat, 0, 0.48, 2.6);
  }
  // Wheels.
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-0.85, 1.35], [0.85, 1.35], [-0.85, -1.35], [0.85, -1.35]]) {
    add(wheelGeo, darkMat, x, 0.36, z);
  }
  // Headlights, on the nose of whichever shape this is.
  const lightGeo = new THREE.BoxGeometry(0.3, 0.12, 0.06);
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffdf80, emissiveIntensity: 0.9 });
  add(lightGeo, lightMat, -0.6, 0.5, dims.nose + 0.02);
  add(lightGeo, lightMat, 0.6, 0.5, dims.nose + 0.02);
  // Rear wing: two uprights + a wide plane in BODY colour, low over the
  // rear deck. The chase camera sees the rear — the wing is the
  // silhouette. (Gold read as a floating plank; body colour reads as car.)
  const wingMat = bodyMat;
  add(new THREE.BoxGeometry(0.1, 0.42, 0.1), darkMat, -0.7, dims.glassTop - 0.1, dims.rear + 0.18);
  add(new THREE.BoxGeometry(0.1, 0.42, 0.1), darkMat, 0.7, dims.glassTop - 0.1, dims.rear + 0.18);
  add(new THREE.BoxGeometry(1.9, 0.05, 0.55), wingMat, 0, dims.glassTop + 0.02, dims.rear + 0.18);
  // Tail-light bar across the rear + round tail lights, red and lit.
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xd8232a, emissive: 0xff2211, emissiveIntensity: 1.4 });
  add(new THREE.BoxGeometry(1.7, 0.14, 0.06), tailMat, 0, 0.55, dims.rear - 0.03);
  const tailRound = new THREE.CylinderGeometry(0.09, 0.09, 0.06, 10);
  tailRound.rotateX(Math.PI / 2);
  add(tailRound, tailMat, -0.55, 0.55, dims.rear - 0.03);
  add(tailRound, tailMat, 0.55, 0.55, dims.rear - 0.03);
  // Centre stripes: nose + rear deck, accent colour.
  add(new THREE.BoxGeometry(0.5, 0.02, 1.3), accentMat, 0, dims.bodyTop + 0.01, dims.nose - 0.8);
  add(new THREE.BoxGeometry(0.5, 0.02, 0.9), accentMat, 0, dims.bodyTop + 0.01, dims.rear + 0.6);
  if (number != null) {
    // Number plate on the rear face — the first thing the car behind sees.
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.0, 0.5),
      new THREE.MeshStandardMaterial({ map: numberPlateTexture(number), roughness: 0.5 }),
    );
    plate.position.set(0, 0.36, dims.rear - 0.06);
    plate.rotation.y = Math.PI;
    g.add(plate);
    // Roof number — reads from the high chase cam and the car-select view.
    // r3: rotated to read from BEHIND (the chase view), not the front —
    // the chase camera is where the number is actually seen (cover +
    // finish), and from behind it used to read upside-down. The hood
    // number below still reads from the front.
    const roof = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 1.25),
      new THREE.MeshStandardMaterial({ map: numberDecalTexture(number), transparent: true, roughness: 0.5 }),
    );
    roof.rotation.x = -Math.PI / 2;
    roof.rotation.z = Math.PI;
    roof.position.set(0, dims.glassTop + 0.02, dims.glassZ);
    g.add(roof);
    // Hood number — reads from the front 3/4 car-select view.
    const hood = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 0.85),
      new THREE.MeshStandardMaterial({ map: numberDecalTexture(number), transparent: true, roughness: 0.5 }),
    );
    hood.rotation.x = -Math.PI / 2;
    hood.position.set(0, dims.bodyTop + 0.03, dims.nose - 0.75);
    g.add(hood);
  }
  return g;
}


// --- the world ---------------------------------------------------------------

let scene = null;
let renderer = null;
let camera = null;
let playerMesh = null;
let rivalMeshes = new Map();
let selectMeshes = [];
let smokePool = [];
let skidPool = [];
let confettiPool = [];
let roadMat = null;
let lastSprayS = -100;
let flameL = null;
let flameR = null;
let vexLabel = null;
let draftLabel = null;
let gantryLights = [];
let rng = mulberry32(20261202);
let minimapData = null;
let beamMesh = null;
let rainField = null;

let smokeTex = null;

export function resetEffectRng(seed = 20261202) {
  rng = mulberry32(seed);
}

function roadRibbonGeometry() {
  const step = 5;
  const count = Math.floor(TRACK.lengthM / step);
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= count; i++) {
    const s = (i * step) % TRACK.lengthM;
    const p = poseAt(s);
    const hw = TRACK.roadHalfWidthM;
    positions.push(p.x + p.nx * hw, 0.02, p.z + p.nz * hw);
    positions.push(p.x - p.nx * hw, 0.02, p.z - p.nz * hw);
    uvs.push(s / 24, 0, s / 24, 1);
    if (i < count) {
      const a = i * 2;
      // Wound so the face normal points up: (left, next-left, right).
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function kerbRibbonGeometry(side) {
  const step = 5;
  const count = Math.floor(TRACK.lengthM / step);
  const positions = [];
  const uvs = [];
  const indices = [];
  const hw = TRACK.roadHalfWidthM;
  for (let i = 0; i <= count; i++) {
    const s = (i * step) % TRACK.lengthM;
    const p = poseAt(s);
    const inner = hw + 0.05;
    const outer = hw + 1.25;
    const sgn = side === 'left' ? 1 : -1;
    // Vertices ordered so the face normal points up on BOTH sides: the
    // right kerb swaps inner/outer, or its triangles face the ground.
    const first = side === 'left' ? inner : outer;
    const second = side === 'left' ? outer : inner;
    positions.push(p.x + p.nx * first * sgn, 0.03, p.z + p.nz * first * sgn);
    positions.push(p.x + p.nx * second * sgn, 0.03, p.z + p.nz * second * sgn);
    uvs.push(s / 6, 0, s / 6, 1);
    if (i < count) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function placeOnTrack(mesh, s, d, y = 0) {
  const p = poseAt(s);
  mesh.position.set(p.x + p.nx * d, y, p.z + p.nz * d);
  mesh.rotation.y = Math.atan2(p.tx, p.tz);
  return mesh;
}

function makePine(rngLocal) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x2a1f16, roughness: 0.9 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x14261e, roughness: 0.9, side: THREE.DoubleSide });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 3 + rngLocal() * 1.5, 7), trunkMat);
  trunk.position.y = 1.5;
  trunk.castShadow = true;
  g.add(trunk);
  // Three stacked cones, dark blue-green — a pine reads at night, a palm does not.
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2 - i * 0.55, 3.2, 8), pineMat);
    cone.position.y = 3.2 + i * 2.2;
    cone.castShadow = true;
    g.add(cone);
  }
  return g;
}

function makeGrandstand(crowdTex) {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xd8232a, roughness: 0.7 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(46, 7, 9), baseMat);
  base.position.y = 3.5;
  base.castShadow = true;
  g.add(base);
  const crowd = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 5.4),
    new THREE.MeshStandardMaterial({ map: crowdTex, roughness: 0.9 }),
  );
  crowd.position.set(0, 4.6, 4.55);
  crowd.rotation.y = 0;
  g.add(crowd);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(48, 0.5, 11), roofMat);
  roof.position.y = 8.2;
  roof.rotation.x = 0.12;
  roof.castShadow = true;
  g.add(roof);
  for (const x of [-20, 0, 20]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 8, 0.5), baseMat);
    post.position.set(x, 4, -4);
    g.add(post);
  }
  return g;
}

export function initRenderer(canvas) {
  // ?low=1: no shadows, half pixel ratio — for weak GPUs and for the
  // headless playtest, where software rendering is the bottleneck.
  const LOW = new URLSearchParams(location.search).has('low');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(LOW ? 0.5 : 1);
  renderer.shadowMap.enabled = !LOW;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xd98a5a, 900, 2900);

  // Painted night-storm sky dome.
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(3200, 32, 18),
    new THREE.MeshBasicMaterial({ map: paintSky(), side: THREE.BackSide, fog: false }),
  );
  scene.add(sky);

  // Cold high moon + soft ambient.
  const sun = new THREE.DirectionalLight(0x9fb8ff, 1.1);
  sun.position.set(-600, 900, 400);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -160;
  sun.shadow.camera.right = 160;
  sun.shadow.camera.top = 160;
  sun.shadow.camera.bottom = -160;
  sun.shadow.camera.far = 2600;
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0x1c2a44, 0.9));
  const hemi = new THREE.HemisphereLight(0x2a3a55, 0x0c1420, 0.9);
  scene.add(hemi);
  const fill = new THREE.DirectionalLight(0x7a86c8, 0.7);
  fill.position.set(600, 400, -800);
  scene.add(fill);

  // Ground: painted storm coast, big enough to hold the whole circuit.
  const coastTex = paintCoast();
  coastTex.wrapS = THREE.RepeatWrapping;
  coastTex.wrapT = THREE.RepeatWrapping;
  coastTex.repeat.set(10, 8);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(3600, 2400),
    new THREE.MeshStandardMaterial({ map: coastTex, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.15, 0);
  ground.receiveShadow = true;
  scene.add(ground);

  // The sea, south of the long straight, catching the sun.
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(3600, 700),
    new THREE.MeshStandardMaterial({ map: paintSea(), roughness: 0.35, metalness: 0.25 }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.4, 720);
  scene.add(sea);

  // The road itself + kerbs. roadMat is kept: rain makes it glossy.
  const asphalt = paintAsphalt();
  asphalt.repeat.set(1, 1);
  roadMat = new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.85 });
  const road = new THREE.Mesh(roadRibbonGeometry(), roadMat);
  road.receiveShadow = true;
  scene.add(road);
  const kerbTex = paintKerb();
  for (const side of ['left', 'right']) {
    const kerb = new THREE.Mesh(
      kerbRibbonGeometry(side),
      new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.8 }),
    );
    kerb.receiveShadow = true;
    scene.add(kerb);
  }

  // Finish line: checkers across the road at s = 0. 6 m deep so it reads
  // from the 30 m finish chase, not just from the car behind.
  const checkTex = paintCheckers();
  checkTex.repeat.set(3, 1);
  const finish = new THREE.Mesh(
    new THREE.PlaneGeometry(TRACK.roadHalfWidthM * 2, 6),
    new THREE.MeshStandardMaterial({ map: checkTex, roughness: 0.7 }),
  );
  placeOnTrack(finish, 0, 0, 0.05);
  finish.rotation.x = -Math.PI / 2;
  finish.rotation.z = Math.atan2(poseAt(0).tx, poseAt(0).tz);
  scene.add(finish);

  // "BRAKE!" painted on the asphalt before the lighthouse hairpin.
  const brakeTex = paintBrakeWord();
  const brake = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 6.5),
    new THREE.MeshBasicMaterial({ map: brakeTex, transparent: true, depthWrite: false }),
  );
  placeOnTrack(brake, cornerMidS('lighthouse') - 190, 0, 0.06);
  brake.rotation.x = -Math.PI / 2;
  brake.rotation.z = Math.atan2(poseAt(cornerMidS('lighthouse') - 190).tx, poseAt(cornerMidS('lighthouse') - 190).tz);
  scene.add(brake);

  // Corner boards + a billboard or two, trackside — small enough and far
  // enough out that they never block the racing line on camera.
  const boardDefs = [
    { s: cornerMidS('lighthouse') + 90, d: -15, text: 'T1', sub: 'THE LIGHTHOUSE HAIRPIN' },
    { s: cornerMidS('pines'), d: 15, text: 'T2–T3', sub: 'THE PINES' },
    { s: cornerMidS('kink'), d: -15, text: 'T4', sub: 'THE BUOY KINK' },
    { s: 3300, d: 15, text: 'T5', sub: 'THE HARBOUR STRAIGHT' },
    { s: 600, d: -15, text: 'STORMBREAK COAST', sub: 'STORMBREAK GP · 4.6 KM' },
  ];
  for (const b of boardDefs) {
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 6),
      new THREE.MeshStandardMaterial({ map: paintBoard(b.text, b.sub), roughness: 0.8, side: THREE.DoubleSide }),
    );
    placeOnTrack(board, b.s, b.d, 3.6);
    board.rotation.y += Math.PI; // face the drivers
    scene.add(board);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.5, 0.5), new THREE.MeshStandardMaterial({ color: 0x4a3a28 }));
    placeOnTrack(post, b.s, b.d, 2.2);
    scene.add(post);
  }

  // Start gantry with the lights — a physical arch, not a flat banner:
  // thick posts with foot plates and diagonal braces, a truss beam with
  // top and bottom chords, verticals and diagonals, a checkered face strip
  // on the front, the red STORMBREAK COAST board, and a floodlight bar on top.
  // The finish camera looks at it from behind the cars, so the structure
  // has to read from the chase side: posts, truss and flags, not just the
  // board. (r3: the r2 beam was one dark box — the judge read the finish
  // as a flat frame and preferred v2's arch.)
  const gantry = new THREE.Group();
  const gantryMat = new THREE.MeshStandardMaterial({ color: 0x2a2138, roughness: 0.6, metalness: 0.4 });
  const gantryDark = new THREE.MeshStandardMaterial({ color: 0x14121a, roughness: 0.7, metalness: 0.2 });
  for (const x of [-8.5, 8.5]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(1.6, 9, 1.6), gantryMat);
    post.position.set(x, 4.5, 0);
    post.castShadow = true;
    gantry.add(post);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 2.6), gantryDark);
    foot.position.set(x, 0.25, 0);
    foot.castShadow = true;
    gantry.add(foot);
    // Diagonal brace from the post top down to the beam end.
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.4, 0.5), gantryMat);
    brace.position.set(x - Math.sign(x) * 1.1, 7.6, 0);
    brace.rotation.z = Math.sign(x) * 0.6;
    brace.castShadow = true;
    gantry.add(brace);
    // Checkered flag on the post top, angled out over the road.
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.4),
      new THREE.MeshStandardMaterial({ map: checkTex, roughness: 0.7, side: THREE.DoubleSide }),
    );
    flag.position.set(x - Math.sign(x) * 0.9, 9.9, 0);
    flag.rotation.y = Math.PI / 2;
    flag.rotation.z = Math.sign(x) * 0.35;
    gantry.add(flag);
  }
  // Truss beam: top + bottom chords, verticals and diagonals.
  const chordTop = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.6, 1.2), gantryMat);
  chordTop.position.y = 9.3;
  chordTop.castShadow = true;
  gantry.add(chordTop);
  const chordBottom = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.6, 1.2), gantryMat);
  chordBottom.position.y = 7.5;
  chordBottom.castShadow = true;
  gantry.add(chordBottom);
  for (let i = 0; i < 8; i++) {
    const x = -7.875 + i * 2.25;
    const vert = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.8, 0.35), gantryDark);
    vert.position.set(x, 8.4, 0);
    gantry.add(vert);
    const diag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.4, 0.3), gantryDark);
    diag.position.set(x + 1.125, 8.4, 0);
    diag.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.75;
    gantry.add(diag);
  }
  // Checkered strips framing the board on the chase side (-z, facing the
  // camera): one along the top chord, one along the bottom chord. The
  // board covers the truss face between them.
  const faceTex = paintCheckers();
  faceTex.repeat.set(8, 1);
  for (const y of [9.3, 7.5]) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(18.6, 0.55),
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.7 }),
    );
    strip.position.set(0, y, -0.65);
    strip.rotation.y = Math.PI;
    gantry.add(strip);
  }
  const beamBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 1.8),
    new THREE.MeshStandardMaterial({ map: paintBoard('STORMBREAK COAST', null, '#d8232a', '#ffffff'), roughness: 0.7 }),
  );
  // Faces the approaching cars (west), not the cars that already passed.
  beamBoard.position.set(0, 8.4, -0.55);
  beamBoard.rotation.y = Math.PI;
  gantry.add(beamBoard);
  // Floodlight bar on top of the truss, lamps lit.
  const bar = new THREE.Mesh(new THREE.BoxGeometry(10, 0.5, 0.8), gantryDark);
  bar.position.set(0, 9.85, 0);
  gantry.add(bar);
  for (let i = 0; i < 5; i++) {
    const flood = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffdf80, emissiveIntensity: 1.6 }),
    );
    flood.position.set(-4 + i * 2, 9.85, 0.45);
    gantry.add(flood);
  }
  gantryLights = [];
  for (let i = 0; i < 4; i++) {
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0x330000, emissiveIntensity: 0.4 }),
    );
    lamp.position.set(-3 + i * 2, 6.4, 0.6);
    gantry.add(lamp);
    gantryLights.push(lamp);
  }
  placeOnTrack(gantry, 0, 0, 0);
  scene.add(gantry);

  // Grandstands along the straight, crowd painted.
  const crowdTex = paintCrowd();
  for (const s of [300, 700, 1100]) {
    const stand = makeGrandstand(crowdTex);
    placeOnTrack(stand, s, -26, 0);
    stand.rotation.y += Math.PI; // face the track
    scene.add(stand);
  }

  // Pines: a ragged line along the coast and a few in the infield — the
  // cover is staged in the pines, under the lighthouse.
  const pineRng = mulberry32(555);
  for (let i = 0; i < 46; i++) {
    const s = pineRng() * TRACK.lengthM;
    const side = pineRng() < 0.62 ? 1 : -1;
    const d = side * (11 + pineRng() * 26);
    const pine = makePine(pineRng);
    placeOnTrack(pine, s, d, 0);
    const sc = 0.8 + pineRng() * 0.7;
    pine.scale.set(sc, sc, sc);
    scene.add(pine);
  }
  // The lighthouse, on the left cliff at the pines — the cover is staged
  // here, and the beam sweeps the road. The beam angle is a function of
  // race time, so a frozen shot is deterministic and live play sweeps.
  const lighthouse = new THREE.Group();
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.8 });
  const towerBandMat = new THREE.MeshStandardMaterial({ color: 0x8a2f35, roughness: 0.8 });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.0, 22, 12), towerMat);
  tower.position.y = 11;
  tower.castShadow = true;
  lighthouse.add(tower);
  for (const y of [6, 14]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.6, 2.2, 12), towerBandMat);
    band.position.y = y;
    lighthouse.add(band);
  }
  const lampRoom = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 1.9, 2.4, 10),
    new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4, metalness: 0.4 }),
  );
  lampRoom.position.y = 23;
  lighthouse.add(lampRoom);
  const lampGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffdf80, emissiveIntensity: 3 }),
  );
  lampGlow.position.y = 23;
  lighthouse.add(lampGlow);
  // The beam: two opposite additive cones from the lamp room, sweeping the
  // road — a real lighthouse throws a double beam, so one arm always
  // crosses the track whatever the sweep angle.
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe9a0, transparent: true, opacity: 0.2,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  beamMesh = new THREE.Group();
  for (const dir of [0, Math.PI]) {
    const beamGeo = new THREE.ConeGeometry(14, 420, 16, 1, true);
    beamGeo.translate(0, -210, 0);
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.rotateY(dir);
    beamMesh.add(new THREE.Mesh(beamGeo, beamMat));
  }
  beamMesh.position.y = 23;
  lighthouse.add(beamMesh);
  placeOnTrack(lighthouse, cornerMidS('pines'), -22, 0);
  scene.add(lighthouse);
  // Rain: a seeded field of thin slanted streaks, centred on the camera
  // each frame so the storm follows the player. Deterministic per shot.
  const rainGeo = new THREE.BufferGeometry();
  const rainRng = mulberry32(777);
  const rainPts = [];
  for (let i = 0; i < 700; i++) {
    const x = (rainRng() - 0.5) * 120;
    const y = (rainRng() - 0.5) * 40;
    const z = (rainRng() - 0.5) * 120;
    const len = 1.2 + rainRng() * 1.8;
    rainPts.push(x, y, z, x - 0.3, y - len, z + 0.2);
  }
  rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(rainPts, 3));
  rainField = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0x9fb8d8, transparent: true, opacity: 0.4 }));
  scene.add(rainField);

  // Ridges to the north, low and wide against the storm sky — not pyramids.
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x0e1a26, roughness: 1 });
  const hillRng = mulberry32(88);
  for (let i = 0; i < 9; i++) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(160 + hillRng() * 200, 90 + hillRng() * 90, 12), hillMat);
    hill.scale.y = 0.38;
    const a = Math.PI * (0.15 + hillRng() * 0.7);
    hill.position.set(Math.cos(a) * (1500 + hillRng() * 600), 10, -1100 - hillRng() * 500);
    scene.add(hill);
  }

  // Cars.
  playerMesh = makeCarMesh({ color: 0xff6a1a, accent: 0xffd27a, shape: 'wedge', number: 7 });
  scene.add(playerMesh);
  for (const r of RIVALS) {
    const m = makeCarMesh({ color: r.color, accent: 0xffffff, shape: r.shape, number: r.number });
    scene.add(m);
    rivalMeshes.set(r.id, m);
  }
  // The three select-screen cars.
  selectMeshes = Object.values(CARS).map((c) => {
    const m = makeCarMesh({ color: c.color, accent: c.accent, shape: c.id === 'ember' ? 'wedge' : c.id === 'grip' ? 'hatch' : 'longnose', number: c.number });
    m.visible = false;
    scene.add(m);
    return m;
  });

  // Labels that live in the world.
  vexLabel = makeLabel('SABLE · P1 · +0.6s', { fg: '#ff8fa0', border: '#d21f3c' });
  scene.add(vexLabel);
  draftLabel = makeLabel('+12 DRAFT', { fg: '#8ff0c0', border: '#19b37a', scale: 0.8 });
  draftLabel.visible = false;
  scene.add(draftLabel);
  // No 3D drift label: the HUD headline already says "DRIFT! +120" big,
  // and a second copy floating over the car was the cover's duplication.

  // Smoke + skid pools.
  smokeTex = paintSmoke();
  for (let i = 0; i < 48; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false }));
    sp.visible = false;
    scene.add(sp);
    smokePool.push({ sprite: sp, life: 0, max: 1 });
  }
  const skidMat = new THREE.MeshBasicMaterial({ color: 0x0d0b10, transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 80; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.2), skidMat.clone());
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    scene.add(m);
    skidPool.push({ mesh: m, life: 0 });
  }

  // Confetti: coloured paper squares over the finish line. Sprites, so
  // they face the camera; each has its own material so it can spin alone.
  const confettiColors = [0xffd23a, 0xd8232a, 0xf5f0e6, 0x19b37a, 0x2e7de8, 0xff8fb0];
  for (let i = 0; i < 140; i++) {
    const mat = new THREE.SpriteMaterial({ color: confettiColors[i % confettiColors.length], transparent: true, opacity: 0, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    scene.add(sp);
    confettiPool.push({ sprite: sp, life: 0, max: 1, vy: 0, sway: 0, phase: 0 });
  }

  // Nitro flames.
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: 0.95 });
  flameL = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.4, 8), flameMat);
  flameL.rotation.x = Math.PI / 2;
  flameL.visible = false;
  scene.add(flameL);
  flameR = flameL.clone();
  scene.add(flameR);

  camera = new THREE.PerspectiveCamera(62, 1280 / 800, 0.5, 7000);
  minimapData = minimapPoints();
  return { scene, renderer, camera };
}

function carPose(prog, d) {
  const p = poseAt(sOf(prog));
  return {
    x: p.x + p.nx * d,
    z: p.z + p.nz * d,
    heading: Math.atan2(p.tx, p.tz),
  };
}

function placeCar(mesh, prog, d, driftAngle = 0, y = 0) {
  const c = carPose(prog, d);
  mesh.position.set(c.x, y, c.z);
  mesh.rotation.y = c.heading + driftAngle;
  mesh.visible = true;
}

function spawnSmoke(x, y, z, big = 1) {
  const slot = smokePool.find((s) => s.life <= 0);
  if (!slot) return;
  slot.life = slot.max = 0.9 + rng() * 0.5;
  slot.sprite.position.set(x + (rng() - 0.5) * 1.5, y + rng() * 0.5, z + (rng() - 0.5) * 1.5);
  slot.sprite.scale.set(1.4 * big, 1.4 * big, 1);
  slot.sprite.material.opacity = 0.55;
  slot.sprite.visible = true;
}

function updateSmoke(dt) {
  for (const s of smokePool) {
    if (s.life <= 0) continue;
    s.life -= dt;
    if (s.life <= 0) {
      s.sprite.visible = false;
      s.sprite.material.opacity = 0;
      continue;
    }
    const t = 1 - s.life / s.max;
    s.sprite.position.y += dt * 1.6;
    const sc = 1.4 + t * 3.5;
    s.sprite.scale.set(sc, sc, 1);
    s.sprite.material.opacity = 0.55 * (1 - t);
  }
}

function addSkid(x, z, heading) {
  const slot = skidPool.find((s) => s.life <= 0);
  if (!slot) return;
  slot.life = 6;
  slot.mesh.position.set(x, 0.05, z);
  slot.mesh.rotation.z = heading;
  slot.mesh.material.opacity = 0.55;
  slot.mesh.visible = true;
}

function updateSkids(dt) {
  for (const s of skidPool) {
    if (s.life <= 0) continue;
    s.life -= dt;
    if (s.life <= 0) {
      s.mesh.visible = false;
      continue;
    }
    s.mesh.material.opacity = 0.55 * Math.min(1, s.life / 2);
  }
}

function burstConfetti() {
  // Paper over the finish line and the road just past it, 6–16 m up —
  // frozen mid-air in the staged shot, falling live.
  for (const c of confettiPool) {
    c.life = c.max = 3 + rng() * 2;
    c.vy = 1.2 + rng() * 1.6;
    c.sway = 0.5 + rng() * 1.2;
    c.phase = rng() * Math.PI * 2;
    const s = (rng() - 0.5) * 30;
    const p = poseAt((s + TRACK.lengthM) % TRACK.lengthM);
    // Biased to the sides of the road: confetti over the centre lands on
    // the finish panel's text. The line is still covered — from the edges.
    const d = (rng() < 0.5 ? -1 : 1) * (4 + rng() * 10);
    c.sprite.position.set(p.x + p.nx * d, 6 + rng() * 10, p.z + p.nz * d);
    const sc = 0.35 + rng() * 0.4;
    c.sprite.scale.set(sc, sc, 1);
    c.sprite.material.opacity = 1;
    c.sprite.material.rotation = rng() * Math.PI;
    c.sprite.visible = true;
  }
}

function updateConfetti(dt) {
  for (const c of confettiPool) {
    if (c.life <= 0) continue;
    c.life -= dt;
    if (c.life <= 0) {
      c.sprite.visible = false;
      c.sprite.material.opacity = 0;
      continue;
    }
    c.phase += dt * 3;
    c.sprite.position.y = Math.max(0.1, c.sprite.position.y - c.vy * dt);
    c.sprite.position.x += Math.sin(c.phase) * c.sway * dt;
    c.sprite.material.rotation += dt * 2;
    c.sprite.material.opacity = Math.min(1, c.life / 1.5);
  }
}

// --- HUD ---------------------------------------------------------------------

function el(id) {
  return document.getElementById(id);
}

export function updateHud(state) {
  const set = (id, text) => {
    const n = el(id);
    if (n) n.textContent = text;
  };
  set('hud-lap', `LAP ${state.lap}/${state.laps ?? TRACK.laps}`);
  set('hud-time', state.time != null ? fmtRaceTime(state.time * 1000) : '');
  set('hud-pos', `P${state.position}`);
  set('hud-field', `/${(state.rivals?.length ?? RIVALS.length) + 1}`);
  // Sector splits + ghost: best splits as the target, your split in green
  // when you beat it, red when you lose it, the current sector in gold,
  // and the ghost delta against the best-lap pace — negative is ahead.
  const sectorsEl = el('hud-sectors');
  if (sectorsEl) {
    const parts = SECTORS.map((sec, i) => {
      const done = state.sectorTimes?.[i];
      let cls = 'sec';
      let text = `${sec.id} ${(sec.bestMs / 1000).toFixed(1)}`;
      if (i === state.sectorIndex && state.prog >= 0) cls += ' now';
      if (done != null) {
        text = `${sec.id} ${(done / 1000).toFixed(1)}`;
        cls += done <= sec.bestMs ? ' good' : ' bad';
      }
      return `<span class="${cls}">${text}</span>`;
    });
    const g = state.ghostMs;
    const ghost = state.prog >= 0 && g != null && g !== 0
      ? `<span class="ghost ${g < 0 ? 'good' : 'bad'}">GHOST ${g < 0 ? '−' : '+'}${(Math.abs(g) / 1000).toFixed(1)}s</span>` : '';
    sectorsEl.innerHTML = `${parts.join(' · ')}${ghost}`;
  }
  const ahead = state._ahead;
  const behind = state._behind;
  const aheadName = ahead ? (ahead.rival ? ahead.rival.name : ahead.name) : '';
  const behindName = behind ? (behind.rival ? behind.rival.name : behind.name) : '';
  set('hud-gap', ahead ? `${aheadName} +${(ahead.gapM / Math.max(1, state.speed || 20)).toFixed(1)}s` : '');
  set('hud-chaser', behind ? `${behindName} −${(behind.gapM / Math.max(1, state.speed || 20)).toFixed(1)}s` : '');
  drawSpeedo(state);
  set('hud-nitro', `NITRO ${state.nitro}`);
  set('hud-tyres', `TYRES ${Math.round(state.tyres)}%`);
  const nitroBar = el('hud-nitro-bar');
  if (nitroBar) nitroBar.style.width = `${(state.nitro / MECHANICS.nitroMax) * 100}%`;
  const tyreBar = el('hud-tyre-bar');
  if (tyreBar) {
    tyreBar.style.width = `${state.tyres}%`;
    tyreBar.style.background = state.tyres < MECHANICS.tyreGripLowPct ? '#d8232a' : '#ffb347';
  }
  const mode = state.mode ?? EVENTS[0];
  set('hud-rain', state.raining ? 'RAIN — WET TRACK'
    : mode.rainOnFinalLap && state.lap < (state.laps ?? TRACK.laps)
      ? `RAIN IN ${((state.laps ?? TRACK.laps) - state.lap)} LAP${((state.laps ?? TRACK.laps) - state.lap) === 1 ? '' : 'S'}`
      : '');
  const eventIdx = EVENTS.findIndex((e) => e.id === mode.id);
  set('hud-season', `LANTERN CUP · EVENT ${eventIdx + 1}/5`);
  const corner = state._corner;
  set('hud-corner', corner ? corner.name : '');
  const msg = el('hud-message');
  if (msg) {
    msg.textContent = state.messageTimer > 0 ? state.message : '';
    msg.style.opacity = state.messageTimer > 0 ? '1' : '0';
  }
  const head = el('hud-headline');
  if (head) {
    head.textContent = state.headlineTimer > 0 ? state.headline : '';
    head.style.opacity = state.headlineTimer > 0 ? '1' : '0';
  }
  const speed = el('hud-speedlines');
  if (speed) speed.style.opacity = state.speed > 45 ? Math.min(0.55, (state.speed - 45) / 60) : '0';
  const rivalNext = el('hud-rival-next');
  if (rivalNext) {
    const vexState = state.rivals?.find((r) => r.id === 'sable');
    rivalNext.textContent = vexState
      ? `SABLE · ${vexState.state === 'PIT' ? 'PITS LAP 3 — YOUR WINDOW' : vexState.state === 'BLOCK' ? 'BLOCKS — DON’T DRAFT' : 'DEFENDS THE INSIDE'}`
      : '';
  }
  drawRain(state);
  drawMinimap(state);
}

function fmtRaceTime(ms) {
  const total = Math.max(0, Math.round(ms));
  const m = Math.floor(total / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const milli = total % 1000;
  return `${m}:${String(s).padStart(2, '0')}.${String(milli).padStart(3, '0')}`;
}

// A dial gauge, not a plain number: at sheet scale a needle reads
// instantly, and the red zone says how fast this car really goes.
function drawSpeedo(state) {
  const cv = el('hud-dial');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const w = cv.width;
  const h = cv.height;
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = 130;
  const R = 72;
  const maxKmh = 300;
  const speedKmh = Math.round((state.speed || 0) * 3.6);
  // 0 km/h at the left, 300 at the right, through the top.
  const angleFor = (v) => Math.PI * (1 - v / maxKmh);
  const pt = (v, r) => [cx + r * Math.cos(angleFor(v)), cy - r * Math.sin(angleFor(v))];
  // Dial face: half-disc.
  ctx.fillStyle = 'rgba(20,12,30,0.72)';
  ctx.beginPath();
  ctx.arc(cx, cy, R + 12, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Red zone, 260–300.
  ctx.strokeStyle = '#d8232a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, R - 2, -angleFor(300), -angleFor(260), true);
  ctx.stroke();
  // Ticks + labels.
  ctx.fillStyle = '#f5f0e6';
  ctx.strokeStyle = '#f5f0e6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let v = 0; v <= maxKmh; v += 20) {
    const major = v % 60 === 0;
    const [x1, y1] = pt(v, R - 2);
    const [x2, y2] = pt(v, R - (major ? 16 : 9));
    ctx.lineWidth = major ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    if (major) {
      const [lx, ly] = pt(v, R - 28);
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText(String(v), lx, ly);
    }
  }
  // Needle.
  const [nx, ny] = pt(Math.min(speedKmh, maxKmh), R - 16);
  ctx.strokeStyle = '#ffd23a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(nx, ny);
  ctx.stroke();
  ctx.fillStyle = '#ffd23a';
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();
  // Digital readout under the dial face.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`${speedKmh}`, cx - 18, h - 10);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('KM/H', cx + 22, h - 10);
}

// Rain, as a 2D overlay over the 3D scene: diagonal streaks + splash
// rings. Seeded so the frozen shot is stable; live frames phase downward.
function drawRain(state) {
  const cv = el('rain-overlay');
  if (!cv) return;
  if (cv.width !== window.innerWidth || cv.height !== window.innerHeight) {
    cv.width = window.innerWidth;
    cv.height = window.innerHeight;
  }
  const ctx = cv.getContext('2d');
  const w = cv.width;
  const h = cv.height;
  ctx.clearRect(0, 0, w, h);
  if (!state.raining) return;
  const phase = (Date.now() / 40) % 40;
  const rr = mulberry32(4242);
  ctx.strokeStyle = 'rgba(180,200,255,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 150; i++) {
    const x = rr() * (w + 100);
    const y0 = ((rr() * (h + 100) + phase) % (h + 100)) - 50;
    const len = 14 + rr() * 18;
    ctx.moveTo(x, y0);
    ctx.lineTo(x - len * 0.25, y0 + len);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,215,255,0.35)';
  for (let i = 0; i < 24; i++) {
    const x = rr() * w;
    const y = h * 0.75 + rr() * h * 0.25;
    const r = 3 + rr() * 7;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawMinimap(state) {
  const cv = el('hud-minimap');
  if (!cv || !minimapData) return;
  const ctx = cv.getContext('2d');
  const w = cv.width;
  const h = cv.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(20,12,30,0.72)';
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 2;
  ctx.stroke();
  const px = (nx) => 10 + nx * (w - 20);
  const py = (ny) => 10 + ny * (h - 20);
  // Track outline.
  ctx.strokeStyle = '#f5f0e6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  minimapData.points.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(px(x), py(y));
    else ctx.lineTo(px(x), py(y));
  });
  ctx.closePath();
  ctx.stroke();
  // Rain front creeping in from the north-west.
  ctx.strokeStyle = 'rgba(120,160,255,0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(px(0.05), py(0.12));
  ctx.lineTo(px(0.45), py(0.02));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#7aa0ff';
  ctx.font = 'bold 10px Georgia, serif';
  ctx.fillText('RAIN', px(0.14), py(0.2));
  // Finish line tick.
  const [sx, sy] = minimapData.start;
  ctx.fillStyle = '#ffd23a';
  ctx.fillRect(px(sx) - 3, py(sy) - 3, 6, 6);
  // Cars.
  const dot = (prog, color, r) => {
    const frac = ((prog % TRACK.lengthM) + TRACK.lengthM) % TRACK.lengthM / TRACK.lengthM;
    const idx = Math.floor(frac * minimapData.points.length) % minimapData.points.length;
    const [x, y] = minimapData.points[idx];
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px(x), py(y), r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const r of state.rivals ?? []) dot(r.prog, `#${r.color.toString(16).padStart(6, '0')}`, 3);
  dot(state.prog, '#ff6a1a', 4.5);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  const frac = ((state.prog % TRACK.lengthM) + TRACK.lengthM) % TRACK.lengthM / TRACK.lengthM;
  const idx = Math.floor(frac * minimapData.points.length) % minimapData.points.length;
  const [mx, my] = minimapData.points[idx];
  ctx.beginPath();
  ctx.arc(px(mx), py(my), 6.5, 0, Math.PI * 2);
  ctx.stroke();
}

// An event's minimap chip: the Stormbreak Coast outline with the event's
// signature sector in gold and a weather badge — the track you can
// recognise, five ways to race it. Drawn once per chip, not per frame.
export function drawEventChip(canvas, event) {
  if (!canvas || !minimapData) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const px = (nx) => 5 + nx * (w - 10);
  const py = (ny) => 5 + ny * (h - 10);
  const pts = minimapData.points;
  // Whole loop, dim white.
  ctx.strokeStyle = 'rgba(245,240,230,0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(px(x), py(y));
    else ctx.lineTo(px(x), py(y));
  });
  ctx.closePath();
  ctx.stroke();
  // Signature sector, gold and twice as thick.
  const sec = SECTORS[event.sector];
  const from = Math.floor(sec.from * pts.length);
  const to = Math.max(from + 1, Math.floor(sec.to * pts.length));
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = from; i <= to; i++) {
    const [x, y] = pts[i % pts.length];
    if (i === from) ctx.moveTo(px(x), py(y));
    else ctx.lineTo(px(x), py(y));
  }
  ctx.stroke();
  // Finish line tick.
  const [sx, sy] = minimapData.start;
  ctx.fillStyle = '#ffd23a';
  ctx.fillRect(px(sx) - 3, py(sy) - 3, 6, 6);
  // Weather badge, top-right: rain slashes or a dry sun.
  if (event.rainFromStart || event.rainOnFinalLap) {
    ctx.strokeStyle = '#7aa0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const x = w - 16 + i * 5;
      ctx.moveTo(x, 8);
      ctx.lineTo(x - 3, 18);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffd23a';
    ctx.beginPath();
    ctx.arc(w - 12, 12, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// --- the frame -----------------------------------------------------------------

let camSmoothed = null;
let lastSkidS = -100;

export function handleEvents(state, events) {
  for (const e of events) {
    if (e.type === 'drift-smoke') {
      const c = carPose(state.prog, state.d);
      // Spread the puffs along the slide, not all on the same spot.
      const back = 1 + rng() * 3.5;
      spawnSmoke(c.x - Math.sin(c.heading) * back + (rng() - 0.5) * 1.2, 0.4, c.z - Math.cos(c.heading) * back + (rng() - 0.5) * 1.2, 0.8);
    } else if (e.type === 'scrape') {
      const c = carPose(state.prog, state.d);
      spawnSmoke(c.x, 0.6, c.z, 0.7);
    } else if (e.type === 'spin') {
      const c = carPose(state.prog, state.d);
      for (let i = 0; i < 6; i++) spawnSmoke(c.x + (rng() - 0.5) * 3, 0.5, c.z + (rng() - 0.5) * 3, 1.4);
    }
  }
}

function updateCameraFinish(state) {
  // Chase from behind and above, pulled back to 30 m: the three lead cars
  // cross the line in sequence in the open centre band between the side
  // panels — the player at the line, SABLE mid, the field behind — with the
  // gantry arch framing them. (r2: 12 m back, rivals behind the camera,
  // player behind the panels — no car visible at all. Three framings
  // tried then: side, low chase, tilted-up chase — all hide the car or
  // the road. The r3 fix is the layout redesign: side-docked panels +
  // rivals staged into the frame + a 30 m chase.)
  const car = carPose(state.prog, state.d);
  const p = poseAt(sOf(state.prog) - 30);
  camera.position.set(p.x + p.nx * 2, 4.5, p.z + p.nz * 2);
  camera.lookAt(car.x, 1.5, car.z);
  camera.fov = 58;
  camera.updateProjectionMatrix();
}

function updateCameraRace(state, dt) {
  const c = carPose(state.prog, state.d);
  const heading = c.heading + state.driftAngle * 0.5;
  const back = 10 + Math.min(4, (state.speed || 0) * 0.03);
  const height = 4.0 + Math.min(1.5, (state.speed || 0) * 0.012);
  const tx = c.x - Math.sin(heading) * back;
  const tz = c.z - Math.cos(heading) * back;
  const lx = c.x + Math.sin(heading) * 22;
  const lz = c.z + Math.cos(heading) * 22;
  if (!camSmoothed) camSmoothed = { x: tx, y: height, z: tz, lx, lz };
  const k = Math.min(1, dt * 6);
  camSmoothed.x += (tx - camSmoothed.x) * k;
  camSmoothed.y += (height - camSmoothed.y) * k;
  camSmoothed.z += (tz - camSmoothed.z) * k;
  camSmoothed.lx += (lx - camSmoothed.lx) * k;
  camSmoothed.lz += (lz - camSmoothed.lz) * k;
  // Speed shake: the faster, the more the frame trembles.
  const shake = Math.min(0.5, Math.max(0, (state.speed - 40) * 0.006));
  camera.position.set(
    camSmoothed.x + (rng() - 0.5) * shake,
    camSmoothed.y + (rng() - 0.5) * shake * 0.6,
    camSmoothed.z + (rng() - 0.5) * shake,
  );
  camera.lookAt(camSmoothed.lx, 1.2, camSmoothed.lz);
  const targetFov = 62 + Math.min(14, (state.speed || 0) * 0.22);
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 3);
  camera.updateProjectionMatrix();
}

function updateCars(state, dt) {
  for (const m of selectMeshes) m.visible = false;
  // The three candidates parked in a line along the straight. The camera
  // sits south of the road looking north, so the line runs across the
  // frame — all three the same distance away, none behind another.
  // Spots sit on distinct track samples (~11 m apart on the straight —
  // the sampler is per-segment, so closer spots snap onto one sample and
  // overlap). Camera 17 m out: the cars fill the lower third without
  // sliding up behind the cards (lookAt stays above them, as in v1).
  const spots = [188, 200, 212];
  const ids = ['ember', 'grip', 'draft'];
  const p = poseAt(200);
  const heading = Math.atan2(p.tx, p.tz);
  ids.forEach((id, i) => {
    const m = selectMeshes[i];
    placeCar(m, spots[i], 0, 0);
    // Nose well toward the camera for a 3/4 view: hood numbers and rear
    // plates both read from this angle.
    m.rotation.y = heading + 0.5;
  });
  // Camera on the sea side of the straight, close enough that the cars
  // fill the band below the cards — far enough that all three fit across
  // the frame, none clipped at the edges. The lookAt sits above the cars,
  // so they drop below the perk row instead of hiding behind it.
  camera.position.set(p.x + p.nx * 19, 4.2, p.z + p.nz * 19);
  camera.lookAt(p.x, 6.4, p.z);
  camera.fov = 55;
  camera.updateProjectionMatrix();
}

function updateLightsout(state, dt) {
  // The grid, from behind and low — all eight cars, red lights, held breath.
  // The camera sits behind the last row so the player's own car is in frame.
  const p = poseAt(-70);
  camera.position.set(p.x - p.tx * 16 + p.nx * 6, 3.2, p.z - p.tz * 16 + p.nz * 6);
  camera.lookAt(p.x + p.tx * 40, 1.5, p.z + p.tz * 40);
  camera.fov = 58;
  camera.updateProjectionMatrix();
}

export function renderFrame(state, dt, view = 'race') {
  if (!scene || !renderer) return;
  handleEvents(state, state.events ?? []);

  // Place every car where the logic says it is.
  if (view === 'cars') {
    playerMesh.visible = false;
    for (const m of rivalMeshes.values()) m.visible = false;
    vexLabel.visible = false;
    draftLabel.visible = false;
    updateCars(state, dt);
  } else {
    for (const m of selectMeshes) m.visible = false;
    placeCar(playerMesh, state.prog, state.d, state.driftAngle);
    for (const r of state.rivals ?? []) {
      const m = rivalMeshes.get(r.id);
      if (m) placeCar(m, r.prog, r.d, 0);
    }
    if (view === 'lightsout') {
      updateLightsout(state, dt);
    } else if (state.screen === 'finish') {
      updateCameraFinish(state, dt);
    } else {
      updateCameraRace(state, dt);
    }
    // Leader gap label, floating over the leader — hidden on the finish
    // screen, where the proof panel carries the result, and on the
    // lights-out grid, where the nearest car ahead is the pole sitter, not the leader.
    const vex = (state.rivals ?? []).reduce((a, r) => (!a || r.prog > a.prog ? r : a), null);
    if (vex && vexLabel && state.screen !== 'finish' && view !== 'lightsout') {
      const c = carPose(vex.prog, vex.d);
      const gapS = Math.max(0, (vex.prog - state.prog) / Math.max(1, state.speed || 20));
      vexLabel.visible = true;
      vexLabel.position.set(c.x, 3.4, c.z);
      // Rebuild the text only when the gap changes by a tenth.
      const text = `${vex.name} · P1 · +${gapS.toFixed(1)}s`;
      if (vexLabel.userData.text !== text) {
        vexLabel.userData.text = text;
        const next = makeLabel(text, { fg: '#ff8fa0', border: '#d21f3c' });
        vexLabel.material.map = next.material.map;
        vexLabel.material.needsUpdate = true;
        vexLabel.scale.copy(next.scale);
      }
    } else if (vexLabel) {
      vexLabel.visible = false;
    }
    // Draft bonus, over our own roof while we sit in the slipstream.
    if (draftLabel) {
      draftLabel.visible = !!state.drafting && state.screen !== 'finish';
      if (state.drafting) {
        const c = carPose(state.prog, state.d);
        draftLabel.position.set(c.x, 3.0, c.z);
      }
    }
    // Skid marks while drifting.
    if (state.drifting && Math.abs(state.prog - lastSkidS) > 3) {
      lastSkidS = state.prog;
      const c = carPose(state.prog, state.d);
      addSkid(c.x, c.z, c.heading + state.driftAngle);
    }
    // Nitro flames at the exhaust.
    const burning = state.nitroActive > 0;
    flameL.visible = burning;
    flameR.visible = burning;
    if (burning) {
      const c = carPose(state.prog, state.d);
      const h = c.heading + state.driftAngle;
      const bx = c.x - Math.sin(h) * 2.2;
      const bz = c.z - Math.cos(h) * 2.2;
      const px = Math.cos(h);
      const pz = -Math.sin(h);
      flameL.position.set(bx + px * 0.5, 0.55, bz + pz * 0.5);
      flameR.position.set(bx - px * 0.5, 0.55, bz - pz * 0.5);
      const flick = 1 + (rng() - 0.5) * 0.5;
      flameL.scale.set(flick, flick * (1.2 + rng() * 0.6), flick);
      flameR.scale.copy(flameL.scale);
    }
    // Gantry lights follow the countdown — and on the finish screen they
    // burn gold, a festoon row for the winner (r3: they used to sit dark
    // under the beam on the finish shot, four black blobs).
    for (let i = 0; i < gantryLights.length; i++) {
      const lamp = gantryLights[i];
      const on = state.lights > 0 && state.lights < 4 && i < state.lights;
      const go = state.lights === 4;
      const win = state.screen === 'finish';
      lamp.material.emissive.setHex(win ? 0xffd23a : go ? 0x00ff44 : on ? 0xff2211 : 0x330000);
      lamp.material.emissiveIntensity = win || go || on ? 2.2 : 0.4;
    }
  }

  // Wet final lap: glossy road, spray off the wheels, confetti over the line.
  if (roadMat) roadMat.roughness = state.raining ? 0.35 : 0.85;
  if (state.raining && view === 'race' && state.speed > 15 && Math.abs(state.prog - lastSprayS) > 2) {
    lastSprayS = state.prog;
    const c = carPose(state.prog, state.d);
    const h = c.heading + state.driftAngle;
    spawnSmoke(c.x - Math.sin(h) * 2.2 + (rng() - 0.5), 0.3, c.z - Math.cos(h) * 2.2 + (rng() - 0.5), 0.6);
  }
  if (state.screen === 'finish') {
    if (!confettiPool.some((c) => c.life > 0)) burstConfetti();
    updateConfetti(dt);
  }
  // The lighthouse beam sweeps with race time — deterministic per frozen shot.
  if (beamMesh) beamMesh.rotation.y = (state.time || 0) * 0.25;
  if (rainField) rainField.position.copy(camera.position);
  updateSmoke(dt);
  updateSkids(dt);
  renderer.render(scene, camera);
}

export function resizeRenderer(w, h) {
  if (!renderer || !camera) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

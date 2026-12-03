// The renderer: WebGL setup, lights, cameras, the cars, and the small effects
// that sell speed (smoke, skids, spray, flames, confetti). It knows nothing
// about the HUD or the screens — buildWorld() builds the city, hud.js draws
// the panel, main.js runs the race.

import { CARS, CORNERS, RIVALS, TRACK } from './config.js';
import { poseAt } from './track.js';
import { sOf } from './world.js';
import { buildWorld } from './scene.js';
import { makeCar } from './carMesh.js';
import { makeGlowTexture, makeSmokeTexture } from './textures.js';
import { mulberry32 } from './random.js';

const THREE = window.THREE;

let scene = null;
let renderer = null;
let camera = null;
let world = null;
let playerMesh = null;
const rivalMeshes = new Map();
const selectMeshes = [];
const smokePool = [];
const skidPool = [];
const confettiPool = [];
const startLights = [];
let flameL = null;
let flameR = null;
let rng = mulberry32(20261203);
let camSmoothed = null;
let lastSkidS = -100;
let lastSprayS = -100;

const SKID_GEO = new THREE.PlaneGeometry(0.46, 2.2).rotateX(-Math.PI / 2);
const CONFETTI_COLORS = [0xffd23a, 0xff2f9a, 0x38e6ff, 0xffffff, 0x8a5cf6, 0xff6a1a];

export function resetEffectRng(seed = 20261203) {
  rng = mulberry32(seed);
}

function disposeWorld() {
  if (!world) return;
  scene.remove(world);
  world.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m.map && m.map.__owned) m.map.dispose();
        m.dispose();
      }
    }
  });
  world = null;
}

// Swap the city and the roads for another circuit, keeping the renderer,
// lights and car meshes. Used when the player picks a track.
export function rebuildWorld() {
  if (!scene) return;
  disposeWorld();
  world = buildWorld();
  scene.add(world);
  playerMesh = refreshLivery(playerMesh, 'ember');
  for (const r of RIVALS) {
    const old = rivalMeshes.get(r.id);
    if (old) {
      scene.remove(old);
      rivalMeshes.delete(r.id);
    }
    const mesh = makeCar({ color: r.color, accent: 0xffffff, number: r.number, shape: r.shape, circuit: TRACK.id });
    rivalMeshes.set(r.id, mesh);
    scene.add(mesh);
  }
  makeSelectMeshes();
  camSmoothed = null;
  lastSkidS = -100;
  lastSprayS = -100;
}

function refreshLivery(old, id) {
  if (old) scene.remove(old);
  const car = CARS[id];
  const mesh = makeCar({ color: car.color, accent: car.accent, number: car.number, shape: 'wedge', circuit: TRACK.id });
  scene.add(mesh);
  playerMesh = mesh;
  return mesh;
}

function makeSelectMeshes() {
  for (const m of selectMeshes) scene.remove(m);
  selectMeshes.length = 0;
  for (const id of Object.keys(CARS)) {
    const car = CARS[id];
    const mesh = makeCar({ color: car.color, accent: car.accent, number: car.number, shape: 'wedge', circuit: TRACK.id });
    mesh.visible = false;
    selectMeshes.push(mesh);
    scene.add(mesh);
  }
}

// Five little lamp pods under the gantry beam, so the start line counts down
// in the 3D world too, not just in the HUD.
function addStartLights() {
  const p = poseAt(0);
  const tex = makeGlowTexture(THREE);
  for (let i = 0; i < 5; i++) {
    const d = (i - 2) * 1.55;
    const mat = new THREE.MeshBasicMaterial({ color: 0x2a0a12 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), mat);
    bulb.position.set(p.x + p.nx * d, 7.55, p.z + p.nz * d);
    scene.add(bulb);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, color: 0x000000, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    halo.position.copy(bulb.position);
    halo.scale.set(3.4, 3.4, 1);
    scene.add(halo);
    startLights.push({ mat, halo });
  }
}

export function initRenderer(canvasEl) {
  const LOW = new URLSearchParams(location.search).has('low');
  renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(LOW ? 0.5 : 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0614);
  scene.fog = new THREE.Fog(0x140c28, 420, 1500);

  // Night lighting: a cold moon key, a magenta bounce from the city signs,
  // and enough ambient that the cars read as paint rather than silhouettes.
  scene.add(new THREE.AmbientLight(0x6a5ca8, 1.15));
  const hemi = new THREE.HemisphereLight(0x4a3f8a, 0x120a1e, 0.85);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xb9c8ff, 1.15);
  key.position.set(-420, 620, 380);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff3f9a, 0.55);
  rim.position.set(500, 260, -620);
  scene.add(rim);

  world = buildWorld();
  scene.add(world);
  addStartLights();

  // Cars.
  playerMesh = refreshLivery(null, 'ember');
  for (const r of RIVALS) {
    const mesh = makeCar({ color: r.color, accent: 0xffffff, number: r.number, shape: r.shape, circuit: TRACK.id });
    rivalMeshes.set(r.id, mesh);
    scene.add(mesh);
  }
  makeSelectMeshes();

  // Effects pools.
  const smokeTex = makeSmokeTexture(THREE);
  for (let i = 0; i < 26; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: smokeTex, color: 0xc8bdf0, transparent: true, opacity: 0,
      depthWrite: false,
    }));
    sprite.visible = false;
    scene.add(sprite);
    smokePool.push({ sprite, life: 0, max: 1 });
  }
  for (let i = 0; i < 44; i++) {
    const mesh = new THREE.Mesh(SKID_GEO, new THREE.MeshBasicMaterial({
      color: 0x05030a, transparent: true, opacity: 0, depthWrite: false,
    }));
    mesh.visible = false;
    scene.add(mesh);
    skidPool.push({ mesh, life: 0 });
  }
  const glow = makeGlowTexture(THREE);
  for (let i = 0; i < 90; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glow, color: CONFETTI_COLORS[i % CONFETTI_COLORS.length], transparent: true,
      opacity: 0, depthWrite: false,
    }));
    sprite.visible = false;
    scene.add(sprite);
    confettiPool.push({ sprite, life: 0, max: 1, vy: 1, sway: 1, phase: 0 });
  }

  const flameMat = new THREE.SpriteMaterial({
    map: glow, color: 0x66d8ff, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  flameL = new THREE.Sprite(flameMat.clone());
  flameR = new THREE.Sprite(flameMat.clone());
  for (const f of [flameL, flameR]) {
    f.visible = false;
    f.scale.set(1.2, 2.4, 1);
    scene.add(f);
  }

  camera = new THREE.PerspectiveCamera(64, 1280 / 800, 0.4, 4000);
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
  return mesh;
}

function spawnSmoke(x, y, z, big = 1) {
  const slot = smokePool.find((s) => s.life <= 0);
  if (!slot) return;
  slot.life = slot.max = 0.9 + rng() * 0.5;
  slot.sprite.position.set(x + (rng() - 0.5) * 1.6, y + rng() * 0.5, z + (rng() - 0.5) * 1.6);
  slot.sprite.scale.set(1.6 * big, 1.6 * big, 1);
  slot.sprite.material.opacity = 0.4;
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
    s.sprite.position.y += dt * 1.8;
    const sc = 1.6 + t * 4.2;
    s.sprite.scale.set(sc, sc, 1);
    s.sprite.material.opacity = 0.4 * (1 - t);
  }
}

function addSkid(x, z, heading) {
  const slot = skidPool.find((s) => s.life <= 0);
  if (!slot) return;
  slot.life = 6;
  slot.mesh.position.set(x, 0.055, z);
  slot.mesh.rotation.y = heading;
  slot.mesh.material.opacity = 0.5;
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
    s.mesh.material.opacity = 0.5 * Math.min(1, s.life / 2);
  }
}

function burstConfetti() {
  for (const c of confettiPool) {
    c.life = c.max = 3 + rng() * 2;
    c.vy = 1.2 + rng() * 1.8;
    c.sway = 0.5 + rng() * 1.2;
    c.phase = rng() * Math.PI * 2;
    const s = (rng() - 0.5) * 34;
    const p = poseAt((s + TRACK.lengthM) % TRACK.lengthM);
    // Biased to the sides: the finish panel owns the middle of the frame.
    const d = (rng() < 0.5 ? -1 : 1) * (4 + rng() * 11);
    c.sprite.position.set(p.x + p.nx * d, 6 + rng() * 10, p.z + p.nz * d);
    const sc = 0.4 + rng() * 0.5;
    c.sprite.scale.set(sc, sc * 0.7, 1);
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

export function handleEvents(state, events) {
  for (const e of events) {
    if (e.type === 'drift-smoke') {
      const c = carPose(state.prog, state.d);
      const back = 1 + rng() * 3.5;
      spawnSmoke(
        c.x - Math.sin(c.heading) * back + (rng() - 0.5) * 1.2,
        0.35,
        c.z - Math.cos(c.heading) * back + (rng() - 0.5) * 1.2,
        0.8,
      );
    } else if (e.type === 'scrape') {
      const c = carPose(state.prog, state.d);
      spawnSmoke(c.x, 0.6, c.z, 0.7);
    } else if (e.type === 'spin') {
      const c = carPose(state.prog, state.d);
      for (let i = 0; i < 6; i++) spawnSmoke(c.x + (rng() - 0.5) * 3, 0.5, c.z + (rng() - 0.5) * 3, 1.4);
    }
  }
}

function updateCameraRace(state, dt) {
  const c = carPose(state.prog, state.d);
  const heading = c.heading + state.driftAngle * 0.5;
  const speed = state.speed || 0;
  // Low and close: the road rush past the wing is what sells 247 km/h.
  const back = 8.6 + Math.min(4.2, speed * 0.032);
  const height = 3.3 + Math.min(1.5, speed * 0.011);
  const tx = c.x - Math.sin(heading) * back;
  const tz = c.z - Math.cos(heading) * back;
  const lx = c.x + Math.sin(heading) * 24;
  const lz = c.z + Math.cos(heading) * 24;
  if (!camSmoothed) camSmoothed = { x: tx, y: height, z: tz, lx, lz };
  const k = Math.min(1, dt * 6);
  camSmoothed.x += (tx - camSmoothed.x) * k;
  camSmoothed.y += (height - camSmoothed.y) * k;
  camSmoothed.z += (tz - camSmoothed.z) * k;
  camSmoothed.lx += (lx - camSmoothed.lx) * k;
  camSmoothed.lz += (lz - camSmoothed.lz) * k;
  const shake = Math.min(0.42, Math.max(0, (speed - 40) * 0.006));
  camera.position.set(
    camSmoothed.x + (rng() - 0.5) * shake,
    camSmoothed.y + (rng() - 0.5) * shake * 0.6,
    camSmoothed.z + (rng() - 0.5) * shake,
  );
  camera.up.set(0, 1, 0);
  camera.lookAt(camSmoothed.lx, 1.2, camSmoothed.lz);
  camera.rotateZ(-state.driftAngle * 0.05);
  const targetFov = 64 + Math.min(16, speed * 0.2);
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 3);
  camera.updateProjectionMatrix();
}

// A still, low three-quarter camera for the finish: the car crosses under the
// proof panels, so aim above it and let it sit high in the lower third.
function updateCameraFinish(state) {
  const c = carPose(state.prog, state.d);
  const h = c.heading;
  camera.position.set(c.x - Math.sin(h) * 12.5 + Math.cos(h) * 6.0, 3.2, c.z - Math.cos(h) * 12.5 - Math.sin(h) * 6.0);
  camera.up.set(0, 1, 0);
  // Aim left of the car so it lands in the open lower-right corner, clear of
  // both proof columns and the "PRESS R" line.
  camera.lookAt(c.x + Math.cos(h) * 5.0, 4.95, c.z - Math.sin(h) * 5.0);
  camera.fov = 55;
  camera.updateProjectionMatrix();
}

function updateCars(state, dt) {
  // Showroom: the three cars nose-out across the start straight, the camera
  // ahead and to the left so wings, plates and headlights all read. The line
  // sits above the car cards and clear of the circuit column on the right.
  const ids = ['ember', 'grip', 'draft'];
  const dslots = [4.6, 0, -4.6];
  const p = poseAt(191);
  const heading = Math.atan2(p.tx, p.tz);
  ids.forEach((id, i) => {
    const m = selectMeshes[i];
    if (!m) return;
    placeCar(m, 191, dslots[i], 0);
    m.rotation.y = heading + 0.06 * (i - 1);
    m.visible = true;
  });
  camera.position.set(p.x + p.tx * 11.6 + p.nx * 4.4, 2.6, p.z + p.tz * 11.6 + p.nz * 4.4);
  camera.up.set(0, 1, 0);
  camera.lookAt(p.x - p.nx * 1.4, 0.95, p.z - p.nz * 1.4);
  camera.fov = 47;
  camera.updateProjectionMatrix();
}

function updateLightsout() {
  // Low behind P8: the player is 56 m from the line, VEX on pole.
  const p = poseAt(-63);
  camera.position.set(p.x - p.tx * 5 + p.nx * 2.4, 1.7, p.z - p.tz * 5 + p.nz * 2.4);
  camera.up.set(0, 1, 0);
  camera.lookAt(p.x + p.tx * 26, 1.0, p.z + p.tz * 26);
  camera.fov = 62;
  camera.updateProjectionMatrix();
}

function spinWheels(mesh, speed, dt) {
  const wheels = mesh?.userData?.wheels;
  if (!wheels) return;
  const spin = (speed / 0.34) * dt;
  for (const w of wheels) w.rotation.x -= spin;
}

export function renderFrame(state, dt, view = 'race') {
  if (!scene || !renderer) return;
  handleEvents(state, state.events ?? []);

  if (view === 'cars') {
    playerMesh.visible = false;
    for (const m of rivalMeshes.values()) m.visible = false;
    for (const l of [flameL, flameR]) l.visible = false;
    updateCars(state, dt);
  } else {
    for (const m of selectMeshes) m.visible = false;
    placeCar(playerMesh, state.prog, state.d, state.driftAngle);
    spinWheels(playerMesh, state.speed, dt);
    for (const r of state.rivals ?? []) {
      const m = rivalMeshes.get(r.id);
      if (!m) continue;
      placeCar(m, r.prog, r.d, 0);
      spinWheels(m, state.speed, dt);
    }
    if (view === 'lightsout') {
      updateLightsout();
    } else if (state.screen === 'finish') {
      updateCameraFinish(state);
    } else {
      updateCameraRace(state, dt);
    }
    // Skids + spray.
    if (state.drifting && Math.abs(state.prog - lastSkidS) > 3) {
      lastSkidS = state.prog;
      const c = carPose(state.prog, state.d);
      addSkid(c.x - Math.sin(c.heading) * 1.6, c.z - Math.cos(c.heading) * 1.6, c.heading);
    }
    if (state.raining && view === 'race' && state.speed > 15 && Math.abs(state.prog - lastSprayS) > 2) {
      lastSprayS = state.prog;
      const c = carPose(state.prog, state.d);
      const h = c.heading + state.driftAngle;
      spawnSmoke(c.x - Math.sin(h) * 2.2 + (rng() - 0.5), 0.3, c.z - Math.cos(h) * 2.2 + (rng() - 0.5), 0.55);
    }
    // Nitro flames.
    const burning = state.nitroActive > 0;
    for (const f of [flameL, flameR]) f.visible = burning;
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
      flameL.scale.set(flick, flick * (1.2 + rng() * 0.6), 1);
      flameR.scale.copy(flameL.scale);
    }
  }

  // Start lights: three reds then green.
  for (let i = 0; i < startLights.length; i++) {
    const { mat, halo } = startLights[i];
    if (i > 2) continue;
    const on = state.lights > 0 && state.lights < 4 && i < state.lights;
    const go = state.lights === 4;
    const hex = go ? 0x2bff6a : on ? 0xff1e3c : 0x22060c;
    mat.color.setHex(hex);
    halo.material.color.setHex(go ? 0x2bff6a : on ? 0xff1e3c : 0x000000);
  }

  if (state.screen === 'finish') {
    if (!confettiPool.some((c) => c.life > 0)) burstConfetti();
    updateConfetti(dt);
  }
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

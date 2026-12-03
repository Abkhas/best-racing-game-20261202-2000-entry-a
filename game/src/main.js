// MOONWHARF — boot, screen routing and the fixed-step clock.
// The canvas is the live harbour; #ui is a fixed 1280×800 stage scaled to the
// window. Menus keep a staged race behind them; the race screen gets the real
// one. Everything numeric lives in config/world; nothing is faked here.

import { SAVE_STATE, PART_BY_ID, upgradeCost } from './config.js';
import { createRace, update, liveTower } from './world.js';
import { createRenderer } from './render.js';
import { createHud } from './hud.js';
import { createInput, attachInput, readInput } from './input.js';
import {
  createAudio, ensureAudio, updateAudio, playEventSound, toggleMute,
} from './audio.js';
import { stageShot, shotInfo } from './shots.js';

const clone = (value) => JSON.parse(JSON.stringify(value));
const root = document.getElementById('ui');
const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);

const save = clone(SAVE_STATE);
const input = createInput();
const audio = createAudio();
attachInput(input);

const view = {
  screen: 'cover',
  race: null,
  backdrop: null,
  confetti: 0,
  finishDelay: 0,
  finishShown: false,
  shot: false,
};

const hud = createHud(root, {
  getSave: () => save,
  onStart: () => startRace(),
  onBuyTuning: (id) => buyTuning(id),
  onBuyPart: (id) => buyPart(id),
});

// ------------------------------------------------------------------- scaling
function fit() {
  renderer.resize(window.innerWidth, window.innerHeight);
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  root.style.transform = `translate(-50%, -50%) scale(${s})`;
}

// ------------------------------------------------------------------- state
function showCover() {
  const shot = stageShot('cover', save);
  view.screen = 'cover';
  view.backdrop = shot;
  view.race = null;
  view.confetti = 0;
  view.finishShown = false;
  hud.setScreen('cover');
}

function showGarage() {
  const shot = stageShot('garage', save);
  view.screen = 'garage';
  view.backdrop = shot;
  view.race = null;
  view.confetti = 0;
  hud.setScreen('garage');
  hud.renderGarage(save);
}

function startRace() {
  view.race = createRace({ save });
  view.screen = 'race';
  view.backdrop = null;
  view.confetti = 0;
  view.finishDelay = 0;
  view.finishShown = false;
  hud.setScreen('race');
  hud.updateCircuit(view.race);
}

function openFinish() {
  if (!view.race?.finishLedger) return;
  view.finishShown = true;
  const ledger = view.race.finishLedger;
  if (!view.shot) {
    save.credits = ledger.balance;
    const me = ledger.standings.find((r) => r.player);
    if (me) save.points = me.pts;
    save.round = Math.min(save.rounds, save.round + 1);
  }
  view.screen = 'finish';
  view.backdrop = {
    race: view.race,
    camera: { anchorX: 0.5, anchorY: 0.6 },
    t: view.race.time / 1000,
    confetti: 1,
  };
  view.confetti = 1;
  hud.setScreen('finish');
  hud.renderFinish(ledger);
}

// ------------------------------------------------------------------- shop
function buyTuning(id) {
  if (!save.tuning) return;
  const level = save.tuning[id] || 0;
  if (level >= 5) return;
  const cost = upgradeCost(id, level + 1);
  if (save.credits < cost) return;
  save.credits -= cost;
  save.tuning[id] = level + 1;
  hud.renderGarage(save);
}

function buyPart(id) {
  const part = PART_BY_ID[id];
  if (!part || save.owned.includes(id) || save.credits < part.price) return;
  save.credits -= part.price;
  save.owned.push(id);
  hud.renderGarage(save);
}

// ------------------------------------------------------------------- render
function activeCamera() {
  if (view.backdrop) return view.backdrop.camera;
  return { anchorX: 0.46, anchorY: 0.655 };
}

function draw() {
  if (view.screen === 'race' && view.race) {
    const cam = view.shot && view.backdrop?.camera ? view.backdrop.camera : { anchorX: 0.46, anchorY: 0.655 };
    renderer.draw(view.race, {
      t: view.race.time / 1000,
      confetti: view.confetti,
      anchorX: cam.anchorX,
      anchorY: cam.anchorY,
      zoom: cam.zoom,
      northUp: cam.northUp,
    });
    hud.updateRace(view.race);
    hud.updateTower(liveTower(view.race));
    return;
  }
  const scene = view.backdrop;
  if (!scene) return;
  renderer.draw(scene.race, {
    t: scene.t,
    confetti: scene.confetti ?? view.confetti,
    anchorX: scene.camera.anchorX,
    anchorY: scene.camera.anchorY,
    zoom: scene.camera.zoom,
    northUp: scene.camera.northUp,
  });
}

function drainEvents(race) {
  if (!race.events.length) return;
  for (const event of race.events) playEventSound(audio, event);
  race.events.length = 0;
}

// ------------------------------------------------------------------- clock
let last = performance.now();
let accum = 0;
const STEP = 1 / 60;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  const ctl = readInput(input);

  if (ctl.mute) toggleMute(audio);

  if (view.screen === 'cover') {
    if (ctl.confirm) startRace();
    else if (ctl.garage) showGarage();
  } else if (view.screen === 'garage') {
    if (ctl.confirm || ctl.restart) startRace();
    else if (ctl.garage || ctl.cover) showCover();
  } else if (view.screen === 'finish') {
    if (ctl.restart) startRace();
    else if (ctl.garage) showGarage();
    else if (ctl.cover) showCover();
  } else if (view.screen === 'race') {
    if (ctl.restart) {
      startRace();
    } else if (ctl.garage) {
      showGarage();
    } else if (ctl.cover) {
      showCover();
    } else if (view.race && !view.race.finished) {
      accum += elapsed;
      while (accum >= STEP) {
        update(view.race, STEP, ctl);
        accum -= STEP;
      }
      drainEvents(view.race);
    }
  }

  if (view.screen === 'race' && view.race?.finished && !view.finishShown) {
    view.confetti = Math.min(1, view.confetti + elapsed * 1.6);
    view.finishDelay += elapsed;
    if (view.finishDelay > 2.4) openFinish();
  }

  updateAudio(audio, view.race, view.screen === 'race');
  draw();

  if (!view.shot) requestAnimationFrame(frame);
}

// --------------------------------------------------------------- shot entry
async function bootShot(kind) {
  const shot = stageShot(kind, save);
  view.shot = true;
  view.screen = shot.screen;
  view.backdrop = shot;
  view.confetti = shot.confetti || 0;
  view.race = shot.screen === 'race' ? shot.race : null;
  hud.setScreen(shot.screen);
  hud.updateCircuit(shot.race);
  if (shot.screen === 'garage') hud.renderGarage(save);
  if (shot.screen === 'finish') hud.renderFinish(shot.ledger);
  document.title = shotInfo(kind).title;

  fit();
  draw();
  try {
    await document.fonts.ready;
  } catch {
    /* system fonts only */
  }
  fit();
  draw();
  requestAnimationFrame(() => {
    draw();
    requestAnimationFrame(() => {
      draw();
      window.__shotReady = true;
      document.body.dataset.shotReady = kind;
    });
  });
}

// --------------------------------------------------------------------- boot
fit();
window.addEventListener('resize', fit);
window.addEventListener('pointerdown', () => ensureAudio(audio));
window.addEventListener('keydown', () => ensureAudio(audio));

const params = new URLSearchParams(window.location.search);
const shotKind = params.get('shot');
if (shotKind) {
  bootShot(shotKind);
} else {
  const bootScene = stageShot('cover', save);
  view.backdrop = bootScene;
  hud.setScreen('cover');
  hud.updateCircuit(bootScene.race);
  requestAnimationFrame((now) => {
    last = now;
    frame(now);
  });
}

window.__game = {
  save,
  view,
  hud,
  renderer,
  startRace,
  showGarage,
  showCover,
  stageShot,
};

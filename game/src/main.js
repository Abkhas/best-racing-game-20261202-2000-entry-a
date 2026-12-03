// EMBERLINE GP — boot, the 1/60 loop and the three screens. Title → garage
// (car + circuit) → lights → race → victory, R restarts instantly.
// ?shot=cover|cars|finish|lightsout&seed=N freezes one staged frame for the
// screenshots and sets window.__shotReady after it has been painted twice.

import { CIRCUITS, CORNERS, LEDGER_TICKER, RULE_LINE, TRACK, formatTime } from './config.js';
import { createRace, championshipStandings, nearestRivalAhead, nearestRivalBehind, sOf, stepRace, fmtLap } from './world.js';
import { mulberry32 } from './random.js';
import { cornerAt, useCircuit } from './track.js';
import { attachInput, attachMouse, createInput, readInput } from './input.js';
import { createAudio, ensureAudio, playEventSound, updateAudio } from './audio.js';
import { initRenderer, rebuildWorld, renderFrame, resetEffectRng, resizeRenderer } from './render.js';
import { paintCircuitCards, updateHud } from './hud.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shotKind = params.get('shot');
const seed = Number(params.get('seed') || '1');

const canvas = document.getElementById('game');
const audio = createAudio();
const input = createInput();
attachInput(input, window);
attachMouse(input, window);

let state = createRace('ember');
let selectedCar = 'ember';
let selectedCircuit = TRACK.id;
let paused = false;
let view = 'race';

function show(id, on) {
  const n = document.getElementById(id);
  if (n) n.style.display = on ? '' : 'none';
}

function setScreen(name) {
  state.screen = name;
  document.body.dataset.screen = name;
  show('screen-title', name === 'title');
  show('screen-cars', name === 'cars');
  show('screen-finish', name === 'finish');
  // The race HUD only lives on the race screens: the finish carries its own
  // proof, and the title / garage have their own panels.
  show('hud', name === 'countdown' || name === 'race');
  if (name === 'finish') fillFinish();
}

function fillFinish() {
  const set = (id, text) => {
    const n = document.getElementById(id);
    if (n) n.textContent = text;
  };
  set('finish-head', state.position === 1 ? 'VICTORY' : `P${state.position} FINISH`);
  set('finish-time', formatTime(state.raceTimeMs));
  set('finish-reason', state.position === 1 ? 'OVERTAKE ON THE LAST STRAIGHT' : 'VEX HELD THE LINE — NEXT TIME, PIT LATER');
  set('finish-best', `BEST LAP ${fmtLap(state.bestLapMs)}`);
  set('finish-top', `TOP SPEED ${state.topSpeedKmh ?? 0} KM/H`);
  set('finish-stats', `OVERTAKES ${state.overtakes} · DRAFTS ${state.drafts} · CLEAN SECTORS ${state.cleanSectors}`);
  const ledger = document.getElementById('finish-ledger');
  if (ledger && state.scoreLines) {
    ledger.innerHTML = '';
    for (const line of state.scoreLines) {
      const row = document.createElement('div');
      row.className = 'ledger-row';
      const a = document.createElement('span');
      a.textContent = line.label;
      const b = document.createElement('span');
      b.textContent = String(line.value);
      row.append(a, b);
      ledger.append(row);
    }
    const total = document.createElement('div');
    total.className = 'ledger-row ledger-total';
    const a = document.createElement('span');
    a.textContent = 'SCORE';
    const b = document.createElement('span');
    b.textContent = String(state.scoreTotal);
    total.append(a, b);
    ledger.append(total);
  }
  // Championship standings after round 1 — the scale ledger, on screen.
  const standings = document.getElementById('finish-standings');
  if (standings) {
    standings.innerHTML = '';
    const h = document.createElement('h3');
    h.textContent = 'CHAMPIONSHIP · ROUND 1/3';
    standings.append(h);
    for (const row of championshipStandings(state)) {
      const div = document.createElement('div');
      div.className = `stand-row${row.isPlayer ? ' me' : ''}`;
      const a = document.createElement('span');
      a.textContent = `P${row.position} · #${row.number} ${row.name}`;
      const b = document.createElement('span');
      b.textContent = `${row.points} PTS`;
      div.append(a, b);
      standings.append(div);
    }
  }
  // Confetti on the screen itself: neon slivers along the top edge, where the
  // 3D confetti cannot reach behind the panel.
  const screen = document.getElementById('screen-finish');
  if (screen) {
    for (const old of screen.querySelectorAll('.finish-confetti')) old.remove();
    const confRng = mulberry32(777);
    const colors = ['#38e6ff', '#ff2f9a', '#ffd27a', '#eceaf7', '#6cf0c3', '#ff6f8a'];
    for (let i = 0; i < 30; i++) {
      const s = document.createElement('span');
      s.className = 'finish-confetti';
      const size = 7 + Math.floor(confRng() * 9);
      s.style.cssText = `position:absolute;width:${size}px;height:${(size * 0.6).toFixed(0)}px;background:${colors[i % colors.length]};left:${(confRng() * 100).toFixed(1)}%;top:${(confRng() * 16).toFixed(1)}%;transform:rotate(${Math.floor(confRng() * 180)}deg);opacity:0.95;pointer-events:none;`;
      screen.append(s);
    }
  }
}

function pickCar(id) {
  selectedCar = id;
  for (const card of document.querySelectorAll('.car-card')) {
    card.classList.toggle('selected', card.dataset.car === id);
  }
}

function pickCircuit(id) {
  if (!CIRCUITS.some((c) => c.id === id)) return;
  selectedCircuit = id;
  useCircuit(id);
  // The 3D world is built from the live track samples, so it has to be rebuilt
  // when the circuit changes — otherwise the garage previews the old layout.
  rebuildWorld();
  state._corners = CORNERS;
  for (const card of document.querySelectorAll('.circuit-card')) {
    card.classList.toggle('selected', card.dataset.circuit === id);
  }
  paintCircuitCards();
}

function startRace() {
  state = createRace(selectedCar);
  state._corners = CORNERS;
  paused = false;
  view = 'race';
  setScreen('countdown');
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(1 / 30, (now - (frame.last ?? now)) / 1000 || 1 / 60);
  frame.last = now;
  const inp = readInput(input);
  ensureAudio(audio);

  if (inp.restart && (state.screen === 'race' || state.screen === 'finish' || state.screen === 'countdown')) {
    startRace();
  }
  if (inp.pause && state.screen === 'race') {
    paused = !paused;
    show('screen-pause', paused);
  }

  if (state.screen === 'title') {
    view = 'lightsout';
    if (inp.confirm) setScreen('cars');
  } else if (state.screen === 'cars') {
    view = 'cars';
    if (inp.select) pickCar(['ember', 'grip', 'draft'][inp.select - 1]);
    if (input.mouse?.clicked) {
      input.mouse.clicked = false;
      const mx = input.mouse.x;
      const my = input.mouse.y;
      const hit = (sel) => {
        for (const card of document.querySelectorAll(sel)) {
          const r = card.getBoundingClientRect();
          if (mx >= r.left && mx <= r.right && my >= r.top && my <= r.bottom) return card;
        }
        return null;
      };
      const circuitCard = hit('.circuit-card');
      if (circuitCard) pickCircuit(circuitCard.dataset.circuit);
      const carCard = hit('.car-card');
      if (carCard) {
        if (carCard.dataset.car === selectedCar) startRace();
        else pickCar(carCard.dataset.car);
      }
    }
    if (inp.confirm) startRace();
  } else if (state.screen === 'countdown' || state.screen === 'race') {
    view = state.screen === 'countdown' && state.lights < 4 ? 'lightsout' : 'race';
    if (!paused) {
      const events = stepRace(state, inp, dt);
      for (const e of events) playEventSound(audio, e);
      if (state.screen === 'finish') setScreen('finish');
    }
    updateAudio(audio, state);
  } else if (state.screen === 'finish') {
    if (inp.confirm) startRace();
    view = 'race';
  }

  // HUD reads these every frame. Rain arrives on the final lap — visual only,
  // the physics never change.
  state._corners = CORNERS;
  state.raining = state.lap >= TRACK.laps && (state.screen === 'race' || state.screen === 'finish');
  state._ahead = nearestRivalAhead(state);
  state._behind = nearestRivalBehind(state);
  state._corner = cornerAt(sOf(state.prog));
  state.rainInLaps = Math.max(0, TRACK.laps - state.lap);
  updateHud(state);
  renderFrame(state, paused ? 0 : dt, view);
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w;
  canvas.height = h;
  resizeRenderer(w, h);
}

function boot() {
  resetEffectRng(seed);
  initRenderer(canvas);
  resize();
  window.addEventListener('resize', resize);
  // The rule line, on the title screen, in one sentence.
  const rule = document.getElementById('title-rule');
  if (rule) rule.textContent = RULE_LINE;
  const ticker = document.getElementById('hud-ticker-text');
  if (ticker) ticker.textContent = LEDGER_TICKER;
  pickCar('ember');
  pickCircuit(selectedCircuit);

  if (shotKind) {
    // Frozen frame for the screenshots: paint twice, then signal ready.
    const staged = stageShot(shotKind, seed);
    state = staged.state;
    state._corners = CORNERS;
    view = staged.view;
    setScreen(staged.screen);
    if (staged.screen === 'finish') fillFinish();
    state._ahead = nearestRivalAhead(state);
    state._behind = nearestRivalBehind(state);
    state._corner = cornerAt(sOf(state.prog));
    state.rainInLaps = Math.max(0, TRACK.laps - state.lap);
    updateHud(state);
    renderFrame(state, 0, view);
    state.events = [];
    renderFrame(state, 0, view);
    window.__shotReady = true;
    window.__game = { state, shot: shotKind };
    return;
  }

  setScreen('title');
  window.__game = { get state() { return state; }, startRace, pickCar, pickCircuit };
  requestAnimationFrame(frame);
}

boot();

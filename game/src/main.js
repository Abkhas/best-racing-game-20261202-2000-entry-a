// EMBERLINE GP — boot + the 1/60 loop + the screens. Title → car select →
// lights → race → finish, R restarts instantly. ?shot=cover|cars|finish|
// lightsout&seed=N freezes one staged frame for the screenshots and sets
// window.__shotReady when it has been painted twice.

import { CARS, EVENTS, PERKS, RULE_LINE, SAVE_STATE, formatTime } from './config.js';
import { createRace, championshipStandings, finishRace, nearestRivalAhead, nearestRivalBehind, sOf, stepRace, fmtLap } from './world.js';
import { mulberry32 } from './random.js';
import { cornerAt } from './track.js';
import { attachInput, attachMouse, createInput, readInput } from './input.js';
import { createAudio, ensureAudio, playEventSound, updateAudio } from './audio.js';
import { drawEventChip, initRenderer, renderFrame, resetEffectRng, resizeRenderer, updateHud } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shotKind = params.get('shot');
const seed = Number(params.get('seed') || '1');

const canvas = document.getElementById('game');
const audio = createAudio();
const input = createInput();
attachInput(input, window);
attachMouse(input, canvas);

let state = createRace('ember');
let selectedCar = 'ember';
let selectedEvent = 'gp';
let selectedPerk = 'turbo';
let paused = false;
let view = 'race';

function show(id, on) {
  const n = document.getElementById(id);
  if (n) n.style.display = on ? '' : 'none';
}

// The select screen is built from config.js, not hand-written HTML: the
// five events with their minimap chips, the three cars, the three perks.
// One place owns the lists, so the screen and the race can never disagree.
function buildSelectScreen() {
  const eventRow = document.getElementById('event-row');
  if (eventRow) {
    eventRow.innerHTML = '';
    for (const ev of EVENTS) {
      const chip = document.createElement('div');
      chip.className = `event-chip${ev.id === selectedEvent ? ' selected' : ''}`;
      chip.dataset.event = ev.id;
      const cv = document.createElement('canvas');
      cv.width = 180;
      cv.height = 56;
      chip.append(cv);
      const h = document.createElement('h4');
      h.textContent = ev.name;
      const d = document.createElement('div');
      d.className = 'detail';
      d.textContent = ev.detail;
      const c = document.createElement('div');
      c.className = 'corner';
      c.textContent = `★ ${ev.corner}`;
      chip.append(h, d, c);
      eventRow.append(chip);
      drawEventChip(cv, ev);
    }
  }
  const perkRow = document.getElementById('perk-row');
  if (perkRow) {
    perkRow.innerHTML = '';
    for (const pk of PERKS) {
      const chip = document.createElement('div');
      chip.className = `perk-chip${pk.id === selectedPerk ? ' selected' : ''}`;
      chip.dataset.perk = pk.id;
      const h = document.createElement('h4');
      h.textContent = pk.name;
      const e = document.createElement('div');
      e.className = 'effect';
      e.textContent = pk.effect;
      chip.append(h, e);
      perkRow.append(chip);
    }
  }
}

function setScreen(name) {
  state.screen = name;
  show('screen-title', name === 'title');
  show('screen-cars', name === 'cars');
  show('screen-finish', name === 'finish');
  // The race HUD only lives on the race screens: the finish screen carries
  // its own proof, and the title / car select have their own panels.
  show('hud', name === 'countdown' || name === 'race');
  const cars = document.getElementById('screen-cars');
  if (cars) cars.classList.toggle('dim-hud', name === 'cars');
  if (name === 'finish') fillFinish();
}

function fillFinish() {
  const set = (id, text) => {
    const n = document.getElementById(id);
    if (n) n.textContent = text;
  };
  set('finish-head', state.position === 1 ? 'VICTORY!' : `FINISH — P${state.position}`);
  set('finish-time', formatTime(state.raceTimeMs));
  set('finish-reason', state.position === 1 ? 'OVERTAKE ON THE LAST STRAIGHT' : 'VEX HELD THE LINE — NEXT TIME, PIT LATER');
  set('finish-best', `BEST LAP ${fmtLap(state.bestLapMs)}`);
  set('finish-top', `TOP SPEED ${state.topSpeedKmh ?? 0} KM/H`);
  set('finish-stats', `OVERTAKES ${state.overtakes} · DRAFTS ${state.drafts} · CLEAN SECTORS ${state.cleanSectors}`);
  // The economy settles on the proof screen: winnings, balance, next
  // unlock — the season's money, next to the score.
  const econ = document.getElementById('finish-economy');
  if (econ && state.winningsCr != null) {
    const toGo = state.toGoCr ?? 0;
    const next = toGo > 0
      ? `NEXT: ${state.nextUnlockName} ${state.nextUnlockCr.toLocaleString('en-US')} CR — ${toGo.toLocaleString('en-US')} CR TO GO`
      : `NEXT: ${state.nextUnlockName} — UNLOCKED`;
    econ.textContent = `WINNINGS ${state.winningsCr.toLocaleString('en-US')} CR · BALANCE ${state.balanceCr.toLocaleString('en-US')} CR · ${next}`;
  }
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
    h.textContent = state.mode.id === 'cup' ? 'LANTERN CUP · DOUBLE POINTS' : 'CHAMPIONSHIP · ROUND 1/3';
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
  // Confetti pieces on the finish screen itself: coloured squares along
  // the top edge, where the 3D confetti cannot reach behind the panel.
  const screen = document.getElementById('screen-finish');
  if (screen) {
    for (const old of screen.querySelectorAll('.finish-confetti')) old.remove();
    const confRng = mulberry32(777);
    const colors = ['#ffd23a', '#d8232a', '#f5f0e6', '#19b37a', '#2e7de8', '#ff8fb0'];
    for (let i = 0; i < 26; i++) {
      const s = document.createElement('span');
      s.className = 'finish-confetti';
      const size = 8 + Math.floor(confRng() * 10);
      s.style.cssText = `position:absolute;width:${size}px;height:${(size * 0.7).toFixed(0)}px;background:${colors[i % colors.length]};left:${(confRng() * 100).toFixed(1)}%;top:${(confRng() * 14).toFixed(1)}%;transform:rotate(${Math.floor(confRng() * 180)}deg);opacity:0.95;pointer-events:none;`;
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

function pickEvent(id) {
  selectedEvent = id;
  for (const chip of document.querySelectorAll('.event-chip')) {
    chip.classList.toggle('selected', chip.dataset.event === id);
  }
}

function pickPerk(id) {
  selectedPerk = id;
  for (const chip of document.querySelectorAll('.perk-chip')) {
    chip.classList.toggle('selected', chip.dataset.perk === id);
  }
}

function startRace() {
  state = createRace(selectedCar, { mode: selectedEvent, perk: selectedPerk });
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
    if (inp.confirm) setScreen('cars');
  } else if (state.screen === 'cars') {
    if (inp.select) pickCar(['ember', 'grip', 'draft'][inp.select - 1]);
    if (inp.perk) pickPerk(['turbo', 'tyres', 'magnet'][inp.perk - 1]);
    if (input.mouse?.clicked) {
      input.mouse.clicked = false;
      const mx = input.mouse.x + canvas.getBoundingClientRect().left;
      const my = input.mouse.y + canvas.getBoundingClientRect().top;
      const hit = (selector, key) => {
        for (const chip of document.querySelectorAll(selector)) {
          const r = chip.getBoundingClientRect();
          if (mx >= r.left && mx <= r.right && my >= r.top && my <= r.bottom) return chip.dataset[key];
        }
        return null;
      };
      const ev = hit('.event-chip', 'event');
      if (ev) pickEvent(ev);
      const pk = hit('.perk-chip', 'perk');
      if (pk) pickPerk(pk);
      const car = hit('.car-card', 'car');
      if (car) {
        if (car === selectedCar) startRace();
        else pickCar(car);
      }
    }
    if (inp.confirm) startRace();
    view = 'cars';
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

  // HUD reads these every frame.
  // Rain arrives on the final lap of the GP and the Cup, and from the
  // start of the Monsoon Race — visual only, the physics never change.
  state.raining = (state.mode.rainFromStart || (state.mode.rainOnFinalLap && state.lap >= state.laps))
    && (state.screen === 'race' || state.screen === 'finish');
  state._ahead = nearestRivalAhead(state);
  state._behind = nearestRivalBehind(state);
  state._corner = cornerAt(sOf(state.prog));
  state.rainInLaps = SAVE_STATE.rainInLaps;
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
  buildSelectScreen();
  pickCar('ember');
  pickEvent('gp');
  pickPerk('turbo');

  if (shotKind) {
    // Frozen frame for the screenshots: paint twice, then signal ready.
    const staged = stageShot(shotKind, seed);
    state = staged.state;
    view = staged.view;
    // Lets the cover lay its HUD out differently from the in-race frames.
    document.body.dataset.shot = shotKind;
    setScreen(staged.screen);
    if (staged.screen === 'finish') fillFinish();
    state._ahead = nearestRivalAhead(state);
    state._behind = nearestRivalBehind(state);
    state._corner = cornerAt(sOf(state.prog));
    state.rainInLaps = SAVE_STATE.rainInLaps;
    updateHud(state);
    renderFrame(state, 0, view);
    state.events = [];
    renderFrame(state, 0, view);
    window.__shotReady = true;
    window.__game = { state, shot: shotKind };
    return;
  }

  setScreen('title');
  window.__game = { get state() { return state; }, startRace, pickCar, pickEvent, pickPerk };
  requestAnimationFrame(frame);
}

boot();

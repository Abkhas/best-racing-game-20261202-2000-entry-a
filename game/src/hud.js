// The HUD: a neon instrument panel drawn over the 3D frame. One job — read the
// live race state and put the race on screen at 1280 px: lap and clock, sector
// splits against the ghost, a real dial with the 234–300 red zone, the minimap
// of the circuit you are actually on, and the scale ledger as a ticker strip.

import { CIRCUITS, CORNERS, LEDGER_TICKER, MECHANICS, RIVALS, TRACK, formatDelta, formatTime } from './config.js';
import { minimapFor } from './track.js';
import { sOf } from './world.js';

const CYAN = '#38e6ff';
const MAGENTA = '#ff2f9a';
const AMBER = '#ffd27a';
const PAPER = '#eceaf7';
const DIM = 'rgba(236,234,247,0.55)';

function el(id) {
  return document.getElementById(id);
}

function set(id, text) {
  const n = el(id);
  if (n) n.textContent = text;
}

function hex(color) {
  return `#${color.toString(16).padStart(6, '0')}`;
}

// Shared by the HUD and by the circuit cards on the select screen: the same
// outline, the same start dot, the same car dots — proof the three circuits
// are three different shapes, not three labels.
export function drawMinimapCard(cv, map, opts = {}) {
  if (!cv || !map) return;
  const ctx = cv.getContext('2d');
  const w = cv.width;
  const h = cv.height;
  ctx.clearRect(0, 0, w, h);
  if (opts.plate) {
    ctx.fillStyle = opts.plate;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, opts.radius ?? 10);
    ctx.fill();
  }
  const padX = (map.pad?.x ?? 0.08) * w;
  const padY = (map.pad?.y ?? 0.08) * h;
  const px = (nx) => padX + nx * (w - padX * 2);
  const py = (ny) => padY + ny * (h - padY * 2);

  // Track ribbon, drawn twice: a soft wide glow under a bright hairline.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const trace = () => {
    ctx.beginPath();
    map.points.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(px(x), py(y));
      else ctx.lineTo(px(x), py(y));
    });
    ctx.closePath();
  };
  ctx.strokeStyle = 'rgba(56,230,255,0.16)';
  ctx.lineWidth = opts.glowWidth ?? 9;
  trace();
  ctx.stroke();
  ctx.strokeStyle = opts.line ?? 'rgba(236,234,247,0.9)';
  ctx.lineWidth = opts.lineWidth ?? 2.4;
  trace();
  ctx.stroke();

  // Corner markers, colored like the kerbs.
  if (opts.corners) {
    for (const c of opts.corners) {
      const frac = (c.from + c.to) / 2;
      const idx = Math.floor(frac * map.points.length) % map.points.length;
      const [x, y] = map.points[idx];
      ctx.fillStyle = c.id === 'hairpin' ? MAGENTA : CYAN;
      ctx.beginPath();
      ctx.arc(px(x), py(y), 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Start/finish tick.
  if (opts.start !== false) {
    const [sx, sy] = map.start;
    ctx.fillStyle = AMBER;
    ctx.fillRect(px(sx) - 2.5, py(sy) - 2.5, 5, 5);
  }

  // Rival dots, then the player on top with a halo.
  for (const c of opts.cars ?? []) {
    if (c.player) continue;
    const frac = ((c.prog % 1) + 1) % 1;
    const idx = Math.floor(frac * map.points.length) % map.points.length;
    const [x, y] = map.points[idx];
    ctx.fillStyle = c.color ?? 'rgba(236,234,247,0.65)';
    ctx.beginPath();
    ctx.arc(px(x), py(y), 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const me = (opts.cars ?? []).find((c) => c.player);
  if (me) {
    const frac = ((me.prog % 1) + 1) % 1;
    const idx = Math.floor(frac * map.points.length) % map.points.length;
    const [x, y] = map.points[idx];
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(px(x), py(y), 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = me.color ?? '#ff6a1a';
    ctx.beginPath();
    ctx.arc(px(x), py(y), 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The dial: 0–300 km/h, needle, redline band from 234 (where the revs sit at
// the end of the straight) and the car's real top speed posted on the face.
function drawDial(state) {
  const cv = el('hud-dial');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const w = cv.width;
  const h = cv.height;
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h - 58;
  const R = 82;
  const max = 300;
  const a0 = (135 * Math.PI) / 180;
  const sweep = (270 * Math.PI) / 180;
  const speedKmh = Math.round((state.speed || 0) * 3.6);
  const angle = (v) => a0 + sweep * Math.min(1, Math.max(0, v / max));
  const pt = (v, r) => [cx + r * Math.cos(angle(v)), cy + r * Math.sin(angle(v))];

  // Bezel.
  ctx.beginPath();
  ctx.arc(cx, cy, R + 10, a0, a0 + sweep);
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(10,8,20,0.82)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, R + 16, a0, a0 + sweep);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(56,230,255,0.55)';
  ctx.stroke();

  // Red line band: 234 → 300.
  ctx.beginPath();
  ctx.arc(cx, cy, R + 2, angle(234), angle(300));
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#ff2f5e';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, R + 2, angle(234), angle(300));
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(255,47,94,0.16)';
  ctx.stroke();

  // Ticks and labels.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let v = 0; v <= max; v += 20) {
    const major = v % 60 === 0;
    const [x1, y1] = pt(v, R + 2);
    const [x2, y2] = pt(v, R - (major ? 14 : 8));
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineWidth = major ? 2.4 : 1.2;
    ctx.strokeStyle = v >= 234 ? '#ff6f8a' : 'rgba(236,234,247,0.8)';
    ctx.stroke();
    if (major) {
      const [lx, ly] = pt(v, R - 27);
      ctx.fillStyle = v >= 234 ? '#ff8fa4' : DIM;
      ctx.font = "600 12px Bahnschrift, 'Segoe UI', sans-serif";
      ctx.fillText(String(v), lx, ly);
    }
  }

  // Needle, with a short trailing arc showing the last 30 km/h of travel.
  const [nx, ny] = pt(speedKmh, R - 10);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(nx, ny);
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, R - 22, angle(Math.max(0, speedKmh - 34)), angle(speedKmh));
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,210,122,0.6)';
  ctx.stroke();
  ctx.fillStyle = CYAN;
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  // Digital speed, big, inside the dial's mouth: number above, unit below, so
  // neither crowds the needle hub or the bottom bar rows.
  ctx.fillStyle = PAPER;
  ctx.font = "700 38px Bahnschrift, 'Segoe UI', sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText(String(speedKmh), cx, cy - 16);
  ctx.fillStyle = CYAN;
  ctx.font = "600 11px Bahnschrift, 'Segoe UI', sans-serif";
  ctx.fillText('KM/H', cx, cy + 10);
}

function drawMinimap(state) {
  const cv = el('hud-minimap');
  if (!cv) return;
  const map = minimapFor(TRACK.id);
  const cars = [
    ...(state.rivals ?? []).map((r) => ({ prog: r.prog / TRACK.lengthM, color: hex(r.color) })),
    { prog: state.prog / TRACK.lengthM, color: hex(state.car?.color ?? 0xff6a1a), player: true },
  ];
  drawMinimapCard(cv, map, {
    plate: 'rgba(10,8,20,0.78)',
    glowWidth: 10,
    lineWidth: 2.6,
    cars,
    corners: state._corners ?? CORNERS,
  });
}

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
  const phase = (Date.now() / 26) % 60;
  let s = 20261203;
  const rr = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  ctx.strokeStyle = 'rgba(170,200,255,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 170; i++) {
    const x = rr() * (w + 120) - 40;
    const y0 = ((rr() * (h + 120) + phase) % (h + 120)) - 60;
    const len = 13 + rr() * 20;
    ctx.moveTo(x, y0);
    ctx.lineTo(x - len * 0.22, y0 + len);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,220,255,0.3)';
  for (let i = 0; i < 26; i++) {
    const x = rr() * w;
    const y = h * 0.78 + rr() * h * 0.22;
    const r = 3 + rr() * 8;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// The split card. Completed sectors print the time and its delta against the
// circuit record; the open sector prints the live ghost delta, which is the
// same number the footer announces.
function updateSplits(state) {
  const best = state.sectorBestMs ?? TRACK.sectorBestMs;
  const pbMs = state.bestLapMs ?? TRACK.pbMs;
  set('hud-best', `BEST ${formatTime(pbMs)}`);
  const lapElapsed = Math.max(0, (state.time ?? 0) - (state.lapStart ?? 0));
  const frac = Math.min(1, sOf(state.prog) / TRACK.lengthM);
  const ghostMs = lapElapsed * 1000 - pbMs * frac;
  for (let i = 0; i < 3; i++) {
    const ms = state.sectorMs?.[i];
    set(`hud-s${i + 1}`, ms == null ? '—' : (ms / 1000).toFixed(3));
    const d = ms == null ? null : ms - best[i];
    const dEl = el(`hud-s${i + 1}d`);
    if (dEl) {
      dEl.textContent = d == null ? `REC ${(best[i] / 1000).toFixed(3)}` : formatDelta(d);
      dEl.className = `split-delta${d == null ? ' rec' : d < 0 ? ' good' : ' bad'}`;
    }
    const row = el(`hud-row-s${i + 1}`);
    if (row) row.classList.toggle('open', ms == null && (i === 0 || state.sectorMs?.[i - 1] != null));
  }
  const ghostEl = el('hud-ghost');
  if (ghostEl) {
    // No delta until the first sector of this lap is on the card: on the grid
    // (behind the line) the raw progress fraction would fake a huge gain.
    const show = (state.screen === 'race' || state.screen === 'countdown') && state.sectorMs?.[0] != null;
    ghostEl.textContent = show ? `GHOST ${formatDelta(ghostMs)}  ·  ${formatTime(pbMs)}` : `GHOST ${formatTime(pbMs)}`;
    ghostEl.className = `ghost${ghostMs < 0 ? ' good' : ' bad'}`;
  }
}

export function updateHud(state) {
  set('hud-lap', `LAP ${state.lap}/${TRACK.laps}`);
  set('hud-time', formatTime((state.time ?? 0) * 1000));
  set('hud-corner', state._corner ? state._corner.name : '');
  set('hud-pos', `P${state.position}`);
  set('hud-field', `/${RIVALS.length + 1}`);
  set('hud-track', `${TRACK.name} · ${(TRACK.lengthM / 1000).toFixed(1)} KM`);
  const ahead = state._ahead;
  const behind = state._behind;
  const speed = Math.max(1, state.speed || 20);
  const aheadName = ahead ? ahead.rival?.name ?? ahead.name : '';
  const behindName = behind ? behind.rival?.name ?? behind.name : '';
  set('hud-gap', ahead ? `${aheadName} +${(ahead.gapM / speed).toFixed(1)}s` : '');
  set('hud-chaser', behind ? `${behindName} −${(behind.gapM / speed).toFixed(1)}s` : '');
  drawDial(state);
  set('hud-nitro', `NITRO ${state.nitro}`);
  set('hud-tyres', `TYRES ${Math.round(state.tyres)}%`);
  const nitroBar = el('hud-nitro-bar');
  if (nitroBar) nitroBar.style.width = `${(state.nitro / MECHANICS.nitroMax) * 100}%`;
  const tyreBar = el('hud-tyre-bar');
  if (tyreBar) {
    tyreBar.style.width = `${Math.round(state.tyres)}%`;
    tyreBar.style.background = state.tyres < MECHANICS.tyreGripLowPct ? '#ff2f5e' : CYAN;
  }
  set('hud-rain', state.raining ? 'RAIN — WET TRACK' : `RAIN IN ${state.rainInLaps ?? 2} LAP${(state.rainInLaps ?? 2) === 1 ? '' : 'S'}`);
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
  const lines = el('hud-speedlines');
  if (lines) lines.style.opacity = state.speed > 52 ? Math.min(0.26, (state.speed - 52) / 130) : '0';
  updateSplits(state);
  drawRain(state);
  drawMinimap(state);
}

// The select screen also needs the map of each circuit before a race starts.
export function paintCircuitCards() {
  for (const cv of document.querySelectorAll('canvas[data-circuit-map]')) {
    const id = cv.dataset.circuitMap;
    const circuit = CIRCUITS.find((c) => c.id === id);
    drawMinimapCard(cv, minimapFor(id), {
      plate: 'rgba(10,8,20,0.72)',
      glowWidth: 7,
      lineWidth: 2,
      corners: circuit?.corners,
    });
  }
}

export { LEDGER_TICKER };

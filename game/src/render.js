// MOONWHARF — the painted harbour, one job only: draw the world to canvas.
// Reads race state and track geometry; never changes them. Everything is
// 2D canvas at metre scale, rotated around the player, at night: water,
// quay ribbon, road paint, terminal props, lit gates, boats and glow.

import { GATE_RULES } from './config.js';

const ZOOM = 3.55;
const PALETTE = {
  water: '#103445',
  waterLight: '#1a4a5a',
  waterGlint: '#68b3ba',
  land: '#23404b',
  landEdge: '#55717b',
  road: '#37424a',
  roadEdge: '#647680',
  paint: '#c8bc94',
  cyan: '#3fe3d2',
  amber: '#ffc45c',
  pink: '#ff5d8f',
  red: '#ff5b4a',
  steel: '#465a65',
  hull: '#e9e1cc',
};

const mod = (n, m) => ((n % m) + m) % m;

function noiseTile(size, base, dots, alpha, seed = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  g.fillStyle = dots;
  g.globalAlpha = alpha;
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 10;
    g.fillRect(x, y, w, 1);
  }
  g.globalAlpha = 1;
  return c;
}

function hullPath(ctx, len, wid) {
  const hl = len / 2;
  const hw = wid / 2;
  ctx.beginPath();
  ctx.moveTo(hl, 0);
  ctx.quadraticCurveTo(hl * 0.55, -hw, hl * 0.18, -hw);
  ctx.lineTo(-hl * 0.72, -hw * 0.9);
  ctx.quadraticCurveTo(-hl, -hw * 0.7, -hl, 0);
  ctx.quadraticCurveTo(-hl, hw * 0.7, -hl * 0.72, hw * 0.9);
  ctx.lineTo(hl * 0.18, hw);
  ctx.quadraticCurveTo(hl * 0.55, hw, hl, 0);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const waterTex = noiseTile(256, PALETTE.water, '#12313f', 0.45, 7);
  const landTex = noiseTile(256, PALETTE.land, '#1b2a34', 0.5, 19);
  const waterPattern = ctx.createPattern(waterTex, 'repeat');
  const landPattern = ctx.createPattern(landTex, 'repeat');
  const view = { w: 1280, h: 800, dpr: 1, zoom: ZOOM };
  let screen = 1;

  function resize(cssW, cssH) {
    view.dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.w = cssW;
    view.h = cssH;
    canvas.width = Math.round(cssW * view.dpr);
    canvas.height = Math.round(cssH * view.dpr);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    view.zoom = ZOOM * Math.min(1.14, Math.max(0.8, cssW / 1280));
  }

  function setupCamera(race, opts = {}) {
    const p = race.player;
    const zoom = view.zoom * (opts.zoom ?? 1);
    screen = zoom;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.fillStyle = PALETTE.water;
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.save();
    ctx.translate(view.w * (opts.anchorX ?? 0.46), view.h * (opts.anchorY ?? 0.655));
    if (!opts.northUp) ctx.rotate(-p.heading - Math.PI / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-p.x, -p.y);
  }

  function draw(race, opts = {}) {
    const t = opts.t ?? race.time / 1000;
    setupCamera(race, opts);
    const p = race.player;
    const reach = Math.hypot(view.w, view.h) / screen;
    const visible = (x, y, pad = 0) => {
      const dx = x - p.x;
      const dy = y - p.y;
      return dx * dx + dy * dy < (reach * 0.72 + pad) ** 2;
    };

    drawWater(race, t, visible);
    drawLand(race, visible);
    drawQuay(race);
    drawLandmarks(race, t, visible);
    drawStartGantry(race, t, visible);
    drawGates(race, t, visible);
    drawBoats(race, t, visible);
    ctx.restore();
    drawOverlay(race, t, opts);
  }

  // ------------------------------------------------------------- water + land
  function drawWater(race, t, visible) {
    const p = race.player;
    const reach = Math.hypot(view.w, view.h) / screen;
    ctx.save();
    ctx.fillStyle = waterPattern;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(p.x - reach, p.y - reach, reach * 2, reach * 2);
    ctx.globalAlpha = 1;

    // Long moon-glitter bands on the open water.
    ctx.strokeStyle = 'rgba(96, 178, 188, 0.14)';
    ctx.lineWidth = 1.4;
    const step = 34;
    const bx = Math.floor((p.x - reach) / step) * step;
    const by = Math.floor((p.y - reach) / step) * step;
    for (let y = by; y < p.y + reach; y += step) {
      for (let x = bx; x < p.x + reach; x += step) {
        const h = Math.sin(x * 0.013 + y * 0.021 + t * 0.6);
        if (h < 0.72) continue;
        const len = 5 + 8 * (0.5 + 0.5 * Math.sin(x * 0.05 - t));
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y - len * 0.15);
        ctx.stroke();
      }
    }

    // Moon path reflected from the lighthouse basin.
    const moon = { x: 120, y: -150 };
    const g = ctx.createLinearGradient(moon.x, moon.y, moon.x + 60, moon.y + 900);
    g.addColorStop(0, 'rgba(255, 244, 206, 0.11)');
    g.addColorStop(0.45, 'rgba(160, 220, 220, 0.045)');
    g.addColorStop(1, 'rgba(90, 140, 150, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(moon.x - 150, moon.y, 300, 950);
    ctx.restore();
  }

  function drawLand(race, visible) {
    const track = race.track;
    for (const area of track.land) {
      const pts = area.points;
      if (!pts.length) continue;
      let cx = 0;
      let cy = 0;
      for (const q of pts) { cx += q[0]; cy += q[1]; }
      if (!visible(cx / pts.length, cy / pts.length, 260)) continue;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fillStyle = landPattern;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = PALETTE.landEdge;
      ctx.stroke();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(120, 145, 155, 0.10)';
      ctx.lineWidth = 0.8;
      const minX = Math.min(...pts.map((q) => q[0]));
      const maxX = Math.max(...pts.map((q) => q[0]));
      const minY = Math.min(...pts.map((q) => q[1]));
      const maxY = Math.max(...pts.map((q) => q[1]));
      for (let x = Math.floor(minX / 26) * 26; x < maxX; x += 26) {
        ctx.beginPath();
        ctx.moveTo(x, minY);
        ctx.lineTo(x, maxY);
        ctx.stroke();
      }
      for (let y = Math.floor(minY / 26) * 26; y < maxY; y += 26) {
        ctx.beginPath();
        ctx.moveTo(minX, y);
        ctx.lineTo(maxX, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ------------------------------------------------------------- quay + road
  function drawQuay(race) {
    const track = race.track;
    const pts = track.samples;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();

    ctx.strokeStyle = PALETTE.landEdge;
    ctx.lineWidth = track.landHalf * 2;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.land;
    ctx.lineWidth = track.landHalf * 2 - 2.4;
    ctx.stroke();

    // Concrete quay lip.
    ctx.strokeStyle = '#2e3d47';
    ctx.lineWidth = track.landHalf * 2 - 6;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.land;
    ctx.lineWidth = track.landHalf * 2 - 9;
    ctx.stroke();

    // Road surface.
    ctx.strokeStyle = '#10161b';
    ctx.lineWidth = (track.roadHalf + 2.6) * 2;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.road;
    ctx.lineWidth = track.roadHalf * 2;
    ctx.stroke();

    // Curbs.
    ctx.strokeStyle = PALETTE.roadEdge;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const q = pts[i];
      const x = q.x + q.nx * (track.roadHalf - 0.5);
      const y = q.y + q.ny * (track.roadHalf - 0.5);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const q = pts[i];
      const x = q.x - q.nx * (track.roadHalf - 0.5);
      const y = q.y - q.ny * (track.roadHalf - 0.5);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    // Centre dashes.
    ctx.strokeStyle = 'rgba(196, 182, 140, 0.38)';
    ctx.lineWidth = 0.55;
    for (let s = 0; s < track.length; s += 14) {
      const a = track.samples[Math.floor((s / track.length) * pts.length) % pts.length];
      const b = track.samples[Math.floor(((s + 5) / track.length) * pts.length) % pts.length];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Yellow pit-lane edge stripe on the start straight.
    ctx.strokeStyle = 'rgba(255, 196, 92, 0.5)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let s = 0; s < 190; s += 6) {
      const q = track.samples[Math.floor((s / track.length) * pts.length) % pts.length];
      const x = q.x + q.nx * (track.roadHalf - 2.2);
      const y = q.y + q.ny * (track.roadHalf - 2.2);
      if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    drawStartLine(race);
  }

  function drawStartLine(race) {
    const track = race.track;
    const n = track.samples.length;
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 10; col++) {
        if ((row + col) % 2 === 1) continue;
        const lat = -track.roadHalf + 1 + ((col + 0.5) / 10) * (track.roadHalf * 2 - 2);
        const s = row * 1.05 - 3;
        const q = track.samples[mod(Math.round((s / track.length) * n), n)];
        ctx.fillStyle = 'rgba(235, 232, 216, 0.85)';
        ctx.fillRect(q.x + q.nx * lat - 0.5, q.y + q.ny * lat - 0.5, 1, 1);
      }
    }
  }

  // ------------------------------------------------------------- world props
  function drawLandmarks(race, t, visible) {
    const track = race.track;

    for (const c of track.containers) {
      if (!visible(c.x, c.y, 20)) continue;
      drawContainer(c);
    }
    for (const w of track.warehouses) {
      if (!visible(w.x, w.y, 80)) continue;
      drawWarehouse(w);
    }
    for (const c of track.cranes) {
      if (!visible(c.x, c.y, 90)) continue;
      drawCrane(c, t);
    }
    for (const s of track.ships) {
      if (!visible(s.x, s.y, 120)) continue;
      drawShip(s, t);
    }
    drawLighthouse(track.lighthouse, t, visible);
    for (const b of track.buoys) {
      if (!visible(b.x, b.y, 30)) continue;
      drawBuoy(b, t);
    }
    for (const l of track.bollards) {
      if (!visible(l.x, l.y, 8)) continue;
      ctx.fillStyle = '#38454e';
      ctx.beginPath();
      ctx.arc(l.x, l.y, 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const l of track.lamps) {
      if (!visible(l.x, l.y, 40)) continue;
      drawLamp(l, t);
    }
  }

  function drawContainer(c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    if (c.stack) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(-c.w / 2 + 1.4, -c.h / 2 - 1.4, c.w, c.h);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.fillRect(-c.w / 2 + 0.7, -c.h / 2 + 0.9, c.w, c.h);
    ctx.fillStyle = c.colour;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 0.28;
    ctx.strokeRect(-c.w / 2 + 0.3, -c.h / 2 + 0.3, c.w - 0.6, c.h - 0.6);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    for (let i = -1; i <= 1; i++) {
      ctx.moveTo(-c.w / 2 + 2, i * 1.7);
      ctx.lineTo(c.w / 2 - 2, i * 1.7);
    }
    ctx.stroke();
    if (c.stack) {
      ctx.fillStyle = 'rgba(255, 236, 180, 0.20)';
      ctx.fillRect(-c.w / 2 - 0.6, -c.h / 2 - 1.3, c.w, 1.2);
    }
    ctx.restore();
  }

  function drawWarehouse(w) {
    ctx.save();
    ctx.translate(w.x, w.y);
    ctx.rotate(w.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(-w.w / 2 + 2, -w.h / 2 + 2.5, w.w, w.h);
    ctx.fillStyle = '#1b2a34';
    ctx.fillRect(-w.w / 2, -w.h / 2, w.w, w.h);
    ctx.strokeStyle = '#334550';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(-w.w / 2, -w.h / 2, w.w, w.h);
    ctx.strokeStyle = 'rgba(120, 145, 155, 0.25)';
    ctx.lineWidth = 0.4;
    for (let x = -w.w / 2 + 6; x < w.w / 2; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, -w.h / 2 + 2);
      ctx.lineTo(x, w.h / 2 - 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 207, 128, 0.55)';
    for (let x = -w.w / 2 + 4; x < w.w / 2 - 2; x += 9) {
      ctx.fillRect(x, w.h / 2 - 1.5, 2.6, 0.9);
    }
    ctx.fillStyle = 'rgba(210, 224, 228, 0.45)';
    ctx.font = '600 3.4px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(w.label, 0, 0);
    ctx.restore();
  }

  function drawCrane(c, t) {
    const a = c.angle;
    const jib = c.jib;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(3, 3, 7 * c.tall, 5 * c.tall, a, 0, Math.PI * 2);
    ctx.fill();

    // Base and cab.
    ctx.fillStyle = '#223039';
    ctx.fillRect(-4.2 * c.tall, -4.2 * c.tall, 8.4 * c.tall, 8.4 * c.tall);
    ctx.strokeStyle = '#4a5b66';
    ctx.lineWidth = 0.7;
    ctx.strokeRect(-4.2 * c.tall, -4.2 * c.tall, 8.4 * c.tall, 8.4 * c.tall);
    ctx.fillStyle = '#31434f';
    ctx.fillRect(-1.7, -1.7, 3.4, 3.4);

    // Boom.
    ctx.strokeStyle = '#5b6d76';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cos * jib, sin * jib);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120, 140, 148, 0.55)';
    ctx.lineWidth = 0.35;
    for (let d = 6; d < jib; d += 4) {
      const x = cos * d;
      const y = sin * d;
      ctx.beginPath();
      ctx.moveTo(x - sin * 1.2, y + cos * 1.2);
      ctx.lineTo(x + sin * 1.2, y - cos * 1.2);
      ctx.stroke();
    }
    // Counter-jib + hoist.
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-cos * 15, -sin * 15);
    ctx.stroke();
    const hx = cos * jib * 0.66;
    const hy = sin * jib * 0.66;
    ctx.strokeStyle = 'rgba(220, 230, 232, 0.30)';
    ctx.lineWidth = 0.22;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + 2.2, hy + 2.2);
    ctx.stroke();
    ctx.fillStyle = '#3d4d56';
    ctx.fillRect(hx + 0.4, hy + 1.2, 4.2, 2.2);

    // Aviation lights.
    const blink = 0.5 + 0.5 * Math.sin(t * 2.4 + c.x * 0.1);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255, 80, 70, ${0.35 + blink * 0.6})`;
    ctx.beginPath();
    ctx.arc(cos * jib, sin * jib, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }

  function drawShip(s, t) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    const L = s.length;
    const W = s.width;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(4, 6, L * 0.52, W * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();

    // Waterline shadow.
    ctx.fillStyle = 'rgba(120, 190, 195, 0.10)';
    ctx.beginPath();
    ctx.ellipse(0, 0, L * 0.56, W * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    hullPath(ctx, L, W);
    ctx.fillStyle = '#17242c';
    ctx.fill();
    ctx.strokeStyle = '#3c4d56';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Deck.
    ctx.fillStyle = s.type === 'container' ? '#26343b' : '#2a3337';
    ctx.fillRect(-L * 0.36, -W * 0.34, L * 0.66, W * 0.68);

    if (s.type === 'container') {
      const colours = ['#7a4a3a', '#3e6a70', '#6c7040', '#4d5f7a'];
      let i = 0;
      for (let x = -L * 0.34; x < L * 0.26; x += 7) {
        for (let y = -W * 0.28; y < W * 0.28; y += 4.6) {
          ctx.fillStyle = colours[(i++) % colours.length];
          ctx.fillRect(x, y, 6, 3.9);
        }
      }
    } else {
      ctx.strokeStyle = 'rgba(150, 170, 175, 0.25)';
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      for (let x = -L * 0.34; x < L * 0.24; x += 9) {
        ctx.moveTo(x, -W * 0.32);
        ctx.lineTo(x, W * 0.32);
      }
      ctx.stroke();
      ctx.fillStyle = '#37454d';
      ctx.fillRect(L * 0.22, -W * 0.3, 6, W * 0.6);
    }

    // Bridge and lit windows.
    ctx.fillStyle = '#d8d2c0';
    ctx.fillRect(-L * 0.42, -W * 0.26, L * 0.09, W * 0.52);
    ctx.fillStyle = 'rgba(255, 214, 140, 0.75)';
    for (let y = -W * 0.2; y < W * 0.2; y += 2.2) ctx.fillRect(-L * 0.405, y, 0.8, 0.9);

    // Navigation lights.
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255, 70, 60, 0.9)';
    ctx.beginPath(); ctx.arc(L * 0.44, 0, 1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(90, 255, 170, 0.8)';
    ctx.beginPath(); ctx.arc(-L * 0.4, W * 0.3, 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    if (s.name) {
      ctx.fillStyle = 'rgba(230, 235, 232, 0.28)';
      ctx.font = '600 2.1px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.name, 0, W * 0.44);
    }
    ctx.restore();
  }

  function drawLighthouse(lh, t, visible) {
    if (!visible(lh.x, lh.y, lh.beamLength)) return;
    const sweep = t * 0.55 + lh.phase;
    ctx.save();
    ctx.translate(lh.x, lh.y);

    // Beam.
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 2; k++) {
      const a = sweep + k * Math.PI;
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, lh.beamLength);
      grad.addColorStop(0, 'rgba(255, 246, 208, 0.34)');
      grad.addColorStop(0.4, 'rgba(255, 236, 170, 0.10)');
      grad.addColorStop(1, 'rgba(255, 236, 170, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, lh.beamLength, a - 0.12, a + 0.12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    // Pier.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(5, 6, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#26333b';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#52636c';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Tower.
    ctx.fillStyle = '#d9d4c2';
    ctx.beginPath();
    ctx.arc(0, 0, 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b8443c';
    ctx.beginPath();
    ctx.arc(0, 0, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6e7b8';
    ctx.beginPath();
    ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.6 + 0.4 * Math.sin(t * 1.6 + lh.phase);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
    g.addColorStop(0, `rgba(255, 244, 200, ${0.5 * pulse})`);
    g.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }

  function drawBuoy(b, t) {
    const blink = Math.max(0, Math.sin(t * 1.8 + b.phase));
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.arc(1.4, 1.6, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b9473f';
    ctx.beginPath(); ctx.arc(0, 0, 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(230, 220, 200, 0.5)';
    ctx.lineWidth = 0.25;
    ctx.stroke();
    if (blink > 0.2) {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 9);
      g.addColorStop(0, `rgba(255, 120, 80, ${0.5 * blink})`);
      g.addColorStop(1, 'rgba(255, 120, 80, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawLamp(l, t) {
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 11);
    g.addColorStop(0, 'rgba(255, 206, 128, 0.30)');
    g.addColorStop(0.35, 'rgba(255, 186, 100, 0.12)');
    g.addColorStop(1, 'rgba(255, 186, 100, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#5c5a4a';
    ctx.beginPath(); ctx.arc(0, 0, 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 229, 168, 0.95)';
    ctx.beginPath(); ctx.arc(0, 0, 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // __PART2__
  // ------------------------------------------------------------- gates + boats
  function drawStartGantry(race, t, visible) {
    const track = race.track;
    const q = track.samples[0];
    if (!visible(q.x, q.y, 90)) return;
    const rh = track.roadHalf;
    ctx.save();
    ctx.translate(q.x, q.y);
    ctx.rotate(Math.atan2(q.ty, q.tx));

    // Legs.
    for (const side of [-1, 1]) {
      const y = side * (rh + 4.6);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(-3.2, y - 2.2 + 1.5, 6.4, 4.4);
      ctx.fillStyle = '#26343d';
      ctx.fillRect(-3.2, y - 2.2, 6.4, 4.4);
      ctx.strokeStyle = '#485b66';
      ctx.lineWidth = 0.6;
      ctx.strokeRect(-3.2, y - 2.2, 6.4, 4.4);
      ctx.fillStyle = '#3a4c56';
      ctx.fillRect(-1.1, y - 1.1, 2.2, 2.2);
    }

    // Cross truss.
    ctx.fillStyle = '#1f2c35';
    ctx.fillRect(-1.4, -rh - 5.6, 2.8, (rh + 5.6) * 2);
    ctx.strokeStyle = '#4c606a';
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    for (let y = -rh - 4; y < rh + 4; y += 4) {
      ctx.moveTo(-1.3, y);
      ctx.lineTo(1.3, y + 2);
      ctx.moveTo(1.3, y);
      ctx.lineTo(-1.3, y + 2);
    }
    ctx.stroke();

    // Banner over the road.
    ctx.fillStyle = 'rgba(8, 22, 30, 0.94)';
    ctx.fillRect(-0.9, -rh - 0.4, 1.8, rh * 2 + 0.8);
    ctx.strokeStyle = 'rgba(63, 227, 210, 0.75)';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(-0.9, -rh - 0.4, 1.8, rh * 2 + 0.8);

    ctx.save();
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#f3ecd8';
    ctx.fillStyle = 'rgba(243, 236, 216, 0.72)';
    ctx.font = '800 3.1px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MOONWHARF', 0, -0.6);
    ctx.fillStyle = 'rgba(255, 196, 92, 0.75)';
    ctx.font = '700 1.7px Inter, system-ui, sans-serif';
    ctx.fillText('START  /  FINISH', 0, 2.4);
    ctx.restore();

    // Lit strip.
    ctx.globalCompositeOperation = 'lighter';
    for (let y = -rh; y <= rh; y += 2.2) {
      const glow = 0.55 + 0.45 * Math.sin(t * 3 - y * 0.4);
      ctx.fillStyle = `rgba(255, 198, 96, ${0.35 + glow * 0.45})`;
      ctx.fillRect(1.2, y, 0.55, 0.55);
    }
    ctx.fillStyle = 'rgba(255, 244, 205, 0.9)';
    ctx.beginPath();
    ctx.arc(-1, -rh - 5.6, 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }

  function drawGates(race, t, visible) {
    const track = race.track;
    const gates = track.gates;
    for (let i = gates.length - 1; i >= 0; i--) {
      const gate = gates[i];
      const q = track.samples[Math.round((gate.s / track.length) * track.samples.length) % track.samples.length];
      if (!visible(q.x, q.y, 40)) continue;
      const state = i < race.gateNext ? 'passed' : i === race.gateNext ? 'next' : 'future';
      drawGate(q, gate, state, t, race);
    }
  }

  function drawGate(q, gate, state, t, race) {
    const half = gate.half;
    const colour = state === 'next' ? PALETTE.cyan : state === 'passed' ? 'rgba(255, 196, 92, 0.6)' : 'rgba(150, 190, 200, 0.25)';
    const pulse = state === 'next' ? 0.65 + 0.35 * Math.sin(t * 4) : 0.4;

    ctx.save();
    ctx.translate(q.x + q.nx * gate.lane, q.y + q.ny * gate.lane);
    ctx.rotate(Math.atan2(q.ty, q.tx));

    // Road glow across the gate.
    if (state === 'next') {
      const g = ctx.createLinearGradient(-1.6, 0, 1.6, 0);
      g.addColorStop(0, 'rgba(63, 227, 210, 0.02)');
      g.addColorStop(0.5, 'rgba(63, 227, 210, 0.22)');
      g.addColorStop(1, 'rgba(63, 227, 210, 0.02)');
      ctx.fillStyle = g;
      ctx.fillRect(-2.2, -half, 4.4, half * 2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(63, 227, 210, ${0.4 * pulse})`;
      ctx.lineWidth = 0.9;
      for (let k = 0; k < 3; k++) {
        const off = ((t * 1.4 + k * 0.33) % 1) * 3;
        ctx.beginPath();
        ctx.moveTo(-off, -half + 1);
        ctx.lineTo(-off, half - 1);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    // Posts.
    for (const side of [-1, 1]) {
      const y = side * (half + 1.4);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(-1.7, y - 1.7 + 1, 3.4, 3.4);
      ctx.fillStyle = '#22313a';
      ctx.fillRect(-1.7, y - 1.7, 3.4, 3.4);
      ctx.fillStyle = colour;
      ctx.globalAlpha = state === 'future' ? 0.55 : 1;
      ctx.fillRect(-1.1, y - 1.1, 2.2, 2.2);
      ctx.globalAlpha = 1;
      if (state !== 'future') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = state === 'next' ? `rgba(63, 227, 210, ${0.16 + pulse * 0.2})` : 'rgba(255, 196, 92, 0.18)';
        ctx.beginPath();
        ctx.arc(0, y, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    // Thin lit wire across the lane.
    ctx.strokeStyle = state === 'future' ? 'rgba(160, 190, 200, 0.2)' : colour;
    ctx.lineWidth = state === 'next' ? 0.55 : 0.35;
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(0, half);
    ctx.stroke();

    if (state === 'next') {
      ctx.save();
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = 'rgba(6, 20, 26, 0.9)';
      ctx.fillRect(-5.4, -0.9, 10.8, 1.8);
      ctx.fillStyle = PALETTE.cyan;
      ctx.font = '800 1.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`GATE ${gate.index}`, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawBoats(race, t, visible) {
    const all = [...race.rivals, race.player];
    all.sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
    for (const boat of all) {
      if (!visible(boat.x, boat.y, 40)) continue;
      drawBoat(boat, t, race);
    }
    drawDraftLink(race, t);
  }

  function drawDraftLink(race, t) {
    if (!race.draft.active || !race.draft.target) return;
    const target = race.rivals.find((r) => r.name === race.draft.target);
    if (!target) return;
    const p = race.player;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(63, 227, 210, ${0.16 + 0.1 * Math.sin(t * 8)})`;
    ctx.lineWidth = 0.35;
    ctx.setLineDash([1.6, 2.2]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawBoat(boat, t, race) {
    const len = boat.length || 12;
    const wid = boat.width || 5.4;
    const speed = boat.isPlayer ? race.player.speed : (boat.speed || 20);
    const kmh = boat.isPlayer ? Math.hypot(race.player.speed, race.player.lat) * 3.6 / 0.62 : speed * 5.8;
    const wake = Math.min(1, speed / 34);

    ctx.save();
    ctx.translate(boat.x, boat.y);
    ctx.rotate(boat.heading);

    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.save();
    ctx.translate(2.4, 3);
    hullPath(ctx, len, wid);
    ctx.fill();
    ctx.restore();

    // Wake.
    if (wake > 0.05) {
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const back = -len / 2 - 1.6 - k * 2.6;
        const spread = 1.4 + k * 2.4 + wake * 2.2;
        ctx.strokeStyle = `rgba(190, 235, 240, ${0.14 * wake * (1 - k * 0.22)})`;
        ctx.lineWidth = 0.9 - k * 0.2;
        ctx.beginPath();
        ctx.moveTo(back, -spread);
        ctx.quadraticCurveTo(back - 5, -spread * 1.35, back - 10, -spread * 1.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(back, spread);
        ctx.quadraticCurveTo(back - 5, spread * 1.35, back - 10, spread * 1.8);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    // Headlights.
    ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createLinearGradient(len / 2, 0, len / 2 + 28, 0);
    beam.addColorStop(0, 'rgba(255, 238, 190, 0.16)');
    beam.addColorStop(1, 'rgba(255, 238, 190, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(len / 2 - 0.5, -wid * 0.22);
    ctx.lineTo(len / 2 + 30, -wid * 1.1);
    ctx.lineTo(len / 2 + 30, wid * 1.1);
    ctx.lineTo(len / 2 - 0.5, wid * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // Hull.
    hullPath(ctx, len, wid);
    ctx.fillStyle = boat.colour || PALETTE.hull;
    ctx.fill();
    ctx.strokeStyle = 'rgba(6, 14, 18, 0.8)';
    ctx.lineWidth = 0.55;
    ctx.stroke();

    // Deck stripe + cockpit.
    ctx.fillStyle = boat.accent || 'rgba(15, 26, 32, 0.85)';
    ctx.beginPath();
    ctx.moveTo(len * 0.34, 0);
    ctx.lineTo(len * 0.1, -wid * 0.36);
    ctx.lineTo(-len * 0.42, -wid * 0.36);
    ctx.lineTo(-len * 0.42, wid * 0.36);
    ctx.lineTo(len * 0.1, wid * 0.36);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(10, 18, 24, 0.92)';
    ctx.beginPath();
    ctx.ellipse(-len * 0.1, 0, len * 0.16, wid * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(190, 235, 240, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-len * 0.12, -wid * 0.05, len * 0.07, wid * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Number disc.
    ctx.fillStyle = 'rgba(242, 238, 222, 0.95)';
    ctx.beginPath();
    ctx.arc(len * 0.22, wid * 0.02, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111a20';
    ctx.font = '800 1.7px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(boat.number ?? ''), len * 0.22, wid * 0.1);

    // Fenders.
    ctx.fillStyle = 'rgba(12, 20, 24, 0.75)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(-len * 0.3, side * wid * 0.48, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nitro.
    if (boat.isPlayer && race.boostPulse > 0.1) {
      ctx.globalCompositeOperation = 'lighter';
      const flame = 6 + 8 * race.boostPulse + Math.sin(t * 30) * 1.5;
      const g = ctx.createLinearGradient(-len / 2, 0, -len / 2 - flame, 0);
      g.addColorStop(0, `rgba(120, 255, 240, ${0.65 * race.boostPulse})`);
      g.addColorStop(0.5, `rgba(70, 180, 255, ${0.35 * race.boostPulse})`);
      g.addColorStop(1, 'rgba(60, 120, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-len / 2 + 0.6, -wid * 0.24);
      ctx.lineTo(-len / 2 - flame, 0);
      ctx.lineTo(-len / 2 + 0.6, wid * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }

    // Spray flecks.
    if (kmh > 150) {
      ctx.globalCompositeOperation = 'lighter';
      const n = Math.floor(wake * 4) + 1;
      for (let i = 0; i < n; i++) {
        const ph = mod(t * 1.7 + i * 0.37 + (boat.number || 0) * 0.11, 1);
        const x = -len * 0.45 - ph * 7;
        const y = (i % 2 === 0 ? -1 : 1) * (wid * 0.5 + ph * 4);
        ctx.fillStyle = `rgba(220, 245, 245, ${0.35 * (1 - ph)})`;
        ctx.beginPath();
        ctx.arc(x, y, 0.32 + ph * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    if (boat.isPlayer) {
      ctx.strokeStyle = `rgba(63, 227, 210, ${0.5 + 0.3 * Math.sin(t * 3)})`;
      ctx.lineWidth = 0.4;
      const r = len * 0.62;
      for (let k = 0; k < 4; k++) {
        const a0 = k * (Math.PI / 2) + Math.PI / 4;
        ctx.beginPath();
        ctx.arc(0, 0, r, a0 - 0.25, a0 + 0.25);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // __PART3__
  // ------------------------------------------------------------- screen overlay
  function drawOverlay(race, t, opts) {
    const w = view.w;
    const h = view.h;
    const p = race.player;
    const kmh = boatSpeedKmh(race);

    // Cold harbour air settling into the top of the frame.
    const air = ctx.createLinearGradient(0, 0, 0, h);
    air.addColorStop(0, 'rgba(28, 58, 78, 0.16)');
    air.addColorStop(0.5, 'rgba(6, 18, 26, 0)');
    air.addColorStop(1, 'rgba(3, 10, 15, 0.18)');
    ctx.fillStyle = air;
    ctx.fillRect(0, 0, w, h);

    // Speed streaks at the edges.
    const rush = Math.max(0, Math.min(1, (kmh - 150) / 140));
    if (rush > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(176, 238, 240, ${0.10 + 0.14 * rush})`;
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 26; i++) {
        const seed = Math.sin(i * 12.9898) * 43758.5453;
        const side = i % 2 === 0 ? -1 : 1;
        const off = (seed - Math.floor(seed)) * 0.5;
        const yy = mod(off * h + t * (220 + 240 * rush), h);
        const len = 40 + 120 * rush + (i % 5) * 16;
        const xx = side < 0 ? -20 : w + 20;
        ctx.beginPath();
        ctx.moveTo(xx, yy);
        ctx.lineTo(xx - side * len, yy - len * 0.06);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Vignette.
    const g = ctx.createRadialGradient(w * 0.46, h * 0.6, h * 0.28, w * 0.46, h * 0.6, h * 0.92);
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(0.62, 'rgba(0, 0, 0, 0.14)');
    g.addColorStop(1, 'rgba(0, 5, 8, 0.38)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    if (opts.confetti > 0) drawConfettiTo(ctx, w, h, t);
  }

  function boatSpeedKmh(race) {
    return Math.hypot(race.player.speed, race.player.lat) * 3.6 / 0.62;
  }

  return { canvas, ctx, view, resize, draw };
}

// Screen-space finish confetti is deliberately outside the camera transform.
export function drawConfettiTo(ctx, w, h, t) {
  const palette = ['#ffc45c', '#3fe3d2', '#ff5d8f', '#f2efe2', '#7c9cff'];
  let s = 77;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 130; i++) {
    const x = rand() * w;
    const y = mod(rand() * h + t * (34 + rand() * 66), h + 40) - 20;
    const ww = 3 + rand() * 5;
    const hh = 2 + rand() * 3;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * 6 + t * (1 + rand() * 3));
    ctx.fillStyle = palette[i % palette.length];
    ctx.globalAlpha = 0.55 + rand() * 0.4;
    ctx.fillRect(-ww / 2, -hh / 2, ww, hh);
    ctx.restore();
  }
};

// Every surface in EMBERLINE GP is drawn here, in 2D canvases, then handed to
// THREE as a texture. Night neon city: wet asphalt, lit towers, glowing
// boards, checker start line, smoke, underglow.

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function tint(ctx, w, h, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// Wet asphalt: near-black violet, grit, and long cyan/magenta sheen streaks
// that catch the city lights. Tiled down the road.
export function makeAsphaltTexture(THREE) {
  const w = 512, h = 512;
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  tint(ctx, w, h, [[0, '#0d0a16'], [0.5, '#151020'], [1, '#0b0813']]);
  // grit
  for (let i = 0; i < 9000; i++) {
    const v = 20 + Math.random() * 40;
    ctx.fillStyle = `rgba(${v},${v - 6},${v + 14},${0.25 + Math.random() * 0.4})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  // wet reflection streaks along travel
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * w;
    const bw = 8 + Math.random() * 60;
    const g = ctx.createLinearGradient(x, 0, x + bw, 0);
    const cyan = Math.random() > 0.5;
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, cyan ? 'rgba(40,190,220,0.10)' : 'rgba(220,60,150,0.09)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, bw, h);
  }
  // tar seams
  ctx.strokeStyle = 'rgba(5,3,10,0.7)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, (i / 6) * h + Math.random() * 20);
    ctx.bezierCurveTo(w * 0.3, Math.random() * h, w * 0.7, Math.random() * h, w, (i / 6) * h);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

// Ground beyond the barriers: a dark grid, magenta on one axis and cyan on
// the other, so the whole world reads as a city at night.
export function makeGroundTexture(THREE) {
  const s = 512;
  const c = canvas(s, s);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#07030d';
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i <= 8; i++) {
    const p = (i / 8) * s;
    ctx.strokeStyle = i % 4 === 0 ? 'rgba(255,60,160,0.16)' : 'rgba(60,220,255,0.10)';
    ctx.lineWidth = i % 4 === 0 ? 3 : 1;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(s, p); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Night sky: violet at the horizon, almost black overhead, a low magenta
// city glow and a scatter of stars.
export function makeSkyTexture(THREE) {
  const w = 1024, h = 512;
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  tint(ctx, w, h, [
    [0, '#04010c'], [0.45, '#0b0320'], [0.7, '#220a3d'], [0.86, '#4a0f56'], [1, '#0a0316'],
  ]);
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.9, 10, w * 0.5, h * 0.9, w * 0.55);
  glow.addColorStop(0, 'rgba(255,70,160,0.35)');
  glow.addColorStop(0.5, 'rgba(120,40,180,0.12)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * h * 0.6;
    const a = 0.25 + Math.random() * 0.7;
    ctx.fillStyle = `rgba(220,235,255,${a})`;
    const r = Math.random() > 0.9 ? 1.8 : 1;
    ctx.fillRect(Math.random() * w, y, r, r);
  }
  // thin clouds catching the city glow
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 9; i++) {
    const y = h * (0.35 + Math.random() * 0.35);
    const g = ctx.createLinearGradient(0, y - 16, 0, y + 16);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, i % 2 ? 'rgba(255,120,200,0.5)' : 'rgba(110,160,255,0.4)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(Math.random() * w * 0.5, y, w * (0.3 + Math.random() * 0.5), 32);
  }
  ctx.globalAlpha = 1;
  return new THREE.CanvasTexture(c);
}

// Tower facade: dark glass grid with randomly lit windows in cyan, amber and
// magenta. Emissive map so the skyline glows without lights.
export function makeWindowTexture(THREE) {
  const s = 128;
  const c = canvas(s, s);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#080410';
  ctx.fillRect(0, 0, s, s);
  const cols = 8, rows = 12;
  const palette = ['#38e6ff', '#ffd27a', '#ff4fa3', '#7f6bff', '#eaf6ff'];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const lit = Math.random() < 0.42;
      if (!lit) {
        ctx.fillStyle = 'rgba(20,16,34,1)';
      } else {
        const col = palette[Math.floor(Math.random() * palette.length)];
        ctx.fillStyle = col;
      }
      ctx.globalAlpha = lit ? 0.55 + Math.random() * 0.45 : 1;
      ctx.fillRect(x * 16 + 3, y * 10.6 + 2, 10, 6);
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// A neon board: name in heavy capitals, a sub line, a glowing border. Drawn
// big enough to read across the track.
export function makeBoardTexture(THREE, text, sub, color = '#38e6ff') {
  const w = 512, h = 256;
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(6,3,14,0.94)';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.shadowColor = color;
  ctx.shadowBlur = 24;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.font = '900 74px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = String(text).split('\n');
  const size = lines.length > 1 ? 58 : 74;
  ctx.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  lines.forEach((line, i) => {
    ctx.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (size + 10) - (sub ? 14 : 0));
  });
  if (sub) {
    ctx.shadowBlur = 10;
    ctx.fillStyle = 'rgba(240,250,255,0.9)';
    ctx.font = '700 34px "Arial Black", Impact, sans-serif';
    ctx.fillText(sub, w / 2, h - 52);
  }
  ctx.shadowBlur = 0;
  return new THREE.CanvasTexture(c);
}

// The start/finish strip: black and white checker, laid across the road.
export function makeCheckerTexture(THREE) {
  const s = 128;
  const c = canvas(s, s);
  const ctx = c.getContext('2d');
  const n = 8;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#0b0812' : '#e9eef5';
      ctx.fillRect((x * s) / n, (y * s) / n, s / n, s / n);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Soft radial white — underglow puddles, headlight bloom, taillight glow.
export function makeGlowTexture(THREE) {
  const s = 128;
  const c = canvas(s, s);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(c);
}

// Tyre smoke: a soft grey ball with ragged edges.
export function makeSmokeTexture(THREE) {
  const s = 128;
  const c = canvas(s, s);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(235,230,245,0.55)');
  g.addColorStop(0.55, 'rgba(180,170,200,0.28)');
  g.addColorStop(1, 'rgba(120,110,150,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(c);
}

// Number roundel for the car doors: white disc, black number, accent ring.
export function makeNumberTexture(THREE, number, accent) {
  const s = 128;
  const c = canvas(s, s);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, s, s);
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, s / 2 - 6, 0, Math.PI * 2);
  ctx.fillStyle = '#f4f7fb';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.fillStyle = '#0a0712';
  ctx.font = '900 64px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number), s / 2, s / 2 + 4);
  return new THREE.CanvasTexture(c);
}

// Small license plate: city initials, race number, checker edge.
export function makePlateTexture(THREE, number, circuit) {
  const w = 256, h = 96;
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e8eef6';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#0a0712';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.fillStyle = '#0a0712';
  ctx.font = '900 54px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`EMB ${number}`, w / 2, h / 2 + 2);
  ctx.fillStyle = '#ff2e8a';
  ctx.font = '700 18px monospace';
  ctx.fillText(String(circuit).slice(0, 6).toUpperCase(), w / 2, h - 14);
  return new THREE.CanvasTexture(c);
}

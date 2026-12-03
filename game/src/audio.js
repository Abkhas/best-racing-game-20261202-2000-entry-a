// Synthesised harbour sound — no files, nothing sampled. A low engine pair
// that tracks the speedo, plus short blips for gate, bank, miss, charge and
// the chequered flag. The context is only built after the first gesture so
// the browser never blocks it.

export function createAudio() {
  return {
    ctx: null,
    master: null,
    engine: null,
    engineGain: null,
    filter: null,
    muted: false,
  };
}

export function ensureAudio(audio) {
  if (audio.ctx || typeof window === 'undefined') {
    if (audio.ctx?.state === 'suspended') void audio.ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = audio.muted ? 0 : 0.42;
    master.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460;
    filter.Q.value = 0.7;
    const engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    filter.connect(engineGain);
    engineGain.connect(master);

    const low = ctx.createOscillator();
    low.type = 'sawtooth';
    low.frequency.value = 58;
    const high = ctx.createOscillator();
    high.type = 'square';
    high.frequency.value = 87;
    const highGain = ctx.createGain();
    highGain.gain.value = 0.22;
    low.connect(filter);
    high.connect(highGain);
    highGain.connect(filter);
    low.start();
    high.start();

    audio.ctx = ctx;
    audio.master = master;
    audio.engine = [low, high];
    audio.engineGain = engineGain;
    audio.filter = filter;
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    audio.ctx = null;
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master && audio.ctx) {
    audio.master.gain.setTargetAtTime(audio.muted ? 0 : 0.42, audio.ctx.currentTime, 0.04);
  }
  return audio.muted;
}

function blip(audio, freq, seconds, type = 'sine', vol = 0.1, delay = 0) {
  if (!audio.ctx) return;
  const ctx = audio.ctx;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(g);
  g.connect(audio.master || ctx.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

// Called every frame with the live race. `active` is false on menus.
export function updateAudio(audio, race, active = true) {
  if (!audio.ctx || !race) return;
  const kmh = Math.hypot(race.player.speed, race.player.lat) * 3.6 / 0.62;
  if (audio.engineGain && audio.engine) {
    const target = active && !race.finished ? 0.03 + Math.min(0.035, kmh / 7000) : 0;
    audio.engineGain.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.08);
    const f = 52 + kmh * 0.52 + (race.player.nitroActive ? 34 : 0);
    audio.engine[0].frequency.setTargetAtTime(f, audio.ctx.currentTime, 0.06);
    audio.engine[1].frequency.setTargetAtTime(f * 1.5, audio.ctx.currentTime, 0.06);
    if (audio.filter) {
      audio.filter.frequency.setTargetAtTime(380 + kmh * 1.4, audio.ctx.currentTime, 0.1);
    }
  }
}

export function playEventSound(audio, event) {
  if (!audio.ctx) return;
  if (event.type === 'gate') {
    const n = event.gate || 1;
    blip(audio, 520 + n * 92, 0.12, 'triangle', 0.1);
    blip(audio, 780 + n * 92, 0.16, 'sine', 0.06, 0.05);
  } else if (event.type === 'charge') {
    blip(audio, 1180, 0.2, 'sine', 0.08);
    blip(audio, 1560, 0.22, 'sine', 0.05, 0.08);
  } else if (event.type === 'bank') {
    [523, 659, 784, 1047].forEach((f, i) => blip(audio, f, 0.3, 'triangle', 0.1, i * 0.09));
  } else if (event.type === 'miss') {
    blip(audio, 150, 0.3, 'sawtooth', 0.11);
    blip(audio, 98, 0.4, 'square', 0.06, 0.05);
  } else if (event.type === 'finish') {
    [392, 523, 659, 784, 1047].forEach((f, i) => blip(audio, f, 0.42, 'triangle', 0.11, i * 0.13));
  } else if (event.type === 'nitro') {
    blip(audio, 240, 0.35, 'sawtooth', 0.08);
  }
}

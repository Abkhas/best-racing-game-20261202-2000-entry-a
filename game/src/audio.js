// Synthesised sound only — no audio files, nothing copied from anywhere.
// Engine hum (two detuned oscillators through a low-pass), a filtered-noise
// skid, and short blips for the lights, nitro and the finish.

export function createAudio() {
  return {
    ctx: null,
    engine: null,
    engineGain: null,
    skid: null,
    skidGain: null,
    enabled: false,
  };
}

export function ensureAudio(audio) {
  if (audio.ctx || typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    audio.ctx = ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0.0;
    gain.connect(ctx.destination);
    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 60;
    const osc2 = ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.value = 90;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    osc1.start();
    osc2.start();
    audio.engine = [osc1, osc2];
    audio.engineGain = gain;
    // Skid: looped white noise through a band-pass, gain 0 until drifting.
    const len = ctx.sampleRate * 1;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900;
    bp.Q.value = 0.8;
    const ng = ctx.createGain();
    ng.gain.value = 0;
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    noise.start();
    audio.skid = noise;
    audio.skidGain = ng;
    audio.enabled = true;
  } catch {
    audio.ctx = null;
  }
}

function blip(audio, freq, seconds, type = 'sine', vol = 0.12) {
  if (!audio.ctx) return;
  const t = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  const g = audio.ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  osc.connect(g);
  g.connect(audio.ctx.destination);
  osc.start(t);
  osc.stop(t + seconds);
}

// Called every frame with the live race state.
export function updateAudio(audio, state) {
  if (!audio.ctx) return;
  if (audio.ctx.state === 'suspended') void audio.ctx.resume();
  const speedKmh = (state.speed || 0) * 3.6;
  const racing = state.screen === 'race' || state.screen === 'countdown';
  if (audio.engineGain) {
    audio.engineGain.gain.value = racing ? 0.035 + Math.min(0.05, speedKmh / 6000) : 0;
    const f = 55 + speedKmh * 0.9 + (state.nitroActive > 0 ? 60 : 0);
    audio.engine[0].frequency.value = f;
    audio.engine[1].frequency.value = f * 1.5;
  }
  if (audio.skidGain) {
    audio.skidGain.gain.value = state.drifting ? 0.05 : 0;
  }
}

export function playEventSound(audio, event) {
  if (!audio.ctx) return;
  if (event.type === 'lights-out') blip(audio, 880, 0.25, 'square', 0.1);
  else if (event.type === 'nitro') blip(audio, 220, 0.4, 'sawtooth', 0.12);
  else if (event.type === 'scrape') blip(audio, 140, 0.15, 'sawtooth', 0.1);
  else if (event.type === 'overtake') { blip(audio, 660, 0.12); setTimeout(() => blip(audio, 990, 0.18), 90); }
  else if (event.type === 'finish') { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(audio, f, 0.3), i * 120)); }
  else if (event.type === 'spin') blip(audio, 90, 0.5, 'sawtooth', 0.12);
}

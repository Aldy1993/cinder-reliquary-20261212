// Tiny WebAudio synth: card whooshes, hits, block clinks, a low ember drone.
// Created lazily on first user gesture; every call is safe before that.
let ctx = null;
let muted = false;
let drone = null;

export function setMuted(m) { muted = m; if (drone) drone.gain.gain.value = m ? 0 : 0.035; }
export const isMuted = () => muted;

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine'; osc.frequency.value = 55;
  osc2.type = 'triangle'; osc2.frequency.value = 82.5;
  gain.gain.value = muted ? 0 : 0.035;
  osc.connect(gain); osc2.connect(gain); gain.connect(ctx.destination);
  osc.start(); osc2.start();
  drone = { gain };
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol = 0.12, freq = 900) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  unlock: () => ensure(),
  card: () => noise(0.12, 0.10, 1600),
  hit: () => { noise(0.16, 0.18, 500); tone(140, 0.16, 'square', 0.10, -70); },
  block: () => tone(620, 0.12, 'triangle', 0.14, -180),
  hurt: () => tone(210, 0.22, 'sawtooth', 0.13, -110),
  heal: () => { tone(520, 0.25, 'sine', 0.12); setTimeout(() => tone(780, 0.3, 'sine', 0.10), 90); },
  gold: () => { tone(1180, 0.12, 'sine', 0.10); setTimeout(() => tone(1560, 0.18, 'sine', 0.09), 70); },
  turn: () => tone(330, 0.14, 'triangle', 0.10, 60),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.14), i * 130)),
  lose: () => [392, 311, 233, 155].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sawtooth', 0.09), i * 170)),
  click: () => tone(880, 0.06, 'sine', 0.07),
};

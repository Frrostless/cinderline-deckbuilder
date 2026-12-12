// CINDERLINE sound: all WebAudio synthesis, no assets. A low furnace drone
// under everything; its pitch climbs with your heat, so danger is audible.
let ctx = null, drone = null, droneGain = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    drone = ctx.createOscillator(); drone.type = 'sawtooth'; drone.frequency.value = 46;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 220;
    droneGain = ctx.createGain(); droneGain.gain.value = 0.035;
    drone.connect(filter).connect(droneGain).connect(ctx.destination);
    drone.start();
  } catch { ctx = null; }
}
export function setHeatDrone(heat) {
  if (!ctx || !drone) return;
  drone.frequency.setTargetAtTime(46 + heat * 4.5, ctx.currentTime, 0.2);
  droneGain.gain.setTargetAtTime(muted ? 0 : 0.03 + heat * 0.004, ctx.currentTime, 0.2);
}
export function toggleMute() { muted = !muted; if (droneGain) droneGain.gain.value = muted ? 0 : 0.035; return muted; }

function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, vol = 0.1, freq = 900) {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination); src.start();
}
export const sfx = {
  play: () => { noise(0.12, 0.08, 1400); tone(320, 0.1, 'triangle', 0.06, 160); },
  hit: () => { noise(0.16, 0.16, 500); tone(120, 0.18, 'square', 0.08, -60); },
  hurt: () => { tone(180, 0.25, 'sawtooth', 0.1, -90); noise(0.2, 0.1, 350); },
  block: () => tone(520, 0.12, 'triangle', 0.08, -120),
  vent: () => noise(0.45, 0.12, 2600),
  stoke: () => { noise(0.3, 0.09, 700); tone(90, 0.3, 'sine', 0.12, 60); },
  kill: () => { tone(660, 0.3, 'triangle', 0.1, -420); noise(0.35, 0.12, 800); },
  gold: () => { tone(1180, 0.09, 'sine', 0.07); setTimeout(() => tone(1560, 0.14, 'sine', 0.07), 70); },
  turn: () => tone(240, 0.12, 'triangle', 0.07, 80),
  overpressure: () => { noise(0.5, 0.18, 300); tone(70, 0.5, 'sawtooth', 0.14, -30); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.1), i * 140)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.1), i * 180)),
};

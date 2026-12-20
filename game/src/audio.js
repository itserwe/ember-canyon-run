// Procedural sound: twin-engine hum that follows the throttle, a chime for
// a gate, a thud for a hard arrival. No audio files, all WebAudio.

let ctx = null, engine = null, engineGain = null, muted = false;

export function startAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    const sub = ctx.createOscillator();
    sub.type = 'square';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter); sub.connect(filter); filter.connect(engineGain); engineGain.connect(ctx.destination);
    engine.start(); sub.start();
    engine._sub = sub;
  } catch { ctx = null; }
}

export function engineSound(throttle, speed, flying) {
  if (!ctx || !engine) return;
  const t = ctx.currentTime;
  const rpm = flying ? 52 + throttle * 68 + speed * 0.12 : 0;
  engine.frequency.setTargetAtTime(rpm, t, 0.08);
  engine._sub.frequency.setTargetAtTime(rpm * 0.5 + 1.7, t, 0.08); // twin props beating
  engineGain.gain.setTargetAtTime(muted || !flying ? 0 : 0.028 + throttle * 0.035, t, 0.1);
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + when;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(t); o.stop(t + dur);
}

export const gateChime = () => { tone(880, 0.35); tone(1318, 0.5, 'sine', 0.1, 0.09); };
export const thud = () => tone(64, 0.4, 'triangle', 0.3);
export const fanfare = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, 'triangle', 0.12, i * 0.13));
export function toggleMute() { muted = !muted; return muted; }

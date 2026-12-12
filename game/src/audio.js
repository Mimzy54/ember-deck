// Synthesized WebAudio sound effects — no audio files, no network.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  play() { tone(520, 0.12, 'triangle', 0.1, 780); },
  hit() { tone(180, 0.16, 'sawtooth', 0.14, 70); },
  block() { tone(300, 0.14, 'square', 0.07, 240); },
  hurt() { tone(140, 0.25, 'sawtooth', 0.16, 60); },
  burn() { tone(900, 0.2, 'sawtooth', 0.05, 300); },
  draw() { tone(700, 0.07, 'sine', 0.06, 950); },
  reward() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, null, i * 0.09)); },
  victory() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, null, i * 0.13)); },
  defeat() { [330, 262, 196, 131].forEach((f, i) => tone(f, 0.4, 'sine', 0.12, null, i * 0.16)); },
  click() { tone(600, 0.05, 'sine', 0.05); },
};

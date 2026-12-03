const PREF_KEY = 'mmo-life-sim.lottery.sound';
const Audio = window.AudioContext ?? window.webkitAudioContext;
let enabled = true;
try {
  enabled = localStorage.getItem(PREF_KEY) !== 'off';
} catch {
  // Sound preferences still work for this visit.
}

let context;
let output;
let texture;
let lastScrape = -Infinity;

export const canPlaySound = Boolean(Audio);

export function soundEnabled() {
  return enabled;
}

export function setSoundEnabled(next) {
  enabled = next;
  if (output) output.gain.value = Number(enabled);
  try {
    localStorage.setItem(PREF_KEY, enabled ? 'on' : 'off');
  } catch {
    // The current setting remains active.
  }
}

export function primeSound() {
  if (!enabled || !Audio) return;
  if (!context) {
    try {
      context = new Audio();
    } catch {
      return;
    }
    output = context.createGain();
    output.connect(context.destination);
    texture = context.createBuffer(1, Math.round(0.28 * context.sampleRate), context.sampleRate);
    const samples = texture.getChannelData(0);
    const grit = crypto.getRandomValues(new Uint8Array(samples.length));
    for (let i = 0; i < samples.length; i += 1) samples[i] = (grit[i] - 127.5) / 127.5;
  }
  if (context.state === 'suspended') void context.resume().catch(() => {});
}

function envelope(at, duration, level) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.001, at);
  gain.gain.linearRampToValueAtTime(level, at + 0.007);
  gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
  gain.connect(output);
  return gain;
}

function noise(at, duration, frequency, level) {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  source.buffer = texture;
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = 0.75;
  source.connect(filter).connect(envelope(at, duration, level));
  source.start(at, 0, duration);
}

function tap(at, frequency, duration, level) {
  const source = context.createOscillator();
  source.type = 'sine';
  source.frequency.setValueAtTime(frequency, at);
  source.frequency.exponentialRampToValueAtTime(frequency * 0.65, at + duration);
  source.connect(envelope(at, duration, level));
  source.start(at);
  source.stop(at + duration);
}

export function playSound(effect, strength = 0.35, brush = 'fine') {
  if (!enabled || context?.state !== 'running') return;
  const now = context.currentTime;
  if (effect === 'scrape') {
    if (now - lastScrape < 0.047) return;
    lastScrape = now;
    const wide = brush === 'wide';
    const duration = (wide ? 0.078 : 0.034) + strength * 0.027;
    const frequency = (wide ? 760 : 1740) + strength * (wide ? 720 : 1080);
    noise(now, duration, frequency, (wide ? 0.057 : 0.043) + strength * 0.068);
  } else if (effect === 'paper') {
    noise(now, 0.16, 930, 0.12);
    tap(now + 0.15, 155, 0.06, 0.075);
  } else if (effect === 'buy') {
    tap(now, 320, 0.06, 0.075);
    tap(now + 0.033, 970, 0.08, 0.065);
  } else if (effect === 'win') {
    tap(now, 210, 0.08, 0.08);
    tap(now + 0.055, 1047, 0.16, 0.09);
    tap(now + 0.113, 1568, 0.21, 0.07);
  } else if (effect === 'miss') {
    noise(now, 0.09, 670, 0.065);
    tap(now + 0.07, 155, 0.10, 0.072);
  } else if (effect === 'close') {
    noise(now, 0.22, 540, 0.063);
    tap(now + 0.102, 295, 0.15, 0.064);
    tap(now + 0.252, 196, 0.22, 0.047);
  }
}

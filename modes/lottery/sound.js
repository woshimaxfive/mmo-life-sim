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

export function playSound(effect, strength = 0.35) {
  if (!enabled || context?.state !== 'running') return;
  const now = context.currentTime;
  if (effect === 'scrape') {
    if (now - lastScrape < 0.047) return;
    lastScrape = now;
    noise(now, 0.05 + strength * 0.033, 1100 + strength * 1140, 0.052 + strength * 0.087);
  } else if (effect === 'paper') {
    noise(now, 0.16, 930, 0.12);
    tap(now + 0.15, 155, 0.06, 0.075);
  } else {
    tap(now, 190, 0.10, 0.10);
    if (effect === 'win') tap(now + 0.07, 965, 0.20, 0.09);
  }
}

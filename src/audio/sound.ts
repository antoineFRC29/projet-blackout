import { useSyncExternalStore } from "react";

/** Every sound is synthesised here: nothing to download, and it works offline. */

const KEY = "blackout:sound";
let enabled = readSetting();
let context: AudioContext | null = null;
let output: GainNode | null = null;
let noise: AudioBuffer | null = null;
const listeners = new Set<() => void>();

function readSetting() {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

/** Phones only allow sound that starts from a touch, so the first tap wakes the audio up. */
export function unlockAudio() {
  if (!enabled || !window.AudioContext) return;
  if (!context) {
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = 1.5;
    output.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (context.state !== "running") void context.resume().catch(() => {});
}

export function setSoundEnabled(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Not saved in private browsing: the choice still holds until the page closes.
  }
  if (on) {
    unlockAudio();
    playCard();
  } else {
    void context?.suspend();
  }
  listeners.forEach((l) => l());
}

export function useSoundEnabled() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => enabled
  );
}

/** Silently does nothing on phones without vibration (all iPhones). */
function vibrate(pattern: number | number[]) {
  if (enabled) navigator.vibrate?.(pattern);
}

function ready() {
  return enabled && context?.state === "running" && output && noise ? { ctx: context, out: output, noise } : null;
}

/** A plucked or struck tone that dies away. */
function tone(at: number, from: number, to: number, length: number, volume: number, type: OscillatorType = "sine", into?: AudioNode) {
  const audio = ready();
  if (!audio) return;
  const osc = audio.ctx.createOscillator();
  const gain = audio.ctx.createGain();
  const start = audio.ctx.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(into ?? audio.out);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

/** A burst of filtered noise: wood, paper, foam, depending on the band. */
function burst(at: number, from: number, to: number, length: number, volume: number, q = 1, into?: AudioNode) {
  const audio = ready();
  if (!audio) return;
  const source = audio.ctx.createBufferSource();
  const filter = audio.ctx.createBiquadFilter();
  const gain = audio.ctx.createGain();
  const start = audio.ctx.currentTime + at;
  source.buffer = audio.noise;
  filter.type = "bandpass";
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.01, length / 3));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(filter).connect(gain).connect(into ?? audio.out);
  source.start(start, Math.random() * 0.5);
  source.stop(start + length + 0.02);
}

/** Two bone dice knocking on the table, closer together as they settle. */
export function playDice() {
  [0, 0.09, 0.17, 0.26, 0.37, 0.47, 0.54].forEach((at, i) => {
    burst(at, 2600 - i * 130, 900, 0.045, 0.5 - i * 0.03, 2.5);
    tone(at, 420 - i * 18, 170, 0.05, 0.22, "triangle");
  });
  vibrate([18, 60, 14, 70, 22]);
}

/** One wooden tap per square crossed. Returns a function that hushes the steps left. */
export function playSteps(count: number, seconds: number) {
  const audio = ready();
  if (!audio || count === 0) return () => {};
  const steps = audio.ctx.createGain();
  steps.connect(audio.out);
  const taps = Math.min(count, 12);
  for (let i = 1; i <= taps; i++) {
    const at = (i / taps) * seconds;
    tone(at, i % 2 ? 330 : 290, 150, 0.06, 0.28, "triangle", steps);
    burst(at, 1500, 700, 0.025, 0.14, 2, steps);
  }
  return () => steps.disconnect();
}

/** A card sliding over and turning. */
export function playCard() {
  burst(0, 1200, 5200, 0.16, 0.45, 0.8);
  burst(0.15, 2400, 800, 0.05, 0.6, 1.2);
  vibrate(12);
}

/** Two mugs knocking together, then a gulp. */
export function playDrink() {
  [1180, 1760, 2630].forEach((f, i) => tone(0, f, f * 0.995, 0.5 - i * 0.1, 0.13 - i * 0.03));
  tone(0.28, 190, 330, 0.09, 0.22);
  tone(0.41, 170, 300, 0.09, 0.2);
  vibrate([20, 40, 20]);
}

/** Coins dropped on the table. */
export function playCoins() {
  [0, 0.07, 0.15].forEach((at, i) => {
    tone(at, 2300 + i * 340, 2280 + i * 340, 0.22, 0.09);
    tone(at, 3700 + i * 410, 3680 + i * 410, 0.14, 0.05);
  });
  vibrate(16);
}

/** Two blades meeting. */
export function playClash() {
  burst(0, 5200, 2600, 0.09, 0.5, 1.5);
  [1430, 2210, 3170, 4480].forEach((f, i) => tone(0, f, f * 0.985, 0.7 - i * 0.12, 0.1 - i * 0.018, "triangle"));
  vibrate([30, 30, 50]);
}

/** Parchment ripping, then the bell tolls. */
export function playDeath() {
  for (let i = 0; i < 9; i++) burst(i * 0.035, 2600 + (i % 3) * 700, 1500, 0.05, 0.4, 1.4);
  for (const at of [0.35, 1.5]) {
    [147, 294, 352, 441, 588].forEach((f, i) => tone(at, f, f * 0.997, 2 - i * 0.28, 0.24 - i * 0.04));
  }
  vibrate([90, 60, 200]);
}

/** A chain running out, then its hook biting. */
export function playChain() {
  for (let i = 0; i < 9; i++) {
    tone(i * 0.035, 2100 + (i % 3) * 420, 1900, 0.05, 0.09, "triangle");
    burst(i * 0.035, 4200, 3000, 0.025, 0.2, 3);
  }
  tone(0.36, 620, 540, 0.3, 0.22, "triangle");
  burst(0.36, 3000, 1200, 0.06, 0.5, 1.5);
  vibrate([12, 20, 12, 20, 12, 60, 45]);
}

/** Something heavy dragged over cobbles. */
export function playDrag() {
  for (let i = 0; i < 8; i++) {
    burst(i * 0.085, 700 + (i % 2) * 260, 380, 0.09, 0.42, 1.2);
    tone(i * 0.085, 1700 + (i % 3) * 300, 1600, 0.04, 0.05, "triangle");
  }
  tone(0.72, 170, 80, 0.2, 0.42);
  vibrate([25, 45, 25, 45, 25, 45, 60]);
}

/** Two picture frames swept off the wall and hung back. */
export function playSwap() {
  burst(0, 500, 1900, 0.35, 0.4, 0.9);
  burst(0.3, 1900, 500, 0.35, 0.35, 0.9);
  for (const at of [0.78, 0.86]) {
    tone(at, 300, 150, 0.09, 0.34, "triangle");
    burst(at, 1500, 700, 0.03, 0.25, 2);
  }
  vibrate([15, 700, 25, 50, 25]);
}

/** A wooden token tumbling down and coming to rest. */
export function playFall() {
  [0.12, 0.3, 0.46, 0.6, 0.72, 0.83].forEach((at, i) => {
    tone(at, 460 - i * 55, 130, 0.07, 0.3, "triangle");
    burst(at, 1400, 600, 0.03, 0.18, 2);
  });
  tone(0.95, 130, 70, 0.22, 0.45);
  vibrate([12, 80, 12, 70, 12, 60, 40]);
}

/** A short horn call. */
export function playVictory() {
  const calls: [number, number, number][] = [
    [0, 392, 0.16],
    [0.17, 392, 0.16],
    [0.34, 523, 0.26],
    [0.62, 659, 0.26],
    [0.9, 784, 0.9],
  ];
  for (const [at, f, length] of calls) {
    tone(at, f, f, length, 0.2, "triangle");
    tone(at, f * 1.004, f * 1.004, length, 0.05, "sawtooth");
    tone(at, f / 2, f / 2, length, 0.12, "triangle");
  }
  vibrate([60, 60, 60, 60, 220]);
}

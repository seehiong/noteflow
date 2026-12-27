//src/utils/instruments/parts.ts
// Building blocks that the instruments share.

import type { Note } from './types';

/** Random numbers that are the same every time, so that a score always makes the same sound. */
export function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NOISE_SECONDS = 3;
const hiss = new WeakMap<BaseAudioContext, AudioBuffer>();
const drift = new WeakMap<BaseAudioContext, AudioBuffer>();

function cached(cache: WeakMap<BaseAudioContext, AudioBuffer>, context: BaseAudioContext, fill: (data: Float32Array) => void) {
  let buffer = cache.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate * NOISE_SECONDS, context.sampleRate);
    fill(buffer.getChannelData(0));
    cache.set(context, buffer);
  }
  return buffer;
}

function loop({ context, start }: Note, buffer: AudioBuffer): AudioBufferSourceNode {
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.start(start, Math.random() * NOISE_SECONDS);  // Another place each time, so notes do not repeat.
  return source;
}

/** White noise: breath, bow and drums start from this. */
export function noise(note: Note): AudioBufferSourceNode {
  return loop(note, cached(hiss, note.context, (data) => {
    const random = seeded(1);
    for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
  }));
}

/** A slow, uneven wander between about -1 and 1, some 6 turns a second: a player is never perfectly steady. */
export function wander(note: Note): AudioBufferSourceNode {
  return loop(note, cached(drift, note.context, (data) => {
    const random = seeded(2);
    const turns = NOISE_SECONDS * 6;
    const points = Array.from({ length: turns }, () => random() * 2 - 1);
    for (let i = 0; i < data.length; i++) {
      const at = (i / data.length) * turns;
      const ease = (1 - Math.cos((at % 1) * Math.PI)) / 2;
      data[i] = points[Math.floor(at)] * (1 - ease) + points[(Math.floor(at) + 1) % turns] * ease;
    }
  }));
}

/** A steady tone. `harmonics` gives the strength of each multiple of its pitch, from the first. */
export function tone(note: Note, frequency: number, shape: OscillatorType | number[]): OscillatorNode {
  const { context, start } = note;
  const oscillator = context.createOscillator();
  if (Array.isArray(shape)) {
    const strengths = new Float32Array([0, ...shape]);
    oscillator.setPeriodicWave(context.createPeriodicWave(new Float32Array(strengths.length), strengths));
  } else {
    oscillator.type = shape;
  }
  oscillator.frequency.value = frequency;
  oscillator.start(start);
  return oscillator;
}

export function gain(context: BaseAudioContext, value: number): GainNode {
  const node = context.createGain();
  node.gain.value = value;
  return node;
}

export function filter(context: BaseAudioContext, type: BiquadFilterType, frequency: number, q = 0.7, boost = 0): BiquadFilterNode {
  const node = context.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  node.gain.value = boost;
  return node;
}

/** Connects nodes one after another, and returns the last. */
export function chain(...nodes: AudioNode[]): AudioNode {
  return nodes.reduce((from, to) => { from.connect(to); return to; });
}

/** Lets a slow wave move a setting, such as a pitch, by up to `amount` either way. */
export function steer(source: AudioNode, setting: AudioParam, amount: number): void {
  source.connect(gain(source.context, amount)).connect(setting);
}

/** A short burst that dies away by itself: a hammer, a puff of air, a drum. Goes past the note's envelope. */
export function burst(note: Note, source: AudioScheduledSourceNode, level: number, seconds: number, ...rest: AudioNode[]): void {
  const fade = note.context.createGain();
  fade.gain.setValueAtTime(Math.max(0.0002, level), note.start);
  fade.gain.exponentialRampToValueAtTime(0.0001, note.start + seconds);
  chain(source, fade, ...rest);
  source.stop(note.start + seconds);
}

/** Vibrato that starts after the note has settled, as players do. Returns the wave to stop and its depth, from 0 to 1. */
export function vibrato(note: Note, rate: number, wait: number, rise: number): { source: OscillatorNode; depth: GainNode } {
  const { context, start } = note;
  const source = tone(note, rate * (0.94 + Math.random() * 0.12), 'sine');
  const depth = context.createGain();
  depth.gain.setValueAtTime(0, start);
  depth.gain.setValueAtTime(0, start + wait);
  depth.gain.linearRampToValueAtTime(1, start + wait + rise);
  source.connect(depth);
  return { source, depth };
}

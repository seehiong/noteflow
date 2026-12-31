//src/utils/instruments/recorded.ts
// The other sound engine: SpessaSynth playing recordings of real instruments, from public/soundfont/noteflow.sf3.
// SpessaSynth makes each note once, dry, and it is then played like any other instrument here, so the sliders, the
// room, stereo and export work the same with both. To add an instrument, see tools_internal/make-soundfont.mjs.

import type { SpessaSynthProcessor } from 'spessasynth_core';
import { cello } from './cello';
import { flute } from './flute';
import { organ } from './organ';
import { piano } from './piano';
import type { Adsr, Instrument, Note } from './types';
import { violin } from './violin';

const RATE = 44100;
const BLOCK = 128;  // SpessaSynth works in blocks of this many samples.
const VELOCITY_BUCKETS = [48, 76, 100, 122] as const;  // Real SoundFont velocity layers: warm/soft to bright/loud.
const HELD_SECONDS = 15;  // For a key held down live: nobody knows yet when it will end.
const STEP_SECONDS = 4;  // Notes are made in these lengths, so that one is used for many.
const CACHE_LIMIT = 96 * 1024 * 1024;
let cachedBytes = 0;
const referenceEnergy = new Map<string, number>();
const bytes = (buffer: AudioBuffer) => buffer.length * buffer.numberOfChannels * Float32Array.BYTES_PER_ELEMENT;
const DRUM_CHANNEL = 9;

export function bucketVelocity(velocity: number): number {
  const midi = Math.max(1, Math.min(127, Math.round(velocity * 127)));
  let best: number = VELOCITY_BUCKETS[0];
  let bestDist = Math.abs(midi - best);
  for (let i = 1; i < VELOCITY_BUCKETS.length; i++) {
    const d = Math.abs(midi - VELOCITY_BUCKETS[i]);
    if (d < bestDist) {
      best = VELOCITY_BUCKETS[i];
      bestDist = d;
    }
  }
  return best;
}

let synth: SpessaSynthProcessor | undefined;
let loading: Promise<void> | undefined;
const notes = new Map<string, AudioBuffer>();

/** Fetches the engine and its recordings, about 17 MB, the first time it is asked for. */
export function loadRecorded(): Promise<void> {
  loading ??= (async () => {
    const [{ SoundBankLoader, SpessaSynthProcessor }, response] = await Promise.all([
      import('spessasynth_core'),
      fetch(`${import.meta.env.BASE_URL}soundfont/noteflow.sf3`),
    ]);
    if (!response.ok) throw new Error(`The recorded instruments could not be downloaded (${response.status}).`);
    const bank = SoundBankLoader.fromArrayBuffer(await response.arrayBuffer());
    const made = new SpessaSynthProcessor(RATE, { effectsEnabled: false, eventsEnabled: false });
    await made.ready;
    made.soundBankManager.addSoundBank(bank, 'noteflow');
    synth = made;
  })().catch((error) => {
    loading = undefined;  // So that it can be tried again.
    throw error;
  });
  return loading;
}

export const recordedReady = () => synth !== undefined;

function energy(left: Float32Array, right: Float32Array, frames: number) {
  let sum = 0;
  for (let i = 0; i < frames; i++) sum += left[i] ** 2 + right[i] ** 2;
  return sum;
}

function renderLayer(channel: number, program: number, key: number, vel: number, frames: number) {
  if (!synth) throw new Error('The recorded instruments are not loaded.');
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  synth.stopAll(true);
  if (channel !== DRUM_CHANNEL) synth.programChange(channel, program);
  synth.noteOn(channel, key, vel);
  for (let at = 0; at < frames; at += BLOCK) synth.process(left, right, at, BLOCK);
  synth.stopAll(true);

  return [left, right] as const;
}

/** One key of one instrument at a velocity layer, at least this long. */
function take(channel: number, program: number, key: number, seconds: number, vel: number): AudioBuffer {
  if (!synth) throw new Error('The recorded instruments are not loaded.');
  const name = `${channel}:${program}:${key}:${vel}`;
  const found = notes.get(name);
  if (found && found.duration >= seconds) {
    notes.delete(name);  // Put back last, so the note unused for longest is the first to go.
    notes.set(name, found);
    return found;
  }

  const frames = Math.ceil((Math.ceil(seconds / STEP_SECONDS) * STEP_SECONDS * RATE) / BLOCK) * BLOCK;
  const [left, right] = renderLayer(channel, program, key, vel, frames);
  // Match the first half-second to the original velocity-80 calibration.
  // The envelope then controls loudness once, while layers retain their timbre.
  const id = [channel, program, key].join(':');
  const windowFrames = 173 * BLOCK;
  let reference = referenceEnergy.get(id);
  if (reference === undefined) {
    reference = energy(...renderLayer(channel, program, key, 80, windowFrames), windowFrames);
    referenceEnergy.set(id, reference);
  }
  const actual = energy(left, right, windowFrames);
  if (actual && reference) {
    const scale = Math.sqrt(reference / actual);
    for (let i = 0; i < frames; i++) {
      left[i] *= scale;
      right[i] *= scale;
    }
  }

  const wide = left.some((one, at) => one !== right[at]);  // Only the piano is recorded in stereo.
  const buffer = new AudioBuffer({ length: frames, numberOfChannels: wide ? 2 : 1, sampleRate: RATE });
  buffer.copyToChannel(left, 0);
  if (wide) buffer.copyToChannel(right, 1);
  if (bytes(buffer) > CACHE_LIMIT) return buffer;
  if (found) {
    cachedBytes -= bytes(found);
    notes.delete(name);
  }
  cachedBytes += bytes(buffer);
  while (cachedBytes > CACHE_LIMIT) {
    const [oldest, entry] = notes.entries().next().value!;
    cachedBytes -= bytes(entry);
    notes.delete(oldest);
  }
  notes.set(name, buffer);
  return buffer;
}

const keyFor = (frequency: number) => Math.min(127, Math.max(0, Math.round(69 + 12 * Math.log2(frequency / 440))));

/** The recorded twin of an instrument: the same name and place, with another sound. */
function recording(twin: Instrument, program: number, level: number, release: number): Instrument {
  // The recordings rise and fade by themselves, so the envelope only ends the note.
  const adsr: Adsr = { attack: 0.002, decay: 0.1, sustain: 1, release };
  return {
    ...twin,
    adsr,
    level,
    prepare: (_context, frequency, layer) => { take(0, program, keyFor(frequency), STEP_SECONDS, layer); },
    play({ context, frequency, velocity, start, seconds }, envelope, out) {
      const vel = bucketVelocity(velocity);
      const source = context.createBufferSource();
      source.buffer = take(0, program, keyFor(frequency), seconds === undefined ? HELD_SECONDS : seconds + adsr.release, vel);
      source.connect(envelope);
      envelope.connect(out);
      source.start(start);
      return [source];
    },
  };
}

// The programs are General MIDI numbers, counted from 0. Each level is measured to be as loud as its twin.
export const recorded: Instrument[] = [
  recording(piano, 0, 34, 0.4),
  recording(organ, 19, 41, 0.25),
  recording(flute, 73, 32, 0.18),
  recording(cello, 42, 31, 0.3),
  recording(violin, 40, 39, 0.25),
];

const DRUM_LEVELS: Record<36 | 38 | 42, number> = { 36: 64, 38: 88, 42: 36 };
export function recordedDrum(key: 36 | 38 | 42): (note: Note, out: AudioNode) => void {
  return ({ context, start, velocity, volume }, out) => {
    const vel = bucketVelocity(velocity);
    const source = context.createBufferSource();
    source.buffer = take(DRUM_CHANNEL, 0, key, 1, vel);
    const gain = context.createGain();
    gain.gain.value = volume * DRUM_LEVELS[key];
    source.connect(gain).connect(out);
    source.start(start);
  };
}

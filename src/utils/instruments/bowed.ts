//src/utils/instruments/bowed.ts
// What the violin and the cello share: a string pulled along by a bow, heard through a wooden body.
// The bow gives a sharp-edged wave, and each harmonic is louder or softer where the body rings. Vibrato moves the
// harmonics across those places, which is much of what makes a bowed string sound alive.

import { burst, chain, filter, gain, noise, steer, tone, vibrato, wander } from './parts';
import type { Note } from './types';

export interface Body {
  /** Where the wood rings: pitch, sharpness, and boost in dB. */
  rings: [number, number, number][];
  /** Nothing much sounds below this, or above it. */
  lowest: number;
  highest: number;
  /** Vibrato: turns a second, and how far it bends the pitch, in cents. */
  vibrato: [number, number];
  /** Pitch of the rosin's hiss. */
  hiss: number;
}

export function bow(note: Note, body: Body, envelope: GainNode, out: AudioNode): AudioScheduledSourceNode[] {
  const { context, frequency, velocity, volume, start } = note;
  const string = tone(note, frequency, 'sawtooth');
  // The bow catches the string slightly flat, then holds it.
  string.detune.setValueAtTime(-14 - Math.random() * 10, start);
  string.detune.setTargetAtTime(0, start, 0.03);

  const [turns, bend] = body.vibrato;
  const { source, depth } = vibrato(note, turns, 0.22, 0.5);
  steer(depth, string.detune, bend);
  const unsteady = wander(note);
  steer(unsteady, string.detune, 4);

  // Harmonics grow as the bow takes hold, and a stronger stroke is brighter.
  const grip = filter(context, 'lowpass', frequency * 2, 0.5);
  grip.frequency.setValueAtTime(Math.max(frequency * 1.5, body.lowest * 3), start);
  grip.frequency.setTargetAtTime(body.highest * (0.55 + 0.65 * velocity), start, 0.07);
  chain(string, grip, envelope);

  // Hair and rosin: a hiss that lasts as long as the stroke, and a scrape as it starts.
  const rosin = noise(note);
  chain(rosin, filter(context, 'bandpass', body.hiss, 0.8), gain(context, 0.03), envelope);
  burst(note, noise(note), volume * 0.22, 0.09, filter(context, 'bandpass', body.hiss * 0.8, 1), out);

  const pressure = gain(context, 1);  // The bow arm is not perfectly even either.
  steer(unsteady, pressure.gain, 0.07);
  chain(envelope, pressure, filter(context, 'highpass', body.lowest),
    ...body.rings.map(([pitch, sharpness, boost]) => filter(context, 'peaking', pitch, sharpness, boost)),
    filter(context, 'lowpass', body.highest * 1.6, 0.6), out);
  return [string, source, unsteady, rosin];
}

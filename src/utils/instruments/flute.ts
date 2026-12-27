//src/utils/instruments/flute.ts
// A nearly pure tone with air in it. Low notes are richer than high ones, and the air settles after the note starts.

import { burst, chain, filter, gain, noise, steer, tone, vibrato, wander } from './parts';
import type { Instrument } from './types';

/** The strength of each harmonic: between a rich low register and a nearly pure high one. */
function harmonics(frequency: number): number[] {
  const low = [1, 0.75, 0.42, 0.2, 0.1, 0.05, 0.025];
  const high = [1, 0.16, 0.05, 0.015, 0.006, 0.002, 0.001];
  const at = Math.min(1, Math.max(0, Math.log2(frequency / 262) / 2));
  return low.map((one, index) => one * (1 - at) + high[index] * at);
}

export const flute: Instrument = {
  id: 'flute',
  label: 'Woodwind Flute',
  kind: 'instrument',
  adsr: { attack: 0.06, decay: 0.15, sustain: 0.85, release: 0.16 },
  level: 1.6,
  pan: 0.2,
  play(note, envelope, out) {
    const { context, frequency, velocity, volume, start } = note;
    const pipe = tone(note, frequency, harmonics(frequency));
    // The pitch slides up as the air finds the edge, a little differently each time.
    pipe.detune.setValueAtTime(-18 - Math.random() * 12, start);
    pipe.detune.setTargetAtTime(0, start, 0.025);
    // The tone opens up as the note grows.
    const open = filter(context, 'lowpass', frequency * 2, 0.5);
    const bright = Math.min(12000, frequency * (3 + 5 * velocity));
    open.frequency.setValueAtTime(frequency * 1.5, start);
    open.frequency.setTargetAtTime(bright, start, 0.05);
    chain(pipe, open, envelope);

    // Breath: air around the note's own harmonics, and a wider hiss above.
    const air = noise(note);
    chain(air, filter(context, 'bandpass', frequency * 2, 3), gain(context, 0.1), envelope);
    chain(air, filter(context, 'bandpass', 4500, 0.7), gain(context, 0.012), envelope);
    burst(note, noise(note), volume * 0.3, 0.08, filter(context, 'bandpass', Math.min(9000, frequency * 3), 1.5), out);

    // Flute vibrato is mostly in loudness and colour, and only slightly in pitch.
    const swell = gain(context, 1);
    const { source, depth } = vibrato(note, 5.1, 0.3, 0.7);
    steer(depth, swell.gain, 0.1);
    steer(depth, open.frequency, bright * 0.18);
    steer(depth, pipe.detune, 5);
    const unsteady = wander(note);
    steer(unsteady, pipe.detune, 3);
    steer(unsteady, swell.gain, 0.05);
    chain(envelope, swell, out);
    return [pipe, air, source, unsteady];
  },
};

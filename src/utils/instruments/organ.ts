//src/utils/instruments/organ.ts
// Five rows of pipes that sound together, each an octave or a fifth from the next.

import { burst, chain, filter, gain, noise, tone } from './parts';
import type { Instrument } from './types';

// Each row: its pitch against the key, how strong it is, and how late its pipes speak. Large pipes are slower.
const ROWS = [
  { ratio: 0.5, level: 0.4, late: 0.05, harmonics: [1, 0.12, 0.05] },
  { ratio: 1, level: 1, late: 0.02, harmonics: [1, 0.42, 0.2, 0.1, 0.05, 0.025] },
  { ratio: 2, level: 0.36, late: 0.012, harmonics: [1, 0.3, 0.12, 0.05] },
  { ratio: 3, level: 0.2, late: 0.008, harmonics: [1, 0.15] },
  { ratio: 4, level: 0.15, late: 0.005, harmonics: [1, 0.15] },
];

export const organ: Instrument = {
  id: 'organ',
  label: 'Pipe Organ',
  kind: 'instrument',
  adsr: { attack: 0.025, decay: 0.06, sustain: 0.95, release: 0.16 },
  level: 1,
  pan: 0,
  play(note, envelope, out) {
    const { context, frequency, volume, start } = note;
    const pipes = ROWS.filter((row) => frequency * row.ratio < 9000).map((row) => {
      // No two pipes are perfectly in tune with each other.
      const pipe = tone(note, frequency * row.ratio * (1 + (Math.random() - 0.5) * 0.0016), row.harmonics);
      const speak = context.createGain();
      speak.gain.setValueAtTime(0, start);
      speak.gain.setTargetAtTime(row.level, start, row.late);
      chain(pipe, speak, envelope);
      return pipe;
    });
    // Wind: a puff as the pipe starts, and a faint steady rush under the tone.
    burst(note, noise(note), volume * 0.35, 0.07, filter(context, 'bandpass', Math.min(9000, frequency * 3), 2), out);
    const wind = noise(note);
    chain(wind, filter(context, 'bandpass', Math.min(9000, frequency * 2), 0.8), gain(context, 0.012), envelope);
    envelope.connect(out);
    return [...pipes, wind];
  },
};

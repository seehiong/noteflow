//src/utils/instruments/waves.ts
// The plain synthesizer waves, for chiptune and electronic parts. Kept simple on purpose.

import { chain, gain, tone } from './parts';
import type { Instrument } from './types';

function wave(id: OscillatorType, label: string, level: number, sustain: number): Instrument {
  return {
    id,
    label,
    kind: 'synth',
    adsr: { attack: 0.01, decay: 0.15, sustain, release: 0.25 },
    level,
    pan: 0,
    play(note, envelope, out) {
      const waves = [tone(note, note.frequency, id)];
      waves[0].connect(envelope);
      if (id === 'sine') {
        // A little of the octave above, so that low notes are heard on small speakers.
        waves.push(tone(note, note.frequency * 2, 'sine'));
        chain(waves[1], gain(note.context, 0.2), envelope);
      }
      envelope.connect(out);
      return waves;
    },
  };
}

// Sine and triangle have few high tones, so they need more level to sound as loud.
export const sine = wave('sine', 'Sine Wave (Pure)', 2.1, 0.8);
export const triangle = wave('triangle', 'Triangle Wave (Mellow)', 1.8, 0.8);
export const square = wave('square', 'Square Wave (Chiptune)', 1, 0.6);
export const sawtooth = wave('sawtooth', 'Sawtooth Wave (Lead)', 1, 0.6);

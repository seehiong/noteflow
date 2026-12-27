//src/utils/instruments/cello.ts

import { bow } from './bowed';
import type { Instrument } from './types';

export const cello: Instrument = {
  id: 'cello',
  label: 'Bowed Cello',
  kind: 'instrument',
  adsr: { attack: 0.12, decay: 0.25, sustain: 0.85, release: 0.3 },
  level: 1.4,
  pan: 0.3,
  play: (note, envelope, out) => bow(note, {
    rings: [[105, 4, 5], [190, 5, 5], [230, 5, 3], [520, 2, 3], [800, 1.5, -4], [1500, 1.4, 4]],
    lowest: 58,
    highest: 2700,
    vibrato: [5.1, 14],
    hiss: 2200,
  }, envelope, out),
};

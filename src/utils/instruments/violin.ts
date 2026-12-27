//src/utils/instruments/violin.ts

import { bow } from './bowed';
import type { Instrument } from './types';

export const violin: Instrument = {
  id: 'violin',
  label: 'Bowed Violin',
  kind: 'instrument',
  adsr: { attack: 0.09, decay: 0.2, sustain: 0.85, release: 0.22 },
  level: 1.1,
  pan: -0.3,
  play: (note, envelope, out) => bow(note, {
    // The air inside, the main plates, a dip where violins sound hollow, and the bridge, which carries to the back row.
    rings: [[275, 5, 6], [460, 6, 6], [550, 6, 5], [1300, 1.5, -5], [2500, 1.4, 6]],
    lowest: 185,
    highest: 4600,
    vibrato: [5.7, 17],
    hiss: 3600,
  }, envelope, out),
};

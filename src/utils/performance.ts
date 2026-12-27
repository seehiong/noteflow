//src/utils/performance.ts
// How a score is played. A player leans on the beat, and is never exactly even or exactly on time; the same force
// at the same instant on every note is what sounds like a machine. It is worked out from the note's place in the
// score, so a song is played the same way every time, live or exported.

import { seeded } from './instruments/parts';

export interface Touch { velocity: number; delay: number }

export function touch(trackId: string, noteIndex: number, beat: number, drums: boolean): Touch {
  const random = seeded((Number(trackId.replace(/\D/g, '')) || 0) * 7919 + noteIndex);
  random();
  const off = Math.abs(beat - Math.round(beat));
  const lean = off < 0.01 ? 0.03 : Math.abs(off - 0.5) < 0.01 ? -0.03 : -0.05;
  return {
    velocity: 0.7 + lean + (random() - 0.5) * (drums ? 0.06 : 0.1),
    delay: random() * (drums ? 0.004 : 0.012),  // Seconds.
  };
}

/** Where a track sits from left to right. A song with one track stays in the middle. */
export function place(pan: number, tracks: number): number {
  return tracks > 1 ? pan : 0;
}

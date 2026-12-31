//src/utils/performance.ts
// How a score is played. A player leans on the beat, and is never exactly even or exactly on time; the same force
// at the same instant on every note is what sounds like a machine. It is worked out from the note's place in the
// score, so a song is played the same way every time, live or exported.

import { seeded } from './instruments/parts';

export interface Touch { velocity: number; delay: number; lengthScale: number }

export function touch(
  trackId: string,
  noteIndex: number,
  beat: number,
  drums: boolean,
  noteName = '',
  explicitVelocity?: number,
): Touch {
  const random = seeded((Number(trackId.replace(/\D/g, '')) || 0) * 7919 + noteIndex);
  random();
  const r1 = random();
  const r2 = random();
  const r3 = random();

  const barBeat = ((beat % 4) + 4) % 4;
  const off = Math.abs(beat - Math.round(beat));
  const isDownbeat = barBeat < 0.01;
  const isOnBeat = off < 0.01;
  const isHalfBeat = Math.abs(off - 0.5) < 0.01;

  let velocity: number;
  if (explicitVelocity !== undefined) {
    velocity = explicitVelocity / 127;
  } else if (drums) {
    const upper = noteName.toUpperCase();
    if (upper === 'KICK' || upper === 'BD') {
      velocity = (isDownbeat ? 0.92 : 0.86) + (r1 - 0.5) * 0.06;
    } else if (upper === 'SNARE' || upper === 'SD') {
      velocity = (isOnBeat ? 0.86 : 0.78) + (r1 - 0.5) * 0.08;
    } else {
      // Accent on-beat hi-hats so they groove instead of sounding like a machine gun.
      const accent = isOnBeat ? 0.68 : 0.46;
      velocity = accent + (r1 - 0.5) * 0.1;
    }
  } else {
    const lean = isDownbeat ? 0.1 : isOnBeat ? 0.03 : isHalfBeat ? -0.08 : -0.14;
    velocity = 0.72 + lean + (r1 - 0.5) * 0.14;
  }

  const delaySpread = drums ? 0.005 : (isOnBeat ? 0.01 : 0.016);
  const lengthScale = drums ? 1.0 : 0.9 + r3 * 0.12;

  return {
    velocity,
    delay: r2 * delaySpread,  // Seconds.
    lengthScale,
  };
}

/** Where a track sits from left to right. A song with one track stays in the middle. */
export function place(pan: number, tracks: number): number {
  return tracks > 1 ? pan : 0;
}

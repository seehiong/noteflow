//src/utils/room.ts
// The echo of a small hall: a few separate reflections from the walls, then a wash that loses its high tones first.

import { seeded } from './instruments/parts';

export const ROOM_SECONDS = 2;

export function room(context: BaseAudioContext): AudioBuffer {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(2, rate * ROOM_SECONDS, rate);
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side);
    const random = seeded(10 + side);  // Each ear hears its own, which is what makes it wide.
    const first = Math.round(rate * 0.018);
    let dull = 0;
    for (let i = first; i < data.length; i++) {
      const seconds = (i - first) / rate;
      // The walls soak up high tones, so the wash gets duller as it goes on.
      dull += (random() * 2 - 1 - dull) * (0.12 + 0.6 * Math.exp(-seconds * 3.5));
      data[i] = dull * Math.exp(-seconds * 4.2) * Math.min(1, seconds / 0.03 + 0.15) * Math.min(1, (data.length - i) / (rate * 0.2));
    }
    for (let echo = 0; echo < 7; echo++) {
      data[Math.round(rate * (0.011 + 0.0095 * echo + random() * 0.007))] += (random() < 0.5 ? -1 : 1) * 1.6 * Math.pow(0.76, echo);
    }
  }
  return buffer;
}

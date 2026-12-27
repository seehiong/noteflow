//src/utils/instruments/piano.ts
// Each key is worked out once, string by string, and then played back. A real string is stiff, so its high tones
// are a little sharp; they also die sooner than the low ones; and two strings a hair apart in pitch give a quick
// fade and then a long one. Plain oscillators do none of that, which is what makes a synth piano sound like one.

import { filter, seeded } from './parts';
import type { Instrument } from './types';

const KEYS_KEPT = 40;  // Keys held in memory, about 1 MB each.
const keys = new Map<string, AudioBuffer>();

function strike(context: BaseAudioContext, frequency: number): AudioBuffer {
  const name = `${context.sampleRate}:${frequency.toFixed(2)}`;
  const found = keys.get(name);
  if (found) {
    keys.delete(name);  // Put back last, so the key unused for longest is the first to go.
    keys.set(name, found);
    return found;
  }

  const rate = context.sampleRate;
  const random = seeded(Math.round(frequency * 100));
  const ring = Math.min(14, Math.max(1, 9 * Math.pow(261.6 / frequency, 0.55)));  // Seconds to die away completely.
  const frames = Math.round(rate * Math.min(5, ring * 0.8));
  const buffer = context.createBuffer(2, frames, rate);
  const sides = [buffer.getChannelData(0), buffer.getChannelData(1)];
  const stiffness = Math.max(7e-5, 2.5e-4 * Math.pow(frequency / 261.6, 1.7));

  for (let n = 1; n <= 48; n++) {
    const pitch = n * frequency * Math.sqrt(1 + stiffness * n * n);
    if (pitch > Math.min(10000, rate * 0.45)) break;
    // The hammer hits an eighth of the way along, so the tones with a still point there are weak.
    const strength = (Math.abs(Math.sin((Math.PI * n) / 8.2)) + 0.04) * Math.pow(n, -0.75) * Math.exp(-pitch / 2300) / (1 + Math.pow(60 / pitch, 2));
    const fade = 6.9 / ring + 0.4 * Math.pow(pitch / 1000, 2);
    const sign = random() < 0.5 ? -1 : 1;
    for (const string of [{ share: 0.72, fade: fade * 2.2, cents: 0 }, { share: 0.28, fade, cents: 0.5 + random() * 0.9 }]) {
      const turn = (2 * Math.PI * pitch * Math.pow(2, string.cents / 1200)) / rate;
      const shrink = Math.exp(-string.fade / rate);
      const next = 2 * shrink * Math.cos(turn);
      const back = shrink * shrink;
      const length = Math.min(frames, Math.ceil((rate * 9.2) / string.fade));  // Until it is 80 dB down.
      const spread = (random() - 0.5) * 0.5;
      const left = sign * strength * string.share * (1 - spread);
      const right = sign * strength * string.share * (1 + spread);
      let before = 0;
      let now = shrink * Math.sin(turn);
      for (let i = 1; i < length; i++) {
        sides[0][i] += left * now;
        sides[1][i] += right * now;
        const after = next * now - back * before;
        before = now;
        now = after;
      }
    }
  }

  // Bring every key to the same strength, then add the knock of the hammer and the wood behind it.
  let sum = 0;
  const heard = Math.min(frames, Math.round(rate * 0.5));
  for (let i = 0; i < heard; i++) sum += sides[0][i] ** 2 + sides[1][i] ** 2;
  const even = 0.2 / Math.sqrt(sum / heard / 2 || 1);
  const fadeOut = Math.round(rate * 0.1);
  let wood = 0;
  let felt = 0;
  for (let i = 0; i < frames; i++) {
    const hit = random() * 2 - 1;
    wood += (hit - wood) * 0.035;
    felt += (hit - felt) * 0.25;
    const seconds = i / rate;
    const knock = (wood * 0.55 * Math.exp(-seconds * 38) + felt * 0.05 * Math.exp(-seconds * 160)) * Math.min(1, seconds * 700);
    const end = Math.min(1, (frames - i) / fadeOut);
    for (const side of sides) side[i] = (side[i] * even + knock) * end;
  }

  if (keys.size >= KEYS_KEPT) keys.delete(keys.keys().next().value as string);
  keys.set(name, buffer);
  return buffer;
}

export const piano: Instrument = {
  id: 'piano',
  label: 'Classic Piano',
  kind: 'instrument',
  // The strings fade by themselves, so the envelope only lifts the hammer and drops the damper.
  adsr: { attack: 0.001, decay: 0.1, sustain: 1, release: 0.45 },
  level: 2.6,
  pan: -0.1,
  prepare(context, frequency) { strike(context, frequency); },
  play({ context, frequency, velocity, start }, envelope, out) {
    const strings = context.createBufferSource();
    strings.buffer = strike(context, frequency);
    // A harder hit is brighter, not only louder.
    strings.connect(filter(context, 'lowpass', 900 + 10000 * Math.pow(velocity, 1.6), 0.5)).connect(envelope);
    envelope.connect(out);
    strings.start(start);
    return [strings];
  },
};

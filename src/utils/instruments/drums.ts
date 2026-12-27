//src/utils/instruments/drums.ts
// A drum kit. Drums die away by themselves, so they do not use the note's envelope.

import { burst, chain, filter, gain, noise, tone } from './parts';
import type { Instrument, Note } from './types';

function kick(note: Note, out: AudioNode): void {
  const { context, start, volume } = note;
  // The skin is tight when struck and slackens at once, so the pitch drops.
  const skin = tone(note, 160, 'sine');
  skin.frequency.setValueAtTime(160, start);
  skin.frequency.setTargetAtTime(52, start, 0.028);
  burst(note, skin, volume * 8.5, 0.38, out);
  burst(note, noise(note), volume * 2, 0.02, filter(context, 'lowpass', 2800), out);  // The beater.
}

function snare(note: Note, out: AudioNode): void {
  const { context, start, volume } = note;
  for (const [pitch, level] of [[186, 4.2], [332, 2.2]]) {  // The skin rings at two pitches.
    const skin = tone(note, pitch, 'sine');
    skin.frequency.setValueAtTime(pitch * 1.25, start);
    skin.frequency.setTargetAtTime(pitch, start, 0.012);
    burst(note, skin, volume * level, 0.14, out);
  }
  burst(note, noise(note), volume * 5, 0.2, filter(context, 'highpass', 1500), filter(context, 'peaking', 4200, 0.8, 5), out);  // The wires.
  burst(note, noise(note), volume * 4, 0.025, filter(context, 'bandpass', 2200, 0.6), out);  // The stick.
}

function hihat(note: Note, out: AudioNode): void {
  const { context, volume } = note;
  // Metal: six tones that have nothing to do with one another, with only their high edge let through.
  const metal = gain(context, 0.16);
  for (const pitch of [263, 400, 421, 474, 587, 845]) {
    const ring = tone(note, pitch * 1.4, 'square');
    ring.stop(note.start + 0.08);
    ring.connect(metal);
  }
  const hiss = noise(note);
  hiss.connect(metal);
  hiss.stop(note.start + 0.08);
  const fade = context.createGain();
  fade.gain.setValueAtTime(volume * 11, note.start);
  fade.gain.exponentialRampToValueAtTime(0.0001, note.start + 0.075);
  chain(metal, filter(context, 'highpass', 7500, 0.9), fade, out);
}

/** The drum a score means: BD, SD and HH, their full names, or the keys a drum pad uses. */
export function drumFor(name: string): (note: Note, out: AudioNode) => void {
  return { 36: kick, 38: snare, 42: hihat }[drumKey(name)];
}

/** The same drum's key in General MIDI. */
export function drumKey(name: string): 36 | 38 | 42 {
  const one = name.toUpperCase();
  if (/^(KICK|BD|C[23])/.test(one)) return 36;
  if (/^(SNARE|SD|D[23])/.test(one)) return 38;
  return 42;
}

export const drum: Instrument = {
  id: 'drum',
  label: 'Drum Kit (BD/SD/HH)',
  kind: 'synth',
  adsr: { attack: 0.01, decay: 0.1, sustain: 0.1, release: 0.1 },
  level: 1,
  pan: 0,
  play: () => [],  // The engine plays drums by name, with drumFor.
};

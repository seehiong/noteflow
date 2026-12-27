//src/utils/instruments/index.ts
// Every instrument NoteFlow has, in menu order. To add one, write its file and put it in this list.

import { cello } from './cello';
import { drum, drumFor as builtInDrum, drumKey } from './drums';
import { flute } from './flute';
import { organ } from './organ';
import { piano } from './piano';
import { recorded, recordedDrum, recordedReady } from './recorded';
import type { Instrument, Note } from './types';
import { violin } from './violin';
import { sawtooth, sine, square, triangle } from './waves';

export const instruments: Instrument[] = [piano, organ, flute, cello, violin, sine, triangle, square, sawtooth, drum];

export const acoustic = instruments.filter((one) => one.kind === 'instrument');
export const synths = instruments.filter((one) => one.kind === 'synth');

/** The sound engines: NoteFlow's own, which works everything out, and SpessaSynth, which plays recordings. */
export const engines = [
  { id: 'noteflow', label: 'NoteFlow (synthesized)' },
  { id: 'spessasynth', label: 'SpessaSynth (recorded)' },
] as const;
export type Engine = (typeof engines)[number]['id'];

const usesRecordings = (engine: Engine) => engine === 'spessasynth' && recordedReady();

/** An instrument as one engine plays it. The plain waves have no recording, so they are the same on both. */
export function instrument(id: string, engine: Engine = 'noteflow'): Instrument {
  const twin = usesRecordings(engine) ? recorded.find((one) => one.id === id) : undefined;
  return twin ?? instruments.find((one) => one.id === id) ?? piano;
}

export function drumFor(name: string, engine: Engine = 'noteflow'): (note: Note, out: AudioNode) => void {
  return usesRecordings(engine) ? recordedDrum(drumKey(name)) : builtInDrum(name);
}

export type { Adsr, Instrument, Note } from './types';
export { loadRecorded } from './recorded';

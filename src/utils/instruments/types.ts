//src/utils/instruments/types.ts

/** How a note rises, falls and fades. Times are in seconds; sustain is a share of the peak. */
export interface Adsr { attack: number; decay: number; sustain: number; release: number }

/** One note to play. */
export interface Note {
  context: BaseAudioContext;
  frequency: number;
  /** How hard it is played, from 0 to 1. */
  velocity: number;
  /** The peak of its envelope. Sounds that skip the envelope, such as a hammer knock, scale by this. */
  volume: number;
  /** When it starts, on the context's clock. */
  start: number;
  /** How long it lasts, if that is known. A key held down live has no length yet. */
  seconds?: number;
}

/**
 * An instrument. To add one, copy a file in this folder, change it, and add it to the list in index.ts:
 * the score, the menus and the AI assistant all read that list.
 */
export interface Instrument {
  /** Its name in a score, such as piano in instrument=piano. */
  id: string;
  /** Its name in the menus. */
  label: string;
  /** Written as instrument= or synth= in a score. */
  kind: 'instrument' | 'synth';
  adsr: Adsr;
  /** Evens out the instruments, so that the same volume sounds about as loud on each. */
  level: number;
  /** Where it sits when several tracks play, from -1 (left) to 1 (right). */
  pan: number;
  /** Does slow work for a note ahead of time, if the instrument has any. */
  prepare?(context: BaseAudioContext, frequency: number, layer: number): void;
  /**
   * Starts the sound of a note. Send it through `envelope`, which the engine opens and closes, and connect
   * `envelope`, or filters after it, to `out`. Returns what the engine must stop when the note ends.
   */
  play(note: Note, envelope: GainNode, out: AudioNode): AudioScheduledSourceNode[];
}

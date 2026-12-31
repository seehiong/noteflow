//src/utils/AudioEngine.ts

import { drumFor, instrument, type Adsr, type Engine } from './instruments';
import { bucketVelocity } from './instruments/recorded';
import { touch } from './performance';
import type { CompiledTrack } from '../components/NoteEditor';
import { room } from './room';

/** A note that is sounding. */
interface Voice { sources: AudioScheduledSourceNode[]; envelope: GainNode; release: number }

export class AudioEngine {
  public readonly audioContext: BaseAudioContext;
  private readonly playbackContext?: AudioContext;
  private voices = new Map<string, Voice>();
  private metronomeIntervalId: number | null = null;
  private metronomeGainNode: GainNode;
  private masterGainNode: GainNode;
  private compressorNode: DynamicsCompressorNode;
  private trackOutputs = new Map<string, { dry: GainNode; wet: GainNode; pans: StereoPannerNode[] }>();
  private reverbNode: ConvolverNode | null = null;
  private reverbHpNode: BiquadFilterNode | null = null;

  private setPlaybackAudioSession(): void {
    // iOS routes Web Audio through its ambient session by default, which can
    // silence it with the Ring/Silent switch enabled. The Audio Session API is
    // optional, so older browsers keep their normal behavior.
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) {
      nav.audioSession.type = 'playback';
    }
  }

  // Synthesizer ADSR & Type settings
  private synthType: string = 'piano';
  private soundEngine: Engine = 'noteflow';
  private adsr: Adsr = instrument('piano').adsr;
  private reverbLevel: number = 0.18;

  constructor(offlineContext?: OfflineAudioContext) {
    if (offlineContext) {
      this.audioContext = offlineContext;
    } else {
      this.setPlaybackAudioSession();
      const AudioContextClass = window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      this.playbackContext = new AudioContextClass();
      this.audioContext = this.playbackContext;
    }
    // Gentle master bus compressor to glue multi-track hits together without squashing dynamics.
    this.compressorNode = this.audioContext.createDynamicsCompressor();
    this.compressorNode.threshold.setValueAtTime(-14, this.audioContext.currentTime);
    this.compressorNode.knee.setValueAtTime(12, this.audioContext.currentTime);
    this.compressorNode.ratio.setValueAtTime(2.5, this.audioContext.currentTime);
    this.compressorNode.attack.setValueAtTime(0.01, this.audioContext.currentTime);
    this.compressorNode.release.setValueAtTime(0.18, this.audioContext.currentTime);
    this.compressorNode.connect(this.audioContext.destination);

    // Create master gain node for overall volume control
    this.masterGainNode = this.audioContext.createGain();
    this.masterGainNode.connect(this.compressorNode);

    // Create dedicated gain node for metronome volume control
    this.metronomeGainNode = this.audioContext.createGain();
    this.metronomeGainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
    this.metronomeGainNode.connect(this.masterGainNode);

    this.initializeReverb();
  }

  private initializeReverb(): void {
    this.reverbNode = this.audioContext.createConvolver();
    this.reverbNode.buffer = room(this.audioContext);
    // High-pass the reverb return so room ambience never muddies kick drums or bass.
    this.reverbHpNode = this.audioContext.createBiquadFilter();
    this.reverbHpNode.type = 'highpass';
    this.reverbHpNode.frequency.setValueAtTime(240, this.audioContext.currentTime);
    this.reverbHpNode.Q.setValueAtTime(0.7, this.audioContext.currentTime);
    this.reverbNode.connect(this.reverbHpNode);
    this.reverbHpNode.connect(this.masterGainNode);
  }

  private getFrequency(note: string): number {
    const noteFrequencies: { [key: string]: number } = {
      'C': 261.63,
      'C#': 277.18, 'Db': 277.18,
      'D': 293.66,
      'D#': 311.13, 'Eb': 311.13,
      'E': 329.63,
      'F': 349.23,
      'F#': 369.99, 'Gb': 369.99,
      'G': 392.00,
      'G#': 415.30, 'Ab': 415.30,
      'A': 440.00,
      'A#': 466.16, 'Bb': 466.16,
      'B': 493.88
    };

    const match = note.match(/([A-G][#b]?)(\d+)/);
    if (!match) return 440;

    const [, noteName, octaveStr] = match;
    const octave = parseInt(octaveStr);
    const baseFreq = noteFrequencies[noteName] || 440;

    // Adjust for octave (C4 is the base octave)
    const octaveMultiplier = Math.pow(2, octave - 4);

    return baseFreq * octaveMultiplier;
  }

  private playMetronomeClick(isDownbeat: boolean = false): void {
    if (this.playbackContext && this.playbackContext.state !== 'running') {
      void this.resumeContext();
    }

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    // Different frequencies for downbeat vs regular beat
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(
      isDownbeat ? 1200 : 800,
      this.audioContext.currentTime
    );

    // Quick attack and decay for a sharp click
    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(
      isDownbeat ? 0.3 : 0.2,
      this.audioContext.currentTime + 0.01
    );
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);

    oscillator.connect(gainNode);
    gainNode.connect(this.metronomeGainNode);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.1);
  }

  startMetronome(bpm: number, timeSignature: number = 4): void {
    this.stopMetronome();

    const interval = (60 / bpm) * 1000;
    let beatCount = 0;

    const scheduleNextBeat = () => {
      const isDownbeat = beatCount % timeSignature === 0;
      this.playMetronomeClick(isDownbeat);
      beatCount++;
      this.metronomeIntervalId = window.setTimeout(scheduleNextBeat, interval);
    };

    scheduleNextBeat();
  }

  stopMetronome(): void {
    if (this.metronomeIntervalId) {
      window.clearTimeout(this.metronomeIntervalId);
      this.metronomeIntervalId = null;
    }
  }

  /** Sets how loud a track is, and where it sits from left (-1) to right (1). */
  setTrackVolume(trackId: string, volume: number, pan = 0): void {
    const level = volume / 100;
    const existing = this.trackOutputs.get(trackId);
    if (existing) {
      const now = this.audioContext.currentTime;
      existing.dry.gain.setTargetAtTime(level, now, 0.01);
      existing.wet.gain.setTargetAtTime(level, now, 0.01);
      existing.pans.forEach(one => one.pan.setTargetAtTime(pan, now, 0.01));
      return;
    }

    const lane = (to: AudioNode | null) => {
      const gain = this.audioContext.createGain();
      gain.gain.value = level;
      const panner = this.audioContext.createStereoPanner();
      panner.pan.value = pan;
      gain.connect(panner);
      if (to) panner.connect(to);
      return { gain, panner };
    };
    const dry = lane(this.masterGainNode);
    const wet = lane(this.reverbNode);
    this.trackOutputs.set(trackId, { dry: dry.gain, wet: wet.gain, pans: [dry.panner, wet.panner] });
  }

  private reverbSendMultiplier(activeSynth: string, note: string): number {
    if (activeSynth === 'drum') {
      const upper = note.toUpperCase();
      if (upper === 'KICK' || upper === 'BD') return 0.05;
      return 0.35;
    }
    if (activeSynth === 'cello') return 0.55;
    return 1.0;
  }

  /** Where a note's sound goes: straight to its track, with a frequency-clean share of it into the room. */
  private noteOutput(trackId: string | undefined, useReverb: boolean, activeSynth: string, note: string): AudioNode {
    const track = trackId === undefined ? undefined : this.trackOutputs.get(trackId);
    const dryOutput = track?.dry ?? this.masterGainNode;
    if (!useReverb || !this.reverbNode || this.reverbLevel <= 0) return dryOutput;

    const wetLevel = this.reverbLevel * this.reverbSendMultiplier(activeSynth, note);
    if (wetLevel <= 0) return dryOutput;

    const out = this.audioContext.createGain();
    const dry = this.audioContext.createGain();
    const wet = this.audioContext.createGain();
    dry.gain.value = 1 - wetLevel * 0.5;
    wet.gain.value = wetLevel;
    out.connect(dry).connect(dryOutput);
    out.connect(wet).connect(track?.wet ?? this.reverbNode);
    return out;
  }

  playNote(
    note: string,
    velocity: number = 0.7,
    duration?: number,
    synthType?: string,
    useReverb: boolean = true,
    voiceKey?: string,
    startTime = this.audioContext.currentTime,
    trackId?: string
  ): void {
    if (this.playbackContext && this.playbackContext.state !== 'running') {
      void this.resumeContext();
    }

    const activeSynth = synthType || this.synthType;
    const player = instrument(activeSynth, this.soundEngine);
    const volume = Math.pow(velocity, 2) * 0.3 * player.level;
    const out = this.noteOutput(trackId, useReverb, activeSynth, note);
    const sound = { context: this.audioContext, frequency: this.getFrequency(note), velocity, volume, start: startTime,
      seconds: duration ? duration / 1000 : undefined };

    if (activeSynth === 'drum') {
      drumFor(note, this.soundEngine)(sound, out);
      return;
    }

    // A key for each voice, so that tracks do not cut off each other's notes.
    const activeKey = voiceKey || `${activeSynth}:${note}`;
    if (this.playbackContext) this.stopNote(activeKey);

    // The sliders shape the instrument picked in the settings. Others keep their own envelope.
    const adsr = activeSynth === this.synthType ? this.adsr : player.adsr;
    const envelope = this.audioContext.createGain();
    const sources = player.play(sound, envelope, out);
    const end = this.shape(envelope.gain, adsr, volume, startTime, duration);
    if (end !== undefined) sources.forEach(source => source.stop(end));
    if (this.playbackContext) this.voices.set(activeKey, { sources, envelope, release: Math.max(0.001, adsr.release) });
  }

  /** Gets a track's notes ready between other work, so that the first time each is played is not late. */
  prepare(track: CompiledTrack): void {
    const { prepare } = instrument(track.synthType, this.soundEngine);
    if (!prepare || !track.enabled) return;
    const seen = new Set<string>();
    for (const event of track.notes) {
      if (event.note === 'rest') continue;
      const { velocity } = touch(track.id, event.noteIndex, event.beatOffset, false, event.note, event.velocity);
      const layer = bucketVelocity(velocity);
      const key = event.note + ':' + layer;
      if (seen.has(key)) continue;
      seen.add(key);
      window.setTimeout(() => prepare(this.audioContext, this.getFrequency(event.note), layer));
    }
  }

  /** Raises and lowers a note's volume over its life. Returns when it falls silent, if it has a set length. */
  private shape(level: AudioParam, adsr: Adsr, volume: number, start: number, duration?: number): number | undefined {
    const attackEnd = start + Math.max(0.001, adsr.attack);
    const decay = Math.max(0.001, adsr.decay);
    const decayEnd = attackEnd + decay;
    const floor = Math.max(1e-8, Math.min(0.001, volume * 0.01));
    const sustain = Math.max(floor, volume * adsr.sustain);
    level.setValueAtTime(0, start);
    level.linearRampToValueAtTime(volume, attackEnd);
    if (!duration) {
      level.exponentialRampToValueAtTime(sustain, decayEnd);
      return undefined;
    }

    // A note ends 30 ms early, so that the same note twice is heard as two.
    const releaseStart = start + Math.max(0.02, duration / 1000 - 0.03);
    const end = releaseStart + Math.max(0.001, adsr.release);
    if (releaseStart >= decayEnd) {
      level.exponentialRampToValueAtTime(sustain, decayEnd);
      level.setValueAtTime(sustain, releaseStart);
    } else if (releaseStart > attackEnd) {
      // It ends while still falling: go on to where the fall would be by then, to avoid a click.
      level.exponentialRampToValueAtTime(Math.max(floor, volume * Math.pow(sustain / volume, (releaseStart - attackEnd) / decay)), releaseStart);
    }
    level.exponentialRampToValueAtTime(floor, end);
    return end;
  }

  stopNote(identifier: string): void {
    // If exact match (e.g. "piano:C4" or "C4") exists, stop it
    if (this.voices.has(identifier)) {
      this.stopVoice(identifier);
      return;
    }

    // Otherwise, identifier may be just a pitch name like "C4" released from a keyboard:
    // stop all matching voices that end with ":<pitch>" or equal "<pitch>"
    const keysToStop: string[] = [];
    this.voices.forEach((_, key) => {
      if (key === identifier || key.endsWith(`:${identifier}`)) {
        keysToStop.push(key);
      }
    });

    keysToStop.forEach(key => this.stopVoice(key));
  }

  private stopVoice(key: string): void {
    const voice = this.voices.get(key);
    if (!voice) return;
    this.voices.delete(key);

    const now = this.audioContext.currentTime;
    const { gain } = voice.envelope;
    const level = Math.max(0.001, gain.value);
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(level, now);
    gain.exponentialRampToValueAtTime(0.001, now + voice.release);
    voice.sources.forEach(source => source.stop(now + voice.release));
  }

  // Synthesizer Settings API
  setSynthType(type: string): void {
    this.synthType = type;
  }

  /** Picks who makes the sound. Load the recordings first, with loadRecorded. */
  setSoundEngine(engine: Engine): void {
    this.soundEngine = engine;
  }

  setAdsr(attack: number, decay: number, sustain: number, release: number): void {
    this.adsr = { attack, decay, sustain, release };
  }

  setReverbLevel(level: number): void {
    this.reverbLevel = level;
  }

  async resumeContext(): Promise<void> {
    // iOS Safari can move a context to "interrupted" when audio output is
    // paused by the OS. Resume every non-running state from the current gesture.
    if (this.playbackContext && this.playbackContext.state !== 'running') {
      try {
        this.setPlaybackAudioSession();
        await this.playbackContext.resume();
      } catch (error) {
        console.warn('Could not resume audio context:', error);
      }
    }
  }

  // Additional methods for piano app functionality
  setMasterVolume(volume: number): void {
    this.masterGainNode.gain.setValueAtTime(
      Math.max(0, Math.min(1, volume)),
      this.audioContext.currentTime
    );
  }

  playChord(notes: string[], velocity: number = 0.7, duration?: number): void {
    notes.forEach(note => {
      this.playNote(note, velocity * 0.8, duration); // Slightly reduce individual note volumes
    });
  }

  stopAllNotes(): void {
    this.voices.forEach((_, note) => {
      this.stopNote(note);
    });
  }

  // For recording/playback functionality
  async recordAudio(durationMs: number): Promise<AudioBuffer> {
    if (!this.playbackContext) throw new Error('Recording requires a live audio context.');
    const mediaStreamDestination = this.playbackContext.createMediaStreamDestination();
    this.masterGainNode.connect(mediaStreamDestination);

    const mediaRecorder = new MediaRecorder(mediaStreamDestination.stream);
    const chunks: Blob[] = [];

    return new Promise((resolve, reject) => {
      mediaRecorder.ondataavailable = (event) => chunks.push(event.data);
      mediaRecorder.onstop = async () => {
        try {
          const blob = new Blob(chunks, { type: 'audio/wav' });
          const arrayBuffer = await blob.arrayBuffer();
          const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
          resolve(audioBuffer);
        } catch (error) {
          reject(error);
        }
      };

      mediaRecorder.start();
      setTimeout(() => mediaRecorder.stop(), durationMs);
    });
  }

  dispose(): void {
    this.stopMetronome();
    this.stopAllNotes();

    if (this.playbackContext && this.playbackContext.state !== 'closed') {
      void this.playbackContext.close();
    }
  }
}

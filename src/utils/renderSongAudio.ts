import type { CompiledSong } from '../components/NoteEditor';
import { AudioEngine } from './AudioEngine';
import { instrument, loadRecorded, type Engine } from './instruments';
import { place, touch } from './performance';
import { ROOM_SECONDS } from './room';

export interface AudioExportOptions {
  format: 'wav' | 'ogg';
  loopReady: boolean;
}

interface RenderSettings {
  bpm: number;
  synthType: string;
  attack: number;
  decay: number;
  sustain: number;
  release: number;
  volume: number;
  reverbLevel: number;
  soundEngine?: Engine;
}

export async function renderSongAudio(
  song: CompiledSong,
  settings: RenderSettings,
  options: AudioExportOptions,
): Promise<Blob> {
  const { channels, sampleRate } = await renderSongPcm(song, settings, options.loopReady);
  return encodePcm(channels, sampleRate, options.format);
}

export function encodePcm(channels: Float32Array[], sampleRate: number, format: AudioExportOptions['format']): Promise<Blob> | Blob {
  return format === 'ogg' ? encodeOgg(channels, sampleRate) : encodeWav(channels, sampleRate);
}

export async function renderSongPcm(
  song: CompiledSong,
  settings: RenderSettings,
  loopReady: boolean,
): Promise<{ channels: Float32Array[]; sampleRate: number }> {
  const tracks = song.tracks.filter(track => track.enabled);
  if (!tracks.some(track => track.notes.some(event => event.note !== 'rest'))) {
    throw new Error('Add a note to an enabled track first.');
  }

  const soundEngine = settings.soundEngine ?? 'noteflow';
  if (soundEngine === 'spessasynth') await loadRecorded();

  const beatSeconds = 60 / settings.bpm;
  let endBeat = 0;
  for (const track of tracks) {
    for (const event of track.notes) {
      endBeat = Math.max(endBeat, event.beatOffset + event.duration);
    }
  }

  // Allow time for instrument release, short percussion bursts and the reverb impulse.
  const tail = Math.max(settings.release, 0.5) + (settings.reverbLevel > 0 ? ROOM_SECONDS : 0);
  const sampleRate = 44100;
  const loopFrames = Math.round(endBeat * beatSeconds * sampleRate);
  const frames = Math.ceil((endBeat * beatSeconds + tail) * sampleRate);
  if (!Number.isFinite(frames) || loopFrames < 1 || frames > sampleRate * 600) {
    throw new Error('Audio rendering requires a positive duration and supports up to 10 minutes, including the audio tail.');
  }

  const context = new OfflineAudioContext(2, frames, sampleRate);
  const engine = new AudioEngine(context);
  engine.setSoundEngine(soundEngine);
  engine.setSynthType(settings.synthType);
  engine.setAdsr(settings.attack, settings.decay, settings.sustain, settings.release);
  engine.setMasterVolume(settings.volume);
  engine.setReverbLevel(settings.reverbLevel);

  for (const track of tracks) {
    engine.setTrackVolume(track.id, track.volume, place(instrument(track.synthType).pan, tracks.length));
    for (const event of track.notes) {
      if (event.note === 'rest') continue;
      const { velocity, delay, lengthScale } = touch(
        track.id,
        event.noteIndex,
        event.beatOffset,
        track.synthType === 'drum',
        event.note,
        event.velocity,
      );
      engine.playNote(event.note, velocity, event.duration * beatSeconds * 1000 * lengthScale,
        track.synthType, true, undefined, event.beatOffset * beatSeconds + delay, track.id);
    }
  }

  const audio = await context.startRendering();
  const channels = Array.from({ length: audio.numberOfChannels }, (_, channel) => audio.getChannelData(channel));
  return { channels: loopReady ? foldLoopTail(channels, loopFrames) : channels, sampleRate };
}

function foldLoopTail(channels: Float32Array[], frames: number): Float32Array[] {
  let peak = 0;
  const loop = channels.map(channel => {
    const period = channel.subarray(0, frames);
    // Wrap the release and reverb into the following iteration, even for loops shorter than the tail.
    for (let frame = frames; frame < channel.length; frame++) {
      period[frame % frames] += channel[frame];
    }
    for (const sample of period) peak = Math.max(peak, Math.abs(sample));
    return period;
  });

  if (peak > 1) {
    for (const channel of loop) {
      for (let frame = 0; frame < frames; frame++) channel[frame] /= peak;
    }
  }

  return loop;
}

async function encodeOgg(channels: Float32Array[], sampleRate: number): Promise<Blob> {
  const { default: createEncoder } = await import('@audio/encode-ogg');
  const encoder = await createEncoder({ sampleRate, channels: channels.length, quality: 4 });
  try {
    const pages: BlobPart[] = [];
    const blockFrames = 4096;
    for (let start = 0; start < channels[0].length; start += blockFrames) {
      const output = encoder.encode(channels.map(channel => channel.subarray(start, start + blockFrames)));
      if (output.length) pages.push(Uint8Array.from(output));
    }
    const finalPages = encoder.flush();
    if (finalPages.length) pages.push(Uint8Array.from(finalPages));
    return new Blob(pages, { type: 'audio/ogg' });
  } finally {
    encoder.free();
  }
}

function encodeWav(channels: Float32Array[], sampleRate: number): Blob {
  const frames = channels[0].length;
  const blockAlign = channels.length * 2;
  const dataSize = frames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeTag = (offset: number, tag: string) => {
    for (let i = 0; i < tag.length; i++) view.setUint8(offset + i, tag.charCodeAt(i));
  };

  writeTag(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeTag(8, 'WAVE');
  writeTag(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels.length, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeTag(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let frame = 0; frame < frames; frame++) {
    for (const channel of channels) {
      const sample = Math.max(-1, Math.min(1, channel[frame]));
      view.setInt16(offset, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
      offset += 2;
    }
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

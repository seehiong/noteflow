//src/hooks/useSynth.ts

import { useState, useEffect, useRef, useCallback } from 'react';
import { AudioEngine } from '../utils/AudioEngine';
import { instrument, loadRecorded, type Engine } from '../utils/instruments';

const ENGINE_KEY = 'noteflow_sound_engine';

export const useSynth = (
  addConsoleLog: (type: 'system' | 'input-on' | 'input-off' | 'error', message: string) => void
) => {
  const audioEngineRef = useRef<AudioEngine | null>(null);

  const [synthType, setSynthType] = useState<string>('piano');
  const [attack, setAttack] = useState<number>(instrument('piano').adsr.attack);
  const [decay, setDecay] = useState<number>(instrument('piano').adsr.decay);
  const [sustain, setSustain] = useState<number>(instrument('piano').adsr.sustain);
  const [release, setRelease] = useState<number>(instrument('piano').adsr.release);
  const [reverbLevel, setReverbLevel] = useState<number>(0.18);
  const [volume, setVolume] = useState(0.7);
  const [soundEngine, setSoundEngine] = useState<Engine>('noteflow');
  const [isLoadingEngine, setIsLoadingEngine] = useState(false);
  const wantedEngineRef = useRef<Engine>('noteflow');

  // The recorded engine is downloaded first. Until then, and if that fails, the built-in one goes on playing.
  const chooseEngine = useCallback(async (engine: Engine) => {
    wantedEngineRef.current = engine;
    if (engine === 'spessasynth') {
      setIsLoadingEngine(true);
      addConsoleLog('system', 'Loading the recorded instruments (about 17 MB the first time)...');
      try {
        await loadRecorded();
      } catch (error) {
        if (wantedEngineRef.current !== engine) return;
        wantedEngineRef.current = 'noteflow';
        setIsLoadingEngine(false);
        addConsoleLog('error', `Still using the NoteFlow engine. ${error instanceof Error ? error.message : 'The recorded instruments did not load.'}`);
        return;
      }
      if (wantedEngineRef.current !== engine) return;  // Another was picked meanwhile.
    }
    setIsLoadingEngine(false);
    setSoundEngine(engine);
    localStorage.setItem(ENGINE_KEY, engine);
    addConsoleLog('system', engine === 'spessasynth' ? 'Playing recorded instruments with SpessaSynth.' : 'Playing NoteFlow\'s own instruments.');
  }, [addConsoleLog]);

  useEffect(() => {
    const saved = localStorage.getItem(ENGINE_KEY);
    if (saved === null || saved === 'spessasynth') void chooseEngine('spessasynth');
  }, [chooseEngine]);

  useEffect(() => {
    audioEngineRef.current = new AudioEngine();
    audioEngineRef.current.setMasterVolume(volume);
    return () => {
      audioEngineRef.current?.dispose();
    };
  }, []);

  // Update ADSR sliders to preset defaults when changing instrument types
  useEffect(() => {
    audioEngineRef.current?.setSoundEngine(soundEngine);
    const preset = instrument(synthType, soundEngine).adsr;
    setAttack(preset.attack);
    setDecay(preset.decay);
    setSustain(preset.sustain);
    setRelease(preset.release);
  }, [synthType, soundEngine]);

  useEffect(() => {
    if (audioEngineRef.current) {
      audioEngineRef.current.setSynthType(synthType);
      audioEngineRef.current.setAdsr(attack, decay, sustain, release);
      audioEngineRef.current.setReverbLevel(reverbLevel);
    }
  }, [synthType, attack, decay, sustain, release, reverbLevel]);

  useEffect(() => {
    if (audioEngineRef.current) {
      audioEngineRef.current.setMasterVolume(volume);
    }
  }, [volume]);

  const handleResetSynth = useCallback(() => {
    setSynthType('piano');
    setAttack(instrument('piano', soundEngine).adsr.attack);
    setDecay(instrument('piano', soundEngine).adsr.decay);
    setSustain(instrument('piano', soundEngine).adsr.sustain);
    setRelease(instrument('piano', soundEngine).adsr.release);
    setReverbLevel(0.18);
    setVolume(0.7);
    addConsoleLog('system', 'Reset synthesizer parameters to default settings.');
  }, [addConsoleLog, soundEngine]);

  return {
    soundEngine,
    isLoadingEngine,
    chooseEngine,
    audioEngineRef,
    synthType,
    setSynthType,
    attack,
    setAttack,
    decay,
    setDecay,
    sustain,
    setSustain,
    release,
    setRelease,
    reverbLevel,
    setReverbLevel,
    volume,
    setVolume,
    handleResetSynth,
  };
};

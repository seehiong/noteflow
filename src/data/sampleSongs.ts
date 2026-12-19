//src/data/sampleSongs.ts

export const sampleSongs: { [key: string]: { notes: string[]; durations: number[]; bpm?: number } } = {
  "Happy Birthday": {
    notes: ["T1 instrument=piano C4/0.5 C4/0.5 D4/1 C4/1 F4/1 E4/2 rest/1 C4/0.5 C4/0.5 D4/1 C4/1 G4/1 F4/2 rest/1 C4/0.5 C4/0.5 C5/1 A4/1 F4/1 E4/1 D4/2 rest/1 Bb4/0.5 Bb4/0.5 A4/1 F4/1 G4/1 F4/2"],
    durations: []
  },
  "Twinkle Twinkle Star": {
    notes: ["T1 synth=sine C4/1 C4/1 G4/1 G4/1 A4/1 A4/1 G4/2 rest/0.5 F4/1 F4/1 E4/1 E4/1 D4/1 D4/1 C4/2 rest/0.5 G4/1 G4/1 F4/1 F4/1 E4/1 E4/1 D4/2 rest/0.5 G4/1 G4/1 F4/1 F4/1 E4/1 E4/1 D4/2 rest/0.5 C4/1 C4/1 G4/1 G4/1 A4/1 A4/1 G4/2 rest/0.5 F4/1 F4/1 E4/1 E4/1 D4/1 D4/1 C4/2"],
    durations: []
  },
  "Mary Had a Little Lamb": {
    notes: ["T1 instrument=violin E4/1 D4/1 C4/1 D4/1 E4/1 E4/1 E4/2 rest/0.5 D4/1 D4/1 D4/2 rest/0.5 E4/1 G4/1 G4/2 rest/0.5 E4/1 D4/1 C4/1 D4/1 E4/1 E4/1 E4/1 E4/1 D4/1 D4/1 E4/1 D4/1 C4/2"],
    durations: []
  },
  "Ode to Joy": {
    notes: ["T1 instrument=flute E4/1 E4/1 F4/1 G4/1 G4/1 F4/1 E4/1 D4/1 C4/1 C4/1 D4/1 E4/1 E4/1.5 D4/0.5 D4/2 rest/1 E4/1 E4/1 F4/1 G4/1 G4/1 F4/1 E4/1 D4/1 C4/1 C4/1 D4/1 E4/1 D4/1.5 C4/0.5 C4/2"],
    durations: []
  },
  "Jingle Bells": {
    notes: ["T1 instrument=organ E4/1 E4/1 E4/2 E4/1 E4/1 E4/2 E4/1 G4/1 C4/1.5 D4/0.5 E4/4 rest/1 F4/1 F4/1 F4/1 F4/1 F4/1 E4/1 E4/1 E4/1 E4/1 D4/1 D4/1 E4/1 D4/1 G4/2 rest/1 E4/1 E4/1 E4/2 E4/1 E4/1 E4/2 E4/1 G4/1 C4/1.5 D4/0.5 E4/4 rest/1 F4/1 F4/1 F4/1 F4/1 F4/1 E4/1 E4/1 E4/1 G4/1 G4/1 F4/1 D4/1 C4/4"],
    durations: []
  },
  "Au Clair de la Lune": {
    notes: ["T1 instrument=cello C4/1 C4/1 C4/1 D4/1 E4/2 D4/2 C4/1 E4/1 D4/1 D4/1 C4/2 rest/1 D4/1 D4/1 D4/1 D4/1 A3/2 A3/2 D4/1 C4/1 B3/1 A3/1 G3/2 rest/1 C4/1 C4/1 C4/1 D4/1 E4/2 D4/2 C4/1 E4/1 D4/1 D4/1 C4/3"],
    durations: []
  },
  "Frere Jacques": {
    notes: ["T1 synth=triangle C4/1 D4/1 E4/1 C4/1 C4/1 D4/1 E4/1 C4/1 E4/1 F4/1 G4/2 rest/0.5 E4/1 F4/1 G4/2 rest/0.5 G4/0.5 A4/0.5 G4/0.5 F4/0.5 E4/1 C4/1 G4/0.5 A4/0.5 G4/0.5 F4/0.5 E4/1 C4/1 C4/1 G3/1 C4/2 rest/0.5 C4/1 G3/1 C4/2"],
    durations: []
  },
  "Mini Symphony": {
    notes: [
      "T1 instrument=piano track=on E4/1 E4/1 F4/1 G4/1 G4/1 F4/1 E4/1 D4/1 C4/1 C4/1 D4/1 E4/1 E4/1.5 D4/0.5 D4/2 rest/1 E4/1 E4/1 F4/1 G4/1 G4/1 F4/1 E4/1 D4/1 C4/1 C4/1 D4/1 E4/1 D4/1.5 C4/0.5 C4/2",
      "T2 synth=sawtooth track=on C3/2 E3/2 F3/2 G3/2 C3/2 E3/2 D3/2 C3/2 C3/2 E3/2 F3/2 G3/2 C3/2 E3/2 D3/2 C3/2",
      "T3 synth=sine track=on C4/4 E4/4 F4/4 D4/4 C4/4 E4/4 F4/4 C4/4",
      "T4 synth=drum track=on C2/1 F#2/1 D2/1 F#2/1 C2/1 F#2/1 D2/1 F#2/1 C2/1 F#2/1 D2/1 F#2/1 C2/1 F#2/1 D2/1 F#2/1 C2/1 F#2/1 D2/1 F#2/1 C2/1 F#2/1 D2/1 F#2/1 C2/1 F#2/1 D2/1 F#2/1 C2/1 F#2/1 D2/1 F#2/1"
    ],
    durations: []
  },
  "Rock Twinkle": {
    notes: [
      "T1 synth=sawtooth track=on C4/1 C4/1 G4/1 G4/1 A4/1 A4/1 G4/2 F4/1 F4/1 E4/1 E4/1 D4/1 D4/1 C4/2",
      "T2 instrument=organ track=on C3/2 G3/2 F3/2 C3/2 D3/2 C3/2 G2/2 C3/2",
      "T3 synth=drum track=on C2/0.5 F#2/0.5 D2/0.5 F#2/0.5 C2/0.5 F#2/0.5 D2/0.5 F#2/0.5 C2/0.5 F#2/0.5 D2/0.5 F#2/0.5 C2/0.5 F#2/0.5 D2/0.5 F#2/0.5"
    ],
    durations: []
  },
  "Chamber Duet": {
    notes: [
      "T1 instrument=flute track=on E5/1 G5/1 A5/1 G5/1 E5/1 G5/1 A5/2 E5/1 G5/1 A5/1 G5/1 E5/1 D5/1 C5/2",
      "T2 instrument=cello track=on C3/2 E3/2 F3/2 G3/2 C3/2 E3/2 D3/2 C3/2"
    ],
    durations: []
  },
  "Jingle Bells Metal": {
    notes: [
      "T1 synth=sawtooth track=on E4/1 E4/1 E4/2 E4/1 E4/1 E4/2 E4/1 G4/1 C4/1.5 D4/0.5 E4/3 rest/1 F4/1 F4/1 F4/1 F4/1 F4/1 E4/1 E4/1 E4/0.5 E4/0.5 D4/1 D4/1 E4/1 D4/2 G4/2",
      "T2 synth=square track=on C3/4 C3/4 F3/4 G3/4 F3/4 C3/4 G3/4 C3/4",
      "T3 synth=sawtooth track=on C2/1 C2/1 C2/1 C2/1 C2/1 C2/1 C2/1 C2/1 F2/1 F2/1 F2/1 F2/1 G2/1 G2/1 G2/1 G2/1 F2/1 F2/1 F2/1 F2/1 C2/1 C2/1 C2/1 C2/1 G2/1 G2/1 G2/1 G2/1 C2/1 C2/1 C2/2",
      "T4 synth=drum track=on BD/1 SD/1 BD/1 SD/1 BD/1 SD/1 BD/1 SD/1 BD/1 SD/1 BD/1 SD/1 BD/1 SD/1 BD/1 SD/1 BD/1 SD/1 BD/1 SD/1 BD/1 SD/1 BD/1 SD/1 BD/1 SD/1 BD/1 SD/1 BD/1 SD/1 BD/1 SD/1",
      "T5 synth=drum track=on HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5 HH/0.5"
    ],
    durations: []
  },
  "First Contact (Sci-Fi)": {
    notes: [
      "T1 synth=sawtooth track=on rest/4 G4/1.5 D5/0.5 C5/0.5 B4/0.5 A4/0.5 G5/1 D5/2 rest/2 C5/0.5 B4/0.5 C5/0.5 D5/0.5 A4/2 G4/4",
      "T2 synth=sine track=on rest/4 G5/0.5 B5/0.5 D6/0.5 G6/0.5 rest/2 G5/0.5 B5/0.5 D6/0.5 G6/0.5 rest/2 E5/0.5 G5/0.5 C6/0.5 E6/0.5 rest/2 D5/0.5 F#5/0.5 A5/0.5 D6/0.5 G5/2",
      "T3 synth=triangle track=on G2/4 G2/4 G2/4 G2/4 C3/4 C3/4 D3/4 G2/4",
      "T4 synth=square track=on G3/0.5 D3/0.5 G3/0.5 D3/0.5 G3/0.5 D3/0.5 G3/0.5 D3/0.5 G3/0.5 D3/0.5 G3/0.5 D3/0.5 G3/0.5 D3/0.5 G3/0.5 D3/0.5 C3/0.5 G2/0.5 C3/0.5 G2/0.5 C3/0.5 G2/0.5 C3/0.5 G2/0.5 D3/0.5 A2/0.5 D3/0.5 A2/0.5 G2/2 G2/2",
      "T5 synth=drum track=on rest/4 BD/1 HH/0.5 HH/0.5 SD/1 HH/1 BD/1 HH/0.5 HH/0.5 SD/1 HH/1 BD/1 HH/0.5 HH/0.5 SD/1 HH/1 BD/1 HH/0.5 HH/0.5 SD/1 HH/1 BD/1 HH/0.5 HH/0.5 SD/1 HH/1 BD/2 BD/2"
    ],
    durations: []
  },
  "We Wish You a Merry Christmas (R&B Loop)": {
    bpm: 84,
    notes: [
      "T1 instrument=piano C5/0.85 rest/0.15 C5/0.61 D5/0.39 C5/0.7 B4/0.45 rest/0.85 A4/1.61 A4/0.54 A4/0.72 rest/1.13 D5/1 D5/0.61 E5/0.39 D5/0.7 C5/0.35 rest/0.95 B4/1.61 G4/0.54 G4/0.72 rest/1.13 E5/1 E5/0.61 F5/0.39 E5/0.7 D5/0.35 rest/0.95 C5/1.61 A4/0.54 G4/1 G4/0.5 rest/0.35 A4/1.61 D5/1.54 B4/0.65 rest/0.2 C5/2.2 rest/1.35 G4/0.45 C5/0.85 rest/0.15 C5/0.61 D5/0.39 C5/0.7 B4/0.45 rest/0.85 A4/1.61 A4/0.54 A4/0.72 rest/1.13 D5/1 D5/0.61 E5/0.39 D5/0.7 C5/0.35 rest/0.95 B4/1.61 G4/0.54 G4/0.72 rest/1.13 E5/1 E5/0.61 F5/0.39 E5/0.7 D5/0.35 rest/0.95 C5/1.61 A4/0.54 G4/1 G4/0.5 rest/0.35 A4/1.61 D5/1.54 B4/0.65 rest/0.2 C5/2.2 rest/1.35 G4/0.45",
      "T2 synth=sine C2/1.15 rest/0.46 C3/0.33 rest/0.68 E2/0.58 rest/0.39 B1/0.27 rest/0.14 F2/1.15 rest/0.46 F3/0.33 rest/0.68 C3/0.58 rest/0.39 C#2/0.27 rest/0.14 D2/1.15 rest/0.46 D3/0.33 rest/0.68 A2/0.58 rest/0.39 F#2/0.27 rest/0.14 G2/1.15 rest/0.46 G3/0.33 rest/0.68 D3/0.58 rest/0.39 D#2/0.27 rest/0.14 E2/1.15 rest/0.46 E3/0.33 rest/0.68 B2/0.58 rest/0.39 G#2/0.27 rest/0.14 A2/1.15 rest/0.46 A3/0.33 rest/0.68 E3/0.58 rest/0.39 C#2/0.27 rest/0.14 D2/1.15 rest/0.46 D3/0.33 rest/0.68 G2/0.58 rest/0.39 B1/0.27 rest/0.14 C2/1.15 rest/0.46 C3/0.33 rest/0.68 G2/0.58 rest/0.39 G2/0.27 rest/0.14 C2/1.15 rest/0.46 C3/0.33 rest/0.68 E2/0.58 rest/0.39 B1/0.27 rest/0.14 F2/1.15 rest/0.46 F3/0.33 rest/0.68 C3/0.58 rest/0.39 C#2/0.27 rest/0.14 D2/1.15 rest/0.46 D3/0.33 rest/0.68 A2/0.58 rest/0.39 F#2/0.27 rest/0.14 G2/1.15 rest/0.46 G3/0.33 rest/0.68 D3/0.58 rest/0.39 D#2/0.27 rest/0.14 E2/1.15 rest/0.46 E3/0.33 rest/0.68 B2/0.58 rest/0.39 G#2/0.27 rest/0.14 A2/1.15 rest/0.46 A3/0.33 rest/0.68 E3/0.58 rest/0.39 C#2/0.27 rest/0.14 D2/1.15 rest/0.46 D3/0.33 rest/0.68 G2/0.58 rest/0.39 B1/0.27 rest/0.14 C2/1.15 rest/0.46 C3/0.33 rest/0.68 G2/0.58 rest/0.39 G2/0.27 rest/0.14",
      "T3 instrument=piano G3/1.22 rest/0.39 G3/0.47 rest/0.54 G3/1.2 rest/0.18 A3/1.22 rest/0.39 A3/0.47 rest/0.54 A3/1.2 rest/0.18 F3/1.22 rest/0.39 F3/0.47 rest/0.54 F3/1.2 rest/0.18 F3/1.22 rest/0.39 F3/0.47 rest/0.54 F3/1.2 rest/0.18 G3/1.22 rest/0.39 G3/0.47 rest/0.54 G3/1.2 rest/0.18 G3/1.22 rest/0.39 G3/0.47 rest/0.54 G3/1.2 rest/0.18 F3/1.22 rest/0.39 F3/0.47 rest/0.54 F3/1.2 rest/0.18 G3/1.22 rest/0.39 G3/0.47 rest/0.54 G3/1.2 rest/0.18 G3/1.22 rest/0.39 G3/0.47 rest/0.54 G3/1.2 rest/0.18 A3/1.22 rest/0.39 A3/0.47 rest/0.54 A3/1.2 rest/0.18 F3/1.22 rest/0.39 F3/0.47 rest/0.54 F3/1.2 rest/0.18 F3/1.22 rest/0.39 F3/0.47 rest/0.54 F3/1.2 rest/0.18 G3/1.22 rest/0.39 G3/0.47 rest/0.54 G3/1.2 rest/0.18 G3/1.22 rest/0.39 G3/0.47 rest/0.54 G3/1.2 rest/0.18 F3/1.22 rest/0.39 F3/0.47 rest/0.54 F3/1.2 rest/0.18 G3/1.22 rest/0.39 G3/0.47 rest/0.54 G3/1.2 rest/0.18",
      "T4 instrument=piano B3/1.22 rest/0.39 B3/0.47 rest/0.54 B3/1.2 rest/0.18 C4/1.22 rest/0.39 C4/0.47 rest/0.54 C4/1.2 rest/0.18 A3/1.22 rest/0.39 A3/0.47 rest/0.54 A3/1.2 rest/0.18 A3/1.22 rest/0.39 A3/0.47 rest/0.54 A3/1.2 rest/0.18 B3/1.22 rest/0.39 B3/0.47 rest/0.54 B3/1.2 rest/0.18 B3/1.22 rest/0.39 B3/0.47 rest/0.54 B3/1.2 rest/0.18 A3/1.22 rest/0.39 A3/0.47 rest/0.54 A3/1.2 rest/0.18 A3/1.22 rest/0.39 A3/0.47 rest/0.54 A3/1.2 rest/0.18 B3/1.22 rest/0.39 B3/0.47 rest/0.54 B3/1.2 rest/0.18 C4/1.22 rest/0.39 C4/0.47 rest/0.54 C4/1.2 rest/0.18 A3/1.22 rest/0.39 A3/0.47 rest/0.54 A3/1.2 rest/0.18 A3/1.22 rest/0.39 A3/0.47 rest/0.54 A3/1.2 rest/0.18 B3/1.22 rest/0.39 B3/0.47 rest/0.54 B3/1.2 rest/0.18 B3/1.22 rest/0.39 B3/0.47 rest/0.54 B3/1.2 rest/0.18 A3/1.22 rest/0.39 A3/0.47 rest/0.54 A3/1.2 rest/0.18 A3/1.22 rest/0.39 A3/0.47 rest/0.54 A3/1.2 rest/0.18",
      "T5 instrument=piano D4/1.22 rest/0.39 D4/0.47 rest/0.54 D4/1.2 rest/0.18 E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18 C4/1.22 rest/0.39 C4/0.47 rest/0.54 C4/1.2 rest/0.18 B3/1.22 rest/0.39 B3/0.47 rest/0.54 B3/1.2 rest/0.18 D4/1.22 rest/0.39 D4/0.47 rest/0.54 D4/1.2 rest/0.18 C4/1.22 rest/0.39 C4/0.47 rest/0.54 C4/1.2 rest/0.18 C4/1.22 rest/0.39 C4/0.47 rest/0.54 B3/1.2 rest/0.18 D4/1.22 rest/0.39 D4/0.47 rest/0.54 D4/1.2 rest/0.18 D4/1.22 rest/0.39 D4/0.47 rest/0.54 D4/1.2 rest/0.18 E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18 C4/1.22 rest/0.39 C4/0.47 rest/0.54 C4/1.2 rest/0.18 B3/1.22 rest/0.39 B3/0.47 rest/0.54 B3/1.2 rest/0.18 D4/1.22 rest/0.39 D4/0.47 rest/0.54 D4/1.2 rest/0.18 C4/1.22 rest/0.39 C4/0.47 rest/0.54 C4/1.2 rest/0.18 C4/1.22 rest/0.39 C4/0.47 rest/0.54 B3/1.2 rest/0.18 D4/1.22 rest/0.39 D4/0.47 rest/0.54 D4/1.2 rest/0.18",
      "T6 instrument=piano E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18 G4/1.22 rest/0.39 G4/0.47 rest/0.54 G4/1.2 rest/0.18 E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18 E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18 G4/1.22 rest/0.39 G4/0.47 rest/0.54 G4/1.2 rest/0.18 E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18 E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18 E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18 E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18 G4/1.22 rest/0.39 G4/0.47 rest/0.54 G4/1.2 rest/0.18 E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18 E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18 G4/1.22 rest/0.39 G4/0.47 rest/0.54 G4/1.2 rest/0.18 E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18 E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18 E4/1.22 rest/0.39 E4/0.47 rest/0.54 E4/1.2 rest/0.18",
      "T7 synth=drum kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39 kick/0.61 hihat/0.425 snare/1.585 kick/0.99 hihat/0.39",
      "T8 synth=drum rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965 rest/1.61 hihat/1.425 snare/0.965"
    ],
    durations: []
  }
};
# noteflow-cli

Standalone CLI and Python library to validate, inspect, and render **NoteFlow** (`.noteflow`) scores to seamless **OGG** and **WAV** audio using NoteFlow's exact Web Audio + SpessaSynth engine.

No Node.js, npm, or NoteFlow checkout is required after installation—only Python 3.9+ and a Chromium-based browser (Google Chrome, Chromium, or Microsoft Edge).

## Install

```bash
pip install noteflow-cli
```

## CLI Usage

```bash
# Check environment (bundled renderer, soundfont, and browser)
noteflow doctor

# Validate score syntax and track lengths
noteflow check song.noteflow

# Inspect headers, duration, and tracks
noteflow info song.noteflow

# Render to OGG (default) or WAV
noteflow render song.noteflow -o song.ogg
noteflow render song.noteflow -o song.wav

# Render both OGG and WAV for multiple files into an output folder
noteflow render songs/*.noteflow --format both --out-dir dist/audio

# Override tempo, loop tail folding, sound engine, or loudness level
# (spessasynth is the default when a score omits // engine:; pass --engine noteflow for synth)
noteflow render song.noteflow --bpm 120 --loop --engine spessasynth --level -4
```

Set `NOTEFLOW_BROWSER` or pass `--browser /path/to/chrome` if Chrome/Chromium/Edge is in a custom location.

## Python API

```python
from noteflow import read_score, render_file, render_score

info = read_score(open("song.noteflow", encoding="utf-8").read())
print(info["title"], info["bpm"], info["seconds"])

out_path = render_file("song.noteflow", "song.ogg", fmt="ogg", loop=True)
audio_bytes = render_score("T1 instrument=piano C4/1 E4/1 G4/2", fmt="wav")
```

## Building from Source (Maintainers)

From `python/` inside the NoteFlow repository (after `npm ci` at the repo root):

```powershell
python build_assets.py
uv build
uv publish  # requires UV_PUBLISH_TOKEN or --token
```

## Attribution

The bundled `noteflow.sf3` SoundFont and playback engine use:
- [SpessaSynth](https://github.com/spessasus/spessasynth_core) (Apache 2.0)
- [MuseScore General](https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/) (MIT)

Their license texts are included alongside the bundled assets.

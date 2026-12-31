#!/usr/bin/env python3
"""Bundle NoteFlow's headless renderer JS and SoundFont into src/noteflow/assets/."""

import os
from pathlib import Path
import shutil
import subprocess
import sys

HERE = Path(__file__).resolve().parent
NOTEFLOW_ROOT = HERE.parent
ASSETS_DIR = HERE / "src" / "noteflow" / "assets"

PAGE = """
import { compileNotation } from "./src/components/NoteEditor";
import { instrument, loadRecorded } from "./src/utils/instruments";
import { encodePcm, renderSongPcm } from "./src/utils/renderSongAudio";

const LOUDNESS = -18, PEAK = -1;
const dB = (power) => 10 * Math.log10(power);

async function level({ channels, sampleRate }, quieter) {
  const context = new OfflineAudioContext(channels.length, channels[0].length, sampleRate);
  const buffer = context.createBuffer(channels.length, channels[0].length, sampleRate);
  channels.forEach((channel, at) => buffer.copyToChannel(channel, at));
  const source = new AudioBufferSourceNode(context, { buffer });
  source.connect(new BiquadFilterNode(context, { type: "highshelf", frequency: 1500, gain: 4 }))
    .connect(new BiquadFilterNode(context, { type: "highpass", frequency: 38, Q: -6 }))
    .connect(context.destination);
  source.start();
  const heard = await context.startRendering();
  const size = Math.round(sampleRate * 0.4), blocks = [];
  for (let start = 0; start === 0 || start + size <= heard.length; start += size) {
    let sum = 0;
    for (let at = 0; at < heard.numberOfChannels; at++) {
      for (const one of heard.getChannelData(at).subarray(start, start + size)) sum += one * one;
    }
    blocks.push(sum / Math.min(size, heard.length));
  }
  const mean = (list) => list.reduce((sum, one) => sum + one, 0) / list.length;
  const gate = mean(blocks) / 10;
  const peak = channels.reduce((most, channel) => channel.reduce((high, one) => Math.max(high, Math.abs(one)), most), 0);
  if (!peak) return 1;
  const loudBlocks = blocks.filter((one) => one >= gate);
  const activeMean = loudBlocks.length ? mean(loudBlocks) : mean(blocks);
  return 10 ** (Math.min(LOUDNESS + quieter - (dB(activeMean) - 0.7), PEAK - dB(peak * peak)) / 20);
}

const send = (path, body) => fetch(path, { method: "POST", body });

(async () => {
  try {
    const job = await (await fetch("/job")).json();
    let seed;
    Math.random = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    if (job.engine === "spessasynth") await loadRecorded();
    const settings = {
      synthType: "piano",
      ...instrument("piano", job.engine).adsr,
      volume: 0.7,
      reverbLevel: 0.18,
      soundEngine: job.engine,
    };
    const song = compileNotation(job.score);
    if (song.error) throw new Error(`Line ${song.error.line}: ${song.error.message}`);
    seed = 1;
    const pcm = await renderSongPcm(song, { ...settings, bpm: job.bpm }, job.loop);
    const gain = await level(pcm, job.level);
    for (const channel of pcm.channels) {
      for (let i = 0; i < channel.length; i++) channel[i] *= gain;
    }
    await send("/done", await encodePcm(pcm.channels, pcm.sampleRate, job.format));
  } catch (failure) {
    await send("/failed", String(failure?.message || failure));
  }
})();
"""


def main() -> int:
    esbuild = NOTEFLOW_ROOT / ("node_modules/.bin/esbuild.cmd" if os.name == "nt" else "node_modules/.bin/esbuild")
    if not esbuild.exists():
        sys.exit(f"esbuild not found at {esbuild}. Run `npm ci` in {NOTEFLOW_ROOT} first.")

    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    renderer_js = ASSETS_DIR / "renderer.js"

    result = subprocess.run(
        [
            str(esbuild),
            "--bundle",
            "--format=esm",
            "--minify",
            "--loader=tsx",
            "--jsx=automatic",
            '--define:process.env.NODE_ENV="production"',
            '--define:import.meta.env.BASE_URL="/"',
            "--log-level=error",
            f"--outfile={renderer_js}",
        ],
        input=PAGE,
        text=True,
        capture_output=True,
        cwd=NOTEFLOW_ROOT,
    )
    if result.returncode != 0:
        sys.exit(f"Failed to bundle renderer.js:\n{result.stderr.strip()}")

    soundfont_dir = NOTEFLOW_ROOT / "public" / "soundfont"
    for name in ("noteflow.sf3", "LICENSE.md", "SpessaSynth-LICENSE.txt"):
        src = soundfont_dir / name
        if not src.is_file():
            sys.exit(f"Missing required asset: {src}")
        shutil.copy2(src, ASSETS_DIR / name)

    print(f"Built assets in {ASSETS_DIR}:")
    for path in sorted(ASSETS_DIR.iterdir()):
        print(f"  {path.name} ({path.stat().st_size:,} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

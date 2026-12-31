"""Run after python build_assets.py with a local Chromium browser."""
from array import array
from io import BytesIO
import wave

from noteflow import render_score


def main():
    cases = [
        ("instrument=piano", "C4"), ("instrument=cello", "C3"),
        ("instrument=violin", "A4"), ("instrument=organ", "C4"),
        ("instrument=flute", "C5"), ("synth=drum", "kick"),
        ("synth=drum", "snare"), ("synth=drum", "hihat"),
    ]
    lines = []
    for index, (sound, note) in enumerate(cases):
        hits = " ".join(f"{note}/1/{v} rest/5" for v in (48, 76, 100, 122))
        delay = f"rest/{index * 24}" if index else ""
        lines.append(f"T{index+1} {sound} {delay} {hits}")
    data = render_score("\n".join(lines), fmt="wav", bpm=120, loop=False, engine="spessasynth")
    with wave.open(BytesIO(data)) as wav:
        assert wav.getsampwidth() == 2
        for index, case in enumerate(cases):
            levels = []
            for layer in range(4):
                wav.setpos((4 * index + layer) * 3 * wav.getframerate())
                samples = array("h", wav.readframes(wav.getframerate() // 2))
                levels.append(round((sum(x*x for x in samples) / len(samples)) ** 0.5, 2))
            print(case, levels)
            assert levels[0] > 0 and all(a < b for a, b in zip(levels, levels[1:])), case


if __name__ == "__main__":
    main()

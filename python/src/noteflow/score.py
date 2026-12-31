"""Parser and validator for NoteFlow Notation (.noteflow) scores."""

from __future__ import annotations

import re
from typing import Any

NOTE_RE = re.compile(r"(?:[A-G][#b]?\d+|kick|bd|snare|sd|hihat|hh|rest)", re.I)
HEADER_RE = re.compile(r"^// (title|about|bpm|loop|from|engine|level): (.+)$", re.M)
TRACK_NAME_RE = re.compile(r"T\d+")
BEATS_RE = re.compile(r"\d+(\.\d+)?")
LEVEL_RE = re.compile(r"0|-\d{1,2}")

SOUNDS: dict[str, set[str]] = {
    "instrument": {"piano", "organ", "flute", "cello", "violin"},
    "synth": {"sine", "triangle", "square", "sawtooth", "drum"},
}

ENGINES: dict[str, str] = {
    "noteflow": "NoteFlow (synthesized)",
    "spessasynth": "SpessaSynth (recorded)",
}

DEFAULT_TEMPO = 120
DEFAULT_ENGINE = "spessasynth"


def read_score(score_text: str) -> dict[str, Any]:
    """Parse and validate a NoteFlow score. Raises ValueError with line numbers on invalid syntax."""
    head = dict(HEADER_RE.findall(score_text))
    tracks: dict[str, dict[str, Any]] = {}

    for number, raw_line in enumerate(score_text.splitlines(), 1):
        line = raw_line.strip()
        if not line or line.startswith(("//", "#")):
            continue
        name, *words = line.split()
        if not TRACK_NAME_RE.fullmatch(name) or name in tracks:
            raise ValueError(f"Line {number}: start each track with its own name, such as T1.")
        track: dict[str, Any] = {
            "name": name,
            "sound": "piano",
            "volume": 100,
            "on": True,
            "beats": 0.0,
            "notes": 0,
        }
        for word in words:
            key, equals, value = word.partition("=")
            if equals:
                if key in SOUNDS and value in SOUNDS[key]:
                    track["sound"] = value
                elif key == "volume" and value.isdigit() and int(value) <= 200:
                    track["volume"] = int(value)
                elif key == "track" and value in ("on", "off"):
                    track["on"] = value == "on"
                else:
                    raise ValueError(f"Line {number}: {word} is not a setting NoteFlow knows.")
                continue
            note, _, duration = word.partition("/")
            beats, separator, velocity = duration.partition("/")
            if separator and (not re.fullmatch("[0-9]+", velocity) or not 1 <= int(velocity) <= 127):
                raise ValueError(f"Line {number}: velocity must be an integer from 1 to 127.")
            if not NOTE_RE.fullmatch(note) or not BEATS_RE.fullmatch(beats) or float(beats) <= 0:
                raise ValueError(f"Line {number}: {word} is not a note, such as C4/1 or rest/0.5.")
            track["beats"] += float(beats)
            track["notes"] += 1 if note.lower() != "rest" else 0
        track["beats"] = round(track["beats"], 4)
        tracks[name] = track

    if not any(track["notes"] and track["on"] for track in tracks.values()):
        raise ValueError("The score has no notes.")

    try:
        bpm = float(head.get("bpm", DEFAULT_TEMPO))
    except ValueError:
        bpm = 0.0
    if not 20 <= bpm <= 300:
        raise ValueError("Give a tempo from 20 to 300 beats a minute.")

    level_raw = head.get("level", "0")
    if not LEVEL_RE.fullmatch(level_raw) or int(level_raw) < -20:
        raise ValueError("Give a level from -20 to 0, in dB.")

    engine = head.get("engine", DEFAULT_ENGINE)
    if engine not in ENGINES:
        raise ValueError(f"The sound engine is {' or '.join(ENGINES)}, not {engine}.")

    track_list = list(tracks.values())
    lengths = [t["beats"] for t in track_list if t["on"]]
    even = (max(lengths) - min(lengths)) <= 0.05
    loop = head.get("loop") == "yes"
    if loop and not even:
        summary = ", ".join(f"{t['name']} {t['beats']:g}" for t in track_list)
        raise ValueError(f"The tracks of a loop must be equally long: {summary} beats.")

    return {
        "title": head.get("title", ""),
        "about": head.get("about", ""),
        "from": head.get("from", ""),
        "loop": loop,
        "even": even,
        "engine": engine,
        "level": int(level_raw),
        "bpm": int(bpm) if bpm == int(bpm) else bpm,
        "beats": max(lengths),
        "seconds": round(max(lengths) * 60 / bpm, 1),
        "tracks": track_list,
    }

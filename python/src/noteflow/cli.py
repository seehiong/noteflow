"""Command-line interface for NoteFlow."""

from __future__ import annotations

import argparse
from importlib import resources
from pathlib import Path
import sys
from typing import Sequence

from .renderer import find_browser, render_file
from .score import read_score


def _cmd_check(args: argparse.Namespace) -> int:
    failed = 0
    for item in args.files:
        path = Path(item)
        try:
            song = read_score(path.read_text(encoding="utf-8"))
        except (OSError, ValueError) as exc:
            print(f"FAIL {path}: {exc}", file=sys.stderr)
            failed += 1
            continue
        loop_note = "loop" if song["loop"] else "oneshot"
        print(
            f"OK   {path}: {song['bpm']} BPM, {song['beats']:g} beats ({song['seconds']:g}s), "
            f"{len(song['tracks'])} tracks, {loop_note}, {song['engine']}"
        )
    return 1 if failed else 0


def _cmd_info(args: argparse.Namespace) -> int:
    path = Path(args.file)
    try:
        song = read_score(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        print(f"ERROR {path}: {exc}", file=sys.stderr)
        return 1

    print(f"Title:   {song['title'] or path.stem}")
    if song["about"]:
        print(f"About:   {song['about']}")
    if song["from"]:
        print(f"From:    {song['from']}")
    print(f"Tempo:   {song['bpm']} BPM")
    print(f"Length:  {song['beats']:g} beats ({song['seconds']:g} s)")
    print(f"Loop:    {'yes' if song['loop'] else 'no'}{' (uneven tracks)' if not song['even'] else ''}")
    print(f"Engine:  {song['engine']}")
    print(f"Level:   {song['level']} dB")
    print()
    print(f"{'Track':<6} {'Sound':<10} {'Vol':>4} {'On':<4} {'Notes':>5} {'Beats':>7}")
    print("-" * 42)
    for t in song["tracks"]:
        on_label = "yes" if t["on"] else "no"
        print(f"{t['name']:<6} {t['sound']:<10} {t['volume']:>4} {on_label:<4} {t['notes']:>5} {t['beats']:>7g}")
    return 0


def _cmd_doctor(args: argparse.Namespace) -> int:
    ok = True
    for name in ("renderer.js", "noteflow.sf3"):
        asset = resources.files("noteflow").joinpath("assets", name)
        if asset.is_file():
            print(f"OK   asset {name} ({asset.stat().st_size:,} bytes)")
        else:
            print(f"FAIL asset {name} missing (run `python build_assets.py`)", file=sys.stderr)
            ok = False

    try:
        browser = find_browser(args.browser)
        print(f"OK   browser {browser}")
    except FileNotFoundError as exc:
        print(f"FAIL browser: {exc}", file=sys.stderr)
        ok = False
    return 0 if ok else 1


def _cmd_render(args: argparse.Namespace) -> int:
    files = [Path(f) for f in args.files]
    if args.output and len(files) > 1:
        print("ERROR: -o/--output can only be used with a single input file. Use --out-dir instead.", file=sys.stderr)
        return 1

    if args.format == "both":
        if args.output:
            print("ERROR: --format both cannot be combined with -o/--output. Use --out-dir instead.", file=sys.stderr)
            return 1
        formats = ["ogg", "wav"]
    elif args.format is not None:
        formats = [args.format]
    elif args.output and Path(args.output).suffix.lower() in (".ogg", ".wav"):
        formats = [Path(args.output).suffix.lower().lstrip(".")]
    else:
        formats = ["ogg"]

    loop_override: bool | None = None
    if args.loop:
        loop_override = True
    elif args.no_loop:
        loop_override = False

    out_dir = Path(args.out_dir) if args.out_dir else None
    failed = 0
    for src in files:
        for fmt in formats:
            if args.output:
                dst: Path | None = Path(args.output)
            elif out_dir is not None:
                dst = out_dir / f"{src.stem}.{fmt}"
            else:
                dst = src.with_suffix(f".{fmt}")
            try:
                written = render_file(
                    src,
                    dst,
                    fmt=fmt,
                    bpm=args.bpm,
                    loop=loop_override,
                    engine=args.engine,
                    level=args.level,
                    browser=args.browser,
                    timeout=args.timeout,
                )
            except (OSError, ValueError, RuntimeError, FileNotFoundError) as exc:
                print(f"FAIL {src} -> {dst}: {exc}", file=sys.stderr)
                failed += 1
                continue
            print(f"{written} ({written.stat().st_size:,} bytes)")
    return 1 if failed else 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="noteflow",
        description="Validate, inspect, and render NoteFlow (.noteflow) scores to OGG and WAV.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_render = sub.add_parser("render", help="Render .noteflow score(s) to OGG and/or WAV.")
    p_render.add_argument("files", nargs="+", help="Input .noteflow file(s).")
    p_render.add_argument("-o", "--output", help="Output file path (single input file only).")
    p_render.add_argument("--out-dir", help="Directory to write rendered output file(s).")
    p_render.add_argument("--format", choices=("ogg", "wav", "both"), default=None, help="Output audio format.")
    p_render.add_argument("--engine", choices=("auto", "noteflow", "spessasynth"), default="auto", help="Sound engine override (auto uses score header, defaulting to spessasynth).")
    p_render.add_argument("--bpm", type=float, default=None, help="Tempo override (20-300 BPM).")
    loop_group = p_render.add_mutually_exclusive_group()
    loop_group.add_argument("--loop", action="store_true", help="Force seamless loop tail folding.")
    loop_group.add_argument("--no-loop", action="store_true", help="Disable loop tail folding.")
    p_render.add_argument("--level", type=float, default=None, help="Loudness offset in dB (-20 to 0).")
    p_render.add_argument("--browser", default=None, help="Path to Chrome/Chromium/Edge executable.")
    p_render.add_argument("--timeout", type=float, default=180.0, help="Render timeout in seconds.")
    p_render.set_defaults(func=_cmd_render)

    p_check = sub.add_parser("check", help="Validate .noteflow score syntax and track lengths.")
    p_check.add_argument("files", nargs="+", help="Input .noteflow file(s).")
    p_check.set_defaults(func=_cmd_check)

    p_info = sub.add_parser("info", help="Show metadata and track summary for a .noteflow score.")
    p_info.add_argument("file", help="Input .noteflow file.")
    p_info.set_defaults(func=_cmd_info)

    p_doctor = sub.add_parser("doctor", help="Check bundled assets and browser availability.")
    p_doctor.add_argument("--browser", default=None, help="Path to Chrome/Chromium/Edge executable.")
    p_doctor.set_defaults(func=_cmd_doctor)

    return parser


def main(argv: Sequence[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())

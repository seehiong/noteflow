"""Headless browser renderer wrapping NoteFlow's bundled JS engine and SoundFont."""

from __future__ import annotations

from http.server import BaseHTTPRequestHandler, HTTPServer
from importlib import resources
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from time import monotonic
from typing import Union

from .score import ENGINES, read_score

BROWSER_NAMES = ("google-chrome", "chromium", "chromium-browser", "chrome", "msedge", "microsoft-edge")
VALID_FORMATS = ("ogg", "wav")


def _standard_browser_paths() -> list[Path]:
    paths: list[Path] = []
    if sys.platform == "win32":
        for env_key in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"):
            base = os.environ.get(env_key)
            if not base:
                continue
            root = Path(base)
            paths.extend(
                [
                    root / "Google/Chrome/Application/chrome.exe",
                    root / "Chromium/Application/chrome.exe",
                    root / "Microsoft/Edge/Application/msedge.exe",
                ]
            )
    elif sys.platform == "darwin":
        paths.extend(
            [
                Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
                Path("/Applications/Chromium.app/Contents/MacOS/Chromium"),
                Path("/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"),
            ]
        )
    else:
        paths.extend(
            [
                Path("/usr/bin/google-chrome"),
                Path("/usr/bin/chromium"),
                Path("/usr/bin/chromium-browser"),
                Path("/usr/bin/microsoft-edge"),
                Path("/snap/bin/chromium"),
            ]
        )
    return paths


def find_browser(explicit: str | None = None) -> str:
    """Locate a Chrome, Chromium, or Edge executable suitable for headless rendering."""
    candidates: list[str] = []
    if explicit:
        candidates.append(explicit)
    env_browser = os.environ.get("NOTEFLOW_BROWSER")
    if env_browser:
        candidates.append(env_browser)

    for candidate in candidates:
        found = shutil.which(candidate) or (str(Path(candidate)) if Path(candidate).is_file() else None)
        if found:
            return found
        raise FileNotFoundError(f"Browser executable not found: {candidate}")

    for name in BROWSER_NAMES:
        found = shutil.which(name)
        if found:
            return found

    for path in _standard_browser_paths():
        if path.is_file():
            return str(path)

    raise FileNotFoundError(
        "No Chrome, Chromium, or Microsoft Edge executable found. "
        "Install one or set NOTEFLOW_BROWSER / --browser."
    )


def asset_bytes(name: str) -> bytes:
    """Read a bundled asset from noteflow.assets."""
    asset = resources.files("noteflow").joinpath("assets", name)
    if not asset.is_file():
        raise FileNotFoundError(
            f"Bundled asset missing: noteflow/assets/{name}. "
            "If running from source, run `python build_assets.py` first."
        )
    return asset.read_bytes()


def render_score(
    score_text: str,
    *,
    fmt: str = "ogg",
    bpm: float | None = None,
    loop: bool | None = None,
    engine: str | None = None,
    level: float | None = None,
    browser: str | None = None,
    timeout: float = 180.0,
) -> bytes:
    """Render a NoteFlow score string to OGG or WAV bytes."""
    fmt_norm = fmt.lower()
    if fmt_norm not in VALID_FORMATS:
        raise ValueError(f"Format must be one of {VALID_FORMATS}, not {fmt!r}.")

    song = read_score(score_text)
    chosen_engine = engine if engine and engine != "auto" else song["engine"]
    if chosen_engine not in ENGINES:
        raise ValueError(f"Engine must be one of {tuple(ENGINES)}, not {chosen_engine!r}.")

    chosen_bpm = song["bpm"] if bpm is None else bpm
    if not 20 <= chosen_bpm <= 300:
        raise ValueError("Give a tempo from 20 to 300 beats a minute.")

    chosen_loop = song["loop"] if loop is None else loop
    if chosen_loop and not song["even"]:
        summary = ", ".join(f"{t['name']} {t['beats']:g}" for t in song["tracks"])
        raise ValueError(f"The tracks of a loop must be equally long: {summary} beats.")

    chosen_level = song["level"] if level is None else level
    if not -20 <= chosen_level <= 0:
        raise ValueError("Give a level from -20 to 0, in dB.")

    browser_path = find_browser(browser)
    renderer_js = asset_bytes("renderer.js")
    soundfont_bytes = asset_bytes("noteflow.sf3") if chosen_engine == "spessasynth" else b""

    job = {
        "score": score_text,
        "bpm": chosen_bpm,
        "loop": chosen_loop,
        "engine": chosen_engine,
        "level": chosen_level,
        "format": fmt_norm,
    }
    job_bytes = json.dumps(job).encode("utf-8")
    html_bytes = b'<!doctype html><script type="module" src="/page.js"></script>'
    answer: dict[str, bytes] = {}

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_args: object) -> None:
            pass

        def _reply(self, content: bytes, media: str, status: int = 200) -> None:
            self.send_response(status)
            self.send_header("Content-Type", media)
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            self.wfile.write(content)

        def do_GET(self) -> None:  # noqa: N802
            if self.path == "/":
                self._reply(html_bytes, "text/html; charset=utf-8")
            elif self.path == "/page.js":
                self._reply(renderer_js, "text/javascript; charset=utf-8")
            elif self.path == "/job":
                self._reply(job_bytes, "application/json")
            elif self.path == "/soundfont/noteflow.sf3" and soundfont_bytes:
                self._reply(soundfont_bytes, "application/octet-stream")
            else:
                self._reply(b"", "text/plain", 404)

        def do_POST(self) -> None:  # noqa: N802
            length = int(self.headers.get("Content-Length", 0))
            answer[self.path] = self.rfile.read(length)
            self._reply(b"", "text/plain")

    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as temp:
        with HTTPServer(("127.0.0.1", 0), Handler) as server:
            server.timeout = 0.5
            proc = subprocess.Popen(
                [
                    browser_path,
                    "--headless=new",
                    "--disable-gpu",
                    "--no-first-run",
                    "--disable-extensions",
                    "--mute-audio",
                    f"--user-data-dir={temp}/browser",
                    f"http://127.0.0.1:{server.server_port}/",
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            try:
                deadline = monotonic() + timeout
                while not answer:
                    server.handle_request()
                    if monotonic() > deadline:
                        raise RuntimeError("Headless browser did not finish rendering in time.")
            finally:
                proc.terminate()
                try:
                    proc.wait(timeout=15)
                except subprocess.TimeoutExpired:
                    proc.kill()

    if "/done" not in answer:
        detail = answer.get("/failed", b"").decode(errors="replace").strip()
        raise RuntimeError(f"Audio rendering failed: {detail[:600]}")
    return answer["/done"]


def render_file(
    input_path: Union[str, Path],
    output_path: Union[str, Path, None] = None,
    *,
    fmt: str = "ogg",
    bpm: float | None = None,
    loop: bool | None = None,
    engine: str | None = None,
    level: float | None = None,
    browser: str | None = None,
    timeout: float = 180.0,
) -> Path:
    """Read a .noteflow file, render it, write the output file, and return its Path."""
    src = Path(input_path)
    score_text = src.read_text(encoding="utf-8")
    dst = Path(output_path) if output_path is not None else src.with_suffix(f".{fmt.lower()}")
    data = render_score(
        score_text,
        fmt=fmt,
        bpm=bpm,
        loop=loop,
        engine=engine,
        level=level,
        browser=browser,
        timeout=timeout,
    )
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_bytes(data)
    return dst

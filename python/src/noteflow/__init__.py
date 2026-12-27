"""Standalone CLI and Python API for NoteFlow scores."""

from .renderer import find_browser, render_file, render_score
from .score import read_score

__version__ = "0.1.0"
__all__ = ["__version__", "find_browser", "read_score", "render_file", "render_score"]

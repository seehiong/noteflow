from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
import tempfile
import unittest

from noteflow import cli, read_score


VALID_SCORE = """// title: Test Groove
// about: Short unit-test loop.
// bpm: 120
// loop: yes
// level: -4
// engine: spessasynth
T1 instrument=flute volume=80 C5/1 E5/1 G5/2
T2 synth=drum volume=44 kick/1 snare/1 kick/1 hihat/1
"""


class ReadScoreTests(unittest.TestCase):
    def test_valid_multitrack_score(self) -> None:
        song = read_score(VALID_SCORE)
        self.assertEqual(song["title"], "Test Groove")
        self.assertEqual(song["bpm"], 120)
        self.assertTrue(song["loop"])
        self.assertTrue(song["even"])
        self.assertEqual(song["engine"], "spessasynth")
        self.assertEqual(song["level"], -4)
        self.assertEqual(song["beats"], 4.0)
        self.assertEqual(song["seconds"], 2.0)
        self.assertEqual(len(song["tracks"]), 2)
        self.assertEqual(song["tracks"][0]["sound"], "flute")
        self.assertEqual(song["tracks"][1]["sound"], "drum")

    def test_uneven_loop_fails(self) -> None:
        bad = VALID_SCORE.replace("hihat/1", "hihat/2")
        with self.assertRaisesRegex(ValueError, "equally long"):
            read_score(bad)

    def test_invalid_setting_fails(self) -> None:
        bad = "T1 instrument=kazoo C4/1"
        with self.assertRaisesRegex(ValueError, "Line 1"):
            read_score(bad)

    def test_invalid_note_fails(self) -> None:
        bad = "T1 instrument=piano Z9/1"
        with self.assertRaisesRegex(ValueError, "Line 1"):
            read_score(bad)

    def test_velocity(self) -> None:
        read_score("T1 instrument=piano C4/1/1 E4/1/127")
        for invalid in ("", "0", "128", "80abc", "80.5", "80/1"):
            with self.subTest(invalid=invalid), self.assertRaisesRegex(ValueError, "velocity"):
                read_score(f"T1 instrument=piano C4/1/{invalid}")

    def test_default_engine_is_spessasynth(self) -> None:
        song = read_score("T1 instrument=piano C4/1 E4/1 G4/2")
        self.assertEqual(song["engine"], "spessasynth")

    def test_cli_check_and_info(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            score_path = Path(tmp) / "test.noteflow"
            score_path.write_text(VALID_SCORE, encoding="utf-8")

            out = StringIO()
            with redirect_stdout(out):
                code = cli.main(["check", str(score_path)])
            self.assertEqual(code, 0)
            self.assertIn("OK", out.getvalue())

            info_out = StringIO()
            with redirect_stdout(info_out):
                code = cli.main(["info", str(score_path)])
            self.assertEqual(code, 0)
            self.assertIn("Test Groove", info_out.getvalue())
            self.assertIn("flute", info_out.getvalue())


if __name__ == "__main__":
    unittest.main()

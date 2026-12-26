import json
import sys
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from audio.web_zip import export_voice_zip


class TestVoicePack(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        intake = self.root / "intake"
        intake.mkdir()
        (intake / "brief.json").write_text('{"slug": "demo"}')
        (intake / "source.md").write_text("not for upload")
        self.script = intake / "narration.json"
        self.line = "So why is probability useful?"
        self.row = dict(id="s01", kind="question", tts=self.line, zh="概率有什么用？",
                        segments=[dict(en=self.line, zh="概率有什么用？")])

    def test_verbatim_voice_only(self):
        self.script.write_text(json.dumps([self.row, dict(self.row, id="s02")]))
        with ZipFile(export_voice_zip(self.root)) as z:
            self.assertEqual(z.namelist(), ["GEMINI_TASK_MODE_PROMPT.txt", "tts_style_prompt.txt",
                                             "tts_by_scene/s01.txt", "tts_by_scene/s02.txt"])
            self.assertEqual(z.read("tts_by_scene/s01.txt").decode(), self.line)
            self.assertIn(b"web-tts/raw/<id>.wav", z.read("GEMINI_TASK_MODE_PROMPT.txt"))
        self.assertFalse((self.root / "intake/voice-manifest.json").exists())

    def test_block_before_writing(self):
        for rows in ([], [self.row, self.row], [dict(self.row, id="../bad")],
                     [dict(self.row, tts="Unmatched words?")], [dict(self.row, segments=[])]):
            with self.subTest(rows=rows):
                self.script.write_text(json.dumps(rows))
                with self.assertRaises(ValueError):
                    export_voice_zip(self.root)
                self.assertFalse((self.root / "audio").exists())

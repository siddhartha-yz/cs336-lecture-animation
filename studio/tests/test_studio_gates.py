#!/usr/bin/env python3
"""Regression & Anti-Recurrence Unit Test Suite for True 3B1B Studio."""
from __future__ import annotations

import json
import math
import re
import struct
import sys
import tempfile
import unittest
import wave
from pathlib import Path

STUDIO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(STUDIO_ROOT))

from audio.align_local import heal_whisper_collapses  # noqa: E402
from checks.check_review_signoff import record_review_signoff, verify_review_signoff  # noqa: E402
from checks.check_static import check_project_static  # noqa: E402
from checks.check_subtitles_wav import check_subtitles_and_wav  # noqa: E402


def _write_test_wav(path: Path, segments: list[tuple[float, float, bool]], sr: int = 16000) -> None:
    """Create a 16-bit mono WAV with loud 440Hz tone (voiced) or digital silence."""
    total_sec = max(e for _, e, _ in segments)
    n = int(round(total_sec * sr))
    buf = [0] * n
    for t0, t1, voiced in segments:
        if not voiced:
            continue
        i0 = max(0, int(round(t0 * sr)))
        i1 = min(n, int(round(t1 * sr)))
        for i in range(i0, i1):
            buf[i] = int(9000 * math.sin(2.0 * math.pi * 440.0 * i / sr))
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(struct.pack(f"<{n}h", *buf))


def _make_minimal_project(root: Path, *, mode: str = "web-import", include_segments: bool = True, use_bt: bool = False) -> Path:
    pdir = root / "demo-ep"
    intake = pdir / "intake"
    act1 = pdir / "acts" / "act1"
    intake.mkdir(parents=True, exist_ok=True)
    act1.mkdir(parents=True, exist_ok=True)

    tts = "By the square root of twelve. Notice two beautiful sanity checks today."
    zh = "除以根号十二。请留意今天的两项直觉检验。"
    words_list = re.findall(r"[A-Za-z0-9']+", tts)
    # 0.0..2.0 speech S1 | 2.0..2.8 silence | 2.8..5.0 speech S2
    wt_words = []
    for idx, w in enumerate(words_list):
        if idx < 6:
            st = round(0.1 + idx * 0.30, 3)
            en = round(st + 0.25, 3)
        else:
            st = round(2.85 + (idx - 6) * 0.30, 3)
            en = round(st + 0.25, 3)
        wt_words.append({"word": w, "start": st, "end": en, "frame": int(round(st * 60))})

    item: dict = {
        "id": "s01_demo",
        "act": 1,
        "kind": "body",
        "title": "Demo Scene",
        "tts": tts,
        "zh": zh,
    }
    if include_segments:
        item["segments"] = [
            {"en": "By the square root of twelve.", "zh": "除以根号十二。"},
            {"en": "Notice two beautiful sanity checks today.", "zh": "请留意今天的两项直觉检验。"},
        ]

    (intake / "brief.json").write_text(json.dumps({"slug": "demo-ep", "title": "Demo", "acts": 1, "fps": 60}), encoding="utf-8")
    (intake / "storyboard.md").write_text("# Storyboard\n", encoding="utf-8")
    (intake / "narration.json").write_text(json.dumps([item], ensure_ascii=False), encoding="utf-8")
    (intake / "voice-manifest.json").write_text(
        json.dumps(
            {
                "mode": mode,
                "fps": 60,
                "cues": [{"id": "s01_demo", "act": 1, "kind": "body", "frames": 360, "speechFrames": 320, "holdFrames": 0}],
            }
        ),
        encoding="utf-8",
    )
    (intake / "word-timings.json").write_text(
        json.dumps({"s01_demo": {"source": "local:faster-whisper:small.en", "duration_sec": 5.33, "words": wt_words}}),
        encoding="utf-8",
    )
    (act1 / "cut.json").write_text(
        json.dumps({"act": 1, "title": "Act 1", "fps": 60, "scenes": [{"id": "s01_demo", "kind": "body", "frames": 360, "holdFrames": 0}]}),
        encoding="utf-8",
    )
    timing_expr = "const u = clamp(b.t * 2);" if use_bt else "const u = onAt(b, 171, 48);"
    (act1 / "scenes.ts").write_text(
        f"export const SCENES = {{ s01_demo: (g: any, b: any) => {{ {timing_expr} return u; }} }};\n",
        encoding="utf-8",
    )
    _write_test_wav(
        pdir / "audio" / "cues" / "s01_demo.wav",
        [(0.0, 2.0, True), (2.0, 2.8, False), (2.8, 5.2, True), (5.2, 6.0, False)],
    )
    return pdir


class TestStudioAntiRecurrenceGates(unittest.TestCase):
    def test_draw_ts_uses_adaptive_2x_supersampling(self) -> None:
        src = (STUDIO_ROOT / "core" / "draw.ts").read_text(encoding="utf-8")
        self.assertNotIn("const TEXT_BAKE_SIZE=128", src, "Fixed 128px text bake causes 6x-8x downscale aliasing")
        self.assertIn("function pickTextBakeSize", src)

    def test_tex_ts_renders_glow_in_positive_screen_space(self) -> None:
        src = (STUDIO_ROOT / "core" / "tex.ts").read_text(encoding="utf-8")
        self.assertIn("function getScreenGlyphs", src)
        self.assertIn("const path = new Path2D();", src, "Each glyph must use a fresh Path2D to avoid @napi-rs/canvas addPath connecting hairlines")
        self.assertIn("path.addPath(", src, "LaTeX shadowBlur under negative-Y/micro-scale CTM clips to glyph bboxes")

    def test_render_native_uses_cq16_and_engine_salt(self) -> None:
        src = (STUDIO_ROOT / "core" / "render_native.mjs").read_text(encoding="utf-8")
        self.assertIn("'-cq', '16'", src)
        self.assertIn("'-spatial-aq', '1'", src)
        self.assertIn("draw.ts", src)
        self.assertIn("tex.ts", src)
        self.assertIn("paper-texture.ts", src)

    def test_static_gate_requires_explicit_segments_and_bans_bt(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            p_ok = _make_minimal_project(Path(td) / "ok", include_segments=True, use_bt=False)
            self.assertEqual(check_project_static(p_ok), [])

            p_noseg = _make_minimal_project(Path(td) / "noseg", include_segments=False, use_bt=False)
            errs = check_project_static(p_noseg)
            self.assertTrue(any("[SUB-SEGMENTS-MISSING]" in e for e in errs), errs)

            p_bt = _make_minimal_project(Path(td) / "bt", include_segments=True, use_bt=True)
            errs_bt = check_project_static(p_bt)
            self.assertTrue(any("[V4-NO-BT-TIMING]" in e for e in errs_bt), errs_bt)

    def test_whisper_collapse_healer_and_wav_rms_gate(self) -> None:
        # Reproduce the exact mit6041-l08 s16 10-word Whisper collapse across an 0.80s inter-sentence silence!
        import numpy as np

        sr = 16000
        audio = np.zeros(int(6.0 * sr), dtype=np.float32)
        t = np.arange(int(2.0 * sr)) / sr
        audio[: int(2.0 * sr)] = 0.25 * np.sin(2 * np.pi * 440 * t)
        t2 = np.arange(int(2.4 * sr)) / sr
        audio[int(2.8 * sr) : int(5.2 * sr)] = 0.25 * np.sin(2 * np.pi * 440 * t2)

        tts = "By the square root of twelve. Notice two beautiful sanity checks today."
        # Collapsed timestamps: 'By' stretched 0.1..3.2s, next 9 words crammed into 3.2..3.5s!
        collapsed = [
            {"word": "By", "start": 0.10, "end": 3.20, "frame": 6},
            {"word": "the", "start": 3.20, "end": 3.22, "frame": 192},
            {"word": "square", "start": 3.22, "end": 3.26, "frame": 193},
            {"word": "root", "start": 3.26, "end": 3.29, "frame": 196},
            {"word": "of", "start": 3.29, "end": 3.31, "frame": 197},
            {"word": "twelve", "start": 3.31, "end": 3.35, "frame": 199},
            {"word": "Notice", "start": 3.35, "end": 3.39, "frame": 201},
            {"word": "two", "start": 3.39, "end": 3.42, "frame": 203},
            {"word": "beautiful", "start": 3.42, "end": 3.47, "frame": 205},
            {"word": "sanity", "start": 3.47, "end": 3.51, "frame": 208},
            {"word": "checks", "start": 3.51, "end": 4.20, "frame": 211},
            {"word": "today", "start": 4.25, "end": 5.00, "frame": 255},
        ]

        # 1. Verify WAV RMS gate CATCHES the unhealed collapse!
        with tempfile.TemporaryDirectory() as td:
            p = _make_minimal_project(Path(td))
            wt_p = p / "intake" / "word-timings.json"
            wt_p.write_text(
                json.dumps({"s01_demo": {"source": "local:faster-whisper:small.en", "duration_sec": 5.33, "words": collapsed}}),
                encoding="utf-8",
            )
            errs, _ = check_subtitles_and_wav(p)
            self.assertTrue(any("[WORD-CLOCK-COLLAPSE]" in e for e in errs), errs)
            self.assertTrue(any("[SUB-WAV-DRIFT]" in e for e in errs), errs)

            # 2. Verify align_local.heal_whisper_collapses HEALS it across the real 2.0..2.8s silence!
            healed, n_healed = heal_whisper_collapses([dict(x) for x in collapsed], audio, tts, 5.33)
            self.assertGreaterEqual(n_healed, 1)
            self.assertLessEqual(healed[5]["end"], 2.05)  # "twelve." ends cleanly at silence start
            self.assertGreaterEqual(healed[6]["start"], 2.75)  # "Notice" begins cleanly at silence end

            wt_p.write_text(
                json.dumps({"s01_demo": {"source": "local:faster-whisper:small.en", "duration_sec": 5.33, "words": healed}}),
                encoding="utf-8",
            )
            errs_after, _ = check_subtitles_and_wav(p)
            self.assertEqual(errs_after, [], f"Expected 0 errors after healing, got: {errs_after}")

    def test_wav_rms_gate_catches_onset_and_offset_drift(self) -> None:
        """Anti-recurrence regression test for mit6041-l09 s33 (+5.90s duplicate TTS tail) and onset lag."""
        import numpy as np

        # 1. Unaligned trailing speech / duplicate TTS sentence (like mit6041-l09 s33):
        #    WAV has speech up to 11.2s (duplicate tail at 6.2..11.2s), while word-timings stop at 5.0s!
        with tempfile.TemporaryDirectory() as td:
            p_tail = _make_minimal_project(Path(td) / "tail")
            _write_test_wav(
                p_tail / "audio" / "cues" / "s01_demo.wav",
                [
                    (0.0, 2.0, True),
                    (2.0, 2.8, False),
                    (2.8, 5.2, True),
                    (5.2, 6.0, False),
                    (6.0, 11.2, True),  # hallucinated duplicate sentence in WAV!
                    (11.2, 11.8, False),
                ],
            )
            errs_tail, _ = check_subtitles_and_wav(p_tail)
            self.assertTrue(any("[SUB-OFFSET-DRIFT]" in e for e in errs_tail), errs_tail)

            # 2. Delayed first subtitle onset (WAV speech begins at 0.05s, first cue starts at 1.40s)
            p_lead = _make_minimal_project(Path(td) / "lead")
            wt_p = p_lead / "intake" / "word-timings.json"
            wt_data = json.loads(wt_p.read_text(encoding="utf-8"))
            words = wt_data["s01_demo"]["words"]
            # Cram opening words late at 1.40s while WAV starts voicing at 0.05s
            words[0]["start"], words[0]["end"], words[0]["frame"] = 1.40, 1.44, 84
            words[1]["start"], words[1]["end"], words[1]["frame"] = 1.44, 1.50, 86
            words[2]["start"], words[2]["end"], words[2]["frame"] = 1.50, 1.62, 90
            words[3]["start"], words[3]["end"], words[3]["frame"] = 1.62, 1.72, 97
            words[4]["start"], words[4]["end"], words[4]["frame"] = 1.72, 1.82, 103
            words[5]["start"], words[5]["end"], words[5]["frame"] = 1.82, 1.98, 109
            wt_p.write_text(json.dumps(wt_data), encoding="utf-8")
            errs_lead, _ = check_subtitles_and_wav(p_lead)
            self.assertTrue(any("[SUB-ONSET-DRIFT]" in e for e in errs_lead), errs_lead)

            # 3. Verify heal_whisper_collapses pulls leading onset lag back to real WAV speech onset!
            sr = 16000
            audio = np.zeros(int(6.0 * sr), dtype=np.float32)
            t1 = np.arange(int(2.0 * sr)) / sr
            audio[: int(2.0 * sr)] = 0.25 * np.sin(2 * np.pi * 440 * t1)
            t2 = np.arange(int(2.4 * sr)) / sr
            audio[int(2.8 * sr) : int(5.2 * sr)] = 0.25 * np.sin(2 * np.pi * 440 * t2)
            tts = "By the square root of twelve. Notice two beautiful sanity checks today."
            healed, n_healed = heal_whisper_collapses([dict(x) for x in words], audio, tts, 5.33)
            self.assertGreaterEqual(n_healed, 1)
            self.assertLessEqual(healed[0]["start"], 0.15)
            wt_data["s01_demo"]["words"] = healed
            wt_p.write_text(json.dumps(wt_data), encoding="utf-8")
            errs_healed, _ = check_subtitles_and_wav(p_lead)
            self.assertEqual(errs_healed, [], f"Expected 0 errors after onset healing, got: {errs_healed}")

    def test_review_signoff_tamper_detection(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            p = _make_minimal_project(Path(td))
            # Fails before sign-off exists
            errs_missing = verify_review_signoff(p)
            self.assertTrue(any("[REVIEW-MISSING]" in e for e in errs_missing))

            # Rejects bogus/self session IDs
            with self.assertRaises(ValueError):
                record_review_signoff(p, "self", "fake")

            # Valid independent subagent sign-off passes
            record_review_signoff(p, "360ef028-d493-42c7-9f43-d52a8682230f", "Verified all 4 audits.")
            self.assertEqual(verify_review_signoff(p), [])

            # Mutating EVEN ONE BYTE in scenes.ts invalidates sign-off!
            sc = p / "acts" / "act1" / "scenes.ts"
            sc.write_text(sc.read_text(encoding="utf-8") + "// post-review edit\n", encoding="utf-8")
            errs_stale = verify_review_signoff(p)
            self.assertTrue(any("[REVIEW-STALE]" in e for e in errs_stale), errs_stale)


if __name__ == "__main__":
    unittest.main()

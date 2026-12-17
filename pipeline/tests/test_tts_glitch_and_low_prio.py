import json
import math
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "pipeline"))

import act_audio  # noqa: E402
import render_host  # noqa: E402


def _make_speech_tone(sec: float, sr: int = act_audio.RATE_HZ, amp: int = 8000) -> list[int]:
    n = int(round(sec * sr))
    return [int(amp * math.sin(2.0 * math.pi * 220.0 * i / sr)) for i in range(n)]


def _make_silence(sec: float, sr: int = act_audio.RATE_HZ) -> list[int]:
    return [0] * int(round(sec * sr))


class TestTtsGlitchGateAndLowPrio(unittest.TestCase):
    def test_detect_mid_cue_silence_catches_codec_collapse(self):
        # 2.0s speech + 1.8s dropout + 2.0s speech -> should detect ~1.8s dropout at ~2.0s
        samples = _make_speech_tone(2.0) + _make_silence(1.8) + _make_speech_tone(2.0)
        dur_s, at_s = act_audio.detect_mid_cue_silence(samples)
        self.assertGreaterEqual(dur_s, 1.75)
        self.assertLessEqual(dur_s, 1.90)
        self.assertGreaterEqual(at_s, 1.90)
        self.assertLessEqual(at_s, 2.15)

    def test_detect_mid_cue_silence_ignores_clean_pauses_and_edges(self):
        # 0.8s edge silence + 2.0s speech + 0.55s natural pause + 2.0s speech + 0.8s edge silence
        samples = (
            _make_silence(0.8)
            + _make_speech_tone(2.0)
            + _make_silence(0.55)
            + _make_speech_tone(2.0)
            + _make_silence(0.8)
        )
        dur_s, _ = act_audio.detect_mid_cue_silence(samples)
        self.assertLess(dur_s, 0.70)

    def test_verify_act_boundaries_blocks_mid_cue_tts_glitch(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            idir = root / "intake" / "demo-l01"
            vdir = root / "local" / "voice" / "demo-l01"
            idir.mkdir(parents=True)
            (vdir / "cues").mkdir(parents=True)

            (idir / "brief.json").write_text(json.dumps({"act_scene_counts": [1]}), encoding="utf-8")
            (idir / "narration.json").write_text(
                json.dumps([{"id": "glitch_cue", "act": 1, "kind": "prose", "tts": "Hello world test sentence."}]),
                encoding="utf-8",
            )
            bad_samples = _make_silence(0.2) + _make_speech_tone(2.0) + _make_silence(1.85) + _make_speech_tone(2.0) + _make_silence(0.2)
            act_audio.write_mono_wav_samples(bad_samples, vdir / "cues" / "glitch_cue.wav")
            (vdir / "voice-manifest.json").write_text(
                json.dumps({
                    "cues": [{
                        "id": "glitch_cue",
                        "act": 1,
                        "kind": "prose",
                        "wav": "cues/glitch_cue.wav",
                        "seconds": len(bad_samples) / act_audio.RATE_HZ,
                        "frames": int(round(len(bad_samples) / act_audio.SAMPLES_PER_FRAME)),
                    }]
                }),
                encoding="utf-8",
            )
            rep = act_audio.verify_act_boundaries("demo-l01", voice_dir=vdir, intake_dir=idir, root=root)
            self.assertFalse(rep["ok"])
            self.assertTrue(any("[TTS-GLITCH-SILENCE]" in e for e in rep["errors"]), rep["errors"])

    def test_render_host_low_priority_prefix(self):
        self.assertEqual(render_host.build_low_priority_prefix(False), [])
        pref = render_host.build_low_priority_prefix(
            True, has_systemd_scope=True, has_nice=True, has_ionice=True
        )
        self.assertIn("MemorySwapMax=0", pref)
        self.assertIn("CPUWeight=15", pref)
        self.assertIn("nice", pref)
        self.assertIn("ionice", pref)
        pref_no_sd = render_host.build_low_priority_prefix(
            True, has_systemd_scope=False, has_nice=True, has_ionice=True
        )
        self.assertEqual(pref_no_sd, ["nice", "-n", "19", "ionice", "-c", "3"])


if __name__ == "__main__":
    unittest.main()

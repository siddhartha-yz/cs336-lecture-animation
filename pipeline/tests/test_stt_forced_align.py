import json
import math
from pathlib import Path
import struct
import sys
import tempfile
import unittest
import wave

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import act_audio
import check_guardrails
import cloud_align
import drive_folder
import scaffold_40m


def _tone(sr: int, dur_s: float, freq: float = 240.0, amp: float = 0.28) -> list[int]:
    n = int(round(sr * dur_s))
    return [int(round(32767.0 * amp * math.sin(2.0 * math.pi * freq * i / sr))) for i in range(n)]


def _sil(sr: int, dur_s: float) -> list[int]:
    return [0] * int(round(sr * dur_s))


def _write_wav(path: Path, samples: list[int], sr: int = 16000) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(struct.pack(f"<{len(samples)}h", *samples))


class SttForcedAlignTests(unittest.TestCase):
    def test_stt_word_alignment_normalization_and_interpolation(self):
        tts = "MiniMax M4 delivers 2.74T parameters on 950DT at barely 0.13 times FP4."
        pairs = cloud_align.tokenize_tts_words_with_punct(tts)
        words = [w for w, _ in pairs]
        self.assertIn("2.74T", words)
        self.assertIn("950DT", words)
        self.assertIn("0.13", words)

        # Simulate STT output: compound merged ("minimaxm4"), split decimal/acronym, and one dropped word ("barely")
        stt_words = [
            {"word": "minimaxm4", "start_s": 0.20, "end_s": 0.90},
            {"word": "delivers", "start_s": 0.95, "end_s": 1.40},
            {"word": "2.74", "start_s": 1.45, "end_s": 2.00},
            {"word": "trillion", "start_s": 2.00, "end_s": 2.45},
            {"word": "parameters", "start_s": 2.50, "end_s": 3.10},
            {"word": "on", "start_s": 3.15, "end_s": 3.30},
            {"word": "950", "start_s": 3.35, "end_s": 3.90},
            {"word": "DT", "start_s": 3.90, "end_s": 4.30},
            {"word": "at", "start_s": 4.35, "end_s": 4.50},
            # "barely" omitted by STT -> must be interpolated monotonically between 4.50s and 5.10s
            {"word": "zero", "start_s": 5.10, "end_s": 5.35},
            {"word": "point", "start_s": 5.35, "end_s": 5.60},
            {"word": "one", "start_s": 5.60, "end_s": 5.80},
            {"word": "three", "start_s": 5.80, "end_s": 6.10},
            {"word": "times", "start_s": 6.15, "end_s": 6.50},
            {"word": "FP", "start_s": 6.55, "end_s": 6.80},
            {"word": "4", "start_s": 6.80, "end_s": 7.10},
        ]
        frames = 480  # 8.0s @ 60fps
        env = [0.5] * frames
        aligned = cloud_align.align_stt_words_to_tts(words, stt_words, frames, env=env, fps=60)
        self.assertEqual(len(aligned), len(words))
        by_w = {w["word"]: w for w in aligned}

        # Check multi-STT compound anchors
        self.assertTrue(by_w["2.74T"]["anchored"])
        self.assertAlmostEqual(by_w["2.74T"]["frame"] / 60.0, 1.45, delta=0.05)
        self.assertAlmostEqual(by_w["2.74T"]["end_frame"] / 60.0, 2.45, delta=0.05)
        self.assertTrue(by_w["950DT"]["anchored"])
        self.assertAlmostEqual(by_w["950DT"]["frame"] / 60.0, 3.35, delta=0.05)
        self.assertAlmostEqual(by_w["950DT"]["end_frame"] / 60.0, 4.30, delta=0.05)
        self.assertTrue(by_w["0.13"]["anchored"])
        self.assertAlmostEqual(by_w["0.13"]["frame"] / 60.0, 5.10, delta=0.05)
        self.assertAlmostEqual(by_w["0.13"]["end_frame"] / 60.0, 6.10, delta=0.05)
        self.assertTrue(by_w["FP4"]["anchored"])
        self.assertAlmostEqual(by_w["FP4"]["end_frame"] / 60.0, 7.10, delta=0.05)

        # Check interpolated missing word ("barely") sits cleanly between "at" and "0.13"
        self.assertFalse(by_w["barely"]["anchored"])
        self.assertGreaterEqual(by_w["barely"]["frame"], by_w["at"]["end_frame"])
        self.assertLessEqual(by_w["barely"]["end_frame"], by_w["0.13"]["frame"])

        # Strict monotonicity
        for k in range(1, len(aligned)):
            self.assertGreaterEqual(aligned[k]["frame"], aligned[k - 1]["frame"])

    def test_stt_tail_continuation_and_overlap_dedup(self):
        sr = 16000
        # 24s WAV: speech [0.2..10.0], long pause [10.0..12.0], speech [12.0..23.2], tail sil [23.2..24.0]
        samples = _sil(sr, 0.2) + _tone(sr, 9.8) + _sil(sr, 2.0) + _tone(sr, 11.2) + _sil(sr, 0.8)
        with tempfile.TemporaryDirectory() as tmp:
            wav_p = Path(tmp) / "long_pause.wav"
            _write_wav(wav_p, samples, sr=sr)

            calls: list[float] = []

            def fake_stt(pcm: bytes, sr_hz: int, phrases=None):
                dur = len(pcm) / 2.0 / sr_hz
                calls.append(round(dur, 2))
                if len(calls) == 1:
                    # Simulate GCP STT stopping early at the 10s pause!
                    return [
                        {"word": "First", "start_s": 0.25, "end_s": 0.70},
                        {"word": "clause", "start_s": 0.75, "end_s": 1.30},
                        {"word": "stops", "start_s": 9.30, "end_s": 9.95},
                    ]
                # Second call slices from [9.55s .. 24.0s] -> dur ~14.45s; includes duplicate "stops" at 0.05..0.40s
                return [
                    {"word": "stops", "start_s": 0.05, "end_s": 0.40},
                    {"word": "Second", "start_s": 2.50, "end_s": 3.00},
                    {"word": "half", "start_s": 3.05, "end_s": 3.60},
                    {"word": "finishes", "start_s": 12.90, "end_s": 13.60},
                ]

            words = cloud_align.transcribe_wav_gcp_stt(wav_p, stt_call_fn=fake_stt)
            self.assertEqual(len(calls), 2, f"Expected 2 STT calls (initial + tail continuation), got {calls}")
            toks = [w["word"] for w in words]
            self.assertEqual(toks, ["First", "clause", "stops", "Second", "half", "finishes"])
            self.assertGreater(words[-1]["end_s"], 22.5)

    def test_stage2_en_zh_mapping_and_stage3_valley_snap_end_to_end(self):
        sr = 16000
        # 10s WAV with crisp silence valley at [4.80..5.20s] (mid = 5.00s = 300f)
        samples = _sil(sr, 0.25) + _tone(sr, 4.55) + _sil(sr, 0.40) + _tone(sr, 4.40) + _sil(sr, 0.40)
        tts = "Hardware sets the ceiling, and software hunts the gap. Memory bandwidth decides the real speed."
        sub = "硬件决定上限，软件追赶差距。显存带宽决定了真实速度。"

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            idir = root / "intake" / "demo-l01"
            vdir = root / "local" / "voice" / "demo-l01"
            (vdir / "cues").mkdir(parents=True)
            idir.mkdir(parents=True)
            wav_p = vdir / "cues" / "s01.wav"
            _write_wav(wav_p, samples, sr=sr)

            (idir / "narration.json").write_text(
                json.dumps([{"id": "s01", "kind": "prose", "tts": tts, "sub": sub}], ensure_ascii=False),
                encoding="utf-8",
            )
            (vdir / "voice-manifest.json").write_text(
                json.dumps({"fps": 60, "cues": [{"id": "s01", "act": 1, "frames": 600, "seconds": 10.0, "wav": "cues/s01.wav"}]}),
                encoding="utf-8",
            )

            # STT timestamps place end of sentence 1 ("gap") at 4.78s and start of sentence 2 ("Memory") at 5.22s
            stt_words = [
                {"word": "Hardware", "start_s": 0.28, "end_s": 0.80},
                {"word": "sets", "start_s": 0.82, "end_s": 1.15},
                {"word": "the", "start_s": 1.16, "end_s": 1.30},
                {"word": "ceiling", "start_s": 1.32, "end_s": 2.00},
                {"word": "and", "start_s": 2.15, "end_s": 2.35},
                {"word": "software", "start_s": 2.40, "end_s": 3.10},
                {"word": "hunts", "start_s": 3.15, "end_s": 3.70},
                {"word": "the", "start_s": 3.72, "end_s": 3.90},
                {"word": "gap", "start_s": 3.95, "end_s": 4.78},
                {"word": "Memory", "start_s": 5.22, "end_s": 5.85},
                {"word": "bandwidth", "start_s": 5.90, "end_s": 6.75},
                {"word": "decides", "start_s": 6.80, "end_s": 7.50},
                {"word": "the", "start_s": 7.52, "end_s": 7.75},
                {"word": "real", "start_s": 7.80, "end_s": 8.40},
                {"word": "speed", "start_s": 8.45, "end_s": 9.55},
            ]

            def fake_stt(pcm, sr_hz, phrases=None):
                return stt_words

            def fake_text_llm(prompt: str):
                # Chunks are ["硬件决定上限，软件追赶差距。", "显存带宽决定了真实速度。"]
                return {
                    "segments": [
                        {"idx": 0, "start_en_word": 0, "end_en_word": 8},
                        {"idx": 1, "start_en_word": 9, "end_en_word": 14},
                    ]
                }

            doc = cloud_align.build_word_timings(
                "demo-l01",
                mode="stt",
                root=root,
                stt_call_fn=fake_stt,
                text_call_fn=fake_text_llm,
            )
            self.assertEqual(doc["aligner"], "stt:gcp")
            cue = doc["cues"][0]
            subs = cue["sub_windows"]
            self.assertEqual("".join(w[2] for w in subs), sub)
            self.assertEqual(subs[-1][1], 600)
            self.assertTrue(all(w[2] == w[2].strip() for w in subs))
            # Boundary between chunk 0 and chunk 1 must snap right onto the 5.00s (300f) silence valley midpoint!
            self.assertAlmostEqual(subs[0][1] / 60.0, 5.00, delta=0.05)

            # Offline fallback test (no LLM) still locks sentence boundary cleanly
            pairs = cloud_align.tokenize_tts_words_with_punct(tts)
            fb_spans = cloud_align._fallback_map_zh_chunks_to_en_words(pairs, [w[2] for w in subs])
            self.assertEqual(fb_spans, [(0, 8), (9, 14)])

    def test_act_audio_stt_split_and_verify_stt_catches_miscut(self):
        sr = 48000
        # Two cues in one continuous act WAV (total 10.0s):
        # Cue 1 actually spans [0.0..6.0s] (with internal pause at 3.5..3.9s and real cue boundary pause at 5.8..6.2s)
        # Cue 2 actually spans [6.0..10.0s]
        samples = (
            _sil(sr, 0.2) + _tone(sr, 3.3) + _sil(sr, 0.4) + _tone(sr, 1.9)
            + _sil(sr, 0.4) + _tone(sr, 3.5) + _sil(sr, 0.3)
        )
        cues = [
            {
                "id": "s01",
                "kind": "prose",
                "tts": "First sentence states the baseline. Barely zero point one three on paper.",
                "sub": "第一句说明基线。纸面上只有零点一三。",
            },
            {
                "id": "s02",
                "kind": "prose",
                "tts": "Now flip the hardware lens completely around.",
                "sub": "现在把硬件视角彻底翻转过来。",
            },
        ]
        # Ground-truth word timeline in act1.wav
        act_stt_words = [
            {"word": "First", "start_s": 0.25, "end_s": 0.70},
            {"word": "sentence", "start_s": 0.75, "end_s": 1.40},
            {"word": "states", "start_s": 1.45, "end_s": 2.00},
            {"word": "the", "start_s": 2.05, "end_s": 2.30},
            {"word": "baseline", "start_s": 2.35, "end_s": 3.45},
            {"word": "Barely", "start_s": 3.95, "end_s": 4.30},
            {"word": "zero", "start_s": 4.35, "end_s": 4.60},
            {"word": "point", "start_s": 4.62, "end_s": 4.85},
            {"word": "one", "start_s": 4.88, "end_s": 5.05},
            {"word": "three", "start_s": 5.08, "end_s": 5.30},
            {"word": "on", "start_s": 5.32, "end_s": 5.48},
            {"word": "paper", "start_s": 5.50, "end_s": 5.78},
            {"word": "Now", "start_s": 6.22, "end_s": 6.60},
            {"word": "flip", "start_s": 6.65, "end_s": 7.10},
            {"word": "the", "start_s": 7.12, "end_s": 7.35},
            {"word": "hardware", "start_s": 7.40, "end_s": 8.10},
            {"word": "lens", "start_s": 8.15, "end_s": 8.60},
            {"word": "completely", "start_s": 8.65, "end_s": 9.20},
            {"word": "around", "start_s": 9.25, "end_s": 9.65},
        ]

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            idir = root / "intake" / "demo-l01"
            vdir = root / "local" / "voice" / "demo-l01"
            idir.mkdir(parents=True)
            vdir.mkdir(parents=True)
            (idir / "brief.json").write_text(json.dumps({"id": "demo-l01", "acts": 1, "scenes_per_act": 2}), encoding="utf-8")
            (idir / "narration.json").write_text(json.dumps(cues, ensure_ascii=False), encoding="utf-8")

            raw_wav = root / "act1_raw.wav"
            _write_wav(raw_wav, samples, sr=sr)

            # 1) Test STT-guided whole-act split lands right at 6.00s (NOT the 3.70s internal pause!)
            recs, _ = act_audio.split_act_wav_stt(
                raw_wav, cues, vdir, act_no=1,
                stt_call_fn=lambda pcm, sr_hz, phrases=None: act_stt_words,
            )
            self.assertAlmostEqual(recs[0]["seconds"], 6.0, delta=0.15)
            self.assertAlmostEqual(recs[1]["seconds"], 4.0, delta=0.15)
            act_audio._update_voice_manifest(vdir, cues, recs, slug="demo-l01")

            # Verify --verify-stt PASSES on clean STT-split cues
            def _slice_words_for_pcm(pcm, sr_hz, phrases=None):
                dur = len(pcm) / 2.0 / sr_hz
                if abs(dur - recs[0]["seconds"]) < 0.2:
                    return [w for w in act_stt_words if w["end_s"] <= recs[0]["seconds"] + 0.05]
                off = recs[0]["seconds"]
                return [
                    {"word": w["word"], "start_s": w["start_s"] - off, "end_s": w["end_s"] - off}
                    for w in act_stt_words if w["start_s"] >= off - 0.05
                ]

            rep_ok = act_audio.verify_act_boundaries(
                "demo-l01", voice_dir=vdir, intake_dir=idir, root=root, verify_stt=True, stt_call_fn=_slice_words_for_pcm
            )
            self.assertTrue(rep_ok["ok"], f"Expected PASS, got {rep_ok['errors']}")

            # 2) Simulate the #03->#04 mis-cut bug: cut at 3.70s so "Barely zero point one three on paper" lands in s02!
            bad_cut = 3.70
            act_audio.reslice_boundary("demo-l01", 1, "s01", bad_cut, voice_dir=vdir, intake_dir=idir, root=root)
            vm_bad = json.loads((vdir / "voice-manifest.json").read_text(encoding="utf-8"))
            cut_bad_s = vm_bad["cues"][0]["seconds"]

            # Pure acoustic check misses it (because 3.70s is a silence valley!)
            rep_acoustic = act_audio.verify_act_boundaries(
                "demo-l01", voice_dir=vdir, intake_dir=idir, root=root, verify_stt=False
            )
            self.assertTrue(rep_acoustic["ok"])

            # --verify-stt MUST catch [STT-MISCUT] and suggest moving boundary by ~+2.30s back to ~6.00s!
            def _slice_bad_words(pcm, sr_hz, phrases=None):
                dur = len(pcm) / 2.0 / sr_hz
                if abs(dur - cut_bad_s) < 0.2:
                    return [w for w in act_stt_words if w["end_s"] <= cut_bad_s + 0.05]
                return [
                    {"word": w["word"], "start_s": max(0.0, w["start_s"] - cut_bad_s), "end_s": max(0.0, w["end_s"] - cut_bad_s)}
                    for w in act_stt_words if w["start_s"] >= cut_bad_s - 0.05
                ]

            rep_bad = act_audio.verify_act_boundaries(
                "demo-l01", voice_dir=vdir, intake_dir=idir, root=root, verify_stt=True, stt_call_fn=_slice_bad_words
            )
            self.assertFalse(rep_bad["ok"])
            self.assertTrue(any("[STT-MISCUT]" in e for e in rep_bad["errors"]), rep_bad["errors"])
            s02_diag = rep_bad["stt_checks"]["act1"][1]
            self.assertIsNotNone(s02_diag.get("suggested_cut_sec"))
            self.assertAlmostEqual(s02_diag["suggested_cut_sec"], 6.0, delta=0.25)

    def test_sync_captions_preserves_custom_chunks_rebinds_multiword_beats_and_guardrail_sync(self):
        with tempfile.TemporaryDirectory() as tmp:
            wt = Path(tmp)
            idir = wt / "intake" / "demo-l01"
            lec_dir = wt / "lectures" / "demo-l01"
            act1_dir = lec_dir / "src" / "acts" / "act1"
            data_dir = lec_dir / "src" / "data"
            idir.mkdir(parents=True)
            act1_dir.mkdir(parents=True)
            data_dir.mkdir(parents=True)

            tts = "MiniMax M4 runs fast. Hardware limits real speed."
            sub = "模型跑得很快，算力受限。硬件决定真实速度。"
            (idir / "brief.json").write_text(json.dumps({"id": "demo-l01", "course": "demo", "acts": 1, "scenes_per_act": 1, "status": "ready"}), encoding="utf-8")
            (idir / "narration.json").write_text(json.dumps([{"id": "s01", "kind": "prose", "tts": tts, "sub": sub}], ensure_ascii=False), encoding="utf-8")

            # New high-precision stt:gcp word-timings (frames changed from 300 -> 360!)
            wt_doc = {
                "lecture": "demo-l01",
                "fps": 60,
                "aligner": "stt:gcp",
                "total_cues": 1,
                "total_frames": 360,
                "cues": [{
                    "id": "s01",
                    "frames": 360,
                    "speech_start_frame": 12,
                    "words": [
                        {"word": "MiniMax", "frame": 14, "end_frame": 50},
                        {"word": "M4", "frame": 52, "end_frame": 80},
                        {"word": "runs", "frame": 85, "end_frame": 115},
                        {"word": "fast", "frame": 120, "end_frame": 165},
                        {"word": "Hardware", "frame": 195, "end_frame": 240},
                        {"word": "limits", "frame": 245, "end_frame": 280},
                        {"word": "real", "frame": 285, "end_frame": 310},
                        {"word": "speed", "frame": 315, "end_frame": 350},
                    ],
                    "sub_windows": [
                        [12, 180, "模型跑得很快，算力受限。"],
                        [180, 360, "硬件决定真实速度。"],
                    ],
                }],
            }
            (idir / "word-timings.json").write_text(json.dumps(wt_doc, ensure_ascii=False), encoding="utf-8")
            (idir / "voice-manifest.json").write_text(
                json.dumps({"fps": 60, "cues": [{"id": "s01", "frames": 360, "seconds": 6.0, "wav": "cues/s01.wav"}]}),
                encoding="utf-8",
            )

            # Existing cut.json has custom polished 3-chunk captions (different from wt's 2 chunks!), drifted times, and multi-word beat "MiniMax M4"
            old_cut = {
                "title": "Demo",
                "lecture": 1,
                "fps": 60,
                "act": 1,
                "scenes": [{
                    "id": "s01",
                    "kind": "body",
                    "frames": 300,
                    "stableFrames": [140, 260],
                    "cues": {"m4": 90, "hw": 240, "speechEnd": 300},
                    "beats": [
                        {"cue": "m4", "word": "MiniMax M4", "wordFrame": 90, "kind": "highlight"},
                        {"cue": "hw", "word": "Hardware", "wordFrame": 240, "kind": "number"},
                    ],
                    "captions": [
                        [0, 60, "模型跑得很快，"],
                        [60, 110, "算力受限。"],   # 1.83s vs stt 3.00s -> 1.17s drift (>0.75s)!
                        [110, 300, "硬件决定真实速度。"],
                    ],
                }],
            }
            (act1_dir / "cut.json").write_text(json.dumps(old_cut, ensure_ascii=False, indent=2), encoding="utf-8")
            (data_dir / "cut.json").write_text(json.dumps({"title": "Demo", "lecture": 1, "fps": 60, "scenes": old_cut["scenes"]}, ensure_ascii=False, indent=2), encoding="utf-8")
            scenes_ts = act1_dir / "scenes.ts"
            ts_sentinel = "export const paintAct1 = () => {};\n"
            scenes_ts.write_text(ts_sentinel, encoding="utf-8")

            # Before sync: check_guardrails --strict-gold MUST flag [STT-SYNC] (> 0.75s drift at sentence end!)
            errs_before, _ = check_guardrails.check_cut_caption_coverage(lec_dir, intake_dir=idir, strict_gold=True)
            self.assertTrue(any("[STT-SYNC]" in e for e in errs_before), f"Expected [STT-SYNC] error, got {errs_before}")

            # Run sync_captions (preserving custom 3-chunk texts!)
            res = scaffold_40m.sync_captions("demo-l01", worktree_root=wt, use_llm=False)
            self.assertEqual(res["preserved_custom_chunks"], 1)
            self.assertEqual(res["frames_changed"], ["s01"])
            self.assertEqual(scenes_ts.read_text(encoding="utf-8"), ts_sentinel)  # 0 .ts changes

            synced_act = json.loads((act1_dir / "cut.json").read_text(encoding="utf-8"))
            synced_master = json.loads((data_dir / "cut.json").read_text(encoding="utf-8"))
            row = synced_act["scenes"][0]
            self.assertEqual(row, synced_master["scenes"][0])
            self.assertEqual(row["frames"], 360)
            self.assertEqual(row["cues"]["speechEnd"], 360)
            # Multi-word beat "MiniMax M4" bound cleanly to exact single word "MiniMax" @ frame 14
            self.assertEqual(row["beats"][0]["word"], "MiniMax")
            self.assertEqual(row["beats"][0]["wordFrame"], 14)
            self.assertEqual(row["cues"]["m4"], 14)
            self.assertEqual(row["beats"][1]["word"], "Hardware")
            self.assertEqual(row["beats"][1]["wordFrame"], 195)
            self.assertEqual(row["cues"]["hw"], 195)
            # Custom 3-chunk Chinese text preserved verbatim, sentence end locked to 180f, tail_gap=0!
            self.assertEqual([c[2] for c in row["captions"]], ["模型跑得很快，", "算力受限。", "硬件决定真实速度。"])
            self.assertEqual(row["captions"][1][1], 180)
            self.assertEqual(row["captions"][-1][1], 360)

            # After sync: check_guardrails --strict-gold passes with 0 errors!
            errs_after, _ = check_guardrails.check_cut_caption_coverage(lec_dir, intake_dir=idir, strict_gold=True)
            self.assertEqual(errs_after, [])

    def test_drive_folder_plain_text_output_parsing(self):
        self.assertEqual(drive_folder._parse_gdrive_output("Uploaded: 1CVHJIhT6lbcWvrVINeIAZ7jlHIb-AbKE")["id"], "1CVHJIhT6lbcWvrVINeIAZ7jlHIb-AbKE")
        self.assertEqual(drive_folder._parse_gdrive_output("Updated: 1AbCdEfGhIjKlMnOpQrSt")["id"], "1AbCdEfGhIjKlMnOpQrSt")
        self.assertEqual(drive_folder._parse_gdrive_output("Created folder: 1FolderId9876543210")["id"], "1FolderId9876543210")
        self.assertEqual(
            drive_folder._parse_gdrive_output("Done https://drive.google.com/file/d/1UrlFileId123456789/view")["id"],
            "1UrlFileId123456789",
        )
        self.assertEqual(drive_folder._parse_gdrive_output("1BareIdToken1234567890")["id"], "1BareIdToken1234567890")
        self.assertEqual(drive_folder._parse_gdrive_output('{"id": "1JsonId1234567"}')["id"], "1JsonId1234567")

        # End-to-end upload_or_update_master with plain-text gdrive mutate outputs
        with tempfile.TemporaryDirectory() as tmp:
            mp4 = Path(tmp) / "demo-l01-40m-full-bgm.mp4"
            mp4.write_bytes(b"fake-mp4")

            def fake_runner(cmd: list[str]):
                if cmd[1:3] == ["readonly", "search"]:
                    return []
                if cmd[1:3] == ["mutate", "mkdir"]:
                    return "Created folder: 1NewCourseFolderId999"
                if cmd[1:3] == ["readonly", "ls"]:
                    return []
                if cmd[1:3] == ["mutate", "upload"]:
                    return "Uploaded: 1NewMasterFileId888"
                raise AssertionError(f"Unexpected cmd: {cmd}")

            res = drive_folder.upload_or_update_master(mp4, slug_or_course="demo-l01", run_fn=fake_runner)
            self.assertEqual(res["action"], "uploaded")
            self.assertEqual(res["folder_id"], "1NewCourseFolderId999")
            self.assertEqual(res["file_id"], "1NewMasterFileId888")


if __name__ == "__main__":
    unittest.main()

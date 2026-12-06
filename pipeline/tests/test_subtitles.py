import json
import math
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import unittest
import wave

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import check_guardrails
import cloud_align
import drive_folder
import lecture
import render_host
import scaffold_40m
import subtitles


def _tone(sr: int, dur_s: float, freq: float = 240.0, amp: float = 0.25) -> list[int]:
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


class DecoupledSubtitlesTests(unittest.TestCase):
    def test_global_scene_clock_question_hold_extension_and_legacy_voice_dir_resolution(self):
        with tempfile.TemporaryDirectory() as tmp:
            wt = Path(tmp)
            idir = wt / "intake" / "l08"
            lec_dir = wt / "lectures" / "l08"
            (lec_dir / "src" / "data").mkdir(parents=True)
            (lec_dir / "scripts").mkdir(parents=True)
            idir.mkdir(parents=True)

            # Create two voice directories: stale 8-min `l08/` and real 40m `l08-40m-en/`
            v_stale = wt / "local" / "voice" / "l08"
            v_real = wt / "local" / "voice" / "l08-40m-en"
            (v_stale / "cues").mkdir(parents=True)
            (v_real / "cues").mkdir(parents=True)
            (v_stale / "voice-manifest.json").write_text(
                json.dumps({"fps": 60, "cues": [{"id": "old_8m", "frames": 120}]}),
                encoding="utf-8",
            )
            (v_real / "voice-manifest.json").write_text(
                json.dumps({"fps": 60, "cues": [{"id": "s01", "frames": 300}, {"id": "s02", "frames": 360}]}),
                encoding="utf-8",
            )
            _write_wav(v_real / "cues" / "s01.wav", _tone(16000, 5.0), sr=16000)
            _write_wav(v_real / "cues" / "s02.wav", _tone(16000, 6.0), sr=16000)
            (lec_dir / "scripts" / "render-40m-master.mjs").write_text(
                "const voice = '../../local/voice/l08-40m-en/acts';\n", encoding="utf-8"
            )

            (idir / "brief.json").write_text(json.dumps({"id": "l08", "acts": 1, "scenes_per_act": 2}), encoding="utf-8")
            (idir / "narration.json").write_text(
                json.dumps([
                    {"id": "s01", "kind": "question", "tts": "Why does memory bandwidth cap decoding speed?", "sub": ""},
                    {"id": "s02", "kind": "prose", "tts": "Because every token streams all active weights once.", "sub": ""},
                ]),
                encoding="utf-8",
            )
            (lec_dir / "src" / "data" / "cut.json").write_text(
                json.dumps({
                    "fps": 60,
                    "scenes": [
                        {"id": "s01", "kind": "question", "frames": 300, "holdFrames": 180, "captions": []},
                        {"id": "s02", "kind": "body", "frames": 360, "holdFrames": 90, "captions": []},
                    ],
                }),
                encoding="utf-8",
            )

            clock = subtitles.build_global_scene_clock("l08", worktree_root=wt)
            self.assertEqual(clock["voice_dir"], v_real.resolve())
            self.assertEqual(clock["total_frames"], 300 + 180 + 360 + 90)
            self.assertEqual(clock["scenes"][0]["start_ms"], 0)
            self.assertEqual(clock["scenes"][0]["picture_end_ms"], 8000)  # (300+180)/60 = 8.0s
            self.assertEqual(clock["scenes"][1]["start_ms"], 8000)
            self.assertEqual(clock["scenes"][1]["picture_end_ms"], 15500)  # 8.0 + (360+90)/60 = 15.5s

            # Question tail segment MUST extend across +3.0s holdFrames (to 8000ms)!
            s01 = clock["scenes"][0]
            words_s01 = [
                {"word": w, "frame": 10 + i * 35, "end_frame": 40 + i * 35}
                for i, (w, _) in enumerate(cloud_align.tokenize_tts_words_with_punct(s01["tts"]))
            ]
            segs = subtitles.segment_en_spoken_units(
                s01["id"], s01["tts"], words_s01, s01["frames"],
                scene_offset_frames=s01["start_frame"],
                hold_frames=s01["hold_frames"],
                is_question=True,
                fps=60,
            )
            self.assertEqual(len(segs), 1)
            self.assertTrue(segs[0]["is_question_tail"])
            self.assertEqual(segs[0]["end_ms"], 8000)

    def test_en_pause_segmentation_post_hoc_translation_and_srt_vtt_ass_export(self):
        sr = 16000
        # 12s WAV with clear pause at [5.6..6.1s] (mid 5.85s)
        samples = _sil(sr, 0.2) + _tone(sr, 5.4) + _sil(sr, 0.5) + _tone(sr, 5.4) + _sil(sr, 0.5)
        tts = (
            "Matrix units have scaled much faster than special-function units, "
            "and low-precision FP8 widens that gap even further. "
            "Setting head dimension to 256 balances SFU overhead cleanly."
        )
        pairs = cloud_align.tokenize_tts_words_with_punct(tts)
        n = len(pairs)
        # Distribute 0..17 in [0.25..5.55s], 18..n-1 in [6.15..11.45s]
        stt_words = []
        split_at = 18
        for i, (w, _) in enumerate(pairs):
            if i < split_at:
                t0 = 0.25 + (5.20 * i / split_at)
                t1 = 0.25 + (5.20 * (i + 1) / split_at) - 0.03
            else:
                j = i - split_at
                rem = max(1, n - split_at)
                t0 = 6.15 + (5.20 * j / rem)
                t1 = 6.15 + (5.20 * (j + 1) / rem) - 0.03
            stt_words.append({"word": w, "start_s": round(t0, 3), "end_s": round(t1, 3)})

        with tempfile.TemporaryDirectory() as tmp:
            wt = Path(tmp)
            idir = wt / "intake" / "demo-l01"
            vdir = wt / "local" / "voice" / "demo-l01"
            lec_dir = wt / "lectures" / "demo-l01"
            out_dir = wt / "local" / "renders" / "demo-l01"
            (vdir / "cues").mkdir(parents=True)
            (lec_dir / "src" / "data").mkdir(parents=True)
            idir.mkdir(parents=True)
            _write_wav(vdir / "cues" / "s01.wav", samples, sr=sr)

            (idir / "brief.json").write_text(
                json.dumps({"id": "demo-l01", "title": "SFU Roofline", "acts": 1, "scenes_per_act": 1, "subtitle_mode": "external"}),
                encoding="utf-8",
            )
            (idir / "narration.json").write_text(
                json.dumps([{"id": "s01", "kind": "prose", "emotion": "E3", "tts": tts, "sub": ""}]),
                encoding="utf-8",
            )
            (vdir / "voice-manifest.json").write_text(
                json.dumps({"fps": 60, "cues": [{"id": "s01", "frames": 720, "seconds": 12.0, "wav": "cues/s01.wav"}]}),
                encoding="utf-8",
            )
            (lec_dir / "src" / "data" / "cut.json").write_text(
                json.dumps({"fps": 60, "scenes": [{"id": "s01", "kind": "body", "frames": 720, "captions": []}]}),
                encoding="utf-8",
            )

            # First translation attempt intentionally violates #345 ("零点一三") and non-question "？" to test repair pass!
            call_count = {"n": 0}

            def fake_translate(prompt: str):
                call_count["n"] += 1
                # Count expected segments from prompt "indices 0..K"
                import re
                m = re.search(r"indices 0\.\.(\d+)", prompt)
                cnt = int(m.group(1)) + 1
                if call_count["n"] == 1:
                    bad = [{"idx": i, "zh": "矩阵算力提升零点一三？"} for i in range(cnt)]
                    return {"translations": bad}
                good = [{"idx": i, "zh": f"第 {i + 1} 段精准中文字幕，保持在 26 字以内。"} for i in range(cnt)]
                return {"translations": good}

            res = subtitles.build_subtitles(
                "demo-l01",
                worktree_root=wt,
                out_dir=out_dir,
                langs=("en", "zh"),
                formats=("srt", "vtt", "ass"),
                stt_call_fn=lambda pcm, sr_hz, phrases=None: stt_words,
                text_call_fn=fake_translate,
            )
            self.assertEqual(call_count["n"], 2, "Expected 1 automatic repair retry on #345 / question-mark violation")
            self.assertGreaterEqual(res["total_cues"], 2)
            zh_srt = Path(res["files"]["zh.srt"]).read_text(encoding="utf-8")
            en_srt = Path(res["files"]["en.srt"]).read_text(encoding="utf-8")
            zh_vtt = Path(res["files"]["zh.vtt"]).read_text(encoding="utf-8")
            zh_ass = Path(res["files"]["zh.ass"]).read_text(encoding="utf-8")
            self.assertEqual(subtitles.verify_srt_text(zh_srt), [])
            self.assertEqual(subtitles.verify_srt_text(en_srt), [])
            self.assertTrue(zh_vtt.startswith("WEBVTT"))
            self.assertIn("[Events]", zh_ass)
            self.assertNotIn("？", zh_srt)
            self.assertNotIn("零点一三", zh_srt)

            # Test real lossless ffmpeg mov_text soft-mux on a tiny 0.5s MP4
            tiny_mp4 = out_dir / "tiny.mp4"
            subprocess.run(
                [
                    "ffmpeg", "-v", "error", "-nostdin", "-y",
                    "-f", "lavfi", "-i", "color=c=black:s=320x180:r=60:d=0.5",
                    "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo:d=0.5",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", str(tiny_mp4),
                ],
                check=True,
            )
            muxed = subtitles.mux_soft_subtitles(
                tiny_mp4, Path(res["files"]["zh.srt"]), en_srt=Path(res["files"]["en.srt"])
            )
            self.assertTrue(muxed.is_file())
            probe = json.loads(
                subprocess.check_output(
                    ["ffprobe", "-v", "error", "-show_streams", "-of", "json", str(muxed)], text=True
                )
            )
            sub_streams = [s for s in probe["streams"] if s["codec_type"] == "subtitle"]
            self.assertEqual(len(sub_streams), 2)
            self.assertEqual(sub_streams[0]["codec_name"], "mov_text")
            self.assertEqual(sub_streams[0]["tags"]["language"], "zho")
            self.assertEqual(sub_streams[0]["disposition"]["default"], 1)
            self.assertEqual(sub_streams[1]["tags"]["language"], "eng")

    def test_render_host_no_subtitles_env_and_zero_dirty_legacy_patch(self):
        env_off = render_host.build_render_env({}, burn_subtitles=False, create_tmp=False)
        env_on = render_host.build_render_env({}, burn_subtitles=True, create_tmp=False)
        self.assertEqual(env_off["ANIM_BURN_SUBTITLES"], "0")
        self.assertEqual(env_on["ANIM_BURN_SUBTITLES"], "1")

        with tempfile.TemporaryDirectory() as tmp:
            lec_dir = Path(tmp) / "lectures" / "l08"
            (lec_dir / "scripts").mkdir(parents=True)
            act_script = lec_dir / "scripts" / "render-40m-act.mjs"
            orig_text = (
                "const hash = computeSceneHash(rt, {row, showCaps:true, engineTag});\n"
                "await renderScenesNative({showCaps: true, fps: 60});\n"
            )
            act_script.write_text(orig_text, encoding="utf-8")
            orig_bytes = act_script.read_bytes()

            # Inside context: showCaps:true is patched; on exception exit: exact original bytes restored!
            with self.assertRaises(RuntimeError):
                with render_host._temporary_no_subtitles_patch(lec_dir, enabled=True):
                    mid_txt = act_script.read_text(encoding="utf-8")
                    self.assertIn("ANIM_BURN_SUBTITLES!=='0'", mid_txt)
                    self.assertNotIn("showCaps:true", mid_txt)
                    raise RuntimeError("simulated render failure")

            self.assertEqual(act_script.read_bytes(), orig_bytes)

    def test_external_subtitle_mode_upstream_check_scaffold_guardrails_and_drive_sidecars(self):
        with tempfile.TemporaryDirectory() as tmp:
            wt = Path(tmp)
            (wt / "intake").mkdir()
            (wt / "pipeline").mkdir()
            lecture.main([
                "new", "--root", str(wt), "phys101-l02",
                "--course", "phys101",
                "--subject", "physics",
                "--title", "哈密顿正则方程",
                "--format", "short",
                "--source-mode", "curated",
                "--subtitle-mode", "external",
                "--acts", "1",
                "--scenes-per-act", "2",
                "--no-music",
            ])
            idir = wt / "intake" / "phys101-l02"
            brief = json.loads((idir / "brief.json").read_text(encoding="utf-8"))
            self.assertEqual(brief["subtitle_mode"], "external")
            brief["status"] = "ready"
            (idir / "brief.json").write_text(json.dumps(brief, ensure_ascii=False, indent=2), encoding="utf-8")
            # Narration omits/empties `sub` completely!
            nar = [
                {"id": "s01", "kind": "prose", "emotion": "E3", "tts": "Phase space pairs position with canonical momentum."},
                {"id": "s02", "kind": "question", "emotion": "E1", "tts": "Why does phase volume stay strictly conserved?"},
            ]
            (idir / "narration.json").write_text(json.dumps(nar, ensure_ascii=False, indent=2), encoding="utf-8")
            (idir / "storyboard.md").write_text("# 分镜\n1. **`s01`**\n- 相空间\n2. **`s02`**\n- 提问\n", encoding="utf-8")
            (idir / "sources.md").write_text("# 来源\nArnold, Mathematical Methods of Classical Mechanics.\n", encoding="utf-8")
            (idir / "voice-manifest.json").write_text(
                json.dumps({"fps": 60, "cues": [{"id": "s01", "frames": 240, "seconds": 4.0, "wav": "cues/s01.wav"}, {"id": "s02", "frames": 240, "seconds": 4.0, "wav": "cues/s02.wav"}]}),
                encoding="utf-8",
            )
            (idir / "word-timings.json").write_text(
                json.dumps({"fps": 60, "aligner": "stt:gcp", "cues": [{"id": "s01", "frames": 240, "words": [{"word": "Phase", "frame": 10, "end_frame": 30}], "sub_windows": []}, {"id": "s02", "frames": 240, "words": [{"word": "Why", "frame": 10, "end_frame": 30}], "sub_windows": []}]}),
                encoding="utf-8",
            )

            # 1) lecture.check & check_guardrails pass with empty `sub` in external subtitle mode
            checked = lecture.check("phys101-l02", idir)
            self.assertEqual(checked["subtitle_mode"], "external")
            nar_errs, _ = check_guardrails.check_narration_completeness(idir, strict_gold=True)
            self.assertEqual(nar_errs, [])

            # 2) scaffold _build_act_cuts yields empty captions=[] and passes check_cut_caption_coverage
            master, act_cuts, _ = scaffold_40m._build_act_cuts("phys101-l02", idir)
            self.assertEqual(act_cuts[0]["scenes"][0]["captions"], [])
            lec_dir = wt / "lectures" / "phys101-l02"
            (lec_dir / "src" / "acts" / "act1").mkdir(parents=True)
            (lec_dir / "src" / "acts" / "act1" / "cut.json").write_text(json.dumps(act_cuts[0]), encoding="utf-8")
            cut_errs, cut_warns = check_guardrails.check_cut_caption_coverage(lec_dir, intake_dir=idir, strict_gold=True)
            self.assertEqual(cut_errs, [])
            self.assertEqual(cut_warns, [])

            # 3) drive_folder supports uploading MP4 + .zh.srt + .en.srt + .zh.vtt sidecars with in-place update
            mp4 = wt / "phys101-l02-40m-full-bgm.mp4"
            zh_srt = wt / "phys101-l02-40m-full-bgm.zh.srt"
            en_srt = wt / "phys101-l02-40m-full-bgm.en.srt"
            zh_vtt = wt / "phys101-l02-40m-full-bgm.zh.vtt"
            for f in (mp4, zh_srt, en_srt, zh_vtt):
                f.write_bytes(b"data")

            calls: list[list[str]] = []

            def fake_drive(cmd: list[str]):
                calls.append(cmd)
                if cmd[1:3] == ["readonly", "search"]:
                    return [{"id": "1FolderPhys101", "name": "PHYS101-Renders"}]
                if cmd[1:3] == ["readonly", "ls"]:
                    return [{"id": "1ExistMp4Id", "name": mp4.name}]
                if cmd[1:3] == ["mutate", "update"]:
                    return f"Updated: {cmd[3]}"
                if cmd[1:3] == ["mutate", "upload"]:
                    return f"Uploaded: 1New_{Path(cmd[3]).name}"
                raise AssertionError(f"Unexpected cmd: {cmd}")

            res = drive_folder.upload_or_update_deliverables(
                [mp4, zh_srt, en_srt, zh_vtt],
                slug_or_course="phys101-l02",
                root=wt,
                run_fn=fake_drive,
            )
            self.assertEqual(res["folder_id"], "1FolderPhys101")
            actions = {r["file_name"]: r["action"] for r in res["files"]}
            self.assertEqual(actions[mp4.name], "updated")
            self.assertEqual(actions[zh_srt.name], "uploaded")
            self.assertEqual(actions[en_srt.name], "uploaded")
            self.assertEqual(actions[zh_vtt.name], "uploaded")
            # Rejects non-deliverables like .wav even via deliverables uploader
            wav = wt / "bad.wav"
            wav.write_bytes(b"wav")
            with self.assertRaises(ValueError):
                drive_folder.upload_or_update_deliverables([wav], slug_or_course="phys101-l02", root=wt, run_fn=fake_drive)


if __name__ == "__main__":
    unittest.main()

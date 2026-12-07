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
import gemini_tts
import lecture
import slice_act_brief
import subtitles


def _tone(sr: int, dur_s: float, freq: float = 240.0, amp: float = 0.28) -> list[int]:
    n = int(round(sr * dur_s))
    return [int(round(32767.0 * amp * math.sin(2.0 * math.pi * freq * i / sr))) for i in range(n)]


def _sil(sr: int, dur_s: float) -> list[int]:
    return [0] * int(round(sr * dur_s))


def _write_wav(path: Path, samples: list[int], sr: int = 48000) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(struct.pack(f"<{len(samples)}h", *samples))


class MandarinTtsPipelineTests(unittest.TestCase):
    def test_custom_voice_payload_and_speech_metadata_wire_format(self):
        verbatim = "在监督学习里，我们通过最小化均方误差找到最优参数。"
        payload = gemini_tts.build_request_payload(
            verbatim,
            "voice_0w0cahydn4s5",
            style_metadata=gemini_tts.BASE_STYLE_ZH_V38,
        )
        part = payload["contents"][0]["parts"][0]
        self.assertEqual(part["text"], verbatim)
        self.assertEqual(part["speechMetadata"], {"style": gemini_tts.BASE_STYLE_ZH_V38})
        self.assertEqual(
            payload["generationConfig"]["speechConfig"]["voiceConfig"]["prebuiltVoiceConfig"]["voiceName"],
            "voice_0w0cahydn4s5",
        )
        # Legacy payload without style_metadata must omit speechMetadata completely
        legacy = gemini_tts.build_request_payload("Hello world.", "Orus")
        self.assertNotIn("speechMetadata", legacy["contents"][0]["parts"][0])

    def test_resolve_tts_settings_from_brief_and_cpm_pace_retry(self):
        brief = {
            "id": "cs229-l01",
            "audio_language": "zh",
            "voice": "gemini:voice_0w0cahydn4s5",
            "tts_model": "gemini-3.8-flash-tts",
            "tts_style": gemini_tts.BASE_STYLE_ZH_V38,
        }
        cfg = gemini_tts.resolve_tts_settings(brief)
        self.assertEqual(cfg["voice"], "voice_0w0cahydn4s5")
        self.assertEqual(cfg["model"], "gemini-3.8-flash-tts")
        self.assertEqual(cfg["backend"], "aistudio")
        self.assertEqual(cfg["audio_language"], "zh")
        self.assertEqual(cfg["style_metadata"], gemini_tts.BASE_STYLE_ZH_V38)
        self.assertTrue(cfg["use_speech_metadata"])

        # English Vertex prebuilt voice stays on inline director prompt (no speechMetadata)
        en_cfg = gemini_tts.resolve_tts_settings(
            {"id": "l09", "audio_language": "en", "voice": "gemini:Orus"},
            default_model=gemini_tts.MODEL_V38,
            default_backend="vertex",
        )
        self.assertEqual(en_cfg["backend"], "vertex")
        self.assertIsNone(en_cfg["style_metadata"])

        # Mandarin CPM pace check retries overly slow take (<240 cpm) and accepts brisk take (~320 cpm)
        zh_text = "在监督学习里，我们希望通过最小化均方误差，找到一组能泛化到未知样本的参数，并观察损失曲面的几何结构。"
        units = gemini_tts.count_zh_speech_units(zh_text)
        self.assertGreaterEqual(units, 25)
        seen_calls = []

        def fake_call(api_key, model, voice_name, prompt, *, style_metadata=None):
            seen_calls.append((voice_name, prompt, style_metadata))
            sr = 24000
            if len(seen_calls) == 1:
                # Too slow: ~150 cpm
                dur_s = units / 150.0 * 60.0
            else:
                # Target pace: ~320 cpm
                dur_s = units / 320.0 * 60.0
            return b"\x00\x00" * int(round(sr * dur_s)), sr

        with tempfile.TemporaryDirectory() as tmp:
            man = gemini_tts.synthesize_cues(
                [{"id": "s01", "tts": zh_text, "sub": "", "emotion": "E3"}],
                Path(tmp) / "voice",
                gemini_tts.MODEL_V38,
                "voice_0w0cahydn4s5",
                60,
                None,
                "fake-key",
                call_fn=fake_call,
                brief=brief,
                backend="aistudio",
            )
            self.assertEqual(len(seen_calls), 2, "Expected 1 CPM pace retry on overly slow Mandarin take")
            # Verbatim text must be sent with speechMetadata (no director brackets)
            self.assertEqual(seen_calls[0][1], zh_text)
            self.assertEqual(seen_calls[0][2], gemini_tts.BASE_STYLE_ZH_V38)
            self.assertEqual(man["audio_language"], "zh")
            self.assertEqual(man["style_metadata"], gemini_tts.BASE_STYLE_ZH_V38)
            self.assertGreaterEqual(man["cues"][0]["zh_cpm"], 240.0)
            self.assertLessEqual(man["cues"][0]["zh_cpm"], 390.0)

    def test_mandarin_hyphen_hygiene_check(self):
        bad = "我们用 UTF-8 编码，再做 k-means 聚类和 mini-batch 更新，并加上 L2-norm 正则。"
        hits = gemini_tts.find_zh_tts_hyphens(bad)
        self.assertEqual(hits, ["UTF-8", "k-means", "mini-batch", "L2-norm"])

        clean = "我们用 UTF 8 编码，再做 k means 聚类和小批量更新，并加上 L2 范数正则，梯度为 -0.5。"
        self.assertEqual(gemini_tts.find_zh_tts_hyphens(clean), [])

        # Pure English should not trigger Mandarin hyphen check
        en = "We use UTF-8 and mini-batch k-means with L2-norm."
        self.assertEqual(gemini_tts.find_zh_tts_hyphens(en), [])

    def test_cloud_stt_cmn_hans_cn_config_alignment_and_act_brief_compat(self):
        # 1) call_gcp_stt_recognize sends cmn-Hans-CN and strips SentencePiece ▁ prefix
        captured = {}

        def fake_post(url, payload, headers):
            captured["url"] = url
            captured["config"] = payload["config"]
            return {
                "results": [
                    {
                        "alternatives": [
                            {
                                "words": [
                                    {"word": "\u2581在", "startTime": "0.100s", "endTime": "0.300s"},
                                    {"word": "\u2581监督学习", "startTime": "0.300s", "endTime": "1.100s"},
                                ]
                            }
                        ]
                    }
                ]
            }

        res_words = cloud_align.call_gcp_stt_recognize(
            b"\x01\x00" * 1600,
            language_code="cmn-Hans-CN",
            http_post_fn=fake_post,
        )
        self.assertEqual(captured["config"]["languageCode"], "cmn-Hans-CN")
        self.assertTrue(captured["config"]["enableWordTimeOffsets"])
        self.assertEqual([w["word"] for w in res_words], ["在", "监督学习"])

        # 2) build_word_timings auto-selects cmn-Hans-CN, skips EN->ZH LLM, and works with slice_act_brief
        tts = "在 Transformer 中，梯度下降沿着负梯度方向更新参数。"
        sr = 16000
        samples = _sil(sr, 0.2) + _tone(sr, 2.0) + _sil(sr, 0.35) + _tone(sr, 2.2) + _sil(sr, 0.25)
        seen_lang = []

        def fake_stt(pcm, sr_hz, phrases=None, language_code=None):
            seen_lang.append(language_code)
            return [
                {"word": "在", "start_s": 0.20, "end_s": 0.35},
                {"word": "Transformer", "start_s": 0.35, "end_s": 0.95},
                {"word": "中", "start_s": 0.95, "end_s": 1.15},
                {"word": "梯度下降", "start_s": 1.30, "end_s": 2.15},
                {"word": "沿着负梯度方向", "start_s": 2.55, "end_s": 3.80},
                {"word": "更新参数", "start_s": 3.85, "end_s": 4.65},
            ]

        def fail_if_llm_called(prompt):
            raise AssertionError("Mandarin word-timings must NOT invoke EN->ZH LLM mapping")

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            idir = root / "intake" / "cs229-l01"
            vdir = root / "local" / "voice" / "cs229-l01"
            idir.mkdir(parents=True)
            _write_wav(vdir / "cues" / "s01.wav", samples, sr=sr)
            (idir / "brief.json").write_text(
                json.dumps({
                    "id": "cs229-l01",
                    "course": "cs229",
                    "lecture": 1,
                    "title": "线性回归与梯度下降",
                    "format": "short",
                    "fps": 60,
                    "tts_engine": "gemini",
                    "voice": "gemini:voice_0w0cahydn4s5",
                    "audio_language": "zh",
                    "subtitle_mode": "external",
                    "acts": 1,
                    "scenes_per_act": 1,
                    "status": "ready",
                }, ensure_ascii=False),
                encoding="utf-8",
            )
            (idir / "narration.json").write_text(
                json.dumps([{"id": "s01", "kind": "prose", "emotion": "E3", "tts": tts, "sub": ""}], ensure_ascii=False),
                encoding="utf-8",
            )
            (idir / "storyboard.md").write_text("# 分镜\n\n## 第1幕\n1. **`s01`**\n- 损失曲面\n", encoding="utf-8")
            (idir / "sources.md").write_text("# 来源\n\nCS229 Autumn 2018 Lecture 1.\n", encoding="utf-8")
            (vdir / "voice-manifest.json").write_text(
                json.dumps({"fps": 60, "cues": [{"id": "s01", "act": 1, "kind": "prose", "frames": 300, "seconds": 5.0, "wav": "cues/s01.wav"}]}),
                encoding="utf-8",
            )
            (idir / "voice-manifest.json").write_text((vdir / "voice-manifest.json").read_text(encoding="utf-8"), encoding="utf-8")

            wt = cloud_align.build_word_timings(
                "cs229-l01",
                mode="stt",
                root=root,
                stt_call_fn=fake_stt,
                text_call_fn=fail_if_llm_called,
            )
            self.assertEqual(seen_lang, ["cmn-Hans-CN"])
            self.assertEqual(wt["audio_language"], "zh")
            self.assertEqual(wt["stt_language_code"], "cmn-Hans-CN")
            self.assertEqual(wt["aligner"], "stt:gcp")
            cue = wt["cues"][0]
            words_list = [w["word"] for w in cue["words"]]
            self.assertIn("Transformer", words_list)
            self.assertIn("梯", words_list)
            self.assertIn("数", words_list)
            # Strictly monotonic frames
            for idx in range(1, len(cue["words"])):
                self.assertGreaterEqual(cue["words"][idx]["frame"], cue["words"][idx - 1]["frame"])

            # Verify slice_act_brief.py consumes Mandarin word-timings.json seamlessly
            (idir / "word-timings.json").write_text(json.dumps(wt, ensure_ascii=False), encoding="utf-8")
            brief_md = slice_act_brief.slice_act_brief("cs229-l01", 1, worktree_root=root, out_path=root / "act1-brief.md")
            md_txt = brief_md.read_text(encoding="utf-8")
            self.assertIn("Transformer@", md_txt)
            self.assertIn("梯@", md_txt)

    def test_zh_source_subtitles_direct_no_llm_optional_en_and_sensitive_check(self):
        sr = 16000
        # 8.0s scene 1 (question with holdFrames=180 -> extends to 11.0s) + 6.0s scene 2 (with sensitive cross-word hit)
        wav1 = _sil(sr, 0.2) + _tone(sr, 3.6) + _sil(sr, 0.4) + _tone(sr, 3.4) + _sil(sr, 0.4)
        wav2 = _sil(sr, 0.2) + _tone(sr, 5.4) + _sil(sr, 0.4)
        tts1 = "在最小二乘回归里，我们要把残差平方和压到最低，到底该如何一步求出解析解？"
        tts2 = "回到机器学习时代，我们用加性交叉项来解释线性模型的表达边界。"

        with tempfile.TemporaryDirectory() as tmp:
            wt = Path(tmp)
            idir = wt / "intake" / "cs229-l02"
            vdir = wt / "local" / "voice" / "cs229-l02"
            lec_dir = wt / "lectures" / "cs229-l02"
            out_dir = wt / "local" / "renders" / "cs229-l02"
            (vdir / "cues").mkdir(parents=True)
            (lec_dir / "src" / "data").mkdir(parents=True)
            idir.mkdir(parents=True)
            _write_wav(vdir / "cues" / "s01.wav", wav1, sr=sr)
            _write_wav(vdir / "cues" / "s02.wav", wav2, sr=sr)

            (idir / "brief.json").write_text(
                json.dumps({
                    "id": "cs229-l02",
                    "title": "正规方程",
                    "audio_language": "zh",
                    "subtitle_mode": "external",
                    "acts": 1,
                    "scenes_per_act": 2,
                }, ensure_ascii=False),
                encoding="utf-8",
            )
            (idir / "narration.json").write_text(
                json.dumps([
                    {"id": "s01", "kind": "question", "emotion": "E1", "tts": tts1, "sub": ""},
                    {"id": "s02", "kind": "prose", "emotion": "E3", "tts": tts2, "sub": ""},
                ], ensure_ascii=False),
                encoding="utf-8",
            )
            (vdir / "voice-manifest.json").write_text(
                json.dumps({
                    "fps": 60,
                    "cues": [
                        {"id": "s01", "frames": 480, "seconds": 8.0, "wav": "cues/s01.wav"},
                        {"id": "s02", "frames": 360, "seconds": 6.0, "wav": "cues/s02.wav"},
                    ],
                }),
                encoding="utf-8",
            )
            (lec_dir / "src" / "data" / "cut.json").write_text(
                json.dumps({
                    "fps": 60,
                    "scenes": [
                        {"id": "s01", "kind": "question", "frames": 480, "holdFrames": 180, "captions": []},
                        {"id": "s02", "kind": "body", "frames": 360, "holdFrames": 0, "captions": []},
                    ],
                }),
                encoding="utf-8",
            )

            seen_langs = []

            def fake_stt(pcm, sr_hz, phrases=None, language_code=None):
                seen_langs.append(language_code)
                dur_s = len(pcm) / 2.0 / sr_hz
                txt = tts1 if dur_s > 7.0 else tts2
                toks = [w for w, _ in cloud_align.tokenize_tts_words_with_punct(txt, lang="zh")]
                n = max(1, len(toks))
                return [
                    {
                        "word": tok,
                        "start_s": round(0.2 + (dur_s - 0.6) * i / n, 3),
                        "end_s": round(0.2 + (dur_s - 0.6) * (i + 1) / n, 3),
                    }
                    for i, tok in enumerate(toks)
                ]

            def fail_if_llm(prompt):
                raise AssertionError("Default Mandarin subtitle build must NOT call LLM for EN->ZH!")

            # 1) Default Mandarin build: langs auto-resolves to ("zh",), zero LLM calls!
            res = subtitles.build_subtitles(
                "cs229-l02",
                worktree_root=wt,
                out_dir=out_dir,
                stt_call_fn=fake_stt,
                text_call_fn=fail_if_llm,
            )
            self.assertEqual(res["audio_language"], "zh")
            self.assertEqual(res["stt_language_code"], "cmn-Hans-CN")
            self.assertEqual(seen_langs, ["cmn-Hans-CN", "cmn-Hans-CN"])
            self.assertIn("zh.srt", res["files"])
            self.assertNotIn("en.srt", res["files"])
            zh_srt = Path(res["files"]["zh.srt"]).read_text(encoding="utf-8")
            self.assertEqual(subtitles.verify_srt_text(zh_srt), [])
            # Question tail must extend through +3.0s hold (8.0s + 3.0s = 11.000s)
            self.assertIn("00:00:11,000", zh_srt)
            # Sensitive cross-word warnings flagged
            self.assertTrue(any("机器学习时代" in w for w in res["sensitive_warnings"]))
            self.assertTrue(any("加性交叉项" in w for w in res["sensitive_warnings"]))

            # 2) Optional English subtitle translation when langs=("zh", "en") is requested
            tr_calls = []

            def fake_zh_to_en(prompt):
                tr_calls.append(prompt)
                import re
                m = re.search(r"indices 0\.\.(\d+)", prompt)
                cnt = int(m.group(1)) + 1
                return {"translations": [{"idx": i, "en": f"Translated English line {i + 1}."} for i in range(cnt)]}

            res_bi = subtitles.build_subtitles(
                "cs229-l02",
                worktree_root=wt,
                out_dir=out_dir,
                langs=("zh", "en"),
                stt_call_fn=fake_stt,
                text_call_fn=fake_zh_to_en,
            )
            self.assertEqual(len(tr_calls), 2)
            self.assertIn("en.srt", res_bi["files"])
            self.assertEqual(subtitles.verify_srt_text(Path(res_bi["files"]["en.srt"]).read_text(encoding="utf-8")), [])

    def test_lecture_check_zh_gemini_custom_voice_question_lock_and_glitch_gate(self):
        with tempfile.TemporaryDirectory() as tmp:
            wt = Path(tmp)
            (wt / "intake").mkdir()
            (wt / "pipeline").mkdir()
            lecture.main([
                "new", "--root", str(wt), "cs229-l01",
                "--course", "cs229",
                "--subject", "cs",
                "--title", "线性回归与梯度下降",
                "--format", "short",
                "--source-mode", "curated",
                "--subtitle-mode", "external",
                "--audio-language", "zh",
                "--acts", "1",
                "--scenes-per-act", "2",
                "--no-music",
            ])
            idir = wt / "intake" / "cs229-l01"
            brief = json.loads((idir / "brief.json").read_text(encoding="utf-8"))
            self.assertEqual(brief["audio_language"], "zh")
            self.assertEqual(brief["voice"], "gemini:voice_0w0cahydn4s5")
            self.assertEqual(brief["tts_model"], "gemini-3.8-flash-tts")
            self.assertEqual(brief["tts_backend"], "aistudio")
            self.assertEqual(brief["tts_style"], gemini_tts.BASE_STYLE_ZH_V38)

            brief["status"] = "ready"
            (idir / "brief.json").write_text(json.dumps(brief, ensure_ascii=False, indent=2), encoding="utf-8")
            (idir / "storyboard.md").write_text("# 分镜\n\n1. **`s01`**\n- 拟合\n2. **`s02`**\n- 提问\n", encoding="utf-8")
            (idir / "sources.md").write_text("# 来源\n\nStanford CS229 Autumn 2018 Notes.\n", encoding="utf-8")

            # 1) Non-question cue with '?' / '？' MUST fail lecture.check (question-mark lock!)
            bad_nar = [
                {"id": "s01", "kind": "prose", "emotion": "E3", "tts": "为什么这里会出现过拟合？"},
                {"id": "s02", "kind": "question", "emotion": "E1", "tts": "我们该如何选择步长？"},
            ]
            (idir / "narration.json").write_text(json.dumps(bad_nar, ensure_ascii=False, indent=2), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "问号"):
                lecture.check("cs229-l01", idir)

            # 2) Valid Mandarin narration (no Drama3 N=4 or seed required!) passes lecture.check and warns on hyphen
            good_nar = [
                {"id": "s01", "kind": "prose", "emotion": "E3", "tts": "在 mini-batch 梯度下降里，每次迭代只抽一小批样本来估计梯度方向。"},
                {"id": "s02", "kind": "question", "emotion": "E1", "tts": "如果学习率设得过大，参数更新轨迹会发生什么变化？"},
            ]
            (idir / "narration.json").write_text(json.dumps(good_nar, ensure_ascii=False, indent=2), encoding="utf-8")
            checked = lecture.check("cs229-l01", idir)
            self.assertEqual(checked["audio_language"], "zh")
            errs, warns = check_guardrails.check_narration_completeness(idir)
            self.assertEqual(errs, [])
            self.assertTrue(any("[ZH-HYPHEN]" in w and "mini-batch" in w for w in warns))

            # 3) Verify [TTS-GLITCH-SILENCE] mid-cue silence gate (>=1.40s) stays active for Mandarin audio!
            vdir = wt / "local" / "voice" / "cs229-l01"
            sr = 48000
            glitched_wav = _sil(sr, 0.2) + _tone(sr, 2.0) + _sil(sr, 1.65) + _tone(sr, 2.0) + _sil(sr, 0.2)
            clean_wav = _sil(sr, 0.2) + _tone(sr, 4.0) + _sil(sr, 0.25)
            _write_wav(vdir / "cues" / "s01.wav", glitched_wav, sr=sr)
            _write_wav(vdir / "cues" / "s02.wav", clean_wav, sr=sr)
            (vdir / "voice-manifest.json").write_text(
                json.dumps({
                    "fps": 60,
                    "cues": [
                        {"id": "s01", "act": 1, "kind": "prose", "wav": "cues/s01.wav", "seconds": len(glitched_wav) / sr, "frames": int(round(len(glitched_wav) / sr * 60))},
                        {"id": "s02", "act": 1, "kind": "question", "wav": "cues/s02.wav", "seconds": len(clean_wav) / sr, "frames": int(round(len(clean_wav) / sr * 60))},
                    ],
                }),
                encoding="utf-8",
            )
            rep = act_audio.verify_act_boundaries("cs229-l01", voice_dir=vdir, intake_dir=idir, root=wt)
            self.assertFalse(rep["ok"])
            self.assertTrue(any("[TTS-GLITCH-SILENCE]" in e for e in rep["errors"]))
            self.assertTrue(any("[ZH-HYPHEN]" in w for w in rep["warnings"]))

    def test_act_audio_split_act_wav_stt_mandarin_cmn_hans_cn(self):
        sr = 48000
        # 8.0s whole-act Mandarin WAV with crisp 0.40s silence valley centered at 4.00s
        act_samples = _sil(sr, 0.2) + _tone(sr, 3.6) + _sil(sr, 0.4) + _tone(sr, 3.6) + _sil(sr, 0.2)
        cues = [
            {"id": "s01", "kind": "prose", "tts": "梯度下降每次沿着负梯度方向更新参数。"},
            {"id": "s02", "kind": "question", "tts": "步长太大时会发生什么现象？"},
        ]
        seen_lang = []

        def fake_stt(pcm, sr_hz, phrases=None, language_code=None):
            seen_lang.append(language_code)
            return [
                {"word": "梯度下降", "start_s": 0.25, "end_s": 1.40},
                {"word": "每次沿着负梯度方向", "start_s": 1.45, "end_s": 2.90},
                {"word": "更新参数", "start_s": 2.95, "end_s": 3.78},
                {"word": "步长太大时", "start_s": 4.22, "end_s": 5.60},
                {"word": "会发生什么现象", "start_s": 5.65, "end_s": 7.75},
            ]

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            act_wav = root / "act1_continuous.wav"
            vdir = root / "voice"
            _write_wav(act_wav, act_samples, sr=sr)
            recs, _ = act_audio.split_act_wav_stt(
                act_wav,
                cues,
                vdir,
                act_no=1,
                audio_language="zh",
                stt_call_fn=fake_stt,
            )
            self.assertEqual(seen_lang, ["cmn-Hans-CN"])
            self.assertEqual(len(recs), 2)
            # Boundary must snap right onto the 4.00s valley (240 frames)
            self.assertAlmostEqual(recs[0]["seconds"], 4.0, delta=0.1)
            self.assertAlmostEqual(recs[1]["seconds"], 4.0, delta=0.1)
            self.assertIn("zh_cpm", recs[0])


if __name__ == "__main__":
    unittest.main()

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
import act_audio
import check_guardrails
import check_palette
import cloud_align
import dispatch_codex
import drive_folder
import gemini_tts
import lecture
import orchestrate_40m
import render_host
import scaffold_40m
import slice_act_brief


def _make_tone_segment(sr: int, dur_s: float, freq: float = 220.0, amp: float = 0.25) -> list[int]:
    n = int(round(sr * dur_s))
    return [int(round(32767.0 * amp * math.sin(2.0 * math.pi * freq * i / sr))) for i in range(n)]


def _make_silence(sr: int, dur_s: float) -> list[int]:
    return [0] * int(round(sr * dur_s))


class GenericPipelineTests(unittest.TestCase):
    def test_slug_parsing_formats_and_curated_source_mode(self):
        self.assertEqual(lecture.parse_slug("l09"), ("cs336", 9))
        self.assertEqual(lecture.parse_slug("l15-upper"), ("cs336", 15))
        self.assertEqual(lecture.parse_slug("l15-lower"), ("cs336", 15))
        self.assertEqual(lecture.parse_slug("cs229-l01"), ("cs229", 1))
        self.assertEqual(lecture.parse_slug("mit1806-l01"), ("mit1806", 1))
        self.assertEqual(lecture.parse_slug("phys101-03"), ("phys101", 3))
        self.assertEqual(lecture.parse_slug("econ-gt-01"), ("econ-gt", 1))
        self.assertEqual(lecture.parse_slug("bio-cell-intro"), ("bio", 1))
        self.assertEqual(lecture.parse_slug("relativity-intro"), ("relativity", 1))

        for bad in ("L01", "l00", "cs229-l00", "phys101-00", "bad_slug", "-lead", "trail-", "../escape"):
            with self.assertRaises(ValueError, msg=f"Should reject {bad}"):
                lecture.parse_slug(bad)

        # Expanded FORMATS & custom duration_minutes
        for fmt, expected in (
            ("master", (40.0, 48.0)),
            ("engineering", (16.0, 20.0)),
            ("derivation", (22.0, 26.0)),
            ("standard", (25.0, 38.0)),
            ("short", (10.0, 16.0)),
            ("extended", (48.0, 65.0)),
        ):
            self.assertEqual(lecture.resolve_duration_bounds({"format": fmt}), expected)
        self.assertEqual(
            lecture.resolve_duration_bounds({"format": "standard", "duration_minutes": [18, 24]}),
            (18.0, 24.0),
        )
        with self.assertRaises(ValueError):
            lecture.resolve_duration_bounds({"format": "standard", "duration_minutes": [30, 20]})

        # Curated source_mode without transcript.md + CLI overrides
        with tempfile.TemporaryDirectory() as tmp:
            wt = Path(tmp)
            (wt / "intake").mkdir()
            (wt / "pipeline").mkdir()
            lecture.main([
                "new", "--root", str(wt), "phys101-l01",
                "--course", "phys101",
                "--course-title", "Physics 101",
                "--subject", "physics",
                "--persona", "a calm theoretical physicist at the blackboard",
                "--title", "最小作用量原理",
                "--format", "standard",
                "--source-mode", "curated",
                "--acts", "2",
                "--scenes-per-act", "2",
                "--duration-minutes", "20", "30",
                "--no-music",
            ])
            idir = wt / "intake" / "phys101-l01"
            self.assertFalse((idir / "transcript.md").exists())
            brief = json.loads((idir / "brief.json").read_text(encoding="utf-8"))
            self.assertEqual(brief["course"], "phys101")
            self.assertEqual(brief["subject"], "physics")
            self.assertEqual(brief["acts"], 2)
            self.assertEqual(brief["scenes_per_act"], 2)
            self.assertEqual(brief["duration_minutes"], [20.0, 30.0])

            brief["status"] = "ready"
            (idir / "brief.json").write_text(json.dumps(brief, ensure_ascii=False, indent=2), encoding="utf-8")
            cues = [
                {"id": "s01", "kind": "prose", "emotion": "E3", "tts": "Light takes the stationary action path across media.", "sub": "光线在介质之间总是沿着作用量取驻值的路径传播。"},
                {"id": "s02", "kind": "question", "emotion": "E1", "tts": "How does a particle know the path before arriving?", "sub": "质点在抵达终点之前，究竟怎样知道整条路径的作用量？"},
                {"id": "s03", "kind": "prose", "emotion": "E4", "tts": "Nearby quantum phases cancel out except near the extremum.", "sub": "偏离极值处的邻近量子相位彼此抵消，只留下驻相路径。"},
                {"id": "s04", "kind": "prose", "emotion": "E5", "tts": "Classical mechanics emerges cleanly from phase interference.", "sub": "经典力学由此从波相位的干涉叠加中自然浮现。"},
            ]
            (idir / "narration.json").write_text(json.dumps(cues, ensure_ascii=False, indent=2), encoding="utf-8")
            (idir / "storyboard.md").write_text(
                "# 分镜\n\n1. **`s01`**\n- 折射光路\n2. **`s02`**\n- 提问\n3. **`s03`**\n- 相位干涉\n4. **`s04`**\n- 收束\n",
                encoding="utf-8",
            )
            (idir / "sources.md").write_text("# 来源\n\nLandau & Lifshitz, Mechanics §2.\n", encoding="utf-8")
            checked = lecture.check("phys101-l01", idir)
            self.assertEqual(checked["source_mode"], "curated")

    def test_variable_acts_scaffold_4x8_and_custom_counts_and_bgm_mapping(self):
        # 1. Act scene count resolution (7x12 default, 4x8=32 uniform, and custom uneven list)
        self.assertEqual(scaffold_40m.resolve_act_scene_counts({}, 84), [12] * 7)
        self.assertEqual(scaffold_40m.resolve_act_scene_counts({"acts": 4, "scenes_per_act": 8}, 32), [8, 8, 8, 8])
        self.assertEqual(scaffold_40m.resolve_act_scene_counts({"acts": 4}, 32), [8, 8, 8, 8])
        self.assertEqual(scaffold_40m.resolve_act_scene_counts({"act_scene_counts": [5, 7, 6]}, 18), [5, 7, 6])
        with self.assertRaises(ValueError):
            scaffold_40m.resolve_act_scene_counts({"acts": 4}, 30)

        # 2. Full 4x8=32 non-CS scaffold generation + dynamic BGM scorePlan verification
        with tempfile.TemporaryDirectory() as tmp:
            wt = Path(tmp)
            idir = wt / "intake" / "mit1806-l01"
            idir.mkdir(parents=True)
            brief = {
                "id": "mit1806-l01",
                "course": "mit1806",
                "course_title": "MIT 18.06 Linear Algebra",
                "subject": "mathematics",
                "lecture": 1,
                "title": "矩阵乘法的四种几何视角",
                "format": "standard",
                "fps": 60,
                "tts_engine": "gemini",
                "voice": "gemini:Orus",
                "audio_language": "en",
                "subtitle_language": "zh",
                "on_screen_terms": "bilingual",
                "source_mode": "curated",
                "acts": 4,
                "scenes_per_act": 8,
                "status": "ready",
            }
            (idir / "brief.json").write_text(json.dumps(brief, ensure_ascii=False, indent=2), encoding="utf-8")
            narration = []
            vm_cues = []
            wt_cues = []
            for idx in range(32):
                cid = f"m_s{idx + 1:02d}"
                is_q = (idx % 8 == 5)
                narration.append({
                    "id": cid,
                    "kind": "question" if is_q else "prose",
                    "emotion": "E1" if is_q else "E3",
                    "tts": "Which linear combination spans the entire column space?" if is_q else "Each column scales by its matching coordinate entry.",
                    "sub": "究竟哪组线性组合能够张成整个列空间？" if is_q else "每一列向量都按其对应的坐标分量做线性缩放。",
                })
                vm_cues.append({"id": cid, "frames": 360, "seconds": 6.0, "wav": f"cues/{cid}.wav"})
                wt_cues.append({
                    "id": cid,
                    "frames": 360,
                    "words": [{"word": "column", "frame": 150}, {"word": "space", "frame": 260}],
                    "sub_windows": [[0, 360, narration[-1]["sub"]]],
                })
            (idir / "narration.json").write_text(json.dumps(narration, ensure_ascii=False, indent=2), encoding="utf-8")
            (idir / "voice-manifest.json").write_text(
                json.dumps({"fps": 60, "total_frames": 32 * 360, "cues": vm_cues}, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
            (idir / "word-timings.json").write_text(
                json.dumps({"fps": 60, "cues": wt_cues}, ensure_ascii=False),
                encoding="utf-8",
            )
            (idir / "sources.md").write_text("# Sources\n\nGilbert Strang, Introduction to Linear Algebra.\n", encoding="utf-8")
            (idir / "storyboard.md").write_text(
                "# Storyboard\n\n## Act 1\n- Col space\n## Act 2\n- Row space\n## Act 3\n- Rank-1\n## Act 4\n- Finale\n",
                encoding="utf-8",
            )
            (idir / "music.json").write_text(json.dumps({"mode": "none"}), encoding="utf-8")

            # Simulate a clean GitHub Actions runner with NO local/worktrees/ available
            from unittest import mock
            self.assertTrue(scaffold_40m.MULTI_ACT_STARTER.is_dir())
            self.assertEqual(check_palette.check_lecture_dir(scaffold_40m.MULTI_ACT_STARTER), [])
            with mock.patch.object(scaffold_40m, "_main_repo_root", return_value=wt):
                resolved_tpl = scaffold_40m.resolve_default_template(root=wt)
                self.assertEqual(resolved_tpl.resolve(), scaffold_40m.MULTI_ACT_STARTER.resolve())
                out_lec = scaffold_40m.scaffold_lecture(
                    "mit1806-l01",
                    worktree_root=wt,
                    root=wt,
                    rebuild_fonts=False,
                    link_node_modules=False,
                    ensure_act_wavs=False,
                )
            self.assertTrue((out_lec / "src/acts/act4/cut.json").is_file())
            self.assertFalse((out_lec / "src/acts/act5").exists())
            idx_ts = (out_lec / "src/acts/index.ts").read_text(encoding="utf-8")
            self.assertIn("paintAct4", idx_ts)
            self.assertNotIn("paintAct5", idx_ts)
            story_ts = (out_lec / "src/story.ts").read_text(encoding="utf-8")
            self.assertIn("act !== actCuts.length", story_ts)
            pkg = json.loads((out_lec / "package.json").read_text(encoding="utf-8"))
            self.assertEqual(pkg["name"], "mit1806-l01-remotion")
            self.assertIn("render:40m:act", pkg["scripts"])
            self.assertIn("render:act4", pkg["scripts"])
            self.assertNotIn("render:act5", pkg["scripts"])
            self.assertIn("render:full", pkg["scripts"])

            # Verify score-plan.mjs dynamic mapping for K=4, K=5, custom act_bgm_map, and mode='none'
            sp_path = out_lec / "scripts/score-plan.mjs"
            node_js = (
                f"import {{scorePlan}} from {json.dumps(sp_path.as_uri())};"
                "const mus={mode:'lyria',mix:{bed_db:-19,voice_eq_cuts:['300Hz -3dB'],sidechain_duck:true,master:'out-full-bgm.mp4'},"
                "tracks:[{role:'m1',file:'local/music/a.mp3',acts:[1,2,3]},{role:'m2',file:'local/music/b.mp3',acts:[4,5]},"
                "{role:'m3',file:'local/music/c.mp3',acts:[6]},{role:'m4',file:'local/music/d.mp3',acts:[7]}]};"
                "const p4=scorePlan(mus,[6000,6000,6000,6000]);"
                "const pCustom=scorePlan(mus,[6000,6000,6000,6000],undefined,60,[0,0,1,2]);"
                "const pNone=scorePlan({mode:'none'},[6000,6000]);"
                "console.log(JSON.stringify({n4:p4.tracks.length,nCustom:pCustom.tracks.length,none:pNone.tracks.length}));"
            )
            res = subprocess.run(["node", "--input-type=module", "-e", node_js], capture_output=True, text=True, check=True)
            parsed = json.loads(res.stdout)
            self.assertEqual(parsed, {"n4": 4, "nCustom": 3, "none": 0})

    def test_cross_subject_tts_personas_and_cs336_compatibility(self):
        # 1. CS336 preserves exact Stanford CS professor prompt
        cs336_p = gemini_tts.build_director_prompt(
            "Attention scales quadratically with sequence length.",
            brief={"id": "l04", "course": "cs336"},
        )
        self.assertIn("Stanford computer science professor", cs336_p)

        # 2. Non-CS336 disciplines adapt cleanly with ZERO "Stanford" hardcoding
        for subj, keyword in (
            ("mathematics", "mathematician"),
            ("physics", "physicist"),
            ("biology", "life-sciences"),
            ("economics", "economist"),
            ("chemistry", "chemist"),
            ("engineering", "engineering"),
            ("humanities", "humanities"),
            ("computer_science", "computer science educator"),
        ):
            p25 = gemini_tts.build_director_prompt(
                "Consider the invariant quantity along this trajectory.",
                brief={"id": f"{subj[:4]}-l01", "course": f"{subj[:4]}101", "subject": subj},
            )
            p38 = gemini_tts.build_director_prompt(
                "Consider the invariant quantity along this trajectory.",
                model=gemini_tts.MODEL_V38,
                brief={"id": f"{subj[:4]}-l01", "course": f"{subj[:4]}101", "subject": subj},
            )
            self.assertIn(keyword, p25)
            self.assertIn(keyword, p38)
            self.assertNotIn("Stanford", p25)
            self.assertNotIn("Stanford", p38)
            self.assertIn("hype", p25.lower())

        # 3. Custom speaker_persona overrides subject & course
        custom_p = gemini_tts.build_director_prompt(
            "Eigenvalues reveal invariant directions.",
            model=gemini_tts.MODEL_V38,
            brief={"id": "l09", "course": "cs336", "speaker_persona": "an Oxford geometry lecturer"},
        )
        self.assertIn("an Oxford geometry lecturer", custom_p)
        self.assertNotIn("Stanford", custom_p)

    def test_strict_gold_guardrails_345_numbers_question_lock_spaces_and_env(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            lec = root / "lectures" / "phys101-l01"
            intake = root / "intake" / "phys101-l01"
            (lec / "src/acts/act1").mkdir(parents=True)
            (lec / "scripts").mkdir(parents=True)
            intake.mkdir(parents=True)

            # ANIM_NATIVE_WORKERS is accepted alongside CS336_NATIVE_WORKERS
            (lec / "scripts/render-native-canvas.mjs").write_text(
                "export function applyBackgroundPriority(){ os.setPriority(0,19); }\n"
                "const cap = process.env.ANIM_NATIVE_WORKERS;\n",
                encoding="utf-8",
            )
            self.assertEqual(check_guardrails.check_native_renderer_guard(lec), [])
            ren_env = render_host.build_render_env({"ANIM_NATIVE_WORKERS": "6"}, root=root, create_tmp=False)
            self.assertEqual(ren_env["ANIM_NATIVE_WORKERS"], "6")
            self.assertEqual(ren_env["CS336_NATIVE_WORKERS"], "6")

            # #345 positive hits (must all be caught) vs natural Chinese words (must all pass)
            bad_samples = [
                "相关系数零点九八",
                "七 B 与 六十七 B 模型",
                "四零五 B 旗舰",
                "百分之二十五采样",
                "准确率八成零二",
                "攀升至六四点七",
                "一点四万亿词元",
                "三百七二 TB 语料",
                "四十 GB 显存",
            ]
            good_samples = [
                "四类注意力机制",
                "百万级上下文窗口",
                "第一性原理推导",
                "三维相空间轨迹",
                "一成不变的假设",
                "相辅相成的两路分支",
                "稍微快一点点收敛",
                "一点一滴积累证据",
                "这一点一致",
                "这一点一定要记住",
                "这一点二者等价",
                "唯一 B 矩阵",
                "同一 K 子空间",
                "任一 M 维流形",
                "单一 B 通道",
                "第十一 B 组对照",
                "万一 B 分支失效",
                "从矩阵 A 映射到矩阵 B",
                "误差 0.98 与 7B / 67B / 25% / 372 TB",
            ]
            (lec / "src/acts/act1/bad.ts").write_text(
                "\n".join(f"const b{i} = {json.dumps(s, ensure_ascii=False)};" for i, s in enumerate(bad_samples)),
                encoding="utf-8",
            )
            bad_errs = check_guardrails.check_onscreen_spelled_numbers(lec)
            self.assertEqual(len(bad_errs), len(bad_samples), f"Unexpected #345 count: {bad_errs}")
            (lec / "src/acts/act1/bad.ts").unlink()

            (lec / "src/acts/act1/good.ts").write_text(
                "// 注释里的零点九八和百分之二十五不应报错\n"
                + "\n".join(f"const g{i} = {json.dumps(s, ensure_ascii=False)};" for i, s in enumerate(good_samples)),
                encoding="utf-8",
            )
            self.assertEqual(check_guardrails.check_onscreen_spelled_numbers(lec), [])

            # Question-mark lock & caption whitespace check (auto-triggered for course='phys101')
            (intake / "brief.json").write_text(
                json.dumps({"id": "phys101-l01", "course": "phys101", "status": "ready", "audio_language": "en", "subtitle_language": "zh"}),
                encoding="utf-8",
            )
            (intake / "narration.json").write_text(
                json.dumps([
                    {"id": "s01", "kind": "prose", "tts": "Why is action stationary?", "sub": "为什么作用量取极值？"},
                    {"id": "s02", "kind": "question", "tts": "Predict the path.", "sub": "请预测路径。"},
                ], ensure_ascii=False),
                encoding="utf-8",
            )
            q_errs = check_guardrails.check_question_mark_lock(intake)
            self.assertEqual(len(q_errs), 2)

            # Fix narration question marks, test leading/trailing space in cut.json
            (intake / "narration.json").write_text(
                json.dumps([
                    {"id": "s01", "kind": "prose", "tts": "Action is stationary along the true trajectory.", "sub": "真实轨迹上的作用量保持驻值。"},
                    {"id": "s02", "kind": "question", "tts": "Which trajectory minimizes total action?", "sub": "哪一条轨迹能让总作用量取极小值？"},
                ], ensure_ascii=False),
                encoding="utf-8",
            )
            (lec / "src/acts/act1/cut.json").write_text(
                json.dumps({
                    "fps": 60,
                    "scenes": [
                        {"id": "s01", "kind": "body", "frames": 180, "captions": [[0, 180, " 真实轨迹上的作用量保持驻值。"]]},
                        {"id": "s02", "kind": "question", "frames": 180, "holdFrames": 180, "captions": [[0, 180, "哪一条轨迹能让总作用量取极小值？"]]},
                    ],
                }, ensure_ascii=False),
                encoding="utf-8",
            )
            # Auto-gold activates for phys101 even when strict_gold=None!
            auto_errs, _ = check_guardrails.check_lecture_dir(lec, intake_dir=intake)
            self.assertTrue(any("首尾空格" in e or "不完全一致" in e for e in auto_errs))

            # Clean cut.json passes 100% under --strict-gold
            (lec / "src/acts/act1/cut.json").write_text(
                json.dumps({
                    "fps": 60,
                    "scenes": [
                        {"id": "s01", "kind": "body", "frames": 180, "captions": [[0, 180, "真实轨迹上的作用量保持驻值。"]]},
                        {"id": "s02", "kind": "question", "frames": 180, "holdFrames": 180, "captions": [[0, 180, "哪一条轨迹能让总作用量取极小值？"]]},
                    ],
                }, ensure_ascii=False),
                encoding="utf-8",
            )
            clean_errs, clean_warns = check_guardrails.check_lecture_dir(lec, intake_dir=intake, strict_gold=True)
            self.assertEqual((clean_errs, clean_warns), ([], []))

            # Inline ASCII space inside a long Chinese clause must never produce leading/trailing space captions
            inline_sub = "沿着第 11 段候选轨迹传播时邻近相位彼此抵消并留下驻值路径。"
            segs = cloud_align.split_zh_clause_safely(inline_sub, max_units=26.5)
            self.assertGreaterEqual(len(segs), 2)
            self.assertEqual("".join(segs), inline_sub)
            for seg in segs:
                self.assertEqual(seg, seg.strip(), f"Inline space split left trailing/leading whitespace: {segs!r}")
            self.assertTrue(any("第 11 段" in seg for seg in segs), f"'第 11 段' was torn apart: {segs!r}")

    def test_e08_reference_only_in_spring_2026_cs229_briefs(self):
        reference = "pipeline/examples/cs229-e08/README.md"
        self.assertTrue((slice_act_brief.ROOT / reference).is_file())
        for slug in ("cs229-s26-e01", "cs229-s26-e17", "cs229-l09", "l09"):
            with self.subTest(slug=slug), tempfile.TemporaryDirectory() as tmp:
                wt = Path(tmp)
                intake = wt / "intake" / slug
                act = wt / "lectures" / slug / "src/acts/act1"
                intake.mkdir(parents=True)
                act.mkdir(parents=True)
                (intake / "brief.json").write_text('{"acts":1}', encoding="utf-8")
                (intake / "storyboard.md").write_text("## Act 1", encoding="utf-8")
                (intake / "narration.json").write_text('[{"id":"a","tts":"","sub":""}]', encoding="utf-8")
                (act / "cut.json").write_text(
                    '{"scenes":[{"id":"a","kind":"prose","frames":60}]}', encoding="utf-8"
                )
                path = slice_act_brief.slice_act_brief(slug, 1, worktree_root=wt, out_path=wt / "brief.md")
                brief = path.read_text(encoding="utf-8")
                if slug in ("cs229-s26-e01", "cs229-s26-e17"):
                    self.assertIn(reference, brief)
                    self.assertIn("禁用辉光", brief)
                else:
                    self.assertNotIn(reference, brief)

    def test_slice_act_brief_and_codex_quota_saving_defaults(self):
        with tempfile.TemporaryDirectory() as tmp:
            wt = Path(tmp)
            idir = wt / "intake" / "econ-gt-01"
            idir.mkdir(parents=True)
            (idir / "brief.json").write_text(
                json.dumps({
                    "id": "econ-gt-01", "course": "econ-gt", "subject": "economics",
                    "lecture": 1, "title": "纳什均衡与囚徒困境", "format": "short",
                    "fps": 60, "acts": 2, "scenes_per_act": 2, "status": "ready",
                }, ensure_ascii=False),
                encoding="utf-8",
            )
            nar = [
                {"id": "payoff_matrix", "kind": "prose", "tts": "Two players choose strategies simultaneously.", "sub": "两名博弈参与者同时选择各自策略。"},
                {"id": "dominant_trap", "kind": "question", "tts": "Why do rational players land in a worse outcome?", "sub": "为什么理性个体反而会落入更差的结果？"},
                {"id": "nash_fixed_point", "kind": "prose", "tts": "At Nash equilibrium neither player benefits from unilateral deviation.", "sub": "在纳什均衡点上任何一方单方面偏离都无利可图。"},
                {"id": "repeated_cooperation", "kind": "prose", "tts": "Repeated interaction restores cooperation when future weight is high.", "sub": "当未来折现权重足够高时重复博弈能恢复合作。"},
            ]
            (idir / "narration.json").write_text(json.dumps(nar, ensure_ascii=False), encoding="utf-8")
            (idir / "voice-manifest.json").write_text(
                json.dumps({"fps": 60, "cues": [{"id": c["id"], "frames": 240, "seconds": 4.0, "wav": f"cues/{c['id']}.wav"} for c in nar]}),
                encoding="utf-8",
            )
            (idir / "word-timings.json").write_text(
                json.dumps({
                    "fps": 60,
                    "cues": [
                        {"id": c["id"], "frames": 240, "speech_start_frame": 6, "words": [{"word": "Nash", "frame": 60}], "sub_windows": [[6, 240, c["sub"]]]}
                        for c in nar
                    ],
                }, ensure_ascii=False),
                encoding="utf-8",
            )
            # Cue-ID storyboard without ## Act headings tests fallback slicer
            (idir / "storyboard.md").write_text(
                "# 博弈论分镜\n\n1. **`payoff_matrix`**\n- 2x2 收益矩阵\n2. **`dominant_trap`**\n- 占优策略剪头\n3. **`nash_fixed_point`**\n- 不动点\n4. **`repeated_cooperation`**\n- 折现因子\n",
                encoding="utf-8",
            )
            out_dir = wt / "local/tmp/sliced"
            rc = slice_act_brief.main(["econ-gt-01", "--worktree", str(wt), "--out-dir", str(out_dir)])
            self.assertEqual(rc, 0)
            b1 = (out_dir / "act1-brief.md").read_text(encoding="utf-8")
            b2 = (out_dir / "act2-brief.md").read_text(encoding="utf-8")
            self.assertIn("payoff_matrix", b1)
            self.assertIn("dominant_trap", b1)
            self.assertNotIn("nash_fixed_point", b1)
            self.assertIn("nash_fixed_point", b2)
            self.assertIn("3B1B Canvas 2D API", b1)
            self.assertIn("#345", b1)

        # Verify orchestrate_40m & dispatch_codex defaults: gpt-6.2-astra + high + network_access=false
        plan = orchestrate_40m.build_decoupled_plan("econ-gt-01", [1, 2])
        self.assertEqual(plan["model"], "gpt-6.2-astra")
        self.assertEqual(plan["effort"], "high")
        self.assertFalse(plan["allow_network"])
        self.assertEqual(
            render_host.infer_render_target("feat/econ-gt-01-40m-act2", "ECON-GT-01 Act 2/2"),
            {"lecture": "econ-gt-01", "kind": "act", "act": 2},
        )
        self.assertEqual(
            render_host.infer_render_target("feat/econ-gt-01-40m-scaffold | ECON-GT-01 全片总装"),
            {"lecture": "econ-gt-01", "kind": "shots"},
        )
        self.assertEqual(
            render_host.infer_render_target("bio-cell-intro full render"),
            {"lecture": "bio-cell-intro", "kind": "shots"},
        )
        with tempfile.TemporaryDirectory() as tmp_rt:
            rt = Path(tmp_rt)
            for s in ("econ-gt-01", "bio-cell-intro"):
                (rt / "lectures" / s).mkdir(parents=True)
                (rt / "lectures" / s / "package.json").write_text(
                    json.dumps({"scripts": {"render:40m:full": "node scripts/render-40m-master.mjs", "render:full": "node scripts/render-40m-master.mjs"}}),
                    encoding="utf-8",
                )
            self.assertEqual(
                render_host.infer_render_target("feat/econ-gt-01-40m-scaffold | ECON-GT-01 全片总装", root=rt),
                {"lecture": "econ-gt-01", "kind": "script", "script": "render:40m:full"},
            )
            self.assertEqual(
                render_host.infer_render_target("bio-cell-intro full render", root=rt),
                {"lecture": "bio-cell-intro", "kind": "script", "script": "render:40m:full"},
            )

    def test_act_audio_silence_splitting_and_449_question_boundary_gate(self):
        sr = act_audio.RATE_HZ
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            idir = root / "intake" / "phys101-l01"
            vdir = root / "local" / "voice" / "phys101-l01"
            idir.mkdir(parents=True)
            vdir.mkdir(parents=True)

            (idir / "brief.json").write_text(
                json.dumps({"id": "phys101-l01", "course": "phys101", "acts": 1, "scenes_per_act": 3, "status": "ready"}),
                encoding="utf-8",
            )
            cues = [
                {"id": "c1_intro", "kind": "prose", "tts": "Alpha beta gamma delta epsilon.", "sub": "甲乙丙丁。"},
                {"id": "c2_question", "kind": "question", "tts": "Which path minimizes total travel time?", "sub": "哪条路径耗时最短？"},
                {"id": "c3_answer", "kind": "prose", "tts": "The cycloid curve wins every single race.", "sub": "摆线在每次竞速中都获胜。"},
            ]
            (idir / "narration.json").write_text(json.dumps(cues, ensure_ascii=False), encoding="utf-8")

            # Continuous WAV: 0.2s sil + 2.0s tone + 0.6s sil (valley 1 @ ~2.5s) + 2.2s tone + 0.7s sil (valley 2 @ ~5.35s) + 2.1s tone + 0.2s sil = 8.0s (480f)
            cont_samples = (
                _make_silence(sr, 0.20)
                + _make_tone_segment(sr, 2.00, 220.0)
                + _make_silence(sr, 0.60)
                + _make_tone_segment(sr, 2.20, 260.0)
                + _make_silence(sr, 0.70)
                + _make_tone_segment(sr, 2.10, 300.0)
                + _make_silence(sr, 0.20)
            )
            raw_wav = root / "act1_raw.wav"
            act_audio.write_mono_wav_samples(cont_samples, raw_wav, sr=sr)

            recs, warns = act_audio.split_act_wav_acoustic(raw_wav, cues, vdir, act_no=1)
            self.assertEqual(warns, [])
            self.assertEqual(len(recs), 3)
            self.assertEqual(sum(r["frames"] for r in recs), 480)
            act_audio._update_voice_manifest(vdir, cues, recs, slug="phys101-l01")

            # Clean split must pass #449 boundary verification
            rep_ok = act_audio.verify_act_boundaries("phys101-l01", voice_dir=vdir, intake_dir=idir, root=root)
            self.assertTrue(rep_ok["ok"], f"Expected clean boundaries, got: {rep_ok['errors']}")

            # Now simulate #449 defect: cut c2_question 0.9s TOO EARLY right inside active tone (~4.45s instead of ~5.35s)!
            bad_res = act_audio.reslice_boundary(
                "phys101-l01", 1, "c2_question", 4.45,
                voice_dir=vdir, intake_dir=idir, root=root, snap_valley=False,
            )
            self.assertEqual(sum(c["frames"] for c in json.loads((vdir / "voice-manifest.json").read_text())["cues"]), 480)
            rep_bad = act_audio.verify_act_boundaries("phys101-l01", voice_dir=vdir, intake_dir=idir, root=root)
            self.assertFalse(rep_bad["ok"])
            self.assertTrue(any("#449 QUESTION-CLIP" in e for e in rep_bad["errors"]), rep_bad["errors"])
            suggested = rep_bad["acts"]["act1"][1]["suggested_valley"]
            self.assertIsNotNone(suggested)
            self.assertAlmostEqual(suggested["valley_mid"], 5.35, delta=0.15)

            # Zero-TTS repair using suggested valley restores 100% clean #449 pass with invariant frame total!
            act_audio.reslice_boundary(
                "phys101-l01", 1, "c2_question", suggested["valley_mid"],
                voice_dir=vdir, intake_dir=idir, root=root, snap_valley=True,
            )
            rep_fixed = act_audio.verify_act_boundaries("phys101-l01", voice_dir=vdir, intake_dir=idir, root=root)
            self.assertTrue(rep_fixed["ok"], rep_fixed["errors"])
            self.assertEqual(sum(c["frames"] for c in json.loads((vdir / "voice-manifest.json").read_text())["cues"]), 480)

    def test_drive_folder_routing_and_idempotent_bgm_upload_update(self):
        # 1. CS336 stays pinned to original CS336-Renders ID without calling gdrive mkdir/search
        self.assertEqual(drive_folder.resolve_course("l17"), "cs336")
        self.assertEqual(drive_folder.folder_name_for_course("cs336"), "CS336-Renders")
        cs_info = drive_folder.ensure_drive_folder("cs336", run_fn=lambda cmd: (_ for _ in ()).throw(AssertionError(cmd)))
        self.assertEqual(cs_info["id"], "17UN4mgMmmyzFvIYs8JWVDMlMGSO3P-Uj")

        # 2. Other courses map to <COURSE>-Renders
        self.assertEqual(drive_folder.resolve_course("mit1806-l01"), "mit1806")
        self.assertEqual(drive_folder.folder_name_for_course("mit1806"), "MIT1806-Renders")
        self.assertEqual(drive_folder.resolve_course("econ-gt-01"), "econ-gt")
        self.assertEqual(drive_folder.resolve_course("econ-gt"), "econ-gt")
        self.assertEqual(drive_folder.folder_name_for_course("econ-gt"), "ECON-GT-Renders")

        # 3. Safety guard rejects non-BGM MP4s, WAVs, and secrets
        for rejected in ("phys101-l01-40m-full.mp4", "act1.mp4", "voice.wav", ".env"):
            with self.assertRaises(ValueError):
                drive_folder.assert_bgm_master_mp4(Path(rejected))

        # 4. Simulated gdrive flow: mkdir + upload on first delivery, mutate update on second delivery
        with tempfile.TemporaryDirectory() as tmp:
            mp4 = Path(tmp) / "phys101-l01-40m-full-bgm.mp4"
            mp4.write_bytes(b"\x00" * 64)
            calls: list[list[str]] = []
            folder_files: list[dict] = []

            def fake_gdrive(cmd: list[str]):
                calls.append(cmd)
                if cmd[1:3] == ["readonly", "search"]:
                    return [{"id": "fld_phys_1", "name": "PHYS101-Renders"}] if folder_files else []
                if cmd[1:3] == ["mutate", "mkdir"]:
                    return {"id": "fld_phys_1", "name": "PHYS101-Renders"}
                if cmd[1:3] == ["readonly", "ls"]:
                    return list(folder_files)
                if cmd[1:3] == ["mutate", "upload"]:
                    rec = {"id": "file_bgm_99", "name": mp4.name}
                    folder_files.append(rec)
                    return rec
                if cmd[1:3] == ["mutate", "update"]:
                    return {"id": cmd[3], "name": mp4.name}
                raise AssertionError(f"Unexpected cmd: {cmd}")

            r1 = drive_folder.upload_or_update_master(mp4, run_fn=fake_gdrive)
            self.assertEqual((r1["course"], r1["folder_name"], r1["action"], r1["file_id"]),
                             ("phys101", "PHYS101-Renders", "uploaded", "file_bgm_99"))

            r2 = drive_folder.upload_or_update_master(mp4, run_fn=fake_gdrive)
            self.assertEqual((r2["action"], r2["file_id"]), ("updated", "file_bgm_99"))
            self.assertTrue(any(c[1:4] == ["mutate", "update", "file_bgm_99"] for c in calls))

    def test_tex_guardrails_raw_ascii_math_cjk_and_cs336_exemption(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            # 1. Non-CS336 lecture with raw ASCII math in g.text() and CJK in g.tex()
            lec = root / "lectures" / "minimax-m4-p1"
            intake = root / "intake" / "minimax-m4-p1"
            (lec / "src" / "acts" / "act4").mkdir(parents=True)
            intake.mkdir(parents=True)
            (intake / "brief.json").write_text(json.dumps({"id": "minimax-m4-p1", "course": "minimax-m4"}), encoding="utf-8")

            bad_scene = """
            export function demo(g: any, b: any) {
              const t = b.fade('eq13_wall', 0.4);
              const u = on(b, 'd_k_step', 24);
              g.text('N_exp = H_q N k B_k', 960, 300, 32, 'formula');
              g.text('索引查询头 · H_I = 16', 960, 360, 28, 'anchor');
              g.text('P_dyn ∝ f^κ', 960, 420, 32, 'formula');
              g.text('[q^I_(1,i) ; ... ; q^I_(16,i)]', 960, 480, 26, 'formula');
              g.text('rms_norm_forward', 960, 540, 24, 'sample', {font: 'mono'});
              g.text('paper_fig_6', 960, 580, 20, 'source');
              g.tex('\\\\frac{F_{\\\\text{MMA}}}{N_{\\\\text{exp}}} = 2(d_k + d_v)', 960, 640, 36, 'formula');
              texWithGloss(g, '头维 ·', 'd_I = 128', 960, 700, 28);
              g.tex('\\\\text{索引} H_I = 16', 960, 760, 32, 'formula');
              texWithGloss(g, '测试', '\\\\text{非法中文} d_k', 960, 810, 28);
            }
            """
            (lec / "src" / "acts" / "act4" / "eq13.ts").write_text(bad_scene, encoding="utf-8")
            errs = check_guardrails.check_onscreen_tex_guard(lec, intake_dir=intake)
            raw_errs = [e for e in errs if "[TEX-RAW]" in e]
            cjk_errs = [e for e in errs if "[TEX-CJK]" in e]
            self.assertEqual(len(raw_errs), 4, raw_errs)
            self.assertEqual(len(cjk_errs), 2, cjk_errs)
            # Ensure mono code, source role, cue names, and valid g.tex() were NOT flagged
            self.assertFalse(any("rms_norm_forward" in e or "paper_fig_6" in e or "eq13_wall" in e or "d_k_step" in e for e in errs))
            self.assertFalse(any("F_{\\\\text{MMA}}" in e for e in errs))

            # 2. Clean upgraded scene passes with 0 errors
            clean_scene = """
            export function demo(g: any, b: any) {
              const t = b.fade('eq13_wall', 0.4);
              g.tex('N_{\\\\text{exp}} = H_q N k B_k', 960, 300, 32, 'formula', {write: t});
              texWithGloss(g, '索引查询头 ·', 'H_I = 16', 960, 360, 28);
              g.tex('P_{\\\\text{dyn}} \\\\propto f^\\\\kappa', 960, 420, 32, 'formula');
              g.text('sfu_exponential_wall_dh256_eq13', 960, 480, 24, 'sample', {font: 'mono'});
            }
            """
            (lec / "src" / "acts" / "act4" / "eq13.ts").write_text(clean_scene, encoding="utf-8")
            self.assertEqual(check_guardrails.check_onscreen_tex_guard(lec, intake_dir=intake), [])

            # 3. Historical CS336 lectures stay exempt from [TEX-RAW] so OPEN PRs #80..#189 have zero conflict
            cs_lec = root / "lectures" / "l17"
            (cs_lec / "src" / "acts" / "act1").mkdir(parents=True)
            (cs_lec / "src" / "acts" / "act1" / "legacy.ts").write_text(
                "g.text('d_k = 128', 960, 300, 28, 'formula');\n", encoding="utf-8"
            )
            self.assertEqual(check_guardrails.check_onscreen_tex_guard(cs_lec), [])

            # 4. [TEX-WRITE-FLOOR] blocks non-zero floor expressions in write: across all courses
            wf_scene = """
            export function demo(g: any, b: any) {
              const u = on(b, 'eq', 48);
              g.tex('P = f^2', 960, 200, 32, 'formula', {a: mix(0.4, 1, u), write: mix(0.45, 1, u)});
              g.tex('Q = g^2', 960, 260, 32, 'formula', {a: 1, write: mix(.3, 1, u)});
              g.tex('R = h^2', 960, 320, 32, 'formula', {a: 1, write: 0.35 + 0.65 * u});
              g.tex('S = k^2', 960, 380, 32, 'formula', {a: 1, write: .4 + .6 * u});
              g.tex('T = m^2', 960, 440, 32, 'formula', {a: 1, write: 0.6 * u + 0.4});
              // Valid patterns must pass:
              g.tex('A = 1', 960, 500, 32, 'formula', {a: mix(0.4, 1, u), write: 1});
              g.tex('B = 2', 960, 560, 32, 'formula', {a: u, write: on(b, 'eq', 48)});
              g.tex('C = 3', 960, 620, 32, 'formula', {a: u, write: mix(0, 1, u)});
              g.tex('D = 4', 960, 680, 32, 'formula', {a: u, write: mix(0.0, 1, u)});
            }
            """
            (cs_lec / "src" / "acts" / "act1" / "write_floor.ts").write_text(wf_scene, encoding="utf-8")
            wf_errs = [e for e in check_guardrails.check_onscreen_tex_guard(cs_lec) if "[TEX-WRITE-FLOOR]" in e]
            self.assertEqual(len(wf_errs), 5, wf_errs)

    def test_multi_act_starter_has_latex_and_cinema_v3_engine(self):
        starter = Path(__file__).resolve().parents[2] / "production/cs336-lecture-animation/assets/multi-act-starter"
        pkg = json.loads((starter / "package.json").read_text(encoding="utf-8"))
        self.assertIn("mathjax-full", pkg.get("dependencies", {}))
        self.assertTrue((starter / "src/tex.ts").is_file())
        self.assertTrue((starter / "src/cinema3d.ts").is_file())
        stage_src = (starter / "src/stage.ts").read_text(encoding="utf-8")
        for sym in ("tex(", "gradRect(", "zoomRibbon(", "poly(", "bezier("):
            self.assertIn(sym, stage_src)
        inst_src = (starter / "src/instruments.ts").read_text(encoding="utf-8")
        chk_src = (starter / "scripts/check-act-frames.ts").read_text(encoding="utf-8")
        self.assertIn("TEX_MAX_WRITE_FRAMES", chk_src)
        self.assertIn("tex starts half-written at f=0", chk_src)
        self.assertIn("tex stalled half-written", chk_src)
        self.assertIn("texWithGloss", inst_src)
        self.assertIn("texRow", inst_src)

    def test_scaffold_render_40m_act_defaults_showcaps_from_env(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            tpl = root / "legacy-tpl"
            (tpl / "scripts").mkdir(parents=True)
            (tpl / "src").mkdir(parents=True)
            (tpl / "package.json").write_text(
                json.dumps({"name": "l08-remotion", "scripts": {}}),
                encoding="utf-8",
            )
            legacy_render = (
                "const actNo=Number(posArgs[0]);\n"
                "assert.ok(actNo>=1&&actNo<=7,'<1..7>');\n"
                "const skipCheck=hasFlag('skip-check');\n"
                "const hash=computeSceneHash(rt,{row,showCaps:true,engineTag});\n"
                "await renderScenesNative({scenes:missScenes,showCaps:true,fps:60});\n"
            )
            (tpl / "scripts" / "render-40m-act.mjs").write_text(legacy_render, encoding="utf-8")
            dst = root / "out"
            scaffold_40m._copy_and_parameterize_template(
                tpl, dst, "cs229-l01", course="cs229", lec_num=1, act_counts=[12] * 5
            )
            out_txt = (dst / "scripts" / "render-40m-act.mjs").read_text(encoding="utf-8")
            self.assertIn("const showCaps=process.env.ANIM_BURN_SUBTITLES!=='0';", out_txt)
            self.assertNotIn("showCaps:true", out_txt)
            self.assertIn("actNo<=5", out_txt)
            # Default multi-act-starter template also ships with ANIM_BURN_SUBTITLES guard
            starter_render = (
                Path(__file__).resolve().parents[2]
                / "production/cs336-lecture-animation/assets/multi-act-starter/scripts/render-40m-act.mjs"
            ).read_text(encoding="utf-8")
            self.assertIn("const showCaps=process.env.ANIM_BURN_SUBTITLES!=='0';", starter_render)


if __name__ == "__main__":
    unittest.main()

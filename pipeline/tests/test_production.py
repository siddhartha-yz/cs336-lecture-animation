import json
from pathlib import Path
from shutil import copytree
import sys
import tempfile
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import lecture
import score
import gemini_tts
import gemini_music
import ingest_web_tts
import check_palette
import check_guardrails
import review_clips
import dispatch_codex
import render_host
import orchestrate_40m
import cloud_align
import scaffold_40m
sys.path.insert(0,str(lecture.KIT/"scripts"))
from prepare_narration import voice_budget
from locate_feedback import to_frame, locate


class IntakeTests(unittest.TestCase):
    def test_intake_produces_real_voice_candidates(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            data=root/"intake"
            copytree(lecture.EXAMPLE,data)
            self.assertEqual(lecture.check("l16",data)["voice"],"科普声音")
            queue=root/"queue.json"
            lecture.script("prepare_narration.py",data/"narration.json","--out",queue)
            lecture.script("drama3_takes.py","check",queue)
            rows=json.loads(queue.read_text())
            self.assertEqual(len(rows),5)
            self.assertEqual(sum(r["cue"]=="ask" for r in rows),4)

    def test_native_pace_budget_excludes_reserved_time_and_duplicate_takes(self):
        cue={"sub":"0.7","tts":"零点七","kind":"question","N":4}
        count, capacity, (fast, slow)=voice_budget([cue],2,60)
        self.assertEqual((count,capacity),(3,250))
        self.assertAlmostEqual(fast,60.72)
        self.assertAlmostEqual(slow,60+180/230)
        with self.assertRaisesRegex(ValueError,"预留"):
            voice_budget([cue],1,60)

    def test_bootstrap_from_actual_kit_uses_remotion(self):
        with tempfile.TemporaryDirectory() as temp:
            dest=Path(temp)/"next"
            lecture.bootstrap({"lecture":17,"title":"实际新讲","format":"derivation"},dest)
            state=json.loads((dest/"src/data/cut.json").read_text())
            self.assertEqual((state["lecture"],state["fps"],state["title"],state["demo"],state["format"]),
                             (17,60,"实际新讲",True,"derivation"))
            self.assertTrue((dest/"VISUAL_CONSTITUTION_v2.md").is_file())
            self.assertTrue((dest/"src/hard-cuts.ts").is_file())
            self.assertTrue((dest/"scripts/check-hard-cuts.ts").is_file())
            self.assertIn("CS336_NATIVE_WORKERS",(dest/"scripts/render-native-canvas.mjs").read_text(encoding="utf-8"))

    def test_draft_cannot_begin_production(self):
        with tempfile.TemporaryDirectory() as temp:
            d=Path(temp)/"draft"
            lecture.new("l15-lower",d,"片名","derivation")
            self.assertIsNone(lecture.check("l15-lower",d,draft_ok=True))
            with self.assertRaisesRegex(ValueError,"ready"):
                lecture.check("l15-lower",d)


class ScoreTests(unittest.TestCase):
    def test_three_unique_seeds_and_native_cap(self):
        plan=score.read(lecture.EXAMPLE/"music.json")
        self.assertEqual(len(score.validate(plan)),1)
        plan["tracks"][0]["preview_seeds"]=[1,1,2]
        with self.assertRaisesRegex(ValueError,"种子"):
            score.validate(plan)
        plan["tracks"][0].update(preview_seeds=[1,2,3],duration_seconds=440)
        with self.assertRaisesRegex(ValueError,"拆"):
            score.validate(plan)

    def test_revised_prompt_cannot_reuse_old_audio(self):
        with tempfile.TemporaryDirectory() as temp:
            path=Path(temp)
            cues=score.validate(score.read(lecture.EXAMPLE/"music.json"))
            score.remember(path,cues)
            cues[0]["duration_seconds"]=100
            score.remember(path,cues)
            cues[0]["prompt"]+=" More piano."
            with self.assertRaisesRegex(ValueError,"输出目录"):
                score.remember(path,cues)


class ReviewTests(unittest.TestCase):
    def test_feedback_clock_uses_inclusive_start_and_exclusive_end(self):
        cut={"fps":60, "scenes":[
            {"id":"a","frames":60,"captions":[[0,59,"口播"]],"cues":{"move":59}},
            {"id":"b","frames":30,"captions":[]},
        ]}
        self.assertEqual(to_frame("00:00.999",60),59)
        self.assertEqual(locate(cut,59),("a",59,60,None,(59,"move"),None))
        self.assertEqual(locate(cut,to_frame("00:01",60)),("b",0,30,None,None,None))
        with self.assertRaisesRegex(ValueError,"超出"):
            locate(cut,to_frame("#90",60))


class V2WorkflowTests(unittest.TestCase):
    def test_v2_gemini_intake_requires_transcript_and_allows_no_music(self):
        with tempfile.TemporaryDirectory() as temp:
            d = Path(temp) / "l01"
            lecture.new("l01", d, "把字拼成词元", "engineering", tts_engine="gemini", no_music=True)
            brief = score.read(d / "brief.json")
            self.assertEqual((brief["tts_engine"], brief["voice"], brief["source_mode"]),
                             ("gemini", "gemini:Orus", "transcript"))
            self.assertEqual(score.read(d / "music.json"), {"mode": "none"})
            self.assertTrue((d / "transcript.md").is_file())
            brief["status"] = "ready"
            (d / "brief.json").write_text(json.dumps(brief, ensure_ascii=False), encoding="utf-8")
            (d / "narration.json").write_text(
                json.dumps([{"id": "open", "sub": "你好。", "tts": "你好。", "emotion": "E3", "kind": "prose", "N": 1, "seed": 1}]),
                encoding="utf-8",
            )
            (d / "storyboard.md").write_text("# 分镜\n\n真实物件说明。\n", encoding="utf-8")
            (d / "sources.md").write_text("# 资料来源\n\nCS336 L01 原录。\n", encoding="utf-8")
            (d / "transcript.md").write_text("# 原录\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "transcript.md"):
                lecture.check("l01", d)
            (d / "transcript.md").write_text("# 原录\n\n[00:00] Karpathy 原话摘录。\n", encoding="utf-8")
            checked = lecture.check("l01", d)
            self.assertEqual(checked["tts_engine"], "gemini")

    def test_gemini_tts_payload_wav_and_cache_reuse(self):
        payload = gemini_tts.build_request_payload("测试正文", "Charon")
        self.assertEqual(payload["generationConfig"]["responseModalities"], ["AUDIO"])
        self.assertEqual(payload["generationConfig"]["speechConfig"]["voiceConfig"]["prebuiltVoiceConfig"]["voiceName"], "Charon")
        self.assertEqual(gemini_tts.parse_pcm_rate("audio/L16;codec=pcm;rate=24000"), 24000)

        calls = []
        def fake_call(api_key, model, voice, prompt):
            calls.append((model, voice))
            # 0.5 second of silence @ 24kHz 16-bit mono = 24000 bytes
            return b"\x00\x00" * 12000, 24000

        cues = [{"id": "open", "sub": "开场", "tts": "开场测试", "emotion": "E1"}]
        with tempfile.TemporaryDirectory() as temp:
            out = Path(temp) / "voice"
            m1 = gemini_tts.synthesize_cues(cues, out, gemini_tts.DEFAULT_MODEL, "Charon", 60, gemini_tts.BASE_STYLE, "fake", call_fn=fake_call)
            self.assertEqual(len(calls), 1)
            self.assertEqual(m1["cues"][0]["frames"], 30)
            self.assertFalse(m1["cues"][0]["reused"])
            m2 = gemini_tts.synthesize_cues(cues, out, gemini_tts.DEFAULT_MODEL, "Charon", 60, gemini_tts.BASE_STYLE, "fake", call_fn=fake_call)
            self.assertEqual(len(calls), 1)
            self.assertTrue(m2["cues"][0]["reused"])

    def test_review_clips_plan_cuts_and_srt_gaps(self):
        short = review_clips.plan_cuts(120)
        self.assertEqual(len(short), 1)
        long_cuts = review_clips.plan_cuts(900, limit=340)
        self.assertEqual(len(long_cuts), 3)
        self.assertEqual(long_cuts[0][0], 0)
        self.assertEqual(long_cuts[-1][1], 900)
        srt = "1\n00:00:00,000 --> 00:00:05,000\nA\n\n2\n00:00:06,000 --> 00:00:10,000\nB\n"
        gaps = review_clips.parse_srt_gaps(srt, 10)
        self.assertEqual(len(gaps), 1)
        self.assertEqual(float(gaps[0][0]), 5.5)

    def test_dispatch_codex_command_and_prompts(self):
        issue = {"number": 7, "title": "[Episode] L01 - Pilot", "url": "https://example/issues/7", "body": "实现 L01 首幕"}
        prompt = dispatch_codex.build_issue_prompt(issue)
        self.assertIn("Closes #7", prompt)
        self.assertIn("stage:in-review", prompt)
        cmd = dispatch_codex.build_codex_command(prompt)
        self.assertEqual(cmd[:5], ["codex", "exec", "-m", "gpt-6.2-astra", "-c"])
        self.assertIn('model_reasoning_effort="high"', cmd)
        self.assertIn("sandbox_workspace_write.network_access=false", cmd)
        cmd_net = dispatch_codex.build_codex_command(prompt, effort="max", allow_network=True)
        self.assertIn('model_reasoning_effort="max"', cmd_net)
        self.assertIn("sandbox_workspace_write.network_access=true", cmd_net)

    def test_check_palette_enforces_3b1b_swatches_and_blocks_hardcoded_colors(self):
        with tempfile.TemporaryDirectory() as temp:
            lec = Path(temp) / "l02"
            (lec / "src/theme").mkdir(parents=True)
            entries = "\n".join(f"  {k}: '{v}'," for k, v in check_palette.CANONICAL_PALETTE.items())
            (lec / "src/theme/palette.ts").write_text(
                f"export const PALETTE = {{\n{entries}\n}} as const;\nexport const PAPER_EDGE = '#C8C6BE';\n",
                encoding="utf-8",
            )
            (lec / "src/scene.ts").write_text("import {PALETTE} from './theme/palette';\nexport const bg = PALETTE.bg;\n", encoding="utf-8")
            self.assertEqual(check_palette.check_lecture_dir(lec), [])

            (lec / "src/scene.ts").write_text("export const bad = '#0f172a';\n", encoding="utf-8")
            errs = check_palette.check_lecture_dir(lec)
            self.assertTrue(any("#0f172a" in e for e in errs))

            (lec / "src/scene.ts").write_text("export const grad = 'linear-gradient(#000, #fff)';\n", encoding="utf-8")
            errs = check_palette.check_lecture_dir(lec)
            self.assertTrue(any("渐变" in e for e in errs))

            (lec / "src/scene.ts").write_text("export const ok = 'rgb(a)';\nexport const bad = 'rgba(12, 34, 56, 0.5)';\n", encoding="utf-8")
            errs = check_palette.check_lecture_dir(lec)
            self.assertEqual(len(errs), 1)
            self.assertIn("rgba(12, 34, 56, 0.5)", errs[0])

    def test_gemini_music_payload_and_mime_extension(self):
        payload = gemini_music.build_music_payload("calm piano instrumental")
        self.assertEqual(payload["contents"][0]["role"], "user")
        self.assertEqual(payload["generationConfig"]["responseModalities"], ["AUDIO", "TEXT"])
        self.assertEqual(gemini_music.ext_from_mime("audio/mpeg"), ".mp3")
        self.assertEqual(gemini_music.ext_from_mime("audio/wav"), ".wav")

        # Vertex AI URL & OAuth token provider caching/refresh tests
        self.assertEqual(
            gemini_tts.build_generate_content_url("gemini-2.5-flash-preview-tts", backend="aistudio"),
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent",
        )
        self.assertEqual(
            gemini_tts.build_generate_content_url("gemini-2.5-flash-preview-tts", backend="vertex", project="demo-p", location="global"),
            "https://aiplatform.googleapis.com/v1/projects/demo-p/locations/global/publishers/google/models/gemini-2.5-flash-preview-tts:generateContent",
        )
        self.assertEqual(
            gemini_tts.build_generate_content_url("lyria-3-pro-preview", backend="vertex", project="demo-p", location="us-central1"),
            "https://us-central1-aiplatform.googleapis.com/v1/projects/demo-p/locations/us-central1/publishers/google/models/lyria-3-pro-preview:generateContent",
        )
        fetches = []
        tp = gemini_tts.VertexTokenProvider(fetch_fn=lambda: fetches.append(1) or f"tok-{len(fetches)}")
        self.assertEqual(tp.get(), "tok-1")
        self.assertEqual(tp.get(), "tok-1")  # cached
        self.assertEqual(tp.get(force_refresh=True), "tok-2")
        hdrs = gemini_tts.build_auth_headers(backend="vertex", token_provider=tp)
        self.assertEqual(hdrs["Authorization"], "Bearer tok-2")
        hdrs_ai = gemini_tts.build_auth_headers(backend="aistudio", api_key="dummy")
        self.assertEqual(hdrs_ai["x-goog-api-key"], "dummy")

    def test_ingest_web_tts_export_groups_cleanly(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            intake = root / "intake"
            intake.mkdir()
            cues = [{"id": f"c{i}", "sub": f"句{i}。", "tts": f"句{i}。"} for i in range(6)]
            (intake / "narration.json").write_text(json.dumps(cues, ensure_ascii=False), encoding="utf-8")
            md, plan = ingest_web_tts.export_web_blocks(intake, root / "out", explicit_counts=[2, 4])
            self.assertTrue(md.is_file())
            self.assertEqual([len(b["cues"]) for b in plan], [2, 4])

    def test_host_gpu_render_and_sandbox_offload_flags(self):
        import subprocess
        issue = {"number": 12, "title": "L01 完整正片 · Act 3/7：缩放定律（12 镜）", "url": "https://example/issues/12", "body": "实现 Act 3"}
        prompt_host = dispatch_codex.build_issue_prompt(issue, host_render=True)
        self.assertIn("严禁跑全幕/全片母片长渲染", prompt_host)
        self.assertIn("pipeline/render_host.py", prompt_host)
        prompt_legacy = dispatch_codex.build_issue_prompt(issue, host_render=False)
        self.assertNotIn("严禁跑全幕/全片母片长渲染", prompt_legacy)

        self.assertEqual(
            render_host.infer_render_target("feat/l02-40m-act5", "L02 Act 5/7"),
            {"lecture": "l02", "kind": "act", "act": 5},
        )
        self.assertEqual(
            render_host.infer_render_target("", "[Episode] L01 - Pilot"),
            {"lecture": "l01", "kind": "script", "script": "render:pilot"},
        )
        self.assertEqual(render_host.default_concurrency({}, cpu_threads=32), 16)
        self.assertEqual(render_host.default_concurrency({}, cpu_threads=4), 4)
        gpu_env = render_host.build_gpu_env({"CS336_FORCE_GPU": "1"}, concurrency=14, platform="linux")
        self.assertEqual(gpu_env["__NV_PRIME_RENDER_OFFLOAD"], "1")
        self.assertEqual(gpu_env["__GLX_VENDOR_LIBRARY_NAME"], "nvidia")
        self.assertEqual(gpu_env["REMOTION_CONCURRENCY"], "14")
        cpu_env = render_host.build_gpu_env({"CS336_DISABLE_GPU": "1"}, concurrency=8, platform="linux")
        self.assertNotIn("__NV_PRIME_RENDER_OFFLOAD", cpu_env)

        lb = lecture.KIT / "assets/remotion-starter/scripts/local-browser.cjs"
        js = (
            f"const t=require({json.dumps(str(lb))});"
            "const gEnv={CS336_FORCE_GPU:'1',PATH:process.env.PATH,REMOTION_BROWSER:process.env.REMOTION_BROWSER||''};"
            "const cEnv={CS336_DISABLE_GPU:'1',PATH:process.env.PATH,REMOTION_BROWSER:process.env.REMOTION_BROWSER||''};"
            "console.log(JSON.stringify({"
            "gpuCli:t.videoEncodeCliFlags({env:gEnv,platform:'linux'}),"
            "cpuCli:t.videoEncodeCliFlags({env:cEnv,platform:'linux'}),"
            "gpuRender:t.ensureFlag(['render','src/index.ts','Lecture','out.mp4'],gEnv,'linux'),"
            "cpuStill:t.ensureFlag(['still','src/index.ts','shift','out.png'],cEnv,'linux'),"
            "c32:t.defaultConcurrency({},32)"
            "}));"
        )
        # Only run browser flag check if a local Chrome/Chromium is present on PATH or REMOTION_BROWSER
        probe = subprocess.run(["node", "-e", js], capture_output=True, text=True)
        if probe.returncode == 0:
            res = json.loads(probe.stdout)
            self.assertEqual(res["gpuCli"], ["--hardware-acceleration=if-possible", "--video-bitrate=8M"])
            self.assertEqual(res["cpuCli"], ["--hardware-acceleration=disable", "--crf=18", "--x264-preset=veryfast"])
            self.assertIn("--chrome-mode=chrome-for-testing", res["gpuRender"])
            self.assertIn("--gl=vulkan", res["gpuRender"])
            self.assertIn("--hardware-acceleration=if-possible", res["gpuRender"])
            self.assertNotIn("--gl=vulkan", res["cpuStill"])
            self.assertEqual(res["c32"], 16)

    def test_gemini_tts_partial_only_preserves_existing_cues_and_en_director(self):
        en_prompt = gemini_tts.build_director_prompt("How does byte pair encoding compress text?", emotion="E1")
        self.assertIn("[Director instructions - do NOT read aloud]", en_prompt)
        self.assertNotIn("U-T-F-八", en_prompt)
        zh_prompt = gemini_tts.build_director_prompt("字节对编码如何压缩文本？", emotion="E1")
        self.assertIn("【朗读导演指令（勿念出）】", zh_prompt)

        def fake_call(api_key, model, voice, prompt):
            return b"\x00\x00" * 24000, 24000  # 1.0s = 60 frames

        all_cues = [
            {"id": "c1", "sub": "一", "tts": "First sentence.", "emotion": "E3"},
            {"id": "c2", "sub": "二", "tts": "Second sentence.", "emotion": "E3"},
            {"id": "c3", "sub": "三", "tts": "Third sentence.", "emotion": "E3"},
        ]
        with tempfile.TemporaryDirectory() as temp:
            out = Path(temp) / "voice"
            m_full = gemini_tts.synthesize_cues(
                all_cues, out, gemini_tts.DEFAULT_MODEL, "Orus", 60, None, "fake",
                call_fn=fake_call, all_cue_ids=["c1", "c2", "c3"]
            )
            self.assertEqual([c["id"] for c in m_full["cues"]], ["c1", "c2", "c3"])
            self.assertEqual(m_full["total_frames"], 180)
            # Re-synthesizing only c2 must preserve c1 and c3 in exact order!
            m_partial = gemini_tts.synthesize_cues(
                [all_cues[1]], out, gemini_tts.DEFAULT_MODEL, "Orus", 60, None, "fake",
                call_fn=fake_call, all_cue_ids=["c1", "c2", "c3"]
            )
            self.assertEqual([c["id"] for c in m_partial["cues"]], ["c1", "c2", "c3"])
            self.assertEqual(m_partial["total_frames"], 180)

    def test_score_lyria_and_none_choose_without_keyerror(self):
        lyria_plan = {
            "mode": "lyria",
            "tracks": [
                {"role": "movement-1", "prompt": "Calm felt piano instrumental."},
                {"role": "movement-2", "prompt": "Warm marimba ostinato instrumental."},
            ],
        }
        cues = score.validate(lyria_plan)
        chosen = score.choose(cues, ["movement-2"])
        self.assertEqual(len(chosen), 1)
        self.assertEqual(chosen[0]["role"], "movement-2")
        self.assertEqual(score.choose(score.validate({"mode": "none"}), None), [])

    def test_english_voice_budget_and_pi_check(self):
        from prepare_narration import prepare
        en_cues = [
            {
                "id": "pi_cue",
                "sub": "圆周率 π 约为 3.14。",
                "tts": "The constant pi is roughly three point one four.",
                "emotion": "E3",
                "kind": "prose",
            }
        ]
        compiled = list(prepare(en_cues))
        self.assertEqual(len(compiled), 1)
        words, cap, _ = voice_budget(en_cues, 2, 10)
        self.assertEqual(words, 9)
        self.assertGreater(cap, 200)

    def test_lecture_check_rejects_untouched_placeholder_and_storyboard_id_mismatch(self):
        with tempfile.TemporaryDirectory() as temp:
            d = Path(temp) / "l05"
            lecture.new("l05", d, "显卡到底读了几次", "master", no_music=True)
            brief = score.read(d / "brief.json")
            brief["status"] = "ready"
            (d / "brief.json").write_text(json.dumps(brief, ensure_ascii=False), encoding="utf-8")
            (d / "narration.json").write_text(
                json.dumps([{"id": "cue_a", "sub": "开场。", "tts": "Opening line.", "emotion": "E3", "kind": "prose"}]),
                encoding="utf-8",
            )
            # Untouched template placeholder in storyboard.md must be rejected
            with self.assertRaisesRegex(ValueError, "没有实际正文"):
                lecture.check("l05", d)
            (d / "storyboard.md").write_text("# 分镜\n\n1. **`wrong_id`**（Act 1.1）\n- 主装置\n", encoding="utf-8")
            (d / "sources.md").write_text("# 来源\n\nFlashAttention 论文。\n", encoding="utf-8")
            (d / "transcript.md").write_text("# 原录\n\n[00:00] GPU bandwidth lecture.\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "storyboard.md 第 1 镜 ID"):
                lecture.check("l05", d)
            (d / "storyboard.md").write_text("# 分镜\n\n1. **`cue_a`**（Act 1.1）\n- 主装置\n", encoding="utf-8")
            self.assertEqual(lecture.check("l05", d)["format"], "master")

    def test_check_palette_catches_4digit_hex_and_url_same_line_and_comments(self):
        with tempfile.TemporaryDirectory() as temp:
            lec = Path(temp) / "l03"
            (lec / "src/theme").mkdir(parents=True)
            entries = "\n".join(f"  {k}: '{v}'," for k, v in check_palette.CANONICAL_PALETTE.items())
            (lec / "src/theme/palette.ts").write_text(
                f"export const PALETTE = {{\n{entries}\n}} as const;\nexport const PAPER_EDGE = '#C8C6BE';\n",
                encoding="utf-8",
            )
            # Block comment with #123456 should be ignored, but #0f1f on same line as https:// must be caught!
            (lec / "src/scene.ts").write_text(
                "/* comment #abcdef */\nexport const u = 'https://example.com'; export const c = '#0f1f';\n",
                encoding="utf-8",
            )
            errs = check_palette.check_lecture_dir(lec)
            self.assertEqual(len(errs), 1)
            self.assertIn("#0f1f", errs[0])

    def test_dispatch_codex_worktree_add_dir_with_no_network_and_effort_guard(self):
        with self.assertRaises(ValueError):
            dispatch_codex.build_codex_command("hi", effort='max"\nfoo="bar')
        wt = dispatch_codex.ROOT / "local/worktrees/feat__l01-40m-act1"
        cmd = dispatch_codex.build_codex_command("hi", allow_network=False, workdir=wt)
        self.assertIn("--add-dir", cmd)
        self.assertNotIn("sandbox_workspace_write.network_access=true", cmd)

    def test_render_host_legacy_out_argument_order_and_locate_hold_frames(self):
        cmd_pilot = render_host.render_target(
            {"lecture": "l01", "kind": "script", "script": "render:pilot"},
            out_mp4=Path("/tmp/test-pilot.mp4"),
            dry_run=True,
        )
        # arg[0] after '--' must be voice dir, arg[1] must be output mp4
        sep = cmd_pilot.index("--")
        self.assertTrue(cmd_pilot[sep + 1].endswith("local/voice/l01-pilot"))
        self.assertEqual(cmd_pilot[sep + 2], "/tmp/test-pilot.mp4")

        cut = {"fps": 60, "scenes": [{"id": "q1", "frames": 100, "holdFrames": 180, "captions": [[0, 100, "问？"]]}]}
        self.assertEqual(locate(cut, 250)[0], "q1")
        self.assertEqual(to_frame("01m02.500s", 60), 3750)

    def test_perf_optimizations_effort_tier_orchestrator_parallel_tts_and_ingest(self):
        # 1. Effort tiering: both Issue and PR rework default to quota-efficient high (--effort max overrides)
        self.assertEqual(dispatch_codex.resolve_effort(None, is_pr=False), "high")
        self.assertEqual(dispatch_codex.resolve_effort(None, is_pr=True), "high")
        self.assertEqual(dispatch_codex.resolve_effort("max", is_pr=False), "max")
        self.assertEqual(dispatch_codex.resolve_effort("max", is_pr=True), "max")

        # 2. render_host passes through engine/shards/no-cache/skip-check
        cmd_act = render_host.render_target(
            {"lecture": "l01", "kind": "act", "act": 2},
            engine="remotion",
            shards=4,
            no_cache=True,
            skip_check=True,
            dry_run=True,
        )
        self.assertEqual(
            cmd_act,
            ["node", "scripts/render-40m-act.mjs", "2", "--engine=remotion", "--shards=4", "--no-cache", "--skip-check"],
        )

        # 3. Decoupled dual-semaphore plan
        plan = orchestrate_40m.build_decoupled_plan("L02", [1, 2, 3], codex_workers=4, render_workers=2, engine="native")
        self.assertEqual(plan["codex_workers"], 4)
        self.assertEqual(plan["render_workers"], 2)
        self.assertEqual(plan["branches"], ["feat/l02-40m-act1", "feat/l02-40m-act2", "feat/l02-40m-act3"])

        # 4. Parallel Gemini TTS preserves deterministic cue ordering
        def fake_call(api_key, model, voice, prompt):
            return b"\x00\x00" * 12000, 24000

        cues = [{"id": f"k{i}", "sub": f"句{i}", "tts": f"Line {i}.", "emotion": "E3"} for i in range(6)]
        with tempfile.TemporaryDirectory() as temp:
            m = gemini_tts.synthesize_cues(
                cues, Path(temp) / "v", gemini_tts.DEFAULT_MODEL, "Orus", 60, None, "fake",
                call_fn=fake_call, workers=4,
            )
            self.assertEqual([c["id"] for c in m["cues"]], [f"k{i}" for i in range(6)])
            self.assertEqual(m["total_frames"], 180)

        # 5. Single-pass silencedetect log parser
        sil = ingest_web_tts.parse_silences_log(
            "[silencedetect @ 0x1] silence_start: 1.200\n[silencedetect @ 0x1] silence_end: 1.800 | silence_duration: 0.600\n"
        )
        self.assertEqual(sil, [{"start": 1.2, "end": 1.8, "mid": 1.5, "dur": 0.6}])

    def test_orchestrate_40m_parse_act_targets_and_guard(self):
        t_issues = orchestrate_40m.parse_act_targets([1, 2, 3], issues=[24, 25, 26])
        self.assertEqual(t_issues, {1: ("issue", 24), 2: ("issue", 25), 3: ("issue", 26)})
        plan = orchestrate_40m.build_decoupled_plan("l02", [1, 2, 3], targets=t_issues)
        self.assertEqual(plan["targets"], {"1": "issue#24", "2": "issue#25", "3": "issue#26"})

        t_prs = orchestrate_40m.parse_act_targets([2, 4], prs=[31, 32])
        self.assertEqual(t_prs, {2: ("pr", 31), 4: ("pr", 32)})
        self.assertEqual(orchestrate_40m.parse_act_targets([1, 2], render_only=True), {1: None, 2: None})

        with self.assertRaisesRegex(ValueError, "必须显式指定"):
            orchestrate_40m.parse_act_targets([1, 2])
        with self.assertRaisesRegex(ValueError, "数量"):
            orchestrate_40m.parse_act_targets([1, 2], issues=[24])
        with self.assertRaisesRegex(ValueError, "不能同时"):
            orchestrate_40m.parse_act_targets([1], issues=[24], prs=[31])
        with self.assertRaisesRegex(ValueError, "--render-only"):
            orchestrate_40m.parse_act_targets([1], issues=[24], render_only=True)

    def test_codex_cloud_dispatch_orchestration_and_manifest_sync(self):
        # 1. Manifest sanitizer strips absolute paths and keeps relative paths intact
        raw_manifest = {
            "fps": 60,
            "full_wav": "/home/user/project/local/voice/l09/full.wav",
            "total_frames": 180,
            "cues": [
                {"id": "c1", "act": 1, "frames": 180, "wav": "/home/user/project/local/voice/l09/cues/001.wav"},
            ],
        }
        cleaned = lecture.sanitize_voice_manifest(raw_manifest, voice_dir="/home/user/project/local/voice/l09")
        self.assertEqual(cleaned["full_wav"], "full.wav")
        self.assertEqual(cleaned["cues"][0]["wav"], "cues/001.wav")

        # 2. Codex Cloud command builder & validation
        cmd = dispatch_codex.build_codex_cloud_command(
            "demo prompt",
            env_id="env_abc123",
            branch="feat/l02-40m-act1",
            attempts=2,
            model="gpt-6.2-astra",
            effort="max",
            codex_bin="codex",
        )
        self.assertEqual(
            cmd,
            [
                "codex", "cloud", "exec",
                "--env", "env_abc123",
                "--attempts", "2",
                "--branch", "feat/l02-40m-act1",
                "-c", 'model="gpt-6.2-astra"',
                "-c", 'model_reasoning_effort="max"',
                "demo prompt",
            ],
        )
        with self.assertRaises(ValueError):
            dispatch_codex.build_codex_cloud_command("p", env_id="env_x", attempts=5)

        # 3. Cloud prompt adapts to intake voice-manifest fallback & skips remote git push
        issue_prompt = dispatch_codex.build_issue_prompt(
            {"number": 42, "title": "L02 Act 1", "body": "spec", "url": "https://example.invalid/42"},
            in_cloud=True,
        )
        self.assertIn("Codex Cloud", issue_prompt)
        self.assertIn("intake/<id>/voice-manifest.json", issue_prompt)
        self.assertIn("codex cloud apply", issue_prompt)

        # 4. Task ID & status parsers handle URL, bare ID, text, and JSON outputs
        self.assertEqual(
            dispatch_codex.parse_cloud_task_id("Submitted: https://chatgpt.com/codex/tasks/task_e_68f123abc"),
            "task_e_68f123abc",
        )
        self.assertEqual(dispatch_codex.parse_cloud_task_id("task_abc123456"), "task_abc123456")
        self.assertEqual(dispatch_codex.parse_cloud_task_status("[READY] diff available"), "ready")
        self.assertEqual(dispatch_codex.parse_cloud_task_status("Status: in_progress"), "running")
        self.assertEqual(dispatch_codex.parse_cloud_task_status('{"status": "failed"}'), "failed")

        # 5. Orchestrator cloud plan defaults to all-acts parallel coding & render_workers=1
        plan_cloud = orchestrate_40m.build_decoupled_plan(
            "l02", [1, 2, 3, 4, 5, 6, 7], cloud=True, cloud_env="env_123", attempts=1,
        )
        self.assertEqual(plan_cloud["mode"], "cloud")
        self.assertEqual(plan_cloud["codex_workers"], 7)
        self.assertEqual(plan_cloud["render_workers"], 1)
        self.assertTrue(plan_cloud["auto_render"])

        plan_bon = orchestrate_40m.build_decoupled_plan(
            "l02", [1, 2], cloud=True, cloud_env="env_123", attempts=3,
        )
        self.assertFalse(plan_bon["auto_render"])
        plan_bon_apply = orchestrate_40m.build_decoupled_plan(
            "l02", [1, 2], cloud=True, cloud_env="env_123", attempts=3, apply_attempt=2,
        )
        self.assertTrue(plan_bon_apply["auto_render"])

        # 6. Local cloud-VM passthrough: --local --model --effort --codex-workers --native-workers
        import asyncio
        from unittest import mock

        plan_local = orchestrate_40m.build_decoupled_plan(
            "l07", [3, 4, 5], codex_workers=3, render_workers=1, engine="native",
            cloud=False, model="gpt-6.2-astra", effort="max", native_workers=8,
        )
        self.assertEqual(plan_local["mode"], "local")
        self.assertEqual(plan_local["codex_workers"], 3)
        self.assertEqual(plan_local["render_workers"], 1)
        self.assertEqual(plan_local["model"], "gpt-6.2-astra")
        self.assertEqual(plan_local["effort"], "max")
        self.assertEqual(plan_local["native_workers"], 8)

        seen_cmds = []

        async def fake_run_async(cmd, cwd=orchestrate_40m.ROOT, env=None):
            seen_cmds.append(cmd)
            return 0, "", ""

        with mock.patch.object(orchestrate_40m, "_run_async", side_effect=fake_run_async):
            asyncio.run(
                orchestrate_40m.run_act_decoupled(
                    "l07", 3, ("issue", 115),
                    asyncio.Semaphore(3), asyncio.Semaphore(1),
                    engine="native", cloud=False, model="gpt-6.2-astra", effort="max", native_workers=8,
                )
            )
        self.assertEqual(len(seen_cmds), 2)
        self.assertIn("--model", seen_cmds[0])
        self.assertIn("gpt-6.2-astra", seen_cmds[0])
        self.assertIn("--effort", seen_cmds[0])
        self.assertIn("max", seen_cmds[0])
        self.assertIn("--local", seen_cmds[0])
        self.assertIn("--native-workers", seen_cmds[1])
        self.assertIn("8", seen_cmds[1])

    def test_cloud_first_v3_dotenv_auto_routing_and_word_timings(self):
        import os
        import struct
        import wave
        from unittest import mock

        # 1. .env auto-routing + --local override + mutual exclusion
        with tempfile.TemporaryDirectory() as temp:
            tmp_root = Path(temp)
            with mock.patch.dict(os.environ, {}, clear=False):
                os.environ.pop(dispatch_codex.CLOUD_ENV_VAR, None)
                self.assertFalse(dispatch_codex.resolve_cloud_mode(root=tmp_root))
                (tmp_root / ".env").write_text('CODEX_CLOUD_ENV="env_dotenv_999"\n', encoding="utf-8")
                self.assertEqual(dispatch_codex.lookup_cloud_env(root=tmp_root), "env_dotenv_999")
                self.assertTrue(dispatch_codex.resolve_cloud_mode(root=tmp_root))
                self.assertFalse(dispatch_codex.resolve_cloud_mode(local_flag=True, root=tmp_root))
                with self.assertRaises(ValueError):
                    dispatch_codex.resolve_cloud_mode(cloud_flag=True, local_flag=True, root=tmp_root)

        # 2. Anti-Whisper & word-timings.json guardrails in both Issue and PR prompts
        issue_p = dispatch_codex.build_issue_prompt(
            {"number": 77, "title": "L03 Act 1", "body": "spec", "url": "https://example.invalid/77"},
            in_cloud=True,
        )
        pr_p = dispatch_codex.build_pr_rework_prompt(
            {"number": 88, "title": "L03 Act 1 PR", "headRefName": "feat/l03-40m-act1", "reviews": []},
            in_cloud=True,
        )
        for p_txt in (issue_p, pr_p):
            self.assertIn("word-timings.json", p_txt)
            self.assertIn("严禁", p_txt)
            self.assertIn("Whisper", p_txt)

        # 3. Zero-RAM energy word-timings alignment preserves verbatim Chinese subtitle & monotonic frames
        with tempfile.TemporaryDirectory() as temp:
            wav_p = Path(temp) / "sample.wav"
            sr = 24000
            # 0.5s silence + 1.5s tone + 0.5s silence + 1.5s tone = 4.0s (240 frames @ 60fps)
            samples = (
                [0] * (sr // 2)
                + [12000 if (i % 20) < 10 else -12000 for i in range(int(sr * 1.5))]
                + [0] * (sr // 2)
                + [14000 if (i % 16) < 8 else -14000 for i in range(int(sr * 1.5))]
            )
            with wave.open(str(wav_p), "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(sr)
                wf.writeframes(struct.pack(f"<{len(samples)}h", *samples))

            sub = "模型先看到词元，再把它们映射到高维向量空间。接着注意力层负责汇聚上下文！"
            tts = "The model first sees tokens, then maps them into vectors. Next attention gathers context."
            res = cloud_align.align_cue_energy("c_demo", tts, sub, frames=240, wav_path=wav_p, fps=60)
            self.assertEqual(res["frames"], 240)
            self.assertGreaterEqual(len(res["words"]), 10)
            word_frames = [w["frame"] for w in res["words"]]
            self.assertEqual(word_frames, sorted(word_frames))
            self.assertTrue(all(0 <= f < 240 for f in word_frames))
            # Verbatim Chinese subtitle reconstruction & monotonic frame windows
            self.assertEqual("".join(w[2] for w in res["sub_windows"]), sub)
            self.assertEqual(res["sub_windows"][-1][1], 240)
            for idx, (f0, f1, _) in enumerate(res["sub_windows"]):
                self.assertLess(f0, f1)
                if idx > 0:
                    self.assertGreaterEqual(f0, res["sub_windows"][idx - 1][1])

    def test_guardrails_blocks_legacy_hard_cut_renderer_and_caption_tail_gaps(self):
        # 1. Repository-wide scan must pass cleanly on main (L01-L03, l15-upper, remotion-starter, intake/l01..l08)
        repo_errs, _, scanned = check_guardrails.check_all(lecture.ROOT)
        self.assertEqual(repo_errs, [])
        self.assertGreaterEqual(scanned, 4)

        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            lec = root / "l07"
            (lec / "src").mkdir(parents=True)
            (lec / "scripts").mkdir(parents=True)

            # 2. Legacy story.ts hard-cut bug signatures must be blocked
            (lec / "src/story.ts").write_text(
                "function poseStats(poses){\n"
                "  if (m.kind==='text' && m.a>=0.45) texts.add(`${m.value}@${Math.round(m.x/24)},${Math.round(m.y/24)}`);\n"
                "  if (Math.abs(b.sumA - a.sumA) >= 9.0) return true;\n"
                "}\n",
                encoding="utf-8",
            )
            story_errs = check_guardrails.check_story_hard_cut_guard(lec)
            self.assertEqual(len(story_errs), 3)

            # Clean story.ts delegating to hard-cuts.ts (even with baseMarkKey using m.x/18 & dot m.x/24) must pass
            (lec / "src/story.ts").write_text(
                "import {detectHardSwitches} from './hard-cuts';\n"
                "function baseMarkKey(m){\n"
                "  if(m.kind==='text') return `T:${Math.round(m.x/18)}`;\n"
                "  if(m.kind==='dot') return `D:${Math.round(m.x/24)},${Math.round(m.y/24)}`;\n"
                "  return `R:${Math.round(m.box[0]/24)}`;\n"
                "}\n",
                encoding="utf-8",
            )
            self.assertEqual(check_guardrails.check_story_hard_cut_guard(lec), [])

            # 3. render-native-canvas.mjs must enforce CS336_NATIVE_WORKERS and background priority
            (lec / "scripts/render-native-canvas.mjs").write_text("export async function renderScenesNative(){}\n", encoding="utf-8")
            ren_errs = check_guardrails.check_native_renderer_guard(lec)
            self.assertEqual(len(ren_errs), 2)
            (lec / "scripts/render-native-canvas.mjs").write_text(
                "export function applyBackgroundPriority(){ os.setPriority(0,19); }\n"
                "const cap = process.env.CS336_NATIVE_WORKERS;\n",
                encoding="utf-8",
            )
            self.assertEqual(check_guardrails.check_native_renderer_guard(lec), [])

            # 4. Subtitle tail-gap and narration verbatim checks
            intake = root / "intake_l07"
            intake.mkdir()
            (intake / "brief.json").write_text(
                json.dumps({"status": "ready", "audio_language": "en", "subtitle_language": "zh"}),
                encoding="utf-8",
            )
            (intake / "narration.json").write_text(
                json.dumps([
                    {"id": "s01", "sub": "第一句。第二句。", "tts": "First sentence here. Second sentence here."},
                    {"id": "s02", "sub": "预测开始。", "tts": "Make your prediction now."},
                ], ensure_ascii=False),
                encoding="utf-8",
            )
            (lec / "src/acts/act1").mkdir(parents=True)
            # Tail gap 63f (>60f) must fail (reproducing L02 Act 3 s07 / L03 Act 1 s02 bugs)
            (lec / "src/acts/act1/cut.json").write_text(
                json.dumps({
                    "fps": 60,
                    "scenes": [
                        {"id": "s01", "kind": "body", "frames": 300, "captions": [[0, 120, "第一句。"], [120, 237, "第二句。"]]},
                        {"id": "s02", "kind": "body", "frames": 400, "hold": {"kind": "prediction", "start": 120, "frames": 270},
                         "captions": [[0, 120, "预测开始。"]]},
                    ],
                }, ensure_ascii=False),
                encoding="utf-8",
            )
            cut_errs, _ = check_guardrails.check_cut_caption_coverage(lec, intake_dir=intake)
            self.assertEqual(len(cut_errs), 1)
            self.assertIn("63f", cut_errs[0])

            # Fixing s01 tail gap to 45f passes with 0 errors and 1 warning (>36f); s02 hold window has 0f gap
            (lec / "src/acts/act1/cut.json").write_text(
                json.dumps({
                    "fps": 60,
                    "scenes": [
                        {"id": "s01", "kind": "body", "frames": 300, "captions": [[0, 120, "第一句。"], [120, 255, "第二句。"]]},
                        {"id": "s02", "kind": "body", "frames": 400, "hold": {"kind": "prediction", "start": 120, "frames": 270},
                         "captions": [[0, 120, "预测开始。"]]},
                    ],
                }, ensure_ascii=False),
                encoding="utf-8",
            )
            cut_errs2, cut_warns2 = check_guardrails.check_cut_caption_coverage(lec, intake_dir=intake)
            self.assertEqual(cut_errs2, [])
            self.assertEqual(len(cut_warns2), 1)

            # 5. Severe bilingual narration truncation must be caught
            (intake / "narration.json").write_text(
                json.dumps([
                    {
                        "id": "trunc",
                        "sub": "短句。",
                        "tts": "This is a long English explanation with multiple sentences. Every single difference reflects hard-won lessons from scaling Transformers across modern GPU clusters.",
                    }
                ], ensure_ascii=False),
                encoding="utf-8",
            )
            nar_errs, _ = check_guardrails.check_narration_completeness(intake)
            self.assertEqual(len(nar_errs), 1)
            self.assertIn("漏翻尾句", nar_errs[0])

        # 6. Dispatch prompts include anti-regression guardrails
        issue_p = dispatch_codex.build_issue_prompt(
            {"number": 99, "title": "L07 Act 1", "body": "spec", "url": "https://example.invalid/99"}
        )
        pr_p = dispatch_codex.build_pr_rework_prompt(
            {"number": 100, "title": "L07 Act 1 PR", "headRefName": "feat/l07-40m-act1", "reviews": []}
        )
        for txt in (issue_p, pr_p):
            self.assertIn("hard-cuts.ts", txt)
            self.assertIn("Math.round", txt)
            self.assertIn("check_guardrails.py", txt)

    def test_tmpfs_hygiene_nvme_tmpdir_and_low_load_native_workers(self):
        # 1. Global host render lock path MUST stay /tmp/cs336-host-render.lock for running pipeline compatibility
        self.assertEqual(render_host.RENDER_LOCK_PATH, Path("/tmp/cs336-host-render.lock"))
        self.assertEqual(render_host.DEFAULT_NATIVE_WORKERS, 2)

        with tempfile.TemporaryDirectory() as temp:
            fake_root = Path(temp)
            expected_tmp = str((fake_root / "local" / "tmp").resolve())

            # 2. ensure_disk_tmpdir routes TMPDIR/TMP/TEMP to <root>/local/tmp and creates it
            env_disk = render_host.ensure_disk_tmpdir({"TMPDIR": "/tmp"}, root=fake_root, create=True)
            self.assertEqual(env_disk["TMPDIR"], expected_tmp)
            self.assertEqual(env_disk["TMP"], expected_tmp)
            self.assertEqual(env_disk["TEMP"], expected_tmp)
            self.assertTrue((fake_root / "local" / "tmp").is_dir())

            # 3. build_render_env defaults CS336_NATIVE_WORKERS to 2, honors explicit override & caller env
            env_default = render_host.build_render_env({}, root=fake_root, create_tmp=False)
            self.assertEqual(env_default["CS336_NATIVE_WORKERS"], "2")
            self.assertEqual(env_default["TMPDIR"], expected_tmp)

            env_override = render_host.build_render_env(
                {"CS336_NATIVE_WORKERS": "4"}, native_workers=3, root=fake_root, create_tmp=False
            )
            self.assertEqual(env_override["CS336_NATIVE_WORKERS"], "3")

            env_caller = render_host.build_render_env(
                {"CS336_NATIVE_WORKERS": "4"}, root=fake_root, create_tmp=False
            )
            self.assertEqual(env_caller["CS336_NATIVE_WORKERS"], "4")

            # 4. dispatch_codex & orchestrate_40m child envs redirect TMPDIR to <root>/local/tmp
            codex_env = dispatch_codex.build_subprocess_env({"TMPDIR": "/tmp"}, root=fake_root, create_tmp=False)
            self.assertEqual(codex_env["TMPDIR"], expected_tmp)
            orch_env = orchestrate_40m._build_child_env({"TMPDIR": "/tmp"}, root=fake_root, create_tmp=False)
            self.assertEqual(orch_env["TMPDIR"], expected_tmp)

        # 5. Codex Issue & PR prompts enforce local/tmp/, forbid large /tmp dirs, and enforce 1:1 sentence coverage
        issue_p = dispatch_codex.build_issue_prompt(
            {"number": 110, "title": "L07 Act 1", "body": "spec", "url": "https://example.invalid/110"}
        )
        pr_p = dispatch_codex.build_pr_rework_prompt(
            {"number": 111, "title": "L07 Act 1 PR", "headRefName": "feat/l07-40m-act1", "reviews": []}
        )
        for txt in (issue_p, pr_p):
            self.assertIn("local/tmp/", txt)
            self.assertIn("/tmp", txt)
            self.assertIn("1:1", txt)

        # 6. Subtitle freeze/stretch detection warns by default and blocks under --strict-sub-coverage
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            lec = root / "l09"
            intake = root / "intake_l09"
            (lec / "src/acts/act1").mkdir(parents=True)
            intake.mkdir()
            (intake / "narration.json").write_text(
                json.dumps([
                    {"id": "freeze_shot", "sub": "全线胜出。", "tts": "It wins across the board. Every single placement follows one unifying lesson."},
                    {"id": "stretch_shot", "sub": "顶多慢上几个百分点；", "tts": "It costs at most a few percent while instability at large scale can be completely fatal in practice."},
                ], ensure_ascii=False),
                encoding="utf-8",
            )
            # 16 English words inside [0, 302) (~5.03s) paired with only 9 Chinese chars -> zh/en = 0.56 < 0.72
            (intake / "word-timings.json").write_text(
                json.dumps({
                    "fps": 60,
                    "cues": [
                        {"id": "freeze_shot", "frames": 360, "words": [{"word": f"w{i}", "frame": i * 20} for i in range(12)]},
                        {"id": "stretch_shot", "frames": 302, "words": [{"word": f"w{i}", "frame": i * 18} for i in range(16)]},
                    ],
                }, ensure_ascii=False),
                encoding="utf-8",
            )
            (lec / "src/acts/act1/cut.json").write_text(
                json.dumps({
                    "fps": 60,
                    "scenes": [
                        {"id": "freeze_shot", "kind": "body", "frames": 360, "captions": [[0, 360, "全线胜出。"]]},
                        {"id": "stretch_shot", "kind": "body", "frames": 302, "captions": [[0, 302, "顶多慢上几个百分点；"]]},
                    ],
                }, ensure_ascii=False),
                encoding="utf-8",
            )
            errs_default, warns_default = check_guardrails.check_cut_caption_coverage(
                lec, intake_dir=intake, strict_sub_coverage=False
            )
            self.assertEqual(errs_default, [])
            self.assertEqual(len(warns_default), 2)

            errs_strict, warns_strict = check_guardrails.check_cut_caption_coverage(
                lec, intake_dir=intake, strict_sub_coverage=True
            )
            self.assertEqual(len(errs_strict), 2)
            self.assertEqual(warns_strict, [])
            self.assertTrue(any("freeze_shot" in e for e in errs_strict))
            self.assertTrue(any("stretch_shot" in e for e in errs_strict))

    def test_scaffold_40m_caption_and_cut_builders(self):
        self.assertEqual(scaffold_40m.parse_lecture_number("l09"), 9)
        self.assertEqual(scaffold_40m.parse_lecture_number("l17"), 17)
        with self.assertRaises(ValueError):
            scaffold_40m.parse_lecture_number("l15-upper")
        caps = scaffold_40m._sanitize_caption_windows("甲。乙。", [[0, 100, "甲。"], [100, 180, "乙。"]], 200)
        self.assertEqual(caps[-1][1], 200)
        self.assertEqual("".join(c[2] for c in caps), "甲。乙。")
        wf, beats = scaffold_40m._pick_focus_beat([{"word": "hello", "frame": 80}, {"word": "world", "frame": 160}], 200)
        self.assertEqual(wf, 80)
        self.assertEqual(beats[0]["word"], "hello")
        act_check = scaffold_40m._render_check_40m_act_mjs("l15")
        self.assertIn("intake/l15/", act_check)
        self.assertIn("const cues=slice(vm.cues)", act_check)

    def test_v38_tts_prompt_wav_decode_3b1b_music_and_realign(self):
        import base64, io, wave

        # 1. Gemini 3.8 Flash TTS uses colon format (no bracket prefix) and decodes RIFF audio/wav
        p38 = gemini_tts.build_director_prompt("Scaling laws matter.", model="gemini-3.8-flash-tts")
        self.assertNotIn("[Director instructions", p38)
        self.assertIn(":\n\nScaling laws matter.", p38)
        self.assertIn("3Blue1Brown", p38)

        buf = io.BytesIO()
        with wave.open(buf, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(24000)
            wf.writeframes(b"\x01\x00" * 2400)
        pcm, sr = gemini_tts.decode_audio_inline({
            "mimeType": "audio/wav",
            "data": base64.b64encode(buf.getvalue()).decode("ascii"),
        })
        self.assertEqual(sr, 24000)
        self.assertEqual(len(pcm), 4800)

        # 2. L08-restraint 3B1B music recipe strips bowed strings/cello, enforces no lead melody/drums, and gates spectral intrusion
        p_mus = gemini_music.apply_3b1b_recipe("Quiet chamber theme with warm cello in D minor.")
        self.assertIn("felt piano", p_mus.lower())
        self.assertIn("no drums", p_mus.lower())
        self.assertIn("no lead melody", p_mus.lower())
        self.assertIn("no bowed strings", p_mus.lower())
        self.assertNotIn("warm cello", p_mus.lower())
        self.assertEqual(
            gemini_music.bgm_restraint_issues({"open_30s_lufs": -18.2, "lra": 6.4, "worst_voice_band_rel_db": -19.4}),
            [],
        )
        bad_bgm = gemini_music.bgm_restraint_issues({"open_30s_lufs": -14.8, "lra": 14.8, "worst_voice_band_rel_db": -14.5})
        self.assertEqual(len(bad_bgm), 3)
        patched_master = scaffold_40m.patch_render_40m_master_mjs(
            "const probe=x=>x;\n"
            "`[0:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=3[x][y][z];`+\n"
            "['highpass=f=55',...plan.eq,`volume=${plan.bed}dB`].join(',')+'[bed];'\n"
            "sidechaincompress=threshold=0.018:ratio=4.5:attack=45:release=650\n"
        )
        self.assertIn("-14.5-Number", patched_master)
        self.assertIn("Math.min(plan.bed,-22.0)", patched_master)
        self.assertIn("highpass=f=80", patched_master)
        self.assertIn("equalizer=f=300:t=q:w=1.0:g=-4.0", patched_master)
        self.assertIn("equalizer=f=1200:t=q:w=1.0:g=-4.0", patched_master)
        self.assertIn("equalizer=f=2800:t=q:w=1.2:g=-3.5", patched_master)
        self.assertIn("lowpass=f=6500", patched_master)
        self.assertIn("sidechaincompress=threshold=0.015:ratio=5.0:attack=35:release=900:makeup=1", patched_master)

        # 3. Speech onset/end detectors, pause detector, anomaly scorer, & Vertex default aligner
        env = [0.005] * 25 + [0.4] * 100 + [0.01] * 24 + [0.4] * 100 + [0.005] * 30
        self.assertEqual(cloud_align.detect_speech_onset_frame(env, fps=60), 23)
        self.assertEqual(cloud_align.detect_speech_end_frame(env, fps=60), 250)
        pauses = cloud_align.extract_acoustic_pauses(env, fps=60)
        self.assertEqual(len(pauses), 1)
        self.assertAlmostEqual(pauses[0][2], 2.28, delta=0.05)
        self.assertEqual(cloud_align.resolve_default_gemini_model("vertex"), "gemini-3-flash-preview")
        self.assertEqual(cloud_align.resolve_default_gemini_model("aistudio"), "gemini-2.5-flash")
        self.assertEqual(cloud_align.resolve_default_gemini_model("vertex", "gemini-3.1-pro-preview"), "gemini-3.1-pro-preview")
        anom_score, anom_reasons = cloud_align._evaluate_alignment_anomaly(
            {"words": [{"word": "end", "frame": 1700}], "sub_windows": [[0, 1580, "前面很长一段文字"], [1580, 2026, "再拿它和语言模型比较。"]]},
            {"sub_windows": [[0, 1850, "前面很长一段文字"], [1850, 2026, "再拿它和语言模型比较。"]]},
            "前面很长一段文字再拿它和语言模型比较。",
            2026,
            2008,
            fps=60,
        )
        self.assertGreater(anom_score, 0.0)
        self.assertTrue(any("tail_pad" in r for r in anom_reasons))

        # 4. Safe caption split never breaks English words, double dashes, or Chinese lexical words
        long_cap = "在万卡集群中 All-Reduce——通信带宽与算力屋顶线始终决定真实吞吐上限。"
        parts = scaffold_40m._safe_split_caption(long_cap, max_units=20.0)
        self.assertEqual("".join(parts), long_cap)
        self.assertTrue(len(parts) >= 2)
        for p in parts:
            self.assertFalse(p.endswith("—") and not p.endswith("——"))
            self.assertFalse(p.startswith("—") and not p.startswith("——"))
        for sample, intact in (
            ("统计学告诉你某些估计误差随样本量增加会以多快的速度缩小，", "样本量"),
            ("它们并不表示翻译质量会随着句子数的三次方或四次方增长。", "句子数"),
            ("他们还看出了这样的曲线为什么会让系统优化变得重要。", "为什么"),
        ):
            sp = cloud_align.split_zh_clause_safely(sample, max_units=24.0)
            self.assertEqual("".join(sp), sample)
            self.assertTrue(any(intact in seg for seg in sp), f"{intact} was split in {sp}")

        # 5. Realign preserves holdFrames/kind/sub and rebinds beats/cues to new frames
        with tempfile.TemporaryDirectory() as temp:
            wt = Path(temp)
            (wt / "intake/l09").mkdir(parents=True)
            (wt / "lectures/l09/src/acts/act1").mkdir(parents=True)
            (wt / "lectures/l09/src/data").mkdir(parents=True)
            (wt / "intake/l09/narration.json").write_text(
                json.dumps([{"id": "s01", "kind": "question", "sub": "甲乙丙。丁戊己？", "tts": "Alpha beta. Gamma delta?"}], ensure_ascii=False),
                encoding="utf-8",
            )
            old_cut = {
                "lecture": 9, "fps": 60, "act": 1,
                "scenes": [{
                    "id": "s01", "kind": "question", "frames": 600, "holdFrames": 180,
                    "stableFrames": [250, 500], "cues": {"intro": 120, "mid": 200, "focus": 420, "speechEnd": 600},
                    "beats": [
                        {"cue": "intro", "word": "Alpha", "wordFrame": 120, "kind": "appear"},
                        {"cue": "focus", "word": "Gamma", "wordFrame": 420, "kind": "highlight"},
                    ],
                    "captions": [[0, 300, "甲乙丙。"], [300, 600, "丁戊己？"]],
                }],
            }
            (wt / "lectures/l09/src/acts/act1/cut.json").write_text(json.dumps(old_cut, ensure_ascii=False), encoding="utf-8")
            (wt / "lectures/l09/src/data/cut.json").write_text(json.dumps({"fps": 60, "scenes": old_cut["scenes"]}, ensure_ascii=False), encoding="utf-8")
            vm_p = wt / "vm.json"
            wt_p = wt / "wt.json"
            vm_p.write_text(json.dumps({"fps": 60, "cues": [{"id": "s01", "frames": 500, "seconds": 8.333}]}), encoding="utf-8")
            # Rewritten narration puts "Gamma" way early at 40f (>22% away from 350f): realign MUST NOT jump focus backward!
            wt_p.write_text(json.dumps({
                "fps": 60, "aligner": "gemini:vertex",
                "cues": [{
                    "id": "s01", "frames": 500, "speech_start_frame": 24,
                    "words": [
                        {"word": "Gamma", "frame": 40},
                        {"word": "Alpha", "frame": 110},
                        {"word": "Delta", "frame": 345},
                    ],
                    "sub_windows": [[24, 210, "甲乙丙。"], [210, 500, "丁戊己？"]],
                }],
            }, ensure_ascii=False), encoding="utf-8")
            res = scaffold_40m.realign_cuts("l09", worktree_root=wt, voice_manifest_path=vm_p, word_timings_path=wt_p, acts=[1])
            self.assertEqual(res["act1_frames"], 680)
            new_cut = json.loads((wt / "lectures/l09/src/acts/act1/cut.json").read_text(encoding="utf-8"))
            s0 = new_cut["scenes"][0]
            self.assertEqual(s0["frames"], 500)
            self.assertEqual(s0["holdFrames"], 180)
            self.assertEqual(s0["cues"]["intro"], 110)
            self.assertEqual(s0["cues"]["focus"], 345)
            self.assertTrue(s0["cues"]["intro"] <= s0["cues"]["mid"] <= s0["cues"]["focus"] <= s0["cues"]["speechEnd"])
            self.assertEqual(s0["beats"][1]["word"], "Delta")
            self.assertEqual(s0["cues"]["speechEnd"], 500)
            self.assertEqual(s0["captions"], [[24, 210, "甲乙丙。"], [210, 500, "丁戊己？"]])

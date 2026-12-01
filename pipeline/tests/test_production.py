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
import review_clips
import dispatch_codex
import render_host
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
        self.assertIn('model_reasoning_effort="max"', cmd)
        self.assertIn("sandbox_workspace_write.network_access=true", cmd)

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
        self.assertEqual(payload["generationConfig"]["responseModalities"], ["AUDIO", "TEXT"])
        self.assertEqual(gemini_music.ext_from_mime("audio/mpeg"), ".mp3")
        self.assertEqual(gemini_music.ext_from_mime("audio/wav"), ".wav")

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
            self.assertIn("--gl=angle-egl", res["gpuRender"])
            self.assertIn("--hardware-acceleration=if-possible", res["gpuRender"])
            self.assertNotIn("--gl=angle-egl", res["cpuStill"])
            self.assertEqual(res["c32"], 16)

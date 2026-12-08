import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import check_guardrails
import check_palette
import lecture
import scaffold_40m


ROOT = Path(__file__).resolve().parents[2]
STARTER_DIR = ROOT / "production" / "cs336-lecture-animation" / "assets" / "multi-act-starter"
TRUE3B1B_DIR = ROOT / "pipeline" / "templates" / "true3b1b"


class True3B1BV4Tests(unittest.TestCase):
    def test_canonical_true3b1b_template_and_check_palette_paper_ink(self):
        self.assertTrue(TRUE3B1B_DIR.is_dir(), f"Missing canonical template dir: {TRUE3B1B_DIR}")
        for fname in scaffold_40m.TRUE3B1B_SRC_FILES:
            self.assertTrue((TRUE3B1B_DIR / fname).is_file(), f"Missing canonical engine file: {fname}")

        draw_src = (TRUE3B1B_DIR / "draw.ts").read_text(encoding="utf-8")
        self.assertIn("TEXT_BAKE_SIZE=128", draw_src)
        self.assertIn("TEXT_SPRITE_CACHE_LIMIT=1024", draw_src)
        self.assertIn("imageSmoothingQuality='high'", draw_src)
        self.assertIn("bakeTextSprite", draw_src)

        kit_src = (TRUE3B1B_DIR / "kit.ts").read_text(encoding="utf-8")
        self.assertIn("ampScale: _ampScale = 0", kit_src)
        self.assertIn("ampY: _ampY = 0", kit_src)
        self.assertIn("@deprecated", kit_src)

        with tempfile.TemporaryDirectory() as td:
            lec_dir = Path(td) / "cs229-l01"
            (lec_dir / "src" / "theme").mkdir(parents=True)
            (lec_dir / "src" / "acts" / "act1").mkdir(parents=True)
            shutil.copy2(STARTER_DIR / "src" / "theme" / "palette.ts", lec_dir / "src" / "theme" / "palette.ts")
            for fname in scaffold_40m.TRUE3B1B_SRC_FILES:
                shutil.copy2(TRUE3B1B_DIR / fname, lec_dir / "src" / fname)
            (lec_dir / "src" / "acts" / "act1" / "scenes.ts").write_text(
                "import {PAPER_INK} from '../../paper-texture';\n"
                "import {PALETTE as P} from '../../theme/palette';\n"
                "export const c1 = PAPER_INK.carbon;\n"
                "export const c2 = PAPER_INK.prussianWash;\n"
                "export const c3 = P.cyan;\n",
                encoding="utf-8",
            )
            # 1) Full v4 engine + PAPER_INK constant usage passes 100% cleanly
            self.assertEqual(check_palette.check_lecture_dir(lec_dir), [])

            # 2) Hardcoding an archival hex literal directly in a scene file is still rejected
            (lec_dir / "src" / "acts" / "act1" / "bad.ts").write_text(
                "export const bad = '#1E1B17';\n",
                encoding="utf-8",
            )
            bad_errs = check_palette.check_lecture_dir(lec_dir)
            self.assertTrue(any("#1E1B17" in e for e in bad_errs), bad_errs)
            (lec_dir / "src" / "acts" / "act1" / "bad.ts").unlink()

            # 3) Tampering with a PAPER_INK swatch inside paper-texture.ts is caught
            pt_path = lec_dir / "src" / "paper-texture.ts"
            pt_path.write_text(pt_path.read_text(encoding="utf-8").replace("#1E1B17", "#111111"), encoding="utf-8")
            tamper_errs = check_palette.check_lecture_dir(lec_dir)
            self.assertTrue(any("PAPER_INK.carbon" in e for e in tamper_errs), tamper_errs)

    def test_v4_guardrails_breathe_jitter_text_clutter_and_no_onscreen_cjk(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            v4_lec = root / "lectures" / "cs229-l02"
            v4_intake = root / "intake" / "cs229-l02"
            (v4_lec / "src" / "acts" / "act1").mkdir(parents=True)
            v4_intake.mkdir(parents=True)
            (v4_intake / "brief.json").write_text(
                json.dumps({
                    "id": "cs229-l02",
                    "course": "cs229",
                    "audio_language": "en",
                    "subtitle_language": "zh",
                    "subtitle_mode": "external",
                    "on_screen_terms": "en",
                    "status": "ready",
                }),
                encoding="utf-8",
            )

            # A) [V4-BREATHE-JITTER]
            (v4_lec / "src" / "acts" / "act1" / "scenes.ts").write_text(
                "export function bad(g: any, b: any) {\n"
                "  breatheCam(g, b, {ampScale: 0.008, ampY: 2.0});\n"
                "  g.camera(1 + 0.005 * Math.sin(b.frame / 60), 0, 0);\n"
                "  // Allowed locked 2D camera calls:\n"
                "  breatheCam(g, b);\n"
                "  breatheCam(g, b, {ampScale: 0, ampY: 0, scale: 1.05});\n"
                "  g.camera(1.12, 24, -12, [960, 445]);\n"
                "}\n",
                encoding="utf-8",
            )
            jitter_errs = check_guardrails.check_v4_breathe_jitter(v4_lec, intake_dir=v4_intake)
            self.assertEqual(len(jitter_errs), 3, jitter_errs)
            self.assertTrue(all("[V4-BREATHE-JITTER]" in e for e in jitter_errs))

            # B) [V4-TEXT-CLUTTER]
            (v4_lec / "src" / "acts" / "act1" / "scenes.ts").write_text(
                "export function clutter(g: any) {\n"
                "  bilingualAnchor(g, 'Gradient Descent', 'Loss', 960, 820, 1);\n"
                "  g.text('This explanatory prose sentence is way too long for a pure 3B1B canvas.', 960, 760, 26, 'gloss');\n"
                "  safeText(g, 'Another verbose slide sentence exceeding the forty eight character cap.', 960, 720, 24, 'gloss');\n"
                "  // Allowed sparse labels, mono code, source citations, and archival paper-ink text:\n"
                "  g.text('Gradient', 420, 260, 28, 'anchor');\n"
                "  g.text('theta := theta - alpha * grad(J(theta))  # full update rule line here', 420, 300, 22, 'sample', {font: 'mono'});\n"
                "  g.text('Stanford CS229 Main Notes, Chapter 1.1: Linear Regression & LMS Rule', 420, 340, 20, 'source');\n"
                "  g.text('Theorem 1.1: Ordinary least squares normal equations on archival paper.', 420, 380, 24, 'gloss', {color: PAPER_INK.carbon});\n"
                "}\n",
                encoding="utf-8",
            )
            c_errs, c_warns = check_guardrails.check_v4_text_clutter(v4_lec, intake_dir=v4_intake)
            self.assertEqual(len(c_errs), 3, c_errs)
            self.assertEqual(c_warns, [])
            self.assertTrue(all("[V4-TEXT-CLUTTER]" in e for e in c_errs))

            # Legacy CS336 l09 gets warnings only (0 errors) for text clutter & is exempt from breathe jitter
            legacy_lec = root / "lectures" / "l09"
            (legacy_lec / "src" / "acts" / "act1").mkdir(parents=True)
            shutil.copy2(v4_lec / "src" / "acts" / "act1" / "scenes.ts", legacy_lec / "src" / "acts" / "act1" / "scenes.ts")
            l_errs, l_warns = check_guardrails.check_v4_text_clutter(legacy_lec)
            self.assertEqual(l_errs, [])
            self.assertEqual(len(l_warns), 3, l_warns)
            self.assertEqual(check_guardrails.check_v4_breathe_jitter(legacy_lec), [])

            # C) [V4-NO-ON-SCREEN-CJK]
            (v4_lec / "src" / "acts" / "act1" / "scenes.ts").write_text(
                "// 注释里的中文允许出现\n"
                "/* 块注释里的中文也允许 */\n"
                "export function scene(g: any) {\n"
                "  g.text('Loss Surface', 960, 200, 30, 'anchor');\n"
                "  g.text('梯度下降', 960, 260, 30, 'anchor');\n"
                "}\n",
                encoding="utf-8",
            )
            (v4_lec / "src" / "acts" / "act1" / "data.ts").write_text(
                "export const PAPER_LABEL = '线性回归笔记';\n"
                "export const CLEAN_LABEL = 'Linear Regression';\n",
                encoding="utf-8",
            )
            cjk_errs = check_guardrails.check_v4_no_onscreen_cjk(v4_lec, intake_dir=v4_intake)
            self.assertEqual(len(cjk_errs), 2, cjk_errs)
            self.assertTrue(all("[V4-NO-ON-SCREEN-CJK]" in e for e in cjk_errs))
            # Check via top-level check_lecture_dir as well
            top_errs, _ = check_guardrails.check_lecture_dir(v4_lec, intake_dir=v4_intake, strict_gold=True)
            self.assertEqual(sum(1 for e in top_errs if "[V4-NO-ON-SCREEN-CJK]" in e), 2, top_errs)

            # Removing Han characters passes cleanly
            (v4_lec / "src" / "acts" / "act1" / "scenes.ts").write_text(
                "// 中文注释完全合法\n"
                "export function scene(g: any) {\n"
                "  g.text('Loss Surface', 960, 200, 30, 'anchor');\n"
                "  g.text('Gradient', 960, 260, 30, 'anchor');\n"
                "}\n",
                encoding="utf-8",
            )
            (v4_lec / "src" / "acts" / "act1" / "data.ts").write_text(
                "export const CLEAN_LABEL = 'Linear Regression';\n",
                encoding="utf-8",
            )
            self.assertEqual(check_guardrails.check_v4_no_onscreen_cjk(v4_lec, intake_dir=v4_intake), [])

            # When on_screen_terms == 'bilingual', [V4-NO-ON-SCREEN-CJK] does not fire
            (v4_intake / "brief.json").write_text(
                json.dumps({"id": "cs229-l02", "course": "cs229", "on_screen_terms": "bilingual"}),
                encoding="utf-8",
            )
            (v4_lec / "src" / "acts" / "act1" / "data.ts").write_text("export const X = '中文';\n", encoding="utf-8")
            self.assertEqual(check_guardrails.check_v4_no_onscreen_cjk(v4_lec, intake_dir=v4_intake), [])

    def test_scaffold_installs_true3b1b_v4_engine_and_skia_hook(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            dst = root / "lectures" / "cs229-l05"
            scaffold_40m._copy_and_parameterize_template(
                STARTER_DIR,
                dst,
                "cs229-l05",
                course="cs229",
                lec_num=5,
                act_counts=[10] * 6,
            )
            for fname in scaffold_40m.TRUE3B1B_SRC_FILES:
                self.assertTrue((dst / "src" / fname).is_file(), f"Scaffold missing {fname}")
            rnc = (dst / "scripts" / "render-native-canvas.mjs").read_text(encoding="utf-8")
            self.assertIn("globalThis.__skiaCreateCanvas=createCanvas;", rnc)
            lint_src = (dst / "scripts" / "lint-visuals.mjs").read_text(encoding="utf-8")
            self.assertIn("src/paper-texture.ts", lint_src)
            chk_frames = (dst / "scripts" / "check-act-frames.ts").read_text(encoding="utf-8")
            self.assertIn("PAPER_INK", chk_frames)
            # Newly scaffolded True 3B1B v4 lecture passes strict check_palette with 0 errors
            self.assertEqual(check_palette.check_lecture_dir(dst), [])

            # lecture.new defaults non-CS336 courses to True 3B1B v4 pure-English canvas + external subtitles
            (root / "intake").mkdir()
            (root / "pipeline").mkdir()
            lecture.main([
                "new", "--root", str(root), "cs229-l07",
                "--course", "cs229",
                "--title", "Kernels",
                "--format", "master",
                "--acts", "6",
                "--scenes-per-act", "10",
            ])
            brief = json.loads((root / "intake" / "cs229-l07" / "brief.json").read_text(encoding="utf-8"))
            self.assertEqual(brief["audio_language"], "en")
            self.assertEqual(brief["voice"], "gemini:Orus")
            self.assertEqual(brief["on_screen_terms"], "en")
            self.assertEqual(brief["subtitle_mode"], "external")


if __name__ == "__main__":
    unittest.main()

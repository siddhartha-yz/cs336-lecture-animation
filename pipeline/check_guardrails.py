#!/usr/bin/env python3
"""Static anti-regression & Gold-standard scanner for hard-cuts, native renderer workers, #345 numbers, question locks, and subtitles."""
import argparse
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
STARTER_DIR = ROOT / "production/cs336-lecture-animation/assets/remotion-starter"

# Frozen historical lectures predating the L02/L03 polish guardrails.
LEGACY_STORY_EXEMPT = frozenset({"l01", "l15-upper"})
LEGACY_RENDERER_EXEMPT = frozenset({"l01", "l15-upper"})
LEGACY_CAPTION_EXEMPT = frozenset({"l15-upper"})
# Historical CS336 lectures (L01-L08 & sealed half-editions) predating L09+ Gold rhetorical-question lock & space trim.
LEGACY_PRE_L09_GOLD_EXEMPT = frozenset({f"l{i:02d}" for i in range(1, 9)} | {"l15-upper", "l15-lower"})
# Existing CS336 lectures (L01-L17 & sealed half-editions) stay exempt from [TEX-RAW] to preserve zero-conflict OPEN PRs.
CS336_TEX_EXEMPT_RE = re.compile(r"^l(?:0[1-9]|1[0-7])(?:-(?:upper|lower))?$", re.I)

DEFAULT_MAX_TAIL_FRAMES = 60   # >1.0s @ 60fps trailing empty subtitle window is a blocking regression
DEFAULT_WARN_TAIL_FRAMES = 36  # >0.6s @ 60fps emits a non-blocking warning
DEFAULT_FREEZE_DUR_S = 5.5     # >=5.5s single caption with cps < 2.2 signals omitted-sentence stretch
DEFAULT_FREEZE_CPS = 2.2
DEFAULT_SEVERE_FREEZE_DUR_S = 5.0  # >=5.0s with cps < 1.9 catches severe 5s mid-clause freezes (e.g. L03 33:44)
DEFAULT_SEVERE_FREEZE_CPS = 1.9
DEFAULT_STRETCH_DUR_S = 5.0    # >=5.0s with >=15 English words & zh/en < 0.72 signals omitted clause
DEFAULT_STRETCH_EN_WORDS = 15
DEFAULT_STRETCH_ZH_EN_RATIO = 0.72
DEFAULT_STT_SENTENCE_DRIFT_S = 0.75  # >0.75s sentence-end drift vs stt:gcp word-timings is a blocking error

LEGACY_TEXT_GRID_BUCKET_RE = re.compile(r"m\.value[^;\n]*Math\.round\(\s*[^)]*\bm\.[xy]\s*/\s*24\b")
LEGACY_ANY_GRID_BUCKET_RE = re.compile(r"Math\.round\(\s*[^)]*\bm\.[xy]\s*/\s*24\b")
LEGACY_HARD_FUNC_START_RE = re.compile(r"\bfunction\s+(?:poseStats|isHardStep|getHardSwitches)\b")
LEGACY_ALPHA_CUTOFF_RE = re.compile(r"\bm\.a\s*>=\s*0?\.45\b")
LEGACY_SUMA_JUMP_RE = re.compile(r"Math\.abs\(\s*[^)]*sumA[^)]*\)\s*>=\s*9(?:\.0)?\b")

EN_SENT_SPLIT_RE = re.compile(r"(?<=[.!?])\s+")
ZH_SENT_SPLIT_RE = re.compile(r"[。！？!?]+")
CONTENT_CHAR_RE = re.compile(r"[\u4e00-\u9fffA-Za-z0-9]")
TS_STRING_LITERAL_RE = re.compile(r"""(?:'([^'\\\n]*(?:\\.[^'\\\n]*)*)'|"([^"\\\n]*(?:\\.[^"\\\n]*)*)"|`([^`\\]*(?:\\.[^`\\]*)*)`)""")

# #345 Gold gate: block unnatural Chinese-spelled decimals, percentages, and model/capacity units on screen
# while allowing natural Chinese lexical terms (四类, 百万, 第一, 三维, 一成不变, 一点点, 一点一滴, 这一点一致, 唯一 B 矩阵, 同一 K 子空间).
CN_SPELLED_NUMBER_RE = re.compile(
    r"(?:"
    r"零点[零一二三四五六七八九]+"
    r"|(?<![零一二三四五六七八九十百千万])[一二三四五六七八九十百千万]{2,}点[零一二三四五六七八九]+"
    r"|[二三四五六七八九十]点[零一二三四五六七八九]+"
    r"|(?<![这那哪某每上下同差多少大小高低快慢好坏早晚深浅远近轻重长短])一点(?:"
    r"[零三四五六七八九][零一二三四五六七八九]*"
    r"|二(?![者次维元分])[零一二三四五六七八九]*"
    r"|一(?![滴致定旦般直向律概切样目览边起体])[零一二三四五六七八九]*"
    r")"
    r"|百分之[零一二三四五六七八九十百千万亿点]+"
    r"|[一二三四五六七八九]成[零一二三四五六七八九]+"
    r"|(?<![第唯同任单统逐某每专零一二三四五六七八九十百千万亿])(?!万一(?:\s|[BMK]))[零一二三四五六七八九十百千万亿]+\s*(?:TB|GB|MB|KB|PB|GiB|MiB|KiB|TFLOPS|GFLOPS|PFLOPS|B|M|K)(?![A-Za-z])"
    r")"
)

# Gold LaTeX gate: catch raw ASCII math sub/superscripts in non-CS336 scene source (e.g. N_exp, H_I = 16, P_dyn ∝ f^κ)
# while ignoring snake_case cue IDs/code identifiers and valid g.tex(...) / font:'mono' strings.
RAW_TEX_SUP_RE = re.compile(r"\^(?:[A-Za-z0-9Α-Ωα-ω\-\u2212+]|\()")
RAW_TEX_SUB_RE = re.compile(
    r"(?<![A-Za-z0-9_])(?:[A-Za-zΑ-Ωα-ω]\u2032?|[A-Z][a-z]?|max|min|log|sum|softmax|RMSNorm)_(?:[A-Za-z0-9Α-Ωα-ω]{1,4}|\([^)]+\))(?![A-Za-z0-9_])"
)
_QUOTED_STR = r"""(?:'([^'\\\n]*(?:\\.[^'\\\n]*)*)'|"([^"\\\n]*(?:\\.[^"\\\n]*)*)"|`([^`\\]*(?:\\.[^`\\]*)*)`)"""
TEX_CALL_ARG_RE = re.compile(rf"(?:\b(?:compileTex|measureTex|texBounds)|(?:\.|\b)tex)\s*\(\s*{_QUOTED_STR}")
TEX_PROP_RE = re.compile(rf"\blatex\s*:\s*{_QUOTED_STR}")
TEX_WITH_GLOSS_RE = re.compile(rf"\btexWithGloss\s*\([^,\n]+,\s*{_QUOTED_STR}\s*,\s*{_QUOTED_STR}")
CUE_LOOKUP_RE = re.compile(
    rf"(?:\b(?:fade|on|at|since|cue|between|holdAfter|after)\s*\([^,\n]*,\s*|\b(?:fade|cue)\s*\(\s*|\bcues\s*\[\s*|\brow\.id\s*===\s*){_QUOTED_STR}"
)
MONO_OR_SOURCE_LINE_RE = re.compile(r"""font\s*:\s*['"]mono['"]|,\s*['"]source['"]|\brole\s*:\s*['"]source['"]""")
# Gold LaTeX write-floor gate: block non-zero floor expressions passed to `write:` (e.g. write: mix(0.45, 1, cue)
# or write: 0.35 + 0.65 * cue), which leave formulas frozen half-drawn before the spoken cue arrives.
TEX_WRITE_FLOOR_RE = re.compile(
    r"\bwrite\s*:\s*(?:"
    r"mix\s*\(\s*(?:0?\.[0-9]*[1-9][0-9]*)\s*,"
    r"|(?:0?\.[0-9]*[1-9][0-9]*)\s*\+"
    r"|[^,\n}]+\+\s*(?:0?\.[0-9]*[1-9][0-9]*)\b"
    r")"
)

# True 3B1B v4 deterministic gates:
# 1) [V4-BREATHE-JITTER]: zero idle camera oscillation (breatheCam ampScale/ampY > 0 or Math.sin/cos in g.camera)
# 2) [V4-TEXT-CLUTTER]: zero bilingualAnchor bottom banners and zero >48-char prose sentences in non-paper g.text()
# 3) [V4-NO-ON-SCREEN-CJK]: zero Han characters anywhere on canvas when brief.on_screen_terms == "en"
V4_BREATHE_CALL_RE = re.compile(r"\bbreatheCam\s*\(")
V4_CAMERA_CALL_RE = re.compile(r"\.\s*camera\s*\(")
V4_AMP_PROP_RE = re.compile(r"\b(ampScale|ampY)\s*:\s*([^,}\n)]+)")
V4_ZERO_LITERAL_RE = re.compile(r"^[+-]?(?:0+(?:\.0*)?|\.0+)$")
V4_SINE_OSC_RE = re.compile(r"\bMath\.(?:sin|cos)\s*\(")
V4_BILINGUAL_ANCHOR_RE = re.compile(r"\bbilingualAnchor\s*\(")
V4_TEXT_CALL_RE = re.compile(r"(?:\b\w+\.text|\bsafeText)\s*\(")
V4_PAPER_OR_CODE_CALL_RE = re.compile(
    r"""font\s*:\s*['"]mono['"]|['"]source['"]|\bPAPER_INK\b|\bP\.bg\b|\bPALETTE\.bg\b"""
)
V4_MAX_NON_PAPER_TEXT_CHARS = 48
HAN_CHAR_RE = re.compile(r"[\u4e00-\u9fff]")


def strip_comments_preserve_lines(text: str) -> str:
    text = re.sub(
        r"/\*.*?\*/",
        lambda m: "".join("\n" if ch == "\n" else " " for ch in m.group(0)),
        text,
        flags=re.S,
    )
    text = re.sub(r"(?<!:)//[^\n]*", "", text)
    return text


def _should_auto_strict_gold(intake_dir: Path | None) -> bool:
    if intake_dir is None or not (intake_dir / "brief.json").is_file():
        return False
    try:
        b = json.loads((intake_dir / "brief.json").read_text(encoding="utf-8"))
    except Exception:
        return False
    course = str(b.get("course") or "").strip().lower()
    return bool(course and course != "cs336")


def check_story_hard_cut_guard(lecture_dir: Path, *, legacy: bool | None = None) -> list[str]:
    is_legacy = lecture_dir.name in LEGACY_STORY_EXEMPT if legacy is None else legacy
    if is_legacy:
        return []
    story_path = lecture_dir / "src" / "story.ts"
    if not story_path.is_file():
        return []
    text = strip_comments_preserve_lines(story_path.read_text(encoding="utf-8"))
    errors: list[str] = []
    in_hard_fn = False
    brace_depth = 0
    for lineno, line in enumerate(text.splitlines(), 1):
        if LEGACY_HARD_FUNC_START_RE.search(line):
            in_hard_fn = True
            brace_depth = 0
        if in_hard_fn:
            brace_depth += line.count("{") - line.count("}")
        if LEGACY_TEXT_GRID_BUCKET_RE.search(line) or (in_hard_fn and LEGACY_ANY_GRID_BUCKET_RE.search(line)):
            errors.append(
                f"{story_path}:{lineno}: 禁止使用旧版 Math.round(m.x|y / 24) 网格分桶硬切检测"
                "（会导致平滑位移误触 18 帧冻帧重影；请改用 src/hard-cuts.ts 的 detectHardSwitches）"
            )
        if LEGACY_ALPHA_CUTOFF_RE.search(line):
            errors.append(
                f"{story_path}:{lineno}: 禁止使用旧版 m.a >= 0.45 透明度硬阈值检测硬切"
                "（会导致平滑淡入淡出误触重影；请改用 src/hard-cuts.ts 的相邻帧 Δa 检测）"
            )
        if LEGACY_SUMA_JUMP_RE.search(line):
            errors.append(
                f"{story_path}:{lineno}: 禁止使用旧版 |ΔsumA| >= 9.0 全局透明度跳变阈值"
                "（请改用 src/hard-cuts.ts 的逐图元连续配对检测）"
            )
        if in_hard_fn and brace_depth <= 0 and "}" in line:
            in_hard_fn = False
    return errors


def check_native_renderer_guard(lecture_dir: Path, *, legacy: bool | None = None) -> list[str]:
    is_legacy = lecture_dir.name in LEGACY_RENDERER_EXEMPT if legacy is None else legacy
    if is_legacy:
        return []
    renderer_path = lecture_dir / "scripts" / "render-native-canvas.mjs"
    if not renderer_path.is_file():
        return []
    text = strip_comments_preserve_lines(renderer_path.read_text(encoding="utf-8"))
    errors: list[str] = []
    if "ANIM_NATIVE_WORKERS" not in text and "CS336_NATIVE_WORKERS" not in text:
        errors.append(
            f"{renderer_path}: 缺少 ANIM_NATIVE_WORKERS / CS336_NATIVE_WORKERS 环境变量限流支持（对齐 remotion-starter/scripts/render-native-canvas.mjs）"
        )
    if "applyBackgroundPriority" not in text and "setPriority(0,19)" not in text.replace(" ", ""):
        errors.append(
            f"{renderer_path}: 缺少 nice 19 / ionice -c 3 后台低优先级设置（applyBackgroundPriority）"
        )
    return errors


def check_onscreen_spelled_numbers(lecture_dir: Path, *, legacy: bool | None = None) -> list[str]:
    """#345 Gold gate: scan src/acts/**/*.ts and src/scenes/**/*.ts for unnatural Chinese-spelled numbers."""
    if legacy:
        return []
    errors: list[str] = []
    scan_roots = [lecture_dir / "src" / "acts", lecture_dir / "src" / "scenes"]
    ts_files: list[Path] = []
    for sr in scan_roots:
        if sr.is_dir():
            ts_files.extend(sorted(p for p in sr.rglob("*") if p.suffix in {".ts", ".tsx"}))
    for path in ts_files:
        cleaned = strip_comments_preserve_lines(path.read_text(encoding="utf-8"))
        for lineno, line in enumerate(cleaned.splitlines(), 1):
            stripped = line.lstrip()
            if stripped.startswith("import ") or stripped.startswith("export * from"):
                continue
            for m_lit in TS_STRING_LITERAL_RE.finditer(line):
                val = m_lit.group(1) or m_lit.group(2) or m_lit.group(3) or ""
                if not re.search(r"[\u4e00-\u9fff]", val):
                    continue
                # Strip ${...} interpolation expressions inside template strings before checking Chinese characters
                plain = re.sub(r"\$\{[^}]*\}", " ", val)
                hit = CN_SPELLED_NUMBER_RE.search(plain)
                if hit:
                    errors.append(
                        f"{path}:{lineno}: [#345] 画面文本禁止将数字拼写为汉字「{hit.group(0)}」"
                        f"（原文：{val!r}；请一律改用自然阿拉伯数字，如 0.98、7B、25%、372 TB）"
                    )
    return errors


def _is_cs336_tex_exempt(lecture_dir: Path, intake_dir: Path | None) -> bool:
    if CS336_TEX_EXEMPT_RE.match(lecture_dir.name):
        return True
    if intake_dir is not None and (intake_dir / "brief.json").is_file():
        try:
            brief = json.loads((intake_dir / "brief.json").read_text(encoding="utf-8"))
            if str(brief.get("course") or "").strip().lower() == "cs336":
                return True
        except Exception:
            pass
    return False


def _mask_span(chars: list[str], start: int, end: int) -> None:
    for idx in range(start, end):
        if chars[idx] != "\n":
            chars[idx] = " "


def check_onscreen_tex_guard(
    lecture_dir: Path,
    intake_dir: Path | None = None,
    *,
    legacy: bool | None = None,
) -> list[str]:
    """Gold LaTeX gate: [TEX-CJK] bans CJK inside g.tex(); [TEX-RAW] bans raw ASCII math in non-CS336 scenes."""
    if legacy:
        return []
    errors: list[str] = []
    skip_raw = _is_cs336_tex_exempt(lecture_dir, intake_dir)
    scan_roots = [lecture_dir / "src" / "acts", lecture_dir / "src" / "scenes"]
    ts_files: list[Path] = []
    for sr in scan_roots:
        if sr.is_dir():
            ts_files.extend(sorted(p for p in sr.rglob("*") if p.suffix in {".ts", ".tsx"}))

    for path in ts_files:
        cleaned = strip_comments_preserve_lines(path.read_text(encoding="utf-8"))
        for lineno, line in enumerate(cleaned.splitlines(), 1):
            stripped = line.lstrip()
            if stripped.startswith("import ") or stripped.startswith("export * from"):
                continue

            # 1) [TEX-CJK]: reject CJK Han characters inside any LaTeX string argument.
            masked_chars = list(line)
            for rx in (TEX_CALL_ARG_RE, TEX_PROP_RE):
                for m in rx.finditer(line):
                    val = m.group(1) or m.group(2) or m.group(3) or ""
                    if re.search(r"[\u4e00-\u9fff]", val):
                        errors.append(
                            f"{path}:{lineno}: [TEX-CJK] g.tex() 严禁包含汉字"
                            f"（原文：{val!r}；MathJax 无中文字形，请将中文拆至相邻 g.text() 或 texWithGloss()）"
                        )
                    # Mask out valid LaTeX literal so [TEX-RAW] won't scan it.
                    for grp in (1, 2, 3):
                        if m.group(grp) is not None:
                            _mask_span(masked_chars, m.start(grp) - 1, m.end(grp) + 1)
                            break

            for m in TEX_WITH_GLOSS_RE.finditer(line):
                # Groups 1..3 are gloss; groups 4..6 are latex.
                latex_val = m.group(4) or m.group(5) or m.group(6) or ""
                if re.search(r"[\u4e00-\u9fff]", latex_val):
                    errors.append(
                        f"{path}:{lineno}: [TEX-CJK] texWithGloss() 的 LaTeX 参数严禁包含汉字"
                        f"（原文：{latex_val!r}；中文请放在 gloss 参数中）"
                    )
                for grp in (4, 5, 6):
                    if m.group(grp) is not None:
                        _mask_span(masked_chars, m.start(grp) - 1, m.end(grp) + 1)
                        break

            # 1b) [TEX-WRITE-FLOOR]: reject non-zero floor passed to `write:` (causes frozen half-drawn formulas).
            m_wf = TEX_WRITE_FLOOR_RE.search(line)
            if m_wf:
                errors.append(
                    f"{path}:{lineno}: [TEX-WRITE-FLOOR] g.tex() 的 write 参数禁止使用非零底值「{m_wf.group(0).strip()}」"
                    "（会导致口播到达前公式长期卡在空心/残缺半写态；常驻暗色待机公式请设 write: 1，仅用 a 控制明暗）"
                )

            if skip_raw:
                continue
            if MONO_OR_SOURCE_LINE_RE.search(line):
                continue

            # Mask out cue/scene lookup strings (e.g. b.fade('eq13_reveal'), on(b, 'd_k_step'))
            for m_cue in CUE_LOOKUP_RE.finditer(line):
                for grp in (1, 2, 3):
                    if m_cue.group(grp) is not None:
                        _mask_span(masked_chars, m_cue.start(grp) - 1, m_cue.end(grp) + 1)
                        break

            masked_line = "".join(masked_chars)
            for m_lit in TS_STRING_LITERAL_RE.finditer(masked_line):
                # Skip object property keys like `'foo_bar': ...`
                after = masked_line[m_lit.end() :].lstrip()
                if after.startswith(":"):
                    continue
                val = m_lit.group(1) or m_lit.group(2) or m_lit.group(3) or ""
                if not val or ("_" not in val and "^" not in val):
                    continue
                plain = re.sub(r"\$\{[^}]*\}", " ", val)
                # Ignore pure lowercase multi-word snake_case IDs (e.g. sfu_wall, act4_eq13)
                if re.fullmatch(r"[a-z]{3,}(?:_[a-z0-9]{2,})+", plain.strip()):
                    continue
                hit = RAW_TEX_SUP_RE.search(plain) or RAW_TEX_SUB_RE.search(plain)
                if hit:
                    errors.append(
                        f"{path}:{lineno}: [TEX-RAW] 非 mono 画面文本禁止手写裸 ASCII 数学上下标「{hit.group(0)}」"
                        f"（原文：{val!r}；请改用 g.tex(...) 或 texWithGloss(...) 矢量排版）"
                    )
    return errors


def _iter_scene_ts_files(lecture_dir: Path) -> list[Path]:
    ts_files: list[Path] = []
    for sr in (lecture_dir / "src" / "acts", lecture_dir / "src" / "scenes"):
        if sr.is_dir():
            ts_files.extend(sorted(p for p in sr.rglob("*") if p.suffix in {".ts", ".tsx"}))
    return ts_files


def _extract_balanced_call_args(text: str, open_paren_idx: int) -> str:
    """Return substring inside matching (...) starting at open_paren_idx, respecting strings."""
    n = len(text)
    depth = 0
    in_quote: str | None = None
    escaped = False
    for idx in range(open_paren_idx, n):
        ch = text[idx]
        if in_quote:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == in_quote:
                in_quote = None
            continue
        if ch in ("'", '"', "`"):
            in_quote = ch
        elif ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
            if depth == 0:
                return text[open_paren_idx + 1 : idx]
    return text[open_paren_idx + 1 :]


def _is_en_only_canvas(intake_dir: Path | None) -> bool:
    if intake_dir is None or not (intake_dir / "brief.json").is_file():
        return False
    try:
        brief = json.loads((intake_dir / "brief.json").read_text(encoding="utf-8"))
        return str(brief.get("on_screen_terms") or "").strip().lower() == "en"
    except Exception:
        return False


def check_v4_breathe_jitter(
    lecture_dir: Path,
    intake_dir: Path | None = None,
    *,
    legacy: bool | None = None,
) -> list[str]:
    """True 3B1B v4 gate: [V4-BREATHE-JITTER] blocks idle camera sine oscillation & non-zero breatheCam ampScale/ampY."""
    if legacy is True or (legacy is None and _is_cs336_tex_exempt(lecture_dir, intake_dir)):
        return []
    errors: list[str] = []
    for path in _iter_scene_ts_files(lecture_dir):
        cleaned = strip_comments_preserve_lines(path.read_text(encoding="utf-8"))
        for m in V4_BREATHE_CALL_RE.finditer(cleaned):
            lineno = cleaned.count("\n", 0, m.start()) + 1
            args = _extract_balanced_call_args(cleaned, m.end() - 1)
            for am in V4_AMP_PROP_RE.finditer(args):
                prop, raw_val = am.group(1), am.group(2).strip()
                if not V4_ZERO_LITERAL_RE.fullmatch(raw_val):
                    errors.append(
                        f"{path}:{lineno}: [V4-BREATHE-JITTER] breatheCam() 禁止启用闲置呼吸抖动 {prop}={raw_val}"
                        "（True 3B1B v4 锁定 2D 相机须保持 ampScale=0, ampY=0，确保 60 帧静态零闪烁）"
                    )
        for m in V4_CAMERA_CALL_RE.finditer(cleaned):
            lineno = cleaned.count("\n", 0, m.start()) + 1
            args = _extract_balanced_call_args(cleaned, m.end() - 1)
            if V4_SINE_OSC_RE.search(args):
                errors.append(
                    f"{path}:{lineno}: [V4-BREATHE-JITTER] g.camera() 禁止使用 Math.sin/Math.cos 闲置振荡"
                    "（仅允许显式确定性推拉/平移运镜，禁止周期性微抖）"
                )
    return errors


def check_v4_text_clutter(
    lecture_dir: Path,
    intake_dir: Path | None = None,
    *,
    legacy: bool | None = None,
) -> tuple[list[str], list[str]]:
    """True 3B1B v4 gate: [V4-TEXT-CLUTTER] blocks bilingualAnchor() banners & >48-char non-paper prose in g.text()."""
    is_cs336_legacy = bool(legacy) if legacy is not None else _is_cs336_tex_exempt(lecture_dir, intake_dir)
    errors: list[str] = []
    warnings: list[str] = []
    target_bucket = warnings if is_cs336_legacy else errors

    for path in _iter_scene_ts_files(lecture_dir):
        cleaned = strip_comments_preserve_lines(path.read_text(encoding="utf-8"))
        for m in V4_BILINGUAL_ANCHOR_RE.finditer(cleaned):
            lineno = cleaned.count("\n", 0, m.start()) + 1
            target_bucket.append(
                f"{path}:{lineno}: [V4-TEXT-CLUTTER] True 3B1B v4 禁止使用 bilingualAnchor() 底栏/双语横幅"
                "（请改用纯几何动画、g.tex() 公式与极简 1–3 词英文标签）"
            )
        for m in V4_TEXT_CALL_RE.finditer(cleaned):
            lineno = cleaned.count("\n", 0, m.start()) + 1
            call_head = m.group(0)
            args = _extract_balanced_call_args(cleaned, m.end() - 1)
            if V4_PAPER_OR_CODE_CALL_RE.search(args):
                continue
            # safeText(g, '...', ...) has the text literal as the 2nd argument; g.text('...', ...) as the 1st.
            scan_args = args
            if call_head.lstrip().startswith("safeText"):
                comma_idx = args.find(",")
                if comma_idx < 0:
                    continue
                scan_args = args[comma_idx + 1 :]
            m_lit = re.match(rf"\s*{_QUOTED_STR}", scan_args)
            if not m_lit:
                continue
            val = m_lit.group(1) or m_lit.group(2) or m_lit.group(3) or ""
            plain = re.sub(r"\$\{[^}]*\}", "", val).strip()
            if len(plain) > V4_MAX_NON_PAPER_TEXT_CHARS:
                target_bucket.append(
                    f"{path}:{lineno}: [V4-TEXT-CLUTTER] 非纸卡 g.text() 文本过长（{len(plain)} chars > {V4_MAX_NON_PAPER_TEXT_CHARS}）："
                    f"{plain[:56]!r}（True 3B1B v4 禁止画内长句解说，请精简为 1–3 词标签或放入口播/外挂字幕）"
                )
    return errors, warnings


def check_v4_no_onscreen_cjk(
    lecture_dir: Path,
    intake_dir: Path | None = None,
    *,
    force: bool = False,
) -> list[str]:
    """True 3B1B v4 gate: [V4-NO-ON-SCREEN-CJK] blocks any Han character on canvas when brief.on_screen_terms == 'en'."""
    if not force and not _is_en_only_canvas(intake_dir):
        return []
    errors: list[str] = []
    for path in _iter_scene_ts_files(lecture_dir):
        cleaned = strip_comments_preserve_lines(path.read_text(encoding="utf-8"))
        for lineno, line in enumerate(cleaned.splitlines(), 1):
            stripped = line.lstrip()
            if stripped.startswith("import ") or stripped.startswith("export * from"):
                continue
            for m_lit in TS_STRING_LITERAL_RE.finditer(line):
                val = m_lit.group(1) or m_lit.group(2) or m_lit.group(3) or ""
                if not val:
                    continue
                plain = re.sub(r"\$\{[^}]*\}", " ", val)
                if HAN_CHAR_RE.search(plain):
                    errors.append(
                        f"{path}:{lineno}: [V4-NO-ON-SCREEN-CJK] brief.on_screen_terms='en' 模式下画面严禁出现汉字"
                        f"（原文：{val!r}；True 3B1B v4 画面保持纯数学符号与极简英文标签，中文仅放外挂字幕 .zh.srt / mov_text）"
                    )
    return errors


def check_question_mark_lock(intake_dir: Path, *, legacy: bool | None = None) -> list[str]:
    """Gold gate: only kind == 'question' cues may contain '?' or '？' in narration.json."""
    nar_path = intake_dir / "narration.json"
    if not nar_path.is_file():
        return []
    slug_name = intake_dir.name
    subtitle_mode = ""
    if (intake_dir / "brief.json").is_file():
        try:
            b = json.loads((intake_dir / "brief.json").read_text(encoding="utf-8"))
            slug_name = str(b.get("id") or slug_name)
            subtitle_mode = str(b.get("subtitle_mode") or "").strip().lower()
        except Exception:
            pass
    is_legacy = slug_name in LEGACY_PRE_L09_GOLD_EXEMPT if legacy is None else legacy
    if is_legacy:
        return []

    nar = json.loads(nar_path.read_text(encoding="utf-8"))
    errors: list[str] = []
    for cue in nar:
        if not isinstance(cue, dict):
            continue
        sid = cue.get("id", "<unknown>")
        kind = cue.get("kind", "prose")
        tts = str(cue.get("tts", ""))
        sub = str(cue.get("sub", ""))
        if kind == "question":
            if sub.strip():
                if "?" not in sub and "？" not in sub:
                    errors.append(f"{nar_path} ({sid}): kind='question' 提问镜的 sub 必须包含问号")
            elif subtitle_mode == "external" or not sub.strip():
                if "?" not in tts and "？" not in tts:
                    errors.append(f"{nar_path} ({sid}): kind='question' 提问镜的 tts 必须包含问号")
        else:
            if "?" in tts or "？" in tts or "?" in sub or "？" in sub:
                errors.append(
                    f"{nar_path} ({sid}): 非提问镜 (kind={kind!r}) 严禁包含问号 '?' / '？'（提问镜问号锁）"
                )
    return errors


def _effective_speech_end(scene: dict, last_cap_end: int) -> int:
    frames = int(scene.get("frames") or 0)
    black_tail = int(scene.get("black_tail") or 0)
    speech_end = frames - black_tail
    hold = scene.get("hold")
    if isinstance(hold, dict) and hold.get("start") is not None and hold.get("frames"):
        hold_start = int(hold["start"])
        if last_cap_end <= hold_start + 12:
            speech_end = min(speech_end, hold_start)
    return speech_end


def check_cut_caption_coverage(
    lecture_dir: Path,
    intake_dir: Path | None = None,
    *,
    legacy: bool | None = None,
    max_tail_frames: int = DEFAULT_MAX_TAIL_FRAMES,
    warn_tail_frames: int = DEFAULT_WARN_TAIL_FRAMES,
    strict_sub_coverage: bool = False,
    strict_gold: bool = False,
) -> tuple[list[str], list[str]]:
    is_legacy = lecture_dir.name in LEGACY_CAPTION_EXEMPT if legacy is None else legacy
    if is_legacy:
        return [], []

    eff_strict_sub = strict_sub_coverage or strict_gold
    check_spaces = strict_gold and (False if legacy is False else (lecture_dir.name not in LEGACY_PRE_L09_GOLD_EXEMPT))

    act_cuts = sorted((lecture_dir / "src" / "acts").glob("act*/cut.json")) if (lecture_dir / "src" / "acts").is_dir() else []
    cut_files = act_cuts if act_cuts else ([lecture_dir / "src" / "data" / "cut.json"] if (lecture_dir / "src" / "data" / "cut.json").is_file() else [])
    if not cut_files:
        return [], []

    nar_map: dict[str, dict] = {}
    wt_map: dict[str, list[dict]] = {}
    wt_sub_map: dict[str, list] = {}
    wt_is_stt = False
    is_external_sub_mode = False
    if intake_dir is not None and (intake_dir / "brief.json").is_file():
        try:
            b_meta = json.loads((intake_dir / "brief.json").read_text(encoding="utf-8"))
            is_external_sub_mode = str(b_meta.get("subtitle_mode") or "").strip().lower() == "external"
        except Exception:
            pass
    if intake_dir is not None and (intake_dir / "narration.json").is_file():
        nar_rows = json.loads((intake_dir / "narration.json").read_text(encoding="utf-8"))
        nar_map = {row["id"]: row for row in nar_rows if isinstance(row, dict) and "id" in row}
    if intake_dir is not None and (intake_dir / "word-timings.json").is_file():
        wt_raw = json.loads((intake_dir / "word-timings.json").read_text(encoding="utf-8"))
        if isinstance(wt_raw, dict):
            wt_is_stt = str(wt_raw.get("aligner") or "").startswith("stt:gcp")
        wt_cues = wt_raw.get("cues", []) if isinstance(wt_raw, dict) else wt_raw
        for cue in wt_cues:
            if isinstance(cue, dict) and "id" in cue:
                if isinstance(cue.get("words"), list):
                    wt_map[cue["id"]] = cue["words"]
                if isinstance(cue.get("sub_windows"), list):
                    wt_sub_map[cue["id"]] = cue["sub_windows"]

    errors: list[str] = []
    warnings: list[str] = []
    exempt_kinds = {"op", "chapter", "end"}

    for cut_path in cut_files:
        data = json.loads(cut_path.read_text(encoding="utf-8"))
        fps = int(data.get("fps") or 60)
        max_tail = round(max_tail_frames * fps / 60)
        warn_tail = round(warn_tail_frames * fps / 60)
        for scene in data.get("scenes", []):
            kind = scene.get("kind")
            if kind in exempt_kinds:
                continue
            sid = scene.get("id", "<unknown>")
            caps = scene.get("captions") or []
            nar_row = nar_map.get(sid)
            if nar_row and str(nar_row.get("sub", "")).strip() and not (is_external_sub_mode and not caps):
                if not caps:
                    errors.append(f"{cut_path} ({sid}): 字幕为空，但 narration.json 存在非空 sub")
                    continue
                joined = "".join(str(c[2]) for c in caps)
                if joined != nar_row["sub"]:
                    errors.append(f"{cut_path} ({sid}): 字幕拼接文本与 narration.json 的 sub 不完全一致")
            if not caps:
                continue
            if check_spaces:
                for idx_sp, cap_sp in enumerate(caps):
                    raw_txt = str(cap_sp[2])
                    if raw_txt != raw_txt.strip():
                        errors.append(f"{cut_path} ({sid} cap[{idx_sp}]): 字幕禁止含首尾空格：{raw_txt!r}")
            last_end = int(caps[-1][1])
            speech_end = _effective_speech_end(scene, last_end)
            tail_gap = speech_end - last_end
            if tail_gap > max_tail:
                errors.append(
                    f"{cut_path} ({sid}): 尾句字幕提前消失 {tail_gap}f ({tail_gap / fps:.2f}s > {max_tail / fps:.2f}s，"
                    f"end={last_end}, speech_end={speech_end}；请检查是否漏翻尾句或字幕早退)"
                )
            elif tail_gap > warn_tail:
                warnings.append(
                    f"{cut_path} ({sid}): 尾句字幕尾空窗 {tail_gap}f ({tail_gap / fps:.2f}s，建议复核是否接近语音尾音)"
                )

            # Detect single-caption freeze / omitted-sentence stretch
            words = wt_map.get(sid)
            for idx, cap in enumerate(caps):
                c_start, c_end, c_text = int(cap[0]), int(cap[1]), str(cap[2])
                dur_s = (c_end - c_start) / fps
                if dur_s < DEFAULT_STRETCH_DUR_S:
                    continue
                content_chars = len(CONTENT_CHAR_RE.findall(c_text))
                cps = content_chars / dur_s if dur_s > 0 else 999.0
                en_words = (
                    sum(1 for w in words if c_start <= int(w.get("frame", -1)) < c_end)
                    if words is not None
                    else 0
                )
                hit_freeze = (
                    (dur_s >= DEFAULT_FREEZE_DUR_S and cps < DEFAULT_FREEZE_CPS)
                    or (dur_s >= DEFAULT_SEVERE_FREEZE_DUR_S and cps < DEFAULT_SEVERE_FREEZE_CPS)
                )
                hit_stretch = (
                    words is not None
                    and dur_s >= DEFAULT_STRETCH_DUR_S
                    and en_words >= DEFAULT_STRETCH_EN_WORDS
                    and (content_chars / max(1, en_words)) < DEFAULT_STRETCH_ZH_EN_RATIO
                )
                if hit_freeze or hit_stretch:
                    detail = f"dur={dur_s:.2f}s, {content_chars}字, {cps:.2f}cps"
                    if words is not None:
                        detail += f", en={en_words}w, zh/en={content_chars / max(1, en_words):.2f}"
                    snippet = c_text.strip()[:24]
                    msg = (
                        f"{cut_path} ({sid} cap[{idx}] [{c_start},{c_end})): 单条字幕超长冻结/疑似漏翻拉伸 "
                        f"({detail}, 文本「{snippet}」；请核对是否漏翻英文中段从句或尾句)"
                    )
                    if eff_strict_sub:
                        errors.append(msg)
                    else:
                        warnings.append(msg)

            # Deterministic STT sentence-end sync gate (--strict-gold + aligner == stt:gcp)
            if strict_gold and wt_is_stt and sid in wt_sub_map:
                wt_wins = wt_sub_map[sid]
                wt_sent_end_by_offset: dict[int, int] = {}
                wt_off = 0
                for w_idx, w_item in enumerate(wt_wins):
                    if len(w_item) < 3:
                        continue
                    w_txt = str(w_item[2])
                    wt_off += len(w_txt)
                    if w_idx < len(wt_wins) - 1 and w_txt.rstrip().endswith(("。", "！", "？")):
                        wt_sent_end_by_offset[wt_off] = int(w_item[1])
                if wt_sent_end_by_offset:
                    cap_off = 0
                    for idx, cap in enumerate(caps):
                        c_txt = str(cap[2])
                        cap_off += len(c_txt)
                        if idx < len(caps) - 1 and c_txt.rstrip().endswith(("。", "！", "？")):
                            ref_end = wt_sent_end_by_offset.get(cap_off)
                            if ref_end is not None:
                                cut_end = int(cap[1])
                                drift_s = abs(cut_end - ref_end) / float(fps)
                                if drift_s > DEFAULT_STT_SENTENCE_DRIFT_S:
                                    snippet = c_txt.strip()[-18:]
                                    errors.append(
                                        f"{cut_path} ({sid} cap[{idx}]): [STT-SYNC] 句末字幕时间与 stt:gcp 基准偏离 "
                                        f"{drift_s:.2f}s (> {DEFAULT_STT_SENTENCE_DRIFT_S:.2f}s; "
                                        f"cut={cut_end / fps:.2f}s vs stt={ref_end / fps:.2f}s，句尾「{snippet}」)"
                                    )
    return errors, warnings


def check_narration_completeness(
    intake_dir: Path,
    *,
    strict_gold: bool | None = None,
) -> tuple[list[str], list[str]]:
    brief_path = intake_dir / "brief.json"
    nar_path = intake_dir / "narration.json"
    if not nar_path.is_file():
        return [], []
    brief = json.loads(brief_path.read_text(encoding="utf-8")) if brief_path.is_file() else {}
    eff_gold = _should_auto_strict_gold(intake_dir) if strict_gold is None else bool(strict_gold)

    errors: list[str] = []
    warnings: list[str] = []
    if eff_gold and (not brief or brief.get("status") == "ready" or strict_gold is True):
        errors.extend(check_question_mark_lock(intake_dir))

    if brief.get("status") != "ready":
        return errors, warnings
    if brief.get("audio_language") != "en" or brief.get("subtitle_language") != "zh":
        return errors, warnings

    nar = json.loads(nar_path.read_text(encoding="utf-8"))
    is_external = (str(brief.get("subtitle_mode") or "").strip().lower() == "external") or (
        isinstance(nar, list) and len(nar) > 0 and all(not str(c.get("sub") or "").strip() for c in nar if isinstance(c, dict))
    )
    for cue in nar:
        sid = cue.get("id", "<unknown>")
        tts = str(cue.get("tts", "")).strip()
        sub = str(cue.get("sub", "")).strip()
        if is_external and not sub:
            if not tts:
                errors.append(f"{nar_path} ({sid}): tts 不能为空")
            continue
        if not tts or not sub:
            errors.append(f"{nar_path} ({sid}): tts 或 sub 不能为空")
            continue
        en_sents = [s for s in EN_SENT_SPLIT_RE.split(tts) if s.strip()]
        zh_sents = [s for s in ZH_SENT_SPLIT_RE.split(sub) if s.strip()]
        ratio = len(sub) / max(1, len(tts))
        if len(en_sents) >= 2 and ratio < 0.14:
            errors.append(
                f"{nar_path} ({sid}): 中文字幕相对英文口播过短（ratio={ratio:.2f}，英文 {len(en_sents)} 句 / 中文 {len(zh_sents)} 句），疑似漏翻尾句"
            )
        elif len(en_sents) >= 3 and len(zh_sents) <= len(en_sents) - 2 and ratio < 0.22:
            warnings.append(
                f"{nar_path} ({sid}): 中英文句数差较大（英文 {len(en_sents)} 句 / 中文 {len(zh_sents)} 句，ratio={ratio:.2f}），建议核对尾句翻译"
            )
    return errors, warnings


def check_lecture_dir(
    lecture_dir: Path,
    intake_dir: Path | None = None,
    *,
    max_tail_frames: int = DEFAULT_MAX_TAIL_FRAMES,
    warn_tail_frames: int = DEFAULT_WARN_TAIL_FRAMES,
    strict_sub_coverage: bool = False,
    strict_gold: bool | None = None,
) -> tuple[list[str], list[str]]:
    eff_gold = _should_auto_strict_gold(intake_dir) if strict_gold is None else bool(strict_gold)
    errors: list[str] = []
    warnings: list[str] = []
    errors.extend(check_story_hard_cut_guard(lecture_dir))
    errors.extend(check_native_renderer_guard(lecture_dir))
    if eff_gold:
        errors.extend(check_onscreen_spelled_numbers(lecture_dir))
        errors.extend(check_onscreen_tex_guard(lecture_dir, intake_dir=intake_dir))
        errors.extend(check_v4_breathe_jitter(lecture_dir, intake_dir=intake_dir))
        clutter_errs, clutter_warns = check_v4_text_clutter(lecture_dir, intake_dir=intake_dir)
        errors.extend(clutter_errs)
        warnings.extend(clutter_warns)
        if intake_dir is not None and intake_dir.is_dir():
            errors.extend(check_question_mark_lock(intake_dir))
    errors.extend(check_v4_no_onscreen_cjk(lecture_dir, intake_dir=intake_dir))
    cut_errs, cut_warns = check_cut_caption_coverage(
        lecture_dir,
        intake_dir=intake_dir,
        max_tail_frames=max_tail_frames,
        warn_tail_frames=warn_tail_frames,
        strict_sub_coverage=strict_sub_coverage,
        strict_gold=eff_gold,
    )
    errors.extend(cut_errs)
    warnings.extend(cut_warns)
    return errors, warnings


def check_all(
    root: Path = ROOT,
    *,
    strict_sub_coverage: bool = False,
    strict_gold: bool | None = None,
) -> tuple[list[str], list[str], int]:
    all_errors: list[str] = []
    all_warnings: list[str] = []
    scanned = 0

    lectures_root = root / "lectures"
    if lectures_root.is_dir():
        for lec_dir in sorted(d for d in lectures_root.iterdir() if d.is_dir()):
            if not (lec_dir / "src").is_dir():
                continue
            scanned += 1
            intake_cand = root / "intake" / lec_dir.name
            errs, warns = check_lecture_dir(
                lec_dir,
                intake_dir=intake_cand if intake_cand.is_dir() else None,
                strict_sub_coverage=strict_sub_coverage,
                strict_gold=strict_gold,
            )
            all_errors.extend(errs)
            all_warnings.extend(warns)

    for starter_rel in (
        "production/cs336-lecture-animation/assets/remotion-starter",
        "production/cs336-lecture-animation/assets/multi-act-starter",
    ):
        starter = root / starter_rel
        if (starter / "src").is_dir():
            scanned += 1
            errs, warns = check_lecture_dir(
                starter,
                intake_dir=None,
                strict_sub_coverage=strict_sub_coverage,
                strict_gold=strict_gold,
            )
            all_errors.extend(errs)
            all_warnings.extend(warns)

    intake_root = root / "intake"
    if intake_root.is_dir():
        for intake_dir in sorted(d for d in intake_root.iterdir() if d.is_dir()):
            errs, warns = check_narration_completeness(intake_dir, strict_gold=strict_gold)
            all_errors.extend(errs)
            all_warnings.extend(warns)

    return all_errors, all_warnings, scanned


def main(argv: list[str] | None = None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("dirs", nargs="*", type=Path, help="指定要扫描的 lecture 或 intake 目录（默认扫描全仓 lectures/*、remotion-starter 与 intake/*）")
    p.add_argument("--max-tail-frames", type=int, default=DEFAULT_MAX_TAIL_FRAMES, help=f"尾句字幕空窗报错阈值（60fps 基准帧数，默认 {DEFAULT_MAX_TAIL_FRAMES}）")
    p.add_argument("--warn-tail-frames", type=int, default=DEFAULT_WARN_TAIL_FRAMES, help=f"尾句字幕空窗告警阈值（60fps 基准帧数，默认 {DEFAULT_WARN_TAIL_FRAMES}）")
    p.add_argument(
        "--strict-sub-coverage",
        action="store_true",
        help="将单条字幕超长冻结/漏翻拉伸（dur>=5.5s & cps<2.2 或 dur>=5.0s & en>=15 & zh/en<0.72）升级为硬报错",
    )
    p.add_argument(
        "--strict-gold",
        action="store_true",
        help="启用 L09–L17 金标全套门禁（#345 画面汉字拼数拦截、提问镜问号锁、字幕零首尾空格与超长冻结硬拦截；新课程默认自动启用）",
    )
    a = p.parse_args(argv)
    gold_opt: bool | None = True if a.strict_gold else None

    all_errors: list[str] = []
    all_warnings: list[str] = []
    scanned = 0
    if not a.dirs:
        all_errors, all_warnings, scanned = check_all(
            ROOT,
            strict_sub_coverage=a.strict_sub_coverage,
            strict_gold=gold_opt,
        )
    else:
        for d in a.dirs:
            if (d / "src").is_dir():
                scanned += 1
                resolved_d = d.resolve()
                local_intake = resolved_d.parents[1] / "intake" / resolved_d.name if len(resolved_d.parents) >= 2 else None
                intake_cand = local_intake if (local_intake is not None and local_intake.is_dir()) else (ROOT / "intake" / d.name)
                errs, warns = check_lecture_dir(
                    d,
                    intake_dir=intake_cand if intake_cand.is_dir() else None,
                    max_tail_frames=a.max_tail_frames,
                    warn_tail_frames=a.warn_tail_frames,
                    strict_sub_coverage=a.strict_sub_coverage,
                    strict_gold=gold_opt,
                )
                all_errors.extend(errs)
                all_warnings.extend(warns)
            elif (d / "brief.json").is_file() and (d / "narration.json").is_file():
                scanned += 1
                errs, warns = check_narration_completeness(d, strict_gold=gold_opt)
                all_errors.extend(errs)
                all_warnings.extend(warns)
            else:
                all_errors.append(f"{d}: 未找到有效的讲次工程目录（缺少 src/）或 intake 目录（缺少 brief.json）")

    for w in all_warnings:
        print(f"[guardrails WARN] {w}", file=sys.stderr)
    if all_errors:
        print("防回归门禁扫描未通过：", file=sys.stderr)
        for err in all_errors:
            print(f"  - {err}", file=sys.stderr)
        sys.exit(1)
    print(f"防回归门禁扫描通过（已扫描 {scanned} 个工程/模板，0 errors，{len(all_warnings)} warnings）")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Prepare a course lecture intake and a native Remotion project; no GPU work is started."""
import argparse
import json
import math
from pathlib import Path
import re
import subprocess
import sys

from score import read, validate as check_score, MODEL
import check_guardrails
import gemini_tts

ROOT = Path(__file__).resolve().parents[1]
KIT = ROOT / "production/cs336-lecture-animation"
EXAMPLE = ROOT / "pipeline/example-intake"
IDENT = re.compile(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*\Z")
COURSE_RE = re.compile(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*\Z")
LEGACY_CS336_RE = re.compile(r"l(0[1-9]|[1-9]\d*)(?:-(upper|lower))?\Z")
LEGACY_CS336_ZERO_RE = re.compile(r"l0+(?:-(?:upper|lower))?\Z")
COURSE_EP_ZERO_RE = re.compile(r"([a-z][a-z0-9]*(?:-[a-z0-9]+)*?)-(?:l|lec|lecture|ep|ch|unit|part|w|m)?0+(?:-(?:upper|lower))?\Z")
COURSE_EP_RE = re.compile(r"([a-z][a-z0-9]*(?:-[a-z0-9]+)*?)-(?:l|lec|lecture|ep|ch|unit|part|w|m)?0*([1-9]\d*)(?:-(?:upper|lower))?\Z")
FORMATS = {
    "master": (40, 48),
    "engineering": (16, 20),
    "derivation": (22, 26),
    "standard": (25, 38),
    "short": (10, 16),
    "extended": (48, 65),
}
SOURCE_MODES = ("transcript", "curated", "legacy")
TTS_ENGINES = ("gemini", "drama3")
TTS_BACKENDS = ("aistudio", "vertex")
AUDIO_LANGUAGES = ("en", "zh")
GEMINI_VOICE = re.compile(r"gemini:(?:[A-Z][a-zA-Z0-9_-]{1,30}|voice_[a-z0-9]{6,32}|[a-z]{2}-[a-z]{2}-[a-z0-9_-]{1,32})\Z")
DEFAULT_GEMINI_VOICE = "gemini:Orus"
DEFAULT_GEMINI_ZH_VOICE = f"gemini:{gemini_tts.DEFAULT_ZH_V38_VOICE}"
STORYBOARD_CUE_RE = re.compile(r"^\s*\d+\.\s+\*\*`([a-zA-Z0-9_-]+)`\*\*", re.M)
TEMPLATE_PLACEHOLDERS = {
    "transcript.md": "粘贴一手课堂录像字幕或真实讲演实录（附原视频链接与时间戳），精编旁白须忠实于此。",
    "storyboard.md": "按意群号写真实物件、动作、停顿、切点与来源。",
    "sources.md": "记原视频实录、讲义、论文、数据和素材许可。",
}


def parse_slug(ident: str) -> tuple[str, int]:
    """Parse a flat lecture slug into (course_code, lecture_number)."""
    if not isinstance(ident, str) or not IDENT.fullmatch(ident):
        raise ValueError(
            f"无效的课程讲次 slug：{ident!r}（请使用小写字母/数字与连字符，如 l09、cs229-l01、mit1806-l01、phys101-02、bio-cell-intro）"
        )
    if LEGACY_CS336_ZERO_RE.fullmatch(ident) or COURSE_EP_ZERO_RE.fullmatch(ident):
        raise ValueError(f"讲次编号须为正整数（>=1）：{ident!r}")
    m_legacy = LEGACY_CS336_RE.fullmatch(ident)
    if m_legacy:
        return "cs336", int(m_legacy.group(1))
    m_ep = COURSE_EP_RE.fullmatch(ident)
    if m_ep:
        return m_ep.group(1), int(m_ep.group(2))
    course = ident.split("-", 1)[0]
    return course, 1


def course_code(ident: str, explicit_course: str | None = None) -> str:
    default_course, _ = parse_slug(ident)
    if explicit_course is None or not str(explicit_course).strip():
        return default_course
    c = str(explicit_course).strip().lower()
    if not COURSE_RE.fullmatch(c):
        raise ValueError(f"无效的 course 标识：{explicit_course!r}（示例：cs336、mit1806、phys101、econ-gt）")
    return c


def lecture_number(ident: str) -> int:
    return parse_slug(ident)[1]


def resolve_duration_bounds(brief: dict) -> tuple[float, float]:
    fmt = brief.get("format")
    if fmt not in FORMATS:
        raise ValueError(f"不支持的时长规格 format={fmt!r}（可选：{', '.join(FORMATS)}）")
    custom = brief.get("duration_minutes")
    if custom is None:
        lo, hi = FORMATS[fmt]
        return float(lo), float(hi)
    if (
        not isinstance(custom, (list, tuple))
        or len(custom) != 2
        or any(isinstance(x, bool) or not isinstance(x, (int, float)) or not math.isfinite(float(x)) for x in custom)
    ):
        raise ValueError(f"duration_minutes 必须是长度为 2 的有限正数区间 [min, max]，当前：{custom!r}")
    lo, hi = float(custom[0]), float(custom[1])
    if lo <= 0 or hi < lo or hi > 240:
        raise ValueError(f"duration_minutes 区间不合法 [{lo}, {hi}]（需满足 0 < min <= max <= 240）")
    return lo, hi


def script(name, *args):
    subprocess.run([sys.executable, str(KIT / "scripts" / name), *map(str, args)], check=True)


def put(dir, name, content):
    with (dir / name).open("x", encoding="utf-8") as f:
        f.write(content if isinstance(content, str) else json.dumps(content, ensure_ascii=False, indent=2) + "\n")


def valid_voice(engine, voice):
    if engine == "drama3":
        return voice == "科普声音"
    if engine == "gemini":
        return isinstance(voice, str) and bool(GEMINI_VOICE.fullmatch(voice))
    return False


def new(
    ident,
    dir,
    title,
    format,
    tts_engine="gemini",
    voice=None,
    no_music=False,
    source_mode="transcript",
    *,
    course=None,
    course_title=None,
    subject=None,
    persona=None,
    acts=None,
    scenes_per_act=None,
    lecture=None,
    duration_minutes=None,
    subtitle_mode=None,
    audio_language=None,
    tts_model=None,
    tts_style=None,
    tts_backend=None,
):
    inferred_course, inferred_k = parse_slug(ident)
    resolved_course = course_code(ident, course)
    k = inferred_k if lecture is None else int(lecture)
    if isinstance(lecture, bool) or k < 1:
        raise ValueError("讲次编号必须为正整数（>=1）")
    if LEGACY_CS336_RE.fullmatch(ident) and k != inferred_k:
        raise ValueError(f"{ident}: CS336 标准讲次号必须与 slug 一致（期望 {inferred_k}，收到 {k}）")
    if not title.strip():
        raise ValueError("片名不能为空")
    if format not in FORMATS:
        raise ValueError(f"不支持的 format：{format!r}（可选：{', '.join(FORMATS)}）")
    if tts_engine not in TTS_ENGINES:
        raise ValueError(f"不支持的 TTS 引擎：{tts_engine}")
    if source_mode not in SOURCE_MODES:
        raise ValueError(f"不支持的 source_mode：{source_mode!r}（可选：{', '.join(SOURCE_MODES)}）")
    eff_audio_lang = str(audio_language).strip().lower() if (audio_language and str(audio_language).strip()) else ("en" if tts_engine == "gemini" else "zh")
    if eff_audio_lang not in AUDIO_LANGUAGES:
        raise ValueError(f"不支持的 audio_language：{audio_language!r}（可选：{', '.join(AUDIO_LANGUAGES)}）")
    if tts_engine == "gemini" and eff_audio_lang == "zh":
        default_voice = DEFAULT_GEMINI_ZH_VOICE
    elif tts_engine == "gemini":
        default_voice = DEFAULT_GEMINI_VOICE
    else:
        default_voice = "科普声音"
    resolved_voice = voice or default_voice
    if not valid_voice(tts_engine, resolved_voice):
        raise ValueError(f"{ident}: voice「{resolved_voice}」与引擎 {tts_engine} 不匹配")

    brief = {
        "id": ident,
        "course": resolved_course,
        "lecture": k,
        "title": title,
        "format": format,
        "fps": 60,
        "tts_engine": tts_engine,
        "voice": resolved_voice,
        "audio_language": eff_audio_lang,
        "subtitle_language": "zh",
        "on_screen_terms": "bilingual" if tts_engine == "gemini" else "zh",
        "source_mode": source_mode,
        "status": "draft",
    }
    if tts_model and str(tts_model).strip():
        brief["tts_model"] = str(tts_model).strip()
    elif tts_engine == "gemini" and eff_audio_lang == "zh":
        brief["tts_model"] = gemini_tts.MODEL_V38
    if tts_backend and str(tts_backend).strip():
        tb = str(tts_backend).strip().lower()
        if tb not in TTS_BACKENDS:
            raise ValueError(f"不支持的 tts_backend：{tts_backend!r}（可选：{', '.join(TTS_BACKENDS)}）")
        brief["tts_backend"] = tb
    elif tts_engine == "gemini" and gemini_tts.is_custom_voice_id(resolved_voice):
        brief["tts_backend"] = "aistudio"
    if tts_style and str(tts_style).strip():
        brief["tts_style"] = str(tts_style).strip()
    elif tts_engine == "gemini" and eff_audio_lang == "zh" and gemini_tts.is_v38_tts_model(brief.get("tts_model")):
        brief["tts_style"] = gemini_tts.BASE_STYLE_ZH_V38
    if course_title and str(course_title).strip():
        brief["course_title"] = str(course_title).strip()
    if subject and str(subject).strip():
        brief["subject"] = str(subject).strip()
    if persona and str(persona).strip():
        brief["speaker_persona"] = str(persona).strip()
    if acts is not None:
        if isinstance(acts, bool) or int(acts) < 1:
            raise ValueError("--acts 必须为正整数")
        brief["acts"] = int(acts)
    if scenes_per_act is not None:
        if isinstance(scenes_per_act, bool) or int(scenes_per_act) < 1:
            raise ValueError("--scenes-per-act 必须为正整数")
        brief["scenes_per_act"] = int(scenes_per_act)
    if duration_minutes is not None:
        brief["duration_minutes"] = [float(duration_minutes[0]), float(duration_minutes[1])]
        resolve_duration_bounds(brief)
    if subtitle_mode and str(subtitle_mode).strip():
        sm = str(subtitle_mode).strip().lower()
        if sm not in ("embedded", "external"):
            raise ValueError(f"不支持的 subtitle_mode：{subtitle_mode!r}（可选：embedded / external）")
        brief["subtitle_mode"] = sm

    dir.mkdir(exist_ok=False)
    put(dir, "brief.json", brief)
    put(dir, "narration.json", [])
    if source_mode == "transcript":
        put(
            dir,
            "transcript.md",
            "# 真实课堂原录底稿\n\n粘贴一手课堂录像字幕或真实讲演实录（附原视频链接与时间戳），精编旁白须忠实于此。\n",
        )
    put(dir, "storyboard.md", "# 分镜\n\n按意群号写真实物件、动作、停顿、切点与来源。\n")
    put(dir, "sources.md", "# 资料来源\n\n记原视频实录、讲义、论文、数据和素材许可。\n")
    music = {"mode": "none"} if no_music else {"model": MODEL, "global_musical_key": "", "tracks": []}
    put(dir, "music.json", music)
    print(dir)


def sanitize_voice_manifest(data, voice_dir=None):
    """Strip any machine-local absolute paths from voice-manifest.json so pure timing metadata is safe for Git / Codex Cloud."""
    base = Path(voice_dir).resolve() if voice_dir is not None else None

    def clean_path(val):
        if not isinstance(val, str) or not val:
            return val
        p = Path(val)
        if not p.is_absolute():
            return val
        if base is not None:
            try:
                return p.resolve().relative_to(base).as_posix()
            except ValueError:
                pass
        return p.name

    def walk(obj, key=None):
        if isinstance(obj, dict):
            return {k: walk(v, k) for k, v in obj.items()}
        if isinstance(obj, list):
            return [walk(v, key) for v in obj]
        if isinstance(obj, str) and (key in ("wav", "full_wav", "path", "file") or obj.startswith("/")):
            return clean_path(obj)
        return obj

    return walk(data)


def sync_manifest(ident, intake_dir, src_manifest=None):
    """Copy a sanitized timing-only voice-manifest.json from local/voice/<id>/ into intake/<id>/ for Codex Cloud & CI."""
    lecture_number(ident)
    check(ident, intake_dir)
    src = Path(src_manifest) if src_manifest is not None else (ROOT / "local" / "voice" / ident / "voice-manifest.json")
    if not src.is_file():
        raise ValueError(f"{ident}: 未找到配音帧表 {src}")
    raw = read(src)
    cleaned = sanitize_voice_manifest(raw, voice_dir=src.parent)
    if cleaned.get("fps") != 60:
        raise ValueError(f"{ident}: voice-manifest.json fps 必须为 60，当前：{cleaned.get('fps')!r}")
    nar_ids = [c["id"] for c in read(intake_dir / "narration.json")]
    man_ids = [c["id"] for c in cleaned.get("cues", [])]
    if man_ids != nar_ids:
        raise ValueError(f"{ident}: voice-manifest.json 意群列表（{len(man_ids)} 条）与 narration.json（{len(nar_ids)} 条）不完全一致")
    dst = intake_dir / "voice-manifest.json"
    dst.write_text(json.dumps(cleaned, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{ident}: 已同步纯帧表 -> {dst} ({len(man_ids)} 镜, {cleaned.get('total_frames')}f)")
    return dst


def _validate_structure_fields(ident: str, b: dict) -> None:
    if "course" in b and b["course"] is not None:
        course_code(ident, b["course"])
    if "acts" in b and b["acts"] is not None:
        if isinstance(b["acts"], bool) or not isinstance(b["acts"], int) or b["acts"] < 1:
            raise ValueError(f"{ident}: brief.acts 必须为正整数，当前：{b['acts']!r}")
    if "scenes_per_act" in b and b["scenes_per_act"] is not None:
        if isinstance(b["scenes_per_act"], bool) or not isinstance(b["scenes_per_act"], int) or b["scenes_per_act"] < 1:
            raise ValueError(f"{ident}: brief.scenes_per_act 必须为正整数，当前：{b['scenes_per_act']!r}")
    if "act_scene_counts" in b and b["act_scene_counts"] is not None:
        asc = b["act_scene_counts"]
        if not isinstance(asc, list) or not asc or any(isinstance(x, bool) or not isinstance(x, int) or x < 1 for x in asc):
            raise ValueError(f"{ident}: brief.act_scene_counts 必须为非空正整数列表，当前：{asc!r}")
        if b.get("acts") is not None and len(asc) != int(b["acts"]):
            raise ValueError(f"{ident}: brief.act_scene_counts 长度 ({len(asc)}) 与 acts ({b['acts']}) 不一致")


def check(ident, dir, draft_ok=False):
    _, k = parse_slug(ident)
    b = read(dir / "brief.json")
    engine = b.get("tts_engine", "drama3")
    source_mode = b.get("source_mode", "transcript" if engine == "gemini" else "legacy")
    lec_val = b.get("lecture")
    is_legacy_cs336 = bool(LEGACY_CS336_RE.fullmatch(ident))
    valid_lec = (
        (not isinstance(lec_val, bool) and isinstance(lec_val, int) and lec_val == k)
        if is_legacy_cs336
        else (not isinstance(lec_val, bool) and isinstance(lec_val, int) and lec_val >= 1)
    )
    if (
        b.get("id") != ident
        or not valid_lec
        or not str(b.get("title", "")).strip()
        or b.get("format") not in FORMATS
        or b.get("fps") != 60
        or engine not in TTS_ENGINES
        or source_mode not in SOURCE_MODES
        or not valid_voice(engine, b.get("voice"))
    ):
        raise ValueError(f"{ident}: 检查 brief 的讲次、片名、类型、60fps、tts_engine、source_mode 与音色")
    resolve_duration_bounds(b)
    _validate_structure_fields(ident, b)
    if "audio_language" in b and b["audio_language"] is not None:
        al = str(b["audio_language"]).strip().lower()
        if al not in AUDIO_LANGUAGES:
            raise ValueError(f"{ident}: 不支持的 audio_language={b['audio_language']!r}（可选：{', '.join(AUDIO_LANGUAGES)}）")
    if "tts_backend" in b and b["tts_backend"] is not None:
        tb = str(b["tts_backend"]).strip().lower()
        if tb not in TTS_BACKENDS:
            raise ValueError(f"{ident}: 不支持的 tts_backend={b['tts_backend']!r}（可选：{', '.join(TTS_BACKENDS)}）")
    if "tts_model" in b and b["tts_model"] is not None and not str(b["tts_model"]).strip():
        raise ValueError(f"{ident}: brief.tts_model 不能为空字符串")
    if "tts_style" in b and b["tts_style"] is not None and not str(b["tts_style"]).strip():
        raise ValueError(f"{ident}: brief.tts_style 不能为空字符串")

    required_files = ["narration.json", "storyboard.md", "sources.md", "music.json"]
    if source_mode == "transcript":
        required_files.append("transcript.md")
    for name in required_files:
        if not (dir / name).is_file():
            raise ValueError(f"{ident}: 缺 {name}")
    if b.get("status") == "draft" and draft_ok:
        print(f"{ident}: 待交稿，不制作")
        return None
    if b.get("status") != "ready":
        raise ValueError(f"{ident}: 先完成资料并标 brief 的 status 为 ready")
    doc_files = ["storyboard.md", "sources.md"]
    if source_mode == "transcript":
        doc_files.append("transcript.md")
    elif source_mode == "curated" and (dir / "transcript.md").is_file():
        doc_files.append("transcript.md")
    for name in doc_files:
        doc = (dir / name).read_text(encoding="utf-8")
        body_lines = [x.strip() for x in doc.splitlines()[1:] if x.strip() and not x.lstrip().startswith("#")]
        if not body_lines or (len(body_lines) == 1 and body_lines[0] == TEMPLATE_PLACEHOLDERS.get(name)):
            raise ValueError(f"{ident}: {name} 没有实际正文（仍是空白或初始占位模板）")
    check_score(read(dir / "music.json"))
    nar_rows = read(dir / "narration.json")
    external_subs = (str(b.get("subtitle_mode") or "").strip().lower() == "external") or (
        isinstance(nar_rows, list) and len(nar_rows) > 0 and all(not str(r.get("sub") or "").strip() for r in nar_rows if isinstance(r, dict))
    )
    if external_subs:
        script("prepare_narration.py", dir / "narration.json", "--allow-empty-sub", "--tts-engine", engine)
    else:
        script("prepare_narration.py", dir / "narration.json", "--tts-engine", engine)
    if b.get("act_scene_counts") is not None and sum(b["act_scene_counts"]) != len(nar_rows):
        raise ValueError(
            f"{ident}: brief.act_scene_counts 总和 ({sum(b['act_scene_counts'])}) 与 narration.json 条数 ({len(nar_rows)}) 不一致"
        )
    if b.get("acts") is not None and b.get("scenes_per_act") is not None and b.get("act_scene_counts") is None:
        expected_total = int(b["acts"]) * int(b["scenes_per_act"])
        if len(nar_rows) != expected_total:
            raise ValueError(
                f"{ident}: acts × scenes_per_act ({b['acts']}×{b['scenes_per_act']}={expected_total}) 与 narration.json 条数 ({len(nar_rows)}) 不一致"
            )
    sb_text = (dir / "storyboard.md").read_text(encoding="utf-8")
    sb_cues = STORYBOARD_CUE_RE.findall(sb_text)
    nar_cues = [c["id"] for c in nar_rows]
    if sb_cues and len(sb_cues) == len(nar_cues) and sb_cues != nar_cues:
        mismatch = next((i + 1, a, s) for i, (a, s) in enumerate(zip(nar_cues, sb_cues)) if a != s)
        raise ValueError(f"{ident}: storyboard.md 第 {mismatch[0]} 镜 ID ({mismatch[2]!r}) 与 narration.json ({mismatch[1]!r}) 不一致")
    elif sb_cues and len(sb_cues) >= max(1, int(len(nar_cues) * 0.9)) and len(sb_cues) != len(nar_cues):
        raise ValueError(f"{ident}: storyboard.md 编号分镜条数 ({len(sb_cues)}) 与 narration.json ({len(nar_cues)}) 不一致")
    vm_path = dir / "voice-manifest.json"
    if vm_path.is_file():
        vm = read(vm_path)
        if vm.get("fps") != 60:
            raise ValueError(f"{ident}: intake/voice-manifest.json fps 必须为 60")
        vm_ids = [c["id"] for c in vm.get("cues", [])]
        if vm_ids != nar_cues:
            raise ValueError(f"{ident}: intake/voice-manifest.json 意群与 narration.json 不一致")
        for key in ("full_wav",):
            val = vm.get(key)
            if isinstance(val, str) and val.startswith("/"):
                raise ValueError(f"{ident}: intake/voice-manifest.json 不得包含本机绝对路径：{val}")
        for cue in vm.get("cues", []):
            wav = cue.get("wav")
            if isinstance(wav, str) and wav.startswith("/"):
                raise ValueError(f"{ident}: intake/voice-manifest.json cue {cue.get('id')} 不得包含本机绝对路径：{wav}")
    nar_errs, nar_warns = check_guardrails.check_narration_completeness(dir)
    for w in nar_warns:
        print(f"[WARN] {w}", file=sys.stderr)
    if nar_errs:
        raise ValueError("; ".join(nar_errs))
    print(f"{ident}: 源稿准备完成")
    return b


def bootstrap(brief, target):
    script(
        "init_lecture.py",
        target,
        "--renderer",
        "remotion",
        "--lecture",
        brief["lecture"],
        "--title",
        brief["title"],
        "--format",
        brief["format"],
    )


def _resolve_repo_root(explicit_root: Path | None = None) -> Path:
    if explicit_root is not None:
        return Path(explicit_root).resolve()
    cwd = Path.cwd().resolve()
    if (cwd / "intake").is_dir() and (cwd / "pipeline").is_dir():
        return cwd
    return ROOT


def main(argv: list[str] | None = None):
    p = argparse.ArgumentParser(description=__doc__)
    rs = p.add_subparsers(dest="action", required=True)
    for act in ("new", "check", "bootstrap", "voice-queue", "sync-manifest", "check-all"):
        c = rs.add_parser(act)
        c.add_argument("--root", type=Path, default=None, help="可选：覆盖仓库/worktree 根目录（默认优先当前工作目录的 worktree）")
        if act != "check-all":
            c.add_argument("id")
        if act == "new":
            c.add_argument("--title", required=True)
            c.add_argument("--format", choices=FORMATS, required=True)
            c.add_argument("--tts-engine", choices=TTS_ENGINES, default="gemini")
            c.add_argument("--voice", help="如 gemini:Orus（默认）或 drama3 时的 科普声音")
            c.add_argument("--no-music", action="store_true", help="暂不使用本地配乐（写入 mode=none）")
            c.add_argument(
                "--source-mode",
                choices=SOURCE_MODES,
                default="transcript",
                help="默认 transcript（课堂实录）；无录像课程可选 curated（一手教材/论文精编，sources.md+storyboard.md 必填）",
            )
            c.add_argument("--course", default=None, help="可选：覆盖课程代号（默认从 slug 自动推断，如 l09->cs336, mit1806-l01->mit1806）")
            c.add_argument("--course-title", default=None, help="可选：课程全称（如 'MIT 18.06 Linear Algebra'）")
            c.add_argument("--subject", default=None, help="可选：学科领域（如 mathematics / physics / biology / economics / chemistry / engineering / humanities / cs）")
            c.add_argument("--persona", default=None, help="可选：自定义讲者人设（写入 brief.speaker_persona）")
            c.add_argument("--acts", type=int, default=None, help="可选：分幕数量（默认 7，支持任意正整数如 4）")
            c.add_argument("--scenes-per-act", type=int, default=None, help="可选：每幕镜数（默认 12，支持任意正整数如 6 或 8）")
            c.add_argument("--lecture", type=int, default=None, help="可选：覆盖讲次序号（默认从 slug 尾号解析，无尾号时默认 1）")
            c.add_argument("--duration-minutes", type=float, nargs=2, metavar=("MIN", "MAX"), default=None, help="可选：自定义目标成片时长区间 [min, max] 分钟")
            c.add_argument("--subtitle-mode", choices=("embedded", "external"), default=None, help="可选：字幕模式（external 为视频/字幕解耦后置外挂模式，无需预写 sub）")
            c.add_argument("--audio-language", choices=AUDIO_LANGUAGES, default=None, help="可选：旁白口播语言（en 或 zh；zh 搭配 gemini 自动默认 voice_0w0cahydn4s5 + 3.8 speechMetadata.style）")
            c.add_argument("--tts-model", default=None, help="可选：写入 brief.tts_model（如 gemini-3.8-flash-tts）")
            c.add_argument("--tts-style", default=None, help="可选：写入 brief.tts_style（Gemini 3.8 speechMetadata.style）")
            c.add_argument("--tts-backend", choices=TTS_BACKENDS, default=None, help="可选：写入 brief.tts_backend（aistudio 或 vertex）")
        if act == "voice-queue":
            c.add_argument("--out", required=True, type=Path)
        if act == "sync-manifest":
            c.add_argument("--src", type=Path, help="源 voice-manifest.json 路径（默认 local/voice/<id>/voice-manifest.json）")
    a = p.parse_args(argv)
    repo_root = _resolve_repo_root(a.root)
    try:
        if a.action == "check-all":
            check(read(EXAMPLE / "brief.json")["id"], EXAMPLE)
            for d in sorted((repo_root / "intake").iterdir()):
                if d.is_dir():
                    check(d.name, d, draft_ok=True)
            return
        parse_slug(a.id)
        intake = repo_root / "intake" / a.id
        if a.action == "new":
            new(
                a.id,
                intake,
                a.title,
                a.format,
                tts_engine=a.tts_engine,
                voice=a.voice,
                no_music=a.no_music,
                source_mode=a.source_mode,
                course=a.course,
                course_title=a.course_title,
                subject=a.subject,
                persona=a.persona,
                acts=a.acts,
                scenes_per_act=a.scenes_per_act,
                lecture=a.lecture,
                duration_minutes=a.duration_minutes,
                subtitle_mode=a.subtitle_mode,
                audio_language=a.audio_language,
                tts_model=a.tts_model,
                tts_style=a.tts_style,
                tts_backend=a.tts_backend,
            )
            return
        if a.action == "sync-manifest":
            src = a.src
            if src is None:
                cand_local = repo_root / "local" / "voice" / a.id / "voice-manifest.json"
                src = cand_local if cand_local.is_file() else (ROOT / "local" / "voice" / a.id / "voice-manifest.json")
            sync_manifest(a.id, intake, src_manifest=src)
            return
        brief = check(a.id, intake)
        if a.action == "bootstrap":
            target = repo_root / "lectures" / a.id
            bootstrap(brief, target)
            bounds = resolve_duration_bounds(brief)
            print(f"项目已生成。把示范换成本讲实际内容；{brief['format']} 成片目标 {bounds} 分钟。")
        elif a.action == "voice-queue":
            script("prepare_narration.py", intake / "narration.json", "--out", a.out)
            if brief.get("tts_engine", "drama3") == "drama3":
                script("drama3_takes.py", "check", a.out)
            else:
                print(f"{a.id}: 已生成 Gemini TTS 送读队列 {a.out}（使用 pipeline/gemini_tts.py 执行合成）")
    except (ValueError, KeyError, TypeError, OSError, subprocess.CalledProcessError) as e:
        p.exit(1, f"{e}\n")


if __name__ == "__main__":
    main()

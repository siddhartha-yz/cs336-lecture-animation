#!/usr/bin/env python3
"""Prepare a lecture intake and a native Remotion project; no GPU work is started."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import sys

from score import read, validate as check_score, MODEL
import check_guardrails

ROOT = Path(__file__).resolve().parents[1]
KIT = ROOT / "production/cs336-lecture-animation"
EXAMPLE = ROOT / "pipeline/example-intake"
IDENT = re.compile(r"l(0[1-9]|[1-9]\d*)(?:-(upper|lower))?\Z")
FORMATS = {"master": (40, 48), "engineering": (16, 20), "derivation": (22, 26)}
TTS_ENGINES = ("gemini", "drama3")
GEMINI_VOICE = re.compile(r"gemini:[A-Z][a-zA-Z0-9_-]{1,30}\Z")
DEFAULT_GEMINI_VOICE = "gemini:Orus"
STORYBOARD_CUE_RE = re.compile(r"^\s*\d+\.\s+\*\*`([a-zA-Z0-9_-]+)`\*\*", re.M)
TEMPLATE_PLACEHOLDERS = {
    "transcript.md": "粘贴一手课堂录像字幕或真实讲演实录（附原视频链接与时间戳），精编旁白须忠实于此。",
    "storyboard.md": "按意群号写真实物件、动作、停顿、切点与来源。",
    "sources.md": "记原视频实录、讲义、论文、数据和素材许可。",
}


def lecture_number(ident):
    m = IDENT.fullmatch(ident)
    if not m:
        raise ValueError("讲次号使用 l16、l15-upper 或 l15-lower")
    return int(m[1])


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


def new(ident, dir, title, format, tts_engine="gemini", voice=None, no_music=False, source_mode="transcript"):
    k = lecture_number(ident)
    if not title.strip():
        raise ValueError("片名不能为空")
    if tts_engine not in TTS_ENGINES:
        raise ValueError(f"不支持的 TTS 引擎：{tts_engine}")
    resolved_voice = voice or (DEFAULT_GEMINI_VOICE if tts_engine == "gemini" else "科普声音")
    if not valid_voice(tts_engine, resolved_voice):
        raise ValueError(f"{ident}: voice「{resolved_voice}」与引擎 {tts_engine} 不匹配")
    dir.mkdir(exist_ok=False)
    brief = {
        "id": ident,
        "lecture": k,
        "title": title,
        "format": format,
        "fps": 60,
        "tts_engine": tts_engine,
        "voice": resolved_voice,
        "audio_language": "en" if tts_engine == "gemini" else "zh",
        "subtitle_language": "zh",
        "on_screen_terms": "bilingual" if tts_engine == "gemini" else "zh",
        "source_mode": source_mode,
        "status": "draft",
    }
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


def check(ident, dir, draft_ok=False):
    k = lecture_number(ident)
    b = read(dir / "brief.json")
    engine = b.get("tts_engine", "drama3")
    source_mode = b.get("source_mode", "transcript" if engine == "gemini" else "legacy")
    if (
        b.get("id") != ident
        or b.get("lecture") != k
        or not str(b.get("title", "")).strip()
        or b.get("format") not in FORMATS
        or b.get("fps") != 60
        or engine not in TTS_ENGINES
        or source_mode not in ("transcript", "legacy")
        or not valid_voice(engine, b.get("voice"))
    ):
        raise ValueError(f"{ident}: 检查 brief 的讲次、片名、类型、60fps、tts_engine、source_mode 与音色")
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
    for name in doc_files:
        doc = (dir / name).read_text(encoding="utf-8")
        body_lines = [x.strip() for x in doc.splitlines()[1:] if x.strip() and not x.lstrip().startswith("#")]
        if not body_lines or (len(body_lines) == 1 and body_lines[0] == TEMPLATE_PLACEHOLDERS.get(name)):
            raise ValueError(f"{ident}: {name} 没有实际正文（仍是空白或初始占位模板）")
    check_score(read(dir / "music.json"))
    script("prepare_narration.py", dir / "narration.json")
    sb_text = (dir / "storyboard.md").read_text(encoding="utf-8")
    sb_cues = STORYBOARD_CUE_RE.findall(sb_text)
    nar_cues = [c["id"] for c in read(dir / "narration.json")]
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
    nar_errs, _ = check_guardrails.check_narration_completeness(dir)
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


def main():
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
                choices=("transcript", "legacy"),
                default="transcript",
                help="默认 transcript（要求提供真实课堂原录 transcript.md）",
            )
        if act == "voice-queue":
            c.add_argument("--out", required=True, type=Path)
        if act == "sync-manifest":
            c.add_argument("--src", type=Path, help="源 voice-manifest.json 路径（默认 local/voice/<id>/voice-manifest.json）")
    a = p.parse_args()
    repo_root = _resolve_repo_root(a.root)
    try:
        if a.action == "check-all":
            check(read(EXAMPLE / "brief.json")["id"], EXAMPLE)
            for d in sorted((repo_root / "intake").iterdir()):
                if d.is_dir():
                    check(d.name, d, draft_ok=True)
            return
        lecture_number(a.id)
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
            print(f"项目已生成。把示范换成本讲实际内容；{brief['format']} 成片目标 {FORMATS[brief['format']]} 分钟。")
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

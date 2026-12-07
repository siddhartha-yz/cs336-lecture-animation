#!/usr/bin/env python3
"""Generate narration audio and a 60fps frame manifest via Gemini native TTS REST API (stdlib only)."""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor, as_completed
import hashlib
import inspect
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
import wave

DEFAULT_MODEL = "gemini-2.5-flash-preview-tts"
MODEL_V38 = "gemini-3.8-flash-tts"
DEFAULT_VOICE = "Orus"
DEFAULT_ZH_V38_VOICE = "voice_0w0cahydn4s5"
DEFAULT_FPS = 60
DEFAULT_SAMPLE_RATE = 24000
DEFAULT_BACKEND = "aistudio"
DEFAULT_VERTEX_LOCATION = "global"
DEFAULT_TARGET_VOICE_LUFS = -17.0
API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"
ZH_CPM_BOUNDS = (240.0, 390.0)
ZH_CPM_TARGET = 320.0
CUSTOM_VOICE_RE = re.compile(r"^voice_[a-z0-9]{6,}$", re.I)
ZH_HYPHEN_RE = re.compile(r"[A-Za-z0-9\u4e00-\u9fff]+-[A-Za-z0-9\u4e00-\u9fff]+")

BASE_STYLE_ZH = (
    "请用低沉、厚重、干练沉稳的高校教授讲课口吻朗读。语速保持自然流畅的正常人类讲课节奏（约每分钟两百五到两百七十字），"
    "干脆利落、绝不拖腔或放慢念字，句间停顿简洁紧凑，只在核心提问后略微留白。"
    "吐字清晰扎实，绝不轻浮、不浮夸，也避免机械播音腔。中英文技术术语平顺融合，UTF-8 统一读作 U-T-F-八。"
)
BASE_STYLE_ZH_V38 = (
    "Speak at a brisk, natural, fluent Mandarin speaking rate like a real Chinese university CS professor "
    "talking live in a lecture (~300 Chinese characters per minute, brisk and fluid). "
    "Keep sentences flowing continuously with crisp articulation and only brief, minimal breath pauses at periods. "
    "Do NOT slow down, do NOT draw out syllables, no dramatic pauses, no broadcast-announcer tone, no filler particles."
)
BASE_STYLE_EN = (
    "Speak as a calm, grounded Stanford computer science professor lecturing at the whiteboard "
    "in the clear, curious style of Andrej Karpathy and 3Blue1Brown. "
    "Maintain a natural, crisp lecture pace (~155-165 words per minute), warm authority, "
    "clean diction on technical terms and numbers, brief natural pauses at core questions, "
    "and zero radio-announcer hype."
)
BASE_STYLE_EN_V38 = (
    "Speak as a calm, unhurried, articulate computer science educator explaining ideas clearly, "
    "in the grounded, thoughtful lecture style of 3Blue1Brown and Andrej Karpathy. "
    "Keep a measured, natural conversational lecture pace (~155 words per minute), pausing cleanly between sentences, "
    "with warm authority, crisp diction, and no radio-announcer hype."
)
BASE_STYLE = BASE_STYLE_ZH

EMOTION_DIRECTIONS_ZH = {
    "E1": "语速稳健，自然抛出核心问题，问句末尾略微留白。",
    "E2": "沉稳利落地点出反直觉现象，克制笃定，不浮夸、不拖沓。",
    "E3": "清晰干练地讲清因果与数值，节奏流畅紧凑，关键词自然加重。",
    "E4": "转折干脆有力，重音落在关键机制上，不放慢拖音。",
    "E5": "沉静收束，尾音干净落地。",
}
EMOTION_DIRECTIONS_EN = {
    "E1": "Pose the core question steadily and leave a brief thoughtful beat at the end.",
    "E2": "Point out the counter-intuitive observation crisply with understated clarity.",
    "E3": "Walk through the mechanism and numbers clearly at a steady, engaging pace.",
    "E4": "Land the key pivot and contrast cleanly without rushing or theatrical emphasis.",
    "E5": "Bring the thought to a calm, grounded close.",
}
EMOTION_DIRECTIONS = EMOTION_DIRECTIONS_ZH

SUBJECT_ALIASES = {
    "math": "mathematics",
    "mathematics": "mathematics",
    "linear_algebra": "mathematics",
    "calculus": "mathematics",
    "probability": "mathematics",
    "statistics": "mathematics",
    "数学": "mathematics",
    "phys": "physics",
    "physics": "physics",
    "astrophysics": "physics",
    "quantum": "physics",
    "物理": "physics",
    "bio": "biology",
    "biology": "biology",
    "neuroscience": "biology",
    "medicine": "biology",
    "生物": "biology",
    "econ": "economics",
    "economics": "economics",
    "finance": "economics",
    "game_theory": "economics",
    "经济": "economics",
    "chem": "chemistry",
    "chemistry": "chemistry",
    "materials": "chemistry",
    "化学": "chemistry",
    "eng": "engineering",
    "engineering": "engineering",
    "ee": "engineering",
    "ece": "engineering",
    "me": "engineering",
    "工程": "engineering",
    "hum": "humanities",
    "humanities": "humanities",
    "history": "humanities",
    "philosophy": "humanities",
    "literature": "humanities",
    "人文": "humanities",
    "历史": "humanities",
    "哲学": "humanities",
    "cs": "computer_science",
    "computer_science": "computer_science",
    "ai": "computer_science",
    "ml": "computer_science",
    "计算机": "computer_science",
    "academic": "academic",
}

SUBJECT_ROLES_EN = {
    "mathematics": "a calm, geometric mathematician deriving proofs and visual intuition at the chalkboard",
    "physics": "a grounded, curious physicist deriving first-principles intuition and dimensional checks at the blackboard",
    "biology": "a thoughtful, precise life-sciences scholar tracing molecular and systems mechanisms step by step at the whiteboard",
    "economics": "a lucid, analytical economist walking through incentives, equilibria, and empirical tradeoffs at the whiteboard",
    "chemistry": "a clear, methodical chemist connecting molecular structure, energetics, and reaction mechanisms at the board",
    "engineering": "a pragmatic, rigorous engineering educator deriving quantitative system tradeoffs at the whiteboard",
    "humanities": "a reflective, articulate humanities scholar examining primary sources, historical context, and conceptual nuance",
    "computer_science": "a calm, grounded computer science educator deriving algorithms and systems principles at the whiteboard",
    "academic": "a calm, curious university scholar deriving core principles step by step at the whiteboard",
}

SUBJECT_ROLES_ZH = {
    "mathematics": "沉稳、注重几何直觉与推导逻辑的数学学者",
    "physics": "沉稳好奇、擅长从第一性原理与量纲直觉抽丝剥茧推导的物理学者",
    "biology": "清晰严谨、层层剖析分子与系统机制的生命科学学者",
    "economics": "条理分明、冷静拆解激励机制与均衡权衡的经济学学者",
    "chemistry": "干练清晰、串联分子结构与能量机制的化学学者",
    "engineering": "扎实硬核、在白板前推演定量工程权衡的工科学者",
    "humanities": "沉静思辨、紧扣一手史料与思想脉络娓娓道来的人文学者",
    "computer_science": "沉稳干练、在白板前拆解算法与系统原理的计算机学者",
    "academic": "沉稳好奇、在白板前抽丝剥茧推导核心原理的高校学者",
}


def normalize_subject(raw_subject: str | None, *, course: str = "") -> str:
    key = re.sub(r"[\s-]+", "_", str(raw_subject or "").strip().lower())
    if key in SUBJECT_ALIASES:
        return SUBJECT_ALIASES[key]
    c = (course or "").strip().lower()
    for prefix, subj in (
        (("math", "mit18", "stat"), "mathematics"),
        (("phys", "astro", "quantum", "mech"), "physics"),
        (("bio", "neuro", "med"), "biology"),
        (("econ", "fin"), "economics"),
        (("chem", "mat"), "chemistry"),
        (("ee", "ece", "eng", "aero"), "engineering"),
        (("hist", "phil", "hum", "lit"), "humanities"),
        (("cs", "mit6", "cmu15"), "computer_science"),
    ):
        if c.startswith(prefix):
            return subj
    return "academic"


def _infer_course_from_brief(brief: dict | None) -> str:
    if not brief:
        return "cs336"
    explicit = str(brief.get("course") or "").strip().lower()
    if explicit:
        return explicit
    ident = str(brief.get("id") or "").strip().lower()
    if not ident:
        return "cs336"
    if re.fullmatch(r"l(0[1-9]|[1-9]\d*)(?:-(?:upper|lower))?", ident):
        return "cs336"
    return ident.split("-", 1)[0]


def resolve_base_style(
    brief: dict | None = None,
    *,
    lang: str = "en",
    model: str | None = None,
    explicit_style: str | None = None,
) -> str:
    """Resolve narration director style: explicit --style > brief.tts_style > brief.speaker_persona > subject-adaptive scholar."""
    if explicit_style and str(explicit_style).strip():
        return str(explicit_style).strip()
    v38 = is_v38_tts_model(model)
    if brief and str(brief.get("tts_style") or "").strip():
        return str(brief["tts_style"]).strip()
    if not brief:
        if lang == "en":
            return BASE_STYLE_EN_V38 if v38 else BASE_STYLE_EN
        return BASE_STYLE_ZH_V38 if v38 else BASE_STYLE_ZH

    persona = str(brief.get("speaker_persona") or "").strip()
    if persona:
        if lang == "en":
            if re.match(r"^(?:speak|read|deliver)\b", persona, re.I) and len(persona) >= 48:
                base = persona.rstrip(". ")
                if "hype" not in base.lower():
                    base += ", with clean diction and zero radio-announcer or marketing hype."
                else:
                    base += "."
                return base
            role = persona.rstrip(".")
            if v38:
                return (
                    f"Speak as {role}, explaining ideas clearly in the grounded, thoughtful lecture style of 3Blue1Brown. "
                    "Keep a measured, natural conversational lecture pace (~155 words per minute), pausing cleanly between sentences, "
                    "with warm authority, crisp diction, and no radio-announcer or marketing hype."
                )
            return (
                f"Speak as {role} in the clear, curious whiteboard style of 3Blue1Brown. "
                "Maintain a natural, crisp lecture pace (~155-165 words per minute), warm authority, "
                "clean diction on technical terms and numbers, brief natural pauses at core questions, "
                "and zero radio-announcer or marketing hype."
            )
        if v38:
            if re.match(r"^(?:speak|read|deliver)\b", persona, re.I) and len(persona) >= 48:
                return persona
            return (
                f"Speak at a brisk, natural, fluent Mandarin speaking rate as {persona.rstrip('.')} "
                "talking live in a lecture (~300 Chinese characters per minute, brisk and fluid). "
                "Keep sentences flowing continuously with crisp articulation and only brief, minimal breath pauses at periods. "
                "Do NOT slow down, do NOT draw out syllables, no dramatic pauses, no broadcast-announcer tone, no filler particles."
            )
        return (
            f"请以{persona}的口吻朗读。语速保持自然流畅的讲课节奏（约每分钟两百五到两百七十字），"
            "吐字清晰扎实，句间停顿干净利落，只在核心提问后略微留白，严禁浮夸营销腔与机械播音腔。"
        )

    course = _infer_course_from_brief(brief)
    if course == "cs336" and not brief.get("subject"):
        if lang == "en":
            return BASE_STYLE_EN_V38 if v38 else BASE_STYLE_EN
        return BASE_STYLE_ZH_V38 if v38 else BASE_STYLE_ZH

    subj = normalize_subject(brief.get("subject"), course=course)
    if course == "cs336" and subj == "computer_science":
        if lang == "en":
            return BASE_STYLE_EN_V38 if v38 else BASE_STYLE_EN
        return BASE_STYLE_ZH_V38 if v38 else BASE_STYLE_ZH

    if lang == "en":
        role_en = SUBJECT_ROLES_EN[subj]
        if v38:
            return (
                f"Speak as {role_en}, in the grounded, thoughtful visual-intuition style of 3Blue1Brown. "
                "Keep a measured, natural conversational lecture pace (~155 words per minute), pausing cleanly between sentences, "
                "with warm authority, crisp diction on technical terms and numbers, and zero radio-announcer or marketing hype."
            )
        return (
            f"Speak as {role_en} in the clear, curious style of 3Blue1Brown. "
            "Maintain a natural, crisp lecture pace (~155-165 words per minute), warm authority, "
            "clean diction on technical terms and numbers, brief natural pauses at core questions, "
            "and zero radio-announcer or marketing hype."
        )

    if v38:
        if subj == "computer_science":
            return BASE_STYLE_ZH_V38
        role_en = SUBJECT_ROLES_EN[subj]
        return (
            f"Speak at a brisk, natural, fluent Mandarin speaking rate like {role_en} talking live in a lecture "
            "(~300 Chinese characters per minute, brisk and fluid). "
            "Keep sentences flowing continuously with crisp articulation and only brief, minimal breath pauses at periods. "
            "Do NOT slow down, do NOT draw out syllables, no dramatic pauses, no broadcast-announcer tone, no filler particles."
        )

    role_zh = SUBJECT_ROLES_ZH[subj]
    return (
        f"请用{role_zh}的讲课口吻朗读。语速保持自然流畅的人类课堂节奏（约每分钟两百五到两百七十字），"
        "干脆利落、不拖腔，句间停顿简洁紧凑，只在核心提问后略微留白，吐字清晰扎实，严禁浮夸营销腔与机械播音腔。"
    )


def detect_text_lang(text: str) -> str:
    zh = len(re.findall(r"[\u4e00-\u9fff]", text))
    en = len(re.findall(r"[A-Za-z]+", text))
    return "en" if en > zh * 2 else "zh"


def is_custom_voice_id(voice: str | None) -> bool:
    clean = strip_voice_prefix(str(voice or "").strip())
    return bool(CUSTOM_VOICE_RE.fullmatch(clean))


def count_zh_speech_units(text: str) -> int:
    """Count Mandarin speaking-rate character equivalents (Han chars + 2 units per Latin/numeric technical token)."""
    raw = str(text or "")
    han = len(re.findall(r"[\u4e00-\u9fff]", raw))
    en_toks = len(re.findall(r"[A-Za-z0-9]+", raw))
    return han + 2 * en_toks


def measure_zh_cpm(text: str, duration_s: float) -> float:
    units = count_zh_speech_units(text)
    if units <= 0:
        return 0.0
    return units / max(0.01, float(duration_s) / 60.0)


def find_zh_tts_hyphens(text: str) -> list[str]:
    """Flag ASCII hyphens inside Mandarin TTS text (e.g. UTF-8, k-means, mini-batch, L2-norm) so TTS never reads '杠'."""
    raw = str(text or "")
    if not re.search(r"[\u4e00-\u9fff]", raw):
        return []
    seen: set[str] = set()
    hits: list[str] = []
    for m in ZH_HYPHEN_RE.finditer(raw):
        tok = m.group(0)
        if tok not in seen:
            seen.add(tok)
            hits.append(tok)
    return hits


def load_dotenv(env_path):
    if not env_path.is_file():
        return
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        if line.startswith("export "):
            line = line[len("export ") :].strip()
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip()
        if val and val[0] in ('"', "'") and len(val) >= 2 and val[-1] == val[0]:
            val = val[1:-1]
        else:
            val = re.split(r"\s+#", val, maxsplit=1)[0].strip()
        if key and val and key not in os.environ:
            os.environ[key] = val


def _discover_main_repo_root(start: Path) -> Path:
    cur = start.resolve()
    git_marker = cur / ".git"
    if git_marker.is_file():
        txt = git_marker.read_text(encoding="utf-8", errors="ignore").strip()
        if txt.lower().startswith("gitdir:"):
            gdir = Path(txt.split(":", 1)[1].strip())
            if not gdir.is_absolute():
                gdir = (cur / gdir).resolve()
            if gdir.parent.name == "worktrees" and gdir.parent.parent.name == ".git":
                return gdir.parent.parent.parent.resolve()
    parts = cur.parts
    if "local" in parts and "worktrees" in parts:
        idx = parts.index("local")
        if idx > 0:
            return Path(*parts[:idx]).resolve()
    return cur


def load_repo_dotenv(extra_root: Path | None = None) -> None:
    """Load .env from explicit root, current package root, and main repo root (supports git worktrees)."""
    roots: list[Path] = []
    for cand in (extra_root, Path(__file__).resolve().parents[1], _discover_main_repo_root(Path(__file__).resolve().parents[1])):
        if cand is None:
            continue
        r = Path(cand).resolve()
        if r not in roots:
            roots.append(r)
    for r in roots:
        load_dotenv(r / ".env")


def resolve_vertex_project(explicit_project=None, gcloud_bin="gcloud"):
    for cand in (
        explicit_project,
        os.environ.get("VERTEX_PROJECT"),
        os.environ.get("GCP_PROJECT"),
        os.environ.get("GOOGLE_CLOUD_PROJECT"),
        os.environ.get("CLOUDSDK_CORE_PROJECT"),
    ):
        if cand and cand.strip():
            return cand.strip()
    try:
        out = subprocess.check_output([gcloud_bin, "config", "get-value", "project"], text=True, stderr=subprocess.DEVNULL).strip()
        if out and out != "(unset)":
            return out
    except Exception:
        pass
    raise ValueError("Vertex AI 后端需要 GCP 项目 ID：请传 --project <PROJECT_ID>、在 .env 设置 VERTEX_PROJECT 或运行 `gcloud config set project`")


def resolve_vertex_location(explicit_location=None):
    for cand in (
        explicit_location,
        os.environ.get("VERTEX_LOCATION"),
        os.environ.get("GOOGLE_CLOUD_LOCATION"),
    ):
        if cand and cand.strip():
            return cand.strip()
    return DEFAULT_VERTEX_LOCATION


def build_generate_content_url(model, backend=DEFAULT_BACKEND, project=None, location=DEFAULT_VERTEX_LOCATION):
    if backend == "aistudio":
        return f"{API_BASE}/{model}:generateContent"
    if backend == "vertex":
        if not project or not str(project).strip():
            raise ValueError("Vertex AI URL 缺少 project")
        loc = (location or DEFAULT_VERTEX_LOCATION).strip()
        host = "aiplatform.googleapis.com" if loc == "global" else f"{loc}-aiplatform.googleapis.com"
        return f"https://{host}/v1/projects/{str(project).strip()}/locations/{loc}/publishers/google/models/{model}:generateContent"
    raise ValueError(f"不支持的 backend：{backend!r}（可选：aistudio / vertex）")


class VertexTokenProvider:
    """Thread-safe OAuth access-token cache backed by `gcloud auth print-access-token`."""

    def __init__(self, gcloud_bin="gcloud", ttl_seconds=2400, fetch_fn=None):
        self.gcloud_bin = gcloud_bin
        self.ttl_seconds = max(60, int(ttl_seconds))
        self._fetch_fn = fetch_fn
        self._lock = threading.Lock()
        self._token = None
        self._fetched_at = 0.0

    def _fetch(self):
        if self._fetch_fn is not None:
            tok = str(self._fetch_fn()).strip()
        else:
            tok = subprocess.check_output(
                [self.gcloud_bin, "auth", "print-access-token"],
                text=True,
                stderr=subprocess.PIPE,
            ).strip()
        if not tok:
            raise RuntimeError("`gcloud auth print-access-token` 返回空 token，请确认已完成 `gcloud auth login`")
        return tok

    def get(self, force_refresh=False):
        with self._lock:
            now = time.monotonic()
            if not force_refresh and self._token and (now - self._fetched_at) < self.ttl_seconds:
                return self._token
            self._token = self._fetch()
            self._fetched_at = time.monotonic()
            return self._token


def build_auth_headers(backend=DEFAULT_BACKEND, api_key=None, token_provider=None, force_refresh=False):
    headers = {"Content-Type": "application/json"}
    if backend == "vertex":
        if token_provider is not None:
            headers["Authorization"] = f"Bearer {token_provider.get(force_refresh=force_refresh)}"
            return headers
        if api_key:
            headers["x-goog-api-key"] = api_key
            return headers
        raise ValueError("Vertex AI 后端缺少鉴权：请提供 gcloud OAuth 登录态或 VERTEX_API_KEY")
    if not api_key:
        raise ValueError("AI Studio 后端缺少 GEMINI_API_KEY")
    headers["x-goog-api-key"] = api_key
    return headers


def strip_voice_prefix(voice):
    if voice.startswith("gemini:"):
        return voice.split(":", 1)[1]
    return voice


def is_v38_tts_model(model: str | None) -> bool:
    return bool(model and "3.8" in str(model).lower())


def build_director_prompt(text, emotion="E3", base_style=None, model=None, brief=None):
    lang = detect_text_lang(text)
    resolved_style = resolve_base_style(brief, lang=lang, model=model, explicit_style=base_style)
    if lang == "en" and is_v38_tts_model(model):
        # Gemini 3.8 Flash TTS follows L02-L08 TASK_INSTRUCTIONS style via colon injection (never bracketed prefix).
        direction = resolved_style.strip().rstrip(":")
        return f"{direction}:\n\n{text}"
    if lang == "en":
        note = EMOTION_DIRECTIONS_EN.get(emotion, "")
        direction = f"{resolved_style} {note}".strip()
        return f"[Director instructions - do NOT read aloud] {direction}\n\nRead ONLY the lecture narration below:\n{text}"
    note = EMOTION_DIRECTIONS_ZH.get(emotion, "")
    direction = f"{resolved_style} {note}".strip()
    return f"【朗读导演指令（勿念出）】{direction}\n\n请只朗读下面这段正文：\n{text}"


def decode_audio_inline(inline_data: dict) -> tuple[bytes, int]:
    """Decode Gemini inlineData (raw L16 PCM or RIFF audio/wav from Gemini 3.8 Flash TTS) into (pcm_bytes, sample_rate)."""
    raw = base64.b64decode(inline_data["data"])
    mime = (inline_data.get("mimeType") or "").lower()
    if raw[:4] == b"RIFF" or "wav" in mime:
        with wave.open(io.BytesIO(raw), "rb") as wf:
            ch = wf.getnchannels()
            sw = wf.getsampwidth()
            sr = wf.getframerate()
            pcm = wf.readframes(wf.getnframes())
            if ch != 1 or sw != 2:
                raise ValueError(f"意外的 WAV 声道/位深：channels={ch}, sampwidth={sw}")
            return pcm, sr
    return raw, parse_pcm_rate(inline_data.get("mimeType", ""))


def measure_integrated_lufs(audio_path: Path, ffmpeg: str = "ffmpeg") -> float | None:
    """Measure integrated EBU R128 loudness (LUFS) without altering audio timing."""
    proc = subprocess.run(
        [ffmpeg, "-hide_banner", "-nostdin", "-i", str(audio_path), "-af", "ebur128=framelog=quiet", "-f", "null", "-"],
        capture_output=True,
        text=True,
    )
    matches = re.findall(r"\bI:\s*(-?\d+(?:\.\d+)?)\s*LUFS", proc.stderr or "")
    return float(matches[-1]) if matches else None


def normalize_audio_file(
    audio_path: Path,
    *,
    target_lufs: float | None = None,
    output_rate: int | None = None,
    channels: int | None = None,
    codec_args: list[str] | None = None,
    max_gain_db: float = 12.0,
    ffmpeg: str = "ffmpeg",
) -> float | None:
    """Apply transparent linear gain (+ soft limiter) and/or sample-rate conversion with zero timing shift."""
    audio_path = Path(audio_path)
    filters: list[str] = []
    measured = None
    if target_lufs is not None:
        measured = measure_integrated_lufs(audio_path, ffmpeg=ffmpeg)
        if measured is not None and -60.0 < measured < 0.0:
            delta = max(-max_gain_db, min(max_gain_db, float(target_lufs) - measured))
            if abs(delta) >= 0.15:
                filters.append(f"volume={delta:+.2f}dB,alimiter=limit=0.95:attack=5:release=50")
    if not filters and output_rate is None and channels is None:
        return measured
    tmp = audio_path.with_name(f".{audio_path.stem}.norm-tmp{audio_path.suffix}")
    cmd = [ffmpeg, "-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-i", str(audio_path)]
    if filters:
        cmd += ["-af", ",".join(filters)]
    if output_rate is not None:
        cmd += ["-ar", str(int(output_rate))]
    if channels is not None:
        cmd += ["-ac", str(int(channels))]
    if codec_args:
        cmd += list(codec_args)
    elif audio_path.suffix.lower() == ".wav":
        cmd += ["-c:a", "pcm_s16le"]
    elif audio_path.suffix.lower() == ".mp3":
        cmd += ["-c:a", "libmp3lame", "-b:a", "192k"]
    cmd.append(str(tmp))
    try:
        subprocess.run(cmd, check=True)
        tmp.replace(audio_path)
    finally:
        if tmp.exists():
            tmp.unlink()
    return measure_integrated_lufs(audio_path, ffmpeg=ffmpeg) if target_lufs is not None else measured


def uses_speech_metadata(
    model: str | None,
    *,
    backend: str = DEFAULT_BACKEND,
    voice_name: str | None = None,
    style_metadata: str | None = None,
    brief: dict | None = None,
    lang: str | None = None,
) -> bool:
    """Decide whether to route style via part.speechMetadata.style (verbatim transcript) instead of inline director prefix."""
    if style_metadata and str(style_metadata).strip():
        return True
    if not is_v38_tts_model(model):
        return False
    if brief and str(brief.get("tts_style") or "").strip():
        return True
    if backend == "aistudio" and (is_custom_voice_id(voice_name) or lang == "zh"):
        return True
    return False


def resolve_tts_settings(
    brief: dict | None = None,
    *,
    voice: str | None = None,
    model: str | None = None,
    backend: str | None = None,
    style: str | None = None,
    style_metadata: str | None = None,
    default_model: str = DEFAULT_MODEL,
    default_backend: str = DEFAULT_BACKEND,
    sample_text: str = "",
) -> dict:
    """Resolve voice, model, backend, audio_language, and optional speechMetadata.style from CLI flags + brief.json."""
    b = brief if isinstance(brief, dict) else {}
    raw_lang = str(b.get("audio_language") or "").strip().lower()
    if raw_lang.startswith(("zh", "cmn")):
        audio_lang = "zh"
    elif raw_lang.startswith("en"):
        audio_lang = "en"
    elif sample_text:
        audio_lang = detect_text_lang(sample_text)
    else:
        audio_lang = "en"

    raw_voice = voice or b.get("voice") or (DEFAULT_ZH_V38_VOICE if audio_lang == "zh" and is_v38_tts_model(model or b.get("tts_model")) else DEFAULT_VOICE)
    voice_name = strip_voice_prefix(str(raw_voice).strip())

    resolved_model = (
        str(model).strip()
        if (model and str(model).strip())
        else (
            str(b.get("tts_model")).strip()
            if str(b.get("tts_model") or "").strip()
            else (MODEL_V38 if is_custom_voice_id(voice_name) else default_model)
        )
    )

    if backend and str(backend).strip():
        resolved_backend = str(backend).strip().lower()
    elif str(b.get("tts_backend") or "").strip():
        resolved_backend = str(b["tts_backend"]).strip().lower()
    elif is_custom_voice_id(voice_name):
        # Custom voice_* IDs are persisted under the AI Studio / Gemini API Key account.
        resolved_backend = "aistudio"
    else:
        resolved_backend = default_backend

    explicit_sm = str(style_metadata).strip() if (style_metadata and str(style_metadata).strip()) else None
    brief_sm = str(b.get("tts_style")).strip() if str(b.get("tts_style") or "").strip() else None
    use_sm = uses_speech_metadata(
        resolved_model,
        backend=resolved_backend,
        voice_name=voice_name,
        style_metadata=explicit_sm or brief_sm,
        brief=b,
        lang=audio_lang,
    )
    resolved_style_metadata = None
    if use_sm:
        resolved_style_metadata = (
            explicit_sm
            or brief_sm
            or resolve_base_style(b, lang=audio_lang, model=resolved_model, explicit_style=style)
        )

    return {
        "voice": voice_name,
        "model": resolved_model,
        "backend": resolved_backend,
        "audio_language": audio_lang,
        "style": style,
        "style_metadata": resolved_style_metadata,
        "use_speech_metadata": bool(resolved_style_metadata),
    }


def build_request_payload(prompt_text, voice_name, *, style_metadata=None):
    part = {"text": prompt_text}
    if style_metadata and str(style_metadata).strip():
        part["speechMetadata"] = {"style": str(style_metadata).strip()}
    return {
        "contents": [
            {
                "role": "user",
                "parts": [part],
            }
        ],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": voice_name,
                    }
                }
            },
        },
    }


def parse_pcm_rate(mime_type, default=DEFAULT_SAMPLE_RATE):
    if not mime_type:
        return default
    m = re.search(r"rate=(\d+)", mime_type)
    return int(m.group(1)) if m else default


def write_pcm_wav(pcm_bytes, out_path, sample_rate=DEFAULT_SAMPLE_RATE, channels=1, sampwidth=2):
    if not pcm_bytes or len(pcm_bytes) % (channels * sampwidth) != 0:
        raise ValueError(f"异常的 PCM 字节长度：{len(pcm_bytes)}")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp = out_path.with_suffix(".wav.tmp")
    with wave.open(str(tmp), "wb") as wf:
        wf.setnchannels(channels)
        wf.setsampwidth(sampwidth)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)
    tmp.replace(out_path)
    frames = len(pcm_bytes) // (channels * sampwidth)
    return frames / sample_rate


def wav_duration(path):
    with wave.open(str(path), "rb") as wf:
        return wf.getnframes() / wf.getframerate()


def parse_retry_delay(detail, default=22.0):
    m = re.search(r"retryDelay[\"']?\s*[:=]\s*[\"']?(\d+(?:\.\d+)?)s", detail)
    if m:
        return min(90.0, float(m.group(1)) + 1.5)
    m = re.search(r"retry in (\d+(?:\.\d+)?)s", detail, re.I)
    if m:
        return min(90.0, float(m.group(1)) + 1.5)
    return default


def call_gemini_tts(
    api_key,
    model,
    voice_name,
    prompt_text,
    timeout=120,
    retries=4,
    *,
    backend=DEFAULT_BACKEND,
    project=None,
    location=DEFAULT_VERTEX_LOCATION,
    token_provider=None,
    style_metadata=None,
):
    url = build_generate_content_url(model, backend=backend, project=project, location=location)
    payload = json.dumps(
        build_request_payload(prompt_text, voice_name, style_metadata=style_metadata)
    ).encode("utf-8")
    last_err = None
    force_refresh = False
    for attempt in range(1, retries + 1):
        headers = build_auth_headers(
            backend=backend,
            api_key=api_key,
            token_provider=token_provider,
            force_refresh=force_refresh,
        )
        force_refresh = False
        req = urllib.request.Request(url, data=payload, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            parts = data["candidates"][0]["content"]["parts"]
            inline = next(p["inlineData"] for p in parts if "inlineData" in p)
            return decode_audio_inline(inline)
        except (urllib.error.HTTPError, urllib.error.URLError, KeyError, IndexError, StopIteration, TimeoutError) as e:
            last_err = e
            detail = ""
            wait_s = 2.0 * attempt
            if isinstance(e, urllib.error.HTTPError):
                try:
                    detail = e.read().decode("utf-8", errors="replace")[:500]
                except Exception:
                    detail = ""
                if e.code == 401 and backend == "vertex" and token_provider is not None and attempt < retries:
                    force_refresh = True
                    wait_s = 1.0
                elif e.code in (400, 401, 402, 403, 404):
                    raise RuntimeError(f"Gemini TTS API 错误 ({e.code}): {detail}") from e
                elif e.code == 429:
                    low = detail.lower()
                    if "perday" in low or "per day" in low or "daily" in low or "limit: 0" in low:
                        raise RuntimeError(f"Gemini TTS 触发每日或零配额上限 (429): {detail}") from e
                    wait_s = parse_retry_delay(detail)
            if attempt < retries:
                print(f"[retry {attempt}/{retries}] 遇 {last_err}，等待 {wait_s:.1f}s...", flush=True)
                time.sleep(wait_s)
            else:
                raise RuntimeError(f"Gemini TTS 调用失败（已重试 {retries} 次）：{last_err} {detail}") from last_err


def cache_key(model, voice_name, prompt_text, style_metadata=None):
    parts = [str(model), str(voice_name), str(prompt_text)]
    if style_metadata and str(style_metadata).strip():
        parts.append(f"styleMetadata={str(style_metadata).strip()}")
    return hashlib.sha256("\n".join(parts).encode("utf-8")).hexdigest()[:16]


def load_cues(intake_dir, only=None):
    brief_path = intake_dir / "brief.json"
    brief = json.loads(brief_path.read_text(encoding="utf-8")) if brief_path.is_file() else {}
    narration = json.loads((intake_dir / "narration.json").read_text(encoding="utf-8"))
    if only:
        want = set(only)
        found = {c["id"] for c in narration}
        missing = sorted(want - found)
        if missing:
            raise ValueError(f"narration.json 中找不到以下意群 id：{missing}")
        narration = [c for c in narration if c["id"] in want]
    return brief, narration


def concat_preview(wav_paths, out_mp3, gap_seconds=0.35, ffmpeg="ffmpeg"):
    if not wav_paths:
        return
    with tempfile.TemporaryDirectory(prefix="gemini-tts-concat-") as td:
        td = Path(td)
        silence = td / "gap.wav"
        subprocess.run(
            [
                ffmpeg,
                "-hide_banner",
                "-loglevel",
                "error",
                "-y",
                "-f",
                "lavfi",
                "-i",
                "anullsrc=r=24000:cl=mono",
                "-t",
                f"{gap_seconds:.3f}",
                "-c:a",
                "pcm_s16le",
                str(silence),
            ],
            check=True,
        )
        lst = td / "list.ffconcat"
        lines = ["ffconcat version 1.0"]
        for i, p in enumerate(wav_paths):
            escaped = str(p.resolve()).replace("'", "'\\''")
            lines.append(f"file '{escaped}'")
            if i + 1 < len(wav_paths) and gap_seconds > 0:
                lines.append(f"file '{silence.resolve()}'")
        lst.write_text("\n".join(lines) + "\n", encoding="utf-8")
        out_mp3.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(
            [
                ffmpeg,
                "-hide_banner",
                "-loglevel",
                "error",
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(lst),
                "-c:a",
                "libmp3lame",
                "-b:a",
                "160k",
                str(out_mp3),
            ],
            check=True,
        )


def _call_tts_fn(call_fn, api_key, model, voice_name, prompt, style_metadata=None):
    if style_metadata:
        try:
            sig = inspect.signature(call_fn)
            if "style_metadata" in sig.parameters or any(
                p.kind == inspect.Parameter.VAR_KEYWORD for p in sig.parameters.values()
            ):
                return call_fn(api_key, model, voice_name, prompt, style_metadata=style_metadata)
        except (TypeError, ValueError):
            pass
    return call_fn(api_key, model, voice_name, prompt)


def synthesize_cues(
    cues,
    out_dir,
    model,
    voice_name,
    fps,
    style,
    api_key,
    call_fn=call_gemini_tts,
    all_cue_ids=None,
    manifest_name="voice-manifest.json",
    workers=4,
    target_lufs=None,
    output_rate=None,
    brief=None,
    style_metadata=None,
    backend=DEFAULT_BACKEND,
):
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = out_dir / manifest_name
    existing = {}
    existing_order = []
    if manifest_path.is_file():
        old = json.loads(manifest_path.read_text(encoding="utf-8"))
        for item in old.get("cues", []):
            cid = item["id"]
            existing[cid] = item
            existing_order.append(cid)

    for cue in cues:
        cid = cue["id"]
        if cid not in existing_order:
            existing_order.append(cid)

    sample_text = " ".join(str(c.get("tts") or "") for c in cues[:3])
    resolved_cfg = resolve_tts_settings(
        brief,
        voice=voice_name,
        model=model,
        backend=backend,
        style=style,
        style_metadata=style_metadata,
        default_model=model,
        default_backend=backend,
        sample_text=sample_text,
    )
    eff_style_metadata = resolved_cfg["style_metadata"]
    audio_lang = resolved_cfg["audio_language"]

    lock = threading.Lock()

    def ordered_items():
        if all_cue_ids:
            known = set(all_cue_ids)
            base = [existing[cid] for cid in all_cue_ids if cid in existing]
            extras = [existing[cid] for cid in existing_order if cid not in known and cid in existing]
            return base + extras
        seen = set()
        out_items = []
        for cid in existing_order + [c["id"] for c in cues]:
            if cid in existing and cid not in seen:
                seen.add(cid)
                out_items.append(existing[cid])
        return out_items

    def write_manifest(items):
        manifest = {
            "engine": "gemini-native-tts",
            "model": model,
            "voice": voice_name,
            "audio_language": audio_lang,
            "fps": fps,
            "total_seconds": round(sum(r["seconds"] for r in items), 4),
            "total_frames": sum(r["frames"] for r in items),
            "cues": items,
        }
        if eff_style_metadata:
            manifest["style_metadata"] = eff_style_metadata
        tmp = manifest_path.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        tmp.replace(manifest_path)
        return manifest

    def process_one(cue):
        cid = cue["id"]
        tts_text = cue["tts"]
        emotion = cue.get("emotion", "E3")
        cue_lang = "zh" if (audio_lang == "zh" or detect_text_lang(tts_text) == "zh") else "en"
        if cue_lang == "zh":
            hyphens = find_zh_tts_hyphens(tts_text)
            if hyphens:
                print(
                    f"[ZH-HYPHEN WARN] {cid}: 中文 tts 含 ASCII 连字符 {hyphens}（定制音色可能读作「杠」，建议改为空格或中文表达）",
                    file=sys.stderr,
                    flush=True,
                )
        if eff_style_metadata:
            # Gemini 3.8 Flash TTS with speechMetadata.style expects verbatim transcript (zero inline director text).
            prompt = tts_text
        else:
            prompt = build_director_prompt(tts_text, emotion=emotion, base_style=style, model=model, brief=brief)
        key_extra = ""
        if target_lufs is not None or output_rate is not None:
            key_extra = f"\nlufs={target_lufs}\nsr={output_rate}"
        digest = cache_key(model, voice_name, prompt + key_extra, style_metadata=eff_style_metadata)
        wav_path = out_dir / "cues" / f"{cid}.wav"
        with lock:
            prev = existing.get(cid)
        if prev and prev.get("cache_key") == digest and wav_path.is_file():
            seconds = wav_duration(wav_path)
            reused = True
        else:
            word_cnt = len(re.findall(r"[A-Za-z0-9'-]+", tts_text))
            zh_units = count_zh_speech_units(tts_text) if cue_lang == "zh" else 0
            check_en_wpm = is_v38_tts_model(model) and cue_lang == "en" and word_cnt >= 15
            check_zh_cpm = is_v38_tts_model(model) and cue_lang == "zh" and zh_units >= 25
            max_takes = 3 if (check_en_wpm or check_zh_cpm) else 1
            best_take = None
            for take in range(1, max_takes + 1):
                pcm, rate = _call_tts_fn(call_fn, api_key, model, voice_name, prompt, style_metadata=eff_style_metadata)
                dur_s = (len(pcm) / 2.0) / float(rate)
                if check_en_wpm:
                    wpm = word_cnt / max(0.01, dur_s / 60.0)
                    score = abs(wpm - 160.0)
                    if best_take is None or score < best_take[0]:
                        best_take = (score, pcm, rate, wpm)
                    if 122.0 <= wpm <= 205.0:
                        break
                    print(f"[wpm-retry {take}/{max_takes}] {cid}: {wpm:.1f} WPM ({dur_s:.2f}s) 偏离 122–205 WPM，重试...", flush=True)
                elif check_zh_cpm:
                    cpm = zh_units / max(0.01, dur_s / 60.0)
                    score = abs(cpm - ZH_CPM_TARGET)
                    if best_take is None or score < best_take[0]:
                        best_take = (score, pcm, rate, cpm)
                    if ZH_CPM_BOUNDS[0] <= cpm <= ZH_CPM_BOUNDS[1]:
                        break
                    print(
                        f"[cpm-retry {take}/{max_takes}] {cid}: {cpm:.1f} 字/分 ({dur_s:.2f}s) 偏离 "
                        f"{int(ZH_CPM_BOUNDS[0])}–{int(ZH_CPM_BOUNDS[1])} 字/分，重试...",
                        flush=True,
                    )
                else:
                    best_take = (0.0, pcm, rate, 0.0)
                    break
            _, pcm, rate, _ = best_take
            seconds = write_pcm_wav(pcm, wav_path, sample_rate=rate)
            if target_lufs is not None or (output_rate is not None and int(output_rate) != int(rate)):
                normalize_audio_file(
                    wav_path,
                    target_lufs=target_lufs,
                    output_rate=output_rate,
                    channels=1,
                    codec_args=["-c:a", "pcm_s16le"],
                )
                seconds = wav_duration(wav_path)
            reused = False
        frames = round(seconds * fps)
        rec = dict(prev) if isinstance(prev, dict) else {}
        rec.update({
            "id": cid,
            "sub": cue.get("sub", tts_text),
            "tts": tts_text,
            "emotion": emotion,
            "wav": str(wav_path.relative_to(out_dir).as_posix()),
            "seconds": round(seconds, 4),
            "frames": frames,
            "cache_key": digest,
            "reused": reused,
        })
        if cue_lang == "zh":
            rec["zh_cpm"] = round(measure_zh_cpm(tts_text, seconds), 1)
        with lock:
            existing[cid] = rec
            if cid not in existing_order:
                existing_order.append(cid)
            # Checkpoint manifest incrementally while preserving deterministic cue order.
            write_manifest(ordered_items())
            tag = "reuse" if reused else "synth"
            pace_s = f" | {rec['zh_cpm']} cpm" if "zh_cpm" in rec else ""
            print(f"[{tag}] {cid}: {seconds:.2f}s ({frames}f @ {fps}fps{pace_s})", flush=True)

    pool_size = max(1, min(int(workers or 1), len(cues) or 1))
    if pool_size == 1:
        for cue in cues:
            process_one(cue)
    else:
        with ThreadPoolExecutor(max_workers=pool_size) as pool:
            futs = [pool.submit(process_one, cue) for cue in cues]
            for fut in as_completed(futs):
                fut.result()

    return write_manifest(ordered_items())


def main():
    p = argparse.ArgumentParser(description=__doc__)
    src = p.add_mutually_exclusive_group(required=True)
    src.add_argument("--intake", type=Path, help="intake/<id> 目录")
    src.add_argument("--text", help="单段测试文本（快速试听音色）")
    p.add_argument("--out", required=True, type=Path, help="本地输出目录（如 local/voice/l01）")
    p.add_argument("--model", default=None, help=f"Gemini TTS 模型（缺省读取 brief.tts_model，定制音色默认 {MODEL_V38}，否则 {DEFAULT_MODEL}）")
    p.add_argument("--voice", default=None, help="Gemini 音色名或自定义 voice_* ID（如 Orus / voice_0w0cahydn4s5）")
    p.add_argument("--style", default=None, help="自然语言朗读导演指令（默认按中/英文本自动匹配）")
    p.add_argument("--style-metadata", default=None, help="Gemini 3.8 TTS 结构化 speechMetadata.style（优先于 --style，正文按字面直读不混入导演词）")
    p.add_argument("--only", nargs="+", help="仅合成指定意群 id（自动合并更新既有清单，不清空其他意群）")
    p.add_argument("--fps", type=int, default=DEFAULT_FPS)
    p.add_argument("--concat-preview", action="store_true", help="使用 ffmpeg 拼合为单个 preview.mp3 试听")
    p.add_argument("--single-shot", action="store_true", help="仅用于短样试听：把选中意群合并为单次请求输出至 single-shot-manifest.json")
    p.add_argument("--gap-seconds", type=float, default=0.35, help="拼合试听时的句间停顿秒数")
    p.add_argument("--workers", type=int, default=4, help="并发调用 Gemini TTS API 的线程数（默认 4，设 1 退回串行）")
    p.add_argument("--backend", choices=("aistudio", "vertex"), default=None, help="API 后端：aistudio（GEMINI_API_KEY，自定义 voice_* 默认）或 vertex（Vertex AI / GCP 账单）")
    p.add_argument("--project", default=None, help="Vertex AI 使用的 GCP Project ID（缺省读取 VERTEX_PROJECT / GCP_PROJECT / gcloud config）")
    p.add_argument("--location", default=None, help=f"Vertex AI 区域（默认 {DEFAULT_VERTEX_LOCATION}，也支持 us-central1 等）")
    p.add_argument("--target-lufs", type=float, default=None, help="可选：将每条 WAV 透明线性响度归一至指定 LUFS（推荐 -17.0 对齐 L08）")
    p.add_argument("--output-rate", type=int, default=None, help="可选：重采样 WAV 采样率（推荐 48000 对齐 L08）")
    p.add_argument("--first-n", type=int, default=None, help="可选：仅合成前 N 条意群（如 --first-n 12 用于 Act 1 样片）")
    p.add_argument("--plan", action="store_true", help="仅打印计划与导演指令，不发起网络请求")
    a = p.parse_args()

    all_cue_ids = None
    brief = None
    manifest_name = "voice-manifest.json"
    if a.intake:
        full_nar = json.loads((a.intake / "narration.json").read_text(encoding="utf-8"))
        all_cue_ids = [c["id"] for c in full_nar]
        brief, cues = load_cues(a.intake, only=a.only)
        if a.first_n is not None:
            cues = cues[: max(1, int(a.first_n))]
            all_cue_ids = [c["id"] for c in cues]
        fps = brief.get("fps", a.fps)
        if a.single_shot and len(cues) > 1:
            merged_sub = "\n\n".join(str(c.get("sub") or "") for c in cues)
            merged_tts = "\n\n".join(c["tts"] for c in cues)
            cues = [{"id": "pilot_full", "sub": merged_sub, "tts": merged_tts, "emotion": "E3"}]
            all_cue_ids = None
            manifest_name = "single-shot-manifest.json"
    else:
        cues = [{"id": "sample", "sub": a.text, "tts": a.text, "emotion": "E3"}]
        fps = a.fps
        manifest_name = "sample-manifest.json" if (a.out / "voice-manifest.json").is_file() else "voice-manifest.json"

    sample_text = cues[0]["tts"] if cues else ""
    cfg = resolve_tts_settings(
        brief,
        voice=a.voice,
        model=a.model,
        backend=a.backend,
        style=a.style,
        style_metadata=a.style_metadata,
        default_model=DEFAULT_MODEL,
        default_backend=DEFAULT_BACKEND,
        sample_text=sample_text,
    )
    voice_name = cfg["voice"]
    eff_model = cfg["model"]
    eff_backend = cfg["backend"]
    eff_style_metadata = cfg["style_metadata"]

    load_repo_dotenv(a.intake.resolve().parents[1] if a.intake else None)
    vertex_project = None
    vertex_location = resolve_vertex_location(a.location)
    if eff_backend == "vertex":
        vertex_project = resolve_vertex_project(a.project)

    if a.plan:
        extra = f" project={vertex_project} location={vertex_location}" if eff_backend == "vertex" else ""
        sample_lang = cfg["audio_language"]
        resolved_style = eff_style_metadata or resolve_base_style(brief, lang=sample_lang, model=eff_model, explicit_style=a.style)
        mode_tag = "speechMetadata.style" if eff_style_metadata else "inline-director"
        print(
            f"backend={eff_backend}{extra} model={eff_model} voice={voice_name} "
            f"lang={sample_lang} style_mode={mode_tag} fps={fps} cues={len(cues)}"
        )
        print(f"style={resolved_style}")
        for c in cues:
            hy = find_zh_tts_hyphens(c["tts"]) if sample_lang == "zh" else []
            hy_tag = f" [ZH-HYPHEN: {hy}]" if hy else ""
            print(f"- {c['id']} ({c.get('emotion', 'E3')}): {c['tts'][:60]}{hy_tag}")
        return

    if eff_backend == "vertex":
        vertex_api_key = os.environ.get("VERTEX_API_KEY", "").strip() or None
        token_provider = None if vertex_api_key else VertexTokenProvider()
        api_key = vertex_api_key

        def _vertex_call(k, mdl, v, prm, *, style_metadata=None):
            return call_gemini_tts(
                k, mdl, v, prm,
                backend="vertex",
                project=vertex_project,
                location=vertex_location,
                token_provider=token_provider,
                style_metadata=style_metadata,
            )

        call_fn = _vertex_call
    else:
        api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
        if not api_key:
            p.exit(1, "缺少 GEMINI_API_KEY：请写入仓库根目录 .env 或设置环境变量\n")
        call_fn = call_gemini_tts

    manifest = synthesize_cues(
        cues,
        a.out,
        eff_model,
        voice_name,
        fps,
        a.style,
        api_key,
        call_fn=call_fn,
        all_cue_ids=all_cue_ids,
        manifest_name=manifest_name,
        workers=a.workers,
        target_lufs=a.target_lufs,
        output_rate=a.output_rate,
        brief=brief,
        style_metadata=eff_style_metadata,
        backend=eff_backend,
    )
    print(
        f"完成 {len(manifest['cues'])} 条意群，共 {manifest['total_seconds']:.2f}s "
        f"({manifest['total_frames']}f @ {fps}fps) -> {a.out / manifest_name}"
    )
    if a.concat_preview:
        wavs = [a.out / r["wav"] for r in manifest["cues"]]
        preview = a.out / "preview.mp3"
        concat_preview(wavs, preview, gap_seconds=a.gap_seconds)
        print(f"试听拼合文件：{preview}")


if __name__ == "__main__":
    main()

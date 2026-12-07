#!/usr/bin/env python3
"""Cloud-first word & clause 60fps timestamp generator (replaces heavy local Whisper models).

Generates a compact, pure-JSON `intake/<id>/word-timings.json` (~50-90 KB, zero audio bytes)
so Codex Cloud containers and local Codex workers can align animation cues and Chinese captions
to exact 60fps frames without EVER loading multi-GB local Whisper / PyTorch ASR models.

Modes:
  - `stt`: 3-stage decoupled Cloud Speech-to-Text (`speech.googleapis.com`) word-clock + pure-text
    Gemini EN->ZH semantic interval mapping + real WAV silence-valley snapping (<=0.05s precision).
  - `gemini`: Uses Gemini Cloud multimodal audio API (`GEMINI_API_KEY`) for exact word timestamps.
  - `energy`: Zero-RAM (<15 MB) stdlib WAV speech-energy pause detector + syllable-weighted alignment.
  - `proportional`: Pure-text fallback when local WAVs are unavailable (CI / cloud-only checks).
  - `auto` (default): Uses `stt` when `--backend vertex` with GCP auth and WAVs exist (fallback `gemini`),
    else `gemini` when `GEMINI_API_KEY` is set and WAVs exist, else `energy` when WAVs exist, else `proportional`.
"""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import difflib
import inspect
import io
import json
import math
import os
from pathlib import Path
import re
import struct
import subprocess
import sys
import time
import urllib.error
import urllib.request
import wave

from gemini_tts import (
    DEFAULT_BACKEND,
    DEFAULT_VERTEX_LOCATION,
    VertexTokenProvider,
    _discover_main_repo_root,
    build_auth_headers,
    build_generate_content_url,
    detect_text_lang,
    parse_retry_delay,
    resolve_vertex_location,
    resolve_vertex_project,
)

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"
DEFAULT_VERTEX_GEMINI_MODEL = "gemini-3-flash-preview"
STT_RECOGNIZE_URL = "https://speech.googleapis.com/v1/speech:recognize"
DEFAULT_STT_MODEL = "latest_long"
DEFAULT_STT_LANG_EN = "en-US"
DEFAULT_STT_LANG_ZH = "cmn-Hans-CN"
EN_CLAUSE_SPLIT_RE = re.compile(r"(?<=[.!?;:,\u2014])\s+")
ZH_CLAUSE_SPLIT_RE = re.compile(r"(?<=[。！？；，：、])(?!\s)")
HAN_RE = re.compile(r"[\u4e00-\u9fff]")
WORD_RE = re.compile(r"[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*")
STT_WORD_RE = re.compile(r"[A-Za-z0-9]+(?:[.'’-][A-Za-z0-9]+)*")
STT_WORD_WITH_PUNCT_RE = re.compile(r"([A-Za-z0-9]+(?:[.'’-][A-Za-z0-9]+)*)([.,!?;:\u2014]*)")
ZH_TOKEN_RE = re.compile(r"[\u4e00-\u9fff]|[A-Za-z0-9]+(?:[.'’-][A-Za-z0-9]+)*")
ZH_TOKEN_WITH_PUNCT_RE = re.compile(
    r"([\u4e00-\u9fff]|[A-Za-z0-9]+(?:[.'’-][A-Za-z0-9]+)*)([，。！？；：、,.!?;:\u2014]*)"
)


def resolve_audio_language(brief: dict | None = None, sample_text: str = "") -> str:
    """Resolve canonical audio language ('zh' or 'en') from brief.json or sample text."""
    if isinstance(brief, dict):
        raw = str(brief.get("audio_language") or "").strip().lower()
        if raw.startswith(("zh", "cmn")):
            return "zh"
        if raw.startswith("en"):
            return "en"
    if sample_text and str(sample_text).strip():
        return detect_text_lang(str(sample_text))
    return "en"


def resolve_stt_language_code(
    brief: dict | None = None,
    sample_text: str = "",
    *,
    explicit_lang: str | None = None,
) -> str:
    """Resolve Cloud Speech-to-Text BCP-47 languageCode ('cmn-Hans-CN' for Mandarin, 'en-US' for English)."""
    if explicit_lang and str(explicit_lang).strip():
        raw = str(explicit_lang).strip()
        low = raw.lower()
        if low in ("zh", "zh-cn", "cmn", "cmn-hans-cn"):
            return DEFAULT_STT_LANG_ZH
        if low in ("en", "en-us"):
            return DEFAULT_STT_LANG_EN
        return raw
    return DEFAULT_STT_LANG_ZH if resolve_audio_language(brief, sample_text) == "zh" else DEFAULT_STT_LANG_EN


def load_dotenv_var(name: str, root: Path = ROOT) -> str:
    val = os.environ.get(name, "").strip()
    if val:
        return val
    candidates = [root / ".env"]
    main_r = _discover_main_repo_root(root)
    if (main_r / ".env") not in candidates:
        candidates.append(main_r / ".env")
    for env_file in candidates:
        if not env_file.is_file():
            continue
        for raw in env_file.read_text(encoding="utf-8", errors="ignore").splitlines():
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == name:
                v = v.strip().strip('"').strip("'")
                if v:
                    return v
    return ""


def load_manifest(lecture_id: str, root: Path = ROOT) -> tuple[dict, Path]:
    lec = lecture_id.lower()
    for cand in (
        root / "local" / "voice" / lec / "voice-manifest.json",
        root / "intake" / lec / "voice-manifest.json",
    ):
        if cand.is_file():
            return json.loads(cand.read_text(encoding="utf-8")), cand
    raise FileNotFoundError(f"未找到 {lec} 的 voice-manifest.json（请先完成 TTS 定轨或 sync-manifest）")


def _syllable_weight(word: str) -> float:
    han_cnt = len(HAN_RE.findall(word or ""))
    w = re.sub(r"[^a-zA-Z0-9]", "", word or "").lower()
    if han_cnt and not w:
        return float(han_cnt)
    if not w:
        return 1.0
    if w.isdigit():
        return float(han_cnt) + max(1.5, 1.1 * len(w))
    vowels = re.findall(r"[aeiouy]+", w)
    return float(han_cnt) + float(max(1, len(vowels))) + 0.15 * len(w)


_ZH_UNBREAKABLE_WORDS = tuple(sorted({
    "为什么", "怎么", "什么", "样本量", "样本", "句子数", "句子", "随着", "通过", "因为", "所以", "但是", "而且",
    "如果", "虽然", "不过", "已经", "仍然", "可以", "应该", "必须", "需要", "可能", "不是", "而是", "就是",
    "还是", "或者", "以及", "甚至", "只要", "只有", "直到", "关于", "对于", "基于", "来自", "用于", "用来",
    "成为", "变成", "开始", "继续", "比如", "例如", "其实", "其中", "模型", "曲线", "缩放", "定律", "规律",
    "参数", "算力", "训练", "数据", "损失", "规模", "预测", "外推", "误差", "速度", "精度", "实验", "设置",
    "架构", "优化器", "优化", "学习率", "批量", "梯度", "计算", "内存", "显存", "带宽", "吞吐", "延迟",
    "成本", "预算", "研究者", "研究", "团队", "方法", "结果", "现象", "问题", "答案", "原因", "条件", "阶段",
    "区间", "范围", "趋势", "斜率", "指数", "幂律", "公式", "方程", "函数族", "函数", "变量", "维度", "特征",
    "分布", "概率", "语言", "翻译", "任务", "基准", "指标", "表现", "效果", "性能", "效率", "提升", "下降",
    "增加", "减少", "变化", "增长", "扩大", "缩小", "比较", "选择", "决定", "假设", "经验", "理论", "工程",
    "系统", "硬件", "芯片", "集群", "节点", "并行", "通信", "同步", "流水线", "张量", "激活", "权重", "词表",
    "词元", "上下文", "注意力", "前馈", "归一化", "残差", "位置", "编码", "解码", "推理", "采样", "蒸馏",
    "微调", "对齐", "强化", "奖励", "策略", "价值", "探索", "利用", "安全", "可控", "稳定", "收敛", "发散",
    "过拟合", "欠拟合", "泛化", "迁移", "涌现", "上限", "下限", "瓶颈", "屋顶线", "三次方", "四次方", "平方",
    "立方", "估计", "多快", "质量", "语音", "识别", "建模", "准确", "准确率", "平滑", "离散", "观测", "拟合",
    "可调", "候选", "对照", "语料", "评分", "机器", "加速卡", "开源", "分布", "前提", "最佳", "最优点",
    "方向", "移动", "联系", "简洁", "昂贵", "便宜", "明显", "显著", "直接", "间接", "简单", "复杂", "容易",
    "困难", "快速", "缓慢", "巨大", "微小", "完整", "局部", "全局", "单调", "连续", "真实", "精确", "可靠",
    "有效", "高效", "自然", "异常", "随机", "确定", "静态", "动态", "线性", "对数", "双对数", "乘积", "比例",
    "比值", "差距", "差异", "距离", "资源", "充足", "唯一", "例子", "数据点", "所有", "每个", "每次", "这个",
    "那个", "这些", "那些", "这样", "那样", "如何", "多少", "时候", "地方", "过程", "状态", "情况", "核心",
    "关键", "主要", "重要", "更加", "越来越", "一直", "一起", "一样", "一般", "一定", "一切", "几乎", "完全",
}, key=len, reverse=True))
_ZH_SPLIT_BEFORE_PREFIXES = (
    "随着", "因为", "所以", "如果", "虽然", "但是", "而且", "不过", "直到", "为什么", "怎么", "其中", "比如", "例如",
    "随", "会", "能", "把", "被", "在", "从", "向", "与", "和", "或", "但", "却", "就", "也", "都", "还", "更", "再",
    "只", "让", "使", "用", "按", "对", "给", "比", "而", "则", "若",
)
_ZH_SPLIT_AFTER_CHARS = set("的了着过时后中里上下")


def display_width_units(text: str) -> float:
    """Approximate fullwidth character units (Han/fullwidth=1.0, ASCII=0.55) for single-line 1080p safety."""
    return sum(0.55 if ord(ch) < 128 else 1.0 for ch in text)


def _unbreakable_interior_indices(text: str) -> set[int]:
    blocked: set[int] = set()
    for word in _ZH_UNBREAKABLE_WORDS:
        start = 0
        wlen = len(word)
        while True:
            pos = text.find(word, start)
            if pos == -1:
                break
            for k in range(pos + 1, pos + wlen):
                blocked.add(k)
            start = pos + 1
    return blocked


def split_zh_clause_safely(text: str, max_units: float = 26.5) -> list[str]:
    """Split an overly wide Chinese caption without breaking English words, numbers, '——', or Chinese lexical words."""
    if display_width_units(text) <= max_units:
        return [text]
    n = len(text)
    mid = n // 2
    open_quotes = set("「『《（(“\"‘'")
    close_punct = set("，、；：。！？）」』》”）\"'.,;:!?")
    blocked = _unbreakable_interior_indices(text)
    best_idx = None
    best_score = 1e9
    has_han = bool(re.search(r"[\u4e00-\u9fff]", text))
    lo = max(3, int(n * 0.25))
    hi = min(n - 3, int(n * 0.75) + 1)
    for i in range(lo, hi):
        left, right = text[i - 1], text[i]
        if has_han and (left.isspace() or right.isspace()):
            continue
        if (left.isascii() and left.isalnum()) and (right.isascii() and right.isalnum()):
            continue
        if left == "—" and right == "—":
            continue
        if left in open_quotes or right in close_punct:
            continue
        score = float(abs(i - mid))
        if i in blocked:
            score += 180.0
        if left in "，、；：。！？":
            score -= 120.0
        elif i >= 2 and text[i - 2 : i] == "——":
            score -= 90.0
        elif not has_han and left == " ":
            score -= 35.0
        else:
            rest = text[i:]
            if any(rest.startswith(p) for p in _ZH_SPLIT_BEFORE_PREFIXES) and i not in blocked:
                score -= 45.0
            elif left in _ZH_SPLIT_AFTER_CHARS and i not in blocked:
                score -= 25.0
        if score < best_score:
            best_score = score
            best_idx = i
    if best_idx is None:
        return [text]
    left_part, right_part = text[:best_idx], text[best_idx:]
    if not left_part.strip() or not right_part.strip():
        return [text]
    return split_zh_clause_safely(left_part, max_units=max_units) + split_zh_clause_safely(right_part, max_units=max_units)


def _split_zh_sub_chunks(sub: str, max_chars: int = 26) -> list[str]:
    """Split Chinese subtitle verbatim into natural display windows (join == sub) without chopping Chinese words."""
    if not sub:
        return []
    raw_parts = [p for p in ZH_CLAUSE_SPLIT_RE.split(sub) if p]
    if not raw_parts:
        raw_parts = [sub]
    max_units = float(max_chars) + 0.5
    chunks: list[str] = []
    for part in raw_parts:
        if display_width_units(part) <= max_units:
            if (
                chunks
                and display_width_units(chunks[-1] + part) <= max_units
                and not chunks[-1].endswith(("。", "！", "？"))
            ):
                chunks[-1] += part
            else:
                chunks.append(part)
        else:
            chunks.extend(split_zh_clause_safely(part, max_units=max_units))
    return chunks


def extract_speech_envelope(wav_path: Path, fps: int = 60) -> list[float]:
    """Read 16-bit mono/stereo PCM WAV using stdlib only (<15 MB RAM) and compute per-frame normalized RMS."""
    with wave.open(str(wav_path), "rb") as wf:
        ch = wf.getnchannels()
        sw = wf.getsampwidth()
        sr = wf.getframerate()
        n_frames = wf.getnframes()
        raw = wf.readframes(n_frames)
    if sw != 2 or n_frames == 0:
        return []
    total_samples = n_frames * ch
    samples = struct.unpack(f"<{total_samples}h", raw)
    spf = max(1, int(round(sr / fps)))
    n_vid = max(1, int(round(n_frames / spf)))
    rms_vals: list[float] = []
    for f in range(n_vid):
        s0 = f * spf * ch
        s1 = min(total_samples, (f + 1) * spf * ch)
        if s1 <= s0:
            rms_vals.append(0.0)
            continue
        acc = 0.0
        cnt = 0
        # Stride by 4 samples (~12kHz) for ultra-fast <5ms per cue RMS envelope
        step = max(ch, ch * 4)
        for idx in range(s0, s1, step):
            v = samples[idx]
            acc += v * v
            cnt += 1
        rms_vals.append(math.sqrt(acc / max(1, cnt)) / 32768.0)
    peak = max(rms_vals) if rms_vals else 1.0
    if peak > 1e-6:
        rms_vals = [v / peak for v in rms_vals]
    return rms_vals


def align_cue_energy(
    cue_id: str,
    tts_text: str,
    sub_text: str,
    frames: int,
    wav_path: Path | None = None,
    fps: int = 60,
) -> dict:
    """Align English words, clauses, and Chinese subtitle windows to 60fps frames using WAV speech energy."""
    frames = max(1, int(frames))
    env = extract_speech_envelope(wav_path, fps=fps) if (wav_path and wav_path.is_file()) else []
    if len(env) < frames:
        env = env + [0.0] * (frames - len(env))
    else:
        env = env[:frames]

    # Build cumulative speech-activity time-warp map (silent pauses advance warp slowly; speech advances fast)
    if any(v > 0.02 for v in env):
        weights = [0.06 + (min(1.0, v * 2.5) ** 0.7) for v in env]
    else:
        weights = [1.0] * frames
    cum = [0.0]
    for w in weights:
        cum.append(cum[-1] + w)
    total_w = cum[-1] or 1.0

    def progress_to_frame(u: float) -> int:
        target = max(0.0, min(1.0, u)) * total_w
        lo, hi = 0, frames
        while lo < hi:
            mid = (lo + hi) // 2
            if cum[mid] < target:
                lo = mid + 1
            else:
                hi = mid
        return max(0, min(frames - 1, lo))

    # 1. Word/character-level anchors
    is_zh_tts = detect_text_lang(tts_text or "") == "zh"
    if is_zh_tts:
        raw_words = [w for w, _ in tokenize_tts_words_with_punct(tts_text or "", lang="zh")]
    else:
        raw_words = WORD_RE.findall(tts_text or "")
    w_weights = [_syllable_weight(w) for w in raw_words]
    w_sum = sum(w_weights) or 1.0
    words_out = []
    acc = 0.0
    for w, wt in zip(raw_words, w_weights):
        fr = progress_to_frame(acc / w_sum)
        words_out.append({"word": w, "frame": fr})
        acc += wt

    # 2. Clause spans
    if is_zh_tts:
        raw_clauses = [c.strip() for c in ZH_CLAUSE_SPLIT_RE.split((tts_text or "").strip()) if c.strip()]
    else:
        raw_clauses = [c.strip() for c in EN_CLAUSE_SPLIT_RE.split((tts_text or "").strip()) if c.strip()]
    if not raw_clauses:
        raw_clauses = [(tts_text or "").strip()]
    c_weights = [
        max(
            2.0,
            sum(_syllable_weight(w) for w in (ZH_TOKEN_RE.findall(c) if is_zh_tts else WORD_RE.findall(c))) + 1.5,
        )
        for c in raw_clauses
    ]
    c_sum = sum(c_weights) or 1.0
    clauses_out = []
    c_acc = 0.0
    for idx, (cl, cwt) in enumerate(zip(raw_clauses, c_weights)):
        f0 = progress_to_frame(c_acc / c_sum)
        c_acc += cwt
        f1 = frames if idx == len(raw_clauses) - 1 else max(f0 + 1, progress_to_frame(c_acc / c_sum))
        clauses_out.append({"index": idx, "text": cl, "start_frame": f0, "end_frame": f1})

    # 3. Verbatim Chinese subtitle windows (strictly monotonic, joining to sub_text verbatim)
    zh_chunks = _split_zh_sub_chunks(sub_text or "")
    sub_windows = []
    if zh_chunks:
        zh_w = [max(1.0, len(ch) + (2.5 if ch.endswith(("。", "！", "？")) else 0.8)) for ch in zh_chunks]
        zh_sum = sum(zh_w)
        z_acc = 0.0
        prev_end = 0
        for idx, (chunk, zw) in enumerate(zip(zh_chunks, zh_w)):
            f0 = prev_end if idx > 0 else progress_to_frame(0.005)
            z_acc += zw
            raw_end = frames if idx == len(zh_chunks) - 1 else progress_to_frame(z_acc / zh_sum)
            f1 = max(f0 + 1, min(frames, raw_end))
            if idx == len(zh_chunks) - 1:
                f1 = frames
            sub_windows.append([f0, f1, chunk])
            prev_end = f1

    return {
        "id": cue_id,
        "frames": frames,
        "words": words_out,
        "clauses": clauses_out,
        "sub_windows": sub_windows,
    }


def detect_speech_onset_frame(env: list[float], fps: int = 60, max_lead_s: float = 1.5) -> int:
    """Return first 60fps frame with clear speech energy (prevents 0f subtitle jump-the-gun)."""
    if not env:
        return 0
    cap = min(len(env), int(round(max_lead_s * fps)))
    for i in range(cap):
        if env[i] >= 0.045:
            return max(0, i - 2)
    return 0


def detect_speech_end_frame(env: list[float], fps: int = 60) -> int:
    """Return last 60fps frame with clear speech energy (used to catch pause-slot drift / tail_pad anomalies)."""
    if not env:
        return 0
    for i in range(len(env) - 1, -1, -1):
        if env[i] >= 0.045:
            return min(len(env) - 1, i + 2)
    return len(env) - 1


def extract_acoustic_pauses(
    env: list[float],
    fps: int = 60,
    *,
    rms_thresh: float = 0.045,
    min_pause_s: float = 0.22,
    merge_gap_s: float = 0.12,
    edge_guard_s: float = 0.8,
) -> list[tuple[float, float, float]]:
    """Detect real internal speech pauses as (start_s, end_s, mid_s) from per-frame RMS envelope."""
    if not env:
        return []
    n = len(env)
    min_f = max(4, int(round(min_pause_s * fps)))
    merge_f = max(1, int(round(merge_gap_s * fps)))
    guard_f = int(round(edge_guard_s * fps))
    spans: list[list[int]] = []
    run_start: int | None = None
    for f, v in enumerate(env):
        if v < rms_thresh:
            if run_start is None:
                run_start = f
        else:
            if run_start is not None:
                if f - run_start >= min_f:
                    if spans and run_start - spans[-1][1] <= merge_f:
                        spans[-1][1] = f
                    else:
                        spans.append([run_start, f])
                run_start = None
    out: list[tuple[float, float, float]] = []
    for a, b in spans:
        if a < guard_f or b > n - guard_f:
            continue
        s0 = round(a / float(fps), 2)
        s1 = round(b / float(fps), 2)
        sm = round((a + b) / (2.0 * fps), 2)
        out.append((s0, s1, sm))
    return out


def _wav_bytes_for_gemini(wav_path: Path, ffmpeg: str = "ffmpeg") -> bytes:
    """Compact WAV to 16kHz mono PCM in-memory for fast multimodal upload (~3x smaller than 48kHz)."""
    try:
        with wave.open(str(wav_path), "rb") as wf:
            if wf.getframerate() <= 16000 and wf.getnchannels() == 1:
                return wav_path.read_bytes()
        return subprocess.check_output(
            [ffmpeg, "-v", "error", "-nostdin", "-i", str(wav_path), "-ar", "16000", "-ac", "1", "-f", "wav", "pipe:1"]
        )
    except Exception:
        return wav_path.read_bytes()


def _evaluate_alignment_anomaly(
    cand: dict,
    energy_base: dict,
    sub_text: str,
    frames: int,
    acoustic_end_f: int,
    fps: int = 60,
) -> tuple[float, list[str]]:
    """Score pause-slot shifts, tail_pad > 110f (~1.83s), or stretched short final chunks."""
    score = 0.0
    reasons: list[str] = []
    words = cand.get("words") or []
    if words and acoustic_end_f > 0:
        last_w_f = int(words[-1].get("frame", 0))
        tail_pad_f = acoustic_end_f - last_w_f
        if tail_pad_f > int(1.85 * fps):
            tail_s = tail_pad_f / float(fps)
            score += (tail_s - 1.5) * 4.0
            reasons.append(
                f"tail_pad={tail_pad_f}f ({tail_s:.2f}s > 1.85s; last word at {last_w_f/fps:.2f}s vs acoustic speech_end {acoustic_end_f/fps:.2f}s)"
            )

    subs = cand.get("sub_windows") or []
    if subs and sub_text:
        last_f0, last_f1, last_txt = subs[-1]
        actual_s = (last_f1 - last_f0) / float(fps)
        exp_s = (len(last_txt) / float(max(1, len(sub_text)))) * (frames / float(fps))
        if len(last_txt) <= 16 and actual_s > max(4.2, exp_s * 2.15):
            score += (actual_s - exp_s) * 2.5
            reasons.append(
                f"final short chunk '{last_txt}' stretched to {actual_s:.2f}s vs expected ~{exp_s:.2f}s (likely 1-clause early shift)"
            )

    base_subs = energy_base.get("sub_windows") or []
    if len(subs) == len(base_subs) and len(subs) > 2:
        shifts = [abs(a[1] - b[1]) / float(fps) for a, b in zip(subs[:-1], base_subs[:-1])]
        max_shift = max(shifts)
        med_shift = sorted(shifts)[len(shifts) // 2]
        if max_shift > 3.2 or med_shift > 2.0:
            score += max(0.0, max_shift - 2.5) * 1.5 + max(0.0, med_shift - 1.5) * 2.0
            reasons.append(f"clause drift vs energy envelope (max={max_shift:.2f}s, median={med_shift:.2f}s)")

    return score, reasons


def align_cue_gemini_cloud(
    api_key,
    model: str,
    cue_id: str,
    tts_text: str,
    sub_text: str,
    frames: int,
    wav_path: Path,
    fps: int = 60,
    *,
    backend: str = DEFAULT_BACKEND,
    project: str | None = None,
    location: str = DEFAULT_VERTEX_LOCATION,
    token_provider=None,
    retries: int = 4,
) -> dict:
    """Align a single cue WAV using Gemini Cloud / Vertex AI multimodal audio understanding (0 local Whisper)."""
    base = align_cue_energy(cue_id, tts_text, sub_text, frames, wav_path=wav_path, fps=fps)
    env = extract_speech_envelope(wav_path, fps=fps)
    acoustic_onset_f = detect_speech_onset_frame(env, fps=fps)
    acoustic_end_f = detect_speech_end_frame(env, fps=fps)
    acoustic_pauses = extract_acoustic_pauses(env, fps=fps)
    zh_chunks = [w[2] for w in base["sub_windows"]] if base.get("sub_windows") else _split_zh_sub_chunks(sub_text or "")

    audio_b64 = base64.b64encode(_wav_bytes_for_gemini(wav_path)).decode("ascii")
    duration_s = round(frames / float(fps), 3)
    chunks_listing = "\n".join(f"  {i}: {ch}" for i, ch in enumerate(zh_chunks))
    pauses_hint = (
        ", ".join(f"{s0:.2f}-{s1:.2f}s (mid {sm:.2f}s)" for s0, s1, sm in acoustic_pauses)
        if acoustic_pauses
        else "none"
    )
    base_prompt = (
        f"You are a precision audio-to-frame aligner for a {fps}fps bilingual educational video.\n"
        f"The attached English speech WAV is {duration_s}s ({frames} frames).\n"
        f"Acoustic speech window: starts at ~{acoustic_onset_f / float(fps):.2f}s, ends at ~{acoustic_end_f / float(fps):.2f}s.\n"
        f"Acoustic breath/sentence pauses detected in the WAV (exact clock anchors): {pauses_hint}.\n"
        f"Exact spoken English transcript:\n{tts_text}\n\n"
        f"Verbatim Chinese subtitle chunks (in exact display order, indices 0..{len(zh_chunks) - 1}):\n{chunks_listing}\n\n"
        "Listen carefully to the actual spoken English audio and align to exact 0.01s timestamps "
        "(do NOT round to 0.5s multiples; use the acoustic pauses as clock anchors). Return STRICT JSON ONLY with keys:\n"
        "1. `speech_start_sec`: float (seconds when the very first English word actually starts, e.g. 0.12).\n"
        "2. `words`: list of {\"word\": str, \"sec\": float} for key spoken English words (every 1-3 words, especially "
        "numbers, technical terms, clause starts, AND the very final spoken English word near "
        f"{acoustic_end_f / float(fps):.2f}s) in chronological order with exact heard onset seconds.\n"
        "3. `segments`: list of {\"idx\": int, \"en_end_word\": str, \"start_sec\": float, \"end_sec\": float} for EVERY "
        f"Chinese subtitle chunk 0..{len(zh_chunks) - 1}, giving the exact second when the meaning of that Chinese chunk "
        "starts and finishes being spoken in English. IMPORTANT:\n"
        "   - A single Chinese chunk often translates TWO English comma clauses combined; set `end_sec` to the end of the "
        "LAST English clause translated by that Chinese chunk, NEVER stop at the first comma!\n"
        "   - If Chinese reverses clause order inside one English sentence, keep both chunks spanning that exact English "
        "sentence proportionally without shifting later sentences early!\n"
        "   - Keep segments strictly monotonic and contiguous (next start_sec == prev end_sec), finishing at "
        f"{duration_s}s.\n"
        "Output valid JSON only, no markdown fences."
    )
    url = build_generate_content_url(model, backend=backend, project=project, location=location)

    def _run_pass(prompt_text: str, thinking_level: str) -> dict:
        gen_cfg = {"responseMimeType": "application/json", "temperature": 0.0}
        if str(model or "").startswith("gemini-3"):
            gen_cfg["thinkingConfig"] = {"thinkingLevel": thinking_level}
        payload = {
            "contents": [{
                "role": "user",
                "parts": [
                    {"inlineData": {"mimeType": "audio/wav", "data": audio_b64}},
                    {"text": prompt_text},
                ],
            }],
            "generationConfig": gen_cfg,
        }
        body = json.dumps(payload).encode("utf-8")
        data = None
        force_refresh = False
        last_err = None
        for attempt in range(1, retries + 1):
            headers = build_auth_headers(
                backend=backend,
                api_key=api_key,
                token_provider=token_provider,
                force_refresh=force_refresh,
            )
            force_refresh = False
            req = urllib.request.Request(url, data=body, headers=headers, method="POST")
            try:
                with urllib.request.urlopen(req, timeout=120) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                break
            except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError) as e:
                last_err = e
                detail = ""
                wait_s = 2.0 * attempt
                if isinstance(e, urllib.error.HTTPError):
                    try:
                        detail = e.read().decode("utf-8", errors="replace")[:400]
                    except Exception:
                        detail = ""
                    if e.code == 401 and backend == "vertex" and token_provider is not None and attempt < retries:
                        force_refresh = True
                        wait_s = 1.0
                    elif e.code in (400, 401, 402, 403, 404):
                        raise RuntimeError(f"Gemini align API error ({e.code}): {detail}") from e
                    elif e.code == 429:
                        wait_s = parse_retry_delay(detail)
                if attempt < retries:
                    time.sleep(wait_s)
                else:
                    raise RuntimeError(f"Gemini align failed after {retries} retries: {last_err} {detail}") from last_err

        parts = data["candidates"][0]["content"].get("parts", [])
        text_parts = [p.get("text", "") for p in parts if not p.get("thought") and p.get("text")]
        raw_txt = (text_parts[-1] if text_parts else parts[0]["text"]).strip()
        if raw_txt.startswith("```"):
            raw_txt = re.sub(r"^```[a-zA-Z]*\n|\n```$", "", raw_txt).strip()
        parsed = json.loads(raw_txt)
        if isinstance(parsed, list):
            if parsed and isinstance(parsed[0], dict) and ("segments" in parsed[0] or "words" in parsed[0]):
                parsed = parsed[0]
            elif parsed and isinstance(parsed[0], dict) and "idx" in parsed[0]:
                parsed = {"segments": parsed}
            else:
                raise ValueError("Gemini align returned unexpected JSON list")
        if not isinstance(parsed, dict):
            raise ValueError(f"Gemini align returned non-object JSON: {type(parsed).__name__}")

        cand = {
            "id": base["id"],
            "frames": base["frames"],
            "words": list(base["words"]),
            "clauses": list(base["clauses"]),
            "sub_windows": [list(w) for w in base["sub_windows"]],
        }

        # 1. Word anchors from heard audio
        cloud_words = []
        for item in parsed.get("words", []):
            w = str(item.get("word", "")).strip()
            try:
                sec = float(item.get("sec", 0.0))
            except (TypeError, ValueError):
                continue
            if w:
                fr = max(0, min(frames - 1, int(round(sec * fps))))
                cloud_words.append({"word": w, "frame": fr})
        if cloud_words:
            prev_f = 0
            for cw in cloud_words:
                if cw["frame"] < prev_f:
                    cw["frame"] = prev_f
                prev_f = cw["frame"]
            cand["words"] = cloud_words

        # 2. Speech onset frame (anchored to real acoustic + Gemini heard start; prevents 0f jump-the-gun)
        raw_start_s = parsed.get("speech_start_sec")
        try:
            heard_onset_f = max(0, min(frames - len(zh_chunks) - 1, int(round(float(raw_start_s) * fps)))) if raw_start_s is not None else acoustic_onset_f
        except (TypeError, ValueError):
            heard_onset_f = acoustic_onset_f
        if acoustic_onset_f > 0 and abs(heard_onset_f - acoustic_onset_f) > int(0.45 * fps):
            onset_f = acoustic_onset_f
        else:
            onset_f = max(0, min(int(1.2 * fps), heard_onset_f))
        cand["speech_start_frame"] = onset_f

        # 3. Heard bilingual subtitle windows (strictly contiguous, verbatim join == sub_text, tail_gap == 0)
        raw_segs = parsed.get("segments") or []
        seg_by_idx = {}
        for seg in raw_segs:
            try:
                idx = int(seg["idx"])
                s0 = float(seg["start_sec"])
                s1 = float(seg["end_sec"])
                if 0 <= idx < len(zh_chunks) and s1 > s0:
                    seg_by_idx[idx] = (s0, s1)
            except (KeyError, TypeError, ValueError):
                continue

        if zh_chunks and len(seg_by_idx) == len(zh_chunks):
            rebuilt = []
            n_seg = len(zh_chunks)
            pause_mids_f = [int(round(sm * fps)) for _, _, sm in acoustic_pauses]
            used_pauses: set[int] = set()
            cursor = onset_f
            for i, ch in enumerate(zh_chunks):
                s0, s1 = seg_by_idx[i]
                f0 = cursor if i > 0 else onset_f
                raw_end = int(round(s1 * fps))
                # Snap sentence-ending boundaries (。！？；) to nearest real acoustic pause midpoint within <= 0.90s
                if i < n_seg - 1 and ch.endswith(("。", "！", "？", "；")) and pause_mids_f:
                    cands = [
                        pf for pf in pause_mids_f
                        if pf not in used_pauses and pf > f0 + 18 and abs(pf - raw_end) <= int(0.90 * fps)
                    ]
                    if cands:
                        best_pf = min(cands, key=lambda pf: abs(pf - raw_end))
                        raw_end = best_pf
                        used_pauses.add(best_pf)
                min_end = f0 + 18
                max_end = frames - (n_seg - 1 - i) * 18
                if i == n_seg - 1:
                    f1 = frames
                else:
                    f1 = max(min_end, min(max_end, raw_end))
                    if f1 <= f0:
                        f1 = min(frames - (n_seg - 1 - i), f0 + 1)
                rebuilt.append([f0, f1, ch])
                cursor = f1
            if "".join(w[2] for w in rebuilt) == sub_text:
                cand["sub_windows"] = rebuilt
        elif cand.get("sub_windows") and onset_f > 0:
            if cand["sub_windows"][0][1] > onset_f + 12:
                cand["sub_windows"][0][0] = onset_f
        return cand

    best = _run_pass(base_prompt, "LOW")
    best_score, reasons = _evaluate_alignment_anomaly(best, base, sub_text, frames, acoustic_end_f, fps=fps)
    if best_score > 0.0:
        fix_prompt = (
            base_prompt
            + "\n\nCRITICAL SELF-CORRECTION REQUIRED: Your previous alignment triggered drift warnings: "
            + "; ".join(reasons)
            + f". Re-listen carefully to the ENTIRE WAV up to {acoustic_end_f / float(fps):.2f}s. "
            "Check whether an early colon/comma pause or a two-clause Chinese chunk caused a 1-pause-slot shift, "
            "and ensure the final spoken English word lands near "
            f"{acoustic_end_f / float(fps):.2f}s with every sentence aligned to its true spoken pause."
        )
        try:
            retry_cand = _run_pass(fix_prompt, "MEDIUM")
            retry_score, retry_reasons = _evaluate_alignment_anomaly(
                retry_cand, base, sub_text, frames, acoustic_end_f, fps=fps
            )
            if retry_score < best_score:
                best = retry_cand
                best_score = retry_score
                reasons = retry_reasons
        except Exception as exc:
            print(f"[cloud_align] Self-correction retry failed for {cue_id} (keeping pass 1): {exc}", file=sys.stderr)
    return best


_DIGIT_TO_WORD = {
    "0": "zero", "1": "one", "2": "two", "3": "three", "4": "four",
    "5": "five", "6": "six", "7": "seven", "8": "eight", "9": "nine",
    "10": "ten", "11": "eleven", "12": "twelve", "13": "thirteen", "14": "fourteen",
    "15": "fifteen", "16": "sixteen", "17": "seventeen", "18": "eighteen", "19": "nineteen",
    "20": "twenty", "30": "thirty", "40": "forty", "50": "fifty",
    "60": "sixty", "70": "seventy", "80": "eighty", "90": "ninety",
    "100": "hundred", "1000": "thousand",
}
_WORD_TO_DIGIT = {v: k for k, v in _DIGIT_TO_WORD.items()}
_UNIT_SUFFIX_MAP = {
    "k": "thousand",
    "m": "million",
    "b": "billion",
    "t": "trillion",
    "x": "times",
}


_DIGIT_TO_ZH = {
    "0": "零", "1": "一", "2": "二", "3": "三", "4": "四",
    "5": "五", "6": "六", "7": "七", "8": "八", "9": "九", "10": "十",
}
_ZH_TO_DIGIT = {v: k for k, v in _DIGIT_TO_ZH.items()}
_ZH_TO_DIGIT["两"] = "2"


def tokenize_tts_words_with_punct(tts_text: str, *, lang: str | None = None) -> list[tuple[str, str]]:
    """Extract (unit, trailing_punct) pairs for English words or Mandarin characters + embedded English/numeric terms."""
    text = tts_text or ""
    eff_lang = lang or detect_text_lang(text)
    rx = ZH_TOKEN_WITH_PUNCT_RE if eff_lang == "zh" else STT_WORD_WITH_PUNCT_RE
    out: list[tuple[str, str]] = []
    for m in rx.finditer(text):
        word = m.group(1)
        punct = m.group(2) or ""
        out.append((word, punct))
    return out


def _norm_stt_token(tok: str) -> str:
    return re.sub(r"[^a-z0-9\u4e00-\u9fff]+", "", (tok or "").lower())


def _join_zh_token_pairs(pairs: list[tuple[str, str]]) -> str:
    """Reconstruct natural Chinese text from (han_or_en, punct) pairs with spacing only between adjacent ASCII tokens."""
    out: list[str] = []
    prev_ascii = False
    for word, punct in pairs:
        cur_ascii = bool(word and word[0].isascii() and word[0].isalnum())
        if out and prev_ascii and cur_ascii:
            out.append(" ")
        out.append(word + punct)
        prev_ascii = bool(not punct and word and word[-1].isascii() and word[-1].isalnum())
    return "".join(out).strip()


def _expand_stt_words_for_zh(stt_words: list[dict]) -> list[dict]:
    """Expand multi-character Chinese STT tokens into per-character / per-English-token entries with proportional timestamps."""
    expanded: list[dict] = []
    for item in stt_words:
        raw = str(item.get("word") or "").strip()
        if not raw:
            continue
        t0 = float(item.get("start_s", 0.0))
        t1 = max(t0, float(item.get("end_s", t0)))
        parts = ZH_TOKEN_RE.findall(raw)
        if len(parts) <= 1:
            expanded.append({"word": parts[0] if parts else raw, "start_s": t0, "end_s": t1})
            continue
        weights = [1.0 if HAN_RE.fullmatch(p) else max(1.5, _syllable_weight(p)) for p in parts]
        w_sum = sum(weights) or 1.0
        span = t1 - t0
        acc = 0.0
        for p, wt in zip(parts, weights):
            s0 = t0 + span * (acc / w_sum)
            acc += wt
            s1 = t0 + span * (acc / w_sum)
            expanded.append({"word": p, "start_s": round(s0, 4), "end_s": round(max(s0, s1), 4)})
    return expanded


def _expand_spoken_forms(tok: str) -> list[list[str]]:
    """Generate normalized multi-word spoken forms for technical tokens, decimals, and acronyms."""
    raw = (tok or "").strip()
    norm = _norm_stt_token(raw)
    if not norm:
        return []
    forms: list[list[str]] = [[norm]]

    if norm in _DIGIT_TO_WORD:
        forms.append([_DIGIT_TO_WORD[norm]])
    elif norm in _WORD_TO_DIGIT:
        forms.append([_WORD_TO_DIGIT[norm]])

    if "-" in raw or "’" in raw or "'" in raw:
        parts = [_norm_stt_token(p) for p in re.split(r"[-'’]+", raw) if _norm_stt_token(p)]
        if len(parts) > 1:
            forms.append(parts)

    # Decimal + optional unit suffix (e.g. 0.13, 2.74T, 64.7)
    m_dec = re.fullmatch(r"(\d+)\.(\d+)([A-Za-z]*)", raw)
    if m_dec:
        whole, frac, suffix = m_dec.group(1), m_dec.group(2), m_dec.group(3).lower()
        base_dec = [whole, "point", frac]
        digit_dec = [whole, "point"] + list(frac)
        word_dec = [_DIGIT_TO_WORD.get(whole, whole), "point"] + [_DIGIT_TO_WORD.get(d, d) for d in frac]
        if suffix:
            suf_word = _UNIT_SUFFIX_MAP.get(suffix, suffix)
            forms.append([f"{whole}{frac}", suffix])
            forms.append([f"{whole}{frac}", suf_word])
            forms.append(base_dec + [suffix])
            forms.append(base_dec + [suf_word])
            forms.append(digit_dec + [suf_word])
            forms.append(word_dec + [suf_word])
        else:
            forms.append(base_dec)
            forms.append(digit_dec)
            forms.append(word_dec)
        return forms

    # Alphanumeric compounds (e.g. 950DT, FP4, MSA2, 10x, 67B)
    alnum_parts = re.findall(r"\d+|[a-z]+", raw.lower())
    if len(alnum_parts) >= 2:
        forms.append(alnum_parts)
        if len(alnum_parts) == 2:
            a, b = alnum_parts
            if a.isdigit() and b in _UNIT_SUFFIX_MAP:
                forms.append([a, _UNIT_SUFFIX_MAP[b]])
                if a in _DIGIT_TO_WORD:
                    forms.append([_DIGIT_TO_WORD[a], _UNIT_SUFFIX_MAP[b]])
            elif a.isalpha() and b.isdigit() and b in _DIGIT_TO_WORD:
                forms.append([a, _DIGIT_TO_WORD[b]])
            if b.isalpha() and 2 <= len(b) <= 3:
                forms.append([a] + list(b))
            if a.isalpha() and 2 <= len(a) <= 3:
                forms.append(list(a) + [b])
    return forms


def _parse_gcp_duration_s(val) -> float:
    """Parse GCP protobuf Duration string ('12.300s') or dict ({seconds, nanos}) into float seconds."""
    if val is None:
        return 0.0
    if isinstance(val, (int, float)):
        return float(val)
    if isinstance(val, dict):
        sec = float(val.get("seconds") or 0.0)
        nanos = float(val.get("nanos") or 0.0)
        return sec + nanos * 1e-9
    s = str(val).strip()
    if s.endswith("s"):
        s = s[:-1]
    try:
        return float(s)
    except ValueError:
        return 0.0


def _extract_speech_context_phrases(tts_text: str, max_phrases: int = 120) -> list[str]:
    """Extract technical terms, numbers, acronyms, and compounds from tts_text for Cloud STT speechContexts."""
    seen: set[str] = set()
    phrases: list[str] = []

    def _add(p: str) -> None:
        clean = p.strip()
        if not clean or len(clean) > 80:
            return
        key = clean.lower()
        if key not in seen:
            seen.add(key)
            phrases.append(clean)

    tokens = STT_WORD_RE.findall(tts_text or "")
    for i, tok in enumerate(tokens):
        is_special = (
            any(ch.isdigit() for ch in tok)
            or "-" in tok
            or (len(tok) >= 2 and any(ch.isupper() for ch in tok[1:]))
            or (tok.isupper() and len(tok) >= 2)
            or (i > 0 and tok[0].isupper())
            or len(tok) >= 9
        )
        if is_special:
            _add(tok)
            if i + 1 < len(tokens) and len(phrases) < max_phrases:
                nxt = tokens[i + 1]
                if any(ch.isdigit() for ch in nxt) or nxt[0].isupper() or "-" in nxt:
                    _add(f"{tok} {nxt}")
        if len(phrases) >= max_phrases:
            break
    return phrases[:max_phrases]


def _wav_duration_and_slice_16k_linear16(
    wav_path: Path,
    start_s: float = 0.0,
    end_s: float | None = None,
    *,
    ffmpeg: str = "ffmpeg",
) -> tuple[bytes, int, float]:
    """Slice [start_s, end_s] from wav_path as 16kHz mono 16-bit LINEAR16 PCM bytes; returns (pcm, 16000, total_dur_s)."""
    with wave.open(str(wav_path), "rb") as wf:
        ch = wf.getnchannels()
        sw = wf.getsampwidth()
        sr = wf.getframerate()
        n_frames = wf.getnframes()
        total_dur_s = n_frames / float(max(1, sr))
        s0 = max(0.0, float(start_s))
        s1 = total_dur_s if end_s is None else min(total_dur_s, float(end_s))
        if s1 <= s0:
            return b"", 16000, total_dur_s
        if ch == 1 and sw == 2 and sr == 16000:
            f0 = max(0, min(n_frames, int(round(s0 * sr))))
            f1 = max(f0, min(n_frames, int(round(s1 * sr))))
            wf.setpos(f0)
            return wf.readframes(f1 - f0), 16000, total_dur_s

    span_s = max(0.01, s1 - s0)
    try:
        pcm = subprocess.check_output(
            [
                ffmpeg,
                "-v", "error",
                "-nostdin",
                "-ss", f"{s0:.4f}",
                "-t", f"{span_s:.4f}",
                "-i", str(wav_path),
                "-ar", "16000",
                "-ac", "1",
                "-f", "s16le",
                "-c:a", "pcm_s16le",
                "pipe:1",
            ]
        )
        return pcm, 16000, total_dur_s
    except Exception:
        # Pure-stdlib fallback when ffmpeg is unavailable in minimal test environments
        with wave.open(str(wav_path), "rb") as wf:
            ch = wf.getnchannels()
            sw = wf.getsampwidth()
            sr = wf.getframerate()
            n_frames = wf.getnframes()
            if sw != 2:
                raise ValueError(f"仅支持 16-bit PCM WAV，收到 sampwidth={sw}: {wav_path}")
            f0 = max(0, min(n_frames, int(round(s0 * sr))))
            f1 = max(f0, min(n_frames, int(round(s1 * sr))))
            wf.setpos(f0)
            raw = wf.readframes(f1 - f0)
        samples = struct.unpack(f"<{len(raw) // 2}h", raw)
        mono = samples[::ch] if ch > 1 else samples
        if sr == 16000:
            out_samples = mono
        else:
            ratio = sr / 16000.0
            out_len = max(1, int(round(len(mono) / ratio)))
            out_samples = [mono[min(len(mono) - 1, int(round(i * ratio)))] for i in range(out_len)]
        return struct.pack(f"<{len(out_samples)}h", *out_samples), 16000, total_dur_s


def call_gcp_stt_recognize(
    pcm_16k: bytes,
    *,
    sample_rate_hz: int = 16000,
    phrases: list[str] | None = None,
    project: str | None = None,
    token_provider=None,
    language_code: str = "en-US",
    model: str = DEFAULT_STT_MODEL,
    retries: int = 4,
    timeout: int = 90,
    http_post_fn=None,
) -> list[dict]:
    """Call Google Cloud Speech-to-Text v1 speech:recognize with word timestamps and cached OAuth token."""
    if not pcm_16k:
        return []
    cfg: dict = {
        "encoding": "LINEAR16",
        "sampleRateHertz": int(sample_rate_hz),
        "languageCode": language_code,
        "model": model,
        "enableWordTimeOffsets": True,
        "enableAutomaticPunctuation": True,
    }
    if phrases:
        cfg["speechContexts"] = [{"phrases": list(phrases)[:500], "boost": 10.0}]
    payload = {
        "config": cfg,
        "audio": {"content": base64.b64encode(pcm_16k).decode("ascii")},
    }
    body = json.dumps(payload).encode("utf-8")

    data = None
    force_refresh = False
    last_err = None
    for attempt in range(1, retries + 1):
        headers = {"Content-Type": "application/json"}
        if token_provider is not None:
            headers["Authorization"] = f"Bearer {token_provider.get(force_refresh=force_refresh)}"
        if project:
            headers["x-goog-user-project"] = str(project).strip()
        force_refresh = False
        try:
            if http_post_fn is not None:
                data = http_post_fn(STT_RECOGNIZE_URL, payload, headers)
            else:
                req = urllib.request.Request(STT_RECOGNIZE_URL, data=body, headers=headers, method="POST")
                with urllib.request.urlopen(req, timeout=timeout) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
            break
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError) as e:
            last_err = e
            detail = ""
            wait_s = 1.5 * attempt
            if isinstance(e, urllib.error.HTTPError):
                try:
                    detail = e.read().decode("utf-8", errors="replace")[:400]
                except Exception:
                    detail = ""
                if e.code == 401 and token_provider is not None and attempt < retries:
                    force_refresh = True
                    wait_s = 0.5
                elif e.code in (400, 401, 402, 403, 404):
                    raise RuntimeError(f"Cloud STT API error ({e.code}): {detail}") from e
                elif e.code == 429:
                    wait_s = parse_retry_delay(detail)
            if attempt < retries:
                time.sleep(wait_s)
            else:
                raise RuntimeError(f"Cloud STT failed after {retries} retries: {last_err} {detail}") from last_err

    words_out: list[dict] = []
    for result in (data or {}).get("results") or []:
        alts = result.get("alternatives") or []
        if not alts:
            continue
        for w in alts[0].get("words") or []:
            tok = str(w.get("word") or "").replace("\u2581", "").strip()
            if not tok:
                continue
            t0 = _parse_gcp_duration_s(w.get("startTime"))
            t1 = _parse_gcp_duration_s(w.get("endTime"))
            if t1 < t0:
                t1 = t0
            words_out.append({"word": tok, "start_s": t0, "end_s": t1})
    return words_out


def _merge_stt_word_streams(existing: list[dict], incoming: list[dict]) -> list[dict]:
    """Merge chronologically overlapping STT word lists, deduplicating overlap boundaries cleanly."""
    if not existing:
        return list(incoming)
    if not incoming:
        return list(existing)
    merged = list(existing)
    prev_last_end = merged[-1]["end_s"]
    tail_window = merged[-6:]
    for item in incoming:
        mid = 0.5 * (item["start_s"] + item["end_s"])
        if mid <= prev_last_end - 0.08:
            continue
        norm_in = _norm_stt_token(item["word"])
        is_dup = False
        for prev in tail_window:
            if (
                norm_in
                and norm_in == _norm_stt_token(prev["word"])
                and abs(item["start_s"] - prev["start_s"]) <= 0.35
            ):
                is_dup = True
                break
        if is_dup:
            continue
        rec = dict(item)
        if rec["start_s"] < merged[-1]["start_s"]:
            rec["start_s"] = merged[-1]["start_s"]
            rec["end_s"] = max(rec["start_s"], rec["end_s"])
        merged.append(rec)
        tail_window = merged[-6:]
    return merged


def _find_next_speech_onset_s(env: list[float], after_s: float, fps: int = 60, thresh: float = 0.045) -> float | None:
    if not env:
        return None
    start_f = max(0, int(round(after_s * fps)))
    for f in range(start_f, len(env)):
        if env[f] >= thresh:
            return f / float(fps)
    return None


def transcribe_wav_gcp_stt(
    wav_path: Path,
    *,
    phrases: list[str] | None = None,
    project: str | None = None,
    token_provider=None,
    env: list[float] | None = None,
    fps: int = 60,
    max_chunk_s: float = 54.0,
    overlap_s: float = 0.40,
    start_s: float = 0.0,
    end_s: float | None = None,
    language_code: str = "en-US",
    model: str = DEFAULT_STT_MODEL,
    stt_call_fn=None,
) -> list[dict]:
    """Transcribe WAV (or [start_s, end_s] subrange) via Cloud STT with automatic tail continuation past pauses."""
    with wave.open(str(wav_path), "rb") as wf:
        total_dur_s = wf.getnframes() / float(max(1, wf.getframerate()))
    range_start = max(0.0, float(start_s))
    range_end = total_dur_s if end_s is None else min(total_dur_s, float(end_s))
    if range_end <= range_start + 0.02:
        return []

    if env is None:
        env = extract_speech_envelope(wav_path, fps=fps)
    if env:
        end_idx_cap = min(len(env), int(round(range_end * fps)))
        start_idx_cap = max(0, int(round(range_start * fps)))
        sub_env = env[start_idx_cap:end_idx_cap]
        local_end_f = detect_speech_end_frame(sub_env, fps=fps) if sub_env else 0
        acoustic_end_s = min(range_end, range_start + (local_end_f / float(fps))) if any(v >= 0.045 for v in sub_env) else range_start
    else:
        acoustic_end_s = range_end

    if acoustic_end_s <= range_start + 0.05:
        return []

    def _call(pcm: bytes, sr_hz: int) -> list[dict]:
        if stt_call_fn is not None:
            try:
                sig = inspect.signature(stt_call_fn)
                if "language_code" in sig.parameters or any(
                    p.kind == inspect.Parameter.VAR_KEYWORD for p in sig.parameters.values()
                ):
                    return stt_call_fn(pcm, sr_hz, phrases=phrases, language_code=language_code)
            except (TypeError, ValueError):
                pass
            return stt_call_fn(pcm, sr_hz, phrases=phrases)
        return call_gcp_stt_recognize(
            pcm,
            sample_rate_hz=sr_hz,
            phrases=phrases,
            project=project,
            token_provider=token_provider,
            language_code=language_code,
            model=model,
        )

    collected: list[dict] = []
    cursor_s = range_start
    max_iters = max(6, int(math.ceil((range_end - range_start) / 8.0)) + 4)

    for _ in range(max_iters):
        if cursor_s >= acoustic_end_s - 0.25 or cursor_s >= range_end - 0.15:
            break
        win_end_s = min(range_end, cursor_s + max_chunk_s)
        pcm, sr_hz, _ = _wav_duration_and_slice_16k_linear16(wav_path, cursor_s, win_end_s)
        if not pcm:
            break
        raw_words = _call(pcm, sr_hz)
        shifted = [
            {
                "word": w["word"],
                "start_s": round(float(w["start_s"]) + cursor_s, 4),
                "end_s": round(float(w["end_s"]) + cursor_s, 4),
            }
            for w in raw_words
            if str(w.get("word") or "").strip()
        ]
        prev_last_end = collected[-1]["end_s"] if collected else range_start
        collected = _merge_stt_word_streams(collected, shifted)
        new_last_end = collected[-1]["end_s"] if collected else prev_last_end

        # Full coverage check: reached end of requested range AND within 1.8s of acoustic_end_s
        if win_end_s >= range_end - 0.05 and new_last_end >= acoustic_end_s - 1.8:
            break

        if new_last_end > prev_last_end + 0.15:
            # Advance to overlap right before last heard word (handles both >54s chunking and early pause stop)
            next_cursor = max(cursor_s + 0.5, new_last_end - overlap_s)
            if win_end_s < range_end - 0.05 and new_last_end >= win_end_s - 1.2:
                next_cursor = max(cursor_s + 1.0, win_end_s - overlap_s)
            cursor_s = next_cursor
        else:
            # STT stalled (e.g., long silence pause at start of window): jump to next real speech onset in envelope
            search_from = max(cursor_s + 1.2, prev_last_end + 0.35)
            nxt_onset = _find_next_speech_onset_s(env, search_from, fps=fps)
            if nxt_onset is None or nxt_onset >= acoustic_end_s - 0.2:
                break
            next_cursor = max(cursor_s + 1.0, nxt_onset - 0.25)
            if next_cursor <= cursor_s + 0.05:
                break
            cursor_s = next_cursor

    return collected


def transcribe_long_wav_gcp_stt(
    wav_path: Path,
    *,
    phrases: list[str] | None = None,
    project: str | None = None,
    token_provider=None,
    env: list[float] | None = None,
    fps: int = 60,
    window_s: float = 50.0,
    overlap_s: float = 2.0,
    workers: int = 4,
    language_code: str = "en-US",
    model: str = DEFAULT_STT_MODEL,
    stt_call_fn=None,
) -> list[dict]:
    """Transcribe a multi-minute act WAV concurrently in overlapping <=50s windows with per-window tail continuation."""
    with wave.open(str(wav_path), "rb") as wf:
        total_dur_s = wf.getnframes() / float(max(1, wf.getframerate()))
    if env is None:
        env = extract_speech_envelope(wav_path, fps=fps)
    if total_dur_s <= window_s + 2.0:
        return transcribe_wav_gcp_stt(
            wav_path,
            phrases=phrases,
            project=project,
            token_provider=token_provider,
            env=env,
            fps=fps,
            max_chunk_s=window_s,
            overlap_s=min(overlap_s, 0.5),
            language_code=language_code,
            model=model,
            stt_call_fn=stt_call_fn,
        )

    step_s = max(10.0, window_s - overlap_s)
    windows: list[tuple[float, float]] = []
    cur = 0.0
    while cur < total_dur_s - 0.1:
        end = min(total_dur_s, cur + window_s)
        windows.append((cur, end))
        if end >= total_dur_s - 0.05:
            break
        cur += step_s

    def _run_win(bounds: tuple[float, float]) -> list[dict]:
        w0, w1 = bounds
        return transcribe_wav_gcp_stt(
            wav_path,
            phrases=phrases,
            project=project,
            token_provider=token_provider,
            env=env,
            fps=fps,
            max_chunk_s=window_s,
            overlap_s=0.45,
            start_s=w0,
            end_s=w1,
            language_code=language_code,
            model=model,
            stt_call_fn=stt_call_fn,
        )

    pool_n = max(1, min(int(workers or 1), len(windows)))
    if pool_n > 1 and stt_call_fn is None:
        with ThreadPoolExecutor(max_workers=pool_n) as pool:
            win_results = list(pool.map(_run_win, windows))
    else:
        win_results = [_run_win(w) for w in windows]

    merged: list[dict] = []
    for chunk_words in win_results:
        merged = _merge_stt_word_streams(merged, chunk_words)
    return merged


def _word_pair_score(t_norm: str, s_norm: str) -> float:
    if not t_norm or not s_norm:
        return -1.0
    if t_norm == s_norm:
        return 3.0
    if _DIGIT_TO_WORD.get(t_norm) == s_norm or _WORD_TO_DIGIT.get(t_norm) == s_norm:
        return 2.8
    if _DIGIT_TO_ZH.get(t_norm) == s_norm or _ZH_TO_DIGIT.get(t_norm) == s_norm:
        return 2.8
    if (t_norm == "2" and s_norm == "两") or (t_norm == "两" and s_norm == "2"):
        return 2.8
    lt, ls = len(t_norm), len(s_norm)
    if lt == 1 and ls == 1 and HAN_RE.fullmatch(t_norm) and HAN_RE.fullmatch(s_norm):
        return -1.2
    if lt >= 3 and ls >= 3 and (t_norm in s_norm or s_norm in t_norm):
        return 2.0
    # Fast reject before SequenceMatcher for whole-act DP speed
    max_len = lt if lt >= ls else ls
    if abs(lt - ls) > max(2, int(max_len * 0.45)):
        return -1.2
    if lt >= 3 and ls >= 3 and t_norm[0] != s_norm[0] and t_norm[-1] != s_norm[-1]:
        return -1.2
    ratio = difflib.SequenceMatcher(None, t_norm, s_norm).ratio()
    if ratio >= 0.72:
        return 2.5 * ratio
    if ratio >= 0.55 and t_norm[0] == s_norm[0]:
        return 1.0 * ratio
    return -1.2


def _multi_stt_match_score(tts_tok: str, tts_forms: list[list[str]], stt_norms: list[str]) -> float | None:
    """Return alignment reward if one tts token matches 2..4 consecutive STT tokens, else None."""
    k = len(stt_norms)
    if k < 2:
        return None
    for form in tts_forms:
        if len(form) == k:
            pair_scores = [_word_pair_score(f, s) for f, s in zip(form, stt_norms)]
            if all(sc >= 1.4 for sc in pair_scores):
                return 2.8 + 0.85 * (k - 1)
    joined_s = "".join(stt_norms)
    t_norm = _norm_stt_token(tts_tok)
    if joined_s and t_norm:
        if joined_s == t_norm:
            return 2.9 + 0.85 * (k - 1)
        ratio = difflib.SequenceMatcher(None, t_norm, joined_s).ratio()
        if ratio >= 0.80:
            return 2.4 * ratio + 0.75 * (k - 1)
    return None


def align_stt_words_to_tts(
    tts_words: list[str],
    stt_words: list[dict],
    frames: int,
    *,
    env: list[float] | None = None,
    fps: int = 60,
) -> list[dict]:
    """Monotonically align STT word timestamps to every TTS word via Needleman-Wunsch DP + energy interpolation."""
    n = len(tts_words)
    if n == 0:
        return []
    frames = max(1, int(frames))
    dur_s = frames / float(fps)

    # Cumulative speech-energy map for high-accuracy interpolation of unanchored transition words
    if env:
        eff_env = (env + [0.0] * frames)[:frames] if len(env) < frames else env[:frames]
        onset_f = detect_speech_onset_frame(eff_env, fps=fps)
        acoustic_end_f = detect_speech_end_frame(eff_env, fps=fps)
    else:
        eff_env = []
        onset_f = 0
        acoustic_end_f = frames - 1

    if eff_env and any(v > 0.02 for v in eff_env):
        e_weights = [0.05 + (min(1.0, v * 2.5) ** 0.7) for v in eff_env]
    else:
        e_weights = [1.0] * frames
    cum_e = [0.0]
    for w in e_weights:
        cum_e.append(cum_e[-1] + w)

    def _interp_frame(f_lo: int, f_hi: int, frac: float) -> int:
        lo = max(0, min(frames - 1, int(f_lo)))
        hi = max(lo, min(frames, int(f_hi)))
        if hi <= lo:
            return lo
        e0 = cum_e[lo]
        e1 = cum_e[hi]
        span = e1 - e0
        if span <= 1e-9:
            return max(lo, min(hi, int(round(lo + (hi - lo) * frac))))
        target = e0 + max(0.0, min(1.0, frac)) * span
        a, b = lo, hi
        while a < b:
            mid = (a + b) // 2
            if cum_e[mid] < target:
                a = mid + 1
            else:
                b = mid
        return max(lo, min(hi, a))

    if stt_words and any(HAN_RE.search(w or "") for w in tts_words):
        stt_words = _expand_stt_words_for_zh(stt_words)

    m = len(stt_words)
    anchors: list[tuple[float, float] | None] = [None] * n

    if m > 0:
        tts_norm = [_norm_stt_token(w) for w in tts_words]
        tts_forms = [_expand_spoken_forms(w) for w in tts_words]
        stt_norm = [_norm_stt_token(w.get("word", "")) for w in stt_words]

        gap_tts = -0.55
        gap_stt = -0.50
        neg_inf = -1e18
        dp = [[neg_inf] * (m + 1) for _ in range(n + 1)]
        bt = [[(0, 0)] * (m + 1) for _ in range(n + 1)]
        dp[0][0] = 0.0
        for i in range(1, n + 1):
            dp[i][0] = i * gap_tts
            bt[i][0] = (1, 0)
        for j in range(1, m + 1):
            dp[0][j] = j * gap_stt
            bt[0][j] = (0, 1)

        use_band = (n > 200 and m > 200)
        band = max(160, abs(n - m) + int(0.30 * max(n, m))) if use_band else m + 1
        ratio_nm = m / float(max(1, n))

        for i in range(1, n + 1):
            ti = tts_norm[i - 1]
            t_raw = tts_words[i - 1]
            t_f = tts_forms[i - 1]
            row_dp = dp[i]
            prev_dp = dp[i - 1]
            row_bt = bt[i]
            if use_band:
                center = int(round(i * ratio_nm))
                j_lo = max(1, center - band)
                j_hi = min(m, center + band)
            else:
                j_lo, j_hi = 1, m
            for j in range(j_lo, j_hi + 1):
                # 1) Skip TTS word
                best = prev_dp[j] + gap_tts
                move = (1, 0)
                # 2) Skip STT word
                cand = row_dp[j - 1] + gap_stt
                if cand > best:
                    best = cand
                    move = (0, 1)
                # 3) 1-to-1 match/sub
                sc11 = _word_pair_score(ti, stt_norm[j - 1])
                cand = prev_dp[j - 1] + sc11
                if cand > best:
                    best = cand
                    move = (1, 1)
                # 4) 1 TTS token -> 2..4 STT tokens (e.g., 950DT -> "950" "DT", 0.13 -> "zero" "point" "one" "three")
                max_k = min(4, j)
                if max_k >= 2 and (len(t_f) > 1 or any(ch.isdigit() for ch in t_raw) or "-" in t_raw):
                    for k in range(2, max_k + 1):
                        sc1k = _multi_stt_match_score(t_raw, t_f, stt_norm[j - k : j])
                        if sc1k is not None:
                            cand = prev_dp[j - k] + sc1k
                            if cand > best:
                                best = cand
                                move = (1, k)
                # 5) 2 TTS tokens -> 1 STT token (e.g., "MiniMax" + "M4" -> "minimaxm4")
                if i >= 2:
                    joined_t = tts_norm[i - 2] + ti
                    if joined_t and joined_t == stt_norm[j - 1]:
                        cand = dp[i - 2][j - 1] + 3.4
                        if cand > best:
                            best = cand
                            move = (2, 1)
                row_dp[j] = best
                row_bt[j] = move

        # Traceback
        i, j = n, m
        while i > 0 or j > 0:
            di, dj = bt[i][j]
            if di == 1 and dj >= 1:
                if dj == 1:
                    sc = _word_pair_score(tts_norm[i - 1], stt_norm[j - 1])
                    if sc > 0.0:
                        anchors[i - 1] = (float(stt_words[j - 1]["start_s"]), float(stt_words[j - 1]["end_s"]))
                else:
                    s0 = float(stt_words[j - dj]["start_s"])
                    s1 = float(stt_words[j - 1]["end_s"])
                    anchors[i - 1] = (s0, max(s0, s1))
            elif di == 2 and dj == 1:
                s0 = float(stt_words[j - 1]["start_s"])
                s1 = float(stt_words[j - 1]["end_s"])
                sm = 0.5 * (s0 + s1)
                anchors[i - 2] = (s0, sm)
                anchors[i - 1] = (sm, max(sm, s1))
            i -= di
            j -= dj

    # Convert anchors to 60fps frames and interpolate unanchored spans via speech energy
    spans_f: list[tuple[int, int] | None] = []
    for anc in anchors:
        if anc is None:
            spans_f.append(None)
        else:
            f0 = max(0, min(frames - 1, int(round(anc[0] * fps))))
            f1 = max(f0, min(frames, int(round(anc[1] * fps))))
            spans_f.append((f0, f1))

    # Fill missing intervals between anchored words
    idx = 0
    while idx < n:
        if spans_f[idx] is not None:
            idx += 1
            continue
        run_start = idx
        while idx < n and spans_f[idx] is None:
            idx += 1
        run_end = idx  # exclusive
        if run_start == 0:
            lo_f = onset_f
        else:
            prev_pair = spans_f[run_start - 1]
            lo_f = prev_pair[1] if prev_pair is not None else onset_f
        if run_end == n:
            hi_f = max(lo_f, acoustic_end_f if acoustic_end_f > lo_f else frames)
        else:
            next_pair = spans_f[run_end]
            hi_f = max(lo_f, next_pair[0] if next_pair is not None else frames)

        weights = [_syllable_weight(tts_words[k]) for k in range(run_start, run_end)]
        w_sum = sum(weights) or 1.0
        acc = 0.0
        for k, wt in zip(range(run_start, run_end), weights):
            f0 = _interp_frame(lo_f, hi_f, acc / w_sum)
            acc += wt
            f1 = _interp_frame(lo_f, hi_f, acc / w_sum)
            spans_f[k] = (f0, max(f0, f1))

    # Enforce strict monotonicity and build output records
    out: list[dict] = []
    prev_start = 0
    for k, word in enumerate(tts_words):
        f0, f1 = spans_f[k] or (prev_start, prev_start)
        if f0 < prev_start:
            f0 = prev_start
        f0 = max(0, min(frames - 1, f0))
        f1 = max(f0, min(frames, f1))
        out.append({
            "word": word,
            "frame": f0,
            "end_frame": f1,
            "anchored": anchors[k] is not None,
        })
        prev_start = f0
    return out


def _fallback_map_zh_chunks_to_en_words(
    tts_words_with_punct: list[tuple[str, str]],
    zh_chunks: list[str],
) -> list[tuple[int, int]]:
    """Deterministic text-only EN->ZH word-span mapper locked to sentence boundaries when LLM is unavailable."""
    n = len(tts_words_with_punct)
    m = len(zh_chunks)
    if m == 0:
        return []
    if n <= 1:
        return [(0, 0)] * m
    if m == 1:
        return [(0, n - 1)]

    # Group English words into sentence spans [(w0, w1), ...]
    en_sents: list[tuple[int, int]] = []
    s_start = 0
    for i, (_, punct) in enumerate(tts_words_with_punct):
        if any(ch in punct for ch in ".!?"):
            en_sents.append((s_start, i))
            s_start = i + 1
    if s_start < n:
        en_sents.append((s_start, n - 1))

    # Group Chinese chunks into sentence spans [(c0, c1), ...]
    zh_sents: list[tuple[int, int]] = []
    c_start = 0
    for j, ch in enumerate(zh_chunks):
        if ch.rstrip().endswith(("。", "！", "？")):
            zh_sents.append((c_start, j))
            c_start = j + 1
    if c_start < m:
        zh_sents.append((c_start, m - 1))

    def _distribute_range(c_lo: int, c_hi: int, w_lo: int, w_hi: int) -> list[tuple[int, int]]:
        k_chunks = c_hi - c_lo + 1
        n_words = w_hi - w_lo + 1
        if k_chunks == 1:
            return [(w_lo, w_hi)]
        weights = [max(1.0, display_width_units(zh_chunks[idx])) for idx in range(c_lo, c_hi + 1)]
        w_sum = sum(weights) or 1.0
        res: list[tuple[int, int]] = []
        acc = 0.0
        cur_w = w_lo
        for step_i, wt in enumerate(weights):
            acc += wt
            if step_i == k_chunks - 1:
                end_w = w_hi
            else:
                target_end = w_lo + int(round(n_words * (acc / w_sum))) - 1
                rem_chunks = k_chunks - 1 - step_i
                max_end = max(cur_w, w_hi - rem_chunks) if n_words >= k_chunks else w_hi
                end_w = max(cur_w, min(max_end, target_end))
            res.append((cur_w, end_w))
            cur_w = min(w_hi, end_w + 1) if end_w < w_hi else w_hi
        return res

    if len(en_sents) == len(zh_sents) and len(en_sents) > 0:
        out: list[tuple[int, int]] = []
        for (c0, c1), (w0, w1) in zip(zh_sents, en_sents):
            out.extend(_distribute_range(c0, c1, w0, w1))
        return out
    return _distribute_range(0, m - 1, 0, n - 1)


def map_zh_chunks_to_en_words(
    tts_text: str,
    tts_words_with_punct: list[tuple[str, str]],
    zh_chunks: list[str],
    *,
    api_key: str | None = None,
    model: str | None = None,
    backend: str = DEFAULT_BACKEND,
    project: str | None = None,
    location: str = DEFAULT_VERTEX_LOCATION,
    token_provider=None,
    retries: int = 4,
    text_call_fn=None,
) -> tuple[list[tuple[int, int]], bool]:
    """Stage 2: Pure-text EN->ZH semantic word-index mapping (zero audio, zero stopwatch drift).

    Returns (word_spans, used_llm).
    """
    n = len(tts_words_with_punct)
    m = len(zh_chunks)
    if m == 0:
        return [], False
    if m == 1:
        return [(0, max(0, n - 1))], False
    if n <= 1:
        return [(0, 0)] * m, False

    has_auth = bool(text_call_fn is not None or token_provider is not None or api_key)
    if not has_auth:
        return _fallback_map_zh_chunks_to_en_words(tts_words_with_punct, zh_chunks), False

    eff_model = resolve_default_gemini_model(backend, model)
    indexed_en = " ".join(f"[{i}]{w}{p}" for i, (w, p) in enumerate(tts_words_with_punct))
    indexed_zh = "\n".join(f"  {j}: {ch}" for j, ch in enumerate(zh_chunks))
    prompt = (
        "You are a precision English-to-Chinese bilingual subtitle aligner.\n"
        "You are given ONLY text (no audio). Map each Chinese subtitle chunk to the exact contiguous "
        f"inclusive range of English word indices [start_en_word, end_en_word] within 0..{n - 1}.\n\n"
        f"Indexed English words (0..{n - 1}):\n{indexed_en}\n\n"
        f"Verbatim Chinese subtitle chunks (0..{m - 1}):\n{indexed_zh}\n\n"
        "STRICT RULES:\n"
        f"1. Output JSON ONLY: {{\"segments\": [{{\"idx\": 0, \"start_en_word\": 0, \"end_en_word\": ...}}, ...]}} for EVERY idx 0..{m - 1}.\n"
        f"2. Ranges must be strictly monotonic and cover 0..{n - 1} completely: "
        f"segments[0].start_en_word == 0, segments[{m - 1}].end_en_word == {n - 1}, "
        "and for each i > 0: segments[i].start_en_word == segments[i-1].end_en_word + 1 "
        "(only if a single English phrase is split across 2 Chinese chunks may start_en_word == prev end_en_word).\n"
        "3. If one Chinese chunk translates TWO English comma clauses combined, set end_en_word to the LAST word "
        "of the SECOND English clause — NEVER stop at the first comma.\n"
        "4. If Chinese reverses local clause order inside a single English sentence, keep those Chinese chunks "
        "aligned strictly within that same English sentence without bleeding into the next English sentence.\n"
        "5. Every sentence boundary (. ? ! <-> 。 ？ ！) must align strictly to its matching sentence's final word.\n"
        "Return strict valid JSON only, no markdown fences."
    )

    try:
        if text_call_fn is not None:
            parsed = text_call_fn(prompt)
        else:
            url = build_generate_content_url(eff_model, backend=backend, project=project, location=location)
            gen_cfg: dict = {"responseMimeType": "application/json", "temperature": 0.0}
            if str(eff_model or "").startswith("gemini-3"):
                gen_cfg["thinkingConfig"] = {"thinkingLevel": "LOW"}
            payload = {
                "contents": [{"role": "user", "parts": [{"text": prompt}]}],
                "generationConfig": gen_cfg,
            }
            body = json.dumps(payload).encode("utf-8")
            data = None
            force_refresh = False
            last_err = None
            for attempt in range(1, retries + 1):
                headers = build_auth_headers(
                    backend=backend,
                    api_key=api_key,
                    token_provider=token_provider,
                    force_refresh=force_refresh,
                )
                force_refresh = False
                req = urllib.request.Request(url, data=body, headers=headers, method="POST")
                try:
                    with urllib.request.urlopen(req, timeout=60) as resp:
                        data = json.loads(resp.read().decode("utf-8"))
                    break
                except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError) as e:
                    last_err = e
                    detail = ""
                    wait_s = 1.5 * attempt
                    if isinstance(e, urllib.error.HTTPError):
                        try:
                            detail = e.read().decode("utf-8", errors="replace")[:400]
                        except Exception:
                            detail = ""
                        if e.code == 401 and backend == "vertex" and token_provider is not None and attempt < retries:
                            force_refresh = True
                            wait_s = 0.5
                        elif e.code in (400, 401, 402, 403, 404):
                            raise RuntimeError(f"Gemini text map API error ({e.code}): {detail}") from e
                        elif e.code == 429:
                            wait_s = parse_retry_delay(detail)
                    if attempt < retries:
                        time.sleep(wait_s)
                    else:
                        raise RuntimeError(f"Gemini text map failed: {last_err} {detail}") from last_err

            parts = data["candidates"][0]["content"].get("parts", [])
            text_parts = [p.get("text", "") for p in parts if not p.get("thought") and p.get("text")]
            raw_txt = (text_parts[-1] if text_parts else parts[0]["text"]).strip()
            if raw_txt.startswith("```"):
                raw_txt = re.sub(r"^```[a-zA-Z]*\n|\n```$", "", raw_txt).strip()
            parsed = json.loads(raw_txt)

        if isinstance(parsed, list):
            segs = parsed
        elif isinstance(parsed, dict):
            segs = parsed.get("segments") or []
        else:
            segs = []

        by_idx: dict[int, tuple[int, int]] = {}
        for item in segs:
            if not isinstance(item, dict):
                continue
            try:
                idx = int(item["idx"])
                s_w = int(item["start_en_word"])
                e_w = int(item["end_en_word"])
                if 0 <= idx < m:
                    s_w = max(0, min(n - 1, s_w))
                    e_w = max(s_w, min(n - 1, e_w))
                    by_idx[idx] = (s_w, e_w)
            except (KeyError, TypeError, ValueError):
                continue

        if len(by_idx) != m:
            raise ValueError(f"LLM returned {len(by_idx)}/{m} segments")

        # Enforce strict monotonic contiguous coverage over 0..N-1
        spans: list[tuple[int, int]] = []
        prev_end = -1
        for i in range(m):
            s_w, e_w = by_idx[i]
            if i == 0:
                s_w = 0
            else:
                if s_w < prev_end:
                    s_w = min(n - 1, prev_end)
                elif s_w > prev_end + 1:
                    s_w = min(n - 1, prev_end + 1)
            if e_w < s_w:
                e_w = s_w
            if i == m - 1:
                e_w = n - 1
            spans.append((s_w, e_w))
            prev_end = e_w
        return spans, True
    except Exception as exc:
        print(f"[cloud_align] Stage-2 text map fallback to deterministic sentence map: {exc}", file=sys.stderr)
        return _fallback_map_zh_chunks_to_en_words(tts_words_with_punct, zh_chunks), False


def build_sub_windows_from_word_map(
    sub_text: str,
    zh_chunks: list[str],
    word_spans: list[tuple[int, int]],
    aligned_words: list[dict],
    frames: int,
    *,
    env: list[float] | None = None,
    fps: int = 60,
    snap_window_s: float = 0.45,
) -> tuple[list[list], int]:
    """Stage 3: Convert EN->ZH word spans + STT word frames into silence-valley-snapped 60fps sub_windows."""
    frames = max(1, int(frames))
    m = len(zh_chunks)
    if m == 0:
        return [], 0

    acoustic_onset_f = detect_speech_onset_frame(env, fps=fps) if env else 0
    if aligned_words:
        first_w_f = int(aligned_words[0].get("frame", 0))
        if acoustic_onset_f > 0 and abs(first_w_f - acoustic_onset_f) > int(0.45 * fps):
            onset_f = acoustic_onset_f
        else:
            onset_f = max(0, min(int(1.2 * fps), max(0, first_w_f - 2)))
    else:
        onset_f = acoustic_onset_f
    onset_f = max(0, min(max(0, frames - m), onset_f))

    if m == 1:
        return [[onset_f, frames, zh_chunks[0]]], onset_f

    acoustic_pauses = extract_acoustic_pauses(env, fps=fps, min_pause_s=0.14) if env else []
    pause_mids_f = [int(round(sm * fps)) for _, _, sm in acoustic_pauses]
    snap_max_f = int(round(snap_window_s * fps))
    n_words = len(aligned_words)

    def _word_start(idx: int) -> int:
        if not aligned_words:
            return onset_f
        w = aligned_words[max(0, min(n_words - 1, idx))]
        return int(w.get("frame", 0))

    def _word_end(idx: int) -> int:
        if not aligned_words:
            return frames
        w = aligned_words[max(0, min(n_words - 1, idx))]
        return int(w.get("end_frame", w.get("frame", 0)))

    # Compute raw boundary frames for boundaries i = 0..m-2
    raw_boundaries: list[int] = [0] * (m - 1)
    i = 0
    while i < m - 1:
        s_i, e_i = word_spans[i]
        s_next, _ = word_spans[i + 1]
        if e_i < s_next:
            w_end_f = _word_end(e_i)
            w_next_f = _word_start(s_next)
            raw_boundaries[i] = int(round(0.5 * (w_end_f + w_next_f)))
            i += 1
        else:
            # Group contiguous chunks sharing overlapping English word spans and split proportionally by display width
            g_start = i
            g_end = i + 1
            while g_end < m - 1 and word_spans[g_end][1] >= word_spans[g_end + 1][0]:
                g_end += 1
            f_lo = _word_start(word_spans[g_start][0])
            f_hi = _word_end(word_spans[g_end][1])
            if g_end < m - 1 and word_spans[g_end][1] < word_spans[g_end + 1][0]:
                f_hi = int(round(0.5 * (f_hi + _word_start(word_spans[g_end + 1][0]))))
            weights = [max(1.0, display_width_units(zh_chunks[k])) for k in range(g_start, g_end + 1)]
            w_sum = sum(weights) or 1.0
            acc = 0.0
            for k in range(g_start, g_end):
                acc += weights[k - g_start]
                raw_boundaries[k] = int(round(f_lo + (f_hi - f_lo) * (acc / w_sum)))
            if g_end < m - 1:
                raw_boundaries[g_end] = f_hi
            i = g_end + 1

    # Snap each boundary within ±snap_window_s to nearest real acoustic pause midpoint
    used_pauses: set[int] = set()
    sub_windows: list[list] = []
    cursor = onset_f
    for b_idx in range(m - 1):
        f0 = cursor
        raw_end = raw_boundaries[b_idx]
        s_i, e_i = word_spans[b_idx]
        s_next, _ = word_spans[b_idx + 1]
        if pause_mids_f and e_i < s_next:
            # Prefer silence valleys lying near the exact word gap, bounded by neighboring words
            guard_lo = max(f0 + 12, _word_start(e_i))
            guard_hi = min(frames - (m - 1 - b_idx) * 12, max(raw_end + snap_max_f, _word_end(s_next)))
            cands = [
                pf for pf in pause_mids_f
                if pf not in used_pauses
                and abs(pf - raw_end) <= snap_max_f
                and guard_lo <= pf <= guard_hi
            ]
            if cands:
                best_pf = min(cands, key=lambda pf: abs(pf - raw_end))
                raw_end = best_pf
                used_pauses.add(best_pf)
        min_step = 12 if (frames - f0) >= (m - b_idx) * 12 else 1
        min_end = f0 + min_step
        max_end = frames - (m - 1 - b_idx) * min_step
        if max_end < min_end:
            min_end = f0 + 1
            max_end = frames - (m - 1 - b_idx)
        f1 = max(min_end, min(max_end, raw_end))
        sub_windows.append([f0, f1, zh_chunks[b_idx]])
        cursor = f1
    sub_windows.append([cursor, frames, zh_chunks[-1]])

    if "".join(w[2] for w in sub_windows) != sub_text:
        raise ValueError("build_sub_windows_from_word_map: verbatim subtitle invariant violated")
    return sub_windows, onset_f


def map_zh_chunks_to_zh_tokens(
    tts_words_with_punct: list[tuple[str, str]],
    zh_chunks: list[str],
) -> list[tuple[int, int]]:
    """Map Chinese display chunks directly onto Mandarin token indices (deterministic, zero LLM calls)."""
    n = len(tts_words_with_punct)
    m = len(zh_chunks)
    if m == 0:
        return []
    if n <= 1:
        return [(0, 0)] * m
    if m == 1:
        return [(0, n - 1)]

    spans: list[tuple[int, int]] = []
    cursor = 0
    for idx, chunk in enumerate(zh_chunks):
        chunk_toks = [w for w, _ in tokenize_tts_words_with_punct(chunk, lang="zh")]
        cnt = len(chunk_toks)
        if idx == m - 1:
            start_i = min(cursor, n - 1)
            spans.append((start_i, n - 1))
            cursor = n
        elif cnt <= 0:
            pos = min(cursor, n - 1)
            spans.append((pos, pos))
        else:
            start_i = min(cursor, n - 1)
            rem_chunks = m - 1 - idx
            max_end = max(start_i, n - 1 - rem_chunks) if (n - start_i) > rem_chunks else n - 1
            end_i = min(max_end, start_i + cnt - 1)
            spans.append((start_i, end_i))
            cursor = min(n - 1, end_i + 1)
    return spans


def align_cue_stt(
    cue_id: str,
    tts_text: str,
    sub_text: str,
    frames: int,
    wav_path: Path,
    fps: int = 60,
    *,
    project: str | None = None,
    location: str = DEFAULT_VERTEX_LOCATION,
    backend: str = "vertex",
    api_key: str | None = None,
    model: str | None = None,
    token_provider=None,
    custom_zh_chunks: list[str] | None = None,
    language_code: str | None = None,
    audio_language: str | None = None,
    stt_call_fn=None,
    text_call_fn=None,
) -> dict:
    """3-stage decoupled STT forced aligner: Cloud STT word clock + EN->ZH or direct ZH mapping + WAV pause snap."""
    frames = max(1, int(frames))
    env = extract_speech_envelope(wav_path, fps=fps)
    eff_audio_lang = (
        "zh"
        if str(audio_language or "").strip().lower().startswith(("zh", "cmn"))
        else (
            "en"
            if str(audio_language or "").strip().lower().startswith("en")
            else detect_text_lang(tts_text or "")
        )
    )
    eff_stt_lang = resolve_stt_language_code(
        {"audio_language": eff_audio_lang},
        tts_text or "",
        explicit_lang=language_code,
    )
    tts_pairs = tokenize_tts_words_with_punct(tts_text or "", lang=eff_audio_lang)
    tts_words = [w for w, _ in tts_pairs]
    phrases = _extract_speech_context_phrases(tts_text or "")

    # Stage 1: Real acoustic word/char-level clock via Cloud Speech-to-Text with automatic tail continuation
    stt_words = transcribe_wav_gcp_stt(
        wav_path,
        phrases=phrases,
        project=project,
        token_provider=token_provider,
        env=env,
        fps=fps,
        language_code=eff_stt_lang,
        stt_call_fn=stt_call_fn,
    )
    if not stt_words and any(v >= 0.045 for v in env):
        raise RuntimeError(f"Cloud STT returned 0 words for non-silent WAV {wav_path}")

    aligned_words = align_stt_words_to_tts(tts_words, stt_words, frames, env=env, fps=fps)

    # Build clause spans directly from aligned words/characters
    clauses_out: list[dict] = []
    if tts_pairs:
        break_chars = "。！？；，：、.!?;:,\u2014" if eff_audio_lang == "zh" else ".!?;:,\u2014"
        c_start = 0
        c_idx = 0
        for wi, (_, punct) in enumerate(tts_pairs):
            is_break = any(ch in punct for ch in break_chars) or wi == len(tts_pairs) - 1
            if is_break:
                seg_pairs = tts_pairs[c_start : wi + 1]
                cl_text = (
                    _join_zh_token_pairs(seg_pairs)
                    if eff_audio_lang == "zh"
                    else " ".join(f"{w}{p}" for w, p in seg_pairs)
                )
                f0 = aligned_words[c_start]["frame"]
                f1 = frames if wi == len(tts_pairs) - 1 else max(f0 + 1, aligned_words[wi]["end_frame"])
                clauses_out.append({"index": c_idx, "text": cl_text, "start_frame": f0, "end_frame": f1})
                c_idx += 1
                c_start = wi + 1

    # Choose verbatim Chinese subtitle chunks (preserving custom chunks if valid)
    if (
        custom_zh_chunks
        and "".join(custom_zh_chunks) == (sub_text or "")
        and all(ch == ch.strip() and ch for ch in custom_zh_chunks)
    ):
        zh_chunks = list(custom_zh_chunks)
    else:
        zh_chunks = _split_zh_sub_chunks(sub_text or "")

    # Stage 2: For Mandarin audio, map Chinese chunks directly onto Mandarin tokens (0 LLM calls);
    # for English audio, run pure-text EN->ZH semantic word-interval mapping.
    if eff_audio_lang == "zh":
        word_spans = map_zh_chunks_to_zh_tokens(tts_pairs, zh_chunks)
    else:
        word_spans, _ = map_zh_chunks_to_en_words(
            tts_text or "",
            tts_pairs,
            zh_chunks,
            api_key=api_key,
            model=model,
            backend=backend,
            project=project,
            location=location,
            token_provider=token_provider,
            text_call_fn=text_call_fn,
        )

    # Stage 3: Silence-valley snapping & strict packaging
    sub_windows, onset_f = build_sub_windows_from_word_map(
        sub_text or "",
        zh_chunks,
        word_spans,
        aligned_words,
        frames,
        env=env,
        fps=fps,
    )

    # Strip internal 'anchored' flag for compact JSON output while preserving exact word, frame, end_frame
    words_compact = [
        {"word": w["word"], "frame": w["frame"], "end_frame": w["end_frame"]}
        for w in aligned_words
    ]
    return {
        "id": cue_id,
        "frames": frames,
        "speech_start_frame": onset_f,
        "words": words_compact,
        "clauses": clauses_out,
        "sub_windows": sub_windows,
    }


def resolve_default_gemini_model(backend: str, model: str | None = None) -> str:
    if model:
        return model
    return DEFAULT_VERTEX_GEMINI_MODEL if backend == "vertex" else DEFAULT_GEMINI_MODEL


def build_word_timings(
    lecture_id: str,
    mode: str = "auto",
    model: str | None = None,
    root: Path = ROOT,
    *,
    backend: str = DEFAULT_BACKEND,
    project: str | None = None,
    location: str = DEFAULT_VERTEX_LOCATION,
    intake_override: Path | None = None,
    manifest_override: Path | None = None,
    voice_dir_override: Path | None = None,
    workers: int = 6,
    custom_zh_chunks_by_id: dict[str, list[str]] | None = None,
    language_code: str | None = None,
    stt_call_fn=None,
    text_call_fn=None,
) -> dict:
    lec = lecture_id.lower()
    intake_dir = Path(intake_override).resolve() if intake_override is not None else (root / "intake" / lec)
    brief_path = intake_dir / "brief.json"
    brief = json.loads(brief_path.read_text(encoding="utf-8")) if brief_path.is_file() else {}
    nar_path = intake_dir / "narration.json"
    narration = json.loads(nar_path.read_text(encoding="utf-8"))
    nar_by_id = {c["id"]: c for c in narration}
    sample_tts = " ".join(str(c.get("tts") or "") for c in narration[:3])
    audio_lang = resolve_audio_language(brief, sample_tts)
    stt_lang_code = resolve_stt_language_code(brief, sample_tts, explicit_lang=language_code)
    if manifest_override is not None:
        manifest_path = Path(manifest_override).resolve()
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    else:
        for cand in (
            root / "local" / "voice" / lec / "voice-manifest.json",
            ROOT / "local" / "voice" / lec / "voice-manifest.json",
            intake_dir / "voice-manifest.json",
        ):
            if cand.is_file():
                manifest_path = cand.resolve()
                manifest = json.loads(cand.read_text(encoding="utf-8"))
                break
        else:
            manifest, manifest_path = load_manifest(lec, root=root)
    fps = int(manifest.get("fps", 60))
    if voice_dir_override is not None:
        voice_dir = Path(voice_dir_override).resolve()
    elif manifest_override is not None:
        voice_dir = manifest_path.parent
    else:
        cand_local = root / "local" / "voice" / lec
        voice_dir = cand_local if (cand_local / "cues").is_dir() else (ROOT / "local" / "voice" / lec)

    effective_backend = "vertex" if (mode == "stt" and backend == DEFAULT_BACKEND and not load_dotenv_var("GEMINI_API_KEY", root=root)) else backend
    effective_model = resolve_default_gemini_model(effective_backend, model)
    api_key = load_dotenv_var("GEMINI_API_KEY", root=root) or load_dotenv_var("GEMINI_API_KEY", root=ROOT)
    token_provider = None
    vertex_project = None
    vertex_location = resolve_vertex_location(location)

    if effective_backend == "vertex" or mode == "stt":
        if stt_call_fn is None:
            try:
                vertex_project = resolve_vertex_project(project)
            except ValueError:
                if mode == "stt" or effective_backend == "vertex":
                    raise
        else:
            vertex_project = project
        v_key = load_dotenv_var("VERTEX_API_KEY", root=root)
        if effective_backend == "vertex" and v_key and mode != "stt":
            api_key = v_key
        else:
            if effective_backend == "vertex":
                api_key = None
            if stt_call_fn is None:
                token_provider = VertexTokenProvider()

    has_gemini_auth = bool(token_provider or api_key or text_call_fn is not None)
    has_stt_auth = bool(stt_call_fn is not None or (token_provider is not None and vertex_project))
    has_cues_dir = (voice_dir / "cues").is_dir()

    requested_auto = (mode == "auto")
    effective_mode = mode
    if effective_mode == "auto":
        if effective_backend == "vertex" and has_stt_auth and has_cues_dir:
            effective_mode = "stt"
        elif has_gemini_auth and has_cues_dir:
            effective_mode = "gemini"
        elif has_cues_dir:
            effective_mode = "energy"
        else:
            effective_mode = "proportional"

    items = manifest.get("cues", [])

    def _align_one(item):
        cid = item["id"]
        frames = int(item["frames"])
        act = item.get("act")
        nar = nar_by_id.get(cid, {})
        tts_text = nar.get("tts", item.get("tts", ""))
        sub_text = nar.get("sub", item.get("sub", ""))
        wav_rel = item.get("wav", f"cues/{cid}.wav")
        wav_path = Path(wav_rel) if Path(wav_rel).is_absolute() else (voice_dir / wav_rel)
        if not wav_path.is_file():
            alt = voice_dir / "cues" / f"{cid}.wav"
            wav_path = alt if alt.is_file() else None
        custom_chunks = (custom_zh_chunks_by_id or {}).get(cid)

        used_engine = "energy" if wav_path is not None else "proportional"
        if effective_mode == "stt" and has_stt_auth and wav_path is not None:
            try:
                aligned = align_cue_stt(
                    cid,
                    tts_text,
                    sub_text,
                    frames,
                    wav_path,
                    fps=fps,
                    project=vertex_project,
                    location=vertex_location,
                    backend=effective_backend,
                    api_key=api_key,
                    model=effective_model,
                    token_provider=token_provider,
                    custom_zh_chunks=custom_chunks,
                    language_code=stt_lang_code,
                    audio_language=audio_lang,
                    stt_call_fn=stt_call_fn,
                    text_call_fn=text_call_fn,
                )
                used_engine = "stt"
            except Exception as exc:
                if requested_auto and has_gemini_auth:
                    print(f"[cloud_align] STT fallback to gemini for {cid}: {exc}", file=sys.stderr)
                    try:
                        aligned = align_cue_gemini_cloud(
                            api_key, effective_model, cid, tts_text, sub_text, frames, wav_path, fps=fps,
                            backend=effective_backend, project=vertex_project, location=vertex_location,
                            token_provider=token_provider,
                        )
                        used_engine = "gemini"
                    except Exception as exc2:
                        print(f"[cloud_align] Gemini fallback to energy for {cid}: {exc2}", file=sys.stderr)
                        aligned = align_cue_energy(cid, tts_text, sub_text, frames, wav_path=wav_path, fps=fps)
                        used_engine = "energy"
                else:
                    print(f"[cloud_align] STT fallback to energy for {cid}: {exc}", file=sys.stderr)
                    aligned = align_cue_energy(cid, tts_text, sub_text, frames, wav_path=wav_path, fps=fps)
                    used_engine = "energy"
        elif effective_mode == "gemini" and has_gemini_auth and wav_path is not None:
            try:
                aligned = align_cue_gemini_cloud(
                    api_key, effective_model, cid, tts_text, sub_text, frames, wav_path, fps=fps,
                    backend=effective_backend, project=vertex_project, location=vertex_location,
                    token_provider=token_provider,
                )
                used_engine = "gemini"
            except Exception as exc:
                print(f"[cloud_align] Gemini cloud fallback to energy for {cid}: {exc}", file=sys.stderr)
                aligned = align_cue_energy(cid, tts_text, sub_text, frames, wav_path=wav_path, fps=fps)
                used_engine = "energy"
        elif effective_mode == "energy" and wav_path is not None:
            aligned = align_cue_energy(cid, tts_text, sub_text, frames, wav_path=wav_path, fps=fps)
            used_engine = "energy"
        else:
            aligned = align_cue_energy(cid, tts_text, sub_text, frames, wav_path=None, fps=fps)
            used_engine = "proportional"

        if act is not None:
            aligned["act"] = int(act)
        aligned["seconds"] = round(frames / float(fps), 3)
        return aligned, used_engine

    pool_size = max(1, min(int(workers or 1), len(items) or 1)) if effective_mode in ("stt", "gemini") else 1
    if pool_size > 1:
        with ThreadPoolExecutor(max_workers=pool_size) as pool:
            pairs = list(pool.map(_align_one, items))
    else:
        pairs = [_align_one(item) for item in items]

    cues_out = [p[0] for p in pairs]
    stt_hits = sum(1 for _, eng in pairs if eng == "stt")
    gemini_hits = sum(1 for _, eng in pairs if eng == "gemini")

    if effective_mode == "stt":
        if stt_hits == len(cues_out) and len(cues_out) > 0:
            aligner_label = "stt:gcp"
        elif stt_hits > 0:
            aligner_label = f"stt:gcp+fallback({len(cues_out) - stt_hits})"
        elif gemini_hits == len(cues_out) and len(cues_out) > 0:
            aligner_label = f"gemini:{effective_backend}"
        elif gemini_hits > 0:
            aligner_label = f"gemini:{effective_backend}+energy-fallback({len(cues_out) - gemini_hits})"
        else:
            aligner_label = "energy"
    elif effective_mode == "gemini":
        if gemini_hits == len(cues_out) and len(cues_out) > 0:
            aligner_label = f"gemini:{effective_backend}"
        elif gemini_hits > 0:
            aligner_label = f"gemini:{effective_backend}+energy-fallback({len(cues_out) - gemini_hits})"
        else:
            aligner_label = "energy"
    else:
        aligner_label = effective_mode

    try:
        src_rel = str(manifest_path.relative_to(root))
    except ValueError:
        src_rel = str(manifest_path)

    out_doc = {
        "lecture": lec,
        "fps": fps,
        "audio_language": audio_lang,
        "aligner": aligner_label,
        "source_manifest": src_rel,
        "total_cues": len(cues_out),
        "total_frames": sum(c["frames"] for c in cues_out),
        "cues": cues_out,
    }
    if effective_mode == "stt" and stt_hits > 0:
        out_doc["stt_model"] = DEFAULT_STT_MODEL
        out_doc["stt_language_code"] = stt_lang_code
        if has_gemini_auth and audio_lang != "zh":
            out_doc["model"] = effective_model
    elif effective_mode == "gemini" and gemini_hits > 0:
        out_doc["model"] = effective_model
    return out_doc


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("lecture", help="讲次 ID（如 l01、l02、l03、cs229-l01）")
    p.add_argument("--mode", choices=("auto", "stt", "gemini", "energy", "proportional"), default="auto")
    p.add_argument(
        "--model",
        default=None,
        help=f"Gemini 云端音频/文本对齐模型（aistudio 默认 {DEFAULT_GEMINI_MODEL}，vertex 默认 {DEFAULT_VERTEX_GEMINI_MODEL}）",
    )
    p.add_argument("--backend", choices=("aistudio", "vertex"), default=DEFAULT_BACKEND, help="Gemini API 后端：aistudio 或 vertex")
    p.add_argument("--project", default=None, help="Vertex AI / Cloud STT GCP Project ID")
    p.add_argument("--location", default=DEFAULT_VERTEX_LOCATION, help=f"Vertex AI 区域（默认 {DEFAULT_VERTEX_LOCATION}）")
    p.add_argument("--language-code", default=None, help="可选：显式指定 Cloud STT 语言码（默认按 brief.audio_language 自动选择 cmn-Hans-CN 或 en-US）")
    p.add_argument("--intake", type=Path, default=None, help="可选：覆盖 intake/<id> 目录（如独立 worktree 内重写后的 narration.json）")
    p.add_argument("--manifest", type=Path, default=None, help="可选：覆盖 voice-manifest.json 路径（如隔离样片目录）")
    p.add_argument("--voice-dir", type=Path, default=None, help="可选：覆盖 WAV 根目录（默认与 --manifest 同级）")
    p.add_argument("--workers", type=int, default=6, help="云端对齐并发线程数（默认 6）")
    p.add_argument("--out", type=Path, help="输出路径（默认 intake/<id>/word-timings.json）")
    a = p.parse_args()

    cwd = Path.cwd().resolve()
    active_root = cwd if ((cwd / "intake").is_dir() and (cwd / "pipeline").is_dir()) else ROOT
    result = build_word_timings(
        a.lecture,
        mode=a.mode,
        model=a.model,
        root=active_root,
        backend=a.backend,
        project=a.project,
        location=a.location,
        intake_override=a.intake,
        manifest_override=a.manifest,
        voice_dir_override=a.voice_dir,
        workers=a.workers,
        language_code=a.language_code,
    )
    default_intake = a.intake.resolve() if a.intake is not None else (active_root / "intake" / a.lecture.lower())
    out_path = a.out or (default_intake / "word-timings.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    size_kb = out_path.stat().st_size / 1024.0
    print(f"已生成 {out_path}（{result['total_cues']} 条意群，{result['total_frames']} 帧，模式={result['aligner']}，{size_kb:.1f} KB）")


if __name__ == "__main__":
    main()

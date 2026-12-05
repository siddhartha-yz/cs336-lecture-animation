#!/usr/bin/env python3
"""Cloud-first word & clause 60fps timestamp generator (replaces heavy local Whisper models).

Generates a compact, pure-JSON `intake/<id>/word-timings.json` (~50-90 KB, zero audio bytes)
so Codex Cloud containers and local Codex workers can align animation cues and Chinese captions
to exact 60fps frames without EVER loading multi-GB local Whisper / PyTorch ASR models.

Modes:
  - `gemini`: Uses Gemini Cloud multimodal audio API (`GEMINI_API_KEY`) for exact word timestamps.
  - `energy`: Zero-RAM (<15 MB) stdlib WAV speech-energy pause detector + syllable-weighted alignment.
  - `proportional`: Pure-text fallback when local WAVs are unavailable (CI / cloud-only checks).
  - `auto` (default): Uses `gemini` when `GEMINI_API_KEY` is set and WAVs exist, else `energy`
    when local WAVs exist, else `proportional`.
"""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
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
    build_auth_headers,
    build_generate_content_url,
    parse_retry_delay,
    resolve_vertex_location,
    resolve_vertex_project,
)

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"
DEFAULT_VERTEX_GEMINI_MODEL = "gemini-3-flash-preview"
EN_CLAUSE_SPLIT_RE = re.compile(r"(?<=[.!?;:,\u2014])\s+")
ZH_CLAUSE_SPLIT_RE = re.compile(r"(?<=[。！？；，：、])(?!\s)")
WORD_RE = re.compile(r"[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*")


def load_dotenv_var(name: str, root: Path = ROOT) -> str:
    val = os.environ.get(name, "").strip()
    if val:
        return val
    env_file = root / ".env"
    if not env_file.is_file():
        return ""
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
    w = re.sub(r"[^a-zA-Z0-9]", "", word).lower()
    if not w:
        return 1.0
    if w.isdigit():
        return max(1.5, 1.1 * len(w))
    vowels = re.findall(r"[aeiouy]+", w)
    return float(max(1, len(vowels))) + 0.15 * len(w)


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

    # 1. Word-level anchors
    raw_words = WORD_RE.findall(tts_text or "")
    w_weights = [_syllable_weight(w) for w in raw_words]
    w_sum = sum(w_weights) or 1.0
    words_out = []
    acc = 0.0
    for w, wt in zip(raw_words, w_weights):
        fr = progress_to_frame(acc / w_sum)
        words_out.append({"word": w, "frame": fr})
        acc += wt

    # 2. English clause spans
    raw_clauses = [c.strip() for c in EN_CLAUSE_SPLIT_RE.split((tts_text or "").strip()) if c.strip()]
    if not raw_clauses:
        raw_clauses = [(tts_text or "").strip()]
    c_weights = [max(2.0, sum(_syllable_weight(w) for w in WORD_RE.findall(c)) + 1.5) for c in raw_clauses]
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
    workers: int = 4,
) -> dict:
    lec = lecture_id.lower()
    intake_dir = Path(intake_override).resolve() if intake_override is not None else (root / "intake" / lec)
    nar_path = intake_dir / "narration.json"
    narration = json.loads(nar_path.read_text(encoding="utf-8"))
    nar_by_id = {c["id"]: c for c in narration}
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
    effective_model = resolve_default_gemini_model(backend, model)
    api_key = load_dotenv_var("GEMINI_API_KEY", root=root) or load_dotenv_var("GEMINI_API_KEY", root=ROOT)
    token_provider = None
    vertex_project = None
    vertex_location = resolve_vertex_location(location)
    if backend == "vertex":
        vertex_project = resolve_vertex_project(project)
        v_key = load_dotenv_var("VERTEX_API_KEY", root=root)
        if v_key:
            api_key = v_key
        else:
            api_key = None
            token_provider = VertexTokenProvider()

    has_gemini_auth = bool(token_provider or api_key)
    effective_mode = mode
    if effective_mode == "auto":
        if has_gemini_auth and (voice_dir / "cues").is_dir():
            effective_mode = "gemini"
        elif (voice_dir / "cues").is_dir():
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

        used_gemini = False
        if effective_mode == "gemini" and has_gemini_auth and wav_path is not None:
            try:
                aligned = align_cue_gemini_cloud(
                    api_key, effective_model, cid, tts_text, sub_text, frames, wav_path, fps=fps,
                    backend=backend, project=vertex_project, location=vertex_location,
                    token_provider=token_provider,
                )
                used_gemini = True
            except Exception as exc:
                print(f"[cloud_align] Gemini cloud fallback to energy for {cid}: {exc}", file=sys.stderr)
                aligned = align_cue_energy(cid, tts_text, sub_text, frames, wav_path=wav_path, fps=fps)
        elif effective_mode == "energy" and wav_path is not None:
            aligned = align_cue_energy(cid, tts_text, sub_text, frames, wav_path=wav_path, fps=fps)
        else:
            aligned = align_cue_energy(cid, tts_text, sub_text, frames, wav_path=None, fps=fps)

        if act is not None:
            aligned["act"] = int(act)
        aligned["seconds"] = round(frames / float(fps), 3)
        return aligned, used_gemini

    pool_size = max(1, min(int(workers or 1), len(items) or 1)) if effective_mode == "gemini" else 1
    if pool_size > 1:
        with ThreadPoolExecutor(max_workers=pool_size) as pool:
            pairs = list(pool.map(_align_one, items))
    else:
        pairs = [_align_one(item) for item in items]

    cues_out = [p[0] for p in pairs]
    gemini_hits = sum(1 for _, used in pairs if used)
    energy_fallbacks = len(pairs) - gemini_hits

    if effective_mode == "gemini":
        if gemini_hits == len(cues_out) and len(cues_out) > 0:
            aligner_label = f"gemini:{backend}"
        elif gemini_hits > 0:
            aligner_label = f"gemini:{backend}+energy-fallback({energy_fallbacks})"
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
        "aligner": aligner_label,
        "source_manifest": src_rel,
        "total_cues": len(cues_out),
        "total_frames": sum(c["frames"] for c in cues_out),
        "cues": cues_out,
    }
    if effective_mode == "gemini" and gemini_hits > 0:
        out_doc["model"] = effective_model
    return out_doc


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("lecture", help="讲次 ID（如 l01、l02、l03）")
    p.add_argument("--mode", choices=("auto", "gemini", "energy", "proportional"), default="auto")
    p.add_argument(
        "--model",
        default=None,
        help=f"Gemini 云端音频对齐模型（aistudio 默认 {DEFAULT_GEMINI_MODEL}，vertex 默认 {DEFAULT_VERTEX_GEMINI_MODEL}）",
    )
    p.add_argument("--backend", choices=("aistudio", "vertex"), default=DEFAULT_BACKEND, help="Gemini API 后端：aistudio 或 vertex")
    p.add_argument("--project", default=None, help="Vertex AI GCP Project ID")
    p.add_argument("--location", default=DEFAULT_VERTEX_LOCATION, help=f"Vertex AI 区域（默认 {DEFAULT_VERTEX_LOCATION}）")
    p.add_argument("--intake", type=Path, default=None, help="可选：覆盖 intake/<id> 目录（如独立 worktree 内重写后的 narration.json）")
    p.add_argument("--manifest", type=Path, default=None, help="可选：覆盖 voice-manifest.json 路径（如隔离样片目录）")
    p.add_argument("--voice-dir", type=Path, default=None, help="可选：覆盖 WAV 根目录（默认与 --manifest 同级）")
    p.add_argument("--workers", type=int, default=4, help="Gemini 云端对齐并发线程数（默认 4）")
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
    )
    default_intake = a.intake.resolve() if a.intake is not None else (active_root / "intake" / a.lecture.lower())
    out_path = a.out or (default_intake / "word-timings.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    size_kb = out_path.stat().st_size / 1024.0
    print(f"已生成 {out_path}（{result['total_cues']} 条意群，{result['total_frames']} 帧，模式={result['aligner']}，{size_kb:.1f} KB）")


if __name__ == "__main__":
    main()

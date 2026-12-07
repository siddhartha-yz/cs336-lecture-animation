#!/usr/bin/env python3
"""Whole-act continuous TTS silence-valley splitter, #449 question-hold boundary gate, and Zero-TTS boundary reslicer."""
from __future__ import annotations

import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import io
import json
import math
from pathlib import Path
import re
import struct
import sys
import time
import urllib.error
import urllib.request
import wave

import cloud_align
import gemini_tts
import lecture as lecture_mod
import scaffold_40m

ROOT = Path(__file__).resolve().parents[1]
RATE_HZ = 48000
FPS = 60
SAMPLES_PER_FRAME = RATE_HZ // FPS  # 800 samples/frame @ 48kHz
FADE_SAMPLES = int(RATE_HZ * 0.005)  # 5ms anti-click edge fade
DEFAULT_MAX_MID_SILENCE_S = 1.40  # Catch Gemini 3.8 Flash TTS mid-cue codec collapse/static dropouts (>=1.40s)
WORD_RE = re.compile(r"[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*")
HAN_RE = re.compile(r"[\u4e00-\u9fff]")
TOKEN_CLEAN_RE = re.compile(r"[^a-z0-9]+")


def count_speech_units(text: str) -> int:
    en = len(WORD_RE.findall(text or ""))
    zh = len(HAN_RE.findall(text or ""))
    return max(1, en if en > zh * 2 else zh + en)


def count_words(text: str) -> int:
    return len(WORD_RE.findall(text or ""))


def norm_tokens(text: str) -> set[str]:
    return {t for t in TOKEN_CLEAN_RE.sub(" ", (text or "").lower()).split() if t}


def read_mono_wav_samples(path: Path) -> tuple[list[int], int]:
    with wave.open(str(path), "rb") as wf:
        ch = wf.getnchannels()
        sw = wf.getsampwidth()
        sr = wf.getframerate()
        n = wf.getnframes()
        raw = wf.readframes(n)
    if ch != 1 or sw != 2:
        raise ValueError(f"需要单声道 16-bit PCM WAV，收到 channels={ch} sampwidth={sw}: {path}")
    samples = list(struct.unpack(f"<{n}h", raw))
    return samples, sr


def write_mono_wav_samples(samples: list[int], path: Path, sr: int = RATE_HZ) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".wav.tmp")
    raw = struct.pack(f"<{len(samples)}h", *samples)
    with wave.open(str(tmp), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(raw)
    tmp.replace(path)


def _rms_db(samples: list[int], start: int, end: int) -> float:
    s0 = max(0, start)
    s1 = min(len(samples), end)
    if s1 <= s0:
        return -96.0
    step = 2 if (s1 - s0) > 2400 else 1
    acc = 0.0
    cnt = 0
    for idx in range(s0, s1, step):
        v = samples[idx]
        acc += v * v
        cnt += 1
    rms = math.sqrt(acc / max(1, cnt)) / 32768.0
    return round(20.0 * math.log10(max(rms, 1e-7)), 2)


def detect_rms_valleys(
    samples: list[int],
    sr: int = RATE_HZ,
    win_ms: float = 40.0,
    hop_ms: float = 10.0,
    thresh_db: float = -36.0,
    min_dur_s: float = 0.14,
) -> list[dict]:
    """Detect acoustic silence valleys using a sliding RMS window."""
    win = max(1, int(round(sr * win_ms / 1000.0)))
    hop = max(1, int(round(sr * hop_ms / 1000.0)))
    n = len(samples)
    if n < win:
        return []
    thresh_lin = 10.0 ** (thresh_db / 20.0)
    rms_list: list[tuple[float, float]] = []
    stride = 4 if sr >= 24000 else 1
    for start in range(0, max(1, n - win + 1), hop):
        end = min(n, start + win)
        acc = 0.0
        cnt = 0
        for idx in range(start, end, stride):
            v = samples[idx]
            acc += v * v
            cnt += 1
        rms = math.sqrt(acc / max(1, cnt)) / 32768.0
        t_mid = (start + end) / 2.0 / sr
        rms_list.append((t_mid, rms))

    valleys: list[dict] = []
    in_sil = False
    s_idx = 0
    for i, (_, r) in enumerate(rms_list):
        if r < thresh_lin:
            if not in_sil:
                in_sil = True
                s_idx = i
        elif in_sil:
            in_sil = False
            seg = rms_list[s_idx:i]
            t0, t1 = seg[0][0], seg[-1][0]
            dur = t1 - t0
            if dur >= min_dur_s:
                trim = max(0, len(seg) // 5)
                core = seg[trim : len(seg) - trim] if len(seg) > 2 * trim else seg
                min_t, min_r = min(core, key=lambda x: x[1])
                valleys.append({
                    "idx": len(valleys),
                    "start": round(t0, 3),
                    "end": round(t1, 3),
                    "dur": round(dur, 3),
                    "mid": round((t0 + t1) / 2.0, 3),
                    "min_rms_t": round(min_t, 3),
                    "min_db": round(20.0 * math.log10(max(min_r, 1e-7)), 1),
                })
    if in_sil:
        seg = rms_list[s_idx:]
        t0, t1 = seg[0][0], seg[-1][0]
        dur = t1 - t0
        if dur >= min_dur_s:
            min_t, min_r = min(seg, key=lambda x: x[1])
            valleys.append({
                "idx": len(valleys),
                "start": round(t0, 3),
                "end": round(t1, 3),
                "dur": round(dur, 3),
                "mid": round((t0 + t1) / 2.0, 3),
                "min_rms_t": round(min_t, 3),
                "min_db": round(20.0 * math.log10(max(min_r, 1e-7)), 1),
            })
    return valleys


def measure_cue_edge_silence(
    samples: list[int],
    sr: int = RATE_HZ,
    thresh_db: float = -35.0,
    hop_ms: float = 10.0,
) -> dict:
    """Measure exact leading/trailing silence duration and edge 80ms RMS for a single cue WAV."""
    n = len(samples)
    dur_s = n / float(max(1, sr))
    hop = max(1, int(round(sr * hop_ms / 1000.0)))
    thresh_lin = 10.0 ** (thresh_db / 20.0)
    win = max(1, hop * 2)

    lead_hops = 0
    for start in range(0, max(1, n - win + 1), hop):
        end = min(n, start + win)
        acc = sum(samples[k] * samples[k] for k in range(start, end))
        rms = math.sqrt(acc / max(1, end - start)) / 32768.0
        if rms >= thresh_lin:
            break
        lead_hops += 1
    else:
        return {
            "duration_s": round(dur_s, 4),
            "lead_silence_s": round(dur_s, 4),
            "trail_silence_s": round(dur_s, 4),
            "head_rms_db": -96.0,
            "tail_rms_db": -96.0,
        }

    trail_hops = 0
    for end in range(n, win - 1, -hop):
        start = max(0, end - win)
        acc = sum(samples[k] * samples[k] for k in range(start, end))
        rms = math.sqrt(acc / max(1, end - start)) / 32768.0
        if rms >= thresh_lin:
            break
        trail_hops += 1

    edge_80ms = max(1, int(round(sr * 0.08)))
    edge_100ms = max(1, int(round(sr * 0.10)))
    lead_s = min(dur_s, lead_hops * hop / float(sr))
    trail_s = min(dur_s, trail_hops * hop / float(sr))
    return {
        "duration_s": round(dur_s, 4),
        "lead_silence_s": round(lead_s, 4),
        "trail_silence_s": round(trail_s, 4),
        "head_rms_db": _rms_db(samples, 0, edge_80ms),
        "tail_rms_db": _rms_db(samples, n - edge_100ms, n),
    }


def apply_edge_fades(seg: list[int], fade_in: bool, fade_out: bool, fade_len: int = FADE_SAMPLES) -> list[int]:
    out = list(seg)
    n = len(out)
    fl = min(fade_len, n // 4)
    if fl <= 0:
        return out
    if fade_in:
        for i in range(fl):
            out[i] = int(round(out[i] * (i / float(fl))))
    if fade_out:
        for i in range(fl):
            out[n - 1 - i] = int(round(out[n - 1 - i] * (i / float(fl))))
    return out


def snap_cut_to_valley(cut_sec: float, valley_idx: int | None, valleys: list[dict], sr: int = RATE_HZ) -> tuple[int, dict | None]:
    """Snap a proposed cut timestamp to the cleanest nearby silence valley midpoint on an exact 60fps frame."""
    samples_per_frame = sr // FPS
    v_by_idx = {v["idx"]: v for v in valleys}
    chosen = None
    if valley_idx is not None and valley_idx in v_by_idx:
        cand = v_by_idx[valley_idx]
        if cand["start"] - 0.8 <= cut_sec <= cand["end"] + 0.8:
            chosen = cand
    if chosen is None:
        near = [v for v in valleys if v["start"] - 1.0 <= cut_sec <= v["end"] + 1.0]
        if near:
            inside = [v for v in near if v["start"] <= cut_sec <= v["end"]]
            chosen = max(inside, key=lambda v: v["dur"]) if inside else min(near, key=lambda v: abs(v["mid"] - cut_sec))
    target_s = chosen["mid"] if chosen is not None else cut_sec
    frame_idx = int(round(target_s * FPS))
    return frame_idx * samples_per_frame, chosen


def align_cuts_dp(
    cues: list[dict],
    valleys: list[dict],
    total_dur_s: float,
    *,
    min_cue_s: float = 0.8,
) -> list[tuple[float, dict | None]]:
    """Assign N-1 inter-cue boundaries monotonically to acoustic silence valleys via dynamic programming."""
    n_cues = len(cues)
    if n_cues <= 1:
        return []
    weights = [count_speech_units(c.get("tts") or c.get("sub") or "") for c in cues]
    total_w = float(sum(weights))
    expected_cuts = []
    acc = 0.0
    for i in range(n_cues - 1):
        acc += weights[i]
        expected_cuts.append(total_dur_s * (acc / total_w))

    usable = [v for v in valleys if min_cue_s <= v["mid"] <= total_dur_s - min_cue_s]
    if len(usable) < n_cues - 1:
        # Fallback: snap each expected cut independently when fewer valleys exist than boundaries
        out: list[tuple[float, dict | None]] = []
        prev_t = 0.0
        for idx, exp_t in enumerate(expected_cuts):
            rem = (n_cues - 1) - idx
            lo = prev_t + min_cue_s
            hi = total_dur_s - rem * min_cue_s
            cands = [v for v in usable if lo <= v["mid"] <= hi and abs(v["mid"] - exp_t) <= max(4.0, total_dur_s * 0.15)]
            if cands:
                pick = min(cands, key=lambda v: abs(v["mid"] - exp_t) - min(0.8, v["dur"]) * 0.6)
                t_cut = max(lo, min(hi, pick["mid"]))
                out.append((t_cut, pick))
                prev_t = t_cut
            else:
                t_cut = max(lo, min(hi, exp_t))
                out.append((t_cut, None))
                prev_t = t_cut
        return out

    m = len(usable)
    k_cuts = n_cues - 1
    inf = 1e18
    dp = [[inf] * m for _ in range(k_cuts)]
    parent = [[-1] * m for _ in range(k_cuts)]

    def valley_bonus(v: dict, is_question: bool) -> float:
        dur_bonus = min(0.9, v["dur"]) * (2.2 if is_question else 1.2)
        depth_bonus = min(0.6, max(0.0, (-36.0 - float(v.get("min_db", -36.0))) / 25.0))
        return dur_bonus + depth_bonus

    for j in range(m):
        v = usable[j]
        exp0 = expected_cuts[0]
        is_q = cues[0].get("kind") == "question"
        dp[0][j] = ((v["mid"] - exp0) ** 2) - valley_bonus(v, is_q)

    for b_idx in range(1, k_cuts):
        exp_t = expected_cuts[b_idx]
        exp_span = expected_cuts[b_idx] - expected_cuts[b_idx - 1]
        is_q = cues[b_idx].get("kind") == "question"
        for j in range(b_idx, m):
            vj = usable[j]
            base_cost = ((vj["mid"] - exp_t) ** 2) - valley_bonus(vj, is_q)
            best_prev = inf
            best_p = -1
            for p_idx in range(b_idx - 1, j):
                if dp[b_idx - 1][p_idx] >= inf:
                    continue
                span = vj["mid"] - usable[p_idx]["mid"]
                if span < min_cue_s:
                    continue
                span_err = (span - exp_span) / max(1.5, exp_span)
                cand_cost = dp[b_idx - 1][p_idx] + base_cost + 2.5 * (span_err * span_err)
                if cand_cost < best_prev:
                    best_prev = cand_cost
                    best_p = p_idx
            dp[b_idx][j] = best_prev
            parent[b_idx][j] = best_p

    last_j = min(range(k_cuts - 1, m), key=lambda j: dp[k_cuts - 1][j])
    chosen_indices = [0] * k_cuts
    cur = last_j
    for b_idx in range(k_cuts - 1, -1, -1):
        chosen_indices[b_idx] = cur
        cur = parent[b_idx][cur]
    return [(usable[idx]["mid"], usable[idx]) for idx in chosen_indices]


def split_act_wav_acoustic(
    act_wav_path: Path,
    act_cues: list[dict],
    out_dir: Path,
    *,
    act_no: int = 1,
    thresh_db: float = -36.0,
    min_valley_s: float = 0.14,
    min_cue_s: float = 0.8,
    audio_language: str | None = None,
) -> tuple[list[dict], list[str]]:
    """Split a continuous act WAV into frame-exact per-cue WAVs and rebuild acts/act<k>.wav."""
    samples, sr = read_mono_wav_samples(act_wav_path)
    samples_per_frame = sr // FPS
    if sr % FPS != 0:
        raise ValueError(f"采样率 {sr} 必须可被 {FPS} 整除（推荐 48000 Hz）")
    rem = len(samples) % samples_per_frame
    if rem != 0:
        samples = samples + [0] * (samples_per_frame - rem)

    total_dur_s = len(samples) / float(sr)
    valleys = detect_rms_valleys(samples, sr=sr, thresh_db=thresh_db, min_dur_s=min_valley_s)
    aligned = align_cuts_dp(act_cues, valleys, total_dur_s, min_cue_s=min_cue_s)

    warnings: list[str] = []
    cut_samples = [0]
    chosen_valleys: list[dict | None] = []
    for i, (t_cut, v) in enumerate(aligned):
        frame_idx = int(round(t_cut * FPS))
        cs = frame_idx * samples_per_frame
        min_step = max(samples_per_frame, int(round(min_cue_s * sr)))
        cs = max(cut_samples[-1] + min_step, min(len(samples) - (len(act_cues) - 1 - i) * min_step, cs))
        cs = (cs // samples_per_frame) * samples_per_frame
        if v is None:
            warnings.append(f"Act {act_no} B{i:02d} ({act_cues[i]['id']}->{act_cues[i+1]['id']}): 未找到静音谷，退回比例切分 {cs/sr:.2f}s")
        cut_samples.append(cs)
        chosen_valleys.append(v)
    cut_samples.append(len(samples))

    cues_dir = out_dir / "cues"
    acts_dir = out_dir / "acts"
    cues_dir.mkdir(parents=True, exist_ok=True)
    acts_dir.mkdir(parents=True, exist_ok=True)
    fade_len = max(1, int(round(sr * 0.005)))

    sample_tts = " ".join(str(c.get("tts") or "") for c in act_cues[:3])
    eff_lang = cloud_align.resolve_audio_language(
        {"audio_language": audio_language} if audio_language else None,
        sample_tts,
    )

    records: list[dict] = []
    rebuilt_pcm: list[int] = []
    for i, cue in enumerate(act_cues):
        s0, s1 = cut_samples[i], cut_samples[i + 1]
        seg = apply_edge_fades(samples[s0:s1], fade_in=(i > 0), fade_out=(i < len(act_cues) - 1), fade_len=fade_len)
        cue_wav = cues_dir / f"{cue['id']}.wav"
        write_mono_wav_samples(seg, cue_wav, sr=sr)
        rebuilt_pcm.extend(seg)
        frames = len(seg) // samples_per_frame
        sec = frames / float(FPS)
        tts_txt = str(cue.get("tts") or "")
        wcnt = count_words(tts_txt)
        wpm = round(wcnt / max(0.01, sec / 60.0), 1) if wcnt else 0.0
        v_after = chosen_valleys[i] if i < len(chosen_valleys) else None
        rec = {
            "id": cue["id"],
            "act": act_no,
            "kind": cue.get("kind", "prose"),
            "wav": f"cues/{cue['id']}.wav",
            "seconds": round(sec, 4),
            "frames": frames,
            "words": wcnt,
            "wpm": wpm,
            "cut_valley_dur_s": v_after["dur"] if v_after else None,
        }
        if eff_lang == "zh":
            zh_units = gemini_tts.count_zh_speech_units(tts_txt)
            cpm = round(gemini_tts.measure_zh_cpm(tts_txt, sec), 1)
            rec["zh_chars"] = zh_units
            rec["zh_cpm"] = cpm
            if sec >= 4.0 and zh_units >= 25 and not (gemini_tts.ZH_CPM_BOUNDS[0] <= cpm <= gemini_tts.ZH_CPM_BOUNDS[1]):
                warnings.append(
                    f"[ZH-PACE] Act {act_no} {cue['id']}: 中文语速 {cpm:.1f} 字/分 ({zh_units} 字 / {sec:.2f}s) "
                    f"偏离 {int(gemini_tts.ZH_CPM_BOUNDS[0])}–{int(gemini_tts.ZH_CPM_BOUNDS[1])} 字/分"
                )
        records.append(rec)

    write_mono_wav_samples(rebuilt_pcm, acts_dir / f"act{act_no}.wav", sr=sr)
    return records, warnings


def split_act_wav_stt(
    act_wav_path: Path,
    act_cues: list[dict],
    out_dir: Path,
    *,
    act_no: int = 1,
    project: str | None = None,
    token_provider=None,
    stt_call_fn=None,
    thresh_db: float = -36.0,
    min_valley_s: float = 0.14,
    min_cue_s: float = 0.8,
    audio_language: str | None = None,
    language_code: str | None = None,
) -> tuple[list[dict], list[str]]:
    """Split a continuous whole-act WAV using Cloud STT word-level forced alignment + silence valley snapping."""
    samples, sr = read_mono_wav_samples(act_wav_path)
    samples_per_frame = sr // FPS
    if sr % FPS != 0:
        raise ValueError(f"采样率 {sr} 必须可被 {FPS} 整除（推荐 48000 Hz）")
    rem = len(samples) % samples_per_frame
    if rem != 0:
        samples = samples + [0] * (samples_per_frame - rem)

    total_frames = len(samples) // samples_per_frame
    total_dur_s = len(samples) / float(sr)
    valleys = detect_rms_valleys(samples, sr=sr, thresh_db=thresh_db, min_dur_s=min_valley_s)

    if len(act_cues) <= 1:
        return split_act_wav_acoustic(
            act_wav_path, act_cues, out_dir, act_no=act_no,
            thresh_db=thresh_db, min_valley_s=min_valley_s, min_cue_s=min_cue_s,
            audio_language=audio_language,
        )

    eff_project = project
    eff_tp = token_provider
    if stt_call_fn is None:
        if eff_project is None:
            eff_project = gemini_tts.resolve_vertex_project(None)
        if eff_tp is None:
            eff_tp = gemini_tts.VertexTokenProvider()

    sample_tts = " ".join(str(c.get("tts") or "") for c in act_cues[:3])
    eff_lang = cloud_align.resolve_audio_language(
        {"audio_language": audio_language} if audio_language else None,
        sample_tts,
    )
    stt_lang = cloud_align.resolve_stt_language_code(
        {"audio_language": eff_lang},
        sample_tts,
        explicit_lang=language_code,
    )

    # Build concatenated act word/char sequence with per-cue index bounds
    all_words: list[str] = []
    cue_word_bounds: list[tuple[int, int]] = []
    merged_tts_parts: list[str] = []
    for cue in act_cues:
        tts = str(cue.get("tts") or "")
        merged_tts_parts.append(tts)
        toks = [w for w, _ in cloud_align.tokenize_tts_words_with_punct(tts, lang=eff_lang)]
        start_w = len(all_words)
        if not toks:
            toks = ["word"]
        all_words.extend(toks)
        cue_word_bounds.append((start_w, len(all_words) - 1))

    phrases = cloud_align._extract_speech_context_phrases(" ".join(merged_tts_parts), max_phrases=200)
    env = cloud_align.extract_speech_envelope(act_wav_path, fps=FPS)
    stt_words = cloud_align.transcribe_long_wav_gcp_stt(
        act_wav_path,
        phrases=phrases,
        project=eff_project,
        token_provider=eff_tp,
        env=env,
        fps=FPS,
        language_code=stt_lang,
        stt_call_fn=stt_call_fn,
    )
    if not stt_words:
        raise RuntimeError(f"Cloud STT 对整幕音频 {act_wav_path} 返回 0 个词，无法执行 STT 切分")

    aligned = cloud_align.align_stt_words_to_tts(all_words, stt_words, total_frames, env=env, fps=FPS)

    warnings: list[str] = []
    cut_samples = [0]
    chosen_valleys: list[dict | None] = []
    min_step = max(samples_per_frame, int(round(min_cue_s * sr)))

    for i in range(len(act_cues) - 1):
        prev_last_idx = cue_word_bounds[i][1]
        next_first_idx = cue_word_bounds[i + 1][0]
        prev_end_s = aligned[prev_last_idx]["end_frame"] / float(FPS)
        next_start_s = aligned[next_first_idx]["frame"] / float(FPS)
        if next_start_s < prev_end_s:
            next_start_s = prev_end_s
        target_s = 0.5 * (prev_end_s + next_start_s)

        # Priority 1: silence valley overlapping the exact [prev_end_s, next_start_s] word gap
        gap_valleys = [
            v for v in valleys
            if v["end"] >= prev_end_s - 0.12 and v["start"] <= next_start_s + 0.12
        ]
        chosen: dict | None = None
        if gap_valleys:
            strict_inside = [
                v for v in gap_valleys
                if prev_end_s - 0.05 <= v["mid"] <= next_start_s + 0.05
            ]
            pool = strict_inside or gap_valleys
            chosen = min(pool, key=lambda v: abs(v["mid"] - target_s) - min(0.5, v["dur"]) * 0.2)
        else:
            near_valleys = [v for v in valleys if abs(v["mid"] - target_s) <= 0.85]
            if near_valleys:
                chosen = min(near_valleys, key=lambda v: abs(v["mid"] - target_s))

        t_cut = chosen["mid"] if chosen is not None else target_s
        if chosen is None:
            warnings.append(
                f"Act {act_no} B{i:02d} ({act_cues[i]['id']}->{act_cues[i+1]['id']}): "
                f"STT 词缝 {prev_end_s:.2f}s..{next_start_s:.2f}s 附近无显著静音谷，直接使用词缝中点 {t_cut:.2f}s"
            )
        frame_idx = int(round(t_cut * FPS))
        cs = frame_idx * samples_per_frame
        cs = max(cut_samples[-1] + min_step, min(len(samples) - (len(act_cues) - 1 - i) * min_step, cs))
        cs = (cs // samples_per_frame) * samples_per_frame
        cut_samples.append(cs)
        chosen_valleys.append(chosen)
    cut_samples.append(len(samples))

    cues_dir = out_dir / "cues"
    acts_dir = out_dir / "acts"
    cues_dir.mkdir(parents=True, exist_ok=True)
    acts_dir.mkdir(parents=True, exist_ok=True)
    fade_len = max(1, int(round(sr * 0.005)))

    records: list[dict] = []
    rebuilt_pcm: list[int] = []
    for i, cue in enumerate(act_cues):
        s0, s1 = cut_samples[i], cut_samples[i + 1]
        seg = apply_edge_fades(samples[s0:s1], fade_in=(i > 0), fade_out=(i < len(act_cues) - 1), fade_len=fade_len)
        cue_wav = cues_dir / f"{cue['id']}.wav"
        write_mono_wav_samples(seg, cue_wav, sr=sr)
        rebuilt_pcm.extend(seg)
        frames = len(seg) // samples_per_frame
        sec = frames / float(FPS)
        tts_txt = str(cue.get("tts") or "")
        wcnt = count_words(tts_txt)
        wpm = round(wcnt / max(0.01, sec / 60.0), 1) if wcnt else 0.0
        v_after = chosen_valleys[i] if i < len(chosen_valleys) else None
        rec = {
            "id": cue["id"],
            "act": act_no,
            "kind": cue.get("kind", "prose"),
            "wav": f"cues/{cue['id']}.wav",
            "seconds": round(sec, 4),
            "frames": frames,
            "words": wcnt,
            "wpm": wpm,
            "cut_valley_dur_s": v_after["dur"] if v_after else None,
            "splitter": "stt:gcp",
        }
        if eff_lang == "zh":
            zh_units = gemini_tts.count_zh_speech_units(tts_txt)
            cpm = round(gemini_tts.measure_zh_cpm(tts_txt, sec), 1)
            rec["zh_chars"] = zh_units
            rec["zh_cpm"] = cpm
            if sec >= 4.0 and zh_units >= 25 and not (gemini_tts.ZH_CPM_BOUNDS[0] <= cpm <= gemini_tts.ZH_CPM_BOUNDS[1]):
                warnings.append(
                    f"[ZH-PACE] Act {act_no} {cue['id']}: 中文语速 {cpm:.1f} 字/分 ({zh_units} 字 / {sec:.2f}s) "
                    f"偏离 {int(gemini_tts.ZH_CPM_BOUNDS[0])}–{int(gemini_tts.ZH_CPM_BOUNDS[1])} 字/分"
                )
        records.append(rec)

    write_mono_wav_samples(rebuilt_pcm, acts_dir / f"act{act_no}.wav", sr=sr)
    return records, warnings


def _tokens_match_fuzzy(a: str, b: str) -> bool:
    if not a or not b:
        return False
    if a == b:
        return True
    if cloud_align._DIGIT_TO_WORD.get(a) == b or cloud_align._WORD_TO_DIGIT.get(a) == b:
        return True
    if len(a) >= 4 and len(b) >= 4 and (a in b or b in a):
        return True
    return cloud_align._word_pair_score(a, b) >= 1.8


def _edge_match_stats(spoken_words: list[dict], target_tokens: list[str]) -> tuple[int, float]:
    """Count how many of spoken_words match target_tokens (with normalized + digit/word fuzzy matching)."""
    spoken_norms = [cloud_align._norm_stt_token(w.get("word", "")) for w in spoken_words]
    spoken_norms = [t for t in spoken_norms if t]
    if not spoken_norms or not target_tokens:
        return 0, 0.0
    hits = sum(1 for st in spoken_norms if any(_tokens_match_fuzzy(st, tt) for tt in target_tokens))
    return hits, hits / float(len(spoken_norms))


def _find_target_phrase_start_s(spoken_words: list[dict], target_head: list[str]) -> float | None:
    """Locate earliest timestamp in spoken_words where >=2 words of target_head[:5] appear consecutively."""
    if not spoken_words or not target_head:
        return None
    norms = [cloud_align._norm_stt_token(w.get("word", "")) for w in spoken_words]
    head = target_head[:5]
    for idx in range(len(norms)):
        if _tokens_match_fuzzy(norms[idx], head[0]):
            if len(head) == 1:
                prev_end = spoken_words[idx - 1]["end_s"] if idx > 0 else 0.0
                return 0.5 * (prev_end + spoken_words[idx]["start_s"])
            look = norms[idx + 1 : idx + 4]
            if any(_tokens_match_fuzzy(t, h) for t in look for h in head[1:3]):
                prev_end = spoken_words[idx - 1]["end_s"] if idx > 0 else 0.0
                return 0.5 * (prev_end + spoken_words[idx]["start_s"])
    return None


def _stt_transcribe_cue_edges(
    wav_path: Path,
    dur_s: float,
    phrases: list[str],
    *,
    project: str | None = None,
    token_provider=None,
    stt_call_fn=None,
    edge_win_s: float = 11.0,
    language_code: str = "en-US",
) -> tuple[list[dict], list[dict]]:
    """Return (head_words, tail_words) for a single cue WAV via Cloud STT."""
    is_zh = str(language_code or "").lower().startswith(("zh", "cmn"))
    if dur_s <= edge_win_s * 1.8:
        words = cloud_align.transcribe_wav_gcp_stt(
            wav_path,
            phrases=phrases,
            project=project,
            token_provider=token_provider,
            language_code=language_code,
            stt_call_fn=stt_call_fn,
        )
        if is_zh:
            words = cloud_align._expand_stt_words_for_zh(words)
        return words, words
    head_words = cloud_align.transcribe_wav_gcp_stt(
        wav_path,
        phrases=phrases,
        project=project,
        token_provider=token_provider,
        start_s=0.0,
        end_s=min(dur_s, edge_win_s),
        language_code=language_code,
        stt_call_fn=stt_call_fn,
    )
    tail_words = cloud_align.transcribe_wav_gcp_stt(
        wav_path,
        phrases=phrases,
        project=project,
        token_provider=token_provider,
        start_s=max(0.0, dur_s - edge_win_s),
        end_s=dur_s,
        language_code=language_code,
        stt_call_fn=stt_call_fn,
    )
    if is_zh:
        head_words = cloud_align._expand_stt_words_for_zh(head_words)
        tail_words = cloud_align._expand_stt_words_for_zh(tail_words)
    return head_words, tail_words


def detect_mid_cue_silence(
    samples: list[int],
    sr: int = RATE_HZ,
    *,
    edge_margin_s: float = 0.60,
    thresh_db: float = -38.0,
    win_ms: float = 50.0,
) -> tuple[float, float]:
    """Detect abnormal interior silence/dropout spans inside a dry cue WAV (Gemini TTS codec-collapse fingerprint)."""
    win = max(1, int(round(sr * win_ms / 1000.0)))
    n = len(samples)
    start_sample = int(round(edge_margin_s * sr))
    end_sample = n - start_sample
    if end_sample - start_sample < win * 2:
        return 0.0, 0.0
    max_run = 0
    max_end_idx = 0
    cur_run = 0
    step_w = win
    n_wins = (end_sample - start_sample) // step_w
    for idx in range(n_wins):
        s0 = start_sample + idx * step_w
        s1 = s0 + step_w
        acc = 0.0
        cnt = 0
        for pos in range(s0, s1, 8):
            v = samples[pos]
            acc += v * v
            cnt += 1
        rms = math.sqrt(acc / max(1, cnt)) / 32768.0
        db = 20.0 * math.log10(max(rms, 1e-7))
        if db < thresh_db:
            cur_run += 1
            if cur_run > max_run:
                max_run = cur_run
                max_end_idx = idx + 1
        else:
            cur_run = 0
    dur_s = round(max_run * (win_ms / 1000.0), 3)
    at_s = round(edge_margin_s + max(0, max_end_idx - max_run) * (win_ms / 1000.0), 2) if max_run > 0 else 0.0
    return dur_s, at_s


def verify_act_boundaries(
    lecture_id: str,
    *,
    voice_dir: Path | None = None,
    intake_dir: Path | None = None,
    root: Path = ROOT,
    acts: list[int] | None = None,
    min_boundary_s: float = 0.10,
    min_question_trail_s: float = 0.10,
    max_mid_silence_s: float = DEFAULT_MAX_MID_SILENCE_S,
    thresh_db: float = -35.0,
    verify_stt: bool = False,
    project: str | None = None,
    token_provider=None,
    stt_call_fn=None,
    stt_workers: int = 6,
) -> dict:
    """Verify inter-cue silence margins, #449 Question-Hold anti-truncation gate, and optional STT edge verification."""
    slug = lecture_id.strip().lower()
    idir = Path(intake_dir).resolve() if intake_dir is not None else (root / "intake" / slug)
    vdir = Path(voice_dir).resolve() if voice_dir is not None else (root / "local" / "voice" / slug)

    brief = json.loads((idir / "brief.json").read_text(encoding="utf-8")) if (idir / "brief.json").is_file() else {}
    narration = json.loads((idir / "narration.json").read_text(encoding="utf-8"))
    manifest = json.loads((vdir / "voice-manifest.json").read_text(encoding="utf-8"))
    vm_by_id = {c["id"]: c for c in manifest.get("cues", [])}
    sample_tts = " ".join(str(c.get("tts") or "") for c in narration[:3])
    audio_lang = cloud_align.resolve_audio_language(brief, sample_tts)
    stt_lang = cloud_align.resolve_stt_language_code(brief, sample_tts)

    act_counts = scaffold_40m.resolve_act_scene_counts(brief, len(narration))
    total_acts = len(act_counts)
    target_acts = list(acts) if acts else list(range(1, total_acts + 1))

    eff_project = project
    eff_tp = token_provider
    if verify_stt and stt_call_fn is None:
        if eff_project is None:
            eff_project = gemini_tts.resolve_vertex_project(None)
        if eff_tp is None:
            eff_tp = gemini_tts.VertexTokenProvider()

    errors: list[str] = []
    warnings: list[str] = []
    act_reports: dict[str, list[dict]] = {}
    stt_reports: dict[str, list[dict]] = {}

    for act_no in target_acts:
        s0, s1 = scaffold_40m.act_slice_bounds(act_counts, act_no)
        act_nar = narration[s0:s1]
        act_wav_path = vdir / "acts" / f"act{act_no}.wav"
        act_valleys: list[dict] = []
        if act_wav_path.is_file():
            act_samples, act_sr = read_mono_wav_samples(act_wav_path)
            act_valleys = detect_rms_valleys(act_samples, sr=act_sr, thresh_db=thresh_db, min_dur_s=0.18)

        metrics = []
        for cue in act_nar:
            cid = cue["id"]
            vm_row = vm_by_id.get(cid)
            if not vm_row:
                errors.append(f"[Act {act_no}] voice-manifest.json 缺少意群 {cid}")
                continue
            wav_p = vdir / vm_row["wav"]
            if not wav_p.is_file():
                errors.append(f"[Act {act_no}] 缺少音频文件 {wav_p}")
                continue
            samples, sr = read_mono_wav_samples(wav_p)
            m = measure_cue_edge_silence(samples, sr=sr, thresh_db=thresh_db)
            mid_sil_s, mid_sil_at_s = detect_mid_cue_silence(samples, sr=sr)
            m["id"] = cid
            m["kind"] = cue.get("kind", "prose")
            m["frames"] = int(vm_row["frames"])
            m["wav_path"] = wav_p
            m["tts"] = str(cue.get("tts") or "")
            m["max_mid_silence_s"] = mid_sil_s
            m["max_mid_silence_at_s"] = mid_sil_at_s
            if max_mid_silence_s > 0:
                if mid_sil_s >= max_mid_silence_s:
                    errors.append(
                        f"[TTS-GLITCH-SILENCE] Act {act_no} {cid} (@+{mid_sil_at_s:.2f}s): "
                        f"分镜内部出现 {mid_sil_s:.2f}s 异常静音/掉音断层（>={max_mid_silence_s:.2f}s），"
                        f"高度疑似 Gemini TTS 声码器崩坏/电流吞字，请实耳核验并重录该镜"
                    )
                elif mid_sil_s >= 1.20:
                    warnings.append(
                        f"[TTS-MID-PAUSE] Act {act_no} {cid} (@+{mid_sil_at_s:.2f}s): "
                        f"分镜内部出现 {mid_sil_s:.2f}s 偏长停顿，建议抽听确认非 TTS 杂音"
                    )
            if audio_lang == "zh":
                hy = gemini_tts.find_zh_tts_hyphens(m["tts"])
                if hy:
                    warnings.append(
                        f"[ZH-HYPHEN] Act {act_no} {cid}: 中文 tts 含 ASCII 连字符 {hy}（易被定制音色读作「杠」）"
                    )
                zh_units = gemini_tts.count_zh_speech_units(m["tts"])
                if m["duration_s"] >= 4.0 and zh_units >= 25:
                    cpm = gemini_tts.measure_zh_cpm(m["tts"], m["duration_s"])
                    m["zh_cpm"] = round(cpm, 1)
                    if not (gemini_tts.ZH_CPM_BOUNDS[0] <= cpm <= gemini_tts.ZH_CPM_BOUNDS[1]):
                        warnings.append(
                            f"[ZH-PACE] Act {act_no} {cid}: 中文语速 {cpm:.1f} 字/分 ({zh_units} 字 / {m['duration_s']:.2f}s) "
                            f"偏离 {int(gemini_tts.ZH_CPM_BOUNDS[0])}–{int(gemini_tts.ZH_CPM_BOUNDS[1])} 字/分"
                        )
            metrics.append(m)

        cum_s = 0.0
        boundaries_info: list[dict] = []
        for i, cur in enumerate(metrics):
            cum_s += cur["duration_s"]
            is_last = i == len(metrics) - 1
            is_question = cur["kind"] == "question"

            if not is_last:
                nxt = metrics[i + 1]
                gap_s = round(cur["trail_silence_s"] + nxt["lead_silence_s"], 4)
                suggestion = None
                if act_valleys:
                    near = [v for v in act_valleys if abs(v["mid"] - cum_s) <= 8.0 and v["dur"] >= 0.22]
                    if near:
                        pick = min(near, key=lambda v: abs(v["mid"] - cum_s))
                        delta_s = round(pick["mid"] - cum_s, 3)
                        suggestion = {
                            "valley_start": pick["start"],
                            "valley_end": pick["end"],
                            "valley_mid": pick["mid"],
                            "valley_dur": pick["dur"],
                            "delta_s": delta_s,
                            "delta_frames": int(round(delta_s * FPS)),
                        }

                b_rec = {
                    "boundary_idx": i,
                    "after_cue": cur["id"],
                    "after_kind": cur["kind"],
                    "next_cue": nxt["id"],
                    "cut_sec": round(cum_s, 3),
                    "trail_silence_s": cur["trail_silence_s"],
                    "lead_silence_s": nxt["lead_silence_s"],
                    "boundary_silence_s": gap_s,
                    "tail_rms_db": cur["tail_rms_db"],
                    "head_rms_db": nxt["head_rms_db"],
                    "suggested_valley": suggestion,
                }
                boundaries_info.append(b_rec)

                # Gate 1 (#449 critical): question cue MUST finish cleanly in silence before 3.0s hold!
                if is_question and (cur["trail_silence_s"] < min_question_trail_s and cur["tail_rms_db"] > -33.0):
                    hint = (
                        f"（建议移至静音谷 {suggestion['valley_mid']:.3f}s，Δ={suggestion['delta_s']:+.3f}s / {suggestion['delta_frames']:+d}f）"
                        if suggestion
                        else ""
                    )
                    errors.append(
                        f"[#449 QUESTION-CLIP] Act {act_no} s{i+1:02d} {cur['id']} -> {nxt['id']} (@{cum_s:.2f}s): "
                        f"提问镜进入 3.0s 思考窗前句尾被截断！trail_sil={cur['trail_silence_s']:.3f}s (<{min_question_trail_s:.2f}s), "
                        f"tail_rms={cur['tail_rms_db']:.1f}dB, next_lead_sil={nxt['lead_silence_s']:.3f}s{hint}"
                    )
                # Gate 2: regular inter-cue mid-word / mid-sentence cut
                elif (
                    gap_s < min_boundary_s
                    or (cur["trail_silence_s"] < 0.04 and cur["tail_rms_db"] > -30.0)
                    or (nxt["lead_silence_s"] < 0.03 and nxt["head_rms_db"] > -30.0)
                ):
                    hint = (
                        f"（最近静音谷 {suggestion['valley_mid']:.3f}s，Δ={suggestion['delta_s']:+.3f}s / {suggestion['delta_frames']:+d}f）"
                        if suggestion
                        else ""
                    )
                    errors.append(
                        f"[BOUNDARY-CLIP] Act {act_no} s{i+1:02d} {cur['id']} -> {nxt['id']} (@{cum_s:.2f}s): "
                        f"句界切在有声段！trail_sil={cur['trail_silence_s']:.3f}s (tail={cur['tail_rms_db']:.1f}dB), "
                        f"lead_sil={nxt['lead_silence_s']:.3f}s (head={nxt['head_rms_db']:.1f}dB), gap={gap_s:.3f}s{hint}"
                    )
                elif gap_s < 0.16:
                    warnings.append(
                        f"[TIGHT-VALLEY] Act {act_no} s{i+1:02d} {cur['id']} -> {nxt['id']} (@{cum_s:.2f}s): gap={gap_s:.3f}s 偏紧"
                    )
            else:
                # Final cue in act
                if is_question and cur["trail_silence_s"] < min_question_trail_s and cur["tail_rms_db"] > -33.0:
                    errors.append(
                        f"[#449 QUESTION-CLIP] Act {act_no} 末镜提问 {cur['id']}: trail_sil={cur['trail_silence_s']:.3f}s, tail_rms={cur['tail_rms_db']:.1f}dB"
                    )
                elif cur["trail_silence_s"] < 0.03 and cur["tail_rms_db"] > -28.0:
                    warnings.append(
                        f"[ACT-TAIL-TIGHT] Act {act_no} 末镜 {cur['id']}: trail_sil={cur['trail_silence_s']:.3f}s, tail_rms={cur['tail_rms_db']:.1f}dB"
                    )
        act_reports[f"act{act_no}"] = boundaries_info

        if verify_stt and metrics:
            # Concurrently transcribe head/tail edges of every cue WAV in this act via Cloud STT
            def _probe_cue(idx_and_m: tuple[int, dict]) -> tuple[int, list[dict], list[dict]]:
                idx_m, m_item = idx_and_m
                ctx_texts = [m_item["tts"]]
                if idx_m > 0:
                    ctx_texts.append(metrics[idx_m - 1]["tts"])
                if idx_m + 1 < len(metrics):
                    ctx_texts.append(metrics[idx_m + 1]["tts"])
                phrases = cloud_align._extract_speech_context_phrases(" ".join(ctx_texts), max_phrases=120)
                hw, tw = _stt_transcribe_cue_edges(
                    m_item["wav_path"],
                    m_item["duration_s"],
                    phrases,
                    project=eff_project,
                    token_provider=eff_tp,
                    stt_call_fn=stt_call_fn,
                    language_code=stt_lang,
                )
                return idx_m, hw, tw

            indexed = list(enumerate(metrics))
            pool_n = max(1, min(int(stt_workers or 1), len(indexed)))
            if pool_n > 1 and stt_call_fn is None:
                with ThreadPoolExecutor(max_workers=pool_n) as pool:
                    probed = list(pool.map(_probe_cue, indexed))
            else:
                probed = [_probe_cue(it) for it in indexed]
            edges_by_idx = {idx_m: (hw, tw) for idx_m, hw, tw in probed}

            cue_starts_s: list[float] = []
            acc_t = 0.0
            for m_item in metrics:
                cue_starts_s.append(acc_t)
                acc_t += m_item["duration_s"]

            norm_lists = [
                [
                    cloud_align._norm_stt_token(w)
                    for w, _ in cloud_align.tokenize_tts_words_with_punct(m_item["tts"], lang=audio_lang)
                    if cloud_align._norm_stt_token(w)
                ]
                for m_item in metrics
            ]
            edge_k = 8 if audio_lang == "zh" else 5
            own_k = 16 if audio_lang == "zh" else 10
            neighbor_k = 28 if audio_lang == "zh" else 18
            act_stt_rows: list[dict] = []
            flagged_boundaries: set[int] = set()

            for i, cur in enumerate(metrics):
                hw, tw = edges_by_idx[i]
                head_5 = hw[:edge_k]
                tail_5 = tw[-edge_k:] if tw else []
                own_head = norm_lists[i][:own_k]
                own_tail = norm_lists[i][-own_k:]
                own_h_hits, own_h_ratio = _edge_match_stats(head_5, own_head)
                own_t_hits, own_t_ratio = _edge_match_stats(tail_5, own_tail)
                join_sep = "" if audio_lang == "zh" else " "
                row_diag: dict = {
                    "id": cur["id"],
                    "head_spoken": join_sep.join(w["word"] for w in head_5),
                    "tail_spoken": join_sep.join(w["word"] for w in tail_5),
                    "own_head_ratio": round(own_h_ratio, 3),
                    "own_tail_ratio": round(own_t_ratio, 3),
                }

                # Check head against previous cue's tail (catches prev tail stolen into cur head, e.g. #03 -> #04 6s bug)
                if i > 0 and head_5:
                    prev_tail = norm_lists[i - 1][-neighbor_k:]
                    prev_hits, prev_ratio = _edge_match_stats(head_5, prev_tail)
                    row_diag["prev_tail_overlap"] = round(prev_ratio, 3)
                    if (prev_hits >= 2 and own_h_hits == 0) or (
                        prev_hits >= 3 and prev_ratio >= own_h_ratio + 0.30 and own_h_ratio < 0.35
                    ):
                        # Locate true onset of cur's own head inside cur WAV to suggest exact shift
                        delta_s = _find_target_phrase_start_s(hw, own_head)
                        if delta_s is None and cur["duration_s"] > 11.0:
                            full_w = cloud_align.transcribe_wav_gcp_stt(
                                cur["wav_path"],
                                phrases=cloud_align._extract_speech_context_phrases(cur["tts"], max_phrases=80),
                                project=eff_project,
                                token_provider=eff_tp,
                                language_code=stt_lang,
                                stt_call_fn=stt_call_fn,
                            )
                            if audio_lang == "zh":
                                full_w = cloud_align._expand_stt_words_for_zh(full_w)
                            delta_s = _find_target_phrase_start_s(full_w, own_head)
                        raw_new_cut = cue_starts_s[i] + (delta_s if delta_s is not None else 0.0)
                        snapped_cut = raw_new_cut
                        if delta_s is not None and act_valleys:
                            near_v = [v for v in act_valleys if abs(v["mid"] - raw_new_cut) <= 1.2]
                            if near_v:
                                snapped_cut = min(near_v, key=lambda v: abs(v["mid"] - raw_new_cut))["mid"]
                                delta_s = snapped_cut - cue_starts_s[i]
                        shift_hint = (
                            f"；建议将 {metrics[i-1]['id']}->{cur['id']} 切点平移 {delta_s:+.2f}s 至 {snapped_cut:.3f}s"
                            if delta_s is not None
                            else ""
                        )
                        row_diag["suggested_shift_s"] = round(delta_s, 3) if delta_s is not None else None
                        row_diag["suggested_cut_sec"] = round(snapped_cut, 3) if delta_s is not None else None
                        flagged_boundaries.add(i - 1)
                        errors.append(
                            f"[STT-MISCUT] Act {act_no} s{i+1:02d} {cur['id']} 开头混入上镜 {metrics[i-1]['id']} 尾句"
                            f"（实听开头: {row_diag['head_spoken']!r}, prev_hit={prev_hits}/{len(head_5)}, "
                            f"own_hit={own_h_hits}/{len(head_5)}{shift_hint}）"
                        )

                # Check tail against next cue's head (catches next head stolen into cur tail)
                if i + 1 < len(metrics) and tail_5:
                    next_head = norm_lists[i + 1][:neighbor_k]
                    next_hits, next_ratio = _edge_match_stats(tail_5, next_head)
                    row_diag["next_head_overlap"] = round(next_ratio, 3)
                    if (next_hits >= 2 and own_t_hits == 0) or (
                        next_hits >= 3 and next_ratio >= own_t_ratio + 0.30 and own_t_ratio < 0.35
                    ):
                        # Find where next cue's head begins inside cur's tail window
                        local_cut = _find_target_phrase_start_s(tw, next_head)
                        delta_s = (local_cut - cur["duration_s"]) if local_cut is not None else None
                        boundary_s = cue_starts_s[i] + cur["duration_s"]
                        snapped_cut = boundary_s + (delta_s if delta_s is not None else 0.0)
                        if delta_s is not None and act_valleys:
                            near_v = [v for v in act_valleys if abs(v["mid"] - snapped_cut) <= 1.2]
                            if near_v:
                                snapped_cut = min(near_v, key=lambda v: abs(v["mid"] - snapped_cut))["mid"]
                                delta_s = snapped_cut - boundary_s
                        shift_hint = (
                            f"；建议将 {cur['id']}->{metrics[i+1]['id']} 切点平移 {delta_s:+.2f}s 至 {snapped_cut:.3f}s"
                            if delta_s is not None
                            else ""
                        )
                        row_diag["suggested_shift_s"] = round(delta_s, 3) if delta_s is not None else None
                        row_diag["suggested_cut_sec"] = round(snapped_cut, 3) if delta_s is not None else None
                        flagged_boundaries.add(i)
                        errors.append(
                            f"[STT-MISCUT] Act {act_no} s{i+1:02d} {cur['id']} 结尾混入下镜 {metrics[i+1]['id']} 开头"
                            f"（实听结尾: {row_diag['tail_spoken']!r}, next_hit={next_hits}/{len(tail_5)}, "
                            f"own_hit={own_t_hits}/{len(tail_5)}{shift_hint}）"
                        )
                act_stt_rows.append(row_diag)
            stt_reports[f"act{act_no}"] = act_stt_rows

    result_doc = {
        "lecture": slug,
        "ok": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "acts": act_reports,
    }
    if verify_stt:
        result_doc["stt_checks"] = stt_reports
    return result_doc


def reslice_boundary(
    lecture_id: str,
    act_no: int,
    after_cue_id: str,
    new_cut_sec: float,
    *,
    voice_dir: Path | None = None,
    intake_dir: Path | None = None,
    root: Path = ROOT,
    snap_valley: bool = True,
) -> dict:
    """Zero-TTS boundary repair (#449): move cut between cue[i] and cue[i+1] inside acts/act<k>.wav keeping total frames constant."""
    slug = lecture_id.strip().lower()
    idir = Path(intake_dir).resolve() if intake_dir is not None else (root / "intake" / slug)
    vdir = Path(voice_dir).resolve() if voice_dir is not None else (root / "local" / "voice" / slug)

    brief = json.loads((idir / "brief.json").read_text(encoding="utf-8")) if (idir / "brief.json").is_file() else {}
    narration = json.loads((idir / "narration.json").read_text(encoding="utf-8"))
    manifest_path = vdir / "voice-manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    vm_by_id = {c["id"]: c for c in manifest["cues"]}

    act_counts = scaffold_40m.resolve_act_scene_counts(brief, len(narration))
    s0, s1 = scaffold_40m.act_slice_bounds(act_counts, act_no)
    act_nar = narration[s0:s1]
    act_ids = [c["id"] for c in act_nar]
    if after_cue_id not in act_ids[:-1]:
        raise ValueError(f"{after_cue_id!r} 不是 Act {act_no} 的非末镜意群（可选：{act_ids[:-1]}）")
    b_idx = act_ids.index(after_cue_id)
    prev_id, next_id = act_ids[b_idx], act_ids[b_idx + 1]

    act_wav = vdir / "acts" / f"act{act_no}.wav"
    if not act_wav.is_file():
        raise FileNotFoundError(f"缺少整幕母带 {act_wav}，请先运行 build-act-wavs 或整幕合成")
    samples, sr = read_mono_wav_samples(act_wav)
    spf = sr // FPS

    pair_start_frames = sum(int(vm_by_id[cid]["frames"]) for cid in act_ids[:b_idx])
    pair_total_frames = int(vm_by_id[prev_id]["frames"]) + int(vm_by_id[next_id]["frames"])
    pair_end_frames = pair_start_frames + pair_total_frames

    target_sample = int(round(new_cut_sec * FPS)) * spf
    if snap_valley:
        valleys = detect_rms_valleys(samples, sr=sr)
        target_sample, _ = snap_cut_to_valley(new_cut_sec, None, valleys, sr=sr)

    new_cut_frame = target_sample // spf
    if not (pair_start_frames + FPS <= new_cut_frame <= pair_end_frames - FPS):
        raise ValueError(
            f"新切点 {new_cut_frame / FPS:.3f}s 超出相邻两镜安全区间 [{(pair_start_frames + FPS)/FPS:.2f}s, {(pair_end_frames - FPS)/FPS:.2f}s]"
        )

    new_prev_frames = new_cut_frame - pair_start_frames
    new_next_frames = pair_end_frames - new_cut_frame
    assert new_prev_frames + new_next_frames == pair_total_frames

    fade_len = max(1, int(round(sr * 0.005)))
    seg_prev = apply_edge_fades(
        samples[pair_start_frames * spf : new_cut_frame * spf],
        fade_in=(b_idx > 0),
        fade_out=True,
        fade_len=fade_len,
    )
    seg_next = apply_edge_fades(
        samples[new_cut_frame * spf : pair_end_frames * spf],
        fade_in=True,
        fade_out=(b_idx + 1 < len(act_ids) - 1),
        fade_len=fade_len,
    )
    write_mono_wav_samples(seg_prev, vdir / vm_by_id[prev_id]["wav"], sr=sr)
    write_mono_wav_samples(seg_next, vdir / vm_by_id[next_id]["wav"], sr=sr)

    vm_by_id[prev_id]["frames"] = new_prev_frames
    vm_by_id[prev_id]["seconds"] = round(new_prev_frames / float(FPS), 4)
    vm_by_id[next_id]["frames"] = new_next_frames
    vm_by_id[next_id]["seconds"] = round(new_next_frames / float(FPS), 4)
    manifest["total_frames"] = sum(int(c["frames"]) for c in manifest["cues"])
    manifest["total_seconds"] = round(sum(float(c["seconds"]) for c in manifest["cues"]), 4)
    tmp = manifest_path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(manifest_path)

    # Rebuild acts/act<k>.wav from updated cues so edge fades stay in sync
    scaffold_40m.build_act_wavs(slug, root=root, voice_dir=vdir, intake_dir=idir, acts=[act_no], force=True)
    return {
        "act": act_no,
        "prev_id": prev_id,
        "next_id": next_id,
        "prev_frames": new_prev_frames,
        "next_frames": new_next_frames,
        "total_pair_frames": pair_total_frames,
        "cut_sec": round(new_cut_frame / float(FPS), 4),
    }


def _slice_16k_wav_b64(samples: list[int], start_s: float, end_s: float, sr: int = RATE_HZ) -> str:
    step = max(1, sr // 16000)
    out_sr = sr // step
    i0 = max(0, int(round(start_s * sr)))
    i1 = min(len(samples), int(round(end_s * sr)))
    dec = samples[i0:i1:step]
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(out_sr)
        wf.writeframes(struct.pack(f"<{len(dec)}h", *dec))
    return base64.b64encode(buf.getvalue()).decode("ascii")


def synth_whole_act_continuous(
    slug: str,
    act_no: int,
    *,
    intake_dir: Path,
    voice_dir: Path,
    raw_dir: Path,
    voice: str | None = None,
    model: str | None = None,
    backend: str | None = None,
    style_metadata: str | None = None,
    project: str | None = None,
    location: str = "global",
    force: bool = False,
    use_stt: bool = False,
    tts_call_fn=None,
    stt_call_fn=None,
) -> tuple[list[dict], list[str]]:
    """Synthesize a continuous whole-act take via Gemini TTS and split cleanly along silence valleys or STT word boundaries."""
    gemini_tts.load_repo_dotenv(intake_dir.resolve().parents[1] if len(intake_dir.resolve().parents) >= 2 else ROOT)
    brief = json.loads((intake_dir / "brief.json").read_text(encoding="utf-8"))
    narration = json.loads((intake_dir / "narration.json").read_text(encoding="utf-8"))
    act_counts = scaffold_40m.resolve_act_scene_counts(brief, len(narration))
    s0, s1 = scaffold_40m.act_slice_bounds(act_counts, act_no)
    act_cues = narration[s0:s1]

    raw_dir.mkdir(parents=True, exist_ok=True)
    raw_wav = raw_dir / f"act{act_no}_continuous.wav"
    merged_text = "\n\n".join(c["tts"].strip() for c in act_cues)
    cfg = gemini_tts.resolve_tts_settings(
        brief,
        voice=voice,
        model=model,
        backend=backend,
        style_metadata=style_metadata,
        default_model=gemini_tts.MODEL_V38,
        default_backend="vertex",
        sample_text=merged_text,
    )
    eff_voice = cfg["voice"]
    eff_model = cfg["model"]
    eff_backend = cfg["backend"]
    eff_lang = cfg["audio_language"]
    eff_sm = cfg["style_metadata"]

    pre_warnings: list[str] = []
    if eff_lang == "zh":
        for cue in act_cues:
            hy = gemini_tts.find_zh_tts_hyphens(cue.get("tts", ""))
            if hy:
                pre_warnings.append(
                    f"[ZH-HYPHEN] Act {act_no} {cue['id']}: 中文 tts 含 ASCII 连字符 {hy}（定制音色易误读为「杠」，建议改为空格或中文表达）"
                )

    prompt = merged_text if eff_sm else gemini_tts.build_director_prompt(merged_text, model=eff_model, brief=brief)

    if force or not raw_wav.is_file() or raw_wav.stat().st_size == 0:
        if tts_call_fn is not None:
            pcm, sr = tts_call_fn(eff_model, eff_voice, prompt, style_metadata=eff_sm, backend=eff_backend)
        elif eff_backend == "vertex":
            proj = gemini_tts.resolve_vertex_project(project)
            tp = gemini_tts.VertexTokenProvider()
            pcm, sr = gemini_tts.call_gemini_tts(
                None, eff_model, eff_voice, prompt,
                timeout=360, retries=4, backend="vertex",
                project=proj, location=location, token_provider=tp,
                style_metadata=eff_sm,
            )
        else:
            import os
            api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
            if not api_key:
                raise RuntimeError("AI Studio 模式需要设置 GEMINI_API_KEY")
            pcm, sr = gemini_tts.call_gemini_tts(
                api_key, eff_model, eff_voice, prompt,
                timeout=360, retries=4, backend="aistudio",
                style_metadata=eff_sm,
            )
        gemini_tts.write_pcm_wav(pcm, raw_wav, sample_rate=sr)
        gemini_tts.normalize_audio_file(
            raw_wav,
            target_lufs=gemini_tts.DEFAULT_TARGET_VOICE_LUFS,
            output_rate=RATE_HZ,
            channels=1,
            codec_args=["-c:a", "pcm_s16le"],
        )

    if eff_lang == "zh" and raw_wav.is_file():
        act_dur = gemini_tts.wav_duration(raw_wav)
        act_cpm = gemini_tts.measure_zh_cpm(merged_text, act_dur)
        if act_dur >= 6.0 and not (gemini_tts.ZH_CPM_BOUNDS[0] <= act_cpm <= gemini_tts.ZH_CPM_BOUNDS[1]):
            pre_warnings.append(
                f"[ZH-PACE] Act {act_no} 整幕平均语速 {act_cpm:.1f} 字/分 ({act_dur:.2f}s) "
                f"偏离 {int(gemini_tts.ZH_CPM_BOUNDS[0])}–{int(gemini_tts.ZH_CPM_BOUNDS[1])} 字/分"
            )

    if use_stt:
        recs, warns = split_act_wav_stt(
            raw_wav,
            act_cues,
            voice_dir,
            act_no=act_no,
            project=project,
            audio_language=eff_lang,
            stt_call_fn=stt_call_fn,
        )
    else:
        recs, warns = split_act_wav_acoustic(
            raw_wav,
            act_cues,
            voice_dir,
            act_no=act_no,
            audio_language=eff_lang,
        )
    return recs, pre_warnings + warns


def _update_voice_manifest(
    voice_dir: Path,
    narration: list[dict],
    new_records: list[dict],
    *,
    slug: str,
    model: str = gemini_tts.MODEL_V38,
    voice: str = "Orus",
    audio_language: str | None = None,
    style_metadata: str | None = None,
) -> Path:
    manifest_path = voice_dir / "voice-manifest.json"
    cue_by_id: dict[str, dict] = {}
    if manifest_path.is_file():
        old = json.loads(manifest_path.read_text(encoding="utf-8"))
        for c in old.get("cues", []):
            cue_by_id[c["id"]] = c
    for r in new_records:
        cue_by_id[r["id"]] = {
            "id": r["id"],
            "act": r["act"],
            "kind": r["kind"],
            "wav": r["wav"],
            "seconds": r["seconds"],
            "frames": r["frames"],
        }
    ordered = [cue_by_id[c["id"]] for c in narration if c["id"] in cue_by_id]
    manifest = {
        "lecture": slug,
        "fps": FPS,
        "engine": "gemini-tts",
        "model": model,
        "voice": voice,
        "recording_mode": "whole-act-continuous-single-take",
        "sample_rate": RATE_HZ,
        "total_cues": len(ordered),
        "total_seconds": round(sum(float(c["seconds"]) for c in ordered), 4),
        "total_frames": sum(int(c["frames"]) for c in ordered),
        "cues": ordered,
    }
    if audio_language:
        manifest["audio_language"] = audio_language
    if style_metadata:
        manifest["style_metadata"] = style_metadata
    tmp = manifest_path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(manifest_path)
    return manifest_path


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)

    sp_ver = sub.add_parser("verify-boundaries", help="核验每镜首尾静音余量、#449 提问镜防截断与可选 STT 跨镜错切门禁")
    sp_ver.add_argument("lecture", help="讲次 slug（如 l16、phys101-l01）")
    sp_ver.add_argument("--root", type=Path, default=None, help="可选：worktree / 仓库根目录")
    sp_ver.add_argument("--voice-dir", type=Path, default=None, help="可选：覆盖 local/voice/<slug> 目录")
    sp_ver.add_argument("--intake-dir", type=Path, default=None, help="可选：覆盖 intake/<slug> 目录")
    sp_ver.add_argument("--acts", type=int, nargs="+", default=None, help="可选：仅检查指定幕号")
    sp_ver.add_argument("--min-boundary-s", type=float, default=0.10, help="常规镜间最小合计静音秒数（默认 0.10s）")
    sp_ver.add_argument("--min-question-trail-s", type=float, default=0.10, help="提问镜句尾进入 3s 思考窗前最小静音秒数（默认 0.10s）")
    sp_ver.add_argument("--max-mid-silence-s", type=float, default=DEFAULT_MAX_MID_SILENCE_S, help="镜内异常静音/TTS 声码器崩坏拦截阈值秒数（默认 1.40s，设 0 关闭）")
    sp_ver.add_argument("--verify-stt", action="store_true", help="启用 Cloud STT 核验每镜首 5 词与尾 5 词是否属于本镜，拦截跨镜错切")
    sp_ver.add_argument("--project", default=None, help="GCP Project ID（配合 --verify-stt）")
    sp_ver.add_argument("--json", action="store_true", help="输出完整 JSON 诊断报告")

    sp_spl = sub.add_parser("split-wav", help="将连续整幕 WAV 按静音谷 DP 或 Cloud STT 词级对齐切分为逐镜 60fps WAV 并更新清单")
    sp_spl.add_argument("lecture", help="讲次 slug")
    sp_spl.add_argument("--act", type=int, required=True, help="幕号（1..K）")
    sp_spl.add_argument("--wav", type=Path, required=True, help="连续整幕原始 WAV 路径")
    sp_spl.add_argument("--use-stt", action="store_true", help="使用 Cloud STT 全幕词级强制对齐 + 静音谷下刀（杜绝跨镜错切）")
    sp_spl.add_argument("--project", default=None, help="GCP Project ID（配合 --use-stt）")
    sp_spl.add_argument("--root", type=Path, default=None)
    sp_spl.add_argument("--voice-dir", type=Path, default=None)
    sp_spl.add_argument("--intake-dir", type=Path, default=None)

    sp_res = sub.add_parser("reslice-boundary", help="零重录修复相邻两镜切点（总帧数严格守恒）")
    sp_res.add_argument("lecture", help="讲次 slug")
    sp_res.add_argument("--act", type=int, required=True, help="幕号")
    sp_res.add_argument("--after-cue", required=True, help="前一条意群 ID（切点位于该镜与下一镜之间）")
    sp_res.add_argument("--cut-sec", type=float, required=True, help="act<k>.wav 内的目标静音谷秒数")
    sp_res.add_argument("--root", type=Path, default=None)
    sp_res.add_argument("--voice-dir", type=Path, default=None)
    sp_res.add_argument("--intake-dir", type=Path, default=None)

    sp_syn = sub.add_parser("synth-acts", help="整幕连录 Gemini TTS + 静音谷/STT 切分 + #449 边界自检")
    sp_syn.add_argument("lecture", help="讲次 slug")
    sp_syn.add_argument("--acts", type=int, nargs="+", default=None, help="指定分幕列表（默认全幕）")
    sp_syn.add_argument("--voice", default=None, help="音色名或自定义 voice_* ID（缺省读取 brief.json）")
    sp_syn.add_argument("--model", default=None, help="TTS 模型（缺省读取 brief.tts_model 或 gemini-3.8-flash-tts）")
    sp_syn.add_argument("--backend", choices=("vertex", "aistudio"), default=None, help="API 后端（缺省读取 brief.tts_backend；voice_* 自动选 aistudio）")
    sp_syn.add_argument("--style-metadata", default=None, help="可选：显式指定 Gemini 3.8 speechMetadata.style（缺省读取 brief.tts_style）")
    sp_syn.add_argument("--project", default=None)
    sp_syn.add_argument("--location", default="global")
    sp_syn.add_argument("--use-stt", action="store_true", help="使用 Cloud STT 词级精准切分并自动跑 STT 边界核验")
    sp_syn.add_argument("--force", action="store_true")
    sp_syn.add_argument("--root", type=Path, default=None)
    sp_syn.add_argument("--voice-dir", type=Path, default=None)
    sp_syn.add_argument("--intake-dir", type=Path, default=None)

    a = p.parse_args(argv)
    repo_root = lecture_mod._resolve_repo_root(a.root)
    slug = a.lecture.strip().lower()
    idir = Path(a.intake_dir).resolve() if a.intake_dir else (repo_root / "intake" / slug)
    vdir = Path(a.voice_dir).resolve() if a.voice_dir else (repo_root / "local" / "voice" / slug)

    if a.cmd == "verify-boundaries":
        rep = verify_act_boundaries(
            slug,
            voice_dir=vdir,
            intake_dir=idir,
            root=repo_root,
            acts=a.acts,
            min_boundary_s=a.min_boundary_s,
            min_question_trail_s=a.min_question_trail_s,
            max_mid_silence_s=a.max_mid_silence_s,
            verify_stt=a.verify_stt,
            project=a.project,
        )
        if a.json:
            print(json.dumps(rep, ensure_ascii=False, indent=2))
        else:
            for w in rep["warnings"]:
                print(f"[WARN] {w}", file=sys.stderr)
            if rep["errors"]:
                for e in rep["errors"]:
                    print(f"[ERROR] {e}", file=sys.stderr)
                return 1
            mode_tag = " + STT edge-verified" if a.verify_stt else ""
            print(f"[verify-boundaries] {slug}: PASS ({len(rep['acts'])} acts checked, 0 boundary clips, #449 clean{mode_tag})")
        return 0 if rep["ok"] else 1

    if a.cmd == "split-wav":
        brief = json.loads((idir / "brief.json").read_text(encoding="utf-8")) if (idir / "brief.json").is_file() else {}
        narration = json.loads((idir / "narration.json").read_text(encoding="utf-8"))
        act_counts = scaffold_40m.resolve_act_scene_counts(brief, len(narration))
        s0, s1 = scaffold_40m.act_slice_bounds(act_counts, a.act)
        eff_lang = cloud_align.resolve_audio_language(brief, " ".join(str(c.get("tts") or "") for c in narration[s0:s1][:3]))
        if a.use_stt:
            recs, warns = split_act_wav_stt(
                a.wav, narration[s0:s1], vdir, act_no=a.act, project=a.project, audio_language=eff_lang
            )
        else:
            recs, warns = split_act_wav_acoustic(
                a.wav, narration[s0:s1], vdir, act_no=a.act, audio_language=eff_lang
            )
        mp = _update_voice_manifest(
            vdir, narration, recs, slug=slug,
            model=str(brief.get("tts_model") or gemini_tts.MODEL_V38),
            voice=gemini_tts.strip_voice_prefix(str(brief.get("voice") or "Orus")),
            audio_language=eff_lang,
            style_metadata=brief.get("tts_style"),
        )
        for w in warns:
            print(f"[WARN] {w}", file=sys.stderr)
        rep = verify_act_boundaries(
            slug, voice_dir=vdir, intake_dir=idir, root=repo_root, acts=[a.act],
            verify_stt=a.use_stt, project=a.project,
        )
        if not rep["ok"]:
            for e in rep["errors"]:
                print(f"[ERROR] {e}", file=sys.stderr)
            return 1
        print(f"[split-wav] {slug} Act {a.act}: {len(recs)} cues -> {mp}")
        return 0

    if a.cmd == "reslice-boundary":
        res = reslice_boundary(slug, a.act, a.after_cue, a.cut_sec, voice_dir=vdir, intake_dir=idir, root=repo_root)
        print(f"[reslice-boundary] {json.dumps(res, ensure_ascii=False)}")
        return 0

    if a.cmd == "synth-acts":
        brief = json.loads((idir / "brief.json").read_text(encoding="utf-8"))
        narration = json.loads((idir / "narration.json").read_text(encoding="utf-8"))
        act_counts = scaffold_40m.resolve_act_scene_counts(brief, len(narration))
        target_acts = list(a.acts) if a.acts else list(range(1, len(act_counts) + 1))
        raw_dir = repo_root / "local" / "tmp" / f"{slug}-raw-acts"
        sample_tts = " ".join(str(c.get("tts") or "") for c in narration[:3])
        resolved_tts = gemini_tts.resolve_tts_settings(
            brief,
            voice=a.voice,
            model=a.model,
            backend=a.backend,
            style_metadata=a.style_metadata,
            default_model=gemini_tts.MODEL_V38,
            default_backend="vertex",
            sample_text=sample_tts,
        )
        all_recs: list[dict] = []
        for act_no in target_acts:
            recs, warns = synth_whole_act_continuous(
                slug,
                act_no,
                intake_dir=idir,
                voice_dir=vdir,
                raw_dir=raw_dir,
                voice=a.voice,
                model=a.model,
                backend=a.backend,
                style_metadata=a.style_metadata,
                project=a.project,
                location=a.location,
                force=a.force,
                use_stt=a.use_stt,
            )
            for w in warns:
                print(f"[WARN] {w}", file=sys.stderr)
            all_recs.extend(recs)
            _update_voice_manifest(
                vdir,
                narration,
                all_recs,
                slug=slug,
                model=resolved_tts["model"],
                voice=resolved_tts["voice"],
                audio_language=resolved_tts["audio_language"],
                style_metadata=resolved_tts["style_metadata"],
            )
        rep = verify_act_boundaries(
            slug, voice_dir=vdir, intake_dir=idir, root=repo_root, acts=target_acts,
            verify_stt=a.use_stt, project=a.project,
        )
        if not rep["ok"]:
            for e in rep["errors"]:
                print(f"[ERROR] {e}", file=sys.stderr)
            return 1
        print(f"[synth-acts] {slug}: {len(target_acts)} acts synthesized & verified (#449 clean)")
        return 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

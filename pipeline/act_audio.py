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

import gemini_tts
import lecture as lecture_mod
import scaffold_40m

ROOT = Path(__file__).resolve().parents[1]
RATE_HZ = 48000
FPS = 60
SAMPLES_PER_FRAME = RATE_HZ // FPS  # 800 samples/frame @ 48kHz
FADE_SAMPLES = int(RATE_HZ * 0.005)  # 5ms anti-click edge fade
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
        wcnt = count_words(cue.get("tts", ""))
        wpm = round(wcnt / max(0.01, sec / 60.0), 1) if wcnt else 0.0
        v_after = chosen_valleys[i] if i < len(chosen_valleys) else None
        records.append({
            "id": cue["id"],
            "act": act_no,
            "kind": cue.get("kind", "prose"),
            "wav": f"cues/{cue['id']}.wav",
            "seconds": round(sec, 4),
            "frames": frames,
            "words": wcnt,
            "wpm": wpm,
            "cut_valley_dur_s": v_after["dur"] if v_after else None,
        })

    write_mono_wav_samples(rebuilt_pcm, acts_dir / f"act{act_no}.wav", sr=sr)
    return records, warnings


def verify_act_boundaries(
    lecture_id: str,
    *,
    voice_dir: Path | None = None,
    intake_dir: Path | None = None,
    root: Path = ROOT,
    acts: list[int] | None = None,
    min_boundary_s: float = 0.10,
    min_question_trail_s: float = 0.10,
    thresh_db: float = -35.0,
) -> dict:
    """Verify inter-cue silence margins and enforce the #449 Question-Hold anti-truncation gate."""
    slug = lecture_id.strip().lower()
    idir = Path(intake_dir).resolve() if intake_dir is not None else (root / "intake" / slug)
    vdir = Path(voice_dir).resolve() if voice_dir is not None else (root / "local" / "voice" / slug)

    brief = json.loads((idir / "brief.json").read_text(encoding="utf-8")) if (idir / "brief.json").is_file() else {}
    narration = json.loads((idir / "narration.json").read_text(encoding="utf-8"))
    manifest = json.loads((vdir / "voice-manifest.json").read_text(encoding="utf-8"))
    vm_by_id = {c["id"]: c for c in manifest.get("cues", [])}

    act_counts = scaffold_40m.resolve_act_scene_counts(brief, len(narration))
    total_acts = len(act_counts)
    target_acts = list(acts) if acts else list(range(1, total_acts + 1))

    errors: list[str] = []
    warnings: list[str] = []
    act_reports: dict[str, list[dict]] = {}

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
            m["id"] = cid
            m["kind"] = cue.get("kind", "prose")
            m["frames"] = int(vm_row["frames"])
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

    return {
        "lecture": slug,
        "ok": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "acts": act_reports,
    }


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
    voice: str = "Orus",
    model: str = gemini_tts.MODEL_V38,
    backend: str = "vertex",
    project: str | None = None,
    location: str = "global",
    force: bool = False,
) -> tuple[list[dict], list[str]]:
    """Synthesize a continuous whole-act take via Gemini TTS and split cleanly along silence valleys."""
    gemini_tts.load_dotenv(ROOT / ".env")
    brief = json.loads((intake_dir / "brief.json").read_text(encoding="utf-8"))
    narration = json.loads((intake_dir / "narration.json").read_text(encoding="utf-8"))
    act_counts = scaffold_40m.resolve_act_scene_counts(brief, len(narration))
    s0, s1 = scaffold_40m.act_slice_bounds(act_counts, act_no)
    act_cues = narration[s0:s1]

    raw_dir.mkdir(parents=True, exist_ok=True)
    raw_wav = raw_dir / f"act{act_no}_continuous.wav"
    merged_text = "\n\n".join(c["tts"].strip() for c in act_cues)
    prompt = gemini_tts.build_director_prompt(merged_text, model=model, brief=brief)

    if force or not raw_wav.is_file() or raw_wav.stat().st_size == 0:
        if backend == "vertex":
            proj = gemini_tts.resolve_vertex_project(project)
            tp = gemini_tts.VertexTokenProvider()
            pcm, sr = gemini_tts.call_gemini_tts(
                None, model, gemini_tts.strip_voice_prefix(voice), prompt,
                timeout=360, retries=4, backend="vertex",
                project=proj, location=location, token_provider=tp,
            )
        else:
            import os
            api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
            if not api_key:
                raise RuntimeError("AI Studio 模式需要设置 GEMINI_API_KEY")
            pcm, sr = gemini_tts.call_gemini_tts(
                api_key, model, gemini_tts.strip_voice_prefix(voice), prompt,
                timeout=360, retries=4, backend="aistudio",
            )
        gemini_tts.write_pcm_wav(pcm, raw_wav, sample_rate=sr)
        gemini_tts.normalize_audio_file(
            raw_wav,
            target_lufs=gemini_tts.DEFAULT_TARGET_VOICE_LUFS,
            output_rate=RATE_HZ,
            channels=1,
            codec_args=["-c:a", "pcm_s16le"],
        )

    return split_act_wav_acoustic(raw_wav, act_cues, voice_dir, act_no=act_no)


def _update_voice_manifest(
    voice_dir: Path,
    narration: list[dict],
    new_records: list[dict],
    *,
    slug: str,
    model: str = gemini_tts.MODEL_V38,
    voice: str = "Orus",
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
    tmp = manifest_path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(manifest_path)
    return manifest_path


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)

    sp_ver = sub.add_parser("verify-boundaries", help="核验每镜首尾静音余量与 #449 提问镜思考窗前防截断门禁")
    sp_ver.add_argument("lecture", help="讲次 slug（如 l16、phys101-l01）")
    sp_ver.add_argument("--root", type=Path, default=None, help="可选：worktree / 仓库根目录")
    sp_ver.add_argument("--voice-dir", type=Path, default=None, help="可选：覆盖 local/voice/<slug> 目录")
    sp_ver.add_argument("--intake-dir", type=Path, default=None, help="可选：覆盖 intake/<slug> 目录")
    sp_ver.add_argument("--acts", type=int, nargs="+", default=None, help="可选：仅检查指定幕号")
    sp_ver.add_argument("--min-boundary-s", type=float, default=0.10, help="常规镜间最小合计静音秒数（默认 0.10s）")
    sp_ver.add_argument("--min-question-trail-s", type=float, default=0.10, help="提问镜句尾进入 3s 思考窗前最小静音秒数（默认 0.10s）")
    sp_ver.add_argument("--json", action="store_true", help="输出完整 JSON 诊断报告")

    sp_spl = sub.add_parser("split-wav", help="将连续整幕 WAV 按静音谷 DP 切分为逐镜 60fps 帧对齐 WAV 并更新清单")
    sp_spl.add_argument("lecture", help="讲次 slug")
    sp_spl.add_argument("--act", type=int, required=True, help="幕号（1..K）")
    sp_spl.add_argument("--wav", type=Path, required=True, help="连续整幕原始 WAV 路径")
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

    sp_syn = sub.add_parser("synth-acts", help="整幕连录 Gemini TTS + 静音谷切分 + #449 边界自检")
    sp_syn.add_argument("lecture", help="讲次 slug")
    sp_syn.add_argument("--acts", type=int, nargs="+", default=None, help="指定分幕列表（默认全幕）")
    sp_syn.add_argument("--voice", default="Orus")
    sp_syn.add_argument("--model", default=gemini_tts.MODEL_V38)
    sp_syn.add_argument("--backend", choices=("vertex", "aistudio"), default="vertex")
    sp_syn.add_argument("--project", default=None)
    sp_syn.add_argument("--location", default="global")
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
            print(f"[verify-boundaries] {slug}: PASS ({len(rep['acts'])} acts checked, 0 boundary clips, #449 clean)")
        return 0 if rep["ok"] else 1

    if a.cmd == "split-wav":
        brief = json.loads((idir / "brief.json").read_text(encoding="utf-8")) if (idir / "brief.json").is_file() else {}
        narration = json.loads((idir / "narration.json").read_text(encoding="utf-8"))
        act_counts = scaffold_40m.resolve_act_scene_counts(brief, len(narration))
        s0, s1 = scaffold_40m.act_slice_bounds(act_counts, a.act)
        recs, warns = split_act_wav_acoustic(a.wav, narration[s0:s1], vdir, act_no=a.act)
        mp = _update_voice_manifest(vdir, narration, recs, slug=slug)
        for w in warns:
            print(f"[WARN] {w}", file=sys.stderr)
        rep = verify_act_boundaries(slug, voice_dir=vdir, intake_dir=idir, root=repo_root, acts=[a.act])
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
                project=a.project,
                location=a.location,
                force=a.force,
            )
            for w in warns:
                print(f"[WARN] {w}", file=sys.stderr)
            all_recs.extend(recs)
            _update_voice_manifest(vdir, narration, all_recs, slug=slug, model=a.model, voice=a.voice)
        rep = verify_act_boundaries(slug, voice_dir=vdir, intake_dir=idir, root=repo_root, acts=target_acts)
        if not rep["ok"]:
            for e in rep["errors"]:
                print(f"[ERROR] {e}", file=sys.stderr)
            return 1
        print(f"[synth-acts] {slug}: {len(target_acts)} acts synthesized & verified (#449 clean)")
        return 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

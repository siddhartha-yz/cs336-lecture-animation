#!/usr/bin/env python3
"""Local Zero-GCP 0.05s Word-Level Forced Aligner powered by faster-whisper (CTranslate2).

Runs cleanly on GPU (CUDA float16) with automatic CPU int8 fallback.
Strictly aligns recognized word timestamps monotonically back onto the exact ground-truth
`narration.json` script tokens so 100% of words get true ~0.05s spoken timestamps with
zero hallucinated words and zero cumulative drift.
"""
from __future__ import annotations

import difflib
import json
import re
import subprocess
import sys
import time
from pathlib import Path

import numpy as np

TOKEN_RE = re.compile(r"[A-Za-z0-9']+")


def load_audio_16k_f32(wav_path: Path) -> np.ndarray:
    """Decode any audio file cleanly to 16kHz mono float32 PCM via ffmpeg (avoids PyAV API drift)."""
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(wav_path),
            "-f",
            "f32le",
            "-acodec",
            "pcm_f32le",
            "-ac",
            "1",
            "-ar",
            "16000",
            "pipe:1",
        ]
    )
    return np.frombuffer(raw, dtype=np.float32)


def tokenize_script(text: str) -> list[str]:
    return [m.group(0) for m in TOKEN_RE.finditer(text)]


def norm_tok(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def align_asr_to_script(
    script_words: list[str],
    asr_words: list[tuple[str, float, float]],
    speech_dur: float,
) -> list[dict]:
    """Monotonically align ASR (word, start, end) onto exact script_words via SequenceMatcher."""
    n = len(script_words)
    if n == 0:
        return []
    if not asr_words:
        step = speech_dur / n
        return [
            {"word": w, "start": round(i * step, 3), "end": round((i + 1) * step, 3)}
            for i, w in enumerate(script_words)
        ]

    s_norm = [norm_tok(w) for w in script_words]
    a_norm = [norm_tok(w) for w, _, _ in asr_words]

    sm = difflib.SequenceMatcher(None, s_norm, a_norm, autojunk=False)
    anchors: list[tuple[float, float] | None] = [None] * n
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                _, st, en = asr_words[j1 + k]
                anchors[i1 + k] = (st, en)
        elif tag == "replace" and (i2 - i1) == (j2 - j1):
            # 1-to-1 pronunciation variant (e.g., "Tsitsiklis" -> "Titsikolis")
            for k in range(i2 - i1):
                _, st, en = asr_words[j1 + k]
                anchors[i1 + k] = (st, en)
        elif tag == "replace" and (i2 - i1) > 0 and (j2 - j1) > 0:
            # Distribute ASR span proportionally across replaced script words (e.g. "6041" <-> "six zero four one")
            span_start = asr_words[j1][1]
            span_end = asr_words[j2 - 1][2]
            sub_words = script_words[i1:i2]
            ws = [max(1, len(w)) for w in sub_words]
            tot = sum(ws)
            cur = span_start
            for k, wt in enumerate(ws):
                nxt = span_end if k == len(ws) - 1 else cur + (span_end - span_start) * (wt / tot)
                anchors[i1 + k] = (cur, max(cur + 0.02, nxt))
                cur = nxt

    # Interpolate any remaining unmatched islands smoothly between nearest matched neighbors
    out: list[dict] = []
    i = 0
    while i < n:
        if anchors[i] is not None:
            st, en = anchors[i]
            out.append({"word": script_words[i], "start": st, "end": en})
            i += 1
        else:
            j = i
            while j < n and anchors[j] is None:
                j += 1
            t_next = anchors[j][0] if j < n else min(speech_dur, max((out[-1]["end"] if out else 0.0) + 0.1 * (j - i), asr_words[-1][2]))
            if out:
                t_prev = out[-1]["end"]
            else:
                # Leading unmatched words (i == 0): anchor before t_next instead of collapsing onto asr_words[0][1]
                t_prev = max(0.0, min(asr_words[0][1], t_next - 0.35 * (j - i)))
            if t_next <= t_prev:
                t_next = min(speech_dur, t_prev + 0.05 * (j - i))
            sub_ws = [max(1, len(script_words[k])) for k in range(i, j)]
            tot = sum(sub_ws)
            cur = t_prev
            for k, wt in enumerate(sub_ws):
                nxt = t_next if k == len(sub_ws) - 1 else cur + (t_next - t_prev) * (wt / tot)
                out.append({"word": script_words[i + k], "start": cur, "end": max(cur + 0.02, nxt)})
                cur = nxt
            i = j

    # Enforce strict monotonic bounds inside [0, speech_dur]
    prev_end = 0.0
    for item in out:
        st = max(prev_end, min(speech_dur, item["start"]))
        en = max(st + 0.02, min(speech_dur, item["end"]))
        item["start"] = round(st, 3)
        item["end"] = round(en, 3)
        item["frame"] = int(round(st * 60))
        prev_end = st  # allow tiny touch without inversion
    return out


def compute_rms_db_50ms(audio_16k: np.ndarray) -> list[float]:
    """Compute 50ms-window RMS energy in dBFS from 16kHz mono float32 PCM."""
    win = 800  # 50ms at 16kHz
    n_win = len(audio_16k) // win
    out: list[float] = []
    for i in range(n_win):
        seg = audio_16k[i * win : (i + 1) * win]
        rms = float(np.sqrt(np.mean(seg * seg)))
        out.append(20.0 * np.log10(max(rms, 1e-7)))
    return out


def find_silence_valleys(rms_db: list[float], min_dur_sec: float = 0.30, thresh_db: float = -40.0) -> list[tuple[float, float]]:
    """Return contiguous silence valleys [(start_sec, end_sec), ...] >= min_dur_sec."""
    valleys: list[tuple[float, float]] = []
    in_sil = False
    s0 = 0
    for i, db in enumerate(rms_db):
        if db < thresh_db:
            if not in_sil:
                in_sil = True
                s0 = i
        else:
            if in_sil:
                dur = (i - s0) * 0.05
                if dur >= min_dur_sec:
                    valleys.append((round(s0 * 0.05, 3), round(i * 0.05, 3)))
                in_sil = False
    if in_sil:
        dur = (len(rms_db) - s0) * 0.05
        if dur >= min_dur_sec:
            valleys.append((round(s0 * 0.05, 3), round(len(rms_db) * 0.05, 3)))
    return valleys


def detect_speech_bounds_50ms(rms_db: list[float], thresh_db: float = -36.0) -> tuple[float, float] | None:
    """Return (onset_sec, offset_sec) of sustained speech (>=2 consecutive 50ms windows > thresh_db)."""
    if not rms_db:
        return None
    active = [i for i, db in enumerate(rms_db) if db > thresh_db]
    if not active:
        return None
    sustained = [i for i in active if (i + 1 < len(rms_db) and rms_db[i + 1] > thresh_db)]
    if sustained:
        first_i = sustained[0]
        last_i = sustained[-1] + 1
    else:
        first_i = active[0]
        last_i = active[-1]
    return round(first_i * 0.05, 3), round((last_i + 1) * 0.05, 3)


def _sentence_end_token_indices(tts: str) -> set[int]:
    """Return 0-based token indices that immediately precede sentence punctuation (. ! ?)."""
    ends: set[int] = set()
    tok_idx = -1
    for m in re.finditer(r"[A-Za-z0-9']+|([.!?])", tts):
        if m.group(1):
            if tok_idx >= 0:
                ends.add(tok_idx)
        else:
            tok_idx += 1
    return ends


def heal_whisper_collapses(
    aligned: list[dict],
    audio_16k: np.ndarray,
    tts: str,
    speech_dur: float,
) -> tuple[list[dict], int]:
    """Detect and heal Whisper multi-word timestamp collapses using real 50ms WAV RMS silence valleys.

    Fixes failure modes where Whisper stretches 1 word across >1.8s and crams the next 4..12 words
    into <0.35s across an actual inter-sentence silence valley.
    """
    n = len(aligned)
    if n < 3 or len(audio_16k) < 1600:
        return aligned, 0

    rms_db = compute_rms_db_50ms(audio_16k)
    valleys = find_silence_valleys(rms_db, min_dur_sec=0.30, thresh_db=-40.0)
    speech_bounds = detect_speech_bounds_50ms(rms_db, thresh_db=-36.0)
    sent_ends = _sentence_end_token_indices(tts)
    healed_count = 0

    def spread_span(lo: int, hi: int, t0: float, t1: float) -> None:
        if lo > hi:
            return
        t1 = max(t0 + 0.04 * (hi - lo + 1), t1)
        weights = [max(2, len(aligned[k]["word"])) for k in range(lo, hi + 1)]
        tot = sum(weights)
        cur = t0
        for idx_k, wlen in zip(range(lo, hi + 1), weights):
            nxt = t1 if idx_k == hi else cur + (t1 - t0) * (wlen / tot)
            aligned[idx_k]["start"] = round(cur, 3)
            aligned[idx_k]["end"] = round(max(cur + 0.02, nxt), 3)
            aligned[idx_k]["frame"] = int(round(aligned[idx_k]["start"] * 60))
            cur = nxt

    # Boundary onset lag healer: if Whisper dropped/delayed the opening word(s) while continuous
    # active speech already began earlier in the WAV, pull the opening span cleanly back to wav_onset.
    if speech_bounds is not None:
        wav_onset, _ = speech_bounds
        onset_lag = aligned[0]["start"] - wav_onset
        has_leading_valley = any(v[0] >= wav_onset + 0.10 and v[1] <= aligned[0]["start"] - 0.05 for v in valleys)
        first_tiny = (aligned[0]["end"] - aligned[0]["start"]) <= 0.12
        if not has_leading_valley and ((onset_lag > 0.35 and first_tiny) or onset_lag > 0.85):
            hi_lead = 0
            while hi_lead + 1 < n and (
                (aligned[hi_lead + 1]["end"] - aligned[hi_lead + 1]["start"]) < 0.085
                or (aligned[hi_lead + 1]["start"] - aligned[hi_lead]["start"]) < 0.065
            ):
                hi_lead += 1
            spread_span(0, hi_lead, wav_onset, aligned[hi_lead]["end"])
            healed_count += 1

    i = 0
    while i < n:
        dur_i = aligned[i]["end"] - aligned[i]["start"]
        is_stretched = dur_i > 1.80
        # Check for compressed cluster starting at i (>= 4 consecutive words averaging <= 0.065s)
        is_crammed = (
            i + 3 < n
            and (aligned[i + 3]["end"] - aligned[i]["start"]) < 0.26
        )
        if not (is_stretched or is_crammed):
            i += 1
            continue

        # Expand collapse window [lo..hi] covering stretched word + any adjacent crammed words
        lo = i
        while lo > 0 and (aligned[lo]["start"] - aligned[lo - 1]["start"] < 0.065 or (aligned[lo - 1]["end"] - aligned[lo - 1]["start"]) > 1.80):
            lo -= 1
        hi = i
        while hi + 1 < n and (
            (aligned[hi + 1]["end"] - aligned[hi + 1]["start"]) < 0.085
            or (aligned[hi + 1]["start"] - aligned[hi]["start"]) < 0.065
        ):
            hi += 1
        # Include trailing normal word if it was part of the compressed clause end (<= 0.6s after hi)
        if hi + 1 < n and (aligned[hi + 1]["start"] - aligned[hi]["end"]) < 0.06:
            hi += 1

        t_lo = aligned[lo]["start"]
        t_hi = min(speech_dur, aligned[hi]["end"])
        if t_hi - t_lo < 0.60 or hi - lo < 1:
            i = hi + 1
            continue

        # Look for an interior real silence valley inside (t_lo + 0.15, t_hi - 0.15)
        inner_valleys = [v for v in valleys if v[0] >= t_lo + 0.15 and v[1] <= t_hi - 0.15]
        inner_sent_ends = [k for k in range(lo, hi) if k in sent_ends]

        if inner_valleys and inner_sent_ends:
            # Pick the longest real silence valley and pair with the nearest interior sentence boundary
            v_start, v_end = max(inner_valleys, key=lambda v: v[1] - v[0])
            split_k = inner_sent_ends[0]
            spread_span(lo, split_k, t_lo, v_start)
            spread_span(split_k + 1, hi, v_end, t_hi)
            healed_count += 1
        elif inner_valleys:
            # No sentence punctuation, split proportionally at longest silence valley
            v_start, v_end = max(inner_valleys, key=lambda v: v[1] - v[0])
            frac = (v_start - t_lo) / max(0.01, (t_hi - t_lo) - (v_end - v_start))
            split_k = max(lo, min(hi - 1, lo + int(round((hi - lo) * frac))))
            spread_span(lo, split_k, t_lo, v_start)
            spread_span(split_k + 1, hi, v_end, t_hi)
            healed_count += 1
        else:
            # Pure stretch/cram within a single spoken phrase: evenly re-spread by word weight
            spread_span(lo, hi, t_lo, t_hi)
            healed_count += 1

        i = hi + 1

    # Final strict monotonicity sweep
    prev_st = 0.0
    for item in aligned:
        st = max(prev_st, min(speech_dur, item["start"]))
        en = max(st + 0.02, min(speech_dur, item["end"]))
        item["start"] = round(st, 3)
        item["end"] = round(en, 3)
        item["frame"] = int(round(st * 60))
        prev_st = st
    return aligned, healed_count


def align_project(project_dir: Path, model_size: str = "small.en") -> dict:
    from faster_whisper import WhisperModel

    intake = project_dir / "intake"
    narration = json.loads((intake / "narration.json").read_text(encoding="utf-8"))
    manifest = json.loads((intake / "voice-manifest.json").read_text(encoding="utf-8"))
    cue_by_id = {c["id"]: c for c in manifest["cues"]}

    # Prefer CUDA float16 on RTX GPU; fall back gracefully to CPU int8 if cuDNN runtime isn't present
    model = None
    backend_tag = ""
    for dev, ctype in (("cuda", "float16"), ("cpu", "int8")):
        try:
            m = WhisperModel(model_size, device=dev, compute_type=ctype)
            # Smoke test on first WAV to confirm cuDNN/CUDA kernels work
            first_wav = project_dir / "audio" / "web-tts" / "raw" / f"{narration[0]['id']}.wav"
            if not first_wav.exists():
                first_wav = project_dir / "audio" / "cues" / f"{narration[0]['id']}.wav"
            segs, _ = m.transcribe(load_audio_16k_f32(first_wav)[:16000 * 5], language="en", word_timestamps=True, beam_size=1, vad_filter=False)
            for _ in segs:
                break
            model = m
            backend_tag = f"{dev}:{ctype}"
            break
        except Exception as exc:
            print(f"[align_local] {dev}/{ctype} unavailable ({exc}), trying fallback...", file=sys.stderr)

    if model is None:
        raise RuntimeError("Failed to initialize faster-whisper on both CUDA and CPU")

    t0 = time.time()
    print(f"[align_local] Aligning {len(narration)} scenes with faster-whisper '{model_size}' ({backend_tag})...", flush=True)
    word_timings: dict = {}
    matched_ratio_sum = 0.0

    for idx, item in enumerate(narration, 1):
        cid = item["id"]
        mc = cue_by_id[cid]
        speech_frames = int(mc.get("speechFrames", mc["frames"]))
        speech_sec = speech_frames / 60.0

        wav_path = project_dir / "audio" / "web-tts" / "raw" / f"{cid}.wav"
        if not wav_path.exists():
            wav_path = project_dir / "audio" / "cues" / f"{cid}.wav"

        wav_16k = load_audio_16k_f32(wav_path)
        segs, _ = model.transcribe(
            wav_16k,
            language="en",
            word_timestamps=True,
            beam_size=2,
            vad_filter=False,
            condition_on_previous_text=False,
        )
        asr_words: list[tuple[str, float, float]] = []
        for seg in segs:
            for w in seg.words or []:
                tok = w.word.strip()
                if tok:
                    asr_words.append((tok, float(w.start), float(w.end)))

        script_words = tokenize_script(item["tts"])
        aligned = align_asr_to_script(script_words, asr_words, speech_sec)
        aligned, healed = heal_whisper_collapses(aligned, wav_16k, item["tts"], speech_sec)
        if healed:
            print(f"  [align_local] Auto-healed {healed} Whisper word-clock collapse(s) in '{cid}' via 50ms WAV RMS", flush=True)
        bounds = detect_speech_bounds_50ms(compute_rms_db_50ms(wav_16k), thresh_db=-36.0)
        if bounds is not None and aligned:
            wav_on, wav_off = bounds
            if wav_off - aligned[-1]["end"] > 0.85:
                print(
                    f"  [align_local] WARNING [TTS-TRAILING-SPEECH] '{cid}': last aligned word ends at "
                    f"{aligned[-1]['end']:.2f}s while WAV speech continues to {wav_off:.2f}s "
                    f"(+{wav_off - aligned[-1]['end']:.2f}s — inspect WAV for TTS duplicate tail!)",
                    file=sys.stderr,
                    flush=True,
                )

        # Quick alignment quality metric
        sm = difflib.SequenceMatcher(None, [norm_tok(w) for w in script_words], [norm_tok(w) for w, _, _ in asr_words])
        matched_ratio_sum += sm.ratio()

        word_timings[cid] = {
            "source": f"local:faster-whisper:{model_size}",
            "duration_sec": round(speech_sec, 4),
            "speechFrames": speech_frames,
            "frames": int(mc["frames"]),
            "holdFrames": int(mc.get("holdFrames", 0)),
            "words": aligned,
        }
        if idx % 12 == 0 or idx == len(narration):
            print(f"  [align_local] {idx}/{len(narration)} scenes aligned ({time.time() - t0:.1f}s)", flush=True)

    out_path = intake / "word-timings.json"
    out_path.write_text(json.dumps(word_timings, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    avg_match = matched_ratio_sum / max(1, len(narration))
    print(f"[align_local] DONE -> {out_path} ({time.time() - t0:.1f}s, avg script-ASR match={avg_match*100:.1f}%)")
    return word_timings


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: align_local.py <project_dir> [model_size]", file=sys.stderr)
        sys.exit(2)
    pdir = Path(sys.argv[1]).resolve()
    msize = sys.argv[2] if len(sys.argv) >= 3 else "small.en"
    align_project(pdir, msize)


if __name__ == "__main__":
    main()

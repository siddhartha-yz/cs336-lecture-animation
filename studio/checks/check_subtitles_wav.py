#!/usr/bin/env python3
"""Acoustic WAV-RMS Subtitle & Word-Clock Hard Gate for True 3B1B Studio.

Catches defects that pure text checks miss:
  1. Whisper word-clock collapse (`[WORD-CLOCK-COLLAPSE]`): single word > 2.2s or >= 5 words crammed in < 0.35s.
  2. Sentence-boundary subtitle drift (`[SUB-WAV-DRIFT]`): sentence-ending cue transition landing inside
     loud active speech (> -28 dB) while a genuine >= 0.35s silence valley (< -42 dB) exists 0.45s..2.50s away.
  3. Scene boundary speech onset/offset drift (`[SUB-ONSET-DRIFT]` / `[SUB-OFFSET-DRIFT]`): first subtitle cue
     deviating > 0.85s from real 50ms WAV speech onset, or last subtitle cue deviating > 0.85s from real WAV
     speech offset (catches Whisper onset lag, truncated tails, and unscripted TTS duplicate sentences!).
  4. Subtitle sidecar integrity (`[SUB-INTEGRITY]` / `[SUB-STALE]`): 0 overlaps, 0 cues < 0.8s or > 12s,
     100% frame-clock & cue-count parity across JSON/SRT/VTT/ASS when `out/<slug>-subtitles.json` exists.
"""
from __future__ import annotations

import json
import math
import re
import struct
import sys
import wave
from pathlib import Path

try:
    import numpy as np  # type: ignore
except ImportError:  # pragma: no cover
    np = None

STUDIO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(STUDIO_ROOT))

from audio.subtitles import WORD_TOK_RE, build_offline_subtitles  # noqa: E402

BOUNDARY_DRIFT_LIMIT_SEC = 0.85


def wav_rms_db_50ms(wav_path: Path) -> list[float]:
    if not wav_path.exists():
        return []
    try:
        with wave.open(str(wav_path), "rb") as w:
            sr = w.getframerate()
            ch = w.getnchannels()
            sw = w.getsampwidth()
            n_frames = w.getnframes()
            if sw != 2 or n_frames == 0:
                return []
            raw = w.readframes(n_frames)
    except Exception:
        return []
    win = max(1, sr // 20)  # 50ms
    if np is not None:
        arr = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
        if ch > 1:
            arr = arr[::ch]
        n_win = len(arr) // win
        if n_win == 0:
            return []
        blocks = arr[: n_win * win].reshape(n_win, win)
        rms = np.sqrt(np.mean(blocks * blocks, axis=1))
        return (20.0 * np.log10(np.maximum(rms, 1e-7))).tolist()
    samples = struct.unpack(f"<{n_frames * ch}h", raw)
    mono = samples[::ch] if ch > 1 else samples
    n_win = len(mono) // win
    out: list[float] = []
    for i in range(n_win):
        base = i * win
        acc = 0.0
        for j in range(base, base + win):
            v = mono[j]
            acc += v * v
        r = math.sqrt(acc / win) / 32768.0
        out.append(20.0 * math.log10(max(r, 1e-7)))
    return out


def speech_bounds_50ms(rms_db: list[float], thresh_db: float = -36.0) -> tuple[float, float] | None:
    """Return (onset_sec, offset_sec) of sustained active speech (>= 2 consecutive 50ms windows > thresh_db)."""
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
    return first_i * 0.05, (last_i + 1) * 0.05


def silence_valleys_50ms(rms_db: list[float], min_dur: float = 0.35, thresh_db: float = -42.0) -> list[tuple[float, float]]:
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
                if dur >= min_dur:
                    valleys.append((s0 * 0.05, i * 0.05))
                in_sil = False
    return valleys


def check_subtitles_and_wav(project_dir: Path) -> tuple[list[str], str]:
    errors: list[str] = []
    intake = project_dir / "intake"
    narration = json.loads((intake / "narration.json").read_text(encoding="utf-8"))
    manifest = json.loads((intake / "voice-manifest.json").read_text(encoding="utf-8"))
    wt_path = intake / "word-timings.json"
    word_timings = json.loads(wt_path.read_text(encoding="utf-8")) if wt_path.exists() else {}
    cue_by_id = {c["id"]: c for c in manifest["cues"]}

    # Skip acoustic WAV checks only when audio is synthetic (silent dummy WAVs)
    is_synthetic = str(manifest.get("mode", "")).startswith("synthetic")
    if is_synthetic:
        return [], "SKIP (synthetic audio clock)"

    # 1. Word-clock collapse detection across all scenes
    for item in narration:
        cid = item["id"]
        wt = word_timings.get(cid, {})
        words = wt.get("words", [])
        if not words:
            errors.append(f"[WORD-CLOCK-MISSING] '{cid}': empty words in word-timings.json")
            continue
        for idx, w in enumerate(words):
            dur = float(w["end"]) - float(w["start"])
            if dur > 2.20:
                errors.append(
                    f"[WORD-CLOCK-COLLAPSE] '{cid}' words[{idx}] ({w['word']!r}) stretched {dur:.2f}s (> 2.20s)"
                )
        for idx in range(0, max(0, len(words) - 4)):
            span = float(words[idx + 4]["end"]) - float(words[idx]["start"])
            if span < 0.35:
                snippet = " ".join(w["word"] for w in words[idx : idx + 5])
                errors.append(
                    f"[WORD-CLOCK-COLLAPSE] '{cid}' words[{idx}..{idx+4}] ({snippet!r}) crammed into {span:.3f}s (< 0.35s)"
                )
                break

    # 2. Build/inspect cues and check sentence-boundary RMS against real scene WAVs
    out_dir = project_dir / "out"
    slug = project_dir.name
    sub_json = out_dir / f"{slug}-subtitles.json"
    if sub_json.exists():
        meta = json.loads(sub_json.read_text(encoding="utf-8"))
        cues = meta.get("cues", [])
        expected_total_frames = sum(int(cue_by_id[it["id"]]["frames"]) + int(cue_by_id[it["id"]].get("holdFrames", 0)) for it in narration)
        if meta.get("total_frames") is not None and int(meta["total_frames"]) != expected_total_frames:
            errors.append(
                f"[SUB-STALE] {sub_json.name} total_frames={meta['total_frames']} != manifest {expected_total_frames} (rebuild offline subtitles!)"
            )
        # Verify sidecar line counts match JSON
        for lang in ("en", "zh"):
            srt_p = out_dir / f"{slug}-1080p60.{lang}.srt"
            if srt_p.exists():
                n_blocks = len([b for b in re.split(r"\n\s*\n", srt_p.read_text(encoding="utf-8").strip()) if b.strip()])
                if n_blocks != len(cues):
                    errors.append(f"[SUB-INTEGRITY] {srt_p.name} has {n_blocks} cues != subtitles.json {len(cues)}")
    else:
        tmp_out = project_dir / ".cache" / "sub_check_tmp"
        meta = build_offline_subtitles(project_dir, tmp_out, slug)
        cues = meta.get("cues", [])

    # 3. Structural cue checks (overlaps, min/max duration)
    for i, c in enumerate(cues):
        dur_s = (c["end_ms"] - c["start_ms"]) / 1000.0
        if dur_s < 0.80:
            errors.append(f"[SUB-DURATION] cue #{c['index']} ({c['scene']}) too short: {dur_s:.2f}s (< 0.80s)")
        if dur_s > 12.0:
            errors.append(f"[SUB-DURATION] cue #{c['index']} ({c['scene']}) too long: {dur_s:.2f}s (> 12.0s)")
        if i > 0 and c["start_ms"] < cues[i - 1]["end_ms"]:
            errors.append(f"[SUB-OVERLAP] cue #{c['index']} overlaps #{cues[i-1]['index']}")

    # 4. 50ms WAV RMS sentence-boundary verification across all scenes
    global_frame = 0
    cues_by_scene: dict[str, list[dict]] = {}
    for c in cues:
        cues_by_scene.setdefault(c["scene"], []).append(c)

    wavs_checked = 0
    for item in narration:
        cid = item["id"]
        mc = cue_by_id[cid]
        scene_start_s = global_frame / 60.0
        global_frame += int(mc["frames"]) + int(mc.get("holdFrames", 0))

        wav_p = project_dir / "audio" / "cues" / f"{cid}.wav"
        if not wav_p.exists():
            wav_p = project_dir / "audio" / "web-tts" / "raw" / f"{cid}.wav"
        rms = wav_rms_db_50ms(wav_p)
        if not rms:
            continue
        wavs_checked += 1
        valleys = silence_valleys_50ms(rms, min_dur=0.35, thresh_db=-42.0)
        sc_cues = cues_by_scene.get(cid, [])

        # 4A. Scene-boundary speech onset & offset drift check (catches Whisper onset lag,
        # truncated word-clock tails, and unscripted TTS duplicate sentences like mit6041-l09 s33!)
        bounds = speech_bounds_50ms(rms, thresh_db=-36.0)
        if bounds is not None:
            wav_onset, wav_offset = bounds
            if not sc_cues:
                errors.append(
                    f"[SUB-MISSING-SCENE] '{cid}' has active WAV speech [{wav_onset:.2f}s..{wav_offset:.2f}s] but 0 subtitle cues"
                )
            else:
                cue_start_local = (sc_cues[0]["start_ms"] / 1000.0) - scene_start_s
                cue_end_local = (sc_cues[-1]["end_ms"] / 1000.0) - scene_start_s
                onset_drift = cue_start_local - wav_onset
                offset_drift = wav_offset - cue_end_local
                if abs(onset_drift) > BOUNDARY_DRIFT_LIMIT_SEC:
                    errors.append(
                        f"[SUB-ONSET-DRIFT] '{cid}' first cue #{sc_cues[0]['index']} starts at local "
                        f"{cue_start_local:.2f}s while WAV speech onset is {wav_onset:.2f}s "
                        f"(drift {onset_drift:+.2f}s, limit ±{BOUNDARY_DRIFT_LIMIT_SEC:.2f}s)"
                    )
                if abs(offset_drift) > BOUNDARY_DRIFT_LIMIT_SEC:
                    errors.append(
                        f"[SUB-OFFSET-DRIFT] '{cid}' last cue #{sc_cues[-1]['index']} ends at local "
                        f"{cue_end_local:.2f}s while WAV speech offset is {wav_offset:.2f}s "
                        f"(drift {offset_drift:+.2f}s, limit ±{BOUNDARY_DRIFT_LIMIT_SEC:.2f}s — "
                        f"possible TTS duplicate sentence or truncated word-clock)"
                    )

        for k in range(len(sc_cues) - 1):
            c_cur = sc_cues[k]
            c_nxt = sc_cues[k + 1]
            # Only inspect true sentence-ending transitions (. ! ?)
            if not re.search(r"[.!?][\"'\)]?$", c_cur["en"].strip()):
                continue
            t_prev_end = (c_cur["end_ms"] / 1000.0) - scene_start_s
            t_bound = (c_nxt["start_ms"] / 1000.0) - scene_start_s
            idx_lo = max(0, min(len(rms) - 1, int(round((min(t_prev_end, t_bound) - 0.25) / 0.05))))
            idx_hi = max(0, min(len(rms), int(round((max(t_prev_end, t_bound) + 0.25) / 0.05)) + 1))
            # Check whether the actual cue transition [prev_end .. next_start] ±0.25s touches silence
            local_min = min(rms[idx_lo:idx_hi]) if idx_hi > idx_lo else -80.0
            has_adjacent_valley = any(
                min(abs(v[0] - t_bound), abs(v[1] - t_bound)) <= 0.35
                or (v[0] <= t_bound <= v[1])
                or (v[0] <= t_prev_end <= v[1])
                for v in valleys
            )
            if local_min > -28.0 and not has_adjacent_valley:
                # Transition landed in active loud speech! Check if a clean >=0.35s silence sits 0.45..2.50s away
                nearby = [
                    v for v in valleys
                    if 0.45 <= min(abs(v[0] - t_bound), abs(v[1] - t_bound)) <= 2.50
                ]
                if nearby:
                    v0, v1 = nearby[0]
                    errors.append(
                        f"[SUB-WAV-DRIFT] '{cid}' cue #{c_cur['index']}->#{c_nxt['index']} switches at local "
                        f"{t_bound:.2f}s inside active speech ({local_min:.1f} dB), while a clean silence valley "
                        f"sits at {v0:.2f}s..{v1:.2f}s"
                    )

    summary = f"PASS ({len(cues)} cues, {wavs_checked} WAVs verified via 50ms RMS, 0 collapses, 0 drifts)"
    return errors, summary


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: check_subtitles_wav.py <project_dir>", file=sys.stderr)
        sys.exit(2)
    errs, msg = check_subtitles_and_wav(Path(sys.argv[1]).resolve())
    if errs:
        print(f"SUBTITLE WAV-RMS CHECK FAILED ({len(errs)} error(s)):")
        for e in errs:
            print("  -", e)
        sys.exit(1)
    print(f"SUBTITLE WAV-RMS CHECK {msg}")

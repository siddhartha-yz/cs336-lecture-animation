#!/usr/bin/env python3
"""Decoupled external subtitle generator & lossless soft-muxer (post-hoc EN->ZH translation on real audio pauses).

Workflow (zero forced alignment of pre-written Chinese):
  1. Build sample-exact global 60fps scene clock from cut.json (or voice-manifest.json) with 0.000s cumulative drift.
  2. Obtain 0.05s English word timestamps from real WAVs via Cloud Speech-to-Text (reusing cached stt:gcp word-timings
     when frames match) and partition spoken English into natural pause-aligned segments (1.2s-5.2s, 6-18 words),
     extending question-scene tail segments across the +3.0s contemplation holdFrames.
  3. Translate each time-locked English segment 1:1 sequentially into concise, single-line Chinese (<=26 Han units,
     #345 Arabic digits, question-mark lock, glossary-consistent) via pure-text Vertex Gemini (with cache & resume).
  4. Export strictly monotonic, non-overlapping .srt / .vtt / .ass / .json sidecars and optionally soft-mux into MP4
     via lossless `ffmpeg -c copy -c:s mov_text` (no video re-encoding).
"""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

import check_guardrails
import cloud_align
import gemini_tts
import lecture as lecture_mod
import scaffold_40m

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_FPS = 60
IDEAL_SEG_MIN_S = 1.2
IDEAL_SEG_TARGET_S = 3.0
IDEAL_SEG_MAX_S = 5.2
IDEAL_SEG_MIN_WORDS = 5
IDEAL_SEG_MAX_WORDS = 18
MAX_ZH_DISPLAY_UNITS = 26.5
HARD_MAX_ZH_DISPLAY_UNITS = 28.0

_SOFT_BREAK_WORDS = frozenset({
    "and", "but", "or", "nor", "yet", "so", "for", "because", "while", "when", "where",
    "which", "that", "who", "whose", "with", "without", "through", "across", "before",
    "after", "during", "until", "unless", "although", "though", "since", "into", "onto",
    "from", "under", "over", "between", "against", "toward", "towards", "instead",
})
_SENTENCE_END_PUNCT = frozenset(".!?")
_CLAUSE_PUNCT = frozenset(";,:\u2014")
DEFAULT_WORKERS = 3

# Known platform cross-word / cross-line false-positive sensitive concatenations (GEMINI.md hygiene list).
SENSITIVE_CROSS_WORD_PATTERNS: tuple[tuple[re.Pattern[str], str, str], ...] = (
    (re.compile(r"机器学习\s*时代"), "机器学习时代", "机器学习早期阶段"),
    (re.compile(r"加性\s*交叉项"), "加性交叉项", "相加交叉项"),
    (re.compile(r"块中\s*共同"), "块中共同", "块内同时"),
    (re.compile(r"8\s*台\s*独立"), "8 台独立", "8 台物理"),
)


def check_sensitive_cross_word_collisions(cues: list[dict], lang_key: str = "zh") -> list[str]:
    """Scan intra-cue text and consecutive cue boundaries for known platform cross-word sensitive collisions."""
    warnings: list[str] = []
    texts: list[tuple[int, str, str]] = []
    for idx, c in enumerate(cues, 1):
        txt = str(c.get(lang_key) or "").strip()
        if txt:
            texts.append((idx, str(c.get("scene_id") or ""), txt))
    for i, (cue_no, sid, txt) in enumerate(texts):
        for rx, label, suggestion in SENSITIVE_CROSS_WORD_PATTERNS:
            if rx.search(txt):
                warnings.append(
                    f"[SENSITIVE-PHRASE] cue #{cue_no} ({sid}): 命中平台敏感拼接「{label}」-> 建议改为「{suggestion}」（原文：{txt!r}）"
                )
        if i + 1 < len(texts):
            nxt_no, nxt_sid, nxt_txt = texts[i + 1]
            # Strip punctuation/spaces across cue seam to catch cross-line concatenations
            seam = re.sub(r"[，。！？；：、,.!?;:\s]+", "", txt[-8:] + nxt_txt[:8])
            for rx, label, suggestion in SENSITIVE_CROSS_WORD_PATTERNS:
                if rx.search(seam) and not rx.search(txt) and not rx.search(nxt_txt):
                    warnings.append(
                        f"[SENSITIVE-CROSS-CUE] cue #{cue_no}({sid}) -> #{nxt_no}({nxt_sid}): "
                        f"跨行拼接命中「{label}」-> 建议改写为「{suggestion}」（接缝：{txt[-8:]!r} + {nxt_txt[:8]!r}）"
                    )
    return warnings


def _main_repo_root() -> Path:
    return scaffold_40m._main_repo_root()


def format_srt_timestamp(ms: int) -> str:
    ms = max(0, int(round(ms)))
    h = ms // 3_600_000
    rem = ms % 3_600_000
    m = rem // 60_000
    rem %= 60_000
    s = rem // 1000
    millis = rem % 1000
    return f"{h:02d}:{m:02d}:{s:02d},{millis:03d}"


def format_vtt_timestamp(ms: int) -> str:
    ms = max(0, int(round(ms)))
    h = ms // 3_600_000
    rem = ms % 3_600_000
    m = rem // 60_000
    rem %= 60_000
    s = rem // 1000
    millis = rem % 1000
    return f"{h:02d}:{m:02d}:{s:02d}.{millis:03d}"


def format_ass_timestamp(ms: int) -> str:
    ms = max(0, int(round(ms)))
    cs_total = int(round(ms / 10.0))
    h = cs_total // 360_000
    rem = cs_total % 360_000
    m = rem // 6_000
    rem %= 6_000
    s = rem // 100
    cs = rem % 100
    return f"{h:d}:{m:02d}:{s:02d}.{cs:02d}"


def build_global_scene_clock(
    slug: str,
    *,
    worktree_root: Path | None = None,
    intake_dir: Path | None = None,
    voice_dir: Path | None = None,
    acts: list[int] | None = None,
) -> dict:
    """Compute exact 60fps global frame/ms offsets for every scene across the full master (0.000s cumulative drift)."""
    lec = slug.strip().lower()
    wt = Path(worktree_root).resolve() if worktree_root is not None else ROOT
    idir = Path(intake_dir).resolve() if intake_dir is not None else (wt / "intake" / lec)
    if not idir.is_dir():
        cand = ROOT / "intake" / lec
        if cand.is_dir():
            idir = cand

    lec_dir = wt / "lectures" / lec
    if not lec_dir.is_dir():
        cand_lec = ROOT / "lectures" / lec
        if cand_lec.is_dir():
            lec_dir = cand_lec

    nar_path = idir / "narration.json"
    narration = json.loads(nar_path.read_text(encoding="utf-8")) if nar_path.is_file() else []
    nar_by_id = {c["id"]: c for c in narration if isinstance(c, dict) and "id" in c}
    brief_path = idir / "brief.json"
    brief = json.loads(brief_path.read_text(encoding="utf-8")) if brief_path.is_file() else {}

    vdir: Path | None = Path(voice_dir).resolve() if voice_dir is not None else None
    fps = DEFAULT_FPS
    source_kind = "unknown"
    raw_scenes: list[dict] = []

    act_cut_paths = (
        sorted(
            (lec_dir / "src" / "acts").glob("act*/cut.json"),
            key=lambda p: int(p.parent.name[3:]) if p.parent.name[3:].isdigit() else 999,
        )
        if (lec_dir / "src" / "acts").is_dir()
        else []
    )
    master_cut_path = lec_dir / "src" / "data" / "cut.json"

    def _resolve_best_voice_dir(expected_scenes: list[dict]) -> Path | None:
        if vdir is not None:
            return vdir
        # 1. Inspect lecture render scripts for explicit local/voice/<name> references (handles l01..l10 -40m-en dirs)
        script_hints: list[str] = []
        if lec_dir.is_dir():
            for rel in ("scripts/render-40m-master.mjs", "scripts/render-40m-act.mjs", "scripts/voice-clock.mjs"):
                sp = lec_dir / rel
                if sp.is_file():
                    txt = sp.read_text(encoding="utf-8", errors="ignore")
                    for m in re.finditer(r"local/voice/([a-zA-Z0-9._-]+)", txt):
                        name = m.group(1)
                        if name not in script_hints:
                            script_hints.append(name)

        cand_names: list[str] = []
        for nm in (*script_hints, f"{lec}-40m-en", f"{lec}-40m", lec):
            if nm not in cand_names:
                cand_names.append(nm)

        base_roots: list[Path] = []
        for r in (wt, ROOT, _main_repo_root()):
            rr = r.resolve()
            if rr not in base_roots:
                base_roots.append(rr)

        candidates: list[Path] = []
        seen_paths: set[Path] = set()
        for nm in cand_names:
            for r in base_roots:
                p = (r / "local" / "voice" / nm).resolve()
                if p.is_dir() and p not in seen_paths:
                    seen_paths.add(p)
                    candidates.append(p)
        if not candidates:
            return None
        if not expected_scenes:
            # Prefer a directory with voice-manifest.json and cues/
            return max(
                candidates,
                key=lambda p: (
                    2 if (p / "voice-manifest.json").is_file() else 0,
                    1 if (p / "cues").is_dir() else 0,
                    len(list((p / "cues").glob("*.wav"))) if (p / "cues").is_dir() else 0,
                ),
            )

        exp_ids = [s["id"] for s in expected_scenes]
        exp_frames = {s["id"]: int(s["frames"]) for s in expected_scenes if "frames" in s}

        def _score_vdir(p: Path) -> tuple[int, int, int, int]:
            exact_frame_hits = 0
            id_hits = 0
            wav_hits = 0
            vm_p = p / "voice-manifest.json"
            if vm_p.is_file():
                try:
                    vm = json.loads(vm_p.read_text(encoding="utf-8"))
                    vm_map = {c["id"]: c for c in vm.get("cues", []) if isinstance(c, dict) and "id" in c}
                    for sid in exp_ids:
                        if sid in vm_map:
                            id_hits += 1
                            if int(vm_map[sid].get("frames") or -1) == exp_frames.get(sid, -2):
                                exact_frame_hits += 1
                except Exception:
                    pass
            cues_d = p / "cues"
            if cues_d.is_dir():
                for sid in exp_ids:
                    if (cues_d / f"{sid}.wav").is_file():
                        wav_hits += 1
            hint_bonus = 1 if p.name in script_hints else 0
            return (exact_frame_hits, wav_hits, id_hits, hint_bonus)

        return max(candidates, key=_score_vdir)

    if acts is not None and act_cut_paths:
        target_set = set(acts)
        source_kind = "acts_cut_json"
        for p in act_cut_paths:
            act_no = int(p.parent.name[3:]) if p.parent.name[3:].isdigit() else 1
            if act_no not in target_set:
                continue
            d = json.loads(p.read_text(encoding="utf-8"))
            fps = int(d.get("fps") or fps)
            for s in d.get("scenes", []):
                row = dict(s)
                row["_act"] = act_no
                raw_scenes.append(row)
    elif master_cut_path.is_file():
        d = json.loads(master_cut_path.read_text(encoding="utf-8"))
        fps = int(d.get("fps") or fps)
        source_kind = "master_cut_json"
        act_counts = (
            scaffold_40m.resolve_act_scene_counts(brief, len(d.get("scenes", [])))
            if d.get("scenes")
            else []
        )
        scene_act_map: list[int] = []
        for a_idx, cnt in enumerate(act_counts, 1):
            scene_act_map.extend([a_idx] * cnt)
        for i, s in enumerate(d.get("scenes", [])):
            row = dict(s)
            row["_act"] = scene_act_map[i] if i < len(scene_act_map) else 1
            raw_scenes.append(row)
    elif act_cut_paths:
        source_kind = "acts_cut_json"
        for p in act_cut_paths:
            act_no = int(p.parent.name[3:]) if p.parent.name[3:].isdigit() else 1
            d = json.loads(p.read_text(encoding="utf-8"))
            fps = int(d.get("fps") or fps)
            for s in d.get("scenes", []):
                row = dict(s)
                row["_act"] = act_no
                raw_scenes.append(row)
    else:
        # Fallback to voice-manifest.json
        vdir = _resolve_best_voice_dir([])
        vm_path = None
        for cand_vm in (
            (vdir / "voice-manifest.json") if vdir else None,
            idir / "voice-manifest.json",
        ):
            if cand_vm is not None and cand_vm.is_file():
                vm_path = cand_vm
                break
        if vm_path is None:
            raise FileNotFoundError(f"未找到 {lec} 的 cut.json 或 voice-manifest.json")
        vm = json.loads(vm_path.read_text(encoding="utf-8"))
        fps = int(vm.get("fps") or fps)
        source_kind = "voice_manifest"
        vm_cues = vm.get("cues") or []
        total_n = len(vm_cues)
        act_counts = scaffold_40m.resolve_act_scene_counts(brief, total_n) if total_n else []
        scene_act_map = []
        for a_idx, cnt in enumerate(act_counts, 1):
            scene_act_map.extend([a_idx] * cnt)
        target_set = set(acts) if acts is not None else None
        for i, vc in enumerate(vm_cues):
            act_no = int(vc.get("act") or (scene_act_map[i] if i < len(scene_act_map) else 1))
            if target_set is not None and act_no not in target_set:
                continue
            cid = vc["id"]
            nar = nar_by_id.get(cid, {})
            kind = "question" if (nar.get("kind") or vc.get("kind")) == "question" else "body"
            is_closing = (i == total_n - 1)
            hold = 180 if kind == "question" else (90 if is_closing else 0)
            raw_scenes.append({
                "id": cid,
                "kind": kind,
                "frames": int(vc["frames"]),
                "holdFrames": hold,
                "_act": act_no,
            })

    vdir = _resolve_best_voice_dir(raw_scenes)

    entries: list[dict] = []
    cum_frames = 0
    for idx, row in enumerate(raw_scenes):
        cid = row["id"]
        nar = nar_by_id.get(cid, {})
        frames = int(row["frames"])
        hold_frames = int(row.get("holdFrames") or 0)
        act_gap = int(row.get("act_gap") or 0)
        total_scene_frames = frames + hold_frames + act_gap
        start_frame = cum_frames
        voice_end_frame = cum_frames + frames
        picture_end_frame = cum_frames + frames + hold_frames
        kind = "question" if (row.get("kind") == "question" or nar.get("kind") == "question") else "body"

        wav_path = None
        if vdir is not None:
            cand_w = vdir / "cues" / f"{cid}.wav"
            if cand_w.is_file():
                wav_path = cand_w

        entries.append({
            "index": idx,
            "id": cid,
            "act": int(row.get("_act") or 1),
            "kind": kind,
            "tts": str(nar.get("tts") or row.get("tts") or ""),
            "sub_existing": str(nar.get("sub") or ""),
            "frames": frames,
            "hold_frames": hold_frames,
            "act_gap": act_gap,
            "start_frame": start_frame,
            "voice_end_frame": voice_end_frame,
            "picture_end_frame": picture_end_frame,
            "start_ms": int(round(start_frame * 1000.0 / fps)),
            "voice_end_ms": int(round(voice_end_frame * 1000.0 / fps)),
            "picture_end_ms": int(round(picture_end_frame * 1000.0 / fps)),
            "wav_path": wav_path,
        })
        cum_frames += total_scene_frames

    return {
        "lecture": lec,
        "fps": fps,
        "source": source_kind,
        "intake_dir": idir,
        "voice_dir": vdir,
        "lecture_dir": lec_dir if lec_dir.is_dir() else None,
        "brief": brief,
        "total_frames": cum_frames,
        "total_ms": int(round(cum_frames * 1000.0 / fps)),
        "scenes": entries,
    }


def _reconstruct_en_span(tts_pairs: list[tuple[str, str]], w0: int, w1: int) -> str:
    parts = [f"{tts_pairs[k][0]}{tts_pairs[k][1]}" for k in range(w0, w1 + 1)]
    return " ".join(parts).strip()


def _partition_sentence_dp(
    tts_pairs: list[tuple[str, str]],
    aligned_words: list[dict],
    s0: int,
    s1: int,
    pause_mids_f: list[int],
    fps: int = DEFAULT_FPS,
) -> list[tuple[int, int]]:
    """Partition a single English sentence [s0..s1] into natural 1.2s-5.2s / 5-18 word chunks via DP."""
    n_w = s1 - s0 + 1
    if n_w <= 0:
        return []
    total_s = max(0.05, (aligned_words[s1]["end_frame"] - aligned_words[s0]["frame"]) / float(fps))
    if total_s <= IDEAL_SEG_MAX_S and n_w <= IDEAL_SEG_MAX_WORDS:
        return [(s0, s1)]

    pause_set = set(pause_mids_f)

    def _gap_after(idx: int) -> float:
        if idx >= s1:
            return 0.0
        raw_gap = max(0.0, (aligned_words[idx + 1]["frame"] - aligned_words[idx]["end_frame"]) / float(fps))
        mid_f = (aligned_words[idx]["end_frame"] + aligned_words[idx + 1]["frame"]) // 2
        if any(abs(pf - mid_f) <= int(0.30 * fps) for pf in pause_set):
            raw_gap = max(raw_gap, 0.22)
        return raw_gap

    def _break_bonus(idx: int) -> float:
        """Negative cost = preferred natural break after word idx."""
        if idx >= s1:
            return 0.0
        punct = tts_pairs[idx][1]
        gap_s = _gap_after(idx)
        bonus = 0.0
        if any(ch in punct for ch in _CLAUSE_PUNCT):
            bonus -= 4.5
        if gap_s >= 0.18:
            bonus -= min(4.0, gap_s * 8.0)
        elif gap_s >= 0.10:
            bonus -= 1.2
        nxt_word = tts_pairs[idx + 1][0].lower()
        if nxt_word in _SOFT_BREAK_WORDS:
            bonus -= 1.8
        # Penalize breaking right after articles/prepositions/possessives
        cur_word = tts_pairs[idx][0].lower()
        if cur_word in ("the", "a", "an", "of", "to", "in", "on", "at", "by", "for", "with", "its", "their", "our", "your", "my", "this", "that", "these", "those"):
            bonus += 3.5
        return bonus

    def _seg_cost(a: int, b: int) -> float:
        wcnt = b - a + 1
        dur_s = max(0.1, (aligned_words[b]["end_frame"] - aligned_words[a]["frame"]) / float(fps))
        cost = ((dur_s - IDEAL_SEG_TARGET_S) ** 2) * 0.9
        if dur_s < IDEAL_SEG_MIN_S:
            cost += ((IDEAL_SEG_MIN_S - dur_s) ** 2) * 18.0 + 3.0
        elif dur_s > IDEAL_SEG_MAX_S:
            cost += ((dur_s - IDEAL_SEG_MAX_S) ** 2) * 14.0 + 4.0
        if wcnt < IDEAL_SEG_MIN_WORDS:
            cost += ((IDEAL_SEG_MIN_WORDS - wcnt) ** 2) * 2.5
        elif wcnt > IDEAL_SEG_MAX_WORDS:
            cost += ((wcnt - IDEAL_SEG_MAX_WORDS) ** 2) * 1.8
        return cost

    # DP over local indices 0..n_w
    inf = 1e18
    dp = [inf] * (n_w + 1)
    parent = [-1] * (n_w + 1)
    dp[0] = 0.0
    for end_rel in range(1, n_w + 1):
        # Consider start_rel within reasonable segment word counts (1..28 words)
        lo_rel = max(0, end_rel - 28)
        for start_rel in range(lo_rel, end_rel):
            if dp[start_rel] >= inf:
                continue
            g_a = s0 + start_rel
            g_b = s0 + end_rel - 1
            c = dp[start_rel] + _seg_cost(g_a, g_b) + (_break_bonus(g_b) if end_rel < n_w else 0.0)
            if c < dp[end_rel]:
                dp[end_rel] = c
                parent[end_rel] = start_rel

    spans: list[tuple[int, int]] = []
    cur = n_w
    while cur > 0:
        prev = parent[cur]
        if prev < 0:
            prev = 0
        spans.append((s0 + prev, s0 + cur - 1))
        cur = prev
    spans.reverse()
    return spans


def segment_en_spoken_units(
    scene_id: str,
    tts_text: str,
    aligned_words: list[dict],
    frames: int,
    *,
    scene_offset_frames: int = 0,
    hold_frames: int = 0,
    is_question: bool = False,
    act: int = 1,
    env: list[float] | None = None,
    fps: int = DEFAULT_FPS,
) -> list[dict]:
    """Partition spoken English words into natural pause-aligned time-locked segments with exact global ms."""
    frames = max(1, int(frames))
    hold_frames = max(0, int(hold_frames))
    tts_pairs = cloud_align.tokenize_tts_words_with_punct(tts_text or "")
    n = len(tts_pairs)
    if n == 0:
        return []

    # Normalize aligned_words to exact length n with guaranteed frame & end_frame
    norm_words: list[dict] = []
    if len(aligned_words) == n:
        for idx, w in enumerate(aligned_words):
            f0 = max(0, min(frames - 1, int(w.get("frame", 0))))
            if "end_frame" in w:
                f1 = max(f0, min(frames, int(w["end_frame"])))
            elif idx + 1 < n:
                f1 = max(f0, min(frames, int(aligned_words[idx + 1].get("frame", f0))))
            else:
                f1 = frames
            norm_words.append({"word": tts_pairs[idx][0], "frame": f0, "end_frame": f1})
    else:
        # Proportional fallback if aligned_words is sparse or mismatched
        for idx, (tok, _) in enumerate(tts_pairs):
            f0 = int(round(frames * idx / float(n)))
            f1 = int(round(frames * (idx + 1) / float(n)))
            norm_words.append({"word": tok, "frame": f0, "end_frame": max(f0, f1)})

    acoustic_pauses = cloud_align.extract_acoustic_pauses(env, fps=fps, min_pause_s=0.16) if env else []
    pause_mids_f = [int(round(sm * fps)) for _, _, sm in acoustic_pauses]

    # Step 1: Split into English sentences
    sentences: list[tuple[int, int]] = []
    s_start = 0
    for i, (_, punct) in enumerate(tts_pairs):
        if any(ch in punct for ch in _SENTENCE_END_PUNCT):
            sentences.append((s_start, i))
            s_start = i + 1
    if s_start < n:
        sentences.append((s_start, n - 1))

    # Merge ultra-short standalone sentences (<1.1s and <5 words) with an adjacent sentence if combined stays <=4.8s & <=16w
    merged_sents: list[tuple[int, int]] = []
    for sa, sb in sentences:
        dur_s = (norm_words[sb]["end_frame"] - norm_words[sa]["frame"]) / float(fps)
        wcnt = sb - sa + 1
        if merged_sents and dur_s < 1.1 and wcnt < 5:
            pa, pb = merged_sents[-1]
            comb_s = (norm_words[sb]["end_frame"] - norm_words[pa]["frame"]) / float(fps)
            if comb_s <= 4.8 and (sb - pa + 1) <= 16:
                merged_sents[-1] = (pa, sb)
                continue
        merged_sents.append((sa, sb))

    # Step 2: Partition each sentence cleanly using real pauses + punctuation DP
    word_spans: list[tuple[int, int]] = []
    for sa, sb in merged_sents:
        word_spans.extend(_partition_sentence_dp(tts_pairs, norm_words, sa, sb, pause_mids_f, fps=fps))

    if not word_spans:
        word_spans = [(0, n - 1)]

    # Step 3: Snap segment boundaries to exact word-gap midpoints / WAV silence valleys
    acoustic_onset_f = cloud_align.detect_speech_onset_frame(env, fps=fps) if env else 0
    first_w_f = norm_words[0]["frame"]
    if acoustic_onset_f > 0 and abs(first_w_f - acoustic_onset_f) > int(0.45 * fps):
        onset_f = acoustic_onset_f
    else:
        onset_f = max(0, min(int(1.2 * fps), max(0, first_w_f - 2)))
    onset_f = max(0, min(max(0, frames - len(word_spans)), onset_f))

    snap_max_f = int(round(0.35 * fps))
    used_pauses: set[int] = set()
    local_bounds: list[tuple[int, int]] = []
    cursor_f = onset_f
    m = len(word_spans)

    for k, (w0, w1) in enumerate(word_spans):
        f0 = cursor_f
        if k < m - 1:
            next_w0 = word_spans[k + 1][0]
            raw_end = (norm_words[w1]["end_frame"] + norm_words[next_w0]["frame"]) // 2
            if pause_mids_f:
                guard_lo = max(f0 + 12, norm_words[w1]["frame"])
                guard_hi = min(frames - (m - 1 - k) * 12, max(raw_end + snap_max_f, norm_words[next_w0]["end_frame"]))
                cands = [
                    pf for pf in pause_mids_f
                    if pf not in used_pauses and abs(pf - raw_end) <= snap_max_f and guard_lo <= pf <= guard_hi
                ]
                if cands:
                    best_pf = min(cands, key=lambda pf: abs(pf - raw_end))
                    raw_end = best_pf
                    used_pauses.add(best_pf)
            min_end = f0 + (12 if (frames - f0) >= (m - k) * 12 else 1)
            max_end = frames - (m - 1 - k) * (12 if (frames - f0) >= (m - k) * 12 else 1)
            if max_end < min_end:
                min_end = f0 + 1
                max_end = frames - (m - 1 - k)
            f1 = max(min_end, min(max_end, raw_end))
        else:
            # Final segment: extend question tail through the entire +3.0s holdFrames window!
            if is_question and hold_frames > 0:
                f1 = frames + hold_frames
            else:
                last_end = norm_words[-1]["end_frame"]
                f1 = frames if (frames - last_end) <= int(0.8 * fps) else min(frames, max(f0 + 18, last_end + int(0.45 * fps)))
        local_bounds.append((f0, max(f0 + 1, f1)))
        cursor_f = max(f0 + 1, f1)

    segments: list[dict] = []
    for k, ((w0, w1), (lf0, lf1)) in enumerate(zip(word_spans, local_bounds)):
        g_f0 = scene_offset_frames + lf0
        g_f1 = scene_offset_frames + lf1
        start_ms = int(round(g_f0 * 1000.0 / fps))
        end_ms = int(round(g_f1 * 1000.0 / fps))
        if end_ms <= start_ms:
            end_ms = start_ms + 100
        segments.append({
            "scene_id": scene_id,
            "act": act,
            "scene_seg_idx": k,
            "start_frame": g_f0,
            "end_frame": g_f1,
            "start_ms": start_ms,
            "end_ms": end_ms,
            "duration_s": round((end_ms - start_ms) / 1000.0, 3),
            "word_span": [w0, w1],
            "en": _reconstruct_en_span(tts_pairs, w0, w1),
            "is_question_scene": bool(is_question),
            "is_question_tail": bool(is_question and k == m - 1),
        })
    return segments


def segment_zh_spoken_units(
    scene_id: str,
    tts_text: str,
    aligned_words: list[dict],
    frames: int,
    *,
    scene_offset_frames: int = 0,
    hold_frames: int = 0,
    is_question: bool = False,
    act: int = 1,
    env: list[float] | None = None,
    fps: int = DEFAULT_FPS,
    max_chars: int = 25,
) -> list[dict]:
    """Partition spoken Mandarin text into 1080p single-line pause-aligned segments directly from tts + Mandarin STT."""
    frames = max(1, int(frames))
    hold_frames = max(0, int(hold_frames))
    clean_tts = str(tts_text or "").strip()
    if not clean_tts:
        return []
    tts_pairs = cloud_align.tokenize_tts_words_with_punct(clean_tts, lang="zh")
    n = len(tts_pairs)
    if n == 0:
        return []

    norm_words: list[dict] = []
    if len(aligned_words) == n:
        for idx, w in enumerate(aligned_words):
            f0 = max(0, min(frames - 1, int(w.get("frame", 0))))
            if "end_frame" in w:
                f1 = max(f0, min(frames, int(w["end_frame"])))
            elif idx + 1 < n:
                f1 = max(f0, min(frames, int(aligned_words[idx + 1].get("frame", f0))))
            else:
                f1 = frames
            norm_words.append({"word": tts_pairs[idx][0], "frame": f0, "end_frame": f1})
    else:
        for idx, (tok, _) in enumerate(tts_pairs):
            f0 = int(round(frames * idx / float(n)))
            f1 = int(round(frames * (idx + 1) / float(n)))
            norm_words.append({"word": tok, "frame": f0, "end_frame": max(f0, f1)})

    zh_chunks = cloud_align._split_zh_sub_chunks(clean_tts, max_chars=max_chars)
    if not zh_chunks:
        zh_chunks = [clean_tts]
    word_spans = cloud_align.map_zh_chunks_to_zh_tokens(tts_pairs, zh_chunks)

    acoustic_pauses = cloud_align.extract_acoustic_pauses(env, fps=fps, min_pause_s=0.14) if env else []
    pause_mids_f = [int(round(sm * fps)) for _, _, sm in acoustic_pauses]
    acoustic_onset_f = cloud_align.detect_speech_onset_frame(env, fps=fps) if env else 0
    first_w_f = norm_words[0]["frame"]
    if acoustic_onset_f > 0 and abs(first_w_f - acoustic_onset_f) > int(0.45 * fps):
        onset_f = acoustic_onset_f
    else:
        onset_f = max(0, min(int(1.2 * fps), max(0, first_w_f - 2)))
    onset_f = max(0, min(max(0, frames - len(word_spans)), onset_f))

    snap_max_f = int(round(0.35 * fps))
    used_pauses: set[int] = set()
    local_bounds: list[tuple[int, int]] = []
    cursor_f = onset_f
    m = len(word_spans)

    for k, (w0, w1) in enumerate(word_spans):
        f0 = cursor_f
        if k < m - 1:
            next_w0 = word_spans[k + 1][0]
            raw_end = (norm_words[w1]["end_frame"] + norm_words[next_w0]["frame"]) // 2
            if pause_mids_f:
                guard_lo = max(f0 + 12, norm_words[w1]["frame"])
                guard_hi = min(frames - (m - 1 - k) * 12, max(raw_end + snap_max_f, norm_words[next_w0]["end_frame"]))
                cands = [
                    pf for pf in pause_mids_f
                    if pf not in used_pauses and abs(pf - raw_end) <= snap_max_f and guard_lo <= pf <= guard_hi
                ]
                if cands:
                    best_pf = min(cands, key=lambda pf: abs(pf - raw_end))
                    raw_end = best_pf
                    used_pauses.add(best_pf)
            min_step = 12 if (frames - f0) >= (m - k) * 12 else 1
            min_end = f0 + min_step
            max_end = frames - (m - 1 - k) * min_step
            if max_end < min_end:
                min_end = f0 + 1
                max_end = frames - (m - 1 - k)
            f1 = max(min_end, min(max_end, raw_end))
        else:
            if is_question and hold_frames > 0:
                f1 = frames + hold_frames
            else:
                last_end = norm_words[-1]["end_frame"]
                f1 = frames if (frames - last_end) <= int(0.8 * fps) else min(frames, max(f0 + 18, last_end + int(0.45 * fps)))
        local_bounds.append((f0, max(f0 + 1, f1)))
        cursor_f = max(f0 + 1, f1)

    segments: list[dict] = []
    for k, ((w0, w1), (lf0, lf1), chunk) in enumerate(zip(word_spans, local_bounds, zh_chunks)):
        g_f0 = scene_offset_frames + lf0
        g_f1 = scene_offset_frames + lf1
        start_ms = int(round(g_f0 * 1000.0 / fps))
        end_ms = int(round(g_f1 * 1000.0 / fps))
        if end_ms <= start_ms:
            end_ms = start_ms + 100
        zh_line = _sanitize_zh_line(chunk, is_question_scene=is_question)
        segments.append({
            "scene_id": scene_id,
            "act": act,
            "scene_seg_idx": k,
            "start_frame": g_f0,
            "end_frame": g_f1,
            "start_ms": start_ms,
            "end_ms": end_ms,
            "duration_s": round((end_ms - start_ms) / 1000.0, 3),
            "word_span": [w0, w1],
            "zh": zh_line,
            "is_question_scene": bool(is_question),
            "is_question_tail": bool(is_question and k == m - 1),
        })
    return segments


def extract_glossary(intake_dir: Path, explicit_glossary: Path | None = None) -> dict[str, str]:
    """Auto-extract terminology hints from explicit JSON, brief.json, sources.md, and existing narration.json."""
    glossary: dict[str, str] = {}
    if explicit_glossary is not None and explicit_glossary.is_file():
        raw = json.loads(explicit_glossary.read_text(encoding="utf-8"))
        if isinstance(raw, dict):
            for k, v in raw.items():
                if str(k).strip() and str(v).strip():
                    glossary[str(k).strip()] = str(v).strip()

    if not intake_dir.is_dir():
        return glossary

    brief_p = intake_dir / "brief.json"
    if brief_p.is_file():
        try:
            b = json.loads(brief_p.read_text(encoding="utf-8"))
            if isinstance(b.get("glossary"), dict):
                for k, v in b["glossary"].items():
                    glossary.setdefault(str(k).strip(), str(v).strip())
            if b.get("title"):
                glossary.setdefault("__lecture_title__", str(b["title"]).strip())
            if b.get("course_title"):
                glossary.setdefault("__course_title__", str(b["course_title"]).strip())
        except Exception:
            pass

    # Extract explicit "Term (中文)" or "Term: 中文" pairs from sources.md
    sources_p = intake_dir / "sources.md"
    if sources_p.is_file():
        src_txt = sources_p.read_text(encoding="utf-8", errors="ignore")
        for m in re.finditer(r"\b([A-Z][A-Za-z0-9\-/]{1,24})\s*[（(]([\u4e00-\u9fffA-Za-z0-9\s\-]{2,18})[）)]", src_txt):
            term, zh = m.group(1).strip(), m.group(2).strip()
            if re.search(r"[\u4e00-\u9fff]", zh) and len(glossary) < 80:
                glossary.setdefault(term, zh)

    # Extract frequently used acronyms/proper terms from narration.json
    nar_p = intake_dir / "narration.json"
    if nar_p.is_file():
        try:
            nar = json.loads(nar_p.read_text(encoding="utf-8"))
            acronyms: dict[str, int] = {}
            for row in nar:
                for tok in re.findall(r"\b(?:[A-Z]{2,}[0-9A-Za-z\-]*|[A-Z][a-z]+[A-Z][A-Za-z0-9\-]*)\b", str(row.get("tts") or "")):
                    acronyms[tok] = acronyms.get(tok, 0) + 1
            for tok, cnt in sorted(acronyms.items(), key=lambda kv: (-kv[1], kv[0]))[:25]:
                if cnt >= 2:
                    glossary.setdefault(tok, tok)
        except Exception:
            pass

    return glossary


def _validate_zh_translations(
    segments: list[dict],
    zh_list: list[str],
    *,
    max_units: float = HARD_MAX_ZH_DISPLAY_UNITS,
) -> list[str]:
    """Validate 1:1 sequential Chinese subtitle outputs against length, spacing, #345, and question-mark rules."""
    issues: list[str] = []
    if len(zh_list) != len(segments):
        return [f"条数不匹配：收到 {len(zh_list)} 条，期望 {len(segments)} 条"]
    for idx, (seg, zh) in enumerate(zip(segments, zh_list)):
        if not isinstance(zh, str) or not zh.strip():
            issues.append(f"idx={idx}: 字幕为空")
            continue
        if zh != zh.strip():
            issues.append(f"idx={idx}: 含首尾空格 {zh!r}")
        units = cloud_align.display_width_units(zh)
        if units > max_units:
            issues.append(f"idx={idx}: 单行过宽 ({units:.1f} > {max_units:.1f} 等价汉字): {zh!r}")
        m_num = check_guardrails.CN_SPELLED_NUMBER_RE.search(zh)
        if m_num:
            issues.append(f"idx={idx}: 违反 #345 汉字拼数 {m_num.group(0)!r} in {zh!r}")
        is_q_scene = bool(seg.get("is_question_scene"))
        if not is_q_scene and ("?" in zh or "？" in zh):
            issues.append(f"idx={idx}: 非提问镜禁止含问号: {zh!r}")
    return issues


def _sanitize_zh_line(zh: str, *, is_question_scene: bool) -> str:
    txt = str(zh or "").strip()
    txt = re.sub(r"\s+", " ", txt)
    if not is_question_scene:
        txt = txt.replace("？", "。").replace("?", ".")
    return txt.strip()


def translate_en_segments_to_zh(
    scene_segments: list[dict],
    *,
    glossary: dict[str, str] | None = None,
    backend: str = "vertex",
    project: str | None = None,
    location: str = gemini_tts.DEFAULT_VERTEX_LOCATION,
    model: str | None = None,
    api_key: str | None = None,
    token_provider=None,
    retries: int = 4,
    cache_dir: Path | None = None,
    text_call_fn=None,
) -> list[str]:
    """Translate one scene's time-locked English segments 1:1 sequentially into natural, concise single-line Chinese."""
    if not scene_segments:
        return []
    scene_id = scene_segments[0].get("scene_id", "scene")
    is_q_scene = any(bool(s.get("is_question_scene")) for s in scene_segments)

    gloss_items = sorted((k, v) for k, v in (glossary or {}).items() if not k.startswith("__"))
    cache_path: Path | None = None
    if cache_dir is not None:
        sig_payload = json.dumps(
            {
                "scene_id": scene_id,
                "segs": [[s["start_ms"], s["end_ms"], s["en"], bool(s.get("is_question_tail"))] for s in scene_segments],
                "glossary": gloss_items,
            },
            ensure_ascii=False,
            separators=(",", ":"),
        )
        sig = hashlib.sha256(sig_payload.encode("utf-8")).hexdigest()[:16]
        cache_path = Path(cache_dir) / f"{scene_id}_{sig}.json"
        if cache_path.is_file():
            try:
                cached = json.loads(cache_path.read_text(encoding="utf-8"))
                if isinstance(cached, list) and not _validate_zh_translations(scene_segments, cached):
                    return cached
            except Exception:
                pass

    title_hint = (glossary or {}).get("__lecture_title__", "")
    gloss_lines = "\n".join(f"  - {k} -> {v}" for k, v in gloss_items[:45]) if gloss_items else "  (keep standard technical acronyms in English)"
    seg_lines = "\n".join(
        f"  {i} ({s['duration_s']:.2f}s{' [QUESTION_TAIL]' if s.get('is_question_tail') else ''}): {s['en']}"
        for i, s in enumerate(scene_segments)
    )
    q_rule = (
        "This IS a question scene: only the final [QUESTION_TAIL] segment should end with '？'."
        if is_q_scene
        else "This is NOT a question scene: NEVER use '?' or '？' anywhere (convert rhetorical phrasing to declarative statements)."
    )
    base_prompt = (
        "You are a senior 3Blue1Brown bilingual subtitle translator producing concise, idiomatic Simplified Chinese subtitles.\n"
        + (f"Lecture title: {title_hint}\n" if title_hint else "")
        + f"Scene ID: {scene_id}\n"
        f"Glossary & terminology consistency:\n{gloss_lines}\n\n"
        f"Time-locked spoken English segments (indices 0..{len(scene_segments) - 1}):\n{seg_lines}\n\n"
        "STRICT RULES:\n"
        f"1. Output STRICT JSON ONLY: {{\"translations\": [{{\"idx\": 0, \"zh\": \"...\"}}, ...]}} with EVERY idx 0..{len(scene_segments) - 1}.\n"
        "2. Translate each segment 1:1 sequentially in exact chronological order — NEVER move meaning across segment boundaries!\n"
        "3. Keep every single line concise and natural for 1080p single-line display: <= 25 fullwidth Chinese characters "
        "(ASCII counts as 0.55), zero line breaks, zero leading/trailing spaces.\n"
        "4. ALWAYS use natural Arabic digits for numbers, decimals, percentages, and units (e.g. 0.13, 2.74T, 25%, 4 KiB, 8.00×) — "
        "NEVER spell numbers out in Chinese characters.\n"
        f"5. {q_rule}\n"
        "6. Maintain natural flowing continuity across consecutive segments inside the same sentence without repeating subjects.\n"
        "Output valid JSON only, no markdown fences."
    )

    eff_model = cloud_align.resolve_default_gemini_model(backend, model)

    def _invoke(prompt_text: str) -> list[str]:
        if text_call_fn is not None:
            parsed = text_call_fn(prompt_text)
        else:
            url = gemini_tts.build_generate_content_url(eff_model, backend=backend, project=project, location=location)
            gen_cfg: dict = {"responseMimeType": "application/json", "temperature": 0.0}
            if str(eff_model or "").startswith("gemini-3"):
                gen_cfg["thinkingConfig"] = {"thinkingLevel": "LOW"}
            payload = {
                "contents": [{"role": "user", "parts": [{"text": prompt_text}]}],
                "generationConfig": gen_cfg,
            }
            body = json.dumps(payload).encode("utf-8")
            data = None
            force_refresh = False
            last_err = None
            for attempt in range(1, retries + 1):
                headers = gemini_tts.build_auth_headers(
                    backend=backend,
                    api_key=api_key,
                    token_provider=token_provider,
                    force_refresh=force_refresh,
                )
                force_refresh = False
                req = urllib.request.Request(url, data=body, headers=headers, method="POST")
                try:
                    with urllib.request.urlopen(req, timeout=90) as resp:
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
                            raise RuntimeError(f"Subtitle translation API error ({e.code}): {detail}") from e
                        elif e.code == 429:
                            wait_s = gemini_tts.parse_retry_delay(detail)
                    if attempt < retries:
                        time.sleep(wait_s)
                    else:
                        raise RuntimeError(f"Subtitle translation failed after {retries} retries: {last_err} {detail}") from last_err

            parts = data["candidates"][0]["content"].get("parts", [])
            text_parts = [p.get("text", "") for p in parts if not p.get("thought") and p.get("text")]
            raw_txt = (text_parts[-1] if text_parts else parts[0]["text"]).strip()
            if raw_txt.startswith("```"):
                raw_txt = re.sub(r"^```[a-zA-Z]*\n|\n```$", "", raw_txt).strip()
            parsed = json.loads(raw_txt)

        rows = parsed.get("translations") if isinstance(parsed, dict) else parsed
        if not isinstance(rows, list):
            raise ValueError(f"Unexpected translation payload: {type(parsed).__name__}")
        by_idx: dict[int, str] = {}
        for item in rows:
            if not isinstance(item, dict):
                continue
            try:
                idx = int(item["idx"])
                if 0 <= idx < len(scene_segments):
                    by_idx[idx] = _sanitize_zh_line(item.get("zh", ""), is_question_scene=is_q_scene)
            except (KeyError, TypeError, ValueError):
                continue
        return [by_idx.get(i, "") for i in range(len(scene_segments))]

    zh_out = _invoke(base_prompt)
    issues = _validate_zh_translations(scene_segments, zh_out, max_units=MAX_ZH_DISPLAY_UNITS)
    if issues:
        fix_prompt = (
            base_prompt
            + "\n\nCRITICAL FIX REQUIRED — Your previous output had these violations:\n- "
            + "\n- ".join(issues)
            + "\nRewrite cleanly so EVERY segment is non-empty, <= 25 fullwidth Chinese characters, "
            "uses natural Arabic digits, and obeys the question-mark rule."
        )
        try:
            retry_out = _invoke(fix_prompt)
            retry_issues = _validate_zh_translations(scene_segments, retry_out, max_units=MAX_ZH_DISPLAY_UNITS)
            if len(retry_issues) <= len(issues):
                zh_out = retry_out
                issues = retry_issues
        except Exception as exc:
            print(f"[subtitles] Repair pass failed for {scene_id}: {exc}", file=sys.stderr)

    # Final hard validation (allow up to HARD_MAX_ZH_DISPLAY_UNITS on rare formula lines, reject empty/mismatch)
    hard_issues = _validate_zh_translations(scene_segments, zh_out, max_units=HARD_MAX_ZH_DISPLAY_UNITS)
    if any("条数不匹配" in msg or "字幕为空" in msg for msg in hard_issues):
        raise ValueError(f"{scene_id}: 后置字幕翻译校验失败：{'; '.join(hard_issues)}")

    if cache_path is not None:
        cache_path.parent.mkdir(parents=True, exist_ok=True)
        tmp = cache_path.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(zh_out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        tmp.replace(cache_path)
    return zh_out


def translate_zh_segments_to_en(
    scene_segments: list[dict],
    *,
    glossary: dict[str, str] | None = None,
    backend: str = "vertex",
    project: str | None = None,
    location: str = gemini_tts.DEFAULT_VERTEX_LOCATION,
    model: str | None = None,
    api_key: str | None = None,
    token_provider=None,
    retries: int = 4,
    cache_dir: Path | None = None,
    text_call_fn=None,
) -> list[str]:
    """Translate one scene's time-locked Mandarin segments 1:1 sequentially into concise English subtitles."""
    if not scene_segments:
        return []
    scene_id = scene_segments[0].get("scene_id", "scene")
    is_q_scene = any(bool(s.get("is_question_scene")) for s in scene_segments)

    gloss_items = sorted((k, v) for k, v in (glossary or {}).items() if not k.startswith("__"))
    cache_path: Path | None = None
    if cache_dir is not None:
        sig_payload = json.dumps(
            {
                "dir": "zh2en",
                "scene_id": scene_id,
                "segs": [[s["start_ms"], s["end_ms"], s.get("zh", ""), bool(s.get("is_question_tail"))] for s in scene_segments],
                "glossary": gloss_items,
            },
            ensure_ascii=False,
            separators=(",", ":"),
        )
        sig = hashlib.sha256(sig_payload.encode("utf-8")).hexdigest()[:16]
        cache_path = Path(cache_dir) / f"{scene_id}_en_{sig}.json"
        if cache_path.is_file():
            try:
                cached = json.loads(cache_path.read_text(encoding="utf-8"))
                if isinstance(cached, list) and len(cached) == len(scene_segments) and all(str(x).strip() for x in cached):
                    return cached
            except Exception:
                pass

    title_hint = (glossary or {}).get("__lecture_title__", "")
    gloss_lines = "\n".join(f"  - {k} <-> {v}" for k, v in gloss_items[:45]) if gloss_items else "  (use standard academic English CS/ML terms)"
    seg_lines = "\n".join(
        f"  {i} ({s['duration_s']:.2f}s{' [QUESTION_TAIL]' if s.get('is_question_tail') else ''}): {s.get('zh', '')}"
        for i, s in enumerate(scene_segments)
    )
    q_rule = (
        "This IS a question scene: only the final [QUESTION_TAIL] segment should end with '?'."
        if is_q_scene
        else "This is NOT a question scene: NEVER use '?' anywhere."
    )
    prompt = (
        "You are a senior 3Blue1Brown bilingual subtitle translator translating Mandarin lecture subtitles into concise, natural English.\n"
        + (f"Lecture title: {title_hint}\n" if title_hint else "")
        + f"Scene ID: {scene_id}\n"
        f"Glossary & terminology consistency:\n{gloss_lines}\n\n"
        f"Time-locked Mandarin segments (indices 0..{len(scene_segments) - 1}):\n{seg_lines}\n\n"
        "STRICT RULES:\n"
        f"1. Output STRICT JSON ONLY: {{\"translations\": [{{\"idx\": 0, \"en\": \"...\"}}, ...]}} with EVERY idx 0..{len(scene_segments) - 1}.\n"
        "2. Translate each segment 1:1 sequentially in exact chronological order — NEVER move meaning across segment boundaries.\n"
        "3. Keep every line concise for 1080p display, zero line breaks, zero leading/trailing spaces.\n"
        f"4. {q_rule}\n"
        "Output valid JSON only, no markdown fences."
    )

    eff_model = cloud_align.resolve_default_gemini_model(backend, model)
    if text_call_fn is not None:
        parsed = text_call_fn(prompt)
    else:
        url = gemini_tts.build_generate_content_url(eff_model, backend=backend, project=project, location=location)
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
            headers = gemini_tts.build_auth_headers(
                backend=backend,
                api_key=api_key,
                token_provider=token_provider,
                force_refresh=force_refresh,
            )
            force_refresh = False
            req = urllib.request.Request(url, data=body, headers=headers, method="POST")
            try:
                with urllib.request.urlopen(req, timeout=90) as resp:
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
                        raise RuntimeError(f"Subtitle ZH->EN translation API error ({e.code}): {detail}") from e
                    elif e.code == 429:
                        wait_s = gemini_tts.parse_retry_delay(detail)
                if attempt < retries:
                    time.sleep(wait_s)
                else:
                    raise RuntimeError(f"Subtitle ZH->EN translation failed after {retries} retries: {last_err} {detail}") from last_err
        parts = data["candidates"][0]["content"].get("parts", [])
        text_parts = [p.get("text", "") for p in parts if not p.get("thought") and p.get("text")]
        raw_txt = (text_parts[-1] if text_parts else parts[0]["text"]).strip()
        if raw_txt.startswith("```"):
            raw_txt = re.sub(r"^```[a-zA-Z]*\n|\n```$", "", raw_txt).strip()
        parsed = json.loads(raw_txt)

    rows = parsed.get("translations") if isinstance(parsed, dict) else parsed
    if not isinstance(rows, list):
        raise ValueError(f"Unexpected ZH->EN translation payload: {type(parsed).__name__}")
    by_idx: dict[int, str] = {}
    for item in rows:
        if not isinstance(item, dict):
            continue
        try:
            idx = int(item["idx"])
            if 0 <= idx < len(scene_segments):
                txt = re.sub(r"\s+", " ", str(item.get("en") or "").strip())
                if not is_q_scene:
                    txt = txt.replace("?", ".").replace("？", ".")
                by_idx[idx] = txt.strip()
        except (KeyError, TypeError, ValueError):
            continue
    en_out = [by_idx.get(i, "") for i in range(len(scene_segments))]
    if any(not s for s in en_out):
        raise ValueError(f"{scene_id}: ZH->EN 字幕翻译存在空条")
    if cache_path is not None:
        cache_path.parent.mkdir(parents=True, exist_ok=True)
        tmp = cache_path.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(en_out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        tmp.replace(cache_path)
    return en_out


def normalize_monotonic_cues(cues: list[dict], *, min_dur_ms: int = 80) -> list[dict]:
    """Enforce strictly monotonic, zero-overlap [start_ms, end_ms] across the entire master timeline."""
    out: list[dict] = []
    for raw in cues:
        rec = dict(raw)
        s0 = max(0, int(rec["start_ms"]))
        s1 = max(s0 + min_dur_ms, int(rec["end_ms"]))
        if out and s0 < out[-1]["end_ms"]:
            # Prefer trimming previous cue end cleanly when overlap is small, else shift current start forward
            if s0 >= out[-1]["start_ms"] + min_dur_ms:
                out[-1]["end_ms"] = s0
            else:
                s0 = out[-1]["end_ms"]
                s1 = max(s0 + min_dur_ms, s1)
        rec["start_ms"] = s0
        rec["end_ms"] = s1
        out.append(rec)
    return out


def render_srt(cues: list[dict], lang_key: str) -> str:
    blocks: list[str] = []
    idx = 1
    for c in cues:
        txt = str(c.get(lang_key) or "").strip()
        if not txt:
            continue
        blocks.append(f"{idx}\n{format_srt_timestamp(c['start_ms'])} --> {format_srt_timestamp(c['end_ms'])}\n{txt}")
        idx += 1
    return "\n\n".join(blocks) + ("\n" if blocks else "")


def render_vtt(cues: list[dict], lang_key: str) -> str:
    blocks: list[str] = ["WEBVTT"]
    for c in cues:
        txt = str(c.get(lang_key) or "").strip()
        if not txt:
            continue
        blocks.append(f"{format_vtt_timestamp(c['start_ms'])} --> {format_vtt_timestamp(c['end_ms'])}\n{txt}")
    return "\n\n".join(blocks) + "\n"


def render_ass(cues: list[dict], lang_key: str, *, title: str = "3B1B Subtitles") -> str:
    font_name = "Noto Sans CJK SC" if lang_key == "zh" else "Noto Sans"
    font_size = 46 if lang_key == "zh" else 40
    header = (
        "[Script Info]\n"
        f"Title: {title}\n"
        "ScriptType: v4.00+\n"
        "PlayResX: 1920\n"
        "PlayResY: 1080\n"
        "ScaledBorderAndShadow: yes\n"
        "WrapStyle: 2\n\n"
        "[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
        "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
        "Alignment, MarginL, MarginR, MarginV, Encoding\n"
        f"Style: Default,{font_name},{font_size},&H00FFFFFF,&H0000FFFF,&H00101010,&H80000000,"
        "0,0,0,0,100,100,0,0,1,2.2,1.2,2,80,80,58,1\n\n"
        "[Events]\n"
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
    )
    lines: list[str] = []
    for c in cues:
        txt = str(c.get(lang_key) or "").strip()
        if not txt:
            continue
        escaped = txt.replace("\\", r"\\").replace("{", r"\{").replace("}", r"\}").replace("\n", r"\N")
        lines.append(
            f"Dialogue: 0,{format_ass_timestamp(c['start_ms'])},{format_ass_timestamp(c['end_ms'])},Default,,0,0,0,,{escaped}"
        )
    return header + "\n".join(lines) + ("\n" if lines else "")


def verify_srt_text(srt_text: str) -> list[str]:
    """Deterministically verify SRT format, monotonic timestamps, and zero overlap."""
    errors: list[str] = []
    blocks = [b.strip() for b in re.split(r"\r?\n\r?\n+", srt_text.strip()) if b.strip()]
    if not blocks:
        return ["SRT 文件为空"]
    ts_re = re.compile(r"^(\d{2}):(\d{2}):(\d{2}),(\d{3})\s+-->\s+(\d{2}):(\d{2}):(\d{2}),(\d{3})$")
    prev_end = -1
    for expected_idx, blk in enumerate(blocks, 1):
        lines = blk.splitlines()
        if len(lines) < 3:
            errors.append(f"SRT 块 #{expected_idx} 行数不足：{blk!r}")
            continue
        if lines[0].strip() != str(expected_idx):
            errors.append(f"SRT 块序号错位：期望 {expected_idx}，实际 {lines[0]!r}")
        m = ts_re.match(lines[1].strip())
        if not m:
            errors.append(f"SRT 块 #{expected_idx} 时间戳格式非法：{lines[1]!r}")
            continue
        h1, m1, s1, ms1, h2, m2, s2, ms2 = (int(x) for x in m.groups())
        t0 = ((h1 * 60 + m1) * 60 + s1) * 1000 + ms1
        t1 = ((h2 * 60 + m2) * 60 + s2) * 1000 + ms2
        if t1 <= t0:
            errors.append(f"SRT 块 #{expected_idx} 结束时间 <= 开始时间 ({t0} -> {t1})")
        if prev_end >= 0 and t0 < prev_end:
            errors.append(f"SRT 块 #{expected_idx} 与上一条时间重叠 ({t0} < {prev_end})")
        prev_end = t1
        text_body = "\n".join(lines[2:])
        if not text_body.strip() or text_body != text_body.strip():
            errors.append(f"SRT 块 #{expected_idx} 文本为空或含首尾空格：{text_body!r}")
    return errors


def _obtain_scene_aligned_words(
    scene: dict,
    wt_cue_cache: dict | None,
    *,
    fps: int = DEFAULT_FPS,
    project: str | None = None,
    token_provider=None,
    force_stt: bool = False,
    audio_language: str | None = None,
    language_code: str | None = None,
    stt_call_fn=None,
) -> tuple[list[dict], list[float] | None, str]:
    """Return (aligned_words, env, word_clock_source) for a scene, reusing stt:gcp cache when valid."""
    wav_path: Path | None = scene.get("wav_path")
    frames = int(scene["frames"])
    tts_text = scene["tts"]
    eff_lang = cloud_align.resolve_audio_language(
        {"audio_language": audio_language} if audio_language else None,
        tts_text,
    )
    eff_stt_lang = cloud_align.resolve_stt_language_code(
        {"audio_language": eff_lang},
        tts_text,
        explicit_lang=language_code,
    )
    tts_pairs = cloud_align.tokenize_tts_words_with_punct(tts_text, lang=eff_lang)
    tts_words = [w for w, _ in tts_pairs]
    env = cloud_align.extract_speech_envelope(wav_path, fps=fps) if (wav_path and wav_path.is_file()) else None

    if (
        not force_stt
        and wt_cue_cache is not None
        and int(wt_cue_cache.get("frames") or -1) == frames
        and isinstance(wt_cue_cache.get("words"), list)
        and len(wt_cue_cache["words"]) == len(tts_words)
        and all("end_frame" in w for w in wt_cue_cache["words"])
    ):
        return wt_cue_cache["words"], env, "cache:stt:gcp"

    if wav_path is not None and wav_path.is_file() and (stt_call_fn is not None or (token_provider is not None and project)):
        phrases = cloud_align._extract_speech_context_phrases(tts_text)
        dur_s = frames / float(fps)
        # Use <=22s overlapping windows for >26s cues to eliminate internal Cloud STT utterance dropouts
        if dur_s > 26.0 and stt_call_fn is None:
            stt_words = cloud_align.transcribe_long_wav_gcp_stt(
                wav_path,
                phrases=phrases,
                project=project,
                token_provider=token_provider,
                env=env,
                fps=fps,
                window_s=22.0,
                overlap_s=1.5,
                workers=2,
                language_code=eff_stt_lang,
            )
        else:
            stt_words = cloud_align.transcribe_wav_gcp_stt(
                wav_path,
                phrases=phrases,
                project=project,
                token_provider=token_provider,
                env=env,
                fps=fps,
                language_code=eff_stt_lang,
                stt_call_fn=stt_call_fn,
            )
        aligned = cloud_align.align_stt_words_to_tts(tts_words, stt_words, frames, env=env, fps=fps)
        return aligned, env, "stt:gcp"

    # Offline energy fallback
    energy_cue = cloud_align.align_cue_energy(scene["id"], tts_text, "", frames, wav_path=wav_path, fps=fps)
    raw_w = energy_cue.get("words") or []
    aligned = []
    for i, tok in enumerate(tts_words):
        f0 = int(raw_w[i]["frame"]) if i < len(raw_w) else int(round(frames * i / float(max(1, len(tts_words)))))
        f1 = int(raw_w[i + 1]["frame"]) if i + 1 < len(raw_w) else frames
        aligned.append({"word": tok, "frame": f0, "end_frame": max(f0, f1)})
    return aligned, env, "energy"


def mux_soft_subtitles(
    mp4_in: Path,
    zh_srt: Path,
    *,
    en_srt: Path | None = None,
    mp4_out: Path | None = None,
    ffmpeg: str = "ffmpeg",
) -> Path:
    """Losslessly soft-mux external Chinese (default) and optional English SRT into MP4 using mov_text (no video re-encode)."""
    src = Path(mp4_in).resolve()
    zh = Path(zh_srt).resolve()
    if not src.is_file():
        raise FileNotFoundError(f"输入视频不存在：{src}")
    if not zh.is_file():
        raise FileNotFoundError(f"中文字幕不存在：{zh}")
    en = Path(en_srt).resolve() if en_srt is not None else None
    if en is not None and not en.is_file():
        raise FileNotFoundError(f"英文字幕不存在：{en}")

    dst = Path(mp4_out).resolve() if mp4_out is not None else src.with_name(f"{src.stem}-softsub{src.suffix}")
    dst.parent.mkdir(parents=True, exist_ok=True)
    tmp_out = dst.with_name(f".{dst.stem}.{os.getpid()}.tmp{dst.suffix}")

    cmd = [ffmpeg, "-v", "error", "-nostdin", "-y", "-i", str(src), "-i", str(zh)]
    if en is not None:
        cmd += ["-i", str(en)]
    cmd += [
        "-map", "0:v",
        "-map", "0:a?",
        "-map", "1:0",
    ]
    if en is not None:
        cmd += ["-map", "2:0"]
    cmd += [
        "-c:v", "copy",
        "-c:a", "copy",
        "-c:s", "mov_text",
        "-metadata:s:s:0", "language=zho",
        "-metadata:s:s:0", "title=中文",
        "-disposition:s:0", "default",
    ]
    if en is not None:
        cmd += [
            "-metadata:s:s:1", "language=eng",
            "-metadata:s:s:1", "title=English",
            "-disposition:s:1", "0",
        ]
    cmd += ["-movflags", "+faststart", str(tmp_out)]
    try:
        subprocess.run(cmd, check=True)
        tmp_out.replace(dst)
    finally:
        if tmp_out.exists():
            tmp_out.unlink(missing_ok=True)
    return dst


def build_subtitles(
    slug: str,
    *,
    worktree_root: Path | None = None,
    intake_dir: Path | None = None,
    voice_dir: Path | None = None,
    acts: list[int] | None = None,
    langs: tuple[str, ...] | None = None,
    formats: tuple[str, ...] = ("srt", "vtt", "ass"),
    glossary_path: Path | None = None,
    out_dir: Path | None = None,
    prefix: str | None = None,
    soft_mux_mp4: Path | None = None,
    soft_mux_out: Path | None = None,
    backend: str = "vertex",
    project: str | None = None,
    location: str = gemini_tts.DEFAULT_VERTEX_LOCATION,
    model: str | None = None,
    workers: int = DEFAULT_WORKERS,
    force_stt: bool = False,
    skip_verify: bool = False,
    cache_dir: Path | None = None,
    stt_call_fn=None,
    text_call_fn=None,
) -> dict:
    """End-to-end decoupled subtitle pipeline supporting both English-source (EN->ZH) and Mandarin-source (direct ZH + optional EN)."""
    lec = slug.strip().lower()
    clock = build_global_scene_clock(
        lec,
        worktree_root=worktree_root,
        intake_dir=intake_dir,
        voice_dir=voice_dir,
        acts=acts,
    )
    fps = int(clock["fps"])
    idir: Path = clock["intake_dir"]
    scenes: list[dict] = clock["scenes"]
    if not scenes:
        raise ValueError(f"{lec}: 未找到任何分镜")

    sample_tts = " ".join(str(s.get("tts") or "") for s in scenes[:3])
    audio_lang = cloud_align.resolve_audio_language(clock["brief"], sample_tts)
    stt_lang = cloud_align.resolve_stt_language_code(clock["brief"], sample_tts)
    eff_langs: tuple[str, ...] = (
        tuple(langs)
        if langs is not None
        else (("zh",) if audio_lang == "zh" else ("en", "zh"))
    )

    # Load existing stt:gcp word-timings cache if available
    wt_by_id: dict[str, dict] = {}
    wt_path = idir / "word-timings.json"
    if wt_path.is_file() and not force_stt:
        try:
            wt_doc = json.loads(wt_path.read_text(encoding="utf-8"))
            if str(wt_doc.get("aligner") or "").startswith("stt:gcp"):
                wt_by_id = {c["id"]: c for c in wt_doc.get("cues", []) if isinstance(c, dict) and "id" in c}
        except Exception:
            wt_by_id = {}

    # Auth setup (only when real cloud calls needed)
    vertex_project = None
    token_provider = None
    api_key = None
    need_en_to_zh = (audio_lang == "en") and ("zh" in eff_langs)
    need_zh_to_en = (audio_lang == "zh") and ("en" in eff_langs)
    need_cloud_translate = (need_en_to_zh or need_zh_to_en) and text_call_fn is None
    need_cloud_stt = stt_call_fn is None and any(
        (force_stt or s["id"] not in wt_by_id) and s.get("wav_path") is not None
        for s in scenes
    )
    if backend == "vertex" and (need_cloud_translate or need_cloud_stt):
        vertex_project = gemini_tts.resolve_vertex_project(project)
        token_provider = gemini_tts.VertexTokenProvider()
    elif backend == "aistudio" and need_cloud_translate:
        api_key = cloud_align.load_dotenv_var("GEMINI_API_KEY", root=ROOT)

    # Stage A+B: Build exact time-locked pause segments per scene (direct ZH for Mandarin audio, EN for English audio)
    def _segment_scene(sc: dict) -> tuple[str, list[dict], str]:
        aligned, env, src_tag = _obtain_scene_aligned_words(
            sc,
            wt_by_id.get(sc["id"]),
            fps=fps,
            project=vertex_project,
            token_provider=token_provider,
            force_stt=force_stt,
            audio_language=audio_lang,
            language_code=stt_lang,
            stt_call_fn=stt_call_fn,
        )
        if audio_lang == "zh":
            segs = segment_zh_spoken_units(
                sc["id"],
                sc["tts"],
                aligned,
                sc["frames"],
                scene_offset_frames=sc["start_frame"],
                hold_frames=sc["hold_frames"],
                is_question=(sc["kind"] == "question"),
                act=sc["act"],
                env=env,
                fps=fps,
            )
        else:
            segs = segment_en_spoken_units(
                sc["id"],
                sc["tts"],
                aligned,
                sc["frames"],
                scene_offset_frames=sc["start_frame"],
                hold_frames=sc["hold_frames"],
                is_question=(sc["kind"] == "question"),
                act=sc["act"],
                env=env,
                fps=fps,
            )
        return sc["id"], segs, src_tag

    stt_pool = max(1, min(int(workers or 1), len(scenes))) if (need_cloud_stt and stt_call_fn is None) else 1
    if stt_pool > 1:
        with ThreadPoolExecutor(max_workers=stt_pool) as pool:
            seg_results = list(pool.map(_segment_scene, scenes))
    else:
        seg_results = [_segment_scene(sc) for sc in scenes]

    # Stage C: Optional post-hoc 1:1 sequential translation (EN->ZH for EN audio; ZH->EN only if 'en' requested on ZH audio)
    glossary = extract_glossary(idir, explicit_glossary=glossary_path)
    eff_cache_dir = cache_dir if cache_dir is not None else (_main_repo_root() / "local" / "tmp" / f"{lec}-sub-cache")

    all_segments: list[dict] = []
    clock_sources: dict[str, int] = {}

    if need_en_to_zh:
        def _translate_scene_en_zh(item: tuple[str, list[dict], str]) -> tuple[str, list[dict], str]:
            sid, segs, src_tag = item
            if not segs:
                return sid, segs, src_tag
            zh_lines = translate_en_segments_to_zh(
                segs,
                glossary=glossary,
                backend=backend,
                project=vertex_project,
                location=location,
                model=model,
                api_key=api_key,
                token_provider=token_provider,
                cache_dir=eff_cache_dir if text_call_fn is None else None,
                text_call_fn=text_call_fn,
            )
            enriched = []
            for seg, zh in zip(segs, zh_lines):
                rec = dict(seg)
                rec["zh"] = zh
                enriched.append(rec)
            return sid, enriched, src_tag

        tr_pool = max(1, min(int(workers or 1), len(seg_results))) if (text_call_fn is None and (token_provider or api_key)) else 1
        if tr_pool > 1:
            with ThreadPoolExecutor(max_workers=tr_pool) as pool:
                translated_results = list(pool.map(_translate_scene_en_zh, seg_results))
        else:
            translated_results = [_translate_scene_en_zh(it) for it in seg_results]
    elif need_zh_to_en:
        def _translate_scene_zh_en(item: tuple[str, list[dict], str]) -> tuple[str, list[dict], str]:
            sid, segs, src_tag = item
            if not segs:
                return sid, segs, src_tag
            en_lines = translate_zh_segments_to_en(
                segs,
                glossary=glossary,
                backend=backend,
                project=vertex_project,
                location=location,
                model=model,
                api_key=api_key,
                token_provider=token_provider,
                cache_dir=eff_cache_dir if text_call_fn is None else None,
                text_call_fn=text_call_fn,
            )
            enriched = []
            for seg, en in zip(segs, en_lines):
                rec = dict(seg)
                rec["en"] = en
                enriched.append(rec)
            return sid, enriched, src_tag

        tr_pool = max(1, min(int(workers or 1), len(seg_results))) if (text_call_fn is None and (token_provider or api_key)) else 1
        if tr_pool > 1:
            with ThreadPoolExecutor(max_workers=tr_pool) as pool:
                translated_results = list(pool.map(_translate_scene_zh_en, seg_results))
        else:
            translated_results = [_translate_scene_zh_en(it) for it in seg_results]
    else:
        translated_results = seg_results

    for _, segs, src_tag in translated_results:
        clock_sources[src_tag] = clock_sources.get(src_tag, 0) + 1
        all_segments.extend(segs)

    all_segments = normalize_monotonic_cues(all_segments)

    sensitive_warnings: list[str] = []
    if "zh" in eff_langs:
        sensitive_warnings = check_sensitive_cross_word_collisions(all_segments, lang_key="zh")
        for sw in sensitive_warnings:
            print(f"[WARN] {sw}", file=sys.stderr)

    # Stage D: Export standardized files to local/renders/<slug>/subtitles/ AND sibling master directory
    renders_dir = Path(out_dir).resolve() if out_dir is not None else (_main_repo_root() / "local" / "renders" / lec)
    sub_dir = renders_dir / "subtitles"
    renders_dir.mkdir(parents=True, exist_ok=True)
    sub_dir.mkdir(parents=True, exist_ok=True)

    if prefix:
        base_prefix = prefix
    elif soft_mux_mp4 is not None:
        base_prefix = Path(soft_mux_mp4).stem
    elif acts is not None and len(acts) == 1:
        base_prefix = f"{lec}-40m-act{acts[0]}"
    else:
        base_prefix = f"{lec}-40m-full-bgm"

    title_str = str(clock["brief"].get("title") or lec.upper())
    written_files: dict[str, str] = {}
    verify_errors: list[str] = []

    for lang in eff_langs:
        for fmt in formats:
            if fmt == "srt":
                content = render_srt(all_segments, lang)
                if not skip_verify:
                    verify_errors.extend(f"[{lang}.srt] {e}" for e in verify_srt_text(content))
            elif fmt == "vtt":
                content = render_vtt(all_segments, lang)
            elif fmt == "ass":
                content = render_ass(all_segments, lang, title=title_str)
            else:
                raise ValueError(f"不支持的字幕格式：{fmt!r}")
            fname = f"{base_prefix}.{lang}.{fmt}"
            p_sub = sub_dir / fname
            p_top = renders_dir / fname
            p_sub.write_text(content, encoding="utf-8")
            p_top.write_text(content, encoding="utf-8")
            written_files[f"{lang}.{fmt}"] = str(p_top)

    if verify_errors:
        raise ValueError(f"{lec}: 生成的外挂字幕未通过确定性校验：\n" + "\n".join(verify_errors[:12]))

    meta_doc = {
        "lecture": lec,
        "fps": fps,
        "audio_language": audio_lang,
        "stt_language_code": stt_lang,
        "clock_source": clock["source"],
        "word_clock_sources": clock_sources,
        "total_scenes": len(scenes),
        "total_frames": clock["total_frames"],
        "total_ms": clock["total_ms"],
        "total_cues": len(all_segments),
        "langs": list(eff_langs),
        "formats": list(formats),
        "sensitive_warnings": sensitive_warnings,
        "glossary": {k: v for k, v in glossary.items() if not k.startswith("__")},
        "cues": all_segments,
    }
    json_name = f"{lec}-subtitles.json"
    (sub_dir / json_name).write_text(json.dumps(meta_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (renders_dir / json_name).write_text(json.dumps(meta_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    written_files["json"] = str(renders_dir / json_name)

    muxed_path = None
    if soft_mux_mp4 is not None:
        zh_srt_p = Path(written_files["zh.srt"]) if "zh.srt" in written_files else None
        en_srt_p = Path(written_files["en.srt"]) if "en.srt" in written_files else None
        if zh_srt_p is None:
            raise ValueError("--soft-mux 需要生成 zh.srt（请确保 --langs 含 zh 且 --formats 含 srt）")
        muxed_path = str(mux_soft_subtitles(soft_mux_mp4, zh_srt_p, en_srt=en_srt_p, mp4_out=soft_mux_out))

    return {
        "lecture": lec,
        "audio_language": audio_lang,
        "stt_language_code": stt_lang,
        "total_scenes": len(scenes),
        "total_cues": len(all_segments),
        "total_frames": clock["total_frames"],
        "total_ms": clock["total_ms"],
        "word_clock_sources": clock_sources,
        "sensitive_warnings": sensitive_warnings,
        "files": written_files,
        "soft_muxed_mp4": muxed_path,
    }


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)

    sp_b = sub.add_parser("build", help="基于真实 STT 词钟与音频停顿切窗 + 后置逐窗顺译生成标准外挂字幕（SRT/VTT/ASS）")
    sp_b.add_argument("slug", help="讲次 slug（如 minimax-m4-p1、cs229-l01、l09）")
    sp_b.add_argument("--worktree", type=Path, default=None, help="可选：worktree 根目录")
    sp_b.add_argument("--intake-dir", type=Path, default=None, help="可选：覆盖 intake/<slug> 目录")
    sp_b.add_argument("--voice-dir", type=Path, default=None, help="可选：覆盖 local/voice/<slug> 目录")
    sp_b.add_argument("--acts", type=int, nargs="+", default=None, help="可选：仅构建指定分幕（如 --acts 4）")
    sp_b.add_argument("--langs", default=None, help="逗号分隔语言列表（默认：中文口播自动 zh；英文口播自动 en,zh；传 zh,en 可附加英文字幕）")
    sp_b.add_argument("--formats", default="srt,vtt,ass", help="逗号分隔导出格式（默认 srt,vtt,ass）")
    sp_b.add_argument("--glossary", type=Path, default=None, help="可选：显式术语表 JSON 文件")
    sp_b.add_argument("--out-dir", type=Path, default=None, help="可选：输出根目录（默认 local/renders/<slug>）")
    sp_b.add_argument("--prefix", default=None, help="可选：输出文件名前缀（默认 <slug>-40m-full-bgm）")
    sp_b.add_argument("--soft-mux", type=Path, default=None, metavar="MP4", help="可选：生成后立即无损软封装进指定 MP4")
    sp_b.add_argument("--soft-mux-out", type=Path, default=None, help="可选：软封装输出 MP4 路径")
    sp_b.add_argument("--backend", choices=("vertex", "aistudio"), default="vertex")
    sp_b.add_argument("--project", default=None, help="GCP Project ID")
    sp_b.add_argument("--location", default=gemini_tts.DEFAULT_VERTEX_LOCATION)
    sp_b.add_argument("--model", default=None, help="Gemini 纯文本顺译模型")
    sp_b.add_argument("--workers", type=int, default=DEFAULT_WORKERS, help=f"并发线程数（默认 {DEFAULT_WORKERS}，防 429 限流）")
    sp_b.add_argument("--force-stt", action="store_true", help="忽略 word-timings.json 缓存，强制重新调用 Cloud STT")
    sp_b.add_argument("--skip-verify", action="store_true", help="跳过 SRT 单调无重叠校验")

    sp_m = sub.add_parser("mux", help="1 秒无损软封装中英双轨 SRT 字幕进 MP4（-c copy -c:s mov_text，不重编码视频）")
    sp_m.add_argument("mp4_in", type=Path, help="输入干净无字幕 MP4")
    sp_m.add_argument("zh_srt", type=Path, help="中文字幕 SRT 路径（设为默认字幕轨）")
    sp_m.add_argument("--en-srt", type=Path, default=None, help="可选：英文字幕 SRT 路径")
    sp_m.add_argument("-o", "--out", type=Path, default=None, help="输出 MP4 路径（默认 <stem>-softsub.mp4）")

    a = p.parse_args(argv)
    if a.cmd == "build":
        langs = tuple(x.strip().lower() for x in a.langs.split(",") if x.strip()) if a.langs else None
        formats = tuple(x.strip().lower() for x in a.formats.split(",") if x.strip())
        wt_root = lecture_mod._resolve_repo_root(a.worktree)
        res = build_subtitles(
            a.slug,
            worktree_root=wt_root,
            intake_dir=a.intake_dir,
            voice_dir=a.voice_dir,
            acts=a.acts,
            langs=langs,
            formats=formats,
            glossary_path=a.glossary,
            out_dir=a.out_dir,
            prefix=a.prefix,
            soft_mux_mp4=a.soft_mux,
            soft_mux_out=a.soft_mux_out,
            backend=a.backend,
            project=a.project,
            location=a.location,
            model=a.model,
            workers=a.workers,
            force_stt=a.force_stt,
            skip_verify=a.skip_verify,
        )
        print(json.dumps(res, ensure_ascii=False, indent=2))
        return 0

    if a.cmd == "mux":
        out_p = mux_soft_subtitles(a.mp4_in, a.zh_srt, en_srt=a.en_srt, mp4_out=a.out)
        print(f"[subtitles mux] {out_p}")
        return 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

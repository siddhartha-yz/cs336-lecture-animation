#!/usr/bin/env python3
"""Zero-GCP Offline Bilingual Subtitle Builder & Lossless mov_text Soft-Muxer."""
from __future__ import annotations

import json
import re
import shutil
import subprocess
from pathlib import Path

FPS = 60

# Known cross-word false-positive splices sanitized automatically on Chinese captions
ZH_SANITIZE_MAP = {
    "机器学习时代": "机器学习早期阶段",
    "加性交叉项": "相加交叉项",
    "块中共同": "块内同时",
    "8 台独立": "8 台物理",
}


def fmt_srt_time(ms: int) -> str:
    ms = max(0, int(round(ms)))
    h, rem = divmod(ms, 3_600_000)
    m, rem = divmod(rem, 60_000)
    s, rem = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{rem:03d}"


def fmt_vtt_time(ms: int) -> str:
    return fmt_srt_time(ms).replace(",", ".")


def fmt_ass_time(ms: int) -> str:
    ms = max(0, int(round(ms)))
    h, rem = divmod(ms, 3_600_000)
    m, rem = divmod(rem, 60_000)
    s, rem = divmod(rem, 1000)
    cs = rem // 10
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def split_sentences_en(text: str) -> list[str]:
    parts = [p.strip() for p in re.split(r"(?<=[.!?])\s+", text.strip()) if p.strip()]
    out: list[str] = []
    for p in parts:
        words = p.split()
        if len(words) <= 18:
            out.append(p)
        else:
            # Split long English sentence cleanly near midpoint or comma
            mid = len(words) // 2
            split_idx = mid
            for offset in range(0, min(6, mid)):
                for cand in (mid - offset, mid + offset):
                    if 0 < cand < len(words) and words[cand - 1].endswith((",", ";", ":")):
                        split_idx = cand
                        break
                else:
                    continue
                break
            out.append(" ".join(words[:split_idx]).strip())
            out.append(" ".join(words[split_idx:]).strip())
    return [x for x in out if x]


def split_sentences_zh(text: str, target_count: int) -> list[str]:
    s = text.strip()
    for bad, good in ZH_SANITIZE_MAP.items():
        s = s.replace(bad, good)
    if target_count <= 1:
        return [s] if s else [""]
    # Split on sentence-ending punctuation first
    segs = [p.strip() for p in re.split(r"(?<=[。！？；])", s) if p.strip()]
    if len(segs) == target_count:
        return segs
    # Otherwise split on commas/clauses and balance into target_count buckets
    clauses = [p.strip() for p in re.split(r"(?<=[。！？；，、])", s) if p.strip()]
    if len(clauses) >= target_count:
        total_len = sum(len(c) for c in clauses)
        target_len = total_len / target_count
        buckets: list[str] = []
        cur = ""
        for idx, cl in enumerate(clauses):
            rem_buckets = target_count - len(buckets) - 1
            rem_clauses = len(clauses) - idx
            if cur and rem_buckets > 0 and (len(cur) + len(cl) * 0.5 >= target_len or rem_clauses <= rem_buckets):
                buckets.append(cur)
                cur = cl
            else:
                cur += cl
        if cur:
            buckets.append(cur)
        while len(buckets) < target_count:
            buckets.append("")
        return buckets[:target_count]
    # Fallback proportional character split
    step = max(1, len(s) // target_count)
    out = [s[i * step : (i + 1) * step if i < target_count - 1 else len(s)].strip() for i in range(target_count)]
    return out


def build_offline_subtitles(project_dir: Path, out_dir: Path, slug: str) -> dict:
    intake = project_dir / "intake"
    narration = json.loads((intake / "narration.json").read_text(encoding="utf-8"))
    manifest = json.loads((intake / "voice-manifest.json").read_text(encoding="utf-8"))
    cue_by_id = {c["id"]: c for c in manifest["cues"]}

    out_dir.mkdir(parents=True, exist_ok=True)
    cues: list[dict] = []
    global_frame = 0

    for item in narration:
        cid = item["id"]
        mc = cue_by_id[cid]
        frames = int(mc["frames"])
        hold_frames = int(mc.get("holdFrames", 0))
        scene_start_ms = int(round((global_frame / FPS) * 1000))
        speech_ms = int(round((frames / FPS) * 1000))

        en_chunks = split_sentences_en(item["tts"])
        zh_raw = item.get("zh", "").strip()
        zh_chunks = split_sentences_zh(zh_raw, len(en_chunks)) if zh_raw else list(en_chunks)

        weights = [max(1, len(c)) for c in en_chunks]
        tot_w = sum(weights)
        cur_ms = scene_start_ms
        for idx, (en_t, zh_t, wt) in enumerate(zip(en_chunks, zh_chunks, weights)):
            dur_ms = int(round(speech_ms * (wt / tot_w)))
            end_ms = scene_start_ms + speech_ms if idx == len(en_chunks) - 1 else cur_ms + dur_ms
            if end_ms <= cur_ms:
                end_ms = cur_ms + 200
            cues.append(
                {
                    "index": len(cues) + 1,
                    "scene": cid,
                    "start_ms": cur_ms,
                    "end_ms": end_ms,
                    "en": en_t,
                    "zh": zh_t or en_t,
                }
            )
            cur_ms = end_ms
        global_frame += frames + hold_frames

    # Ensure strictly monotonic non-overlapping timestamps
    for i in range(1, len(cues)):
        if cues[i]["start_ms"] < cues[i - 1]["end_ms"]:
            cues[i]["start_ms"] = cues[i - 1]["end_ms"]
        if cues[i]["end_ms"] <= cues[i]["start_ms"]:
            cues[i]["end_ms"] = cues[i]["start_ms"] + 200

    base = out_dir / f"{slug}-1080p60"
    for lang in ("en", "zh"):
        srt_lines = []
        vtt_lines = ["WEBVTT", ""]
        ass_lines = [
            "[Script Info]",
            "ScriptType: v4.00+",
            "PlayResX: 1920",
            "PlayResY: 1080",
            "",
            "[V4+ Styles]",
            "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
            "Style: Default,Noto Sans CJK SC,46,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,2,0,2,80,80,44,1",
            "",
            "[Events]",
            "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
        ]
        for c in cues:
            txt = c[lang].replace("\n", " ").strip()
            srt_lines.extend([str(c["index"]), f"{fmt_srt_time(c['start_ms'])} --> {fmt_srt_time(c['end_ms'])}", txt, ""])
            vtt_lines.extend([f"{fmt_vtt_time(c['start_ms'])} --> {fmt_vtt_time(c['end_ms'])}", txt, ""])
            ass_lines.append(f"Dialogue: 0,{fmt_ass_time(c['start_ms'])},{fmt_ass_time(c['end_ms'])},Default,,0,0,0,,{txt}")
        Path(f"{base}.{lang}.srt").write_text("\n".join(srt_lines), encoding="utf-8")
        Path(f"{base}.{lang}.vtt").write_text("\n".join(vtt_lines), encoding="utf-8")
        Path(f"{base}.{lang}.ass").write_text("\n".join(ass_lines) + "\n", encoding="utf-8")

    meta = {
        "slug": slug,
        "translator": "offline:zero-gcp",
        "gcp_api_calls": 0,
        "total_cues": len(cues),
        "total_frames": global_frame,
        "cues": cues,
        "files": {
            "en.srt": f"{base}.en.srt",
            "en.vtt": f"{base}.en.vtt",
            "en.ass": f"{base}.en.ass",
            "zh.srt": f"{base}.zh.srt",
            "zh.vtt": f"{base}.zh.vtt",
            "zh.ass": f"{base}.zh.ass",
        },
    }
    (out_dir / f"{slug}-subtitles.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return meta


def soft_mux_subtitles(mp4_path: Path, zh_srt: Path, en_srt: Path) -> None:
    tmp_out = mp4_path.with_suffix(".muxed.mp4")
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(mp4_path),
            "-i",
            str(zh_srt),
            "-i",
            str(en_srt),
            "-map",
            "0:v:0",
            "-map",
            "0:a:0",
            "-map",
            "1:0",
            "-map",
            "2:0",
            "-c:v",
            "copy",
            "-c:a",
            "copy",
            "-c:s",
            "mov_text",
            "-metadata:s:s:0",
            "language=zho",
            "-metadata:s:s:0",
            "title=Chinese",
            "-metadata:s:s:1",
            "language=eng",
            "-metadata:s:s:1",
            "title=English",
            "-disposition:s:0",
            "default",
            "-movflags",
            "+faststart",
            str(tmp_out),
        ],
        check=True,
    )
    shutil.move(str(tmp_out), str(mp4_path))

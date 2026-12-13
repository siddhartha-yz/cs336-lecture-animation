#!/usr/bin/env python3
"""Pluggable 60fps Audio & Word-Clock Engine for True 3B1B Studio.

Modes:
  - synthetic  : Zero-cost, zero-human-click 155 wpm deterministic clock + silent WAVs (default for benchmarks & visual iteration)
  - web-export : Export copy-paste Markdown blocks for Google AI Studio Speech (Gemini TTS Web UI)
  - web-import : Ingest downloaded Web TTS .wav/.mp3 files (+ optional BGM) into exact 60fps manifest & word-timings
"""
from __future__ import annotations

import json
import math
import re
import subprocess
import wave
from pathlib import Path

FPS = 60
SAMPLE_RATE = 48000
SYNTH_WPM = 155.0
MIN_SCENE_SEC = 14.0
QUESTION_HOLD_FRAMES = 180
SCENE_GAP_FRAMES = 39   # 0.65s natural breath pause between regular scenes
ACT_GAP_FRAMES = 96     # 1.60s calm musical breath between acts
FINALE_TAIL_FRAMES = 90 # 1.50s graceful fade-out at film finale

WEB_STYLE_PROMPT_EN = (
    "Speak as a calm, articulate mathematics educator explaining ideas clearly, "
    "in the grounded, thoughtful lecture style of 3Blue1Brown. "
    "Natural conversational pacing (~155 words per minute), warm authority, crisp diction, "
    "brief natural pauses between sentences, no radio-announcer hype."
)


def tokenize_words(text: str) -> list[str]:
    # Unified tokenizer matching align_local.py, subtitles.py, and check_static.py (splits hyphenated compounds cleanly)
    return re.findall(r"[A-Za-z0-9']+", text)


def write_silent_wav(path: Path, duration_sec: float, sr: int = SAMPLE_RATE) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    n_frames = max(1, int(round(duration_sec * sr)))
    chunk = b"\x00\x00\x00\x00" * 4096  # stereo 16-bit PCM silence
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        rem = n_frames
        while rem > 0:
            take = min(rem, 4096)
            wf.writeframes(chunk[: take * 4])
            rem -= take


def probe_duration_sec(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def normalize_wav(src: Path, dst: Path) -> float:
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(src),
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "2",
            "-c:a",
            "pcm_s16le",
            str(dst),
        ],
        check=True,
    )
    return probe_duration_sec(dst)


def synth_word_timings(text: str, speech_sec: float) -> list[dict]:
    words = tokenize_words(text)
    if not words:
        return []
    # Weight duration by character length + punctuation pause for realistic pacing
    weights = []
    pos = 0
    for w in words:
        idx = text.find(w, pos)
        end_idx = idx + len(w) if idx >= 0 else pos
        pos = end_idx
        nxt = text[end_idx : end_idx + 2]
        pause = 0.0
        if "." in nxt or "?" in nxt or "!" in nxt:
            pause = 3.2
        elif "," in nxt or ";" in nxt or ":" in nxt:
            pause = 1.6
        weights.append(max(2.0, len(w) * 0.72 + 1.4) + pause)
    total_w = sum(weights) or 1.0
    lead = min(0.25, speech_sec * 0.03)
    tail = min(0.35, speech_sec * 0.04)
    usable = max(0.5, speech_sec - lead - tail)
    t = lead
    out = []
    for w, wt in zip(words, weights):
        dur = usable * (wt / total_w)
        out.append(
            {
                "word": w,
                "start": round(t, 3),
                "end": round(t + dur * 0.88, 3),
                "frame": int(round(t * FPS)),
            }
        )
        t += dur
    return out


def build_synthetic_clock(project_dir: Path) -> dict:
    intake = project_dir / "intake"
    brief = json.loads((intake / "brief.json").read_text(encoding="utf-8"))
    narration = json.loads((intake / "narration.json").read_text(encoding="utf-8"))
    audio_dir = project_dir / "audio"
    cues_dir = audio_dir / "cues"
    acts_dir = audio_dir / "acts"
    cues_dir.mkdir(parents=True, exist_ok=True)
    acts_dir.mkdir(parents=True, exist_ok=True)

    acts_count = int(brief.get("acts", 1))
    per_act = math.ceil(len(narration) / max(1, acts_count))
    manifest_cues = []
    word_timings = {}
    act_buckets: dict[int, list[dict]] = {a: [] for a in range(1, acts_count + 1)}

    for idx, item in enumerate(narration):
        cid = item["id"]
        kind = item.get("kind", "body")
        tts = item["tts"].strip()
        words = tokenize_words(tts)
        est_sec = max(MIN_SCENE_SEC, len(words) / (SYNTH_WPM / 60.0) + 1.2)
        frames = int(round(est_sec * FPS))
        speech_sec = frames / FPS
        hold_frames = QUESTION_HOLD_FRAMES if kind == "question" else int(item.get("holdFrames", 0))
        total_sec = (frames + hold_frames) / FPS

        wav_path = cues_dir / f"{cid}.wav"
        write_silent_wav(wav_path, total_sec)

        wt = synth_word_timings(tts, speech_sec)
        word_timings[cid] = {
            "source": "synthetic:155wpm",
            "duration_sec": round(speech_sec, 4),
            "frames": frames,
            "holdFrames": hold_frames,
            "words": wt,
        }
        act_no = int(item.get("act", min(acts_count, idx // per_act + 1)))
        entry = {
            "id": cid,
            "act": act_no,
            "kind": kind,
            "frames": frames,
            "holdFrames": hold_frames,
            "duration_sec": round(speech_sec, 4),
            "total_sec": round(total_sec, 4),
            "wav": str(wav_path.relative_to(project_dir)),
        }
        manifest_cues.append(entry)
        act_buckets.setdefault(act_no, []).append(entry)

    act_entries = []
    for act_no in sorted(act_buckets):
        items = act_buckets[act_no]
        if not items:
            continue
        act_frames = sum(x["frames"] + x["holdFrames"] for x in items)
        act_wav = acts_dir / f"act{act_no}.wav"
        write_silent_wav(act_wav, act_frames / FPS)
        act_entries.append(
            {
                "act": act_no,
                "frames": act_frames,
                "duration_sec": round(act_frames / FPS, 4),
                "wav": str(act_wav.relative_to(project_dir)),
            }
        )

    full_frames = sum(x["frames"] + x["holdFrames"] for x in manifest_cues)
    full_wav = audio_dir / "full.wav"
    write_silent_wav(full_wav, full_frames / FPS)

    manifest = {
        "slug": brief["slug"],
        "mode": "synthetic",
        "fps": FPS,
        "total_scenes": len(manifest_cues),
        "total_frames": full_frames,
        "total_sec": round(full_frames / FPS, 4),
        "full_wav": str(full_wav.relative_to(project_dir)),
        "acts": act_entries,
        "cues": manifest_cues,
    }
    (intake / "voice-manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (intake / "word-timings.json").write_text(json.dumps(word_timings, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return manifest


def export_web_tts_blocks(project_dir: Path, block_size: int = 5) -> Path:
    intake = project_dir / "intake"
    brief = json.loads((intake / "brief.json").read_text(encoding="utf-8"))
    narration = json.loads((intake / "narration.json").read_text(encoding="utf-8"))
    out_dir = project_dir / "audio" / "web-tts"
    raw_dir = out_dir / "raw"
    raw_dir.mkdir(parents=True, exist_ok=True)

    lines = [
        f"# Web TTS Speech Pack · {brief['slug']}",
        "",
        "## Recommended Web UI Settings (Google AI Studio Speech or equivalent)",
        "- Voice: `Orus` (English)",
        "- Style prompt:",
        "```text",
        WEB_STYLE_PROMPT_EN,
        "```",
        "",
        f"Save each scene's downloaded audio as `{raw_dir}/<scene_id>.wav` (or `.mp3`),",
        "then run: `studio clock <slug> --mode web-import`.",
        "",
    ]
    for idx, item in enumerate(narration, 1):
        cid = item["id"]
        words = len(tokenize_words(item["tts"]))
        lines.append(f"### {idx:02d}. `{cid}` ({words} words, ~{words / (SYNTH_WPM / 60):.1f}s)")
        lines.append("```text")
        lines.append(item["tts"].strip())
        lines.append("```")
        lines.append("")

    pack_path = out_dir / "WEB_TTS_PACK.md"
    pack_path.write_text("\n".join(lines), encoding="utf-8")
    return pack_path


def import_web_tts(project_dir: Path) -> dict:
    intake = project_dir / "intake"
    brief = json.loads((intake / "brief.json").read_text(encoding="utf-8"))
    narration = json.loads((intake / "narration.json").read_text(encoding="utf-8"))
    raw_dir = project_dir / "audio" / "web-tts" / "raw"
    cues_dir = project_dir / "audio" / "cues"
    acts_dir = project_dir / "audio" / "acts"
    cues_dir.mkdir(parents=True, exist_ok=True)
    acts_dir.mkdir(parents=True, exist_ok=True)

    acts_count = int(brief.get("acts", 1))
    per_act = math.ceil(len(narration) / max(1, acts_count))
    manifest_cues = []
    word_timings = {}
    act_buckets: dict[int, list[dict]] = {a: [] for a in range(1, acts_count + 1)}

    # Precompute act number for every scene so we know exact act boundaries
    scene_acts = [int(item.get("act", min(acts_count, idx // per_act + 1))) for idx, item in enumerate(narration)]

    for idx, item in enumerate(narration):
        cid = item["id"]
        kind = item.get("kind", "body")
        act_no = scene_acts[idx]
        is_last_overall = idx == len(narration) - 1
        is_last_in_act = is_last_overall or (scene_acts[idx + 1] != act_no)

        found = None
        for ext in (".wav", ".mp3", ".m4a", ".flac", ".ogg"):
            cand = raw_dir / f"{cid}{ext}"
            if cand.exists():
                found = cand
                break
        if found is None:
            raise FileNotFoundError(f"Missing imported audio for scene '{cid}' in {raw_dir}")

        raw_norm = cues_dir / f"{cid}.speech.wav"
        speech_sec = normalize_wav(found, raw_norm)
        speech_frames = int(round(speech_sec * FPS))
        hold_frames = QUESTION_HOLD_FRAMES if kind == "question" else int(item.get("holdFrames", 0))

        # Natural documentary breathing room:
        # - Question scenes already carry 3.0s (180f) silent hold
        # - Final scene of film gets 1.50s gentle fade-out tail
        # - End-of-act scenes get 1.60s musical breathing gap before the next act
        # - Mid-act scenes get 0.65s crisp narrator breath pause
        if hold_frames > 0:
            tail_frames = 0
        elif is_last_overall:
            tail_frames = FINALE_TAIL_FRAMES
        elif is_last_in_act:
            tail_frames = ACT_GAP_FRAMES
        else:
            tail_frames = SCENE_GAP_FRAMES

        frames = speech_frames + tail_frames
        total_sec = (frames + hold_frames) / FPS

        final_cue_wav = cues_dir / f"{cid}.wav"
        if tail_frames > 0 or hold_frames > 0:
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-v",
                    "error",
                    "-i",
                    str(raw_norm),
                    "-af",
                    f"apad=whole_dur={total_sec:.6f}",
                    "-ar",
                    str(SAMPLE_RATE),
                    "-ac",
                    "2",
                    "-c:a",
                    "pcm_s16le",
                    str(final_cue_wav),
                ],
                check=True,
            )
            raw_norm.unlink(missing_ok=True)
        else:
            raw_norm.replace(final_cue_wav)

        word_timings[cid] = {
            "source": "web-import:proportional",
            "duration_sec": round(speech_frames / FPS, 4),
            "speechFrames": speech_frames,
            "tailFrames": tail_frames,
            "frames": frames,
            "holdFrames": hold_frames,
            "words": synth_word_timings(item["tts"], speech_frames / FPS),
        }
        entry = {
            "id": cid,
            "act": act_no,
            "kind": kind,
            "speechFrames": speech_frames,
            "tailFrames": tail_frames,
            "frames": frames,
            "holdFrames": hold_frames,
            "duration_sec": round(frames / FPS, 4),
            "total_sec": round(total_sec, 4),
            "wav": str(final_cue_wav.relative_to(project_dir)),
        }
        manifest_cues.append(entry)
        act_buckets.setdefault(act_no, []).append(entry)

    # Concatenate per-act & full audio cleanly
    act_entries = []
    full_inputs = []
    for act_no in sorted(act_buckets):
        items = act_buckets[act_no]
        if not items:
            continue
        act_frames = sum(x["frames"] + x["holdFrames"] for x in items)
        act_wav = acts_dir / f"act{act_no}.wav"
        lst = acts_dir / f"act{act_no}.concat.txt"
        lst.write_text("".join(f"file '{(project_dir / x['wav']).resolve()}'\n" for x in items), encoding="utf-8")
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(act_wav)],
            check=True,
        )
        lst.unlink(missing_ok=True)
        act_entries.append(
            {
                "act": act_no,
                "frames": act_frames,
                "duration_sec": round(act_frames / FPS, 4),
                "wav": str(act_wav.relative_to(project_dir)),
            }
        )
        full_inputs.append(act_wav)

    full_frames = sum(x["frames"] + x["holdFrames"] for x in manifest_cues)
    full_wav = project_dir / "audio" / "full.wav"
    lst_full = project_dir / "audio" / "full.concat.txt"
    lst_full.write_text("".join(f"file '{p.resolve()}'\n" for p in full_inputs), encoding="utf-8")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst_full), "-c", "copy", str(full_wav)],
        check=True,
    )
    lst_full.unlink(missing_ok=True)

    manifest = {
        "slug": brief["slug"],
        "mode": "web-import",
        "fps": FPS,
        "total_scenes": len(manifest_cues),
        "total_frames": full_frames,
        "total_sec": round(full_frames / FPS, 4),
        "full_wav": str(full_wav.relative_to(project_dir)),
        "acts": act_entries,
        "cues": manifest_cues,
    }
    (intake / "voice-manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (intake / "word-timings.json").write_text(json.dumps(word_timings, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Automatically run local 0.05s faster-whisper forced alignment when studio/.venv is present (¥0 GCP!)
    studio_root = Path(__file__).resolve().parent.parent
    venv_py = studio_root / ".venv" / "bin" / "python"
    align_script = studio_root / "audio" / "align_local.py"
    if venv_py.exists() and align_script.exists():
        subprocess.run([str(venv_py), str(align_script), str(project_dir)], check=True)
    return manifest

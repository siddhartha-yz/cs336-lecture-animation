#!/usr/bin/env python3
"""Export copy-paste blocks for AI Studio ULTRA Web TTS and ingest downloaded audio into a 60fps manifest."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import wave

DEFAULT_FPS = 60
DEFAULT_BLOCK_SIZE = 6
DEFAULT_STYLE_PROMPT_ZH = (
    "Read as a calm, authoritative, deep-voiced university computer science professor lecturing clearly in Chinese. "
    "Keep a natural, crisp lecture pace (~250 Chinese characters per minute), steady and articulate, "
    "never flippant or theatrical, avoiding robotic news-anchor cadence. "
    "Blend English technical terms smoothly into Chinese speech, pronounce UTF-8 consistently as U-T-F-8, "
    "and leave a brief natural breath between paragraphs."
)
DEFAULT_STYLE_PROMPT_EN = (
    "Speak as a calm, articulate computer science educator explaining ideas clearly, "
    "in the grounded, thoughtful lecture style of 3Blue1Brown and Andrej Karpathy. "
    "Natural conversational pacing (~160 words per minute), warm authority, crisp diction, "
    "brief natural pauses between paragraphs, no radio-announcer hype."
)
DEFAULT_STYLE_PROMPT = DEFAULT_STYLE_PROMPT_ZH


def detect_narration_lang(narration):
    sample = " ".join(c.get("tts", "") for c in narration)
    zh = len(re.findall(r"[\u4e00-\u9fff]", sample))
    en = len(re.findall(r"[A-Za-z]+", sample))
    return "en" if en > zh * 2 else "zh"


def group_cues(cues, block_size=DEFAULT_BLOCK_SIZE, explicit_counts=None):
    if explicit_counts:
        if sum(explicit_counts) != len(cues):
            raise ValueError(f"分组条数总和 {sum(explicit_counts)} 与意群总数 {len(cues)} 不一致")
        blocks = []
        idx = 0
        for n in explicit_counts:
            blocks.append(cues[idx : idx + n])
            idx += n
        return blocks
    return [cues[i : i + block_size] for i in range(0, len(cues), block_size)]


def export_web_blocks(intake_dir, out_dir, voice="Orus", model="gemini-3.8-flash-tts",
                      block_size=DEFAULT_BLOCK_SIZE, explicit_counts=None, lang="auto"):
    narration = json.loads((intake_dir / "narration.json").read_text(encoding="utf-8"))
    resolved_lang = detect_narration_lang(narration) if lang == "auto" else lang
    style_prompt = DEFAULT_STYLE_PROMPT_EN if resolved_lang == "en" else DEFAULT_STYLE_PROMPT_ZH
    blocks = group_cues(narration, block_size=block_size, explicit_counts=explicit_counts)
    out_dir.mkdir(parents=True, exist_ok=True)
    raw_dir = out_dir / "raw"
    raw_dir.mkdir(parents=True, exist_ok=True)

    lines = [
        f"# AI Studio ULTRA 网页端 TTS 送读包 · {intake_dir.name}（{resolved_lang.upper()}）",
        "",
        "## 1. 网页端固定参数（只需设一次）",
        "- 入口：打开 [Google AI Studio Speech](https://aistudio.google.com/generate-speech)（左侧 Playground → 选 `Gemini 3.8 Flash TTS`）",
        f"- Model：`{model}`",
        f"- Speaker 1 Voice：**`{voice}`**",
        "- Style instructions（复制粘贴到每个 speech block 的 Style 栏，不要放到正文框）：",
        "",
        "```text",
        style_prompt,
        "```",
        "",
        f"## 2. 共 {len(blocks)} 块正文（逐块保存为 `block-01..{len(blocks):02d}.wav`"
        + (f"，或单块直接保存为 `{raw_dir / 'full.wav'}`" if len(blocks) == 1 else "")
        + "）",
        "",
    ]

    plan = []
    for idx, grp in enumerate(blocks, 1):
        fname = f"block-{idx:02d}"
        cue_ids = [c["id"] for c in grp]
        text_body = "\n\n".join(c["tts"] for c in grp)
        if resolved_lang == "en":
            word_count = sum(len(re.findall(r"[A-Za-z0-9'-]+", c["tts"])) for c in grp)
            stat = f"约 {word_count} 词 ≈ {word_count/160:.1f} 分钟"
            plan.append({"block": fname, "cues": cue_ids, "words": word_count})
        else:
            char_count = sum(len(re.findall(r"[\u4e00-\u9fff]", c["tts"])) for c in grp)
            stat = f"约 {char_count} 汉字 ≈ {char_count/250:.1f} 分钟"
            plan.append({"block": fname, "cues": cue_ids, "chars": char_count})
        lines.extend([
            f"### {fname}（包含 {len(grp)} 条意群：`{cue_ids[0]}` → `{cue_ids[-1]}`，{stat}）",
            f"- 保存路径：`{raw_dir / (fname + '.wav')}`",
            "",
            "```text",
            text_body,
            "```",
            "",
        ])

    lines.extend([
        "## 3. 放好音频后告知 Gemini 即可自动全片听审 + 60fps 逐镜切分锁定",
        "```bash",
        f"python3 pipeline/ingest_web_tts.py ingest --intake {intake_dir} --out {out_dir} --tempo 1.0",
        "```",
        "",
    ])

    md_path = out_dir / "web-tts-blocks.md"
    md_path.write_text("\n".join(lines), encoding="utf-8")
    (out_dir / "blocks-plan.json").write_text(
        json.dumps({"intake": str(intake_dir), "voice": voice, "model": model, "lang": resolved_lang, "blocks": plan}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return md_path, plan


def wav_duration(path):
    with wave.open(str(path), "rb") as wf:
        return wf.getnframes() / wf.getframerate()


def parse_silences_log(stderr_text):
    starts = [float(x) for x in re.findall(r"silence_start:\s*([0-9.]+)", stderr_text)]
    ends = [float(x) for x in re.findall(r"silence_end:\s*([0-9.]+)", stderr_text)]
    return [{"start": round(s, 4), "end": round(e, 4), "mid": round((s + e) / 2, 4), "dur": round(e - s, 4)}
            for s, e in zip(starts, ends)]


def detect_silences(wav_path, noise_db=-35, min_dur=0.25, ffmpeg="ffmpeg"):
    proc = subprocess.run(
        [ffmpeg, "-hide_banner", "-i", str(wav_path), "-af", f"silencedetect=noise={noise_db}dB:d={min_dur}", "-f", "null", "-"],
        capture_output=True,
        text=True,
        check=True,
    )
    return parse_silences_log(proc.stderr)


def find_raw_file(raw_dir, block_name, allow_full_fallback=False):
    names = [block_name] + (["full"] if allow_full_fallback else [])
    for name in names:
        for ext in (".wav", ".mp3", ".m4a", ".flac", ".ogg"):
            cand = raw_dir / f"{name}{ext}"
            if cand.is_file():
                return cand
    raise FileNotFoundError(f"在 {raw_dir} 中找不到 {block_name}.wav/.mp3")


def ingest_web_blocks(intake_dir, out_dir, tempo=1.0, fps=DEFAULT_FPS, gap_seconds=0.45, ffmpeg="ffmpeg"):
    plan_path = out_dir / "blocks-plan.json"
    if not plan_path.is_file():
        raise FileNotFoundError(f"缺少 {plan_path}，请先运行 export")
    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    raw_dir = out_dir / "raw"
    blocks_dir = out_dir / "blocks"
    blocks_dir.mkdir(parents=True, exist_ok=True)

    total_blocks = len(plan["blocks"])

    def process_block(item):
        bname = item["block"]
        src = find_raw_file(raw_dir, bname, allow_full_fallback=(total_blocks == 1))
        dst = blocks_dir / f"{bname}.wav"
        # Single-pass resample + silencedetect avoids reading every block twice
        af = ([f"atempo={tempo:.4f}"] if abs(tempo - 1.0) > 1e-4 else []) + ["silencedetect=noise=-35dB:d=0.25"]
        cmd = [
            ffmpeg, "-hide_banner", "-y", "-i", str(src),
            "-af", ",".join(af),
            "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(dst),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, check=True)
        sec = wav_duration(dst)
        silences = parse_silences_log(proc.stderr)
        return bname, item["cues"], dst, sec, silences

    workers = max(1, min(8, total_blocks))
    if workers == 1:
        processed = [process_block(it) for it in plan["blocks"]]
    else:
        with ThreadPoolExecutor(max_workers=workers) as pool:
            processed = list(pool.map(process_block, plan["blocks"]))

    block_records = []
    wavs = []
    cum_sec = 0.0
    for idx, (bname, cue_ids, dst, sec, silences) in enumerate(processed):
        start_frame = round(cum_sec * fps)
        end_frame = round((cum_sec + sec) * fps)
        frames = end_frame - start_frame
        block_records.append({
            "id": bname,
            "cues": cue_ids,
            "wav": str(dst.relative_to(out_dir).as_posix()),
            "seconds": round(sec, 4),
            "frames": frames,
            "start_frame": start_frame,
            "end_frame": end_frame,
            "silences": silences,
        })
        wavs.append(dst)
        cum_sec += sec
        if idx + 1 < total_blocks and gap_seconds > 0:
            cum_sec += gap_seconds

    # Concatenate blocks into full.wav and preview.mp3
    with tempfile.TemporaryDirectory(prefix="ingest-web-tts-") as td:
        td = Path(td)
        silence = td / "gap.wav"
        subprocess.run(
            [ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
             "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono",
             "-t", f"{gap_seconds:.3f}", "-c:a", "pcm_s16le", str(silence)],
            check=True,
        )
        lst = td / "list.ffconcat"
        lines = ["ffconcat version 1.0"]
        for i, w in enumerate(wavs):
            escaped = str(w.resolve()).replace("'", "'\\''")
            lines.append(f"file '{escaped}'")
            if i + 1 < len(wavs) and gap_seconds > 0:
                lines.append(f"file '{silence.resolve()}'")
        lst.write_text("\n".join(lines) + "\n", encoding="utf-8")
        full_wav = out_dir / "full.wav"
        subprocess.run(
            [ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
             "-f", "concat", "-safe", "0", "-i", str(lst),
             "-c:a", "pcm_s16le", str(full_wav)],
            check=True,
        )
        preview_mp3 = out_dir / "preview.mp3"
        subprocess.run(
            [ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
             "-i", str(full_wav), "-c:a", "libmp3lame", "-b:a", "160k", str(preview_mp3)],
            check=True,
        )

    total_sec = wav_duration(full_wav)
    manifest = {
        "engine": "gemini-ai-studio-web-tts",
        "model": plan["model"],
        "voice": plan["voice"],
        "tempo_scale": tempo,
        "fps": fps,
        "full_wav": "full.wav",
        "preview_mp3": "preview.mp3",
        "total_seconds": round(total_sec, 4),
        "total_frames": round(total_sec * fps),
        "blocks": block_records,
    }
    manifest_path = out_dir / "voice-manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return manifest


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)
    for name in ("export", "ingest"):
        c = sub.add_parser(name)
        c.add_argument("--intake", required=True, type=Path)
        c.add_argument("--out", required=True, type=Path)
        if name == "export":
            c.add_argument("--voice", default="Orus")
            c.add_argument("--model", default="gemini-3.8-flash-tts")
            c.add_argument("--lang", choices=("auto", "zh", "en"), default="auto")
            c.add_argument("--block-size", type=int, default=DEFAULT_BLOCK_SIZE)
            c.add_argument("--counts", type=int, nargs="+", help="手动指定每块包含的意群数（如 8 5 5 5）")
        else:
            c.add_argument("--tempo", type=float, default=1.0)
            c.add_argument("--fps", type=int, default=DEFAULT_FPS)
            c.add_argument("--gap-seconds", type=float, default=0.45)
    a = p.parse_args()
    if a.cmd == "export":
        md, plan = export_web_blocks(a.intake, a.out, voice=a.voice, model=a.model,
                                     block_size=a.block_size, explicit_counts=a.counts, lang=a.lang)
        print(f"已导出 {len(plan)} 个 AI Studio 网页送读块 -> {md}")
    else:
        m = ingest_web_blocks(a.intake, a.out, tempo=a.tempo, fps=a.fps, gap_seconds=a.gap_seconds)
        print(f"导入完成：{len(m['blocks'])} 块，共 {m['total_seconds']:.2f}s ({m['total_frames']}f @ {m['fps']}fps) -> {a.out / 'voice-manifest.json'}")


if __name__ == "__main__":
    main()
